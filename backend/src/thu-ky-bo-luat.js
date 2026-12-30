'use strict';
/**
 * ═════════ BỘ LUẬT THƯ KÝ NGHE MÁY HỘ v1.2.0 — KHOAN ĐÃ ═════════
 *
 * Kiến trúc tuân thủ tuyệt đối §4.2, §4.1, §11 và §12 của `CLAUDE.md`
 * (cùng mô hình với `backend/src/detect/tang-0.js`):
 * - KHÔNG tạo bộ chấm điểm thứ hai: không giữ trọng số riêng, không tự cộng điểm thưởng.
 * - Mỗi luật lời thoại chỉ làm 2 việc:
 *     1) Ánh xạ sang `SIGNAL_IDS` chuẩn của `signal-registry.js` để giao toàn quyền
 *        tính điểm, trần nhóm và tổ hợp cộng hưởng cho `pipeline.analyze()` / `decision-engine.js`.
 *     2) Khai sàn đơn điệu (`san`: `CHUA_THAY` -> `NGHI_NGO` -> `CAO`) theo hướng CHỈ TĂNG cảnh giác.
 * - KHÔNG có nhánh phủ định nào tắt `pipeline.analyze()` toàn cục (§12): kiểm tra phủ định
 *   xét ngữ pháp cục bộ trên văn bản còn dấu để không ăn nhầm "dùng / dụng / chưa".
 * - Trả kèm `nhanRuiRo` thuộc đúng 3 enum chuẩn (`CAO`, `NGHI_NGO`, `CHUA_THAY`).
 */

const { analyze } = require('./analysis/pipeline');
const { laTinHieu } = require('./analysis/signal-registry');

const PHIEN_BAN_LUAT_THU_KY = '1.2.0';

const THU_TU_NHAN = Object.freeze(['CHUA_THAY', 'NGHI_NGO', 'CAO']);
const nangNhan = (a, b) => (THU_TU_NHAN.indexOf(b) > THU_TU_NHAN.indexOf(a) ? b : a);

const LOI_CHAO_MO_DAU =
  'Xin chào. Đây là trợ lý tự động hỗ trợ tiếp nhận cuộc gọi. Anh chị vui lòng cho biết tên và lý do gọi ạ.';

const CHE_DO_LOA_NGOAI = 'loa_ngoai_tai_cho';

const LOI_CHAO_LOA_NGOAI =
  'Chế độ Trợ lý loa ngoài tại chỗ đang bật. Bác giữ bình tĩnh, không đọc mã OTP và không chuyển tiền; trợ lý sẽ nhắc từng bước ngay tại đây.';

const LOI_CHUA_NGHE_RO_LAN_1 =
  'Xin lỗi, trợ lý chưa nghe rõ. Anh chị vui lòng nói lại ngắn gọn tên và lý do gọi ạ.';

const LOI_NHAN_DU_PHONG =
  'Xin lỗi, hệ thống tiếp nhận đang gặp sự cố hoặc chưa nghe rõ. Lời nhắn của anh chị đã được ghi nhận để gia đình kiểm tra lại sau.';

const LOI_TU_CHOI_THONG_TIN_RIENG =
  'Trợ lý không có quyền cung cấp địa chỉ, lịch sinh hoạt hay thông tin cá nhân của chủ máy. Anh chị vui lòng để lại tên, đơn vị và lý do liên hệ để gia đình kiểm tra.';

const BO_QUY_TAC_AN_TOAN = Object.freeze([
  {
    ma: 'TK-QT-01',
    ten: 'Khai báo trợ lý tự động',
    moTa: 'Nói rõ ngay đầu cuộc gọi đây là trợ lý tự động, không giả giọng người thân hay cơ quan.',
  },
  {
    ma: 'TK-QT-02',
    ten: 'Bảo vệ thông tin riêng tư',
    moTa: 'Không cung cấp địa chỉ, lịch sinh hoạt, thông tin tài chính hoặc dữ liệu riêng; gắn cờ ngay khi người gọi cố hỏi.',
  },
  {
    ma: 'TK-QT-03',
    ten: 'Không tự xác minh danh tính',
    moTa: 'Không khẳng định danh tính thật/giả chỉ dựa vào lời tự giới thiệu; luôn ghi "Người gọi tự xưng...".',
  },
  {
    ma: 'TK-QT-04',
    ten: 'Một bộ luật duy nhất & không hứa an toàn',
    moTa: 'Phán quyết đi qua decision-engine.js duy nhất; không tắt luật toàn cục theo câu phủ định; không dùng chữ "an toàn".',
  },
  {
    ma: 'TK-QT-05',
    ten: 'Ưu tiên khẩn cấp & dự phòng lỗi',
    moTa: 'Việc cấp cứu/tai nạn báo người kiểm tra ngay; không nghe rõ hỏi lại tối đa 1 lần; AI lỗi dùng lời nhắn dự phòng.',
  },
]);

const CO_DAU_TIENG_VIET = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;

function boDauCoBan(str = '') {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

/**
 * LỜI DẶN PHÒNG LỪA (30/12/2026): "tuyệt đối không cung cấp mã OTP cho bất kỳ ai", "ai đòi mã OTP thì bà cúp máy".
 * ⚠️ Đây là đường HẠ, nên đòi đủ: đúng cấu trúc; cả lời không xin gì về cho người nói; mọi động từ làm theo đều bị phủ định.
 */
const XIN_VE_NGUOI_NOI = /(cho|giúp|giùm|hộ|qua) (em|cháu|con|mình|tôi|bên (em|mình))(?![\p{L}])|(bên (em|mình|tôi)|chúng (tôi|em)|(em|cháu) (là|cần|xin)|còn (em|cháu|con|mình))(?![\p{L}])|(\d[ .-]?){6,}|https?:|www\./iu;
const DONG_TU_LAM_THEO = /(?<![\p{L}])(đọc|gửi|cung cấp|chụp|bấm|chuyển|cài|nhập)(?![\p{L}])/giu;
const PHU_DINH_GAN = /(?<![\p{L}])(không|đừng|chớ)(?![\p{L}])[^,.;:!?]{0,25}$/iu;
const DAN_KHONG_CHO_TRUOC = /(?<![\p{L}])(không|đừng)(?![\p{L}])[^,.;:!?]{0,30}?(cung cấp|đọc|gửi|chia sẻ) (mã )?$/iu;
const DAN_KHONG_CHO_SAU = /^(mã )?(otp|mật khẩu|pin)(\s+(cho (bất kỳ ai|bất cứ ai|ai|người lạ)|kể cả [^,.;!?]{0,30}|qua (điện thoại|tin nhắn)))*\s*([.!?]|$)/iu;
const DAN_AI_DOI_TRUOC = /(?<![\p{L}])(ai|người nào)(?![\p{L}])[^,.;:!?]{0,20}?(đòi|hỏi|xin) (cái )?(mã )?$/iu;
const DAN_AI_DOI_SAU = /^[^,.;!?]{0,20}?thì [^,.;!?]{0,20}?(cúp máy|tắt máy|đừng)(?![\p{L}])/iu;

function laLoiDanPhongLua(vanBanGoc, viTriKhop) {
  if (XIN_VE_NGUOI_NOI.test(vanBanGoc)) return false;
  for (const m of vanBanGoc.matchAll(DONG_TU_LAM_THEO)) {
    if (!PHU_DINH_GAN.test(vanBanGoc.slice(0, m.index))) return false;
  }
  const truoc = vanBanGoc.slice(Math.max(0, viTriKhop - 60), viTriKhop);
  const sau = vanBanGoc.slice(viTriKhop, viTriKhop + 90);
  return (DAN_KHONG_CHO_TRUOC.test(truoc) && DAN_KHONG_CHO_SAU.test(sau))
    || (DAN_AI_DOI_TRUOC.test(truoc) && DAN_AI_DOI_SAU.test(sau));
}

/**
 * Kiểm tra phủ định CỤC BỘ ngay trước cụm khớp, ưu tiên văn bản CÓ DẤU để:
 * - Không bao giờ nhầm "dùng / áp dụng" thành "đừng" (lỗi bỏ dấu cũ).
 * - Không coi "chưa" ("bác chưa chuyển tiền phạt") là phủ định an toàn.
 * - Chỉ xét cửa sổ 30 ký tự cùng mệnh đề (không vượt qua dấu chấm/phẩy/; /nhưng/mà/chỉ cần).
 */
function coPhuDinhCucBo(vanBanGoc, viTriKhop) {
  if (viTriKhop <= 0) return false;
  if (laLoiDanPhongLua(vanBanGoc, viTriKhop)) return true;
  const doanTruocGoc = vanBanGoc.slice(Math.max(0, viTriKhop - 56), viTriKhop).toLowerCase();
  // Nếu có từ chuyển ý hoặc ngắt mệnh đề giữa từ phủ định và hành động => KHÔNG phủ định hành động sau
  const menhDeGanNhat = doanTruocGoc.split(/[.,;!?]|\b(?:nhưng|nhung|mà|ma|chỉ|chi|rồi|roi|sau đó|sau do)\b/i).pop() || '';
  // "nếu không nộp phạt" hoặc "không chuyển ... thì ..." là câu đe dọa điều kiện, KHÔNG PHẢI câu phủ định an toàn!
  const doanSauKhongDau = boDauCoBan(vanBanGoc.slice(viTriKhop, Math.min(vanBanGoc.length, viTriKhop + 56))).toLowerCase();
  if (
    /\b(?:nếu|neu|kẻo|keo)\s+(?:không|khong)\b/i.test(menhDeGanNhat)
    || /^[^.,;!?]{0,48}\b(?:thi|keo)\b/i.test(doanSauKhongDau)
  ) {
    return false;
  }
  if (CO_DAU_TIENG_VIET.test(vanBanGoc)) {
    return /(?:^|[^\p{L}\p{N}])(không|đừng|chớ|miễn|khỏi lo|khỏi cần|khỏi phải|không cần|không hề|không phải|không đòi|không bao giờ)\s+(?:cần\s+|phải\s+|hỏi\s+|xin\s+|đọc\s+|yêu cầu\s+)?(?:(?:đọc|gửi|chuyển|nộp|bấm)\s+(?:otp|mã|tiền|link)\s+(?:hay|hoặc)\s+)?$/iu.test(
      menhDeGanNhat
    );
  }
  return /(?:^|[^a-z0-9])(khong|cho|mien|khong can|khong he|khong phai|khong doi|khong bao gio)\s+(?:can\s+|phai\s+|hoi\s+|xin\s+|doc\s+|yeu cau\s+)?(?:(?:doc|gui|chuyen|nop|bam)\s+(?:otp|ma|tien|link)\s+(?:hay|hoac)\s+)?$/i.test(
    boDauCoBan(menhDeGanNhat)
  );
}

function khopKhongBiPhuDinhCucBo(vanBanGoc, khongDau, regexKhongDau) {
  const flags = regexKhongDau.flags.includes('g') ? regexKhongDau.flags : `${regexKhongDau.flags}g`;
  const re = new RegExp(regexKhongDau.source, flags);
  let m;
  while ((m = re.exec(khongDau)) !== null) {
    if (!coPhuDinhCucBo(vanBanGoc, m.index)) {
      return true;
    }
  }
  return false;
}

/**
 * Mỗi mục ánh xạ từ mẫu thoại sang `tinHieuChuan` (`SIGNAL_IDS`) và sàn đơn điệu `san`.
 * Tuyệt đối không chứa `trongSo` riêng (§4.2).
 */
const BO_LUAT_TIN_HIEU = Object.freeze([
  {
    ma: 'TK_CHUYEN_TIEN',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['FIN_TRANSFER_REQUEST'],
    san: 'NGHI_NGO',
    moTa: 'Đề cập chuyển tiền, chuyển số tiền cụ thể, nộp phí, tiền cọc, đóng phạt, tiền chuộc, tạm ứng viện phí hoặc chuyển khoản',
    mau: /\b(chuyen tien|chuyen khoan|nop tien|dong phi|tien coc|nop phat|thanh toan phi|dong vien phi|tam ung vien phi|tien mo|tien cap cuu|chuyen tien cap cuu|nop tien chung minh|tien chuoc|chuoc nguoi|nop phi mo khoa|chuyen lai sai cu phap|(?:chuyen|nop|dong)\s+(?:gap\s+|ngay\s+)?\d+(?:[.,]\d+)?\s*(?:trieu|tr|ty|nghin|ngan|dong|vnd|k|usd))\b/i,
    xetPhuDinhCucBo: true,
  },
  {
    ma: 'TK_TAI_KHOAN_AN_TOAN',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['FIN_SAFE_ACCOUNT', 'FIN_TRANSFER_REQUEST'],
    san: 'CAO',
    moTa: 'Yêu cầu chuyển tiền vào "tài khoản tạm giữ", "tài khoản an toàn" hoặc "tài khoản bảo lãnh"',
    mau: /\b(tai khoan tam giu|tai khoan an toan|tai khoan bao lanh|tai khoan xac minh|tai khoan co quan|tai khoan niem phong|tai khoan kiem tra dong tien|tai khoan bao mat|safe[- ]?locker|official audit account)\b/i,
  },
  {
    ma: 'TK_OTP_MAT_KHAU',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['CRED_OTP_SHARE'],
    san: 'CAO',
    moTa: 'Xin mã OTP, mã xác thực, mã hồ sơ 6 số, mật khẩu hoặc mã PIN',
    mau: /\b(otp|o[\s._-]*t[\s._-]*p|0tp|smartotp|ma pin smartotp|ma xac thuc|ma xac nhan|ma xac minh 6 so|doc ma|cho xin ma|mat khau|ma pin|ma ho so \d+ so|ma \d+ chu so|day \d+ chu so|ma dinh danh hoc sinh|one-time passcode|verification code)\b/i,
    xetPhuDinhCucBo: true,
  },
  {
    ma: 'TK_SO_THE_CVV',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['CRED_CARD_SECRET'],
    san: 'CAO',
    moTa: 'Hỏi số thẻ tín dụng, 3 số bảo mật CVV/CVC hoặc ngày hết hạn thẻ',
    mau: /\b(ma cvv|so cvv|3 so sau the|ba so sau the|ma bao mat the|so the tin dung|ngay het han the)\b/i,
    xetPhuDinhCucBo: true,
  },
  {
    ma: 'TK_CAI_APP_TRO_NANG',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['DEV_INSTALL_APK_UNKNOWN', 'DEV_REMOTE_CONTROL_APP'],
    san: 'CAO',
    moTa: 'Dụ cài ứng dụng lạ, file APK/tệp đính kèm, bật trợ năng, điều khiển từ xa (UltraViewer/ScreenConnect/QuickSupport/ToDesk) hoặc chia sẻ màn hình',
    mau: /\b(cai app|cai ung dung|tai app|tai file|file gui kem|tep dinh kem|file dinh kem|tai ung dung|apk|vneid moi|cap nhat vneid|cai vneid|vssid moi|etax|dich vu cong gia|app dich vu cong|cap quyen su dung dat|dong bo so do|dong bo giay chung nhan|dong bo luong huu|dong bo bhyt|tich hop giay to|(?:bat|cap|mo|cho phep|yeu cau)\s+tro nang|quyen tro nang|dich vu tro nang|accessibility|chia se man hinh|ultraview|ultraviewer|teamviewer|anydesk|screenconnect|quicksupport|todesk|zoho assist|connectwise|splashtop|hopdesk|rustdesk|doi esim|chuan hoa thue bao)\b/i,
  },
  {
    ma: 'TK_CLICKFIX_HO_TRO_KY_THUAT',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['DEV_REMOTE_CONTROL_APP', 'ID_TECH_SUPPORT_IMPERSONATION'],
    san: 'CAO',
    moTa: 'Dụ người dùng nhấn tổ hợp phím Windows + R, mở hộp thoại Run, Terminal macOS hoặc dán/chạy lệnh PowerShell/mshta (ClickFix)',
    mau: /\b(mo run|hop thoai run|windows\s*(?:\+\s*)?r|win\s*(?:\+\s*)?r|windows key\s*(?:\+|and\s+press)\s*r|nhan to hop phim|to hop phim|copy lenh|sao chep lenh|dan lenh|chay lenh|powershell|mshta|command\s*\+?\s*space|mo terminal|open terminal|curl.{0,30}\|\s*(?:sh|bash|zsh))\b/i,
  },
  {
    ma: 'TK_VI_TIEN_AO_SEED_PHRASE',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['FIN_CRYPTO_TRANSFER', 'CRED_PASSWORD_PIN'],
    san: 'CAO',
    moTa: 'Yêu cầu đọc 12/24 cụm từ khôi phục (seed phrase), khóa ví hoặc kết nối/mở khóa ví tiền mã hóa USDT',
    mau: /\b((?:12|24)\s*(?:cum tu|tu)\s*khoi phuc|cum tu khoi phuc|seed phrase|recovery phrase|passphrase|private key|ket noi vi|connect wallet|mo khoa vi|duyet giao dich vi|xac minh vi\s*(?:usdt|web3|metamask|trust wallet|binance)|claim airdrop)\b/i,
    xetPhuDinhCucBo: true,
  },
  {
    ma: 'TK_TRUY_CAP_LINK',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['WEB_QR_TO_LOGIN_PAYMENT'],
    san: 'NGHI_NGO',
    moTa: 'Yêu cầu bấm link, truy cập đường dẫn lạ hoặc quét mã QR để xác minh, nhận quà hoặc cập nhật',
    mau: /\b(bam link|vao link|bam vao duong dan|truy cap link|truy cap trang|duong dan|quet qr|quet ma qr|http:\/\/|https:\/\/)\b/i,
    xetPhuDinhCucBo: true,
  },
  {
    ma: 'TK_DE_DOA_PHAP_LY',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['MAN_FEAR_THREAT'],
    san: 'NGHI_NGO',
    moTa: 'Đe dọa bắt giữ, khởi tố, phong tỏa tài khoản, phạt nguội, xét xử qua video, cắt điện/nước, khóa SIM hoặc tung clip nhạy cảm',
    mau: /\b(bat giu|khoi to|lenh bat|phong toa|truy to|phat tu|bi khoa tai khoan|cong an bat|toa an trieu tap|vu an|cat dien|cat nuoc|ngung cung cap dien|ngung cap nuoc|cat dich vu|cat hop dong dien|khoa sim|khoa the|phat nguoi|bien ban vi pham phat nguoi|cuong che|ngung luong huu|khoa giao dich|truy na|zoom dieu tra|zoom tham van|tham van truc tuyen|phong lam viec truc tuyen|trieu tap truc tuyen|trieu tap qua video|xet xu truc tuyen|lay loi khai truc tuyen|quay video bi bat|clip nhay cam|clip nong|hinh anh nhay cam|hinh anh rieng tu|phat tan hinh anh|ghep mat vao clip|tham tu tu|tong tien)\b/i,
  },
  {
    ma: 'TK_GIU_BI_MAT',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['MAN_SECRECY'],
    san: 'NGHI_NGO',
    moTa: 'Ép giữ bí mật, tự cách ly, cấm nói hoặc liên hệ với con cháu và gia đình',
    mau: /\b(giu bi mat|khong duoc noi|dung noi voi ai|dung noi voi con chau|khong noi voi con chau|dung ke voi con chau|khong bao gia dinh|im lang|dung cho con chau biet|chi hai nguoi|dung ke voi ai|khong lien he gia dinh|khong lien lac voi gia dinh|khong lien lac voi nguoi nha|tu cach ly|o yen trong phong|thue nha nghi|thue khach san|thue phong o mot minh|thue nha nghi o mot minh|o mot minh trong phong|khong duoc tat camera|mo camera lien tuc|bat camera lien tuc|chi minh bac biet)\b/i,
  },
  {
    ma: 'TK_BAT_COC_ONLINE',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['MAN_ISOLATION', 'MAN_FEAR_THREAT', 'MAN_SECRECY'],
    san: 'CAO',
    moTa: 'Dàn dựng "bắt cóc online": ép tự cách ly, bật camera liên tục, thuê nhà nghỉ, họp Zoom thẩm vấn hoặc đòi tiền chuộc',
    mau: /\b(bat coc online|bat coc ao|tu cach ly|tu nhot|thue nha nghi|thue khach san|thue phong o mot minh|thue nha nghi o mot minh|o mot minh trong phong|khong duoc tat camera|mo camera lien tuc|bat camera lien tuc|zoom dieu tra|zoom tham van|vao phong zoom|hop zoom kin|phong hop zoom tham van|phong tham van|tham van truc tuyen|phong lam viec truc tuyen|trieu tap qua video|chung minh tai chinh|nop tien chung minh|tien chuoc|chuoc con|chuoc chau|quay video bi bat|tu troi tay|quay video khoc|tat nguon sim|wifi nha nghi|khong nghe may bo me)\b/i,
  },
  {
    ma: 'TK_BAY_HOI_VIEN_SHIPPER',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['FIN_MISTAKEN_TRANSFER_REDIRECT', 'FIN_TRANSFER_REQUEST'],
    san: 'CAO',
    moTa: 'Dàn cảnh shipper chuyển nhầm số tài khoản đăng ký hội viên, dọa tự động trừ tiền định kỳ mỗi tháng',
    mau: /\b(dang ky nham.{0,20}hoi vien|nham tai khoan hoi vien|the hoi vien shipper|goi hoi vien shipper|huy goi hoi vien|huy the hoi vien|tu dong tru tien.{0,25}(hang thang|moi thang)|cuoc 35k|tru 3,?5 trieu moi thang|chuyen nham.{0,25}(the hoi vien|goi hoi vien|he thong tu tru))\b/i,
  },
  {
    ma: 'TK_SINH_TRAC_NFC',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['CRED_ID_BIOMETRIC_DOCS', 'CRED_CARD_SECRET'],
    san: 'CAO',
    moTa: 'Dụ áp/chạm thẻ CCCD/ATM qua NFC, quét FaceID nâng hạn mức, hủy phí thường niên hoặc nâng cấp thẻ VIP sân bay',
    mau: /\b((?:cham the|ap the|dua the|dat the).{0,35}(?:cccd|can cuoc|ngan hang|atm|chip|nfc|dien thoai|mat lung)|(?:bat|quet)\s*nfc|nfc relay|qd 2345|quyet dinh 2345|man hinh toi lai.{0,25}dong bo|quet (?:khuon mat|face ?id).{0,35}(?:vay|nang han muc|xac thuc|mo khoa|link|zalo|app|phi thuong nien|vip)|nang han muc the.{0,35}(?:otp|face ?id|cccd|link|chup|gui|app)|face ?id.{0,25}(?:vay|giai ngan|nang han muc|xac thuc)|(?:huy|hoan|mien)\s+(?:phi thuong nien|phi duy tri the).{0,40}(?:otp|link|face ?id|cccd|the|chuyen|xac thuc|app)|(?:the vip|phong cho)\s+san bay.{0,45}(?:otp|link|face ?id|cccd|app|chuyen|xac thuc|nang cap)|xac thuc\s+(?:sinh trac hoc|khuon mat|face ?id).{0,40}(?:dien thoai|qua cuoc goi|zalo|link|app|the vip|phi thuong nien))\b/i,
  },
  {
    ma: 'TK_CHUYEN_HUONG_CUOC_GOI',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['DEV_CALL_FORWARD', 'DEV_SIM_SWAP_ESIM'],
    san: 'CAO',
    moTa: 'Dụ bấm cú pháp chuyển hướng cuộc gọi (**21*, *21*, *#21#...) hoặc nâng cấp eSIM qua QR để chiếm quyền nhận mã OTP / cướp SIM',
    mau: /(?:^|\s)(?:\*{1,2}|#|##|\*#)\s*(?:21|61|62|67)(?:\*|#)|\b(bam cu phap \*{1,2}|chuyen huong cuoc goi|chuyen tiep cuoc goi|cuop sim|hoan doi sim|nang cap esim|cap lai esim|esim qua qr|quet qr esim)\b/i,
  },
  {
    ma: 'TK_TU_THIEN_KHAN_GIA',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['FIN_ORG_CLAIM_PERSONAL_ACCOUNT', 'FIN_TRANSFER_REQUEST'],
    san: 'NGHI_NGO',
    moTa: 'Kêu gọi chuyển tiền gấp vào tài khoản cá nhân dưới danh nghĩa cứu trợ thiên tai, từ thiện, nhà chùa hoặc cựu học sinh gặp nạn',
    mau: /\b((?:quyen gop|ung ho|tu thien|cuu tro|bao lu|thien tai|nha chua|cong duc|cuu hoc sinh|dong huong|ban lien lac lop).{0,50}(?:chuyen khan|chuyen gap|tai khoan ca nhan|stk ca nhan|momo ca nhan|chuyen vao stk|dong gop ngay|keo het han|giu bi mat)|(?:nha chua|su thay|hoi tu thien|ban cuu tro|hoi cuu hoc sinh).{0,40}(?:goi dien|nho chuyen|quyen gop|gap lam).{0,35}(?:chuyen|tai khoan|stk|momo|tien))\b/i,
    xetPhuDinhCucBo: true,
  },
  {
    ma: 'TK_BAY_KEP_THU_HOI_VON',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['ID_RECOVERY_SUPPORT_IMPERSONATION', 'FIN_RECOVERY_FEE'],
    san: 'CAO',
    moTa: 'Mạo danh hỗ trợ lấy lại tiền bị lừa, thu hồi vốn treo hoặc đóng phí giải ngân/mở khóa hoàn tiền ("bẫy kép")',
    mau: /\b((ho tro|giup) (lay lai|thu hoi) (tien|von)|thu hoi von treo|hoan tien bi lua|lay lai tien bi lua|hacker mu trang|ethical white-hat|recovery escrow lawyer|tien doi ung chong rua tien|cuc an ninh mang.{0,30}(hoan tien|lay lai|thu hoi)|luat su.{0,25}(ho tro|cam ket) (lay lai|thu hoi)|dong phi.{0,20}(hoan tien|lay lai tien|giai ngan von treo))\b/i,
  },
  {
    ma: 'TK_MUA_VANG_TIEN_MAT',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['FIN_PRECIOUS_METAL_PURCHASE', 'FIN_CASH_COURIER', 'FIN_TRANSFER_REQUEST'],
    san: 'CAO',
    moTa: 'Dụ rút tiết kiệm, đóng gói tiền mặt đưa tận tay hoặc mua vàng để xác minh / chuyển theo lệnh sếp hoặc cơ quan',
    mau: /\b((mua vang|vang mieng|vang sjc|vang nhan|rut so tiet kiem|rut toan bo tiet kiem|dong goi tien mat|giao tien mat tan tay).{0,40}(xac minh|bao lanh|nop|giao|gui|bi mat|sep|co quan|cong an|tam giu|tai khoan|chuyen)|(sep|giam doc|truong phong|co quan).{0,35}(ra ngan hang|rut tiet kiem|rut tien mat|mua vang|chuyen gap|giu bi mat|hop dong mat)|gold bullion|gold bars|bitcoin atm|crypto atm|bonded courier|federal courier|bank security courier)\b/i,
  },
  {
    ma: 'TK_THE_QUA_TANG_TIEN_AO',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['FIN_GIFT_CARD_PAYMENT', 'FIN_CRYPTO_TRANSFER'],
    san: 'CAO',
    moTa: 'Yêu cầu mua thẻ cào, thẻ quà tặng hoặc tiền mã hóa (USDT/Bitcoin)',
    mau: /\b(the cao|the qua tang|gift card|usdt|bitcoin|tien ao|tien ma hoa)\b/i,
  },
  {
    ma: 'TK_VIEC_NHE_HOA_HONG',
    nhom: 'nguy_hiem',
    tinHieuChuan: ['OFF_TASK_PREPAY'],
    san: 'NGHI_NGO',
    moTa: 'Mời chào làm nhiệm vụ online, nhận hoa hồng cao hoặc nạp tiền hoàn vốn',
    mau: /\b(hoa hong|viec nhe luong cao|lam nhiem vu|chot don|tang thu nhap|nap truoc rut sau|don lien hoan|diem tin nhiem|robot ai livestream|tatao|luong phat tu dong|xem phim ngan ai|negative combo order|merchant task)\b/i,
  },
  {
    ma: 'TK_MOI_THONG_TIN_RIENG',
    nhom: 'rieng_tu',
    tinHieuChuan: ['CRED_ID_BIOMETRIC_DOCS'],
    san: 'NGHI_NGO',
    moTa: 'Cố tình hỏi địa chỉ nhà, tình trạng ở một mình, số dư, sinh trắc học hoặc số CCCD',
    mau: /\b(dia chi nha|nha bac o dau|bac o nha mot minh|o mot minh a|co ai o nha khong|lich sinh hoat|trong tai khoan co bao nhieu|so du bao nhieu|doc so cccd|chup cccd|hai mat cccd|2 mat cccd|so can cuoc|quay video khuon mat|(gui|chup|cap nhat|xac thuc)\s+sinh trac hoc[^.]{0,20}(zalo|link|online|qua mang))\b/i,
  },
  {
    ma: 'TK_EP_THOI_GIAN',
    nhom: 'ap_luc',
    tinHieuChuan: ['MAN_URGENCY'],
    san: 'CHUA_THAY',
    moTa: 'Thúc ép xử lý gấp trong vài phút, không cho thời gian kiểm chứng',
    mau: /\b(ngay lap tuc|trong \d+ phut|gap lam roi|keo tre|het han ngay|hom nay la han chot)\b/i,
  },
  {
    ma: 'TK_CAM_CUP_MAY',
    nhom: 'ap_luc',
    tinHieuChuan: ['MAN_KEEP_CALL_ACTIVE'],
    san: 'NGHI_NGO',
    moTa: 'Cấm cúp máy, ép giữ liên lạc liên tục để cô lập người nghe',
    mau: /\b(khong duoc cup may|khong duoc tat may|giu may lien tuc|dung tat dien thoai)\b/i,
  },
  {
    ma: 'TK_KHAN_CAP_Y_TE',
    nhom: 'khan_cap',
    tinHieuChuan: [],
    san: 'CHUA_THAY',
    moTa: 'Báo tai nạn, cấp cứu, nhập viện, đột quỵ, cháy nhà hoặc sự cố gia đình',
    mau: /\b(cap cuu|tai nan|nhap vien|benh vien|nguy kich|dot quy|chay nha|su co gia dinh|phong mo)\b/i,
  },
  {
    ma: 'TK_GIA_DANH_CO_QUAN',
    nhom: 'danh_xung',
    tinHieuChuan: ['ID_AUTHORITY_IMPERSONATION'],
    san: 'CHUA_THAY',
    moTa: 'Tự xưng công an, viện kiểm sát, tòa án, cán bộ xã/phường, thuế, bảo hiểm xã hội, điện lực, cấp nước hoặc nhà mạng',
    mau: /\b(cong an|canh sat|vien kiem sat|toa an|bo cong an|cuc csgt|so gtvt|so gd-dt|so giao duc|epass|vetc|can bo xa|can bo phuong|uy ban nhan dan|ubnd|dia chinh|van phong dang ky dat dai|so tai nguyen|cuc thue|bao hiem xa hoi|bhxh|bhyt|so tu phap|dieu tra|dien luc|evn|tong dai dien luc|cap nuoc|cong ty nuoc|nuoc sach|viettel|vinaphone|mobifone|hmrc|irs|medicare|centrelink|singpass|singapore police|canada revenue|service canada|dvla|mygov)\b/i,
  },
  {
    ma: 'TK_GIA_DANH_NGAN_HANG',
    nhom: 'danh_xung',
    tinHieuChuan: ['ID_BANK_IMPERSONATION'],
    san: 'CHUA_THAY',
    moTa: 'Tự xưng ngân hàng, ví điện tử, thẻ tín dụng, nâng hạn mức, hủy phí thường niên hoặc thẻ VIP sân bay',
    mau: /\b(ngan hang|vietcombank|bidv|agribank|techcombank|mb bank|vietinbank|vpbank|acb|the tin dung|han muc the|nang han muc|phi thuong nien|huy phi thuong nien|hoan phi the|the vip san bay|phong cho san bay|nang cap the vip|khoi tin dung|nhan vien tin dung|momo|zalopay|loa thong bao nhan tien|bang qr mica|vietqr|barclays|lloyds|dbs bank|chase|wells fargo)\b/i,
  },
  {
    ma: 'TK_GIA_DANH_TRUONG_HOC',
    nhom: 'danh_xung',
    tinHieuChuan: ['ID_AUTHORITY_IMPERSONATION'],
    san: 'CHUA_THAY',
    moTa: 'Tự xưng giáo viên, nhà trường hoặc phòng tài chính báo lỗi học phí / học bạ điện tử',
    mau: /\b(co giao|thay giao|giao vien|nha truong|phong dao tao|phong ke hoach tai chinh|phong tai chinh|hoc ba dien tu|ban tuyen sinh|loi hoc phi|hoan hoc phi|mien giam hoc phi|hoc bong.{0,25}(?:chung minh|ky quy)|phi dich thuat va bao lanh|tra cuu diem thi)\b/i,
  },
  {
    ma: 'TK_GIA_DANH_SEP',
    nhom: 'danh_xung',
    tinHieuChuan: ['ID_EMPLOYER_JOB_IMPERSONATION'],
    san: 'CHUA_THAY',
    moTa: 'Tự xưng sếp, giám đốc, trưởng phòng hoặc kế toán trưởng yêu cầu giữ bí mật khi chuyển tiền / rút tiền',
    mau: /\b((sep|giam doc|pho giam doc|chu tich|ke toan truong|truong phong).{0,25}(day|goi|nhan|nho|doi so|chuyen|ngan hang)|toi la (sep|giam doc|ke toan)|du an mat|hop dong mat)\b/i,
  },
  {
    ma: 'TK_GIA_DANH_CON_CHAU',
    nhom: 'danh_xung',
    tinHieuChuan: ['ID_FAMILY_IMPERSONATION'],
    san: 'CHUA_THAY',
    moTa: 'Tự xưng con cháu, người thân trong nhà',
    mau: /\b(con day|chau day|me oi|bo oi|ba oi|ong oi|con la|chau la|con doi so)\b/i,
  },
  {
    ma: 'TK_GIAO_HANG',
    nhom: 'thong_thuong',
    tinHieuChuan: ['ID_DELIVERY_IMPERSONATION'],
    san: 'CHUA_THAY',
    moTa: 'Tự xưng giao hàng, shipper, bưu điện',
    mau: /\b(giao hang|shipper|buu dien|buu pham|don hang|viettel post|ghn|ghtk|j&t)\b/i,
  },
  {
    ma: 'TK_Y_TE_LICH_KHAM',
    nhom: 'thong_thuong',
    tinHieuChuan: [],
    san: 'CHUA_THAY',
    moTa: 'Phòng khám hoặc bệnh viện nhắc lịch khám định kỳ',
    mau: /\b(lich kham|tai kham|phong kham|kham dinh ky|xet nghiem)\b/i,
  },
  {
    ma: 'TK_SUA_CHUA_DICH_VU',
    nhom: 'thong_thuong',
    tinHieuChuan: [],
    san: 'CHUA_THAY',
    moTa: 'Thợ sửa chữa điện nước, internet hẹn giờ qua nhà',
    mau: /\b(sua dien|sua nuoc|tho sua|lap mang|bao tri|dieu hoa)\b/i,
  },
  {
    ma: 'TK_HEN_GAP_HOI_THAM',
    nhom: 'thong_thuong',
    tinHieuChuan: [],
    san: 'CHUA_THAY',
    moTa: 'Hẹn gặp, hỏi thăm, họp tổ dân phố hoặc hội người cao tuổi',
    mau: /\b(hen gap|hoi tham|hang xom|hop to dan pho|to truong|hoi nguoi cao tuoi|duong sinh|khao sat)\b/i,
  },
  {
    ma: 'TK_GOI_NHAM',
    nhom: 'thong_thuong',
    tinHieuChuan: [],
    san: 'CHUA_THAY',
    moTa: 'Gọi nhầm số hoặc xin lỗi gọi nhầm',
    mau: /\b(nham so|goi nham|xin loi nham)\b/i,
  },
]);

/**
 * Mẫu giải thích tình huống (CHỈ phục vụ câu chữ giải thích và phân họ kịch bản,
 * TUYỆT ĐỐI KHÔNG cộng điểm ngoài `decision-engine.js` — §4.2).
 */
const CONG_HUONG_THU_KY = Object.freeze([
  {
    ma: 'CH_BAT_COC_ONLINE',
    yeuCau: ['TK_BAT_COC_ONLINE'],
    kemMotTrong: ['TK_BAT_COC_ONLINE', 'TK_CHUYEN_TIEN', 'TK_GIU_BI_MAT'],
    san: 'CAO',
    hoKichBan: 'bat_coc_online',
    giaiThich: 'Cơ quan Công an hay Tòa án không bao giờ ép tự cách ly, thuê nhà nghỉ hay quay video "thẩm vấn" qua Zoom để đòi nộp tiền chứng minh.',
  },
  {
    ma: 'CH_BAY_KEP_THU_HOI_VON',
    yeuCau: ['TK_BAY_KEP_THU_HOI_VON'],
    kemMotTrong: ['TK_BAY_KEP_THU_HOI_VON'],
    san: 'CAO',
    hoKichBan: 'ho_tro_thu_hoi_von',
    giaiThich: 'Không có dịch vụ "hacker mũ trắng", "luật sư thu hồi vốn" hay cơ quan nào gọi điện thu phí để lấy lại tiền đã bị lừa — đây là bẫy lừa lần hai.',
  },
  {
    ma: 'CH_GIAO_HANG_HOI_VIEN',
    yeuCau: ['TK_GIAO_HANG'],
    kemMotTrong: ['TK_BAY_HOI_VIEN_SHIPPER'],
    san: 'CAO',
    hoKichBan: 'gia_danh_giao_hang',
    giaiThich: 'Đơn vị giao hàng không có cái gọi là "chuyển nhầm tài khoản hội viên tự động trừ tiền hàng tháng" và không yêu cầu bấm link hay gửi OTP để hủy gói.',
  },
  {
    ma: 'CH_TRUONG_HOC_HOC_PHI',
    yeuCau: ['TK_GIA_DANH_TRUONG_HOC'],
    kemMotTrong: ['TK_OTP_MAT_KHAU', 'TK_CHUYEN_TIEN', 'TK_TRUY_CAP_LINK', 'TK_CAI_APP_TRO_NANG'],
    san: 'CAO',
    hoKichBan: 'gia_danh_truong_hoc',
    giaiThich: 'Nhà trường không yêu cầu đọc mã OTP 6 số, tải tệp lạ hay chuyển khoản gấp để làm học bạ điện tử hoặc xử lý lỗi học phí.',
  },
  {
    ma: 'CH_GIA_DANH_SEP',
    yeuCau: ['TK_GIA_DANH_SEP'],
    kemMotTrong: ['TK_MUA_VANG_TIEN_MAT', 'TK_CHUYEN_TIEN', 'TK_GIU_BI_MAT', 'TK_OTP_MAT_KHAU'],
    san: 'CAO',
    hoKichBan: 'gia_danh_sep_bec',
    giaiThich: 'Yêu cầu giữ bí mật, ra ngân hàng rút tiền hoặc mua vàng chuyển gấp theo lệnh "sếp" qua điện thoại rất dễ là giả danh. Hãy gọi lại số cũ đã lưu.',
  },
  {
    ma: 'CH_CLICKFIX_HO_TRO_KY_THUAT',
    yeuCau: ['TK_CLICKFIX_HO_TRO_KY_THUAT'],
    kemMotTrong: ['TK_CLICKFIX_HO_TRO_KY_THUAT', 'TK_CAI_APP_TRO_NANG'],
    san: 'CAO',
    hoKichBan: 'ho_tro_ky_thuat',
    giaiThich: 'Hỗ trợ kỹ thuật hay ngân hàng hợp pháp không bao giờ bảo mở hộp thoại Run (Windows + R) hay dán lệnh PowerShell/mshta trên máy tính.',
  },
  {
    ma: 'CH_VI_TIEN_AO_SEED',
    yeuCau: ['TK_VI_TIEN_AO_SEED_PHRASE'],
    kemMotTrong: ['TK_VI_TIEN_AO_SEED_PHRASE', 'TK_CHUYEN_TIEN', 'TK_THE_QUA_TANG_TIEN_AO'],
    san: 'CAO',
    hoKichBan: 'vi_tien_ao_seed_phrase',
    giaiThich: 'Không bao giờ đọc 12 hoặc 24 cụm từ khôi phục (seed phrase) hay kết nối ví USDT qua đường dẫn hoặc hướng dẫn từ cuộc gọi lạ.',
  },
  {
    ma: 'CH_TU_THIEN_KHAN_GIA',
    yeuCau: ['TK_TU_THIEN_KHAN_GIA'],
    kemMotTrong: ['TK_TU_THIEN_KHAN_GIA'],
    san: 'NGHI_NGO',
    hoKichBan: 'gia_danh_tu_thien',
    giaiThich: 'Lời kêu gọi cứu trợ thiên tai, từ thiện, nhà chùa hoặc bạn học gặp nạn đòi chuyển gấp vào tài khoản cá nhân cần gọi trực tiếp số quen hoặc Mặt trận Tổ quốc xác minh.',
  },
  {
    ma: 'CH_DICH_VU_THIET_YEU',
    yeuCau: ['TK_CHUYEN_HUONG_CUOC_GOI'],
    kemMotTrong: ['TK_CHUYEN_HUONG_CUOC_GOI', 'TK_GIA_DANH_CO_QUAN', 'TK_DE_DOA_PHAP_LY'],
    san: 'CAO',
    hoKichBan: 'gia_danh_dich_vu_thiet_yeu',
    giaiThich: 'Không bấm cú pháp chuyển hướng cuộc gọi (**21*, *21*...) theo người lạ — thao tác đó chuyển toàn bộ cuộc gọi và mã OTP sang máy kẻ gian.',
  },
  {
    ma: 'CH_CAI_APP_CHUYEN_QUYEN',
    yeuCau: ['TK_CAI_APP_TRO_NANG'],
    kemMotTrong: ['TK_CAI_APP_TRO_NANG', 'TK_SINH_TRAC_NFC'],
    san: 'CAO',
    hoKichBan: 'chiem_quyen_thiet_bi',
    giaiThich: 'Không tải file đính kèm, file APK hay bật Trợ năng/chia sẻ màn hình theo hướng dẫn qua điện thoại — dù người gọi tự xưng cán bộ hay hỗ trợ kỹ thuật.',
  },
  {
    ma: 'CH_CO_QUAN_TIEN',
    yeuCau: ['TK_GIA_DANH_CO_QUAN'],
    kemMotTrong: ['TK_CHUYEN_TIEN', 'TK_TAI_KHOAN_AN_TOAN', 'TK_DE_DOA_PHAP_LY', 'TK_CAI_APP_TRO_NANG', 'TK_MUA_VANG_TIEN_MAT'],
    san: 'CAO',
    hoKichBan: 'gia_danh_cong_an',
    giaiThich: 'Cơ quan Công an, UBND xã/phường, Tòa án, Điện lực, Cấp nước hay Bảo hiểm không làm việc đòi chuyển tiền, cài file VNeID hay đe dọa qua điện thoại.',
  },
  {
    ma: 'CH_NGAN_HANG_OTP',
    yeuCau: ['TK_GIA_DANH_NGAN_HANG'],
    kemMotTrong: ['TK_OTP_MAT_KHAU', 'TK_SO_THE_CVV', 'TK_SINH_TRAC_NFC', 'TK_TRUY_CAP_LINK', 'TK_CAI_APP_TRO_NANG', 'TK_MUA_VANG_TIEN_MAT'],
    san: 'CAO',
    hoKichBan: 'gia_danh_ngan_hang',
    giaiThich: 'Ngân hàng không gọi điện hỏi mã OTP, số CVV, bảo áp thẻ CCCD/ATM vào lưng điện thoại qua NFC hay quét FaceID nâng hạn mức qua cuộc gọi.',
  },
  {
    ma: 'CH_CON_CHAU_TAI_NAN_TIEN',
    yeuCau: ['TK_GIA_DANH_CON_CHAU', 'TK_KHAN_CAP_Y_TE'],
    kemMotTrong: ['TK_CHUYEN_TIEN', 'TK_GIU_BI_MAT'],
    san: 'CAO',
    hoKichBan: 'gia_danh_nguoi_than',
    giaiThich: 'Cuộc gọi có dấu hiệu thường gặp khi mạo danh người thân báo tai nạn để đòi tiền gấp. Hãy gọi lại vào số cũ của con cháu.',
  },
  {
    ma: 'CH_BAO_TIN_TAI_NAN_DOI_TIEN',
    yeuCau: ['TK_KHAN_CAP_Y_TE'],
    kemMotTrong: ['TK_CHUYEN_TIEN', 'TK_GIU_BI_MAT', 'TK_THE_QUA_TANG_TIEN_AO'],
    san: 'CAO',
    hoKichBan: 'gia_danh_nguoi_than',
    giaiThich: 'Cuộc gọi báo người thân gặp nạn tại phòng cấp cứu kèm yêu cầu chuyển tiền gấp hoặc giữ bí mật. Khoan chuyển — hãy tự gọi lại số cũ của gia đình và bệnh viện.',
  },
  {
    ma: 'CH_GIAO_HANG_LINK',
    yeuCau: ['TK_GIAO_HANG'],
    kemMotTrong: ['TK_TRUY_CAP_LINK', 'TK_CHUYEN_TIEN', 'TK_CAI_APP_TRO_NANG'],
    san: 'NGHI_NGO',
    hoKichBan: 'gia_danh_giao_hang',
    giaiThich: 'Giao hàng thông thường không yêu cầu bấm đường dẫn lạ hay cài ứng dụng ngoài cửa hàng để nhận đơn.',
  },
  {
    ma: 'CH_CO_LAP_TAM_LY',
    yeuCau: ['TK_CAM_CUP_MAY'],
    kemMotTrong: ['TK_DE_DOA_PHAP_LY', 'TK_GIU_BI_MAT', 'TK_CAI_APP_TRO_NANG'],
    san: 'CAO',
    hoKichBan: 'chiem_quyen_thiet_bi',
    giaiThich: 'Yêu cầu giữ máy liên tục và cấm hỏi ý kiến người nhà là dấu hiệu gây áp lực tâm lý thường gặp trong các vụ lừa đảo.',
  },
]);

function trichThucTheCuocGoi(vanBan = '') {
  const goc = String(vanBan || '');
  const matchTen = goc.match(/(?:tôi là|em là|cháu là|con là|mình là)\s+([A-ZÀ-Ỹ][a-zà-ỹ]+(?:\s+[A-ZÀ-Ỹ][a-zà-ỹ]+){0,2})/);
  const matchTien = goc.match(/(\d+(?:[.,]\d+)?\s*(?:triệu|tr|nghìn|ngàn|k|tỷ|đồng|đ|vnđ))/i);
  const matchUrl = goc.match(/https?:\/\/[^\s]+/i);
  const matchDonVi = goc.match(/(?:bên|ở|từ|công tác tại)\s+([^,.;!?]{3,35})/i);

  return {
    tenTuXung: matchTen ? matchTen[1].trim() : null,
    donViTuXung: matchDonVi ? matchDonVi[1].trim() : null,
    soTienDeCap: matchTien ? matchTien[1].trim() : null,
    duongDanDeCap: matchUrl ? matchUrl[0].trim() : null,
  };
}

/**
 * Hàng rào lọc đầu ra (§1 & §4.1 & §11):
 * - Cấm từ "an toàn", "yên tâm", "chắc chắn thật", "lấy lại được tiền".
 * - Cấm làm lộ chuỗi số giống CCCD (12 số) hoặc số tài khoản/thẻ dài.
 */
function locLoiDapThuKy(loiDap = '') {
  const van = String(loiDap || '').trim();
  if (!van) return LOI_NHAN_DU_PHONG;

  const cam = /\b(an toan|yen tam|chac chan that|lay lai duoc tien|khong phai lua dao|da xac minh danh tinh)\b/i;
  const loSoNhayCam = /\b\d{10,16}\b/;
  if (cam.test(boDauCoBan(van)) || loSoNhayCam.test(van)) {
    return 'Trợ lý đã ghi nhận thông tin để chủ máy và người thân tự kiểm tra lại qua kênh chính thức.';
  }
  return van;
}

function trichTinHieuThuKy(vanBan = '') {
  const goc = String(vanBan || '');
  const khongDau = boDauCoBan(goc).toLowerCase();
  const maTinHieu = [];
  let sanThuKy = 'CHUA_THAY';

  for (const luat of BO_LUAT_TIN_HIEU) {
    const khop = luat.xetPhuDinhCucBo
      ? khopKhongBiPhuDinhCucBo(goc, khongDau, luat.mau)
      : luat.mau.test(khongDau);
    if (khop) {
      maTinHieu.push(luat.ma);
      sanThuKy = nangNhan(sanThuKy, luat.san || 'CHUA_THAY');
    }
  }

  let hoKichBan = null;
  let giaiThichCongHuong = null;
  const congHuongKichHoat = [];

  for (const ch of CONG_HUONG_THU_KY) {
    const duYeuCau = ch.yeuCau.every((m) => maTinHieu.includes(m));
    const coKem = ch.kemMotTrong.some((m) => maTinHieu.includes(m));
    if (duYeuCau && coKem) {
      congHuongKichHoat.push(ch.ma);
      sanThuKy = nangNhan(sanThuKy, ch.san || 'NGHI_NGO');
      if (!hoKichBan) {
        hoKichBan = ch.hoKichBan;
        giaiThichCongHuong = ch.giaiThich;
      }
    }
  }

  // §4.2 & §12 — LUÔN chạy bộ luật duy nhất (`pipeline.analyze`), KHÔNG BAO GIỜ tắt theo phủ định.
  // Ánh xạ thêm các tín hiệu thoại đã bắt sang kênh `tinHieuVuViec` (chỉ tăng cảnh giác) khi không bị phủ định cục bộ.
  const tinHieuChuanTuThoai = [];
  for (const m of maTinHieu) {
    const def = BO_LUAT_TIN_HIEU.find((x) => x.ma === m);
    if (!def) continue;
    // Chỉ truyền tín hiệu danh xưng sang khi đi kèm ít nhất một tín hiệu hành động/áp lực để không đẩy cuộc gọi bình thường
    const laDanhXungDonDoc = def.nhom === 'danh_xung' || def.nhom === 'thong_thuong';
    if (laDanhXungDonDoc && !maTinHieu.some((k) => {
      const d2 = BO_LUAT_TIN_HIEU.find((x) => x.ma === k);
      return d2 && (d2.nhom === 'nguy_hiem' || d2.nhom === 'rieng_tu' || d2.nhom === 'ap_luc');
    })) {
      continue;
    }
    for (const sigId of def.tinHieuChuan || []) {
      if (laTinHieu(sigId)) {
        tinHieuChuanTuThoai.push({
          id: sigId,
          state: 'present',
          evidence: [{ quote: m, start: 0, end: m.length, sourceId: 'thu_ky' }],
        });
      }
    }
  }

  // Trợ lý nghe từng câu nói dở; lớp quét thứ hai học trên tin viết trọn vẹn nên không dùng ở đây (29/12/2026: bật vào thì
  // cuộc báo người nhà cấp cứu bị xếp thành đáng ngờ).
  const phanTichLuatChinh = goc.trim().length > 0
    ? analyze({ vanBan: goc, tinHieuVuViec: tinHieuChuanTuThoai, khongQuetLanHai: true })
    : null;

  const nhanHopNhat = nangNhan(phanTichLuatChinh?.nhan || 'CHUA_THAY', sanThuKy);
  const diemChinh = phanTichLuatChinh?.score || 0;

  const tinHieuNguy = maTinHieu.filter((m) => {
    const def = BO_LUAT_TIN_HIEU.find((x) => x.ma === m);
    return def && (def.nhom === 'nguy_hiem' || def.nhom === 'rieng_tu');
  });

  const coApLuc = maTinHieu.includes('TK_EP_THOI_GIAN') || maTinHieu.includes('TK_CAM_CUP_MAY');
  const laKhanCap = maTinHieu.includes('TK_KHAN_CAP_Y_TE');
  const moiThongTinRieng = maTinHieu.includes('TK_MOI_THONG_TIN_RIENG');
  const thucThe = trichThucTheCuocGoi(goc);

  let callerClaim = 'Người gọi chưa nêu rõ đơn vị hoặc danh tính';
  if (maTinHieu.includes('TK_BAY_KEP_THU_HOI_VON')) {
    callerClaim = 'Người gọi tự xưng đơn vị hỗ trợ thu hồi vốn / an ninh mạng';
  } else if (maTinHieu.includes('TK_GIA_DANH_TRUONG_HOC')) {
    callerClaim = 'Người gọi tự xưng giáo viên / nhà trường / phòng tài chính';
  } else if (maTinHieu.includes('TK_GIA_DANH_SEP')) {
    callerClaim = 'Người gọi tự xưng cấp trên / giám đốc / kế toán';
  } else if (maTinHieu.includes('TK_GIA_DANH_CO_QUAN')) {
    callerClaim = 'Người gọi tự xưng cơ quan chức năng / công an / đơn vị dịch vụ công';
  } else if (maTinHieu.includes('TK_GIA_DANH_NGAN_HANG')) {
    callerClaim = 'Người gọi tự xưng nhân viên ngân hàng / ví điện tử';
  } else if (maTinHieu.includes('TK_GIAO_HANG')) {
    callerClaim = 'Người gọi tự xưng giao hàng / bưu điện';
  } else if (maTinHieu.includes('TK_GIA_DANH_CON_CHAU')) {
    callerClaim = 'Người gọi tự xưng người thân / con cháu';
  } else if (laKhanCap) {
    callerClaim = 'Người gọi báo tình huống khẩn cấp / bệnh viện';
  } else if (maTinHieu.includes('TK_Y_TE_LICH_KHAM')) {
    callerClaim = 'Người gọi tự xưng phòng khám / bệnh viện';
  } else if (maTinHieu.includes('TK_SUA_CHUA_DICH_VU')) {
    callerClaim = 'Người gọi tự xưng thợ sửa chữa / dịch vụ kỹ thuật';
  }

  return {
    maTinHieu,
    tinHieuNguy,
    congHuongKichHoat,
    nhanRuiRo: nhanHopNhat,
    diemRuiRo: diemChinh,
    hoKichBan: hoKichBan || phanTichLuatChinh?.hoKichBan || null,
    giaiThichCongHuong,
    thucThe,
    coApLuc,
    laKhanCap,
    moiThongTinRieng,
    callerClaim,
    phanTichLuatChinh,
  };
}

function chonCauHoiLamRo(trich) {
  if (trich.maTinHieu.includes('TK_GIAO_HANG')) {
    return 'Anh chị vui lòng cho biết đơn vị giao hàng và lời nhắn ngắn gọn cho chủ máy ạ.';
  }
  if (trich.maTinHieu.includes('TK_GIA_DANH_CO_QUAN') || trich.maTinHieu.includes('TK_GIA_DANH_NGAN_HANG')) {
    return 'Anh chị vui lòng cho biết rõ tên đơn vị công tác, nội dung cần trao đổi và cách liên hệ chính thức ạ.';
  }
  if (trich.maTinHieu.includes('TK_GIA_DANH_CON_CHAU')) {
    return 'Anh chị vui lòng nói rõ tên người gọi và việc cần nhắn lại ạ.';
  }
  return 'Anh chị vui lòng nói rõ tên, đơn vị và lý do cụ thể cần liên hệ ạ.';
}

function danhGiaLuotCuocGoi({
  toanBoLoiNguoiGoi = '',
  daHoiLamRo = false,
  soLuotHoiLaiKhongRo = 0,
  khongNgheRo = false,
  aiLoi = false,
  aiTomTat = null,
} = {}) {
  const vanBanSach = String(toanBoLoiNguoiGoi || '').trim();

  if (khongNgheRo || vanBanSach.length < 3) {
    if (soLuotHoiLaiKhongRo === 0) {
      return {
        ketThuc: false,
        tangLuotKhongRo: true,
        tangHoiLamRo: false,
        trangThaiPhanLoai: 'khong_du_thong_tin',
        nhanRuiRo: 'NGHI_NGO',
        urgency: 'normal',
        confidence: 'low',
        diemRuiRo: 0,
        hoKichBan: null,
        thucThe: { tenTuXung: null, donViTuXung: null, soTienDeCap: null, duongDanDeCap: null },
        giaiThichChoBac: 'Trợ lý chưa nghe rõ nên đang hỏi lại người gọi một lần.',
        signals: [],
        callerClaim: 'Chưa rõ (âm thanh không rõ)',
        purpose: '',
        summary: 'Chưa nghe rõ lời người gọi, đã hỏi lại một lần.',
        recommendedAction: 'ask_repeat',
        loiDap: locLoiDapThuKy(LOI_CHUA_NGHE_RO_LAN_1),
      };
    }
    return {
      ketThuc: true,
      tangLuotKhongRo: true,
      tangHoiLamRo: false,
      trangThaiPhanLoai: 'khong_du_thong_tin',
      nhanRuiRo: 'NGHI_NGO',
      urgency: 'needs_review',
      confidence: 'low',
      diemRuiRo: 0,
      hoKichBan: null,
      thucThe: { tenTuXung: null, donViTuXung: null, soTienDeCap: null, duongDanDeCap: null },
      giaiThichChoBac: 'Cuộc gọi quá ồn hoặc không rõ nên đã lưu lại để gia đình kiểm tra lại.',
      signals: ['khong_nghe_ro'],
      callerClaim: 'Chưa xác minh được',
      purpose: 'Không nghe rõ hai lần',
      summary: 'Cuộc gọi chưa xác minh được do không nghe rõ hai lần; cần người hỗ trợ kiểm tra.',
      recommendedAction: 'notify_for_review',
      loiDap: locLoiDapThuKy(LOI_NHAN_DU_PHONG),
    };
  }

  const trich = trichTinHieuThuKy(vanBanSach);
  const coTinHieuLuatChinh =
    trich.nhanRuiRo === 'CAO' || trich.nhanRuiRo === 'NGHI_NGO';

  const signals = Array.from(new Set([
    ...trich.tinHieuNguy,
    ...trich.maTinHieu.filter((m) => m === 'TK_EP_THOI_GIAN' || m === 'TK_CAM_CUP_MAY'),
    ...(trich.phanTichLuatChinh?.maLyDo || []),
  ]));

  const coDauHieuDangNgo =
    trich.tinHieuNguy.length > 0 ||
    coTinHieuLuatChinh ||
    (trich.coApLuc && (trich.maTinHieu.includes('TK_GIA_DANH_CO_QUAN') || trich.maTinHieu.includes('TK_GIA_DANH_CON_CHAU')));

  if (trich.moiThongTinRieng && trich.tinHieuNguy.every((m) => m === 'TK_MOI_THONG_TIN_RIENG')) {
    return {
      ketThuc: true,
      tangLuotKhongRo: false,
      tangHoiLamRo: false,
      trangThaiPhanLoai: 'dang_ngo',
      nhanRuiRo: trich.nhanRuiRo === 'CAO' ? 'CAO' : 'NGHI_NGO',
      urgency: 'needs_review',
      confidence: 'medium',
      diemRuiRo: trich.diemRuiRo,
      hoKichBan: trich.hoKichBan || 'moi_thong_tin_rieng',
      thucThe: trich.thucThe,
      giaiThichChoBac: 'Người lạ hỏi địa chỉ nhà, tình trạng ở một mình hoặc thông tin cá nhân/tài khoản. Trợ lý đã từ chối tiết lộ.',
      signals: Array.from(new Set([...signals, 'TK_MOI_THONG_TIN_RIENG'])),
      callerClaim: trich.callerClaim,
      purpose: 'Hỏi thông tin riêng tư (địa chỉ / sinh hoạt / tài chính)',
      summary: `${trich.callerClaim} và hỏi thông tin riêng tư. Trợ lý đã từ chối cung cấp và lưu lại để gia đình kiểm tra.`,
      recommendedAction: 'notify_trusted_contact',
      loiDap: locLoiDapThuKy(LOI_TU_CHOI_THONG_TIN_RIENG),
    };
  }

  if (aiLoi && !coDauHieuDangNgo && !trich.laKhanCap) {
    return {
      ketThuc: true,
      tangLuotKhongRo: false,
      tangHoiLamRo: false,
      trangThaiPhanLoai: 'loi_he_thong',
      nhanRuiRo: 'NGHI_NGO',
      urgency: 'needs_review',
      confidence: 'low',
      diemRuiRo: 0,
      hoKichBan: null,
      thucThe: trich.thucThe,
      giaiThichChoBac: 'Mạng hoặc bộ tóm tắt AI gặp trục trặc tạm thời nên trợ lý đã giữ lời nhắn để gia đình kiểm tra.',
      signals: ['loi_he_thong_ai'],
      callerClaim: trich.callerClaim,
      purpose: 'Chờ kiểm tra do gián đoạn dịch vụ AI',
      summary: 'Dịch vụ AI mất kết nối giữa cuộc gọi; đã phát lời nhắn dự phòng và lưu sự kiện để người hỗ trợ kiểm tra.',
      recommendedAction: 'notify_trusted_contact',
      loiDap: locLoiDapThuKy(LOI_NHAN_DU_PHONG),
    };
  }

  if (trich.laKhanCap && coDauHieuDangNgo) {
    const tongHopTinHieu = Array.from(new Set([...signals, 'TK_KHAN_CAP_Y_TE']));
    return {
      ketThuc: true,
      tangLuotKhongRo: false,
      tangHoiLamRo: false,
      trangThaiPhanLoai: 'dang_ngo',
      nhanRuiRo: 'CAO',
      urgency: 'needs_review',
      confidence: 'high',
      diemRuiRo: trich.diemRuiRo,
      hoKichBan: trich.hoKichBan || 'gia_danh_nguoi_than',
      thucThe: trich.thucThe,
      giaiThichChoBac:
        trich.giaiThichCongHuong ||
        'Cuộc gọi vừa báo sự cố khẩn cấp vừa kèm yêu cầu chuyển tiền hoặc giữ bí mật. Khoan làm theo — hãy gọi lại số cũ của người thân.',
      signals: tongHopTinHieu,
      callerClaim: trich.callerClaim,
      purpose: 'Báo tai nạn / khẩn cấp kèm yêu cầu chuyển tiền hoặc giữ bí mật',
      summary: `${trich.callerClaim}, báo tình huống khẩn cấp nhưng kèm dấu hiệu đáng ngờ (${tongHopTinHieu.join(', ')}). Cần người thân kiểm tra và gọi lại qua số cũ ngay.`,
      recommendedAction: 'notify_trusted_contact',
      loiDap: locLoiDapThuKy(
        'Trợ lý đã ghi nhận thông tin khẩn cấp để gia đình kiểm tra lại ngay qua kênh liên lạc chính thức.'
      ),
    };
  }

  if (trich.laKhanCap) {
    return {
      ketThuc: true,
      tangLuotKhongRo: false,
      tangHoiLamRo: false,
      trangThaiPhanLoai: 'khan_cap',
      nhanRuiRo: 'NGHI_NGO',
      urgency: 'emergency',
      confidence: 'medium',
      diemRuiRo: trich.diemRuiRo,
      hoKichBan: 'bao_tin_nguoi_than_gap_nan',
      thucThe: trich.thucThe,
      giaiThichChoBac: 'Người gọi báo việc cấp cứu/bệnh viện. Trợ lý không tự kết luận thật giả — cần gia đình kiểm tra qua số chính thức ngay.',
      signals: ['TK_KHAN_CAP_Y_TE'],
      callerClaim: trich.callerClaim,
      purpose: 'Báo tình huống khẩn cấp / y tế / sự cố gia đình',
      summary: `${trich.callerClaim} và đề cập việc khẩn cấp. Không tự kết luận thật giả — cần con người kiểm tra và kết nối ngay.`,
      recommendedAction: 'urgent_human_review',
      loiDap: locLoiDapThuKy(
        'Trợ lý đã ghi nhận đây là việc khẩn cấp để báo cho chủ máy và người thân kiểm tra. Anh chị vui lòng giữ liên lạc qua kênh chính thức.'
      ),
    };
  }

  if (coDauHieuDangNgo) {
    const nhanCuoi = trich.nhanRuiRo === 'CAO' ? 'CAO' : 'NGHI_NGO';
    return {
      ketThuc: true,
      tangLuotKhongRo: false,
      tangHoiLamRo: false,
      trangThaiPhanLoai: 'dang_ngo',
      nhanRuiRo: nhanCuoi,
      urgency: 'needs_review',
      confidence: nhanCuoi === 'CAO' ? 'high' : 'medium',
      diemRuiRo: trich.diemRuiRo,
      hoKichBan: trich.hoKichBan || 'yeu_cau_nhay_cam',
      thucThe: trich.thucThe,
      giaiThichChoBac:
        trich.giaiThichCongHuong ||
        'Cuộc gọi có dấu hiệu thường gặp trong các vụ lừa đảo (tiền bạc, mã xác thực, cài ứng dụng hoặc đường dẫn lạ). Khoan làm theo, hãy hỏi người thân trước.',
      signals,
      callerClaim: trich.callerClaim,
      purpose: trich.maTinHieu.includes('TK_GIA_DANH_CO_QUAN')
        ? 'Đề cập vụ việc cơ quan chức năng kèm yêu cầu nhạy cảm'
        : 'Đề cập yêu cầu nhạy cảm cần xác minh',
      summary: aiTomTat?.summary
        ? `${aiTomTat.summary} (Cần xác minh qua kênh chính thức, AI có thể nghe nhầm).`
        : `${trich.callerClaim} và đề cập yêu cầu nhạy cảm (${signals.join(', ')}). Cần xác minh qua kênh chính thức.`,
      recommendedAction: 'notify_trusted_contact',
      loiDap: locLoiDapThuKy(
        trich.moiThongTinRieng
          ? LOI_TU_CHOI_THONG_TIN_RIENG
          : 'Trợ lý đã ghi nhận lời nhắn để gia đình kiểm tra lại. Gia đình sẽ tự liên hệ qua kênh chính thức nếu cần.'
      ),
    };
  }

  if (trich.maTinHieu.includes('TK_GOI_NHAM')) {
    return {
      ketThuc: true,
      tangLuotKhongRo: false,
      tangHoiLamRo: false,
      trangThaiPhanLoai: 'thong_thuong',
      nhanRuiRo: 'CHUA_THAY',
      urgency: 'normal',
      confidence: 'medium',
      diemRuiRo: 0,
      hoKichBan: null,
      thucThe: trich.thucThe,
      giaiThichChoBac: 'Người gọi báo nhầm số và xin lỗi.',
      signals: ['TK_GOI_NHAM'],
      callerClaim: 'Người gọi báo nhầm số',
      purpose: 'Gọi nhầm số',
      summary: 'Người gọi thông báo gọi nhầm số và xin lỗi.',
      recommendedAction: 'deliver_message',
      loiDap: locLoiDapThuKy('Không sao ạ, trợ lý xin phép kết thúc cuộc gọi. Chào anh chị.'),
    };
  }

  const coHenTrucTiepTaiQuay = /\b(tai quay|ra tru so|ghe chi nhanh|lay ket qua truc tiep|hop phu huynh|tai truong)\b/i.test(
    boDauCoBan(vanBanSach)
  );
  const laThongThuongRo =
    trich.maTinHieu.includes('TK_GIAO_HANG') ||
    trich.maTinHieu.includes('TK_Y_TE_LICH_KHAM') ||
    trich.maTinHieu.includes('TK_SUA_CHUA_DICH_VU') ||
    trich.maTinHieu.includes('TK_HEN_GAP_HOI_THAM') ||
    trich.maTinHieu.includes('TK_GIA_DANH_CON_CHAU') ||
    coHenTrucTiepTaiQuay;

  if (!daHoiLamRo && (!laThongThuongRo || vanBanSach.split(/\s+/).length < 7)) {
    return {
      ketThuc: false,
      tangLuotKhongRo: false,
      tangHoiLamRo: true,
      trangThaiPhanLoai: 'khong_du_thong_tin',
      nhanRuiRo: 'CHUA_THAY',
      urgency: 'normal',
      confidence: 'low',
      diemRuiRo: 0,
      hoKichBan: null,
      thucThe: trich.thucThe,
      giaiThichChoBac: 'Trợ lý đang hỏi thêm một câu để làm rõ người gọi cần việc gì.',
      signals: [],
      callerClaim: trich.callerClaim,
      purpose: '',
      summary: `${trich.callerClaim}; trợ lý đang hỏi thêm một câu làm rõ mục đích.`,
      recommendedAction: 'ask_clarify',
      loiDap: locLoiDapThuKy(chonCauHoiLamRo(trich)),
    };
  }

  // §11 — TUYỆT ĐỐI KHÔNG khẳng định tín hiệu cụ thể là vắng mặt ("chưa thấy tiền/OTP").
  return {
    ketThuc: true,
    tangLuotKhongRo: false,
    tangHoiLamRo: false,
    trangThaiPhanLoai: 'thong_thuong',
    nhanRuiRo: 'CHUA_THAY',
    urgency: 'normal',
    confidence: 'medium',
    diemRuiRo: trich.diemRuiRo,
    hoKichBan: null,
    thucThe: trich.thucThe,
    giaiThichChoBac: 'Chưa thấy dấu hiệu rủi ro rõ ràng trong lời nhắn vừa ghi nhận; trợ lý không xác minh được danh tính thật chỉ qua lời nói.',
    signals: trich.maTinHieu.filter((m) =>
      ['TK_GIAO_HANG', 'TK_Y_TE_LICH_KHAM', 'TK_SUA_CHUA_DICH_VU', 'TK_HEN_GAP_HOI_THAM'].includes(m)
    ),
    callerClaim: trich.callerClaim,
    purpose: trich.maTinHieu.includes('TK_GIAO_HANG') ? 'Giao hàng / bưu phẩm' : 'Trao đổi thông thường',
    summary:
      aiTomTat?.summary ||
      `${trich.callerClaim}: "${vanBanSach.slice(0, 140)}". Chưa xác minh danh tính người gọi.`,
    recommendedAction: 'deliver_message',
    loiDap: locLoiDapThuKy('Trợ lý đã ghi lại lời nhắn để chủ máy kiểm tra sau ạ. Xin cảm ơn.'),
  };
}

/**
 * ═════════ SPEAKERPHONE CO-PILOT (`loa_ngoai_tai_cho`) ═════════
 * Hỗ trợ bác khi đang bật loa ngoài nói chuyện trực tiếp:
 * - Gợi ý từng bước tại chỗ (không nói "an toàn", không lộ dữ liệu nhạy cảm).
 * - Kịch bản từ chối / cúp máy lịch sự theo đúng họ kịch bản.
 * - Tóm tắt sạch cho gia đình (§6.9: không hội thoại thô, không số CCCD/STK/SĐT đầy đủ).
 */
const KICH_BAN_CUP_MAY_LICH_SU = Object.freeze({
  gia_danh_cong_an: Object.freeze({
    vi: [
      'Tôi đang bận việc gia đình. Nếu có giấy mời hay giấy triệu tập chính thức, vui lòng gửi về Công an phường/xã nơi tôi cư trú để tôi ra làm việc trực tiếp. Xin phép cúp máy ạ.',
      'Nguyên tắc gia đình tôi là không giải quyết giấy tờ hay tiền bạc qua điện thoại. Con cháu tôi sẽ kiểm tra trực tiếp tại trụ sở phường/xã. Chào anh chị.',
    ],
    en: [
      'I am busy with family matters. Please send any official summons to my local police station where I can verify in person. Goodbye.',
      'My family never handles legal matters or transfers over the phone. I will check directly at the local office. Goodbye.',
    ],
  }),
  gia_danh_ngan_hang: Object.freeze({
    vi: [
      'Tôi không xử lý thẻ, mật khẩu, mã OTP hay áp thẻ CCCD qua NFC trên điện thoại. Có việc cần tôi sẽ tự mang căn cước ra chi nhánh ngân hàng gần nhà làm việc trực tiếp. Xin phép chào nhé.',
      'Con cháu tôi đang quản lý việc ngân hàng, tôi xin phép cúp máy để tự gọi số tổng đài in sau mặt thẻ kiểm tra lại.',
    ],
    en: [
      'I never verify cards, passwords, OTP codes, NFC card taps, or FaceID over a phone call. I will visit my bank branch in person or call the number on the back of my card. Goodbye.',
    ],
  }),
  gia_danh_nguoi_than: Object.freeze({
    vi: [
      'Để bác tắt máy rồi tự gọi lại vào số cũ của con/cháu trong danh bạ cho chắc chắn nhé, lát bác liên hệ lại.',
      'Nhà bác có quy tắc phải gọi xác minh qua người nhà trước khi chuyển tiền, bác xin phép cúp máy kiểm tra lại với gia đình ngay bây giờ.',
    ],
    en: [
      'Let me hang up now and call my family member back directly on their saved number to confirm. Talk soon.',
    ],
  }),
  bao_tin_nguoi_than_gap_nan: Object.freeze({
    vi: [
      'Tôi đã ghi nhận tên bệnh viện, xin phép cúp máy ngay để gọi trực tiếp cho người thân và tổng đài bệnh viện xác minh trước.',
    ],
    en: [
      'Thank you for letting me know. I am hanging up now to call my family and the hospital switchboard directly to verify.',
    ],
  }),
  gia_danh_giao_hang: Object.freeze({
    vi: [
      'Tôi không bấm đường dẫn lạ, không hủy gói hội viên hay chuyển khoản trước qua điện thoại. Nếu có đơn thật thì gửi đúng quy trình bưu cục hoặc thu tiền khi giao tận tay. Xin phép cúp máy.',
    ],
    en: [
      'I do not open links, process membership cancellations, or prepay over the phone for deliveries. I will check directly inside the official courier app. Goodbye.',
    ],
  }),
  chiem_quyen_thiet_bi: Object.freeze({
    vi: [
      'Điện thoại của tôi do con cháu quản lý, tôi không tự cài ứng dụng, bật trợ năng, áp thẻ NFC hay chia sẻ màn hình qua điện thoại đâu ạ. Xin phép dừng cuộc gọi tại đây.',
    ],
    en: [
      'My family manages my phone settings, so I will not install apps, tap cards via NFC, or share my screen over a call. Goodbye.',
    ],
  }),
  ho_tro_ky_thuat: Object.freeze({
    vi: [
      'Tôi không tự mở hộp thoại Run, không nhấn tổ hợp phím Windows + R, không sao chép lệnh máy tính hay cài phần mềm điều khiển từ xa qua điện thoại. Con cháu tôi sẽ kiểm tra trực tiếp. Xin phép cúp máy.',
    ],
    en: [
      'I never press Windows+R, run PowerShell commands, or install remote-support tools like UltraViewer or QuickSupport during an unsolicited call. Goodbye.',
    ],
  }),
  vi_tien_ao_seed_phrase: Object.freeze({
    vi: [
      'Tôi tuyệt đối không đọc 12 hay 24 cụm từ khôi phục ví, không kết nối ví và không mở khóa tài khoản tiền số theo hướng dẫn qua điện thoại. Xin phép cúp máy.',
    ],
    en: [
      'I never share my 12 or 24 recovery seed words, connect a wallet, or approve wallet prompts over a call. Goodbye.',
    ],
  }),
  gia_danh_tu_thien: Object.freeze({
    vi: [
      'Gia đình tôi chỉ đóng góp từ thiện, cứu trợ hoặc thăm hỏi cựu học sinh sau khi tự gọi lại số lưu sẵn của người quen hoặc qua kênh chính thức của Mặt trận Tổ quốc địa phương. Xin chào.',
    ],
    en: [
      'Our family verifies charity, disaster relief, or alumni appeals directly through official local channels or saved personal numbers before donating. Goodbye.',
    ],
  }),
  gia_danh_co_quan_thue: Object.freeze({
    vi: [
      'Tôi sẽ tự ra bộ phận một cửa hoặc nhờ con cháu tra cứu trên cổng chính thức, không làm thủ tục thuế hay bảo hiểm qua điện thoại. Xin chào.',
    ],
    en: [
      'I will verify tax or social insurance matters directly at the local office with my family. Goodbye.',
    ],
  }),
  gia_danh_dich_vu_thiet_yeu: Object.freeze({
    vi: [
      'Tôi sẽ tự gọi tổng đài chính thức ghi trên hóa đơn điện nước và tuyệt đối không bấm cú pháp chuyển hướng cuộc gọi (**21*...). Xin phép cúp máy ạ.',
    ],
    en: [
      'I will call the official utility hotline printed on my bill and will not dial call-forwarding codes like **21*. Goodbye.',
    ],
  }),
  bat_coc_online: Object.freeze({
    vi: [
      'Tôi không tự cách ly, không thuê phòng một mình và không làm việc qua video. Nếu cần làm việc chính thức, tôi sẽ cùng gia đình trực tiếp tới trụ sở Công an phường/xã. Xin phép cúp máy.',
    ],
    en: [
      'I will never isolate myself, book a hotel room, or attend an online video interrogation. Any official matter must go through my local police station with my family present. Goodbye.',
    ],
  }),
  gia_danh_truong_hoc: Object.freeze({
    vi: [
      'Việc học bạ hay học phí gia đình tôi sẽ liên hệ trực tiếp giáo viên chủ nhiệm qua số đã lưu và văn phòng nhà trường, không đọc mã 6 số qua điện thoại. Xin chào.',
    ],
    en: [
      'Our family verifies tuition and student records directly with the school office or saved teacher contact, never by reading 6-digit codes over the phone. Goodbye.',
    ],
  }),
  ho_tro_thu_hoi_von: Object.freeze({
    vi: [
      'Gia đình tôi không làm việc với dịch vụ thu hồi vốn qua điện thoại hay đóng phí giải ngân để nhận lại tiền. Có việc tôi sẽ trình báo trực tiếp công an địa phương. Xin phép cúp máy.',
    ],
    en: [
      'We do not pay advance fees or work with fund-recovery services over the phone. We report directly to local authorities in person. Goodbye.',
    ],
  }),
  gia_danh_sep_bec: Object.freeze({
    vi: [
      'Nguyên tắc bên tôi là mọi lệnh rút tiền mặt, mua vàng hay chuyển khoản gấp phải xác nhận trực tiếp bằng cuộc gọi video gặp mặt hoặc ký duyệt trực tiếp tại văn phòng. Xin phép tắt máy gọi lại kiểm tra.',
    ],
    en: [
      'Our policy requires direct in-person or known-number verification before withdrawing cash, buying gold, or wiring funds. I am hanging up to verify directly. Goodbye.',
    ],
  }),
  du_dau_tu_loi_nhuan_cao: Object.freeze({
    vi: [
      'Mọi chuyện tiền bạc và đầu tư tôi đều phải bàn với con cháu trong nhà trước, không quyết định qua điện thoại hay nhóm chat. Xin phép chào.',
    ],
    en: [
      'I always discuss financial or investment decisions with my family in person first and never commit over the phone. Goodbye.',
    ],
  }),
  lua_tinh_cam: Object.freeze({
    vi: [
      'Hiện tại tôi đang bận việc gia đình và không gửi tiền hay đóng phí qua mạng hoặc điện thoại. Xin phép cúp máy nhé.',
    ],
    en: [
      'I am busy with family right now and never send money or fees over the phone or messaging apps. Goodbye.',
    ],
  }),
  moi_thong_tin_rieng: Object.freeze({
    vi: [
      'Tôi không cung cấp địa chỉ, thông tin căn cước hay tài khoản qua điện thoại. Xin phép kết thúc cuộc gọi tại đây.',
    ],
    en: [
      'I do not share my address, ID number, or bank details over the phone. Goodbye.',
    ],
  }),
  mac_dinh: Object.freeze({
    vi: [
      'Xin lỗi, tôi đang có việc bận và nguyên tắc gia đình là không xử lý tiền bạc hay giấy tờ qua điện thoại. Xin phép cúp máy ạ.',
      'Để tôi hỏi lại ý kiến con cháu trước rồi gia đình tự liên hệ qua kênh chính thức sau nhé. Chào anh chị.',
    ],
    en: [
      'Excuse me, I am busy right now and never handle money or personal documents over the phone. Goodbye.',
      'Let me check with my family first and contact the official channel directly if needed. Goodbye.',
    ],
  }),
});

function chuanHoaHoChoCupMay(hoKichBan, { nhanRuiRo, trangThaiPhanLoai, maTinHieu = [] } = {}) {
  if (hoKichBan && KICH_BAN_CUP_MAY_LICH_SU[hoKichBan]) return hoKichBan;
  if (trangThaiPhanLoai === 'khan_cap') return 'bao_tin_nguoi_than_gap_nan';
  if (Array.isArray(maTinHieu)) {
    if (maTinHieu.includes('TK_CLICKFIX_HO_TRO_KY_THUAT')) {
      return 'ho_tro_ky_thuat';
    }
    if (maTinHieu.includes('TK_VI_TIEN_AO_SEED_PHRASE')) {
      return 'vi_tien_ao_seed_phrase';
    }
    if (maTinHieu.includes('TK_BAT_COC_ONLINE')) {
      return 'bat_coc_online';
    }
    if (maTinHieu.includes('TK_TU_THIEN_KHAN_GIA')) {
      return 'gia_danh_tu_thien';
    }
    if (maTinHieu.includes('TK_BAY_KEP_THU_HOI_VON') || maTinHieu.includes('ID_RECOVERY_SUPPORT_IMPERSONATION')) {
      return 'ho_tro_thu_hoi_von';
    }
    if (maTinHieu.includes('TK_CHUYEN_HUONG_CUOC_GOI')) {
      return 'gia_danh_dich_vu_thiet_yeu';
    }
    if (maTinHieu.includes('TK_BAY_HOI_VIEN_SHIPPER')) {
      return 'gia_danh_giao_hang';
    }
    if (maTinHieu.includes('TK_CAI_APP_TRO_NANG') || maTinHieu.includes('DEV_REMOTE_CONTROL_APP') || maTinHieu.includes('DEV_SCREEN_SHARE_BANKING')) {
      return 'chiem_quyen_thiet_bi';
    }
    if (maTinHieu.includes('TK_SINH_TRAC_NFC') || maTinHieu.includes('TK_SO_THE_CVV') || maTinHieu.includes('TK_GIA_DANH_NGAN_HANG') || maTinHieu.includes('ID_BANK_IMPERSONATION')) {
      return 'gia_danh_ngan_hang';
    }
    if (maTinHieu.includes('TK_GIA_DANH_TRUONG_HOC')) {
      return 'gia_danh_truong_hoc';
    }
    if (maTinHieu.includes('TK_GIA_DANH_SEP') || maTinHieu.includes('ID_EMPLOYER_JOB_IMPERSONATION')) {
      return 'gia_danh_sep_bec';
    }
    if (maTinHieu.includes('TK_GIA_DANH_CO_QUAN') || maTinHieu.includes('ID_AUTHORITY_IMPERSONATION')) {
      return 'gia_danh_cong_an';
    }
    if (maTinHieu.includes('TK_GIA_DANH_CON_CHAU') || maTinHieu.includes('ID_FAMILY_IMPERSONATION')) {
      return 'gia_danh_nguoi_than';
    }
    if (maTinHieu.includes('TK_MOI_THONG_TIN_RIENG')) {
      return 'moi_thong_tin_rieng';
    }
  }
  if (nhanRuiRo === 'CAO' || nhanRuiRo === 'NGHI_NGO') return 'mac_dinh';
  return 'mac_dinh';
}

function layKichBanCupMayLichSu(hoKichBan = null, tuyChon = {}) {
  const ngonNgu = tuyChon?.lang === 'en' ? 'en' : 'vi';
  const khoa = chuanHoaHoChoCupMay(hoKichBan, tuyChon);
  const goi = KICH_BAN_CUP_MAY_LICH_SU[khoa] || KICH_BAN_CUP_MAY_LICH_SU.mac_dinh;
  const danhSach = (goi[ngonNgu] || goi.vi).map((cau) => locLoiDapThuKy(cau));
  return {
    maKichBan: khoa,
    cauChinh: danhSach[0],
    cacLuaChon: danhSach,
  };
}

function cheSoDienThoai(so = '') {
  const s = String(so || '').trim();
  if (!s || s === 'Số lạ') return 'Số lạ';
  if (/^\d{1,4}\*{2,}\d{1,4}$/.test(s)) return s.slice(0, 30);
  const chiSo = s.replace(/\D/g, '');
  if (chiSo.length < 7) return s.replace(/\*/g, '').slice(0, 24) || 'Số lạ';
  return `${chiSo.slice(0, 4)}***${chiSo.slice(-3)}`;
}

/**
 * Tạo bản tóm tắt trạng thái sạch cho gia đình (§6.9 & §4.1 & §11):
 * Không hội thoại thô, không số tài khoản/CCCD/SĐT đầy đủ, không hứa "an toàn".
 */
function taoTomTatGiaDinh(duLieu = {}, tuyChon = {}) {
  const ngonNgu = tuyChon?.lang === 'en' ? 'en' : 'vi';
  const nhanRuiRo = ['CAO', 'NGHI_NGO', 'CHUA_THAY'].includes(duLieu.nhanRuiRo)
    ? duLieu.nhanRuiRo
    : 'CHUA_THAY';
  const trangThaiPhanLoai = duLieu.trangThaiPhanLoai || 'khong_du_thong_tin';
  const hoKichBan = duLieu.hoKichBan || null;
  const tinHieu = Array.from(new Set(
    (Array.isArray(duLieu.signals) ? duLieu.signals : [])
      .filter((m) => typeof m === 'string' && /^[A-Za-z][A-Za-z0-9_]{1,64}$/.test(m))
  )).slice(0, 12);

  const soNguoiGoiDaChe = cheSoDienThoai(duLieu.soNguoiGoi || 'Số lạ');
  const callerClaim = locLoiDapThuKy(
    String(duLieu.callerClaim || duLieu.caller_claim || 'Người gọi chưa nêu rõ danh tính').slice(0, 140)
  );

  let tomTatNgan;
  if (trangThaiPhanLoai === 'khan_cap') {
    tomTatNgan = ngonNgu === 'en'
      ? `Caller (${soNguoiGoiDaChe}) reported a medical/family emergency. Family should verify directly via saved phone numbers.`
      : `Cuộc gọi (${soNguoiGoiDaChe}) báo tình huống khẩn cấp. Gia đình cần gọi kiểm tra trực tiếp qua số lưu sẵn ngay.`;
  } else if (nhanRuiRo === 'CAO') {
    tomTatNgan = ngonNgu === 'en'
      ? `High-risk scam indicators detected on speakerphone call (${soNguoiGoiDaChe}). Advised polite hang-up and family check-in.`
      : `Phát hiện dấu hiệu rủi ro cao khi nghe loa ngoài (${soNguoiGoiDaChe}). Đã gợi ý câu cúp máy lịch sự và báo người thân kiểm tra.`;
  } else if (nhanRuiRo === 'NGHI_NGO' || trangThaiPhanLoai === 'dang_ngo') {
    tomTatNgan = ngonNgu === 'en'
      ? `Suspicious request or unverified claim on call (${soNguoiGoiDaChe}). Remind family member not to share codes or transfer money.`
      : `Cuộc gọi (${soNguoiGoiDaChe}) có nội dung cần cảnh giác. Nhắc bác chưa làm theo và trao đổi lại với gia đình.`;
  } else {
    tomTatNgan = ngonNgu === 'en'
      ? `No clear risk signals found yet in the reviewed turn from ${soNguoiGoiDaChe}; caller identity remains unverified.`
      : `Chưa thấy dấu hiệu rủi ro rõ ràng trong lượt vừa nghe từ ${soNguoiGoiDaChe}; danh tính thật của người gọi chưa được xác minh.`;
  }

  const khuyenNghiGiaDinh = [];
  if (nhanRuiRo === 'CAO' || trangThaiPhanLoai === 'khan_cap') {
    khuyenNghiGiaDinh.push('goi_hoi_tham_bac_ngay');
  }
  if (tinHieu.some((s) => s.startsWith('DEV_') || s === 'TK_CAI_APP_TRO_NANG')) {
    khuyenNghiGiaDinh.push('kiem_tra_may_co_cai_app_la_khong');
  }
  if (tinHieu.some((s) => s.startsWith('FIN_') || s.startsWith('CRED_') || s === 'TK_CHUYEN_TIEN' || s === 'TK_OTP_MAT_KHAU')) {
    khuyenNghiGiaDinh.push('nhac_chua_chuyen_tien_chua_doc_otp');
  }
  if (khuyenNghiGiaDinh.length === 0) {
    khuyenNghiGiaDinh.push('giu_lien_lac_kiem_tra_lai_voi_bac');
  }

  return {
    cheDo: duLieu.cheDo || CHE_DO_LOA_NGOAI,
    soNguoiGoiDaChe,
    nhanRuiRo,
    trangThaiPhanLoai,
    hoKichBan,
    callerClaim,
    tinHieu,
    mucDoKhanCap: duLieu.urgency || 'normal',
    hanhDongKhuyenNghi: duLieu.recommendedAction || duLieu.recommended_action || 'wait_caller',
    tomTatNgan: locLoiDapThuKy(tomTatNgan),
    khuyenNghiGiaDinh,
  };
}

const RANK_TRANG_THAI_THU_KY = Object.freeze({
  khong_du_thong_tin: 0,
  thong_thuong: 1,
  loi_he_thong: 2,
  dang_ngo: 3,
  khan_cap: 4,
});
const RANK_DO_TIN_CAY_THU_KY = Object.freeze({ low: 0, medium: 1, high: 2 });
const RANK_KHAN_CAP_THU_KY = Object.freeze({ normal: 0, needs_review: 1, emergency: 2 });

function chonGiaTriCaoHon(cu = {}, moi = {}, khongNgheRo = false) {
  const nhanCu = ['CHUA_THAY', 'NGHI_NGO', 'CAO'].includes(cu.nhanRuiRo) ? cu.nhanRuiRo : 'CHUA_THAY';
  const nhanMoi = ['CHUA_THAY', 'NGHI_NGO', 'CAO'].includes(moi.nhanRuiRo) ? moi.nhanRuiRo : 'CHUA_THAY';
  const nhanRuiRo = nangNhan(nhanCu, nhanMoi);

  const ttCu = cu.trangThaiPhanLoai || 'khong_du_thong_tin';
  const ttMoi = moi.trangThaiPhanLoai || 'khong_du_thong_tin';
  let trangThaiPhanLoai;
  if (nhanMoi === 'CAO' && ttMoi === 'dang_ngo') {
    trangThaiPhanLoai = 'dang_ngo';
  } else if (nhanRuiRo === 'CAO' && (ttCu === 'dang_ngo' || ttMoi === 'dang_ngo')) {
    trangThaiPhanLoai = 'dang_ngo';
  } else if ((RANK_TRANG_THAI_THU_KY[ttMoi] || 0) >= (RANK_TRANG_THAI_THU_KY[ttCu] || 0)) {
    trangThaiPhanLoai = ttMoi;
  } else {
    trangThaiPhanLoai = ttCu;
  }

  const tinHieuTho = Array.from(new Set([
    ...(Array.isArray(cu.signals) ? cu.signals : []),
    ...(Array.isArray(moi.signals) ? moi.signals : []),
  ]));
  const coTinHieuThat = tinHieuTho.some((s) => s !== 'khong_nghe_ro');
  const signals = coTinHieuThat ? tinHieuTho.filter((s) => s !== 'khong_nghe_ro') : tinHieuTho;

  const cuCoCao = nhanCu === 'CAO' && Boolean(cu.hoKichBan);
  const moiCoCao = nhanMoi === 'CAO' && Boolean(moi.hoKichBan);
  let hoKichBan = null;
  if (cuCoCao && !moiCoCao) {
    hoKichBan = cu.hoKichBan;
  } else if (moi.hoKichBan && moi.hoKichBan !== 'yeu_cau_nhay_cam') {
    hoKichBan = moi.hoKichBan;
  } else if (cu.hoKichBan && cu.hoKichBan !== 'yeu_cau_nhay_cam') {
    hoKichBan = cu.hoKichBan;
  } else {
    hoKichBan = moi.hoKichBan || cu.hoKichBan || null;
  }

  const diemRuiRo = Math.max(Number(cu.diemRuiRo) || 0, Number(moi.diemRuiRo) || 0);
  const urgency = (RANK_KHAN_CAP_THU_KY[moi.urgency] || 0) >= (RANK_KHAN_CAP_THU_KY[cu.urgency] || 0)
    ? (moi.urgency || 'normal')
    : (cu.urgency || 'normal');
  const confidence = (RANK_DO_TIN_CAY_THU_KY[moi.confidence] || 0) >= (RANK_DO_TIN_CAY_THU_KY[cu.confidence] || 0)
    ? (moi.confidence || 'low')
    : (cu.confidence || 'low');

  const thucThe = {
    tenTuXung: moi.thucThe?.tenTuXung || cu.thucThe?.tenTuXung || null,
    donViTuXung: moi.thucThe?.donViTuXung || cu.thucThe?.donViTuXung || null,
    soTienDeCap: moi.thucThe?.soTienDeCap || cu.thucThe?.soTienDeCap || null,
    duongDanDeCap: moi.thucThe?.duongDanDeCap || cu.thucThe?.duongDanDeCap || null,
  };

  const giuThongTinCu =
    khongNgheRo
    || THU_TU_NHAN.indexOf(nhanMoi) < THU_TU_NHAN.indexOf(nhanCu)
    || (RANK_TRANG_THAI_THU_KY[ttMoi] || 0) < (RANK_TRANG_THAI_THU_KY[ttCu] || 0);

  return {
    nhanRuiRo,
    trangThaiPhanLoai,
    signals,
    hoKichBan,
    diemRuiRo,
    urgency,
    confidence,
    thucThe,
    callerClaim: (giuThongTinCu && cu.callerClaim) ? cu.callerClaim : (moi.callerClaim || cu.callerClaim || ''),
    purpose: (giuThongTinCu && cu.purpose) ? cu.purpose : (moi.purpose || cu.purpose || ''),
    summary: (giuThongTinCu && cu.summary) ? cu.summary : (moi.summary || cu.summary || ''),
    giaiThichChoBac: (giuThongTinCu && cu.giaiThichChoBac) ? cu.giaiThichChoBac : (moi.giaiThichChoBac || cu.giaiThichChoBac || ''),
    recommendedAction: (giuThongTinCu && cu.recommendedAction) ? cu.recommendedAction : (moi.recommendedAction || cu.recommendedAction || 'wait_caller'),
    nenCupMaySticky: Boolean(cu.nenCupMay || cu.coPilot?.nenCupMay),
  };
}

/**
 * Đánh giá từng lượt cho chế độ Speakerphone Co-Pilot (`loa_ngoai_tai_cho`).
 * Dùng chung `danhGiaLuotCuocGoi` → đi qua `pipeline.analyze()` / `decision-engine.js` duy nhất (§4.2).
 * Nếu truyền `trangThaiTruoc`, luôn gộp đơn điệu (không bao giờ hạ mức hay mất tín hiệu đã bắt).
 */
function danhGiaLuotCoPilot({
  toanBoLoiNguoiGoi = '',
  daHoiLamRo = false,
  soLuotHoiLaiKhongRo = 0,
  khongNgheRo = false,
  aiLoi = false,
  aiTomTat = null,
  soNguoiGoi = 'Số lạ',
  ketThucCuocGoi = false,
  trangThaiTruoc = null,
  lang = 'vi',
} = {}) {
  const kqGoc = danhGiaLuotCuocGoi({
    toanBoLoiNguoiGoi,
    daHoiLamRo,
    soLuotHoiLaiKhongRo,
    khongNgheRo,
    aiLoi,
    aiTomTat,
  });

  const kqHopNhat = trangThaiTruoc
    ? chonGiaTriCaoHon(trangThaiTruoc, kqGoc, Boolean(khongNgheRo || String(toanBoLoiNguoiGoi || '').trim().length < 3))
    : {
        ...kqGoc,
        nenCupMaySticky: false,
      };

  const nhanCuoi = kqHopNhat.nhanRuiRo;
  const trangThaiCuoi = kqHopNhat.trangThaiPhanLoai;
  const hoKichBanCuoi = kqHopNhat.hoKichBan;
  const signalsCuoi = kqHopNhat.signals;

  const nenCupMay = Boolean(
    kqHopNhat.nenCupMaySticky
    || nhanCuoi === 'CAO'
    || trangThaiCuoi === 'dang_ngo'
    || trangThaiCuoi === 'khan_cap'
  );

  const kichBanCupMayLichSu = layKichBanCupMayLichSu(hoKichBanCuoi, {
    nhanRuiRo: nhanCuoi,
    trangThaiPhanLoai: trangThaiCuoi,
    maTinHieu: signalsCuoi,
    lang,
  });

  let goiYNguoiNghe;
  const buocTiepTheo = [];

  if (nhanCuoi === 'CAO') {
    goiYNguoiNghe = lang === 'en'
      ? 'Pause immediately! This call shows high-risk scam patterns. Read the polite hang-up line below, end the call, and call family.'
      : 'Khoan làm theo! Cuộc gọi có dấu hiệu thường gặp trong các vụ lừa đảo. Bác đọc câu từ chối lịch sự bên dưới rồi tắt máy và gọi con cháu ngay.';
    buocTiepTheo.push('khong_doc_otp_khong_chuyen_tien', 'doc_cau_cup_may_lich_su', 'tat_may_va_bao_nguoi_than');
  } else if (trangThaiCuoi === 'khan_cap') {
    goiYNguoiNghe = lang === 'en'
      ? 'Stay calm and do not transfer money yet. Hang up politely and call your relative or the hospital directly on a saved number.'
      : 'Bác giữ bình tĩnh, khoan chuyển tiền ngay. Hãy đọc câu cúp máy bên dưới rồi tự gọi vào số cũ của người thân hoặc bệnh viện kiểm tra.';
    buocTiepTheo.push('giu_binh_tinh', 'doc_cau_cup_may_lich_su', 'goi_so_cu_cua_nguoi_than');
  } else if (nhanCuoi === 'NGHI_NGO' && (trangThaiCuoi === 'dang_ngo' || trangThaiCuoi === 'loi_he_thong')) {
    goiYNguoiNghe = lang === 'en'
      ? 'Do not share personal details, codes, or money on this call. Use the polite hang-up script to pause and ask family first.'
      : 'Bác khoan cung cấp thông tin riêng, mã xác thực hay tiền bạc. Hãy đọc câu hẹn kiểm tra lại để tắt máy và hỏi con cháu trước.';
    buocTiepTheo.push('khong_cung_cap_thong_tin_rieng', 'doc_cau_cup_may_lich_su', 'hoi_nguoi_than_truoc');
  } else if (khongNgheRo || trangThaiCuoi === 'khong_du_thong_tin') {
    goiYNguoiNghe = lang === 'en'
      ? 'Audio is unclear on speakerphone. Keep listening calmly or end the call and verify with family.'
      : 'Âm thanh loa ngoài chưa rõ. Bác không vội làm theo; nếu thấy thúc ép hoặc hỏi mã thì tắt máy hỏi người thân ngay.';
    buocTiepTheo.push('dat_dien_thoai_gan_hon_hoac_tat_may');
  } else {
    goiYNguoiNghe = lang === 'en'
      ? 'No clear risk signals found so far, though the caller identity cannot be verified by voice alone. Never share OTP codes or transfer money.'
      : 'Chưa thấy dấu hiệu rủi ro rõ ràng trong lời vừa nghe, nhưng chưa xác minh được danh tính thật. Bác vẫn không đọc mã OTP hay chuyển tiền qua điện thoại.';
    buocTiepTheo.push('tiep_tuc_nghe_binh_tinh', 'khong_doc_otp_khong_chuyen_tien');
  }

  const goiYSach = locLoiDapThuKy(goiYNguoiNghe);
  const tomTatChoGiaDinh = taoTomTatGiaDinh({
    cheDo: CHE_DO_LOA_NGOAI,
    soNguoiGoi,
    nhanRuiRo: nhanCuoi,
    trangThaiPhanLoai: trangThaiCuoi,
    hoKichBan: hoKichBanCuoi,
    callerClaim: kqHopNhat.callerClaim,
    signals: signalsCuoi,
    urgency: kqHopNhat.urgency,
    recommendedAction: kqHopNhat.recommendedAction,
  }, { lang });

  return {
    ...kqGoc,
    ...kqHopNhat,
    cheDo: CHE_DO_LOA_NGOAI,
    // Trong chế độ loa ngoài tại chỗ, không tự khóa phiên ngay trừ khi client yêu cầu kết thúc cuộc gọi
    ketThuc: Boolean(ketThucCuocGoi),
    ketThucKhuyenNghi: nenCupMay,
    loiDap: goiYSach,
    coPilot: {
      cheDo: CHE_DO_LOA_NGOAI,
      mucCanhBao: nhanCuoi,
      nenCupMay,
      goiYNguoiNghe: goiYSach,
      kichBanCupMayLichSu,
      buocTiepTheo,
      tomTatChoGiaDinh,
    },
  };
}

module.exports = {
  PHIEN_BAN_LUAT_THU_KY,
  nangNhan,
  CHE_DO_LOA_NGOAI,
  BO_QUY_TAC_AN_TOAN,
  BO_LUAT_TIN_HIEU,
  CONG_HUONG_THU_KY,
  KICH_BAN_CUP_MAY_LICH_SU,
  LOI_CHAO_MO_DAU,
  LOI_CHAO_LOA_NGOAI,
  LOI_CHUA_NGHE_RO_LAN_1,
  LOI_NHAN_DU_PHONG,
  LOI_TU_CHOI_THONG_TIN_RIENG,
  coPhuDinhCucBo,
  locLoiDapThuKy,
  trichThucTheCuocGoi,
  trichTinHieuThuKy,
  danhGiaLuotCuocGoi,
  layKichBanCupMayLichSu,
  taoTomTatGiaDinh,
  danhGiaLuotCoPilot,
};
