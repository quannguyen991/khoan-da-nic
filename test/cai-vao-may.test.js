/** Nút "Cài Khoan Đã vào máy" trên bản web: chỉ hiện khi trình duyệt thật sự cho cài. */
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');

const code = require('esbuild').buildSync({
  entryPoints: [path.join(__dirname, '..', 'src', 'lib', 'cai-vao-may.ts')], bundle: true, format: 'cjs', platform: 'node', write: false,
}).outputFiles[0].text;
const nap = () => { const m = { exports: {} }; new Function('module', 'exports', code)(m, m.exports); return m.exports; };
const loiMoi = (ketQua) => Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { dem: 0, async prompt() { this.dem += 1; }, userChoice: Promise.resolve({ outcome: ketQua }) });

test('chưa được trình duyệt mời thì không cài được', async () => {
  const m = nap(); m.ngheLoiMoiCai(new EventTarget());
  assert.strictEqual(m.coTheCai(), false);
  assert.strictEqual(await m.caiVaoMay(), false);
});

test('được mời: giữ lại lời mời, báo cho màn đang nghe, và chặn thanh mời tự hiện', () => {
  const m = nap(); const w = new EventTarget(); m.ngheLoiMoiCai(w);
  let lan = 0; m.theoDoiCai(() => { lan += 1; });
  const e = loiMoi('accepted'); w.dispatchEvent(e);
  assert.strictEqual(m.coTheCai(), true);
  assert.strictEqual(lan, 1);
  assert.strictEqual(e.defaultPrevented, true);
});

test('bấm cài: mở đúng một lần; đồng ý trả true, từ chối trả false; dùng xong thì ẩn nút', async () => {
  for (const [ketQua, mong] of [['accepted', true], ['dismissed', false]]) {
    const m = nap(); const w = new EventTarget(); m.ngheLoiMoiCai(w);
    const e = loiMoi(ketQua); w.dispatchEvent(e);
    assert.strictEqual(await m.caiVaoMay(), mong);
    assert.strictEqual(e.dem, 1);
    assert.strictEqual(m.coTheCai(), false);
  }
});

test('cài xong bằng menu của trình duyệt thì nút cũng ẩn; thôi nghe thì không gọi nữa', () => {
  const m = nap(); const w = new EventTarget(); m.ngheLoiMoiCai(w);
  let lan = 0; const thoi = m.theoDoiCai(() => { lan += 1; });
  w.dispatchEvent(loiMoi('accepted'));
  w.dispatchEvent(new Event('appinstalled'));
  assert.strictEqual(m.coTheCai(), false);
  thoi(); w.dispatchEvent(loiMoi('accepted'));
  assert.strictEqual(lan, 2);
});
