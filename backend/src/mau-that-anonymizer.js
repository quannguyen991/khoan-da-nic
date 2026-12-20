'use strict';
/**
 * ═════════ CHE MẪU PII CƠ BẢN & ĐÓNG GÓP MẪU THẬT OPT-IN (`eval/mau-that/cho-duyet/`) ═════════
 *
 * §4.6 · §6.9 · §6.10 · §11 · §12:
 * - Chạy thuần tất định theo quy tắc (không gọi AI, không gọi mạng, không đụng `vault-store.js`).
 * - Chỉ che các mẫu PII cơ bản nhận diện được theo mẫu (SĐT, STK/số thẻ, CCCD/CMND, liên kết,
 *   email, OTP/PIN theo từ khóa, token, địa chỉ phổ biến và tên có nhãn/họ Việt phổ biến)
 *   TRƯỚC KHI ghi ứng viên vào `eval/mau-that/cho-duyet/`.
 * - ⚠️ §11: Không khẳng định loại bỏ được 100% mọi dạng PII lạ/không chuẩn (`daCheMauCoBan: true`);
 *   mọi mẫu đóng góp đều ở trạng thái `cho_duyet` chờ người duyệt kiểm tra trước khi dùng.
 * - CHỈ lưu khi người dùng đồng ý tường minh (`userConsent === true`). Mặc định TẮT (§12).
 * - Không bao giờ ghi đè `eval/mau-that/README.md` và không tự gắn `nguon: "that"`.
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PLACEHOLDERS = Object.freeze({
  SDT: '[SDT]',
  STK: '[STK]',
  CCCD: '[CCCD]',
  LINK: '[LINK]',
  TEN: '[TEN]',
  OTP: '[OTP]',
  TOKEN: '[TOKEN]',
  EMAIL: '[EMAIL]',
  DIA_CHI: '[DIA_CHI]',
});

const FEEDBACK_TYPES = Object.freeze(['toi_on', 'bao_nham', 'dong_gop_mau']);
const CANONICAL_LABELS = Object.freeze(['CAO', 'NGHI_NGO', 'CHUA_THAY']);
const LANGUAGES = Object.freeze(['vi', 'en', 'mixed']);

const MAX_TEXT_LENGTH = 5000;
const MIN_RAW_TEXT_LENGTH = 8;
const MIN_SCRUBBED_TEXT_LENGTH = 6;
const MAX_NOTE_LENGTH = 240;
const MAX_MONTHLY_FILE_BYTES = 2 * 1024 * 1024;
const MAX_MONTHLY_ENTRIES = 500;
const MAX_TOTAL_PENDING_BYTES = 20 * 1024 * 1024;
const MAX_PENDING_MONTH_FILES = 12;
const MIN_RECEIVED_DATE_MS = Date.UTC(2020, 0, 1);
const DAY_MS = 24 * 60 * 60 * 1000;

const ERROR_CODES = Object.freeze({
  INVALID_PAYLOAD: 'INVALID_PAYLOAD',
  USER_CONSENT_REQUIRED: 'USER_CONSENT_REQUIRED',
  TEXT_TOO_SHORT: 'TEXT_TOO_SHORT',
  TEXT_TOO_LONG: 'TEXT_TOO_LONG',
  NOTE_TOO_LONG: 'NOTE_TOO_LONG',
  INVALID_NOTE: 'INVALID_NOTE',
  INVALID_FEEDBACK_TYPE: 'INVALID_FEEDBACK_TYPE',
  SCRUBBED_TEXT_TOO_SHORT: 'SCRUBBED_TEXT_TOO_SHORT',
  INVALID_PENDING_DIR: 'INVALID_PENDING_DIR',
  MONTHLY_QUOTA_EXCEEDED: 'MONTHLY_QUOTA_EXCEEDED',
  KHONG_LUU_DUOC_MAU: 'KHONG_LUU_DUOC_MAU',
});

/**
 * Tìm thư mục chờ duyệt mặc định khi chạy trực tiếp từ `backend/src/` (`../..`)
 * lẫn khi được bundle vào `dist/server.cjs` (`..`).
 */
function resolveDefaultPendingDir() {
  const roots = [
    path.join(__dirname, '..', '..'),
    path.join(__dirname, '..'),
    __dirname,
    process.cwd(),
  ];

  if (typeof fs.existsSync === 'function') {
    for (const root of roots) {
      const pendingDir = path.join(root, 'eval', 'mau-that', 'cho-duyet');
      if (fs.existsSync(pendingDir)) {
        return pendingDir;
      }
    }
    for (const root of roots) {
      const mauThatDir = path.join(root, 'eval', 'mau-that');
      if (fs.existsSync(mauThatDir)) {
        return path.join(mauThatDir, 'cho-duyet');
      }
    }
  }

  return path.basename(__dirname) === 'dist'
    ? path.join(__dirname, '..', 'eval', 'mau-that', 'cho-duyet')
    : path.join(__dirname, '..', '..', 'eval', 'mau-that', 'cho-duyet');
}

const DEFAULT_PENDING_DIR = resolveDefaultPendingDir();

// Đuôi tên miền phổ biến để nhận diện URL trần mà không ăn nhầm tên tệp (.apk, .js) hay viết tắt (TP.HCM).
const WEB_TLDS = new Set([
  'vn', 'com', 'net', 'org', 'gov', 'edu', 'info', 'biz', 'io', 'app', 'dev',
  'top', 'xyz', 'icu', 'cc', 'buzz', 'rest', 'cyou', 'click', 'link', 'shop',
  'online', 'site', 'website', 'space', 'fun', 'live', 'work', 'monster',
  'quest', 'sbs', 'cfd', 'bond', 'tk', 'ml', 'ga', 'cf', 'gq', 'su', 'ru',
  'uk', 'au', 'sg', 'my', 'cn', 'hk', 'jp', 'kr', 'nz', 'asia', 'pro',
  'store', 'tech', 'cloud', 'page', 'help', 'life', 'world', 'vip', 'loan',
  'xxx', 'id', 'ly', 'me', 'co', 'in', 'us', 'tv', 'gg', 'be', 'gl', 'at', 'so', 'to',
]);

const HO_VIET = [
  'Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng',
  'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý', 'Đinh', 'Trương', 'Mai', 'Lương',
  'Cao', 'Tạ', 'Đoàn', 'Vương', 'Trịnh', 'Đào', 'Tôn', 'Hà', 'Chu', 'Khuất',
  'Quách', 'Nông', 'Triệu', 'Lâm', 'Tăng', 'Thái', 'Châu', 'Diệp', 'La', 'Từ',
  'Tiêu', 'Mạc', 'Bạch', 'Khổng', 'Đồng',
].join('|');

// Họ Việt không dấu đủ dài/đặc trưng để bắt 2-4 từ mà ít trùng danh từ thường.
const HO_VIET_KHONG_DAU_DAI = [
  'Nguyen', 'Tran', 'Pham', 'Hoang', 'Huynh', 'Phan', 'Dang', 'Duong',
  'Dinh', 'Truong', 'Luong', 'Doan', 'Vuong', 'Trinh', 'Khuat', 'Quach',
  'Trieu', 'Thai', 'Diep', 'Khong',
].join('|');

// Họ Việt không dấu ngắn: chỉ bắt khi đủ 3-4 từ viết hoa kiểu "Le Van Tam".
const HO_VIET_KHONG_DAU_NGAN = [
  'Le', 'Vu', 'Vo', 'Bui', 'Do', 'Ho', 'Ngo', 'Ly', 'Mai', 'Cao', 'Ta',
  'Dao', 'Ton', 'Ha', 'Chu', 'Nong', 'Lam', 'Tang', 'Chau', 'La', 'Tu',
  'Tieu', 'Mac', 'Bach', 'Dong',
].join('|');

const RE_DIA_DANH_TRUOC = /(?<![\p{L}])(?:phường|phuong|xã|xa|quận|quan|huyện|huyen|thị\s*xã|thi\s*xa|thị\s*trấn|thi\s*tran|tỉnh|tinh|thành\s*phố|thanh\s*pho|tp\.?|đường|duong|phố|pho|ngõ|ngo|hẻm|hem|trường|truong|bệnh\s*viện|benh\s*vien|chợ|cho|cầu|cau|công\s*viên|cong\s*vien|đại\s*lộ|dai\s*lo|khu\s*đô\s*thị|khu\s*do\s*thi|sân\s*bay|san\s*bay)\s*$/iu;

const CUM_KHONG_PHAI_TEN = new Set([
  'Việt Nam', 'Viet Nam', 'Công An', 'Cong An', 'Bộ Công', 'Bo Cong',
  'Cảnh Sát', 'Canh Sat', 'Ngân Hàng', 'Ngan Hang', 'Dịch Vụ', 'Dich Vu',
  'Bảo Hiểm', 'Bao Hiem', 'Hồ Chí Minh', 'Ho Chi Minh', 'Hà Nội', 'Ha Noi',
  'Đà Nẵng', 'Da Nang', 'Cần Thơ', 'Can Tho', 'Hải Phòng', 'Hai Phong',
  'Hàn Quốc', 'Han Quoc', 'Nhật Bản', 'Nhat Ban', 'Đài Loan', 'Dai Loan',
  'Trung Quốc', 'Trung Quoc', 'Châu Âu', 'Chau Au',
  'Bạch Mai', 'Bach Mai', 'Đại Học', 'Dai Hoc', 'Gia Lâm', 'Gia Lam',
  'Cầu Giấy', 'Cau Giay', 'An Khang', 'Hưu Trí', 'Huu Tri',
  'Phúc Lợi', 'Phuc Loi', 'Công Ty', 'Cong Ty', 'Doanh Nghiệp', 'Doanh Nghiep',
  'Nhà Nước', 'Nha Nuoc', 'Chính Phủ', 'Chinh Phu',
  'Thuế Nhà', 'Thue Nha', 'Điện Lực', 'Dien Luc', 'Bưu Điện', 'Buu Dien',
  'Hải Quan', 'Hai Quan', 'Tài Khoản', 'Tai Khoan',
  'Mạng Xã', 'Mang Xa', 'Xã Hội', 'Xa Hoi', 'Thẻ Tín', 'The Tin',
  'Tín Dụng', 'Tin Dung', 'Lao Động', 'Lao Dong',
  'Trần Hưng Đạo', 'Tran Hung Dao', 'Lê Lợi', 'Le Loi', 'Nguyễn Trãi', 'Nguyen Trai',
  'Bà Rịa', 'Ba Ria', 'Ba Đình', 'Ba Dinh', 'Ba Vì', 'Ba Vi',
  'Ông Bà', 'Ong Ba', 'Anh Chị', 'Anh Chi', 'Anh Em', 'Chị Em', 'Chi Em',
  'Cô Giáo', 'Co Giao', 'Bác Sĩ', 'Bac Si', 'Chi Cục', 'Chi Cuc',
  'Chi Nhánh', 'Chi Nhanh', 'Cơ Quan', 'Co Quan', 'Cơ Sở', 'Co So',
  'Anh Quốc', 'Anh Quoc', 'Anh Ngữ', 'Anh Ngu',
]);

const TOKEN_KHONG_PHAI_TEN_DON = new Set([
  'Zalo', 'Facebook', 'Messenger', 'Telegram', 'TikTok', 'Shopee', 'Lazada',
  'VNeID', 'VssID', 'EVN', 'EVNSPC', 'Vietcombank', 'Techcombank', 'BIDV',
  'Agribank', 'MBBank', 'VPBank', 'ACB', 'Sacombank', 'TPBank', 'MoMo',
  'ZaloPay', 'VNPay', 'Vietnam', 'Việt', 'Viet', 'Nam', 'Bắc', 'Bac', 'Trung', 'Tây', 'Tay', 'Đông', 'Dong',
  'OTP', 'PIN', 'CVV', 'CVC', 'CCCD', 'CMND', 'STK', 'ATM', 'SMS', 'SIM',
  'QR', 'NFC', 'APK', 'AI', 'IT', 'VIP', 'COD', 'BEC', 'HR', 'CEO', 'VTV',
  'BHXH', 'BHYT', 'CSGT', 'TNCN', 'GTGT', 'XKLĐ', 'CTV', 'TMĐT',
  'Google', 'Apple', 'Microsoft', 'AnyDesk', 'TeamViewer', 'UltraViewer',
  'RustDesk', 'Tinder', 'Bumble', 'YouTube', 'Instagram', 'Threads', 'LinkedIn',
  'Alibaba', 'Amazon', 'Binance', 'Bitcoin', 'USDT', 'USD', 'VND',
  'Công', 'Cong', 'Bộ', 'Bo', 'Cục', 'Cuc', 'Sở', 'So', 'Phòng', 'Phong',
  'Viện', 'Vien', 'Trường', 'Truong', 'Bệnh', 'Benh', 'Quỹ', 'Quy',
  'Phường', 'Phuong', 'Quận', 'Quan', 'Tỉnh', 'Tinh', 'Huyện', 'Huyen',
]);

// Từ đứng ngay sau Ông/Bà/Anh/Chị/Cô/Chú/Bác... nhưng là cụm danh từ chung/địa danh, không phải tên người.
const TU_SAU_DANH_XUNG_KHONG_PHAI_TEN = new Set([
  'Cục', 'Cuc', 'Nhánh', 'Nhanh', 'Đình', 'Dinh', 'Rịa', 'Ria', 'Vì', 'Vi',
  'Quốc', 'Quoc', 'Ngữ', 'Ngu', 'Quan', 'Sở', 'So', 'Phí', 'Phi', 'Tiết', 'Tiet',
  'Tháng', 'Thang', 'Giáo', 'Giao', 'Sĩ', 'Si', 'Gái', 'Gai', 'Trai',
  'Em', 'Cháu', 'Chau', 'Bà', 'Ba', 'Ông', 'Ong', 'Con', 'Sơ',
  'Mươi', 'Muoi', 'Trăm', 'Tram', 'Nghìn', 'Nghin', 'Ngàn', 'Ngan',
  'Triệu', 'Trieu', 'Tỷ', 'Ty', 'Giờ', 'Gio', 'Ngày', 'Ngay', 'Lần',
  'Chủ', 'Chu', 'Khoản', 'Khoan', 'Hàng', 'Hang', 'Phòng', 'Phong', 'Công', 'Cong',
  'Tài', 'Tai', 'Phiếu', 'Phieu', 'Hội', 'Hoi', 'Nà', 'Na', 'Chúa', 'Chua',
  'Bộ', 'Bo', 'Ban', 'Bản', 'Hội', 'Thể', 'The',
]);

const TIEN_TE_SAU = '(?!\\s*(?:đ|đồng|dong|vnd|vnđ|k|tr|triệu|trieu|tỷ|ty|usd)(?![\\p{L}]))';

const RE_JWT = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}(?:\.[A-Za-z0-9_-]{4,})?\b/g;
const RE_BEARER_TOKEN = /(\bBearer\s+)[A-Za-z0-9._~+/-]{12,}=*/gi;
const RE_KEYED_TOKEN = /(\b(?:access_token|refresh_token|id_token|auth_token|session_token|api_key|apikey|secret_key|bearer_token|token)\s*[=:]\s*)([A-Za-z0-9._~+/-]{8,}=*)/gi;
const RE_KNOWN_KEY = /\b(?:sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9_]{16,}|AIza[0-9A-Za-z_-]{20,}|xox[baprs]-[A-Za-z0-9-]{12,})\b/g;

const RE_URL_SCHEME = /\b(?:https?|hxxps?|ftp):\/\/[^\s<>"'`)\]]+/gi;
const RE_URL_WWW = /\bwww\.[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s<>"'`)\]]*)?/gi;
const RE_URL_IP = /\b\d{1,3}(?:\.\d{1,3}){3}(?::\d{2,5})?\/[^\s<>"'`)\]]*/g;
const RE_URL_BARE = /(?:^|(?<=[\s(\["'<:]))((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.|\[\.\]|\(\.\)))+[a-z]{2,16}(?:\/[^\s<>"'`)\]]*)?)/gi;

const RE_EMAIL = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

const RE_CCCD_LABELED = /(?<![\p{L}])((?:cccd|cmnd|căn\s*cước(?:\s*công\s*dân)?|can\s*cuoc(?:\s*cong\s*dan)?|chứng\s*minh(?:\s*nhân\s*dân)?|chung\s*minh(?:\s*nhan\s*dan)?|citizen\s*id|national\s*id)(?![\p{L}])(?:\s+(?:số|so)(?![\p{L}]))?\s*[:=\-]?\s*)(?:(?:\d[\s.-]?){11}\d|(?:\d[\s.-]?){8}\d)(?![\d\p{L}])/giu;
const RE_CCCD_12 = new RegExp(`(?<![\\d.])0\\d{2}[\\s.-]?\\d{3}[\\s.-]?\\d{3}[\\s.-]?\\d{3}(?![\\d\\p{L}])${TIEN_TE_SAU}`, 'giu');

const RE_SDT_VN_LABELED = /(?<![\p{L}])((?:sđt|sdt|số\s*điện\s*thoại|so\s*dien\s*thoai|điện\s*thoại|dien\s*thoai|hotline|gọi\s*số|goi\s*so|liên\s*hệ(?:\s*(?:số|so))?|lien\s*he(?:\s*(?:số|so))?|theo\s*(?:số|so)|zalo(?:\s*(?:số|so))?|phone|tel)(?![\p{L}])\s*[:=\-]?\s*)((?:\+?\d[\s.-]?){8,13}\d)(?![\d\p{L}])/giu;
const RE_SDT_VN = new RegExp(`(?<![\\d*])(?:\\(\\+?84\\)|(?:\\+|00)?84|0)(?:[\\s.-]?(?:3|5|7|8|9)(?:[\\s.-]?\\d){7,8}|[\\s.-]?2\\d(?:[\\s.-]?\\d){8})(?![\\d\\p{L}])${TIEN_TE_SAU}`, 'giu');
const RE_SDT_INTL = new RegExp(`(?<![\\w.])(?:\\+|00)(?!84\\b)\\d{1,3}[\\s.-]?(?:\\(\\d{1,4}\\)[\\s.-]?)?\\d(?:[\\s.-]?\\d){6,12}(?![\\d\\p{L}])${TIEN_TE_SAU}`, 'giu');

// OTP / PIN / passcode 4-8 chữ số theo từ khóa (có dấu & không dấu), tránh ăn nhầm số tiền hoặc dung lượng pin (5000mAh / 100%).
const OTP_KEYWORDS = [
  '(?:mã|ma)\\s*otp',
  'smart\\s*-?\\s*otp',
  'e\\s*-?\\s*otp',
  'otp',
  '(?:mã|ma)\\s*xác\\s*(?:thực|nhận|minh)',
  '(?:mã|ma)\\s*xac\\s*(?:thuc|nhan|minh)',
  '(?:mã|ma)\\s*bảo\\s*mật',
  '(?:mã|ma)\\s*bao\\s*mat',
  '(?:mã|ma)\\s*kích\\s*hoạt',
  '(?:mã|ma)\\s*kich\\s*hoat',
  '(?:mã|ma)\\s*pin',
  'pin\\s*code',
  'pin\\s*(?:thẻ|the|atm|ngân\\s*hàng|ngan\\s*hang)',
  '(?:nhập|nhap|đọc|doc|gửi|gui)\\s+pin',
  'pin',
  '(?:mật\\s*khẩu|mat\\s*khau)\\s*(?:một|1)\\s*(?:lần|lan)',
  'passcode',
  '(?:verification|security|auth)\\s*code',
  '(?:2fa|mfa)(?:\\s*code)?',
].join('|');

const OTP_BRIDGE_WORDS = '(?:gồm|gom|có|co|của|cua|vừa|vua|gửi|gui|nhận|nhan|qua|trên|tren|trong|ngân\\s*hàng|ngan\\s*hang|quý\\s*khách|quy\\s*khach|bạn|ban|anh|chị|chi|bác|bac|em|thẻ|the|tin\\s*nhắn|tin\\s*nhan|sms|app|về|ve|vào|vao|để|de|xác\\s*nhận|xac\\s*nhan|thực|thuc|mới|moi|được|duoc|là|la|is)';
const RE_OTP_AFTER = new RegExp(
  `(?<![\\p{L}])((?:${OTP_KEYWORDS})(?![\\p{L}])(?:\\s+(?:gồm|gom)?\\s*\\d+\\s+(?:chữ\\s+|chu\\s+)?(?:số|so))?(?:\\s+${OTP_BRIDGE_WORDS}){0,6}\\s*[:=\\-]?\\s*)(?:\\d{4,8}|\\d{3}\\s\\d{3})(?![\\d\\p{L}%])${TIEN_TE_SAU}`,
  'giu',
);
const RE_OTP_BEFORE = /(?<![\d.])\d{4,8}(?=\s+(?:(?:là|la|is)\s+)?(?:(?:mã|ma)\s*(?:otp|pin|xác\s*(?:thực|nhận|minh)|xac\s*(?:thuc|nhan|minh)|bảo\s*mật|bao\s*mat)|otp|pin\s*code|verification\s*code)(?![\p{L}]))/giu;

const RE_STK_LABELED = new RegExp(
  `(?<![\\p{L}])((?:stk|số\\s*tài\\s*khoản|so\\s*tai\\s*khoan|số\\s*tk|so\\s*tk|tk\\s*ngân\\s*hàng|tk\\s*ngan\\s*hang|tài\\s*khoản(?:\\s*(?:số|so))?|tai\\s*khoan(?:\\s*(?:so|số))?|số\\s*thẻ|so\\s*the|card\\s*(?:number|no\\.?)|account\\s*(?:number|no\\.?)|acct)(?![\\p{L}])\\s*[:=\\-]?\\s*)(?:\\d[\\s-]?){6,19}\\d(?![\\d\\p{L}])${TIEN_TE_SAU}`,
  'giu',
);
const RE_STK_GROUPED = new RegExp(`(?<![\\d.])(?:\\d{2,6}[\\s-]+){1,5}\\d{1,6}(?![\\d\\p{L}])${TIEN_TE_SAU}`, 'giu');
const RE_STK_PLAIN = new RegExp(`(?<![\\d.])\\d{9,19}(?![\\d\\p{L}])${TIEN_TE_SAU}`, 'giu');

// Địa chỉ Việt Nam (có dấu & không dấu) -> [DIA_CHI]
const DIA_CHI_LABELS = [
  'địa\\s*chỉ(?:\\s*(?:nhà(?:\\s*riêng)?|liên\\s*hệ|thường\\s*trú|tạm\\s*trú|nhận\\s*hàng|giao\\s*hàng|cư\\s*trú))?',
  'dia\\s*chi(?:\\s*(?:nha(?:\\s*rieng)?|lien\\s*he|thuong\\s*tru|tam\\s*tru|nhan\\s*hang|giao\\s*hang|cu\\s*tru))?',
  'nơi\\s*(?:cư\\s*trú|thường\\s*trú|tạm\\s*trú|sinh\\s*sống)',
  'noi\\s*(?:cu\\s*tru|thuong\\s*tru|tam\\s*tru|sinh\\s*song)',
  'thường\\s*trú|thuong\\s*tru|address',
].join('|');

const RE_DIA_CHI_LABELED = new RegExp(
  `(?<![\\p{L}])((?:${DIA_CHI_LABELS})(?![\\p{L}])\\s*(?:[:=\\-]|(?:tại|tai)(?![\\p{L}]))\\s*)([^\\n;!?]{4,140})`,
  'giu',
);
const RE_DIA_CHI_NGAT_SAU = /,\s*(?:[^,\n]{0,20}\[(?:SDT|STK|CCCD|EMAIL|LINK|OTP|TOKEN|TEN|DIA_CHI)\]|(?:bearer|token|sđt|sdt|số\s*điện\s*thoại|so\s*dien\s*thoai|điện\s*thoại|dien\s*thoai|zalo|stk|số\s*tài\s*khoản|so\s*tai\s*khoan|cccd|cmnd|email|otp|họ\s*(?:và\s*)?tên|ho\s*(?:va\s*)?ten)(?![\p{L}]))/iu;

function kw(word) {
  let out = '';
  for (const ch of word) {
    const lo = ch.toLowerCase();
    const up = ch.toUpperCase();
    out += lo === up ? ch : `[${lo}${up}]`;
  }
  return out;
}

const ADMIN_DUOI_CO_TEN = [
  `${kw('đường')}|${kw('duong')}`,
  `${kw('phố')}|${kw('pho')}`,
  `${kw('ngõ')}|${kw('ngo')}`,
  `${kw('ngách')}|${kw('ngach')}`,
  `${kw('hẻm')}|${kw('hem')}`,
  `${kw('tổ')}|${kw('to')}`,
  `${kw('khu')}\\s*${kw('phố')}|${kw('khu')}\\s*${kw('pho')}`,
  `${kw('ấp')}|${kw('ap')}`,
  `${kw('thôn')}|${kw('thon')}`,
  `${kw('phường')}|${kw('phuong')}`,
  `${kw('xã')}|${kw('xa')}`,
  `${kw('thị')}\\s*${kw('trấn')}|${kw('thi')}\\s*${kw('tran')}`,
  `${kw('quận')}|${kw('quan')}`,
  `${kw('huyện')}|${kw('huyen')}`,
  `${kw('thị')}\\s*${kw('xã')}|${kw('thi')}\\s*${kw('xa')}`,
  `${kw('thành')}\\s*${kw('phố')}|${kw('thanh')}\\s*${kw('pho')}`,
  `${kw('tỉnh')}|${kw('tinh')}`,
  `${kw('tp')}\\.?|${kw('p')}\\.|${kw('q')}\\.|${kw('tx')}\\.|${kw('h')}\\.`,
].join('|');

const TIEN_TO_TP = `(?:(?:${kw('thành')}\\s*${kw('phố')}|${kw('thanh')}\\s*${kw('pho')}|${kw('tp')}\\.?)\\s*)?`;
const THANH_PHO_TRUC_TIEP = `${TIEN_TO_TP}(?:${kw('hà')}\\s*${kw('nội')}|${kw('ha')}\\s*${kw('noi')}|${kw('hồ')}\\s*${kw('chí')}\\s*${kw('minh')}|${kw('ho')}\\s*${kw('chi')}\\s*${kw('minh')}|${kw('hcm')}|${kw('đà')}\\s*${kw('nẵng')}|${kw('da')}\\s*${kw('nang')}|${kw('cần')}\\s*${kw('thơ')}|${kw('can')}\\s*${kw('tho')}|${kw('hải')}\\s*${kw('phòng')}|${kw('hai')}\\s*${kw('phong')})`;
const UNIT_VALUE_KET = '(?:(?:[Ss]ố|[Ss]o)\\s+\\d{1,3}[A-Za-z]?|\\d{1,3}[A-Za-z]?|\\p{Lu}[\\p{Ll}\\p{L}0-9.-]{0,18}(?:\\s+[\\p{Lu}\\d][\\p{Ll}\\p{L}0-9.-]{0,18}){0,4})';
const RE_ADMIN_SEGMENT = new RegExp(`^\\s*,\\s*(?:${THANH_PHO_TRUC_TIEP}(?![\\p{L}])|(?:${ADMIN_DUOI_CO_TEN})\\s*${UNIT_VALUE_KET})`, 'u');

const K_SO_NHA = `(?:${kw('số')}\\s*${kw('nhà')}|${kw('so')}\\s*${kw('nha')})`;
const K_DUONG = `(?:${kw('đường')}|${kw('duong')}|${kw('phố')}|${kw('pho')})`;
const K_NGO = `(?:${kw('ngõ')}|${kw('ngo')}|${kw('ngách')}|${kw('ngach')}|${kw('hẻm')}|${kw('hem')}|${kw('kiệt')}|${kw('kiet')})`;
const K_PHUONG_QUAN_LOOKAHEAD = `(?:${THANH_PHO_TRUC_TIEP}(?![\\p{L}])|(?:${ADMIN_DUOI_CO_TEN})\\s*(?:\\d|\\p{Lu}))`;
const KHONG_PHAI_TEN_DUONG_SAU_SO = `(?!${kw('tháng')}|${kw('thang')}|${kw('năm')}|${kw('nam')}|${kw('triệu')}|${kw('trieu')}|${kw('nghìn')}|${kw('nghin')}|${kw('ngàn')}|${kw('ngan')}|${kw('tỷ')}|${kw('ty')})`;
const SO_NHA_PHOBIEN = '\\d{1,4}[A-Za-z]?(?:\\/\\d{1,4}[A-Za-z]?)*';
const TEN_DUONG_HOA = `${KHONG_PHAI_TEN_DUONG_SAU_SO}\\p{Lu}[\\p{Ll}\\p{L}0-9.-]{0,18}(?:\\s+\\p{Lu}[\\p{Ll}\\p{L}0-9.-]{0,18}){0,4}`;

const RE_DIA_CHI_SO_NHA = new RegExp(
  `(?<![\\p{L}\\d.])(?:${K_SO_NHA}\\s+\\d{1,4}[A-Za-z0-9/-]*(?:\\s+${K_NGO}\\s+\\d{1,4}[A-Za-z0-9/-]*)?(?:\\s+${K_DUONG}\\s+[\\p{L}\\d][^\\n,.;:!?]{1,36})?|${SO_NHA_PHOBIEN}\\s+(?:${K_DUONG}|${K_NGO})\\s+[\\p{L}\\d][^\\n,.;:!?]{1,36}|${SO_NHA_PHOBIEN}\\s+${TEN_DUONG_HOA}(?=\\s*,\\s*${K_PHUONG_QUAN_LOOKAHEAD})|${K_NGO}\\s+\\d{1,4}[A-Za-z0-9/-]*(?:\\s+${K_DUONG}\\s+[\\p{L}\\d][^\\n,.;:!?]{1,32})?)`,
  'gu',
);

const CU_TRU_CHU_NGU = `(?:(?:${kw('nhà')}\\s+${kw('tôi')}|${kw('nha')}\\s+${kw('toi')}|${kw('nhà')}\\s+${kw('mình')}|${kw('nha')}\\s+${kw('minh')}|${kw('tôi')}|${kw('toi')}|${kw('em')}|${kw('anh')}|${kw('chị')}|${kw('chi')}|${kw('bác')}|${kw('bac')}|${kw('mình')}|${kw('minh')}|${kw('nhà')}|${kw('nha')})\\s+)?`;
const CU_TRU_DONG_TU = `(?:(?:${kw('đang')}|${kw('dang')})\\s+)?(?:${kw('cư')}\\s*${kw('trú')}\\s*${kw('tại')}|${kw('cu')}\\s*${kw('tru')}\\s*${kw('tai')}|${kw('trú')}\\s*${kw('tại')}|${kw('tru')}\\s*${kw('tai')}|${kw('sinh')}\\s*${kw('sống')}\\s*${kw('tại')}|${kw('sinh')}\\s*${kw('song')}\\s*${kw('tai')}|${kw('ở')}\\s*${kw('tại')}|${kw('o')}\\s*${kw('tai')}|${kw('ở')}|${kw('o')}|${kw('tại')}|${kw('tai')})`;
const TINH_THANH_HOA = `(?:${THANH_PHO_TRUC_TIEP}(?![\\p{L}])|(?:${ADMIN_DUOI_CO_TEN})\\s*${UNIT_VALUE_KET}|\\p{Lu}[\\p{Ll}\\p{L}-]{1,15}(?:\\s+\\p{Lu}[\\p{Ll}\\p{L}-]{1,15}){0,3}(?![\\p{L}]))`;

const RE_DIA_CHI_CU_TRU = new RegExp(
  `(?<![\\p{L}])(${CU_TRU_CHU_NGU}${CU_TRU_DONG_TU}\\s+)(${SO_NHA_PHOBIEN}\\s+${TEN_DUONG_HOA}\\s*,\\s*${TINH_THANH_HOA})`,
  'gu',
);

const RE_DIA_CHI_HANH_CHINH = new RegExp(
  `(?<![\\p{L}])(?:(?:(?:${kw('đường')}|${kw('duong')}|${kw('phố')}|${kw('pho')})\\s+[\\p{Lu}\\d][^\\n,.;:!?]{1,30}|(?:${kw('tổ')}|${kw('to')}|${kw('khu')}\\s*${kw('phố')}|${kw('khu')}\\s*${kw('pho')}|${kw('ấp')}|${kw('ap')}|${kw('thôn')}|${kw('thon')})\\s+[\\p{L}\\d][^\\n,.;:!?]{0,25})\\s*,\\s*(?:${kw('phường')}|${kw('phuong')}|[Pp]\\.\\s*|${kw('xã')}|${kw('xa')}|${kw('thị')}\\s*${kw('trấn')}|${kw('thi')}\\s*${kw('tran')}|${kw('quận')}|${kw('quan')}|[Qq]\\.\\s*)\\s*${UNIT_VALUE_KET}|(?:${kw('phường')}|${kw('phuong')}|[Pp]\\.\\s*|${kw('xã')}|${kw('xa')}|${kw('thị')}\\s*${kw('trấn')}|${kw('thi')}\\s*${kw('tran')})\\s+(?:(?:${kw('số')}|${kw('so')})\\s+)?(?:\\d{1,2}|[\\p{L}0-9-]{2,20}(?:\\s+[\\p{L}0-9-]{1,15}){0,3})\\s*,\\s*(?:${THANH_PHO_TRUC_TIEP}(?![\\p{L}])|(?:${kw('quận')}|${kw('quan')}|[Qq]\\.\\s*|${kw('huyện')}|${kw('huyen')}|[Hh]\\.\\s*|${kw('thị')}\\s*${kw('xã')}|${kw('thi')}\\s*${kw('xa')}|${kw('tx')}\\.\\s*|${kw('thành')}\\s*${kw('phố')}|${kw('thanh')}\\s*${kw('pho')}|${kw('tp')}\\.?\\s*|${kw('tỉnh')}|${kw('tinh')})\\s*${UNIT_VALUE_KET})|(?:${kw('quận')}|${kw('quan')}|[Qq]\\.\\s*|${kw('huyện')}|${kw('huyen')}|${kw('thị')}\\s*${kw('xã')}|${kw('thi')}\\s*${kw('xa')})\\s+(?:\\d{1,2}|\\p{Lu}[\\p{Ll}\\p{L}0-9-]{1,18}(?:\\s+[\\p{Lu}\\d][\\p{Ll}\\p{L}0-9-]{0,18}){0,3})\\s*,\\s*(?:${THANH_PHO_TRUC_TIEP}(?![\\p{L}])|(?:${kw('thành')}\\s*${kw('phố')}|${kw('thanh')}\\s*${kw('pho')}|${kw('tp')}\\.?|${kw('tỉnh')}|${kw('tinh')})\\s*${UNIT_VALUE_KET}))`,
  'gu',
);

// Tên cá nhân (có dấu & không dấu) -> [TEN]
const RE_TEN_LABELED = /(?<![\p{L}])((?:họ\s*(?:và\s*)?tên|ho\s*(?:va\s*)?ten|tên\s*(?:thật|khách\s*hàng|người\s*(?:gửi|nhận)|chủ\s*tài\s*khoản|đầy\s*đủ)|ten\s*(?:that|khach\s*hang|nguoi\s*(?:gui|nhan)|chu\s*tai\s*khoan|day\s*du)|(?:người|nguoi)\s*(?:gửi|gui|nhận|nhan)|chủ\s*tài\s*khoản|chu\s*tai\s*khoan|full\s*name|sender\s*name|recipient\s*name)(?![\p{L}])\s*[:=\-]\s*)((?:[^\n,;()\[\].]|\.(?!\s|$)){2,45})/giu;
const RE_HO_TEN_VI = new RegExp(`(?<![\\p{L}])(?:${HO_VIET})(?:\\s+\\p{Lu}[\\p{Ll}\\p{L}]{0,12}){1,3}(?![\\p{L}])`, 'gu');
const RE_HO_TEN_VI_KHONG_DAU_DAI = new RegExp(`(?<![\\p{L}])(?:${HO_VIET_KHONG_DAU_DAI})(?:\\s+[A-Z][a-z]{1,12}){1,3}(?![\\p{L}])`, 'gu');
const RE_HO_TEN_VI_KHONG_DAU_NGAN = new RegExp(`(?<![\\p{L}])(?:${HO_VIET_KHONG_DAU_NGAN})(?:\\s+[A-Z][a-z]{1,12}){2,3}(?![\\p{L}])`, 'gu');
const RE_TEN_CO_DANH_XUNG = /(?<![\p{L}])([ÔôOo]ng|[Bb][àa]|[Cc][ôo]|[Cc]h[úu]|[Bb][áa]c|[Aa]nh|[Cc]h[ịi]|[Ee]m|[Cc]h[áa]u|[Bb][ée]|[Tt]hầy|c[ôo]\s*gi[áa]o|[Bb]ác\s*sĩ|[Bb]ạn|[Ss]ếp|Mr\.?|Mrs\.?|Ms\.?|Dr\.?)\s+(\p{Lu}\.(?:\s*\p{Lu}\.)*|[A-Z]{2,4}(?![\p{L}])|\p{Lu}\p{Ll}{1,12}(?:\s+\p{Lu}\p{Ll}{1,12}){0,2})/gu;
const RE_TEN_TU_XUNG = /(?<![\p{L}])((?:nick(?:\s+facebook|\s+zalo)?\s+)?(?:tên|ten)(?:\s+(?:là|la))?)\s+(\p{Lu}\p{Ll}{1,12}(?:\s+\p{Lu}\p{Ll}{1,12}){0,2})/gu;

function tachDauCauCuoi(s) {
  const m = /^(.*?)([.,;:!?)]+)$/.exec(s);
  return m ? [m[1], m[2]] : [s, ''];
}

function coPhaiUrlTran(cand) {
  const sach = cand.replace(/\[\.\]|\(\.\)/g, '.').toLowerCase();
  const host = sach.split('/')[0];
  const phan = host.split('.');
  if (phan.length < 2) return false;
  const duoi = phan[phan.length - 1];
  if (!WEB_TLDS.has(duoi)) return false;
  if (/^\d+$/.test(phan[0])) return false;
  if (cand === cand.toUpperCase() && !cand.includes('/')) return false;
  return true;
}

function laCumKhoiPhaiTen(ten) {
  if (!ten) return true;
  if (TOKEN_KHONG_PHAI_TEN_DON.has(ten)) return true;
  if (CUM_KHONG_PHAI_TEN.has(ten)) return true;
  const tu = ten.split(/\s+/);
  if (tu.length === 1 && TOKEN_KHONG_PHAI_TEN_DON.has(tu[0])) return true;
  if (tu.length >= 1 && TU_SAU_DANH_XUNG_KHONG_PHAI_TEN.has(tu[0])) return true;
  if (tu.some((t) => TOKEN_KHONG_PHAI_TEN_DON.has(t) && t.length >= 3 && /^[A-Z0-9]+$/.test(t))) {
    return true;
  }
  return false;
}

function dinhDangDefangUrl(raw) {
  return String(raw)
    .replace(/^https:\/\//i, 'hxxps://')
    .replace(/^http:\/\//i, 'hxxp://')
    .replace(/\./g, '[.]');
}

function timViTriKetThucDiaChiCoNhan(rawVal) {
  let end = rawVal.length;
  const mStopLabel = RE_DIA_CHI_NGAT_SAU.exec(rawVal);
  if (mStopLabel) end = Math.min(end, mStopLabel.index);

  // Dừng tại dấu chấm kết câu, nhưng không cắt ngang "TP.HCM" / "TP. Hồ Chí Minh" / "P. 5" / "Q. 1" / "TX. ..."
  const slice = rawVal.slice(0, end);
  const reDot = /\.(?:\s|$)/g;
  let dm;
  while ((dm = reDot.exec(slice)) !== null) {
    const before = slice.slice(0, dm.index).trimEnd();
    if (/(?:^|[\s,])(?:TP|Tp|tp|TX|Tx|tx|TT|Tt|tt|P|p|Q|q|H|h|X|x)$/.test(before)) {
      continue;
    }
    end = Math.min(end, dm.index);
    break;
  }
  return end;
}

function keuDaiChuoiHanhChinh(text, startIdx) {
  let cur = startIdx;
  for (let i = 0; i < 5; i += 1) {
    const rest = text.slice(cur);
    const m = RE_ADMIN_SEGMENT.exec(rest);
    if (!m) break;
    // Không nuốt cụm TP.HCM / P.5 kéo dài sang câu sau nếu chứa dấu chấm câu kết thúc
    const stopIdx = timViTriKetThucDiaChiCoNhan(m[0]);
    if (stopIdx <= 1) break;
    cur += stopIdx;
  }
  return cur;
}

const CUM_CO_QUAN_KHONG_PHAI_DIA_CHI = new Set([
  'Công Ty', 'Cong Ty', 'Ngân Hàng', 'Ngan Hang', 'Bảo Hiểm', 'Bao Hiem',
  'Nhà Nước', 'Nha Nuoc', 'Chính Phủ', 'Chinh Phu', 'Doanh Nghiệp', 'Doanh Nghiep',
  'Bộ Công', 'Bo Cong', 'Việt Nam', 'Viet Nam',
]);

function thayDiaChiKhongNhan(text, regex, ghiNhan) {
  const re = new RegExp(regex.source, regex.flags);
  let out = '';
  let last = 0;
  let m;
  while ((m = re.exec(text)) !== null) {
    const prefixLen = typeof m[1] === 'string' ? m[1].length : 0;
    const start = m.index + prefixLen;
    let end = m.index + m[0].length;
    end = keuDaiChuoiHanhChinh(text, end);
    const span = text.slice(start, end);
    const commaIdx = span.indexOf(',');
    const afterComma = commaIdx >= 0 ? span.slice(commaIdx + 1).trim() : '';
    if (!span.includes('[') && !(afterComma && CUM_CO_QUAN_KHONG_PHAI_DIA_CHI.has(afterComma))) {
      out += text.slice(last, start) + PLACEHOLDERS.DIA_CHI;
      ghiNhan('dia_chi');
      last = end;
      re.lastIndex = end;
    }
  }
  out += text.slice(last);
  return out;
}

/**
 * Che các mẫu PII cơ bản một cách tất định (không khẳng định xóa sạch 100% mọi dạng PII).
 * Thuần hàm — chạy được ở cả trình duyệt lẫn Node.js.
 *
 * @param {string} rawText
 * @param {{ preserveUrls?: boolean, defangUrls?: boolean, preserveOfficialHotlines?: string[] }} [options]
 * @returns {{ scrubbedText: string, maskedTypes: string[], counts: Record<string, number>, daCheMauCoBan: boolean }}
 */
function scrubPii(rawText = '', options = {}) {
  const {
    preserveUrls = false,
    defangUrls = false,
    preserveOfficialHotlines = [],
  } = options || {};

  let s = String(rawText || '');
  const counts = {};
  const hotlines = new Set((preserveOfficialHotlines || []).map((x) => String(x).replace(/\D/g, '')));

  const ghiNhan = (loai) => {
    counts[loai] = (counts[loai] || 0) + 1;
  };

  // 1. URLs -> [LINK]
  if (!preserveUrls) {
    s = s.replace(RE_URL_SCHEME, (m) => {
      const [core, tail] = tachDauCauCuoi(m);
      if (!core) return m;
      ghiNhan('link');
      return `${PLACEHOLDERS.LINK}${tail}`;
    });
    s = s.replace(RE_URL_WWW, (m) => {
      const [core, tail] = tachDauCauCuoi(m);
      ghiNhan('link');
      return `${PLACEHOLDERS.LINK}${tail}`;
    });
    s = s.replace(RE_URL_IP, (m) => {
      const [core, tail] = tachDauCauCuoi(m);
      ghiNhan('link');
      return `${PLACEHOLDERS.LINK}${tail}`;
    });
  } else if (defangUrls) {
    s = s.replace(RE_URL_SCHEME, (m) => {
      const [core, tail] = tachDauCauCuoi(m);
      return `${dinhDangDefangUrl(core)}${tail}`;
    });
    s = s.replace(RE_URL_WWW, (m) => {
      const [core, tail] = tachDauCauCuoi(m);
      return `${dinhDangDefangUrl(core)}${tail}`;
    });
  }

  // 2. Email -> [EMAIL]
  s = s.replace(RE_EMAIL, () => {
    ghiNhan('email');
    return PLACEHOLDERS.EMAIL;
  });

  if (!preserveUrls) {
    s = s.replace(RE_URL_BARE, (m, g1) => {
      const [core, tail] = tachDauCauCuoi(g1 || m);
      if (!coPhaiUrlTran(core)) return m;
      ghiNhan('link');
      return `${PLACEHOLDERS.LINK}${tail}`;
    });
  }

  // 3. Tokens / JWT / API keys -> [TOKEN]
  s = s.replace(RE_JWT, () => {
    ghiNhan('token');
    return PLACEHOLDERS.TOKEN;
  });
  s = s.replace(RE_BEARER_TOKEN, (_, prefix) => {
    ghiNhan('token');
    return `${prefix}${PLACEHOLDERS.TOKEN}`;
  });
  s = s.replace(RE_KEYED_TOKEN, (_, prefix) => {
    ghiNhan('token');
    return `${prefix}${PLACEHOLDERS.TOKEN}`;
  });
  s = s.replace(RE_KNOWN_KEY, () => {
    ghiNhan('token');
    return PLACEHOLDERS.TOKEN;
  });

  // 4. CCCD / CMND -> [CCCD]
  s = s.replace(RE_CCCD_LABELED, (_, prefix) => {
    ghiNhan('cccd');
    return `${prefix}${PLACEHOLDERS.CCCD}`;
  });
  s = s.replace(RE_CCCD_12, (m, offset, full) => {
    const truoc = full.slice(Math.max(0, offset - 28), offset);
    if (/(?<![\p{L}])(?:stk|tài\s*khoản|tai\s*khoan|số\s*tk|so\s*tk|account)(?![\p{L}])[^0-9]{0,12}$/iu.test(truoc)) return m;
    ghiNhan('cccd');
    return PLACEHOLDERS.CCCD;
  });

  // 5. Số điện thoại -> [SDT]
  s = s.replace(RE_SDT_VN_LABELED, (m, prefix, num) => {
    const digits = num.replace(/\D/g, '');
    if (hotlines.has(digits)) return m;
    ghiNhan('sdt');
    return `${prefix}${PLACEHOLDERS.SDT}`;
  });
  s = s.replace(RE_SDT_VN, (m, offset, full) => {
    const digits = m.replace(/\D/g, '');
    if (hotlines.has(digits)) return m;
    const truoc = full.slice(Math.max(0, offset - 28), offset);
    if (/(?<![\p{L}])(?:stk|số\s*tài\s*khoản|so\s*tai\s*khoan|số\s*tk|so\s*tk|số\s*thẻ|so\s*the)(?![\p{L}])[^0-9]{0,10}$/iu.test(truoc)) return m;
    ghiNhan('sdt');
    return PLACEHOLDERS.SDT;
  });
  s = s.replace(RE_SDT_INTL, (m) => {
    const digits = m.replace(/\D/g, '');
    if (hotlines.has(digits)) return m;
    ghiNhan('sdt');
    return PLACEHOLDERS.SDT;
  });

  // 6. Mã OTP / PIN gần từ khóa -> [OTP]
  s = s.replace(RE_OTP_AFTER, (m, prefix) => {
    // Với chữ "pin" thường đứng trơ ("pin 5000"), tránh che nếu không có chữ in hoa PIN hay dấu phân cách/từ nối.
    if (/^pin\s+$/i.test(prefix) && prefix.trim() !== 'PIN') return m;
    ghiNhan('otp');
    return `${prefix}${PLACEHOLDERS.OTP}`;
  });
  s = s.replace(RE_OTP_BEFORE, () => {
    ghiNhan('otp');
    return PLACEHOLDERS.OTP;
  });

  // 7. Số tài khoản / số thẻ ngân hàng (liền, có dấu cách hoặc dấu gạch ngang) -> [STK]
  s = s.replace(RE_STK_LABELED, (m, prefix) => {
    const core = m.slice(prefix.length).trim();
    if (/^(?:\d{4}-\d{2}-\d{2}|\d{2}-\d{2}-\d{4})$/.test(core)) return m;
    const digits = core.replace(/\D/g, '');
    if (hotlines.has(digits)) return m;
    ghiNhan('stk');
    return `${prefix}${PLACEHOLDERS.STK}`;
  });
  s = s.replace(RE_STK_GROUPED, (m) => {
    const trimmed = m.trim();
    if (/^(?:\d{4}-\d{2}-\d{2}|\d{2}-\d{2}-\d{4})$/.test(trimmed)) return m;
    if (/^[1-9]\d{0,2}(?:\s+000){2,}$/.test(trimmed)) return m;
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length < 9 || digits.length > 19 || hotlines.has(digits)) return m;
    ghiNhan('stk');
    return PLACEHOLDERS.STK;
  });
  s = s.replace(RE_STK_PLAIN, (m) => {
    if (hotlines.has(m)) return m;
    ghiNhan('stk');
    return PLACEHOLDERS.STK;
  });

  // 8. Địa chỉ Việt Nam (có dấu & không dấu) -> [DIA_CHI] (chạy trước tên người để không cắt tên đường thành [TEN])
  s = s.replace(RE_DIA_CHI_LABELED, (m, prefix, rawVal) => {
    const trimmedRaw = rawVal.trimStart();
    if (/^['"“‘]/.test(trimmedRaw)) return m;
    const cutIdx = timViTriKetThucDiaChiCoNhan(rawVal);
    const addr = rawVal.slice(0, cutIdx).trim();
    const tail = rawVal.slice(cutIdx);
    if (!addr || /^\[[A-Z_]+\]$/.test(addr)) return m;
    if (/^(?:ma|ảo|ao|không\s*rõ|khong\s*ro|chưa\s*rõ|chua\s*ro|trên\s*mạng|tren\s*mang)$/i.test(addr)) return m;
    if (/^(?:tôi|em|anh|chị|chào|alo|xin\s*chào)\s+/iu.test(addr)) return m;
    ghiNhan('dia_chi');
    return `${prefix}${PLACEHOLDERS.DIA_CHI}${tail}`;
  });
  s = thayDiaChiKhongNhan(s, RE_DIA_CHI_SO_NHA, ghiNhan);
  s = thayDiaChiKhongNhan(s, RE_DIA_CHI_CU_TRU, ghiNhan);
  s = thayDiaChiKhongNhan(s, RE_DIA_CHI_HANH_CHINH, ghiNhan);

  // 9. Tên cá nhân (có dấu & không dấu) -> [TEN]
  s = s.replace(RE_TEN_LABELED, (m, prefix, val) => {
    const trimmed = val.trim();
    if (!trimmed || /^\[[A-Z_]+\]$/.test(trimmed)) return m;
    if (/^(?:không|khong|chưa|chua|cá nhân|ca nhan|công ty|cong ty|ẩn danh|an danh|n\/a|none)/i.test(trimmed)) return m;
    ghiNhan('ten');
    return `${prefix}${PLACEHOLDERS.TEN}`;
  });

  const thayHoTen = (m, offset, full) => {
    const truoc = full.slice(Math.max(0, offset - 32), offset);
    if (RE_DIA_DANH_TRUOC.test(truoc)) return m;
    if (laCumKhoiPhaiTen(m)) return m;
    ghiNhan('ten');
    return PLACEHOLDERS.TEN;
  };
  s = s.replace(RE_HO_TEN_VI, thayHoTen);
  s = s.replace(RE_HO_TEN_VI_KHONG_DAU_DAI, thayHoTen);
  s = s.replace(RE_HO_TEN_VI_KHONG_DAU_NGAN, thayHoTen);

  s = s.replace(RE_TEN_CO_DANH_XUNG, (m, honorific, candidate, offset, full) => {
    const cleanCand = candidate.trim();
    if (laCumKhoiPhaiTen(cleanCand)) return m;
    const sau = full.slice(offset + m.length, offset + m.length + 12);
    if (/^Hồ$/u.test(cleanCand) && /^\s+sơ(?![\p{L}])/iu.test(sau)) return m;
    const truoc = full.slice(Math.max(0, offset - 25), offset);
    if (/(?<![\p{L}])(?:tiếng|tieng|nước|nuoc|người|nguoi|quốc\s*gia|quoc\s*gia|thành\s*phố|thanh\s*pho|du\s*lịch|du\s*lich)\s*$/iu.test(truoc)
      && (/^(?:Anh|Mỹ|My|Úc|Uc|Đức|Duc|Pháp|Phap)$/.test(cleanCand)
        || (/^Ba$/u.test(honorific) && cleanCand === 'Lan'))) {
      return m;
    }
    ghiNhan('ten');
    return `${honorific} ${PLACEHOLDERS.TEN}`;
  });

  s = s.replace(RE_TEN_TU_XUNG, (m, prefix, candidate) => {
    const cleanCand = candidate.trim();
    if (laCumKhoiPhaiTen(cleanCand)) return m;
    if (/^(?:Miền|Mien|Đăng|Dang|Tài|Tai|Ngân|Ngan|Công|Cong|Shop|Cửa|Cua|Ứng|Ung|App|Trang|Hệ|He|Khách|Khach|Gói|Goi|Sản|San|Dịch|Dich|Đường|Duong|Phường|Phuong|Xã|Xa|Quận|Quan|Tỉnh|Tinh|Bé|Be|Hồ|Ho|Sơ|So)/i.test(cleanCand)) {
      return m;
    }
    ghiNhan('ten');
    return `${prefix} ${PLACEHOLDERS.TEN}`;
  });

  return {
    scrubbedText: s,
    maskedTypes: Object.keys(counts).sort(),
    counts,
    daCheMauCoBan: true,
  };
}

function chuanHoaKenh(kenh) {
  if (typeof kenh !== 'string' || !kenh.trim()) return 'khac';
  const k = kenh.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
  return k || 'khac';
}

function chuanHoaMaLyDo(maLyDo) {
  if (!Array.isArray(maLyDo)) return [];
  return [...new Set(maLyDo.filter((x) => typeof x === 'string' && /^[A-Z][A-Z0-9_]{1,60}$/.test(x)))].slice(0, 24);
}

/**
 * Kiểm tra `receivedDate` là ngày dương lịch thật trong khoảng `[2020-01-01 .. hôm nay + 1 ngày]`.
 * Nếu sai định dạng/ngày không tồn tại/ngoài biên thì lùi về ngày UTC hôm nay.
 */
function chuanHoaNgayNhan(receivedDate, now = new Date()) {
  const nowRef = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const todayMs = Date.UTC(nowRef.getUTCFullYear(), nowRef.getUTCMonth(), nowRef.getUTCDate());
  const todayIso = new Date(todayMs).toISOString().slice(0, 10);

  if (typeof receivedDate !== 'string') return todayIso;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(receivedDate.trim());
  if (!m) return todayIso;

  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year
    || parsed.getUTCMonth() !== month - 1
    || parsed.getUTCDate() !== day
  ) {
    return todayIso;
  }

  const parsedMs = parsed.getTime();
  const maxAllowedMs = todayMs + DAY_MS;
  if (parsedMs < MIN_RECEIVED_DATE_MS || parsedMs > maxAllowedMs) {
    return todayIso;
  }
  return `${m[1]}-${m[2]}-${m[3]}`;
}

function chuanHoaLoaiPhanHoi(rawType) {
  if (rawType === undefined || rawType === null || rawType === '') {
    return 'dong_gop_mau';
  }
  if (typeof rawType !== 'string') return null;
  const trimmed = rawType.trim();
  if (FEEDBACK_TYPES.includes(trimmed)) return trimmed;
  if (trimmed === 'Tôi ổn') return 'toi_on';
  if (trimmed === 'Báo nhầm') return 'bao_nham';
  if (trimmed === 'Đóng góp mẫu' || trimmed === 'bao_nham_toi_on') return 'dong_gop_mau';
  return null;
}

function demSoDongKhongRong(content, stopAfter) {
  let count = 0;
  let idx = 0;
  while (idx < content.length) {
    const nl = content.indexOf('\n', idx);
    const line = nl === -1 ? content.slice(idx) : content.slice(idx, nl);
    if (line.trim().length > 0) {
      count += 1;
      if (count >= stopAfter) return count;
    }
    if (nl === -1) break;
    idx = nl + 1;
  }
  return count;
}

/**
 * Tạo bản ghi ứng viên đã che các mẫu PII cơ bản cho phản hồi
 * `'toi_on'` / `'bao_nham'` / `'dong_gop_mau'`. Hàm thuần, KHÔNG ghi xuống đĩa.
 *
 * @param {object} payload
 * @returns {{ ok: boolean, reason?: string, maLoi?: string, daCheMauCoBan?: boolean, candidate?: object }}
 */
function anonymizeFeedbackSample(payload = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, reason: ERROR_CODES.INVALID_PAYLOAD, maLoi: 'JSON_KHONG_HOP_LE' };
  }
  if (payload.userConsent !== true) {
    return { ok: false, reason: ERROR_CODES.USER_CONSENT_REQUIRED, maLoi: 'USER_CONSENT_REQUIRED' };
  }

  const rawText = typeof payload.text === 'string'
    ? payload.text
    : (typeof payload.noiDung === 'string' ? payload.noiDung : (typeof payload.vanBan === 'string' ? payload.vanBan : ''));

  // §6.10: kiểm tra giới hạn độ dài TRƯỚC KHI chạy scrubPii để tránh xử lý chuỗi quá khổ.
  if (rawText.length > MAX_TEXT_LENGTH) {
    return { ok: false, reason: ERROR_CODES.TEXT_TOO_LONG, maLoi: 'INPUT_TOO_LONG' };
  }
  if (!rawText || rawText.trim().length < MIN_RAW_TEXT_LENGTH) {
    return { ok: false, reason: ERROR_CODES.TEXT_TOO_SHORT, maLoi: 'KHONG_LUU_DUOC_MAU' };
  }

  if (payload.note !== undefined && payload.note !== null) {
    if (typeof payload.note !== 'string') {
      return { ok: false, reason: ERROR_CODES.INVALID_NOTE, maLoi: 'KHONG_LUU_DUOC_MAU' };
    }
    if (payload.note.length > MAX_NOTE_LENGTH) {
      return { ok: false, reason: ERROR_CODES.NOTE_TOO_LONG, maLoi: 'INPUT_TOO_LONG' };
    }
  }

  const feedbackType = chuanHoaLoaiPhanHoi(payload.feedbackType);
  if (!feedbackType) {
    return { ok: false, reason: ERROR_CODES.INVALID_FEEDBACK_TYPE, maLoi: 'KHONG_LUU_DUOC_MAU' };
  }

  const { scrubbedText, maskedTypes, counts } = scrubPii(rawText);
  if (scrubbedText.trim().length < MIN_SCRUBBED_TEXT_LENGTH) {
    return { ok: false, reason: ERROR_CODES.SCRUBBED_TEXT_TOO_SHORT, maLoi: 'KHONG_LUU_DUOC_MAU' };
  }

  const ngayNhan = chuanHoaNgayNhan(payload.receivedDate);

  const hashId = crypto.createHash('sha256')
    .update(`${ngayNhan}:${feedbackType}:${scrubbedText}`)
    .digest('hex')
    .slice(0, 12);

  const systemLabel = CANONICAL_LABELS.includes(payload.systemLabel) ? payload.systemLabel : null;
  const suggestedLabel = CANONICAL_LABELS.includes(payload.suggestedLabel)
    ? payload.suggestedLabel
    : 'CHUA_THAY';

  const noteScrubbed = typeof payload.note === 'string' && payload.note.trim()
    ? scrubPii(payload.note.trim()).scrubbedText.slice(0, MAX_NOTE_LENGTH)
    : null;

  const candidate = {
    id: `cho-duyet-${ngayNhan}-${hashId}`,
    trang_thai: 'cho_duyet',
    loai_phan_hoi: feedbackType,
    ho: typeof payload.ho === 'string' && /^[a-z][a-z0-9_]{1,60}$/.test(payload.ho)
      ? payload.ho
      : 'chua_phan_ho',
    kenh: chuanHoaKenh(payload.channel || payload.kenh),
    ngon_ngu: LANGUAGES.includes(payload.language) ? payload.language : 'vi',
    noi_dung: scrubbedText.trim(),
    nhan_he_thong: systemLabel,
    muc_do_de_xuat: suggestedLabel,
    ma_ly_do: chuanHoaMaLyDo(payload.maLyDo || payload.signalIds),
    ngay_nhan: ngayNhan,
    dong_y: true,
    nguon: 'that_cho_duyet',
    da_che_mau_co_ban: true,
    loai_pii_da_che: maskedTypes,
    so_luong_pii_da_che: counts,
    nguoi_duyet: null,
    ...(noteScrubbed ? { ghi_chu: noteScrubbed } : {}),
  };

  return { ok: true, daCheMauCoBan: true, candidate };
}

/**
 * Che mẫu PII cơ bản TRƯỚC RỒI MỚI lưu ứng viên opt-in vào `eval/mau-that/cho-duyet/`.
 * Tuyệt đối từ chối nếu `userConsent !== true`, không đụng `eval/mau-that/README.md`,
 * giới hạn kích thước/số dòng mỗi tệp tháng và tổng hạn mức thư mục chờ duyệt,
 * và bọc ghi đĩa an toàn trong `try/catch`.
 *
 * @param {object} payload
 * @param {{ outputDir?: string, fileName?: string, maxFileBytes?: number, maxEntries?: number, maxTotalBytes?: number, maxPendingFiles?: number }} [options]
 * @returns {{ ok: boolean, saved: boolean, reason?: string, maLoi?: string, daCheMauCoBan?: boolean, filePath?: string, candidate?: object }}
 */
function submitOptInFeedbackSample(payload = {}, options = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, saved: false, reason: ERROR_CODES.INVALID_PAYLOAD, maLoi: 'JSON_KHONG_HOP_LE' };
  }
  if (payload.userConsent !== true) {
    return { ok: false, saved: false, reason: ERROR_CODES.USER_CONSENT_REQUIRED, maLoi: 'USER_CONSENT_REQUIRED' };
  }

  const res = anonymizeFeedbackSample(payload);
  if (!res.ok || !res.candidate) {
    return {
      ok: false,
      saved: false,
      reason: res.reason || ERROR_CODES.KHONG_LUU_DUOC_MAU,
      maLoi: res.maLoi || ERROR_CODES.KHONG_LUU_DUOC_MAU,
    };
  }

  const opts = options || {};
  const targetDir = path.resolve(opts.outputDir || DEFAULT_PENDING_DIR);
  // Không bao giờ ghi đè file ngoài thư mục cho-duyet (đặc biệt eval/mau-that/README.md)
  if (path.basename(targetDir).toLowerCase() === 'mau-that') {
    return {
      ok: false,
      saved: false,
      reason: ERROR_CODES.INVALID_PENDING_DIR,
      maLoi: ERROR_CODES.KHONG_LUU_DUOC_MAU,
    };
  }

  const defaultFileName = `${res.candidate.ngay_nhan.slice(0, 7)}-cho-duyet.jsonl`;
  const fileName = typeof opts.fileName === 'string'
    && !opts.fileName.includes('..')
    && /^[a-z0-9._-]+\.jsonl$/i.test(opts.fileName)
    ? opts.fileName
    : defaultFileName;

  const filePath = path.resolve(targetDir, fileName);
  if (!filePath.startsWith(`${targetDir}${path.sep}`)) {
    return {
      ok: false,
      saved: false,
      reason: ERROR_CODES.INVALID_PENDING_DIR,
      maLoi: ERROR_CODES.KHONG_LUU_DUOC_MAU,
    };
  }

  const maxFileBytes = Number.isFinite(opts.maxFileBytes) && opts.maxFileBytes > 0
    ? opts.maxFileBytes
    : MAX_MONTHLY_FILE_BYTES;
  const maxEntries = Number.isFinite(opts.maxEntries) && opts.maxEntries > 0
    ? opts.maxEntries
    : MAX_MONTHLY_ENTRIES;
  const maxTotalBytes = Number.isFinite(opts.maxTotalBytes) && opts.maxTotalBytes > 0
    ? opts.maxTotalBytes
    : MAX_TOTAL_PENDING_BYTES;
  const maxPendingFiles = Number.isFinite(opts.maxPendingFiles) && opts.maxPendingFiles > 0
    ? opts.maxPendingFiles
    : MAX_PENDING_MONTH_FILES;

  const line = `${JSON.stringify(res.candidate)}\n`;
  const lineBytes = Buffer.byteLength(line, 'utf8');

  try {
    fs.mkdirSync(targetDir, { recursive: true });

    let totalPendingBytes = 0;
    let pendingFileCount = 0;
    let fileExists = false;
    let existingFileBytes = 0;

    for (const entry of fs.readdirSync(targetDir, { withFileTypes: true })) {
      if (!entry.name.toLowerCase().endsWith('.jsonl')) continue;
      const entryPath = path.join(targetDir, entry.name);
      const st = fs.statSync(entryPath);
      if (!st.isFile()) continue;
      pendingFileCount += 1;
      totalPendingBytes += st.size;
      if (path.resolve(entryPath) === filePath) {
        fileExists = true;
        existingFileBytes = st.size;
      }
    }

    if (totalPendingBytes + lineBytes > maxTotalBytes) {
      return {
        ok: false,
        saved: false,
        reason: ERROR_CODES.MONTHLY_QUOTA_EXCEEDED,
        maLoi: ERROR_CODES.KHONG_LUU_DUOC_MAU,
      };
    }
    if (!fileExists && pendingFileCount >= maxPendingFiles) {
      return {
        ok: false,
        saved: false,
        reason: ERROR_CODES.MONTHLY_QUOTA_EXCEEDED,
        maLoi: ERROR_CODES.KHONG_LUU_DUOC_MAU,
      };
    }

    if (fileExists) {
      if (existingFileBytes + lineBytes > maxFileBytes) {
        return {
          ok: false,
          saved: false,
          reason: ERROR_CODES.MONTHLY_QUOTA_EXCEEDED,
          maLoi: ERROR_CODES.KHONG_LUU_DUOC_MAU,
        };
      }
      const existing = fs.readFileSync(filePath, 'utf8');
      if (demSoDongKhongRong(existing, maxEntries) >= maxEntries) {
        return {
          ok: false,
          saved: false,
          reason: ERROR_CODES.MONTHLY_QUOTA_EXCEEDED,
          maLoi: ERROR_CODES.KHONG_LUU_DUOC_MAU,
        };
      }
    }

    fs.appendFileSync(filePath, line, 'utf8');
  } catch {
    return {
      ok: false,
      saved: false,
      reason: ERROR_CODES.KHONG_LUU_DUOC_MAU,
      maLoi: ERROR_CODES.KHONG_LUU_DUOC_MAU,
    };
  }

  return {
    ok: true,
    saved: true,
    daCheMauCoBan: true,
    filePath,
    candidate: res.candidate,
  };
}

module.exports = {
  PLACEHOLDERS,
  FEEDBACK_TYPES,
  CANONICAL_LABELS,
  ERROR_CODES,
  MAX_TEXT_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_MONTHLY_FILE_BYTES,
  MAX_MONTHLY_ENTRIES,
  MAX_TOTAL_PENDING_BYTES,
  MAX_PENDING_MONTH_FILES,
  DEFAULT_PENDING_DIR,
  resolveDefaultPendingDir,
  chuanHoaNgayNhan,
  scrubPii,
  anonymizeFeedbackSample,
  submitOptInFeedbackSample,
};
