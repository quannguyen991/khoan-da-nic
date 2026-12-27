'use strict';
/**
 * ══════ KHỐI W14 — KHUNG BA PHẦN: AI XƯNG · CỚ GÌ · ĐÒI GÌ (rule 2.1.0, 23/12/2026) ══════
 *
 * Chiêu đổi mỗi tháng, nhưng vụ nào cũng đủ ba phần: một VAI để tin ("em bên dân số phường"),
 * một CỚ để vội ("chốt hồ sơ kẻo mất suất"), và một việc bị ĐÒI ("chuyển trước phí"). Đo trên
 * tin soạn theo cảnh báo 12/2026: luật 2.0.0 chỉ bắt đúng 19/38 vì chờ đúng cụm, đúng thứ tự.
 *
 * Mỗi phần chỉ nổ khi HAI PHẦN KIA cùng có mặt gần đó, nên một phần đứng riêng ("phường báo có
 * hỗ trợ sinh con") vẫn im. Phần nào ra mã phần đó, bộ luật cộng điểm như cũ: không trọng số mới.
 *
 * Phần ĐÒI chỉ gồm việc không nơi thật nào nhờ qua điện thoại hay tin nhắn. "Nộp tại quầy",
 * "mang giấy tờ ra phường" không nằm trong đó.
 *
 * Nguồn chiêu: xem `eval/tet-2027/README.md`. Dữ liệu thuần, không trọng số.
 */
const TR = '(?<![a-zà-ỹ0-9])';
const SA = '(?![a-zà-ỹ0-9])';
const w = (s) => TR + '(?:' + s + ')' + SA;
const hoac = (...ds) => '(?:' + ds.join('|') + ')';

/** Bài cảnh báo thật, hoặc chuyện đã qua mà người kể không mắc. Chỉ làm khung này không nổ (§12). */
const BAI_CANH_BAO = w('cảnh giác|khuyến cáo|kẻ gian|kẻ xấu|đối tượng|thủ đoạn|đề phòng|chiêu trò|phóng sự|bản tin');
const DA_THOAT = w('may mà|may là|không mất đồng nào|không mất gì|cúp máy luôn|cúp luôn|không tin nên|biết ngay là lừa');
const Y = (pattern, cung, them = {}) => ({
  pattern, cung, scope: 'khong_canh_bao', toanTin: true, daiNhat: 900, ...them,
  khong: [BAI_CANH_BAO, DA_THOAT, ...(them.khong || [])],
});

const SO_TIEN = hoac('\\d[\\d.,]*\\s*(?:k|đ|d|tr|triệu|trieu|ngàn|nghìn|đồng|vnd|vnđ|củ|tỷ)' + SA, '\\d+tr\\d*',
  w('(?:(?:một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|mươi|mấy|vài|chục|trăm|lăm|rưỡi)\\s+){1,4}(?:triệu|ngàn|nghìn|tỷ|tỉ|chai)'));

// ── VAI ─────────────────────────────────────────────────────────────────────────────────────
const CONG_QUYEN = w('công an|cảnh sát|csgt|viện kiểm sát|toà án|tòa án|bộ đội|quân đội|đơn vị (?:bộ đội|quân đội|quân sự)|uỷ ban|ủy ban|ubnd'
  + '|cán bộ (?:xã|phường|huyện|tỉnh|tư pháp|địa chính|dân số|chính sách|phụ trách)|địa chính|tư pháp (?:xã|phường)|dân số (?:xã|phường)|đoàn công tác|lãnh đạo (?:xã|phường|huyện|tỉnh)');
const THUE_BHXH = w('bảo hiểm xã hội|bên bảo hiểm|bhxh|vssid|cơ quan thuế|cán bộ thuế|chi cục thuế|bên thuế');
const NGAN_HANG = w('nhân viên ngân hàng|bên ngân hàng|ngân hàng (?:gọi|báo|nhắn)|tổng đài ngân hàng');
const NHA_MANG_DIEN = w('nhân viên nhà mạng|bên nhà mạng|nhà mạng (?:gọi|báo)|điện lực|bên điện|bên nước|tổng đài viên');
const GIAO_HANG = w('shipper|bên giao hàng|nhân viên giao hàng|bưu tá|bên vận chuyển|người giao hàng');
/** Bác kể lại: người đòi là "nó", "họ", "có đứa xưng…" chứ không phải người nhà. */
const KE_LAI = w('(?:nó|họ|tụi nó|bọn nó|người ta|người lạ|đầu dây bên kia) (?:nói|bảo|kêu|biểu|dặn|hướng dẫn|đòi|bắt|gọi)|(?:có )?(?:đứa|người|cô|cậu|ông|anh|bà) (?:nào )?(?:gọi |đó )?(?:tự )?xưng');
const MOI_VAI = hoac(CONG_QUYEN, THUE_BHXH, NGAN_HANG, NHA_MANG_DIEN, GIAO_HANG, KE_LAI);

// ── CỚ ──────────────────────────────────────────────────────────────────────────────────────
const CO_DUOC_CHO = w('hỗ trợ (?:sinh con|sinh đẻ|quà tết|tết|thai sản|người cao tuổi)|gói hỗ trợ|suất hỗ trợ|tiền hỗ trợ|tiền sinh con|trợ cấp|an sinh|lương hưu|quà đáp lễ|quà tri ân|tặng (?:quà|ông|bà|bác|cô|chú)|thăm hỏi|được nhận|giải ngân|hoàn thuế|hoàn tiền');
const CO_GIAY_TO = w('tích hợp tài khoản|đồng bộ (?:dữ liệu|vneid)|mã định danh|sổ đỏ|sổ hồng|thuế đất|cập nhật (?:sinh trắc|sinh trắc học|vneid|vssid|dữ liệu|thông tin|sổ)|sinh trắc học|sai thông tin|hồ sơ (?:thiếu|sai|chưa)|chốt hồ sơ|cắt suất|hoàn tất thủ tục|làm thủ tục');
const CO_RAC_ROI = w('hội viên|trừ tiền (?:hằng|hàng|mỗi) tháng|chuyển nhầm|chuyển lộn|gửi nhầm số tài khoản|sắp bị khoá|sắp bị khóa|bị khoá sim|bị khóa sim|bị cắt (?:điện|nước|sim)|phạt nguội|lỗi vi phạm|nợ cước|liên quan (?:đến |tới )?(?:vụ|đường dây)|tăng gấp đôi'
  + '|bị treo|bị từ chối|đóng băng|sai cú pháp|nhập sai|rửa tiền|ma tuý|ma túy|hộ chiếu giả|đang điều tra|vừa quẹt|va chạm|bảo lãnh|cấp cứu|tai nạn|lệ phí|trừ phí|định kỳ|đăng ký dịch vụ|thẻ (?:giao hàng|hội viên)|kiểm định|đồng bộ');
const CO_DAT_HANG = w('(?:cần|đặt|gọi đặt) (?:\\d+ )?(?:suất|mâm|bàn|phần|hộp|thùng|quán|hàng|tiệc|cỗ|cơm)|đặt quán (?:tui|tôi|em|chị|anh)');
const MOI_CO = hoac(CO_DUOC_CHO, CO_GIAY_TO, CO_RAC_ROI);

// ── ĐÒI ─────────────────────────────────────────────────────────────────────────────────────
const DOI_MA = w('(?:đọc|gửi|nhắn|cho|báo|nhập)(?: \\S+){0,5} (?:mã otp|otp|mã xác nhận|mã xác thực|mã số|dãy số|6 số|sáu số|mã vừa)');
const DOI_MAT_KHAU = w('(?:cho|đọc|gửi|nhắn|nhập|cung cấp)(?: \\S+){0,6} (?:mật khẩu|mã pin|pass|số thẻ)');
const DOI_KHUON_MAT = w('quay (?:video|clip)|(?:xoay|quay) mặt|chớp mắt|quay trái|quay phải|mở camera|(?:gửi|chụp)(?: \\S+){0,3} (?:ảnh |hình )?(?:căn cước|cccd|cmnd)(?: \\S+){0,2} (?:hai mặt|2 mặt)|căn cước hai mặt|cccd 2 mặt');
const DOI_CAI = w('(?:tải|cài|cài đặt)(?: \\S+){0,2} (?:file|tệp|ứng dụng|app|phần mềm|apk)(?: \\S+){0,2} (?:em|cháu|con|anh|chị|họ|cán bộ|nó)(?: \\S+)? gửi|(?:tải|cài) (?:file|ứng dụng|app|phần mềm)(?: \\S+){0,4} (?:qua zalo|trong zalo|theo link)');
const DOI_MAN_HINH = w('chia sẻ màn hình|share màn hình|chiếu màn hình');
const DOI_TIEN = hoac(
  w('(?:chuyển|nộp|đóng|gửi|ứng|ck|đưa|cọc|chuẩn bị)(?: \\S+){0,7} (?:vào (?:số )?(?:tài khoản|stk|tk)|vô (?:số )?(?:tài khoản|stk|tk)|số tài khoản|cho (?:em|cháu|anh|chú|cán bộ|họ|nó|trưởng đoàn|bên)|sang cho|momo)'),
  w('(?:nộp|đóng|chuyển|ck|gửi) trước|trả trước|ứng (?:tiền|trước)|chuyển hết|bấm vay|vay (?:tiền )?(?:trên|trong) app'));
const DOI_THE_CAO = w('(?:mua|cào|đọc)(?: \\S+){0,4} (?:thẻ cào|thẻ nạp|card điện thoại|mã thẻ)');
const DOI_MUA_HO = w('(?:mua|đặt|lấy)(?: \\S+){0,1} (?:giúp|dùm|giùm|hộ|thêm)(?: \\S+){0,8}|ứng tiền mua');
/** Đòi đúng một con số, và phải đưa ngay. Tin nhắc cước thật cũng có số tiền nên chỉ ghép với vai công quyền hoặc lời kể. */
const DOI_SO_TIEN = w('(?:đóng|nộp|chuyển|nạp|ứng|đưa|gửi)(?: \\S+){0,3}') + '\\s+' + SO_TIEN;
const MOI_DOI = hoac(DOI_MA, DOI_MAT_KHAU, DOI_KHUON_MAT, DOI_CAI, DOI_MAN_HINH, DOI_TIEN, DOI_THE_CAO);
/** Ra quầy, ra phường, ứng dụng chính chủ: việc thật. Phần đòi trong câu này không tính. */
const LAM_TRUC_TIEP = w('nộp (?:hồ sơ )?trực tiếp|bộ phận một cửa|tại quầy|ra quầy|đến nhà văn hoá|đến nhà văn hóa|biên lai thuế|kho bạc');
const K = { khong: [LAM_TRUC_TIEP] };

/** Phần ĐÒI ra mã nào thì khai một dòng: cần có VAI và CỚ ở gần. */
const doi = (p, them = K) => [Y(p, [MOI_VAI, MOI_CO], them)];

// ── Món hời ép cọc: không cần ai xưng gì ────────────────────────────────────────────────────
const MON_HOI = w('vé|cặp vé|giỏ quà|hàng tết|vé tàu|vé xe|vé máy bay|pháo hoa|giàn phun|tour|combo|phòng|iphone|chó|mèo|suất|hàng nội bộ|slot|gói quà');
const HOI_EP = w('nội bộ|giá gốc|vé ưu tiên|rẻ bằng nửa|nửa giá|nhượng lại|kẻo hết|không là hết|k là hết|ko là hết|nhiều người (?:hỏi|đăng ký)|hết sạch|hết nhanh|còn (?:đúng )?\\d+ (?:vé|suất|chỗ|slot|phòng)|số lượng có hạn|rất nhiều người|người khác (?:chốt|lấy|đặt)|chậm \\d+ phút|trong \\d+ phút|không (?:nhận )?kiểm hàng|không được kiểm hàng');
const COC_TRUOC = w('cọc trước|cọc (?:\\d+|một nửa)(?: ?%)?|chuyển (?:tiền )?ngay|chuyển (?:khoản )?trước|ck (?:trước|trc|ngay)|đóng (?:\\S+ )?(?:giữ chỗ|trước)|chuyển khoản (?:giữ|đủ|thanh toán trước)|thanh toán trước|đặt cọc (?:ngay|trước)|chuyển cọc');
const DA_XONG = w('đã thanh toán|đã giữ|đã nhận cọc|cọc trước \\S+ \\S+ rồi|tại quầy|mua trực tiếp|xem hàng trước|kiểm tra hàng');
const H = { khong: [DA_XONG] };

const LAI = hoac('\\d+(?:[.,]\\d+)?\\s*%\\s*(?:/ ?|một |mỗi |1 )tháng', w('(?:lãnh|lấy|trả|nhận|hưởng) lãi|lãi (?:suất )?cao|mỗi tháng (?:lãnh|nhận|lấy)|lãi (?:\\S+ ){0,3}(?:một|mỗi|1) tháng'));
const GOP = w('góp vốn|uỷ thác|ủy thác|hùn vốn|góp (?:tiền|vào)|đầu tư|tiền nhàn rỗi|gửi vốn');
const CHAC_AN = w('không (?:có )?rủi ro|không phải làm gì|đứng ra bảo đảm|bảo đảm|cam kết|gọi thêm|rủ thêm|kêu thêm|tháng đầu trả đủ|bao lỗ');
const NGUOI_THAT = { khong: [w('ra quầy|làm sổ|sổ tiết kiệm|kỳ hạn \\d+')] };

const THUOC = w('gia truyền|đặc trị|chữa khỏi|dứt điểm|khỏi hẳn|trị tận gốc|sâm|thực phẩm chức năng|hộp thuốc');
const KHOI_VIEN = w('không cần (?:đi |thuốc )?(?:bệnh viện|viện|khám)|ngưng thuốc|dừng thuốc|thần dược|khỏi đi (?:bệnh viện|viện)|bỏ (?:hẳn )?thuốc tây|khỏi hoàn toàn|không tái phát|\\d+ liệu trình|ba đời|3 đời');
const BAC_SI_THAT = { khong: [w('tái khám|đơn thuốc cũ|đừng tự ý')] };

// ── ĐÓNG TRƯỚC ĐỂ ĐƯỢC NHẬN ─────────────────────────────────────────────────────────────────
// Vay phải nộp phí, rút tiền phải nạp thêm, học bổng phải cọc, đơn thứ ba phải ứng: cùng một khung.
// Nơi thật trừ phí vào khoản sẽ trả, không bắt người nhận bỏ tiền ra trước.
const BO_TIEN_RA = w('(?:nạp|nộp|đóng|chuyển|ứng|đặt cọc|cọc|tạm ứng|bổ sung)(?: \\S+){0,4} (?:\\d[\\d.,]*(?: ?%|k|tr| triệu| nghìn| ngàn|đ| ?000)?|phí|tiền|thuế|vốn|cọc|thêm|triệu)');
const DUOC_NHAN = w('mới (?:được |cho |đủ điều kiện )?(?:rút|giải ngân|nhận)|được (?:phép )?rút|để (?:được )?(?:rút|nhận|giải ngân|mở (?:khoá|khóa|đóng băng)|mở đóng băng|kích hoạt)|lệnh rút|rút (?:toàn bộ|lợi nhuận|gốc)|thì (?:bên \\S+ )?(?:giải ngân|hệ thống hoàn)|sẽ (?:được )?hoàn|hoàn trả|hoàn (?:lại|tiền)|hoàn \\d+|thanh toán (?:một thể|đủ)|giữ (?:chỗ|suất)');
const CO_KET = w('bị treo|bị từ chối|đóng băng|chưa hoàn tất|sai (?:tên|cú pháp|thông tin)|khoản vay|giải ngân|hoa hồng|đơn (?:thứ|bù trừ|cuối)|học bổng|lợi nhuận|sàn|số dư|chứng minh (?:năng lực )?tài chính|xác minh|trúng|phần thưởng|kho bạc|hội viên|làm thử');
const DONG_TRUOC = { khong: [w('hoàn thuế|trả góp|vé xe|đặt phòng|tiền cọc nhà|siêu thị|điện máy|bảo hành')] };

/** Dặn nói dối nhân viên ngân hàng khi đi rút tiền: không việc đàng hoàng nào cần tới. */
const NOI_DOI_NGAN_HANG = [w('ngân hàng|giao dịch viên|quầy'), w('hỏi'), w('thì (?:bảo|nói|khai|trả lời)|nói là|bảo là|khai là|đừng nói|cứ nói')];

const DIRECT = {
  ID_AUTHORITY_IMPERSONATION: [
    Y(CONG_QUYEN, [MOI_CO, MOI_DOI], K),
    // Đặt hàng số lượng lớn rồi nhờ mua hộ món khác, ứng tiền trước.
    Y(CONG_QUYEN, [CO_DAT_HANG, w('(?:mua|đặt) (?:\\S+ )?(?:giúp|dùm|giùm|hộ)|ứng tiền|chuyển tiền trước|chuyển tạm|đại lý (?:này|chỉ định)|cọc cho họ')]),
  ],
  ID_TAX_BENEFIT_IMPERSONATION: [Y(THUE_BHXH, [MOI_CO, MOI_DOI], K)],
  ID_BANK_IMPERSONATION: [Y(NGAN_HANG, [MOI_CO, MOI_DOI], K)],
  ID_UTILITY_IMPERSONATION: [Y(NHA_MANG_DIEN, [MOI_CO, MOI_DOI], K)],
  ID_DELIVERY_IMPERSONATION: [Y(GIAO_HANG, [CO_RAC_ROI, MOI_DOI], K)],

  // Công an, toà án thật không bắt ai trốn đi nơi khác hay cắt liên lạc với gia đình.
  MAN_SECRECY: [Y(w('làm việc bí mật|bí mật điều tra|điều tra bí mật|giữ bí mật|tuyệt mật|không được kể|đừng nói (?:với |cho )?ai|cấm nói'), [hoac(CONG_QUYEN, w('cơ quan điều tra|điều tra viên')), w('một mình|tắt (?:máy|liên lạc|điện thoại)|nhà nghỉ|khách sạn|gia đình|con cái|chồng|vợ')])],

  MAN_COVER_STORY: [
    Y('\\*\\*?\\d{2}\\*|' + w('chuyển hướng cuộc gọi|chuyển tiếp cuộc gọi'), [w('kích hoạt|bảo mật|miễn phí|chặn (?:số|cuộc gọi) rác|khuyến mãi|nâng cấp')]),
    Y(w('thì (?:bảo|nói|khai|trả lời)|nói là|bảo là|khai là'), [w('ngân hàng|giao dịch viên'), w('hỏi'), w('rút|tất toán|chuyển')]),
    Y(MOI_CO, [MOI_VAI, MOI_DOI], K),
    Y(w('huỷ (?:gói )?hội viên|hủy (?:gói )?hội viên|huỷ gói|hủy gói'), [w('quét|nhập|chia sẻ màn hình|chuyển|bấm'), w('tài khoản|số tiền|hoàn lại|mã')]),
    Y(CO_DAT_HANG, [CONG_QUYEN, w('(?:mua|đặt) (?:\\S+ )?(?:giúp|dùm|giùm|hộ)|ứng tiền|chuyển tiền trước|chuyển tạm|đại lý (?:này|chỉ định)|cọc cho họ')]),
  ],

  MAN_STRANGER_DEMAND: [Y(KE_LAI, [MOI_CO, hoac(MOI_DOI, DOI_SO_TIEN)], K)],

  CRED_OTP_SHARE: doi(DOI_MA),
  CRED_PASSWORD_PIN: doi(DOI_MAT_KHAU),
  CRED_BANK_LOGIN: [
    { ...Y(w('smart otp|mã otp|digibank|ngân hàng số|m ?banking|internet banking'), [w('tạm dừng|hết hạn|khoá|khóa|vô hiệu|ngưng'), w('cập nhật|đăng nhập|xác thực|gia hạn')]), canLink: true },
  ],
  CRED_ID_BIOMETRIC_DOCS: doi(DOI_KHUON_MAT),
  DEV_INSTALL_APK_UNKNOWN: doi(DOI_CAI),
  DEV_SCREEN_SHARE_BANKING: doi(DOI_MAN_HINH),
  FIN_GIFT_CARD_PAYMENT: doi(DOI_THE_CAO),
  FIN_PROXY_PURCHASE: [Y(DOI_MUA_HO, [CONG_QUYEN, CO_DAT_HANG, w('chuyển tiền trước|ứng tiền|ứng trước|(?:trả|thanh toán)(?: \\S+)? một thể|trả một lượt|hoàn tiền|cọc cho họ|trả (?:sau|lại)')])],

  FIN_TRANSFER_REQUEST: [
    ...doi(DOI_TIEN),
    Y(DOI_SO_TIEN, [hoac(CONG_QUYEN, THUE_BHXH, KE_LAI), MOI_CO], { khong: [LAM_TRUC_TIEP, w('biên lai|kho bạc|thông báo nộp')] }),
    Y(BO_TIEN_RA, [DUOC_NHAN, CO_KET], DONG_TRUOC),
    Y(w('rút(?: hết)?(?: tiền)?|tất toán|chuyển khoản lớn'), NOI_DOI_NGAN_HANG),
    Y(w('mua ngay|mua liền|giảm \\d+ ?%|suất cuối'), [THUOC, KHOI_VIEN], BAC_SI_THAT),
    Y(COC_TRUOC, [MON_HOI, HOI_EP], H),
    Y(GOP, [LAI, CHAC_AN, hoac(SO_TIEN, w('đưa tiền|đưa tiền mặt|chuyển|góp vào'))], NGUOI_THAT),
    Y(w('nhập (?:đúng )?số tiền'), [w('quét'), w('huỷ|hủy|hoàn lại|hoàn tiền')]),
    Y(w('(?:chuyển|gửi|đóng|đặt|cọc|ck)(?: \\S+)? trước'), [THUOC, KHOI_VIEN], BAC_SI_THAT),
    Y(w('mua (?:\\S+ ){0,4}'), [w('du lịch miễn phí|tour 0 đồng|tri ân|hội trường|hội thảo'), THUOC, w('trả lại tiền|hoàn lại tiền|hoàn tiền|trợ giá|vài suất')]),
  ],
  OFF_ADVANCE_FEE: [
    Y(BO_TIEN_RA, [DUOC_NHAN, CO_KET], DONG_TRUOC),
    Y(COC_TRUOC, [MON_HOI, HOI_EP], H),
    Y(w('phí (?:hồ sơ|kích hoạt|giải ngân|đặt chỗ|làm thủ tục)'), [w('nộp|đóng|chuyển|ứng'), w('trước|giải ngân|số tài khoản|stk')], K),
    Y(w('(?:chuyển|gửi|đóng|đặt|cọc|ck)(?: \\S+)? trước'), [THUOC, KHOI_VIEN], BAC_SI_THAT),
    Y(w('trả lại tiền|hoàn lại tiền|hoàn tiền|trợ giá'), [w('du lịch miễn phí|tour 0 đồng|tri ân|hội trường|hội thảo'), THUOC, w('mua|hộp|triệu')]),
  ],
  OFF_INVESTMENT_GUARANTEE: [Y(GOP, [LAI, CHAC_AN], NGUOI_THAT)],
  MAN_HEALTH_MIRACLE_CLAIM: [Y(THUOC, [KHOI_VIEN], BAC_SI_THAT)],

  // ── Tin mồi mới trong mùa Tết: một mình ra "Nghi ngờ" ─────────────────────────────────────
  MAN_TOO_GOOD_OFFER: [
    Y(MON_HOI, [w('nội bộ|giá xưởng|rẻ hơn|rẻ bằng nửa|nửa giá'), w('ib|inbox|nhắn|liên hệ|zalo|cần')], H),
    Y(GOP, [w('lãi suất cao|lãi cao|gấp (?:hai|ba|đôi)|lãi gấp'), w('không (?:có )?rủi ro|cam kết|bảo đảm')], NGUOI_THAT),
    Y(w('tour 0 đồng|du lịch miễn phí|đi chơi miễn phí|ăn ở miễn phí'), [w('được chọn|chúc mừng|tri ân|mời|ghi danh|tặng'), w('căn cước|cccd|địa chỉ|số điện thoại|ghi danh|đăng ký')]),
    Y(w('rút (?:bảo hiểm xã hội|bhxh)|bảo hiểm xã hội (?:1|một) lần|bhxh (?:1|một) lần'), [w('siêu tốc|nhanh|liền|trong ngày|đơn giản'), w('nhận làm|ib|inbox|tư vấn|liên hệ|zalo')], K),
  ],
  WEB_LINK_LURE: [
    { ...Y(w('hình|ảnh|mẫu|hình tham khảo|ảnh mẫu'), [w('đặt|mua|món|đơn'), w('xem|bấm|vào|mở')]), canLink: true },
  ],
};

module.exports = { DIRECT };
