'use strict';
/**
 * ══════ KHỐI W16 — MƯỜI HAI TÍN HIỆU THÊM 28/12/2026 (rule 3.5.0, registry 1.6.0) ══════
 *
 * Người dùng: "nâng cấp thêm, xây thêm tín hiệu đi". Chọn theo tin lừa mà 3.4.0 còn bỏ sót ở các bộ ĐÃ MỞ, gom
 * theo thủ đoạn. Mười một mã ở đây; mã còn lại (chữ rối) đọc hình dạng chữ, ở `chu-roi.js`.
 * Tất cả `direct-only`, một mình chỉ tới Nghi ngờ. Hàng rào theo CẤU TRÚC như khối 2027 (xem chú thích ở đó).
 * `canLoiKeo`: chỉ khớp khi tin có link lạ hoặc kéo sang chỗ riêng (số di động, Zalo).
 */
const w = (s) => '(?<![a-zà-ỹ0-9])(?:' + s + ')(?![a-zà-ỹ0-9])';
/** Chỉ chặn mép trái: phần sau còn nối tiếp số tiền. */
const dau = (s) => '(?<![a-zà-ỹ0-9])(?:' + s + ')';
const DA_BIET_LUA = w('đối tượng|nạn nhân|chiêu trò|thủ đoạn|trình báo|triệt phá|bắt giữ|khởi tố|xử phạt|là (?:dấu hiệu )?(?:lừa đảo|giả mạo)|(?:kẻ gian|kẻ xấu|kẻ lừa đảo)(?: \\S+){0,2}? (?:dụ|bảo|yêu cầu|gọi|giả|mạo|xúi|gửi|hứa|mời)'
  + '|(?:đừng|không)(?: \\S+){0,2}? (?:tin|làm theo|nghe theo|tham gia|dính|ham)|(?:suýt|bị)(?: \\S+){0,2}? lừa|mất (?:hết|sạch|trắng)');
const Y = (pattern, cung = [], khong = [], them = {}) => ({ pattern, cung, toanTin: true, daiNhat: 900, scope: 'khong_canh_bao', khong: [DA_BIET_LUA, ...khong], ...them });

const TIEN = '(?:\\d[\\d.,]*\\s*(?:k|đ|tr|triệu|ngàn|nghìn|đồng|vnd|củ|tỷ|tỉ)(?![a-zà-ỹ]))';
const NGUOI = '(?:em|con|cháu|anh|chị|mình|tôi|tớ|mẹ|ba|bố|cô|chú)';

// ── Cờ bạc ──
const TRO_CO_BAC = w('cá cược(?! gọi)|nhà cái|tài xỉu|xóc đĩa|casino|baccarat|game bài|đá gà (?:trực tiếp|thomo|online)');
// Không dấu thì "bán cá", "nó hư", "da gà", "cả độ" trông y hệt, nên các trò này phải kèm một chữ cờ bạc nữa.
const TRO_CAN_KEM = w('nổ hũ|bắn cá|đá gà|cá độ|lô đề|số đề|kèo(?: \S+)?? (?:bóng|thơm|nhà cái)|slots?');
const KEM = w('nạp|cược|game|casino|nhà cái|đổi thưởng|tài khoản|slots?|hoàn trả|tân thủ|soi cầu');
const MOI_CHOI = w('đăng k[ýí]|dky|truy cập|link|nạp|rút|tặng|tham gia|thưởng|tải|app|vào ngay|nhận|khuyến mãi|kmãi|hoa hồng');
const VIEN_THONG = w('nạp thẻ|thẻ nạp|thuê bao|viễn thông|data|gói cước|cước|soạn');

// ── Nhà nước, dịch vụ hẹn làm việc qua chỗ riêng ──
const NOI_CONG = w('cán bộ|công an|phường|xã|vneid|định danh|căn cước|cccd|cơ quan thuế|chi cục thuế|thuế|bảo hiểm xã hội|bhxh|điện lực|tổng đài|sàn mua sắm|kho bạc|toà án|tòa án');
const CHO_RIENG = w('kết bạn(?: \\S+){0,3}? (?:zalo|facebook|telegram|viber)|kết bạn|(?:gọi|cuộc gọi) video|zoom|video call|add zalo');
const LAM_TU_XA = w('tại nhà|(?:khỏi|không cần|không phải|khỏi phải)(?: \\S+){0,2}? (?:lên|đi|tới|đến|ra)|gửi(?: \\S+){0,2}? (?:phần mềm|ứng dụng|app|link|file)|cầm sẵn|chuẩn bị sẵn|làm theo hướng dẫn|đừng tắt|mở khoản vay|(?:hỗ trợ|hướng dẫn)(?: \\S+){0,4}? (?:cập nhật|cài|xác minh|xác thực|kích hoạt|đồng bộ|hoàn tiền|huỷ|hủy)');
const TOI_NOI = w('(?<!khỏi )(?<!khỏi phải )(?<!không cần )(?<!không phải )(?:lên|ra|đến|tới|mang)(?: \\S+){0,4}? (?:phường|xã|trụ sở|quầy|chi nhánh|ubnd|uỷ ban|ủy ban|nhà văn hoá|nhà văn hóa)|nhóm (?:zalo )?(?:khu phố|tổ dân phố|khu dân cư|của (?:phường|xã|khu phố))');

// ── Trả tiền trước, không cho xem, không cho hỏi ──
const TRA_TRUOC = w('quét mã|đặt chỗ|giữ chỗ|cọc|đặt cọc|tiền cọc|chuyển(?: khoản)?|ck|đóng|nộp|gửi trước|góp|thanh toán|ứng|chồng tiền');
const KHONG_CHO_XEM = w('(?:chưa|không|ko|k)(?: \\S+){0,3}? (?:dắt(?: \\S+)?? xem|xem (?:nhà|phòng|trực tiếp)|mở cửa)|(?:chủ|em|anh|tôi)(?: \\S+){0,4}? (?:đi vắng|đang ở quê|ở xa|định cư|nước ngoài)|ký qua mạng|(?:gửi|chuyển|giao)(?: \\S+){0,2}? chìa khoá qua|(?:không|ko|k|chưa)(?: \\S+){0,1}? có (?:cửa hàng|văn phòng|shop)|văn phòng(?: \\S+){0,3}? (?:không có|đang sửa|đóng cửa)|(?:xem )?giấy tờ sau|phiếu thu sau|(?:chưa|không)(?: \\S+){0,2}? (?:kịp )?(?:sao kê|có (?:hoá đơn|hóa đơn|biên lai|phiếu thu))|sao kê(?: \\S+){0,3}? chưa|bán (?:qua )?zalo thôi|(?:chủ|công ty|cty)(?: \\S+){0,2}? (?:không nhận|chưa kịp đổi tên)');
const XEM_DUOC = w('(?:tới|đến|ghé|qua)(?: \\S+){0,3}? (?:xem|văn phòng|quầy|tận nơi|nhà mẫu)|(?:ra|lên) (?:văn phòng|quầy)|có hoá đơn|có hóa đơn|xem hàng trước|kiểm hàng');
const NOI_KIEM = '(?:bệnh viện|bác sĩ|khách sạn|ngân hàng|giao dịch viên|công an|phường|bảo vệ|công ty|văn phòng|chủ nhà|tổng đài|cửa hàng|nhà trường|cô giáo|luật sư|toà soạn|nhà xe|hãng)';
const DAN_DUNG_HOI = w('(?:đừng|khỏi|không cần|không nên)(?: \\S+){0,2}? (?:hỏi|gọi|báo|nói với|nghe)(?: \\S+){0,3}? ' + NOI_KIEM + '|' + NOI_KIEM + '(?: \\S+){0,4}? (?:không|ko|chưa)(?: \\S+){0,1}? (?:nói đâu|biết đâu|hỗ trợ(?: \\S+){0,3}? đâu|nói cho|cho nhận trực tiếp|nhận trực tiếp)|xoá tin(?: \\S+){0,2}? sau khi (?:đọc|xem)');
const GIAO_DICH = TIEN + '|' + w('chuyển|cọc|mua|đóng|nộp|góp|gửi về|ck|thanh toán|triệu(?: rưỡi)?|liệu trình|hộp');

// ── Tâm linh ──
const KHONG_PHAI_THAY = w('thầy (?:giáo|cô|trụ trì|chủ nhiệm|hiệu)|không (?:nhận|lấy)(?: \\S+){0,3}? tiền|tuỳ tâm|tùy tâm|bài tập|lớp|học sinh|học phí|đám giỗ|lễ tân|bác sĩ|thanh toán|trả góp');
const THAY_BA = w('cô đồng|cậu đồng|đồng tử|bà cốt|căn số|quẻ|vong(?: linh)?|sao (?:la hầu|kế đô|thái bạch|hạn|chiếu)|la hầu|giải hạn|cầu siêu|trình đồng|bùa|ngải yêu|lá sớ|đốt sớ|ấn đường|phong thuỷ|phong thủy|trì chú|âm dương|người âm|gia tiên|hầu đồng|chiêm bao|nằm mộng');
const LE_TU_XA = w('cúng từ xa|từ xa|qua (?:hình|ảnh)|xem hình|quay hình cho|khỏi đi|không ưng(?: \\S+){0,3}? hoàn lễ|hoàn lễ|mới (?:linh|hết|yên|qua)|trước giờ|tối thiểu|trọn gói|gỡ giùm|cầu siêu giùm|lo hết|đệ tử|nói với (?:chồng|vợ|con)|bàn với (?:chồng|vợ|con)|nặng vía|kín miệng|thêm một lễ|giật|trục trặc|không linh|có hạn|chiếu mạng|thỉnh|hoá giúp|đốt (?:giúp|sớ)|làm phép|trả nợ tào quan|gói(?: \\S+){0,2}? vàng');

module.exports = {
  DIRECT: {
    FIN_DEPOSIT_UNSEEN: [
      Y(KHONG_CHO_XEM, [TRA_TRUOC, TIEN + '|' + w('cọc|tiền|hoá đơn|hóa đơn')], [XEM_DUOC, w('vỡ|bảo hành|khám')]),
      // "Bán Zalo thôi", "gửi video xem" rồi đòi trả đủ trước.
      Y(w('(?:cọc|ck|chuyển khoản|thanh toán)(?: \\S+){0,1}? (?:trước )?100%|(?:ck|chuyển khoản|chuyển)(?: \\S+){0,2}? xong(?: \\S+){0,2}? (?:em|con|cháu|anh)(?: \\S+){0,2}? (?:gửi|giao|đặt|báo)'), [w('vé|tour|phòng|homestay|căn|voucher|hàng|mã')], [XEM_DUOC]),
    ],
    MAN_DISCOURAGE_CHECK: [Y(DAN_DUNG_HOI, [GIAO_DICH], [w('gọi (?:113|115|1900\\S*)|hẹn khám|bảo hiểm chi trả')])],
    MAN_SPIRITUAL_PRESSURE: [
      Y(THAY_BA, [LE_TU_XA, TIEN + '|' + w('vàng|tiền lễ|chuyển lễ')], [KHONG_PHAI_THAY]),
      // "thầy" bỏ dấu là "thay" (thay đổi), nên phải kèm một chữ lễ bái nữa.
      Y(w('thầy'), [w('cúng|làm lễ|lễ nhỏ|mới linh|tiền lễ|bùa|giải hạn|trì chú|thỉnh|làm phép|nằm mộng|gói vàng|đọc kinh|vong|lá sớ'), LE_TU_XA, TIEN + '|' + w('gói(?: \\S+){0,2}? vàng')], [KHONG_PHAI_THAY]),
    ],
    WEB_GAMBLING_LURE: [
      Y(w('nạp (?:lần )?đầu|tân thủ|thành viên mới'), [w('tặng|thưởng|nhận|x2|gấp (?:đôi|2)|khuyến mãi|khuyến mại|km|kmãi|ưu đãi|được|lì xì|lixi|code'), w('nạp|cược|chơi|trải nghiệm|tân thủ')],
        [VIEN_THONG, w('học phí|khoá học|khóa học|siêu thị|cửa hàng|thẻ thành viên|phòng tập|momo|zalopay|vnpay|shopeepay|viettel money')]),
      ...[[TRO_CO_BAC, []], [TRO_CAN_KEM, [KEM]]].map(([tro, them]) => Y(tro, [...them, MOI_CHOI, w('tặng|thưởng|nhận|link|truy cập|đăng k[ýí]|uy tín|hoàn trả|dễ thắng|chắc thắng|nạp')], [w('phim|bị bắt|đừng nạp|bộ công an|công an|cai (?:nghiện|cờ bạc)|nợ nần|vi phạm|nghiêm cấm|bán số|vé số|đồ chơi|tuổi thơ|hội chợ')])),
    ],
    CRED_WALLET_SEED: [
      Y(w('(?:12|24|mười hai|hai (?:mươi )?(?:bốn|tư)) (?:chữ|từ|cụm từ|ký tự)(?: \\S+){0,2}? (?:khoá|khóa|khôi phục|phục hồi|bí mật|ví)|cụm từ (?:khôi phục|bí mật|hạt giống)|seed phrase|private key|khoá riêng tư|khóa riêng tư'),
        [w('đưa|gửi|đọc|nhập|điền|cho|chụp|cung cấp|nhắn')], [w('(?:đừng|không|tuyệt đối không)(?: \\S+){0,3}? (?:đưa|gửi|đọc|nhập|chụp|cung cấp|chia sẻ)|cất (?:kỹ|kĩ|két)|giữ (?:kỹ|kĩ)')]),
    ],
    FIN_PYRAMID_RECRUIT: [
      // Góp tiền, trả đều hằng tháng, kéo thêm người ăn thưởng.
      Y(w('giới thiệu|rủ|kéo|mời'), [
        w('góp|gửi|đầu tư|bỏ vốn|đóng|nộp|tham gia|suất') + '|' + w('vốn'),
        w('(?:mỗi|một|1|hàng|hằng) (?:tháng|tuần|ngày)(?: \\S+){0,3}? (?:nhận|lãi|lời|trả|được)') + '|' + w('(?:lãi|lời|nhận|trả)(?: \\S+){0,4}? (?:mỗi|một|1|hàng|hằng) (?:tháng|tuần|ngày)'),
        w('(?:giới thiệu|rủ|kéo|mời)(?: \\S+){0,6}? (?:thưởng|hoa hồng|được(?: thêm)? \\d|thêm \\d|ăn)'),
      ], [w('lương|tiền công|làm việc|bảo hiểm y tế')]),
      Y(dau('(?:góp|gửi|bỏ|đóng|đầu tư|vào|tham gia|mỗi (?:người|lô|suất|phần))(?: \\S+){0,6}? ') + TIEN + '[^.]{0,50}' + w('(?:tuần sau|tháng sau|sau \\d+ ngày|(?:mỗi|một|hàng) (?:tuần|tháng)|(?:cứ )?(?:\\d+|mười|năm|bảy) ngày)(?: \\S+){0,3}? (?:nhận|lãnh|lấy|trả|gửi về|chia)'), [w('nhóm|lô|suất|chân|gói|giới thiệu|công ty|bên em|hợp đồng|đợt')], [w('hụi|lương|trả góp|thuê|học phí|bảo hiểm|sổ tiết kiệm|kỳ hạn')]),
      Y(w('(?:lãi|lời|chia lãi|trả)(?: \\S+){0,2}? theo (?:tuần|ngày)|\\d+ ?% (?:mỗi|một|\\/) ?(?:tuần|ngày)|trả \\d+ ?%[^.]{0,30}(?:hết kỳ|cả gốc)'), [w('suất|vốn|góp|vào|quỹ|gốc|usdt')], [w('phạt|chậm nộp|vay')]),
      Y(w('mời(?: \\S+)?? (?:\\d|hai|ba|bốn|năm) người|đứng tên dưới|tuyến dưới|nhánh dưới'), [w('triệu|vốn|lời|hoa hồng|thu hồi|quỹ|tr')], [w('đám cưới|tiệc|ăn cơm|sinh nhật|giỗ')]),
      // Lãi tính theo NGÀY hoặc TUẦN: không kênh hợp pháp nào hứa như vậy.
      Y(w('(?:lãi|lời|lợi nhuận|sinh lời)(?: \\S+){0,3}? \\d[\\d.,]*\\s*%(?: \\S+)?? ?(?:mỗi|một|1|\\/|hàng|hằng) ?(?:ngày|tuần)'), [w('vào|góp|gửi|đầu tư|tham gia|nhóm|suất|nạp|vốn')], [w('phạt|chậm nộp|quá hạn|vay|năm')]),
      Y(w('vốn') + '[^.]{0,20}' + TIEN + '[^.]{0,30}' + w('thành|lên|về') + '[^.]{0,8}' + TIEN, [w('tuần|ngày|hôm sau|cam kết|không lỗ|bao lỗ|theo lệnh|thầy')]),
    ],
    FIN_PAY_TO_WITHDRAW: [
      // "Khoản xác thực dòng tiền 5%", "đối ứng 20%", "đóng 10% đảm bảo khoản vay".
      Y(dau('(?:đóng|nộp|đối ứng|phí|khoản|đảm bảo|xác thực|nâng|đơn)(?: \\S+){0,8}? ') + '(?:\\d+\\s*%|' + TIEN + ')', [w('xác thực dòng tiền|đối ứng|đảm bảo khoản|nâng(?: \\S+){0,3}? hội viên|phí nâng|chứng minh chính chủ|quyết toán|đủ \\d+ đơn|mở khoá|mở khóa'), w('rút|giải ngân|nhả|về thẻ|quyết toán|trong ví|số dư|hoàn')], [w('quầy|chi nhánh|hợp đồng tín dụng')]),
      Y(w('(?:mới|thì|rồi|để|sẽ)(?: \\S+){0,5}? (?:mở khoá|mở khóa|rút(?: \\S+){0,2}? (?:được|gốc|tiền|về|hết|lãi|thưởng)|được rút|giải ngân|hoàn(?: \\S+){0,2}? (?:gốc|vốn))'), [
        dau('(?:nạp|đóng|chuyển|nộp|làm (?:nốt|thêm|xong)|ck|cọc|bù)(?: \\S+){0,8}? ') + TIEN + '|' + w('(?:đóng|nộp)(?: \\S+){0,3}? (?:thuế|phí|cọc)'),
        w('nạp|đóng|nộp|làm nốt|làm thêm đơn|bù|đơn'),
        w('rút|giải ngân|hoàn'),
      ], [w('atm|sổ tiết kiệm|tất toán|quầy|chi nhánh|lương hưu|bảo hiểm|số dư tối thiểu|thẻ')]),
    ],
    MAN_TOO_GOOD_OFFER: [
      // Quà, giải thưởng, học bổng mà phải trả một khoản mới nhận được.
      Y(w('chúc mừng|được chọn|trúng(?: \\S+){0,2}? (?:giải|thưởng)|tri ân|quà(?: \\S+){0,2}? (?:là|tặng|lớn)|được tặng|tặng(?: \\S+){0,2}? \\d'), [w('(?:lo|đóng|đặt cọc|cọc|nộp|trả|chuyển|mua kèm|làm)(?: \\S+){0,5}? (?:phí|thuế|trước bạ|vận chuyển|bảo hiểm|giấy tờ|bộ|nhiệm vụ)|đóng thuế|đặt cọc|phí vận chuyển|mua kèm|xác nhận thẻ')], [VIEN_THONG, w('siêu thị (?:tặng|đổi)|không (?:mất|thu|cần đóng)|miễn phí hoàn toàn')]),
      // Việc nhẹ trả theo cái bấm.
      Y(dau('(?:mỗi|một|1) (?:kênh|đơn|trang|lượt|video|nhiệm vụ|bài)(?: \\S+){0,3}? ') + TIEN, [w('bấm|theo dõi|like|xem đơn|chụp màn hình|chép tay|rảnh|làm tại nhà|trên điện thoại|subscribe|đánh giá')], [w('gửi xe|học phí|phí giao')]),
      Y(w('(?:tiền về|nhận tiền)(?: \\S+){0,5}? (?:thẻ|tài khoản|giùm|giúp|hộ)'), [w('giữ lại|hưởng|hoa hồng|ăn chia'), w('chuyển tiếp|phần còn lại|kế toán|công ty')]),
      Y(w('giá nội bộ|lên sàn lớn|cầm tay chỉ(?: \\S+){0,2}? lệnh|biết trước (?:kết quả|phiên)|ký quỹ|bao (?:đậu|đỗ)'), [w('mua|bỏ|vốn|vào|nộp|đô|usdt|coin|app')], [w('ngân hàng|chứng thư|đấu thầu')]),
    ],
    FIN_ACCOUNT_OPENING_FOR_OTHERS: [Y(w('(?:tiền về|nhận tiền)(?: \\S+){0,5}? (?:thẻ|tài khoản|giùm|giúp|hộ)'), [w('giữ lại|hưởng|hoa hồng|ăn chia|phần còn lại|chuyển tiếp'), w('chuyển|kế toán|công ty')])],
    FIN_MISTAKEN_TRANSFER_REDIRECT: [Y(w('(?:chuyển|trả|lỡ gửi)(?: \\S+){0,2}? (?:nhầm|dư)'), [w('link|bấm|nhập|qua số|vào số|số này|tài khoản khác|kế toán'), w('hoàn|thu hồi|chuyển lại|trả lại|gửi lại')], [w('ra quầy|gọi ngân hàng|đến ngân hàng')], { canLoiKeo: true })],
    MAN_HEALTH_MIRACLE_CLAIM: [
      Y(w('(?:ngưng|ngừng|bỏ)(?: \\S+){0,3}? (?:thuốc tây|thuốc bác sĩ|insulin|toa|đi (?:rồi )?uống)|không cần(?: \\S+){0,2}? (?:insulin|uống thuốc|mổ|bác sĩ)|bắt mạch qua (?:hình|ảnh)|(?:thuốc|viên|liệu trình|bài thuốc)(?: \\S+){0,12}? (?:bỏ gậy|khỏi hẳn|dứt (?:điểm|hẳn)|hết bệnh|ngủ thẳng giấc)|biết hết bệnh|máy lượng tử|thuốc ung thư(?: \\S+){0,3}? xách tay'), [TIEN + '|' + w('mua|liệu trình|bài thuốc|hộp|bên em|thầy|để lại')], [w('bác sĩ (?:dặn|bảo|kê|cho)|hỏi bác sĩ|theo chỉ định|tái khám')]),
    ],
    FIN_CHARITY_PLEA: [
      Y(w('cô bác|bà con|mạnh thường quân|ai (?:giúp|thương)|phật tử|bác thương|mọi người'), [w('mổ|ung thư|cứu trợ|bão|chuông|hoàn cảnh|mồ côi|từ thiện|ghép|bệnh'), w('(?:gửi|chuyển|góp)(?: \\S+){0,4}? (?:em|con|cháu|tôi|cá nhân|mẹ nuôi|tụi con|về số)'), w('đừng hỏi|chưa kịp|chưa gửi được|trao tận tay|không cho nhận|cá nhân|thu hộ')], [w('uỷ ban|ủy ban|hội chữ thập đỏ|mặt trận|bệnh viện tiếp nhận|có biên nhận')]),
    ],
    MAN_COLD_APPROACH: [
      Y(w('syria|quân y|lính mỹ|người mỹ gốc việt|gìn giữ hoà bình|gìn giữ hòa bình|giàn khoan|trại lính|dubai|afghanistan|yemen'), [w('kết bạn|telegram|làm quen|giữ hộ|gửi em|địa chỉ|ứng|em ứng|bạn đời|tâm giao')], [w('phim|tin tức|thời sự')]),
    ],
    DEV_SIM_SWAP_ESIM: [
      Y(w('(?:soạn|nhắn)(?: \\S+){0,6}? (?:em|cháu|con|anh|tôi) (?:đọc|gửi|đưa)|(?:tháo|đổi|nâng)(?: \\S+){0,2}? sim|phôi sim'), [w('sim|5g|sóng'), w('tổng đài|cú pháp|dãy số|đọc(?: \\S+){0,2}? (?:con|em|cháu)|mất sóng|lên sóng|chập chờn')], [w('ra cửa hàng|đến cửa hàng|ra quầy|tới cửa hàng|chính chủ ra')]),
    ],
    CRED_OTP_SHARE: [
      // Xin mã mà không gọi tên nó là mã.
      Y(w('(?:dãy số|mấy số|con số|tin nhắn)(?: \\S+){0,4}? (?:hiện ra|hiện lên|mới tới|mới đến|vừa tới|vừa đến|gửi về)'), [w('(?:chụp|đọc|gửi|nhắn)(?: \\S+){0,3}? (?:con|em|cháu|tôi|anh)')], [w('đừng|không|đường dây|tổng đài tự động')]),
    ],
    CRED_CARD_SECRET: [
      Y(w('(?:đọc|chụp|gửi|cho|nhập)(?: \\S+){0,6}? (?:mặt trước|mặt sau)(?: \\S+){0,6}? thẻ(?: \\S+)?? (?:ngân hàng|atm|tín dụng)')),
      Y(w('(?:trả|nhập|điền|thanh toán|xác nhận)(?: \\S+){0,6}? thẻ|chọn ngân hàng'), [w('phí|hoàn|huỷ|hủy|ngưng|phát lại|địa chỉ|xác nhận')], [w('thẻ (?:cào|bảo hiểm|xe|thành viên)')], { canLoiKeo: true, canLink: true }),
    ],
    WEB_LINK_LURE: [
      // 3.6.0: ba lời mời bấm link rất phổ biến, trước đây chỉ bắt được nhờ đọc nhầm "bỏ qua" thành "quà".
      Y(w('(?:ai|người|ai đã|\\d+ người)(?: \\S+){0,2}? (?:xem|ghé|theo dõi)(?: \\S+){0,1}? (?:trang cá nhân|tường nhà|facebook|hồ sơ)'), [w('kết nối|đăng nhập|xem danh sách|bấm|nhấn|vào')], [], { canLink: true }),
      Y(w('thanh toán(?: \\S+){0,3}? (?:thất bại|không thành công|bị từ chối)|từ chối thanh toán'), [w('(?:cập nhật|xác nhận|nhập|bổ sung)(?: \\S+){0,3}? (?:thẻ|thanh toán)')], [], { canLink: true }),
      Y(w('(?:nhập|điền|khai)(?: \\S+){0,9}? (?:mật khẩu|số thẻ|thẻ atm|thẻ ngân hàng|mã pin)|(?:xác thực|cập nhật) (?:lại )?thẻ (?:atm|ngân hàng|tín dụng|thanh toán)'), [], [w('không bao giờ|đừng|không nhập|không điền|không yêu cầu|không chia sẻ')], { canLink: true }),
      Y(w('(?:đăng nhập|nhập|xác nhận)(?: \\S+){0,4}? (?:mật khẩu|zalo|facebook|fb)|(?:thanh toán|trả) lại tại'), [w('giúp|hộ|bác|cô|chú|chị|anh|bạn|khách|bà|ông')], [w('không bao giờ|đừng|otp|không chia sẻ')], { canLink: true }),
      Y(w('(?:tải|cài)(?: \\S+){0,2}? (?:ứng dụng|app)'), [w('để nhận|hoàn (?:tiền|\\d+)|(?:giúp|hộ) (?:em|con|cháu)|em ngồi|(?:em|cháu|con) hướng dẫn|cán bộ hướng dẫn')], [VIEN_THONG], { canLink: true }),
    ],
    MAN_DEBT_SHAMING: [
      // Nợ của người khác, bắt người nhà trả.
      Y(w('(?:nợ|khoản nợ|khoản vay|vay)(?: \\S+){0,5}? (?:con dâu|con rể|con trai|con gái|em trai|em gái|cháu|chồng|vợ|người thân)|người thân của|con cô|con bác|danh bạ người vay|tính khoản của'), [w('(?:trả|đóng|lo|chuyển|thanh toán)(?: \\S+){0,2}? (?:hộ|giùm|giúp|thay|trước)|thương lượng|giảm(?: \\S+){0,1}? còn|rút (?:hồ sơ|tên)|gỡ bài|mình tính khoản|nợ nhỏ thôi'), TIEN + '|' + w('nợ|một ít|\\d+%')], [w('mẹ trả|con trả rồi|học phí|cảm ơn')]),
      Y(w('vay|nợ|trả góp|khoản vay|bể nợ|quá hạn'), [
        w('ghép (?:ảnh|hình)|(?:đăng|dán|bêu|rải|tung|phát tán)(?: \\S+){0,3}? (?:ảnh|hình|mặt|tên|lên mạng|khắp|facebook)|(?:báo|thông báo|gọi|nhắn|gửi)(?: \\S+){0,4}? (?:danh bạ|cả cơ quan|đồng nghiệp|họ hàng|hàng xóm|người thân)|(?:cho người|kéo (?:quân|người)|anh em)(?: \\S+){0,3}? (?:tới|đến|qua|xuống)|tận nhà|tạt sơn|ảnh hưởng(?: \\S+){0,2}? (?:uy tín|danh dự|gia đình)|xử đẹp|không yên'),
      ], [w('giúp|xin phép|hụi')]),
      // Người không vay bị gọi là "người bảo lãnh" rồi giục trả thay.
      Y(w('(?:người )?(?:bảo lãnh|tham chiếu)(?: \\S+){0,3}? (?:khoản vay|khoản nợ|nợ|vay)'), [w('bể nợ|không trả|trốn|quá hạn|xử lý|khởi kiện|thanh toán|trả thay')]),
    ],
    ID_UTILITY_IMPERSONATION: [Y(w('(?:em|cháu|con|anh|tôi)(?: \\S+){0,2}? (?:là|bên)(?: \\S+){0,2}? (?:nhà mạng|kỹ thuật (?:trạm|mạng)|cửa hàng viễn thông)'))],
    MAN_REMOTE_OFFICIAL: [
      // "Khỏi thi, khỏi khám, gửi ảnh với tiền em làm cho."
      Y(w('(?:không|khỏi|ko|k) (?:cần |phải )?(?:thi|khám|lên|đi|ra)(?: \\S+){0,3}?'), [w('bằng lái|giấy phép|hộ chiếu|căn cước|sổ đỏ|chứng chỉ|lý lịch tư pháp'), w('gửi(?: \\S+){0,2}? (?:ảnh|hình)|chuyển|đóng'), TIEN]),
      Y(w('chia sẻ màn hình|đừng tắt(?: \\S+)?? (?:cuộc gọi|máy)|em ngồi máy|(?:gọi video|video call)(?: \\S+){0,2}? hướng dẫn'), [w('lương hưu|bảo hiểm|viện phí|phòng thuế|thuế|căn cước|vneid|hoá đơn|hóa đơn|giấy phép|bằng lái|cư trú'), w('nhập hộ|bấm|cài|tải|app|ứng dụng|làm theo|mã hồ sơ')], [TOI_NOI]),
      Y(CHO_RIENG, [NOI_CONG, LAM_TU_XA], [TOI_NOI, w('(?:đừng|không)(?: \\S+){0,2}? (?:kết bạn|gọi video|làm việc)|bác sĩ|khám')]),
    ],
    MAN_CANCEL_CHARGE_LURE: [
      Y(dau('(?:trừ|thu phí|thu|bị trừ)(?: \\S+){0,3}? ') + '(?:' + TIEN + '|' + w('hàng tháng|hằng tháng|mỗi tháng') + ')|' + w('\\S+đ?\\/(?:tuần|tháng)'), [
        w('huỷ|hủy|ngừng|ngưng|dừng|gỡ|đưa(?: \\S+){0,2}? ra khỏi'),
        w('nhấn phím|cài(?: \\S+){0,2}? (?:ứng dụng|app)|số tài khoản|chọn ngân hàng|mở(?: \\S+){0,2}? ứng dụng ngân hàng|mo san'),
      ], [w('cài đặt|app store|ch play|soạn')]),
      Y(w('(?:bị|sẽ|tự động|tự)(?: \\S+){0,2}? (?:trừ|thu phí|tính phí|gia hạn)'), [
        w('huỷ|hủy|ngừng|dừng'), w('hội viên|thành viên|gói|dịch vụ|đăng ký|thẻ|bảo hiểm|nhầm'), TIEN + '|' + w('mỗi tháng|hàng tháng|hằng tháng|bị trừ'),
      ], [VIEN_THONG, w('cài đặt|chợ ứng dụng|app store|ch play')], { canLoiKeo: true }),
    ],
    FIN_FRIEND_LOAN: [
      // Số lạ xưng con cháu, họ hàng rồi mượn tiền ngay trong tin đầu.
      Y(w('(?:có|còn)(?: \\S+){0,6}? (?:không|ko)(?: \\S+)?? cho (?:con|em|cháu) (?:mượn|vay)|(?:con|em|cháu) (?:mượn|vay|xin)|cho (?:con|em|cháu)(?: \\S+)?? (?:mượn|vay)|giúp (?:em|con|cháu)(?= \\d)'), [w('đổi (?:sim|số)|số mới|xài đỡ số|dùng tạm số|mượn số|(?:đt|điện thoại|máy)(?: \\S+){0,2}? (?:rớt|rơi|hư|hỏng|mất|bể)|không nghe máy|ko nghe máy|không tiện nghe'), TIEN]),
      Y(w('cho ' + NGUOI + '(?: \\S+){0,2}? (?:mượn|vay)|vay nóng|mượn (?:ít|tạm|đỡ|nóng)|(?:mượn|vay) (?:chị|anh|cô|chú|bác|mẹ|bố|ba|bà|ông)'), [
        w('(?:không|ko|k|đừng|khỏi|chưa)(?: \\S+){0,2}? (?:nghe máy|nghe được|gọi|nghe điện)|đang họp|(?:app|ngân hàng|thẻ|tài khoản)(?: \\S+){0,4}? (?:lỗi|quá hạn mức|hết hạn mức|bị khoá|bị khóa|bảo trì)|(?:stk|số tài khoản|tk|tài khoản)(?: \\S+){0,2}? (?:chồng|vợ|bạn|người|kế toán|của)|số mới|máy hỏng|điện thoại hỏng'),
        TIEN + '|' + w('ít tiền|tiền|mượn ít|vay ít'),
      ]),
    ],
    MAN_KEEP_CALL_ACTIVE: [Y(w('(?:đừng|không được|cấm) (?:tắt|cúp|ngắt)(?: \\S+){0,1}? (?:cuộc gọi|máy|điện thoại)'))],
    OFF_TASK_PREPAY: [Y(w('làm (?:nốt|thêm|tiếp)(?: \\S+){0,2}? đơn'), [w('rút|mở khoá|mở khóa|hoa hồng|thưởng'), w('hệ thống|rút|gốc')])],
  },
};
