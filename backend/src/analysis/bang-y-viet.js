'use strict';
/**
 * ══════ BẢNG Ý TIẾNG VIỆT — 29/12/2026 (rule 3.8.0) ══════
 *
 * Hai đợt trước đo thấy: viết thêm mẫu câu cho từng thủ đoạn chỉ sửa được tin đã đọc, tin lạ gần như không nhích. Cách ghép ý
 * của `tieng-nuoc-ngoai.js` thì lan sang tin lạ được, nên làm lại cho tiếng Việt: mỗi Ý là một nhóm chữ, bộ luật nhìn các ý
 * đứng CÙNG NHAU trong một khoảng ngắn chứ không nhìn câu.
 *
 * Kết quả chỉ THÊM tín hiệu, không bớt gì (§4.2). Phép ghép nào vào được `GHEP` là do đo trên toàn bộ kho đã mở
 * (`scripts/cham-cap-y.js`), không do đoán.
 */
const { coLinkNgoaiVn } = require('./link-la');
const { boDau, chuanDauThanh } = require('./context-builder');

const Y = {
  // ── ai đang nói
  coQuan: 'công an|cảnh sát|an ninh mạng|viện kiểm sát|kiểm sát viên|t(?:òa|oà) án|đội hình sự|điều tra viên|điều tra|thi hành án|chi cục|cục thuế|bên thuế|hải quan|csgt|cán bộ (?:phường|xã|quận|công an|thuế|bảo hiểm|điều tra)|cơ quan (?:chức năng|điều tra|công an|thuế)|bộ công an|tổng cục|interpol|trát hầu|hầu tòa|hầu toà|viện kiểm',
  dichVu: 'điện lực|evn|nhà mạng|viettel|vinaphone|mobifone|vnpt|bảo hiểm xã hội|bhxh|bảo hiểm y tế|bưu điện|bưu cục|tổng đài|shopee|lazada|tiki|tiktok shop|giao hàng|shipper|ship|vneid|dịch vụ công|cskh|ngành điện|bên viễn thông|ghtk|ghn|bên sàn|công an mạng',
  nganHang: 'ngân hàng|vietcombank|techcombank|bidv|agribank|vietinbank|mb bank|sacombank|vpbank|acb|tpbank|thẻ tín dụng|tín dụng',
  keNguoiLa: '(?:có|bị) (?:một |1 |mấy |cái |thằng |con |ông |bà |cô |chú |anh |chị |đứa |người )+(?:lạ |nào |ta )*(?:gọi|nhắn|kết bạn|liên hệ|đến|tới|xưng|bảo|rủ|quen)|người lạ|số lạ|quen (?:qua|trên) mạng|(?:tự )?xưng (?:là|danh)|người (?:ta )?xưng|nó (?:bảo|nói|kêu|đòi|dọa|doạ|hứa|xưng)|(?:họ|người ta|bên đó|tụi nó|chúng nó|bọn nó) (?:bảo|nói|kêu|đòi|dọa|doạ|hứa|bắt)|nghe (?:lời|hứa|người)|"?thầy"? online|người (?:quen )?trên mạng|đầu dây|nối máy|một (?:bà|ông|anh|chị|cô|người) (?:gọi|trên|nói|bảo|xưng)|quen (?:một|1) (?:anh|chị|ông|bà|cô|người)|cô gái (?:trẻ|gọi)|bị (?:người ta |nó )(?:doạ|dọa)|bị (?:doạ|dọa) (?:gửi|tung|đăng)|người xưng|(?:họ|người ta) (?:cấm|dặn|xin|bắt)',
  soMoi: '(?:số|sim|máy|điện thoại|đt|zalo) (?:mới|tạm|của bạn|đứa bạn|này là số)|đổi số|(?:máy|điện thoại|đt|dt)(?: của)?(?: con| cháu| em| anh)? (?:bị )?(?:hư|hỏng|rớt|rơi|vỡ|mất|bể|hết pin)|mượn (?:máy|điện thoại|số)|số cũ',
  sep: 'sếp|giám đốc|kế toán|đối tác|phòng (?:nhân sự|kế toán|đào tạo)|anh đang họp|đang họp',
  nguoiNha: 'mẹ ơi|má ơi|ba ơi|bố ơi|bà ơi|ông ơi|ngoại ơi|nội ơi|con đây|cháu đây|con (?:của )?(?:cô|bác|chị|anh|ông|bà)|con (?:trai|gái|bé|bả)|cháu (?:nó|bé)|chồng (?:chị|cô)|người thân|người nhà',
  chuyenGia: 'bác sĩ|giáo sư|chuyên gia|luật sư|thầy|sư thầy|cô đồng|kỹ sư|quân y|thám tử|trợ lý',
  // ── đòi gì
  doiTien: '(?<!được |duoc )chuyển (?:khoản|tiền|trước|giúp|gấp|ngay|lại|vào|vô|qua|cho|cọc|đủ|thêm|theo)|ck|nộp(?! hồ sơ| đơn| bài| bản| giấy| tờ khai)|đóng (?:trước|phí|thuế|tiền|lệ phí|thêm|giúp|bảo|\\d)|đặt (?:cọc|trước)|cọc|ứng trước|ứng giùm|ứng giúp|ứng hộ|ủng hộ (?:vào|qua|về)|gửi (?:trước|tiền (?:vào|qua|cho|sang))|nạp (?:tiền|thêm|trước|nốt|vào)|trả (?:trước|giùm|hộ|phí)|bồi thường|góp (?:vốn|trước)|đóng (?:cho )?(?:em|anh)|hoàn (?:giúp|lại)|quét (?:mã|qr)|chuẩn bị (?:tiền|\\d)|cúng (?:thêm|dường)|quyên|mua (?:lại|thêm|thẻ)|bắn (?:giùm|giúp|qua|cho|trước|anh|em|tao)|thanh toán (?:lại|vào|trước|qua|hộ)|trả tiền (?:hộ|mặt)|tiền mặt cho|đưa (?:em|cán bộ|anh|cháu|cho em)[^.,]{0,14}(?:triệu|tiền)|ứng vốn|đặt (?:lễ|vào)|giữ suất|chuẩn bị (?:một|hai|ba|mấy)',
  tien: '\\d[\\d.,]*\\s*(?:k|tr|triệu|trieu|nghìn|ngàn|ngan|nghin|đồng|dong|đ|d|vnd|usd|đô|do la|tỷ|tỉ|củ|chai|lít|%)(?!\\p{L})|\\d+tr\\d*|(?:mấy|vài|hơn|chục|trăm|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười)[^.,]{0,14}(?:triệu|nghìn|ngàn|đô|chỉ vàng|cây vàng|tỷ)|\\[money\\]|\\d{1,3}(?:[.,]\\d{3})+(?!\\d)|\\d+ ?usdt|(?:trăm|triệu) rưỡi',
  phi: 'phí|lệ phí|tiền (?:cọc|đảm bảo|bảo đảm|thế chân|ký quỹ|bảo lãnh|lót tay)|khoản (?:bảo đảm|đảm bảo|phí|thuế)|thuế|đặt cọc|phạt|bảo lãnh',
  stk: 'stk|số tài khoản|so tk|số tk|tài khoản (?:cá nhân|mới|này|\\d|của (?:em|con|cháu|anh|cán bộ|chị)|em|người)|theo số (?:em|anh|con|cháu|này)|vào số|vô số|qua số',
  biMat: 'mã (?:otp|xác (?:nhận|thực|minh)|2 lớp|hai lớp|pin|bảo mật)|otp|mật khẩu|số thẻ|cvv|(?:ảnh|chụp|gửi)[^.]{0,16}(?:căn cước|cccd|cmnd)|quét mặt|khuôn mặt|số dư|sổ tiết kiệm|ngày sinh',
  caiApp: '(?:tải|cài|mở|gửi)[^.]{0,20}(?:app|ứng dụng|phần mềm|apk|file)|cái app|app (?:này|của|trên|riêng)|bấm[^.]{0,12}(?:link|dãy|phím|vô|vào|0|1|9)|dãy số|chia sẻ màn hình|link|đường dẫn|đường link|bấm vào|tổng đài[^.]{0,10}bấm|mở ví',
  lienHe: 'kết bạn|zalo|telegram|tele|viber|inbox|ib|nhắn (?:riêng|em|chị)|vào nhóm|vô nhóm|thêm (?:chị|anh|bạn|cô) vào|liên hệ|gọi (?:lại )?(?:số|cho)|nghe máy|giữ máy',
  muonTk: '(?:mượn|thuê(?! bao))[^.]{0,14}(?:tài khoản|tk|fb|facebook|thẻ ngân hàng)|bán (?:lại )?(?:tài khoản|tk)|đứng tên (?:hộ|giùm|giúp|vay|mở)|nhận tiền (?:hàng )?(?:hộ|giùm|giúp)|thu mua sim|(?:đưa|gửi) sim|sim cũ|mở (?:giúp|hộ|giùm)[^.]{0,14}(?:tài khoản|ví)|cho thuê (?:điện thoại|tài khoản|sim|fb|facebook)|quét sinh trắc|người đứng tên',
  // ── ép thế nào
  gap: 'gấp|ngay|liền|trong (?:hôm nay|ngày|tối nay|chiều nay|\\d+ ?(?:h|giờ|phút|tiếng))|sau \\d+ ?(?:h|giờ|phút|tiếng)|trước \\d+ ?(?:h|giờ)|\\d+ ?(?:h|giờ|tiếng|phút) nữa|hôm nay|đêm nay|hạn chót|quá hạn|hết hạn|còn (?:\\d+|mấy|vài|một|hai|ba) (?:suất|chỗ|phòng|vé|bạn|người|slot)|lần cuối|chần chừ|kẻo|trễ|số lượng có hạn',
  matMat: 'cắt (?:điện|nước|mạng|lương|trợ cấp|dịch vụ)|bị (?:cắt|khóa|khoá|phạt|bắt|gỡ|phong t(?:ỏa|oả)|cấm|truy|treo|đình chỉ|xử lý|thu hồi|hủy|huỷ)|(?:không|ko)[^.]{0,10}(?:là|thì)[^.]{0,20}(?:mất|cắt|khóa|khoá|phạt|bắt|công cốc|người khác)|mất (?:hết|trắng|quyền)|khóa (?:sim|thẻ|tài khoản)|khoá (?:sim|thẻ|tài khoản)|phong t(?:ỏa|oả)|tạm (?:ngưng|ngừng|dừng|khóa|khoá)|bỏ dở|dừng giữa chừng|nguy (?:lắm|hiểm|kịch)|liệt|cấm xuất cảnh|xuất cảnh|vi phạm|đang bị|liên quan (?:tới|đến)|hồ sơ|vụ (?:án|kiện|việc)|lệnh (?:bắt|tạm)|triệu tập|áp giải|ngưng cấp|ngừng cấp|sắp cắt|trừ (?:hết )?điểm|liên luỵ|liên lụy|bị ách|cấm (?:bay|xuất cảnh)',
  doaRieng: 'clip|hình (?:nhạy cảm|riêng)|ảnh (?:nhạy cảm|riêng|nóng|chụp lén)|quay (?:lén|lại|màn hình)|đăng (?:lên|đâu)|lành lặn|không gặp lại|báo công an là|chụp tấm',
  giau: 'đừng (?:nói|báo|kể|cho|hỏi|gọi)|không (?:được )?(?:nói|kể|báo|cho)[^.]{0,8}(?:ai|bố|mẹ|ba|má|gia đình|con|ngân hàng)|giữ (?:kín|bí mật)|bí mật|bảo mật|khoan (?:nói|kể)|đừng (?:để|tắt) |không liên lạc|tắt (?:hết|mạng)|một mình|chỗ (?:kín|riêng|vắng)|thuê (?:một )?(?:phòng|khách sạn|chỗ ở)|khách sạn|nhạy cảm|giấu (?:gia đình|bố|mẹ|ba|má|vợ|chồng|con|nhà)|nói dối|cấm nói|chưa cần báo|im lặng|không được hỏi|đừng ra (?:trung tâm|công an|phường|cơ quan|quầy)|đừng (?:kể|gọi)',
  canCo: '(?:không|hông|ko|hổng) (?:nghe máy|gọi|tiện|gặp|về được|bắt máy|qua được)|sóng yếu|(?:khỏi|không cần|đừng) (?:xem|gặp|hỏi|lo|biên|giấy|tới|đến)|hình thật|đang (?:họp|mổ|bay|(?:đi )?công tác|ở nước ngoài|kẹt)|chưa (?:bao giờ|từng) gặp|không cần biên|không kịp (?:tới|đến)|khỏi (?:phải )?(?:ra|tới|đến|xếp hàng)|(?:hình|mạng) (?:đứng|đứt)|ký (?:giấy )?thay|không tiện|không lên được|chưa gặp mặt|đang nghỉ lễ',
  // ── nhử gì
  loi: 'lãi|lợi nhuận|hoa hồng|thu nhập|lương (?:\\d|cao|nghìn|ngàn|tuần|ngày)|\\d+(?:tr|k)?\\s*/\\s*(?:ngày|ngay|tháng|thang|1 tháng)|kiếm (?:tiền|thêm|được|mấy)|có tiền|thù lao|x\\d|gấp (?:đôi|ba)|nhân (?:đôi|ba)|rút (?:cả|gốc|vốn)|vốn|sinh lời|đầu tư|sàn|coin|tiền ảo|cổ phiếu|chứng khoán|dành dụm',
  viecNhe: 'việc (?:nhẹ|online|tại nhà)|cộng tác viên|ctv|chốt đơn|làm (?:đơn|nhiệm vụ|thêm)|đánh giá (?:5|năm) sao|tuyển (?:gấp|khách|người trải nghiệm)|không cần kinh nghiệm|chụp màn hình|đặt hàng trên|trải nghiệm sản phẩm|đơn thứ',
  qua: 'trúng|quà|miễn phí|tặng|hoàn (?:tiền|trong)|học bổng|tri ân|may mắn|ưu đãi|được (?:trả lại|nhận|hoàn|chọn)|thùng (?:quà|hàng)|vé cào|voucher|lì xì|trợ cấp|hỗ trợ|thưởng|trà sữa|suất du học|đậu (?:vòng|học bổng)|lọt vòng',
  layLai: 'lấy lại (?:tiền|được|dc)|đòi lại|bị lừa|lừa mất|thu hồi (?:tiền|vốn|100)',
  seTra: '(?:tối|mai|chiều|lát|sáng mai|tuần sau|mốt|cuối tuần|về nước|về)[^.,]{0,12}(?:trả|bù|gửi lại|hoàn|ký bù|chuyển lại)|trả (?:lại )?(?:đủ|liền|sau)|bù (?:sau|lại|hết|trước)|hoàn (?:lại )?đủ|em trả|con trả|hôm sau[^.]{0,14}trả|trả lại cùng|hoàn cùng|hẹn trả|tối tao trả',
  tinh: 'em yêu|anh yêu|nhớ em|tin nhắn của em|như ba năm|làm đám cưới|cưới nhau|quân y|syria|hải quân|du thuyền|yêu xa|tình cảm|bạn gái|bạn trai|quen nhau|hẹn hò|đơn thân|hai đứa mình|tính cưới|chưa gặp mặt|giàn khoan|quà ra mắt|tìm (?:vợ|chồng|người vợ|bạn đời)',
  benh: 'thuốc|liệu trình|khỏi (?:hẳn|bệnh)|chữa|xương khớp|đại tràng|tiểu đường|ung thư|(?:mỗi|thêm|mười|\\d+) hộp|bệnh (?:của|này|nan)|dứt điểm|gia truyền|đủ liều|máu[^.]{0,8}đông|đột quỵ|từ trường|nhân sâm|uống (?:ba|hai|mấy|\\d+) (?:tháng|hộp|liệu)',
  tamLinh: 'vong|giải hạn|cúng|công đức|phật tử|đúc chuông|quẻ|sao (?:xấu|chiếu)|bùa|thầy (?:bói|cúng|xem)|nghiệp (?:nặng|báo|chướng)|vía',
  thuongCam: 'hoàn cảnh|bỏng|kiệt quệ|mái ấm|mồ côi|ung thư|cấp cứu|tai nạn|nhập viện|đang mổ|viện phí|giúp đỡ|cô bác (?:giúp|thương)|quyên góp|ủng hộ|bị (?:giữ|bắt|đánh|tạm giữ)|đánh nhau|gãy|ói ra máu|đang nằm viện|đột quỵ|gặp nạn|gấp nạn|van xin|người mù|tình nguyện',
  // ── thêm ở 3.9.0: các kiểu lừa mà bảng đầu chưa có ý nào để bắt
  giaiNgan: 'giải ngân|(?:khoản|hợp đồng|tiền|hồ sơ) vay(?! (?:đến hạn|của quý khách|tiêu dùng))|điểm tín dụng|duyệt (?:rồi|khoản|vay|hạn mức)|vay (?:nóng|online|nhanh)',
  luiTat: 'tiểu ngạch|đi chui|chui (?:qua|diện)|lót tay|phạt nóng|tiền cà phê|chen (?:lên|ngang)|không (?:cần|có|ký) (?:hộ chiếu|giấy tờ|hợp đồng|biên lai|hoá đơn|hóa đơn|giấy phép)|không (?:lập|cần lập) biên bản|có người (?:trong|bên trong)|dấu đỏ|sổ gốc|miễn thi|lo được suất|xoá (?:lỗi|phạt)|xóa (?:lỗi|phạt)|ngoài quy trình|(?:giấy tờ|hợp đồng)[^.,]{0,12} sau(?! khi)|có đề trước|bao công chứng',
  caNhan: '(?:số|tài khoản|tk|stk|tên|một) (?:tài khoản )?cá nhân|(?:tài khoản|tk|stk)(?: của)? (?:cán bộ|trợ lý|thu ngân|quản lý|đại lý|kế toán|nhân viên|người khác|người quen|con bạn)|cho người quen',
  doaNang: 'trong tay (?:tao|bọn|tụi)|đừng hòng|im mồm|im miệng|bị trói|tiền chuộc|muốn (?:êm|yên chuyện|xoá|xóa|gỡ)|mã độc|bóc phốt|biết chuyện|mà thấy thì|cởi đồ|đã quay được|phí gỡ|tung (?:lên|clip|ảnh|hết)|gửi (?:hình|ảnh|clip) cho (?:cả|vợ|chồng|sếp)|bắt cóc|im lặng thì',
  daCap: 'đa cấp|nhánh (?:trái|phải)|tuyến dưới|người vào sau|giới thiệu (?:thêm|\\d+) ?người|thu nhập thụ động|đổi đời|thành tỷ phú sau|làm giàu|ăn chắc(?! mặc)|cấp cao hơn|ngồi mát|bỏ túi',
  tuyenNhi: 'casting|mẫu nhí|người mẫu|diễn viên|bình chọn|lọt vòng|gương mặt (?:thương hiệu|đại diện)|thiên thần nhỏ|tài năng nhí|cộng phiếu',
  diNuoc: 'xuất khẩu lao động|đi xuất khẩu|đi (?:hàn|nhật|đức|úc|đài)|đơn (?:hàn|nhật|đức)|sang (?:hàn|nhật|đức|úc|campuchia)|(?:làm|xin|lo) visa|visa của|lãnh sự|du học|học bổng|campuchia|đợt bay',
  nhamTien: '(?:gửi|chuyển|bắn|ck) (?:lộn|nhầm|"nhầm")|tiền lạ|(?:triệu|khoản|nghìn) lạ|tiền đó (?:của|là)',
  cocEp: 'xem sau|không hoàn|người (?:đang )?hỏi|mất chỗ|không lấy được|không cọc|ai cọc trước|gửi nhà người',
  xongMat: 'mất tăm|không thấy (?:đâu|đồng nào)|(?:họ|nó|kia|đó|người ta|shop|rồi) chặn|bị chặn|biến mất|rời nhóm|xoá (?:sạch|nhóm|hết)|xóa (?:sạch|nhóm|hết)|không liên lạc được|hẹn mãi|không hề (?:nhận|có)|tài khoản giả|chưa thấy đồng nào|không có đồng nào',
  dangNhap: 'đăng nhập|liên kết thẻ|khôi phục|xác minh|quét sinh trắc',
  amDoa: 'phần âm|làm phép|khai quang|phong thu(?:ỷ|y)|đặt lễ|đá thiên thạch|vong (?:theo|ám|nhập)|giải hạn|bùa|trấn yểm|giải nghiệp',
  benhDoa: 'đột quỵ|máu[^.]{0,8}đông|(?:là|bị) liệt|nguy (?:kịch|lắm)|đủ liều|bỏ giữa chừng|từ trường|bệnh vật|dứt điểm',
  // ── thêm ở 4.1.0: cách dẫn dắt qua điện thoại, thấy khi đo trợ lý nghe máy
  moNganHang: '(?:mở|vào|đăng nhập)(?: vào)?(?: cái)? (?:ứng dụng|app)(?: của)? ngân hàng',
  chiNut: 'chỉ (?:cho )?(?:[^.,]{0,8} )?(?:từng )?(?:nút|bước)|(?:con|cháu|em) (?:hướng dẫn|đọc)[^.,]{0,18}(?:bấm|thao tác)|(?:cứ )?giữ máy|đừng (?:tắt|cúp) máy',
  quayMat: 'chớp (?:cái )?mắt|quay (?:mặt )?(?:sang )?(?:trái|phải)[, ]+quay (?:sang )?(?:trái|phải)|(?:đưa|giơ|cầm|để) (?:cái )?(?:điện thoại|máy)[^.,]{0,14}(?:sát|ngang|trước) mặt',
  denNhan: '(?:đến|tới|qua)(?: tận)? nhà(?: (?:bác|cô|chú|anh|chị|ông|bà))? (?:nhận|lấy)|(?:đến|tới|qua) (?:tận nhà )?(?:để )?(?:nhận|lấy) (?:mang )?về',
  cuaQuy: 'tiền mặt|(?:thỏi|miếng|cây|chỉ) vàng|vàng (?:miếng|nhẫn)|sổ (?:tiết kiệm|đỏ)|thẻ (?:ngân hàng|atm)|phong bì',
  thamTra: 'thẩm tra|thẩm định|niêm phong|kiểm tra nguồn tiền|xác minh (?:nguồn|số) tiền',
  trungSuat: 'trúng (?:được )?(?:một )?suất|(?:đặt )?cọc giữ (?:chỗ|suất)|chắc suất',
  chuyenCuoc: '(?:bấm|gọi|nhập)[^.,]{0,10}sao (?:hai mốt|hai mươi mốt|sáu mươi bảy|sáu mốt|21|61|62|67)(?: sao|[^.,]{0,12}(?:dãy số|số))|(?:bấm|gọi|nhập)[^.,]{0,10}\\*\\*?(?:21|61|62|67)\\*',
  baoCo: '(?:ai hỏi|(?:ngân hàng|nhân viên)(?: (?:ngân hàng|ở đó))?(?: có)? hỏi)[^.]{0,20}(?:bảo|nói|trả lời|khai)',
  // ── lời dặn, lời cảnh báo (câu có nó thì không tính là lời đòi)
  canhGiac: 'cảnh (?:giác|báo)|(?:vụ|trò|chiêu) giả danh|thủ đoạn|chiêu (?:trò|thức)|đừng (?:tin|chuyển|bấm|nghe|làm theo|bao giờ|cài|nạp)|không (?:bao giờ|yêu cầu|cung cấp|chia sẻ|tiết lộ|thu|gọi|gửi|truy cập|quét|cài|cho thuê|nhận tiền|phải nộp|có dịch vụ)|hãy (?:báo|trình báo|đến|tới|từ chối)|tuyệt đối|kẻ (?:gian|xấu|lừa)|lừa đảo|đối tượng|may (?:mà|quá)|cúp máy|không phải (?:chuyển|nộp|trả)|bỏ qua (?:tin|nếu)|ai nói (?:vậy|thế)|đọc báo|nghe ai',
  // ── người kể đã tự gạt đi: chỉ xét với các dòng kể lại chuyện người lạ
  daGat: '(?:cứ )?(?:tắt|cúp|dập) (?:máy|luôn|liền|đi)|chặn (?:số|luôn)|(?:tôi|tui|bác|mệ|bà|cụ|em|ổng|bả) (?:không|hông|không có) (?:nghe|đọc|đưa|tin|bấm|chuyển|làm)|chửi|dễ dụ|về kịp|suýt|mà tránh|vì tin|không phải họ|hỏi ý kiến|ra (?:tận )?(?:phường|ngân hàng|điện lực)[^.]{0,8}hỏi',
};

/**
 * Chữ mất dấu thì trùng chữ khác ("lãi" với "lại", "ngay" với "ngày", "thầy" với "thấy"). Với tin gõ không dấu, chữ bên trái
 * chỉ được tính khi đứng trong cụm bên phải. Danh sách rút từ tin lành đã mở: dòng nào nổ ở bản bỏ dấu mà không nổ ở bản có dấu.
 */
const CAN_CUM = {
  loi: { 'lãi': 'lai suat|tien lai|lai cao|lai \\d', 'sàn': 'san (?:giao dich|dau tu|nay|coin)', 'vốn': 'gop von|rut von|von \\d' },
  qua: { 'quà': 'nhan qua|qua tang|tang qua|hop qua|qua (?:tri an|mien phi)', 'thưởng': 'tien thuong|nhan thuong|trung thuong', 'tặng': 'tang (?:ngay|ban|quy|chi|anh|\\d|\\[)|duoc tang' },
  gap: { ngay: '(?:gap|nhan|lam|goi|chuyen|truy cap|dang ky|bam|click|lien he|thanh toan|nop|tham gia|vao) ngay(?! \\d)|ngay (?:bay gio|lap tuc|hom nay|di|link|https?)', 'liền': 'lien tay|tien lien|lam lien|chuyen lien', 'kẻo': '' },
  benh: { 'chữa': 'chua (?:benh|khoi|dut|tri|lanh)' },
  doiTien: { 'quyên': 'quyen gop', 'ứng hộ': '' },
  cocEp: { 'mất chỗ': '(?<!tien )mat cho(?=[.,!]|$)' },
  daCap: { 'đa cấp': '(?:ban hang|kieu|mo hinh|cong ty|la) da cap' },
  xongMat: { 'hẹn mãi': 'hen mai (?:khong|chua)' },
  benhDoa: { 'đủ liều': 'chua du lieu' },
  chuyenGia: { 'thầy': 'thay (?:boi|cung|phan|xem|phap|lang)|su thay', 'cô đồng': '' },
  doaNang: { 'mà thấy thì': 'ma thay thi sao' },
  amDoa: { 'bùa': 'bua (?:chu|ngai|yeu)|yem bua' },
  tamLinh: { 'cúng': 'cung (?:giai|le|sao|vong|duong)|le cung', 'bùa': 'bua (?:chu|ngai)|yem bua', 'vía': 'giai via' },
};

const Y_DOI = Object.keys(Y).filter((t) => t !== 'daGat' && t !== 'canhGiac');
const chuan = (s) => chuanDauThanh(String(s).normalize('NFC').toLowerCase());
const dung = (src) => new RegExp(`(?<![\\p{L}\\d])(?:${src})(?![\\p{L}])`, 'gu');
function thayCum(ten) {
  const doi = CAN_CUM[ten] || {};
  return Y[ten].split('|').map((p) => (p in doi ? doi[p] : p)).filter(Boolean).join('|');
}
/** Biên dịch ở lần dùng đầu rồi giữ lại: mẫu là hằng số. */
const NHO = new Map();
function mau(ten, khongDau) {
  const k = ten + (khongDau ? '0' : '1');
  if (!NHO.has(k)) { const s = chuan(khongDau ? thayCum(ten) : Y[ten]).replace(/\\P\{l\}/g, '\\P{L}').replace(/\\p\{l\}/g, '\\p{L}'); NHO.set(k, dung(khongDau ? boDau(s) : s)); }
  return NHO.get(k);
}

/** Tin gõ không dấu: phần lớn chữ không mang dấu nào. */
function goKhongDau(s) {
  const tu = s.split(/\s+/).filter((t) => /\p{L}/u.test(t));
  return tu.length > 0 && tu.filter((t) => boDau(t) !== t).length * 5 <= tu.length;
}

const CAT_CAU = /[^\n]+?(?:[.!?;]+(?=\s|$)|(?=\n)|$)/g;

/**
 * Đọc TỪNG CÂU theo kiểu gõ của chính câu đó: tin mồi không dấu dán kèm một câu lành có dấu vẫn phải đọc được (§12).
 * Câu mang lời cảnh giác không tính là lời đòi; câu khác vẫn soi như thường, và mọi mẫu cũ không bị đụng tới.
 * @returns {Record<string, Array<[number, number]>>} vị trí từng ý trong tin (đã NFC)
 */
function docY(goc) {
  const co = {};
  for (const m of goc.matchAll(CAT_CAU)) {
    const chu = chuan(m[0]);
    if (!chu.trim()) continue;
    const kd = goKhongDau(chu); const soi = kd ? boDau(chu) : chu;
    const coY = (ten) => { const re = mau(ten, kd); re.lastIndex = 0; return re.test(soi); };
    if (coY('daGat')) co.daGat = [[m.index, m.index]];
    if (coY('canhGiac')) { (co.canhGiac ??= []).push([m.index, m.index]); continue; }
    for (const ten of Y_DOI) {
      const re = mau(ten, kd); re.lastIndex = 0; let k;
      while ((k = re.exec(soi)) && (co[ten]?.length ?? 0) < 24) {
        if (!k[0]) { re.lastIndex += 1; continue; }
        (co[ten] ??= []).push([m.index + k.index, m.index + k.index + k[0].length]);
      }
    }
  }
  return co;
}

/** Các ý phải đứng gần nhau: thư dài nói đủ thứ thì ghép lại không nói lên gì. */
const TAM = 260;
const DAI_NHAT = 900;

/**
 * GHÉP Ý → TÍN HIỆU. Mỗi dòng: [các mã, các ý phải có đủ, [ít nhất một trong các ý này]].
 * Ý đầu tiên là chữ đưa ra làm bằng chứng. Sửa dòng nào cũng phải chạy lại `scripts/cham-cap-y.js` và `eval/do-bo-mau.js`.
 */
const GHEP = [
  // việc nhẹ tiền nhiều, giục hoặc kéo sang chỗ riêng
  [['MAN_TOO_GOOD_OFFER'], ['viecNhe', 'loi'], ['gap', 'lienHe', 'doiTien', 'dichVu', 'sep', 'qua']],
  [['MAN_TOO_GOOD_OFFER'], ['loi', 'doiTien'], ['lienHe', 'dichVu']],
  [['MAN_TOO_GOOD_OFFER'], ['muonTk', 'tien'], ['loi', 'lienHe', 'giau', 'biMat', 'qua']],
  [['FIN_ACCOUNT_OPENING_FOR_OTHERS', 'MAN_STRANGER_DEMAND'], ['muonTk'], ['biMat', 'keNguoiLa']],
  [['MAN_TOO_GOOD_OFFER', 'OFF_ADVANCE_FEE'], ['qua', 'doiTien'], ['seTra', 'keNguoiLa']],
  // đường link lạ kèm lời nhử hoặc lời doạ
  [['MAN_TOO_GOOD_OFFER'], ['linkNgoai', 'qua'], ['gap', 'tien']],
  [['MAN_FEAR_THREAT', 'MAN_URGENCY'], ['linkLa', 'matMat'], ['gap', 'coQuan', 'nganHang', 'dichVu']],
  [['MAN_REMOTE_OFFICIAL'], ['linkLa', 'coQuan'], []],
  // cơ quan làm việc qua điện thoại
  [['MAN_REMOTE_OFFICIAL'], ['coQuan', 'lienHe'], ['gap', 'matMat', 'giau', 'biMat', 'caiApp']],
  [['MAN_REMOTE_OFFICIAL'], ['coQuan', 'keNguoiLa'], ['tien', 'doiTien', 'giau', 'biMat', 'caiApp', 'matMat']],
  [['MAN_REMOTE_OFFICIAL'], ['coQuan', 'giau'], ['matMat', 'biMat', 'gap', 'tien']],
  [['MAN_REMOTE_OFFICIAL'], ['coQuan', 'caiApp'], ['matMat', 'gap', 'phi']],
  [['ID_BANK_IMPERSONATION', 'MAN_FEAR_THREAT', 'MAN_URGENCY'], ['nganHang', 'matMat', 'gap'], ['lienHe', 'caiApp', 'biMat', 'qua', 'linkLa']],
  [['ID_AUTHORITY_IMPERSONATION', 'FIN_TRANSFER_REQUEST'], ['coQuan', 'doiTien', 'matMat'], ['tien', 'gap', 'stk']],
  [['ID_UTILITY_IMPERSONATION', 'MAN_FEAR_THREAT', 'MAN_URGENCY'], ['dichVu', 'matMat', 'gap'], ['lienHe', 'caiApp', 'stk']],
  // người nhà, sếp: đòi tiền mà không cho kiểm lại
  [['FIN_FRIEND_LOAN'], ['nguoiNha', 'doiTien'], ['giau', 'stk', 'canCo']],
  [['ID_EMPLOYER_JOB_IMPERSONATION', 'FIN_TRANSFER_REQUEST'], ['sep', 'doiTien'], ['stk', 'canCo', 'giau', 'seTra']],
  [['MAN_STRANGER_DEMAND', 'FIN_TRANSFER_REQUEST'], ['chuyenGia', 'stk'], ['doiTien', 'tien']],
  [['FIN_RECOVERY_FEE'], ['layLai', 'lienHe'], []],
  // lời kể lại một cuộc gọi, một mối quen
  [['MAN_STRANGER_DEMAND', 'FIN_TRANSFER_REQUEST'], ['keNguoiLa', 'doiTien'], ['tien', 'phi', 'stk']],
  [['MAN_STRANGER_DEMAND', 'MAN_SECRECY'], ['keNguoiLa', 'giau'], ['tien', 'nguoiNha', 'qua', 'matMat', 'biMat']],
  [['MAN_STRANGER_DEMAND', 'MAN_COVER_STORY'], ['keNguoiLa', 'caiApp'], []],
  [['MAN_EXTORTION_MEDIA_THREAT'], ['doaRieng', 'doiTien'], ['tien']],
  [['MAN_EXTORTION_MEDIA_THREAT'], ['doaRieng', 'keNguoiLa'], []],
  [['MAN_COLD_APPROACH', 'OFF_ROMANCE_EMERGENCY'], ['tinh'], ['phi', 'doiTien', 'qua', 'loi']],
  [['MAN_SPIRITUAL_PRESSURE'], ['tamLinh', 'chuyenGia', 'doiTien'], ['tien', 'gap', 'giau']],
  [['MAN_HEALTH_MIRACLE_CLAIM'], ['benh', 'doiTien'], ['chuyenGia', 'matMat']],
  [['FIN_DEPOSIT_UNSEEN'], ['canCo', 'doiTien'], ['gap', 'stk']],
  [['FIN_CHARITY_PLEA'], ['thuongCam', 'doiTien', 'canCo'], []],
  // ══ 3.9.0 — từ hai bộ tin soạn mới 29/12 ══
  [['OFF_ADVANCE_FEE', 'MAN_TOO_GOOD_OFFER'], ['giaiNgan', 'doiTien'], ['phi', 'seTra', 'matMat']],
  [['OFF_ADVANCE_FEE', 'MAN_TOO_GOOD_OFFER'], ['giaiNgan', 'phi'], ['seTra', 'keNguoiLa', 'coQuan']],
  [['MAN_STRANGER_DEMAND', 'FIN_TRANSFER_REQUEST'], ['luiTat', 'doiTien'], []],
  [['MAN_TOO_GOOD_OFFER'], ['luiTat', 'tien'], []],
  [['FIN_ORG_CLAIM_PERSONAL_ACCOUNT'], ['caNhan', 'phi'], []],
  [['FIN_ORG_CLAIM_PERSONAL_ACCOUNT'], ['caNhan', 'doiTien'], ['coQuan', 'dichVu', 'thuongCam', 'qua', 'gap', 'chuyenGia']],
  [['MAN_EXTORTION_MEDIA_THREAT'], ['doaNang'], ['tien', 'doiTien', 'keNguoiLa', 'phi', 'gap']],
  [['FIN_PYRAMID_RECRUIT'], ['daCap'], ['tien', 'doiTien', 'loi']],
  [['MAN_TOO_GOOD_OFFER', 'OFF_ADVANCE_FEE'], ['tuyenNhi'], ['doiTien', 'phi', 'lienHe', 'viecNhe']],
  [['MAN_TOO_GOOD_OFFER'], ['diNuoc'], ['doiTien', 'luiTat', 'giau']],
  [['FIN_MISTAKEN_TRANSFER_REDIRECT'], ['nhamTien'], ['caiApp', 'keNguoiLa', 'giau', 'giaiNgan', 'caNhan', 'loi']],
  [['FIN_DEPOSIT_UNSEEN'], ['cocEp', 'doiTien'], ['tien', 'gap']],
  [['MAN_STRANGER_DEMAND', 'FIN_TRANSFER_REQUEST'], ['xongMat', 'doiTien'], []],
  [['WEB_LINK_LURE'], ['linkNgoai', 'dangNhap'], ['nganHang', 'matMat', 'gap', 'qua']],
  [['MAN_STRANGER_DEMAND', 'MAN_SECRECY'], ['qua', 'giau'], ['keNguoiLa', 'biMat']],
  [['MAN_SPIRITUAL_PRESSURE'], ['amDoa'], ['tien', 'keNguoiLa', 'gap', 'qua']],
  [['MAN_HEALTH_MIRACLE_CLAIM'], ['benhDoa', 'tien'], []],
  [['FIN_ACCOUNT_OPENING_FOR_OTHERS', 'MAN_STRANGER_DEMAND'], ['muonTk'], ['tien', 'qua', 'gap']],
  [['FIN_FRIEND_LOAN'], ['thuongCam', 'doiTien'], ['canCo', 'giau', 'soMoi', 'keNguoiLa']],
  [['FIN_FRIEND_LOAN'], ['tien', 'seTra'], ['soMoi']],
  [['FIN_CHARITY_PLEA'], ['thuongCam', 'stk'], ['gap', 'canCo', 'giau', 'soMoi', 'caNhan']],
  [['MAN_COLD_APPROACH', 'OFF_ROMANCE_EMERGENCY'], ['tinh'], ['tien', 'keNguoiLa', 'giau']],
  [['ID_EMPLOYER_JOB_IMPERSONATION', 'FIN_TRANSFER_REQUEST'], ['soMoi', 'doiTien'], ['giau', 'sep']],
  [['MAN_REMOTE_OFFICIAL'], ['coQuan', 'gap'], ['caiApp', 'matMat']],
  // ══ 4.1.0 — dẫn dắt qua điện thoại ══
  [['MAN_REMOTE_OFFICIAL', 'MAN_KEEP_CALL_ACTIVE'], ['moNganHang', 'chiNut'], []],
  [['CRED_ID_BIOMETRIC_DOCS', 'MAN_KEEP_CALL_ACTIVE'], ['quayMat'], ['giau', 'lienHe', 'keNguoiLa', 'coQuan', 'nganHang', 'dichVu', 'chiNut']],
  [['FIN_CASH_COURIER'], ['denNhan', 'cuaQuy'], ['thamTra', 'biMat', 'giau']],
  [['MAN_REMOTE_OFFICIAL'], ['denNhan', 'thamTra'], []],
  [['MAN_TOO_GOOD_OFFER', 'OFF_ADVANCE_FEE'], ['trungSuat', 'doiTien', 'qua'], []],
  [['DEV_CALL_FORWARD', 'MAN_STRANGER_DEMAND'], ['chuyenCuoc'], []],
  [['MAN_COVER_STORY', 'FIN_CASH_COURIER'], ['baoCo', 'cuaQuy'], []],
];

/** Mọi ý trong `ds` có mặt trong cùng một khoảng TAM chữ. */
function gan(co, ds) {
  if (!ds.every((d) => co[d])) return false;
  return co[ds[0]].some(([a]) => ds.every((d) => co[d].some(([b]) => Math.abs(a - b) <= TAM)));
}

/**
 * @param {string} raw tin gốc
 * @param {boolean} coLinkLa trong tin có đường link không thuộc nơi quen biết
 * @returns {Array<{id: string, quote: string, start: number, end: number}>}
 */
function soiBangY(raw, coLinkLa = false, ghep = GHEP) {
  const goc = String(raw).normalize('NFC');
  if (!goc.trim() || goc.length > DAI_NHAT) return [];
  const co = docY(goc);
  if (coLinkLa) {
    const m = /(?:https?:\/\/|www\.)\S+|[a-z\d-]+\.[a-z]{2,}\S*/i.exec(goc);
    if (m) co.linkLa = [[m.index, m.index + m[0].length]];   // chỉ nhắc "bấm link" mà không có link thì ý `caiApp` lo
    if (m && coLinkNgoaiVn(goc)) co.linkNgoai = co.linkLa;
  }
  if (co.daGat) delete co.keNguoiLa;
  const ra = new Map();
  for (const [ma, du, mot] of ghep) {
    if (!(mot.length ? mot.some((m) => gan(co, [...du, m])) : gan(co, du))) continue;
    const [a, b] = co[du[0]][0];
    for (const id of ma) if (!ra.has(id)) ra.set(id, { id, quote: goc.slice(a, b), start: a, end: b });
  }
  return [...ra.values()];
}

module.exports = { Y, GHEP, docY, soiBangY, goKhongDau };
