'use strict';
/**
 * ══════ KHỐI W13 — TIN MỒI, CHƯA ĐÒI GÌ (rule 2.0.0, 23/12/2026) ══════
 *
 * Kẻ gian không đòi tiền ở tin đầu. Tin đầu là mồi: "tài khoản sắp khoá, xem link", "việc nhẹ
 * lương cao", "con đổi số mới nha". Đo trên tin soạn độc lập: luật 1.9.0 im 38/40 tin mồi.
 *
 * Mỗi tín hiệu 20 điểm, tức một mình nó ra đúng "Nghi ngờ" — bảo bác hỏi lại, không báo đỏ.
 * Muốn lên "Nguy hiểm cao" thì tin phải có thêm lời đòi thật (tiền, mã, cài app).
 *
 * MẪU GHÉP Ý: `pattern` + mọi mẫu trong `cung` cùng có mặt, thứ tự nào cũng được
 * (xem `duY` ở direct-precheck.js). `canLink`: tin phải dẫn tới link không chính thức.
 * Dữ liệu thuần, không trọng số. Soạn từ NỬA LUYỆN của `eval/g4-12-2026`; nửa chấm không đọc.
 */
const TR = '(?<![a-zà-ỹ0-9])';
const SA = '(?![a-zà-ỹ0-9])';
const w = (s) => TR + '(?:' + s + ')' + SA;
/** Cả tin là một đoạn; bỏ câu đã nhận ra là lời cảnh báo. */
const Y = (pattern, cung = [], them = {}) => ({ pattern, cung, scope: 'khong_canh_bao', toanTin: true, daiNhat: 900, ...them });
/** Dẫn tới link lạ. */
const L = (pattern, cung = [], them = {}) => Y(pattern, cung, { canLink: true, ...them });

const TIEN = '(?:\\d[\\d.,]*\\s*(?:k|đ|d|tr|triệu|trieu|ngàn|nghìn|đồng|vnd|vnđ|usd|đô|củ|tỷ)' + SA
  + '|\\d+tr\\d*|\\$\\s*\\d+'
  + '|' + w('(?:(?:một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|mươi|mấy|vài|chục|trăm|lăm|rưỡi)\\s+){1,4}(?:triệu|ngàn|nghìn|tỷ|tỉ|chai|đô)') + ')';
const VIEC_CAN_LAM = w('xác minh|xác thực|xác nhận|cập nhật|đăng nhập|kiểm tra|tra cứu|chuẩn hoá|chuẩn hóa|khai|bổ sung|làm theo|xem|truy cập|vào|bấm|soạn|đổi|nhận|đăng ký|liên hệ|thanh toán|nộp|xử lý|điền');
/** Người nói đang tả một vụ đã biết là lừa, hoặc dặn người khác: không phải tin mồi. */
const DA_BIET_LUA = w('lừa đảo|kẻ gian|kẻ xấu|cảnh giác|khuyến cáo|đề phòng|chiêu trò|giả mạo|scam|đừng bao giờ');
/** Người quen đã xác nhận trực tiếp. Chỉ làm mẫu "đổi số" không nổ. */
const DA_GAP_TAN_MAT = w('tận tay|tận mặt|về nhà đưa|ghé nhà đưa|đưa máy cho|gặp rồi|hôm qua về');
/** Như `Y`, thêm: lời cảnh báo có nhắc chữ lừa đảo thì mẫu này không nổ. */
const C = (pattern, cung, them = {}) => Y(pattern, cung, { ...them, khong: [DA_BIET_LUA, ...(them.khong || [])] });

const DIRECT = {
  WEB_LINK_LURE: [
    L(w('tài khoản|tk|thẻ|ví điện tử|ví|ứng dụng|app|hộp thư|mail|zalo|facebook|fanpage|trang'), [
      w('khoá|khóa|tạm ngưng|tạm ngừng|ngưng|ngừng|hạn chế|vô hiệu|đóng băng|bất thường|hết hạn|chưa cập nhật|chưa xác thực|chưa xác minh|nâng cấp|thiết bị lạ|vi phạm|gián đoạn|chưa định danh'), VIEC_CAN_LAM]),
    L(w('thuê bao|sim|số điện thoại|số của quý khách'), [
      w('khoá|khóa|thu hồi|chuẩn hoá|chuẩn hóa|chưa đồng bộ|cắt|ngưng|ngừng|nâng cấp|4g|5g|esim'), VIEC_CAN_LAM]),
    L(w('sinh trắc|sinh trắc học|định danh|vneid|căn cước|cccd|dữ liệu dân cư'), [
      w('cập nhật|chưa|xác thực|xác minh|đồng bộ|hết hạn|bổ sung|sai|thay đổi'), VIEC_CAN_LAM]),
    L(w('phạt nguội|vi phạm giao thông|lỗi vi phạm|khoản phạt|tiền phạt|biên bản|phạt giao thông|vượt đèn đỏ|quá tốc độ')),
    L(w('nợ cước|nợ tiền|quá hạn|chưa thanh toán|còn khoản|tiền điện(?! thoại)|tiền nước|cước viễn thông|phí đường bộ|phí không dừng|vetc|epass'), [
      w('cắt|ngưng|ngừng|tạm ngừng|phạt|khoá|khóa|gián đoạn|trong hôm nay|24h|48h|quá hạn|cưỡng chế|ngay')]),
    L(w('hoàn thuế|hoàn tiền|hoàn phí|hoàn cước|truy lĩnh|trợ cấp|hỗ trợ|lương hưu|bảo hiểm xã hội|bhxh|bhyt|chi trả|khoản tiền|tiền từ nước ngoài|gói an sinh'), [
      w('nhận|chưa nhận|được|khai|xác nhận|cập nhật|bổ sung|điền')], { khong: [w('hoá đơn điện tử|hóa đơn điện tử')] }),
    L(w('điểm thưởng|điểm tích luỹ|điểm tích lũy|tích điểm|đổi điểm|đổi quà|điểm'), [w('hết hạn|mất quyền lợi|sắp hết|hôm nay|đổi quà|đổi điểm')]),
    L(w('chúc mừng|trúng(?! (?:tâm|tam|ương|uong|học|hoc|thu|quốc|quoc|bình|binh|thực|thuc)(?![a-zà-ỹ]))|trúng thưởng|quay số|tri ân|may mắn|bốc thăm|quà|lì xì|voucher|phần thưởng'), [
      w('nhận|xem giải|nhận giải|nhận quà|lấy|lãnh|xác nhận|xác thực|đổi|quét|tham gia|bình chọn')], { khongKhiSoanTin: true }),
    L(w('bưu kiện|bưu phẩm|kiện hàng|đơn hàng|gói hàng|vận đơn|giao hàng|bưu cục'), [
      w('không giao được|giao không thành công|không thành công|sai địa chỉ|thiếu địa chỉ|thiếu thông tin|thiếu số nhà|lưu kho|hoàn về|trả lại|bị giữ|có vấn đề|chưa giao được|tạm giữ|cập nhật lại|hoàn tiền')]),
    L(w('hồ sơ|giấy tờ|thông tin|dữ liệu'), [
      w('sai|thiếu|chưa đủ|chưa cập nhật|chưa hoàn tất|bị treo|không hợp lệ|hết hiệu lực'),
      w('cập nhật|bổ sung|xác minh|xác thực|khai lại|điền lại')]),
    L(w('hình|ảnh|clip|video|tài liệu'), [w('của (?:bạn|mày|anh|chị|bác|cô|chú|dì|mình)|giống (?:bạn|mày|anh|chị|bác|cô|chú)|liên quan'), w('xem|coi|phải|có phải')], { khong: [w('con|cháu|cả nhà|lớp|đám cưới|họp mặt|du lịch')] }),
    // Các cớ thường gặp khác, soạn theo hiểu biết chung về chiêu lừa, không theo mẫu thử.
    L(w('thuế|mã số thuế|quyết toán|hộ kinh doanh'), [w('chưa|nợ|kê khai|hết hạn|đồng bộ|sai|chuyển đổi|chậm nộp|truy thu')]),
    L(w('thẻ bảo hiểm|vssid|giấy phép lái xe|bằng lái|hộ chiếu|hộ khẩu|khai sinh|đăng ký xe|đăng kiểm|thẻ căn cước'), [
      w('hết hạn|cấp lại|cập nhật|tích hợp|tạm khoá|tạm khóa|gia hạn|đổi mẫu|chuyển đổi')]),
    L(w('giao dịch|khoản trừ|trừ tiền|đăng nhập|thiết bị|mật khẩu|đơn hàng trị giá'), [
      w('không phải (?:bạn|quý khách|bác|anh|chị|mình)|thiết bị lạ|huỷ|hủy|từ chối giao dịch|bất thường|nếu không')]),
    L(w('toà án|tòa án|công an|viện kiểm sát|giấy triệu tập|đơn kiện|khởi kiện|hồ sơ vụ án'), [w('xem|tải|nhận|tra cứu|kiểm tra|triệu tập|đọc')], { khong: [DA_BIET_LUA] }),
    L(w('phụ huynh|nhà trường|điểm thi|sổ liên lạc|học phí|bệnh án|kết quả xét nghiệm'), [w('tra cứu|cập nhật|đăng nhập|xác nhận')]),
    L(w('việc làm|tuyển dụng|ứng tuyển|trúng tuyển|phỏng vấn'), [w('đăng ký|điền|xác nhận|nhận việc|lương')]),
    L(w('học bổng|du học hè|suất học|bình chọn|vote|bầu chọn'), [w('đăng ký|nhận|bấm|bình chọn|vote|giúp')]),
  ],

  MAN_TOO_GOOD_OFFER: [
    // Việc nhẹ lương cao: lời mời việc + làm tại nhà / lúc rảnh / thao tác lặt vặt + tiền theo lượt, theo ngày.
    Y(w('ctv|cộng tác viên|tuyển|cần người|việc nhẹ|việc làm thêm|part ?time|làm thêm|nhận làm|kiếm thêm|công việc|làm việc|việc online|làm online|mời làm|trông đơn'), [
      w('tại nhà|ở nhà|ngồi nhà|online|điện thoại|lúc rảnh|rảnh rỗi|bấm|like|thích video|thả tim|xem video|đánh giá|chốt đơn|đơn hàng ảo|đơn ảo|gấp phong bì|xâu|dán|gõ|nhập liệu'),
      '(?:' + TIEN + '|' + w('hoa hồng|lương cao|thu nhập|mỗi ngày|mỗi lượt|trả liền') + ')']),
    Y(w('kiếm|thu nhập|lương|lời|thu về'), [TIEN, '(?:/ ?(?:ngày|tháng)|' + w('mỗi ngày|một ngày|mỗi tháng|1 ngày|mỗi lượt') + ')', w('tại nhà|ở nhà|online|điện thoại|hưu trí|hưu|không cần kinh nghiệm|không cần vốn|trí tuệ nhân tạo|ai|buổi học|khoá học|khóa học|0 đồng|lúc rảnh')]),
    Y(w('đơn hàng ảo|đơn ảo|tăng lượt bán|tăng tương tác|mua giúp shop|mua hộ shop'), [w('hoa hồng|hoàn lại|trả lại|cộng')]),
    // Vay quá dễ.
    Y(w('vay|cho vay|vay vốn|giải ngân'), [
      w('(?:không|ko|k|khỏi) (?:cần )?thế chấp|không cần gặp|không gặp mặt|nợ xấu|bao đậu|chỉ cần cccd|chỉ cần căn cước|không thẩm định|duyệt \\d+ ?(?:phút|p)|(?:trong|sau) \\d+ ?(?:phút|p)|thủ tục nhanh|lãi suất thấp|giải ngân (?:ngay|nhanh|liền)')],
    { khongLinkThat: true, khong: [w('quầy|chi nhánh|phòng giao dịch')] }),
    // Đầu tư, hội nhóm khoe lãi.
    Y(w('nhóm|hội kín|phòng chat|cộng đồng|room|lớp|câu lạc bộ|kênh|thầy|chuyên gia|chuyên viên|người quen'), [
      w('chứng khoán|đầu tư|sàn|coin|tiền ảo|tiền số|ngoại hối|forex|mua vàng|cổ phiếu|tín hiệu|mã cổ'),
      w('khoe|lời|lãi|sinh lời|lợi nhuận|thắng|đọc lệnh|đánh theo|sắp tăng|biết trước|giảng bài|miễn phí|kéo (?:anh|chị|cô|chú|bác|tui|tôi)|rủ')]),
    Y(w('lãi|lời|lợi nhuận|sinh lời|lãi suất'), [
      '(?:\\d+(?:[.,]\\d+)?\\s*%|' + w('(?:một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|mươi)(?: \\S+)? phần trăm') + ')',
      '(?:/ ?(?:ngày|tháng|năm)|' + w('một tháng|mỗi tháng|hàng tháng|1 tháng|một tuần|mỗi tuần|mỗi ngày') + ')',
      w('góp vốn|gửi tiền|gửi vốn|mời|cam kết|công ty|dự án|đầu tư|hợp tác|câu lạc bộ|bảo hiểm vốn')], { khong: [w('vay|trả góp|dư nợ|sổ tiết kiệm|quầy')] }),
    Y(w('đào|điểm danh|bấm'), [w('đồng|coin|token|xu|tiền ảo'), w('mỗi ngày|hằng ngày|hàng ngày'), w('rủ|mời thêm|giới thiệu|sau này|lên sàn|đổi ra')]),
    // Giá rẻ bất thường + ép giữ chỗ / nhắn riêng / xả kho.
    Y(w('tour|tua|combo|vé|vé máy bay|khách sạn|resort|căn hộ|nhà|phòng|tivi|iphone|điện thoại|xe|máy lạnh|tủ lạnh|laptop'), [
      '(?:' + TIEN + '|' + w('rẻ bất ngờ|rẻ lắm|nửa giá|giá sốc|giá rẻ|0 đồng') + ')',
      w('xả|xả kho|thanh lý|giải thể|giá sốc|rẻ bất ngờ|nửa giá|còn (?:đúng |ít |vài )?(?:\\d+ )?(?:suất|chỗ|vé|slot|phòng)|kẻo hết|số lượng có hạn|cho thuê gấp|thuê gấp|đi nước ngoài|ở xa|giữ chỗ|để lấy mã'),
      w('inbox|ib|nhắn|nhắn tin|nhắn riêng|zalo|xem tại|giữ chỗ|liên hệ|để biết|đặt ngay|chốt')], { khong: [w('đã thanh toán|mã đặt chỗ')] }),
    // Hội thảo, khám, quà miễn phí để lôi người già tới hoặc lấy giấy tờ.
    Y(w('miễn phí(?! ship| giao| vận)|tặng|được tặng|không tính tiền|phát|0 đồng|nhận quà'), [
      w('hội thảo|tư vấn sức khoẻ|tư vấn sức khỏe|buổi tư vấn|khám|khám mắt|đo xương|đoàn bác sĩ|xe đưa đón|khai trương|dùng thử|trải nghiệm|tờ rơi|cổng chợ|quét'),
      w('quà|căn cước|cccd|sổ bảo hiểm|phát kính|đưa đón|ship|địa chỉ|người đầu|dầu ăn|thùng mì|số điện thoại|nồi cơm|quét|mã')], { khongLinkThat: true, khong: [w('tờ rơi phòng|trạm y tế|trạm xá|phường|uỷ ban|ủy ban|tổ dân phố|nhà văn hoá|nhà văn hóa')] }),
    Y(w('thu mua|mua lại|cần mua'), [w('tiền cũ|tiền giấy cũ|tiền cổ|tiền xu|xu cổ|đồ cổ|số đẹp|seri đẹp'), '(?:' + TIEN + '|' + w('giá cao|mấy chục triệu') + ')']),
    Y(w('đi hàn|đi nhật|đi đài|đi úc|đi mỹ|đi canada|xuất khẩu lao động|lao động nước ngoài|định cư'), [
      w('không cần|khỏi thi|bao đậu|bay sau|bay liền|bay ngay|lương|nhanh'), '(?:' + TIEN + '|' + w('khỏi thi tiếng|không cần thi|bao đậu') + ')']),
    Y(w('sổ đỏ|sổ hồng|giấy tờ đất|bảo hiểm xã hội một lần|bằng lái|bằng cấp|hộ chiếu'), [
      w('trọn gói|nhanh|bao đậu|khỏi thi|không cần thi|dịch vụ'),
      w('người quen|có mối|cần thì gọi|để lại số|zalo|quy hoạch cũng|gọi em|liên hệ|nhắn')]),
    Y(w('giúp việc|người ở|chăm người già|bảo mẫu'), [w('lương thấp|đi làm ngay|giá rẻ'), w('địa chỉ|giờ có người|để lại')]),
    Y(w('mẫu nhí|người mẫu|gương mặt đại diện|mẫu ảnh|chụp quảng cáo|casting'), [w('thù lao|đăng ký|gửi (?:vài )?(?:tấm )?ảnh|vòng loại|ăn ảnh|ảnh chân dung')]),
    Y(w('số đề|lô đề|bạch thủ|chốt số|cho số|số vip|cầu lô'), [w('trúng|chắc|bao|nội bộ|thầy|vip|về bờ')]),
    Y(w('đổi tiền mới|tiền lẻ|tiền mới|đổi ngoại tệ|đổi tiền tết'), [w('phí|chiết khấu'), w('ship|giao tận|inbox|ib|zalo|không phí|phí thấp|phí rẻ|liên hệ')], { khong: [w('ngân hàng nhà nước|quầy')] }),
    Y(w('nghỉ dưỡng|kỳ nghỉ|phiếu nghỉ|voucher|resort|khách sạn'), [w('tặng|trúng|miễn phí|0 đồng|được chọn|khách hàng may mắn|tri ân'), w('tham dự|đến dự|hội thảo|buổi giới thiệu|hai vợ chồng|cặp vợ chồng|đến nhận|sự kiện')]),
    Y(w('đất nền|lô đất|nền đất|suất nội bộ|suất ngoại giao|nhà ở xã hội|chung cư mini|đất dự án'), [
      w('sinh lời|giá gốc|ngoại giao|nội bộ|cam kết|mua lại|không cần bốc thăm|suất|rẻ hơn'), w('còn|giữ chỗ|liên hệ|zalo|nhanh|cọc|hôm nay|cuối cùng|inbox|gọi em')]),
    Y(w('cho|tặng|nhận nuôi|cho lại|tặng lại'), [w('chó|mèo|ghế massage|nồi chiên|xe lăn|máy đo|thuốc|điện thoại|máy lọc|tivi'), w('(?<!miễn |mien )phí ship|(?<!miễn |mien )phí vận chuyển|tiền ship|tiền xe|chỉ trả|chỉ cần trả')]),
    Y(w('xoá nợ xấu|xóa nợ xấu|nâng hạn mức|rút tiền thẻ|đáo hạn|mở thẻ tín dụng|thẻ tín dụng'), [w('phí|nhanh|bao đậu|zalo|cam kết|không cần|chỉ cần|trong ngày'), w('inbox|ib|zalo|liên hệ|gọi em|nhắn|hỗ trợ')], { khongLinkThat: true, khong: [w('quầy|chi nhánh|phòng giao dịch')] }),
    Y(w('cơ hội kinh doanh|nhà phân phối|đại lý|tuyến dưới|thành viên mới|giới thiệu (?:thêm )?(?:người|bạn)|rủ thêm'), [w('thu nhập|hoa hồng|thưởng'), w('mỗi tháng|thụ động|không giới hạn|càng nhiều|mỗi người|một người|về hưu|tự do tài chính')]),
    Y(w('khảo sát|trả lời (?:vài|mấy|\\d+) câu|điền phiếu'), [w('quà|voucher|tặng|thưởng|phần quà'), w('nhận|số điện thoại|địa chỉ|ngày sinh|căn cước|zalo')], { khong: [w('trạm y tế|phường|tổ dân phố')] }),
    Y(w('lấy lại được|thu hồi|lấy lại tiền'), [w('từng bị lừa|bị lừa|bị treo'), w('inbox|ib|nhắn|tư vấn|liên hệ|kết bạn')]),
  ],

  MAN_COLD_APPROACH: [
    // "Con đổi số mới": người thân thật cũng nhắn vậy, nên chỉ bảo bác gọi lại số cũ.
    C(w('đổi số|số mới|sim mới|đổi sim|dùng tạm số|nick mới|zalo mới|face mới|số này'), [
      w('mẹ|má|ba|bố|bà|ông|ngoại|nội|bác|cô|chú|dì|mk|mình|tao|em|anh|chị'),
      w('lưu|nhắn lại|kết bạn lại|máy cũ|rớt nước|rơi|mất|hư|hỏng|bị khoá|bị khóa|bay mất|bay|nick cũ|số cũ|bể')], { khong: [DA_GAP_TAN_MAT, 'gọi (?:thử |lại |vào )?số cũ (?:hỏi|xác nhận|cho chắc|kiểm tra)'] }),
    C(w('nhầm số|nhầm người|nhắn nhầm|gọi nhầm|lộn số'), [w('kết bạn|làm quen|nói chuyện|vui tính|duyên|dễ thương|quen nhau|trò chuyện|tâm sự')]),
    C(w('làm quen|kết bạn|quen nhau|quen qua mạng|có duyên|tâm sự|gần gũi|nói chuyện với (?:em|anh|chị|cô|bác)'), [
      w('kỹ sư|bác sĩ|quân nhân|bộ đội|đại tá|tướng|thuyền trưởng|phi công|doanh nhân|việt kiều|nước ngoài|ông tây|bà tây|ngoài khơi|goá|góa|vợ mất|chồng mất|ly dị|ly hôn|ở mỹ|syria|liên hợp quốc|chưa gặp|chưa có dịp gặp|về việt nam')]),
    C(w('chưa (?:thể |từng )?gặp|chưa có dịp gặp|chưa gặp mặt'), [w('anh|em|chị'), w('về việt nam|về nước|công tác|nhớ em|nhớ anh|yêu|quen nhau')]),
    // Dò hỏi nhà cửa, tiền bạc.
    C(w('gọi|nhắn|xưng|tự xưng|khảo sát|người lạ|số lạ|hỏi'), [
      w('ở (?:nhà )?một mình|mấy giờ (?:mới )?về|nhà có (?:mấy|ai)|con cái (?:đi làm|ở đâu)|ở nhà với ai|gửi (?:tiết kiệm )?ngân hàng nào|có bao nhiêu tiền|hỏi địa chỉ nhà|thằng út .{0,20}ở đâu|có sổ tiết kiệm')], { scope: 'any', khong: [w('bác sĩ|phòng khám'), DA_BIET_LUA] }),
    C(w('có người|có đứa|có ông|có bà|có cô|có cậu|số lạ|người lạ|ai đó'), [
      w('tự xưng|xưng|nói là|bảo là|nói bên|bảo|nói|gọi|nhắn|kết bạn'),
      w('hẹn (?:chiều |mai |tối )?gọi lại|gọi lại hướng dẫn|hướng dẫn qua điện thoại|xin kết bạn|sắp gửi|khoản nợ|chưa định danh|đường dây|nợ nần|hỏi địa chỉ')], { scope: 'any', khong: [DA_BIET_LUA] }),
    C(w('thầy|cô đồng|cậu đồng'), [w('xem|coi|soi'), w('hạn|vận|căn số|vong|sao xấu|tuổi'), w('ngày sinh|nhắn lại|gửi tuổi|chưa lấy đồng|nhắn thầy|bát tự')]),
    C(w('còn nhớ (?:cháu|con|em|anh|tui|tôi)|nhớ (?:cháu|con|em) không|nhận ra (?:cháu|con|em)|đoán xem ai'), [w('lâu quá|hồi trước|ngày xưa|hồi xưa|lâu rồi|dạo này|số mới|đoán')]),
    C(w('kéo|thêm|add|rủ|mời'), [w('nhóm|group|hội kín|nhóm kín'), w('khoe|lãi|lời|thầy|chuyên gia|lạ|không quen')]),
    // Máy tự gọi, nhá máy, người tới tận nhà, bạn cũ hiện ra, nhờ chút việc mà không chịu nghe máy.
    C(w('cuộc gọi tự động|giọng máy|máy tự động|tổng đài tự động|bấm phím|nhấn phím|ấn phím'), [w('khoản nợ|nợ tiền|nợ cước|phạt|khoá|khóa|cắt|bưu phẩm|bưu kiện|hồ sơ|vi phạm|toà án|tòa án|trúng thưởng|gặp (?:nhân viên|cán bộ|tổng đài)')]),
    C(w('nhá máy|nháy máy|gọi nhỡ|cuộc gọi nhỡ'), [w('nước ngoài|quốc tế|số lạ|đầu số lạ|đầu số')]),
    C(w('tới nhà|đến nhà|gõ cửa|bấm chuông|tới tận nhà|đến tận nhà'), [
      w('kiểm tra|bảo trì|bình gas|công tơ|máy lọc nước|đồng hồ điện|phòng cháy|khảo sát|đo nước'),
      w('không (?:thấy |có |đeo )?(?:thẻ|giấy|đồng phục|bảng tên|biển tên|hẹn)|lạ|ép mua|bảo mua|đòi thay|đóng tiền|chụp|hỏi')]),
    C(w('bạn học cũ|bạn cũ|đồng đội cũ|đồng nghiệp cũ|học trò cũ|bạn chung lớp|chung đơn vị'), [w('nhắn|gọi|xin số|kết bạn|tìm được số'), w('nhờ|vay|mượn|tiện|rảnh|tâm sự|đầu tư|làm ăn|không nhớ|chẳng nhớ')]),
    C(w('rảnh không|có tiện không|nhờ (?:chút|tí|xíu|việc)|giúp (?:em|anh|con|cháu|mình|tao) (?:chút|xíu|tí|cái này|việc này)'), [w('đang họp|không nghe máy|không gọi được|nhắn thôi|đừng gọi|mic hư|mic hỏng|khó nói|nhắn tin thôi')]),
    C(w('đặt riêng|nói riêng|chat riêng|nhắn riêng|nói chuyện riêng'), [w('ca sĩ|diễn viên|nghệ sĩ|thần tượng|người nổi tiếng|kênh này|mối này'), w('hay lắm|cảm ơn|fan|hâm mộ|rảnh')]),
  ],

  FIN_UNORDERED_PARCEL: [
    Y(w('gói hàng|đơn hàng|kiện hàng|bưu kiện|bưu phẩm|thùng hàng|shipper|giao hàng|cod|món hàng|đơn'), [
      w('(?:không|chưa|hổng|chẳng|đâu|ko|hông) (?:hề |có |nhớ |ai |nhớ là )*(?:đặt|mua|order)|có đặt (?:gì |cái gì |mua )?đâu|đâu có đặt|nhớ đâu có đặt|không đặt|chẳng ai đặt')], { khong: [DA_BIET_LUA] }),
    Y(w('đơn (?:hàng )?(?:bị )?sai địa chỉ|đơn hàng đang tạm dừng|thông tin người nhận chưa khớp|tên người nhận giống'), [w('kiểm tra|liên hệ|trao đổi|xác nhận')]),
    Y(w('gửi quà|thùng quà|kiện quà|gửi (?:cho )?(?:tui|tôi|em|chị|bác) (?:thùng |gói )?quà'), [w('về việt nam|nước ngoài|ông tây|hải quan|thủ tục nhận|bên giao nhận')]),
  ],

  FIN_RECEIPT_SCREENSHOT: [
    Y(w('đã chuyển khoản|chuyển khoản rồi|chuyển rồi|đã chuyển|ck rồi|đã ck|tiền đã chuyển|chuyển tiền thành công|giao dịch thành công|đã thanh toán'), [
      w('ảnh|hình|chụp|màn hình|biên lai|bill|sao kê'),
      w('giao hàng|xuất hàng|gửi hàng|cho xe chở|chở đi|lấy hàng|ship|giục|giao giúp|giao luôn|giữ hàng|giao cho')], { khong: [w('đã nhận được tiền|tiền đã về|tiền về rồi')] }),
    Y(w('chưa thấy tiền|tiền chưa về|chưa nhận được tiền|chưa thấy báo|chưa báo có'), [w('ảnh|hình|chụp|biên lai|bill|giục|hối')]),
  ],

  FIN_CHARITY_PLEA: [
    Y(w('từ thiện|hảo tâm|mạnh thường quân|quyên góp|cứu trợ|ủng hộ|giúp đỡ bé|cứu bé|hoàn cảnh|thương bé|mổ tim|viện phí'), [
      w('quét mã|qr|số tài khoản|stk|chuyển khoản|link|tài khoản bên dưới|số này|momo'),
      w('gấp|bé|mổ|bệnh|lũ|cháu|hoàn cảnh|một đồng|tấm lòng|xin')], { khong: [w('trụ sở|biên nhận|mặt trận tổ quốc|uỷ ban|ủy ban|chữ thập đỏ|nhà trường')] }),
  ],

  // ── Lời đòi rõ, nhưng hai vế đảo chỗ nên mẫu cũ không thấy ──────────────────────────────
  FIN_CASH_COURIER: [
    Y(w('tiền mặt|sổ tiết kiệm|vàng|bọc tiền|túi tiền'), [w('giao cho|đưa cho|đưa tận tay|để (?:ở|vào|trong)|bỏ vào'), w('người của (?:họ|nó|bên)|người (?:tới|đến) lấy|đợi ở|đứng đợi|chờ ở|thùng rác|gốc cây|đầu ngõ|shipper (?:tới|đến) lấy|cán bộ (?:tới|đến)')]),
  ],
  FIN_TRANSFER_REQUEST: [
    Y(w('(?<!(?:thay|trao|bien) )đòi|phải gửi|phải nộp|phải đưa|bắt gửi|không chuyển|ko chuyển|chưa chuyển'), [TIEN, w('không thì|nếu không|thì tụi|thì tao|thì nó|là nó|giữ con|giữ cháu|trong ngày|chiều nay|đang giữ|tung|vào stk|vào số')]),
  ],
  MAN_EXTORTION_MEDIA_THREAT: [
    Y(w('tung|gửi|đăng|phát tán|bêu'), [w('ảnh|hình|clip|video|mặt'), w('lên mạng|cho vợ|cho chồng|cho gia đình|cơ quan|người thân|danh bạ|cả làng|hàng xóm'), w('nợ|chuyển|triệu|tiền|đòi|không thì|chuộc')], { khong: [w('đám cưới|kỷ niệm|họp mặt|du lịch|sinh nhật')] }),
  ],
  MAN_FEAR_THREAT: [
    Y(w('đang giữ (?:con|cháu|thằng|đứa)|bắt cóc|tới nhà|đến nhà|gây tai nạn|bỏ trốn|làm liều|chặt tay|xử (?:nó|mày|cả nhà)'), [w('chuyển|gửi|đưa|triệu|tiền|nộp|bảo lãnh')]),
  ],
  ID_AUTHORITY_IMPERSONATION: [
    Y(w('(?:tôi|em|anh|đây) (?:là )?(?:bên |ở |người )?(?:csgt|cảnh sát giao thông|đội điều tra|viện kiểm sát|công an|toà án|tòa án)'), [w('chuyển|nộp|bảo lãnh|hồ sơ|xe|liên quan|vụ')]),
  ],
  DEV_INSTALL_APK_UNKNOWN: [
    Y(w('cài|tải|bấm đồng ý|cấp quyền|cho phép|cho nó quyền|cho quyền'), [
      w('file|tệp|phần mềm|ứng dụng|app|cái áp'),
      w('gửi qua|gửi cho|cổ gửi|cô gửi|nó gửi|họ gửi|em gửi|anh gửi|ổng gửi|gửi rồi|gửi link'),
      w('thuế|tổng đài|cán bộ|công an|điện lực|ngân hàng|đồng ý|cho phép|quyền|số (?:tôi|tui|bác|của)')], { khong: [DA_BIET_LUA, w('con (?:gái|trai)|kho chính thức|ch play|app store')] }),
  ],
  DEV_ACCESSIBILITY_PERMISSION: [
    Y(w('quyền đọc tin nhắn|đọc tin nhắn|quyền trợ năng|quyền truy cập tin nhắn|toàn quyền|quyền điều khiển'), [w('cho|cấp|bật|mở|bấm'), w('phần mềm|ứng dụng|app|cái áp|máy')], { khong: [DA_BIET_LUA] }),
  ],
  ID_TECH_SUPPORT_IMPERSONATION: [
    Y('\\*\\*?21\\*|' + w('chuyển hướng cuộc gọi|chuyển tiếp cuộc gọi'), [w('kích hoạt|gói|bảo mật|miễn phí|hỗ trợ|số em đọc|bấm|nhập')], { khong: [DA_BIET_LUA] }),
  ],
};

module.exports = { DIRECT };
