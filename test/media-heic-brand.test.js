'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { kiemTep } = require('../backend/src/media-validation');
function ftyp(major, compatible = []) {
  const b = Buffer.alloc(16 + 4 * compatible.length);
  b.writeUInt32BE(b.length, 0); b.write('ftyp', 4); b.write(major, 8);
  compatible.forEach((brand, i) => b.write(brand, 16 + i * 4));
  return b.toString('base64');
}
test('không nhầm MP4 thành HEIC chỉ vì cùng có ftyp', () => {
  assert.equal(kiemTep(ftyp('isom', ['mp42'])).hopLe, false);
  assert.equal(kiemTep(ftyp('heic')).loai, 'image/heic');
  assert.equal(kiemTep(ftyp('mif1', ['heic'])).loai, 'image/heic');
  const malformed = Buffer.from(ftyp('heic'), 'base64');
  malformed.writeUInt32BE(200, 0);
  assert.equal(kiemTep(malformed.toString('base64')).hopLe, false);
});
