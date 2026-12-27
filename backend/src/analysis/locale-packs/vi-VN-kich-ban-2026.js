'use strict';
/**
 * ══════ KHỐI W14 — MƯỜI KỊCH BẢN 2025–2026 (rule 2.4.0, 28/12/2026) ══════
 *
 * Soạn 46 tin cho mười kịch bản rồi đo TRƯỚC khi viết: bắt đủ mức 21/30 tin lừa. Khối này chỉ
 * vá các chỗ trượt, không chép lại thứ đã bắt được. Dạng mẫu ghép ý: xem `vi-VN-moi-nhu.js`.
 *
 * ⚠️ 46 tin đó và khối này do cùng một người viết, nên chúng là bộ HỒI QUY, không phải bằng
 *    chứng rằng luật bắt được tin lạ. Xem eval/kich-ban-2026/README.md.
 * Dữ liệu thuần, không trọng số, không mã tín hiệu mới.
 */
const TR = '(?<![a-zà-ỹ0-9])';
const SA = '(?![a-zà-ỹ0-9])';
const w = (s) => TR + '(?:' + s + ')' + SA;
const DA_BIET_LUA = w('lừa đảo|kẻ gian|kẻ xấu|cảnh giác|khuyến cáo|đề phòng|chiêu trò|giả mạo|đừng bao giờ|trình báo');
const Y = (pattern, cung = [], khong = []) => ({ pattern, cung, scope: 'khong_canh_bao', toanTin: true, daiNhat: 900, khong: [DA_BIET_LUA, ...khong] });
const TIEN = '(?:\\d[\\d.,]*\\s*(?:k|đ|tr|triệu|ngàn|nghìn|đồng|vnd|củ)' + SA + ')';
const TOI_NHA = w('(?:qua|tới|đến|ghé)(?: tận)? (?:nhà|nơi)|tận nhà|tận nơi');
const TO_TUNG = w('tại ngoại|tạm giam|bảo lãnh|niêm phong|điều tra|toà án|tòa án|công an|viện kiểm sát|trên đội|rửa tiền|khởi tố');

const DIRECT = {
  // (2) Người tới tận nhà lấy tiền, vàng
  FIN_CASH_COURIER: [
    Y(TOI_NHA, [w('lấy|nhận|thu|niêm phong|kiểm kê|gom'), TIEN + '|' + w('vàng|tiền mặt|sổ tiết kiệm'), TO_TUNG], [w('gọi điện|công an phường mời')]),
  ],
  ID_AUTHORITY_IMPERSONATION: [
    // "Chuẩn bị tiền thì được tại ngoại": không cơ quan tố tụng nào nhận tiền theo cách đó.
    Y(w('tại ngoại|chạy án|giảm án|bảo lãnh ra'), [TIEN, w('chuẩn bị|nộp|đưa|lo|đóng|chuyển')]),
    // (1) Người lạ nhân danh phường / hệ thống đòi số căn cước để "nhập hộ"
    Y(w('phường|xã|uỷ ban|ủy ban|cán bộ|hệ thống|sáp nhập'), [w('đọc|gửi|chụp'), w('số căn cước|số cccd|căn cước|cccd'), w('nhập hộ|nhập giúp|khai hộ|làm hộ|cập nhật hộ|cháu nhập|em nhập')], [w('mang|ra phường|tới phường|đến phường')]),
  ],
  CRED_ID_BIOMETRIC_DOCS: [
    Y(w('đọc|gửi|chụp'), [w('số căn cước|số cccd|căn cước|cccd'), w('nhập hộ|nhập giúp|khai hộ|làm hộ|cập nhật hộ|cháu nhập|em nhập'), w('phường|xã|uỷ ban|ủy ban|cán bộ|hệ thống|sáp nhập')], [w('mang|ra phường|tới phường|đến phường')]),
  ],
  // (3) Doạ cắt điện trong vài giờ, kéo sang Zalo hoặc link
  MAN_FEAR_THREAT: [
    Y(w('(?:cắt|ngừng cấp|ngưng cấp) (?:điện|nước)'), ['\\d+\\s*(?:giờ|tiếng|phút|h)' + SA + '|' + w('ngay|lập tức|trong hôm nay'), w('zalo|đường link|link|chuyển khoản|kết bạn')], [w('sửa đường dây|sửa chữa|bảo trì|lịch cắt điện')]),
  ],
  // (4) "Hoàn tiền" nhưng đòi ảnh thẻ
  CRED_CARD_SECRET: [
    Y(w('gửi|chụp'), [w('(?:ảnh|hình|hai mặt|2 mặt|mặt trước|mặt sau) (?:của )?thẻ(?: ngân hàng| atm| tín dụng)?'), w('hoàn trả|hoàn tiền|nhận tiền|để nhận|nhận hỗ trợ|xác minh|mở khoá|mở khóa')], [w('thẻ bảo hiểm|thẻ căn cước|thẻ học sinh|thẻ nhân viên')]),
  ],
  // (5) Đơn 0 đồng nhưng bảo chuyển khoản phí
  FIN_TRANSFER_REQUEST: [
    Y(w('đơn (?:hàng )?(?:0|không) đồng|đơn 0đ|đơn hàng 0đ'), [w('chuyển|ck|chuyển khoản|quét mã'), TIEN]),
    // (6) Cọc kỳ nghỉ ngay trong buổi mời
    Y(w('sở hữu kỳ nghỉ|kỳ nghỉ|nghỉ dưỡng'), [w('cọc|đặt cọc|đóng trước|ký hợp đồng'), TIEN, w('hôm nay|hết suất|suất cuối|cuối cùng|giữ chỗ|ngay')], [w('đặt phòng|vé máy bay|con đặt')]),
  ],
  OFF_ADVANCE_FEE: [
    Y(w('sở hữu kỳ nghỉ|kỳ nghỉ|nghỉ dưỡng'), [w('cọc|đặt cọc|đóng trước'), TIEN, w('hôm nay|hết suất|suất cuối|cuối cùng|giữ chỗ|ngay')], [w('đặt phòng|vé máy bay|con đặt')]),
  ],
  MAN_SCARCITY_PRESSURE: [
    Y(w('hết suất|suất cuối|qua hôm nay|chỉ hôm nay|chỉ còn hôm nay'), [w('cọc|ký|chốt|đóng|chuyển')]),
  ],
  // (7) Thuốc, thực phẩm chức năng
  MAN_HEALTH_MIRACLE_CLAIM: [
    Y(w('(?:trị|chữa|điều trị) (?:dứt điểm|tận gốc|khỏi hẳn)|dứt điểm|khỏi hẳn|khỏi 100\\s*%'), [w('tiểu đường|huyết áp|ung thư|khớp|tim mạch|thận|gan|đột quỵ|mỡ máu|dạ dày'), w('uống|viên|cao|hộp|gói|thuốc|liệu trình')], [w('tái khám|theo toa|bác sĩ dặn')]),
    Y(w('bỏ (?:được |hẳn |luôn )?thuốc tây|ngừng thuốc (?:tây|bệnh viện)|khỏi uống thuốc tây|không cần (?:đi viện|đi bệnh viện|uống thuốc)'), [w('uống|viên|cao|hộp|gói|sản phẩm|liệu trình')], [w('không được tự ý|đừng tự ý|bác sĩ dặn|không được bỏ')]),
  ],
  MAN_TOO_GOOD_OFFER: [
    Y(w('tặng|tri ân|miễn phí|0 đồng'), [w('chỉ (?:cần )?(?:trả|tốn|mất|thanh toán|đóng)|(?:trả|đóng) (?:tiền |phí )?(?:ship|vận chuyển)'), TIEN, w('ship|vận chuyển|phí giao|giao hàng')], [w('mã giảm giá|freeship|miễn phí vận chuyển|miễn phí ship')]),
  ],
};

module.exports = { DIRECT };
