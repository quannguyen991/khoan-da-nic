'use strict';
/**
 * HỒ SƠ 72 GIỜ XUẤT BẢN IN / JSON — gói báo cáo công an & ngân hàng sau sự cố.
 *
 * Ràng buộc bất biến:
 *  - §6.9: KHÔNG BAO GIỜ lưu trữ hay trả ra nội dung tin nhắn thô, OTP, PIN, CVV,
 *    mật khẩu, số tài khoản đầy đủ hay số điện thoại cá nhân chưa che.
 *  - §4.1 & §11: KHÔNG dùng nhãn "An toàn" / "Safe"; KHÔNG hứa "lấy lại được tiền"
 *    hay "giờ vàng" / "golden window". Chỉ dùng khung "làm tăng khả năng xử lý"
 *    và ghi rõ đây là công cụ hỗ trợ quyết định, không thay công an/ngân hàng.
 *  - §4.3: KHÔNG bỏ qua `chuaKiem` hay trạng thái `aiDaChay === false`.
 *  - §2B.5: Danh bạ số tổng đài ngân hàng CHỈ đọc từ `verified-institution-registry.js`
 *    (mục đã duyệt kèm `sourceUrl` & `verifiedAt`). Không bịa số.
 *  - Hàm thuần, không ghi dữ liệu xuống máy chủ.
 */

const crypto = require('node:crypto');
const { theoNuoc, trangThaiDanhBa } = require('./analysis/verified-institution-registry');
const { layKeHoachPhucHoi } = require('./analysis/recovery-adapters');
const { GIAI_DOAN, suyGiaiDoan } = require('./journey-engine');
const { RISK_LABELS } = require('./risk-labels');
const { laTinHieu } = require('./analysis/signal-registry');

const THOI_HAN_72H_GIO = 72;
const MOT_GIO_MS = 3_600_000;
const MOC_NHAC_GIO = Object.freeze([2, 24, 48, 72]);

const NHAN_HOP_LE = new Set(['CAO', 'NGHI_NGO', 'CHUA_THAY']);
const KENH_HOP_LE = new Set(['sms', 'call', 'zalo', 'web', 'qr', 'app', 'offline', 'khac']);

const NHAN_TRONG_GOI = Object.freeze({
  CAO: Object.freeze({ vi: RISK_LABELS.HIGH.vi, en: RISK_LABELS.HIGH.en }),
  NGHI_NGO: Object.freeze({ vi: RISK_LABELS.SUSPICIOUS.vi, en: RISK_LABELS.SUSPICIOUS.en }),
  CHUA_THAY: Object.freeze({ vi: RISK_LABELS.NO_SIGNS_FOUND.vi, en: RISK_LABELS.NO_SIGNS_FOUND.en }),
});

const GIAI_DOAN_NHAN = Object.freeze({
  tiep_can: { vi: 'Tiếp cận ban đầu', en: 'Initial contact' },
  tao_long_tin: { vi: 'Dựng danh nghĩa / tạo lòng tin', en: 'Trust building / impersonation' },
  gay_ap_luc: { vi: 'Gây áp lực / hối thúc / đe doạ', en: 'Pressure / urgency / threat' },
  co_lap: { vi: 'Cô lập / dặn giữ bí mật', en: 'Secrecy / isolation from family' },
  doi_hanh_dong: { vi: 'Yêu cầu chuyển tiền / đọc mã / cài ứng dụng', en: 'Action demand (transfer / code / app)' },
  da_thuc_hien: { vi: 'Đã phát sinh thao tác hoặc chuyển tiền', en: 'Reported user action / transfer' },
  moc_them: { vi: 'Quay lại đòi thêm / giả danh thu hồi', en: 'Follow-up demand / recovery scam' },
  phuc_hoi: { vi: 'Đang xử lý & theo dõi 72 giờ', en: '72-hour recovery watch' },
});

const CHUA_KIEM_NHAN = Object.freeze({
  chua_nghe_duoc_cuoc_goi: {
    vi: 'Chưa nghe được nội dung cuộc gọi thoại',
    en: 'Phone call audio was not heard or verified',
  },
  khong_doc_duoc_anh: {
    vi: 'Có ảnh nhưng chưa đọc được chữ trong ảnh',
    en: 'Image text could not be decoded',
  },
  khong_mo_duoc_link: {
    vi: 'Không tự mở hoặc không kiểm chứng được đường dẫn/QR',
    en: 'Could not open or verify the link or QR integrity',
  },
  ai_khong_chay: {
    vi: 'Lượt này không có AI đọc, chỉ dùng bộ luật cố định',
    en: 'AI did not run on this check; fixed safety rules only',
  },
  tin_tieng_nuoc_ngoai: {
    vi: 'Tin viết bằng tiếng nước ngoài, bộ luật cố định chỉ đọc được một phần',
    en: 'Message in another language; the fixed safety rules read only part of it',
  },
  ai_khong_phan_hoi: {
    vi: 'AI không phản hồi kịp, chỉ dùng bộ luật cố định',
    en: 'AI did not respond in time; fixed safety rules only',
  },
  noi_dung_qua_dai: {
    vi: 'Nội dung dài hơn giới hạn, chỉ đọc phần đầu',
    en: 'Content exceeded length limit; only the start was checked',
  },
  noi_dung_qua_ngan: {
    vi: 'Nội dung quá ngắn để kết luận đầy đủ',
    en: 'Content was too short for a complete conclusion',
  },
  chua_xac_minh_don_vi_tochuc: {
    vi: 'Chưa xác minh độc lập đơn vị tổ chức qua kênh chính thức',
    en: 'Organizing entity has not been independently verified through an official channel',
  },
});

const BUOC_BAO_CAO_NHAN = Object.freeze({
  ngung_moi_lien_lac_voi_ben_kia: {
    vi: 'Ngừng trả lời và ngừng mọi liên lạc với bên yêu cầu chuyển tiền.',
    en: 'Stop replying and end all contact with the requesting party.',
  },
  khong_chuyen_them_bat_ky_khoan_nao: {
    vi: 'Không chuyển thêm bất kỳ khoản nào, kể cả phí mở khoá hay phí xác minh.',
    en: 'Do not send any additional money, including unlock or verification fees.',
  },
  goi_ngan_hang_bang_so_in_tren_the: {
    vi: 'Gọi ngay tổng đài ngân hàng bằng số đã xác minh hoặc số in mặt sau thẻ để yêu cầu khoá thẻ/tài khoản tạm thời.',
    en: 'Call your bank immediately using a verified hotline or the number on the back of your card to lock the card/account.',
  },
  yeu_cau_ngan_hang_ghi_nhan_tra_soat: {
    vi: 'Đề nghị nhân viên ngân hàng lập yêu cầu tra soát và ghi nhận mã hồ sơ giao dịch.',
    en: 'Ask the bank agent to log a fraud dispute (tra soát) and record the case reference.',
  },
  chup_lai_toan_bo_tin_nhan_va_bien_lai: {
    vi: 'Giữ lại ảnh chụp màn hình tin nhắn, lịch sử cuộc gọi và biên lai giao dịch trên máy cá nhân để đối chiếu khi trình báo.',
    en: 'Keep screenshots of messages, call logs, and receipts on your own device for reporting.',
  },
  bao_cho_mot_nguoi_than: {
    vi: 'Báo ngay cho một người thân tin cậy cùng hỗ trợ rà soát.',
    en: 'Inform a trusted family member right away so they can help review.',
  },
  trinh_bao_co_quan_chuc_nang_dia_phuong: {
    vi: 'Trình báo cơ quan công an địa phương kèm hồ sơ thời gian và mã tham chiếu.',
    en: 'Report to your local police station with the timeline and reference packet.',
  },
  doi_mat_khau_tren_thiet_bi_khac: {
    vi: 'Nếu nghi máy đã cài app lạ hoặc lộ mã, đổi mật khẩu ngân hàng/email trên một thiết bị khác.',
    en: 'If an unknown app or credential leak is suspected, change passwords from another trusted device.',
  },
  canh_giac_voi_ben_hua_lay_lai_tien: {
    vi: 'Cảnh giác với bất kỳ ai hứa thu hồi tiền nhanh nếu nộp phí trước — đây là dấu hiệu lừa đảo lần hai.',
    en: 'Be cautious of anyone promising money recovery for an upfront fee — that is a common second-wave scam.',
  },
  gui_don_trinh_bao_cong_an_phuong_noi_cu_tru: {
    vi: 'Nộp đơn trình báo trực tiếp tại Công an phường/xã nơi cư trú kèm bản in hồ sơ này.',
    en: 'File a report in person at your local ward/commune police station with this printed packet.',
  },
  yeu_cau_ngan_hang_phong_toa_tai_khoan_nhan: {
    vi: 'Đề nghị ngân hàng phối hợp rà soát khẩn tài khoản nhận theo quy trình nghiệp vụ ngân hàng.',
    en: 'Request your bank to initiate urgent review of the receiving account under banking procedures.',
  },
  to_giac_qua_vneid_5_buoc: {
    vi: 'Tố giác qua VNeID (5 bước): mở Kiến nghị, phản ánh -> Tạo mới -> Điền thông tin vụ việc -> Đính kèm ảnh biên lai từ máy -> Gửi Công an cấp xã/phường.',
    en: 'Report via VNeID (5 steps): open Feedback/Reports -> Create new -> Enter incident details -> Attach receipt images from device -> Submit to local police.',
  },
});

const BUOC_KHOA_THE_KHAN = Object.freeze({
  vi: [
    'Gọi đúng số tổng đài chính thức dưới đây hoặc số in mặt sau thẻ.',
    'Nêu rõ thời điểm giao dịch, mã tham chiếu đã lưu và yêu cầu khoá thẻ / tạm ngưng ngân hàng điện tử khẩn cấp.',
    'Tuyệt đối không đọc mã OTP hay mật khẩu cho bất kỳ cuộc gọi nào gọi đến sau đó.',
  ],
  en: [
    'Call the verified official hotline below or the number printed on the back of your card.',
    'Provide the transfer timestamp and saved reference to request emergency card/e-banking freeze and dispute logging.',
    'Never share OTP codes or passwords with any incoming caller afterwards.',
  ],
});

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sachChuoiNgan(v, toiDa = 80) {
  if (typeof v !== 'string') return null;
  const s = v.replace(/[\r\n\t<>]/g, ' ').replace(/\s+/g, ' ').trim();
  return s ? s.slice(0, toiDa) : null;
}

/** Che thông tin nhạy cảm trước khi xuất báo cáo (không giữ bản thô). */
function cheThongTin(giaTri) {
  const s = sachChuoiNgan(String(giaTri ?? ''), 120);
  if (!s) return null;
  const chiSo = s.replace(/\s+/g, '');
  if (chiSo.length <= 3) return '***';
  if (chiSo.length <= 6) return `${chiSo.slice(0, 1)}***${chiSo.slice(-2)}`;
  return `${chiSo.slice(0, 3)}***${chiSo.slice(-3)}`;
}

/** Băm SHA-256 (64 hex) phục vụ đối chiếu ẩn danh mà không lộ chuỗi gốc. */
function bamThamChieu(giaTri) {
  const s = sachChuoiNgan(String(giaTri ?? ''), 200);
  if (!s) return null;
  return crypto.createHash('sha256').update(s.trim().toLowerCase(), 'utf8').digest('hex');
}

function taoThamChieuAnDanh(loai, giaTriTho) {
  if (giaTriTho && typeof giaTriTho === 'object') {
    const masked = sachChuoiNgan(giaTriTho.masked, 40);
    const sha = typeof giaTriTho.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(giaTriTho.sha256.trim())
      ? giaTriTho.sha256.trim().toLowerCase()
      : null;
    if (!masked && !sha) return null;
    return { loai, masked: masked || '***', sha256: sha };
  }
  let giaTriChuan = giaTriTho;
  if (loai === 'tai_khoan_nhan' && typeof giaTriTho === 'string') {
    const chiChuSo = giaTriTho.replace(/\D/g, '');
    if (chiChuSo) giaTriChuan = chiChuSo;
  }
  const masked = cheThongTin(giaTriChuan);
  const sha256 = bamThamChieu(giaTriChuan);
  if (!masked || !sha256) return null;
  return { loai, masked, sha256 };
}

function chuanHoaMaLyDo(ds) {
  if (!Array.isArray(ds)) return [];
  const ra = [];
  for (const x of ds) {
    if (typeof x !== 'string') continue;
    const s = x.trim();
    if (/^[A-Z][A-Z0-9_]{1,64}$/.test(s) && (laTinHieu(s) || s.startsWith('TK_') || s.startsWith('SK_'))) {
      if (!ra.includes(s)) ra.push(s);
    }
  }
  return ra;
}

function chuanHoaChuaKiem(ds) {
  if (!Array.isArray(ds)) return [];
  const ra = [];
  for (const x of ds) {
    if (typeof x !== 'string') continue;
    const s = x.trim();
    if (/^[a-z0-9_]{2,64}$/.test(s) && !ra.includes(s)) ra.push(s);
  }
  return ra;
}

const MIN_MOC_THOI_GIAN_MS = 1;
const MAX_MOC_THOI_GIAN_MS = 4_102_444_800_000; // 2100-01-01T00:00:00.000Z — tránh RangeError khi Date.toISOString

function chuanHoaMocMs(val, macDinh = null) {
  if (typeof val !== 'number' || !Number.isFinite(val) || val < MIN_MOC_THOI_GIAN_MS) {
    return macDinh;
  }
  return Math.min(Math.trunc(val), MAX_MOC_THOI_GIAN_MS);
}

function toIsoAnToan(ms) {
  const n = chuanHoaMocMs(ms, null);
  if (n === null) return null;
  const d = new Date(n);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function dinhDangGio(ms, lang = 'vi') {
  const n = chuanHoaMocMs(ms, null);
  if (n === null) return '—';
  const d = new Date(n);
  if (Number.isNaN(d.getTime())) return '—';
  const hai = (x) => String(x).padStart(2, '0');
  const ngay = `${hai(d.getDate())}/${hai(d.getMonth() + 1)}/${d.getFullYear()}`;
  const gio = `${hai(d.getHours())}:${hai(d.getMinutes())}`;
  return lang === 'en' ? `${ngay} ${gio}` : `${ngay} lúc ${gio}`;
}

function bacNhan(nhan) {
  if (nhan === 'CAO') return 2;
  if (nhan === 'NGHI_NGO') return 1;
  return 0;
}

/**
 * Dựng gói hồ sơ 72 giờ đã làm sạch (§6.9, §4.1, §4.3, §11, §2B.5).
 * Không ghi bất kỳ dữ liệu nào vào DB/tệp trên máy chủ.
 */
function taoHoSo72hPacket(input = {}) {
  const lang = input.lang === 'en' ? 'en' : 'vi';
  const bayGio = chuanHoaMocMs(input.bayGio, Date.now());
  const recoveryCountry = typeof input.recoveryCountry === 'string' && input.recoveryCountry.trim()
    ? input.recoveryCountry.trim().toUpperCase()
    : 'VN';
  const duongDanhBa = input.supportDirectoryPath;

  // 1. Làm sạch Trust Receipts — tuyệt đối không đọc noiDung / vanBan / rawText / evidence / otp.
  const rawReceipts = Array.isArray(input.trustReceipts) ? input.trustReceipts : [];
  const cacLuotKiem = rawReceipts
    .filter((r) => r && typeof r === 'object')
    .slice(0, 50)
    .map((r, idx) => {
      const luc = chuanHoaMocMs(r.luc, chuanHoaMocMs(r.thoiDiem, bayGio));
      const nhan = NHAN_HOP_LE.has(r.nhan) ? r.nhan : 'CHUA_THAY';
      const maLyDo = chuanHoaMaLyDo(r.maLyDo);
      const chuaKiem = chuanHoaChuaKiem(r.chuaKiem);
      if (r.aiDaChay === false && !chuaKiem.includes('ai_khong_chay')) {
        chuaKiem.push('ai_khong_chay');
      }
      const kenh = KENH_HOP_LE.has(r.kenh) ? r.kenh : 'khac';
      const canThiep = typeof r.canThiep === 'string' && /^[A-Z0-9_]{3,40}$/.test(r.canThiep) ? r.canThiep : null;
      return {
        thuTu: idx + 1,
        luc,
        lucIso: toIsoAnToan(luc),
        kenh,
        nhan,
        nhanHienThi: NHAN_TRONG_GOI[nhan][lang],
        canThiep,
        maLyDo,
        chuaKiem,
        aiDaChay: r.aiDaChay === true,
      };
    })
    .sort((a, b) => a.luc - b.luc);

  // 2. Giai đoạn hành trình (chỉ đánh dấu đã xác nhận khi daXacNhanGop === true theo §6.11).
  const rawTimeline = Array.isArray(input.timelineEvents) ? input.timelineEvents : [];
  const hanhTrinhGiaiDoan = (rawTimeline.length > 0
    ? rawTimeline
      .filter((e) => e && typeof e === 'object')
      .slice(0, 50)
      .map((e) => {
        const luc = chuanHoaMocMs(e.thoiDiem, chuanHoaMocMs(e.luc, bayGio));
        const maLyDo = chuanHoaMaLyDo(e.maLyDo);
        const giaiDoan = GIAI_DOAN.includes(e.giaiDoan) ? e.giaiDoan : suyGiaiDoan(maLyDo);
        return {
          luc,
          lucIso: toIsoAnToan(luc),
          kenh: KENH_HOP_LE.has(e.kenh) ? e.kenh : 'khac',
          giaiDoan,
          tenGiaiDoan: GIAI_DOAN_NHAN[giaiDoan]?.[lang] || giaiDoan,
          maLyDo,
          daXacNhanGop: e.daXacNhanGop === true,
        };
      })
    : cacLuotKiem.map((l) => {
      const giaiDoan = suyGiaiDoan(l.maLyDo);
      return {
        luc: l.luc,
        lucIso: l.lucIso,
        kenh: l.kenh,
        giaiDoan,
        tenGiaiDoan: GIAI_DOAN_NHAN[giaiDoan]?.[lang] || giaiDoan,
        maLyDo: l.maLyDo,
        daXacNhanGop: false,
      };
    })
  ).sort((a, b) => a.luc - b.luc);

  // 3. Tổng hợp nhãn, mã lý do và những thứ chưa kiểm được (§4.3).
  let nhanTongHop = 'CHUA_THAY';
  for (const l of cacLuotKiem) {
    if (bacNhan(l.nhan) > bacNhan(nhanTongHop)) nhanTongHop = l.nhan;
  }
  const maLyDoTongHop = [...new Set([
    ...cacLuotKiem.flatMap((l) => l.maLyDo),
    ...hanhTrinhGiaiDoan.flatMap((h) => h.maLyDo),
  ])];
  const chuaKiemTongHop = [...new Set(cacLuotKiem.flatMap((l) => l.chuaKiem))];
  if (cacLuotKiem.length === 0 && !chuaKiemTongHop.includes('chua_co_luot_kiem_nao')) {
    chuaKiemTongHop.push('chua_co_luot_kiem_nao');
  }

  // 4. Đồng hồ theo dõi 72 giờ (không tự đặt lại, không nói "giờ vàng").
  let theoDoi72h = null;
  const incidentStart = chuanHoaMocMs(input.incidentStartedAt, null);
  if (incidentStart !== null && bayGio >= incidentStart) {
    const daQuaMs = bayGio - incidentStart;
    const tongMs = THOI_HAN_72H_GIO * MOT_GIO_MS;
    const hetHan = daQuaMs >= tongMs;
    theoDoi72h = {
      batDauLuc: incidentStart,
      batDauIso: toIsoAnToan(incidentStart),
      daQuaGio: Math.floor(daQuaMs / MOT_GIO_MS),
      conLaiGio: hetHan ? 0 : Math.max(1, Math.ceil((tongMs - daQuaMs) / MOT_GIO_MS)),
      hetHan,
      mocNhacGio: [...MOC_NHAC_GIO],
    };
  }

  // 5. Thông tin người dùng tự khai (KHÔNG tự điền số 0 khi bỏ trống) + tham chiếu đã che/băm.
  const u = input.userDeclaration && typeof input.userDeclaration === 'object' ? input.userDeclaration : {};
  const soTien = typeof u.soTien === 'number' && Number.isFinite(u.soTien) && u.soTien > 0 ? Math.round(u.soTien) : null;
  const nganHangKhai = sachChuoiNgan(u.nganHang, 80);
  const thoiDiemChuyen = chuanHoaMocMs(u.thoiDiemChuyen, null);

  const thamChieuAnDanh = [];
  const themRef = (loai, gt) => {
    const ref = taoThamChieuAnDanh(loai, gt);
    if (ref) thamChieuAnDanh.push(ref);
  };
  if (u.maGiaoDich) themRef('ma_giao_dich', u.maGiaoDich);
  if (u.taiKhoanNhan) themRef('tai_khoan_nhan', u.taiKhoanNhan);
  if (u.soDienThoaiLa) themRef('so_dien_thoai_la', u.soDienThoaiLa);
  if (Array.isArray(input.maskedRefs)) {
    for (const item of input.maskedRefs.slice(0, 10)) {
      if (item && typeof item === 'object' && typeof item.loai === 'string') {
        themRef(sachChuoiNgan(item.loai, 32) || 'tham_chieu', item);
      }
    }
  }

  // 6. Danh bạ tổng đài khoá thẻ ngân hàng ĐÃ XÁC MINH (§2B.5) + các bước trình báo (§11).
  const keHoach = layKeHoachPhucHoi(recoveryCountry, duongDanhBa);
  const dsNganHang = theoNuoc('VN', duongDanhBa);
  const ttDanhBa = trangThaiDanhBa(duongDanhBa);
  const bankIdChon = typeof input.bankId === 'string' ? input.bankId.trim() : '';

  const nganHangKhanCap = dsNganHang.map((b) => ({
    id: b.id,
    ten: b.canonicalName,
    soTongDai: [...b.officialPhoneNumbers],
    sourceUrl: b.sourceUrl,
    ngayXacMinh: b.verifiedAt,
    duocChon: Boolean(bankIdChon && b.id === bankIdChon),
    huongDanKhoaThe: [...BUOC_KHOA_THE_KHAN[lang]],
  }));

  const buocBaoCao = keHoach.buoc.map((ma, i) => ({
    thuTu: i + 1,
    ma,
    moTa: BUOC_BAO_CAO_NHAN[ma]?.[lang] || ma,
  }));

  const disclaimer = {
    khongChuaNoiDungTho: lang === 'en'
      ? 'This packet contains NO raw message text, OTPs, PINs, or unmasked personal account numbers.'
      : 'Hồ sơ này KHÔNG chứa nội dung tin nhắn thô, mã OTP, PIN hay số tài khoản đầy đủ.',
    mocThoiGianApp: lang === 'en'
      ? 'Timestamps reflect when checks or steps were logged in the app, not necessarily when the incident began.'
      : 'Mốc thời gian là lúc bấm kiểm hoặc xác nhận trong ứng dụng, không thay cho mốc xảy ra sự việc thực tế.',
    khongHuaLayLaiTien: lang === 'en'
      ? 'Khoan Đã is a decision-support tool. These steps help improve reporting readiness and coordination; they do not promise fund recovery and do not replace the police or your bank.'
      : 'Khoan Đã là công cụ hỗ trợ quyết định, không thay thế công an và ngân hàng. Các bước dưới đây giúp tăng khả năng xử lý và phối hợp tra soát, không cam kết kết quả hoàn tiền.',
  };

  return {
    phienBan: '72h-packet-v1',
    taoLuc: bayGio,
    taoLucIso: toIsoAnToan(bayGio),
    lang,
    zeroServerPiiStored: true,
    disclaimer,
    theoDoi72h,
    nhanTongHop,
    nhanTongHopHienThi: NHAN_TRONG_GOI[nhanTongHop][lang],
    maLyDoTongHop,
    chuaKiemTongHop,
    cacLuotKiem,
    hanhTrinhGiaiDoan,
    khaiBao: {
      soTien,
      chuaKhaiLabel: lang === 'en' ? 'not reported' : 'chưa khai',
      nganHang: nganHangKhai,
      thoiDiemChuyen,
      thoiDiemChuyenIso: toIsoAnToan(thoiDiemChuyen),
    },
    thamChieuAnDanh,
    danhBaDungDuoc: ttDanhBa.dungDuoc,
    nganHangKhanCap,
    buocBaoCao,
    canhBaoPhucHoi: [...keHoach.canhBao],
  };
}

function xuatJsonHoSo72h(input = {}) {
  return taoHoSo72hPacket(input);
}

/** Tạo tài liệu HTML tự chứa để in A4 hoặc lưu PDF bằng trình duyệt. */
function xuatHtmlHoSo72h(packetHoacInput = {}, langOverride) {
  const pkt = packetHoacInput && packetHoacInput.phienBan === '72h-packet-v1'
    ? packetHoacInput
    : taoHoSo72hPacket({ ...packetHoacInput, ...(langOverride ? { lang: langOverride } : {}) });
  const lang = pkt.lang === 'en' ? 'en' : 'vi';
  const chuaKhai = pkt.khaiBao.chuaKhaiLabel;

  const tieuDe = lang === 'en'
    ? 'Khoan Đã — 72-Hour Incident & Reporting Packet'
    : 'Khoan Đã — Hồ sơ 72 giờ trình báo ngân hàng & công an';

  const soTienText = pkt.khaiBao.soTien !== null
    ? (lang === 'en' ? `${pkt.khaiBao.soTien.toLocaleString('en-US')} VND` : `${pkt.khaiBao.soTien.toLocaleString('vi-VN')} đ`)
    : chuaKhai;

  const luotHtml = pkt.cacLuotKiem.length === 0
    ? `<p>${escapeHtml(lang === 'en' ? 'No checks recorded.' : 'Chưa có lượt kiểm nào được ghi.')}</p>`
    : `<ul>${pkt.cacLuotKiem.map((l) => `<li><strong>${escapeHtml(dinhDangGio(l.luc, lang))}</strong> — ${escapeHtml(l.nhanHienThi)} (${escapeHtml(l.kenh)}) ${l.maLyDo.length ? `· <code>${escapeHtml(l.maLyDo.join(', '))}</code>` : ''}</li>`).join('')}</ul>`;

  const hanhTrinhHtml = pkt.hanhTrinhGiaiDoan.length === 0
    ? `<p>${escapeHtml(chuaKhai)}</p>`
    : `<ol>${pkt.hanhTrinhGiaiDoan.map((h) => `<li><strong>${escapeHtml(dinhDangGio(h.luc, lang))}</strong> — ${escapeHtml(h.tenGiaiDoan)} (${escapeHtml(h.giaiDoan)})</li>`).join('')}</ol>`;

  const refHtml = pkt.thamChieuAnDanh.length === 0
    ? `<p>${escapeHtml(chuaKhai)}</p>`
    : `<ul>${pkt.thamChieuAnDanh.map((r) => `<li><strong>${escapeHtml(r.loai)}</strong>: ${escapeHtml(r.masked)}${r.sha256 ? ` · SHA-256: <code>${escapeHtml(r.sha256.slice(0, 16))}…</code>` : ''}</li>`).join('')}</ul>`;

  const chuaKiemHtml = pkt.chuaKiemTongHop.length === 0
    ? `<p>${escapeHtml(lang === 'en' ? 'None flagged.' : 'Không có mục chưa kiểm.')}</p>`
    : `<ul>${pkt.chuaKiemTongHop.map((m) => `<li>${escapeHtml(CHUA_KIEM_NHAN[m]?.[lang] || m)}</li>`).join('')}</ul>`;

  const nganHangHtml = pkt.nganHangKhanCap.length === 0
    ? `<p>${escapeHtml(lang === 'en' ? 'No verified hotlines loaded; call the number printed on the back of your card.' : 'Chưa có danh bạ xác minh; gọi số in ở mặt sau thẻ ngân hàng.')}</p>`
    : pkt.nganHangKhanCap.map((nh) => `
      <div class="bank-card${nh.duocChon ? ' bank-selected' : ''}">
        <strong>${escapeHtml(nh.ten)}</strong>
        <div>${escapeHtml(lang === 'en' ? 'Hotline' : 'Tổng đài')}: ${escapeHtml(nh.soTongDai.join(' · '))}</div>
        <div class="meta">${escapeHtml(lang === 'en' ? 'Source' : 'Nguồn')}: ${escapeHtml(nh.sourceUrl)} · ${escapeHtml(nh.ngayXacMinh)}</div>
      </div>`).join('');

  const buocHtml = `<ol>${pkt.buocBaoCao.map((b) => `<li>${escapeHtml(b.moTa)}</li>`).join('')}</ol>`;

  const dongHoHtml = pkt.theoDoi72h
    ? `<p class="badge">${escapeHtml(lang === 'en'
      ? `72-hour watch started ${dinhDangGio(pkt.theoDoi72h.batDauLuc, lang)} · ${pkt.theoDoi72h.conLaiGio}h remaining`
      : `Theo dõi 72 giờ từ ${dinhDangGio(pkt.theoDoi72h.batDauLuc, lang)} · còn khoảng ${pkt.theoDoi72h.conLaiGio} giờ`)}</p>`
    : '';

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(tieuDe)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #141032; background: #fff; margin: 0; padding: 24px; line-height: 1.5; font-size: 15px; }
  .wrap { max-width: 820px; margin: 0 auto; }
  h1 { font-size: 22px; margin: 0 0 6px; color: #1e1b4b; }
  h2 { font-size: 17px; margin: 20px 0 8px; border-bottom: 2px solid #2e1065; padding-bottom: 4px; color: #1e1b4b; }
  .note { background: #fffbeb; border: 1.5px solid #92400e; padding: 12px; border-radius: 10px; margin: 12px 0; }
  .badge { display: inline-block; background: #fef2f2; color: #991b1b; border: 1.5px solid #b91c1c; padding: 6px 12px; border-radius: 8px; font-weight: 700; }
  .bank-card { border: 1.5px solid #4c1d95; border-radius: 10px; padding: 10px 12px; margin: 8px 0; }
  .bank-selected { background: #f5f3ff; border-width: 2px; }
  .meta { font-size: 14px; color: #424064; }
  code { background: #f4f0ff; padding: 1px 5px; border-radius: 4px; font-size: 14px; }
  @media print { body { padding: 8px; } .bank-card { break-inside: avoid; } }
</style>
</head>
<body>
<main class="wrap">
  <h1>${escapeHtml(tieuDe)}</h1>
  <p class="meta">${escapeHtml(lang === 'en' ? 'Generated at' : 'Lập lúc')}: ${escapeHtml(dinhDangGio(pkt.taoLuc, lang))}</p>
  ${dongHoHtml}
  <div class="note">
    <div>${escapeHtml(pkt.disclaimer.khongChuaNoiDungTho)}</div>
    <div>${escapeHtml(pkt.disclaimer.mocThoiGianApp)}</div>
  </div>
  <h2>${escapeHtml(lang === 'en' ? '1. Summary & Warning Level' : '1. Tóm tắt mức cảnh báo')}</h2>
  <p><strong>${escapeHtml(pkt.nhanTongHopHienThi)}</strong> (${escapeHtml(pkt.nhanTongHop)})</p>
  ${pkt.maLyDoTongHop.length ? `<p>${escapeHtml(lang === 'en' ? 'Reason codes' : 'Mã dấu hiệu')}: <code>${escapeHtml(pkt.maLyDoTongHop.join(', '))}</code></p>` : ''}
  <h2>${escapeHtml(lang === 'en' ? '2. What Could Not Be Checked' : '2. Những thứ chưa kiểm được')}</h2>
  ${chuaKiemHtml}
  <h2>${escapeHtml(lang === 'en' ? '3. Timeline & Confirmed Stages' : '3. Mốc kiểm & diễn biến giai đoạn')}</h2>
  ${luotHtml}
  ${hanhTrinhHtml}
  <h2>${escapeHtml(lang === 'en' ? '4. User Declaration & Masked/Hashed References' : '4. Thông tin tự khai & mã tham chiếu đã che')}</h2>
  <ul>
    <li><strong>${escapeHtml(lang === 'en' ? 'Amount' : 'Số tiền')}</strong>: ${escapeHtml(soTienText)}</li>
    <li><strong>${escapeHtml(lang === 'en' ? 'Bank' : 'Ngân hàng')}</strong>: ${escapeHtml(pkt.khaiBao.nganHang ?? chuaKhai)}</li>
    <li><strong>${escapeHtml(lang === 'en' ? 'Transfer time' : 'Lúc chuyển')}</strong>: ${escapeHtml(pkt.khaiBao.thoiDiemChuyen ? dinhDangGio(pkt.khaiBao.thoiDiemChuyen, lang) : chuaKhai)}</li>
  </ul>
  ${refHtml}
  <h2>${escapeHtml(lang === 'en' ? '5. Verified Bank Card-Lock Hotlines' : '5. Tổng đài ngân hàng đã xác minh để khoá thẻ')}</h2>
  ${nganHangHtml}
  <h2>${escapeHtml(lang === 'en' ? '6. Reporting & Recovery Steps' : '6. Các bước trình báo & xử lý tiếp theo')}</h2>
  ${buocHtml}
  <div class="note">${escapeHtml(pkt.disclaimer.khongHuaLayLaiTien)}</div>
</main>
</body>
</html>`;
}

module.exports = {
  THOI_HAN_72H_GIO,
  MOC_NHAC_GIO,
  NHAN_TRONG_GOI,
  GIAI_DOAN_NHAN,
  CHUA_KIEM_NHAN,
  BUOC_BAO_CAO_NHAN,
  BUOC_KHOA_THE_KHAN,
  escapeHtml,
  cheThongTin,
  bamThamChieu,
  chuanHoaMocMs,
  toIsoAnToan,
  taoHoSo72hPacket,
  xuatJsonHoSo72h,
  xuatHtmlHoSo72h,
};
