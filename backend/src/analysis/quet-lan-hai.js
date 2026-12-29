'use strict';
/**
 * ══════ LỚP QUÉT THỨ HAI — 29/12/2026 (rule 4.0.0) ══════
 *
 * Bảng mẫu và bảng ý chỉ bắt được điều người viết luật nghĩ ra. Lớp này là một mô hình thống kê nhỏ (hồi quy logistic trên chữ
 * và cụm chữ), học từ kho mẫu ĐÃ MỞ của dự án, trả lời đúng một câu: cách viết của tin này có giống các tin lừa đã biết không.
 *
 * Chủ dự án đồng ý thêm ngày 29/12/2026, với bốn giới hạn khoá trong mã và trong `test/quet-lan-hai.test.js`:
 *   ① Chỉ bật MỘT tín hiệu, có câu trích. Không trả điểm, mức hay nhãn ra ngoài (§4.2).
 *   ② Chỉ được hỏi khi mọi lớp khác đã ra "chưa thấy dấu hiệu". Nên nó chỉ nâng lên Nghi ngờ, không hạ và không tạo ra báo đỏ.
 *   ③ Hỏng tệp trọng số thì lớp này đứng yên, bộ luật chạy như cũ.
 *   ④ Không gọi mạng, không ghi lại nội dung.
 *
 * Tệp trọng số do `scripts/hoc-quet-lan-hai.js` dựng; bộ KÍN không bao giờ được đưa vào để học.
 */
const fs = require('node:fs');
const path = require('node:path');

const TEP = path.join(__dirname, 'quet-lan-hai.json');
const MA = 'MAN_SCAM_LIKE_WORDING';
const BIT = 17;
const SO_O = 1 << BIT;
const DAI_NHAT = 4000;
/** Quá ngắn thì không đủ chữ để so. */
const IT_TU_NHAT = 8;

/** Bỏ dấu, gộp số, link và số điện thoại: mô hình học cách nói, không học tên miền hay con số cụ thể. */
function rutGon(s) {
  return String(s).slice(0, DAI_NHAT).normalize('NFD').replace(/[\u0300-\u036f\u200b-\u200f\u2060\ufeff]/g, '').replace(/[đĐ]/g, 'd').toLowerCase()
    .replace(/\[(?:url|link)\]|https?:\/\/\S+|www\.\S+|\b[a-z\d-]+(?:\.[a-z\d-]+)*\.(?:com|vn|net|org|info|top|xyz|shop|vip|club|online|site|cc|me|io|app|example|test)\b\S*/g, ' zlink ')
    .replace(/\[(?:number|phone|stk|date|point|time)\]/g, ' 0 ').replace(/\[money\]/g, ' 0 dong ')
    .replace(/\d[\d.,]*/g, ' 0 ').replace(/[^a-z0]+/g, ' ').trim();
}

/** FNV-1a rút về BIT bit. */
function bam(s, muoi) {
  let h = (2166136261 ^ muoi) >>> 0;
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return (h ^ (h >>> BIT)) & (SO_O - 1);
}

/** Đặc trưng: cụm 1–3 từ và cụm 3–5 chữ trong từng từ. Hai khối được chuẩn hoá riêng để tin dài không lấn tin ngắn. */
function dacTrung(chu) {
  const tu = chu.split(' ').filter(Boolean);
  const khoi = [new Map(), new Map()];
  const them = (k, o) => khoi[k].set(o, (khoi[k].get(o) || 0) + 1);
  for (let i = 0; i < tu.length; i += 1) {
    let c = '';
    for (let n = 0; n < 3 && i + n < tu.length; n += 1) { c += (n ? ' ' : '') + tu[i + n]; them(0, bam(c, n + 1)); }
    const w = ` ${tu[i]} `;
    for (let n = 3; n <= 5; n += 1) for (let j = 0; j + n <= w.length; j += 1) them(1, bam(w.slice(j, j + n), 10 + n));
  }
  const o = []; const g = [];
  for (const k of khoi) {
    let tong = 0; const dau = g.length;
    for (const [a, d] of k) { const v = 1 + Math.log(d); o.push(a); g.push(v); tong += v * v; }
    const chia = Math.sqrt(tong) || 1;
    for (let i = dau; i < g.length; i += 1) g[i] /= chia;
  }
  return { o, g, soTu: tu.length };
}

/**
 * Mặc định nạp bằng `require` để esbuild gói tệp vào `dist/server.cjs`. Đọc theo `__dirname` thì trên web tìm không thấy tệp và
 * lớp quét đứng yên mà không ai biết (bắt được 29/12/2026 khi hỏi thử bản đóng gói).
 * @returns {{w: Int8Array, thang: number, chan: number, nguong: number, nguongKhuc: number}|null} */
function napTrongSo(tep) {
  try {
    const t = tep ? JSON.parse(fs.readFileSync(tep, 'utf8')) : require('./quet-lan-hai.json');
    const w = new Int8Array(Buffer.from(t.w, 'base64'));
    const so = [t.thang, t.chan, t.nguong, t.nguongKhuc];
    if (t.bit !== BIT || w.length !== SO_O || !so.every(Number.isFinite) || t.thang <= 0) return null;
    return { w, thang: t.thang, chan: t.chan, nguong: t.nguong, nguongKhuc: t.nguongKhuc };
  } catch { return null; }
}

function logit(chu, m) {
  const { o, g } = dacTrung(chu);
  let z = m.chan;
  for (let i = 0; i < o.length; i += 1) z += m.w[o[i]] * m.thang * g[i];
  return z;
}

/** Các khúc câu liền nhau, mỗi khúc khoảng 12 đến 40 từ. Kẻ lừa pha thêm câu lành thì khúc chứa lời lừa vẫn đứng riêng. */
function cacKhuc(vanBan) {
  const cau = (vanBan.slice(0, DAI_NHAT).match(/[^\n.!?;]+[.!?;]*/g) || []).map((c) => c.trim()).filter((c) => /\p{L}/u.test(c)).slice(0, 40);
  const ra = [];
  for (let i = 0; i < cau.length; i += 1) {
    let k = ''; let n = 0;
    for (let j = i; j < cau.length && n < 40; j += 1) { k += (k ? ' ' : '') + cau[j]; n = k.split(/\s+/).length; if (n >= 12) ra.push(k); }
  }
  return ra;
}

let nho;
/**
 * @param {string} vanBan
 * @returns {{id: string, state: 'present', source: 'thong_ke', confidence: number, evidence: Array}|null} null = không bật cờ
 */
function quetLanHai(vanBan, m = (nho === undefined ? (nho = napTrongSo()) : nho)) {
  if (!m || typeof vanBan !== 'string') return null;
  const chu = rutGon(vanBan);
  if (chu.split(' ').length < IT_TU_NHAT) return null;
  if (!(logit(chu, m) >= m.nguong || cacKhuc(vanBan).some((k) => logit(rutGon(k), m) >= m.nguongKhuc))) return null;
  // Câu trích là câu giống tin lừa nhất, lấy nguyên văn từ tin.
  let hay = null;
  for (const c of vanBan.matchAll(/[^\n.!?;]+[.!?;]*/g)) {
    if (!/\p{L}/u.test(c[0])) continue;
    const z = logit(rutGon(c[0]), m);
    if (!hay || z > hay.z) hay = { z, c };
  }
  if (!hay) return null;
  const quote = hay.c[0].trim().slice(0, 160);
  const start = vanBan.indexOf(quote, hay.c.index);
  return { id: MA, state: 'present', source: 'thong_ke', confidence: 1, evidence: [{ quote, start, end: start + quote.length, sourceId: 'van_ban' }] };
}

module.exports = { quetLanHai, cacKhuc, rutGon, dacTrung, logit, napTrongSo, MA, BIT, SO_O, TEP, IT_TU_NHAT };
