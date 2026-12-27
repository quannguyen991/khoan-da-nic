'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildContext } = require('../backend/src/analysis/context-builder');
const { trichCoThat } = require('../backend/src/analysis/evidence-validator');

test('khớp mờ không được thêm phủ định làm đảo nghĩa câu gốc', () => {
  assert.equal(trichCoThat('không chuyển tiền ngay bây giờ', buildContext('chuyển tiền ngay bây giờ')), false);
  assert.equal(trichCoThat('chuyển tiền ngay bây giờ', buildContext('chuyển tiền ngay bây giờ')), true);
  assert.equal(trichCoThat('never transfer your money now', buildContext('transfer your money now')), false);
  assert.equal(trichCoThat('không chuyển tiền ngay bây giờ', buildContext('không có cuộc gọi. chuyển tiền ngay bây giờ')), false);
  assert.equal(trichCoThat('không chuyển tiền ngay bây giờ', buildContext('không chuyển tiền ngay bây giờ')), true);
});
