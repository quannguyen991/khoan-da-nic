'use strict';
/**
 * GHI ÂM TRÊN BẢN WEB ĐIỆN THOẠI — người dùng báo 29/11/2026:
 *   "đã cho phép micro rồi xong báo không nghe micro, và lúc ấn vào ghi âm thì nó
 *    không ghi âm, lúc tắt nó mới ghi âm"
 *
 * Ba nguyên nhân, ba hàng rào:
 *  1. `VoiceView` mở `getUserMedia()` (sóng âm trang trí) CÙNG LÚC với
 *     `SpeechRecognition`. Chrome Android chỉ cho một bên giữ micro ⇒ bộ nhận giọng
 *     điếc tới khi bấm Dừng (sóng âm nhả micro).
 *  2. Hạn 8 giây "chưa nghe thấy gì" chỉ đếm chữ CHỐT — Chrome Android trả chữ chốt
 *     muộn ⇒ cắt ngang bác đang nói.
 *  3. Mọi lỗi của bộ nhận giọng đều hiện "Máy chưa cho Khoan Đã dùng micro", kể cả
 *     mất mạng — bác cho phép lại cũng không hết.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const doc = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const APP = doc('src', 'App.tsx');
const TRO_LY = doc('src', 'components', 'TroLyNoi.tsx');
const I18N = doc('src', 'i18n.ts');

test('1 · trên máy cảm ứng, sóng âm KHÔNG mở micro song song với bộ nhận giọng', () => {
  const dong = APP.split('\n').find((d) => /initAudioVisualizer\(\);/.test(d) && /if \(/.test(d));
  assert.ok(dong, 'không tìm thấy chỗ gọi initAudioVisualizer()');
  assert.match(dong, /!mayCamUng/, `chỗ gọi phải chặn máy cảm ứng: ${dong.trim()}`);
  assert.match(APP, /const mayCamUng = \/Android\|iPhone\|iPad\|iPod\/i\.test\(navigator\.userAgent\)/);
});

test('2 · chữ tạm cũng gỡ hạn "chưa nghe thấy gì"', () => {
  const i = APP.indexOf('recognition.onresult');
  const khoi = APP.slice(i, i + 2500);
  assert.match(khoi, /interimAccumulated\.trim\(\)\)\s*&&\s*noSpeechTimeoutRef\.current/,
    'onresult phải gỡ noSpeechTimeout khi có chữ tạm, không chỉ chữ chốt');
});

function cauLoiNghe() {
  const dau = TRO_LY.indexOf('export function cauLoiNghe');
  assert.ok(dau > 0, 'TroLyNoi.tsx phải có cauLoiNghe');
  // ⚠️ Chịu cả CRLF: git trên Windows (autocrlf) checkout ra \r\n — tìm '\n}\n' là trượt.
  const duoi = /\r?\n\}\r?\n/.exec(TRO_LY.slice(dau));
  assert.ok(duoi, 'không tìm thấy dấu đóng của cauLoiNghe');
  const js = TRO_LY.slice(dau, dau + duoi.index + duoi[0].length)
    .replace('export function', 'function')
    .replace(/\(ma: string \| null, t: \(k: string\) => string\): string/, '(ma, t)');
  // eslint-disable-next-line no-new-func
  return new Function(`${js}; return cauLoiNghe;`)();
}

test('3 · chỉ `not-allowed` mới nói "chưa cho micro"; mất mạng / micro bận nói đúng chuyện', () => {
  const f = cauLoiNghe();
  const t = (k) => k;
  const CHUA_CHO = /chưa cho Khoan Đã dùng micro/;
  assert.match(f('not-allowed', t), CHUA_CHO);
  for (const ma of ['network', 'audio-capture', 'service-not-allowed', 'language-not-supported', null]) {
    assert.doesNotMatch(f(ma, t), CHUA_CHO, `${ma} không phải chuyện quyền micro`);
  }
  assert.match(f('audio-capture', t), /Micro đang bận/);
  assert.match(f('network', t), /chưa chuyển được lời nói thành chữ/);
});

test('3b · VoiceView: audio-capture KHÔNG báo "chưa cho micro"', () => {
  const i = APP.indexOf("event.error === 'audio-capture') {");
  assert.ok(i > 0, 'phải có nhánh riêng cho audio-capture');
  assert.match(APP.slice(i, i + 400), /Micro đang bận/);
});

test('câu "micro đang bận" có cả bản Việt lẫn bản Anh', () => {
  const khoa = '"Micro đang bận, có thể ứng dụng khác đang dùng. Bác tắt ứng dụng đó rồi bấm lại nhé."';
  const lan = I18N.split('\n').filter((d) => d.trim().startsWith(`${khoa}:`)).length;
  assert.strictEqual(lan, 2, `khoá phải có đúng 2 dòng (vi + en), thấy ${lan}`);
  assert.match(I18N, /bấm lại nhé\.": "The microphone is busy/);
});
