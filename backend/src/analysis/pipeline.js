'use strict';

const { traMienLua, nghiNgoMienLua } = require('../detect/mien-lua-da-biet');
/**
 * §6.1 — THỨ TỰ PIPELINE, KHÔNG ĐƯỢC ĐẢO.
 * §4.3 — SÀN ĐẦU VÀO KHÔNG ĐỌC ĐƯỢC: unreadableInputFloor().
 * §HĐ  — hợp đồng backend ↔ frontend: toHopDong().
 *
 * §4.2: AI chỉ bật cờ. File này KHÔNG quyết định mức — decision-engine mới quyết.
 * §5.4: file này không import provider SDK.
 */

const { buildContext, laDoanDoiBiMat } = require('./context-builder');
const { directPrecheck } = require('./direct-precheck');
const { laTinNuocNgoai } = require('./tieng-nuoc-ngoai');
const { decide, THRESHOLD_HIGH } = require('./decision-engine');
const { hopMuc, giaiThichHop } = require('./hop-muc');
const { evaluateOverrides } = require('./critical-overrides');
const { locTheoEvidence, locTheoScopeChiTiet } = require('./evidence-validator');
const { phanTichUrl, trichUrlChiTiet } = require('./url-analyzer');
const { chiLaLinkHoacSo, chiCoLinkChinhThuc, linkNhaiDungMotMinh } = require('./link-la');
const { phanTichChuoiQr } = require('./vietqr-analyzer');
const { tinHieuTuPdf, MA_CHUA_KIEM_PDF } = require('./pdf-forensics');
const { phanTichLienHe } = require('./contact-indicator-analyzer');
const { laTinHieu, SIGNAL_IDS_CHO_AI } = require('./signal-registry');
const { coDinhCuocGoi } = require('./co-dinh-cuoc-goi');
const { doNeLoc, tinHieuNeLoc } = require('./ba-luong');
const { quetLanHai } = require('./quet-lan-hai');
const { nhanHopDong } = require('../risk-labels');
const { chonMuc } = require('../intervention-ladder');
const { tinHieuTuTraLoi } = require('../bo-hoi-nhanh');

const GIOI_HAN_VAN_BAN = 5000;      // §6.10
/**
 * Dưới ngưỡng này mà không tìm ra tín hiệu nào thì KHÔNG kết luận "không thấy
 * gì" — xem khối §4.3 ở cuối `analyze()`. Sáu chữ là chỗ "police told me bank
 * 50$" (5 chữ) rơi vào, còn một câu tin nhắn thật thường dài hơn nhiều.
 */
const NGUONG_TU_QUA_NGAN = 6;
const NGUONG_CHAP_NHAN_LLM = 0.72;  // §6.4 — 0.55–0.71 → unknown; < 0.55 → drop
const NGUONG_OCR = 0.5;

/**
 * §4.3 — NGƯỠNG GHI ÂM, đối xứng với NGUONG_OCR.
 *
 * ⚠️ ĐƠN VỊ: thang [0,1], KHÔNG PHẢI logprob. whisper.cpp trả `avg_logprob`
 * luôn ÂM (−0,1 đến −1,5); plugin Kotlin chuẩn hoá bằng `exp(avg_logprob)`
 * TRƯỚC KHI trả sang JS. exp(−0,69) ≈ 0,5. So thẳng logprob với 0.5 thì lượt
 * nào cũng ra "hỏng", và không ai nhận ra vì hỏng-quá-nhiều trông như thận trọng.
 *
 * ⚠️ Giá trị nhận vào là độ tin cậy THẤP NHẤT trong các đoạn, KHÔNG phải trung
 * bình. Whisper nghe được 90% mà nuốt đúng câu "chuyển sang tài khoản an toàn"
 * thì bản chép còn lại trông sạch sẽ, luật cứng không thấy gì, và màn hình hiện
 * "Chưa thấy dấu hiệu rủi ro". Trung bình cả bài che mất đúng ca nguy hiểm nhất.
 */
const NGUONG_GHI_AM = 0.5;

/** Mã lỗi plugin trả về → mã chuaKiem. Mã lạ rơi về khong_nghe_duoc_ghi_am. */
const MA_LOI_GHI_AM = Object.freeze({
  CHUA_TAI_MODEL: 'chua_tai_xong_model_nghe',
  KHONG_CO_TIENG_NOI: 'ghi_am_khong_co_tieng_noi',
  BI_CAT: 'chi_nghe_duoc_phan_dau',
  /**
   * §4.3 — MÁY PHIÊN ÂM ĐƯỢC NHƯNG KHÔNG CHẤM ĐIỂM.
   *
   * `SpeechRecognizer` của Android không bắt buộc trả `CONFIDENCE_SCORES`, và
   * bộ nghe trên máy thường bỏ trống. Lúc đó ta CÓ chữ nhưng KHÔNG có số đo.
   *
   * Đây là ca §4.3 tinh tế nhất của cả tính năng, và nó có hai cách sai:
   *  · coi như tốt (điểm 1.0)  → "đã kiểm, không thấy gì" trong khi chưa đo
   *  · coi như không nghe được → nói sai, vì rõ ràng đã giải mã ra chữ
   * Nên nó có mã RIÊNG, nói đúng thứ đã xảy ra: nghe được, chưa đo được độ tin.
   */
  KHONG_DO_DUOC_DO_TIN_CAY: 'ghi_am_khong_do_duoc_do_tin_cay',
});

/**
 * §4.3 — "KHÔNG KIỂM ĐƯỢC" ≠ "ĐÃ KIỂM, KHÔNG THẤY GÌ".
 *
 * Ảnh không đọc được vì AI chết, tên miền không phân giải được, bộ eval hỏng —
 * cả ba đều từng hiện ra "Chưa thấy dấu hiệu rủi ro". Sàn này chặn điều đó.
 *
 * ⚠️ THÊM NGUỒN ĐẦU VÀO MỚI NÀO (video, ghi âm, tệp khác) THÌ THÊM CA VÀO ĐÂY.
 */
/** Ba tín hiệu "bí mật" của CO-01 mở rộng — xem `laDoanDoiBiMat` trong context-builder. */
const TIN_HIEU_BI_MAT = new Set(['CRED_OTP_SHARE', 'CRED_PASSWORD_PIN', 'CRED_CARD_SECRET']);

function unreadableInputFloor(input = {}) {
  const daKiem = [];
  const chuaKiem = [];

  if (typeof input.vanBan === 'string' && input.vanBan.trim()) {
    if (input.vanBan.length > GIOI_HAN_VAN_BAN) chuaKiem.push('noi_dung_qua_dai');
    else daKiem.push('van_ban');
  }

  /**
   * ⚠️ `ocrFailed` TỰ NÓ ĐỦ ĐỂ KHAI — KHÔNG ĐÒI PHẢI CÓ `anh`.
   *
   * Lỗ hổng đo được 16/8/2026: điều kiện cũ là `if (input.anh)`, nên nhánh hỏng
   * chỉ chạy khi ảnh CÓ MẶT trong yêu cầu. Nhưng ca hỏng nặng nhất lại là ca
   * KHÔNG có ảnh nào để gửi: bác chia sẻ một ảnh chụp màn hình vào Khoan Đã,
   * lớp native không đọc nổi (quá lớn, hoặc quyền URI đã hết hạn), nên nó gửi
   * `ocrFailed: true` mà `anh` rỗng. Điều kiện cũ bỏ qua sạch, và màn hình nói
   * "Chưa thấy dấu hiệu rủi ro" về một tấm ảnh chưa ai đọc.
   *
   * `ocrFailed: true` CHÍNH LÀ lời khai "có một ảnh, và tôi không đọc được nó".
   * Đó là thứ §4.3 sinh ra để nói.
   */
  const ocrHong = input.ocrFailed === true
    || (typeof input.ocrConfidence === 'number' && input.ocrConfidence < NGUONG_OCR);

  if (input.anh || ocrHong) {
    if (ocrHong) chuaKiem.push('khong_doc_duoc_anh');
    else daKiem.push('anh_ocr');
  }

  /**
   * §4.3 — TỆP PDF (28/12/2026). `chuaKiem` của nó do `soiPdf()` lập sẵn: khoá, hỏng, quá lớn, chỉ có ảnh quét,
   * đọc được một phần, chữ ký số chưa kiểm. Có đối tượng `pdf` mà không đọc được thì PHẢI khai, không được im.
   */
  if (input.pdf) {
    if (input.pdf.docDuoc === true) daKiem.push('tep_pdf');
    const ma = (Array.isArray(input.pdf.chuaKiem) ? input.pdf.chuaKiem : []).filter((m) => MA_CHUA_KIEM_PDF.includes(m));
    chuaKiem.push(...(ma.length || input.pdf.docDuoc === true ? ma : ['pdf_hong']));
  }
  if (input.qrThieuTen === true) chuaKiem.push('qr_khong_ghi_ten_nguoi_nhan');

  /**
   * §4.3 — NGUỒN ĐẦU VÀO THỨ SÁU: GHI ÂM PHIÊN ÂM TRÊN MÁY.
   *
   * ⚠️ HAI ĐIỀU KIỆN ĐỘC LẬP, KHÔNG PHẢI if/else.
   * Ca thường gặp nhất của whisper là "nghe được phần lớn, hụt một đoạn". Lúc đó
   * CẢ HAI đều đúng: đã phiên âm được (daKiem), VÀ có đoạn không nghe được
   * (chuaKiem). Nhị phân hoá nó là nói sai ở một trong hai đầu — khai thiếu thì
   * Phiếu giấu công đã làm, khai thừa thì Phiếu giấu chỗ mù.
   *
   * ⚠️ `ghiAmConfidence` không phải số / ngoài [0,1] ⇒ HỎNG, không phải ⇒ tốt.
   * Đây là §4.3 ở dạng ngắn nhất: thiếu số đo KHÁC đo rồi thấy tốt.
   */
  if (input.ghiAm) {
    const coChu = typeof input.vanBan === 'string' && input.vanBan.trim().length > 0;
    const doTinCay = input.ghiAmConfidence;
    const tinCayDuoc = typeof doTinCay === 'number' && Number.isFinite(doTinCay)
      && doTinCay >= NGUONG_GHI_AM && doTinCay <= 1;
    /**
     * ⚠️ HAI CÁCH KHAI "MÁY KHÔNG CHẤM ĐIỂM", NHẬN CẢ HAI.
     *
     * Lớp native trả `doTinCayThapNhat = -1` làm giá trị canh, còn tầng gọi có
     * thể khai thẳng bằng mã `KHONG_DO_DUOC_DO_TIN_CAY`. Hai nửa được dựng song
     * song và mỗi bên chọn một lối; nhận cả hai thì không bên nào phải nhớ dịch
     * cho bên kia.
     *
     * Điều KHÔNG được làm là để `-1` rơi vào nhánh "dưới ngưỡng" — nó sẽ nói
     * "ghi âm không giải mã được" trong khi máy đã giải mã ra chữ.
     */
    /**
     * ⚠️ MÃ CỤ THỂ THẮNG. ĐO ĐƯỢC 16/8/2026 KHI NÓ KHÔNG THẮNG.
     *
     * Lớp native báo hỏng thì CŨNG gửi `doTinCayThapNhat = -1` — hỏng thì lấy
     * đâu ra số đo. Nếu để `doTinCay === -1` quyết trước thì mọi mã cụ thể đều
     * bị nuốt: "máy chưa có bộ nghe" và "không có tiếng nói" đều ra
     * `ghi_am_khong_do_duoc_do_tin_cay` — một câu KHẲNG ĐỊNH đã giải mã ra chữ,
     * trong khi máy không nghe được gì cả.
     *
     * Đo qua HTTP trước khi vá:
     *   CHUA_TAI_MODEL     → ghi_am_khong_do_duoc_do_tin_cay   ✖ sai
     *   KHONG_CO_TIENG_NOI → ghi_am_khong_do_duoc_do_tin_cay   ✖ sai
     *
     * Đây là §4.3 sai ngay bên trong chỗ xử lý §4.3, và nó sai theo hướng NÓI
     * QUÁ những gì máy làm được — hướng nguy hiểm hơn.
     *
     * "Thiếu số đo" chỉ được kết luận khi KHÔNG có mã cụ thể nào.
     */
    const maCuThe = MA_LOI_GHI_AM[input.ghiAmMaLoi];

    /**
     * ⚠️ HAI KHÁI NIỆM KHÁC NHAU, ĐỪNG GỘP:
     *  · `maCuThe`     — BÁO CÁI GÌ. Mã plugin gửi lên, luôn thắng.
     *  · `khongDoDuoc` — CÓ ĐANG THIẾU SỐ ĐO KHÔNG. Dùng để chọn mã khi không có
     *                    mã cụ thể, VÀ để chặn câu thừa "không giải mã được".
     *
     * Gộp làm một thì hoặc mã cụ thể bị nuốt (lỗi vừa vá), hoặc câu thừa quay
     * lại. Cả hai đều là nói sai về việc máy đã làm được gì.
     */
    const khongDoDuoc = input.ghiAmMaLoi === 'KHONG_DO_DUOC_DO_TIN_CAY'
      || (!maCuThe && doTinCay === -1);
    const maLoi = maCuThe
      || (khongDoDuoc ? MA_LOI_GHI_AM.KHONG_DO_DUOC_DO_TIN_CAY : undefined);

    if (coChu && input.ghiAmFailed !== true) daKiem.push('ghi_am');

    if (input.ghiAmFailed === true || !coChu) {
      chuaKiem.push(maLoi || 'khong_nghe_duoc_ghi_am');
    } else {
      if (maLoi) chuaKiem.push(maLoi);
      /**
       * ⚠️ `KHONG_DO_DUOC_DO_TIN_CAY` ĐÃ nói đúng chuyện thiếu số đo rồi. Thêm
       * `khong_nghe_duoc_ghi_am` vào nữa là nói sai — máy đã giải mã ra chữ.
       * Mọi mã lỗi KHÁC thì vẫn cộng dồn: bị cắt mà đoạn còn lại cũng mờ là
       * HAI chuyện, và giấu một trong hai là giấu chỗ mù.
       */
      if (!tinCayDuoc && !khongDoDuoc) chuaKiem.push('khong_nghe_duoc_ghi_am');
    }
  }

  /**
   * §15.4.1 — NGUỒN ĐẦU VÀO THỨ TƯ: đọc thông báo tin nhắn (native Android).
   *
   * §4.3 gọi tên đích danh: "THÊM NGUỒN ĐẦU VÀO MỚI NÀO THÌ THÊM CA VÀO ĐÂY."
   * Ba trong bốn chỗ hỏng của nguồn này là "KHÔNG ĐỌC ĐƯỢC", và không đọc được
   * KHÁC đọc rồi không thấy gì. Im lặng ở đây là đúng con bug đã xuất hiện ba
   * lần trong cùng một ngày.
   */
  if (input.thongBao) {
    if (input.thongBaoBiCat === true) chuaKiem.push('chi_doc_duoc_mot_phan_tin');
    else if (input.thongBaoKhongCoNoiDung === true) chuaKiem.push('thong_bao_khong_co_noi_dung');
    else if (input.thongBaoDaBiXoa === true) chuaKiem.push('thong_bao_da_bi_xoa');
    else daKiem.push('thong_bao_tin_nhan');
  }

  /**
   * NGUỒN ĐẦU VÀO THỨ NĂM: TRẠNG THÁI MÁY (chỉ bản APK).
   *
   * §4.3 gọi tên đích danh: "THÊM NGUỒN ĐẦU VÀO MỚI NÀO THÌ THÊM CA VÀO ĐÂY."
   *
   * ⚠️ BA CA, KHÔNG PHẢI HAI:
   *   · không gửi trường này  ⇒ bản web, KHÔNG khai gì cả (không phải "đã xem")
   *   · gửi kèm `docDuoc:false` ⇒ có APK nhưng không xem được ⇒ `chuaKiem`
   *   · gửi kèm `docDuoc:true`  ⇒ đã xem thật ⇒ `daKiem`
   *
   * Gộp ca một và ca ba là lỗi §4.3 kinh điển: bản web không có cách nào nhìn
   * vào trong máy, mà lại khai "đã kiểm trạng thái máy" thì Phiếu tin cậy nói
   * sai về đúng thứ nó sinh ra để nói thật.
   */
  if (input.trangThaiMay && typeof input.trangThaiMay === 'object') {
    if (input.trangThaiMay.docDuoc === true) daKiem.push('trang_thai_may');
    else chuaKiem.push('chua_xem_duoc_trang_thai_may');
  }

  if (Array.isArray(input.urlUnresolved) && input.urlUnresolved.length > 0) {
    chuaKiem.push('khong_mo_duoc_link');
  } else if (Array.isArray(input.url) && input.url.length > 0) {
    daKiem.push('url');
  }

  /**
   * §15.9.1 — bộ hỏi nhanh LÀ một nguồn đã kiểm được: bác đã trả lời.
   * ⚠️ Nhưng nó KHÔNG PHẢI `nghe_cuoc_goi`. Khoan Đã vẫn không nghe được cuộc
   * gọi, và `chuaKiem` vẫn mang `chua_nghe_duoc_cuoc_goi` — không có ngoại lệ,
   * kể cả khi bác trả lời hết bảng hỏi (§15.8).
   */
  if (input.traLoiBoHoiNhanh && Object.keys(input.traLoiBoHoiNhanh).length > 0) {
    daKiem.push('bo_hoi_nhanh');
  }

  /**
   * §16.3 — NGUỒN ĐẦU VÀO THỨ NĂM: XÁC MINH BẰNG CHỮ KÝ CỦA NGƯỜI THÂN.
   *
   * §4.3 gọi tên đích danh: "THÊM NGUỒN ĐẦU VÀO MỚI NÀO THÌ THÊM CA VÀO ĐÂY."
   *
   * ⚠️ BA TRẠNG THÁI, KHÔNG PHẢI HAI. Chỗ này chính là §4.3 ở dạng thuần khiết
   * nhất mà dự án gặp tới giờ:
   *   DA_XAC_NHAN            → đã kiểm, có trả lời
   *   DA_TU_CHOI             → đã kiểm, có trả lời (và là trả lời XẤU)
   *   HET_HAN_KHONG_TRA_LOI  → CHƯA KIỂM ĐƯỢC. Không phải "không sao", cũng
   *                            không phải "đã từ chối".
   *
   * ⚠️ ĐỪNG NHẦM VỚI §9.4 "im lặng = gửi". §9.4 nói: người thân không phản đối
   * trong X phút thì CỨ GỬI cảnh báo — im lặng ngả về phía AN TOÀN HƠN. Ở đây
   * ngược lại: im lặng ngả về phía CHƯA BIẾT. Cùng chữ "im lặng", ngược hướng.
   * Hợp nhất hai cơ chế này là tạo ra đúng con bug §4.3 mô tả.
   */
  if (input.xacMinhNguoiThan === 'HET_HAN_KHONG_TRA_LOI') {
    chuaKiem.push('chua_lien_lac_duoc_nguoi_than');
  } else if (input.xacMinhNguoiThan === 'DA_XAC_NHAN'
    || input.xacMinhNguoiThan === 'DA_TU_CHOI') {
    daKiem.push('nguoi_than_xac_nhan');
  }

  /**
   * VERIFIED REQUEST — CHIỀU KIỂM. Tra xem có yêu cầu đã ký tương ứng không.
   *
   * ⚠️ "KHÔNG TÌM THẤY" LÀ TRẠNG THÁI **BÌNH THƯỜNG**, KHÔNG PHẢI TÍN HIỆU.
   * Hầu như không ai dùng tính năng này, nên nó bật cả với yêu cầu THẬT — con
   * gái nhắn xin tiền thật cũng chẳng có chữ ký nào.
   *
   * Nên nó nằm ở `chuaKiem` chứ KHÔNG BAO GIỜ ở `maLyDo`, và KHÔNG có sàn nào
   * gắn với nó. Đây là chỗ khác hẳn `chua_lien_lac_duoc_nguoi_than` ngay trên:
   * ở đó người dùng ĐÃ CHỦ ĐỘNG HỎI mà không ai đáp — im lặng có nghĩa; ở đây
   * chưa ai hỏi ai cả, im lặng là mặc định của thế giới.
   */
  if (input.chuaThayYeuCauDaXacThuc === true) {
    chuaKiem.push('chua_thay_yeu_cau_da_xac_thuc');
  }

  if (input.aiError) chuaKiem.push('ai_khong_phan_hoi');

  return { daKiem, chuaKiem };
}

/**
 * §6.4 — chỉ nhận `present` khi confidence ≥ 0.72 VÀ evidence hợp lệ.
 * Lược đồ CẤM `riskScore` / `riskLabel` / `critical` / `interventionLevel` / `safe`
 * — ở đây chúng bị BỎ QUA hoàn toàn, model không có đường nào tự quyết mức.
 */
function nhanTinHieuLLM(llmSignals = []) {
  const ra = [];
  for (const s of llmSignals) {
    if (!s || !laTinHieu(s.id)) continue;
    if (!Array.isArray(s.evidence) || s.evidence.length === 0) continue;
    const c = typeof s.confidence === 'number' ? s.confidence : 0;
    if (c < 0.55) continue;                              // drop
    const state = (s.state === 'present' && c >= NGUONG_CHAP_NHAN_LLM)
      ? 'present' : 'unknown';                           // 0.55–0.71 → unknown
    ra.push({
      id: s.id,
      state,
      source: 'llm',
      confidence: c,
      evidence: s.evidence.slice(0, 3),
    });
  }
  return ra;
}

/** Tín hiệu của mô hình nhỏ trên máy (`local-neural-extractor.js`). Ngưỡng từng nút đã so ở đó, ở đây chỉ kiểm hình dạng. */
const nhanTinHieuCucBo = (ds) => ds
  .filter((s) => s && s.state === 'present' && SIGNAL_IDS_CHO_AI.includes(s.id) && Array.isArray(s.evidence) && s.evidence.length > 0)
  .map((s) => ({ id: s.id, state: 'present', source: 'local_onnx', confidence: s.confidence, evidence: s.evidence.slice(0, 3) }));

/** §6.1 bước 8 — merge theo ID, direct thắng, provenance giữ nguyên. */
function ghepTinHieu(direct, llm) {
  const theoId = new Map();
  for (const s of llm) theoId.set(s.id, s);
  for (const s of direct) theoId.set(s.id, s);   // direct ghi đè: confidence 1.0
  return [...theoId.values()];
}

/** Bảng TĨNH: tín hiệu danh tính → họ kịch bản, để tra mẫu "Nói gì với bố mẹ". */
const HO_KICH_BAN = [
  ['ID_AUTHORITY_IMPERSONATION', 'gia_danh_cong_an'],
  ['ID_FORGED_LEGAL_DOC', 'gia_danh_cong_an'],
  ['ID_TAX_BENEFIT_IMPERSONATION', 'gia_danh_co_quan_thue'],
  ['ID_BANK_IMPERSONATION', 'gia_danh_ngan_hang'],
  ['ID_TECH_SUPPORT_IMPERSONATION', 'gia_danh_ho_tro_ky_thuat'],
  ['ID_RECOVERY_SUPPORT_IMPERSONATION', 'gia_danh_ho_tro_lay_lai_tien'],
  ['ID_FAMILY_IMPERSONATION', 'gia_danh_nguoi_than'],
  ['ID_FAMILY_EMERGENCY_THIRD_PARTY', 'bao_tin_nguoi_than_gap_nan'],
  ['ID_CONTACT_ACCOUNT_TAKEOVER', 'tai_khoan_nguoi_than_bi_chiem'],
  ['ID_DELIVERY_IMPERSONATION', 'gia_danh_giao_hang'],
  ['ID_UTILITY_IMPERSONATION', 'gia_danh_dich_vu_thiet_yeu'],
  ['ID_EMPLOYER_JOB_IMPERSONATION', 'gia_danh_tuyen_dung'],
  ['FIN_RECOVERY_FEE', 'lua_lay_lai_tien'],
  ['DEV_REMOTE_CONTROL_APP', 'chiem_quyen_thiet_bi'],
  ['DEV_NFC_CARD_TAP', 'chiem_quyen_thiet_bi'],
  ['DEV_INSTALL_APK_UNKNOWN', 'chiem_quyen_thiet_bi'],
  ['DEV_SCREEN_SHARE_BANKING', 'chiem_quyen_thiet_bi'],
  ['OFF_INVESTMENT_GUARANTEE', 'du_dau_tu_loi_nhuan_cao'],
  ['OFF_ROMANCE_EMERGENCY', 'lua_tinh_cam'],
];

/**
 * HỌ THEO THỦ ĐOẠN — thêm 23/12/2026 (rule 1.8.0, người dùng duyệt).
 *
 * Bảng trên hỏi "họ XƯNG LÀ AI", nên tin không xưng danh ai ("cọc 2 triệu giữ chỗ",
 * "chuyển nhầm rồi", "tao có clip của mày") ra cảnh báo đỏ mà không gọi được tên chiêu:
 * 743/2.095 tin CAO trong các bộ eval có `hoKichBan: null`. Bảng này hỏi "họ LÀM GÌ".
 *
 * ⚠️ ĐỨNG SAU bảng trên: tin nào trước đây đã có họ thì giữ nguyên họ đó.
 * ⚠️ CHỈ GẮN KHI NHÃN ĐÃ LÀ NGHI_NGO/CAO. "Tặng quà khai trương" ra "chưa thấy dấu
 *    hiệu" mà mang tên một thủ đoạn là tự dựng cảnh báo bộ luật không hề đưa ra (§4.6).
 * ⚠️ CHỈ ĐỂ GỌI TÊN: không đổi điểm, nhãn hay `canThiep` (§4.2).
 * Thứ tự: hẹp → rộng. "Đòi phí trước" gần như có mặt khắp nơi nên đứng gần cuối.
 */
const HO_THEO_THU_DOAN = [
  ['MAN_EXTORTION_MEDIA_THREAT', 'tong_tien_hinh_anh'],
  ['FIN_MISTAKEN_TRANSFER_REDIRECT', 'gia_vo_chuyen_nham'],
  ['DEV_SIM_SWAP_ESIM', 'chiem_sim'],
  ['DEV_CALL_FORWARD', 'chiem_sim'],
  ['OFF_TASK_PREPAY', 'gia_danh_tuyen_dung'],
  ['FIN_ACCOUNT_OPENING_FOR_OTHERS', 'thue_muon_tai_khoan'],
  ['OFF_PRIZE_GIFT', 'trung_thuong_nhan_qua'],
  ['CRED_OTP_SHARE', 'xin_ma_mat_khau'],
  ['CRED_PASSWORD_PIN', 'xin_ma_mat_khau'],
  ['CRED_CARD_SECRET', 'xin_ma_mat_khau'],
  ['CRED_BANK_LOGIN', 'xin_ma_mat_khau'],
  ['FIN_SAFE_ACCOUNT', 'tai_khoan_tam_giu_gia'],
  ['FIN_GIFT_CARD_PAYMENT', 'bat_mua_the_cao'],
  ['FIN_PROXY_PURCHASE', 'dat_hang_mua_ho'],
  ['OFF_SPIRITUAL_FEE', 'doi_tien_cung_giai_han'],
  ['OFF_ADVANCE_FEE', 'doi_tien_truoc'],
  ['WEB_BRAND_DOMAIN_MISMATCH', 'duong_dan_mao_ten'],
  ['WEB_BITB_OR_OAUTH_SPOOF', 'duong_dan_mao_ten'],
  ['MAN_HEALTH_MIRACLE_CLAIM', 'quang_cao_chua_benh'],
  // Tin mồi (2.0.0): đứng cuối, chỉ gọi tên khi không có thủ đoạn nào rõ hơn.
  ['FIN_UNORDERED_PARCEL', 'hang_khong_dat'],
  ['FIN_RECEIPT_SCREENSHOT', 'bien_lai_gia'],
  ['FIN_CHARITY_PLEA', 'keu_goi_tu_thien'],
  ['MAN_TOO_GOOD_OFFER', 'chao_moi_qua_tot'],
  ['MAN_COLD_APPROACH', 'nguoi_la_lam_quen'],
  ['WEB_LINK_LURE', 'dan_vao_link_la'],
  // Mã 3.5.0: dùng lại họ đã có, đứng sau cùng để tin trước đây đã có họ thì giữ nguyên họ đó.
  // Các mã còn lại (nợ bêu xấu, cán bộ làm từ xa, huỷ dịch vụ, bạn mượn tiền, dặn đừng hỏi) chưa có họ khớp nên để null.
  ['CRED_WALLET_SEED', 'xin_ma_mat_khau'],
  ['FIN_PAY_TO_WITHDRAW', 'doi_tien_truoc'],
  ['FIN_DEPOSIT_UNSEEN', 'doi_tien_truoc'],
  ['MAN_SPIRITUAL_PRESSURE', 'doi_tien_cung_giai_han'],
  ['FIN_PYRAMID_RECRUIT', 'chao_moi_qua_tot'],
  ['WEB_GAMBLING_LURE', 'chao_moi_qua_tot'],
  ['WEB_OBFUSCATED_TEXT', 'dan_vao_link_la'],
];

/** @param {string} [riskLabel] thiếu ⇒ chỉ tra bảng theo danh tính, như trước 1.8.0 */
function chonHoKichBan(ids, riskLabel) {
  const tap = new Set(ids);
  for (const [id, ho] of HO_KICH_BAN) if (tap.has(id)) return ho;
  if (riskLabel === 'HIGH' || riskLabel === 'SUSPICIOUS') {
    for (const [id, ho] of HO_THEO_THU_DOAN) if (tap.has(id)) return ho;
  }
  return null;
}

/**
 * §HĐ luật 4 — canThiep quyết định MÀN HÌNH, nhan quyết định NHÃN.
 * Không suy cái này từ cái kia.
 *
 * §6.2 — PROTECTED_CRITICAL CHỈ đến từ critical override, không bao giờ từ điểm số.
 */
const chonCanThiep = chonMuc;   // một nguồn sự thật duy nhất: intervention-ladder

/**
 * ⚠️⚠️ HAI LÁ CỜ DUY NHẤT TRONG TOÀN BỘ ĐƯỜNG PHÂN TÍCH CÓ THỂ *HẠ* MỨC.
 *
 * `verifiedChannel` tắt `MAN_KEEP_CALL_ACTIVE`; `verifiedRelationship` tắt
 * `ID_FAMILY_IMPERSONATION` và `ID_CONTACT_ACCOUNT_TAKEOVER`.
 *
 * TRƯỚC 15/8/2026 CHÚNG ĐỌC TỪ `input` — tức từ THÂN YÊU CẦU HTTP. Mà
 * `/api/analyze` nằm trong `KHONG_CAN_DANG_NHAP` (src/auth.js): không có danh
 * tính nào để biện minh cho lá cờ, ai gọi API cũng khai được. Một kẻ lừa đảo
 * bảo bác "bấm ô đã xác minh đi cho nhanh" là được giảm mức miễn phí.
 *
 * §12: "Bất kỳ cụm nào hạ mức vô điều kiện đều là một câu thần chú tặng cho kẻ
 * lừa đảo." Lá cờ tự khai cũng là một câu thần chú, chỉ khác là viết bằng JSON.
 *
 * NAY CHÚNG NẰM Ở THAM SỐ THỨ HAI. `input` là dữ liệu người dùng và có thể đến
 * thẳng từ `req.body`; `nguCanhTinCay` thì KHÔNG BAO GIỜ được dựng từ `req.body`.
 * Tách làm hai tham số biến điều đó thành chuyện CẤU TRÚC chứ không phải kỷ luật
 * — không ai vô tình trải `...req.body` vào tham số thứ hai được.
 *
 * ⚠️ ĐÂY LÀ CHỖ KHOAN PROOF NỐI VÀO. Khi có chữ ký passkey đã xác minh, tầng
 * route đọc bản ghi chữ ký từ KHO CỦA MÁY CHỦ rồi dựng đối tượng này. Không
 * bao giờ đọc từ thân yêu cầu, kể cả khi đã đăng nhập — người đăng nhập vẫn có
 * thể là kẻ lừa đảo đang ngồi cạnh bác.
 *
 * Xoá tính năng suppress KHÔNG phải cách vá. Nó đúng khi có bằng chứng thật.
 * @param {object} nguCanhTinCay  CHỈ do máy chủ dựng. Không từ req.body.
 */
function docNguCanhTinCay(nguCanhTinCay) {
  const n = nguCanhTinCay && typeof nguCanhTinCay === 'object' ? nguCanhTinCay : {};
  return {
    verifiedChannel: n.verifiedChannel === true,
    verifiedRelationship: n.verifiedRelationship === true,
  };
}

function analyze(input = {}, nguCanhTinCay = {}) {
  const quaDai = typeof input.vanBan === 'string' && input.vanBan.length > GIOI_HAN_VAN_BAN;
  const vanBanGoc = quaDai ? '' : (input.vanBan || '');

  /*
   * ═════ CHỮ ĐỌC ĐƯỢC TỪ ẢNH CŨNG LÀ VĂN BẢN CỦA BÁC ═════
   *
   * Đo 20/8/2026: cùng nội dung giả danh công an, dạng chữ ra NGUY HIỂM CAO
   * còn dạng ảnh ra CHƯA THẤY. Ảnh đi một đường riêng, hoàn toàn phụ thuộc
   * vào AI, và tầng luật không hề được nhìn nội dung đó.
   *
   * §4.2 nói AI CHỈ BẬT CỜ còn `decision-engine.js` mới quyết — nhưng ở
   * đường ảnh thì bộ luật không có gì để đọc, nên nó vắng mặt hẳn. Nối bản
   * chép vào đây là trả bộ luật về đúng chỗ của nó.
   *
   * ⚠️ NỐI THÊM, KHÔNG THAY THẾ. Bác có thể vừa dán chữ vừa gửi ảnh; bỏ
   * mất một trong hai là bỏ đúng nửa đang mang tín hiệu.
   *
   * ⚠️ CHỈ LÀM TĂNG CẢNH GIÁC (§4.2). Thêm chữ chỉ có thể thêm tín hiệu.
   * Nếu một ngày nào đó có luật HẠ mức theo nội dung, thì phải xem lại đây
   * — vì lúc đó kẻ lừa chỉ cần viết câu thần chú đó vào ảnh (§12).
   */
  const chuTrongAnh = typeof input.ocrText === 'string'
    ? input.ocrText.slice(0, GIOI_HAN_VAN_BAN).trim() : '';
  // Chữ trong tệp PDF đi đúng đường của chữ trong ảnh (28/12/2026). `input.pdf` là kết quả của `soiPdf()`, không phải tệp.
  const chuTrongPdf = input.pdf?.docDuoc === true && typeof input.pdf.chu === 'string' ? input.pdf.chu.slice(0, GIOI_HAN_VAN_BAN) : '';
  const linkTrongPdf = Array.isArray(input.pdf?.lienKet) ? input.pdf.lienKet.filter((u) => typeof u === 'string').slice(0, 20) : [];
  const vanBan = [vanBanGoc, chuTrongAnh, chuTrongPdf].filter(Boolean).join(String.fromCharCode(10));
  const qrChuoi = typeof input.qrChuoi === 'string'
    ? input.qrChuoi.slice(0, 6000).trim() : '';
  const urlMoRong = Array.isArray(input.urlMoRong)
    ? input.urlMoRong.filter((u) => typeof u === 'string' && u.trim()).slice(0, 5)
    : [];
  const nguonWeb = [vanBan, qrChuoi, ...linkTrongPdf, ...urlMoRong].filter(Boolean).join(String.fromCharCode(10));

  // §6.1 bước 3 — có URL hoặc chuỗi QR thì phân tích DETERMINISTIC. KHÔNG tự mở link.
  const { docDuoc: urlList, khongDocDuoc: urlHong } = trichUrlChiTiet(nguonWeb);
  const qrPhanTich = phanTichChuoiQr([vanBan, qrChuoi].filter(Boolean).join(String.fromCharCode(10)), { qrChuoi, vanBanNgoai: vanBan });
  const urlUnresolvedHop = [
    ...(Array.isArray(input.urlUnresolved) ? input.urlUnresolved : []),
    ...urlHong,
    ...(qrPhanTich.qrKhongToanVen ? ['vietqr_crc_khong_hop_le'] : []),
  ];
  const san = unreadableInputFloor({ ...input, url: urlList, urlUnresolved: urlUnresolvedHop, qrThieuTen: qrPhanTich.thieuTenNguoiNhan === true });

  const ctx = buildContext(vanBan, { sourceId: 'van_ban' });
  const direct = directPrecheck(ctx, docNguCanhTinCay(nguCanhTinCay));
  const web = [...phanTichUrl(nguonWeb), ...qrPhanTich.signals, ...phanTichLienHe(vanBan), ...tinHieuTuPdf(input.pdf)];
  /*
   * DÁN RIÊNG MỘT LINK NHÁI — 23/12/2026. "https://vietcornbank.com" bật đúng WEB_BRAND_DOMAIN_MISMATCH
   * nhưng chỉ 16 điểm, nên bác dán link để hỏi lại nhận "Chưa thấy dấu hiệu". Cả tin chỉ có cái link thì
   * cái link chính là câu hỏi: thêm WEB_LINK_LURE, đủ tới Nghi ngờ (trần nhóm web 20, không tới Cao).
   */
  /*
   * TRANG WEB ĐÃ ĐƯỢC MÁY CÁCH LY MỞ HỘ (29/12/2026, backend/src/soi-link). `trangWeb` là sự thật đọc từ mã nguồn trang, chỉ
   * route /api/soi-link truyền vào. Dùng lại hai mã đã có, không thêm mã mới.
   */
  const trangWeb = input.trangWeb && typeof input.trangWeb === 'object' ? input.trangWeb : null;
  const trangThu = trangWeb?.oNhap || [];
  const tinTrang = (id, quote) => ({ id, state: 'present', source: 'deterministic', confidence: 1, evidence: [{ quote, start: 0, end: quote.length, sourceId: 'trang_web' }] });
  if (trangWeb?.xung && trangThu.length > 0 && !web.some((s) => s.id === 'WEB_BRAND_DOMAIN_MISMATCH')) web.push(tinTrang('WEB_BRAND_DOMAIN_MISMATCH', trangWeb.xung.ten));
  if (trangWeb?.tepCai?.length > 0 && !web.some((s) => s.id === 'WEB_NONOFFICIAL_APP_SOURCE')) web.push(tinTrang('WEB_NONOFFICIAL_APP_SOURCE', trangWeb.tepCai[0]));
  const chiLink = chiLaLinkHoacSo(vanBan);
  if (chiLink && !web.some((s) => s.id === 'WEB_LINK_LURE')) {
    const nhai = linkNhaiDungMotMinh(web);
    if (nhai) web.push({ ...nhai, id: 'WEB_LINK_LURE' });
  }

  /**
   * ⚠️ "AI ĐÃ ĐỌC, KHÔNG THẤY GÌ" ≠ "AI KHÔNG CHẠY" — §4.3, LẦN THỨ NĂM.
   *
   * Trước đây điều kiện có thêm `input.llmSignals.length > 0`. Hệ quả: một tin
   * nhắn LÀNH, nơi AI chạy đúng và trả về không tín hiệu nào, ra `aiDaChay:
   * false` — và §HĐ buộc frontend hiện "Lượt này không có AI đọc nội dung".
   *
   * Đo được 16/8/2026 qua HTTP: "Chào bác, mai cháu qua chơi ăn cơm nhé."
   * → 4,8 giây gọi AI thật, 0 tín hiệu, `aiDaChay:false`. App nói dối về chính
   * việc nó vừa làm.
   *
   * Trớ trêu: `aiDaChay` là trường §HĐ sinh ra ĐÚNG ĐỂ phân biệt hai chuyện đó,
   * và nó lại tự nhầm. Danh sách rỗng là một KẾT QUẢ, không phải một sự vắng mặt.
   *
   * Nay chỉ hỏi: tầng AI có chạy xong mà không lỗi không? `aiError` đã phân biệt
   * mọi ca không chạy được (chưa cấu hình khoá, timeout, mạng, khoá hết hạn).
   */
  const aiLonDaChay = Array.isArray(input.llmSignals) && !input.aiError;
  const aiNhoDaChay = Array.isArray(input.neuralSignals);
  const aiDaChay = aiLonDaChay || aiNhoDaChay;
  // §6.1 bước 7 — validate evidence TRƯỚC khi merge. Trích bịa thì loại tín hiệu.
  // Hai hàng rào, cùng thứ tự §6.1 bước 7: evidence phải có thật, RỒI scope/
  // speech act phải cho phép. Bỏ hàng rào thứ hai là để AI đi vòng qua Phụ lục C.
  // Mô hình nhỏ đứng trước để tín hiệu cùng mã của AI lớn ghi đè nó; hai bên chỉ CỘNG thêm cờ, không bên nào gỡ cờ của bên kia.
  const nhanAi = [...(aiNhoDaChay ? nhanTinHieuCucBo(input.neuralSignals) : []), ...(aiLonDaChay ? nhanTinHieuLLM(input.llmSignals).filter((s) => s.state === 'present' || !aiNhoDaChay) : [])];
  const sauEvidence = locTheoEvidence(nhanAi, ctx);
  const scope = locTheoScopeChiTiet(sauEvidence, ctx);
  /**
   * HÀNG RÀO THỨ BA — bằng chứng phải mang dấu hiệu của CHÍNH tín hiệu đó.
   *
   * Hai hàng rào trên hỏi "câu trích có thật không" và "nó nằm ở đoạn hành động
   * không". Không cái nào hỏi "câu trích này có liên quan gì tới nhãn được gán
   * không" — và mô hình nhỏ chạy tại chỗ khai thác đúng khe đó: lấy một câu có
   * thật rồi dán sai nhãn lên.
   *
   * Đo 18/8/2026, qwen2.5vl:7b, 5 tin nhắn LÀNH: 3 tin bị báo động vì những
   * tín hiệu không hề có trong nội dung (phí lấy lại tiền, chuyển tiền mã hoá,
   * người thân gặp nạn). Chi tiết ở `evidence-validator.js`.
   */
  /**
   * ⚠️ LẤY PACK THEO NGÔN NGỮ CỦA CHÍNH VĂN BẢN, đúng như direct-precheck làm.
   * Truyền nhầm `undefined` vào đây thì hàng rào im lặng không chặn gì — nó vẫn
   * chạy, vẫn trả về, và mọi test vẫn xanh. Loại hỏng tệ nhất.
   */
  /*
   * ══════ §4.2 · §12 — KHÔNG LỌC TÍN HIỆU AI QUA DANH SÁCH TỪ KHOÁ ══════
   *
   * Ở đây từng có `locTheoDauHieu(scope.giu, …)`: tín hiệu do model trích bị
   * VỨT nếu câu trích dẫn không chứa một cue có sẵn trong locale pack.
   *
   * ĐO 2/9/2026 — cùng dataset 497 mẫu, cùng đệm AI, chỉ khác dòng này:
   *          recall vi   recall en   recall trộn   FP báo đỏ vi
   *   có lọc     32,9%       36,4%        28,6%          4,6%
   *   bỏ lọc     75,3%       87,9%        94,3%          6,5%
   *   66 tin CAO bị chấm "Chưa thấy dấu hiệu rủi ro" — so với 8.
   *
   * VÌ SAO PHẢI BỎ, KHÔNG PHẢI "NỚI RỘNG CUE":
   * Cổng này ép cả tầng AI về đúng năng lực của một danh sách từ khoá cố định.
   * Kẻ lừa đảo chỉ cần diễn đạt khác cue là tín hiệu biến mất — tức nó là một
   * ĐƯỜNG HẠ MỨC VÔ ĐIỀU KIỆN, đúng thứ §12 gọi là "câu thần chú tặng cho kẻ
   * lừa đảo", chỉ khác là áp cho toàn bộ tầng AI thay vì một cụm từ. Và §4.2
   * nói mọi thứ thêm vào chỉ được LÀM TĂNG cảnh giác — cổng này chỉ giảm.
   *
   * CHỐNG TRÍCH DẪN BỊA VẪN CÒN: `locTheoEvidence` (trích dẫn phải khớp văn bản
   * gốc) và `locTheoScopeChiTiet` (speech act / phạm vi) chạy NGAY TRÊN dòng
   * này và không bị đụng tới. Bỏ cổng cue KHÔNG mở đường cho tín hiệu bịa.
   *
   * `locTheoDauHieu` vẫn được export cho công cụ chẩn đoán — chỉ không còn nằm
   * trên đường quyết định. Hàng rào: test/khong-loc-tin-hieu-ai-qua-tu-khoa.test.js
   */
  const llm = scope.giu;

  /**
   * §15.8 · §6.10 — tín hiệu từ BỘ HỎI NHANH.
   * `source=user_confirmed`, `confidence=1.0`. Chúng BỔ SUNG, không xoá direct
   * signal đã có, và đi qua ĐÚNG bộ luật như mọi tín hiệu khác.
   * Đường này chạy OFFLINE, thuần luật — không chạm tới tầng AI.
   */
  const boHoiNhanh = input.traLoiBoHoiNhanh
    ? tinHieuTuTraLoi(input.traLoiBoHoiNhanh) : [];

  /**
   * §16.3 — NGƯỜI ĐƯỢC NÊU TÊN ĐÃ KÝ **TỪ CHỐI**.
   *
   * "Tôi không gửi yêu cầu này" từ chính tài khoản bị mượn danh là bằng chứng
   * mạnh nhất có thể có cho `ID_FAMILY_IMPERSONATION` — một tín hiệu ĐÃ CÓ
   * trong Phụ lục A. §12 cấm thêm tín hiệu mới, và ở đây không cần thêm.
   *
   * ⚠️ CHỈ CÓ NHÁNH LÀM TĂNG. Không có nhánh nào ở đây làm giảm: "đã xác nhận"
   * đi đường khác hẳn (tham số `nguCanhTinCay`, và chỉ TẮT được vài tín hiệu
   * chứ không trừ điểm). §4.2.
   *
   * `source='signed_denial'` — cùng hạng với `user_confirmed` của bộ hỏi nhanh:
   * con người đã trả lời, không phải model đoán.
   */
  const kyTuChoi = input.xacMinhNguoiThan === 'DA_TU_CHOI' ? [{
    id: 'ID_FAMILY_IMPERSONATION',
    state: 'present',
    source: 'signed_denial',
    confidence: 1.0,
    evidence: [{
      quote: 'DA_TU_CHOI', start: 0, end: 11, sourceId: 'khoan_proof',
    }],
  }] : [];

  /**
   * TÍN HIỆU TỪ TRẠNG THÁI MÁY — bước ③ của kịch bản lừa đảo.
   *
   * ══════════ ⚠️ KHÔNG THÊM TÍN HIỆU MỚI, VÀ ĐÓ LÀ CHỦ Ý ══════════
   *
   * Hai tín hiệu dưới đây ĐÃ CÓ trong Phụ lục A. Máy quan sát được không tạo ra
   * một loại nguy hiểm mới — nó là BẰNG CHỨNG CỨNG cho đúng thứ mà tới giờ bộ
   * luật chỉ suy được từ chữ trong tin nhắn. Cùng cách `kyTuChoi` ngay trên
   * dùng lại `ID_FAMILY_IMPERSONATION` thay vì đẻ ra tín hiệu riêng.
   *
   * Khác biệt về chất: `DEV_ACCESSIBILITY_PERMISSION` rút từ tin nhắn nghĩa là
   * "có người ĐANG BẢO bác cấp quyền trợ năng". Rút từ thiết bị nghĩa là "bác
   * ĐÃ CẤP RỒI, cho một ứng dụng đến từ ngoài chợ chính thức". Cái thứ hai là
   * bước ③ đã xảy ra, không còn là lời dụ.
   *
   * ⚠️ `source: 'device_state'` — được miễn bộ lọc "bằng chứng phải mang dấu
   * hiệu", vì bằng chứng ở đây là một sự kiện của máy chứ không phải đoạn chữ.
   *
   * ⚠️ CHỈ CÓ NHÁNH LÀM TĂNG (§4.2). Máy sạch KHÔNG trừ điểm, KHÔNG hạ mức,
   * KHÔNG tạo tín hiệu "an toàn". Đọc được và không thấy gì chỉ có nghĩa là
   * `daKiem` có thêm `trang_thai_may` — không hơn.
   */
  const trangThaiMay = [];
  if (input.trangThaiMay && input.trangThaiMay.docDuoc === true) {
    const soLa = Number(input.trangThaiMay.soUngDungLa) || 0;
    if (soLa > 0) {
      trangThaiMay.push({
        id: 'DEV_ACCESSIBILITY_PERMISSION',
        state: 'present',
        source: 'device_state',
        confidence: 1.0,
        evidence: [{
          quote: `UNG_DUNG_TRO_NANG_LA:${soLa}`, start: 0, end: 0,
          sourceId: 'khoan_device',
        }],
      });
      /*
       * Vừa cài trong tuần ⇒ nhiều khả năng chính là app vừa được dụ cài, chứ
       * không phải thứ bác dùng từ lâu. Đây là chỗ tín hiệu mạnh lên — và nó
       * vẫn đi qua đúng bộ luật, đúng trần nhóm, như mọi tín hiệu khác.
       */
      if (input.trangThaiMay.coCaiTrongTuan === true) {
        trangThaiMay.push({
          id: 'DEV_INSTALL_APK_UNKNOWN',
          state: 'present',
          source: 'device_state',
          confidence: 1.0,
          evidence: [{
            quote: 'UNG_DUNG_TRO_NANG_VUA_CAI_TRONG_TUAN', start: 0, end: 0,
            sourceId: 'khoan_device',
          }],
        });
      }
    }
  }

  /**
   * ══════ §6.11 — TÍN HIỆU TỪ BỘ NHỚ VỤ VIỆC — kênh riêng, thêm 24/9/2026 ══════
   *
   * Trước đây `/api/vu-viec/gop` nhét tín hiệu CASE_* vào `llmSignals`, tức bắt
   * chúng qua cổng "câu trích phải có trong văn bản". Câu trích của CASE_* là
   * "tiep_can → doi_hanh_dong" — không bao giờ có trong tin — nên cổng VỨT HẾT.
   * Đo: đường gộp vụ chưa từng cộng được một điểm vụ việc nào. Và vì `llmSignals`
   * là mảng, lượt đó còn tự khai `aiDaChay: true` khi AI không hề chạy (§4.3).
   *
   * Nay đi kênh riêng như `device_state`: CHỈ nhận khi người dùng ĐÃ XÁC NHẬN gộp
   * (route kiểm cờ đó), mã phải có trong registry, và chỉ LÀM TĂNG (§4.2).
   */
  const vuViec = Array.isArray(input.tinHieuVuViec)
    ? input.tinHieuVuViec
      .filter((s) => s && laTinHieu(s.id) && s.state === 'present')
      .map((s) => ({ ...s, source: 'case_memory', confidence: 1.0 }))
    : [];

  // Chữ giấu, chữ đọc ngược, chữ giả hình: dấu hiệu né lọc, có trước cả khi hiểu nội dung.
  const neLoc = direct.some((s) => s.id === 'MAN_ANALYZER_INJECTION') ? [] : tinHieuNeLoc(doNeLoc(vanBan));
  const tinHieuLuat = [...direct, ...neLoc, ...web, ...boHoiNhanh, ...kyTuChoi, ...trangThaiMay, ...vuViec];
  const signals = ghepTinHieu(tinHieuLuat, llm);
  const nhanDuoc = signals.filter((s) => s.state === 'present').map((s) => s.id);

  let kq = decide(signals);
  /**
   * CO-01 mở rộng (25/9/2026) — cờ "có lời đòi đưa mã / PIN / thẻ cho người khác".
   * Chốt chặn chỉ được nhận tín hiệu + ngữ cảnh đã làm sạch (§6.3), nên cờ tính
   * Ở ĐÂY, thành một boolean. Tín hiệu do người dùng tự xác nhận qua bộ hỏi nhanh
   * ("họ xin mã trong tin nhắn") đã chính là lời đòi — không cần tìm động từ.
   */
  const coBiMat = signals.some((s) => s.state === 'present' && TIN_HIEU_BI_MAT.has(s.id));
  const yeuCauDuaBiMat = coBiMat && (
    signals.some((s) => s.state === 'present' && TIN_HIEU_BI_MAT.has(s.id) && s.source === 'user_confirmed')
    || [...ctx.segments, ...(ctx.segmentsBongBong || [])].some(laDoanDoiBiMat)
  );
  const overrides = evaluateOverrides(nhanDuoc, {
    caseContext: input.caseContext,
    recoveryContext: input.recoveryContext,
    yeuCauDuaBiMat,
  });

  // §4.3 — sàn: KHÔNG nguồn nào đọc được thì nhãn KHÔNG được là "chưa thấy".
  // Sàn chỉ LÀM TĂNG cảnh giác, không bao giờ giảm (§4.2).
  // Mức cuối không bao giờ thấp hơn mức của riêng bộ luật — xem `hop-muc.js`.
  let mucLuat = llm.length ? decide(ghepTinHieu(tinHieuLuat, [])).riskLabel : kq.riskLabel;
  let riskLabel = hopMuc(mucLuat, kq.riskLabel);
  /*
   * LỚP QUÉT THỨ HAI (29/12/2026) — chỉ hỏi khi luật, link và AI đều đã ra "chưa thấy dấu hiệu". Nó bật một tín hiệu rồi
   * `decide()` tính lại như với mọi tín hiệu khác. Một mình nó không bao giờ đủ để báo đỏ: điểm bị chặn dưới ngưỡng cao.
   */
  if (riskLabel === 'NO_SIGNS_FOUND' && overrides.length === 0 && !input.khongQuetLanHai) {
    const giong = quetLanHai(vanBan);
    if (giong) {
      tinHieuLuat.push(giong); signals.push(giong);
      kq = decide(signals);
      if (kq.score >= THRESHOLD_HIGH) kq = { ...kq, score: THRESHOLD_HIGH - 1, riskLabel: 'SUSPICIOUS' };
      mucLuat = 'SUSPICIOUS'; riskLabel = hopMuc(mucLuat, kq.riskLabel);
    }
  }
  /*
   * ⚠️ `trang_thai_may` KHÔNG PHẢI NỘI DUNG. Đo 30/10/2026 trên APK: một ảnh chụp màn hình mà máy chủ
   * KHÔNG đọc được chữ nào (`khong_doc_duoc_anh`, AI không chạy) vẫn ra "Chưa thấy dấu hiệu rủi ro",
   * vì app gửi kèm tóm tắt máy (`trangThaiMay.docDuoc: true`) và nó được đếm vào `daKiem`. Sàn này
   * đếm đúng những thứ thật sự đọc được nội dung tin.
   */
  const daKiemNoiDung = san.daKiem.filter((m) => m !== 'trang_thai_may');
  if (overrides.length > 0) riskLabel = 'HIGH';
  else if (daKiemNoiDung.length === 0 && riskLabel === 'NO_SIGNS_FOUND') riskLabel = 'SUSPICIOUS';
  /**
   * §16.3 — SÀN CHO CA "HỎI NGƯỜI THÂN MÀ KHÔNG AI TRẢ LỜI".
   *
   * ⚠️ SÀN NÀY ÁP KỂ CẢ KHI VĂN BẢN ĐỌC ĐƯỢC — khác hẳn sàn ngay trên, thứ chỉ
   * chạy khi KHÔNG nguồn nào đọc được. Lý do: người dùng đã CHỦ ĐỘNG bấm "xác
   * minh yêu cầu này", tức là chính họ thấy có gì đó đáng ngờ. Không ai trả lời
   * mà app hạ xuống "chưa thấy dấu hiệu" là biến một câu hỏi chưa có lời đáp
   * thành một lời trấn an. Đúng con bug §4.3 mô tả, chỉ khác nguồn đầu vào.
   */
  if (san.chuaKiem.includes('chua_lien_lac_duoc_nguoi_than') && riskLabel === 'NO_SIGNS_FOUND') {
    riskLabel = 'SUSPICIOUS';
  }

  /**
   * §4.3 — SÀN CHO GHI ÂM MÀ TA BIẾT LÀ ĐÃ MẤT NỘI DUNG.
   *
   * ĐO ĐƯỢC 16/8/2026 QUA HTTP: bản chép bị cắt còn "Bác chuyển 50 triệu sang"
   * ra `CHUA_THAY` — tức màn hình nói "Chưa thấy dấu hiệu rủi ro" về một đoạn
   * ghi âm mà chính ta biết là chưa nghe hết. Đó đúng là câu §4.3 cấm.
   *
   * ⚠️ CHỈ HAI MÃ NÀY, VÀ CÓ LÝ DO:
   *   chi_nghe_duoc_phan_dau  — BIẾT CHẮC còn đoạn chưa nghe
   *   khong_nghe_duoc_ghi_am  — BIẾT CHẮC chất lượng dưới ngưỡng
   *
   * ⚠️ KHÔNG áp cho `ghi_am_khong_do_duoc_do_tin_cay`. Ở đó máy ĐÃ ra chữ, chỉ
   * là không kèm điểm — mà phần lớn bộ nghe trên máy Android không trả
   * `CONFIDENCE_SCORES`. Áp sàn cho nó là mọi lượt ghi âm trên gần như mọi máy
   * đều thành NGHI_NGO. Báo động giả tràn lan thì người dùng gỡ ứng dụng, và
   * §4.6 nhắc thẳng chuyện đó. Thiếu số đo là điều PHẢI NÓI RA (nó đã nằm trong
   * `chuaKiem`, hiện cùng cỡ chữ với nhãn), không phải điều phải nâng mức.
   */
  // 28/12/2026: PDF kèm chữ khác mà không mở nổi PDF. Thứ bác hỏi nằm trong tệp, không nằm ở câu gõ kèm.
  const MAT_NOI_DUNG = ['chi_nghe_duoc_phan_dau', 'khong_nghe_duoc_ghi_am', 'pdf_qua_lon', 'pdf_hong', 'pdf_bi_khoa', 'pdf_khong_co_chu'];
  if (riskLabel === 'NO_SIGNS_FOUND' && MAT_NOI_DUNG.some((m) => san.chuaKiem.includes(m))) {
    riskLabel = 'SUSPICIOUS';
  }

  /**
   * SÀN "AI TRẢ LỜI NHƯNG KHÔNG THEO LƯỢC ĐỒ" (28/12/2026) — đóng về phía cảnh giác.
   *
   * ⚠️ KHÁC HẲN "AI KHÔNG CHẠY". Mất mạng, hết hạn mức, quá giờ là chuyện của hạ tầng, không nói
   * gì về tin nhắn: chỉ khai `ai_khong_phan_hoi`. Áp sàn cho nó thì ngày nào nhà cung cấp chết là
   * ngày đó mọi tin đều "Nghi ngờ". Còn AI CÓ trả lời mà bỏ lược đồ hoặc từ chối thì nội dung có
   * thể đã kéo được nó đi, và đó là chuyện về chính cái tin.
   */
  if (input.aiTraLoiHong === true && riskLabel === 'NO_SIGNS_FOUND') riskLabel = 'SUSPICIOUS';

  /*
   * ══════ SÀN "BÁC ĐÃ KHAI LỠ CHUYỂN TIỀN / ĐỌC MÃ" — thêm 22/9/2026 ══════
   *
   * Chủ dự án chốt: bác tự khai đã mất tiền thì nhãn là CAO.
   *
   * Đo trên màn thật trước khi có sàn này: "Tôi lỡ chuyển 5 triệu cho một người
   * lạ rồi" ra `CHUA_THAY` — đúng về CHỮ (đó là lời kể, không có dấu hiệu lừa
   * nào trong câu), nhưng sai về TÌNH HUỐNG. Người vừa mất tiền đọc "Chưa thấy
   * dấu hiệu rủi ro" như một lời trấn an, ngay lúc từng phút gọi ngân hàng đều
   * quý. Nhãn phải nói về chuyện đang xảy ra với bác, không chỉ về câu bác gõ.
   *
   * ⚠️ LÀ MỘT SÀN, KHÔNG PHẢI OVERRIDE THỨ 11. §12 khoá số override ở 10, khoá
   * ngưỡng 20/45 và cap 69 — không cái nào bị đụng. Cùng dạng với các sàn ngay
   * trên: chỉ NÂNG, không bao giờ hạ (§4.2). `canThiep` vẫn do thang can thiệp
   * chọn (thường là RECOVERY; override vẫn thắng) — §HĐ luật 4, nhãn và màn là
   * hai thứ riêng.
   *
   * ⚠️ `caseContext` CHỈ ĐẾN TỪ `locTrangThaiNguoiDung()` ở server.js, và hàm
   * đó nhận đúng một mã. Thân yêu cầu gửi `caseContext` thô bị bỏ — có ca kiểm
   * qua HTTP. Nên không có đường nào để NỘI DUNG tin nhắn tự bật sàn này; chỉ có
   * một nút do chính bác bấm.
   */
  if (input.caseContext?.outcome === 'money_lost') riskLabel = 'HIGH';

  /*
   * ══════ SÀN "TÊN MIỀN ĐÃ CÓ TRONG DANH SÁCH LỪA ĐẢO" — thêm 19/12/2026 ══════
   *
   * `WEB_BRAND_DOMAIN_MISMATCH` nặng 16 điểm, dưới ngưỡng 20. Nên một tin chỉ có mỗi đường link
   * trỏ tới tên miền đã nằm trong danh sách phishing (crawl threat-intel / SMS lừa đảo thật) vẫn ra
   * "Chưa thấy dấu hiệu rủi ro". Đó là câu §4.3 cấm: ta ĐÃ BIẾT tên miền đó, không phải chưa biết.
   *
   * ⚠️ LÀ MỘT SÀN, KHÔNG PHẢI OVERRIDE. Không đụng trọng số, ngưỡng 20/45, cap 69 hay CO-01…CO-10
   * (§12). Chỉ NÂNG lên NGHI_NGO, không bao giờ hạ (§4.2). Lên CAO vẫn phải do bộ luật quyết.
   */
  if (riskLabel === 'NO_SIGNS_FOUND' && urlList.some((u) => traMienLua(u).khop || nghiNgoMienLua(u))) {
    riskLabel = 'SUSPICIOUS';
  }

  /*
   * ══════ HAI SÀN CỦA LƯỢT SOI ĐƯỜNG LINK NHIỀU PHÍA — thêm 29/12/2026 ══════
   *
   * ① `soPhiaChan`: số phía ĐỘC LẬP đang chặn tên miền (kho của Khoan Đã, Cloudflare, Quad9). Một phía thì Nghi ngờ như
   *    sàn ngay trên; từ hai phía không quen nhau trở lên thì không còn là nhầm lẫn của một danh sách: CAO.
   * ② Trang tự xưng một thương hiệu ở tên miền khác mà lại có ô nhập. Đòi mã OTP hay số thẻ là CAO; ô nhập khác là Nghi ngờ.
   *
   * Là SÀN, không phải override thứ 11 (§12). Chỉ nâng, không hạ (§4.2). Cả hai trường chỉ do máy chủ tự điền.
   */
  const soPhiaChan = Number.isInteger(input.soPhiaChan) ? input.soPhiaChan : 0;
  const trangGia = Boolean(trangWeb?.xung) && trangThu.length > 0;
  if (soPhiaChan >= 2 || (trangGia && trangThu.some((o) => o === 'ma_otp' || o === 'so_the'))) riskLabel = 'HIGH';
  else if (riskLabel === 'NO_SIGNS_FOUND' && (soPhiaChan === 1 || trangGia || trangWeb?.tepCai?.length > 0)) riskLabel = 'SUSPICIOUS';

  /*
   * ══════ SÀN "MÃ QR MỞ RA TÊN MIỀN GIẢ THƯƠNG HIỆU" — thêm 29/11/2026 ══════
   *
   * Đo trên khoanda.com, gửi đúng như app gửi: QR `http://vcb-hoantien.xyz/nhan-tien`
   * ra NGHI_NGO, trong khi cùng tên miền đó kèm một câu giục thì ra CAO. Mã QR không
   * có câu nào — việc đưa mã cho bác quét CHÍNH LÀ lời giục, và trang giả ngân hàng
   * mở ra từ đó là cú lừa, không phải "dấu hiệu".
   *
   * ⚠️ CHỈ XÉT CHUỖI QR, KHÔNG XÉT VĂN BẢN. Link trần dán vào tin vẫn NGHI_NGO như cũ
   * (test `qr-anh-va-boc-link`). Và đòi CẢ HAI mã: `WEB_QR_TO_LOGIN_PAYMENT` ở
   * url-analyzer chỉ nổ khi tên miền ĐÃ mạo thương hiệu VÀ có đuôi rủi ro hoặc chữ
   * đăng nhập/xác minh — trang thật và trang lạ không mạo ai không chạm tới sàn này.
   *
   * Là SÀN, không phải override thứ 11 (§12 khoá 10). Chỉ nâng, không hạ (§4.2).
   */
  if (qrChuoi) {
    const maQrUrl = new Set(phanTichUrl(qrChuoi).map((s) => s.id));
    if (maQrUrl.has('WEB_BRAND_DOMAIN_MISMATCH') && maQrUrl.has('WEB_QR_TO_LOGIN_PAYMENT')) {
      riskLabel = 'HIGH';
    }
  }

  const chuaKiem = [...san.chuaKiem];
  /**
   * §15.9.1 — Khoan Đã KHÔNG nghe được cuộc gọi, và không bao giờ được để bác
   * tin rằng cuộc gọi đã được kiểm.
   *
   * ⚠️ NHƯNG CHỈ NÓI KHI CÓ CUỘC GỌI DÍNH VÀO — đổi 16/8/2026.
   *
   * Trước đây câu này ép vào 100% số lượt. §HĐ luật 3 buộc `chuaKiem` hiện CÙNG
   * CỠ CHỮ VỚI NHÃN, nên bác dán một tin nhắn — không có cuộc gọi nào — mà màn
   * hình vẫn dành cỡ chữ tiêu đề để nói về một cuộc gọi không tồn tại. Một cảnh
   * báo xuất hiện ở mọi lượt và không bao giờ đổi thì dạy người ta bỏ qua cả
   * vùng `chuaKiem`; rồi câu THẬT SỰ quan trọng ("chỉ nghe được phần đầu") cũng
   * bị bỏ qua nốt. §4.6 gọi tên đúng cơ chế đó.
   *
   * `coDinhCuocGoi()` mặc định TRẢ TRUE — nghi ngờ thì giữ. Nó chỉ bỏ khi đầu
   * vào là văn bản thuần và không có chỉ dấu nào về cuộc gọi. Nó KHÔNG chạm tới
   * điểm, nhãn hay `canThiep`.
   */
  if (coDinhCuocGoi(input) && !chuaKiem.includes('chua_nghe_duoc_cuoc_goi')) {
    chuaKiem.push('chua_nghe_duoc_cuoc_goi');
  }

  /**
   * ⚠️ AI KHÔNG CHẠY LÀ MỘT THỨ CHƯA KIỂM ĐƯỢC — LỖ HỔNG LỘ RA 16/8/2026.
   *
   * `ai_khong_chay` từ trước tới nay CHỈ được thêm ở `trust-receipt-v2.js`,
   * không có trong phong bì §HĐ. Không ai thấy, vì `chua_nghe_duoc_cuoc_goi`
   * bị ép vào 100% số lượt nên `chuaKiem` không bao giờ rỗng — một cái sai che
   * đúng một cái sai khác. Gỡ câu cuộc gọi ra thì lượt sơ bộ (chỉ chạy bộ luật,
   * AI chưa đọc) trả về `chuaKiem: []`, tức là màn hình nói "chưa thấy dấu hiệu
   * rủi ro" mà không hề nói rằng chưa có AI nào đọc. Đó đúng là §4.3.
   *
   * `aiDaChay: false` vẫn ở trong phong bì và frontend BẮT BUỘC hiện nó, nhưng
   * hai đường nói cùng một sự thật thì không được lệch nhau.
   */
  if (!aiDaChay && !chuaKiem.includes('ai_khong_chay')) chuaKiem.push('ai_khong_chay');

  /*
   * §4.3 — TIN TIẾNG NƯỚC NGOÀI MÀ KHÔNG CÓ AI ĐỌC (28/12/2026). Bộ luật viết cho tiếng Việt, tiếng Anh; với tiếng khác
   * nó chỉ có bảng ý sơ lược. Trước đó tin tiếng Trung ra "Chưa thấy dấu hiệu" y như đã đọc hết.
   */
  if (!aiDaChay && laTinNuocNgoai(ctx.original)) chuaKiem.push('tin_tieng_nuoc_ngoai');

  const envelope = {
    nhan: nhanHopDong(riskLabel),
    maLyDo: kq.maLyDo,
    daKiem: san.daKiem,
    chuaKiem,
    hoKichBan: chonHoKichBan(nhanDuoc, riskLabel),
    aiDaChay,
    canThiep: chonCanThiep({ score: kq.score, overrides, caseContext: input.caseContext }),

    // ── Nội bộ: KHÔNG thuộc §HĐ. Server phải gọi toHopDong() trước khi trả ra. ──
    riskLabel,
    score: kq.score,
    baseScore: kq.baseScore,
    groupScores: kq.groupScores,
    appliedSynergies: kq.appliedSynergies,
    hopMuc: giaiThichHop(mucLuat, hopMuc(mucLuat, kq.riskLabel),
      tinHieuLuat.filter((s) => s.state === 'present').map((s) => s.id),
      llm.filter((s) => s.state === 'present').map((s) => s.id)),
    overrides,
    signals,
    language: ctx.language,
    activePacks: ctx.activePacks,
    // Chẩn đoán: tín hiệu AI bị hàng rào scope loại, kèm speech act của đoạn.
    loaiBoScope: scope.loai,
    speechActs: ctx.segments.map((d) => d.speechAct),
  };
  if (quaDai) envelope.loi = 'INPUT_TOO_LONG';

  /*
   * ══════ §4.3 — QUÁ NGẮN ĐỂ KẾT LUẬN, KHÔNG PHẢI "ĐÃ KIỂM, KHÔNG THẤY GÌ" ══════
   *
   * Đã có sàn cho nội dung QUÁ DÀI (`noi_dung_qua_dai`) nhưng không có sàn cho
   * quá ngắn — một sự bất đối xứng lặng lẽ.
   *
   * Đo 20/8/2026, người dùng gõ đúng năm chữ: "police told me bank 50$".
   * Bộ luật không đủ cấu trúc để chấm, tầng AI cũng không trích được câu nào để
   * làm bằng chứng. Màn hình trả về "Chưa thấy dấu hiệu rủi ro" — đọc thành
   * "cháu đã xem và thấy ổn", trong khi sự thật là KHÔNG ĐỦ ĐỂ XEM.
   *
   * Đây đúng dạng lỗi §4.3, chỉ khác nguồn: trước là ảnh không đọc được và tên
   * miền không phân giải được, giờ là một mẩu chữ quá ngắn để có nghĩa.
   *
   * ⚠️ ĐIỀU KIỆN LÀ "CHƯA KẾT LUẬN ĐƯỢC", KHÔNG PHẢI "KHÔNG TÌM THẤY GÌ".
   * Bản đầu chỉ khai khi `maLyDo` rỗng. Nhưng "police told me bank 50$" BẮT ĐƯỢC
   * một tín hiệu giả danh (10 điểm, dưới ngưỡng 20) — tức có mã trong `maLyDo`
   * mà nhãn vẫn là "chưa thấy dấu hiệu". Đúng lúc mâu thuẫn nhất thì sàn lại
   * không áp. Năm chữ mà đã đủ để ra NGHI_NGO hoặc CAO thì không khai — lúc đó
   * nói "quá ngắn" là tự phủ nhận chính kết luận vừa đưa ra.
   *
   * ⚠️ KHÔNG HẠ MỨC, KHÔNG NÂNG MỨC. Nó chỉ thêm một câu vào `chuaKiem`; §HĐ luật
   * 3 buộc frontend hiện câu đó cùng cỡ chữ với nhãn. Mức vẫn do bộ luật quyết.
   */
  /*
   * ⚠️ SỬA 2/9/2026 — "CHƯA KẾT LUẬN ĐƯỢC" ≠ "KHÔNG CÓ GÌ ĐỂ KẾT LUẬN".
   *
   * Điều kiện cũ là `soTu <= 6 && riskLabel === 'NO_SIGNS_FOUND'`. Nó khai
   * "chưa kiểm được" cho MỌI tin ngắn, kể cả tin sạch hoàn toàn:
   *     "Xin chào bác."          3 chữ, 0 tín hiệu
   *     "Bác ơi cháu về rồi."    5 chữ, 0 tín hiệu
   * Với hai câu đó ta ĐÃ kiểm và thật sự không có gì. Nói "chưa kiểm được" là
   * khai sai về chính việc mình vừa làm — đúng lỗi §4.3 nhưng lộn ngược đầu,
   * và §HĐ luật 3 buộc câu đó hiện to bằng nhãn, nên nó là nhiễu cỡ lớn.
   *
   * Hai test bắt được: `unchecked-not-safe` (đòi `chuaKiem` rỗng cho tin ngắn
   * sạch) và `hop-dong-ma` (mã chưa có trong hợp đồng).
   *
   * Điều kiện đúng cần CẢ HAI vế:
   *   · ngắn, và bộ luật ra "chưa thấy dấu hiệu"  — chưa kết luận được
   *   · NHƯNG đã bắt được ít nhất một tín hiệu     — có cái để mà chưa kết luận
   *
   * Đây KHÔNG phải quay lại bản đầu (bản đầu đòi `maLyDo` RỖNG, tức ngược hẳn):
   *     "police told me bank 50$"  → 1 tín hiệu giả danh, 10 điểm  ⇒ KHAI
   *     "Xin chào bác."            → 0 tín hiệu                     ⇒ IM
   * Ca của 20/8 vẫn được khai, ca sạch thì thôi.
   *
   * ⚠️ KHÔNG HẠ MỨC, KHÔNG NÂNG MỨC. Chỉ thêm một câu vào `chuaKiem`.
   */
  const soTu = String(vanBan).trim().split(/\s+/).filter(Boolean).length;
  const coTinHieuNhungChuaDu = (envelope.maLyDo || []).length > 0;
  if (soTu > 0 && soTu <= NGUONG_TU_QUA_NGAN
      && riskLabel === 'NO_SIGNS_FOUND'
      // Dán riêng một số điện thoại hay một link lạ: không có lời nào để xét, im lặng là nói hớ (§4.3).
      && (coTinHieuNhungChuaDu || (chiLink && !chiCoLinkChinhThuc(vanBan)))
      && !envelope.chuaKiem.includes('noi_dung_qua_ngan')) {
    envelope.chuaKiem = [...envelope.chuaKiem, 'noi_dung_qua_ngan'];
  }

  return envelope;
}

/** §HĐ — ĐÚNG bảy trường. Không tự thêm, không tự đổi tên, không tự đổi kiểu. */
function toHopDong(envelope) {
  return {
    nhan: envelope.nhan,
    maLyDo: envelope.maLyDo,
    daKiem: envelope.daKiem,
    chuaKiem: envelope.chuaKiem,
    hoKichBan: envelope.hoKichBan,
    aiDaChay: envelope.aiDaChay,
    canThiep: envelope.canThiep,
  };
}

/** Mọi mã họ kịch bản backend có thể phát ra — frontend cần nhãn cho từng mã. */
const HO_KICH_BAN_MA = Object.freeze([...new Set([...HO_KICH_BAN, ...HO_THEO_THU_DOAN].map(([, ho]) => ho))]);

module.exports = {
  analyze, toHopDong, chonCanThiep, unreadableInputFloor,
  nhanTinHieuLLM, chonHoKichBan, HO_KICH_BAN_MA,
  NGUONG_GHI_AM, MA_LOI_GHI_AM,
};
