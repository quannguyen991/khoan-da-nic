'use strict';
/** Phase 3 — canh các lời hứa của bàn phím và màn ba hình. Hành vi bộ đo nằm ở JUnit `DongHienEpBuocTest`. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const GOC = path.join(__dirname, '..');
const doc = (p) => fs.readFileSync(path.join(GOC, p), 'utf8').replace(/\r\n/g, '\n');
const boChuThich = (s) => s.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
const J = 'android/app/src/main/java/vn/khoanda/app/';
const BP = doc(`${J}KhoanDaKeyboardService.java`);
const BP_MA = boChuThich(BP);
const MAY = doc(`${J}DongHienEpBuoc.java`);
const MF = doc('android/app/src/main/AndroidManifest.xml');

test('laTruongMatKhau giữ NGUYÊN VĂN: chặn mật khẩu, số, điện thoại', () => {
  assert.ok(BP.includes(`    private boolean laTruongMatKhau(EditorInfo info) {
        if (info == null) return true;
        int inputClass = info.inputType & InputType.TYPE_MASK_CLASS;
        // Ô chỉ nhập số có thể là OTP/PIN; không đọc từ loại ô này.
        if (inputClass == InputType.TYPE_CLASS_NUMBER || inputClass == InputType.TYPE_CLASS_PHONE) return true;
        int variation = info.inputType & (InputType.TYPE_MASK_CLASS | InputType.TYPE_MASK_VARIATION);
        return variation == (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD)
                || variation == (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD)
                || variation == (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD)
                || variation == (InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_VARIATION_PASSWORD);
    }`));
  assert.match(BP_MA, /laTruongMatKhau\(info\)\s*\|\| \(info\.imeOptions & EditorInfo\.IME_FLAG_NO_PERSONALIZED_LEARNING\) != 0/);
});

test('bàn phím: không log, không mạng, không ghi chữ; tiến trình :ime bị từ chối INTERNET', () => {
  for (const [ten, ma] of [['bàn phím', BP_MA], ['bộ đo', boChuThich(MAY)]]) {
    assert.doesNotMatch(ma, /\bLog\.|System\.out|printStackTrace|java\.net|HttpURL|okhttp|WebSocket|FileOutput|openFileOutput/i, ten);
  }
  assert.doesNotMatch(boChuThich(MAY), /import android|SharedPreferences/, 'bộ đo không được chạm Android');
  // Thứ duy nhất được ghi: cờ bật và chuỗi số của nền.
  assert.deepStrictEqual([...BP_MA.matchAll(/\.put(?:String|Boolean|Int|Long|StringSet)\((\w+)/g)].map((m) => m[1]).sort(), ['KHOA_BAT', 'KHOA_NEN']);
  assert.match(MF, /<process android:process=":ime">\s*<deny-permission android:name="android\.permission\.INTERNET" \/>/);
  assert.match(MF, /android:name="\.KhoanDaKeyboardService"\s*android:process=":ime"/);
});

test('mặc định TẮT; rời ô là xoá; ô riêng tư không đo; bộ nhớ tạm nhạy cảm không xét', () => {
  assert.match(BP_MA, /getBoolean\(KHOA_BAT, false\)/);
  assert.match(BP_MA, /void onFinishInput\(\)[\s\S]{0,300}dongHien\.xoa\(\)/);
  assert.match(BP_MA, /if \(truongNhayCam \|\| !dangBatNhac\(\)\) return null;/);
  const dan = BP_MA.slice(BP_MA.indexOf('private void dan()'));
  assert.ok(dan.indexOf('laNhayCam(d.getDescription())) return') < dan.indexOf('b.dan('), 'phải kiểm nhạy cảm TRƯỚC khi xét nội dung');
  assert.match(BP_MA, /EXTRA_IS_SENSITIVE/);
  assert.doesNotMatch(BP_MA, /addPrimaryClipChangedListener/, 'không được nghe lén bộ nhớ tạm');
});

test('dải nhắc: luôn có "Tôi ổn", không che màn, giữ phím 3 đến 5 giây, không nói quá', () => {
  assert.match(BP_MA, /daiNhac\(\)[\s\S]*keyboard_im_ok/);
  assert.doesNotMatch(BP_MA, /TYPE_APPLICATION_OVERLAY|onEvaluateFullscreenMode/);
  const ms = Number(BP_MA.match(/GIU_MS = ([\d_]+)/)[1].replace(/_/g, ''));
  assert.ok(ms >= 3000 && ms <= 5000);
  const ten = (s) => [...s.matchAll(/name="(keyboard_\w+)"/g)].map((m) => m[1]).sort();
  const [vi, en] = ['values', 'values-en'].map((d) => doc(`android/app/src/main/res/${d}/strings.xml`));
  assert.deepStrictEqual(ten(vi), ten(en));
  assert.match(vi, /keyboard_nudge_hold">Muốn gửi bằng bàn phím này/, 'chỉ nói về phím của chính nó, không hứa nút của app khác');
  for (const s of [vi, en]) assert.doesNotMatch(s.replace(/<!--[\s\S]*?-->/g, ''), /an toàn tuyệt đối|\bsafe\b/i);
});

test('không quyền cấm nào có mặt', () => {
  const khai = [...MF.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<uses-permission[^>]*android:name="([^"]+)"[^>]*>/g)].filter((m) => !/tools:node="remove"/.test(m[0])).map((m) => m[1]);
  for (const q of ['READ_SMS', 'RECEIVE_SMS', 'READ_CALL_LOG', 'QUERY_ALL_PACKAGES', 'BIND_ACCESSIBILITY_SERVICE']) assert.ok(!khai.some((k) => k.endsWith(q)), q);
  assert.doesNotMatch(MF.replace(/<!--[\s\S]*?-->/g, ''), /AccessibilityService/);
});

const sang = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const tuong = (a, b) => { const [x, y] = [sang(a), sang(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

test('ba hình: từng màu đạt 7:1 trên nền trắng, ba hình khác nhau, có chữ và nút nghe', () => {
  const s = doc('src/components/BaHinh.tsx');
  const mau = Object.fromEntries([...s.match(/MAU_HINH = \{([^}]+)\}/)[1].matchAll(/(\w+): '(#[0-9a-f]{6})'/g)].map((m) => [m[1], m[2]]));
  assert.strictEqual(Object.keys(mau).length, 2);
  for (const [k, m] of [...Object.entries(mau), ['chữ', '#1e1b4b'], ['nút', '#2e1065']]) assert.ok(tuong(m, '#ffffff') >= 7, `${k} ${tuong(m, '#ffffff')}`);
  assert.strictEqual(new Set([...s.matchAll(/ma: '[A-Z_]+', Icon: (\w+)/g)].map((m) => m[1])).size, 3, 'ba hình vẽ phải khác nhau, không dựa riêng vào màu');
  assert.strictEqual((s.match(/NUT_PHU_TOI\}/g) || []).length, 3, 'mọi nút dùng chung một kiểu');
  assert.doesNotMatch(boChuThich(s), /setView|onClose|aria-live/, 'không tự đóng, không đọc lặp');
});

test('nhịp thở 4 giây vào, 6 giây ra; Java không rung khi không chỉnh được độ mạnh; luôn tắt được', () => {
  const s = doc('src/components/BaHinh.tsx');
  assert.match(s, /HIT_MS = 4000/); assert.match(s, /THO_MS = 6000/);
  assert.match(s, /motion-reduce:!transition-none/);
  const p = doc(`${J}KhoanDaPlugin.java`);
  assert.match(p, /hasAmplitudeControl\(\)\) \{\s*co = true;\s*if \([^\n]+\) v\.vibrate\(nhipTho\(\)\)/);
  const [, len, xuong, buoc] = p.match(/len = (\d+), xuong = (\d+), buoc = (\d+)/).map(Number);
  assert.strictEqual(len * buoc, 4000); assert.strictEqual(xuong * buoc, 6000);
});

test('không ghi vùng miền cho giọng đọc: máy không cho biết', () => {
  const { text: code } = require('esbuild').buildSync({ entryPoints: [path.join(__dirname, '..', 'src', 'catalog.ts')], bundle: true, format: 'cjs', write: false }).outputFiles[0]
  const m = { exports: {} }; new Function('module', 'exports', 'require', code)(m, m.exports, require);
  assert.doesNotMatch(JSON.stringify(m.exports.GIONG_DOC), /miền|giọng (Bắc|Trung|Nam)|Northern|Southern/i);
  for (const b of [m.exports.GIONG_DOC, m.exports.BA_HINH]) for (const [k, c] of Object.entries(b)) assert.ok(c.vi && c.en, k);
});
