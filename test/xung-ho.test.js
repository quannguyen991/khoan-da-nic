/**
 * Cách xưng hô "bạn – Khoan Đã" (29/12/2026): chỉ đổi chữ của app lúc hiển thị.
 * Hai điều dễ hỏng: đổi nhầm lời kẻ gian trong tin mẫu, và để lọt chữ "bác/cháu" cho người trẻ.
 */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const GOC = path.join(__dirname, '..');
const src = (p) => path.join(GOC, 'src', p);
function nap(tep, kieu) {
  const { outputFiles } = require('esbuild').buildSync({ entryPoints: [src(tep)], bundle: true, format: 'cjs', write: false });
  const m = { exports: {} };
  const kho = new Map(kieu ? [['khoandaXungHo', kieu]] : []);
  vm.runInNewContext(outputFiles[0].text, {
    module: m, exports: m.exports, console,
    localStorage: { getItem: (k) => kho.get(k) ?? null, setItem: (k, v) => kho.set(k, v) },
  });
  return m.exports;
}
const X = nap('lib/xung-ho.ts');
const CON_SOT = /(?<![\p{L}])(bác(?! (?:sĩ|sỹ|\p{Lu}\p{Ll}))|cháu)(?![\p{L}])/iu;
const boNgoac = (s) => s.replace(/“[^”]*”/gu, '');

test('mặc định vẫn là "bác – cháu": chưa chọn gì thì không câu nào đổi', () => {
  assert.strictEqual(X.docXungHo(), 'bac');
  assert.strictEqual(X.xungHo('Bác chờ cháu một lát nhé.'), 'Bác chờ cháu một lát nhé.');
});

test('đổi đúng những câu hay gặp', () => {
  for (const [a, b] of [
    ['Bác chờ cháu một lát nhé.', 'Bạn chờ Khoan Đã một lát nhé.'],
    ['Cháu nghe đây ạ, Bác cứ kể nhé.', 'Khoan Đã nghe đây, bạn cứ kể nhé.'],
    ['Bác đừng chuyển tiền và đừng đọc mã nào. Bác gọi cho con cháu nhé.', 'Bạn đừng chuyển tiền và đừng đọc mã nào. Bạn gọi cho người nhà nhé.'],
    ['Bác gõ chữ hoặc gửi ảnh giúp cháu nhé.', 'Bạn gõ chữ hoặc gửi ảnh nhé.'],
    ['Báo cho con khi có chuyện', 'Báo cho người nhà khi có chuyện'],
  ]) assert.strictEqual(X.doiSangBan(a), b);
});

test('không đụng bác sĩ, con số, tên nhân vật, và lời nằm trong ngoặc kép “…”', () => {
  for (const s of [
    'Để tôi hỏi bác sĩ của tôi đã.', 'Con số sẽ xuất hiện sau.', 'Bác Lan đang ở nhà', 'Bác ơi con đây, điện thoại con hỏng.',
    '“Để tôi hỏi con rồi gọi lại.”', 'Cháu',
  ]) assert.strictEqual(X.doiSangBan(s), s);
  assert.strictEqual(X.doiSangBan('Bác đọc câu này: “Bác ơi, cháu cần tiền.”'), 'Bạn đọc câu này: “Bác ơi, cháu cần tiền.”');
});

test('chọn "bạn" thì kho chữ không còn "bác", "cháu" ngoài lời trích và tên riêng; tiếng Anh không đổi', () => {
  const ngoai = new Set(['Bác ơi con đây, điện thoại con hỏng.', 'Bác chuyển gấp 20 triệu', 'Cháu nhờ bà mua đồ, sẽ gửi tiền lại', 'Cháu', 'Bác – cháu', 'Chữ to, xưng bác cháu']);
  const goc = nap('i18n.ts');
  const doi = nap('i18n.ts', 'ban');
  let dem = 0;
  for (const k of Object.keys(goc.translations.vi)) {
    const s = doi.t(k, 'vi');
    if (s !== goc.t(k, 'vi')) dem += 1;
    if (!ngoai.has(s)) assert.doesNotMatch(boNgoac(s), CON_SOT, s);
    assert.strictEqual(doi.t(k, 'en'), goc.t(k, 'en'));
  }
  assert.ok(dem > 300, `chỉ đổi được ${dem} câu`);
  for (const tep of ['catalog.ts', 'catalog-tien-ich.ts', 'catalog-cot-phu.ts', 'catalog-huong-dan.ts']) {
    const quet = (x) => {
      if (!x || typeof x !== 'object') return;
      if (typeof x.vi === 'string' && typeof x.en === 'string') { if (!ngoai.has(x.vi)) assert.doesNotMatch(boNgoac(x.vi), CON_SOT, `${tep}: ${x.vi}`); return; }
      Object.values(x).forEach(quet);
    };
    quet(nap(tep, 'ban'));
  }
});

test('ba nhãn mức rủi ro không đổi theo cách xưng hô', () => {
  const a = nap('catalog.ts').NHAN; const b = nap('catalog.ts', 'ban').NHAN;
  assert.strictEqual(JSON.stringify(a), JSON.stringify(b));
});

test('tin người dùng dán vào giữ nguyên từng chữ trong lịch sử', () => {
  const { tTieuDe } = nap('i18n.ts', 'ban');
  assert.strictEqual(tTieuDe('Bác ơi cháu là công an đây', 'vi'), 'Bác ơi cháu là công an đây');
  assert.match(fs.readFileSync(src('App.tsx'), 'utf8'), /\{tTieuDe\(item\.title, lang\)\}/);
  assert.match(fs.readFileSync(src('components/MayTinh.tsx'), 'utf8'), /\{tTieuDe\(l\.title, lang\)\}/);
});
