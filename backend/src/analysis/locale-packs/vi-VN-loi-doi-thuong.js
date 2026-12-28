'use strict';
/**
 * ══════ KHỐI W15 — VIỆC NGUY HIỂM, NÓI BẰNG LỜI ĐỜI THƯỜNG (rule 2.1.0, 23/12/2026) ══════
 *
 * Bác không nói "cung cấp mã CVV" hay "cài phần mềm điều khiển từ xa". Bác nói "lật mặt sau đọc ba
 * con số nhỏ nhỏ", "nó cầm máy tui từ xa, con trỏ tự chạy". Đo trên 200 tin soạn độc lập
 * (`eval/g6-12-2026`): trước khối này luật chỉ bắt đúng 37/92 tin nguy hiểm.
 *
 * Mỗi mẫu tả một VIỆC (đưa mã, đưa mặt, đưa máy, đưa tiền) và phải có NGƯỜI ĐÒI hoặc CỚ ở gần.
 * Bác tự làm trong ứng dụng của mình thì không có người đòi nên im. Dữ liệu thuần, không trọng số.
 */
const TR = '(?<![a-zà-ỹ0-9])';
const SA = '(?![a-zà-ỹ0-9])';
const w = (s) => TR + '(?:' + s + ')' + SA;
const hoac = (...ds) => '(?:' + ds.join('|') + ')';

const BAI_CANH_BAO = w('cảnh giác|khuyến cáo|kẻ gian|kẻ xấu|đối tượng|thủ đoạn|đề phòng|chiêu trò|phóng sự|bản tin|đừng bao giờ|không bao giờ');
/** Chuyện đã qua, bác không mắc: "suýt đọc mã, may có thằng Út giật máy". */
const DA_THOAT = w('suýt|may (?:mà|là|có|nhờ|sao)|không mất (?:đồng nào|gì)|cúp máy luôn|cúp luôn|không tin nên|biết ngay là lừa|hồi trước|dạo trước|năm ngoái|nhận biết|lớp dạy|lớp học|trò giả danh|không phải đọc cho|chứ không (?:phải )?đọc');
const Y = (pattern, cung = [], them = {}) => ({
  pattern, cung, scope: 'khong_canh_bao', toanTin: true, daiNhat: 900, ...them,
  khong: [BAI_CANH_BAO, DA_THOAT, ...(them.khong || [])],
});

const SO_TIEN = hoac('\\d[\\d.,]*\\s*(?:k|đ|d|tr|triệu|trieu|ngàn|nghìn|đồng|vnd|vnđ|củ|tỷ|đô)' + SA, '\\d+tr\\d*',
  w('(?:(?:một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|mươi|mấy|vài|chục|trăm|lăm|rưỡi)\\s+){1,5}(?:triệu|ngàn|nghìn|tỷ|tỉ|chai|đô)|triệu (?:mốt|hai|ba|tư|rưỡi|sáu|bảy|tám|chín)'));

// ── NGƯỜI ĐÒI: không phải người nhà ─────────────────────────────────────────────────────────
/** Việc thật, có mặt tận nơi hoặc người nhà tự đặt: khối này im, các mẫu cũ vẫn chạy như thường. */
const VIEC_THAT = w('(?:tại|ở|ra|viên|đến|tới) quầy|ra ngân hàng làm|cửa hàng viễn thông|ra phường|tại phường|khám mắt|phòng khám|(?:con|cháu|tôi|mình|nó|bác|mẹ)(?: gái| trai)? đặt|đúng là nó|tra soát|không cần (?:chuyển|trả) lại|mua giùm|mua hộ|bảo hành|tổ trưởng đi thu|cô giáo (?:con|cháu)|bảo hiểm (?:chi )?trả|giao dịch viên|biên lai|kho bạc|sổ khám|hoá đơn tháng|hóa đơn tháng|đã giao thành công');
const DAN_GIU_MA = w('wifi|wi-fi|mã (?:vạch|giảm giá|đơn|qr)|(?:tuyệt đối )?không (?:cung cấp|chia sẻ|hỏi|tiết lộ)|bất kỳ ai|bất cứ ai');
// "hắn/hạn", "cổ/có", "bả/bà", "họ/hồ", "nó/nợ" giống nhau khi bỏ dấu, nên đại từ ngắn phải đi với động từ.
const NGUOI_DOI = w('(?:nó|họ|hắn|cổ|ổng|bả|chả|ảnh)(?: \\S+){0,2} (?:nói|bảo|kêu|biểu|dặn|đòi|bắt|ép|xin|nhờ|giục|hối|cầm|chỉ|hù|gọi|đọc|đưa|nhắn|giữ|đem|cho|mới|đánh|khóc)|cho (?:nó|cổ|ổng|chả|bả)'
  + '|(?:tụi nó|bọn nó|bọn tôi|người ta|người lạ|cậu ấy|cô ấy|ông ấy|bà ấy|anh ấy|chị ấy|các cậu ấy|anh ta|cô ta|tụi tôi)'
  + '|(?:cái )?(?:cậu|cô|cô bé|thằng nhỏ|con nhỏ|ông|bà|anh|chị|em|người|đứa|thằng cha|cha nội) (?:kia|nọ|đó|này|trong máy|tổng đài|nhà mạng|điện lực|bên \\S+|nhân viên|cán bộ|gọi|trên (?:mạng|phây|face|facebook|zalo))'
  + '|có (?:người|đứa|cô|cậu|ông|bà|anh|chị|hai người|mấy người) (?:gọi|xưng|kia|nọ|lạ|tới|đến|bấm chuông|gõ cửa)'
  + '|ngân hàng gọi|nhà băng gọi|tổng đài|cán bộ|nhân viên|bưu cục|em bên|bên em|bên cháu|cháu bên|con bên');
/** Người đòi, và lời sai khiến. */
const SAI = w('(?:nói|bảo|kêu|biểu|dặn|đòi|bắt|ép|xin|nhờ|giục|hối|hướng dẫn|yêu cầu|mới (?:được|cho|nhả|xong|thả))');

// ── CỚ ──────────────────────────────────────────────────────────────────────────────────────
const CO = w('khoá|khóa|cắt điện|cắt nước|cắt liền|mất sóng|sim rác|nâng hạn mức|hết hạn|mất tiền|bị mất|sửa|kiểm tra|xác nhận|bình chọn|bầu chọn|thi vẽ|mức hai|mức 2|định danh|hoá đơn|hóa đơn'
  + '|lạm dụng thuốc|thẻ bảo hiểm|bhyt|bhxh|vụ án|hồ sơ|điều tra|trong sạch|ma tuý|ma túy|rửa tiền|đường dây|hộ chiếu|tiền phạt|hải quan|sân bay|cửa khẩu|bị kẹt|kẹt ở|cái van|van (?:gas|ga|sắp|hở)|sắp nổ|chập điện|hư dây|có vong|trùng tang|sao hạn'
  + '|tri ân|trúng|trợ cấp|lương hộ|đang mổ|phòng mổ|té (?:lầu|xe)|bị té|tai nạn|đâm phải|tông (?:xe|người|phải)|bị đuổi|trễ (?:là|hạn)|gói vàng|nhiệm vụ|visa|suất (?:nội bộ|cuối)|đang họp|cứu|bảo lãnh');

// ── VIỆC ────────────────────────────────────────────────────────────────────────────────────
const MA = '(?:mã|dãy số|con số|mấy số|mấy con số|6 số|sáu số|số nó nhắn|số vừa nhắn|số nhắn về|otp)';
const DUA_MA = hoac(
  w('(?:đọc|chụp|gửi|gởi|nhắn|nói|cho|đưa|báo)(?: (?!không|đừng|chớ)\\S+){0,6} ' + MA + '(?: \\S+){0,8} (?:cho|về|lại|qua)(?: \\S+)? (?:nó|họ|em|cháu|con|cậu ấy|cô ấy|chả|ổng|anh ta|anh ấy|người ta|nhân viên|cán bộ)'),
  w(MA + '(?: \\S+){0,12} (?:đọc|chụp|gửi|gởi|nhắn|nói)(?: \\S+){0,4} (?:lại|cho|qua) (?:\\S+ )?(?:nó|họ|em|cháu|con|cậu ấy|cô ấy|chả|ổng|anh ta|người ta)'),
  w('(?:đọc|gửi|nhắn|nói) lại (?:con số|dãy số|mấy số|cái số|cái mã)(?: \\S+){0,4} (?:cho|qua)'),
  w('(?:đòi|xin|hỏi)(?: \\S+){0,3} (?:cái mã|mã|con số|dãy số)|chuẩn bị(?: \\S+){0,8} (?:mã otp|số dư)'));
const DUA_THE = w('(?:lật )?mặt sau(?: \\S+){0,3} (?:đọc|ba|3)(?: \\S+){0,5}|(?:ba|3) (?:con )?số (?:nhỏ|cuối|phía sau|mặt sau|đằng sau|ở sau)(?: \\S+)?|ngày hết hạn(?: \\S+){0,3} thẻ|đọc(?: \\S+){0,3} số (?:trên|in trên) thẻ|(?:ép|bắt) quẹt thẻ|giữ (?:căn cước|thẻ)(?: \\S+){0,3} quẹt');
const DUA_MAY = w('cầm máy(?: \\S+){0,3} (?:từ xa|luôn)|(?:con trỏ|mũi tên|chuột|màn hình|máy) (?:nó )?tự (?:chạy|nhảy|bấm|mở)|(?:coi|xem|thấy|nhìn)(?: \\S+){0,3} (?:màn hình|những gì(?: \\S+){0,3} (?:hiện|trên máy))|(?:cho|đưa)(?: \\S+){0,4} (?:coi|xem) (?:hết|màn hình)'
  + '|quyền (?:coi|xem|đọc|điều khiển)|đọc tin nhắn|vô máy (?:tui|tôi|má|bác)|vào máy (?:tôi|bác|mẹ) (?:từ xa|sửa|làm)');
const TAI_NGOAI = w('(?:tải|cài|bấm vô|bấm vào)(?: \\S+){0,5} (?:áp|cái áp|app|phần mềm|ứng dụng|file|tệp)(?: \\S+){0,10} (?:ngoài|không có trong|hổng có trong|chớ hổng|link|nó gửi|họ gửi|gửi cho)|tải ngoài|(?:không|hổng|chẳng) có trong kho');
const DUA_MAT = w('đưa mặt|(?:quay|xoay) (?:qua quay lại|đầu|mặt|trái|phải)|gật đầu|há miệng|quay (?:video|clip)(?: \\S+){0,2} (?:khuôn mặt|mặt)|quét mặt|(?:hai|2) mặt (?:căn cước|cccd|cmnd)|(?:căn cước|cccd|cmnd) (?:hai|2) mặt|hộ chiếu gốc|giữ căn cước');
const GOM_HET = w('(?:gom|rút|dồn|bán|tất toán|đưa|nộp|chuyển)(?: \\S+){0,4} (?:hết tiền|hết (?:số )?(?:tiền|sổ)|toàn bộ|sổ tiết kiệm|cuốn sổ|cái sổ|tiền trong sổ)|(?:toàn bộ|hết) (?:số dư|tiền tiết kiệm|tiền trong)|hết tiền trong sổ');
const GIU_HO = w('giữ hộ|giữ giùm|giữ dùm|giữ giúp|tạm giữ|giám định|chứng minh(?: \\S+){0,3} trong sạch|kho tạm|chỗ các cậu|số (?:ông ấy|nó|họ|cán bộ) (?:cho|đưa|đọc)|để kiểm tra|đối chiếu|xác minh nguồn');
const TIEN_MAT = w('gói (?:giấy báo|trong|vào|vô|kín)|túi (?:rác|bóng|ni lông|đen)|bỏ (?:vào|vô) (?:túi|bao|hộp|bì)|(?:xe ôm|người|cháu bà ấy|cán bộ|nó|shipper|tài xế)(?: \\S+){0,2} (?:tới|đến|qua|lại) (?:lấy|nhận)|đặt (?:ở |dưới |cạnh )?(?:gốc cây|thùng rác|ghế đá|chân cầu)|đem đi cúng|(?:đưa|giao) cho (?:cổ|nó|họ|ổng)');
const CUA = w('tiền mặt|tiền|triệu|vàng|đôi bông|bông tai|cái kiềng|kiềng|nhẫn|dây chuyền|lắc|sổ tiết kiệm');
const TRA_TIEN = hoac(
  w('(?:(?<!mức |muc )đóng|nộp|chuyển|nạp(?! th[àa]nh c[ôo]ng)|ứng|đưa|gửi|gởi|trả|đòi|cần|thiếu(?! (?:nhi|niên|nien|nữ|tá|uý|úy|tướng))|lo|mất|thanh toán|chuẩn bị|ck|phải có|kiếm)(?: \\S+){0,5}') + '\\s+' + SO_TIEN,
  SO_TIEN + '[^.]{0,24}' + w('mới (?:được|cho|nhả|xong|thả|mổ|giao)|trong (?:nửa tiếng|hôm nay|đêm nay|sáng nay|chiều nay|tối nay)'));
const RA_ATM = w('(?:ra|tới|đến|chạy ra)(?: \\S+){0,2} (?:cây atm|trụ atm|máy atm|cây rút tiền|ngân hàng|nhà băng)');

const VIEC_BAT_KY = hoac(DUA_MA, DUA_THE, DUA_MAY, TAI_NGOAI, DUA_MAT, GOM_HET, TRA_TIEN);

// ── VỤ CÓ HÌNH DẠNG RIÊNG ───────────────────────────────────────────────────────────────────
const NGUOI_NHA_GAP_NAN = w('(?:cháu|con|thằng|đứa|hắn|nó|em|anh|chị|mẹ|bố|ba|má)(?: \\S+){0,8} (?:té|ngã|đâm phải|tông|đụng|nằm viện|nằm phòng mổ|phòng mổ|cấp cứu|bị bắt|bị giữ|đang ở đồn|trên đồn|khóc trong máy|bị đuổi)|khóc trong máy');
const QUA_KET = w('(?:thùng quà|kiện quà|gói quà|bưu kiện|tiền đô|đô la|đô|hành lý|va li|vali)(?: \\S+){0,10} (?:kẹt|bị giữ|giữ lại|sân bay|hải quan|cửa khẩu)|hải quan (?:giữ|đòi|bắt)|(?:kẹt|bị giữ) (?:ở|tại) (?:sân bay|hải quan|cửa khẩu)');
const YEU_XA = w('em yêu|anh yêu|cưới (?:em|anh|chị)|nói chuyện(?: \\S+){0,3} (?:mấy|hai|ba|nhiều)? ?tháng|quân y|syria|giàn khoan|liên hợp quốc|quen (?:qua|trên) mạng|bác sĩ (?:quân|quốc tế)');
const THUE_TK = w('đứng tên(?: \\S+){0,2} (?:mở|làm)|mở (?:hộ|giùm|giúp|dùm|\\d+)(?: \\S+){0,2} tài khoản|(?:giao|đưa|gửi)(?: \\S+){0,2} (?:thẻ|sim)(?: \\S+){0,3} (?:sim|thẻ)|tài khoản(?: \\S+){0,4} giao lại');
const BAT_COC = w('đang ở chỗ (?:bọn|tụi) (?:tôi|tao|này)|(?:bọn|tụi) (?:tôi|tao|này) đang giữ|đang nằm trong tay|muốn (?:gặp lại|cứu) (?:con|cháu)');
const VAO_NHAM = w('(?:tự dưng|tự nhiên|bỗng)(?: \\S+){0,4} (?:tiền|triệu)(?: \\S+){0,3} (?:vào|vô)|(?:tiền|triệu)(?: \\S+){0,2} (?:vào|vô) (?:máy|tài khoản) (?:tôi|tui|bác|mẹ|má)');
const VONG = w('có vong|vong (?:theo|nhập)|trùng tang|khó qua khỏi|sao (?:hạn|xấu)|tà ma|bùa|giải hạn|cầu siêu');
const TRUNG = w('trúng(?: \\S+){0,6}|quà tặng|giải thưởng|phần thưởng');
const PHI = w('phí(?: \\S+){0,3}|thuế|tiền ship|tiền vận chuyển');
const LOI_LON = w('cam kết|bảo lãnh vốn|bao lỗ|x\\d+|gấp (?:đôi|ba|\\d+)|nhân đôi|mỗi (?:bữa|ngày) ăn|ăn (?:hai|ba|mấy) triệu');
const MON_DAU_TU = w('cổ phiếu|tiền ảo|đồng tiền ảo|coin|chứng khoán|đánh (?:giùm|dùm|hộ|giúp)|niêm yết|sàn|ví của (?:chả|nó|họ|anh|thầy)');
const CHUC_SAC = w('(?:tôi|chú|anh|em) là (?:chủ tịch|bí thư|giám đốc|hiệu trưởng|trưởng phòng|thư ký|kế toán|sếp)(?: \\S+){0,3}|chủ tịch (?:phường|xã) mới');

const DIRECT = {
  MAN_STRANGER_DEMAND: [
    Y(NGUOI_DOI, [SAI, hoac(DUA_THE, DUA_MAY, TAI_NGOAI, DUA_MAT)], { khong: [VIEC_THAT] }),
    Y(NGUOI_DOI, [SAI, DUA_MA], { khong: [DAN_GIU_MA, VIEC_THAT] }),
    Y(NGUOI_DOI, [SAI, CO, hoac(GOM_HET, TRA_TIEN)], { khong: [VIEC_THAT, w('cô giáo|nhà trường|học phí')] }),
    Y(NGUOI_DOI, [TIEN_MAT, CUA, hoac(CO, VONG, SAI)], { khong: [VIEC_THAT] }),
  ],
  MAN_COVER_STORY: [
    Y(CO, [NGUOI_DOI, hoac(DUA_MA, DUA_THE, DUA_MAY, TAI_NGOAI, DUA_MAT, GOM_HET)], { khong: [VIEC_THAT, DAN_GIU_MA] }),
    Y(w('bình chọn|bầu chọn|nhầm số|gửi nhầm|xác nhận giúp|người quen xác nhận'), [DUA_MA]),
    Y(QUA_KET, [TRA_TIEN]),
    Y(w('van|bình ga|bình gas|dây điện|chập điện|công tơ|máy lọc|ống nước'), [w('sắp nổ|hư|hỏng|rò|xì|nguy hiểm|phải thay|cháy'), TRA_TIEN, NGUOI_DOI], { khong: [w('thợ quen|hẹn trước|bảo hành')] }),
    Y(w('(?:tôi|anh|em|chú)(?: \\S+){0,3} (?:hoàn|gửi lại|trả lại)|ứng giúp|ứng trước giúp'), [CHUC_SAC, TRA_TIEN]),
    Y(w('đang mổ|đang họp|không nghe máy|hổng nghe máy|hư mic|máy hư|điện thoại hư'), [TRA_TIEN, w('stk|số tài khoản|số này|gửi qua|gởi qua|chuyển')]),
  ],
  MAN_FEAR_THREAT: [
    Y(BAT_COC, [hoac(SO_TIEN, TIEN_MAT)]),
    Y(w('không trả|chưa trả'), [w('xuống (?:tận )?nhà|tới (?:tận )?nhà|tính (?:cả )?lãi|cho người'), VAO_NHAM]),
  ],
  MAN_SECRECY: [
    Y(w('đừng có hé|đừng hé|đừng nói|giữ kín|đi một mình|báo ai|tiết lộ|đừng kể|không được kể|dặn đừng'), [hoac(GOM_HET, TRA_TIEN, TIEN_MAT, BAT_COC)]),
  ],
  MAN_KEEP_CALL_ACTIVE: [
    Y(w('đừng (?:có )?(?:gác|cúp|tắt) máy|cúp máy là|không được (?:ngắt|tắt|cúp)(?: máy)?|mở máy quay suốt|giữ máy'), [hoac(VIEC_BAT_KY, RA_ATM)]),
  ],

  CRED_OTP_SHARE: [
    Y(DUA_MA, [NGUOI_DOI, hoac(CO, SAI)], { khong: [DAN_GIU_MA, VIEC_THAT] }),
    Y(DUA_MA, [w('bình chọn|bầu chọn|người quen xác nhận|gửi nhầm|lát có mã|mã 6 số gửi về máy')]),
  ],
  CRED_CARD_SECRET: [Y(DUA_THE, [NGUOI_DOI, hoac(CO, SAI)])],
  CRED_ID_BIOMETRIC_DOCS: [Y(DUA_MAT, [NGUOI_DOI, hoac(CO, SAI)], { khong: [VIEC_THAT, w('trong ứng dụng ngân hàng')] })],
  DEV_REMOTE_CONTROL_APP: [Y(DUA_MAY, [hoac(NGUOI_DOI, w('cho phép')), hoac(CO, SAI)])],
  DEV_INSTALL_APK_UNKNOWN: [Y(TAI_NGOAI, [NGUOI_DOI, hoac(CO, SAI)])],

  FIN_SAFE_ACCOUNT: [
    Y(GOM_HET, [GIU_HO]),
  ],
  FIN_CASH_COURIER: [
    Y(TIEN_MAT, [CUA, hoac(NGUOI_NHA_GAP_NAN, BAT_COC, VONG, w('luật sư|công an|cán bộ|điều tra|bí mật'))], { khong: [w('lì xì|đám cưới|mừng thọ|bánh chưng')] }),
  ],
  FIN_ACCOUNT_OPENING_FOR_OTHERS: [Y(THUE_TK, [w('tài khoản|thẻ|sim'), w('uống nước|tiền tươi|nhận \\S+ triệu|lương hộ|cho (?:bác|tôi|tui|mẹ|cô|chú)|hoa hồng|trả|thù lao|không cần biết')])],
  CRED_BANK_LOGIN: [Y(THUE_TK, [w('thẻ'), w('sim'), w('giao|đưa|gửi')])],
  FIN_MISTAKEN_TRANSFER_REDIRECT: [Y(VAO_NHAM, [w('đòi|bắt|kêu|bảo|nói'), w('số khác|tài khoản khác|số lạ|số (?:của )?người khác|một số khác')])],
  FIN_TRANSFER_REQUEST: [
    Y(TRA_TIEN, [NGUOI_DOI, SAI, CO], { khong: [VIEC_THAT, w('cô giáo|nhà trường|học phí')] }),
    Y(TRA_TIEN, [hoac(NGUOI_NHA_GAP_NAN, QUA_KET, BAT_COC, VAO_NHAM)]),
    Y(w('trả lại|gửi trả|chuyển trả'), [VAO_NHAM]),
    Y(RA_ATM, [w('bấm (?:số|theo)|nó chỉ|họ chỉ|đừng gác máy|đừng cúp|cúp máy'), NGUOI_DOI]),
    Y(TRA_TIEN, [TRUNG, PHI], { khong: [w('trúng tuyển|trúng gió')] }),
    Y(TRA_TIEN, [MON_DAU_TU, LOI_LON]),
    Y(w('ứng|nạp'), [w('nhiệm vụ|đơn combo'), w('hoàn|hoa hồng'), SO_TIEN]),
    Y(w('đưa (?:hết|thêm|vô|vào)|nạp|kiếm thêm'), [MON_DAU_TU, LOI_LON]),
    Y(TRA_TIEN, [CHUC_SAC, w('giữ kín|hoàn|gửi vào|stk|số tài khoản')]),
    Y(w('(?:nộp|đóng|ứng|đặt)(?: \\S+)? trước'), [w('visa|lương|xuất khẩu|đơn hàng|suất'), SO_TIEN, w('stk|số tài khoản|hộ chiếu|giữ')]),
  ],
  ID_FAMILY_EMERGENCY_THIRD_PARTY: [Y(NGUOI_NHA_GAP_NAN, [SO_TIEN, w('luật sư|bác sĩ|thầy giáo|cô giáo|công an|người gọi|có người|cầm máy|số tài khoản|stk|tiền mặt')], { khong: [w('đã ra viện|xuất viện rồi|bảo hiểm trả')] })],
  ID_AUTHORITY_IMPERSONATION: [Y(CHUC_SAC, [TRA_TIEN, w('ứng|giữ kín|số tài khoản|stk')])],
  OFF_ROMANCE_EMERGENCY: [Y(YEU_XA, [hoac(QUA_KET, TRA_TIEN), hoac(SO_TIEN, w('đóng|nộp|chuyển|gửi'))])],
  OFF_ADVANCE_FEE: [
    Y(TRA_TIEN, [TRUNG, PHI], { khong: [w('trúng tuyển|trúng gió')] }),
    Y(QUA_KET, [TRA_TIEN]),
    Y(w('(?:nộp|đóng|ứng|đặt)(?: \\S+)? trước'), [w('visa|lương|xuất khẩu|đơn hàng|suất'), SO_TIEN, w('stk|số tài khoản|hộ chiếu|giữ')]),
    Y(w('ứng|nạp'), [w('nhiệm vụ|đơn combo|đơn (?:cuối|thứ|tiếp)|đơn hàng ảo'), w('hoàn|hoa hồng|số dư'), SO_TIEN]),
  ],
  OFF_TASK_PREPAY: [Y(w('nhiệm vụ|đơn combo|đơn (?:cuối|thứ|tiếp)'), [w('ứng|nạp|đặt cọc'), w('hoàn|hoa hồng|số dư')])],
  OFF_INVESTMENT_GUARANTEE: [Y(MON_DAU_TU, [LOI_LON, w('nạp|đưa|góp|mua|suất|tham gia')])],
  OFF_SPIRITUAL_FEE: [Y(VONG, [hoac(TIEN_MAT, SO_TIEN, w('tháo|đưa|cúng|lễ'))], { khong: [w('chùa làng|giỗ')] })],

  // ── TIN MỒI, LỜI ĐỜI THƯỜNG: một mình ra "Nghi ngờ" ───────────────────────────────────────
  MAN_COLD_APPROACH: [
    Y(w('nghe rõ (?:không|chưa)|có nghe (?:thấy )?không'), [w('tắt|cúp|im re|im lặng|gác máy'), w('gọi|số lạ|nhấc')]),
    Y(w('có mấy người|ở nhà ban ngày|(?:sống|ở) (?:cùng|với) ai|(?:sống|ở) một mình|mấy người ở'), [w('khảo sát|(?:có|hai|mấy) (?:người|cô|anh|chị|đứa)(?: \\S+){0,8} hỏi|chương trình|biên tập|phỏng vấn'), w('tới|đến|gọi|quay lại|nhắn lại|cho biết|hẹn')], { khong: [w('tổ trưởng|điều tra dân số|y tá|bác sĩ|công an khu vực|tạm trú')] }),
    Y(w('cán bộ gọi lại|sẽ có (?:cán bộ|người) (?:gọi|tới|liên hệ)|gọi lại làm việc'), [w('cúp|không nói|hổng nói|hỏi có phải|gọi hỏi')]),
    Y(w('cuộc gọi tự động|giọng máy|bấm (?:số|phím) \\d'), [w('giấy triệu tập|triệu tập|chưa nhận|khoản nợ|phạt|khoá|khóa|hồ sơ|bưu phẩm')]),
    Y(w('kết bạn|nhắn cho|làm quen|trò chuyện|chúc ngủ ngon'), [w('ở (?:canada|mỹ|úc|anh|đức|nước ngoài)|anh tây|ông tây|người tây|nói tiếng việt như|về hưu muốn|một mình với con|người chân thành')]),
    Y(w('nhà băng|ngân hàng'), [w('dùng ngân hàng nào|có nhiều không|còn bao nhiêu|số dư (?:bao|có)|gửi (?:ở )?đâu'), w('gọi|hỏi')]),
    Y(w('thừa kế|di sản|quá cố'), [w('cùng họ|đại diện|khách hàng|trả lời|liên hệ')], { khong: [w('văn phòng công chứng|toà|tòa')] }),
    Y(w('rảnh (?:\\S+ )?(?:phút|chút)|để em gọi'), [w('sắp hết|hết hạn|hết điểm|đổi quà|hội viên'), w('chăm sóc khách hàng|bên em|hướng dẫn')]),
  ],
  MAN_TOO_GOOD_OFFER: [
    Y(w('vòng quay|tri ân|may mắn|quay thưởng|rút thăm'), [w('phản hồi|trả lời|nhắn|soạn|gọi lại'), w('nhận quà|hướng dẫn|liên hệ')], { khongLinkThat: true, khong: [w('soạn tc|tu choi|từ chối|the le|thể lệ')] }),
    Y(w('miễn phí|không mất tiền|quà|dầu ăn|ăn trưa'), [w('hội trường|nhà nghỉ|khách sạn|xe đưa đón|đưa đón'), w('giáo sư|xương khớp|sức khoẻ|sức khỏe|đi một mình|đất nền|đi xem|nghe')], { khong: [w('trạm y tế|phường|tổ dân phố|bệnh viện')] }),
    Y(w('(?:ba|3|nhiều|bốn) đời|gia truyền|lương y|bệnh viện trả về'), [w('dứt (?:hẳn|điểm)|khỏi hẳn|chữa'), w('số điện thoại|gọi cho|liên hệ|nhắn|zalo')]),
    Y(w('duyệt sẵn|hạn mức|vay'), [w('không thế chấp|nợ xấu|không gọi người thân'), w('zalo|kết bạn|nhắn|liên hệ')], { khongLinkThat: true }),
    Y(w('từng bị (?:mất tiền|lừa)|bị mất tiền trên mạng|bị lừa (?:tiền|trên mạng)'), [w('luật sư|chuyên gia|chúng tôi|đội ngũ'), w('inbox|nhắn|kể lại|tư vấn|liên hệ')]),
    Y(w('soi cầu|số đẹp|cho số|chốt số'), [w('thầy|trúng|hữu duyên|hậu tạ|vip')]),
    Y(w('đất nền|lô đất|sổ hồng'), [w('nửa giá|bán lỗ|kẹt tiền|giá chỉ'), w('xe đưa đón|quà|cuối tuần|liên hệ|đi xem')]),
    Y(w('miễn phí|suất|phát tiền|đại sứ|người mẫu'), [w('telegram|vào nhóm|vô nhóm|nhóm này|nhắn lại họ tên'), w('đăng ký|hướng dẫn|mời thêm|xếp trước|biên tập|chỉ huy')]),
    Y(w('(?:nhà nước|chính phủ) (?:sắp )?(?:phát|cho|tặng|trả) tiền'), [w('nhóm|chuyền nhau|chia sẻ|mời thêm|kẻo bị xoá|kẻo bị xóa')]),
  ],
  MAN_HEALTH_MIRACLE_CLAIM: [Y(w('dứt hẳn|khỏi hẳn|dứt điểm|bệnh viện trả về'), [w('liệu trình|(?:ba|3) đời|lương y|gia truyền'), w('tiểu đường|ung thư|xương khớp|huyết áp|tai biến|gan|thận')])],
  WEB_LINK_LURE: [
    { ...Y(w('ảnh|hình|clip|video'), [w('có (?:bác|cô|chú|bà|ông|anh|chị|bạn)|đám cưới|chụp|lén'), w('xem|coi|nè|nha')], { khong: [w('album nhà|con gửi|cháu gửi')] }), canLink: true },
    { ...Y(w('đơn hàng|bưu phẩm|kiện hàng'), [w('chưa xác nhận|xác nhận địa chỉ|chưa giao|thiếu'), w('kiểm tra|xác nhận|xem|cập nhật')]), canLink: true },
  ],
};

module.exports = { DIRECT };
