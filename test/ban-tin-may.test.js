/** Phần chạy trên máy của màn Bản tin: tìm theo chữ và bản tin lưu sẵn để mở nhanh. */
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');

const code = require('esbuild').buildSync({
  entryPoints: [path.join(__dirname, '..', 'src', 'lib', 'ban-tin-may.ts')], bundle: true, format: 'cjs', platform: 'node', write: false,
}).outputFiles[0].text;
const m = { exports: {} };
new Function('module', 'exports', code)(m, m.exports);
const { locTheoChu, docBanLuu } = m.exports;

const TIN = [
  { tieuDe: 'Giả danh nhân viên điện lực', tomTat: 'Gọi điện doạ cắt điện', lienKet: 'https://a.vn/1', nguon: 'VTV' },
  { tieuDe: 'Bán vé xe giả dịp Tết', tomTat: '', lienKet: 'https://a.vn/2', nguon: 'Báo Xây dựng' },
];

test('tìm không dấu, không phân biệt hoa thường, cả trong đoạn mở đầu và tên báo', () => {
  assert.deepStrictEqual(locTheoChu(TIN, 'DIEN LUC').map((x) => x.lienKet), ['https://a.vn/1']);
  assert.deepStrictEqual(locTheoChu(TIN, 'cắt điện').map((x) => x.lienKet), ['https://a.vn/1']);
  assert.deepStrictEqual(locTheoChu(TIN, 'xay dung').map((x) => x.lienKet), ['https://a.vn/2']);
});

test('ô tìm trống thì giữ nguyên danh sách; không khớp thì rỗng', () => {
  assert.strictEqual(locTheoChu(TIN, '   ').length, 2);
  assert.strictEqual(locTheoChu(TIN, 'khong co gi').length, 0);
});

test('nhiều từ thì tin phải có đủ các từ', () => {
  assert.deepStrictEqual(locTheoChu(TIN, 've tet').map((x) => x.lienKet), ['https://a.vn/2']);
  assert.strictEqual(locTheoChu(TIN, 've dien').length, 0);
});

test('bản lưu: đọc lại được, và bỏ tin thiếu nguồn hay đường dẫn không phải http', () => {
  const b = docBanLuu(JSON.stringify({ luc: 1000, soNguon: 44, soNguonDoc: 40, tin: [...TIN, { tieuDe: 'x', lienKet: 'javascript:alert(1)', nguon: 'y' }, { tieuDe: 'z', lienKet: 'https://a.vn/3' }] }));
  assert.strictEqual(b.tin.length, 2);
  assert.strictEqual(b.luc, 1000);
});

test('bản lưu hỏng, trống hoặc không có giờ lưu thì coi như không có', () => {
  for (const tho of [null, '', 'khong phai json', '{}', '{"tin":[],"luc":1}', JSON.stringify({ tin: TIN })]) {
    assert.strictEqual(docBanLuu(tho), null, String(tho));
  }
});
