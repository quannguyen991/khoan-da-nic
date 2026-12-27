'use strict';
/** Phase 5.2 — gói nháp th / ms / fil: đúng khuôn, và KHÔNG chạm được vào kết quả tiếng Việt. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const R = require('../backend/src/analysis/locale-pack-registry');
const { SIGNAL_IDS } = require('../backend/src/analysis/signal-registry');

const MA = new Set(SIGNAL_IDS);

test('mọi gói, chính thức lẫn nháp, theo cùng một khuôn', () => {
  for (const t of R.danhSachPack()) assert.deepStrictEqual(R.kiemPack(R.PACKS[t], MA, R.hoSoQuocGia(t)), [], t);
  assert.deepStrictEqual(R.danhSachPackNhap(), ['th-TH', 'ms-MY', 'fil-PH']);
  for (const t of R.danhSachPackNhap()) {
    const p = R.layPackNhap(t);
    assert.deepStrictEqual(R.kiemPack(p, MA), [], t);
    assert.strictEqual(p.trangThai, 'draft'); assert.match(p.localePackVersion, /-draft$/);
    assert.deepStrictEqual(p.suppressors, {}, 'gói nháp không được mang câu hạ mức');
  }
  assert.deepStrictEqual(['th-TH', 'ms-MY', 'fil-PH'].map((t) => R.hoSoQuocGia(t).duongDayNong.so), ['1441', '997', '1326']);
});

test('kiemPack bắt gói sai khuôn', () => {
  const g = R.layPackNhap('ms-MY');
  for (const [doi, ma] of [[{ weight: 5 }, 'cam:weight'], [{ directPatterns: { MA_LA: [] } }, 'tinHieuLa:MA_LA'], [{ directPatterns: { MAN_URGENCY: [{ pattern: '(' }] } }, 'mauHong:MAN_URGENCY'], [{ hoSo: { ...g.hoSo, duongDayNong: { so: '997' } } }, 'duongDayNong']]) assert.ok(R.kiemPack({ ...g, ...doi }, MA).includes(ma), ma);
});

test('gói nháp đứng ngoài engine: không ở PACKS, không tra được bằng ngôn ngữ', () => {
  assert.deepStrictEqual(R.danhSachPack(), ['en-US', 'vi-VN']);
  for (const l of ['th', 'ms', 'fil']) assert.strictEqual(R.packTheoNgonNgu(l), R.PACKS['en-US']);
  for (const t of R.danhSachPackNhap()) assert.strictEqual(R.layPack(t), null);
  const goc = path.join(__dirname, '../backend/src'); const dung = [];
  (function di(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!/^(node_modules|nhap)$/.test(f.name)) di(p); } else if (/\.js$/.test(f.name) && /PackNhap|PACKS_NHAP/.test(fs.readFileSync(p, 'utf8'))) dung.push(f.name); } }(goc));
  assert.deepStrictEqual(dung, ['locale-pack-registry.js']);
});

test('mẫu th / ms / fil không khớp MỘT tin tiếng Việt nào trong bộ mẫu', () => {
  const thu = path.join(__dirname, '../eval/dataset'); let n = 0; const trung = [];
  for (const f of fs.readdirSync(thu).filter((x) => /\.jsonl$/.test(x) && !/03-en/.test(x))) {
    for (const d of fs.readFileSync(path.join(thu, f), 'utf8').split('\n').filter(Boolean)) {
      const c = JSON.parse(d).noi_dung; if (typeof c !== 'string') continue; n += 1;
      for (const t of R.danhSachPackNhap()) for (const s of R.thuPackNhap(t, c)) trung.push(`${t}:${s}`);
    }
  }
  assert.ok(n > 300, `chỉ đọc được ${n} tin`); assert.deepStrictEqual(trung, []);
});

test('mỗi gói nháp khớp câu mẫu tiếng mình, không khớp câu của hai gói kia', () => {
  const cau = {
    'th-TH': ['กรุณาบอกรหัส OTP', 'ห้ามบอกใครในครอบครัว'], 'ms-MY': ['Sila berikan nombor TAC anda', 'Jangan beritahu sesiapa'], 'fil-PH': ['Ibigay mo ang OTP code', 'Huwag mong sabihin kahit kanino'],
  };
  for (const [a, ds] of Object.entries(cau)) for (const c of ds) for (const t of R.danhSachPackNhap()) assert.strictEqual(R.thuPackNhap(t, c).length > 0, t === a, `${t} · ${c}`);
});
