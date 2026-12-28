'use strict';
/**
 * Dựng `backend/src/analysis/doc-dung-dau.json`: cặp chữ KHÔNG DẤU chỉ có một cách đọc.
 *   node scripts/lap-bang-doc-dau.js
 *
 * Nguồn: câu tiếng Việt có dấu trong eval/ đã mở, dataset SMS, docs/ và chú thích mã nguồn. KHÔNG đọc bộ kín
 * (`*-cham.jsonl`, g5/g8/g9, kiem-mu): bảng học từ đó thì số đo trên bộ kín mất nghĩa.
 * Một cặp chỉ được ghi khi gặp ở ít nhất NHO_NHAT câu khác nhau và gần như luôn đọc một kiểu (TINH trở lên).
 */
const fs = require('fs');
const path = require('path');
const { boDau, chuanDauThanh } = require('../backend/src/analysis/context-builder');
const { layPack } = require('../backend/src/analysis/locale-pack-registry');
const { chuTrongMau, tachChu, khoaQuanh } = require('../backend/src/analysis/doc-dung-dau');

const GOC = path.join(__dirname, '..');
const NHO_NHAT = 5;
const TINH = 0.98;
const KIN = /-cham\.jsonl$|g5-12-2026|g8-12|g9-12|kiem-mu/;
const cau = new Set();
const them = (s) => String(s).normalize('NFC').toLowerCase().split(/(?<!\d)\.|\.(?!\d)|[\n!?;|"“”(){}*`]+/).forEach((c) => {
  const x = chuanDauThanh(c.replace(/\s+/g, ' ').trim());
  const tu = x.split(' ');
  if (tu.length >= 3 && tu.filter((t) => boDau(t) !== t).length * 3 >= tu.length) cau.add(x);
});
const moiChuoi = (o) => { if (typeof o === 'string') them(o); else if (o && typeof o === 'object') Object.values(o).forEach(moiChuoi); };
(function quet(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) { if (!/node_modules|results|dist|^\./.test(f.name)) quet(p); continue; }
    if (KIN.test(p)) continue;
    if (/\.jsonl$/.test(f.name)) fs.readFileSync(p, 'utf8').split('\n').forEach((l) => { try { moiChuoi(JSON.parse(l)); } catch { /* dòng trống */ } });
    else if (/\.(md|js|ts|tsx)$/.test(f.name)) them(fs.readFileSync(p, 'utf8').replace(/\n\s*(?:\*|\/\/)?/g, ' '));
  }
}).call(null, path.join(GOC, 'eval'));
for (const d of ['docs', 'src', 'backend/src']) (function quet(t) {
  for (const f of fs.readdirSync(t, { withFileTypes: true })) {
    const p = path.join(t, f.name);
    if (f.isDirectory()) quet(p);
    else if (/\.(md|js|ts|tsx)$/.test(f.name) && !/locale-packs/.test(p)) them(fs.readFileSync(p, 'utf8').replace(/\n\s*(?:\*|\/\/)?/g, ' '));
  }
}(path.join(GOC, d)));
moiChuoi(JSON.parse(fs.readFileSync(path.join(GOC, 'backend/data/real-sms-vn-2026.json'), 'utf8')));

// Chỉ giữ chữ mà có mẫu nào đó đang cần một cách đọc KHÁC.
const can = new Map();
const canDau = new Set();   // chữ mà mẫu `canDau` cần: phải trả được dấu thì mẫu đó mới soi được tin không dấu
for (const ds of Object.values(layPack('vi-VN').directPatterns)) for (const m of ds) {
  for (const [f, cach] of chuTrongMau(m.pattern)) { if (!can.has(f)) can.set(f, []); can.get(f).push(cach); }
  if (m.canDau) for (const src of [m.pattern, ...(m.cung || [])]) for (const cach of chuTrongMau(src).values()) for (const c of cach) canDau.add(c);
}
// Bộ nhận lời kể lành cũng soi tin không dấu.
for (const src of require('../backend/src/analysis/loi-ke-lanh').MAU_KE) for (const [f, cach] of chuTrongMau(src)) { if (!can.has(f)) can.set(f, []); can.get(f).push(cach); }
const canGap = new Set([...canDau].map(boDau));
const canChu = (f, doc) => canDau.has(doc) || (can.get(f) || []).some((cach) => !cach.has(doc));

const dem = new Map();
const cong = (k, doc) => { if (!dem.has(k)) dem.set(k, new Map()); const m = dem.get(k); m.set(doc, (m.get(doc) || 0) + 1); };
for (const c of cau) {
  const tu = tachChu(c).map((x) => x.t);
  const gap = tu.map(boDau);
  tu.forEach((t, i) => { if (/^\p{L}+$/u.test(t) && (can.has(gap[i]) || canGap.has(gap[i]))) for (const k of khoaQuanh(gap, i)) cong(k, t); });
}
// Chữ mẫu `canDau` viết không dấu ("chi", "bao") mà ngoài đời thường mang dấu: không chắc thì không được tính là khớp.
const dangTron = new Map();
for (const ds of Object.values(layPack('vi-VN').directPatterns)) for (const m of ds) if (m.canDau) {
  for (const [f, cach] of chuTrongMau(m.pattern)) if (cach.has(f)) dangTron.set(f, [0, 0]);
}
for (const c of cau) for (const { t } of tachChu(c)) { const d = dangTron.get(boDau(t)); if (d) d[t === boDau(t) ? 0 : 1] += 1; }
const mapMo = [...dangTron].filter(([, [tron, dau]]) => dau > tron).map(([f]) => f).sort();

const ra = {};
let so = 0;
// Cụm đời thường tự soạn: kho chữ của dự án thiếu mảng này. Cụm nào kho chữ cho thấy còn cách đọc khác thì bỏ.
const chac = new Map();
let trai = 0;
for (const cum of fs.readFileSync(path.join(__dirname, 'cum-tu-quen.txt'), 'utf8').split(/[,\n]/).map((x) => chuanDauThanh(x.trim().normalize('NFC').toLowerCase())).filter(Boolean)) {
  const tu = cum.split(' ');
  if (tu.length < 2) continue;
  const gap = tu.map(boDau);
  // Cụm từ hai chữ dùng khoá hai chữ; cụm dài hơn chỉ dùng khoá ba chữ, vì từng đôi trong nó chưa chắc một nghĩa.
  tu.forEach((t, i) => { if (can.has(gap[i]) || canDau.has(t)) for (const k of khoaQuanh(gap, i).filter((x) => x.split(' ').length === Math.min(3, tu.length))) {
    const m = dem.get(k);
    const khac = m ? [...m].filter(([d]) => d !== t && d !== gap[i]).reduce((x, [, n]) => x + n, 0) : 0;
    if (khac > 1 && khac * 20 > (m.get(t) || 0)) { trai += 1; if (process.argv.includes('--xem')) console.log('bỏ', cum, '|', k, [...m].map((x) => x.join(':')).join(' ')); continue; }
    if (chac.has(k) && chac.get(k) !== t) { chac.set(k, null); continue; }
    chac.set(k, t);
  } });
}
for (const [k, m] of dem) {
  const tong = [...m.values()].reduce((x, y) => x + y, 0);
  const [doc, n] = [...m].sort((x, y) => y[1] - x[1])[0];
  if (!chac.has(k) && n >= NHO_NHAT && n / tong >= TINH) chac.set(k, doc);
}
for (const [k, doc] of chac) {
  if (!doc) continue;   // hai cụm quen đọc khác nhau
  const f = k.match(/_([a-z]+)/)[1];
  // Chữ vốn không dấu thì trả dấu cũng không đổi gì.
  if (doc === f || !canChu(f, doc)) continue;
  // Cụm dài chỉ giữ khi cụm ngắn nằm trong nó chưa nói được điều đó.
  const tu = k.split(' ');
  if (tu.length === 3) {
    const v = tu.findIndex((x) => x[0] === '_');
    const ngan = v === 0 ? [`${tu[0]} ${tu[1]}`] : v === 2 ? [`${tu[1]} ${tu[2]}`] : [`${tu[0]} ${tu[1]}`, `${tu[1]} ${tu[2]}`];
    if (ngan.some((x) => chac.get(x) === doc)) continue;
  }
  (ra[doc] ||= []).push(k.replace(`_${f}`, '_'));
  so += 1;
}
const xep = Object.fromEntries([['?', mapMo.join('|')], ...Object.keys(ra).sort().map((d) => [d, ra[d].sort().join('|')])]);
fs.writeFileSync(path.join(GOC, 'backend/src/analysis/doc-dung-dau.json'), `${JSON.stringify(xep, null, 1)}\n`);
console.log(`${cau.size} câu, ${so} cặp, ${Object.keys(xep).length} chữ, bỏ ${trai} cụm quen trái kho chữ, ${Math.round(JSON.stringify(xep).length / 1024)} KB`);
