'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('Android: kết quả OCR phiên cũ không được hiển thị sau khi dừng', () => {
  const src = fs.readFileSync(path.join(__dirname, '../android/app/src/main/java/vn/khoanda/app/ChupManHinhService.java'), 'utf8');
  assert.match(src, /final long phienOcr = phienChup/);
  assert.match(src, /if \(phienOcr != phienChup \|\| ChupManHinhService\.this\.xong/);
  assert.match(src, /private void dung\(\) \{\s*xong = true;\s*phienChup\+\+;\s*dangOcr = false;/);
});
