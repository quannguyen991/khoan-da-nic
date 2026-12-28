'use strict';
/**
 * ĐỌC ĐÚNG CHỮ KHÔNG DẤU (rule 3.6.0, 28/12/2026).
 *
 * Mẫu có dấu được bỏ dấu rồi so với tin không dấu, nên "bữa" thành "bùa", "khó khăn" thành "khẩn", "hoạt động"
 * thành "đồng". Đo trên 2.109 tin lành: có dấu bị báo 47 tin, bỏ dấu lên 137.
 *
 * Ở đây chỉ trả lời một câu: đứng cạnh chữ này, chữ không dấu kia CÓ CHẮC là chữ nào không? Bảng
 * `doc-dung-dau.json` chỉ giữ cặp gần như luôn đọc một kiểu. Mẫu đang cần một chữ KHÁC thì chữ đó được trả dấu
 * lại, nên lượt khớp nhầm trượt. Mẫu cần đúng chữ đó, hoặc chữ không chắc, thì không đổi gì.
 * Đây là đọc cho đúng, không phải cụm tắt cảnh báo (§12): chữ nằm ngoài cặp, câu khác, mẫu khác vẫn soi như thường.
 */
const { boDau, chuanDauThanh } = require('./context-builder');

let BANG = {};
try { BANG = require('./doc-dung-dau.json'); } catch { /* chưa dựng bảng: coi như không chắc chữ nào */ }

const TRA = new Map();   // "kho _khan" → "khăn"
const MAP_MO = new Set((BANG['?'] || '').split('|'));   // chữ thường mang dấu: "chi", "bao"
for (const [doc, ds] of Object.entries(BANG)) if (doc !== '?') for (const k of ds.split('|')) TRA.set(k.replace('_', () => `_${boDau(doc)}`), doc);

/** Bỏ vế loại trừ "(?!…)", "(?<!…)": chữ ở đó là chữ mẫu KHÔNG muốn gặp. */
function boVeLoaiTru(src) {
  let ra = '';
  for (let i = 0; i < src.length; i += 1) {
    if (!/^\(\?<?!/.test(src.slice(i, i + 4)) || src[i - 1] === '\\') { ra += src[i]; continue; }
    let sau = 0;
    for (; i < src.length; i += 1) {
      if (src[i] === '\\') { i += 1; continue; }
      if (src[i] === '(') sau += 1;
      else if (src[i] === ')' && (sau -= 1) === 0) break;
    }
    ra += ' ';
  }
  return ra;
}

/** Cách đọc mà một mẫu đang cần, theo từng chữ không dấu. Mẫu viết không dấu, hoặc có [eể] giữa chữ, thì không xét. */
const KHONG_XET = new Map();
function chuTrongMau(pattern) {
  const src = boVeLoaiTru(chuanDauThanh(String(pattern).normalize('NFC').toLowerCase()));
  if (boDau(src) === src || [...src.matchAll(/\[[^\]]*\]/g)].some(([l]) => !l.startsWith('[^') && !/[a-z]-[a-zà-ỹ]/.test(l) && boDau(l) !== l)) return KHONG_XET;
  const ra = new Map();
  for (const t of src.replace(/\[[^\]]*\]|\\[a-z]|\(\?(?:<?[=!]|:)/g, ' ').match(/\p{L}+/gu) || []) {
    const f = boDau(t);
    if (!ra.has(f)) ra.set(f, new Set());
    ra.get(f).add(t);
  }
  return ra;
}

const NHO_MAU = new Map();
const canGi = (pattern) => {
  if (!NHO_MAU.has(pattern)) { if (NHO_MAU.size > 20000) NHO_MAU.clear(); NHO_MAU.set(pattern, chuTrongMau(pattern)); }
  return NHO_MAU.get(pattern);
};

/** Chữ, số ("#"), hoặc dấu câu. "[date]", "28/12", "50.000d" đều là "#". */
const tachChu = (chuoi) => [...chuoi.matchAll(/\[[a-z ]{1,12}\]|\d[\p{L}\p{M}\d.,/:%-]*|[\p{L}\p{M}]+|[^\s\p{L}\d]/gu)]
  .map((m) => ({ i: m.index, t: /^[\d[]/.test(m[0]) ? '#' : m[0] }));
/** Các khoá tra bảng cho chữ thứ n: một hoặc hai chữ bên trái, một hoặc hai chữ bên phải. */
function khoaQuanh(tu, n) {
  const x = (i) => (tu[i] && /^(?:[a-z]+|#)$/.test(tu[i]) ? tu[i] : null);
  const [aa, a, b, bb] = [x(n - 2), x(n - 1), x(n + 1), x(n + 2)];
  const c = `_${tu[n]}`;
  return [a && `${a} ${c}`, b && `${c} ${b}`, aa && a && `${aa} ${a} ${c}`, b && bb && `${c} ${b} ${bb}`, a && b && `${a} ${c} ${b}`].filter(Boolean);
}

/** Những chữ trong đoạn mà bảng biết chắc cách đọc. @returns {Array<{i:number, f:string, doc:string}>} */
function chuBietChac(chuoi) {
  const tu = tachChu(chuoi);
  const ra = [];
  tu.forEach(({ i, t }, n) => {
    if (!/^[a-z]+$/.test(t)) return;
    const cach = new Set(khoaQuanh(tu.map((x) => x.t), n).map((k) => TRA.get(k)).filter(Boolean));
    if (cach.size === 1) ra.push({ i, f: t, doc: [...cach][0] });   // hai bên đọc khác nhau thì coi như không chắc
  });
  return ra;
}

const NHO_CHU = new Map();
const chacCua = (chuoi) => {
  if (!NHO_CHU.has(chuoi)) { if (NHO_CHU.size > 400) NHO_CHU.clear(); NHO_CHU.set(chuoi, chuBietChac(chuoi)); }
  return NHO_CHU.get(chuoi);
};

const NHO_TRA = new Map();
/**
 * Trả dấu cho MỌI chữ biết chắc, để mẫu chỉ chạy trên chữ có dấu (`canDau`) cũng soi được tin không dấu.
 * Chữ không chắc giữ nguyên không dấu nên mẫu không khớp bừa. Chỉ làm bắt thêm (§4.2).
 */
function traDauChac(chuoi) {
  if (NHO_TRA.has(chuoi)) return NHO_TRA.get(chuoi);
  let ra = chuoi;
  for (const { i, f, doc } of chacCua(chuoi)) ra = ra.slice(0, i) + doc + ra.slice(i + f.length);
  if (NHO_TRA.size > 400) NHO_TRA.clear();
  NHO_TRA.set(chuoi, ra);
  return ra;
}

/** Như `traDauChac`, nhưng chữ mập mờ ("chi" là chị, chỉ hay chi?) bị che đi để mẫu cần dấu không khớp vào nó. */
function banChac(chuoi) {
  const chac = new Set(chacCua(chuoi).map((c) => c.i));
  let ra = traDauChac(chuoi);
  if (ra === chuoi) return chuoi;
  for (const { i, t } of tachChu(chuoi)) if (!chac.has(i) && MAP_MO.has(t)) ra = ra.slice(0, i) + '~'.repeat(t.length) + ra.slice(i + t.length);
  return ra;
}

/** Trả dấu cho đúng những chữ mà mẫu này sẽ đọc nhầm. Giữ nguyên độ dài nên vị trí khớp không lệch. */
function docDungDau(chuoi, pattern) {
  if (TRA.size === 0) return chuoi;
  const can = canGi(pattern);
  if (can.size === 0) return chuoi;
  let ra = chuoi;
  for (const { i, f, doc } of chacCua(chuoi)) {
    const cach = can.get(f);
    if (cach && !cach.has(doc)) ra = ra.slice(0, i) + doc + ra.slice(i + f.length);
  }
  return ra;
}

module.exports = { docDungDau, traDauChac, banChac, chuBietChac, chuTrongMau, tachChu, khoaQuanh };
