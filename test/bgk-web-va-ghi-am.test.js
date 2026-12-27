'use strict';
/**
 * Kiểm tra:
 * 1) Sửa lỗi VoiceView: mở màn ghi âm CHỜ người dùng tự bấm nút "Bắt đầu ghi âm", không tự bật mic ở useEffect.
 * 2) Bộ sinh mã QR thuần TS (`taoMaTranQr`) phải giải mã ngược lại chuẩn xác 100% bằng `jsqr` (kèm VietQR CRC-16).
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');
const jsQR = require('jsqr');

const GOC = path.resolve(__dirname, '..');

function loadTs(relPath) {
  const src = fs.readFileSync(path.join(GOC, relPath), 'utf8');
  const out = esbuild.transformSync(src, { loader: 'ts', format: 'cjs' });
  const mod = { exports: {} };
  const fn = new Function('exports', 'module', 'require', out.code);
  fn(mod.exports, mod, require);
  return mod.exports;
}

test('VoiceView chỉ tự nghe khi vừa bấm nút micro ở ngoài; lối vào khác không tự bật micro', () => {
  const app = fs.readFileSync(path.join(GOC, 'src', 'App.tsx'), 'utf8');
  const start = app.indexOf('function VoiceView(');
  const end = app.indexOf('function HistoryView(', start);
  const voiceCode = app.slice(start, end);

  const effStart = voiceCode.indexOf('useEffect(() => {');
  const effEnd = voiceCode.indexOf('const initAudioVisualizer', effStart);
  const effectCodeOnly = voiceCode
    .slice(effStart, effEnd)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '');

  // Đổi 27/12/2026 theo yêu cầu người dùng: bấm micro ở trang chủ thì vào màn là nghe luôn.
  assert.strictEqual(effectCodeOnly.split('startRecording(').length - 1, 1, 'chỉ một chỗ được tự bật nghe');
  assert.match(effectCodeOnly, /else if \(con && vuaBamMicro\(\)\) \{\s*startRecording\(nguon\);/);
  // Phần vẽ sóng âm không được giành micro trên máy cảm ứng — nguyên nhân thật của lỗi 29/11.
  assert.match(voiceCode, /nguon !== 'tren_may' && !mayCamUng\) initAudioVisualizer\(\)/);
  const home = app.slice(app.indexOf("aria-label={t('Chạm để nói')}") - 80, app.indexOf("aria-label={t('Chạm để nói')}"));
  assert.match(home, /moVaNghe\(setView\)/, 'nút micro trang chủ phải nghe luôn');
  assert.ok(voiceCode.includes('Bắt đầu ghi âm'), 'Phải có nút bấm "Bắt đầu ghi âm" rõ ràng');
});

test('Bộ sinh mã QR (taoMaTranQr) vẽ đúng ma trận quét ngược thành công bằng jsQR', () => {
  const { taoMaTranQr } = loadTs('src/lib/tao-ma-qr.ts');
  const { tinhCrc16Ccitt } = loadTs('src/lib/vietqr-inspector.ts');

  const sub01 = '0006970422' + '0112012345678999';
  const tag38 = '0010A000000727' + `01${String(sub01.length).padStart(2, '0')}${sub01}` + '0208QRIBFTTA';
  const body = `00020101021238${String(tag38.length).padStart(2, '0')}${tag38}53037045802VN6304`;
  const crc = tinhCrc16Ccitt(new TextEncoder().encode(body));
  const samples = [
    `${body}${crc}`,
    'https://govdichvucongvn.com/vneid.apk',
  ];

  for (const text of samples) {
    const qr = taoMaTranQr(text);
    assert.ok(qr, `taoMaTranQr không tạo được QR cho mẫu: ${text}`);
    const { size, modules } = qr;
    const quiet = 4;
    const scale = 4;
    const dim = (size + quiet * 2) * scale;
    const rgba = new Uint8ClampedArray(dim * dim * 4);
    rgba.fill(255);
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (!modules[r]?.[c]) continue;
        for (let dy = 0; dy < scale; dy += 1) {
          for (let dx = 0; dx < scale; dx += 1) {
            const x = (c + quiet) * scale + dx;
            const y = (r + quiet) * scale + dy;
            const idx = (y * dim + x) * 4;
            rgba[idx] = 0;
            rgba[idx + 1] = 0;
            rgba[idx + 2] = 0;
            rgba[idx + 3] = 255;
          }
        }
      }
    }
    const decoded = jsQR(rgba, dim, dim);
    assert.ok(decoded, `jsQR không giải mã được QR cho mẫu: ${text}`);
    assert.strictEqual(decoded.data, text);
  }
  assert.strictEqual(taoMaTranQr('A'.repeat(220)), null);
});

test('PhongThuNghiemBgk đã được nối route & đầy đủ 5 tab trình diễn Web cho BGK', () => {
  const lab = fs.readFileSync(path.join(GOC, 'src', 'components', 'PhongThuNghiemBgk.tsx'), 'utf8');
  assert.ok(lab.includes('/api/gia-dinh/hoi-con'));
  assert.ok(lab.includes('/api/gia-dinh/nhac-bo-me'));
  assert.ok(lab.includes('/api/cong-dong/kiem-hash-stk'));
  assert.ok(lab.includes('veQrRaCanvas'));
  assert.ok(lab.includes('ghiSuKien'));
  assert.ok(!lab.includes('vanBanThu.match(/\\b\\d{9,16}\\b/)'));
});
