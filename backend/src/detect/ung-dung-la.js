'use strict';
/**
 * PHÁT HIỆN ỨNG DỤNG LẠ VỪA ĐƯỢC CÀI.
 *
 * ══════════ VÌ SAO ĐÂY LÀ TÍN HIỆU MẠNH NHẤT TRONG TẤT CẢ ══════════
 * Một người cao tuổi gần như KHÔNG BAO GIỜ tự cài app từ ngoài cửa hàng. Việc
 * đó đòi phải vào Cài đặt bật "cài từ nguồn không xác định" — một chuỗi thao
 * tác mà gần như chỉ có người khác đọc từng bước qua điện thoại mới làm nổi.
 *
 * Nên khi nó xảy ra, xác suất đang bị dẫn dắt là rất cao. Và đây đúng là chiêu
 * chiếm quyền điều khiển điện thoại phổ biến nhất hiện nay: cài xong thì kẻ gian
 * đọc được màn hình, đọc được mã OTP, và chuyển tiền bằng chính app ngân hàng
 * của bác.
 *
 * Khác với mọi luật trong `tang-0.js`: luật này không đọc chữ. Nó đọc MỘT SỰ
 * KIỆN CỦA HỆ ĐIỀU HÀNH, nên không có gì để kẻ gian viết khác đi cho né được.
 *
 * ══════════ KHÔNG TỰ GỠ, KHÔNG TỰ KHOÁ ══════════
 * §12 — sản phẩm chỉ báo và đề nghị. Module này KHÔNG có hàm gỡ app, KHÔNG có
 * hàm khoá máy, và đó là ràng buộc kiến trúc chứ không phải hạng mục chưa làm.
 * Gỡ nhầm một app bác cần (app ngân hàng, app của bệnh viện) là làm hỏng máy
 * của người khác, từ xa, dựa trên một suy đoán.
 *
 * HÀM THUẦN. Không mạng, không đồng hồ ẩn.
 */

const { che } = require('./tang-0');

/**
 * Cửa hàng chính thức. Tên GÓI của trình cài đặt, không phải tên miền.
 * ⚠️ `null` / chuỗi rỗng ⇒ KHÔNG có nguồn cài — đó là dấu hiệu MẠNH NHẤT
 * (cài bằng tệp APK tải tay), chứ KHÔNG phải "không biết nên bỏ qua" (§4.3).
 */
const KHO_CHINH_THUC = Object.freeze([
  'com.android.vending',                   // Google Play
  'com.google.android.packageinstaller',   // — xem ghi chú bên dưới
  'com.android.packageinstaller',          // — xem ghi chú bên dưới
  'com.miui.packageinstaller',             // — xem ghi chú bên dưới
  'com.samsung.android.packageinstaller',  // — xem ghi chú bên dưới
  'com.oplus.packageinstaller',            // — xem ghi chú bên dưới
  'com.huawei.appmarket',                  // AppGallery
  'com.sec.android.app.samsungapps',       // Galaxy Store
  'com.samsung.android.app.galaxystore',   // Galaxy Store (tên gói mới)
  'com.amazon.venezia',                    // Amazon Appstore
  'com.xiaomi.mipicks',                    // GetApps (Xiaomi)
  'com.xiaomi.market',                     // Xiaomi Market
  'com.heytap.market',                     // HeyTap / OPPO App Market
  'com.oppo.market',                       // OPPO Market
  'com.bbk.appstore',                      // Vivo / BBK AppStore
  'com.vivo.appstore',                     // Vivo AppStore
]);

/**
 * ⚠️ CÁC GÓI `packageinstaller` KHÔNG PHẢI CỬA HÀNG — VÀ ĐÓ LÀ BẪY Ở ĐÂY.
 *
 * Chúng là trình cài đặt của HỆ ĐIỀU HÀNH, thứ chạy khi người dùng mở một tệp
 * APK bằng tay. Nếu coi chúng là "chính thức" thì đúng ca nguy hiểm nhất —
 * bác được hướng dẫn tải tệp .apk rồi bấm cài — sẽ lọt sạch.
 *
 * Chúng nằm trong danh sách trên CHỈ để `nguonCaiDat()` phân loại được, và
 * `laKhoChinhThuc()` LOẠI chúng ra. Hai khái niệm khác nhau, đừng gộp.
 */
const TRINH_CAI_HE_THONG = Object.freeze([
  'com.google.android.packageinstaller',
  'com.android.packageinstaller',
  'com.miui.packageinstaller',
  'com.samsung.android.packageinstaller',
  'com.oplus.packageinstaller',
]);

const laKhoChinhThuc = (installer) => KHO_CHINH_THUC.includes(installer)
  && !TRINH_CAI_HE_THONG.includes(installer);

/** Phân loại nguồn cài. Mã, không phải câu (§HĐ luật 2). */
function nguonCaiDat(installer) {
  if (installer === null || installer === undefined || String(installer).trim() === '') {
    return 'khong_ro_nguon';          // cài bằng tệp APK tải tay — mạnh nhất
  }
  if (TRINH_CAI_HE_THONG.includes(installer)) return 'trinh_cai_he_thong';
  if (laKhoChinhThuc(installer)) return 'cua_hang_chinh_thuc';
  return 'ung_dung_khac';             // một app khác cài app này — hiếm và đáng ngờ
}

/**
 * DANH SÁCH TRẮNG — cho các trường hợp hợp lệ.
 *
 * ⚠️ CHỈ NGƯỜI THÂN THÊM ĐƯỢC, VÀ CHỈ TRONG CỬA SỔ THIẾT LẬP.
 *
 * Vì sao phải chặt: nếu app nào cũng thêm được vào danh sách trắng, thì bước
 * đầu tiên của kẻ lừa đảo là bảo bác thêm app của chúng vào đó. Và nếu danh
 * sách trắng vĩnh viễn thì một lần bị lừa lúc thiết lập là mở cửa mãi mãi.
 *
 * Cửa sổ mặc định 30 phút quanh lúc người thân đang cài hộ. Ngoài cửa sổ thì
 * mục mới KHÔNG được nhận — báo về cho người thân thay vì im lặng.
 */
const CUA_SO_THIET_LAP_MS = 30 * 60_000;

function taoDanhSachTrang() {
  const muc = new Map();       // goi → { themBoi, themLuc, ly }
  return {
    them(goi, { themBoi, themLuc, moThietLapLuc, ly = null }) {
      if (!themBoi) return { nhan: false, ly: 'thieu_nguoi_them' };
      if (typeof moThietLapLuc !== 'number') return { nhan: false, ly: 'khong_trong_cua_so_thiet_lap' };
      if (Math.abs(themLuc - moThietLapLuc) > CUA_SO_THIET_LAP_MS) {
        return { nhan: false, ly: 'ngoai_cua_so_thiet_lap' };
      }
      muc.set(goi, { themBoi, themLuc, ly });
      return { nhan: true, ly: null };
    },
    co: (goi) => muc.has(goi),
    lay: (goi) => muc.get(goi) || null,
    tatCa: () => [...muc.entries()].map(([goi, m]) => ({ goi, ...m })),
    bo: (goi) => muc.delete(goi),
  };
}

/**
 * Phân tích một sự kiện cài đặt.
 *
 * @param {object} suKien { goi, tenHienThi, installer, thoiDiem, laCapNhat }
 * @param {object} tuyChon { danhSachTrang }
 * @returns kết quả CÙNG HÌNH DẠNG với `detect.analyze()`, để luồng cảnh báo
 *          hai phía tiêu thụ được mà không cần nhánh riêng.
 */
function phanTichCaiDat(suKien = {}, tuyChon = {}) {
  const goi = String(suKien.goi || '').trim();
  const nguon = nguonCaiDat(suKien.installer);
  const trong = tuyChon.danhSachTrang?.co(goi) === true;

  /*
   * ⚠️ BẢN CẬP NHẬT KHÔNG PHẢI BẢN CÀI MỚI. Android bắn sự kiện cho cả hai, và
   * báo động mỗi lần một app tự cập nhật là báo động mỗi ngày.
   */
  const laCapNhat = suKien.laCapNhat === true;

  const luatKhopVoi = [];
  let nhan = 'CHUA_THAY';
  let maGiaiThich = 'KHONG_KHOP';

  if (!goi) {
    // §4.3 — sự kiện đến mà không đọc được tên gói: KHÔNG kết luận là sạch.
    return ketQua({
      nhan: 'NGHI_NGO', luatKhopVoi: ['R11'], maGiaiThich: 'KHONG_DOC_DUOC',
      chuaKiem: ['khong_doc_duoc_ten_ung_dung'], goi, nguon, suKien,
    });
  }

  if (!laCapNhat && !trong && nguon !== 'cua_hang_chinh_thuc') {
    nhan = 'CAO';
    luatKhopVoi.push('R11');
    maGiaiThich = 'APP_LA';
  }

  let phanTichQuyen = null;
  const chuaKiem = [];
  if (suKien.quyenYeuCau !== undefined
      || suKien.requestedPermissions !== undefined
      || suKien.docDuocQuyen !== undefined) {
    phanTichQuyen = phanTichQuyenNguyHiem({
      ...suKien,
      goi,
      nguonCaiDat: nguon,
      trongDanhSachTrang: trong,
    }, tuyChon);
    if (phanTichQuyen.nhan !== 'CHUA_THAY' && !luatKhopVoi.includes('R11')) {
      luatKhopVoi.push('R11');
    }
  } else {
    chuaKiem.push('khong_doc_duoc_quyen_ung_dung');
  }

  return ketQua({ nhan, luatKhopVoi, maGiaiThich, chuaKiem, goi, nguon, suKien, trong, phanTichQuyen });
}

const { CAU } = require('./giai-thich');

const THU_TU_NHAN = Object.freeze(['CHUA_THAY', 'NGHI_NGO', 'CAO']);
const THU_TU_CAN_THIEP = Object.freeze(['TRUST_RECEIPT', 'VERIFY_PATH', 'PAUSE_60S', 'PROTECTED_CRITICAL']);

const nangNhan = (a, b) => (THU_TU_NHAN.indexOf(b) > THU_TU_NHAN.indexOf(a) ? b : a);
const nangCanThiep = (a, b) => (THU_TU_CAN_THIEP.indexOf(b) > THU_TU_CAN_THIEP.indexOf(a) ? b : a);

/**
 * Sáu quyền Android nhạy cảm thường gặp trong mã độc giả danh cơ quan / chiếm quyền ngân hàng.
 * Mã thuần enum — không chứa câu hiển thị (§HĐ luật 2).
 */
const QUYEN_NHAY_CAM = Object.freeze({
  BIND_ACCESSIBILITY_SERVICE: 'QUYEN_TRO_NANG',
  NFC: 'QUYEN_NFC',
  READ_SMS: 'QUYEN_DOC_SMS',
  SYSTEM_ALERT_WINDOW: 'QUYEN_VE_DE_MAN_HINH',
  REQUEST_INSTALL_PACKAGES: 'QUYEN_CAI_GOI_NGOAI',
  RECORD_AUDIO: 'QUYEN_GHI_AM_MICRO',
});

const MA_TO_HOP_QUYEN = Object.freeze({
  NGOAI_KHO_CHINH_THUC: 'CAI_NGOAI_KHO_CHINH_THUC',
  CHIM_QUYEN_DIEU_KHIEN: 'COMBO_TRO_NANG_VE_DE',
  TRO_NANG_VA_DOC_SMS: 'COMBO_TRO_NANG_DOC_SMS',
  TRO_NANG_VA_NFC: 'COMBO_TRO_NANG_NFC',
  NFC_VA_DOC_SMS: 'COMBO_NFC_DOC_SMS',
  VE_DE_VA_DOC_SMS: 'COMBO_VE_DE_DOC_SMS',
  DROPPER_CAI_NGOAI: 'COMBO_TAI_CAI_GOI_NGOAI',
  NGHE_LEN_VA_DIEU_KHIEN: 'COMBO_GHI_AM_VA_DIEU_KHIEN',
  DA_QUYEN_NHAY_CAM: 'COMBO_NHIEU_QUYEN_NHAY_CAM',
});

/**
 * Các bước giảm thiểu KHÔNG phá huỷ (§12 — chỉ hướng dẫn bác tự thao tác,
 * tuyệt đối không tự gỡ ứng dụng hay tự khoá máy).
 */
const BUOC_GIAM_THIEU = Object.freeze({
  TAT_MANG_TAM_THOI: 'TAT_MANG_TAM_THOI',
  KHONG_CHAM_THE_NFC: 'KHONG_CHAM_THE_NFC',
  TAT_NFC_TAM_THOI: 'TAT_NFC_TAM_THOI',
  MO_CAI_DAT_GO_THU_CONG: 'MO_CAI_DAT_GO_THU_CONG',
  TAT_QUYEN_TRO_NANG: 'TAT_QUYEN_TRO_NANG',
  TAT_NGUON_KHONG_XAC_DINH: 'TAT_NGUON_KHONG_XAC_DINH',
  KHONG_MO_APP_NGAN_HANG: 'KHONG_MO_APP_NGAN_HANG',
  GOI_NGUOI_THAN_KIEM_CHUNG: 'GOI_NGUOI_THAN_KIEM_CHUNG',
});

function chuanHoaTenQuyen(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/^ANDROID\.PERMISSION\./, '');
}

/**
 * Phân tích tổ hợp quyền Android nhạy cảm cùng nguồn cài đặt (hàm thuần, tĩnh).
 *
 * @param {object} dauVao { quyenYeuCau, requestedPermissions, installer, nguonCaiDat, trongDanhSachTrang, laCapNhat, docDuocQuyen }
 * @param {object} tuyChon { danhSachTrang }
 * @returns {object} kết quả mã enum rủi ro + mã bước giảm thiểu không phá huỷ
 */
function phanTichQuyenNguyHiem(dauVao = {}, tuyChon = {}) {
  const goi = String(dauVao.goi || '').trim();
  const nguon = dauVao.nguonCaiDat || nguonCaiDat(dauVao.installer);
  const ngoaiKho = nguon !== 'cua_hang_chinh_thuc';
  const trong = dauVao.trongDanhSachTrang === true
    || (goi !== '' && tuyChon.danhSachTrang?.co(goi) === true);

  const rawPerms = dauVao.quyenYeuCau !== undefined
    ? dauVao.quyenYeuCau
    : dauVao.requestedPermissions;

  const docDuocQuyen = dauVao.docDuocQuyen !== false && Array.isArray(rawPerms);
  const chuaKiem = [];
  if (!docDuocQuyen) {
    chuaKiem.push('khong_doc_duoc_quyen_ung_dung');
  }

  const tapQuyen = new Set();
  if (docDuocQuyen) {
    for (const q of rawPerms) {
      const clean = chuanHoaTenQuyen(q);
      if (clean) tapQuyen.add(clean);
    }
  }

  const quyenTho = [];
  const quyenNhayCam = [];
  for (const [tenQuyen, maQuyen] of Object.entries(QUYEN_NHAY_CAM)) {
    const matched = tapQuyen.has(tenQuyen) || (tenQuyen === 'NFC' && tapQuyen.has('BIND_NFC_SERVICE'));
    if (matched) {
      quyenTho.push(tenQuyen === 'NFC' && tapQuyen.has('BIND_NFC_SERVICE') && !tapQuyen.has('NFC') ? 'BIND_NFC_SERVICE' : tenQuyen);
      quyenNhayCam.push(maQuyen);
    }
  }

  const coA11y = tapQuyen.has('BIND_ACCESSIBILITY_SERVICE');
  const coNfc = tapQuyen.has('NFC') || tapQuyen.has('BIND_NFC_SERVICE');
  const coSms = tapQuyen.has('READ_SMS');
  const coOverlay = tapQuyen.has('SYSTEM_ALERT_WINDOW');
  const coInstallPkg = tapQuyen.has('REQUEST_INSTALL_PACKAGES');
  const coAudio = tapQuyen.has('RECORD_AUDIO');
  const laCapNhat = dauVao.laCapNhat === true;

  const maToHop = [];
  if (!laCapNhat && ngoaiKho) maToHop.push(MA_TO_HOP_QUYEN.NGOAI_KHO_CHINH_THUC);
  if (coA11y && coOverlay) maToHop.push(MA_TO_HOP_QUYEN.CHIM_QUYEN_DIEU_KHIEN);
  if (coA11y && coSms) maToHop.push(MA_TO_HOP_QUYEN.TRO_NANG_VA_DOC_SMS);
  if (coA11y && coNfc) maToHop.push(MA_TO_HOP_QUYEN.TRO_NANG_VA_NFC);
  if (coNfc && coSms) maToHop.push(MA_TO_HOP_QUYEN.NFC_VA_DOC_SMS);
  if (coOverlay && coSms) maToHop.push(MA_TO_HOP_QUYEN.VE_DE_VA_DOC_SMS);
  if (coInstallPkg && (ngoaiKho || coA11y || coOverlay || coSms)) {
    maToHop.push(MA_TO_HOP_QUYEN.DROPPER_CAI_NGOAI);
  }
  if (coAudio && (coA11y || coOverlay || (ngoaiKho && (coSms || coNfc || coInstallPkg)))) {
    maToHop.push(MA_TO_HOP_QUYEN.NGHE_LEN_VA_DIEU_KHIEN);
  }
  if (quyenNhayCam.length >= 3) {
    maToHop.push(MA_TO_HOP_QUYEN.DA_QUYEN_NHAY_CAM);
  }

  const tinHieuSet = new Set();
  if (!trong) {
    if (!laCapNhat && ngoaiKho) tinHieuSet.add('DEV_INSTALL_APK_UNKNOWN');
    if (coA11y) tinHieuSet.add('DEV_ACCESSIBILITY_PERMISSION');
    if (!laCapNhat && coInstallPkg && ngoaiKho) tinHieuSet.add('WEB_NONOFFICIAL_APP_SOURCE');
  }

  let nhan = 'CHUA_THAY';
  let canThiep = 'TRUST_RECEIPT';

  if (!trong) {
    if (!laCapNhat && ngoaiKho) {
      nhan = 'CAO';
      canThiep = 'PROTECTED_CRITICAL';
    } else if (coA11y && (coOverlay || coSms || coNfc || coInstallPkg || coAudio)) {
      nhan = 'CAO';
      canThiep = (coOverlay || coSms || coNfc) ? 'PROTECTED_CRITICAL' : 'PAUSE_60S';
    } else if (coSms && (coOverlay || coNfc || coInstallPkg)) {
      nhan = 'CAO';
      canThiep = 'PAUSE_60S';
    } else if (quyenNhayCam.length >= 3) {
      nhan = 'CAO';
      canThiep = coA11y ? 'PROTECTED_CRITICAL' : 'PAUSE_60S';
    } else if (coA11y || coInstallPkg || coSms || (coNfc && coOverlay) || (coOverlay && coAudio)) {
      nhan = 'NGHI_NGO';
      canThiep = 'VERIFY_PATH';
    }
  }

  if (!docDuocQuyen) {
    nhan = nangNhan(nhan, 'NGHI_NGO');
    canThiep = nangCanThiep(canThiep, 'VERIFY_PATH');
  }

  const buoc = new Set();
  if (!trong && (nhan !== 'CHUA_THAY' || ngoaiKho)) {
    if (ngoaiKho || coSms || coAudio || (coA11y && (coOverlay || coSms || coNfc))) {
      buoc.add(BUOC_GIAM_THIEU.TAT_MANG_TAM_THOI);
    }
    if (coNfc) {
      buoc.add(BUOC_GIAM_THIEU.KHONG_CHAM_THE_NFC);
      buoc.add(BUOC_GIAM_THIEU.TAT_NFC_TAM_THOI);
    }
    if (coA11y) {
      buoc.add(BUOC_GIAM_THIEU.TAT_QUYEN_TRO_NANG);
    }
    if (coInstallPkg && ngoaiKho) {
      buoc.add(BUOC_GIAM_THIEU.TAT_NGUON_KHONG_XAC_DINH);
    }
    if (coSms || coOverlay || coA11y || ngoaiKho) {
      buoc.add(BUOC_GIAM_THIEU.KHONG_MO_APP_NGAN_HANG);
    }
    buoc.add(BUOC_GIAM_THIEU.MO_CAI_DAT_GO_THU_CONG);
    buoc.add(BUOC_GIAM_THIEU.GOI_NGUOI_THAN_KIEM_CHUNG);
  }

  const tinHieu = [...tinHieuSet];
  const overrides = tinHieuSet.has('DEV_INSTALL_APK_UNKNOWN') ? ['CO-02'] : [];
  const maRuiRo = [...new Set([...quyenNhayCam, ...maToHop])];

  return {
    nhan,
    canThiep,
    nguonCaiDat: nguon,
    trongDanhSachTrang: trong,
    docDuocQuyen,
    quyenTho,
    quyenNhayCam,
    maToHop,
    maRuiRo,
    maLyDo: tinHieu,
    tinHieu,
    overrides,
    buocGiamThieu: [...buoc],
    chuaKiem,
    tuDongGoApp: false,
  };
}

function ketQua({ nhan, luatKhopVoi, maGiaiThich, chuaKiem, goi, nguon, suKien, trong = false, phanTichQuyen = null }) {
  const maLyDoSet = new Set(nhan === 'CAO' && nguon !== 'cua_hang_chinh_thuc' ? ['DEV_INSTALL_APK_UNKNOWN'] : []);
  const overridesSet = new Set(maLyDoSet.has('DEV_INSTALL_APK_UNKNOWN') ? ['CO-02'] : []);
  let canThiep = nhan === 'CAO' ? 'PROTECTED_CRITICAL' : 'TRUST_RECEIPT';
  let nhanChot = nhan;
  let chuaKiemChot = [...chuaKiem];

  if (phanTichQuyen) {
    nhanChot = nangNhan(nhanChot, phanTichQuyen.nhan);
    canThiep = nangCanThiep(canThiep, phanTichQuyen.canThiep);
    for (const s of phanTichQuyen.maLyDo) maLyDoSet.add(s);
    for (const o of phanTichQuyen.overrides) overridesSet.add(o);
    for (const c of phanTichQuyen.chuaKiem) {
      if (!chuaKiemChot.includes(c)) chuaKiemChot.push(c);
    }
  }

  const maLyDo = [...maLyDoSet];
  const overrides = [...overridesSet];
  const laCao = nhanChot === 'CAO';
  const chiKhongDocDuocQuyen = phanTichQuyen
    && !phanTichQuyen.docDuocQuyen
    && phanTichQuyen.quyenNhayCam.length === 0;
  const maGiaiThichChot = (maGiaiThich === 'KHONG_KHOP' && nhanChot !== 'CHUA_THAY')
    ? (chiKhongDocDuocQuyen ? 'KHONG_DOC_DUOC' : 'APP_LA')
    : maGiaiThich;

  return {
    nhan: nhanChot,
    diem: 0,                    // §4.2 — điểm là việc của decision-engine; ở đây không có tín hiệu văn bản nào để chấm
    luatKhopVoi,
    giaiThich: (CAU[maGiaiThichChot] || CAU.KHONG_KHOP).vi,
    maGiaiThich: maGiaiThichChot,
    maLyDo,
    tinHieu: maLyDo,
    /*
     * `DEV_INSTALL_APK_UNKNOWN` làm nổ critical override CO-02, nên ca này đi
     * thẳng lên PROTECTED_CRITICAL — đúng mức nó xứng đáng.
     */
    overrides,
    canThiep,
    chuaKiem: chuaKiemChot,
    thucThe: { urls: [], soTaiKhoan: [], soTien: [] },
    doTre: 0,
    nguon: 'cai_dat_app',
    hoKichBan: laCao ? 'chiem_quyen_dieu_khien_may' : null,
    // ── Riêng của luật này ────────────────────────────────────────────
    ungDung: {
      goi,
      tenHienThi: suKien.tenHienThi || null,
      nguonCaiDat: nguon,
      installer: suKien.installer ?? null,
      thoiDiem: Number(suKien.thoiDiem) || null,
      trongDanhSachTrang: trong,
      laCapNhat: suKien.laCapNhat === true,
    },
    phanTichQuyen,
    nguoiGui: che(suKien.installer || ''),
  };
}

/**
 * Nội dung cho phía người thân. §6.9 — tên gói và tên hiển thị KHÔNG phải dữ
 * liệu riêng tư của bác (chúng mô tả phần mềm, không mô tả bác), nên chúng được
 * gửi. Nội dung tin nhắn, danh bạ, ảnh thì không.
 */
function chiTietChoNguoiThan(kq) {
  return {
    maSuKien: 'ung_dung_la_vua_duoc_cai',
    goi: kq.ungDung.goi,
    tenHienThi: kq.ungDung.tenHienThi,
    nguonCaiDat: kq.ungDung.nguonCaiDat,
    thoiDiem: kq.ungDung.thoiDiem,
    nhan: kq.nhan,
    maRuiRoQuyen: kq.phanTichQuyen ? kq.phanTichQuyen.maRuiRo : [],
    buocGiamThieu: kq.phanTichQuyen ? kq.phanTichQuyen.buocGiamThieu : [],
    hanhDong: ['goi_ngay'],
    /*
     * ⚠️ KHÔNG CÓ 'go_ung_dung' TRONG DANH SÁCH HÀNH ĐỘNG, VÀ ĐỪNG THÊM.
     * §12 — sản phẩm chỉ báo. Gỡ app trên máy người khác từ xa là việc con cháu
     * phải làm cùng bố mẹ, không phải việc một nút bấm làm hộ.
     */
  };
}

module.exports = {
  phanTichCaiDat, phanTichQuyenNguyHiem, nguonCaiDat, laKhoChinhThuc, taoDanhSachTrang, chiTietChoNguoiThan,
  KHO_CHINH_THUC, TRINH_CAI_HE_THONG, CUA_SO_THIET_LAP_MS,
  QUYEN_NHAY_CAM, MA_TO_HOP_QUYEN, BUOC_GIAM_THIEU,
};
