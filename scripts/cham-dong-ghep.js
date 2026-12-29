#!/usr/bin/env node
'use strict';
/**
 * LỜI / LỖ CỦA TỪNG DÒNG `GHEP` trên kho ĐÃ MỞ: dòng này kéo được mấy tin lừa đang im, đổi lại đánh nhầm mấy tin lành.
 *   node scripts/cham-dong-ghep.js --so <cây luật cũ> [--xem 7] [--lanh]
 * --phan i/n chỉ chấm phần thứ i, để chạy n phần song song. --xem n in tin của dòng n; --lanh in mọi tin lành bị kéo lên. Không đọc bộ kín.
 */
const path = require('node:path');
const { timTep, docTep, laBoKin, cham, chamCu } = require('../eval/do-bo-mau');
const { GHEP, soiBangY } = require('../backend/src/analysis/bang-y-viet');

(async () => {
  const thay = new Set(); const tin = [];
  for (const f of timTep().filter((t) => !laBoKin(t))) for (const x of docTep(f)) if (!thay.has(x.t)) { thay.add(x.t); tin.push({ ...x, bo: path.basename(f) }); }
  const p = process.argv.indexOf('--phan');
  if (p > 0) { const [i, n] = process.argv[p + 1].split('/').map(Number); for (let k = tin.length - 1; k >= 0; k -= 1) if (k % n !== i) tin.splice(k, 1); }
  const cay = process.argv[process.argv.indexOf('--so') + 1];
  const vb = tin.map((x) => x.t);
  const [cu, moi] = [await chamCu(vb, path.resolve(cay)), await cham(vb, path.join(__dirname, '..'))];
  const i = process.argv.indexOf('--xem'); const xem = i > 0 ? Number(process.argv[i + 1]) : -1;
  const o = GHEP.map(() => ({ lua: 0, lanh: 0, luaR: 0, lanhR: 0 }));
  tin.forEach((x, k) => {
    if (moi[k].b <= cu[k].b) return;
    const no = GHEP.map((g, n) => (soiBangY(x.t, /https?:|www\.|\.(?:com|vn|me|top|xyz|biz|org|net)\b/i.test(x.t), [g]).length ? n : -1)).filter((n) => n >= 0);
    for (const n of no) { o[n][x.p] += 1; if (no.length === 1) o[n][`${x.p}R`] += 1; }
    if ((process.argv.includes('--lanh') && x.p === 'lanh') || no.includes(xem)) console.log(`${x.p} ${cu[k].b}→${moi[k].b} dòng ${no.join(',')} ${x.bo}\n   ${x.t.replace(/\s+/g, ' ').slice(0, 260)}`);
  });
  o.forEach((r, n) => console.log(String(n).padStart(3), `lừa +${r.lua} (riêng ${r.luaR})`.padEnd(24), `lành +${r.lanh} (riêng ${r.lanhR})`.padEnd(24), GHEP[n][1].join('+'), '|', GHEP[n][2].join('/')));
})();
