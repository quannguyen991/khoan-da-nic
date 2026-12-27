'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { tinLuaDao } = require('../backend/src/tin-lua-dao');
const nguonTuyChon = [{ ten: 'Báo thử', rss: 'https://example.org/rss' }];
const feed = '<rss><channel><item><title>Cảnh báo lừa đảo giả danh ngân hàng</title><link>https://example.org/bai</link><description>Kiểm tra thông tin</description></item></channel></rss>';
const fetchFn = async () => new Response(feed, { status: 200 });
test('lỗi đọc đệm không ngăn lấy tin mới', async () => {
  const r = await tinLuaDao({ nguonTuyChon, fetchFn, docDemFn() { throw new Error('io'); }, ghiDemFn() {} });
  assert.equal(r.tin.length, 1);
  assert.equal(r.tuDem, false);
});
test('lỗi ghi đệm không làm mất kết quả mới', async () => {
  const r = await tinLuaDao({ nguonTuyChon, fetchFn, docDemFn() { return null; }, ghiDemFn() { throw new Error('readonly'); } });
  assert.equal(r.tin.length, 1);
  assert.equal(r.tuDem, false);
});
