'use strict';
/**
 * LỖI 502 SAU KHI CHUYỂN BẢN (29/12/2026). Lượt kiểm đầu tiên của tiến trình phải biên dịch khoảng 2.000 mẫu; ở gói
 * 0,1 CPU của Render việc đó chặn máy chủ gần 9 giây. Node mặc định đóng kết nối rỗi sau 5 giây, nên bộ hẹn giờ nổ
 * trước khi máy chủ kịp đọc lượt gọi đang chờ sẵn trên kết nối đó, và phía trước báo 502.
 * Hai hàng rào: (1) bận tính lâu vẫn không cắt lượt đang chờ; (2) mở cổng xong thì lượt kiểm đầu đã nhanh.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { spawn } = require('node:child_process');

const GOC = path.join(__dirname, '..');
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));

/* Máy chủ chạy ở tiến trình riêng: phải là tiến trình mới thì "lượt đầu" mới có nghĩa, và chặn nó không chặn bài test. */
const MA_MAY_CHU = `
  const express = require('express');
  const { batDauNghe } = require('./backend/src/khoi-dong');
  const app = express();
  app.get('/', (q, r) => r.send('ok'));
  app.get('/ban', (q, r) => { r.send('ok'); setImmediate(() => { const t = Date.now(); while (Date.now() - t < 7000); }); });
  app.get('/do', (q, r) => {
    const { analyze } = require('./backend/src/analysis/pipeline');
    const t = process.hrtime.bigint();
    analyze({ vanBan: 'https://www.wikipedia.org' });
    r.json({ ms: Number(process.hrtime.bigint() - t) / 1e6 });
  });
  app.post('/nhan', (q, r) => r.send('da nhan'));
  const s = batDauNghe(app, { cong: 0, host: '127.0.0.1' }, () => console.log('CONG=' + s.address().port));
`;

async function moMayChu(t) {
  const con = spawn(process.execPath, ['-e', MA_MAY_CHU], { cwd: GOC, stdio: ['ignore', 'pipe', 'inherit'] });
  t.after(() => con.kill());
  return new Promise((xong, hong) => {
    let ra = '';
    con.stdout.on('data', (d) => { ra += d; const m = ra.match(/CONG=(\d+)/); if (m) xong(Number(m[1])); });
    con.on('exit', (ma) => hong(new Error(`may chu thoat som, ma ${ma}`)));
  });
}

test('mở cổng xong thì lượt kiểm đầu tiên đã nhanh, không còn phải biên dịch mẫu', { timeout: 60_000 }, async (t) => {
  const cong = await moMayChu(t);
  const { ms } = await (await fetch(`http://127.0.0.1:${cong}/do`)).json();
  assert.ok(ms < 400, `lượt đầu mất ${ms.toFixed(0)} ms (không hâm nóng thì trên 1.000 ms)`);
});

test('máy chủ bận tính quá 5 giây vẫn trả lời lượt gọi đang chờ trên kết nối cũ', { timeout: 60_000 }, async (t) => {
  const cong = await moMayChu(t);
  const c = net.connect(cong, '127.0.0.1');
  t.after(() => c.destroy());
  let nhan = ''; let loi = '';
  c.on('data', (d) => { nhan += d; });
  c.on('error', (e) => { loi = e.code; });
  c.write('GET / HTTP/1.1\r\nHost: x\r\n\r\n');
  await ngu(1000); // kết nối nằm rỗi, như kết nối mà phía trước giữ sẵn
  nhan = '';
  await (await fetch(`http://127.0.0.1:${cong}/ban`)).text();
  await ngu(200); // máy chủ đang bận
  c.write('POST /nhan HTTP/1.1\r\nHost: x\r\nContent-Length: 0\r\n\r\n');
  await ngu(8500);
  assert.match(nhan, /da nhan/, `lượt đang chờ bị cắt (${loi || 'đóng không trả lời'}), người dùng thấy 502`);
});

test('bản chạy thật và bản chạy riêng backend đều mở cổng qua batDauNghe', () => {
  for (const tep of ['server.ts', 'backend/server.js']) {
    const ma = fs.readFileSync(path.join(GOC, tep), 'utf8');
    assert.match(ma, /batDauNghe\(app,/, `${tep} không đi qua batDauNghe`);
    assert.doesNotMatch(ma, /app\.listen\(/, `${tep} còn tự listen`);
  }
});
