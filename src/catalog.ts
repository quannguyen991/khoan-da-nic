/**
 * CATALOG MÃ → CHỮ HIỂN THỊ. §HĐ luật 1 và 2 sống hay chết ở tệp này.
 *
 * Backend trả về MÃ. Chữ tiếng Việt và tiếng Anh nằm ở đây, và CHỈ ở đây.
 * Hệ quả cố ý: đổi ngôn ngữ KHÔNG THỂ làm đổi kết luận, vì kết luận là enum.
 *
 * ⚠️ BA NHÃN RỦI RO LÀ NGUYÊN VĂN, KHÔNG ĐƯỢC SỬA:
 *      CAO        → "Nguy hiểm cao"                / "High risk"
 *      NGHI_NGO   → "Nghi ngờ"                     / "Suspicious"
 *      CHUA_THAY  → "Chưa thấy dấu hiệu rủi ro"    / "No clear risk signals found"
 *
 *    TUYỆT ĐỐI KHÔNG có nhãn "An toàn" / "Safe" / bất kỳ biến thể nào. Hệ thống
 *    chỉ nói *chưa thấy dấu hiệu trong thông tin bác cung cấp* — nó KHÔNG HỨA
 *    an toàn. Có test chặn ở `catalog.test.ts`.
 *
 * ⚠️ §11 — NHỮNG CÂU KHÔNG ĐƯỢC VIẾT Ở ĐÂY:
 *    · không hứa lấy lại được tiền
 *    · không khẳng định một dấu hiệu là VẮNG MẶT ("chưa thấy họ đòi OTP")
 *    · không quy kết một cá nhân là tội phạm — dùng "Yêu cầu này có dấu hiệu
 *      thường gặp trong các vụ lừa đảo"
 *    · không trách móc người dùng
 *
 * ⚠️ Tên thương hiệu "Khoan Đã" giữ nguyên tiếng Việt ở MỌI locale.
 */

import { xungHo } from './lib/xung-ho';

export type Lang = 'vi' | 'en';

type Cap = { vi: string; en: string };

const c = (vi: string, en: string): Cap => ({ vi: xungHo(vi), en });

// ═══════════════ Ba nhãn rủi ro — §4.1, nguyên văn ═══════════════

export const NHAN: Record<string, Cap> = {
  CAO: c('Nguy hiểm cao', 'High risk'),
  NGHI_NGO: c('Nghi ngờ', 'Suspicious'),
  CHUA_THAY: c('Chưa thấy dấu hiệu rủi ro', 'No clear risk signals found'),
};

/** Màu theo §4.1. Đỏ / vàng-cam / xanh lá. */
/**
 * ⚠️ MỨC CAO DÙNG NỀN ĐỎ ĐẶC, KHÔNG PHẢI HỒNG NHẠT.
 *
 * Bản cũ cho `CAO` nền `#fef2f2` — hồng rất nhạt, nhìn lướt không khác gì mức
 * vàng. Người dùng báo 16/8/2026: *"nếu nguy hiểm cao thì UI phải màu đỏ, phải
 * nhấn mạnh cảnh báo"*. Đúng: đây là màn hình bác nhìn khi có người đang thúc
 * bác chuyển tiền, và nó phải khác hẳn hai mức kia trong một cái liếc.
 *
 * ⚠️ `#b91c1c` CHỨ KHÔNG PHẢI `#dc2626`. Chữ trắng trên `#dc2626` chỉ đạt tương
 * phản 4,53:1 — sát mép sàn 4,5:1 của §4.4, và trượt ngay nếu ai đó chỉnh sáng
 * lên một chút. `#b91c1c` cho ~6,4:1.
 *
 * ⚠️ ĐÂY LÀ CÁCH HIỆN NHÃN, KHÔNG PHẢI CHỌN MÀN HÌNH. §HĐ luật 4: `canThiep`
 * quyết định MÀN, `nhan` quyết định NHÃN. Đổi màu nhãn theo `nhan` là đúng vai;
 * đổi xem màn nào được dựng thì không.
 */
export const MAU_NHAN: Record<string, {
  nen: string; chu: string; vien: string;
  /** Nền đặc dùng cho khối nhãn khi cần nhấn mạnh. */
  nenDac?: string;
  /** Chữ đặt trên `nenDac`. */
  chuTrenDac?: string;
}> = {
  CAO: {
    nen: '#fef2f2', chu: '#991b1b', vien: '#b91c1c',
    nenDac: '#b91c1c', chuTrenDac: '#ffffff',
  },
  NGHI_NGO: { nen: '#fffbeb', chu: '#92400e', vien: '#d97706' },
  CHUA_THAY: { nen: '#f0fdf4', chu: '#166534', vien: '#16a34a' },
};

// ═══════════════ Can thiệp — quyết định MÀN HÌNH ═══════════════

export const CAN_THIEP: Record<string, Cap> = {
  TRUST_RECEIPT: c('Phiếu tin cậy', 'Trust Receipt'),
  VERIFY_PATH: c('Đường xác minh', 'Verify Safely'),
  PAUSE_60S: c('Dừng 60 giây', 'Pause for 60 Seconds'),
  PROTECTED_CRITICAL: c('Bác đang được bảo vệ', 'Protected Mode'),
  RECOVERY: c('Bảo vệ 72 giờ', '72-Hour Recovery Watch'),
};

// ═══════════════ §15.11.1 — BỘ HỎI NHANH LÚC ĐANG BỊ GỌI ═══════════════
//
// Danh sách MÃ là của backend, đọc từ `public/config/ma-hop-dong.json`
// (`cauHoiNhanh` 8 mã · `nhanhHanhDong` 5 mã). Chữ hiển thị chỉ ở đây — §HĐ
// luật 2. `src/components/HoiNhanh.tsx` đối chiếu hai bên lúc chạy và kêu lên
// nếu lệch, thay vì để hai bản phân kỳ im lặng.

export const CAU_HOI_NHANH: Record<string, Cap> = {
  ho_bao_dung_cup_may: c(
    'Họ có bảo bác KHÔNG ĐƯỢC cúp máy, phải giữ máy liên tục không?',
    'Are they telling you not to hang up, to stay on the line?',
  ),
  co_ai_dan_noi_gi_voi_ngan_hang: c(
    'Có ai dặn bác phải nói gì với nhân viên ngân hàng không?',
    'Has anyone told you what to say to the bank staff?',
  ),
  ho_bao_dung_noi_voi_ai: c(
    'Họ có dặn bác giữ bí mật, không nói với con cháu hay ai khác không?',
    'Are they telling you to keep this secret from your family?',
  ),
  ho_noi_sap_bi_bat_hoac_phat: c(
    'Họ có nói bác sắp bị bắt, bị niêm phong tài sản hoặc bị phạt không?',
    'Are they saying you will be arrested, fined, or have assets seized?',
  ),
  ho_bao_chuyen_tien_hoac_rut_tien: c(
    'Họ có bảo bác chuyển tiền, nộp tiền hoặc ra ngân hàng rút tiền không?',
    'Are they asking you to transfer, deposit, or withdraw money?',
  ),
  ho_xin_ma_trong_tin_nhan: c(
    'Họ có hỏi mã OTP hoặc dãy số vừa gửi về tin nhắn của bác không?',
    'Are they asking for the OTP or the code just sent to your phone?',
  ),
  ho_nhac_tai_khoan_an_toan: c(
    'Họ có nhắc tới “tài khoản an toàn” để giữ tiền xác minh không?',
    'Do they mention a “safe account” to hold your money for checking?',
  ),
  ho_bao_cai_ung_dung_hoac_bam_link: c(
    'Họ có bảo bác bấm vào đường dẫn lạ hoặc tải ứng dụng lạ không?',
    'Are they telling you to tap a link or install an app?',
  ),
};

export const NHANH_HANH_DONG: Record<string, Cap> = {
  chuyen_tien: c('Chuyển tiền / Rút tiền', 'Transfer or withdraw money'),
  doi_otp: c('Đưa mã OTP / Mật khẩu', 'Give an OTP or password'),
  cai_ung_dung: c('Cài ứng dụng / Bấm link', 'Install an app or tap a link'),
  gui_giay_to: c('Gửi ảnh căn cước / Giấy tờ', 'Send ID or document photos'),
  khong_ro: c('Tôi không rõ / Chuyện khác', 'I am not sure / something else'),
};

export const CAU_HOI_NHANH_KHUNG: Record<string, Cap> = {
  tieu_de: c('Người ta đang yêu cầu bác làm gì?', 'What are you being asked to do?'),
  dan_dat: c(
    'Bác chạm vào một việc dưới đây, cháu hỏi thêm vài câu rồi kiểm ngay.',
    'Tap one below. I will ask a couple of questions, then check.',
  ),
  dang_nghe_may: c('Lúc đang nghe máy', 'While you are on the call'),
  cau_so: c('Câu {i} trên {n}', 'Question {i} of {n}'),
  tro_ly_hoi: c('Cháu hỏi bác:', 'Let me ask you:'),
  tra_loi_co: c('CÓ, HỌ ĐANG BẢO VẬY', 'YES, THAT IS WHAT THEY SAID'),
  tra_loi_khong: c('KHÔNG PHẢI', 'NO, NOT THAT'),
  dang_kiem: c('Cháu đang kiểm…', 'Checking…'),
  hoi_lai: c('Hỏi lại tình huống khác', 'Ask about another situation'),
  ve_trang_chu: c('Về trang chủ', 'Back to home'),
  ket_qua: c('Kết quả kiểm nhanh', 'Quick check result'),
  so_hai: c(
    'Bác thấy sợ hoặc bị đe doạ? Dừng 60 giây ngay',
    'Feeling scared or threatened? Pause for 60 seconds',
  ),
  /**
   * ⚠️ §15.8 — CÂU NÀY BẮT BUỘC Ở MỌI KẾT QUẢ CỦA BỘ HỎI NHANH.
   * Bộ hỏi nhanh nghe LỜI BÁC KỂ, nó không nghe được cuộc gọi. Không có câu này
   * thì màn kết quả đọc như thể máy đã nghe xong cuộc gọi rồi.
   */
  nhac_gioi_han: c(
    'Cháu chỉ đọc được điều bác vừa trả lời.',
    'I could only read what you just answered.',
  ),
};

// ═══════════════ maLyDo — 64 tín hiệu (5 thêm 24/9/2026) ═══════════════
//
// ⚠️ Câu mô tả HÀNH VI TRONG NỘI DUNG, không phán xét con người.
// "Yêu cầu chuyển tiền" chứ không phải "Kẻ lừa đảo đòi tiền".

export const MA_LY_DO: Record<string, Cap> = {
  // tiền
  FIN_SAFE_ACCOUNT: c('Nhắc tới “tài khoản an toàn”', 'Mentions a “safe account”'),
  FIN_CASH_COURIER: c('Hẹn tới nhận tiền mặt tận nhà', 'Someone will collect cash in person'),
  FIN_GIFT_CARD_PAYMENT: c('Đòi trả bằng thẻ cào / thẻ quà tặng', 'Asks for gift or scratch cards'),
  FIN_PRECIOUS_METAL_PURCHASE: c('Đòi mua vàng hoặc kim loại quý', 'Asks to buy gold or precious metals'),
  FIN_RECOVERY_FEE: c('Đòi phí để “lấy lại tiền”', 'Asks for a fee to “recover money”'),
  FIN_ORG_CLAIM_PERSONAL_ACCOUNT: c('Xưng danh cơ quan nhưng đưa tài khoản cá nhân', 'Claims to be an institution but gives a personal account'),
  FIN_RECIPIENT_NAME_MISMATCH: c('Tên người nhận không khớp', 'Recipient name does not match'),
  FIN_TRANSFER_REQUEST: c('Yêu cầu chuyển tiền', 'Asks for a money transfer'),
  FIN_CRYPTO_TRANSFER: c('Yêu cầu chuyển tiền mã hoá', 'Asks for a crypto transfer'),
  FIN_REPEATED_TRANSFER_PRESSURE: c('Thúc chuyển thêm lần nữa', 'Pushes for another transfer'),
  FIN_TRANSFER_MEMO_MISMATCH: c('Nội dung chuyển khoản không khớp', 'Transfer memo does not match'),
  FIN_NEW_RECIPIENT: c('Người nhận lần đầu xuất hiện', 'Recipient appears for the first time'),
  FIN_MISTAKEN_TRANSFER_REDIRECT: c('Báo “chuyển nhầm” rồi đòi trả sang tài khoản khác', 'Claims a mistaken transfer and asks you to send it to a different account'),
  FIN_PROXY_PURCHASE: c('Đặt hàng lớn rồi nhờ ứng tiền mua hộ thứ khác', 'Places a big order, then asks you to pay another supplier for them'),
  FIN_ACCOUNT_OPENING_FOR_OTHERS: c('Nhờ mở ví, thẻ hoặc tài khoản để lấy hoa hồng', 'Asks you to open a wallet, card or account for a commission'),

  // thông tin bí mật
  CRED_OTP_SHARE: c('Đòi mã OTP', 'Asks for an OTP'),
  CRED_PASSWORD_PIN: c('Đòi mật khẩu hoặc mã PIN', 'Asks for a password or PIN'),
  CRED_CARD_SECRET: c('Đòi số thẻ và ba số mặt sau', 'Asks for card number and CVV'),
  CRED_BANK_LOGIN: c('Đòi đăng nhập ngân hàng', 'Asks you to log in to your bank'),
  CRED_ID_BIOMETRIC_DOCS: c('Đòi ảnh căn cước hoặc video khuôn mặt', 'Asks for ID photos or a video of your face'),

  // thiết bị
  DEV_SCREEN_SHARE_BANKING: c('Đòi chia sẻ màn hình khi mở app ngân hàng', 'Asks to share your screen while banking'),
  DEV_REMOTE_CONTROL_APP: c('Đòi cài app điều khiển từ xa', 'Asks to install remote-control software'),
  DEV_ACCESSIBILITY_PERMISSION: c('Đòi quyền trợ năng của máy', 'Asks for accessibility permissions'),
  DEV_INSTALL_APK_UNKNOWN: c('Đòi cài ứng dụng ngoài kho chính thức', 'Asks to install an app from outside the official store'),
  DEV_CALL_FORWARD: c('Đòi bật chuyển tiếp cuộc gọi', 'Asks to set up call forwarding'),
  DEV_SIM_SWAP_ESIM: c('Đòi đổi eSIM hoặc cấp lại SIM qua link, mã QR', 'Asks to switch to eSIM or replace your SIM via a link or QR code'),

  // sức ép
  MAN_EXTORTION_MEDIA_THREAT: c('Doạ phát tán hình ảnh, video', 'Threatens to release photos or video'),
  /**
   * ⚠️ CÂU NÀY NÓI VỚI BÁC, KHÔNG NÓI VỚI KỸ SƯ. Không có chữ "tiêm nhiễm",
   * "prompt injection" hay "bộ phân tích" — §4.5 cấm thuật ngữ.
   *
   * Nó cũng KHÔNG quy kết người gửi là tội phạm (§11): chỉ mô tả thứ có trong
   * tin, đúng như mọi mã lý do khác.
   */
  MAN_ANALYZER_INJECTION: c(
    'Trong tin có chữ giấu, hoặc có câu bảo máy kiểm tra bỏ qua cảnh báo',
    'The message hides text, or tells the checker to skip its warning',
  ),
  MAN_FEAR_THREAT: c('Doạ bắt giữ, khởi tố, phong toả', 'Threatens arrest, prosecution or freezing'),
  MAN_COVER_STORY: c('Dựng một câu chuyện để giải thích', 'Builds a story to explain the request'),
  MAN_SECRECY: c('Dặn đừng nói với ai', 'Tells you to keep it secret'),
  MAN_ISOLATION: c('Tách bác khỏi người thân', 'Separates you from family'),
  MAN_URGENCY: c('Thúc phải làm ngay', 'Pushes you to act immediately'),
  MAN_KEEP_CALL_ACTIVE: c('Bắt giữ máy, không cho tắt', 'Insists you stay on the line'),
  MAN_LOVE_BOMBING: c('Dồn dập lời yêu thương', 'Overwhelming affection'),
  MAN_SCARCITY_PRESSURE: c('Doạ hết suất, hết hạn', 'Claims the offer is about to run out'),
  MAN_STRANGER_DEMAND: c('Người lạ từ xa bảo bác làm việc dính tới tiền, mã hoặc máy', 'A stranger is asking you to do something with money, codes or your phone'),
  MAN_HEALTH_MIRACLE_CLAIM: c('Quảng cáo thuốc chữa bách bệnh, thần dược', 'Advertises a miracle cure for many diseases'),

  // danh tính
  ID_FAMILY_EMERGENCY_THIRD_PARTY: c('Người lạ báo tin người thân gặp nạn', 'A stranger reports a family emergency'),
  ID_RECOVERY_SUPPORT_IMPERSONATION: c('Xưng là bên hỗ trợ lấy lại tiền', 'Claims to help recover lost money'),
  ID_KHOAN_DA_IMPERSONATION: c('Mạo danh chính Khoan Đã', 'Impersonates Khoan Đã itself'),
  ID_AUTHORITY_IMPERSONATION: c('Xưng là công an, viện kiểm sát, toà án', 'Claims to be police or prosecutors'),
  ID_CONTACT_ACCOUNT_TAKEOVER: c('Tài khoản người quen có dấu hiệu bị chiếm', 'A contact’s account may be taken over'),
  ID_TECH_SUPPORT_IMPERSONATION: c('Xưng là hỗ trợ kỹ thuật', 'Claims to be technical support'),
  ID_TAX_BENEFIT_IMPERSONATION: c('Xưng là cơ quan thuế hoặc bảo hiểm', 'Claims to be tax or benefits office'),
  ID_BANK_IMPERSONATION: c('Xưng là nhân viên ngân hàng', 'Claims to be from a bank'),
  ID_FAMILY_IMPERSONATION: c('Xưng là con cháu trong nhà', 'Claims to be a family member'),
  ID_EMPLOYER_JOB_IMPERSONATION: c('Xưng là bên tuyển dụng', 'Claims to be an employer'),
  ID_UTILITY_IMPERSONATION: c('Xưng là điện, nước, viễn thông', 'Claims to be a utility company'),
  ID_DELIVERY_IMPERSONATION: c('Xưng là bên giao hàng', 'Claims to be a delivery service'),

  // lời mời chào
  WEB_LINK_LURE: c('Dẫn bác tới một link không rõ của ai', 'Leads you to a link of unknown origin'),
  MAN_TOO_GOOD_OFFER: c('Lời mời tốt bất thường', 'An offer that looks too good'),
  MAN_COLD_APPROACH: c('Số lạ bắt chuyện hoặc báo đổi số', 'An unknown number starts a chat or says they changed numbers'),
  DEV_NFC_CARD_TAP: c('Bảo bác áp thẻ vào lưng điện thoại', 'Tells you to hold your card against the phone'),
  FIN_SPLIT_TRANSFER_EVASION: c('Xúi chia nhỏ tiền để khỏi bị giữ 24 giờ', 'Pushes you to split payments to dodge the 24-hour hold'),
  WEB_BITB_OR_OAUTH_SPOOF: c('Khung đăng nhập có dấu hiệu bị làm giả', 'The sign-in window shows signs of being faked'),
  ID_FORGED_LEGAL_DOC: c('Gửi lệnh bắt, giấy triệu tập qua mạng', 'Sends an arrest warrant or summons online'),
  FIN_PYRAMID_RECRUIT: c('Góp tiền ăn lãi đều, rủ thêm người được thưởng', 'Steady payouts plus rewards for bringing people in'),
  FIN_PAY_TO_WITHDRAW: c('Bắt nộp thêm tiền thì mới cho rút tiền', 'You must pay more before you can withdraw'),
  FIN_FRIEND_LOAN: c('Hỏi vay tiền nhưng không cho gọi lại', 'Asks to borrow money but avoids a call'),
  CRED_WALLET_SEED: c('Xin 12 hoặc 24 chữ khôi phục ví', 'Asks for your 12 or 24 word wallet phrase'),
  MAN_DEBT_SHAMING: c('Đòi nợ bằng cách doạ bêu xấu, làm phiền người thân', 'Threatens to shame you or bother your family over a debt'),
  MAN_REMOTE_OFFICIAL: c('Xưng nơi chính thức mà bảo làm việc qua số riêng, Zalo hoặc gọi video', 'Claims to be official but wants to use a private number, chat or video'),
  MAN_CANCEL_CHARGE_LURE: c('Báo sắp trừ tiền, bảo bấm vào để huỷ', 'Says you will be charged unless you act to cancel'),
  FIN_DEPOSIT_UNSEEN: c('Đòi trả tiền trước khi được xem tận nơi', 'Wants payment before you can see it in person'),
  MAN_DISCOURAGE_CHECK: c('Dặn bác đừng hỏi lại nơi chính thức', 'Tells you not to check with the real office'),
  MAN_SCAM_LIKE_WORDING: c('Cách viết giống nhiều tin lừa đảo đã biết', 'Worded like many known scam messages'),
  MAN_SPIRITUAL_PRESSURE: c('Lấy điềm xấu ra để đòi tiền làm lễ', 'Uses bad omens to ask for ritual money'),
  WEB_GAMBLING_LURE: c('Mời chơi cờ bạc trên mạng', 'Invites you to gamble online'),
  WEB_OBFUSCATED_TEXT: c('Chữ viết rối để qua mặt bộ lọc tin rác', 'Text is scrambled to slip past spam filters'),
  FIN_UNORDERED_PARCEL: c('Có gói hàng mà bác không đặt', 'A parcel you did not order'),
  FIN_RECEIPT_SCREENSHOT: c('Đưa ảnh biên lai để lấy hàng', 'Uses a payment screenshot to get the goods'),
  FIN_CHARITY_PLEA: c('Kêu gọi góp tiền, chưa rõ nơi nhận', 'Asks for donations with no clear recipient'),
  OFF_SPIRITUAL_FEE: c('Đòi tiền cúng, giải hạn', 'Asks for money for a ritual to lift bad luck'),
  OFF_ADVANCE_FEE: c('Đòi nộp phí trước', 'Asks for a fee up front'),
  OFF_CONTRACT_EXIT_UPSELL: c('Đòi nâng gói để rút ra được', 'Asks you to upgrade to get your money out'),
  OFF_INVESTMENT_GUARANTEE: c('Cam kết lợi nhuận, bảo toàn vốn', 'Guarantees profit or protected capital'),
  OFF_TASK_PREPAY: c('Đòi ứng tiền để làm nhiệm vụ', 'Asks you to pre-pay for tasks'),
  OFF_ROMANCE_EMERGENCY: c('Chuyện khẩn cấp trong quan hệ tình cảm', 'An emergency in a romantic relationship'),
  OFF_HIGH_VALUE_CONTRACT: c('Hứa hợp đồng giá trị lớn', 'Promises a high-value contract'),
  OFF_PRIZE_GIFT: c('Báo trúng thưởng, tặng quà', 'Claims you won a prize or gift'),

  // web
  WEB_BRAND_DOMAIN_MISMATCH: c('Tên miền không khớp thương hiệu', 'Domain does not match the brand'),
  WEB_NONOFFICIAL_APP_SOURCE: c('Nguồn tải app không chính thức', 'Unofficial app download source'),
  WEB_PUNYCODE_IP_LITERAL: c('Địa chỉ web dùng ký tự lạ hoặc số IP', 'Web address uses odd characters or a raw IP'),
  WEB_POPUP_SUPPORT_NUMBER: c('Cửa sổ hiện số tổng đài lạ', 'Pop-up shows an unknown support number'),
  // 29/11/2026: tín hiệu này nổ cho cả LINK (url-analyzer) lẫn QR — câu cũ "Mã QR…" hiện cả khi bác chỉ dán link.
  WEB_QR_TO_LOGIN_PAYMENT: c('Đường dẫn hoặc mã QR mở ra trang đăng nhập / thanh toán', 'A link or QR code opens a login or payment page'),
  WEB_SHORTENER_REDIRECT: c('Đường dẫn rút gọn, không rõ đích', 'Shortened link with an unclear destination'),

  // vụ việc
  CASE_MULTI_CHANNEL_ESCALATION: c('Cùng một vụ, nhiều kênh liên lạc', 'Same case, escalating across channels'),
  CASE_STAGE_ESCALATION: c('Vụ việc đã sang giai đoạn nặng hơn', 'The case has moved to a later stage'),
  CASE_REPEATED_CONTACT: c('Liên lạc lặp lại nhiều lần', 'Repeated contact'),
};

// ═══════════════ daKiem — nguồn đã đọc được ═══════════════

export const DA_KIEM: Record<string, Cap> = {
  van_ban: c('văn bản bác gửi', 'the text you sent'),
  anh_ocr: c('chữ trong ảnh', 'text in the image'),
  tep_pdf: c('chữ trong tệp PDF', 'text in the PDF file'),
  url: c('đường dẫn trong nội dung', 'the link in the content'),
  thong_bao_tin_nhan: c('thông báo tin nhắn', 'the message notification'),
  bo_hoi_nhanh: c('câu trả lời của bác', 'your answers'),
  nguoi_than_xac_nhan: c('trả lời của người thân', 'your family member’s reply'),
  // ⚠️ "lời bác kể", KHÔNG phải "cuộc gọi". Khoan Đã nghe micro, không nghe
  // được cuộc gọi — Android chặn từ bản 10, và §15.9.1 giữ nguyên
  // `chua_nghe_duoc_cuoc_goi` trong chuaKiem không ngoại lệ.
  ghi_am: c('lời bác vừa kể', 'what you just told me'),
};

// ═══════════════ chuaKiem — §4.3, thứ KHÔNG kiểm được ═══════════════
//
// ⚠️ ĐÂY LÀ DẠNG LỖI ĐẶC TRƯNG CỦA SẢN PHẨM NÀY.
// "KHÔNG KIỂM ĐƯỢC" ≠ "ĐÃ KIỂM, KHÔNG THẤY GÌ". Câu chữ ở đây phải nói ra
// giới hạn, không được nghe như một lời trấn an.
//
// ⚠️ HAI MÃ CUỐI TRÔNG GIỐNG NHAU NHƯNG NGƯỢC NHAU. Đừng viết câu giống nhau:
//   chua_lien_lac_duoc_nguoi_than  — ĐÃ hỏi mà không ai đáp. Im lặng CÓ nghĩa.
//   chua_thay_yeu_cau_da_xac_thuc  — CHƯA ai hỏi ai cả. Bình thường.

export const CHUA_KIEM: Record<string, Cap> = {
  /**
   * §4.3 — CÓ BẢN APK NHƯNG KHÔNG XEM ĐƯỢC TRẠNG THÁI MÁY.
   * Khác hẳn "đã xem, máy không có gì lạ" — và cũng khác bản web, nơi trường
   * này không được gửi đi chút nào.
   */
  chua_xem_duoc_trang_thai_may: c(
    'Cháu chưa xem được trong máy có ứng dụng nào bấm thay bác không',
    'Could not check whether any app can tap on your behalf',
  ),

  chua_nghe_duoc_cuoc_goi: c(
    'Khoan Đã chưa nghe được cuộc gọi',
    'Khoan Đã could not hear the call',
  ),
  khong_doc_duoc_anh: c(
    'Khoan Đã chưa đọc được chữ trong ảnh',
    'Khoan Đã could not read the text in the image',
  ),
  // Tệp PDF: mỗi cách không đọc được là một câu riêng, vì việc bác làm tiếp khác nhau.
  pdf_qua_lon: c('Tệp PDF quá lớn, cháu chưa đọc được', 'The PDF is too large, so I have not read it'),
  pdf_hong: c('Cháu chưa mở được tệp PDF này', 'I could not open this PDF'),
  pdf_bi_khoa: c('Tệp PDF có khoá, cháu chưa đọc được bên trong', 'The PDF is locked, so I have not read what is inside'),
  pdf_khong_co_chu: c('Tệp PDF chỉ có ảnh, cháu chưa đọc được chữ. Bác chụp lại trang đó rồi gửi ảnh nhé', 'This PDF only holds pictures, so I could not read the text. Please send a photo of the page'),
  pdf_chi_doc_mot_phan: c('Cháu chưa đọc hết tệp PDF này', 'I have not read all of this PDF'),
  pdf_chua_kiem_chu_ky: c('Tệp có chữ ký số, cháu chưa kiểm được chữ ký đó là của ai', 'The file has a digital signature; I could not check whose it is'),
  qr_khong_ghi_ten_nguoi_nhan: c('Mã QR không ghi tên người nhận, cháu chưa đối được với nơi bác được bảo', 'The QR code does not name the receiver, so I could not match it with who they claim to be'),
  // Hai mã của màn Soi đường link (29/12/2026).
  chua_xem_ben_trong_trang: c('Bên trong trang có gì', 'What is inside the page'),
  nguon_chua_doi_chieu: c('Có danh sách trang lừa chưa đối chiếu được', 'One of the scam-site lists could not be checked'),
  khong_mo_duoc_link: c(
    'Khoan Đã chưa mở được đường dẫn',
    'Khoan Đã could not open the link',
  ),
  ai_khong_phan_hoi: c(
    'Lượt này AI không trả lời được',
    'The AI layer did not respond this time',
  ),
  ai_khong_chay: c(
    'Lượt này không có AI đọc nội dung',
    'No AI read the content this time',
  ),
  // Bộ luật viết cho tiếng Việt, tiếng Anh. Tiếng khác mà không có AI thì mới đọc được sơ sơ, phải nói ra.
  tin_tieng_nuoc_ngoai: c(
    'Tin này viết bằng tiếng nước ngoài, cháu mới đọc được một phần',
    'This message is in another language, so only part of it was checked',
  ),
  khong_nghe_duoc_ghi_am: c(
    'Cháu nghe chưa rõ đoạn bác vừa nói',
    'I could not hear that clearly',
  ),
  noi_dung_qua_dai: c(
    'Nội dung quá dài, Khoan Đã chưa đọc hết',
    'The content was too long to read in full',
  ),
  /*
   * §4.3 — QUÁ NGẮN ĐỂ KẾT LUẬN, ĐỐI XỨNG VỚI QUÁ DÀI Ở TRÊN.
   * Đo 20/8/2026: người dùng gõ "police told me bank 50$" và nhận về "Chưa thấy
   * dấu hiệu rủi ro" — đọc thành "cháu đã xem và thấy ổn", trong khi sự thật là
   * không đủ chữ để xem. Câu này hiện cùng cỡ chữ với nhãn (§HĐ luật 3).
   */
  noi_dung_qua_ngan: c(
    'Bác kể thêm vài câu nữa thì cháu mới đủ để kiểm',
    'Tell me a bit more — that is not enough to check yet',
  ),
  chi_doc_duoc_mot_phan_tin: c(
    'Khoan Đã chỉ đọc được một phần tin nhắn',
    'Khoan Đã could only read part of the message',
  ),
  thong_bao_khong_co_noi_dung: c(
    'Thông báo không kèm nội dung để đọc',
    'The notification carried no readable content',
  ),
  thong_bao_da_bi_xoa: c(
    'Thông báo đã bị xoá trước khi đọc',
    'The notification was deleted before it could be read',
  ),
  chua_lien_lac_duoc_nguoi_than: c(
    'Đã hỏi người thân nhưng chưa ai trả lời',
    'Your family member was asked but has not replied',
  ),
  chua_thay_yeu_cau_da_xac_thuc: c(
    'Khoan Đã chưa tìm thấy yêu cầu đã xác thực nào',
    'Khoan Đã has not found a verified request',
  ),

  /**
   * ⚠️ MÃ NÀY DO FRONTEND TỰ ĐẶT, KHÔNG ĐẾN TỪ MÁY CHỦ — và đó chính là lý do
   * nó tồn tại. Khi `fetch` không đi được thì máy chủ chưa hề nghe thấy gì, nên
   * không có `chuaKiem` nào để mà đọc. Nếu màn hình im lặng ở đúng lúc đó, người
   * dùng sẽ đọc màn trống thành "kiểm rồi, không sao" — đúng dạng lỗi §4.3.
   *
   * Nó KHÔNG được gửi lên máy chủ và KHÔNG nằm trong `ma-hop-dong.json`.
   */
  khong_goi_duoc_may_chu: c(
    'Máy chưa gửi được nội dung này đi kiểm',
    'This could not be sent for checking',
  ),

  /**
   * ─── Nguồn đầu vào thứ sáu: ghi âm nghe trên máy ───
   *
   * ⚠️ BỐN CA HỎNG, BỐN CÂU KHÁC NHAU. Viết chung một câu là gộp mất thông tin
   * bác cần để biết phải làm gì tiếp: máy chưa có bộ nghe thì đi tải, không có
   * tiếng nói thì nói to hơn, nghe cụt thì nói lại đoạn sau.
   *
   * ⚠️ Và không câu nào được nghe như một lời trấn an. Đây là §4.3: chúng nói
   * ra GIỚI HẠN, không nói "không sao đâu".
   */
  chua_tai_xong_model_nghe: c(
    'Máy bác chưa có bộ nghe tiếng Việt nên cháu chưa nghe được',
    'Your device has no on-device recogniser, so I could not listen',
  ),
  ghi_am_khong_co_tieng_noi: c(
    'Cháu không nghe thấy tiếng nói nào',
    'I did not hear any speech',
  ),
  chi_nghe_duoc_phan_dau: c(
    'Cháu chỉ nghe được đoạn đầu',
    'I only caught the beginning',
  ),
  /**
   * ⚠️ CA §4.3 TINH TẾ NHẤT CỦA CẢ TÍNH NĂNG GHI ÂM.
   *
   * Bộ nghe của Android không bắt buộc trả điểm tin cậy, và bộ nghe trên máy
   * thường bỏ trống. Lúc đó CÓ chữ nhưng KHÔNG có số đo — và câu ở đây phải nói
   * đúng CẢ HAI VẾ.
   *
   * Viết thành "nghe chưa rõ" là nói sai: rõ ràng đã giải mã ra chữ.
   * Bỏ trống là nói sai kiểu khác: người dùng tưởng đã kiểm xong.
   */
  ghi_am_khong_do_duoc_do_tin_cay: c(
    'Cháu nghe ra chữ, nhưng máy không cho biết nghe có chuẩn không',
    'I got the words, but the device did not report how accurate they are',
  ),
  khong_doc_duoc_quyen_ung_dung: c(
    'Chưa đọc được quyền của ứng dụng vừa cài trên máy',
    'Could not read permissions of the newly installed app',
  ),
};

// ═══════════════ AI chạy ở đâu — §11 minh bạch ═══════════════
//
// ⚠️ CÂU CHỮ Ở ĐÂY NÓI VỀ MỘT SỰ THẬT KIỂM ĐƯỢC, KHÔNG PHẢI MỘT LỜI QUẢNG CÁO.
// `/api/suc-khoe` đọc thẳng cấu hình đang chạy. Nếu máy chủ đang gọi ra ngoài
// mà màn hình nói "chạy trên máy" thì đó là lời khai SAI — tệ hơn lời khai
// THIẾU, vì người dùng dựa vào nó để quyết định có gõ nội dung nhạy cảm hay không.

export const NOI_CHAY_AI: Record<string, Cap> = {
  /**
   * ⚠️ HAI CÂU NÀY TRÔNG GIỐNG NHAU NHƯNG NÓI HAI CHUYỆN KHÁC HẲN.
   * Một cái nói nội dung KHÔNG RỜI MÁY. Cái kia chỉ nói nó KHÔNG SANG CÔNG TY
   * KHÁC — nó vẫn rời khỏi điện thoại của bác để tới máy chủ. Dùng nhầm câu
   * mạnh cho trường hợp yếu là hứa một thứ không có thật.
   */
  tren_may_nguoi_dung: c(
    'AI chạy ngay trên máy này — nội dung không rời khỏi máy',
    'The AI runs on this machine — nothing leaves the device',
  ),
  tren_may_chu_tu_van_hanh: c(
    'AI chạy trên máy chủ của Khoan Đã — nội dung không gửi cho công ty nào khác',
    'The AI runs on Khoan Đã’s own server — nothing is sent to any other company',
  ),
  gateway: c(
    'Nội dung được gửi tới máy chủ AI để đọc',
    'The content is sent to an AI server to be read',
  ),
  gemini: c(
    'Nội dung được gửi tới máy chủ AI để đọc',
    'The content is sent to an AI server to be read',
  ),
  khong_chay: c(
    'Lượt này không có AI đọc nội dung',
    'No AI read the content this time',
  ),
};

// ═══════════════ Tin lừa đảo lấy từ báo — §11 · §4.3 ═══════════════
//
// ⚠️ "CHƯA LẤY ĐƯỢC TIN" KHÁC "KHÔNG CÓ TIN NÀO".
// Mất mạng, báo đổi địa chỉ, đường hầm chết — cả ba đều cho danh sách rỗng.
// Màn hình rỗng mà im lặng sẽ được đọc thành "dạo này ít lừa đảo".

export const CHUA_LAY_TIN: Record<string, Cap> = {
  khong_lay_duoc_tin_moi: c(
    'Lúc này chưa lấy được tin mới từ các báo',
    'Could not fetch fresh news from the papers right now',
  ),
  khong_lay_duoc_mot_so_bao: c(
    'Có báo chưa trả lời, nên danh sách này còn thiếu',
    'Some papers did not respond, so this list is incomplete',
  ),
};

// ═══════════════ Họ kịch bản ═══════════════

export const HO_KICH_BAN: Record<string, Cap> = {
  gia_danh_cong_an: c('giả danh công an', 'police impersonation'),
  gia_danh_co_quan_thue: c('giả danh cơ quan thuế', 'tax office impersonation'),
  gia_danh_ngan_hang: c('giả danh ngân hàng', 'bank impersonation'),
  gia_danh_ho_tro_ky_thuat: c('giả danh hỗ trợ kỹ thuật', 'tech support impersonation'),
  gia_danh_ho_tro_lay_lai_tien: c('giả danh bên lấy lại tiền', 'recovery service impersonation'),
  gia_danh_nguoi_than: c('giả danh người thân', 'family impersonation'),
  bao_tin_nguoi_than_gap_nan: c('báo tin người thân gặp nạn', 'family emergency claim'),
  tai_khoan_nguoi_than_bi_chiem: c('tài khoản người thân bị chiếm', 'hijacked contact account'),
  gia_danh_giao_hang: c('giả danh bên giao hàng', 'delivery impersonation'),
  gia_danh_dich_vu_thiet_yeu: c('giả danh điện nước viễn thông', 'utility impersonation'),
  gia_danh_tuyen_dung: c('giả danh bên tuyển dụng', 'fake job offer'),
  lua_lay_lai_tien: c('lừa lấy lại tiền', 'recovery scam'),
  chiem_quyen_thiet_bi: c('chiếm quyền thiết bị', 'device takeover'),
  du_dau_tu_loi_nhuan_cao: c('dụ đầu tư lợi nhuận cao', 'high-return investment lure'),
  lua_tinh_cam: c('lừa tình cảm', 'romance scam'),
  // Họ theo THỦ ĐOẠN — 23/12/2026, xem HO_THEO_THU_DOAN ở pipeline.js.
  tong_tien_hinh_anh: c('tống tiền bằng hình ảnh, clip', 'blackmail with photos or videos'),
  gia_vo_chuyen_nham: c('giả vờ chuyển nhầm tiền', 'fake mistaken transfer'),
  chiem_sim: c('dụ đổi SIM, chuyển hướng cuộc gọi', 'SIM swap or call forwarding'),
  thue_muon_tai_khoan: c('thuê, mượn tài khoản ngân hàng', 'renting or borrowing your bank account'),
  trung_thuong_nhan_qua: c('báo trúng thưởng, tặng quà', 'prize or free gift lure'),
  xin_ma_mat_khau: c('xin mã, mật khẩu hoặc số thẻ', 'asking for codes, passwords or card numbers'),
  tai_khoan_tam_giu_gia: c('dụ chuyển vào “tài khoản tạm giữ”', 'fake “holding account” transfer'),
  bat_mua_the_cao: c('bắt mua thẻ cào, thẻ quà tặng', 'demanding gift cards or top-up cards'),
  doi_tien_truoc: c('đòi cọc hoặc phí trước', 'asking for a deposit or fee up front'),
  duong_dan_mao_ten: c('đường dẫn mạo tên thương hiệu', 'link posing as a known brand'),
  quang_cao_chua_benh: c('quảng cáo chữa bệnh thần kỳ', 'miracle cure advertising'),
  dat_hang_mua_ho: c('đặt hàng rồi nhờ ứng tiền mua hộ', 'big order that asks you to pay another supplier'),
  doi_tien_cung_giai_han: c('đòi tiền cúng, giải hạn', 'asking for money to lift bad luck'),
  dan_vao_link_la: c('dẫn vào một đường link lạ', 'leading you to an unknown link'),
  chao_moi_qua_tot: c('lời mời tốt bất thường', 'an offer that looks too good'),
  nguoi_la_lam_quen: c('số lạ bắt chuyện hoặc báo đổi số', 'an unknown number starting a chat or saying they changed numbers'),
  hang_khong_dat: c('gói hàng bác không đặt', 'a parcel you did not order'),
  bien_lai_gia: c('đưa ảnh biên lai khi tiền chưa về', 'a payment screenshot before the money arrives'),
  keu_goi_tu_thien: c('kêu gọi từ thiện chưa rõ nơi nhận', 'a charity appeal with no clear recipient'),
};

// ═══════════════ MỘT ĐIỀU CẦN NHỚ, theo họ kịch bản — 23/12/2026 ═══════════════
//
// Một sự thật ngắn về đúng kiểu lừa vừa gặp, để bác nhớ cho lần sau. Chỉ hiện ở mức
// CAO / NGHI_NGO. ⚠️ Nói về CÁCH LÀM VIỆC THẬT, không buộc tội người đang gọi (§11).

export const SU_THAT_THEO_HO: Record<string, Cap> = {
  gia_danh_cong_an: c('Công an không làm việc vụ án qua điện thoại, và không bảo ai chuyển tiền để kiểm tra.', 'Police do not handle cases over the phone, and never ask anyone to transfer money to be checked.'),
  gia_danh_co_quan_thue: c('Cơ quan thuế không thu thuế vào tài khoản cá nhân của ai.', 'Tax offices do not collect tax into anyone’s personal account.'),
  gia_danh_ngan_hang: c('Ngân hàng không bao giờ hỏi mật khẩu hay mã OTP của bác.', 'Banks never ask for your password or one-time code.'),
  gia_danh_ho_tro_ky_thuat: c('Hãng máy không tự gọi tới để báo máy bác có vi-rút.', 'Device makers do not call you out of the blue about a virus.'),
  gia_danh_ho_tro_lay_lai_tien: c('Công an không thu phí để tìm lại tiền cho người bị lừa.', 'Police do not charge a fee to look for money lost in a scam.'),
  lua_lay_lai_tien: c('Công an không thu phí để tìm lại tiền cho người bị lừa.', 'Police do not charge a fee to look for money lost in a scam.'),
  gia_danh_nguoi_than: c('Giọng nói và hình ảnh đều làm giả được. Bác gọi lại số cũ của người đó.', 'Voices and video can be faked. Call that person back on the number you already have.'),
  bao_tin_nguoi_than_gap_nan: c('Bệnh viện cấp cứu trước, không chờ người nhà chuyển tiền rồi mới cứu.', 'Hospitals give emergency care first. They do not wait for a transfer.'),
  tai_khoan_nguoi_than_bi_chiem: c('Người khác có thể đang cầm tài khoản Zalo, Facebook của người quen mà nhắn cho bác.', 'Someone else may be using your friend’s Zalo or Facebook account to message you.'),
  gia_danh_giao_hang: c('Không đặt hàng thì bác không phải trả đồng nào.', 'If you did not order it, you owe nothing.'),
  gia_danh_dich_vu_thiet_yeu: c('Bên điện, nước, nhà mạng không cần bác cài ứng dụng từ đường dẫn trong tin nhắn.', 'Power, water and phone companies do not need you to install an app from a link in a message.'),
  gia_danh_tuyen_dung: c('Đi làm là được trả tiền, không phải nộp tiền trước.', 'A job pays you. You do not pay first.'),
  chiem_quyen_thiet_bi: c('Ai điều khiển được máy của bác là mở được cả ngân hàng trong máy.', 'Anyone who can control your phone can also open the bank app on it.'),
  du_dau_tu_loi_nhuan_cao: c('Không có chỗ nào vừa lãi cao vừa chắc chắn giữ được vốn.', 'No investment offers both high returns and guaranteed capital.'),
  lua_tinh_cam: c('Chưa gặp mặt lần nào mà đã hỏi tiền thì bác khoan đưa, dù lý do nghe rất thương.', 'If you have never met and they ask for money, hold off, however touching the story.'),
  tong_tien_hinh_anh: c('Trả một lần rồi họ thường đòi tiếp. Bác giữ tin nhắn lại để báo công an.', 'Paying once usually brings more demands. Keep the messages and report to the police.'),
  gia_vo_chuyen_nham: c('Chuyển nhầm thật thì ngân hàng đứng ra xử lý. Bác không phải tự chuyển lại.', 'For a real mistaken transfer, the banks sort it out. You do not have to send it back yourself.'),
  chiem_sim: c('Mất SIM là mất chỗ nhận mã ngân hàng. Đổi SIM thì bác ra cửa hàng nhà mạng.', 'Losing your SIM means losing where bank codes arrive. Change a SIM only at the phone company’s shop.'),
  thue_muon_tai_khoan: c('Tài khoản đứng tên bác thì bác có thể phải chịu trách nhiệm, kể cả khi người khác dùng.', 'An account in your name can be your responsibility even when someone else uses it.'),
  trung_thuong_nhan_qua: c('Quà tặng thật không bắt bác chuyển tiền trước cho người lạ.', 'A real gift does not require you to send money to a stranger first.'),
  xin_ma_mat_khau: c('Mã gửi về máy là chìa khoá tài khoản. Không nhân viên nào cần bác đọc mã đó.', 'A code sent to your phone is the key to your account. No staff member needs you to read it out.'),
  tai_khoan_tam_giu_gia: c('Không cơ quan nào giữ hộ tiền của dân qua một tài khoản đọc trên điện thoại.', 'No authority looks after your money through an account number given over the phone.'),
  bat_mua_the_cao: c('Không cơ quan nào thu tiền bằng thẻ cào.', 'No authority collects payment in top-up cards.'),
  doi_tien_truoc: c('Tiền cọc đã chuyển cho người lạ thì rất khó đòi lại.', 'A deposit sent to a stranger is very hard to get back.'),
  duong_dan_mao_ten: c('Tên thương hiệu trong đường dẫn thì ai cũng viết được. Bác mở ứng dụng có sẵn trong máy.', 'Anyone can put a brand name in a link. Open the app already on your phone instead.'),
  quang_cao_chua_benh: c('Bác hỏi bác sĩ đang khám cho mình trước khi mua hoặc đổi thuốc.', 'Ask your own doctor before buying or changing any medicine.'),
  dat_hang_mua_ho: c('Khách mua hàng thật tự trả tiền hàng của họ, không nhờ người bán ứng tiền mua hộ.', 'Real customers pay for their own goods. They do not ask a seller to pay for them.'),
  doi_tien_cung_giai_han: c('Đi lễ là tuỳ lòng. Ai doạ gặp hoạ để đòi tiền thì bác khoan đưa.', 'Offerings are a personal choice. If someone threatens bad luck to get money, hold off.'),
  dan_vao_link_la: c('Bác không cần bấm link. Mở ứng dụng có sẵn trong máy là xem được tài khoản.', 'If something is wrong with an account, the app already on your phone will show it. You do not need the link in the message.'),
  chao_moi_qua_tot: c('Lời mời thật vẫn còn đó vào ngày mai. Bác cứ hỏi người nhà trước đã.', 'A real offer will still be there tomorrow. Ask your family first.'),
  nguoi_la_lam_quen: c('Ai báo đổi số thì bác gọi lại số cũ đã lưu. Người quen thật sẽ không phiền vì chuyện đó.', 'If someone says they have a new number, call the old one you saved. A real friend will not mind.'),
  hang_khong_dat: c('Hàng mình không đặt thì bác có quyền không nhận và không trả tiền.', 'If you did not order it, you can refuse it and pay nothing.'),
  bien_lai_gia: c('Ảnh biên lai chưa phải là tiền. Bác thấy tiền về tài khoản mình rồi hẵng giao hàng.', 'A screenshot is not money. Wait until the balance in your own banking app goes up before handing anything over.'),
  keu_goi_tu_thien: c('Muốn giúp thì bác gửi qua phường, bệnh viện hoặc hội mà bác tự tìm được số.', 'If you want to help, give through the ward office, the hospital or a charity whose number you looked up yourself.'),
};

/** Khối "câu đáng ngờ trong tin" — components/CauDangNgo.tsx. */
export const CAU_DANG_NGO: Record<string, Cap> = {
  TIEU_DE: c('Xem câu nào đáng ngờ', 'See which sentences look suspicious'),
  DIEU_CAN_NHO: c('Một điều cần nhớ', 'One thing to remember'),
  DANG_TIM: c('Đang tìm câu đáng ngờ…', 'Looking for the sentences…'),
  KHONG_HOI_DUOC: c('Lúc này chưa chỉ ra được câu nào vì mất kết nối. Kết quả ở trên vẫn giữ nguyên.', 'Could not point out the sentences because the connection failed. The result above still stands.'),
  CHUA_CHI_DUOC: c('Chưa chỉ ra được đúng câu nào. Kết quả ở trên vẫn giữ nguyên.', 'Could not point to an exact sentence. The result above still stands.'),
  CAU_KHAC: c('Câu không có ở đây vẫn có thể có vấn đề.', 'Sentences not listed here may still be a problem.'),
};

// ═══════════════ §16.1 — bước kịch bản đi tiếp ═══════════════
//
// ⚠️ ĐÂY LÀ CHỖ TÍNH NĂNG NÀY DỄ TRƯỢT §11 NHẤT, vì bản chất nó đang liệt kê
// các bước. Khung câu BẮT BUỘC là "kịch bản này THƯỜNG đi tiếp như sau", và mỗi
// dòng bắt đầu bằng "Họ thường…" — KHÔNG phải "Họ SẼ…", KHÔNG phải "Chắc chắn".
// Và tuyệt đối không dòng nào nói một dấu hiệu là VẮNG MẶT.

export const KHUNG_KICH_BAN: Cap = c(
  'Kịch bản này thường đi tiếp như sau',
  'This scenario usually continues like this',
);

export const KET_KICH_BAN: Cap = c(
  'Nếu bác nghe thấy đúng những câu này, thì bác đã có câu trả lời rồi.',
  'If you hear exactly these things, you already have your answer.',
);

export const MA_BUOC: Record<string, Cap> = {
  BAO_CO_KIEN_HANG: c('Họ thường nói có kiện hàng gửi cho bác', 'They usually say a parcel is waiting for you'),
  BAO_DOI_SO_DIEN_THOAI: c('Họ thường nói vừa đổi số điện thoại', 'They usually say they changed their phone number'),
  BAO_MAY_NHIEM_VIRUS: c('Họ thường nói máy bác nhiễm vi-rút', 'They usually say your device is infected'),
  BAO_TAI_KHOAN_CO_GIAO_DICH_LA: c('Họ thường nói tài khoản có giao dịch lạ', 'They usually say your account had an odd transaction'),
  BAO_TRUNG_THUONG_NHAN_QUA: c('Họ thường báo bác trúng thưởng hoặc được tặng quà', 'They usually say you won a prize or a free gift'),
  NOI_DA_CHUYEN_NHAM_TIEN: c('Họ thường nói đã chuyển nhầm tiền cho bác', 'They usually say they sent you money by mistake'),
  DOI_CHUYEN_TRA_TAI_KHOAN_KHAC: c('Họ thường đòi trả lại vào một tài khoản KHÁC', 'They usually ask you to return it to a DIFFERENT account'),
  DOA_PHAT_TAN_HINH_ANH: c('Họ thường doạ gửi hình ảnh, clip cho người quen của bác', 'They usually threaten to send photos or videos to people you know'),
  BAT_GIU_MAY_LIEN_TUC: c('Họ thường bắt bác giữ máy, không cho tắt', 'They usually insist you stay on the line'),
  CAM_KET_LOI_NHUAN_BAO_TOAN_VON: c('Họ thường cam kết lợi nhuận và bảo toàn vốn', 'They usually guarantee profit and protected capital'),
  CAM_KE_CHO_NGUOI_NHA: c('Họ thường cấm bác kể cho người nhà', 'They usually forbid you from telling family'),
  CHO_LAM_NHIEM_VU_NHO_TRA_TIEN_THAT: c('Họ thường cho làm vài việc nhỏ và trả tiền thật', 'They usually let you do small tasks and pay you for real'),
  DAT_HAN_CHOT_RAT_GAP: c('Họ thường đặt một hạn chót rất gấp', 'They usually set a very tight deadline'),
  DOA_BAT_GIU_KHOI_TO: c('Họ thường doạ bắt giữ hoặc khởi tố', 'They usually threaten arrest or prosecution'),
  DOA_KHOA_TAI_KHOAN: c('Họ thường doạ khoá tài khoản', 'They usually threaten to lock your account'),
  DOI_CAI_UNG_DUNG_DIEU_KHIEN_TU_XA: c('Họ thường đòi bác cài ứng dụng điều khiển từ xa', 'They usually ask you to install remote-control software'),
  DOI_CAI_UNG_DUNG_THEO_DUONG_DAN: c('Họ thường đòi bác cài ứng dụng theo đường dẫn họ gửi', 'They usually ask you to install an app from their link'),
  DOI_CHIA_SE_MAN_HINH_NGAN_HANG: c('Họ thường đòi bác chia sẻ màn hình khi mở app ngân hàng', 'They usually ask you to share your screen while banking'),
  DOI_CHUYEN_SANG_TAI_KHOAN_AN_TOAN: c('Họ thường đòi bác chuyển sang một “tài khoản an toàn”', 'They usually ask you to move money to a “safe account”'),
  DOI_CHUYEN_TIEN_TAI_KHOAN_LA: c('Họ thường đòi chuyển tiền vào một tài khoản lạ', 'They usually ask for a transfer to an unfamiliar account'),
  DOI_DANG_NHAP_QUA_DUONG_DAN: c('Họ thường đòi bác đăng nhập qua đường dẫn họ gửi', 'They usually ask you to log in through their link'),
  DOI_DOC_MA_XAC_MINH: c('Họ thường đòi bác đọc mã vừa nhận được', 'They usually ask you to read out the code you just received'),
  DOI_GIAO_TIEN_MAT_TAN_NHA: c('Họ thường hẹn tới tận nhà nhận tiền mặt', 'They usually arrange to collect cash at your home'),
  DOI_MUA_THE_CAO: c('Họ thường đòi bác mua thẻ cào rồi đọc mã', 'They usually ask you to buy scratch cards and read the codes'),
  DOI_NANG_GOI_DE_TANG_HOA_HONG: c('Họ thường đòi nâng gói để tăng hoa hồng', 'They usually ask you to upgrade for higher commission'),
  DOI_NAP_LAI_VI_THAO_TAC_SAI: c('Họ thường nói bác thao tác sai và đòi nạp lại', 'They usually say you made a mistake and ask you to pay again'),
  DOI_NAP_THEM_DE_RUT_DUOC: c('Họ thường đòi nạp thêm thì mới rút được', 'They usually ask for more money before you can withdraw'),
  DOI_NAP_VON_BAN_DAU: c('Họ thường đòi nạp một khoản vốn ban đầu', 'They usually ask for an initial deposit'),
  DOI_NOP_THUE_PHI_DE_RUT: c('Họ thường đòi nộp thuế hoặc phí thì mới rút được', 'They usually ask for tax or fees before releasing money'),
  DOI_PHI_UNG_TRUOC: c('Họ thường đòi một khoản phí ứng trước', 'They usually ask for a fee up front'),
  DOI_RUT_TIEN_MAT_TAI_ATM: c('Họ thường đòi bác ra cây ATM rút tiền mặt', 'They usually ask you to withdraw cash at an ATM'),
  DOI_SO_THE_VA_MA_CVV: c('Họ thường đòi số thẻ và ba số ở mặt sau', 'They usually ask for your card number and the three digits on the back'),
  KE_CHUYEN_KHAN_CAP: c('Họ thường kể một chuyện khẩn cấp', 'They usually tell an urgent story'),
  MOI_VAO_NHOM_LOP_HOC: c('Họ thường mời bác vào một nhóm hoặc lớp học', 'They usually invite you into a group or class'),
  MOI_VIEC_NHE_LUONG_CAO: c('Họ thường mời một công việc nhẹ, lương cao', 'They usually offer easy work with high pay'),
  NHAC_LAI_VU_DA_BI_LUA: c('Họ thường nhắc lại vụ bác từng bị lừa', 'They usually bring up a scam you fell for before'),
  NHAN_MINH_LA_NGUOI_QUEN: c('Họ thường nhận mình là người quen', 'They usually claim to be someone you know'),
  NHO_QUET_MA_QR: c('Họ thường nhờ bác quét một mã QR', 'They usually ask you to scan a QR code'),
  NOI_BAC_DANG_BI_DIEU_TRA: c('Họ thường nói bác đang bị điều tra', 'They usually say you are under investigation'),
  NOI_DA_TIM_THAY_TIEN: c('Họ thường nói đã tìm thấy số tiền bác mất', 'They usually say they found the money you lost'),
  NOI_HANG_BI_GIU_O_KHO: c('Họ thường nói hàng đang bị giữ ở kho', 'They usually say the parcel is held at a depot'),
  TU_XUNG_CO_QUAN_TO_TUNG: c('Họ thường tự xưng là công an hoặc viện kiểm sát', 'They usually claim to be police or prosecutors'),
  TU_XUNG_HO_TRO_KY_THUAT: c('Họ thường tự xưng là hỗ trợ kỹ thuật', 'They usually claim to be technical support'),
  TU_XUNG_NHAN_VIEN_NGAN_HANG: c('Họ thường tự xưng là nhân viên ngân hàng', 'They usually claim to work for a bank'),
  XAY_DUNG_TINH_CAM_TU_XA: c('Họ thường xây dựng tình cảm từ xa một thời gian', 'They usually build a relationship from a distance first'),
  BAO_SIM_SAP_BI_KHOA: c('Họ thường báo SIM sắp bị khoá hoặc cần nâng cấp', 'They usually say your SIM will be locked or needs an upgrade'),
  DOI_SOAN_TIN_DOI_SIM: c('Họ thường đòi bác soạn tin hoặc bấm số theo lời họ', 'They usually ask you to send a text or dial a code they give you'),
  MOI_CHO_THUE_TAI_KHOAN: c('Họ thường trả tiền để dùng tài khoản đứng tên bác', 'They usually offer money to use an account in your name'),
  DOI_GIAO_THE_VA_MAT_KHAU: c('Họ thường đòi bác đưa thẻ, SIM hoặc mật khẩu', 'They usually ask you to hand over the card, SIM or password'),
  DAT_DON_HANG_LON: c('Họ thường đặt một đơn hàng rất lớn', 'They usually place a very large order'),
  NHO_UNG_TIEN_MUA_HO: c('Họ thường nhờ bác ứng tiền mua hộ thứ khác ở một chỗ họ chỉ', 'They usually ask you to pay for something else at a supplier they name'),
  NOI_BAC_GAP_VAN_HAN: c('Họ thường nói nhà bác gặp vận hạn', 'They usually say your family faces bad luck'),
  DOI_TIEN_LAM_LE: c('Họ thường đòi tiền làm lễ', 'They usually ask for money for a ritual'),
  BAO_TAI_KHOAN_HAY_DON_HANG_CO_CHUYEN: c('Họ thường báo tài khoản, đơn hàng hoặc điểm thưởng có chuyện', 'They usually say something is wrong with an account, order or reward'),
  HOI_CHUYEN_NHA_CUA: c('Họ thường hỏi bác sống với ai, nhà ở đâu', 'They usually ask who you live with and where'),
  NHO_VAY_TIEN_SAU_KHI_QUEN: c('Họ thường nhờ vay tiền sau khi đã quen', 'They usually ask to borrow money once you know each other'),
  GIAO_HANG_KHONG_DAT: c('Họ thường giao một gói hàng bác không nhớ đã đặt', 'They usually deliver a parcel you do not remember ordering'),
  DOI_TRA_TIEN_THU_HO: c('Họ thường đòi trả tiền rồi mới cho mở hàng', 'They usually want payment before you open it'),
  GUI_ANH_BIEN_LAI: c('Họ thường gửi ảnh chụp biên lai chuyển tiền', 'They usually send a picture of a payment receipt'),
  GIUC_GIAO_HANG_NGAY: c('Họ thường giục giao hàng khi tiền chưa về', 'They usually rush you to hand over goods before the money arrives'),
  KE_HOAN_CANH_THUONG_TAM: c('Họ thường kể một hoàn cảnh rất thương tâm', 'They usually tell a very sad story'),
  XIN_GOP_TIEN_QUA_MA_QR: c('Họ thường xin góp tiền qua mã QR hoặc số tài khoản riêng', 'They usually ask for money through a QR code or a private account'),
  XIN_DUNG_KE_CHO_NGUOI_KHAC: c('Họ thường xin bác đừng kể cho ai', 'They usually ask you not to tell anyone'),
};

// ═══════════════ §2B.5 — bảo vệ 72 giờ (RECOVERY) ═══════════════
//
// Màn người dùng đọc LÚC VỪA MẤT TIỀN. §11: không hứa lấy lại được tiền — dùng
// khung "các bước làm TĂNG KHẢ NĂNG xử lý". Mã lấy từ
// `backend/src/analysis/recovery-adapters.js` — BUOC_CHUNG (9) + buocRieng
// của từng nước (VN: 3). `maBuocHopLe()` đã chặn cụm hứa hẹn ở tầng backend;
// đây chỉ là câu hiển thị, không phải hàng rào thứ hai.

export const KHUNG_PHUC_HOI: Cap = c(
  'Những bước sau làm TĂNG khả năng xử lý — không ai hứa lấy lại được tiền',
  'These steps increase the chance of a resolution — no one can promise your money back',
);

export const BUOC_PHUC_HOI: Record<string, Cap> = {
  // ── Bước chung, mọi nước ──
  ngung_moi_lien_lac_voi_ben_kia: c(
    'Ngừng mọi liên lạc với bên kia — đừng nghe máy, đừng nhắn lại',
    'Stop all contact with them — do not answer calls or reply to messages',
  ),
  khong_chuyen_them_bat_ky_khoan_nao: c(
    'Không chuyển thêm bất kỳ khoản nào nữa, dù họ nói lý do gì',
    'Do not send any more money, no matter what reason they give',
  ),
  goi_ngan_hang_bang_so_in_tren_the: c(
    'Gọi ngay ngân hàng bằng số in trên thẻ hoặc mặt sau thẻ — không dùng số họ gửi',
    'Call your bank now using the number printed on your card — not a number they sent you',
  ),
  yeu_cau_ngan_hang_ghi_nhan_tra_soat: c(
    'Yêu cầu ngân hàng ghi nhận tra soát giao dịch',
    'Ask the bank to formally log a transaction dispute',
  ),
  chup_lai_toan_bo_tin_nhan_va_bien_lai: c(
    'Chụp lại toàn bộ tin nhắn, cuộc gọi và biên lai chuyển khoản',
    'Screenshot every message, call log, and transfer receipt',
  ),
  bao_cho_mot_nguoi_than: c(
    'Báo cho một người thân biết — đừng tự mình xử lý một mình',
    'Tell a family member — do not handle this alone',
  ),
  trinh_bao_co_quan_chuc_nang_dia_phuong: c(
    'Trình báo với cơ quan chức năng ở nơi bác cư trú',
    'Report to the local authorities where you live',
  ),
  doi_mat_khau_tren_thiet_bi_khac: c(
    'Đổi mật khẩu ngân hàng và email — làm trên MỘT THIẾT BỊ KHÁC, không phải máy vừa dùng',
    'Change your banking and email passwords — do this on a DIFFERENT device, not the one you just used',
  ),
  canh_giac_voi_ben_hua_lay_lai_tien: c(
    'Cảnh giác với bất kỳ ai tự xưng có thể giúp lấy lại tiền và đòi phí trước',
    'Be wary of anyone who claims they can recover your money for an upfront fee',
  ),
  // ── Bước riêng của Việt Nam ──
  gui_don_trinh_bao_cong_an_phuong_noi_cu_tru: c(
    'Gửi đơn trình báo tại công an phường/xã nơi bác cư trú',
    'File a report at the local police station where you live',
  ),
  yeu_cau_ngan_hang_phong_toa_tai_khoan_nhan: c(
    'Yêu cầu ngân hàng phong toả tài khoản đã NHẬN tiền của bác — gọi hotline của NGÂN HÀNG ĐÓ, không phải ngân hàng của bác',
    'Ask for the RECEIVING account to be frozen — call that bank\'s hotline, not your own bank',
  ),
  to_giac_qua_vneid_5_buoc: c(
    'Tố giác qua VNeID: mục Kiến nghị, phản ánh về an ninh trật tự — có thể theo dõi tiến độ xử lý',
    'Report via the VNeID app\'s security feedback section — you can track how it is being handled',
  ),
};

export const CANH_BAO_PHUC_HOI: Record<string, Cap> = {
  chua_biet_nguoi_dung_o_nuoc_nao: c(
    'Chưa biết bác đang ở nước nào, nên chỉ hiện được các bước chung',
    'We do not yet know which country you are in, so only the general steps are shown',
  ),
  nuoc_chua_duoc_duyet_chi_co_buoc_chung: c(
    'Nước này chưa có bước riêng đã kiểm chứng, chỉ hiện các bước chung',
    'This country has no verified local steps yet — only the general steps are shown',
  ),
  chua_xac_minh_duoc_so_tong_dai_dung_so_in_sau_the: c(
    'Khoan Đã chưa xác minh được số tổng đài nào — bác tự lấy số ở mặt sau thẻ ngân hàng',
    'Khoan Đã has not verified any hotline number — please use the number on the back of your bank card',
  ),
  danh_ba_chua_co_muc_nao_duoc_duyet: c(
    'Sổ danh bạ tổ chức đã xác minh hiện chưa có mục nào',
    'The verified organization directory currently has no entries',
  ),
};

// ═══════════════ Khoan Proof ═══════════════
//
// ⚠️ §11 — CHỈ NÓI AI ĐÃ KÝ. Tuyệt đối không nói yêu cầu tốt hay xấu.
// Tài khoản người con vẫn có thể bị chiếm quyền, VÀ dạng lạm dụng tài chính
// người cao tuổi phổ biến nhất là do NGƯỜI TRONG NHÀ gây ra — nên một chữ ký
// hợp lệ KHÔNG chứng minh yêu cầu là chính đáng.
//
// ❌ "Giao dịch an toàn"  ❌ "Yêu cầu này hợp lệ"  ❌ "Đã xác minh là người thân"

export const KET_QUA_PROOF: Record<string, Cap> = {
  YEU_CAU_DA_DUOC_KY_BOI_TAI_KHOAN: c(
    'Yêu cầu đã được ký bởi tài khoản của {ten}',
    'The request was signed by {ten}’s account',
  ),
  TAI_KHOAN_DA_KY_TU_CHOI_YEU_CAU: c(
    'Tài khoản của {ten} đã ký từ chối yêu cầu này',
    '{ten}’s account signed a refusal of this request',
  ),
  DANG_CHO_TAI_KHOAN_KIA_KY: c(
    'Đang chờ {ten} ký',
    'Waiting for {ten} to sign',
  ),
  CHUA_LIEN_LAC_DUOC_NGUOI_THAN: c(
    'Đã hỏi {ten} nhưng chưa nhận được trả lời',
    '{ten} was asked but has not replied',
  ),
  chua_thay_yeu_cau_da_xac_thuc: c(
    'Khoan Đã chưa tìm thấy yêu cầu đã xác thực từ {ten}.',
    'Khoan Đã has not found a verified request from {ten}.',
  ),
  TOI_ON_KHONG_CO_GI_NGUY_HIEM: c(
    'Tôi ổn, không có gì nguy hiểm',
    'I’m fine, nothing dangerous here',
  ),
};

/**
 * ⚠️ CÂU PHẢI ĐI KÈM khi hiện "chưa tìm thấy yêu cầu đã xác thực".
 * Không có câu này thì người dùng đọc "chưa tìm thấy" thành "người kia không hề
 * gửi" — mà app KHÔNG BIẾT điều đó. Ở đời thật hầu như không ai dùng tính năng
 * này, nên câu trên bật cả với yêu cầu THẬT.
 */
export const GHI_CHU_CHUA_THAY_YEU_CAU: Cap = c(
  'Hầu như chưa ai dùng tính năng này, nên điều đó là bình thường. '
  + 'Đây là một lý do để dừng lại hỏi kỹ, không phải một kết luận.',
  'Almost nobody uses this feature yet, so that is normal. '
  + 'It is a reason to pause and check, not a conclusion.',
);

export const CUM_TU: Record<string, Cap> = {
  LA_TIM: c('Lá Tím', 'Purple Leaf'),
  NUI_XANH: c('Núi Xanh', 'Green Mountain'),
  SONG_HONG: c('Sông Hồng', 'Red River'),
  MUA_HA: c('Mùa Hạ', 'Summer'),
  TRE_LANG: c('Tre Làng', 'Village Bamboo'),
  CAU_VONG: c('Cầu Vồng', 'Rainbow'),
  BIEN_LAN: c('Biển Lặng', 'Calm Sea'),
  DEN_LONG: c('Đèn Lồng', 'Lantern'),
  GIENG_KHOI: c('Giếng Khơi', 'Deep Well'),
  CANH_DIEU: c('Cánh Diều', 'Kite'),
  HOA_SEN: c('Hoa Sen', 'Lotus'),
  MAI_NGOI: c('Mái Ngói', 'Tiled Roof'),
  CHIM_SE: c('Chim Sẻ', 'Sparrow'),
  BEN_DO: c('Bến Đò', 'Ferry Landing'),
  GIO_MUA: c('Gió Mùa', 'Monsoon'),
  TRANG_RAM: c('Trăng Rằm', 'Full Moon'),
};

// ═══════════════ Lối ra — §4.6 ═══════════════
//
// ⚠️ Mức PROTECTED_CRITICAL bỏ hết điều hướng, NHƯNG LUÔN PHẢI CÓ dòng
// "Tôi ổn, không có gì nguy hiểm" ở cuối màn hình. Nếu bộ luật báo động giả,
// người dùng bị kẹt trong màn khẩn cấp sẽ hoảng và gỡ ứng dụng.

export const MA_LOI_RA: Record<string, Cap> = {
  quay_lai_trang_chu: c('Quay lại trang chủ', 'Back to home'),
  toi_on_khong_co_gi_nguy_hiem: c('Tôi ổn, không có gì nguy hiểm', 'I’m fine, nothing dangerous here'),
};

// ═══════════════ Tài khoản ═══════════════
//
// ⚠️ §11 — KHÔNG CÂU NÀO TRÁCH NGƯỜI DÙNG. "Bác nhập sai rồi" là trách; "cháu
// chưa tìm thấy" là nói việc. Người đọc những câu này thường đang vội, và với
// người cao tuổi thì một câu trách làm họ bỏ luôn, không thử lại.
//
// ⚠️ VÀ KHÔNG CÂU NÀO ĐƯỢC NÓI SỐ ĐÓ CÓ TỒN TẠI HAY KHÔNG. Máy chủ cố ý gộp
// "chưa đăng ký" với "sai mật khẩu" thành một mã duy nhất, vì phân biệt hai ca
// là dựng sẵn một máy dò xem số nào đang dùng Khoan Đã — danh sách người cao
// tuổi quan tâm tới lừa đảo là thứ kẻ lừa đảo rất muốn có. Chữ ở đây phải giữ
// nguyên sự mập mờ đó, đừng "cho rõ ràng hơn".

export const MA_TAI_KHOAN: Record<string, Cap> = {
  /*
   * ═════ MỌI MÃ MÁY CHỦ TRẢ PHẢI CÓ MỘT CÂU Ở ĐÂY ═════
   *
   * `LoginView` rơi về `KHONG_GOI_DUOC` khi tra không ra mã — tức là một lỗi
   * hoàn toàn bình thường (gõ sai dạng số điện thoại) hiện thành
   * "Chưa nối được với máy chủ".
   *
   * Đo 20/8/2026: máy chủ trả 19 mã, catalog có 8, và hai trong số đó còn
   * lệch tên (`SO_KHONG_HOP_LE` vs `SO_DIEN_THOAI_KHONG_HOP_LE`). Người dùng
   * báo đúng triệu chứng: đăng nhập con cháu báo "could not reach the server".
   *
   * ⚠️ §11 — CÂU ĐÓ CÒN SAI SỰ THẬT. Máy chủ đã trả lời đàng hoàng; nói
   * "chưa nối được" đẩy bác đi kiểm wifi trong khi việc cần làm là sửa ô nhập.
   *
   * Hàng rào: test '§HĐ — mọi mã lỗi tài khoản đều có câu trong catalog'.
   */
  SO_DIEN_THOAI_KHONG_HOP_LE: c(
    'Số điện thoại chưa đúng dạng. Bác xem lại giúp cháu.',
    'That phone number does not look right. Please check it.',
  ),
  KHONG_CO_TAI_KHOAN: c(
    'Số này chưa có tài khoản. Bác bấm "Tạo tài khoản mới" nhé.',
    'There is no account for this number yet. Tap “Create a new account”.',
  ),
  THIEU_TEN: c(
    'Bác điền giúp cháu tên để hiển thị.',
    'Please enter a name to show.',
  ),
  THIEU_DAU_VAO: c(
    'Bác điền giúp cháu đủ các ô nhé.',
    'Please fill in all the fields.',
  ),
  MAT_KHAU_QUA_DAI: c(
    'Mật khẩu dài quá. Bác rút ngắn lại giúp cháu.',
    'That password is too long. Please shorten it.',
  ),
  SAI_MAT_KHAU_CU: c(
    'Mật khẩu cũ chưa đúng. Bác thử lại nhé.',
    'The old password is not right. Please try again.',
  ),
  RATE_LIMITED: c(
    'Bác thử hơi nhiều lần trong một lúc. Bác chờ một chút rồi thử lại.',
    'Too many attempts in a short time. Please wait a moment and try again.',
  ),
  INPUT_TOO_LONG: c(
    'Nội dung dài quá mức cháu nhận được.',
    'That content is longer than we can accept.',
  ),
  FILE_TOO_LARGE: c(
    'Ảnh nặng quá mức cháu nhận được. Bác chụp lại ảnh nhỏ hơn nhé.',
    'That image is larger than we can accept. Please try a smaller one.',
  ),
  JSON_KHONG_HOP_LE: c(
    'Cháu chưa đọc được dữ liệu gửi lên. Bác thử lại nhé.',
    'We could not read the data that was sent. Please try again.',
  ),
  HASH_KHONG_HOP_LE: c(
    'Mã băm đối chiếu không hợp lệ.',
    'Verification hash is not valid.',
  ),
  BO_ME_CHUA_BAT_NHAC_KHAN: c(
    'Bố mẹ chưa bật cho phép nhận nhắc khẩn từ máy con.',
    'Parent has not enabled urgent alerts from family devices yet.',
  ),
  CHUA_GHEP_BO_ME: c(
    'Tài khoản này chưa nối với máy bố mẹ nào.',
    'This account is not linked to any parent device yet.',
  ),
  LOI_MAY_CHU: c(
    'Máy chủ đang trục trặc. Bác thử lại sau một lúc.',
    'The server ran into a problem. Please try again in a moment.',
  ),
  VAI_KHONG_HOP_LE: c(
    'Cháu chưa nhận ra vai này. Bác chọn lại giúp cháu.',
    'We did not recognise that role. Please choose again.',
  ),
  THIEU_VONG_TRON: c(
    'Bác chưa có vòng tròn gia đình nào.',
    'You do not have a trusted circle yet.',
  ),
  CHUA_XAC_NHAN_GOP: c(
    'Việc này cần bác xác nhận thêm một bước nữa.',
    'This needs one more confirmation from you.',
  ),
  SAI_SO_HOAC_MAT_KHAU: c(
    'Số điện thoại hoặc mật khẩu chưa đúng. Bác thử lại nhé.',
    'That phone number or password is not right. Please try again.',
  ),
  SO_DA_DUOC_DANG_KY: c(
    'Số này đã có tài khoản rồi. Bác bấm "Tôi đã có tài khoản" để vào.',
    'This number already has an account. Tap “I already have an account”.',
  ),
  MAT_KHAU_QUA_NGAN: c(
    'Mật khẩu cần ít nhất 6 ký tự.',
    'The password needs at least 6 characters.',
  ),
  SO_KHONG_HOP_LE: c(
    'Số điện thoại chưa đúng dạng. Bác xem lại giúp cháu.',
    'That phone number does not look right. Please check it.',
  ),
  THIEU_THONG_TIN: c(
    'Bác điền giúp cháu đủ các ô nhé.',
    'Please fill in all the fields.',
  ),
  /**
   * ⚠️ CÂU NÀY PHẢI NÓI RÕ LÀ CHỜ, KHÔNG PHẢI SAI.
   * Nó xuất hiện sau vài lần gõ nhầm, tức người đọc đang bắt đầu lo là mình
   * quên mật khẩu. Nói "chờ mấy giây" thì bác chờ; nói "có lỗi" thì bác bỏ.
   */
  THU_LAI_SAU: c(
    'Bác thử hơi nhanh. Chờ một chút rồi bấm lại giúp cháu.',
    'That was a bit quick. Please wait a moment and try again.',
  ),
  CHUA_DANG_NHAP: c(
    'Phiên đăng nhập đã hết hạn. Bác đăng nhập lại nhé.',
    'Your session has expired. Please sign in again.',
  ),
  KHONG_GOI_DUOC: c(
    'Chưa nối được với máy chủ. Bác kiểm tra mạng rồi thử lại.',
    'Could not reach the server. Please check your connection and try again.',
  ),

  /*
   * Mã của các đường phát hiện thụ động, cảnh báo hai phía và diễn tập (nhánh
   * dev, gộp 17/9/2026). Giao diện hiện chưa hiện chúng ra — nhưng luật ở đầu
   * khối vẫn áp: máy chủ đã trả lời thì không được nói "chưa nối được".
   */
  THIEU_NOI_DUNG: c(
    'Cháu chưa nhận được nội dung nào để kiểm.',
    'No content was received to check.',
  ),
  NOI_DUNG_QUA_DAI: c(
    'Nội dung dài quá nên cháu chưa kiểm được. Bác gửi đoạn ngắn hơn giúp cháu.',
    'The content is too long to check. Please send a shorter part.',
  ),
  THIEU_KET_QUA: c(
    'Thiếu kết quả kiểm tra nên cháu chưa gửi cảnh báo được.',
    'The check result is missing, so no alert was sent.',
  ),
  KHONG_CO_CANH_BAO: c(
    'Cháu không tìm thấy cảnh báo này nữa.',
    'This alert could not be found.',
  ),
  USER_CONSENT_REQUIRED: c(
    'Tính năng đóng góp mẫu ẩn danh chỉ hoạt động khi bác tự bật đồng ý.',
    'Anonymous sample sharing only works after you turn on explicit consent.',
  ),
  KHONG_LUU_DUOC_MAU: c(
    'Chưa nhận được mẫu ẩn danh này. Bác kiểm tra lại nội dung tối thiểu nhé.',
    'Could not save this anonymized sample. Please check that the text is long enough.',
  ),
  KET_QUA_KHONG_HOP_LE: c(
    'Kết quả gửi lên không đúng dạng nên cháu chưa ghi nhận được.',
    'The result was not in the expected form, so it was not recorded.',
  ),
  HANH_DONG_LA: c(
    'Thao tác này cháu chưa hiểu nên chưa ghi nhận.',
    'This action is not recognised, so it was not recorded.',
  ),
  THIEU_NGUOI: c(
    'Cần chọn một người trong nhà trước đã.',
    'Please choose a family member first.',
  ),
  KICH_BAN_KHONG_HOP_LE: c(
    'Bài diễn tập này không đúng dạng nên cháu chưa gửi được.',
    'This practice scenario is not valid, so it was not sent.',
  ),
  KHONG_CO_LUOT: c(
    'Cháu không tìm thấy lượt diễn tập này nữa.',
    'This practice round could not be found.',
  ),
  HANH_VI_LA: c(
    'Phản hồi này cháu chưa hiểu nên chưa ghi nhận.',
    'This response is not recognised, so it was not recorded.',
  ),
  KICH_BAN_KHONG_TON_TAI: c(
    'Không có bài diễn tập nào tên như vậy.',
    'There is no practice scenario with that name.',
  ),
};

// ═══════════════ Nhắc cuộc gọi dài ═══════════════
//
// ⚠️ APP KHÔNG BIẾT AI ĐANG GỌI, NÊN KHÔNG CÂU NÀO ĐƯỢC NÓI VỀ NGƯỜI GỌI.
//
// Cố ý không xin `READ_CALL_LOG` (xem `TheoDoiCuocGoi.java`), nên thứ duy nhất
// app biết là: máy đang trong một cuộc gọi, và nó đã kéo dài 25 phút. Không số,
// không danh bạ, không biết đó là con gái hay kẻ lừa đảo.
//
// Vì vậy mọi câu ở đây chỉ được nói về THỜI LƯỢNG và hỏi về YÊU CẦU. Một câu
// như "người này có thể đang lừa bác" là bịa ra một điều app không hề đo được —
// và nếu người bên kia là con gái bác thật, đó là một lời vu cho người nhà (§11).
//
// ⚠️ CÂU HỎI, KHÔNG PHẢI CẢNH BÁO. Bác đang nghe điện thoại; một dòng đỏ báo
// nguy hiểm giữa cuộc gọi với con là cách nhanh nhất để bác tắt tính năng này.

export const NHAC_CUOC_GOI: Record<string, Cap> = {
  tieu_de: c(
    'Cuộc gọi này đã lâu rồi',
    'This call has been going a while',
  ),
  /**
   * ⚠️ HAI CÂU HỎI, KHÔNG CÓ CÂU KHẲNG ĐỊNH NÀO.
   * Đây là toàn bộ thứ app được phép nói ở đây: nhắc bác tự nhìn lại yêu cầu
   * mình đang nhận, chứ không phán về người đang nói chuyện với bác.
   */
  noi_dung: c(
    'Bác có đang được yêu cầu chuyển tiền, đọc mã, hay cài ứng dụng nào không? Nếu có, khoan đã — hỏi cháu một câu trước.',
    'Are you being asked to transfer money, read out a code, or install an app? If so, wait — check with me first.',
  ),
  nut_mo: c('Hỏi cháu', 'Ask me'),
  nut_on: c('Tôi ổn, tắt đi', 'I’m fine, dismiss'),
};

// ═══════════════ Trạng thái máy — §11, nói về sự việc, không kết tội ═══════════════
//
// ⚠️ KHÔNG CÂU NÀO ĐƯỢC GỌI MỘT ỨNG DỤNG LÀ "ĐỘC HẠI" (§11).
// App đọc được đúng ba điều: tên, có phải cài sẵn không, cài từ đâu. Từ ba điều
// đó tới kết luận "đây là phần mềm gián điệp" là một bước nhảy mà không dữ liệu
// nào ở đây đỡ được — và nếu đoán sai, bác gỡ mất một ứng dụng mình cần.
//
// Nói SỰ VIỆC ("ứng dụng này xem và bấm được thay bác") và nói HOÀN CẢNH ("kẻ
// lừa đảo hay bảo bác cài rồi bấm cho phép"), rồi để bác quyết.

export const TRANG_THAI_MAY: Record<string, Cap> = {
  tieu_de: c(
    'Có ứng dụng đang xem và bấm được thay bác',
    'An app can see and tap for you',
  ),
  giai_thich: c(
    'Kẻ lừa đảo thường bảo bác cài một ứng dụng rồi bấm cho phép. Nếu bác không nhớ đã cài cái này, nên tắt nó đi.',
    'Scammers often ask you to install an app and grant it permission. If you do not remember installing this, turn it off.',
  ),
  nut_cai_dat: c('Mở Cài đặt để tắt', 'Open settings to turn it off'),
  nut_tu_cai: c('Cái này tôi tự cài', 'I installed this myself'),

  /** §11 — tên chế độ tối giản. KHÔNG gọi là "Safe mode" hay "An toàn". */
  che_do_toi_gian: c('Chế độ tối giản', 'Minimalist mode'),
  che_do_toi_gian_mo_ta: c(
    'Chỉ thấy kiểm tra, gia đình, dừng 60s',
    'Only check, family, and pause for 60s'
  ),
  che_do_toi_gian_aria: c('Bật/Tắt chế độ tối giản', 'Toggle minimalist mode'),

  /*
   * ⚠️ §4.1 — NHÃN ĐIỀU KHIỂN CÀI ĐẶT. Tiếng Việt dài hơn tiếng Anh ~30%
   * nên phải giữ chữ ngắn, và dùng cùng một từ cho cùng một khái niệm ở mọi
   * chỗ. Đổi "Ngôn ngữ" thành "Language" mà quên đổi ở chỗ khác là vỡ phép
   * liên tục giữa các màn.
   */
  nhan_cai_dat: c('Cài đặt', 'Settings'),
  nhan_co_chu: c('Cỡ chữ', 'Text size'),
  nhan_nho: c('Nhỏ', 'Small'),
  nhan_vua: c('Vừa', 'Medium'),
  nhan_lon: c('Lớn', 'Large'),
  nhan_ngon_ngu: c('Ngôn ngữ', 'Language'),
  nhan_tieng_viet: c('Tiếng Việt', 'Tiếng Việt'),
  nhan_english: c('English', 'English'),

  // Nguồn cài — nói đúng cái đọc được, không suy diễn thêm.
  tu_tep: c('cài từ một tệp, không qua chợ ứng dụng', 'installed from a file, not from an app store'),
  khong_ro: c('không rõ cài từ đâu', 'unknown where it came from'),
  vua_cai: c('vừa cài trong tuần này', 'installed this week'),
};

// ═══════════════ Chữ cho lớp native của bản APK ═══════════════
//
// ⚠️ §11 — LỚP JAVA KHÔNG ĐƯỢC TỰ SOẠN CÂU NÀO.
// `KhoanDaPlugin.hienPopup` và `hienCanhBaoHeadsUp` đều TỪ CHỐI chạy nếu tầng
// web không truyền chữ xuống. Chữ phải đi qua đây để đổi ngôn ngữ là đổi được
// cả popup đè màn hình lẫn thông báo — chứ không phải một nửa app nói tiếng
// Việt còn nửa kia mắc kẹt ở chuỗi mã cứng trong Java.
//
// ⚠️ KHÔNG CÂU NÀO ĐƯỢC BUỘC TỘI MỘT NGƯỜI CỤ THỂ (§11). Popup hiện đè lên màn
// hình lúc bác đang nghe điện thoại — đúng lúc dễ hiểu nhầm thành "app nói
// người này là kẻ lừa đảo". Nói về YÊU CẦU, không nói về người.

export const CHU_NATIVE: Record<string, Cap> = {
  /** Tiêu đề dải popup đè màn hình. Ngắn — nó nằm trên một dải hẹp. */
  popup_tieu_de: c('Khoan đã — hãy dừng lại 60 giây', 'Wait — pause for 60 seconds'),
  /** Nút mở app từ popup. */
  popup_nut_mo: c('Mở Khoan Đã', 'Open Khoan Đã'),
  /**
   * ⚠️ LỐI RA CỦA §4.6, VÀ NÓ QUAN TRỌNG HƠN Ở ĐÂY SO VỚI TRONG APP.
   * Popup này đè lên mọi thứ. Không có nút tắt thì một lần báo động giả là bác
   * bị một dải chữ đỏ che màn hình giữa lúc đang nghe điện thoại thật —
   * `hienPopup` từ chối chạy nếu thiếu chuỗi này, và đó là chủ ý.
   */
  popup_nut_on: c('Tôi ổn, tắt đi', 'I’m fine, dismiss'),

  /** Tiêu đề thông báo heads-up khi mức CAO. */
  heads_up_tieu_de: c('Khoan Đã: hãy dừng lại 60 giây', 'Khoan Đã: pause for 60 seconds'),
  /**
   * ⚠️ NÓI VỀ YÊU CẦU, KHÔNG NÓI VỀ NGƯỜI GỌI (§11).
   * Không "người này đang lừa bác" — hệ thống không biết người kia là ai.
   */
  heads_up_noi_dung: c(
    'Yêu cầu bác vừa nhận có dấu hiệu thường gặp trong các vụ lừa đảo. Chạm để xem.',
    'What you were just asked shows signals commonly seen in scams. Tap to see.',
  ),
};

// ═══════════════ Lỗi ═══════════════

export const MA_LOI: Record<string, Cap> = {
  MAT_KET_NOI: c(
    'Không kết nối được máy chủ. Khoan Đã chưa kiểm được lượt này.',
    'Could not reach the server. Khoan Đã could not check this one.',
  ),
  INPUT_TOO_LONG: c('Nội dung quá dài', 'The content is too long'),
  FILE_TOO_LARGE: c('Tệp quá lớn', 'The file is too large'),
  THIEU_DAU_VAO: c('Bác chưa nhập nội dung nào', 'You have not entered anything yet'),
  JSON_KHONG_HOP_LE: c('Dữ liệu gửi lên không hợp lệ', 'The data sent was not valid'),
  RATE_LIMITED: c('Bác vừa kiểm hơi nhiều, chờ một chút nhé', 'A few too many checks — please wait a moment'),
  LOI_MAY_CHU: c('Máy chủ đang gặp sự cố', 'The server hit a problem'),
  CHUA_DANG_NHAP: c('Cần đăng nhập để dùng phần này', 'You need to sign in for this'),
  THIET_BI_KHONG_HO_TRO_PASSKEY: c(
    'Thiết bị hoặc trình duyệt này chưa dùng được passkey',
    'This device or browser cannot use passkeys',
  ),
  NGUOI_DUNG_HUY: c('Đã huỷ', 'Cancelled'),
  NGUOI_KY_KHONG_TRONG_VONG_GHEP: c(
    'Tài khoản này chưa được ghép vào vòng tròn gia đình',
    'This account is not paired into the family circle',
  ),
  MA_GHEP_SAI_DINH_DANG: c('Mã ghép phải là 6 chữ số', 'The pairing code must be 6 digits'),
  MA_SAI: c('Mã ghép không đúng', 'The pairing code is wrong'),
  MA_HET_HAN: c('Mã ghép đã hết hạn', 'The pairing code has expired'),
  MA_DA_DUNG_ROI: c('Mã ghép đã dùng rồi', 'The pairing code was already used'),
  YEU_CAU_HET_HAN: c('Yêu cầu đã hết hạn', 'The request has expired'),
  NONCE_DA_DUNG: c('Yêu cầu này đã được ký rồi', 'This request was already signed'),
  CHU_KY_KHONG_HOP_LE: c('Chữ ký không hợp lệ', 'The signature is not valid'),
  CHUA_DANG_KY_PASSKEY: c('Tài khoản chưa đăng ký passkey', 'This account has no passkey yet'),
};

/** Tên ngắn trên ô chọn. Câu đầy đủ ở QUY_TAC_MAU hiện ngay bước sau, bác sửa được. */
export const QUY_TAC_NGAN: Record<string, Cap> = {
  KHONG_CHUYEN_KHI_DANG_NGHE_MAY: c('Đang nghe máy, bị bảo chuyển tiền', 'Told to send money on a call'),
  KHONG_DOC_MA_OTP: c('Bị hỏi mã trong tin nhắn', 'Asked for a code from a text'),
  GOI_LAI_TRUOC_KHI_CHUYEN: c('Trước khi chuyển tiền', 'Before sending money'),
  KHONG_CAI_UNG_DUNG_LA: c('Người lạ bảo cài ứng dụng', 'Told to install an app'),
  TUY_CHINH: c('Tự viết một câu', 'Write your own'),
};

// ═══════════════ Quy tắc gia đình — `FAMILY_RULE` (§4.1) ═══════════════
//
// Bốn câu mẫu. Người dùng chọn một rồi SỬA LỜI cho giống nhà mình — câu đã sửa
// mới là thứ được lưu. Mẫu tồn tại vì một màn hình trắng là màn hình không ai
// điền, không phải vì bốn câu này đúng cho mọi nhà.
//
// ⚠️ ĐÂY LÀ CHỮ, KHÔNG PHẢI LUẬT. `src/lib/vong-tron-gia-dinh.ts` giữ mã và
// logic chọn; tệp này chỉ giữ câu hiển thị. Quy tắc gia đình KHÔNG BAO GIỜ đổi
// mức rủi ro (§4.2).
//
// ⚠️ Câu viết ở giọng CỦA GIA ĐÌNH ("nhà mình…"), không phải giọng ra lệnh của
// hệ thống ("bác phải…"). Cả tính năng này sống hay chết ở chỗ đó: lúc bị thúc
// ép, câu có sức nặng là câu người nhà đã cùng nhau đặt ra, không phải câu máy
// đọc lên.
//
// ⚠️ DẠNG "NẾU… THÌ LÀM…", KHÔNG PHẢI "KHÔNG ĐƯỢC…" — đổi 25/9/2026. Kế hoạch đặt
// trước chỉ mạnh khi nó nói rõ LÚC NÀO và LÀM GÌ (Sheeran và cộng sự 2024, 642
// phép kiểm). Dạng phủ định "nếu X thì tôi sẽ không Y" còn có nghiên cứu thấy
// phản tác dụng, làm thói quen cũ bật lại (Adriaanse và cộng sự 2011, PSPB). Nên
// mỗi câu có một TÌNH HUỐNG và một VIỆC ĐỂ LÀM — gọi cho nhau, gửi cho nhau xem.
// Mã (`KHONG_…`) giữ nguyên: nó là khoá lưu trong máy, không phải câu hiển thị.
export const QUY_TAC_MAU: Record<string, Cap> = {
  KHONG_CHUYEN_KHI_DANG_NGHE_MAY: c(
    'Đang nghe máy mà bị bảo chuyển tiền, nhà mình cúp máy rồi gọi cho nhau.',
    'If someone on a call tells us to send money, we hang up and call each other.',
  ),
  KHONG_DOC_MA_OTP: c(
    'Ai hỏi mã trong tin nhắn, nhà mình giữ mã lại rồi gọi cho nhau.',
    'If anyone asks for a code from a text, we keep it to ourselves and call each other.',
  ),
  GOI_LAI_TRUOC_KHI_CHUYEN: c(
    'Trước khi chuyển tiền, nhà mình gọi lại cho nhau đã.',
    'Before sending money, we call each other back first.',
  ),
  KHONG_CAI_UNG_DUNG_LA: c(
    'Người lạ bảo cài ứng dụng, nhà mình gửi cho nhau xem trước đã.',
    'If a stranger tells us to install an app, we send it to each other to check first.',
  ),
  TUY_CHINH: c(
    'Tự viết một câu cho nhà mình',
    'Write a rule in your own words',
  ),
};

/** Khung chữ quanh khối quy tắc trên màn cảnh báo. */
export const QUY_TAC_KHUNG: Record<string, Cap> = {
  TIEU_DE: c('Quy tắc nhà mình', 'Your family rule'),
  DAT_NGAY: c('Bác đặt ngày {ngay}', 'You set this on {ngay}'),
  DAT_NGAY_CUNG: c('Bác đặt ngày {ngay} cùng {ten}', 'You set this on {ngay} with {ten}'),
  CHUA_DAT: c('Nhà mình chưa đặt quy tắc nào', 'Your family has not set a rule yet'),
  DAT_NGAY_BAY_GIO: c('Đặt một quy tắc', 'Set a family rule'),
  DA_LUU: c(
    'Lần tới gặp chuyện, Khoan Đã sẽ nhắc lại đúng câu này.',
    'Next time something happens, Khoan Đã will show you this exact sentence.',
  ),
  QUA_NHIEU: c(
    'Nhà mình đã có ba quy tắc. Xoá bớt một câu rồi thêm câu mới.',
    'Your family already has three rules. Remove one before adding another.',
  ),
  CAU_RONG: c('Chưa có câu nào để lưu', 'There is no sentence to save yet'),
  AI_CUNG_DAT: c('Ai cùng đặt quy tắc này?', 'Who set this rule with you?'),
  BO_QUA: c('Bỏ qua', 'Skip'),
};

// ═══════════════ Hồ sơ vụ việc — tệp cầm tới ngân hàng và công an ═══════════════
//
// ⚠️ MỌI CÂU Ở ĐÂY SẼ ĐƯỢC NGƯỜI LẠ ĐỌC: nhân viên quầy, cán bộ tiếp dân, có
// khi cả phóng viên. Nên không câu nào được hứa hẹn, không câu nào được nói
// thay lời khai của bác, và không câu nào chứa chữ "an toàn" (§4.1).
//
// ⚠️ "chưa khai" LÀ MỘT GIÁ TRỊ, KHÔNG PHẢI Ô TRỐNG. Để trống thì người đọc tự
// điền bằng suy đoán của họ. Ghi rõ "chưa khai" thì họ biết phải hỏi lại bác.

export const HO_SO_KHUNG: Record<string, Cap> = {
  TIEU_DE: c('HỒ SƠ VỤ VIỆC', 'INCIDENT FILE'),
  TAO_LUC: c('Lập lúc {luc}', 'Created {luc}'),
  KHONG_NOI_DUNG: c(
    'Hồ sơ này KHÔNG chứa nội dung tin nhắn — chỉ có thời điểm, mức cảnh báo và loại dấu hiệu.',
    'This file contains NO message content — only timestamps, warning levels, and signal types.',
  ),

  PHAN_MOC: c('1. CÁC LƯỢT KIỂM ĐÃ GHI', '1. RECORDED CHECKS'),
  GHI_CHU_MOC: c(
    'Mốc thời gian dưới đây là lúc bấm kiểm trong ứng dụng, không phải lúc vụ việc xảy ra.',
    'The timestamps below are when the check was run in the app, not when the incident happened.',
  ),
  KHONG_CO_MOC: c('Chưa có lượt kiểm nào được ghi.', 'No checks have been recorded yet.'),

  PHAN_KHAI: c('2. THÔNG TIN NGƯỜI DÙNG TỰ KHAI', '2. REPORTED BY THE USER'),
  GHI_CHU_KHAI: c(
    'Ứng dụng không biết những thông tin này và không tự điền. Chỗ nào chưa khai thì ghi rõ là chưa khai.',
    'The app does not know these details and never fills them in. Anything not reported is marked as such.',
  ),
  SO_TIEN: c('Số tiền', 'Amount'),
  NGAN_HANG: c('Ngân hàng', 'Bank'),
  LUC_CHUYEN: c('Lúc chuyển', 'Time of transfer'),
  MA_GIAO_DICH: c('Mã giao dịch', 'Transaction reference'),
  CHUA_KHAI: c('chưa khai', 'not reported'),

  PHAN_CHUA_KIEM: c('3. NHỮNG THỨ CHƯA KIỂM ĐƯỢC', '3. WHAT COULD NOT BE CHECKED'),
  KHONG_CO_CHUA_KIEM: c(
    'Không có mục nào được đánh dấu là chưa kiểm được.',
    'Nothing was marked as unable to be checked.',
  ),

  GHI_CHU_CUOI: c(
    'Khoan Đã là công cụ hỗ trợ quyết định, không thay thế công an và ngân hàng. Hồ sơ do chính người dùng xuất ra từ máy của mình.',
    'Khoan Đã is a decision-support tool. It does not replace the police or your bank. This file was exported by the user from their own device.',
  ),
};

// ═══════════════ Ba màn mới: hồ sơ · ra-đa · đồng hồ phản ứng ═══════════════

/** Màn lập hồ sơ vụ việc. Chữ trên màn, khác với chữ trong tệp xuất ra. */
export const MAN_HO_SO: Record<string, Cap> = {
  TIEU_DE: c('Hồ sơ vụ việc', 'Incident file'),
  MO_TA: c(
    'Gom các lượt bác đã kiểm thành một tờ để cầm đi ngân hàng hoặc công an. Bác điền thêm những gì mình nhớ.',
    'Collects your checks into one sheet to take to your bank or the police. Add anything you remember.',
  ),
  O_SO_TIEN: c('Số tiền đã chuyển (nếu có)', 'Amount transferred (if any)'),
  O_NGAN_HANG: c('Ngân hàng', 'Bank'),
  O_MA_GD: c('Mã giao dịch', 'Transaction reference'),
  GHI_CHU_KHAI: c(
    'Bỏ trống cũng được. Hồ sơ sẽ ghi rõ là bác chưa khai, chứ không tự điền.',
    'You can leave these blank. The file will say they were not reported, rather than filling them in.',
  ),
  NUT_XEM: c('Xem hồ sơ', 'Preview the file'),
  NUT_CHEP: c('Chép toàn bộ', 'Copy everything'),
  DA_CHEP: c('Đã chép. Bác dán vào tin nhắn hoặc email.', 'Copied. Paste it into a message or email.'),
  NUT_TAI: c('Tải về máy', 'Download'),
};

/** Màn ra-đa thủ đoạn. */
/** Soi ảnh biên lai trên máy — `lib/kiem-anh.ts`. Không câu nào nói ảnh thật hay ảnh giả. */
export const SOI_ANH: Record<string, Cap> = {
  TIEU_DE: c('Soi ảnh biên lai', 'Look closely at a receipt'),
  MO_TA_MUC: c('Tìm chỗ mâu thuẫn trong ảnh chuyển khoản, ngay trên máy', 'Find contradictions in a transfer image, on this device'),
  GIOI_THIEU: c('Ảnh ở lại trên máy bác, không gửi đi đâu. Cháu chỉ tìm chỗ mâu thuẫn trong ảnh.', 'The picture stays on this device and is not sent anywhere. We only look for contradictions in it.'),
  QUAY_LAI: c('Quay lại', 'Back'),
  CHON_ANH: c('Chọn ảnh', 'Choose a picture'),
  CHON_KHAC: c('Chọn ảnh khác', 'Choose another picture'),
  THA: c('Kéo ảnh thả vào đây cũng được', 'You can also drop a picture here'),
  ANH_DA_CHON: c('Ảnh bác vừa chọn', 'The picture you chose'),
  DANG_SOI: c('Đang soi…', 'Looking…'),
  KHONG_MO_DUOC: c('Cháu chưa mở được ảnh này. Bác thử chọn lại nhé.', 'This picture could not be opened. Please try choosing it again.'),
  CO_MAU_THUAN: c('Ảnh có chỗ mâu thuẫn', 'This picture contradicts itself'),
  KHONG_THAY: c('Chưa thấy chỗ mâu thuẫn trong phần đọc được', 'No contradiction seen in the part that could be read'),
  CHUA_DOC_DUOC: c('Chưa đọc được chữ trong ảnh, nên chưa soi được nội dung', 'The text in the picture could not be read, so its content was not checked'),
  LUU_Y: c('Điều cần biết thêm', 'Also worth knowing'),
  CHUA_KIEM: c('Cháu chưa kiểm được', 'Not checked'),
  SO_TIEN_LECH_DONG: c('Các chữ số của số tiền cao thấp không đều', 'The digits of the amount are uneven'),
  TAI_KHOAN_LECH_DONG: c('Các chữ số của số tài khoản cao thấp không đều', 'The digits of the account number are uneven'),
  SO_TIEN_SAI_NHOM: c('Số tiền "{x}" đặt dấu chấm phẩy sai chỗ', 'The amount "{x}" has separators in the wrong place'),
  SO_VA_CHU_KHAC_NHAU: c('Số tiền viết bằng chữ là {x}, khác với số tiền viết bằng số', 'The amount in words is {x}, which differs from the amount in digits'),
  GIO_TUONG_LAI: c('Thời gian {x} chưa tới, so với đồng hồ máy này', 'The time {x} is in the future by this device clock'),
  NGAY_KHONG_CO: c('Ngày {x} không có trong lịch', 'The date {x} does not exist'),
  THU_SAI_NGAY: c('Thứ trong tuần không khớp với ngày {x}', 'The weekday does not match the date {x}'),
  TEN_CA_NHAN_CO_QUAN: c('Ảnh nhắc tới cơ quan nhà nước, nhưng người nhận là tên cá nhân: {x}', 'The picture mentions a state agency, but the recipient is a personal name: {x}'),
  DIA_CHI_KHONG_GOV: c('Ảnh nhắc VNeID hoặc Dịch vụ công, nhưng địa chỉ {x} không có đuôi gov.vn', 'The picture mentions VNeID or public services, but the address {x} does not end in gov.vn'),
  PHAN_MEM_SUA_ANH: c('Tệp ảnh có dấu của {x}, một phần mềm chỉnh ảnh. Ảnh bình thường cũng có thể đi qua phần mềm này.', 'The file carries a mark from {x}, an image editor. Ordinary pictures can pass through it too.'),
  PHAN_MEM_TRINH_DUYET: c('Tệp ảnh có dấu của {x}, tức là chụp từ trang web chứ không phải từ app ngân hàng.', 'The file carries a mark from {x}, meaning it was captured from a web page, not a bank app.'),
  TI_LE_LA: c('Khổ ảnh không giống ảnh chụp màn hình điện thoại. Có thể ảnh đã bị cắt.', 'The picture is not shaped like a phone screenshot. It may have been cropped.'),
  DAU_CACH_LAN_LON: c('Số tiền "{x}" dùng lẫn dấu chấm và dấu phẩy. Bác nhìn lại trong ảnh giúp cháu.', 'The amount "{x}" mixes dots and commas. Please look at it again in the picture.'),
  THIEU_MA_GIAO_DICH: c('Cháu chưa thấy mã giao dịch trong ảnh. Có thể ảnh bị cắt, bác hỏi người gửi mã đó.', 'No transaction code was seen in the picture. It may have been cropped; ask the sender for it.'),
  CK_BIEN_LAI_CO_THAT: c('Biên lai này có thật không. Soi ảnh không nói chắc được, phải đối chiếu trong app ngân hàng của bác', 'Whether this receipt is real. A picture cannot prove it; check inside your own bank app'),
  CK_HINH_TK: c('Hình các chữ số của số tài khoản', 'The shape of the digits in the account number'),
  CK_TIEN_DA_VAO: c('Tiền đã vào tài khoản hay chưa', 'Whether the money has arrived'),
  CK_MA_GIAO_DICH: c('Mã giao dịch có đúng của ngân hàng không', 'Whether the transaction code belongs to the bank'),
  CK_DAU_TEP: c('Ảnh đã qua phần mềm nào', 'Which software the picture went through'),
  CK_KHUNG: c('Khung màn hình có giống app thật không', 'Whether the layout matches the real app'),
  CK_C2PA: c('Ảnh có nhãn nguồn gốc, nhưng cháu chưa kiểm được chữ ký trên nhãn', 'The picture carries an origin label, but its signature was not checked'),
  C2PA_TIEU_DE: c('Ảnh có chữ ký nguồn gốc của {x}', 'This picture carries an origin signature from {x}'),
  C2PA_Y: c('Chữ ký cho biết tệp ảnh từ đâu ra. Nó không cho biết tiền đã vào hay chưa.', 'The signature says where the file came from. It does not say whether money has arrived.'),
  CK_CHU: c('Chữ trong ảnh', 'The text in the picture'),
  CK_HINH_SO: c('Hình các chữ số của số tiền', 'The shape of the digits in the amount'),
  NHAC_SO_DU: c('Bác mở app ngân hàng của mình, xem số dư đã tăng chưa. Chưa tăng thì chưa giao hàng, chưa trả tiền lại.', 'Open your own bank app and see whether the balance went up. Until it does, do not hand over goods or send money back.'),
  HOI_NGUOI_THAN: c('Gọi người thân hỏi', 'Call family to ask'),
};

/** Ba hình và nhịp thở trên màn cảnh báo — `components/BaHinh.tsx`. */
export const BA_HINH: Record<string, Cap> = {
  TIEU_DE: c('Ba việc làm ngay', 'Three things to do now'),
  CUP_MAY: c('Cúp máy', 'Hang up'),
  GIU_TIEN: c('Đừng chuyển tiền', 'Send no money'),
  GOI_NGUOI_THAN: c('Gọi người thân', 'Call family'),
  NGHE: c('Nghe đọc ba việc này', 'Hear these three things'),
  NHIP_THO: c('Thở chậm theo vòng tròn', 'Breathe slowly with the circle'),
  HIT: c('Hít vào…', 'Breathe in…'),
  THO: c('Thở ra thật chậm…', 'Breathe out slowly…'),
  TAT_RUNG: c('Tắt rung', 'Stop vibration'),
  BAT_RUNG: c('Bật rung', 'Turn on vibration'),
  BAT_TIENG: c('Bật tiếng nhịp thở', 'Turn on breathing sound'),
  TAT_TIENG: c('Tắt tiếng', 'Turn off sound'),
};

/** Chọn lời gọi và giọng đọc — `lib/giong-doc.ts`. */
export const GIONG_DOC: Record<string, Cap> = {
  TIEU_DE: c('Giọng đọc và lời gọi', 'Voice and greeting'),
  HUONG_DAN: c('Bấm vào là nghe thử. Bác chọn giọng nào quen tai.', 'Tap to listen. Pick the voice you find easiest to follow.'),
  NHAN_LOI_GOI: c('Cháu gọi bác thế nào', 'How to greet you'),
  NHAN_GIONG: c('Giọng đọc của máy', 'Voices on this phone'),
  GOI_bac: c('Bác ơi, khoan đã.', 'Hold on a moment.'),
  GOI_ban: c('Bạn ơi, khoan đã.', 'Hold on a moment.'),
  GOI_co_chu: c('Cô chú ơi, khoan đã.', 'Please wait, just a moment.'),
  CAU_THU: c('Mình gọi người thân hỏi trước rồi hãy làm nhé.', 'Let us call someone you trust before doing anything.'),
  GIONG_SO: c('Giọng {so}', 'Voice {so}'),
  MOT_GIONG: c('Máy này chỉ có một giọng đọc.', 'This phone has only one voice.'),
  CHUA_CAI_GIONG: c('Máy này chưa cài giọng đọc phù hợp. Khi cần đọc, app nhờ giọng đọc qua mạng.', 'This device has no matching voice installed. When needed, the app uses an online voice.'),
  KHONG_GIONG: c('Máy chưa đọc được. Bác vào cài đặt điện thoại để tải giọng đọc.', 'This phone cannot read aloud yet. Download a voice in the phone settings.'),
};

/** Chuỗi các bước đã thấy trong một lần mở app — `lib/chuoi-phien.ts`. */
export const CHUOI_PHIEN: Record<string, Cap> = {
  TIEU_DE: c('{so} tin bác vừa kiểm có thể nối với nhau', 'The {so} messages you just checked may be connected'),
  mao_danh: c('Xưng là cơ quan, ngân hàng hoặc người quen', 'Claiming to be an agency, a bank or someone you know'),
  co_lap: c('Dặn giữ kín, hoặc không cho cúp máy', 'Asking you to keep it secret or stay on the line'),
  cai_app: c('Bảo cài ứng dụng hoặc điều khiển máy', 'Asking you to install an app or let them control the phone'),
  chuyen_tien: c('Đòi chuyển tiền', 'Asking for money'),
  lua_lan_hai: c('Hứa lấy lại tiền nếu trả phí trước', 'Offering to recover money for an upfront fee'),
  GIONG_KICH_BAN: c('Giống chiêu thường gặp:', 'Similar to a common scheme:'),
  kb_vneid_sap_nhap: c('cập nhật VNeID, căn cước sau sáp nhập', 'updating VNeID or ID cards after the province merger'),
  kb_co_quan_phap_luat: c('xưng công an, viện kiểm sát, toà án', 'claiming to be police, prosecutors or a court'),
  kb_dien_thue: c('xưng điện lực, cơ quan thuế', 'claiming to be the power company or tax office'),
  kb_bhxh_vssid: c('xưng bảo hiểm xã hội, hoàn tiền bảo hiểm', 'claiming to be social insurance with a refund'),
  kb_shipper_0_dong: c('giao hàng, đơn 0 đồng', 'deliveries and zero-price orders'),
  kb_ky_nghi: c('mời mua kỳ nghỉ', 'holiday ownership offers'),
  kb_bac_si_ai_tpcn: c('thuốc, quà biếu khoẻ người', 'miracle cures and health gifts'),
  kb_con_chau_cap_cuu: c('con cháu gặp nạn cần tiền gấp', 'a relative in an emergency needing money'),
  kb_dau_tu_tinh_cam: c('đầu tư lãi cao, quen qua mạng', 'high-return investments and online friends'),
  kb_thu_hoi_tien: c('hứa lấy lại tiền đã mất', 'promising to recover lost money'),
  LOI_KHUYEN: c('Nếu là cùng một người, bác dừng lại và gọi người thân trước khi làm tiếp.', 'If it is the same person, stop and call someone you trust before going further.'),
  TU_XOA: c('Cháu chỉ nhớ các bước này khi ứng dụng đang mở, tự xoá sau 30 phút, không gửi đi đâu.', 'These steps are kept only while the app is open, cleared after 30 minutes, and never sent anywhere.'),
  NUT_XOA: c('Không phải cùng một chuyện', 'These are not connected'),
  LAN_HAI_TIEU_DE: c('Coi chừng bị lừa lần thứ hai', 'Watch out for a second scam'),
  LAN_HAI_CHU: c(
    'Người hứa lấy lại tiền mà đòi phí, thuế hay tiền cọc trước là dấu hiệu thường gặp trong các vụ lừa đảo. Bác đừng chuyển thêm khoản nào. Bác gọi ngân hàng bằng số in sau thẻ, và báo công an nơi gần nhất.',
    'Asking for a fee, tax or deposit before returning lost money is commonly seen in scams. Do not send anything more. Call your bank using the number on the back of your card, and report to the nearest police station.',
  ),
};

/** Hỏi người thân một lần qua bảng chia sẻ của điện thoại — `lib/hoi-nguoi-than.ts`. */
export const HOI_NGUOI_THAN: Record<string, Cap> = {
  NUT_MO: c('Gửi thẻ hỏi con cháu', 'Send a card to ask family'),
  XEM_TRUOC: c('Xem trước thẻ', 'Preview the card'),
  SOAN_SMS: c('Soạn tin nhắn cho {ten}', 'Write a text to {ten}'),
  KICH_BAN: c('Giống kiểu: {ten}.', 'Looks like: {ten}.'),
  CHO_24H: c('Tôi chờ 24 giờ rồi mới quyết, chưa chuyển tiền, chưa đọc mã.', 'I will wait 24 hours before deciding, and will not send money or read out codes.'),
  MO_DAU: c('Xem giúp tôi việc này với.', 'Please help me look at this.'),
  KET_QUA: c('Khoan Đã báo: {nhan}.', 'Khoan Đã says: {nhan}.'),
  DAU_HIEU: c('Dấu hiệu thấy được:', 'Signs found:'),
  NOI_DUNG: c('Nội dung (đã che số và đường link):', 'Message (numbers and links hidden):'),
  NHO: c('Gọi lại cho tôi bằng số đã lưu nhé.', 'Please call me back on the number you have saved.'),
  KEM_TIN: c('Kèm nội dung tin, đã che số và đường link', 'Include the message, with numbers and links hidden'),
  NHAC_TEN: c('Tên người vẫn còn trong tin. Bác đọc lại trước khi gửi.', 'Names are still in the message. Read it again before sending.'),
  KQ_da_mo: c('Cháu đã mở bảng chia sẻ. Bác chọn người rồi bấm gửi.', 'The share menu is open. Pick a person, then press send.'),
  KQ_da_chep: c('Cháu đã chép lại. Bác mở tin nhắn rồi dán vào.', 'Copied. Open your messages and paste it.'),
  KQ_khong_duoc: c('Máy không mở được bảng chia sẻ. Bác gọi điện cho người thân nhé.', 'The share menu could not open. Please call someone you trust.'),
  CHE_SO: c('[số đã che]', '[number hidden]'),
  CHE_LINK: c('[đường link đã che]', '[link hidden]'),
  CHE_EMAIL: c('[email đã che]', '[email hidden]'),
};

/** Ra-đa cộng đồng ε-LDP — mặc định TẮT. */
export const RA_DA_LDP: Record<string, Cap> = {
  TIEU_DE: c('Góp tín hiệu ẩn danh', 'Share anonymous signals'),
  NGAN: c('Mỗi tuần gửi một kiểu dấu hiệu đã trộn nhiễu. Không gửi tin nhắn, tên hay số điện thoại.', 'Sends one noise-mixed signal type a week. No messages, names or phone numbers.'),
  XEM_THEM: c('Máy gửi thế nào?', 'How is it sent?'),
  MO_TA: c(
    'Mỗi tuần một lần, máy chọn ngẫu nhiên một kiểu dấu hiệu, trộn nhiễu ngay trên máy rồi mới gửi. Máy chủ không biết riêng nhà bác gặp gì, chỉ thấy số chung của nhiều nhà. Không gửi tin nhắn, đường link, tên hay số điện thoại.',
    'Once a week your phone picks one type of warning sign at random, mixes in noise on the phone, then sends it. The server cannot tell what your household met, only totals across many households. No messages, links, names or phone numbers are sent.',
  ),
  DANG_TAT: c('Đang tắt. Không có gì được gửi.', 'Off. Nothing is sent.'),
  DANG_BAT: c('Đang bật.', 'On.'),
  NUT_BAT: c('Bật góp tín hiệu', 'Turn on sharing'),
  NUT_TAT: c('Tắt góp tín hiệu', 'Turn off sharing'),
  DANG_TICH_LUY: c('Đang tích lũy tín hiệu cộng đồng. Chưa đủ nhà góp để nói có đợt lừa mới hay không.', 'Collecting community signals. Not enough households yet to say whether there is a new scam wave.'),
  SO_BAO_CAO: c('Tuần trước có {so} máy góp.', '{so} phones contributed last week.'),
  KHONG_CO_SONG: c('Tuần trước chưa thấy dấu hiệu nào tăng rõ. Điều này không có nghĩa là không có lừa đảo.', 'No sign rose clearly last week. That does not mean there were no scams.'),
  CO_SONG: c('Dấu hiệu tăng rõ tuần trước:', 'Signs that rose clearly last week:'),
  KHONG_DOC_DUOC: c('Chưa đọc được số chung. Bác thử lại khi có mạng.', 'Could not load the totals. Try again when online.'),
};

export const MAN_RA_DA: Record<string, Cap> = {
  TIEU_DE: c('Ra-đa nhà mình', 'Your household radar'),
  MO_TA: c(
    'Ba mươi ngày qua nhà mình gặp những thủ đoạn nào, đếm theo kiểu lừa — không phải theo người.',
    'Which tactics your household has met in the last thirty days, counted by scam type — not by person.',
  ),
  KHONG_CO: c(
    'Chưa có lượt kiểm nào trong ba mươi ngày qua.',
    'No checks recorded in the last thirty days.',
  ),
  SO_LAN: c('lần', 'times'),
  NUT_CHIA_SE: c('Chép bản chia sẻ', 'Copy a shareable summary'),
  DA_CHEP: c('Đã chép bản chia sẻ.', 'Shareable summary copied.'),
  GIAI_THICH_CHIA_SE: c(
    'Bản chia sẻ chỉ có tên kiểu lừa và số lần, tính theo tuần. Không có nội dung tin nhắn, không có số điện thoại, không có tên ai.',
    'The summary contains only scam-type names and counts, by week. No message content, no phone numbers, no names.',
  ),
  CHUA_CO_MAY_CHU: c(
    'Bản chép này không tự gửi đi đâu. Bác tự chọn gửi cho ai.',
    'This copy is not sent anywhere automatically. You choose who to send it to.',
  ),
  BI_CHAN: c(
    'Bản chia sẻ có thứ không hợp lệ nên đã bị chặn, không chép gì cả.',
    'The summary contained something invalid and was blocked — nothing was copied.',
  ),
  KHONG_CHEP_DUOC: c(
    'Máy không cho chép tự động. Bác chọn chữ bên dưới rồi chép tay.',
    'This device blocked automatic copying. Select the text below and copy it manually.',
  ),
};

/**
 * Đồng hồ phản ứng.
 *
 * ⚠️ CÂU CHỮ PHẢI NÓI ĐÚNG THỨ ĐO ĐƯỢC: tới lúc BẤM gọi. App không biết có ai
 * nhấc máy hay không, và không được nói như thể nó biết (§11).
 */
export const MAN_DONG_HO: Record<string, Cap> = {
  TIEU_DE: c('Nhà mình phản ứng nhanh thế nào', 'How fast your household reacts'),
  TRUNG_VI: c('Thường là {giay} giây', 'Usually {giay} seconds'),
  SO_LUOT: c('đo trên {so} lần', 'measured over {so} times'),
  GIOI_HAN: c(
    'Đo từ lúc cảnh báo hiện ra tới lúc bác bấm nút gọi. Máy không biết người thân có nghe máy hay không.',
    'Measured from the warning appearing to the moment the call button is pressed. The app cannot know whether anyone answered.',
  ),
  CHUA_DO: c(
    'Chưa đo lần nào. Con số sẽ xuất hiện sau lần đầu bác bấm gọi từ màn cảnh báo.',
    'Not measured yet. A number appears after the first time a call is started from a warning screen.',
  ),
};

/**
 * Số đo trên máy này — thêm 25/9/2026, đọc `src/lib/so-do-tren-may.ts`.
 *
 * ⚠️ §11 — "bấm gọi" không phải "đã gọi được"; "Con bảo không sao" là lời người thân
 * nói, không phải app xác nhận. Không câu nào ở đây có chữ "an toàn".
 * ⚠️ Đây là SỐ LẦN BẤM, không phải số vụ, và không có tỉ lệ nào — xem module.
 */
export const MAN_SO_DO: Record<string, Cap> = {
  TIEU_DE: c('Số đo trên máy này', 'Measurements on this phone'),
  bam_goi_nguoi_than: c('Bấm gọi người thân', 'Tapped “call family”'),
  con_bao_lua_dao: c('Bấm “Con bảo là lừa đảo”', 'Tapped “They said it’s a scam”'),
  con_bao_khong_sao: c('Bấm “Con bảo không sao”', 'Tapped “They said it’s fine”'),
  toi_on: c('Bấm “Tôi ổn”', 'Tapped “I’m fine”'),
  da_lo_chuyen: c('Báo đã lỡ chuyển tiền', 'Said money was already sent'),
  ve_trang_chu: c('Rời màn, không chọn gì', 'Left without choosing'),
  SO_LAN: c('{so} lần', '{so} times'),
  CHUA_CO: c(
    'Chưa có lần nào. Số sẽ hiện sau lần đầu bác chọn một việc ở màn cảnh báo.',
    'Nothing yet. Numbers appear after the first time an action is chosen on a warning screen.',
  ),
  GIOI_HAN: c(
    'Mỗi dòng là số lần bấm, không phải số vụ. Máy chỉ ghi mã và giờ, không ghi nội dung tin. Số này nằm trên máy, chỉ rời máy khi bác bấm sao chép.',
    'Each line counts taps, not incidents. Only codes and times are kept, never message content. These numbers stay on this phone and leave it only when you tap copy.',
  ),
  NUT_CHEP: c('Sao chép số đo', 'Copy the measurements'),
  DA_CHEP: c('Đã chép. Chỉ có mã và giờ, không có nội dung tin.', 'Copied. Only codes and times, no message content.'),
  BI_CHAN: c(
    'Có bản ghi không đúng dạng nên chưa chép gì cả.',
    'Some records were not in the expected form, so nothing was copied.',
  ),
  KHONG_CHEP_DUOC: c(
    'Máy không cho chép tự động. Bác chọn chữ bên dưới rồi chép tay.',
    'This device blocked automatic copying. Select the text below and copy it manually.',
  ),
};

/**
 * NHẮN SMS CHO CON — thêm 3/10/2026 (phương án B), xem `src/lib/sms-bao-con.ts`.
 *
 * ⚠️ Tin này RỜI MÁY bố mẹ và con đọc nó trên điện thoại: chỉ TÊN của bác và MỨC, KHÔNG nội
 * dung tin nhắn bác nhận (§6.9). Không "an toàn", không "đã thấy", không buộc tội ai (§11).
 * ⚠️ Mức gấp ghi "CẢNH BÁO GẤP"; "chưa kiểm được" là tin đơn giản, giọng hỏi thăm.
 */
export const SMS_BAO_CON: Record<string, Cap> = {
  ket_qua_kiem: c(
    'KHOAN ĐÃ - CẢNH BÁO GẤP: {ten} đang gặp tình huống nguy hiểm cao. Gọi ngay.',
    'KHOAN ĐÃ - URGENT: {ten} is in a high-risk situation. Call now.',
  ),
  ket_qua_nghi_ngo: c(
    'KHOAN ĐÃ - CẢNH BÁO GẤP: {ten} vừa gặp một yêu cầu có dấu hiệu đáng ngờ. Gọi hỏi ngay.',
    'KHOAN ĐÃ - URGENT: {ten} just received a request with suspicious signs. Call to ask now.',
  ),
  chua_kiem_duoc: c(
    'Khoan Đã: {ten} vừa nhờ kiểm một thứ nhưng chưa kiểm được. Hỏi thăm khi tiện.',
    'Khoan Đã: {ten} asked for a check but it could not be checked. Check in when you can.',
  ),
  otp_trong_cuoc_goi: c(
    'KHOAN ĐÃ - CẢNH BÁO GẤP: máy {ten} vừa nhận mã OTP lúc đang có cuộc gọi. Gọi ngay.',
    'KHOAN ĐÃ - URGENT: {ten} just received a one-time code during a call. Call now.',
  ),
  cai_app_trong_cuoc_goi: c(
    'KHOAN ĐÃ - CẢNH BÁO GẤP: máy {ten} vừa cài ứng dụng mới lúc đang có cuộc gọi. Gọi ngay.',
    'KHOAN ĐÃ - URGENT: {ten} just installed a new app during a call. Call now.',
  ),
  tien_ra_trong_cuoc_goi: c(
    'KHOAN ĐÃ - CẢNH BÁO GẤP: tiền vừa ra khỏi tài khoản của {ten} lúc đang có cuộc gọi. Gọi ngay.',
    'KHOAN ĐÃ - URGENT: money just left {ten}\'s account during a call. Call now.',
  ),
};

/** Dòng trạng thái trên máy bố mẹ sau khi thử nhắn SMS. "Máy đã gửi" ≠ "con đã đọc" (§11). */
export const TRANG_THAI_SMS: Record<string, Cap> = {
  DA_GUI: c('Máy đã gửi SMS tới {ten}.', 'The phone sent an SMS to {ten}.'),
  LOI_GUI: c('Chưa nhắn được SMS tới {ten}.', 'Could not send an SMS to {ten}.'),
  KHONG_XAC_NHAN: c('Chưa xác nhận được SMS tới {ten}.', 'Could not confirm the SMS to {ten}.'),
  KHONG_CO_QUYEN: c('Chưa nhắn được SMS: máy chưa cho phép gửi tin nhắn.', 'No SMS sent: this phone has not allowed sending messages.'),
  KHONG_CO_SO: c('Chưa có số của con trên máy này nên chưa nhắn SMS được.', 'There is no saved number for your family here, so no SMS was sent.'),
};

// ═══════════════ Cảnh báo chính thức trong Ra-đa ═══════════════

/**
 * ⚠️ NÓI VỀ THỦ ĐOẠN, KHÔNG NÓI VỀ TIN NHẮN BÁC ĐANG CẦM (§11, §4.2).
 * Cơ quan nhà nước cảnh báo một KIỂU lừa giống vậy. Họ không xác nhận gì về
 * người đang nhắn cho bác — nên tiêu đề là "thủ đoạn tương tự", không phải
 * "công an xác nhận đây là lừa đảo".
 */
// ═══════════════ Đội phản ứng nhanh ═══════════════

/**
 * ⚠️ KHÔNG CÂU NÀO HỨA MÁY TỰ GỌI. Người dùng chốt 17/9/2026: bỏ hẳn hướng gọi tự
 * động thay bác. Đội chỉ quyết định nút gọi trỏ vào AI.
 */
export const DOI_PHAN_UNG: Record<string, Cap> = {
  TIEU_DE: c('Đội phản ứng nhanh', 'Quick response team'),
  MO_TA: c(
    'Chọn tối đa 3 người bác tin, mỗi người một việc. Khi có cảnh báo, nút gọi sẽ trỏ đúng người. Khoan Đã không tự gọi thay bác.',
    'Choose up to 3 people you trust, each with a job. When a warning appears, the call button points to the right person. Khoan Đã never calls on your behalf.',
  ),
  CHUA_CO_NGUOI: c(
    'Bác chưa lưu người thân nào. Thêm người thân trước rồi lập đội.',
    'You have not saved any family members yet. Add someone first, then build your team.',
  ),
  THEM_NGUOI_THAN: c('Thêm người thân', 'Add a family member'),
  THU_TU_GOI: c('Thứ tự gọi', 'Call order'),
  NGOAI_DOI: c('Người thân chưa vào đội', 'Family members not in the team'),
  THEM_VAO_DOI: c('Thêm vào đội', 'Add to team'),
  BO_KHOI_DOI: c('Bỏ khỏi đội', 'Remove from team'),
  GOI_SOM_HON: c('Gọi sớm hơn', 'Call earlier'),
  GOI_SAU: c('Gọi sau', 'Call later'),
  DAY: c(
    'Đội đã đủ 3 người. Bỏ bớt một người rồi thêm người mới.',
    'The team already has 3 people. Remove someone before adding another.',
  ),
  VAI_NGUOI_GOI: c('Gọi đầu tiên khi có cảnh báo', 'First call on a warning'),
  VAI_HO_TRO_NGAN_HANG: c('Hỗ trợ việc ngân hàng', 'Helps with the bank'),
  VAI_HO_TRO_THIET_BI: c('Hỗ trợ việc điện thoại', 'Helps with the phone'),
  CHUA_CO_VAI: c('Chưa nhận việc nào — vẫn được gọi theo thứ tự', 'No job yet — still called in order'),
  KHONG_SO: c(
    'Chưa có số điện thoại — nút gọi sẽ bỏ qua người này',
    'No phone number — the call button will skip this person',
  ),
  CHUA_LAP_DOI: c(
    'Chưa lập đội — nút gọi đang trỏ vào người đầu danh sách',
    'No team yet — the call button uses the first person on your list',
  ),
  GOI_TIEP: c('Không gọi được? Gọi {ten}', "Can't reach them? Call {ten}"),
};

// ═══════════════ Thông báo gửi người thân ═══════════════

/**
 * Câu TỐI GIẢN cho thông báo gửi người thân, và dòng "bác đã làm gì".
 *
 * ⚠️ KHÔNG NỘI DUNG TIN NHẮN, KHÔNG OTP, KHÔNG SỐ TIỀN (§6.9). ⚠️ "Đã bấm gọi"
 * không có nghĩa là đã nói chuyện được — câu nói đúng thứ hệ thống biết (§9.4).
 * Mã đến từ `backend/src/canh-bao-hai-phia.js`; test giữ hai bên khớp nhau.
 */
export const THONG_BAO_NGUOI_THAN: Record<string, Cap> = {
  dang_gap_rui_ro_cao_goi_ngay: c(
    '{ten} đang gặp tình huống có rủi ro cao. Vui lòng gọi ngay.',
    '{ten} is in a high-risk situation. Please call now.',
  ),
  co_tin_nghi_ngo_theo_doi: c(
    '{ten} vừa gặp một tin có dấu hiệu nghi ngờ. Chưa cần gọi ngay — bạn có thể theo dõi.',
    '{ten} just received a message with suspicious signs. No need to call yet — you can keep an eye on it.',
  ),
  goi_ngay: c('Cần gọi ngay', 'Call now'),
  theo_doi: c('Theo dõi, chưa cần gọi', 'Keep an eye on it, no need to call yet'),
  chua_thao_tac: c('{ten} chưa bấm gì trên màn cảnh báo', "{ten} hasn't pressed anything on the warning yet"),
  da_bam_goi_nguoi_than: c('{ten} đã bấm gọi người thân', '{ten} pressed the button to call family'),
  da_bam_toi_on: c('{ten} đã bấm "Tôi ổn"', '{ten} pressed "I\'m fine"'),
};

// ═══════════════ Theo dõi 72 giờ sau sự cố ═══════════════

/**
 * ⚠️ §11 — KHÔNG HỨA LẤY LẠI ĐƯỢC TIỀN, KHÔNG TRÁCH BÁC. Test chặn các cụm hứa hẹn:
 * `test/theo-doi-72-gio.test.js`. `TB_*` là chữ của lời nhắc trên Android — tầng
 * web nạp xuống, Java không tự viết câu nào.
 */
export const THEO_DOI_72_GIO: Record<string, Cap> = {
  TIEU_DE: c('Đang theo dõi 72 giờ sau sự cố', 'Watching the 72 hours after the incident'),
  CON_LAI: c('Còn khoảng {gio} giờ', 'About {gio} hours left'),
  NHAC_1: c(
    'Đừng chuyển thêm tiền cho bất kỳ ai, kể cả người xưng công an hay ngân hàng.',
    'Do not send more money to anyone, even someone claiming to be the police or the bank.',
  ),
  NHAC_2: c(
    'Ai hứa lấy lại tiền mà đòi nộp phí trước là lừa đảo lần hai.',
    'Anyone who promises to recover your money for an upfront fee is running a second scam.',
  ),
  NHAC_3: c(
    'Gọi ngân hàng bằng số trong danh sách của Khoan Đã hoặc số in ở mặt sau thẻ.',
    'Call your bank using a number from the Khoan Đã list or the one on the back of your card.',
  ),
  KET_THUC: c('Kết thúc theo dõi', 'Stop watching'),
  XEM: c('Xem các việc cần nhớ', 'See what to remember'),
  KHONG_THEO_DOI: c('Hiện không có đợt theo dõi nào.', 'There is no active watch right now.'),
  CO_NHAC_TREN_MAY: c(
    'Điện thoại sẽ nhắc bác ở các mốc 2, 24, 48 và 72 giờ.',
    'Your phone will remind you at 2, 24, 48 and 72 hours.',
  ),
  TB_TIEU_DE: c('Khoan Đã · theo dõi 72 giờ', 'Khoan Đã · 72-hour watch'),
  TB_MOC_2: c(
    'Bác đã gọi ngân hàng khoá tài khoản chưa? Dùng số trong Khoan Đã hoặc số in sau thẻ.',
    'Have you called your bank to lock the account? Use the number in Khoan Đã or on the back of your card.',
  ),
  TB_MOC_24: c(
    'Kẻ gian hay quay lại lần hai. Đừng chuyển thêm tiền, đừng đọc mã cho ai.',
    'Scammers often come back a second time. Do not send more money, do not read out any code.',
  ),
  TB_MOC_48: c(
    'Ai hứa lấy lại tiền mà đòi phí trước là lừa đảo. Hỏi con cháu trước khi làm gì.',
    'Anyone offering to recover your money for a fee is a scam. Ask your family before doing anything.',
  ),
  TB_MOC_72: c(
    'Hết 72 giờ theo dõi. Nếu còn ai liên lạc về chuyện tiền, bác vẫn hỏi con cháu trước.',
    'The 72-hour watch is over. If anyone contacts you about the money, still ask your family first.',
  ),
  XUAT_HO_SO_72H: c(
    'Xuất hồ sơ 72 giờ (bản in & JSON)',
    'Export 72-hour packet (print & JSON)',
  ),
};

// ═══════════════ Số tổng đài ngân hàng ═══════════════

/**
 * ⚠️ Người dùng chốt 17/9/2026: số tổng đài CHỈ để sẵn trong app để bác tự bấm —
 * không mở app ngân hàng, không tự gọi. Không câu nào ở đây được hứa hơn thế.
 */
export const SO_NGAN_HANG: Record<string, Cap> = {
  TIM: c('Tìm ngân hàng', 'Find a bank'),
  KHONG_THAY: c('Danh sách này chưa có ngân hàng đó. Bác gọi số in ở mặt sau thẻ.', 'That bank is not in this list yet. Call the number on the back of your card.'),
  TIEU_DE: c('Số tổng đài ngân hàng', 'Bank hotlines'),
  MO_TA_THE: c(
    'Số lấy từ trang chính thức của từng ngân hàng, có người kiểm lại',
    "Numbers taken from each bank's official website and checked by a person",
  ),
  HUONG_DAN: c(
    'Chỉ gọi số trong danh sách này hoặc số in ở mặt sau thẻ. Không gọi lại số vừa gọi cho bác, không bấm số trong tin nhắn.',
    'Only call a number from this list or the one printed on the back of your card. Never call back the number that called you, and never tap a number in a message.',
  ),
  DANG_TAI: c('Đang tải danh sách số…', 'Loading the list…'),
  RONG: c(
    'Khoan Đã chưa có số ngân hàng nào đã được kiểm lại. Bác gọi số in ở mặt sau thẻ ngân hàng.',
    'Khoan Đã has no checked bank numbers yet. Call the number printed on the back of your bank card.',
  ),
  LOI: c(
    'Chưa tải được danh sách số. Bác gọi số in ở mặt sau thẻ ngân hàng.',
    'Could not load the list. Call the number printed on the back of your bank card.',
  ),
  GOI: c('Gọi {so}', 'Call {so}'),
  NGUON: c('Nguồn: {tenMien} · kiểm lại ngày {ngay}', 'Source: {tenMien} · checked on {ngay}'),
  TIN_KHOA_THE: c('Soạn tin khoá thẻ: {cuPhap} gửi {so}', 'Text to lock the card: {cuPhap} to {so}'),
  TIN_KHOA_SO: c('Soạn tin khoá ngân hàng số: {cuPhap} gửi {so}', 'Text to lock digital banking: {cuPhap} to {so}'),
  MO_DANH_SACH: c('Xem số tổng đài ngân hàng', 'Show bank hotlines'),
  DONG_DANH_SACH: c('Ẩn số tổng đài ngân hàng', 'Hide bank hotlines'),
};

export const CANH_BAO_CHINH_THUC: Record<string, Cap> = {
  TIEU_DE: c('Cơ quan nhà nước đã cảnh báo thủ đoạn tương tự', 'Authorities have warned about a similar tactic'),
  XEM_NOI_DUNG: c('Xem cảnh báo', 'Read the warning'),
  CONG_BO: c('Công bố ngày {ngay}', 'Published {ngay}'),
  DOC_BAN_GOC: c('Đọc cảnh báo gốc trên {tenMien}', 'Read the original warning on {tenMien}'),
};

// ═══════════════ Tra cứu ═══════════════

/**
 * ⚠️ THIẾU MÃ THÌ TRẢ VỀ `null`, KHÔNG trả về chính cái mã.
 *
 * Trả về mã trần nghĩa là người dùng nhìn thấy `FIN_ORG_CLAIM_PERSONAL_ACCOUNT`
 * giữa màn hình — và không ai phát hiện ra vì màn hình vẫn có chữ. Trả `null`
 * để chỗ gọi phải quyết định làm gì, và để `catalog.test.ts` bắt được.
 */
export const TRUNG_TAM_BAO_VE: Record<string, Cap> = {
  BACK: c('Quay lại', 'Back'),
  CENTER_TITLE: c('Trung tâm Bảo vệ Khoan Đã', 'Khoan Đã Protection Center'),
  CENTER_SUBTITLE: c('Ba việc chính: dừng lại, xác minh, nhờ người thân hỗ trợ.', 'Three steps: pause, verify, and ask someone you trust for help.'),
  GESTURE_TITLE: c('Cử chỉ cầu cứu', 'Rescue gestures'),
  GESTURE_HELP: c('Khi app đang mở, bác có thể úp máy yên trên bàn hoặc lắc máy ba nhịp để mở màn cầu cứu. Cử chỉ không tự gọi hay gửi tin.', 'While the app is open, place the phone face-down on a table or shake it three times to open the help screen. The gesture never calls or sends a message.'),
  GESTURE_FACE_DOWN: c('Úp máy yên trên bàn', 'Place phone face-down'),
  GESTURE_SHAKE: c('Lắc máy ba nhịp', 'Shake three times'),
  GESTURE_PRIVACY: c('Chỉ dùng cảm biến chuyển động trên máy. Cử chỉ chỉ hoạt động khi Khoan Đã đang mở; tạm dừng khi bác chuyển sang ứng dụng khác.', 'Uses the motion sensor on this device. Gestures work only while Khoan Đã is open and pause when you switch apps.'),
  GESTURE_FOREGROUND: c('Cử chỉ đã bật và đang nghe khi app mở. Thử úp máy yên trên bàn hoặc lắc ba nhịp; màn cầu cứu cho phép bác hủy.', 'Gestures are enabled while the app is open. Try placing the phone face-down or shaking it three times; you can cancel the help screen.'),
  GESTURE_UNAVAILABLE: c('Thiết bị này chưa hỗ trợ cảm biến hoặc cử chỉ chỉ dùng trong APK. Bác vẫn có thể mở màn cầu cứu bằng nút SOS bên dưới.', 'Motion sensing is unavailable on this device or in the web version. You can still open the help screen with the SOS button below.'),
  GESTURE_APK_ONLY: c('Chưa bật được cử chỉ trên thiết bị này. Bác vẫn có thể dùng nút SOS.', 'Gestures could not be enabled on this device. The SOS button remains available.'),
  SAFE_EXIT_TITLE: c('Thoát cuộc gọi an toàn', 'Safe Exit'),
  SAFE_EXIT_HELP: c('Bác có thể dùng một câu ngắn để kết thúc trao đổi và tự gọi lại qua số chính thức.', 'Use a short phrase to end the conversation and call back through an official number.'),
  SAFE_EXIT_LINE: c('Máy tôi sắp hết pin, tôi sẽ gọi lại sau.', 'My phone is about to run out of battery. I will call back later.'),
  SAFE_EXIT_LIMIT: c('Khoan Đã không đổi phần trăm pin và không tự kết thúc cuộc gọi. Nếu cần, bác hãy tự bấm nút kết thúc cuộc gọi trên điện thoại.', 'Khoan Đã does not change the battery level or end calls. If needed, press the phone’s end-call button yourself.'),
  SPEAK_FOR_ME: c('Phát câu nói giúp tôi', 'Speak this phrase'),
  SPEAK_AGAIN: c('Đọc lại câu nói', 'Speak again'),
  SAFE_REPLY_1: c('Tôi cần hỏi ý kiến người nhà trước.', 'I need to ask my family first.'),
  SAFE_REPLY_2: c('Tôi không thực hiện giao dịch qua điện thoại.', 'I do not make transactions over the phone.'),
  SAFE_REPLY_3: c('Tôi sẽ liên hệ cơ quan chức năng qua số chính thức.', 'I will contact the relevant office using its official number.'),
  SAFE_REPLY_4: c('Tôi đang bận, tôi sẽ gọi lại sau.', 'I am busy. I will call back later.'),
  CALL_TRUSTED: c('Gọi người thân', 'Call a trusted person'),
  RETURN_TO_CENTER: c('Trở lại trung tâm bảo vệ', 'Return to Protection Center'),
  FAMILY_TITLE: c('Hỗ trợ gia đình', 'Family support'),
  FAMILY_HELP: c('Quản lý số người thân đã lưu. Khoan Đã chỉ mở cuộc gọi hoặc tin nhắn sau khi bác chọn.', 'Manage saved trusted contacts. Khoan Đã opens a call or message only after you choose.'),
  MANAGE_CONTACTS: c('Người thân tin cậy', 'Trusted contacts'),
  OPEN_SOS: c('Mở màn hỗ trợ khẩn cấp', 'Open emergency help'),
  THREE_STEPS: c('DỪNG LẠI  ·  XÁC MINH  ·  NHỜ GIÚP ĐỠ', 'PAUSE  ·  VERIFY  ·  ASK FOR HELP'),
  RESCUE_TITLE: c('Bác cần giúp đỡ ngay lúc này?', 'Do you need help right now?'),
  RESCUE_HELP: c('Bác có thể gọi người thân, phát câu giúp kết thúc cuộc gọi, hoặc mở màn SOS. Không có cuộc gọi hay tin nhắn nào được gửi tự động.', 'You can call someone you trust, play a phrase to end a call, or open SOS. No call or message is sent automatically.'),
  CANCEL_RESCUE: c('Tôi ổn, đóng màn này', 'I am okay, close this screen'),
  OPEN_SAFE_EXIT: c('Mở câu nói giúp kết thúc cuộc gọi', 'Open Safe Exit phrase'),
  CENTER_MENU: c('Trung tâm Bảo vệ', 'Protection Center'),
  CENTER_MENU_HELP: c('Cử chỉ cầu cứu, thoát cuộc gọi và hỗ trợ gia đình', 'Rescue gestures, Safe Exit, and family support'),
  PERMISSION_TITLE: c('Quyền và thông báo', 'Permissions and notifications'),
  PERMISSION_HELP: c('Xem quyền nào đang bật và tự thay đổi trong Cài đặt của điện thoại.', 'Review enabled permissions and change them in your phone settings.'),
  OPEN_PERMISSIONS: c('Xem quyền đang dùng', 'Review permissions'),
  TTS_UNAVAILABLE: c('Chưa phát được câu nói. Bác vẫn có thể tự đọc câu trên màn hình.', 'Could not play the phrase. You can read it from the screen.'),
  IN_SITU_TITLE: c('Trợ lý phản hồi tại chỗ', 'In-situ response assistant'),
  IN_SITU_HELP: c('Bác có thể dừng trao đổi, dùng câu trả lời trung tính hoặc chuẩn bị nội dung để tự chọn người nhận. Khoan Đã không tự gửi tin.', 'You can stop the conversation, copy a neutral response, or prepare content and choose who receives it. Khoan Đã never sends messages automatically.'),
  IN_SITU_MORE: c('Cần trợ giúp thêm?', 'Need more help?'),
  // Nhãn ngắn cho nút trong hàng hai cột (nhãn đầy đủ SEND_TO_FAMILY xuống 4 dòng ở khổ 375px).
  SEND_TO_FAMILY_SHORT: c('Gửi người thân', 'Send to family'),
  SAFE_REPLY: c('Trả lời an toàn', 'Safe response'),
  RESPONSE_COPIED: c('Đã chép câu trả lời. Bác tự xem lại rồi mới dán hoặc gửi.', 'Response copied. Review it before pasting or sending.'),
  STOP_CONTACT: c('Ngừng liên lạc', 'Stop contact'),
  STOP_CONTACT_HELP: c('Đừng bấm đường dẫn, chuyển tiền hoặc đọc mã. Giữ lại tin nhắn để xác minh.', 'Do not tap links, transfer money, or share codes. Keep the message so you can verify it.'),
  STOP_CONTACT_DETAIL: c('Bác có thể dừng trả lời ngay. Nếu muốn, tự dùng chức năng chặn trong ứng dụng nhắn tin; Khoan Đã không chặn thay bác và không xóa cuộc trò chuyện.', 'You can stop replying now. If you choose, use the messaging app’s own block feature. Khoan Đã cannot block for you or delete the conversation.'),
  FINAL_NEUTRAL_REPLY: c('Chép câu kết thúc trao đổi', 'Copy a neutral closing response'),
  SEND_TO_FAMILY: c('Gửi bằng chứng cho người thân', 'Share evidence with family'),
  SEND_TO_FAMILY_HELP: c('Xem lại bản đã che bớt thông tin rồi tự chọn ứng dụng/người nhận.', 'Review a redacted summary, then choose the app and recipient.'),
  EVIDENCE_TITLE: c('Chuẩn bị nội dung chia sẻ', 'Prepare content to share'),
  EVIDENCE_NOTE: c('Con ơi, bố/mẹ vừa nhận được tin nhắn này và cần xác minh trước khi làm theo yêu cầu. Con xem giúp bố/mẹ nhé.', 'I received this message and want to verify it before following the request. Could you help me check it?'),
  EVIDENCE_TIME: c('Thời điểm chuẩn bị', 'Prepared at'),
  EVIDENCE_MESSAGE: c('Nội dung đã che bớt mã và dãy số dài', 'Message with codes and long number sequences masked'),
  EVIDENCE_RESULT: c('Mức hệ thống trả về', 'System result'),
  EVIDENCE_REASON: c('Dấu hiệu hệ thống nêu', 'Signals returned by the system'),
  EVIDENCE_LIMIT_NOTE: c('Đây là kết quả kiểm nội dung được chia sẻ, không xác minh danh tính người gửi.', 'This is an analysis of the shared content; it does not verify the sender’s identity.'),
  EVIDENCE_UNAVAILABLE: c('chưa có kết luận', 'no conclusion available'),
  EVIDENCE_PRIVACY: c('Bản xem trước chỉ gồm ghi chú, thời điểm, nội dung chữ đã che một số mã/dãy số và mức do hệ thống trả về. Ảnh gốc không được đính kèm. Chỉ chia sẻ khi bác đã xem lại.', 'The preview contains a note, timestamp, text with some codes/long numbers masked, and the system result. The original image is not attached. Share only after reviewing.'),
  EVIDENCE_PREVIEW: c('Bản xem trước sẽ được chia sẻ', 'Preview to be shared'),
  OPEN_SHARE_SHEET: c('Mở bảng chia sẻ', 'Open share sheet'),
  OPEN_TRUSTED_CONTACTS: c('Chọn người thân trong Khoan Đã', 'Choose a trusted contact in Khoan Đã'),
  OPEN_SAVED_CONTACT: c('Soạn tin nhắn cho {ten}', 'Compose a message to {ten}'),
  EVIDENCE_COPIED: c('Đã chép bản xem trước. Bác tự chọn nơi gửi.', 'Preview copied. Choose where to send it.'),
  EVIDENCE_SHARED_SHEET: c('Đã mở bảng chia sẻ của điện thoại. Chưa gửi cho ai cho tới khi bác chọn người nhận và xác nhận.', 'The phone share sheet opened. Nothing is sent until you choose a recipient and confirm.'),
  EVIDENCE_SHARE_FAILED: c('Chưa mở được bảng chia sẻ. Bác có thể thử lại hoặc chép nội dung.', 'Could not open the share sheet. Try again or copy the content.'),
  COPY_UNAVAILABLE: c('Máy chưa cho phép chép tự động. Bác có thể chọn và chép nội dung trên màn hình.', 'Automatic copy is unavailable. Select and copy the text on screen.'),
  OTP_REMINDER: c('KHÔNG ĐỌC MÃ OTP CHO NGƯỜI LẠ.', 'NEVER SHARE AN OTP WITH A STRANGER.'),
  PRIMARY_ACTION: c('Việc nên làm trước', 'Suggested first step'),
  PRIMARY_OTP: c('Không đọc mã. Gọi người thân để cùng xác minh.', 'Do not share the code. Call someone you trust to verify.'),
  PRIMARY_FAMILY: c('Gọi lại số cũ đã lưu của người thân để xác minh.', 'Call your family member’s previously saved number to verify.'),
  PRIMARY_STOP: c('Dừng trả lời và không bấm đường dẫn. Nhờ người thân xem cùng.', 'Stop replying and do not tap links. Ask someone you trust to review it.'),
  PRIMARY_REPLY: c('Dùng câu trả lời trung tính, hoặc không trả lời.', 'Use a neutral response, or do not reply.'),
  PRIMARY_BANK: c('Không dùng số người gửi. Tự tra và gọi ngân hàng qua kênh chính thức.', 'Do not use the sender’s number. Find and call the bank through an official channel.'),
  OPEN_BANK_DIRECTORY: c('Mở danh sách số ngân hàng', 'Open bank phone directory'),
  KEYBOARD_TITLE: c('Khoan Đã Keyboard', 'Khoan Da Keyboard'),
  KEYBOARD_HELP: c('Bàn phím tiếng Việt tùy chọn có phím kiểm tra bản nháp và câu mẫu. Bác tự bật trong Cài đặt Android; bàn phím khác vẫn dùng được bất cứ lúc nào.', 'An optional Vietnamese keyboard with a draft-check action and response template. Enable it yourself in Android Settings; you can switch back to another keyboard anytime.'),
  KEYBOARD_STATUS_UNKNOWN: c('Chưa đọc được trạng thái bàn phím trên máy này.', 'Keyboard status is unavailable on this device.'),
  KEYBOARD_ENABLED: c('Bàn phím Khoan Đã đã được bật trong Android. Bác vẫn cần chọn nó khi nhập chữ.', 'Khoan Da Keyboard is enabled in Android. Select it when entering text.'),
  KEYBOARD_DISABLED: c('Bàn phím đang tắt. Chưa có nội dung nào được bàn phím xử lý.', 'The keyboard is disabled. It has not processed any text.'),
  KEYBOARD_APK_ONLY: c('Bàn phím Android chỉ có trong ứng dụng APK.', 'The Android keyboard is only available in the APK app.'),
  KEYBOARD_SETUP_TITLE: c('Bật bàn phím khi bác muốn', 'Enable the keyboard when you choose'),
  KEYBOARD_SHORT: c('Không lưu những gì bác gõ. Chỉ kiểm tra khi bác bấm và xác nhận; khi đó nội dung có thể được gửi lên máy chủ.', 'It does not store what you type. It checks only when you tap and confirm; the text may then be sent to our server.'),
  KEYBOARD_MORE: c('Bàn phím làm gì với chữ bác gõ?', 'What happens to what you type?'),
  KEYBOARD_PRIVACY: c('Bàn phím không lưu lịch sử gõ, không đọc ô mật khẩu/PIN và không phân tích nền. Khi bác bấm “Kiểm tra bản nháp”, app hiện nội dung để xác nhận trước khi chuyển sang bộ phân tích hiện có; lượt kiểm có thể gửi nội dung lên máy chủ theo thông báo của app.', 'The keyboard does not store typing history, read password/PIN fields, or analyze in the background. When you tap “Check draft,” it shows a confirmation before handing the text to the existing analysis service; the check may send content to the server as disclosed in the app.'),
  KEYBOARD_OPEN_SETTINGS: c('Mở Cài đặt bàn phím', 'Open keyboard settings'),
  KEYBOARD_SELECT: c('Chọn bàn phím để nhập', 'Choose keyboard for typing'),
  KEYBOARD_SETTINGS_FAILED: c('Chưa mở được Cài đặt bàn phím. Bác có thể vào Cài đặt Android → Bàn phím.', 'Could not open keyboard settings. Open Android Settings → Keyboard.'),
  KEYBOARD_ENABLE_FIRST: c('Bác bật bàn phím trong Cài đặt trước rồi quay lại chọn.', 'Enable the keyboard in Settings first, then return to select it.'),
  KEYBOARD_PICKER_FAILED: c('Chưa mở được danh sách bàn phím.', 'Could not open the keyboard picker.'),
  KEYBOARD_LIMIT_TITLE: c('Giới hạn của kiểm tra', 'Limits of draft checking'),
  KEYBOARD_LIMIT: c('Bàn phím không biết nội dung đang hiển thị trong ứng dụng khác và không khóa được giao dịch. Chỉ kiểm tra phần chữ trước con trỏ sau khi bác bấm và xác nhận. Mức rủi ro do cùng bộ phân tích chuẩn của Khoan Đã trả về.', 'The keyboard cannot see messages displayed in other apps or stop a transaction. It checks only text before the cursor after you tap and confirm. Risk results come from Khoan Da’s existing analysis service.'),
  THU_KY_TITLE: c('Thư ký nghe máy hộ', 'Call Screening Assistant'),
  THU_KY_HELP: c('Trợ lý tự động hỏi tên và lý do gọi từ số lạ, sau đó ghi lại tóm tắt để bác và gia đình tự kiểm tra.', 'An automated assistant asks unknown callers for their name and reason for calling, then saves a summary for you and your family to review.'),
  OPEN_THU_KY: c('Mở Thư ký nghe máy hộ', 'Open Call Screening Assistant'),
  PLAY_DETERRENCE: c('Phát loa cảnh báo cho đầu dây bên kia', 'Play warning message on speaker'),
  DETERRENCE_LINE: c('Thông báo từ Khoan Đã: Cuộc gọi này đang được ghi nhận dấu hiệu bất thường. Chủ máy không chuyển tiền hay đọc mã qua điện thoại và sẽ kiểm tra lại với gia đình qua số chính thức.', 'Notice from Khoan Đã: Unusual signs were noted on this call. The phone owner does not transfer money or share codes by phone and will verify with family via official numbers.'),
  WEB_LAB_TITLE: c('Thử nghiệm trực tiếp trên Web (dành cho BGK)', 'Live Web Interactive Lab (for Judges)'),
  WEB_LAB_HELP: c('Trải nghiệm đầy đủ màn Trình diễn 2 máy và các cảnh báo nhúng hệ thống ngay trên trình duyệt mà không cần cài APK.', 'Try the 2-phone live simulator and embedded protection warnings right in your browser without installing the APK.'),
  WEB_LAB_OPEN_2_PHONE: c('Mở Trình diễn 2 máy trực tiếp (Bố mẹ ↔ Con)', 'Open 2-Phone Live Simulator (Parent ↔ Family)'),
  OPEN_WEB_LAB: c('Mở Phòng thử nghiệm BGK 5 Tab (QR, SSE thật, Extension)', 'Open 5-Tab Live Judge Lab (QR, Live SSE, Extension)'),
  WEB_LAB_COPILOT_NFC: c('Thử cảnh báo: Ngân hàng + NFC đang bật', 'Try warning: Bank app + NFC on during call'),
  WEB_LAB_COPILOT_REMOTE: c('Thử cảnh báo: AnyDesk / Bật Trợ năng lúc gọi', 'Try warning: Remote control / Accessibility on call'),
  WEB_LAB_COPILOT_RECALL: c('Thử cảnh báo: Thu hồi tin nhắn lúc gọi', 'Try warning: Flagged message recalled on call'),
  WEB_LAB_ANALYZE_DOMAIN: c('Chạy thật: Bắt link ghép mạo danh + .apk (Tầng 0 & AI)', 'Run live: Catch compound domain + .apk (Layer 0 & AI)'),
  WEB_LAB_ANALYZE_QR: c('Chạy thật: Giải mã VietQR mạo danh & đối chiếu SHA-256', 'Run live: Decode trap VietQR & check SHA-256 hash'),
};

export const VIETQR_UI: Record<string, Cap> = {
  TIEU_DE_URL: c('QR chứa đường dẫn web (đọc cục bộ)', 'QR contains a web link (read on device)'),
  TIEU_DE_SCHEME: c('QR chứa lệnh điều hướng lạ (đọc cục bộ)', 'QR contains a special URI scheme (read on device)'),
  TIEU_DE_VIETQR: c('Thông tin mã QR chuyển khoản (đọc cục bộ)', 'Bank transfer QR details (read on device)'),
};

export const TOTEM_UI: Record<string, Cap> = {
  TIEU_DE: c('Tín hiệu gia đình đổi mỗi ngày', 'Daily rotating family totem'),
  MO_TA: c('Mỗi ngày tự đổi 1 bộ màu, biểu tượng và số kiểm chứng (11.520 tổ hợp) giống nhau trên máy bố mẹ và máy con, hoàn toàn ngoại tuyến.', 'Automatically rotates a matching color, symbol, and 2-digit check code (11,520 combinations) every day on both devices, 100% offline.'),
  GIU_XEM_TOTEM: c('Nhấn giữ (hoặc giữ phím Cách) để xem tín hiệu hôm nay', 'Press and hold (or hold Space) to reveal today’s totem'),
  MA_GHEP_NHAN: c('Mã ghép nhà mình:', 'Family sync seed:'),
  DOI_MA: c('Đổi mã', 'New seed'),
  NHAP_MA_PLACEHOLDER: c('Nhập mã 8 ký tự từ máy con', 'Enter 8-character seed from family'),
  DONG_BO: c('Đồng bộ', 'Sync'),
};

/** Thẻ "Thử bình tĩnh 5 giây". ⚠️ Không câu nào ở đây được nói "là người thật" — xem lib/the-binh-tinh.ts. */
export const THE_BINH_TINH_UI: Record<string, Cap> = {
  NUT_VAO: c('Cuộc gọi video nghi ngờ?', 'Suspicious video call?'),
  NUT_VAO_PHU: c('Nhờ người kia làm một động tác nhỏ', 'Ask the caller to do one small thing'),
  TIEU_DE: c('Thử bình tĩnh 5 giây', 'Calm 5-second check'),
  QUAY_LAI: c('Quay lại', 'Back'),
  DOC_LAI: c('Đọc lại', 'Read again'),
  BUOC_1: c('Bước 1. Bác nhờ người trong máy làm việc này:', 'Step 1. Ask the person on the screen to do this:'),
  BUOC_2: c('Bước 2. Bác hỏi tiếp:', 'Step 2. Now ask:'),
  HUONG_trai: c('trái', 'left'),
  HUONG_phai: c('phải', 'right'),
  DONG_TAC_bop_ma: c('Quay hẳn mặt sang bên {huong}, rồi bóp nhẹ má.', 'Turn your face fully to the {huong}, then gently squeeze your cheek.'),
  DONG_TAC_gap_tai: c('Quay hẳn mặt sang bên {huong}, rồi gấp vành tai lại.', 'Turn your face fully to the {huong}, then fold your ear.'),
  DONG_TAC_an_mui: c('Quay hẳn mặt sang bên {huong}, rồi ấn đầu mũi xuống.', 'Turn your face fully to the {huong}, then press down the tip of your nose.'),
  DONG_TAC_keo_moi: c('Quay hẳn mặt sang bên {huong}, rồi kéo nhẹ khoé miệng.', 'Turn your face fully to the {huong}, then gently pull the corner of your mouth.'),
  DU_PHONG: c('Đưa máy lại sát mặt, rồi nghiêng đầu dưới bóng đèn.', 'Bring the phone close to your face, then tilt your head under a light.'),
  NUT_DU_PHONG: c('Họ không tiện làm', 'They cannot do that'),
  HOI_MAT_KHAU: c('Mật khẩu nhà mình là gì?', 'What is our family password?'),
  GIO_NGON: c('Vừa nói vừa giơ {so} ngón tay trước mặt.', 'Hold up {so} finger(s) in front of your face while you answer.'),
  TRE_HOI: c('Bác hỏi xong thì bấm đây', 'Tap here once you have asked'),
  TRE_DAP: c('Họ bắt đầu trả lời thì bấm lần nữa', 'Tap again when they start to answer'),
  TRE_KQ: c('Họ trả lời sau khoảng {n} giây. Chậm hay nhanh vẫn chưa cho biết người đó là ai.', 'They answered after about {n} seconds. Slow or fast, it does not tell you who they are.'),
  GOI_NHO: c('Câu nhắc của bác (đừng đọc thành tiếng):', 'Your reminder (do not say it aloud):'),
  NHO_TRONG_DAU: c('Bác tự nhớ mật khẩu trong đầu, đừng nhắc hộ người kia.', 'You know the password. Do not help the caller remember it.'),
  CHUA_CO_MAT_KHAU: c('Nhà mình chưa đặt mật khẩu. Bác hỏi một chuyện chỉ người nhà mới biết.', 'No family password yet. Ask about something only your family knows.'),
  DAU_HIEU_NE: c('Để ý xem họ có né, nổi nóng, giục bác, hay nói “mạng lag” không.', 'Watch for dodging, anger, rushing you, or “the connection is bad”.'),
  NUT_NE: c('Họ né, cáu, hoặc bảo mạng lag', 'They dodged, got angry, or blamed the connection'),
  NUT_LAM_DUOC: c('Họ làm theo được', 'They did it'),
  NUT_KHONG_RO: c('Bác không chắc', 'I am not sure'),
  DOI_THE: c('Đổi thẻ khác', 'Try another one'),
  KQ_NE_TRANH: c('Né tránh là lý do đủ để dừng cuộc gọi này. Bác đừng chuyển tiền, đừng đọc mã.', 'Dodging is reason enough to stop this call. Do not send money or read out any code.'),
  KQ_LAM_DUOC: c('Làm được cũng chưa chắc là người nhà. Máy tính bây giờ giả mặt rất khéo. Bác vẫn nên gọi lại.', 'Doing it does not prove who they are. Computers can fake faces very well now. Please still call back.'),
  KQ_KHONG_RO: c('Không chắc thì cứ dừng lại. Người nhà sẽ không giận vì bác gọi lại.', 'If you are not sure, stop. Family will not mind you calling back.'),
  KHONG_XEM_DUOC: c('Khoan Đã không xem được cuộc gọi này, nên chưa kiểm được người bên kia là ai.', 'Khoan Đã cannot see this call, so it has not checked who is on the other side.'),
  CUP_MAY_TRUOC: c('Bác bấm cúp máy trước, rồi gọi lại số đã lưu.', 'Hang up first, then call back on the saved number.'),
  GOI_LAI: c('Cúp máy và gọi lại {ten}', 'Hang up and call {ten} back'),
  NGUOI_THAN: c('người thân', 'family'),
  CHUA_CO_SO: c('Lưu số người thân để gọi lại', 'Save a family number to call back'),
  TOI_ON: c('Tôi ổn, không có gì nguy hiểm', 'I’m fine, nothing dangerous here'),
};

export const THU_KY_UI: Record<string, Cap> = {
  TIEU_DE: c('Thư ký nghe máy hộ', 'Call Screening Assistant'),
  PHU_DE: c('Trợ lý tự động hỏi lý do gọi lạ · Dùng chung bộ luật chuẩn Khoan Đã', 'Automated unknown-call screening · Powered by Khoan Đã single rule engine'),
  QUAY_LAI: c('Quay lại', 'Back'),
  DANG_BAT_TIENG: c('Đang bật tiếng', 'Voice on'),
  DANG_TAT_TIENG: c('Đang tắt tiếng', 'Voice muted'),
  TAB_THU: c('Thử cuộc gọi', 'Test call'),
  TAB_DANH_SACH: c('Danh sách', 'Call log'),
  TAB_BO_LUAT: c('Bộ luật', 'Rule pack'),
  TAB_CAI_DAT: c('Cài đặt', 'Settings'),
  BAT_DAU_CUOC_GOI: c('Bắt đầu cuộc gọi', 'Start call'),
  NGAT_LOI: c('Ngắt lời trợ lý', 'Stop speaking'),
  PHAT_LOA_CANH_BAO: c('Phát loa cảnh báo', 'Play warning on speaker'),
  TT_KHAN_CAP: c('Khẩn cấp — Cần người kiểm tra ngay', 'Emergency — Needs immediate human check'),
  TT_DANG_NGO: c('Có dấu hiệu đáng ngờ', 'Suspicious signs noted'),
  TT_THONG_THUONG: c('Trao đổi thông thường (chưa xác minh danh tính)', 'Routine call (caller identity unverified)'),
  TT_NGUOI_QUEN: c('Số tin cậy theo cấu hình', 'Configured trusted number'),
  TT_LOI_HE_THONG: c('Gián đoạn — Đã lưu lời nhắn dự phòng', 'Interrupted — Fallback message saved'),
  TT_CHUA_RO: c('Chưa đủ thông tin — Cần kiểm tra', 'Insufficient info — Needs review'),
  PHONG_THU_TIEU_DE: c('Phòng thử nghiệm cuộc gọi', 'Call screening lab'),
  PHONG_THU_MO_TA: c('Nghe cách trợ lý hỏi tối đa 1 câu, trích xuất thực thể và đẩy tóm tắt sang gia đình.', 'Hear how the assistant asks at most 1 clarifying question, extracts entities, and prepares a family summary.'),
  THU_LOI_AI: c('Thử tình huống AI lỗi', 'Simulate AI outage'),
  CHAY_NHANH_KICH_BAN: c('Chạy nhanh kịch bản tiêu biểu:', 'Quick-run sample scenarios:'),
  GIAI_THICH_CHO_BAC: c('Giải thích dễ hiểu cho bác', 'Plain-language explanation'),
  TOM_TAT_GIA_DINH: c('Tóm tắt chuyển cho gia đình:', 'Summary for family review:'),
  GIAO_DIEN_BAC: c('Giao diện Bác', 'Elder view'),
  QUAN_LY_CON_CHAU: c('Quản lý Con cháu', 'Family reviewer'),
  LOC_TAT_CA: c('Tất cả', 'All'),
  LOC_CHUA_XAC_MINH: c('Chưa xác minh', 'Unreviewed'),
  LOC_KHAN_CAP: c('Khẩn cấp', 'Emergency'),
  LOC_DANG_NGO: c('Đáng ngờ', 'Suspicious'),
  TOI_SE_KIEM_TRA: c('Tôi sẽ kiểm tra', 'I will check'),
  DA_KIEM_CHUNG: c('Đã kiểm chứng', 'Verified'),
  DANH_DAU_DANG_NGO: c('Đáng ngờ', 'Suspicious'),
  DANH_DAU_KHONG_RO: c('Không rõ', 'Unclear'),
  XOA: c('Xóa', 'Delete'),
  BAT_THU_KY_TIEU_DE: c('Bật Thư ký nghe máy hộ', 'Enable Call Screening Assistant'),
  BAT_THU_KY_MO_TA: c('Khoan Đã có thể hỏi người lạ gọi việc gì trước khi báo cho bác.', 'Khoan Đã can ask unknown callers why they are calling and summarize it for you.'),
  CACH_XU_LY: c('Cách xử lý cuộc gọi', 'Call handling mode'),
  CACH_NHAN_LOI_NHAN: c('Cách nhận lời nhắn', 'Summary recipient'),
  PHAM_VI_CHIA_SE: c('Phạm vi chia sẻ với người hỗ trợ (§2.1)', 'Sharing scope with family (§2.1)'),
  LUU_Y_HA_TANG_TIEU_DE: c('Lưu ý hạ tầng', 'Infrastructure note'),
  LUU_Y_HA_TANG_NOI_DUNG: c('Khả năng tự động đưa cuộc gọi số lạ từ nhà mạng qua trợ lý phụ thuộc hạ tầng tổng đài và quy định chuyển tiếp của nhà mạng. Phiên bản hiện tại phục vụ thử nghiệm bộ luật, kịch bản hội thoại và bảng kiểm tra gia đình.', 'Automatic carrier-level call routing depends on telecom forwarding support. This version provides full rule-pack screening, interactive call simulation, and paired family review.'),
  GD_TIEU_DE_CUOC_GOI: c('Cuộc gọi số lạ qua Thư ký nghe máy hộ', 'Unknown calls screened by Assistant'),
  GD_CHUA_CO_CUOC_GOI: c('Chưa có cuộc gọi số lạ nào được ghi nhận từ máy bố mẹ.', 'No screened unknown calls recorded from your parents’ device yet.'),
  GD_BAO_NHAM_NUT: c('Đánh dấu là báo nhầm', 'Mark as false alarm'),
  GD_DA_GHI_BAO_NHAM: c('Đã ghi nhận là báo nhầm để hiệu chỉnh ngưỡng (§4.6).', 'Recorded as a false alarm for threshold calibration (§4.6).'),
  CO_PILOT_CHE_DO_THU_KY: c('Thư ký hỏi hộ', 'Screening mode'),
  CO_PILOT_CHE_DO_LOA_NGOAI: c('Loa ngoài tại chỗ (Co-Pilot)', 'Speakerphone Co-Pilot'),
  CO_PILOT_TIEU_DE: c('Trợ lý loa ngoài tại chỗ', 'Live Speakerphone Co-Pilot'),
  CO_PILOT_MO_TA: c('Khi đang bật loa ngoài, ghi nhận lời người gọi để xem gợi ý tại chỗ, câu cúp máy lịch sự và tóm tắt sạch gửi gia đình.', 'While on speakerphone, log what the caller says for live guidance, polite hang-up scripts, and a clean family summary.'),
  CO_PILOT_BAT_DAU: c('Bắt đầu phiên loa ngoài', 'Start speakerphone session'),
  CO_PILOT_GUI_LUOT: c('Phân tích lời vừa nghe', 'Analyze caller statement'),
  CO_PILOT_KET_THUC: c('Kết thúc & tạo tóm tắt gia đình', 'End call & build family summary'),
  CO_PILOT_NEN_CUP_MAY: c('Khuyến nghị: Đọc câu từ chối lịch sự, tắt máy và gọi người thân', 'Suggested: Read polite hang-up line, end call, and call family'),
  CO_PILOT_CAU_CUP_MAY: c('Câu cúp máy lịch sự bác có thể đọc hoặc phát loa:', 'Polite hang-up scripts you can read or play aloud:'),
  CO_PILOT_DOC_TO: c('Phát loa câu này', 'Speak this line'),
  CO_PILOT_CHEP: c('Chép câu', 'Copy line'),
  CO_PILOT_TOM_TAT_GIA_DINH: c('Tóm tắt sạch gửi cho gia đình (§6.9):', 'Clean family status summary (§6.9):'),
  CO_PILOT_PLACEHOLDER: c('Gõ hoặc đọc lời đầu dây bên kia đang nói...', 'Type or dictate what the caller just said...'),
  CO_PILOT_CON_DANG_NGHE: c('Phiên loa ngoài đang mở · Khoan Đã không tự ngắt cuộc gọi thay bác.', 'Speakerphone session active · Khoan Đã never ends calls on your behalf.'),
  CO_PILOT_MIC: c('Nói bằng micro', 'Speak with microphone'),
  CO_PILOT_SO_GOI_LABEL: c('Số hoặc tên người gọi (tuỳ chọn)', 'Caller number or label (optional)'),
  CO_PILOT_SO_GOI_PLACEHOLDER: c('Ví dụ: Số lạ hoặc 0981...', 'Example: Unknown caller or 0981...'),
  CO_PILOT_DA_CHEP: c('Đã chép câu trả lời', 'Line copied'),
  LOI_KET_NOI_MAY_CHU: c('Không kết nối được tới máy chủ Thư ký nghe máy hộ.', 'Could not reach the Call Screening Assistant server.'),
  LOI_CHUA_CO_GIONG: c('Máy chưa có giọng đọc phù hợp. Vui lòng kiểm tra cài đặt giọng nói.', 'No matching speech voice found on this device. Please check voice settings.'),
  LOI_PHAT_GIONG: c('Không phát được giọng đọc trên thiết bị này.', 'Could not play speech on this device.'),
  LOI_BAT_DAU_CUOC_GOI: c('Chưa bắt đầu được cuộc gọi thử nghiệm.', 'Could not start the test call.'),
  LOI_GUI_LUOT: c('Không gửi được lượt hội thoại.', 'Could not send this conversation turn.'),
  LOI_CHAY_KICH_BAN: c('Không chạy được kịch bản kiểm thử.', 'Could not run the test scenario.'),
  LOI_DANH_GIA_BO_LUAT: c('Không chạy được đánh giá bộ luật.', 'Could not run rule-pack evaluation.'),
  LOI_CO_PILOT_BAT_DAU: c('Chưa bắt đầu được phiên loa ngoài tại chỗ.', 'Could not start speakerphone co-pilot session.'),
  LOI_CO_PILOT_GUI_LUOT: c('Không phân tích được lượt loa ngoài.', 'Could not analyze that speakerphone statement.'),
  LOI_CO_PILOT_KET_THUC: c('Chưa kết thúc được phiên loa ngoài.', 'Could not end the speakerphone session.'),
  LOI_MIC_NGHE_MAY: c('Không nghe được giọng nói trên máy. Vui lòng kiểm tra quyền micro.', 'Could not hear voice input on this device. Please check microphone permission.'),
  LOI_MIC_TRINH_DUYET: c('Trình duyệt hiện tại chưa hỗ trợ nhận giọng nói trực tiếp. Vui lòng gõ chữ hoặc chọn kịch bản.', 'Live browser speech recognition is unavailable here. Please type or pick a scenario.'),
  LOI_MIC_QUYEN: c('Không nghe được micro. Vui lòng kiểm tra quyền micro.', 'Microphone unavailable. Please check microphone permission.'),
  LOI_LUU_CAU_HINH: c('Chưa lưu được cấu hình.', 'Could not save settings.'),
  TB_DA_LUU_CAU_HINH: c('Đã lưu thiết lập Thư ký nghe máy hộ.', 'Call Screening Assistant settings saved.'),
  NHAP_LOI_NGUOI_GOI: c('Nhập lời người gọi nói...', 'Type what the caller said...'),
};

export const SHIELD_CHUA_KIEM: Record<string, Cap> = {
  chua_tra_loi_du_bon_cau_hoi: c(
    'Bác chưa trả lời đủ cả 4 câu kiểm tra trước khi đi',
    'Not all 4 pre-event safety questions were answered yet',
  ),
  khong_doc_duoc_hop_dong_hoac_anh: c(
    'Chưa đọc được chữ trên hợp đồng hoặc ảnh chụp giấy tờ',
    'Could not read text from the paper contract or photo',
  ),
  chua_kiem_toan_bo_trang_hop_dong: c(
    'Chỉ mới rà soát đoạn chữ cung cấp, chưa kiểm toàn bộ các trang hợp đồng',
    'Only the supplied excerpt was checked, not every page of the contract',
  ),
  chua_xac_minh_don_vi_tochuc: c(
    'Chưa xác minh độc lập đơn vị tổ chức qua kênh chính thức',
    'Organizing entity has not been independently verified through an official channel',
  ),
  khong_ket_noi_may_chu: c(
    'Chưa kết nối được máy chủ nên chưa hoàn tất kiểm tra',
    'Could not connect to the server to complete this check',
  ),
  co_phan_chua_kiem_duoc: c(
    'Có phần chưa kiểm tra được',
    'Some parts could not be checked',
  ),
  chua_co_ghi_chu_bo_sung: c(
    'Chưa có ghi chú mô tả thêm hoàn cảnh chuyến đi để đối chiếu kỹ hơn',
    'No additional trip notes were provided for deeper context review',
  ),
  khong_co_van_ban_chi_tiet_tu_anh: c(
    'Chưa trích được văn bản chi tiết từ ảnh chụp — mới đối chiếu dấu hiệu nhìn thấy trên ảnh',
    'No detailed text was extracted from the photo — only visual cues from the image were reviewed',
  ),
};

export const SHIELD_UI: Record<string, Cap> = {
  O_TAI_KHOAN_NHAN_DA_CHE: c(
    'Số tài khoản bên nhận (chỉ giữ 3 số đầu/cuối và mã băm SHA-256 cục bộ, không giữ trọn dãy số tài khoản thô)',
    'Recipient account number (keeps only first/last 3 digits and local SHA-256 hash; never stores the full raw account sequence)',
  ),
  NHAC_DANG_CHO: c(
    'Đang hẹn nhắc kiểm tra an toàn khi Khoan Đã còn mở lúc',
    'Safety check-in reminder scheduled while Khoan Đã stays open for',
  ),
  NHAC_MO_APP: c(
    'Lời nhắc sẽ reo khi Khoan Đã còn mở. Nếu cần rời màn hình hoặc khóa máy, bác hãy đặt thêm chuông báo thức trên điện thoại để không lỡ giờ.',
    'This reminder rings while Khoan Đã stays open. If you switch away or lock your phone, also set a phone alarm so you do not miss it.',
  ),
  NHAC_DEN_GIO_TIEU_DE: c(
    'Nhắc kiểm tra khi tới nơi',
    'Check-in reminder',
  ),
  NHAC_TOI_ON_XONG: c(
    'Tôi ổn / Đã nhắc xong',
    'I am fine / Dismiss',
  ),
};

export function tra(bang: Record<string, Cap>, ma: string, lang: Lang): string | null {
  const m = bang[ma];
  return m ? m[lang] : null;
}

/** Danh sách mã dịch được, bỏ qua mã lạ. Dùng cho maLyDo / chuaKiem / daKiem. */
export function traNhieu(bang: Record<string, Cap>, ma: string[], lang: Lang): string[] {
  return ma.map((m) => tra(bang, m, lang)).filter((x): x is string => x !== null);
}

/** "LA_TIM 47" → "Lá Tím 47". Cụm từ là thứ ĐỂ HIỆN, không phải bí mật. */
export function traCumTu(cum: string | undefined, lang: Lang): string | null {
  if (!cum) return null;
  const [tu, so] = cum.split(' ');
  // Chuỗi rỗng hoặc chỉ có khoảng trắng cho `tu === undefined` — trả `null`,
  // đừng tra một khoá không tồn tại rồi hiện ra mã trần.
  if (!tu) return null;
  const nhan = tra(CUM_TU, tu, lang);
  return nhan ? `${nhan} ${so ?? ''}`.trim() : null;
}
