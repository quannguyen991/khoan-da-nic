'use strict';
/**
 * B2B2C COGNITIVE PAUSE ROUTER (`/api/b2b/*`) — tích hợp ngân hàng / ví điện tử
 * hỗ trợ đối chiếu QĐ 2345/QĐ-NHNN & Công văn 6190/NHNN-TT.
 *
 * Ràng buộc bất biến:
 *  - §4.2: Chỉ dùng bộ luật duy nhất `decision-engine.js` + `critical-overrides.js`
 *    + `intervention-ladder.js`. AI không bao giờ tự quyết mức.
 *  - §4.2 & §12: KHÔNG có cờ nào hạ mức vô điều kiện — kể cả khi đối tác gửi
 *    `qd2345BiometricVerified: true` (nạn nhân đang bị thao túng vẫn tự quét mặt thật).
 *  - §4.1 & §HĐ: Chỉ trả 3 mức enum chuẩn `CAO` | `NGHI_NGO` | `CHUA_THAY`
 *    (`HIGH` | `SUSPICIOUS` | `NO_SIGNS_FOUND`), tuyệt đối không trả "An toàn" / "Safe".
 *  - §4.3: Ngữ cảnh rỗng / không đủ dữ liệu để đánh giá KHÔNG được trả mức thấp sạch sẽ.
 *  - §4.6: Khi kích hoạt dừng nhận thức mức cao/khẩn, luôn kèm mã lối ra
 *    `toi_on_khong_co_gi_nguy_hiem`.
 *  - §6.9: KHÔNG nhận, KHÔNG phản chiếu, KHÔNG lưu PII thô (OTP, PIN, CVV,
 *    mật khẩu, số tài khoản, CCCD, số điện thoại, nội dung tin nhắn thô).
 *  - §12: Khoan Đã trả tín hiệu dừng nhận thức mang tính khuyến nghị để ứng dụng
 *    đối tác tự xử lý giao diện; không hứa Khoan Đã tự chặn giao dịch thay ngân hàng.
 */

const crypto = require('node:crypto');
const express = require('express');
const { decide } = require('../analysis/decision-engine');
const { evaluateOverrides } = require('../analysis/critical-overrides');
const { chonMuc } = require('../intervention-ladder');
const { nhanHopDong } = require('../risk-labels');
const { laTinHieu } = require('../analysis/signal-registry');
const { kiemTruongCam } = require('../vault-store');

const KENH_DOI_TAC = new Set(['mobile_banking', 'e_wallet', 'qr_pos', 'web_banking', 'other']);
const KHOANG_TIEN_HOP_LE = new Set(['DUOI_1TR', 'TU_1_DEN_10TR', 'TU_10_DEN_50TR', 'TREN_50TR']);
const PHUONG_THUC_THANH_TOAN = new Set(['bank_transfer', 'qr_transfer', 'crypto', 'gift_card', 'cash_courier']);

const TRUONG_NHAY_CAM_B2B = new Set([
  'soDienThoai', 'phoneNumber', 'phone', 'msisdn',
  'cccd', 'cmnd', 'nationalId', 'idNumber',
  'hoTen', 'fullName', 'customerName', 'recipientName',
  'soThe', 'cardNumber', 'pan',
  'taiKhoanNguoiNhan', 'recipientAccount', 'senderAccount',
  'transcript', 'callAudio', 'audioBase64',
]);

const CO_NHAN_THUC_HOP_LE = Object.freeze([
  'activePhoneCall',
  'screenShareOrRemoteAppActive',
  'accessibilityServiceSuspected',
  'unknownApkRecentlyInstalled',
  'callerClaimsAuthorityOrPolice',
  'callerClaimsBankOrTechSupport',
  'callerClaimsFamilyEmergency',
  'urgencyOrDeadlinePressure',
  'fearOrArrestThreat',
  'secrecyOrIsolationRequested',
  'askedForOtpOrPin',
  'askedToConfirmByThirdParty',
  'recoveryContext',
]);

const CO_GIAO_DICH_BOOLEAN_HOP_LE = Object.freeze([
  'exceedsQd2345SingleThreshold',
  'exceedsQd2345DailyThreshold',
  'isNewRecipient',
  'recipientNameMismatch',
  'orgClaimPersonalAccount',
  'memoMismatch',
  'repeatedTransferPressure',
  'isSafeAccountClaim',
  'isRecoveryFeeClaim',
  'transferUnderExternalDirection',
]);

const MA_GIAM_SAT_LOI_RA = 'toi_on_khong_co_gi_nguy_hiem';

function sha256Buffer(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest();
}

function chuanHoaMaDoiTac(raw, macDinh = 'partner_verified') {
  if (typeof raw !== 'string') return macDinh;
  const sach = raw.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  return sach.length >= 2 ? sach.slice(0, 40) : macDinh;
}

/**
 * Nạp danh sách khoá API đối tác B2B từ cấu hình (`partnerId:secret` hoặc `secret`).
 * Luôn giữ bản băm SHA-256 trong bộ nhớ để so sánh constant-time, không giữ secret trần trong log.
 */
function napKhoaDoiTacB2b(nguonKhoa) {
  const ketQua = [];
  const themMuc = (rawSecret, rawPartnerId) => {
    const secret = typeof rawSecret === 'string' ? rawSecret.trim() : '';
    if (!secret) return;
    const keyHashBuf = sha256Buffer(secret);
    const keyId = keyHashBuf.toString('hex').slice(0, 12);
    const partnerId = chuanHoaMaDoiTac(rawPartnerId, `key_${keyId.slice(0, 8)}`);
    ketQua.push({ partnerId, keyHashBuf, keyId });
  };

  if (typeof nguonKhoa === 'string') {
    for (const part of nguonKhoa.split(',')) {
      const s = part.trim();
      if (!s) continue;
      const sep = s.indexOf(':');
      if (sep > 0 && sep < s.length - 1) {
        themMuc(s.slice(sep + 1), s.slice(0, sep));
      } else {
        themMuc(s, null);
      }
    }
    return ketQua;
  }

  if (Array.isArray(nguonKhoa) || nguonKhoa instanceof Set) {
    for (const item of nguonKhoa) {
      if (typeof item === 'string') {
        const sep = item.indexOf(':');
        if (sep > 0 && sep < item.length - 1) {
          themMuc(item.slice(sep + 1), item.slice(0, sep));
        } else {
          themMuc(item, null);
        }
      } else if (item && typeof item === 'object' && typeof item.key === 'string') {
        themMuc(item.key, item.partnerId);
      }
    }
    return ketQua;
  }

  if (nguonKhoa && typeof nguonKhoa === 'object') {
    for (const [k, v] of Object.entries(nguonKhoa)) {
      if (typeof v === 'string') {
        // Hỗ trợ dạng `{ partner_id: 'secret' }` hoặc `{ secret: 'partner_id' }`: mặc định key=partnerId -> val=secret
        themMuc(v, k);
      }
    }
  }
  return ketQua;
}

function trichKhoaTuReq(req) {
  const xApiKey = typeof req.get === 'function' ? req.get('x-api-key') : req.headers?.['x-api-key'];
  if (typeof xApiKey === 'string' && xApiKey.trim()) {
    return xApiKey.trim();
  }
  const auth = typeof req.get === 'function' ? req.get('authorization') : req.headers?.authorization;
  if (typeof auth === 'string') {
    const m = /^Bearer\s+(.+)$/i.exec(auth.trim());
    if (m && m[1].trim()) return m[1].trim();
  }
  return '';
}

function taoGioiHanB2b({ max = 300, windowMs = 60_000 } = {}) {
  const soLuot = new Map();
  const toiDa = Number.isFinite(max) && max > 0 ? Math.floor(max) : 300;
  const cuaSo = Number.isFinite(windowMs) && windowMs > 0 ? Math.floor(windowMs) : 60_000;

  return function chanB2b(req, res, next) {
    const keyPart = req.b2bPartner?.keyId
      ? `key:${req.b2bPartner.keyId}`
      : `ip:${req.ip || 'khong_ro'}`;
    const now = Date.now();
    if (soLuot.size > 5000) {
      for (const [k, v] of soLuot) {
        if (now - v.moc > cuaSo) soLuot.delete(k);
      }
    }
    const muc = soLuot.get(keyPart) || { dem: 0, moc: now };
    if (now - muc.moc > cuaSo) {
      muc.dem = 0;
      muc.moc = now;
    }
    muc.dem += 1;
    soLuot.set(keyPart, muc);
    if (muc.dem > toiDa) {
      return res.status(429).json({ ok: false, maLoi: 'RATE_LIMITED' });
    }
    return next();
  };
}

const CANH_BAO_PHAP_LY_QD2345 = Object.freeze({
  regulationRefs: ['QD_2345_NHNN', 'CV_6190_NHNN'],
  biometricDoesNotLowerCognitiveRisk: true,
  noteCode: 'sinh_trac_hoc_khong_thay_the_kiem_tra_thao_tung',
});

function timTruongCamB2b(obj, duong = '') {
  const tuVault = kiemTruongCam(obj);
  if (tuVault) return tuVault;
  if (!obj || typeof obj !== 'object') return null;
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i += 1) {
      const kq = timTruongCamB2b(obj[i], `${duong}[${i}]`);
      if (kq) return kq;
    }
    return null;
  }
  for (const [k, v] of Object.entries(obj)) {
    if (TRUONG_NHAY_CAM_B2B.has(k)) {
      return `${duong}${duong ? '.' : ''}${k}`;
    }
    const kq = timTruongCamB2b(v, `${duong}${duong ? '.' : ''}${k}`);
    if (kq) return kq;
  }
  return null;
}

function quantizeAmountVnd(amountVnd) {
  if (typeof amountVnd !== 'number' || !Number.isFinite(amountVnd) || amountVnd < 0) return null;
  if (amountVnd < 1_000_000) return 'DUOI_1TR';
  if (amountVnd < 10_000_000) return 'TU_1_DEN_10TR';
  if (amountVnd < 50_000_000) return 'TU_10_DEN_50TR';
  return 'TREN_50TR';
}

function taoTinHieu(id, quote) {
  return {
    id,
    state: 'present',
    source: 'b2b_context',
    confidence: 1.0,
    evidence: [{ quote, start: 0, end: quote.length, sourceId: 'b2b_cognitive' }],
  };
}

function mapPauseAction(canThiep) {
  switch (canThiep) {
    case 'PROTECTED_CRITICAL':
      return {
        pauseSeconds: 60,
        requiresPause: true,
        recommendedFriction: 'CRITICAL_PAUSE_AND_FAMILY_CHECK',
      };
    case 'RECOVERY':
      return {
        pauseSeconds: 60,
        requiresPause: true,
        recommendedFriction: 'RECOVERY_FREEZE_GUIDANCE',
      };
    case 'PAUSE_60S':
      return {
        pauseSeconds: 60,
        requiresPause: true,
        recommendedFriction: 'COGNITIVE_PAUSE_60S',
      };
    case 'VERIFY_PATH':
      return {
        pauseSeconds: 15,
        requiresPause: true,
        recommendedFriction: 'COOLING_OFF_VERIFY_PATH',
      };
    default:
      return {
        pauseSeconds: 0,
        requiresPause: false,
        recommendedFriction: 'STANDARD_TRUST_RECEIPT',
      };
  }
}

/**
 * Đánh giá ngữ cảnh giao dịch + cờ tâm lý/cuộc gọi bằng đúng bộ luật `decision-engine.js`.
 * Hàm thuần (trừ kiểm tra hash cộng đồng tùy chọn), không lưu PII.
 */
function danhGiaB2bCognitive(body = {}, tuyChon = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, maLoi: 'DU_LIEU_KHONG_HOP_LE' };
  }

  const truongCam = timTruongCamB2b(body);
  if (truongCam) {
    return {
      ok: false,
      status: 400,
      maLoi: 'CHI_NHAN_METADATA_AN_DANH',
      truongCam,
    };
  }

  const partnerId = tuyChon.verifiedPartnerId
    ? chuanHoaMaDoiTac(tuyChon.verifiedPartnerId, 'partner_verified')
    : 'dev_unauthenticated';
  const declaredPartnerId = typeof body.partnerId === 'string' && /^[a-z0-9_-]{2,40}$/i.test(body.partnerId.trim())
    ? body.partnerId.trim().toLowerCase()
    : null;
  const channel = KENH_DOI_TAC.has(body.channel) ? body.channel : 'mobile_banking';

  const tx = body.transactionMeta && typeof body.transactionMeta === 'object' && !Array.isArray(body.transactionMeta)
    ? body.transactionMeta
    : {};
  const flags = body.cognitiveFlags && typeof body.cognitiveFlags === 'object' && !Array.isArray(body.cognitiveFlags)
    ? body.cognitiveFlags
    : {};

  // Lượng tử hoá số tiền ngay thành khoảng; không giữ số tiền chính xác (§6.9).
  let amountBucket = KHOANG_TIEN_HOP_LE.has(tx.amountBucket) ? tx.amountBucket : null;
  if (!amountBucket && typeof tx.amountVnd === 'number') {
    amountBucket = quantizeAmountVnd(tx.amountVnd);
  }
  const exceedsQd2345Single = tx.exceedsQd2345SingleThreshold === true
    || amountBucket === 'TU_10_DEN_50TR'
    || amountBucket === 'TREN_50TR'
    || (typeof tx.amountVnd === 'number' && tx.amountVnd >= 10_000_000);
  const exceedsQd2345Daily = tx.exceedsQd2345DailyThreshold === true;
  const qd2345BiometricVerified = tx.qd2345BiometricVerified === true;

  const tinHieuMap = new Map();
  const them = (id, quote) => {
    if (laTinHieu(id) && !tinHieuMap.has(id)) {
      tinHieuMap.set(id, taoTinHieu(id, quote || id));
    }
  };

  const coHashHopLe = typeof tx.recipientHashSha256 === 'string'
    && /^[a-f0-9]{64}$/i.test(tx.recipientHashSha256.trim());
  const coTxKhacHash = amountBucket !== null
    || PHUONG_THUC_THANH_TOAN.has(tx.paymentMethod)
    || CO_GIAO_DICH_BOOLEAN_HOP_LE.some((k) => typeof tx[k] === 'boolean');
  const coCogActionable = CO_NHAN_THUC_HOP_LE.some((k) => typeof flags[k] === 'boolean');

  const daKiem = [];
  if (coTxKhacHash) daKiem.push('ngu_canh_giao_dich');
  if (coCogActionable) daKiem.push('co_tin_hieu_cuoc_goi_thao_tung');

  // ── Nhóm tiền / giao dịch ──
  if (tx.isNewRecipient === true) them('FIN_NEW_RECIPIENT', 'b2b:isNewRecipient');
  if (tx.recipientNameMismatch === true) them('FIN_RECIPIENT_NAME_MISMATCH', 'b2b:recipientNameMismatch');
  if (tx.orgClaimPersonalAccount === true) them('FIN_ORG_CLAIM_PERSONAL_ACCOUNT', 'b2b:orgClaimPersonalAccount');
  if (tx.memoMismatch === true) them('FIN_TRANSFER_MEMO_MISMATCH', 'b2b:memoMismatch');
  if (tx.repeatedTransferPressure === true) them('FIN_REPEATED_TRANSFER_PRESSURE', 'b2b:repeatedTransferPressure');
  if (tx.isSafeAccountClaim === true) them('FIN_SAFE_ACCOUNT', 'b2b:isSafeAccountClaim');
  if (tx.isRecoveryFeeClaim === true) them('FIN_RECOVERY_FEE', 'b2b:isRecoveryFeeClaim');

  if (PHUONG_THUC_THANH_TOAN.has(tx.paymentMethod)) {
    if (tx.paymentMethod === 'crypto') them('FIN_CRYPTO_TRANSFER', 'b2b:crypto');
    if (tx.paymentMethod === 'gift_card') them('FIN_GIFT_CARD_PAYMENT', 'b2b:gift_card');
    if (tx.paymentMethod === 'cash_courier') them('FIN_CASH_COURIER', 'b2b:cash_courier');
  }

  // Đối chiếu mã băm SHA-256 người nhận với danh sách cộng đồng đã duyệt (nếu được truyền vào)
  let communityHashMatched = false;
  let daKiemHashThanhCong = false;
  let hashLookupFailed = false;
  if (coHashHopLe) {
    const h = tx.recipientHashSha256.trim().toLowerCase();
    if (typeof tuyChon.kiemHashCongDong === 'function') {
      try {
        const kqHash = tuyChon.kiemHashCongDong(h);
        if (kqHash && typeof kqHash === 'object' && kqHash.hopLe !== false) {
          daKiemHashThanhCong = true;
          daKiem.push('hash_stk_cong_dong');
          if (!coTxKhacHash) daKiem.push('ngu_canh_giao_dich');
          if (kqHash.trung === true) {
            communityHashMatched = true;
            them('FIN_TRANSFER_REQUEST', 'b2b:communityHashMatched');
            them('FIN_RECIPIENT_NAME_MISMATCH', 'b2b:communityHashMatched');
          }
        } else {
          hashLookupFailed = true;
        }
      } catch {
        // §6.7: lỗi tra phụ không làm gãy đánh giá chính nhưng phải báo chuaKiem
        hashLookupFailed = true;
      }
    } else {
      hashLookupFailed = true;
    }
  }

  // ── Nhóm nhận thức / cuộc gọi / thiết bị ──
  if (flags.activePhoneCall === true) them('MAN_KEEP_CALL_ACTIVE', 'b2b:activePhoneCall');
  if (flags.screenShareOrRemoteAppActive === true) {
    them('DEV_SCREEN_SHARE_BANKING', 'b2b:screenShareOrRemoteAppActive');
    them('DEV_REMOTE_CONTROL_APP', 'b2b:screenShareOrRemoteAppActive');
  }
  if (flags.accessibilityServiceSuspected === true) them('DEV_ACCESSIBILITY_PERMISSION', 'b2b:accessibilityServiceSuspected');
  if (flags.unknownApkRecentlyInstalled === true) them('DEV_INSTALL_APK_UNKNOWN', 'b2b:unknownApkRecentlyInstalled');
  if (flags.callerClaimsAuthorityOrPolice === true) them('ID_AUTHORITY_IMPERSONATION', 'b2b:callerClaimsAuthorityOrPolice');
  if (flags.callerClaimsBankOrTechSupport === true) {
    them('ID_BANK_IMPERSONATION', 'b2b:callerClaimsBankOrTechSupport');
    them('ID_TECH_SUPPORT_IMPERSONATION', 'b2b:callerClaimsBankOrTechSupport');
  }
  if (flags.callerClaimsFamilyEmergency === true) them('ID_FAMILY_EMERGENCY_THIRD_PARTY', 'b2b:callerClaimsFamilyEmergency');
  if (flags.urgencyOrDeadlinePressure === true) them('MAN_URGENCY', 'b2b:urgencyOrDeadlinePressure');
  if (flags.fearOrArrestThreat === true) them('MAN_FEAR_THREAT', 'b2b:fearOrArrestThreat');
  if (flags.secrecyOrIsolationRequested === true) {
    them('MAN_SECRECY', 'b2b:secrecyOrIsolationRequested');
    them('MAN_ISOLATION', 'b2b:secrecyOrIsolationRequested');
  }
  if (flags.askedForOtpOrPin === true) them('CRED_OTP_SHARE', 'b2b:askedForOtpOrPin');
  if (flags.askedToConfirmByThirdParty === true) them('MAN_COVER_STORY', 'b2b:askedToConfirmByThirdParty');

  // Khi đang giao dịch dưới sức ép/mạo danh trong cuộc gọi, giao dịch đang khởi tạo chính là FIN_TRANSFER_REQUEST.
  const coEpBuocHoacMaoDanh = flags.callerClaimsAuthorityOrPolice === true
    || flags.callerClaimsBankOrTechSupport === true
    || flags.callerClaimsFamilyEmergency === true
    || flags.fearOrArrestThreat === true
    || flags.secrecyOrIsolationRequested === true
    || flags.askedForOtpOrPin === true
    || flags.askedToConfirmByThirdParty === true
    || (flags.activePhoneCall === true && flags.urgencyOrDeadlinePressure === true);
  if (coEpBuocHoacMaoDanh || tx.transferUnderExternalDirection === true) {
    them('FIN_TRANSFER_REQUEST', 'b2b:coercedTransferContext');
  }

  // Cho phép đối tác truyền thêm SIGNAL_ID hợp lệ đã trích cục bộ (chỉ thêm, không bao giờ trừ §4.2).
  let soExtraHopLe = 0;
  if (Array.isArray(body.extraSignals)) {
    for (const s of body.extraSignals.slice(0, 20)) {
      const id = typeof s === 'string' ? s : s?.id;
      const state = typeof s === 'string' ? 'present' : s?.state;
      if (state === 'present' && typeof id === 'string' && laTinHieu(id)) {
        them(id, `b2b:extra:${id}`);
        soExtraHopLe += 1;
      }
    }
  }

  const signals = [...tinHieuMap.values()];
  const kq = decide(signals);
  const yeuCauDuaBiMat = signals.some((s) => ['CRED_OTP_SHARE', 'CRED_PASSWORD_PIN', 'CRED_CARD_SECRET'].includes(s.id));
  const recoveryContext = flags.recoveryContext === true;
  const overrides = evaluateOverrides(
    signals.map((s) => s.id),
    { recoveryContext, yeuCauDuaBiMat },
  );

  let riskLabel = kq.riskLabel;
  if (overrides.length > 0) riskLabel = 'HIGH';

  const chuaKiem = [];
  if (flags.activePhoneCall === true || flags.callerClaimsAuthorityOrPolice === true || flags.callerClaimsBankOrTechSupport === true) {
    chuaKiem.push('chua_nghe_duoc_cuoc_goi');
  }
  if (hashLookupFailed) {
    chuaKiem.push('khong_kiem_duoc_hash_stk_cong_dong');
  }
  chuaKiem.push('khong_co_noi_dung_tin_nhan');
  chuaKiem.push('ai_khong_chay');

  // §4.3 — Ngữ cảnh rỗng hoặc không có trường giao dịch/nhận thức hợp lệ (vd. { foo: 1 }) KHÔNG được trả CHUA_THAY.
  const duLieuRong = !coTxKhacHash && !daKiemHashThanhCong && !coCogActionable && soExtraHopLe === 0;
  if (duLieuRong) {
    if (!chuaKiem.includes('noi_dung_qua_ngan')) chuaKiem.push('noi_dung_qua_ngan');
    if (riskLabel === 'NO_SIGNS_FOUND') riskLabel = 'SUSPICIOUS';
  }

  const canThiep = duLieuRong && overrides.length === 0
    ? 'VERIFY_PATH'
    : chonMuc({
      score: kq.score,
      overrides,
      caseContext: recoveryContext ? { outcome: 'recovery' } : null,
    });

  const nhan = nhanHopDong(riskLabel);
  const pauseAction = mapPauseAction(canThiep);
  const auditId = `b2b_${crypto.randomUUID()}`;

  return {
    ok: true,
    status: 200,
    auditId,
    partnerId,
    declaredPartnerId,
    channel,
    response: {
      auditId,
      nhan,
      riskLabel,
      canThiep,
      maLyDo: kq.maLyDo,
      daKiem,
      chuaKiem,
      aiDaChay: false,
      decisionBasis: 'FIXED_SAFETY_RULES_ONLY',
      maGiaiThich: 'ai_bat_co_luat_quyet_dinh',
      score: kq.score,
      overrides,
      appliedSynergies: kq.appliedSynergies.map((s) => s.id),
      communityHashMatched,
      pauseSeconds: pauseAction.pauseSeconds,
      requiresPause: pauseAction.requiresPause,
      recommendedFriction: pauseAction.recommendedFriction,
      alwaysShowExitOption: true,
      alwaysShowExitCode: MA_GIAM_SAT_LOI_RA,
      qd2345Alignment: {
        ...CANH_BAO_PHAP_LY_QD2345,
        amountBucket,
        exceedsQd2345SingleThreshold: exceedsQd2345Single,
        exceedsQd2345DailyThreshold: exceedsQd2345Daily,
        biometricVerifiedByPartner: qd2345BiometricVerified,
      },
    },
  };
}

/**
 * Factory tạo Express Router cho B2B2C Cognitive Pause API.
 * Luôn dùng ngăn giới hạn tần suất riêng biệt (không dùng chung `chanPhanTich` công khai)
 * và xác thực API key đối tác khi chạy production hoặc khi cấu hình `B2B_API_KEYS` / `verifyPartnerKey`.
 */
function taoRouterB2bCognitive({
  chanB2b,
  chanDoc,
  kiemHashCongDong,
  KP,
  ghiAudit,
  apiKeys,
  verifyPartnerKey,
  requireApiKey,
  rateLimitMax = 300,
  rateLimitWindowMs = 60_000,
} = {}) {
  const router = express.Router();
  const passThrough = (req, res, next) => next();
  const mwDoc = typeof chanDoc === 'function' ? chanDoc : passThrough;
  const mwB2bLimiter = typeof chanB2b === 'function'
    ? chanB2b
    : taoGioiHanB2b({ max: rateLimitMax, windowMs: rateLimitWindowMs });

  const mwXacThucDoiTac = async (req, res, next) => {
    const danhSachKhoa = napKhoaDoiTacB2b(apiKeys !== undefined ? apiKeys : process.env.B2B_API_KEYS);
    const batBuocXacThuc = requireApiKey === true
      || process.env.NODE_ENV === 'production'
      || danhSachKhoa.length > 0
      || typeof verifyPartnerKey === 'function';

    if (!batBuocXacThuc) {
      req.b2bPartner = { verified: false, partnerId: 'dev_unauthenticated', keyId: null };
      return next();
    }

    const khoaGuiLen = trichKhoaTuReq(req);
    if (!khoaGuiLen) {
      return res.status(401).json({ ok: false, maLoi: 'B2B_UNAUTHORIZED' });
    }

    if (typeof verifyPartnerKey === 'function') {
      try {
        const kq = await verifyPartnerKey(req, khoaGuiLen);
        if (kq === true || typeof kq === 'string' || (kq && typeof kq === 'object' && kq.ok === true)) {
          const pId = typeof kq === 'string'
            ? chuanHoaMaDoiTac(kq)
            : chuanHoaMaDoiTac(kq?.partnerId, `key_${sha256Buffer(khoaGuiLen).toString('hex').slice(0, 8)}`);
          const kId = (kq && typeof kq === 'object' && typeof kq.keyId === 'string')
            ? kq.keyId
            : sha256Buffer(khoaGuiLen).toString('hex').slice(0, 12);
          req.b2bPartner = { verified: true, partnerId: pId, keyId: kId };
          return next();
        }
        return res.status(401).json({ ok: false, maLoi: 'B2B_UNAUTHORIZED' });
      } catch {
        return res.status(401).json({ ok: false, maLoi: 'B2B_UNAUTHORIZED' });
      }
    }

    if (danhSachKhoa.length === 0) {
      return res.status(401).json({ ok: false, maLoi: 'B2B_UNAUTHORIZED' });
    }

    const hashGui = sha256Buffer(khoaGuiLen);
    let khopMuc = null;
    for (const muc of danhSachKhoa) {
      if (crypto.timingSafeEqual(hashGui, muc.keyHashBuf)) {
        khopMuc = muc;
      }
    }
    if (!khopMuc) {
      return res.status(401).json({ ok: false, maLoi: 'B2B_UNAUTHORIZED' });
    }

    req.b2bPartner = { verified: true, partnerId: khopMuc.partnerId, keyId: khopMuc.keyId };
    return next();
  };

  router.get('/schema-info', mwDoc, (req, res) => {
    res.json({
      ok: true,
      apiVersion: 'b2b-cognitive-v1',
      regulations: CANH_BAO_PHAP_LY_QD2345.regulationRefs,
      riskEnums: ['CAO', 'NGHI_NGO', 'CHUA_THAY'],
      interventionEnums: ['TRUST_RECEIPT', 'VERIFY_PATH', 'PAUSE_60S', 'PROTECTED_CRITICAL', 'RECOVERY'],
      allowedAmountBuckets: [...KHOANG_TIEN_HOP_LE],
      allowedChannels: [...KENH_DOI_TAC],
      zeroPiiEnforced: true,
      biometricNeverLowersRisk: true,
    });
  });

  router.post('/cognitive-check', mwXacThucDoiTac, mwB2bLimiter, async (req, res) => {
    try {
      const kq = danhGiaB2bCognitive(req.body, {
        kiemHashCongDong,
        verifiedPartnerId: req.b2bPartner?.verified ? req.b2bPartner.partnerId : null,
      });
      if (!kq.ok) {
        return res.status(kq.status).json({
          ok: false,
          maLoi: kq.maLoi,
          ...(kq.truongCam ? { truongCam: kq.truongCam } : {}),
        });
      }

      // Audit tối giản §6.9 (gắn đúng partnerId đã xác thực từ server, tuyệt đối không lưu PII).
      const auditPayload = {
        auditId: kq.auditId,
        luc: Date.now(),
        partnerId: kq.partnerId,
        partnerVerified: req.b2bPartner?.verified === true,
        channel: kq.channel,
        nhan: kq.response.nhan,
        canThiep: kq.response.canThiep,
        maLyDo: kq.response.maLyDo,
        pauseSeconds: kq.response.pauseSeconds,
        qd2345BiometricVerified: kq.response.qd2345Alignment.biometricVerifiedByPartner,
      };
      if (typeof ghiAudit === 'function') {
        void Promise.resolve(ghiAudit(auditPayload)).catch(() => {});
      } else if (KP && typeof KP.khoChung === 'function') {
        void KP.khoChung()
          .then((kho) => (typeof kho?.themAudit === 'function' ? kho.themAudit({ loai: 'b2b_cognitive', ...auditPayload }) : null))
          .catch(() => {});
      }

      return res.json(kq.response);
    } catch {
      return res.status(500).json({ ok: false, maLoi: 'LOI_MAY_CHU' });
    }
  });

  return router;
}

module.exports = {
  taoRouterB2bCognitive,
  danhGiaB2bCognitive,
  quantizeAmountVnd,
  timTruongCamB2b,
  napKhoaDoiTacB2b,
  taoGioiHanB2b,
  KHOANG_TIEN_HOP_LE,
  KENH_DOI_TAC,
  PHUONG_THUC_THANH_TOAN,
  CANH_BAO_PHAP_LY_QD2345,
};
