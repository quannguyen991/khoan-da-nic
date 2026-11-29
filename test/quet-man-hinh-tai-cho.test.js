'use strict';
// Quét màn hình kiểu Gemini (29/11/2026): ① chụp một lần rồi hiện thẻ kết quả ngay trên app đang
// dùng; ② "Canh màn hình 5 phút". Test đọc mã nguồn — không chạy được Android ở đây, chỉ chặn việc
// lặng lẽ nới lỏng ràng buộc riêng tư.

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const GOC = path.join(__dirname, '..');
const doc = (...p) => fs.readFileSync(path.join(GOC, ...p), 'utf8').replace(/\r\n/g, '\n');
const JAVA = (t) => doc('android/app/src/main/java/vn/khoanda/app', t);
const boChuThich = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

const SVC = boChuThich(JAVA('ChupManHinhService.java'));
const CHUP = boChuThich(JAVA('ChupManHinh.java'));
const THE = boChuThich(JAVA('TheQuetManHinh.java'));
const BONG = boChuThich(JAVA('BongBongNoi.java'));
const MAIN = boChuThich(JAVA('MainActivity.java'));

test('một lần: chụp xong đọc tại chỗ, OCR hỏng / không vẽ được thẻ thì rơi về mở app với ảnh', () => {
  assert.match(SVC, /ChupManHinh\.docTaiCho\(/);
  const i = CHUP.indexOf('static void docTaiCho');
  const khoi = CHUP.slice(i, CHUP.indexOf('static void moAppVoiAnh'));
  assert.match(khoi, /OcrTaiMay\.nhanDienTuDataUri/);
  assert.match(khoi, /moAppVoiAnh/, 'phải có đường rơi về');
  assert.match(khoi, /layVaXoa\(\)/, 'Đóng thì xoá ảnh đang giữ');
});

test('thẻ: không phủ toàn màn hình, không nuốt chạm ngoài, luôn có nút Đóng', () => {
  assert.match(THE, /FLAG_NOT_TOUCH_MODAL/);
  assert.match(THE, /WRAP_CONTENT/);
  assert.match(THE, /Gravity\.TOP/);
  assert.match(THE, /R\.string\.bb_dong/);
  assert.ok(!/MATCH_PARENT,\s*WindowManager\.LayoutParams\.MATCH_PARENT/.test(THE), 'không phủ toàn màn');
});

test('canh màn hình: có trần 5 phút, có nút Dừng trên thông báo, dừng khi Android dừng chia sẻ', () => {
  assert.match(SVC, /HAN_LIEN_TUC_MS = 5 \* 60 \* 1000/);
  assert.match(SVC, /postDelayed\(hetGio, HAN_LIEN_TUC_MS\)/);
  assert.match(SVC, /addAction\([^)]*R\.string\.canh_dung/);
  assert.match(SVC, /HANH_DONG_DUNG/);
  const cb = SVC.slice(SVC.indexOf('registerCallback('), SVC.indexOf('createVirtualDisplay('));
  assert.match(cb, /dung\(\)/, 'onStop của MediaProjection phải tắt hẳn phía mình');
});

test('canh màn hình: chỉ OCR trên máy, không quay video, không ghi đĩa, không gửi mạng', () => {
  assert.match(SVC, /OcrTaiMay\.nhanDienTuBitmap/);
  assert.ok(!/MediaRecorder|MediaCodec|MediaMuxer/.test(SVC));
  assert.ok(!/FileOutputStream|MediaStore|openFileOutput|createTempFile/.test(SVC + THE));
  assert.ok(!/HttpURLConnection|OkHttp|URL\(|Socket/.test(SVC + THE), 'không được gửi gì lên mạng');
});

test('canh màn hình: không quét chính Khoan Đã, không quét khi thẻ đang hiện', () => {
  assert.match(MAIN, /dangMo = true/);
  assert.match(MAIN, /dangMo = false/);
  const canh = SVC.slice(SVC.indexOf('Runnable canh'));
  assert.match(canh, /MainActivity\.dangMo/);
  assert.match(canh, /TheQuetManHinh\.dangHien\(\)/);
});

test('bong bóng: nút canh đi qua hộp xác nhận của Android; đang canh thì thành nút Dừng', () => {
  const i = BONG.indexOf('Button nutCanh()');
  const khoi = BONG.slice(i, BONG.indexOf('void goiDichVuCanh'));
  assert.match(khoi, /ChupManHinhActivity\.class/);
  assert.match(khoi, /CHE_DO_LIEN_TUC/);
  assert.match(khoi, /R\.string\.bb_dung_canh/);
  assert.match(khoi, /HANH_DONG_DUNG/);
});

test('chuỗi mới có đủ hai ngôn ngữ, không trùng tên, không nói "an toàn"', () => {
  const KHOA = ['bb_canh_man_hinh', 'bb_dung_canh', 'canh_tieu_de', 'canh_noi_dung', 'canh_dung', 'canh_da_tat',
    'quet_dang_doc', 'quet_co_dau_hieu_tieu_de', 'quet_co_dau_hieu_noi_dung', 'quet_co_tien_tieu_de',
    'quet_co_tien_noi_dung', 'quet_chua_thay_tieu_de', 'quet_chua_thay_noi_dung', 'quet_khong_co_chu', 'quet_xem_ky'];
  for (const f of ['values', 'values-en']) {
    const x = doc(`android/app/src/main/res/${f}/strings.xml`);
    for (const k of KHOA) {
      const n = x.split(`name="${k}"`).length - 1;
      assert.strictEqual(n, 1, `${f}: ${k} xuất hiện ${n} lần`);
      const v = x.match(new RegExp(`name="${k}">([^<]*)<`))[1];
      assert.ok(!/an toàn|\bsafe\b/i.test(v), `${f}: ${k} nói "an toàn/safe"`);
      assert.ok(!v.split("\\'").join('').includes("'"),`${f}: ${k} có dấu ' chưa thoát — aapt sẽ lỗi`);
    }
  }
});

test('tài liệu quyền ghi rõ chế độ canh 5 phút', () => {
  const d = doc('PERMISSIONS-AND-POLICY.md');
  assert.match(d, /Watch screen for 5 min/);
  assert.match(d, /hard 5-minute cap/);
});
