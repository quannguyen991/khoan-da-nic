'use strict';
/**
 * §6.11 — BỘ NHỚ VỤ VIỆC. §2B.2 bước 20 — hành trình 8 giai đoạn.
 *
 * Ba ràng buộc §6.11, không được nới:
 *  1. "Ghép vào hồ sơ đang mở nếu trùng ÍT NHẤT MỘT thực thể trong cửa sổ 14 ngày.
 *     Đây là hàm so khớp XÁC ĐỊNH, có unit test, KHÔNG DO AI QUYẾT ĐỊNH."
 *  2. "HỎI LẠI NGƯỜI DÙNG TRƯỚC KHI GỘP."
 *  3. "Tín hiệu nhóm CASE_* CHỈ được tính SAU KHI người dùng xác nhận gộp."
 *     (Phụ lục A.8 nhắc lại y hệt.)
 *
 * Ghi chú phê duyệt (2026-12-07 — chủ dự án đã xác nhận bổ sung):
 *  - Mặc định mọi vụ việc thông thường vẫn giữ chặt cửa sổ `CUA_SO_GOP_MS = 14` ngày.
 *  - Riêng khi cấu hình tường minh hoặc đúng nhóm hành trình nuôi dài ngày
 *    (`grooming` / `romance` / `retirement_club` / `seminar`), cho phép mở rộng
 *    cửa sổ theo dõi xác định tối đa `60` ngày (`CUA_SO_TOI_DA_NGAY = 60`), vẫn giữ
 *    nguyên hai cổng §6.11: bắt buộc hỏi lại trước khi gộp và chỉ bật `CASE_*` sau xác nhận.
 *
 * Hàm thuần: thời điểm truyền vào qua tham số `bayGio`, không đọc đồng hồ hệ thống.
 * Đọc đồng hồ bên trong sẽ làm hàm không test được và không tái lập được.
 */

const { trichThucThe, thucTheTrung } = require('./analysis/entity-extractor');

const NGAY_MS = 24 * 60 * 60 * 1000;
const CUA_SO_MAC_DINH_NGAY = 14;
const CUA_SO_TOI_DA_NGAY = 60;
const CUA_SO_GOP_MS = 14 * 24 * 60 * 60 * 1000;   // §6.11 — 14 ngày
const CUA_SO_TOI_DA_MS = CUA_SO_TOI_DA_NGAY * NGAY_MS;  // Trần 60 ngày cho hành trình dài ngày đã phê duyệt (2026-12-07)

/** Các loại hành trình kéo dài nhiều tuần được phép cấu hình cửa sổ tới 60 ngày. */
const HANH_TRINH_DAI_NGAY = Object.freeze([
  'grooming',
  'romance',
  'retirement_club',
  'seminar',
]);

const CHUAN_LOAI_HANH_TRINH = Object.freeze({
  grooming: 'grooming',
  multi_day_grooming: 'grooming',
  nuoi_heo: 'grooming',
  romance: 'romance',
  lua_tinh_cam: 'romance',
  tinh_cam: 'romance',
  retirement_club: 'retirement_club',
  cau_lac_bo_huu_tri: 'retirement_club',
  clb_huu_tri: 'retirement_club',
  huu_tri: 'retirement_club',
  seminar: 'seminar',
  hoi_thao: 'seminar',
  offline_seminar: 'seminar',
  offline_trap: 'seminar',
});

/** §2B.2 bước 20 — tám giai đoạn của một vụ việc. */
const GIAI_DOAN = Object.freeze([
  'tiep_can',        // kẻ lừa đảo chạm lần đầu
  'tao_long_tin',    // tự xưng danh tính, dựng câu chuyện
  'gay_ap_luc',      // doạ, thúc thời gian
  'co_lap',          // đòi giữ bí mật, tách khỏi gia đình
  'doi_hanh_dong',   // đòi chuyển tiền / mã / thiết bị
  'da_thuc_hien',    // nạn nhân đã làm theo
  'moc_them',        // quay lại đòi tiếp, hoặc giả danh hỗ trợ lấy lại tiền
  'phuc_hoi',        // đang xử lý hậu quả
]);

/** Ánh xạ TĨNH tín hiệu → giai đoạn. Không suy đoán, không AI. */
const TIN_HIEU_GIAI_DOAN = [
  ['phuc_hoi', ['FIN_RECOVERY_FEE', 'ID_RECOVERY_SUPPORT_IMPERSONATION']],
  ['moc_them', ['OFF_CONTRACT_EXIT_UPSELL', 'FIN_REPEATED_TRANSFER_PRESSURE']],
  ['doi_hanh_dong', ['FIN_TRANSFER_REQUEST', 'FIN_SAFE_ACCOUNT', 'CRED_OTP_SHARE',
    'CRED_BANK_LOGIN', 'CRED_PASSWORD_PIN', 'CRED_CARD_SECRET', 'CRED_ID_BIOMETRIC_DOCS',
    'DEV_REMOTE_CONTROL_APP', 'DEV_INSTALL_APK_UNKNOWN', 'DEV_SCREEN_SHARE_BANKING',
    'DEV_ACCESSIBILITY_PERMISSION', 'DEV_CALL_FORWARD', 'DEV_SIM_SWAP_ESIM', 'DEV_NFC_CARD_TAP', 'FIN_SPLIT_TRANSFER_EVASION',
    'FIN_PAY_TO_WITHDRAW', 'FIN_FRIEND_LOAN', 'FIN_DEPOSIT_UNSEEN', 'CRED_WALLET_SEED',
    'FIN_CASH_COURIER', 'FIN_GIFT_CARD_PAYMENT', 'FIN_CRYPTO_TRANSFER',
    'FIN_PRECIOUS_METAL_PURCHASE', 'FIN_ORG_CLAIM_PERSONAL_ACCOUNT',
    'FIN_MISTAKEN_TRANSFER_REDIRECT', 'FIN_ACCOUNT_OPENING_FOR_OTHERS',
    'OFF_ADVANCE_FEE', 'OFF_HIGH_VALUE_CONTRACT']],
  ['co_lap', ['MAN_DISCOURAGE_CHECK', 'MAN_SECRECY', 'MAN_ISOLATION', 'MAN_KEEP_CALL_ACTIVE']],
  ['gay_ap_luc', ['MAN_DEBT_SHAMING', 'MAN_CANCEL_CHARGE_LURE', 'MAN_FEAR_THREAT', 'MAN_URGENCY', 'MAN_EXTORTION_MEDIA_THREAT',
    'MAN_SCARCITY_PRESSURE', 'OFF_ROMANCE_EMERGENCY']],
  ['tao_long_tin', ['ID_AUTHORITY_IMPERSONATION', 'ID_BANK_IMPERSONATION',
    'ID_FAMILY_IMPERSONATION', 'ID_TECH_SUPPORT_IMPERSONATION',
    'ID_TAX_BENEFIT_IMPERSONATION', 'ID_KHOAN_DA_IMPERSONATION',
    'ID_DELIVERY_IMPERSONATION', 'ID_UTILITY_IMPERSONATION',
    'ID_EMPLOYER_JOB_IMPERSONATION', 'ID_CONTACT_ACCOUNT_TAKEOVER',
    'ID_FAMILY_EMERGENCY_THIRD_PARTY',
    'MAN_COVER_STORY', 'MAN_LOVE_BOMBING', 'MAN_HEALTH_MIRACLE_CLAIM',
    'OFF_INVESTMENT_GUARANTEE', 'OFF_TASK_PREPAY', 'OFF_PRIZE_GIFT']],
];

function chuanHoaLoaiHanhTrinh(loai) {
  if (typeof loai !== 'string') return null;
  const khongDau = loai
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
  const sach = khongDau.trim().toLowerCase().replace(/[\s-]+/g, '_');
  return CHUAN_LOAI_HANH_TRINH[sach] || null;
}

/**
 * Suy loại hành trình một cách tất định từ tín hiệu hoặc nhãn truyền vào.
 * Chỉ dùng để chọn cửa sổ theo dõi (14–60 ngày), không tính điểm rủi ro.
 */
function suyLoaiHanhTrinh(maLyDo = [], { loaiHanhTrinh = null } = {}) {
  const tuKhoa = chuanHoaLoaiHanhTrinh(loaiHanhTrinh);
  if (tuKhoa) return tuKhoa;
  const tap = new Set(Array.isArray(maLyDo) ? maLyDo : []);
  if (tap.has('MAN_LOVE_BOMBING') || tap.has('OFF_ROMANCE_EMERGENCY')) {
    return 'romance';
  }
  if (
    tap.has('MAN_HEALTH_MIRACLE_CLAIM')
    || tap.has('OFF_HIGH_VALUE_CONTRACT')
    || tap.has('OFF_CONTRACT_EXIT_UPSELL')
    || (tap.has('OFF_PRIZE_GIFT') && tap.has('MAN_SCARCITY_PRESSURE'))
  ) {
    return 'seminar';
  }
  if (tap.has('OFF_INVESTMENT_GUARANTEE')) {
    return 'grooming';
  }
  return 'mac_dinh';
}

function gomMaLyDoTuHoSo(hoSo, suKienMoi) {
  const tap = new Set();
  for (const m of (suKienMoi?.maLyDo || [])) tap.add(m);
  for (const sk of (hoSo?.suKien || [])) {
    for (const m of (sk?.maLyDo || [])) tap.add(m);
  }
  return [...tap];
}

/**
 * Xác định cửa sổ gộp vụ việc (mặc định 14 ngày; tối đa 60 ngày cho hành trình nuôi dài ngày).
 * Luôn kẹp trần ở 60 ngày.
 */
function xacDinhCuaSoGopMs({ cuaSoNgay, cuaSoMs, loaiHanhTrinh, hoSo, suKienMoi } = {}) {
  if (typeof cuaSoMs === 'number' && Number.isFinite(cuaSoMs) && cuaSoMs > 0) {
    return Math.min(CUA_SO_TOI_DA_MS, Math.max(1, Math.round(cuaSoMs)));
  }
  if (typeof cuaSoNgay === 'number' && Number.isFinite(cuaSoNgay) && cuaSoNgay > 0) {
    return Math.min(CUA_SO_TOI_DA_NGAY, Math.max(1, Math.round(cuaSoNgay))) * NGAY_MS;
  }

  const loai =
    chuanHoaLoaiHanhTrinh(loaiHanhTrinh)
    || chuanHoaLoaiHanhTrinh(suKienMoi?.loaiHanhTrinh)
    || chuanHoaLoaiHanhTrinh(hoSo?.loaiHanhTrinh)
    || suyLoaiHanhTrinh(gomMaLyDoTuHoSo(hoSo, suKienMoi));

  if (HANH_TRINH_DAI_NGAY.includes(loai)) {
    const ngayRieng = Number.isFinite(hoSo?.cuaSoNgay) && hoSo.cuaSoNgay > 0
      ? hoSo.cuaSoNgay
      : (Number.isFinite(suKienMoi?.cuaSoNgay) && suKienMoi.cuaSoNgay > 0 ? suKienMoi.cuaSoNgay : CUA_SO_TOI_DA_NGAY);
    return Math.min(CUA_SO_TOI_DA_NGAY, Math.max(CUA_SO_MAC_DINH_NGAY, Math.round(ngayRieng))) * NGAY_MS;
  }

  return CUA_SO_GOP_MS;
}

function suyGiaiDoan(maLyDo = [], { daMatTien = false, daThucHien = false } = {}) {
  if (daMatTien) return 'phuc_hoi';
  const tap = new Set(maLyDo);
  for (const [gd, ids] of TIN_HIEU_GIAI_DOAN) {
    if (gd === 'doi_hanh_dong' && daThucHien) return 'da_thuc_hien';
    if (ids.some((id) => tap.has(id))) return gd;
  }
  if (daThucHien) return 'da_thuc_hien';
  return 'tiep_can';
}

/**
 * §6.11 — TÌM hồ sơ có thể gộp. KHÔNG tự gộp.
 * @returns {{hoSo:object, thucTheTrung:Array, loaiHanhTrinh?:string, cuaSoApDungNgay?:number}|null}
 */
function timHoSoCoTheGop(suKienMoi, hoSoDangMo = [], bayGio, tuyChon = {}) {
  const tMoi = typeof bayGio === 'number' ? bayGio : suKienMoi.thoiDiem;
  let totNhat = null;

  for (const hs of hoSoDangMo) {
    if (hs.dong) continue;
    const capNhat = hs.capNhatLuc ?? 0;
    const cuaSoMs = xacDinhCuaSoGopMs({
      cuaSoNgay: tuyChon?.cuaSoNgay,
      cuaSoMs: tuyChon?.cuaSoMs,
      loaiHanhTrinh: tuyChon?.loaiHanhTrinh,
      hoSo: hs,
      suKienMoi,
    });
    if (tMoi - capNhat > cuaSoMs) continue;   // ngoài cửa sổ cấu hình (mặc định 14 ngày, tối đa 60 ngày)
    const trung = thucTheTrung(suKienMoi.thucThe, hs.thucThe || {});
    if (trung.length === 0) continue;              // §6.11 — cần ÍT NHẤT MỘT thực thể
    if (!totNhat || trung.length > totNhat.thucTheTrung.length) {
      const loai = chuanHoaLoaiHanhTrinh(tuyChon?.loaiHanhTrinh)
        || chuanHoaLoaiHanhTrinh(suKienMoi?.loaiHanhTrinh)
        || chuanHoaLoaiHanhTrinh(hs?.loaiHanhTrinh)
        || suyLoaiHanhTrinh(gomMaLyDoTuHoSo(hs, suKienMoi));
      totNhat = {
        hoSo: hs,
        thucTheTrung: trung,
        loaiHanhTrinh: loai,
        cuaSoApDungNgay: Math.round(cuaSoMs / NGAY_MS),
      };
    }
  }
  return totNhat;
}

/**
 * §6.11 — hỏi lại người dùng trước khi gộp.
 * @returns {{canHoi:boolean, maCauHoi:string|null, hoSoUngVien:string|null, viSao:Array, loaiHanhTrinh?:string, cuaSoApDungNgay?:number}}
 */
function dungCauHoiGop(ungVien) {
  if (!ungVien) return { canHoi: false, maCauHoi: null, hoSoUngVien: null, viSao: [] };
  return {
    canHoi: true,
    maCauHoi: 'co_lien_quan_den_vu_truoc_khong',   // frontend tra catalog i18n
    hoSoUngVien: ungVien.hoSo.id,
    viSao: ungVien.thucTheTrung,
    loaiHanhTrinh: ungVien.loaiHanhTrinh || 'mac_dinh',
    cuaSoApDungNgay: ungVien.cuaSoApDungNgay || CUA_SO_MAC_DINH_NGAY,
  };
}

/**
 * ⚠️ Phụ lục A.8 + §6.11 — CASE_* CHỈ được tính SAU KHI người dùng xác nhận gộp.
 * Sinh tín hiệu trước khi có xác nhận là tự cộng điểm cho một liên hệ mà người
 * dùng chưa hề công nhận.
 *
 * @param {object} hoSo      hồ sơ ĐÃ được người dùng xác nhận gộp
 * @param {object} suKienMoi sự kiện đang xét
 */
function tinHieuCase(hoSo, suKienMoi, { daXacNhanGop } = {}) {
  if (!daXacNhanGop) return [];
  if (!hoSo || !Array.isArray(hoSo.suKien) || hoSo.suKien.length === 0) return [];

  const ra = [];
  const them = (id, quote) => ra.push({
    id, state: 'present', source: 'deterministic-context', confidence: 1.0,
    evidence: [{ quote, start: 0, end: String(quote).length, sourceId: 'ho_so_vu_viec' }],
  });

  const kenhCu = new Set(hoSo.suKien.map((s) => s.kenh).filter(Boolean));
  if (suKienMoi.kenh && kenhCu.size > 0 && !kenhCu.has(suKienMoi.kenh)) {
    them('CASE_MULTI_CHANNEL_ESCALATION',
      `${[...kenhCu].join(',')} → ${suKienMoi.kenh}`);
  }

  const bacCu = Math.max(...hoSo.suKien.map((s) => GIAI_DOAN.indexOf(s.giaiDoan)).filter((i) => i >= 0), -1);
  const bacMoi = GIAI_DOAN.indexOf(suKienMoi.giaiDoan);
  if (bacMoi > bacCu && bacCu >= 0) {
    them('CASE_STAGE_ESCALATION', `${GIAI_DOAN[bacCu]} → ${GIAI_DOAN[bacMoi]}`);
  }

  const mocDau = hoSo.suKien
    .map((s) => s?.thoiDiem)
    .filter((t) => Number.isFinite(t) && t > 0)
    .sort((a, b) => a - b)[0];
  const keoDaiNhieuNgay =
    Number.isFinite(mocDau)
    && Number.isFinite(suKienMoi?.thoiDiem)
    && (suKienMoi.thoiDiem - mocDau) >= 3 * NGAY_MS;

  if (hoSo.suKien.length >= 2 || keoDaiNhieuNgay) {
    const soNgay = keoDaiNhieuNgay
      ? Math.max(1, Math.round((suKienMoi.thoiDiem - mocDau) / NGAY_MS))
      : 0;
    const trich = soNgay >= 3
      ? `${hoSo.suKien.length + 1} lần liên hệ trong ${soNgay} ngày`
      : `${hoSo.suKien.length + 1} lần liên hệ`;
    them('CASE_REPEATED_CONTACT', trich);
  }

  return ra;
}

/**
 * ══════ MANG THEO DẤU HIỆU CỦA CÁC TIN TRƯỚC — thêm 24/9/2026 ══════
 *
 * CASE_* chỉ nói "vụ này đang leo thang" — tối đa 12 điểm, cộng tổ hợp 8. Không
 * đủ cho đúng ca mà bộ nhớ vụ việc sinh ra để bắt:
 *   hôm qua  "Tôi là công an, bác liên quan vụ án rửa tiền"   → ID + doạ, 22 điểm
 *   hôm nay  "Bác chuyển 50 triệu vào tài khoản này"          → 14 điểm, CHƯA THẤY
 * Tách riêng từng tin thì không tin nào đủ; gộp lại là kịch bản giả danh công an
 * trọn vẹn. Nên khi người dùng ĐÃ XÁC NHẬN hai tin là một vụ, dấu hiệu của các tin
 * trước được xét cùng tin này — đi qua ĐÚNG bộ luật, không cộng điểm riêng.
 *
 * ⚠️ CHỈ MÃ, KHÔNG NỘI DUNG (§6.9). Hồ sơ nằm trên máy người dùng; máy chủ chỉ
 * thấy mã tín hiệu và thực thể đã trích, không lưu lại.
 * ⚠️ KHÔNG mang theo CASE_* của tin trước — chúng được tính lại cho tin này.
 */
function tinHieuMangTheo(hoSo, maHienTai = [], { daXacNhanGop } = {}) {
  if (!daXacNhanGop) return [];
  const ma = new Set(maHienTai);
  for (const s of (hoSo?.suKien || [])) for (const m of (s.maLyDo || [])) ma.add(m);
  return [...ma]
    .filter((m) => typeof m === 'string' && !m.startsWith('CASE_'))
    .map((m) => ({
      id: m, state: 'present', source: 'case_memory', confidence: 1.0,
      evidence: [{ quote: `tin_truoc:${m}`, start: 0, end: 0, sourceId: 'ho_so_vu_viec' }],
    }));
}

/**
 * Hồ sơ do MÁY NGƯỜI DÙNG gửi lên — không tin, lọc lại. Chỉ giữ trường cần cho
 * phép so khớp và giai đoạn; mã lạ bị bỏ; giới hạn kích thước để một hồ sơ phình
 * to không thành đường làm chậm máy chủ.
 */
function locHoSo(hoSo, laMaHopLe = () => true) {
  if (!hoSo || typeof hoSo !== 'object') return null;
  const suKien = (Array.isArray(hoSo.suKien) ? hoSo.suKien : []).slice(-30).map((s) => ({
    thoiDiem: Number.isFinite(s?.thoiDiem) ? s.thoiDiem : 0,
    kenh: typeof s?.kenh === 'string' ? s.kenh.slice(0, 20) : null,
    giaiDoan: GIAI_DOAN.includes(s?.giaiDoan) ? s.giaiDoan : 'tiep_can',
    maLyDo: (Array.isArray(s?.maLyDo) ? s.maLyDo : []).filter((m) => typeof m === 'string' && laMaHopLe(m)).slice(0, 40),
  }));
  const loaiHanhTrinh = chuanHoaLoaiHanhTrinh(hoSo.loaiHanhTrinh) || null;
  const loaiSuy = loaiHanhTrinh || suyLoaiHanhTrinh(gomMaLyDoTuHoSo({ suKien }));
  const tranNgay = HANH_TRINH_DAI_NGAY.includes(loaiSuy) ? CUA_SO_TOI_DA_NGAY : CUA_SO_MAC_DINH_NGAY;
  const cuaSoNgay = Number.isFinite(hoSo.cuaSoNgay) && hoSo.cuaSoNgay > 0
    ? Math.min(tranNgay, Math.max(1, Math.round(hoSo.cuaSoNgay)))
    : null;
  return {
    id: typeof hoSo.id === 'string' ? hoSo.id.slice(0, 64) : null,
    capNhatLuc: Number.isFinite(hoSo.capNhatLuc) ? hoSo.capNhatLuc : 0,
    thucThe: hoSo.thucThe && typeof hoSo.thucThe === 'object' ? hoSo.thucThe : {},
    dong: hoSo.dong === true,
    ...(loaiHanhTrinh ? { loaiHanhTrinh } : {}),
    ...(cuaSoNgay ? { cuaSoNgay } : {}),
    suKien,
  };
}

/** Sự kiện mới từ một lượt phân tích. `thoiDiem` truyền vào, không tự đọc đồng hồ. */
function taoSuKien({ vanBan, envelope, kenh = null, thoiDiem, daMatTien = false, daThucHien = false, loaiHanhTrinh = null }) {
  const maLyDo = envelope?.maLyDo ?? [];
  return {
    thoiDiem,
    kenh,
    thucThe: trichThucThe(vanBan),
    nhan: envelope?.nhan ?? null,
    maLyDo,
    giaiDoan: suyGiaiDoan(maLyDo, { daMatTien, daThucHien }),
    loaiHanhTrinh: suyLoaiHanhTrinh(maLyDo, { loaiHanhTrinh }),
  };
}

/**
 * §6.11 — hiển thị rõ BA LỚP: biết chắc · nghi ngờ · cần xác minh thêm.
 * Trả về MÃ, frontend tra catalog.
 */
function baLop(hoSo, envelope) {
  return {
    bietChac: [
      ...(hoSo?.suKien?.length ? [`so_lan_lien_he:${hoSo.suKien.length}`] : []),
      ...(envelope?.daKiem || []).map((n) => `da_doc_duoc:${n}`),
      ...(envelope?.overrides || []).map((o) => `quy_tac_khan_cap:${o}`),
    ],
    nghiNgo: (envelope?.maLyDo || []).map((m) => `dau_hieu:${m}`),
    canXacMinhThem: (envelope?.chuaKiem || []).map((m) => `chua_kiem:${m}`),
  };
}

module.exports = {
  GIAI_DOAN,
  CUA_SO_GOP_MS,
  CUA_SO_TOI_DA_MS,
  CUA_SO_MAC_DINH_NGAY,
  CUA_SO_TOI_DA_NGAY,
  HANH_TRINH_DAI_NGAY,
  TIN_HIEU_GIAI_DOAN,
  suyGiaiDoan,
  suyLoaiHanhTrinh,
  chuanHoaLoaiHanhTrinh,
  xacDinhCuaSoGopMs,
  timHoSoCoTheGop,
  dungCauHoiGop,
  tinHieuCase,
  taoSuKien,
  baLop,
  tinHieuMangTheo,
  locHoSo,
};
