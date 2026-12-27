'use strict';
/** Gói Bloom cỡ lớn: đúng cỡ, không bỏ sót, tỷ lệ nhầm đo được, nguồn cấm bị chặn. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const L = require('../scripts/dung-bloom-lon');
const { taoBoKhopHash } = require('../backend/src/detect/blocklist-bloom');

test('20.000 tên miền: không sót cái nào, trúng nhầm gần mức đã chọn, máy khách đọc được', () => {
  const tap = new Set(Array.from({ length: 20_000 }, (_, i) => `lua-${i}.vidu${i % 97}.top`));
  const goi = L.moGoi(L.dongGoi(tap, 0.001));
  const khop = taoBoKhopHash(goi);
  for (const d of [...tap].slice(0, 2000)) assert.ok(khop.kiemTra(d).nghiNgo, d);
  // Chỉ có Bloom thì KHÔNG bao giờ là "khớp chắc chắn".
  assert.strictEqual(khop.kiemTra('lua-1.vidu1.top').khopChacChan, false);
  assert.strictEqual(khop.kiemTra('www.vietcombank.com.vn').nghiNgo, false);
  const fp = L.doTrungNham(goi, tap, 40_000);
  assert.ok(fp > 0.0004 && fp < 0.002, String(fp));
});

test('cỡ tệp cho 550.000 tên miền nằm dưới 1,5 MB ở cả hai mức nhầm', () => {
  // Cỡ chỉ phụ thuộc số lượng, nên tính bằng tập giả chỉ có `size`.
  const gia = { size: 550_000, * [Symbol.iterator]() { /* không cần phần tử để đo cỡ */ } };
  assert.ok(L.dongGoi(gia, 0.001).length < 1.0 * 1048576);
  assert.ok(L.dongGoi(gia, 0.0001).length < 1.5 * 1048576);
});

test('tệp hỏng một bit thì từ chối, không đọc thành danh sách rỗng', () => {
  const b = L.dongGoi(new Set(['a.top']), 0.001);
  b[20] ^= 1;
  assert.throws(() => L.moGoi(b), /hỏng/);
});

test('nguồn cấm phân phối lại, giấy phép lạ, loại lạ đều bị chặn', () => {
  const n = { tep: 'a.txt', loai: 'phishing-database', giayPhep: 'MIT' };
  assert.doesNotThrow(() => L.kiemNguon([n]));
  for (const x of [{ ...n, url: 'https://openphish.com/feed.txt' }, { ...n, tep: 'urlhaus.csv' }, { ...n, giayPhep: undefined }, { ...n, loai: 'khac' }]) assert.throws(() => L.kiemNguon([x]));
});

test('đọc đủ các dạng dòng, bỏ chú thích và tên miền chính thức', async () => {
  const tm = fs.mkdtempSync(path.join(os.tmpdir(), 'kd-bloom-'));
  try {
    fs.writeFileSync(path.join(tm, 'a.txt'), '# ghi chú\nhttps://x.lua.top/a?b\nvietcombank.com.vn\n\n');
    fs.writeFileSync(path.join(tm, 'b.txt'), '! ghi chú\n0.0.0.0 b.lua.top\r\n||c.lua.top^$all\nd.lua.top\n');
    const { tap, thongKe } = await L.docNguon(tm, [{ tep: 'a.txt', loai: 'phishing-database' }, { tep: 'b.txt', loai: 'vn-badsite-filter' }]);
    assert.deepStrictEqual([...tap], ['x.lua.top', 'b.lua.top', 'c.lua.top', 'd.lua.top']);
    assert.strictEqual(thongKe[0].bo, 1);
  } finally { fs.rmSync(tm, { recursive: true, force: true }); }
});
