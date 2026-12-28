/**
 * ═════ VIỆC AN TOÀN TIẾP THEO (Next Safe Action) — thêm 22/9/2026 ═════
 *
 * Trước hôm nay mọi kịch bản ra CÙNG một câu và CÙNG một nút: "Bác đừng chuyển
 * tiền, đừng đọc mã nào" + "GỌI NGAY CHO CON CHÁU". Đúng, nhưng chưa trúng:
 *
 *   giả danh ngân hàng   → việc cần làm là cúp máy, gọi số in sau thẻ
 *   dụ cài ứng dụng      → việc cần làm là KHÔNG cài, gửi cho con cháu xem
 *   giả danh người thân  → việc cần làm là gọi SỐ CŨ đã lưu, hỏi mật khẩu nhà
 *   đã lỡ chuyển tiền    → "đừng chuyển" đã muộn; việc cần làm là gọi ngân hàng
 *
 * Hàm này CHỌN MỘT việc, không liệt kê năm lời khuyên. Người đang bị ép thời
 * gian làm được một việc, không làm được năm.
 *
 * ⚠️ KHÔNG PHẢI MỘT ĐƯỜNG RA MỨC. Hàm chỉ đọc MÃ mà bộ luật đã trả (§HĐ luật 2),
 * không đọc chữ, không gọi AI, và không đụng tới `nhan` hay `canThiep`. Đổi
 * việc an toàn không bao giờ đổi được kết luận (§4.2).
 *
 * ⚠️ KHÔNG BỊA SỐ ĐIỆN THOẠI. Danh bạ ngân hàng hiện có 0 số đã được người duyệt,
 * nên kịch bản ngân hàng dẫn tới "số in ở mặt sau thẻ" — kênh tin cậy bác đã có
 * sẵn trong ví, không phải một con số app tự đưa ra.
 */

export type ViecAnToan =
  | 'goi_ngan_hang_phuc_hoi'   // đã lỡ chuyển — gọi ngân hàng khoá giao dịch
  | 'khong_cai_gui_nguoi_than' // dụ cài app / chia sẻ màn hình / điều khiển từ xa
  | 'goi_so_cu_nguoi_than'     // giả danh người thân / tài khoản người thân bị chiếm
  | 'goi_so_sau_the'           // giả danh ngân hàng — cúp máy, gọi số sau thẻ
  | 'khong_doc_ma'             // xin mã OTP
  | 'goi_nguoi_nha_ngay' // xưng công an rồi bắt ở một mình / giấu gia đình ("bắt cóc online")
  | 'khong_tra_giu_tin' // tống tiền bằng hình ảnh, clip
  | 'khong_tu_chuyen_lai' // giả vờ chuyển nhầm
  | 'ra_cua_hang_nha_mang' // dụ đổi eSIM / bấm mã chuyển hướng cuộc gọi
  | 'khong_cho_muon_tai_khoan' // thuê / mượn tài khoản ngân hàng
  | 'khong_dong_tien_truoc' // đòi cọc, phí, nạp tiền trước rồi mới được nhận
  | 'cup_may_goi_nguoi_than';  // mặc định cho mọi cảnh báo còn lại

const NHOM_CHIEM_MAY = ['DEV_INSTALL_APK_UNKNOWN', 'DEV_REMOTE_CONTROL_APP', 'DEV_SCREEN_SHARE_BANKING', 'DEV_ACCESSIBILITY_PERMISSION'];
const NHOM_NGUOI_THAN = ['ID_FAMILY_IMPERSONATION', 'ID_FAMILY_EMERGENCY_THIRD_PARTY', 'ID_CONTACT_ACCOUNT_TAKEOVER'];
const NHOM_NGAN_HANG = ['ID_BANK_IMPERSONATION', 'CRED_BANK_LOGIN', 'DEV_NFC_CARD_TAP'];

// Theo THỦ ĐOẠN — 23/12/2026. Chỉ đọc mã, không thêm tín hiệu nào.
const NHOM_DOI_SIM = ['DEV_SIM_SWAP_ESIM', 'DEV_CALL_FORWARD'];
const NHOM_TIEN_TRUOC = ['OFF_ADVANCE_FEE', 'OFF_TASK_PREPAY', 'OFF_PRIZE_GIFT'];

const HO_CHIEM_MAY = ['chiem_quyen_thiet_bi'];
const HO_NGUOI_THAN = ['gia_danh_nguoi_than', 'bao_tin_nguoi_than_gap_nan', 'tai_khoan_nguoi_than_bi_chiem'];
const HO_NGAN_HANG = ['gia_danh_ngan_hang'];

/**
 * ⚠️ THỨ TỰ LÀ QUYẾT ĐỊNH, KHÔNG PHẢI NGẪU NHIÊN.
 *  1. Đã mất tiền đứng đầu: mọi lời "đừng làm" sau đó đều đã muộn.
 *  2. Chiếm quyền máy đứng thứ hai: ứng dụng điều khiển từ xa rút được tiền
 *     TRONG LÚC bác còn đang đọc màn này — nó gấp hơn mọi kịch bản khác.
 *  3. Người thân và ngân hàng: đổi KÊNH gọi là việc cần làm, không đổi người gọi.
 *  4. OTP một mình: câu lệnh hẹp nhất và rõ nhất.
 *
 * Thêm 23/12/2026 — sáu việc theo thủ đoạn:
 *  · Bị bắt ở một mình và tống tiền đứng ngay sau chiếm máy: việc cần làm NGƯỢC với
 *    lời khuyên chung (ra khỏi phòng; đừng xoá tin), làm sai là mất người, mất bằng chứng.
 *  · "Chuyển nhầm" đứng trước người thân và ngân hàng vì nó hẹp hơn cả hai.
 *  · Đòi tiền trước đứng cuối: rộng nhất, chỉ thay cho câu mặc định.
 *
 * `null` ⇒ không có cảnh báo ⇒ không có việc gì để giục. Màn "Chưa thấy dấu
 * hiệu" không được mọc ra một nút khẩn cấp (§4.6: báo oan đắt hơn bỏ sót).
 */
export function chonViecAnToan(vao: {
  maLyDo?: string[] | null;
  hoKichBan?: string | null;
  canThiep?: string | null;
  nhan?: string | null;
  daLoChuyen?: boolean;
}): ViecAnToan | null {
  const ma = new Set(Array.isArray(vao.maLyDo) ? vao.maLyDo : []);
  const ho = vao.hoKichBan || '';
  const co = (ds: string[]) => ds.some((x) => ma.has(x));

  if (vao.daLoChuyen || vao.canThiep === 'RECOVERY') return 'goi_ngan_hang_phuc_hoi';

  const coCanhBao = vao.nhan === 'CAO' || vao.nhan === 'NGHI_NGO'
    || vao.canThiep === 'PAUSE_60S' || vao.canThiep === 'PROTECTED_CRITICAL';
  if (!coCanhBao) return null;

  if (co(NHOM_CHIEM_MAY) || HO_CHIEM_MAY.includes(ho)) return 'khong_cai_gui_nguoi_than';
  if (ma.has('ID_AUTHORITY_IMPERSONATION') && ma.has('MAN_ISOLATION')) return 'goi_nguoi_nha_ngay';
  if (ma.has('MAN_EXTORTION_MEDIA_THREAT') || ho === 'tong_tien_hinh_anh') return 'khong_tra_giu_tin';
  if (ma.has('FIN_MISTAKEN_TRANSFER_REDIRECT') || ho === 'gia_vo_chuyen_nham') return 'khong_tu_chuyen_lai';
  if (co(NHOM_DOI_SIM) || ho === 'chiem_sim') return 'ra_cua_hang_nha_mang';
  if (co(NHOM_NGUOI_THAN) || HO_NGUOI_THAN.includes(ho)) return 'goi_so_cu_nguoi_than';
  if (co(NHOM_NGAN_HANG) || HO_NGAN_HANG.includes(ho)) return 'goi_so_sau_the';
  if (ma.has('CRED_OTP_SHARE')) return 'khong_doc_ma';
  if (ma.has('FIN_ACCOUNT_OPENING_FOR_OTHERS') || ho === 'thue_muon_tai_khoan') return 'khong_cho_muon_tai_khoan';
  if (co(NHOM_TIEN_TRUOC) && !ma.has('ID_AUTHORITY_IMPERSONATION')) return 'khong_dong_tien_truoc';
  return 'cup_may_goi_nguoi_than';
}

/**
 * Câu lệnh chính, tra catalog bằng khoá này (§4.1 — không mã cứng chữ ở màn).
 * Mỗi câu: MỘT việc, động từ đứng đầu, không giải thích.
 */
export const CAU_VIEC_AN_TOAN: Record<ViecAnToan, string> = {
  goi_ngan_hang_phuc_hoi: 'Bác gọi ngay số in sau thẻ ngân hàng để khoá giao dịch.',
  khong_cai_gui_nguoi_than: 'Bác đừng cài gì, đừng bấm link. Gửi cho con cháu xem trước.',
  goi_so_cu_nguoi_than: 'Bác gọi lại số cũ đã lưu của người thân để hỏi thật.',
  goi_so_sau_the: 'Bác cúp máy, rồi gọi số in ở mặt sau thẻ ngân hàng.',
  khong_doc_ma: 'Bác đừng đọc mã cho ai, kể cả người xưng là ngân hàng.',
  goi_nguoi_nha_ngay: 'Bác ra khỏi phòng, gọi người nhà ngay. Công an không điều tra qua điện thoại.',
  khong_tra_giu_tin: 'Bác đừng trả tiền, đừng xoá tin nhắn. Giữ lại để trình báo công an.',
  khong_tu_chuyen_lai: 'Bác đừng tự chuyển lại. Gọi số in sau thẻ để ngân hàng xử lý.',
  ra_cua_hang_nha_mang: 'Bác đừng bấm mã, đừng quét mã. Ra cửa hàng nhà mạng để hỏi.',
  khong_cho_muon_tai_khoan: 'Bác đừng cho ai thuê hay mượn tài khoản, thẻ, căn cước.',
  khong_dong_tien_truoc: 'Bác đừng đóng cọc hay phí trước. Hỏi người nhà đã.',
  cup_may_goi_nguoi_than: 'Bác đừng chuyển tiền, đừng đọc mã nào.',
};

/**
 * CÂU LỆNH NGẮN — dòng chữ to nhất trên màn khẩn cấp, và là câu máy tự đọc to.
 * Thêm 23/9/2026 (Phần 1 "Cầu dao gia đình").
 *
 * ⚠️ TỐI ĐA 8 CHỮ, có test đếm (`test/cau-lenh-ngan.test.js`). Người đang bị ép
 * không đọc hết một câu dài; `CAU_VIEC_AN_TOAN` ở trên vẫn là bản đầy đủ cho các
 * màn không gấp.
 *
 * ⚠️ CHƯA CÓ SỐ NGƯỜI THÂN THÌ KHÔNG BẢO "GỌI CON CHÁU". Nút chính lúc đó là
 * Cảnh sát 113; câu lệnh bảo gọi một người không có số là sai với nút ngay dưới.
 */
/*
 * ⚠️ 24/9/2026 — người dùng xem màn khẩn cấp: "bỏ [Gọi con cháu ngay], bỏ chữ cúp
 * máy luôn". Hai lý do đúng:
 *   · "Gọi con cháu ngay" đứng NGAY TRÊN nút vàng "GỌI NGAY CHO CON CHÁU" — cùng một
 *     câu nói hai lần, câu trên lại to hơn nút.
 *   · "Cúp máy" không làm được trên màn này: bác đang nhìn app, không nhìn cuộc gọi.
 *     Câu để thoát cuộc gọi đã có sẵn, lịch sự hơn: "Để tôi hỏi con rồi gọi lại."
 * Nên câu mặc định còn đúng MỘT việc app không nói bằng nút: đừng chuyển tiền.
 */
export const CAU_LENH_NGAN: Record<ViecAnToan, string> = {
  goi_ngan_hang_phuc_hoi: 'Gọi ngay số in sau thẻ ngân hàng.',
  khong_cai_gui_nguoi_than: 'Đừng cài gì. Gọi con cháu.',
  goi_so_cu_nguoi_than: 'Gọi lại số cũ của người thân.',
  goi_so_sau_the: 'Gọi số in sau thẻ ngân hàng.',
  khong_doc_ma: 'Đừng đọc mã cho ai.',
  goi_nguoi_nha_ngay: 'Ra khỏi phòng. Gọi người nhà ngay.',
  khong_tra_giu_tin: 'Đừng trả tiền. Đừng xoá tin nhắn.',
  khong_tu_chuyen_lai: 'Đừng tự chuyển lại. Gọi ngân hàng mình.',
  ra_cua_hang_nha_mang: 'Đừng bấm mã. Ra cửa hàng nhà mạng.',
  khong_cho_muon_tai_khoan: 'Đừng cho ai mượn tài khoản.',
  khong_dong_tien_truoc: 'Đừng đóng tiền trước.',
  cup_may_goi_nguoi_than: 'Đừng chuyển tiền.',
};

export const CAU_LENH_KHI_CHUA_CO_SO: Partial<Record<ViecAnToan, string>> = {
  khong_cai_gui_nguoi_than: 'Đừng cài gì.',
};

/**
 * CÂU NÓI SẴN VỚI NGƯỜI GỌI, theo họ kịch bản — 23/12/2026. Đứng dưới câu chung
 * "Để tôi hỏi con rồi gọi lại." Bốn họ cũ (công an, ngân hàng, chiếm máy, người
 * thân) vẫn viết tại màn vì có thêm phần riêng.
 *
 * ⚠️ KHÔNG CÓ CÂU NÀO CHO `tong_tien_hinh_anh`: với kẻ tống tiền, đáp lại câu gì cũng
 * là mở mặc cả. Việc cần làm ở đó là im lặng, giữ tin nhắn, báo công an.
 * ⚠️ Câu nói về việc CỦA BÁC, không buộc tội người đang gọi (§11).
 */
export const CAU_NOI_THEO_HO: Record<string, string> = {
  gia_vo_chuyen_nham: 'Anh chị báo ngân hàng của mình. Ngân hàng sẽ làm việc với tôi.',
  trung_thuong_nhan_qua: 'Tôi không đóng khoản nào để nhận quà.',
  doi_tien_truoc: 'Tôi xem tận nơi rồi mới trả tiền.',
  gia_danh_tuyen_dung: 'Đi làm mà phải nạp tiền thì tôi không nhận.',
  chiem_sim: 'Tôi sẽ tự ra cửa hàng nhà mạng.',
  xin_ma_mat_khau: 'Tôi không đọc mã cho ai qua điện thoại.',
  dat_hang_mua_ho: 'Anh chị tự trả tiền hàng bên đó, tôi không ứng hộ.',
  doi_tien_cung_giai_han: 'Việc lễ lạt để tôi bàn với gia đình.',
  dan_vao_link_la: 'Tôi sẽ tự mở ứng dụng của tôi để xem.',
  chao_moi_qua_tot: 'Để tôi hỏi người nhà rồi trả lời sau.',
  nguoi_la_lam_quen: 'Để tôi gọi lại số cũ đã lưu trong máy.',
  hang_khong_dat: 'Tôi không đặt hàng này nên tôi không nhận.',
  bien_lai_gia: 'Khi nào tài khoản tôi báo có tiền, tôi giao hàng.',
  keu_goi_tu_thien: 'Tôi sẽ tự góp qua phường hoặc bệnh viện.',
  bat_mua_the_cao: 'Tôi không mua thẻ cào cho ai.',
  thue_muon_tai_khoan: 'Tài khoản của tôi, tôi không cho ai dùng.',
  quang_cao_chua_benh: 'Để tôi hỏi bác sĩ của tôi đã.',
  tai_khoan_tam_giu_gia: 'Tiền của tôi để nguyên chỗ cũ. Tôi sẽ ra quầy ngân hàng.',
};

/**
 * CÂU LỆNH KHI MÁY TỰ BẬT MÀN CẢNH BÁO (Phần 4, 23/9/2026) — không có mã lý do
 * nào từ bộ luật, chỉ có một SỰ KIỆN trên máy (xem `CuocGoi.java`).
 * ⚠️ Câu dạng ĐIỀU KIỆN ("ai gọi MÀ xin mã…"), không buộc tội người đang gọi (§11).
 */
export const CAU_LENH_TU_BAT = Object.freeze({
  otp_trong_cuoc_goi: 'Ai gọi mà xin mã là lừa đảo.',
  cai_app_trong_cuoc_goi: 'Đừng cài gì.',
  tien_ra_trong_cuoc_goi: 'Tiền vừa ra. Gọi con ngay.',
});

/** Khoá catalog của câu lệnh — người gọi bọc bằng `t()`. `null` (lượt tự bấm dừng) dùng câu mặc định. */
export function cauLenhNgan(viec: ViecAnToan | null, coSoNguoiThan: boolean): string {
  const v: ViecAnToan = viec ?? 'cup_may_goi_nguoi_than';
  const thay = coSoNguoiThan ? undefined : CAU_LENH_KHI_CHUA_CO_SO[v];
  return thay ?? CAU_LENH_NGAN[v];
}
