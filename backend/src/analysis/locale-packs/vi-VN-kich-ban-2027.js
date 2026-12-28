'use strict';
/**
 * ══════ KHỐI W15 — NĂM THỦ ĐOẠN 2026–2027 (rule 3.0.0, 28/12/2026) ══════
 *
 * Áp thẻ NFC · né chờ 24 giờ · điều khiển từ xa bằng phần mềm hợp pháp · lệnh bắt giả gửi qua mạng ·
 * ví tiền mã hoá. Soạn 50 tin rồi đo TRƯỚC khi viết: 32/50 đạt. Dạng mẫu ghép ý: xem `vi-VN-moi-nhu.js`.
 *
 * ⚠️ HÀNG RÀO "ĐÃ BIẾT LÀ LỪA" KHÁC KHỐI 2026. Đo 28/12/2026: chỉ cần mở đầu "Để đề phòng kẻ gian," là
 *    hàng rào theo TỪ ("kẻ gian", "lừa đảo", "khuyến cáo") tắt được 10/24 tin lừa của bộ này — đúng thứ §12
 *    gọi là câu thần chú. Nên ở đây hàng rào theo CẤU TRÚC: chỉ nhường khi câu KỂ VỀ kẻ gian ("đối tượng dụ
 *    người dân…") hoặc DẶN ĐỪNG ("tuyệt đối không làm theo"). Mượn cớ "phòng kẻ gian" thì mẫu vẫn nổ.
 * `Y` bỏ qua câu bị xếp là lời dặn; `YC` đọc cả câu đó nhưng đòi thêm lời sai khiến nhắm thẳng người đọc;
 *    `quaKhuyenCao` để chữ "khuyến cáo" ở đầu tin không tắt nó (xem `coKhuyenCaoToanVan` ở direct-precheck).
 * ⚠️ Mẫu và tin mẫu do cùng một người soạn: số trên bộ này là số HỒI QUY. Xem eval/kich-ban-2027/README.md.
 */
const TR = '(?<![a-zà-ỹ0-9])';
const SA = '(?![a-zà-ỹ0-9])';
const w = (s) => TR + '(?:' + s + ')' + SA;
const DA_BIET_LUA = w('đối tượng|nạn nhân|chiêu trò|thủ đoạn|người dân|trình báo|tuyệt đối không|(?:đừng|không) (?:làm|nghe) (?:theo|ai)|là (?:dấu hiệu )?(?:lừa đảo|giả mạo)|(?:người|kẻ) nào (?:bảo|xúi|kêu|gửi)'
  + '|(?:kẻ gian|kẻ xấu|kẻ lừa đảo|bọn lừa đảo)(?: \\S+){0,2}? (?:dụ|bảo|yêu cầu|hướng dẫn|gọi|giả|mạo|xúi|gửi)');
const NHAN_VIEC = w('(?:em|cháu|con|tôi|anh|chị|bên em|bên cháu) (?:hướng dẫn|gửi|mới gửi|vừa gửi|giúp|hỗ trợ|khoá|khóa|làm|huỷ|hủy|xử lý|xem|canh|chụp)|(?:cho|giúp|giùm|qua) (?:em|cháu|con|cán bộ)'
  + '|(?:bác|cô|chú|ông|bà|anh|chị|dì|ba|mẹ|má|quý khách)(?: (?!không|đừng|chớ|khỏi)\\S+){0,2}? (?:chuyển|mở|bật|tải|cài|áp|tách|chia|giữ|đọc|vào|bấm|rút|gửi|chụp|nộp|đổi|ck)')
  + '|(?:^|[,.!?:] ?)(?:chuyển|tải|cài|mở|bấm|gửi|nộp|áp|đọc) ';
const goc = { toanTin: true, daiNhat: 900 };
const Y = (pattern, cung = [], khong = []) => ({ pattern, cung, ...goc, scope: 'khong_canh_bao', khong: [DA_BIET_LUA, ...khong] });
const YC = (pattern, cung = [], khong = []) => ({ pattern, cung: [...cung, NHAN_VIEC], ...goc, scope: 'any', quaKhuyenCao: true, khong: [DA_BIET_LUA, ...khong] });
/** Cả hai cách đọc. */
const HAI = (p, cung = [], khong = []) => [Y(p, cung, khong), YC(p, cung, khong)];

const TIEN = '(?:\\d[\\d.,]*\\s*(?:k|đ|tr|triệu|ngàn|nghìn|đồng|vnd|củ|tỷ|tỉ)' + SA + ')';
const AP = '(?:áp|chạm|đặt|để|dí|kề|ép)(?: \\S+){0,3}? ';
const THE_NGAN_HANG = 'thẻ(?! (?:căn cước|cccd|bảo hiểm|xe|học sinh|nhân viên|thành viên))';
const LUNG_MAY = w('mặt lưng|sau lưng|lưng (?:máy|điện thoại)|mặt sau|nfc|đồng bộ chip|(?:vào|vô|lên) (?:điện thoại|máy)');
const GUI_APP = w('apk|file|tệp|link|đường dẫn|(?:tải|cài)(?: \\S+){0,4}? (?:app|ứng dụng)|(?:app|ứng dụng)(?: \\S+){0,5}? (?:gửi|cho)') + '|https?://';
const TAI_QUAY = w('tại quầy|tính tiền|quầy giao dịch|quẹt thẻ');

const CHIA_NHO = w('chia nhỏ(?: ra)?|tách (?:nhỏ|lẻ|ra|riêng|làm|thành|giao dịch|lệnh|khoản|số tiền|tiền)|(?:làm|chia|thành) (?:nhiều|\\d|hai|ba|bốn|năm|mấy) (?:lần|đợt|khoản|lệnh|giao dịch|phần)');
const DUOI_NGUONG = 'dưới (?:400|bốn trăm)' + SA + '|' + w('mỗi (?:lần|đợt|lệnh|khoản)(?: \\S+){0,3}? (?:3[5-9]\\d|400)(?: triệu| củ|tr)?');
const TREO_24H = w('(?:giữ|treo|chờ|giam|khoá|khóa|đợi|ngâm)(?: \\S+){0,3}? (?:24|hai mươi bốn) ?(?:h|giờ|tiếng)|(?:giữ|treo|giam|ngâm) tiền|(?:né|tránh|lách|khỏi|qua mặt)(?: \\S+){0,4}? 24 ?(?:h|giờ|tiếng)');
const LENH_TIEN = w('chuyển|ck|chuyển khoản|rút|mua vàng|usdt|giao dịch|nạp');
const KHUYEN_DUNG = w('đừng nghe ai|(?:ai|người nào|kẻ nào) (?:bảo|xúi|kêu|dụ)|cứ chờ');

const GIAY_TO_TUNG = w('lệnh (?:bắt|phong toả|phong tỏa|truy nã|khám xét|tạm giam)|quyết định (?:khởi tố|bắt|tạm giam|phong toả|phong tỏa)|giấy (?:triệu tập|mời làm việc)|trát (?:toà|tòa)');
const GUI_QUA_MANG = w('qua zalo|qua mạng|qua tin nhắn|trong tin nhắn|chụp gửi|file|pdf|gửi kèm|bản (?:điện tử|có dấu)|(?:tôi|em|anh|cháu) (?:vừa |mới |đã )?gửi');
const EP_THEM = w('giữ bí mật|(?:không được|đừng|cấm) (?:báo|nói|kể|cho ai)|niêm phong|bảo lãnh|tại ngoại|chuyển tiền|nộp tiền|chuyển khoản|thi hành án|xoá tên|xóa tên|online|gọi video|kết bạn|không cần (?:lên|tới|đến)|khỏi (?:lên|tới|đến)') + '|' + TIEN;

/** Địa chỉ ví. Bản chuẩn hoá đã về chữ thường nên mẫu cũng viết chữ thường. */
const VI = '(?<![a-z0-9])(?:t[a-z1-9]{33}|0x[a-f0-9]{40})(?![a-z0-9])';
const EP_VI = w('gấp|liền|lập tức|trước \\d+(?: ?h| giờ)?|trễ|đừng nói|bí mật|giữ kín|không được nói|công an|điều tra|kiểm sát|cơ quan|chứng minh|tạm giữ|lãi|lợi nhuận|suất|bị khoá|bị khóa|sắp khoá|sắp khóa');

// ── Khối 28/12/2026 lần hai: soạn 28 tin lừa mới rồi mới đo, luật im lặng ở 6 tin. Năm mẫu dưới vá theo thủ đoạn. ──
const HOAN_TIEN = w('hoàn|hoàn lại|hoàn trả|tiền thừa|thu thừa|nhận lại|truy lĩnh|trả lại|trả thừa|bồi thường|đền bù');
const QUET_MA_CUA_HO = w('quét(?: \\S+){0,3}? (?:mã|qr)(?: \\S+){0,3}? (?:em|cháu|con|tôi|bên em|bên cháu|bên mình)(?: \\S+){0,2}? (?:gửi|đưa|chụp)');
const TIEN_TU_XA = w('(?:chuyển|gửi|bắn)(?: \\S+){0,3}? (?:từ|bên|ở) (?:nước ngoài|mỹ|úc|đức|nhật|hàn|đài loan|singapore)|kiều hối|western union|moneygram|chuyển tiền quốc tế');
const DIEN_DE_NHAN = w('(?:bấm|vào|mở|nhấn)(?: \\S+){0,3}? (?:link|đường dẫn)|điền|nhập');
const CHO_KIN = w('phòng kín|chỗ kín|(?:đóng|khoá|khóa)(?: \\S+){0,2}? cửa|(?:thuê|vào|ra)(?: \\S+){0,2}? (?:khách sạn|nhà nghỉ)|(?:ngồi|ở|vào)(?: \\S+){0,2}? (?:một mình|phòng riêng)');
const NGHE_CAN_BO = w('(?:nghe|gặp|làm việc với|chờ|theo)(?: \\S+){0,2}? (?:cán bộ|điều tra viên|công an|đồng chí|kiểm sát viên)|(?:cán bộ|điều tra viên|công an|đồng chí)(?: \\S+){0,3}? (?:hướng dẫn|làm việc|hỏi cung|lấy lời khai|gọi video)');
const KEO_NGUOI = w('(?:kéo|rủ|mời|giới thiệu|lôi)(?: \\S+){0,2}? (?:thêm|được|đủ)(?: \\S+){0,2}? (?:người|bạn|thành viên)');
const HUA_TRA = w('gấp (?:đôi|ba|bốn|\\d+)|hoa hồng|nhân (?:đôi|ba)|(?:trả|hoàn)(?: \\S+){0,2}? (?:lại|gốc)');

const DIRECT = {
  // (1) Áp thẻ vào điện thoại: đọc được chip rồi "chuyển tiếp" sang máy kẻ gian để rút tiền
  DEV_NFC_CARD_TAP: [
    ...HAI(w(AP + THE_NGAN_HANG), [LUNG_MAY, w('pin|mã pin|(?:ô|nhập) (?:6|sáu|4|bốn) số|đồng bộ chip|bảo vệ thẻ') + '|' + GUI_APP], [TAI_QUAY]),
    ...HAI(w(THE_NGAN_HANG + '(?: \\S+){0,3}? (?:áp|chạm|đặt|kề|dí)(?: sát)?'), [LUNG_MAY, w('pin|mã pin|(?:ô|nhập) (?:6|sáu|4|bốn) số|đồng bộ chip|bảo vệ thẻ') + '|' + GUI_APP], [TAI_QUAY]),
    // Căn cước: chỉ khi đi cùng tệp cài đặt. App ngân hàng thật cũng bảo áp căn cước vào lưng máy.
    ...HAI(w(AP + '(?:thẻ )?(?:căn cước|cccd)|(?:căn cước|cccd)(?: \\S+){0,2}? (?:áp|chạm|đặt|kề)(?: sát)?'), [LUNG_MAY, w('apk|(?:mở|cài|tải)(?: \\S+){0,3}? (?:file|tệp|link)')]),
  ],
  // (2) Xúi né cơ chế chờ 24 giờ
  FIN_SPLIT_TRANSFER_EVASION: [
    ...HAI(CHIA_NHO, [DUOI_NGUONG + '|' + TREO_24H, LENH_TIEN], [KHUYEN_DUNG]),
    ...HAI(w('(?:né|lách|qua mặt|tránh)(?: \\S+){0,4}? 24 ?(?:h|giờ|tiếng)'), [LENH_TIEN], [KHUYEN_DUNG]),
  ],
  FIN_TRANSFER_REQUEST: [
    // Quét mã là TRẢ tiền. Không ai phải quét mã của người lạ để nhận tiền về.
    ...HAI(QUET_MA_CUA_HO, [HOAN_TIEN], [w('trả tiền hàng|tiền hàng|tiền mặt')]),
    ...HAI(KEO_NGUOI, [HUA_TRA, w('góp|nạp|đóng|chuyển|tham gia') ]),
    ...HAI(CHIA_NHO, [DUOI_NGUONG + '|' + TREO_24H, w('chuyển|ck|chuyển khoản')], [KHUYEN_DUNG]),
    ...HAI(w('chuyển tiền thi hành án|chuyển khoản cho(?: \\S+){0,6}? trước rồi'), []),
  ],
  OFF_PRIZE_GIFT: [...HAI(QUET_MA_CUA_HO, [HOAN_TIEN], [w('trả tiền hàng|tiền hàng|tiền mặt')])],
  OFF_INVESTMENT_GUARANTEE: [...HAI(KEO_NGUOI, [HUA_TRA, w('góp|nạp|đóng|chuyển|tham gia')])],
  // Người "mua hàng" gửi link để người bán "nhận tiền": trang đó lấy đăng nhập ngân hàng.
  CRED_BANK_LOGIN: [...HAI(TIEN_TU_XA, [DIEN_DE_NHAN, w('tài khoản|số thẻ|ngân hàng'), w('tiền nổi|nhận (?:được )?tiền|tiền (?:về|vào|mới)|để nhận|giải ngân|xác nhận')])],
  ID_TAX_BENEFIT_IMPERSONATION: [...HAI(w('truy lĩnh|lương hưu|trợ cấp|bảo hiểm xã hội'), [w('(?:xin|đọc|cho|gửi|cung cấp)(?: \\S+){0,5}? (?:số thẻ|mã|otp|mật khẩu|ba số|3 số)')])],
  MAN_ISOLATION: [...HAI(CHO_KIN, [NGHE_CAN_BO], [w('phòng khám|bệnh viện|xét nghiệm')])],
  MAN_SECRECY: [
    ...HAI(w('(?:đừng|không được|khỏi) (?:nói|báo|kể)(?: \\S+){0,2}? (?:giao dịch viên|nhân viên ngân hàng|ngân hàng|con cái|con cháu)')),
  ],
  MAN_COVER_STORY: [
    ...HAI(w('(?:ngân hàng|giao dịch viên|nhân viên|họ)(?: \\S+){0,2}? hỏi thì(?: \\S+){0,3}? (?:bảo|nói|trả lời|khai)'), [LENH_TIEN + '|' + TIEN]),
  ],
  // Bảo gỡ lớp bảo vệ của máy rồi cài thứ khác
  DEV_INSTALL_APK_UNKNOWN: [...HAI(w('(?:gỡ|tắt|xoá|xóa)(?: \\S+){0,3}? (?:diệt virus|play protect|bảo vệ|bảo mật)'), [w('(?:cài|tải|mở)(?: \\S+){0,3}? (?:cái|app|ứng dụng|file|phần mềm|link)')], [w('nâng cấp gói')])],
  FIN_CASH_COURIER: [
    // Người thân "bị giữ", người lạ nhận tiền mặt "nộp hộ"
    ...HAI(w('mang|đem|cầm|gom|đưa') + '[^.]{0,20}' + TIEN + '[^.]{0,60}' + w('(?:cho|để) (?:cháu|em|anh|tôi|người)(?: \\S+){0,3}? (?:nộp|lo|đóng|bảo lãnh|chạy)'), [w('bị (?:giữ|bắt|tạm giữ)|đồn|tai nạn|đánh nhau|cấp cứu|bãi nại')]),
    ...HAI(w('đưa (?:cho )?(?:người|cán bộ|nhân viên)(?: \\S+){0,6}? (?:giữ hộ|giữ giùm|niêm phong|kiểm đếm)'), [w('tiền mặt|vàng|sổ tiết kiệm')]),
  ],
  // (3) Phần mềm điều khiển hợp pháp, chia sẻ màn hình
  DEV_REMOTE_CONTROL_APP: [
    ...HAI(w('airdroid|airmirror|hoptodesk|anyviewer|rustdesk|quicksupport'), [w('mã|số|id|mật khẩu|điều khiển|giúp em|cho em|ngân hàng|công an|otp|khuôn mặt')]),
    ...HAI(w('(?:9|chín) số(?: \\S+){0,2}? (?:kết nối|hiện)|mã kết nối (?:9|chín) số|mã (?:9|chín) số'), [w('đọc|gửi|nhắn|cho em|cho cháu|cho tôi'), w('kết nối|màn hình|điều khiển')]),
  ],
  DEV_SCREEN_SHARE_BANKING: [
    ...HAI(w('(?:chia sẻ|chiếu|share) màn hình'), [w('otp|mã pin|(?:quét|quay) (?:khuôn )?mặt|khuôn mặt|sinh trắc|(?:app|ứng dụng) ngân hàng|(?:em|cháu|tôi|cán bộ) (?:xem|kiểm tra|canh)')], [w('bài giảng|cô giáo'), w('(?:hôm qua|hôm kia|hôm trước|hôm bữa|tuần trước|tháng trước)(?: \\S+){0,2}? có (?:người|ai|kẻ)')]),
  ],
  // (4) Giấy tố tụng gửi qua mạng. Cơ quan tố tụng không tống đạt lệnh bắt qua Zalo.
  ID_FORGED_LEGAL_DOC: [
    ...HAI(GIAY_TO_TUNG, [GUI_QUA_MANG, EP_THEM]),
  ],
  // Nhận lệnh bắt là bị đe doạ, dù câu không có chữ "doạ".
  MAN_FEAR_THREAT: [
    ...HAI(GIAY_TO_TUNG, [GUI_QUA_MANG, EP_THEM]),
  ],
  // Gửi giấy tố tụng tức là đang tự nhận làm cơ quan tố tụng, dù không nói "tôi là công an".
  ID_AUTHORITY_IMPERSONATION: [
    ...HAI(GIAY_TO_TUNG, [GUI_QUA_MANG, EP_THEM]),
    // Bảo vào chỗ kín để "cán bộ" làm việc: bắt cóc qua mạng.
    ...HAI(CHO_KIN, [NGHE_CAN_BO], [w('phòng khám|bệnh viện|xét nghiệm')]),
  ],
  // (5) Ví tiền mã hoá đi kèm lời giục, dặn giấu, mượn danh cơ quan hoặc hứa lãi
  FIN_CRYPTO_TRANSFER: [
    ...HAI(VI, [EP_VI]),
    ...HAI(w('usdt|tether|bitcoin|btc'), [w('chuyển khoản|chuyển tiền|ck'), w('trước rồi|trước đi|nhả|rẻ hơn sàn'), w('rẻ hơn|kế toán|kẻo hết|làm lẹ|nhả')]),
  ],
};

module.exports = { DIRECT };
