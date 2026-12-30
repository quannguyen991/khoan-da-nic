'use strict';
/**
 * ══════ KHỐI W17 — BỚT BỎ SÓT, 28/12/2026 (rule 3.7.0) ══════
 *
 * Người dùng: "nâng cấp thêm đi, đừng để bỏ sót". Nguồn: tin lừa THẬT trong các bộ ĐÃ MỞ mà 3.6.0 vẫn im, và nửa học
 * của bộ soạn riêng ngày 28/12 (`eval/kich-ban-2027/bo-sot-28-12.jsonl`). Không thêm mã mới: thêm mã thì bảng ra-đa của
 * APK cũ bị từ chối. Mỗi mẫu ghép ít nhất hai ý, hàng rào theo CẤU TRÚC như khối W16.
 */
const w = (s) => '(?<![a-zà-ỹ0-9])(?:' + s + ')(?![a-zà-ỹ0-9])';
const DA_BIET_LUA = w('đối tượng|nạn nhân|chiêu trò|thủ đoạn|trình báo|triệt phá|bắt giữ|khởi tố|xử phạt|là (?:dấu hiệu )?(?:lừa đảo|giả mạo)|(?:kẻ gian|kẻ xấu|kẻ lừa đảo)(?: \\S+){0,2}? (?:dụ|bảo|yêu cầu|gọi|giả|mạo|xúi|gửi|hứa|mời)'
  + '|(?:đừng|không)(?: \\S+){0,2}? (?:tin|làm theo|nghe theo|tham gia|dính|ham)|(?:suýt|bị)(?: \\S+){0,2}? lừa|mất (?:hết|sạch|trắng)');
const Y = (pattern, cung = [], khong = [], them = {}) => ({ pattern, cung, toanTin: true, daiNhat: 900, scope: 'khong_canh_bao', khong: [DA_BIET_LUA, ...khong], ...them });

const TIEN = '(?:\\d[\\d.,]*\\s*(?:k|đ|tr|triệu|ngàn|nghìn|đồng|vnd|củ|tỷ|tỉ)(?![a-zà-ỹ]))';
/** Số di động: nơi chính thức để lại tổng đài, không để lại số cá nhân. */
const SDT = '(?<!\\d)0[35789]\\d{2}[ .]?\\d{3}[ .]?\\d{3}(?!\\d)';
const APP_CHAT = w('zalo|telegram|viber|whatsapp|messenger');
const GOI_RIENG = w('gọi|liên hệ|hotline|tổng đài|nhắn|kết bạn|add|gặp|qua') + '[^.]{0,45}?(?:' + SDT + '|' + APP_CHAT + ')';
/** Số tài khoản viết liền sau chữ "số", "stk", "vào". Số tròn hoặc kèm đơn vị tiền ("12.500.000đ" khi đã bỏ dấu chấm) là số tiền. */
const SO_TK = '(?<!\\d)(?!0[35789]\\d{8}(?!\\d))(?!\\d*0000(?!\\d))\\d{8,16}(?!\\d)(?!\\s*(?:đ|d|đồng|dong|vnd|vnđ)(?![a-zà-ỹ]))';

const NOI_CHINH_THUC = w('thẻ(?: tín dụng)?|tài khoản|thuê bao|sim|vneid|định danh|bưu điện|bưu phẩm|viễn thông|internet|điện lực|ngân hàng|bảo hiểm|phạt|giao thông|chi cục thuế|trang facebook|sinh trắc học|lương hưu');
const CO_CHUYEN = w('(?:bị|sẽ|tạm)(?: \\S+){0,3}? (?:khoá|khóa|ngưng|ngừng|thu hồi|vô hiệu(?: hoá| hóa)?|phong toả|phong tỏa|cắt|quẹt|chuyển (?:công an|viện kiểm sát))|phát sinh giao dịch|nghi ngờ gian lận|chưa(?: \\S+){0,1}? (?:chuẩn hoá|chuẩn hóa|cập nhật|nộp phạt|đồng bộ|nhận)|nợ cước|nhận nhầm|liên đới pháp lý|quá hạn|biên lai|thanh lý hợp đồng|cập nhật(?: \\S+){0,2}? (?:chữ ký số|lên mức)');
/** Bài cảnh báo thật: đọc cả tin (`scope: 'any'`) thì phải tự chừa ra. */
const DAN_CANH_GIAC = w('cảnh giác|giả danh|giả mạo|mạo danh|lừa đảo|cẩn thận|tuyệt đối|không (?:yêu cầu|cung cấp|bấm|chuyển|nghe)');
const CA_TIN = { scope: 'any' };
const NGUOI_NHA = w('(?:mẹ|bố|ba|má|ông|bà) ơi|con đã|cháu đã|mẹ đã|nhà mình');

/* ── NHÓM HAI: thủ đoạn gom từ nửa học của `bo-sot-28-12` ── */
const XIN = w('đưa|chuyển|đóng|nộp|cọc|ck|gửi|mua|ứng|trả|bỏ vô|bỏ vào|nạp|góp|thanh toán|lệ phí');
const DIRECT_HAI = {
  DEV_INSTALL_APK_UNKNOWN: [
    // Bản trên chợ đang lỗi, bấm "vẫn cài đặt": lời dặn vượt qua cảnh báo của máy.
    Y(w('vẫn cài đặt|(?:máy|điện thoại)(?: \\S+){0,2}? báo(?: \\S+){0,2}? (?:nguy hiểm|độc hại|vi-?rút)|(?:bản )?(?:trên|ở|trong) (?:kho ứng dụng|ch play|app store|chợ)(?: \\S+){0,4}? (?:lỗi|cũ|chưa cập nhật)'), [w('bấm|cài|tải|link|đường dẫn|file')], [w('đừng (?:bấm|cài|tải)|gỡ|không nên')]),
  ],
  CRED_ID_BIOMETRIC_DOCS: [
    Y(w('(?:quay|quét|chụp)(?: \\S+){0,3}? (?:mặt|khuôn mặt|sổ đỏ|sổ hồng|sổ tiết kiệm|căn cước|sổ hộ khẩu)'), [w('gửi (?:cháu|em|con|anh|chị|qua|cho|vào)|đọc theo|(?:cháu|em|con) (?:làm|xác thực)|mở camera'), w('treo|xác thực|kích hoạt|tích hợp|hỗ trợ|làm hộ|trễ|hạn|trong hôm nay')], [NGUOI_NHA, w('đến (?:phường|quầy)|tại (?:phường|quầy|chi nhánh)|lên phường')]),
  ],
  MAN_TOO_GOOD_OFFER: [
    // Lo lót: nhờ "người trong hệ thống" xoá phạt, xoá nợ, phục hồi điểm, bán suất.
    Y(w('người trong (?:hệ thống|ngành|cục|sở|toà)|(?:em|cháu|con) làm trong (?:thuế|ngành|sở|cục|công an)|(?:xoá|xóa|phục hồi|gỡ)(?: \\S+){0,3}? (?:phạt|lỗi|điểm|nợ xấu|biên bản|án tích)|khỏi(?: \\S+)?? (?:biên bản|thi|khám)|bỏ qua cho|bán lại (?:sổ|suất)|lo từ a (?:tới|đến) z|bao đậu'), [TIEN, w('đưa|chuyển|mua|cọc|giá|nộp|gửi|vay')], [w('trung tâm học')]),
    // Mua đơn, thanh toán thử rồi hoàn cả vốn lẫn thưởng.
    Y(w('(?:thanh toán|mua|ứng|trả)(?: \\S+){0,4}? (?:đơn|hàng)'), [w('hoàn(?: \\S+){0,3}? (?:vốn|gốc|tiền sau|thưởng)|hoàn tiền sau|tích điểm|đồng bộ|kích hoạt'), w('nhiệm vụ|đơn nhỏ|đơn đầu|thử tài|mỗi lượt|mỗi đơn|vòng|casting|nhóm|telegram')], [w('đổi trả|bảo hành')]),
    // Mua bây giờ, lên sàn thành mấy chục lần.
    Y(w('(?:giờ )?mua 1(?: \\S+){0,4}? (?:thành|lên) \\d+|(?:sắp|chuẩn bị) lên sàn|lên sàn|giá gốc') , [w('coin|đồng (?:coin|tiền)|token|gói|cổ phần|tiền ảo'), TIEN], [w('gói cước|thuê bao|data')]),
    // Bạn tình trên mạng rủ bỏ tiền vào một trang.
    Y(w('trên trang này|sàn này|app này|chú em chỉ'), [w('(?:bỏ|nạp|góp)(?: \\S+){0,3}? (?:ít|trước)|bỏ vô|bỏ vào|kiếm thêm'), w('anh à|em yêu|hai đứa|tụi mình|đám cưới|cầm tay chỉ việc')]),
    Y(w('(?:bỏ|trốn|rời) đoàn|(?:giấy|visa|đi) du lịch thôi'), [w('làm|việc|lương'), TIEN]),
    Y(w('(?:mở|làm) (?:thẻ|tài khoản|ví)'), [w('đưa(?: \\S+){0,5}? (?:thẻ|mật khẩu|sim)'), w('được (?:cho|tặng|trả)|cho (?:tiền|quà)|hoa hồng')]),
  ],
  MAN_FEAR_THREAT: [
    Y(w('dừng (?:giữa chừng|bây giờ|lại)|bỏ (?:dở|giữa chừng)') + '[^.]{0,30}' + w('mất (?:hết|trắng|cả)')),
  ],
  FIN_PAY_TO_WITHDRAW: [
    Y(w('(?:nạp|đóng|chuyển) (?:nốt|thêm|tiếp)') + '[^.]{0,30}' + TIEN, [w('hệ thống|rút|nhả(?: \\S+){0,2}? (?:tiền|gốc|vốn|lệnh|lãi)|mở khoá|mở khóa|gói'), w('nhả(?: \\S+){0,2}? (?:tiền|gốc|vốn|lệnh|lãi)|rút|trả(?: \\S+){0,3}? (?:lần|gốc)|mất hết')]),
  ],
  MAN_DEBT_SHAMING: [
    Y(w('(?:bồi thường|phạt hợp đồng|phá hợp đồng|vi phạm hợp đồng)'), [TIEN, w('gọi (?:cho )?(?:người nhà|gia đình|vợ|chồng|con)|(?:ra|lên) (?:toà|tòa)|khởi kiện'), w('không đóng|không trả|không nộp|trễ|chậm')], [w('bảo hiểm|tai nạn')]),
  ],
  FIN_FRIEND_LOAN: [
    // Quen trên mạng, chưa từng thấy mặt, rồi mượn tiền.
    Y(w('trên mạng|qua mạng|chưa(?: \\S+){0,3}? (?:xem mặt|gặp mặt|thấy mặt|gặp)|camera(?: \\S+){0,2}? (?:hỏng|hư)'), [w('mượn|vay|xin') + '[^.]{0,20}' + TIEN]),
  ],
  OFF_ROMANCE_EMERGENCY: [
    Y(w('quân y|bác sĩ quân đội|lính (?:mỹ|hải quân)|kỹ sư (?:dầu khí|giàn khoan)|syria|ukraine|giàn khoan'), [w('vợ|cưới|yêu|người phụ nữ|chị là|em là|về phép|người thân'), w('lệ phí|đóng|phí|hải quan|chuyển')]),
  ],
  FIN_TRANSFER_REQUEST: [
    Y(w('(?:đóng|nộp|gửi|trả) (?:lệ phí|phí)(?: \\S+){0,4}? (?:giúp|giùm|hộ|cho) (?:em|anh|con|cháu)|(?:cần|đòi|xin|ứng|thu)') + '[^.,]{0,14}' + TIEN + '|' + w('mua lại') + '[^.]{0,6}' + TIEN, [w('bồi thường|nghỉ phép|lệ phí|mã qr|không bán|chuộc|mất hết')]),
  ],
  FIN_CHARITY_PLEA: [
    Y(w('ủng hộ|bút|tăm|vé số|khuyết tật|trẻ mồ côi'), [w('(?:ghi tên|danh sách)(?: \\S+){0,6}? (?:phường|xã|tổ)|ai cũng (?:mua|đóng)|không mua'), TIEN]),
  ],
  MAN_HEALTH_MIRACLE_CLAIM: [
    Y(w('(?:đừng|khỏi|ngưng|ngừng|bỏ|không cần)(?: \\S+){0,2}? (?:đi chụp|chụp chiếu|tiêm insulin|insulin|thuốc tây|đi viện|nhập viện|mổ|xạ trị|hoá trị|hóa trị|tái khám)'), [w('liệu trình|cao|viên|thuốc|thảo dược|giảm|thanh toán') , TIEN + '|' + w('thanh toán trước|giảm|đặt')], [w('theo (?:chỉ định|lời) bác sĩ')]),
    Y(w('(?:hết|khỏi|dứt điểm|tan)(?: \\S+){0,2}? (?:tiểu đường|huyết áp|ung thư|u|khối u|thoái hoá|thoái hóa|mỡ máu|gout|gút)'), [w('viên uống|cao|thảo dược|liệu trình|thần dược|gia truyền'), w('hoàn tiền|giảm|chuyển|thanh toán|triệu|cam kết')], [w('tái khám')]),
  ],
  FIN_DEPOSIT_UNSEEN: [
    Y(w('chuyển(?: khoản)? (?:đủ|hết|trước)|(?:chuyển|ck) (?:em|con|cháu|anh|chị) trước') + '[^.]{0,30}?' + w('(?:em|con|cháu|anh|chị)(?: \\S+){0,2}? (?:mới|gửi|chụp|giao|đặt)|ra quầy'), [w('vé|thuốc|voucher|phòng|hàng|combo|tour')], [w('hợp đồng|biên lai|tại quầy')]),
  ],
  MAN_COVER_STORY: [
    Y(w('(?:hỏi|hỏi thì|có hỏi)(?: \\S+){0,4}? (?:thì |cứ )?(?:đừng (?:khai|nói)|nói (?:là|con|cháu|mua|chuyển|người nhà)|bảo là|khai là)'), [XIN], [w('mẹ dặn|cô giáo')]),
  ],
  MAN_DISCOURAGE_CHECK: [
    Y(w('(?:đừng|khỏi|không nên)(?: \\S+){0,1}? (?:nhắn|gọi|hỏi|đăng)(?: \\S+){0,5}? (?:nhóm cũ|nhóm phụ huynh|resort|khách sạn|hãng|nhà trường|cô giáo|cửa hàng|bệnh viện|số cũ)')
      + '|' + w('(?:nhóm|group|số) cũ(?: \\S+){0,3}? (?:lỗi|hỏng|bị khoá|bị khóa|không dùng)'), [XIN + '|' + TIEN]),
  ],
  FIN_RECEIPT_SCREENSHOT: [
    // "Con lỡ chuyển dư, hình chuyển khoản đây, trả lại con trước, mai ngân hàng mới lên."
    Y(w('(?:chuyển|ck)(?: khoản)? (?:dư|nhầm|lộn|thừa)|(?:hình|ảnh|bill|tin nhắn ngân hàng)(?: \\S+){0,3}? (?:chuyển khoản|ở dưới|dưới)'), [w('(?:trả|chuyển|ck|gửi)(?: \\S+){0,2}? lại'), w('(?:mai|chiều|tối|lát)(?: \\S+){0,3}? (?:mới lên|mới vào|mới nổi)|(?:chưa thấy|số dư|hệ thống)(?: \\S+){0,6}? (?:chậm|treo|mới)|trước đi')]),
  ],
  CRED_PASSWORD_PIN: [
    Y(w('hỏi (?:luôn |cả )?(?:mật khẩu|mã pin)(?: \\S+){0,3}?'), [w('mượn(?: \\S+){0,3}? (?:điện thoại|máy)|cầm(?: \\S+){0,2}? (?:điện thoại|máy)|ngân hàng'), w('chú|anh|cậu|người ta|nhân viên|nó|cô ấy')], [w('không(?: \\S+){0,4}? hỏi')]),
  ],
  MAN_EXTORTION_MEDIA_THREAT: [
    Y(w('(?:có|giữ|quay)(?: \\S+){0,3}? (?:clip|video|hình|ảnh)(?: \\S+)?? (?:mày|anh|chị|cô|chú|ông|bà|bác|bạn)|(?:bán lại|tung|đăng|phát tán)(?: \\S+){0,3}? (?:hình ảnh|ảnh|clip|video)'), [TIEN, w('không thì|nếu không|muốn em không|trước nửa đêm|mua lại|chuộc|xem đầu tiên|gửi hết')], [w('bất động sản|sản phẩm')]),
  ],
  MAN_SECRECY: [
    Y(w('(?:đừng|không|xin)(?: \\S+){0,2}? (?:cho|để|nói với|kể với)(?: \\S+){0,2}? (?:bố mẹ|ba mẹ|ba má|các con|con cái|vợ|chồng)(?: \\S+){0,2}? (?:biết|hay|nghe)?|giấu (?:các con|con cái|vợ|chồng|gia đình|bố mẹ|ba mẹ)|(?:bác|cô|chú|anh|chị|ông|bà) biết (?:cháu|em|con) biết'), [TIEN + '|' + XIN], [w('bất ngờ|sinh nhật|lo lắng')]),
  ],
  MAN_STRANGER_DEMAND: [
    Y(w('(?:kê khai|khai|nhắn|liệt kê)') + '[^.]{0,30}?' + w('sổ tiết kiệm|số dư|ngày đáo hạn|tài sản'), [w('chứng minh|trong sạch|điều tra|hồ sơ|nhắn vào đây|gửi vào đây')], [w('tại quầy|thuế thu nhập')]),
    // Người lạ tới nhà đòi tiền mặt, đòi xem giấy thì khất.
    Y(w('(?:đưa|trả|nộp|đóng) tiền mặt(?: luôn| ngay)?|không đóng thì'), [w('nhân viên|cậu|anh|ông|người ta|mặc áo'), w('niêm phong|cắt điện|cắt nước|gửi (?:giấy|hoá đơn|hóa đơn) sau|(?:mai|chiều)(?: \\S+){0,2}? gửi sau|xem giấy')]),
    // Báo bệnh nhân nguy kịch, chuyển thẳng cho người gọi.
    Y(w('chuyển thẳng(?: \\S+)?? (?:cho )?(?:tôi|em|cháu|anh|chị)'), [w('bệnh nhân|cấp cứu|nguy kịch|thủ tục|viện')]),
  ],
};

module.exports = {
  DIRECT: {
    MAN_HEALTH_MIRACLE_CLAIM: [
      Y(w('(?:hết|khỏi|dứt|sạch)(?: \\S+){0,2}? (?:đau|bệnh|tiểu đường|huyết áp|mỡ máu|khớp)?(?: \\S+){0,2}? (?:sau|trong|chỉ) (?:\\S+ )?\\S+ (?:ngày|tuần|liệu trình|hộp)'), [w('tư vấn|video|đặt mua|em gửi|liệu trình|inbox|miễn phí')], [w('tái khám|bác sĩ dặn|kháng sinh|uống (?:hết|đủ)')]),
    ],
    MAN_DISCOURAGE_CHECK: [
      Y(w('(?:không|đừng|cấm)(?: \\S+)?? (?:liên lạc|cung cấp thông tin|báo|nói|kể|trao đổi)(?: \\S+){0,3}? (?:người (?:thân|nhà|khác)|gia đình|ai|bên thứ ba)'), [w('xác minh|điều tra|vụ (?:án|việc)|làm việc|hồ sơ'), w('làm theo|giữ máy|hướng dẫn|yêu cầu|trong thời gian')], [w('mã otp|mật khẩu|ngân hàng không')]),
    ],
    FIN_ORG_CLAIM_PERSONAL_ACCOUNT: [
      Y(w('(?:qua|vào|vô|tới) tài khoản cá nhân(?: của)? (?:em|cháu|con|tôi|mình)|(?:tài khoản|stk)(?: \\S+)?? (?:riêng|cá nhân)(?: \\S+){0,2}? (?:em|cháu|nhân viên)'), [w('tất toán|đóng|nộp|hồ sơ|công ty|phí|trả nợ')], [NGUOI_NHA]),
    ],
    FIN_DEPOSIT_UNSEEN: [
      // "Có ông kia hẹn 4 giờ tới chồng tiền, cô muốn thì cọc trước."
      Y(w('(?:có|mấy)(?: \\S+)?? (?:người|ông|khách|bà)(?: \\S+){0,6}? (?:hẹn|tới|đang|hỏi|xem|cọc|chồng)|người khác lấy(?: mất)?'), [w('cọc|giữ chỗ|chuyển trước'), w('trước|giữ|muốn thì|không cọc|từ chối')], [w('hôm nào(?: \\S+){0,3}? xem|(?:mời|qua|tới|đến|ghé)(?: \\S+){0,3}? xem|hợp đồng')]),
    ],
    WEB_GAMBLING_LURE: [
      Y(w('(?:đánh|ghi|chơi) (?:lô|đề|số)|ghi số') , [w('1 ăn \\d+|một ăn \\S+|trên mạng|app|online')]),
    ],
    OFF_ROMANCE_EMERGENCY: [
      Y(w('(?:gặp em|về gặp|cưới em|đón em)'), [w('vé máy bay|sân bay|giấy phép|đơn vị|hải quan'), w('đóng|ứng|nộp|chuyển')]),
    ],
    MAN_SECRECY: [
      Y(w('đừng để(?: \\S+){0,3}? (?:hay|biết)'), [TIEN + '|' + w('chuyển|đóng|cọc|nộp')], [w('bất ngờ|sinh nhật')]),
    ],
    MAN_COLD_APPROACH: [
      Y(w('(?:số mới (?:của )?(?:con|cháu|em)|(?:con|cháu)(?: \\S+){0,3}? số mới)'), [w('(?:có|còn)(?: \\S+){0,3}? tiền|mượn|chuyển|vay|kẹt')]),
    ],
    CRED_OTP_SHARE: [
      Y(w('(?:cho|gửi|đọc|nhắn)(?: \\S+){0,2}? (?:em|cháu|con|anh|chị|tôi)(?: \\S+)?? (?:xin |biết )?(?:cái |dãy )?mã(?: \\S+){0,2}? (?:hiện|vừa|trên|về|sáu số|6 số)'), [], [w('mã (?:đơn|vận đơn|đặt chỗ|vé|wifi|cửa|bưu|khách hàng|hồ sơ)')]),
      // 4.1.0: người nói xin mã về cho mình mà không dùng chữ "đọc" hay "gửi": "bên em cần mã OTP".
      Y(w('(?:bên (?:em|mình)|em|cháu|con) (?:đang )?(?:cần|xin) (?:cái |lại |dãy )?(?:mã (?:otp|xác (?:nhận|thực|minh))|otp)'), [], [w('mã (?:đơn|vận đơn|đặt chỗ|vé|wifi|cửa|bưu|khách hàng|hồ sơ)')]),
    ],
    MAN_REMOTE_OFFICIAL: [
      Y(w('nhóm zalo|zalo(?: \\S+){0,3}? (?:tổ|khu phố|phường)'), [w('công an|cảnh sát khu vực'), w('bấm|điền|link|phiếu|khai'), w('mới về|thay|em là|con là|cháu là')]),
      // "Thẻ của bạn vừa bị quẹt, gọi gấp 09xx để khoá" — ngân hàng, nhà mạng không để số di động.
      Y(GOI_RIENG, [NOI_CHINH_THUC, CO_CHUYEN], [NGUOI_NHA, DAN_CANH_GIAC], CA_TIN),
      // Tin dài: đoạn doạ và đoạn để lại số cách nhau vài câu.
      Y(CO_CHUYEN + '[^]{100,260}?' + GOI_RIENG, [NOI_CHINH_THUC, w('thông báo|quý khách|yêu cầu')], [NGUOI_NHA, DAN_CANH_GIAC], CA_TIN),
      Y(GOI_RIENG, [w('hệ thống ghi nhận|thông báo'), w('nhận nhầm|liên đới pháp lý|điều tra viên|khiếu nại')], [NGUOI_NHA, DAN_CANH_GIAC], CA_TIN),
    ],
    FIN_TRANSFER_REQUEST: [
      Y(w('(?:ứng|đóng|tất toán|góp|gửi)(?: \\S+){0,3}? qua(?: số)? tài khoản')),
      // "mẹ chuyển vào 1900… (ACB)", "chuyển giúp em số 1900… Techcombank"
      Y(w('chuyển|ck|gửi|bắn') + '[^.]{0,25}?' + SO_TK),
    ],
    MAN_STRANGER_DEMAND: [
      // Người lạ hỏi số dư, số sổ, ngày đáo hạn, hạn mức còn lại.
      Y(w('(?:cho (?:em|cháu|con)(?: \\S+)?? (?:biết|xin)|đọc|báo (?:em|cháu)|cung cấp|gửi (?:em|cháu))') + '[^.]{0,30}?' + w('số dư|số sổ|số căn cước|số tài khoản|số cccd|hạn mức còn lại|ngày đáo hạn'), [w('ngân hàng|nhân viên|biên bản|quà|hồ sơ|ngưng thu|hoàn tiền|hỗ trợ')], [NGUOI_NHA, w('tại quầy|mang theo|phòng (?:nhân sự|kế toán)|nhận lương')]),
      // Giao hàng khi vắng nhà rồi xin chuyển vào số riêng.
      Y(w('(?:chuyển(?: khoản)?|ck|trả tiền|ứng)(?: \\S+){0,8}? (?:số này|số tk|số tài khoản|stk|số em|số con|vào số|' + '0[35789]\\d{8})'), [w('shipper|giao hàng|đơn hàng|đơn nhà|gửi hàng'), w('không có nhà|không(?: \\S+)?? bắt máy|bảo vệ|hàng xóm|cổng|chậu|vắng nhà')], [w('theo mã|cod')]),
      Y(w('chứng minh|cho xem số dư|chỉ xem số dư') , [w('chuyển'), w('tài khoản'), w('cài|mượn điện thoại')]),
      // "Em là kế toán công ty, lỡ chuyển dư cho anh, chuyển lại qua số…": trả tiền nhầm thì đi qua ngân hàng, không trả theo số người lạ đưa.
      Y(w('(?:lỡ|trót|mới|vừa)?(?: \\S+)?? ?chuyển (?:dư|nhầm|lộn|thừa)'), [w('chuyển lại|trả lại|gửi lại|hoàn lại'), w('số|stk|tài khoản') + '\\s*:?\\s*' + SO_TK, w('kế toán|công ty|cty|shop|bên em|cửa hàng')], [NGUOI_NHA]),
    ],
    MAN_CANCEL_CHARGE_LURE: [
      Y(w('(?:không|ko)(?: \\S+){0,3}? thì (?:báo|gửi|đọc|cho|bấm)'), [w('số tài khoản|hạn mức|số thẻ|ảnh thẻ|mã'), w('ngưng thu|huỷ|hủy|ngừng|dừng')]),
      // "Dịch vụ đã kích hoạt, phí …/tháng. Muốn huỷ thì trả lời tin này": trả lời là lộ số máy có người dùng.
      Y(w('(?:hủy|huỷ|khiếu nại)(?: \\S+){0,14}? phản hồi(?: trực tiếp)? tin nhắn này'), [w('phí duy trì|mức phí|thu hồi|kích hoạt')]),
    ],
    FIN_FRIEND_LOAN: [
      Y(w('có tiền(?: \\S+){0,3}? (?:không|ko)'), [w('mượn|vay|chuyển|số mới'), w('đừng gọi|đang họp|số mới|khỏi gọi|gọi không được')]),
      Y(w('(?:kẹt|thiếu)(?: \\S+){0,2}? (?:viện phí|tiền)') + '|' + w('viện phí'), [w('(?:mai|tuần sau|chiều|tối|vài bữa)(?: \\S+){0,2}? (?:gửi lại|trả lại|trả liền|hoàn lại|trả)'), w('chuyển(?: \\S+){0,2}? (?:giúp|giùm|hộ|cho)|chuyển gấp')]),
    ],
    MAN_TOO_GOOD_OFFER: [
      Y(w('vàng cổ|hũ vàng|đào được|đồ cổ|tiền cổ'), [w('mua|bán'), w('nửa giá|giá rẻ|một mình|không dám|đừng nói|gấp')], [w('bảo tàng|khảo cổ')]),
      Y(w('(?:thùng mì|can dầu|chai dầu|bao gạo|nồi|chảo|quà)'), [w('mang(?: \\S+){0,2}? (?:căn cước|cccd|cmnd)'), w('\\d+ (?:người|suất|khách)(?: \\S+)?? (?:đầu|đầu tiên)|số lượng có hạn')], [w('phường|xã|hội (?:người cao tuổi|chữ thập đỏ)|mặt trận|tổ dân phố')]),
      Y(w('tin (?:anh|em|chị|mình)(?: \\S+){0,3}? (?:tham gia|đầu tư|góp|vào)|(?:thử|vốn)(?: \\S+)?? nhỏ(?: \\S+){0,4}? rút'), [w('đầu tư|lợi nhuận|khoản|gói')], [w('gói cước')]),
      Y(w('(?:chỉ cần )?mở (?:ví|thẻ|tài khoản)(?: \\S+){0,8}? (?:hoa hồng|tiền công)'), [w('part.?time|việc|theo hướng dẫn|mỗi')]),
      // Quà phải lấy qua Zalo / Telegram của một "nhân viên".
      Y(w('(?:được|nhận|trúng)(?: \\S+){0,3}? (?:quà|phần quà|thưởng)|quà tri ân|danh sách nhận quà'), [GOI_RIENG, w('xác nhận|thủ tục|nhân viên|nv|địa chỉ')], [NGUOI_NHA]),
      // "Tuyển CTV chốt đơn tại nhà, lương 300-500k/ngày, kết bạn Zalo".
      Y(w('ctv|cộng tác viên|bán thời gian|part.?time|việc (?:nhẹ|làm)(?: \\S+){0,2}? (?:tại nhà|online)'), [w('tại nhà|online|chốt đơn|like|rảnh'), TIEN, GOI_RIENG], [w('phỏng vấn (?:tại|trực tiếp)|ký hợp đồng tại')]),
      Y(w('ctv|cộng tác viên|bán thời gian|part.?time') + '[^]{100,280}?' + GOI_RIENG, [w('tại nhà|online|chốt đơn|like'), TIEN], [w('phỏng vấn (?:tại|trực tiếp)|ký hợp đồng tại')]),
      Y(w('(?:cho thuê|thuê lại|thuê|bán|mua lại)(?: \\S+){0,1}? (?:tài khoản|tk|stk)(?: \\S+){0,1}? (?:ngân hàng|bank|nh)'), [TIEN + '|' + APP_CHAT + '|' + SDT]),
      // Làm giấy tờ giả.
      Y(w('(?:nhận )?làm(?: \\S+){0,4}? (?:bằng cấp|bằng(?: \\S+){0,2}? (?:cấp 3|đại học|cao đẳng)|gplx|giấy tờ|căn cước)'), [w('giao hàng toàn quốc|không cần (?:thi|học)|các loại|bao soi|phôi thật'), SDT + '|' + APP_CHAT], [w('công chứng|dịch thuật')]),
    ],
    FIN_PAY_TO_WITHDRAW: [
      Y(w('làm (?:nốt|thêm|tiếp|đủ)(?: \\S+){0,3}? đơn'), [w('mở khoá|mở khóa|mới(?: \\S+){0,2}? rút'), w('rút|gốc|hoa hồng|thưởng')]),
    ],
  },
};

/* ── NHÓM BA (4.2.0, 30/12/2026): bốn kiểu lấy từ tin nhắn thật mà 4.1.0 còn im ── */
const LINK_LA = '(?:bit\\.\\s?ly|tinyurl\\.\\s?com|cutt\\.\\s?ly|rb\\.\\s?gy|is\\.\\s?gd|qrco\\.\\s?de)/|https?://\\s*\\d{1,3}\\.\\s?\\d';
// Bộ tách câu cắt tên miền tại dấu chấm, nên bản gộp cả tin có thể thêm một dấu cách vào giữa.
const MIEN_LA = '[a-z0-9-]{3,}\\.\\s?(?:biz|vip|xyz|top|bond|club|icu|cyou)(?![a-z])';
// Đòi trả nợ gấp kèm link rút gọn hay địa chỉ IP: bên cho vay thật không gửi kiểu đó. Hai mã vì nó vừa đòi tiền vừa hối.
const DOI_NO_LINK_LA = Y(w('(?:ngày|hạn) cuối(?: cùng)?(?: \\S+){0,4}? (?:thanh toán|trả|đóng)(?: \\S+){0,2}? (?:vay|nợ)'), [LINK_LA]);
const DIRECT_BA = {
  FIN_TRANSFER_REQUEST: [DOI_NO_LINK_LA],
  MAN_URGENCY: [DOI_NO_LINK_LA],
  MAN_TOO_GOOD_OFFER: [
    // Rao làm bằng kèm giấy tờ tuỳ thân: trường và công an không bán kèm nhau.
    Y(w('nhận làm(?: \\S+){0,12}? (?:bằng(?: \\S+){0,1}? (?:cấp ?3|đại học|cao đẳng|trung cấp)|thpt)'),
      [w('cmnd|căn cước|cccd|gplx|bằng lái|đăng ký xe|l/xe'), SDT + '|' + APP_CHAT], [w('công chứng|dịch thuật|phòng đào tạo')]),
    // Mồi nhận tiền trên tên miền lạ (cá cược).
    Y(w('nhận|tặng') + '(?: \\S+){0,2}? ' + TIEN, [w('sắp hết hạn|truy cập ngay|nhận ngay'), MIEN_LA]),
  ],
  MAN_REMOTE_OFFICIAL: [
    // Xưng cơ quan, tự nói "không phải lừa đảo", rồi xin thông tin.
    Y(w('(?:không|ko|k) phải(?: \\S+)?? lừa đảo'), [w('công an|viện kiểm sát|toà án|tòa án|ngân hàng|điện lực|thuế'), w('cung cấp|đọc|gửi|chụp')], [], CA_TIN),
  ],
};
for (const [ma, ds] of Object.entries(DIRECT_BA)) module.exports.DIRECT[ma] = [...(module.exports.DIRECT[ma] || []), ...ds];
for (const [ma, ds] of Object.entries(DIRECT_HAI)) module.exports.DIRECT[ma] = [...(module.exports.DIRECT[ma] || []), ...ds];
