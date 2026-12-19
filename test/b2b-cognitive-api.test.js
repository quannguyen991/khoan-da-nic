'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const crypto = require('node:crypto');

const { taoRouterB2bCognitive, danhGiaB2bCognitive } = require('../backend/src/routes/b2b-cognitive-routes');

describe('B2B2C Cognitive Pause API (/api/b2b/cognitive-check)', () => {
  let server;
  let goc;
  const auditLogs = [];

  before(async () => {
    const app = express();
    app.use(express.json());
    const knownBadHash = crypto.createHash('sha256').update('012345678999').digest('hex');
    app.use('/api/b2b', taoRouterB2bCognitive({
      kiemHashCongDong: (h) => ({ hopLe: true, trung: h === knownBadHash }),
      ghiAudit: (entry) => { auditLogs.push(entry); },
    }));
    server = app.listen(0);
    await new Promise((r) => server.once('listening', r));
    goc = `http://127.0.0.1:${server.address().port}`;
  });

  after(() => server?.close());

  it('từ chối thẳng 400 nếu đối tác gửi PII thô (OTP, số tài khoản, CCCD, số điện thoại, nội dung tin)', async () => {
    for (const badBody of [
      { transactionMeta: { otp: '123456' } },
      { soTaiKhoan: '012345678999' },
      { cognitiveFlags: { cccd: '001090000123' } },
      { vanBan: 'Chuyển tiền ngay' },
      { phoneNumber: '0987654321' },
    ]) {
      const r = await fetch(`${goc}/api/b2b/cognitive-check`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(badBody),
      });
      assert.equal(r.status, 400);
      const d = await r.json();
      assert.equal(d.ok, false);
      assert.equal(d.maLoi, 'CHI_NHAN_METADATA_AN_DANH');
    }
  });

  it('§4.2 & QĐ 2345: xác thực sinh trắc học (qd2345BiometricVerified=true) KHÔNG BAO GIỜ hạ mức rủi ro lừa đảo', async () => {
    const payloadCoBan = {
      partnerId: 'bank_demo',
      channel: 'mobile_banking',
      transactionMeta: {
        amountBucket: 'TREN_50TR',
        exceedsQd2345SingleThreshold: true,
        isNewRecipient: true,
      },
      cognitiveFlags: {
        activePhoneCall: true,
        callerClaimsAuthorityOrPolice: true,
        fearOrArrestThreat: true,
        secrecyOrIsolationRequested: true,
      },
    };

    const r1 = await fetch(`${goc}/api/b2b/cognitive-check`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payloadCoBan),
    });
    const d1 = await r1.json();

    const r2 = await fetch(`${goc}/api/b2b/cognitive-check`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        ...payloadCoBan,
        transactionMeta: { ...payloadCoBan.transactionMeta, qd2345BiometricVerified: true },
        verifiedRelationship: true,
        verifiedChannel: true,
        forceSafe: true,
      }),
    });
    const d2 = await r2.json();

    assert.equal(r1.status, 200);
    assert.equal(r2.status, 200);
    assert.equal(d1.nhan, 'CAO');
    assert.equal(d1.canThiep, 'PROTECTED_CRITICAL');
    assert.equal(d2.nhan, 'CAO');
    assert.equal(d2.canThiep, 'PROTECTED_CRITICAL');
    assert.equal(d2.score, d1.score);
    assert.equal(d2.pauseSeconds, 60);
    assert.equal(d2.requiresPause, true);
    assert.equal(d2.alwaysShowExitOption, true);
    assert.equal(d2.alwaysShowExitCode, 'toi_on_khong_co_gi_nguy_hiem');
    assert.equal(d2.qd2345Alignment.biometricVerifiedByPartner, true);
    assert.equal(d2.qd2345Alignment.biometricDoesNotLowerCognitiveRisk, true);
    assert.ok(d2.chuaKiem.includes('chua_nghe_duoc_cuoc_goi'));
    assert.equal(d2.aiDaChay, false);
  });

  it('§4.1 & §4.3: ngữ cảnh rỗng không được trả CHUA_THAY; giao dịch thường trả CHUA_THAY (không có "Safe"/"An toàn")', async () => {
    const emptyRes = await fetch(`${goc}/api/b2b/cognitive-check`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });
    const emptyData = await emptyRes.json();
    assert.equal(emptyRes.status, 200);
    assert.equal(emptyData.nhan, 'NGHI_NGO');
    assert.ok(emptyData.chuaKiem.includes('noi_dung_qua_ngan'));

    const routineRes = await fetch(`${goc}/api/b2b/cognitive-check`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        partnerId: 'wallet_demo',
        transactionMeta: { amountBucket: 'TU_1_DEN_10TR', isNewRecipient: true },
        cognitiveFlags: { activePhoneCall: false },
      }),
    });
    const routineData = await routineRes.json();
    assert.equal(routineData.nhan, 'CHUA_THAY');
    assert.equal(routineData.riskLabel, 'NO_SIGNS_FOUND');
    assert.equal(routineData.canThiep, 'TRUST_RECEIPT');
    assert.equal(routineData.pauseSeconds, 0);
    assert.doesNotMatch(JSON.stringify(routineData), /\bSafe\b|"An toàn"/);
  });

  it('đối chiếu hash SHA-256 người nhận với danh sách cộng đồng chỉ làm tăng cảnh giác và kiểm GET /schema-info', async () => {
    const badHash = crypto.createHash('sha256').update('012345678999').digest('hex');
    const r = await fetch(`${goc}/api/b2b/cognitive-check`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        transactionMeta: {
          amountVnd: 15_000_000,
          recipientHashSha256: badHash,
        },
        cognitiveFlags: { activePhoneCall: true },
      }),
    });
    const d = await r.json();
    assert.equal(r.status, 200);
    assert.equal(d.communityHashMatched, true);
    assert.ok(d.maLyDo.includes('FIN_RECIPIENT_NAME_MISMATCH'));
    assert.equal(d.qd2345Alignment.amountBucket, 'TU_10_DEN_50TR');
    assert.equal(d.qd2345Alignment.exceedsQd2345SingleThreshold, true);

    const schemaRes = await fetch(`${goc}/api/b2b/schema-info`);
    const schema = await schemaRes.json();
    assert.equal(schemaRes.status, 200);
    assert.equal(schema.zeroPiiEnforced, true);
    assert.equal(schema.biometricNeverLowersRisk, true);
    assert.deepEqual(schema.riskEnums, ['CAO', 'NGHI_NGO', 'CHUA_THAY']);
    assert.ok(auditLogs.length >= 1);
    assert.equal(JSON.stringify(auditLogs).includes('15000000'), false);
  });

  it('hàm thuần danhGiaB2bCognitive xử lý màn hình điều khiển từ xa / screen share thành PROTECTED_CRITICAL', () => {
    const res = danhGiaB2bCognitive({
      cognitiveFlags: { screenShareOrRemoteAppActive: true },
    });
    assert.equal(res.ok, true);
    assert.equal(res.response.nhan, 'CAO');
    assert.equal(res.response.canThiep, 'PROTECTED_CRITICAL');
    assert.ok(res.response.overrides.includes('CO-02'));
    assert.ok(res.response.overrides.includes('CO-04'));
  });

  it('§4.3: transactionMeta tối giản / không có trường hợp lệ (vd. { foo: 1 }) phải sàn NGHI_NGO + VERIFY_PATH', async () => {
    for (const payload of [
      { transactionMeta: { foo: 1 } },
      { cognitiveFlags: { unknownFlag: true } },
      { transactionMeta: { qd2345BiometricVerified: true } },
    ]) {
      const r = await fetch(`${goc}/api/b2b/cognitive-check`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      assert.equal(r.status, 200);
      const d = await r.json();
      assert.equal(d.nhan, 'NGHI_NGO');
      assert.equal(d.canThiep, 'VERIFY_PATH');
      assert.ok(d.chuaKiem.includes('noi_dung_qua_ngan'));
      assert.deepEqual(d.daKiem, []);
    }
  });

  it('xác thực API key đối tác & ngăn giới hạn tần suất B2B độc lập', async () => {
    const partnerAudits = [];
    const authApp = express();
    authApp.use(express.json());
    authApp.use('/api/b2b', taoRouterB2bCognitive({
      apiKeys: 'bank_alpha:secret-alpha-01,wallet_beta:secret-beta-02',
      rateLimitMax: 2,
      rateLimitWindowMs: 60_000,
      ghiAudit: (entry) => { partnerAudits.push(entry); },
    }));
    const authSrv = authApp.listen(0);
    await new Promise((r) => authSrv.once('listening', r));
    const authUrl = `http://127.0.0.1:${authSrv.address().port}`;
    try {
      const unauth = await fetch(`${authUrl}/api/b2b/cognitive-check`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ transactionMeta: { amountBucket: 'DUOI_1TR' } }),
      });
      assert.equal(unauth.status, 401);
      const badKey = await fetch(`${authUrl}/api/b2b/cognitive-check`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': 'wrong-key' },
        body: JSON.stringify({ transactionMeta: { amountBucket: 'DUOI_1TR' } }),
      });
      assert.equal(badKey.status, 401);

      const ok1 = await fetch(`${authUrl}/api/b2b/cognitive-check`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': 'secret-alpha-01' },
        body: JSON.stringify({
          partnerId: 'spoofed_other_bank',
          transactionMeta: { amountBucket: 'DUOI_1TR', isNewRecipient: true },
        }),
      });
      assert.equal(ok1.status, 200);
      assert.equal(partnerAudits[0].partnerId, 'bank_alpha');
      assert.equal(partnerAudits[0].partnerVerified, true);

      const ok2 = await fetch(`${authUrl}/api/b2b/cognitive-check`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer secret-alpha-01' },
        body: JSON.stringify({ transactionMeta: { amountBucket: 'DUOI_1TR' } }),
      });
      assert.equal(ok2.status, 200);

      // Lượt thứ 3 cùng khoá Alpha bị 429 RATE_LIMITED, nhưng khoá Beta vẫn 200 bình thường
      const blockedAlpha = await fetch(`${authUrl}/api/b2b/cognitive-check`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': 'secret-alpha-01' },
        body: JSON.stringify({ transactionMeta: { amountBucket: 'DUOI_1TR' } }),
      });
      assert.equal(blockedAlpha.status, 429);

      const okBeta = await fetch(`${authUrl}/api/b2b/cognitive-check`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': 'secret-beta-02' },
        body: JSON.stringify({ transactionMeta: { amountBucket: 'DUOI_1TR' } }),
      });
      assert.equal(okBeta.status, 200);
    } finally {
      authSrv.close();
    }
  });
});

describe('Tích hợp đầy đủ các router Phase B trên backend/server.js', () => {
  let svServer;
  let svGoc;
  let tmpMauThatDir;

  before(async () => {
    const fs = require('node:fs');
    const os = require('node:os');
    const path = require('node:path');
    process.env.KHOAN_DA_KHONG_GOI_AI = '1';
    tmpMauThatDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kd-mau-that-'));
    process.env.KHOAN_DA_MAU_THAT_CHO_DUYET_DIR = tmpMauThatDir;
    const { app } = require('../backend/server');
    svServer = app.listen(0);
    await new Promise((r) => svServer.once('listening', r));
    svGoc = `http://127.0.0.1:${svServer.address().port}`;
  });

  after(() => {
    const fs = require('node:fs');
    delete process.env.KHOAN_DA_MAU_THAT_CHO_DUYET_DIR;
    svServer?.close();
    if (tmpMauThatDir) fs.rmSync(tmpMauThatDir, { recursive: true, force: true });
  });

  it('gọi được /healthz, /api/b2b/cognitive-check, /api/shield/*, /api/intel/* và /api/mau-that/dong-gop qua server.js', async () => {
    const h = await fetch(`${svGoc}/healthz`);
    assert.equal(h.status, 200);

    const b2b = await fetch(`${svGoc}/api/b2b/cognitive-check`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://localhost' },
      body: JSON.stringify({
        transactionMeta: { amountBucket: 'TREN_50TR', qd2345BiometricVerified: true, isSafeAccountClaim: true },
        cognitiveFlags: { activePhoneCall: true },
      }),
    });
    assert.equal(b2b.status, 200);
    assert.equal(b2b.headers.get('access-control-allow-origin'), 'https://localhost');
    const b2bBody = await b2b.json();
    assert.equal(b2bBody.nhan, 'CAO');
    assert.equal(b2bBody.canThiep, 'PROTECTED_CRITICAL');

    const shield = await fetch(`${svGoc}/api/shield/kiem-tra-truoc-khi-di`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        loaiSuKien: 'di_hoi_thao',
        traLoi: {
          khong_noi_voi_gia_dinh: true,
          co_xe_don_hoac_noi_kin: true,
          mang_tien_hoac_ky_giay_to: true,
          bi_thuc_ep_trong_ngay: true,
        },
      }),
    });
    assert.equal(shield.status, 200);
    const shieldBody = await shield.json();
    assert.equal(shieldBody.nhan, 'CAO');

    const intel = await fetch(`${svGoc}/api/intel/hieu-chinh/tong-hop`);
    assert.equal(intel.status, 200);

    // §12: từ chối nếu userConsent !== true
    const mauTuChoi = await fetch(`${svGoc}/api/mau-that/dong-gop`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ userConsent: false, text: 'Gọi số 0987654321 chuyển tiền' }),
    });
    assert.equal(mauTuChoi.status, 400);

    const mauChapNhan = await fetch(`${svGoc}/api/mau-that/dong-gop`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        userConsent: true,
        feedbackType: 'dong_gop_mau',
        text: 'Gọi số 0987654321 chuyển vào STK 1903 4567 8901 23',
      }),
    });
    assert.equal(mauChapNhan.status, 202);
    const mauBody = await mauChapNhan.json();
    assert.equal(mauBody.saved, true);
    assert.equal(mauBody.daCheMauCoBan, true);

    // §6.10: quá 5000 ký tự -> 400 INPUT_TOO_LONG; quá 32KB -> 413 FILE_TOO_LARGE
    const mauQuaDai = await fetch(`${svGoc}/api/mau-that/dong-gop`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ userConsent: true, feedbackType: 'dong_gop_mau', text: 'a'.repeat(5001) }),
    });
    assert.equal(mauQuaDai.status, 400);
    assert.equal((await mauQuaDai.json()).maLoi, 'INPUT_TOO_LONG');

    const mauQua32Kb = await fetch(`${svGoc}/api/mau-that/dong-gop`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ userConsent: true, feedbackType: 'dong_gop_mau', text: 'a'.repeat(35_000) }),
    });
    assert.equal(mauQua32Kb.status, 413);
    assert.equal((await mauQua32Kb.json()).maLoi, 'FILE_TOO_LARGE');

    // Dùng chung quanLyThuKy giữa /api/shield/co-pilot/* và /api/thu-ky/*
    const cpStart = await fetch(`${svGoc}/api/shield/co-pilot/bat-dau`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ soNguoiGoi: '0912345678', giaLap: true }),
    });
    assert.equal(cpStart.status, 200);
    const cpData = await cpStart.json();
    assert.ok(cpData.phien?.id);
    assert.ok(cpData.token);

    const cpTurn = await fetch(`${svGoc}/api/shield/co-pilot/${cpData.phien.id}/luot`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-thu-ky-session': cpData.token },
      body: JSON.stringify({ loiNoi: 'Công an yêu cầu chuyển tiền ngay' }),
    });
    assert.equal(cpTurn.status, 200);

    const cpEnd = await fetch(`${svGoc}/api/shield/co-pilot/${cpData.phien.id}/ket-thuc`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-thu-ky-session': cpData.token },
      body: JSON.stringify({ lang: 'vi' }),
    });
    assert.equal(cpEnd.status, 200);

    const tkList = await fetch(`${svGoc}/api/thu-ky/cuoc-goi`, {
      headers: { 'x-thu-ky-session': cpData.token },
    });
    assert.equal(tkList.status, 200);
    const tkBody = await tkList.json();
    assert.ok(Array.isArray(tkBody.danhSach) && tkBody.danhSach.some((p) => p.id === cpData.phien.id));

    // /api/detect/ung-dung chuyển tiếp quyenYeuCau & docDuocQuyen
    const udlRes = await fetch(`${svGoc}/api/detect/ung-dung`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        goi: 'com.test.remote',
        installer: null,
        docDuocQuyen: true,
        quyenYeuCau: ['android.permission.BIND_ACCESSIBILITY_SERVICE', 'android.permission.SYSTEM_ALERT_WINDOW'],
      }),
    });
    assert.equal(udlRes.status, 200);
    const udlBody = await udlRes.json();
    assert.equal(udlBody.nhan, 'CAO');
  });

  it('§4.3: hash-only request khi thiếu hoặc lỗi kiemHashCongDong không được ghi hash_stk_cong_dong vào daKiem và phải sàn NGHI_NGO + VERIFY_PATH', () => {
    const hashThuNghiem = crypto.createHash('sha256').update('999888777666').digest('hex');

    const kqThieuLookup = danhGiaB2bCognitive({
      transactionMeta: { recipientHashSha256: hashThuNghiem },
    });
    assert.equal(kqThieuLookup.ok, true);
    assert.equal(kqThieuLookup.response.nhan, 'NGHI_NGO');
    assert.equal(kqThieuLookup.response.canThiep, 'VERIFY_PATH');
    assert.equal(kqThieuLookup.response.daKiem.includes('hash_stk_cong_dong'), false);
    assert.equal(kqThieuLookup.response.daKiem.includes('ngu_canh_giao_dich'), false);
    assert.ok(kqThieuLookup.response.chuaKiem.includes('khong_kiem_duoc_hash_stk_cong_dong'));
    assert.ok(kqThieuLookup.response.chuaKiem.includes('noi_dung_qua_ngan'));

    const kqNemLoi = danhGiaB2bCognitive(
      { transactionMeta: { recipientHashSha256: hashThuNghiem } },
      { kiemHashCongDong: () => { throw new Error('db offline'); } },
    );
    assert.equal(kqNemLoi.ok, true);
    assert.equal(kqNemLoi.response.nhan, 'NGHI_NGO');
    assert.equal(kqNemLoi.response.canThiep, 'VERIFY_PATH');
    assert.equal(kqNemLoi.response.daKiem.includes('hash_stk_cong_dong'), false);
    assert.equal(kqNemLoi.response.daKiem.includes('ngu_canh_giao_dich'), false);
    assert.ok(kqNemLoi.response.chuaKiem.includes('khong_kiem_duoc_hash_stk_cong_dong'));
    assert.ok(kqNemLoi.response.chuaKiem.includes('noi_dung_qua_ngan'));

    const kqKhongHopLe = danhGiaB2bCognitive(
      { transactionMeta: { recipientHashSha256: hashThuNghiem } },
      { kiemHashCongDong: () => ({ hopLe: false, trung: false }) },
    );
    assert.equal(kqKhongHopLe.ok, true);
    assert.equal(kqKhongHopLe.response.nhan, 'NGHI_NGO');
    assert.equal(kqKhongHopLe.response.canThiep, 'VERIFY_PATH');
    assert.equal(kqKhongHopLe.response.daKiem.includes('hash_stk_cong_dong'), false);
    assert.equal(kqKhongHopLe.response.daKiem.includes('ngu_canh_giao_dich'), false);
    assert.ok(kqKhongHopLe.response.chuaKiem.includes('khong_kiem_duoc_hash_stk_cong_dong'));
  });
});
