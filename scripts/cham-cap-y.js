#!/usr/bin/env node
'use strict';
/**
 * CHẤM TỪNG CẶP, TỪNG BỘ BA Ý trên kho ĐÃ MỞ: ghép nào nổ nhiều ở tin lừa mà hầu như không nổ ở tin lành.
 *   node scripts/cham-cap-y.js [--ba] [--toi-da 12]
 * Không đọc bộ kín. Cột: lừa nổ, trong đó đang im / đang vàng; lành nổ, trong đó đang im.
 */
const path = require('node:path');
const { timTep, docTep, laBoKin, cham } = require('../eval/do-bo-mau');
const { docY, Y } = require('../backend/src/analysis/bang-y-viet');

(async () => {
  const lay = (t, m) => { const i = process.argv.indexOf(t); return i > 0 ? Number(process.argv[i + 1]) : m; };
  const thay = new Set(); const tin = [];
  for (const f of timTep().filter((t) => !laBoKin(t))) for (const x of docTep(f)) if (!thay.has(x.t)) { thay.add(x.t); tin.push(x); }
  const kq = await cham(tin.map((x) => x.t), path.join(__dirname, '..'));
  const ten = Object.keys(Y).filter((t) => !['daGat', 'canhGiac'].includes(t));
  const nen = tin.map((x, i) => { const co = docY(x.t.normalize('NFC')); return { lua: x.p === 'lua', b: kq[i].b, y: new Set(Object.keys(co)), dai: x.t.length }; }).filter((x) => x.dai < 600);
  const LUA = nen.filter((x) => x.lua).length; const LANH = nen.length - LUA;
  const ra = [];
  const thu = (ds, them) => {
    const o = { l: 0, im: 0, vang: 0, h: 0, him: 0 };
    for (const x of nen) { if (!ds.every((d) => x.y.has(d)) || (them && x.y.has('canhGiac'))) continue; if (x.lua) { o.l += 1; if (x.b === 0) o.im += 1; if (x.b === 1) o.vang += 1; } else { o.h += 1; if (x.b === 0) o.him += 1; } }
    if (o.im >= 1) ra.push([ds.join('+'), o]);
  };
  for (let i = 0; i < ten.length; i += 1) for (let j = i + 1; j < ten.length; j += 1) { if (!process.argv.includes('--ba')) thu([ten[i], ten[j]], true); else for (let k = j + 1; k < ten.length; k += 1) thu([ten[i], ten[j], ten[k]], true); }
  console.log(`${LUA} tin lừa, ${LANH} tin lành`);
  const diem = ([, o]) => (o.im + 0.5) / (o.him + 1.5);
  for (const [t, o] of ra.filter(([, o]) => o.him <= lay('--toi-da', 6)).sort((a, b) => diem(b) - diem(a)).slice(0, lay('--dong', 90))) console.log(t.padEnd(38), `lừa ${o.l} (im ${o.im}, vàng ${o.vang})`.padEnd(30), `lành ${o.h} (đang im ${o.him})`);
})();
