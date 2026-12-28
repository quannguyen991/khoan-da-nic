'use strict';
/**
 * TÊN MIỀN LỪA ĐẢO ĐÃ BIẾT — tra trong đường phân tích chính (`/api/analyze`).
 *
 * ⚠️ VÌ SAO CÓ TỆP NÀY (19/12/2026). Hơn 9.700 tên miền phishing crawl từ nguồn threat-intel
 * công khai (`phishing-domains-crawled.json`) trước nay chỉ đi xuống Extension và Android dưới
 * dạng Bloom snapshot. Máy chủ — nơi bác DÁN tin nhắn vào hỏi — chưa từng tra danh sách đó.
 * Tin "…vao https://vietcombank.vn-gll.top de sua doi mat khau" ra `CHUA_THAY` trên máy chủ
 * trong khi chính Extension của ta chặn được tên miền đó.
 *
 * Ba nguồn, tra theo tên miền + mọi tên miền cha (`cacMienUngVien`):
 *   1. `phishing-domains-crawled.json`   — domains + subdomainsOnSharedHosts (khớp ĐÚNG host)
 *   2. `phishing-domains-sms-that.json`  — trích từ tin lừa đảo THẬT (scripts/trich-mien-tu-sms-that.js)
 *   3. `BO_LOC_HASH_MAC_DINH`            — snapshot hash, phủ 42 hash gốc không còn tên miền rõ
 *
 * ⚠️ ALLOWLIST CHẠY TRƯỚC. Không có đường nào làm tên miền chính thức bị coi là lừa (§4.6).
 * ⚠️ CHỈ LÀM TĂNG CẢNH GIÁC (§4.2). Không khớp ≠ đã kiểm là sạch — không ai được dùng kết quả
 *    `khop:false` để hạ mức. Danh sách luôn thiếu tên miền mới đăng ký hôm nay.
 * ⚠️ KHÔNG MẠNG (§6.8). Nạp bằng `require` để esbuild gói vào `dist/server.cjs`.
 * ⚠️ HỎNG TỆP THÌ DANH SÁCH RỖNG, PHÂN TÍCH VẪN CHẠY — như Ra-đa.
 */

const {
  BO_LOC_HASH_MAC_DINH, taoBoKhopHash, chuanHoaTenMien, laAllowlist, cacMienUngVien,
} = require('./blocklist-bloom');
const fs = require('node:fs');
const path = require('node:path');
const { duongDuAn } = require('../duong-du-an');
const { moGoi, taoBoKhopFuse } = require('./binary-fuse');
const { moDelta } = require('./goi-delta');

let boNho = null;

function napMotLan() {
  if (boNho) return boNho;
  const goc = new Set();       // khớp tên miền và tên miền con của nó
  const hostChiDung = new Set(); // subdomain trên nền tảng dùng chung: chỉ khớp đúng host
  const soTheoNguon = { crawl: 0, crawlNenTang: 0, smsThat: 0 };

  const them = (tap, raw, khoa) => {
    const d = chuanHoaTenMien(raw);
    if (!d || laAllowlist(d) || tap.has(d)) return;
    tap.add(d);
    soTheoNguon[khoa] += 1;
  };

  try {
    // eslint-disable-next-line global-require
    const crawl = require('../../data/phishing-domains-crawled.json');
    for (const d of crawl.domains || []) them(goc, d, 'crawl');
    for (const d of crawl.subdomainsOnSharedHosts || []) them(hostChiDung, d, 'crawlNenTang');
  } catch (e) {
    console.error('[mien-lua] không nạp được phishing-domains-crawled.json:', e?.message);
  }
  try {
    // eslint-disable-next-line global-require
    const sms = require('../../data/phishing-domains-sms-that.json');
    for (const d of sms.domains || []) them(goc, d, 'smsThat');
  } catch (e) {
    console.error('[mien-lua] không nạp được phishing-domains-sms-that.json:', e?.message);
  }

  boNho = { goc, hostChiDung, soTheoNguon, hash: taoBoKhopHash(BO_LOC_HASH_MAC_DINH) };
  return boNho;
}

/**
 * Tra một URL hoặc hostname.
 * @returns {{ khop: boolean, mien: string|null, nguon: 'danh_sach'|'hash'|null }}
 */
function traMienLua(urlHoacHost) {
  const d = chuanHoaTenMien(urlHoacHost);
  if (!d || laAllowlist(d)) return { khop: false, mien: null, nguon: null };
  const { goc, hostChiDung, hash } = napMotLan();
  if (hostChiDung.has(d)) return { khop: true, mien: d, nguon: 'danh_sach' };
  for (const c of cacMienUngVien(d)) {
    if (goc.has(c)) return { khop: true, mien: c, nguon: 'danh_sach' };
  }
  const h = hash.kiemTra(d);
  if (h.khopChacChan) return { khop: true, mien: h.mienKhop || d, nguon: 'hash' };
  return { khop: false, mien: null, nguon: null };
}

let khoNen; // undefined: chưa nạp · null: không mở được
function napKhoNen() {
  if (khoNen !== undefined) return khoNen;
  khoNen = null;
  const tm = duongDuAn('backend', 'data', 'mien-lua');
  try {
    const f = moGoi(fs.readFileSync(path.join(tm, 'goc.kdff')));
    let delta = {};
    const moi = fs.readdirSync(tm).filter((t) => /^delta-\d{4}-\d{2}-\d{2}\.json$/.test(t)).sort().pop();
    if (moi) {
      const chu = fs.readFileSync(path.join(tm, moi), 'utf8');
      try { delta = { ...moDelta(chu, { goc: f.ma }), chu }; } catch (e) { console.error(`[mien-lua] bỏ ${moi}: ${e?.ma || e?.message}`); }
    }
    khoNen = { ...taoBoKhopFuse(f, delta), ma: f.ma, soMien: f.soMuc, chuDelta: delta.chu || null };
  } catch (e) {
    console.error('[mien-lua] không mở được kho nén goc.kdff:', e?.message);
  }
  return khoNen;
}

/** Trúng kho nén. Có thể trúng nhầm (khoảng 1/65.000), nên chỉ được dùng để nâng lên NGHI_NGO, không lên CAO. */
const nghiNgoMienLua = (u) => napKhoNen()?.kiemTra(u).loai === 'fuse_nghi_ngo';
/** Gói cập nhật đã qua kiểm chữ ký, để gửi xuống app; `null` khi không có. */
const deltaHienTai = () => napKhoNen()?.chuDelta || null;
/** Số tên miền trong kho nén; 0 khi không mở được. */
const thongKeKhoNen = () => napKhoNen()?.soMien || 0;

/** Số tên miền đã nạp — cho /api/version, /transparency và test. */
function thongKeMienLua() {
  const { goc, hostChiDung, soTheoNguon, hash } = napMotLan();
  return {
    tongTenMien: goc.size + hostChiDung.size,
    ...soTheoNguon,
    phienBanHash: hash.phienBan,
    soHash: hash.soLuongPrefix,
    khoNen: napKhoNen()?.soMuc ?? null,
  };
}

module.exports = { traMienLua, thongKeMienLua, nghiNgoMienLua, deltaHienTai, thongKeKhoNen };
