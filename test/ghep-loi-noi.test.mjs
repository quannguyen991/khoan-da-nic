/**
 * GHI ÂM LẶP CHỮ — người dùng báo 29/11/2026: nói "công an bảo tôi chuyển khoản"
 * thì hiện nhiều dòng "công / công an / công an bảo…".
 * Chrome Android trả `event.results` CỘNG DỒN; hàm ghép phải gộp, không nối.
 */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import esbuild from 'esbuild';

const nap = (url) => {
  const out = esbuild.transformSync(fs.readFileSync(url, 'utf8'), { loader: 'ts', format: 'cjs' });
  const mod = { exports: {} };
  new Function('exports', 'module', out.code)(mod.exports, mod);
  return mod.exports;
};
const { ghepKetQuaNghe, noiDoan } = nap(new URL('../src/lib/ghep-loi-noi.ts', import.meta.url));

const F = (transcript) => ({ transcript, isFinal: true });
const T = (transcript) => ({ transcript, isFinal: false });

test('Android cộng dồn, đều isFinal ⇒ đúng một câu', () => {
  const r = ghepKetQuaNghe([F('công'), F('công an'), F('công an bảo'), F('công an bảo tôi chuyển khoản')]);
  assert.deepStrictEqual(r, { chot: 'công an bảo tôi chuyển khoản', tam: '' });
});

test('Android cộng dồn, phần cuối còn tạm ⇒ chữ tạm chỉ là phần đuôi', () => {
  const r = ghepKetQuaNghe([F('công an'), T('công an bảo tôi')]);
  assert.deepStrictEqual(r, { chot: 'công an', tam: 'bảo tôi' });
});

test('Chrome máy tính: phần chốt + phần tạm nối tiếp, không lặp', () => {
  const r = ghepKetQuaNghe([F('công an bảo tôi '), T(' chuyển khoản')]);
  assert.deepStrictEqual(r, { chot: 'công an bảo tôi', tam: 'chuyển khoản' });
});

test('chỉ có chữ tạm: hiện tạm, chưa chốt', () => {
  assert.deepStrictEqual(ghepKetQuaNghe([T('công an')]), { chot: '', tam: 'công an' });
});

test('nhiều câu liên tiếp vẫn nối đúng, một dấu cách, không xuống dòng', () => {
  const r = ghepKetQuaNghe([F('công an gọi tôi'), F('\nbảo tôi chuyển khoản\n'), T('ngay')]);
  assert.deepStrictEqual(r, { chot: 'công an gọi tôi bảo tôi chuyển khoản', tam: 'ngay' });
});

test('bản lặp y hệt bị bỏ; từ lặp có nghĩa giữa câu vẫn giữ', () => {
  assert.strictEqual(ghepKetQuaNghe([F('alo'), F('alo')]).chot, 'alo');
  assert.strictEqual(ghepKetQuaNghe([F('không không')]).chot, 'không không');
});

test('noiDoan: nối lượt nghe sau khi tự khởi động lại / bấm lại', () => {
  assert.strictEqual(noiDoan('', 'công an'), 'công an');
  assert.strictEqual(noiDoan('công an gọi', ''), 'công an gọi');
  assert.strictEqual(noiDoan('công an gọi', 'bảo chuyển khoản'), 'công an gọi bảo chuyển khoản');
  // Lượt mới trả lại cả câu cũ (cộng dồn) ⇒ không nhân đôi.
  assert.strictEqual(noiDoan('công an gọi', 'công an gọi bảo chuyển'), 'công an gọi bảo chuyển');
  assert.strictEqual(noiDoan('công an gọi', 'Công an gọi'), 'Công an gọi');
});

test('VoiceView dùng hàm ghép và chỉ một bong bóng mỗi lượt bấm', () => {
  const APP = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.match(APP, /ghepKetQuaNghe\(ketQua\)/);
  assert.doesNotMatch(APP, /finalAccumulated \+= transcriptChunk/, 'không được nối thẳng các kết quả');
  assert.match(APP, /luot\.bongId === null/);
  assert.match(APP, /luot\.daNghe = noiDoan\(luot\.daNghe, luot\.phien\)/);
});
