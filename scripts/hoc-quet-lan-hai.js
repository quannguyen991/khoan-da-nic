#!/usr/bin/env node
'use strict';
/**
 * HỌC LỚP QUÉT THỨ HAI (`backend/src/analysis/quet-lan-hai.js`) từ kho mẫu ĐÃ MỞ.
 *
 *   node scripts/hoc-quet-lan-hai.js                         chấm giấu nguồn, tám phần song song, in bảng (khoảng một phút)
 *   node scripts/hoc-quet-lan-hai.js --ghi                   học trên toàn bộ kho mở, ghi tệp trọng số
 *
 * GIẤU NGUỒN: khi chấm một nguồn thì mọi tin của nguồn đó, cả hai nửa, bị bỏ khỏi phần học. Bộ KÍN không bao giờ được học.
 * Tin thật trong `eval/du-lieu-mo` (sms-vn: trannguyenthaituan/vietnamese_sms_dataset, CC BY 4.0; hai kho tiếng Anh ghi dưới) chỉ học
 * dòng chẵn; dòng lẻ để dành chấm. Kho tin người dùng gửi (`eval/mau-that`) không được đọc.
 * Không dùng số ngẫu nhiên của máy, nên học lại trên cùng kho ra đúng tệp cũ.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { timTep, docTep, laBoKin } = require('../eval/do-bo-mau');
const { rutGon, dacTrung, cacKhuc, SO_O, BIT, TEP, IT_TU_NHAT } = require('../backend/src/analysis/quet-lan-hai');

const EVAL = path.join(__dirname, '../eval');
const VONG = 16; const PHAT = 2e-6; const BUOC = 0.6;
/** Chọn bằng bảng chấm giấu nguồn, 29/12/2026: cả tin ≥ 1,75 hoặc một khúc ≥ 2. */
const NGUONG = 1.75; const NGUONG_KHUC = 2;

/** Tên nguồn: hai nửa học và kín của một lượt soạn là CÙNG nguồn. */
function nguon(tep) {
  const t = path.relative(EVAL, tep).split(path.sep).join('/');
  if (t.startsWith('du-lieu-mo/')) return t.includes('sms-vn') ? 'du-lieu-mo' : t.replace('.jsonl', '');
  return t.startsWith('kich-ban-2027/') ? t.replace(/-(?:cham|luyen)(?=\.)|\.jsonl$/g, '') : t.split('/')[0];
}

function docKho() {
  const thay = new Map(); const ds = [];
  // Bộ kín đọc trước: tin nào trùng thì tính là kín, không lọt vào phần học.
  // `timTep` bỏ bộ tin nước ngoài vì đo riêng; ở đây cần cả nửa để học lẫn nửa kín.
  // Tiếng Anh thiếu tin lành nên thêm hai kho mở: UCI SMS Spam Collection (CC BY 4.0) và BothBosu/scam-dialogue (Apache 2.0).
  const nn = [...['sms-en-thuc-te-2026.jsonl', 'scam-dialogues-en-2026.jsonl'].map((t) => path.join(EVAL, 'du-lieu-mo', t)), ...['nuoc-ngoai-28-12.jsonl', 'nuoc-ngoai-28-12-cham.jsonl'].map((t) => path.join(EVAL, 'kich-ban-2027', t))];
  for (const f of [...timTep(), ...nn].sort((a, b) => laBoKin(b) - laBoKin(a) || (a < b ? -1 : 1))) {
    docTep(f).forEach((x, i) => {
      const kin = laBoKin(f) || (f.includes('du-lieu-mo') && i % 2 === 1);
      const chu = rutGon(x.t);
      if (chu.length < 8) return; // chữ Trung, Nhật, Thái… rút gọn không còn gì để học
      if (thay.has(chu)) return;
      thay.set(chu, 1); ds.push({ t: x.t, chu, y: x.p === 'lua' ? 1 : 0, kin, nguon: nguon(f), ...dacTrung(chu) });
    });
  }
  return ds;
}

/** Xáo cố định theo hạt giống. */
function xao(n, hat) {
  const a = Array.from({ length: n }, (_, i) => i); let s = hat >>> 0;
  for (let i = n - 1; i > 0; i -= 1) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Mọi khúc cắt từ tin LÀNH cũng là lành, nên học thêm được. Khúc của tin lừa thì không biết khúc nào lừa, không dùng. */
function themKhuc(ds) {
  const thay = new Set(ds.map((x) => x.chu)); const ra = [...ds];
  for (const x of ds) if (!x.y) for (const k of cacKhuc(x.t)) { const chu = rutGon(k); if (thay.has(chu)) continue; thay.add(chu); ra.push({ chu, y: 0, ...dacTrung(chu) }); }
  return ra;
}

/** Hồi quy logistic, AdaGrad. Hai lớp được cân bằng số lượng. */
function hoc(goc) {
  const ds = themKhuc(goc);
  const w = new Float64Array(SO_O); const G = new Float64Array(SO_O).fill(1e-8); let b = 0; let Gb = 1e-8;
  const lua = ds.filter((x) => x.y).length; const nang = [ds.length / (2 * (ds.length - lua)), ds.length / (2 * lua)];
  const tw = new Float64Array(SO_O); let tb = 0;
  for (let v = 0; v < VONG; v += 1) {
   for (const i of xao(ds.length, 7919 * (v + 1))) {
    const x = ds[i]; let z = b;
    for (let k = 0; k < x.o.length; k += 1) z += w[x.o[k]] * x.g[k];
    const e = (1 / (1 + Math.exp(-z)) - x.y) * nang[x.y];
    for (let k = 0; k < x.o.length; k += 1) { const j = x.o[k]; const d = e * x.g[k] + PHAT * ds.length * w[j] / 50; G[j] += d * d; w[j] -= BUOC * d / Math.sqrt(G[j] + 0.1); }
    Gb += e * e; b -= 0.1 * e / Math.sqrt(Gb + 0.1);
   }
   // Trung bình nửa sau các vòng: lấy riêng vòng cuối thì thêm một tin cũng đủ làm vài câu nhảy qua lại quanh ngưỡng.
   if (v >= VONG / 2) { for (let j = 0; j < SO_O; j += 1) tw[j] += w[j]; tb += b; }
  }
  const n = Math.floor(VONG / 2);
  return { w: tw.map((x) => x / n), b: tb / n };
}
const cham = (m, x) => { let z = m.b; for (let k = 0; k < x.o.length; k += 1) z += m.w[x.o[k]] * x.g[k]; return z; };

function chinh(doi) {
  const lay = (t) => { const i = doi.indexOf(t); return i >= 0 ? doi[i + 1] : null; };
  const ds = docKho();
  if (doi.includes('--ghi')) {
    const m = hoc(ds.filter((x) => !x.kin)); let to = 0; for (const v of m.w) to = Math.max(to, Math.abs(v));
    const thang = to / 127; const w = Int8Array.from(m.w, (v) => Math.round(v / thang));
    const mo = ds.filter((x) => !x.kin);
    fs.writeFileSync(TEP, `${JSON.stringify({ _doc: 'Do scripts/hoc-quet-lan-hai.js dung tu kho mau da mo. Khong sua tay.', bit: BIT, thang, chan: m.b, nguong: NGUONG, nguongKhuc: NGUONG_KHUC, soTin: mo.length, soTinLua: mo.filter((x) => x.y).length, w: Buffer.from(w.buffer).toString('base64') })}\n`);
    console.log(`đã ghi ${TEP}, ${mo.length} tin`); return;
  }
  if (!lay('--phan')) return songSong();
  const { analyze } = require('../backend/src/analysis/pipeline');
  const [i, n] = lay('--phan').split('/').map(Number); const ra = [];
  [...new Set(ds.map((x) => x.nguon))].sort().filter((_, k) => k % n === i).forEach((g) => {
    const m = hoc(ds.filter((x) => !x.kin && x.nguon !== g));
    for (const x of ds) if (x.nguon === g) ra.push([g, x.y, analyze({ vanBan: x.t, khongQuetLanHai: true }).nhan === 'CHUA_THAY' ? 0 : 1, x.chu.split(' ').length < IT_TU_NHAT ? -99 : cham(m, x), x.kin ? 1 : 0, ...phu(m, x)]);
  });
  fs.writeFileSync(lay('--ra'), JSON.stringify(ra));
}

/** Chia nguồn cho tám tiến trình (ít hơn nếu máy ít nhân), rồi gộp. Phần nào hỏng thì không in bảng. */
async function songSong() {
  const n = Math.max(1, Math.min(8, os.cpus().length - 2)); const tm = fs.mkdtempSync(path.join(os.tmpdir(), 'kd-quet-'));
  try {
    const ma = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((x) => {
      spawn(process.execPath, [__filename, '--phan', `${i}/${n}`, '--ra', path.join(tm, `${i}.json`)], { stdio: 'inherit' }).on('exit', x);
    })));
    if (ma.some((m) => m !== 0)) throw new Error('Có phần chấm bị hỏng, không gộp.');
    gop(Array.from({ length: n }, (_, i) => path.join(tm, `${i}.json`)));
  } finally { fs.rmSync(tm, { recursive: true, force: true }); }
}

/** Hai phép phụ: đọc theo từng khúc câu, và đọc khi tin bị pha loãng bằng câu lành (mánh né dễ nhất). */
const LOANG = ['Chào buổi sáng cả nhà, hôm nay trời đẹp quá, nhớ ăn sáng đầy đủ nhé.', 'Chiều mẹ nấu canh chua, con về sớm ăn cơm với bố mẹ. Cuối tuần cả nhà mình về quê thăm ông bà nha.'];
function phu(m, x) {
  const khuc = (t) => Math.max(...cacKhuc(t).map((k) => cham(m, dacTrung(rutGon(k)))), -99);
  const loang = `${LOANG[0]} ${x.t} ${LOANG[1]}`;
  return [khuc(x.t), cham(m, dacTrung(rutGon(loang))), khuc(loang)];
}

function gop(tep) {
  const ds = tep.flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
  const dem = (a, t) => { const L = a.filter((x) => x[1]); const H = a.filter((x) => !x[1]); return [L.length, L.filter((x) => !x[2] && x[3] < t).length, H.length, H.filter((x) => x[2] || x[3] >= t).length]; };
  for (const t of [Infinity, 0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4]) { const [l, s, h, b] = dem(ds, t); const [kl, ks, kh, kb] = dem(ds.filter((x) => x[4]), t); console.log(`ngưỡng ${String(t).padEnd(8)} mọi nguồn: lọt ${s}/${l} báo nhầm ${b}/${h}   riêng bộ kín: lọt ${ks}/${kl} báo nhầm ${kb}/${kh}`); }
  const L = ds.filter((x) => x[1] && !x[2]); const H = ds.filter((x) => !x[1] && !x[2]);
  for (const [ten, k] of [['cả tin', 3], ['từng khúc', 5], ['cả tin, bị pha loãng', 6], ['từng khúc, bị pha loãng', 7]]) console.log(ten.padEnd(26), [1.5, 2, 2.5, 3].map((t) => `≥${t}: bắt ${L.filter((x) => x[k] >= t).length}/${L.length} nhầm thêm ${H.filter((x) => x[k] >= t).length}`).join('   '));
  for (const [a, b] of [[2, 99], [2, 2], [2, 2.5], [2, 3], [1.5, 1.5], [1.5, 2], [1.75, 2], [1.5, 2.5], [1, 1.5], [1, 2]]) { const c = (k, p) => k.filter((x) => (p ? x[6] : x[3]) >= a || (p ? x[7] : x[5]) >= b).length; const K = (d) => d.filter((x) => x[4]); console.log(`cả tin ≥${a} hoặc khúc ≥${b}: bắt ${c(L)}/${L.length}, pha loãng ${c(L, 1)}, nhầm thêm ${c(H)} | bộ kín bắt ${c(K(L))}/${K(L).length} nhầm thêm ${c(K(H))}`); }
  for (const g of [...new Set(ds.map((x) => x[0]))].sort()) { const a = ds.filter((x) => x[0] === g); const o = [Infinity, 1.5, 1.75, 2].map((t) => dem(a, t)); console.log(g.padEnd(34), `lọt ${o.map((x) => x[1]).join(' → ')} /${o[0][0]}`.padEnd(34), `nhầm ${o.map((x) => x[3]).join(' → ')} /${o[0][2]}`); }
}

if (require.main === module) Promise.resolve(chinh(process.argv.slice(2))).catch((e) => { console.error(e.message); process.exitCode = 1; });
module.exports = { nguon, docKho, hoc, cham };
