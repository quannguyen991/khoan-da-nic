'use strict';
/**
 * KIỂM TRA PHÂN TÍCH TỔ HỢP QUYỀN ANDROID NHẠY CẢM + NGUỒN CÀI (`ung-dung-la.js` + Java).
 *
 * Bảo vệ các bất biến §4.1, §4.2, §4.3, §6.9, §11, §12:
 *  - Đánh giá đủ 6 quyền nhạy cảm: BIND_ACCESSIBILITY_SERVICE, NFC, READ_SMS,
 *    SYSTEM_ALERT_WINDOW, REQUEST_INSTALL_PACKAGES, RECORD_AUDIO.
 *  - Trả mã enum có cấu trúc + mã bước giảm thiểu không phá huỷ (tắt mạng,
 *    không chạm thẻ NFC, mở Cài đặt Android tự gỡ thủ công).
 *  - Không tự gỡ app, không tự khoá máy, không đọc/gửi danh sách toàn bộ app.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const {
  phanTichCaiDat,
  phanTichQuyenNguyHiem,
  chiTietChoNguoiThan,
  QUYEN_NHAY_CAM,
  MA_TO_HOP_QUYEN,
  BUOC_GIAM_THIEU,
} = require('../backend/src/detect/ung-dung-la');

const GOC = path.join(__dirname, '..');
const boChuThich = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

test('tổ hợp ngoài kho + BIND_ACCESSIBILITY_SERVICE + SYSTEM_ALERT_WINDOW ⇒ CAO, PROTECTED_CRITICAL, bước giảm thiểu không phá huỷ', () => {
  const kq = phanTichQuyenNguyHiem({
    goi: 'com.gia.vneid',
    installer: null,
    quyenYeuCau: [
      'android.permission.BIND_ACCESSIBILITY_SERVICE',
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.INTERNET',
    ],
  });

  assert.equal(kq.nhan, 'CAO');
  assert.equal(kq.canThiep, 'PROTECTED_CRITICAL');
  assert.equal(kq.nguonCaiDat, 'khong_ro_nguon');
  assert.equal(kq.tuDongGoApp, false);
  assert.ok(kq.overrides.includes('CO-02'));
  assert.ok(kq.maLyDo.includes('DEV_INSTALL_APK_UNKNOWN'));
  assert.ok(kq.maLyDo.includes('DEV_ACCESSIBILITY_PERMISSION'));
  assert.ok(kq.quyenNhayCam.includes(QUYEN_NHAY_CAM.BIND_ACCESSIBILITY_SERVICE));
  assert.ok(kq.quyenNhayCam.includes(QUYEN_NHAY_CAM.SYSTEM_ALERT_WINDOW));
  assert.ok(kq.maToHop.includes(MA_TO_HOP_QUYEN.NGOAI_KHO_CHINH_THUC));
  assert.ok(kq.maToHop.includes(MA_TO_HOP_QUYEN.CHIM_QUYEN_DIEU_KHIEN));
  assert.ok(kq.buocGiamThieu.includes(BUOC_GIAM_THIEU.TAT_MANG_TAM_THOI));
  assert.ok(kq.buocGiamThieu.includes(BUOC_GIAM_THIEU.TAT_QUYEN_TRO_NANG));
  assert.ok(kq.buocGiamThieu.includes(BUOC_GIAM_THIEU.MO_CAI_DAT_GO_THU_CONG));
});

test('tổ hợp ngoài kho + NFC + READ_SMS + RECORD_AUDIO + REQUEST_INSTALL_PACKAGES ⇒ đủ cờ quyền & khuyến nghị không chạm thẻ NFC', () => {
  const kq = phanTichQuyenNguyHiem({
    goi: 'com.gia.dichvucong',
    installer: 'com.google.android.packageinstaller',
    quyenYeuCau: [
      'NFC',
      'android.permission.READ_SMS',
      'REQUEST_INSTALL_PACKAGES',
      'android.permission.RECORD_AUDIO',
    ],
  });

  assert.equal(kq.nhan, 'CAO');
  assert.equal(kq.canThiep, 'PROTECTED_CRITICAL');
  assert.equal(kq.nguonCaiDat, 'trinh_cai_he_thong');
  assert.ok(kq.quyenNhayCam.includes(QUYEN_NHAY_CAM.NFC));
  assert.ok(kq.quyenNhayCam.includes(QUYEN_NHAY_CAM.READ_SMS));
  assert.ok(kq.quyenNhayCam.includes(QUYEN_NHAY_CAM.REQUEST_INSTALL_PACKAGES));
  assert.ok(kq.quyenNhayCam.includes(QUYEN_NHAY_CAM.RECORD_AUDIO));
  assert.ok(kq.maToHop.includes(MA_TO_HOP_QUYEN.NFC_VA_DOC_SMS));
  assert.ok(kq.maToHop.includes(MA_TO_HOP_QUYEN.DROPPER_CAI_NGOAI));
  assert.ok(kq.maToHop.includes(MA_TO_HOP_QUYEN.NGHE_LEN_VA_DIEU_KHIEN));
  assert.ok(kq.maToHop.includes(MA_TO_HOP_QUYEN.DA_QUYEN_NHAY_CAM));
  assert.ok(kq.buocGiamThieu.includes(BUOC_GIAM_THIEU.KHONG_CHAM_THE_NFC));
  assert.ok(kq.buocGiamThieu.includes(BUOC_GIAM_THIEU.TAT_NFC_TAM_THOI));
  assert.ok(kq.buocGiamThieu.includes(BUOC_GIAM_THIEU.TAT_MANG_TAM_THOI));
  assert.ok(kq.buocGiamThieu.includes(BUOC_GIAM_THIEU.TAT_NGUON_KHONG_XAC_DINH));
  assert.ok(kq.buocGiamThieu.includes(BUOC_GIAM_THIEU.MO_CAI_DAT_GO_THU_CONG));
});

test('từ cửa hàng chính thức: một quyền NFC đơn lẻ (app ngân hàng hợp pháp) KHÔNG bị báo giả; tổ hợp Accessibility+Overlay vẫn lên CAO', () => {
  const bankApp = phanTichQuyenNguyHiem({
    goi: 'com.VCB',
    installer: 'com.android.vending',
    quyenYeuCau: ['android.permission.NFC', 'android.permission.INTERNET'],
  });
  assert.equal(bankApp.nhan, 'CHUA_THAY');
  assert.equal(bankApp.canThiep, 'TRUST_RECEIPT');
  assert.deepEqual(bankApp.buocGiamThieu, []);

  const comboStore = phanTichQuyenNguyHiem({
    goi: 'com.la.trojan',
    installer: 'com.android.vending',
    quyenYeuCau: ['android.permission.BIND_ACCESSIBILITY_SERVICE', 'android.permission.SYSTEM_ALERT_WINDOW'],
  });
  assert.equal(comboStore.nhan, 'CAO');
  assert.equal(comboStore.canThiep, 'PROTECTED_CRITICAL');
  assert.ok(comboStore.maToHop.includes(MA_TO_HOP_QUYEN.CHIM_QUYEN_DIEU_KHIEN));
});

test('§4.3 — không đọc được danh sách quyền (null) thì KHÔNG kết luận CHUA_THAY', () => {
  const kq = phanTichQuyenNguyHiem({
    goi: 'com.chua.ro',
    installer: 'com.android.vending',
    quyenYeuCau: null,
  });
  assert.equal(kq.docDuocQuyen, false);
  assert.notEqual(kq.nhan, 'CHUA_THAY');
  assert.ok(kq.chuaKiem.includes('khong_doc_duoc_quyen_ung_dung'));
});

test('phanTichCaiDat tích hợp phanTichQuyenNguyHiem và giữ an toàn §12 cho phía người thân', () => {
  const kq = phanTichCaiDat({
    goi: 'com.la.nfc',
    tenHienThi: 'Dịch vụ công giả',
    installer: 'com.android.vending',
    thoiDiem: 1_757_000_000_000,
    laCapNhat: false,
    quyenYeuCau: ['android.permission.BIND_ACCESSIBILITY_SERVICE', 'android.permission.NFC'],
  });
  assert.equal(kq.nhan, 'CAO');
  assert.equal(kq.canThiep, 'PROTECTED_CRITICAL');
  assert.ok(kq.phanTichQuyen.maToHop.includes(MA_TO_HOP_QUYEN.TRO_NANG_VA_NFC));
  assert.ok(kq.phanTichQuyen.buocGiamThieu.includes(BUOC_GIAM_THIEU.KHONG_CHAM_THE_NFC));

  const ct = chiTietChoNguoiThan(kq);
  assert.ok(ct.maRuiRoQuyen.includes(MA_TO_HOP_QUYEN.TRO_NANG_VA_NFC));
  assert.ok(ct.buocGiamThieu.includes(BUOC_GIAM_THIEU.MO_CAI_DAT_GO_THU_CONG));
  assert.ok(!ct.hanhDong.includes('go_ung_dung'));
});

test('§4.3 — phanTichCaiDat khi NGHI_NGO từ quyền nhạy cảm hoặc không đọc được quyền không được rơi về maGiaiThich KHONG_KHOP', () => {
  const kqKhongDoc = phanTichCaiDat({
    goi: 'com.store.app',
    tenHienThi: 'App Cửa Hàng',
    installer: 'com.android.vending',
    thoiDiem: 1_757_000_000_000,
    laCapNhat: false,
    quyenYeuCau: null,
  });
  assert.equal(kqKhongDoc.nhan, 'NGHI_NGO');
  assert.equal(kqKhongDoc.maGiaiThich, 'KHONG_DOC_DUOC');
  assert.ok(kqKhongDoc.chuaKiem.includes('khong_doc_duoc_quyen_ung_dung'));
  assert.ok(!/chưa thấy dấu hiệu rủi ro/i.test(kqKhongDoc.giaiThich));

  const kqA11yDon = phanTichCaiDat({
    goi: 'com.store.a11y',
    tenHienThi: 'App Trợ Năng',
    installer: 'com.android.vending',
    thoiDiem: 1_757_000_000_000,
    laCapNhat: false,
    quyenYeuCau: ['android.permission.BIND_ACCESSIBILITY_SERVICE'],
  });
  assert.equal(kqA11yDon.nhan, 'NGHI_NGO');
  assert.equal(kqA11yDon.maGiaiThich, 'APP_LA');
  assert.ok(!/chưa thấy dấu hiệu rủi ro/i.test(kqA11yDon.giaiThich));
});

test('§4.2, §6.9, §12 — Java GiamSatUngDung & NhanAppMoi chỉ đọc đúng gói mới cài, không log, không tự gỡ', () => {
  const giamSat = boChuThich(fs.readFileSync(
    path.join(GOC, 'android/app/src/main/java/vn/khoanda/app/GiamSatUngDung.java'),
    'utf8',
  ));
  const nhanApp = boChuThich(fs.readFileSync(
    path.join(GOC, 'android/app/src/main/java/vn/khoanda/app/NhanAppMoi.java'),
    'utf8',
  ));

  assert.match(giamSat, /GET_PERMISSIONS/);
  assert.match(giamSat, /GET_SERVICES/);
  assert.match(giamSat, /requestedPermissions/);
  assert.match(giamSat, /\.services/);
  assert.match(giamSat, /BIND_NFC_SERVICE/);
  for (const perm of [
    'BIND_ACCESSIBILITY_SERVICE',
    'NFC',
    'BIND_NFC_SERVICE',
    'READ_SMS',
    'SYSTEM_ALERT_WINDOW',
    'REQUEST_INSTALL_PACKAGES',
    'RECORD_AUDIO',
  ]) {
    assert.ok(giamSat.includes(perm), `GiamSatUngDung thiếu kiểm tra ${perm}`);
  }
  assert.ok(!/FLAG_COMBO_/.test(giamSat), '§4.2 — GiamSatUngDung không được nhân bản luật combo của backend');
  assert.ok(!/AccessibilityService/.test(giamSat), 'GiamSatUngDung không được dùng AccessibilityService');
  assert.ok(!/getInstalledPackages|QUERY_ALL_PACKAGES/.test(giamSat + nhanApp), 'không được liệt kê toàn bộ app');
  assert.ok(!/Log\.[dvie]\(/.test(giamSat + nhanApp), '§6.9 — không ghi log');
  assert.ok(!/DELETE_PACKAGES|uninstall\(/.test(giamSat + nhanApp), '§12 — không tự gỡ app');

  assert.match(nhanApp, /GiamSatUngDung\.kiemTraQuyenGoiMoi/);
  assert.match(nhanApp, /taoDichCanhBao\(/);
  assert.match(nhanApp, /\?riskFlags=/);
  assert.ok(!/"[^"]*[àáảãạăâđèéêìíòóôơùúưỳý][^"]*"/i.test(nhanApp), '§4.1 — NhanAppMoi không chứa chuỗi tiếng Việt mã cứng');

  const plugin = boChuThich(fs.readFileSync(
    path.join(GOC, 'android/app/src/main/java/vn/khoanda/app/KhoanDaPlugin.java'),
    'utf8',
  ));
  assert.match(plugin, /o\.put\("quyenYeuCau"/);
  assert.match(plugin, /o\.put\("docDuocQuyen"/);
  assert.match(plugin, /o\.put\("coQuyenRuiRo"/);
  assert.match(plugin, /r\.put\("riskFlags"/);
  assert.match(plugin, /BoLocTenMien\.dongBoTuJson/);

  const nhanChiaSe = boChuThich(fs.readFileSync(
    path.join(GOC, 'android/app/src/main/java/vn/khoanda/app/NhanChiaSe.java'),
    'utf8',
  ));
  assert.match(nhanChiaSe, /getQueryParameter\("riskFlags"\)/);

  const nativeTs = fs.readFileSync(path.join(GOC, 'src/native.ts'), 'utf8');
  assert.match(nativeTs, /quyenYeuCau\?: string\[\]/);
  assert.match(nativeTs, /docDuocQuyen\?: boolean/);
  assert.match(nativeTs, /riskFlags\?: string\[\]/);
});

test('cập nhật app (laCapNhat=true) vẫn kiểm tra quyền mới, vắng dữ liệu quyền ghi chuaKiem, và khớp KHO_CHINH_THUC với Java', () => {
  const capNhatNguy = phanTichCaiDat({
    goi: 'com.app.cu',
    tenHienThi: 'App Cập Nhật',
    installer: 'com.android.vending',
    thoiDiem: 1_757_000_000_000,
    laCapNhat: true,
    quyenYeuCau: ['android.permission.BIND_ACCESSIBILITY_SERVICE', 'android.permission.SYSTEM_ALERT_WINDOW'],
  });
  assert.equal(capNhatNguy.nhan, 'CAO');
  assert.equal(capNhatNguy.canThiep, 'PROTECTED_CRITICAL');

  const capNhatSach = phanTichCaiDat({
    goi: 'com.app.sach',
    tenHienThi: 'App Cập Nhật Sạch',
    installer: null,
    thoiDiem: 1_757_000_000_000,
    laCapNhat: true,
    quyenYeuCau: ['android.permission.INTERNET'],
  });
  assert.equal(capNhatSach.nhan, 'CHUA_THAY');

  const thieuQuyen = phanTichCaiDat({
    goi: 'com.store.legacy',
    tenHienThi: 'Legacy Event',
    installer: 'com.xiaomi.mipicks',
    thoiDiem: 1_757_000_000_000,
    laCapNhat: false,
  });
  assert.equal(thieuQuyen.nhan, 'CHUA_THAY');
  assert.equal(thieuQuyen.ungDung.nguonCaiDat, 'cua_hang_chinh_thuc');
  assert.ok(thieuQuyen.chuaKiem.includes('khong_doc_duoc_quyen_ung_dung'));

  const trinhCaiMiui = phanTichCaiDat({
    goi: 'com.sideload.miui',
    tenHienThi: 'Sideload MIUI',
    installer: 'com.miui.packageinstaller',
    thoiDiem: 1_757_000_000_000,
    laCapNhat: false,
  });
  assert.equal(trinhCaiMiui.nhan, 'CAO');
  assert.equal(trinhCaiMiui.ungDung.nguonCaiDat, 'trinh_cai_he_thong');
});
