'use strict';
/** Công cụ đo và công cụ chạy bài kiểm cũng phải có bài kiểm: thước cong thì mọi con số đều sai. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { laBoKin, phe, wilson, mcnemar } = require('../eval/do-bo-mau');
const { timBaiKiem, chiaNhanh, docTong } = require('../scripts/kiem-het');
const { thuMucTam, CHA } = require('./ho-tro/thu-muc-tam');

const GOC = path.join(__dirname, '..');

test('bộ kín: in tổng số nhưng không bao giờ in nội dung hay mã tin', () => {
  const d = thuMucTam();
  const dong = { id: 'ma-bi-mat-77', loai: 'lua', noi_dung: 'Trời hôm nay nắng đẹp, câu đánh dấu Xoài Cát Hoà Lộc.' };
  const kin = path.join(d, 'thu-cham.jsonl'); const mo = path.join(d, 'thu.jsonl');
  fs.writeFileSync(kin, `${JSON.stringify(dong)}\n`);
  fs.writeFileSync(mo, `${JSON.stringify({ ...dong, id: 'ma-mo-88', noi_dung: 'Trời hôm nay mưa, câu đánh dấu Bưởi Năm Roi.' })}\n`);
  const ra = spawnSync(process.execPath, [path.join(GOC, 'eval/do-bo-mau.js'), '--tep', `${kin},${mo}`, '--xem', 'im'], { encoding: 'utf8' });
  assert.strictEqual(ra.status, 0, ra.stderr);
  assert.match(ra.stdout, /TỔNG bộ kín\s+1\/0\/0/);
  assert.match(ra.stdout, /Bưởi Năm Roi/, 'bộ đã mở thì phải in, không thì bài này không canh gì');
  assert.doesNotMatch(ra.stdout + ra.stderr, /Xoài Cát|ma-bi-mat-77/);
});

test('nhận đúng bộ kín đang có trong kho', () => {
  for (const t of ['eval/kich-ban-2027/y-29-12-cham.jsonl', 'eval/g8-12-2026/g8-cham.jsonl', 'eval\\kiem-mu\\claude-23-12-2026.jsonl']) assert.ok(laBoKin(t), t);
  assert.ok(!laBoKin('eval/kich-ban-2027/y-29-12.jsonl'));
});

test('tin thiếu nhãn thì bỏ, không đoán', () => {
  assert.strictEqual(phe({ noi_dung: 'x' }), null);
  assert.strictEqual(phe({ loai: 'lanh' }), 'lanh');
  assert.strictEqual(phe({ nhan: 'CHUA_THAY' }), 'lanh');
  assert.strictEqual(phe({ nhan: 'CAO' }), 'lua');
});

test('khoảng tin cậy và phép so hai bản ra đúng số đã biết', () => {
  const [a, b] = wilson(10, 100);
  assert.ok(Math.abs(a - 5.52) < 0.05 && Math.abs(b - 17.44) < 0.05, `${a} ${b}`);
  assert.strictEqual(mcnemar(0, 0), 1);
  assert.ok(Math.abs(mcnemar(5, 0) - 0.0625) < 1e-9);
  assert.strictEqual(mcnemar(3, 3), 1);
});

test('chia nhánh không làm rơi tệp nào, nhóm đo thời gian đứng riêng', () => {
  const tep = timBaiKiem(); const { nhanh, doGio } = chiaNhanh(tep);
  assert.deepStrictEqual([...nhanh.flat(), ...doGio].sort(), [...tep].sort());
  assert.strictEqual(doGio.length, 4);
});

test('nhánh chết giữa chừng không được đọc thành đạt', () => {
  assert.strictEqual(docTong('✔ một bài\n(bị ngắt)'), null);
  assert.deepStrictEqual(docTong('ℹ tests 3\nℹ pass 2\nℹ fail 1\nℹ skipped 0\n'), { tests: 3, pass: 2, fail: 1, skipped: 0 });
});

test('bài kiểm nào tạo thư mục tạm cũng phải dọn', () => {
  const quen = timBaiKiem().filter((t) => { const s = fs.readFileSync(t, 'utf8'); return /fs\.mkdtempSync\(/.test(s) && !/rmSync|\brm\(/.test(s); });
  assert.deepStrictEqual(quen.map((t) => path.basename(t)), [], 'dùng thuMucTam() ở test/ho-tro/thu-muc-tam.js');
});

test('thuMucTam xoá thư mục khi tiến trình thoát', () => {
  const ra = spawnSync(process.execPath, ['-e', `const d=require(${JSON.stringify(path.join(__dirname, 'ho-tro/thu-muc-tam.js'))}).thuMucTam();require('fs').writeFileSync(d+'/a','1');console.log(d)`], { encoding: 'utf8' });
  const d = ra.stdout.trim();
  assert.ok(d.startsWith(CHA), ra.stderr);
  assert.ok(!fs.existsSync(d));
});
