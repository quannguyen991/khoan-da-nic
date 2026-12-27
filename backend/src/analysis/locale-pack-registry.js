'use strict';
/**
 * §5.3 — map locale → pack; fallback en-US; KHÔNG đổi scoring.
 *
 * Registry này chỉ TRA CỨU. Nó không được đụng vào trọng số, ngưỡng hay
 * ngữ nghĩa critical override — đó là việc của decision-engine (§6.14 parity:
 * KHÔNG tạo "English Rule Engine" và "Vietnamese Rule Engine").
 *
 * ══ TỪ VỰNG ĐỘNG (3/10/2026) — xem `../tu-vung-dong.js` ══
 * Mẫu do NGƯỜI đã duyệt được CỘNG THÊM vào cuối `directPatterns` của một tín hiệu đã có.
 * Chỉ cộng, không bớt: mẫu gốc đứng trước, không thay, không xoá, không đụng
 * `suppressors`. Chưa có mục nào ⇒ trả đúng đối tượng gốc (cùng tham chiếu).
 */

const PACKS = {
  'en-US': require('./locale-packs/en-US'),
  'vi-VN': require('./locale-packs/vi-VN'),
};

/**
 * GÓI NHÁP ASEAN — khung cho người bản ngữ làm tiếp. ⚠️ TÁCH KHỎI `PACKS`: engine, eval và từ vựng động
 * chỉ biết `PACKS`, nên gói nháp không thể chạm vào kết quả của tin tiếng Việt hay tiếng Anh.
 * Muốn đưa một gói vào `PACKS`: người bản ngữ duyệt, có bộ mẫu riêng, đo recall và báo oan.
 */
const PACKS_NHAP = {
  'th-TH': require('./locale-packs/nhap/th-TH'),
  'ms-MY': require('./locale-packs/nhap/ms-MY'),
  'fil-PH': require('./locale-packs/nhap/fil-PH'),
};
const HO_SO = require('./locale-packs/quoc-gia');

const layPackNhap = (ten) => PACKS_NHAP[ten] || null;
const danhSachPackNhap = () => Object.keys(PACKS_NHAP);
const hoSoQuocGia = (ten) => HO_SO[ten] || PACKS_NHAP[ten]?.hoSo || null;

/** Lược đồ chung cho MỌI gói. Trả danh sách lỗi; rỗng = đúng khuôn. `maTinHieu`: các mã đã có trong sổ tín hiệu. */
function kiemPack(p, maTinHieu, hoSo = p?.hoSo) {
  const loi = []; const can = (dung, ma) => { if (!dung) loi.push(ma); };
  can(/^[a-z]{2,3}-[A-Z]{2}$/.test(p?.locale || ''), 'locale');
  can(p?.locale?.startsWith(`${p?.language}-`), 'language');
  can(p?.localePackVersion?.startsWith(`${p?.locale}@`), 'localePackVersion');
  can(['draft', 'beta', undefined].includes(p?.trangThai), 'trangThai');
  can(Array.isArray(p?.supportedCountryProfiles) && p.supportedCountryProfiles.length > 0, 'supportedCountryProfiles');
  for (const k of ['institutionTerms', 'paymentTerms', 'credentialTerms', 'deviceTerms', 'moneyMoveTerms']) can(p?.[k] != null, k);
  for (const k of ['riskScore', 'weight', 'weights', 'threshold', 'critical', 'overrides']) can(!(k in (p || {})), `cam:${k}`);
  for (const [id, ds] of Object.entries(p?.directPatterns || {})) {
    can(maTinHieu.has(id), `tinHieuLa:${id}`);
    for (const m of ds) { try { new RegExp(m.pattern, 'iu'); } catch { try { new RegExp(m.pattern, 'i'); } catch { loi.push(`mauHong:${id}`); } } }
  }
  can(hoSo && Array.isArray(hoSo.duongThanhToan) && hoSo.duongThanhToan.length > 0 && Array.isArray(hoSo.ungDungNhanTin) && hoSo.ungDungNhanTin.length > 0, 'hoSo');
  const d = hoSo?.duongDayNong;
  can(d === null || (/^\d{3,12}$/.test(d?.so || '') && /^https:\/\//.test(d?.nguon || '') && d?.ten), 'duongDayNong');
  return loi;
}

/** Chỉ để người làm gói xem mẫu của mình khớp gì. Trả MÃ TÍN HIỆU, không trả mức. */
function thuPackNhap(ten, chu) {
  const p = layPackNhap(ten); if (!p) return [];
  const s = String(chu).normalize('NFC').toLowerCase();
  return Object.entries(p.directPatterns).filter(([, ds]) => ds.some((m) => new RegExp(m.pattern, 'iu').test(s))).map(([id]) => id);
}

const MAP_NGON_NGU = { en: 'en-US', vi: 'vi-VN' };

/** { 'vi-VN': { TIN_HIEU: [{pattern, scope, ...}] } } — chỉ đặt qua `datTuVungDong`. */
let dong = {};
const dem = new Map();   // ten → gói đã hợp (xoá mỗi lần đặt lại)

function datTuVungDong(ten, theoTinHieu) {
  if (!PACKS[ten]) return;
  const goc = PACKS[ten].directPatterns || {};
  const sach = {};
  for (const [id, ds] of Object.entries(theoTinHieu || {})) {
    if (!Array.isArray(goc[id]) || !ds.length) continue;      // chỉ tín hiệu ĐÃ CÓ trong gói gốc
    sach[id] = ds.map((m) => ({ pattern: m.pattern, scope: m.scope || 'khong_canh_bao', nguon: 'tu_vung_dong', idUngVien: m.idUngVien }));
  }
  dong = { ...dong, [ten]: sach };
  dem.clear();
}

const soMucDong = (ten) => Object.values(dong[ten] || {}).reduce((n, a) => n + a.length, 0);

function hop(ten) {
  const goc = PACKS[ten];
  if (!goc) return null;
  const them = dong[ten];
  if (!them || !Object.keys(them).length) return goc;
  if (dem.has(ten)) return dem.get(ten);
  const directPatterns = { ...goc.directPatterns };
  for (const [id, ds] of Object.entries(them)) directPatterns[id] = [...goc.directPatterns[id], ...ds];
  const ra = { ...goc, directPatterns };
  dem.set(ten, ra);
  return ra;
}

const layPack = (ten) => hop(ten);

/** Fallback en-US theo §5.3. Ngôn ngữ lạ vẫn phải chạy được, không im lặng. */
const packTheoNgonNgu = (lang) => hop(MAP_NGON_NGU[lang]) || hop('en-US');

const danhSachPack = () => Object.keys(PACKS);

module.exports = {
  PACKS_NHAP, layPackNhap, danhSachPackNhap, hoSoQuocGia, kiemPack, thuPackNhap,
  layPack, packTheoNgonNgu, danhSachPack, PACKS, datTuVungDong, soMucDong,
};
