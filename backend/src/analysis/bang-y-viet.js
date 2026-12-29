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
  coQuan: 'công an|cảnh sát|an ninh mạng|viện kiểm sát|kiểm sát viên|t(?:òa|oà) án|đội hình sự|điều tra viên|điều tra|thi hành án|chi cục|cục thuế|bên thuế|hải quan|csgt|cán bộ (?:phường|xã|quận|công an|thuế|bảo hiểm|điều tra)|cơ quan (?:chức năng|điều tra|công an|thuế)|bộ công an|tổng cục|interpol',
  dichVu: 'điện lực|evn|nhà mạng|viettel|vinaphone|mobifone|vnpt|bảo hiểm xã hội|bhxh|bảo hiểm y tế|bưu điện|bưu cục|tổng đài|shopee|lazada|tiki|tiktok shop|giao hàng|shipper|ship|vneid|dịch vụ công',
  nganHang: 'ngân hàng|vietcombank|techcombank|bidv|agribank|vietinbank|mb bank|sacombank|vpbank|acb|tpbank|thẻ tín dụng|tín dụng',
  keNguoiLa: '(?:có|bị) (?:một |1 |mấy |cái |thằng |con |ông |bà |cô |chú |anh |chị |đứa |người )+(?:lạ |nào |ta )*(?:gọi|nhắn|kết bạn|liên hệ|đến|tới|xưng|bảo|rủ|quen)|người lạ|số lạ|quen (?:qua|trên) mạng|(?:tự )?xưng (?:là|danh)|người (?:ta )?xưng|nó (?:bảo|nói|kêu|đòi|dọa|doạ|hứa|xưng)|(?:họ|người ta|bên đó|tụi nó|chúng nó|bọn nó) (?:bảo|nói|kêu|đòi|dọa|doạ|hứa|bắt)|nghe (?:lời|hứa|người)|"?thầy"? online|người (?:quen )?trên mạng',
  soMoi: '(?:số|sim|máy|điện thoại|đt|zalo) (?:mới|tạm|của bạn|đứa bạn|này là số)|đổi số|(?:máy|điện thoại|đt|dt)(?: của)?(?: con| cháu| em| anh)? (?:bị )?(?:hư|hỏng|rớt|rơi|vỡ|mất|bể|hết pin)|mượn (?:máy|điện thoại|số)|số cũ',
  sep: 'sếp|giám đốc|kế toán|đối tác|phòng (?:nhân sự|kế toán|đào tạo)|anh đang họp|đang họp',
  nguoiNha: 'mẹ ơi|má ơi|ba ơi|bố ơi|bà ơi|ông ơi|ngoại ơi|nội ơi|con đây|cháu đây|con (?:của )?(?:cô|bác|chị|anh|ông|bà)|con (?:trai|gái|bé|bả)|cháu (?:nó|bé)|chồng (?:chị|cô)|người thân|người nhà',
  chuyenGia: 'bác sĩ|giáo sư|chuyên gia|luật sư|thầy|sư thầy|cô đồng|kỹ sư|quân y|thám tử|trợ lý',
  // ── đòi gì
  doiTien: '(?<!được |duoc )chuyển (?:khoản|tiền|trước|giúp|gấp|ngay|lại|vào|vô|qua|cho|cọc|đủ|thêm|theo)|ck|nộp|đóng (?:trước|phí|thuế|tiền|lệ phí|thêm|giúp|bảo|\\d)|đặt (?:cọc|trước)|cọc|ứng (?:trước|giùm|giúp|hộ)|gửi (?:trước|tiền (?:vào|qua|cho|sang))|nạp (?:tiền|thêm|trước|nốt|vào)|trả (?:trước|giùm|hộ|phí)|bồi thường|góp (?:vốn|trước)|đóng (?:cho )?(?:em|anh)|hoàn (?:giúp|lại)|quét (?:mã|qr)|chuẩn bị (?:tiền|\\d)|cúng (?:thêm|dường)|quyên|mua (?:lại|thêm|thẻ)',
  tien: '\\d[\\d.,]*\\s*(?:k|tr|triệu|trieu|nghìn|ngàn|ngan|nghin|đồng|dong|đ|d|vnd|usd|đô|do la|tỷ|tỉ|củ|chai|lít|%)(?!\\p{L})|\\d+tr\\d*|(?:mấy|vài|hơn|chục|trăm|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười)[^.,]{0,14}(?:triệu|nghìn|ngàn|đô|chỉ vàng|cây vàng|tỷ)|\\[money\\]',
  phi: 'phí|lệ phí|tiền (?:cọc|đảm bảo|bảo đảm|thế chân|ký quỹ|bảo lãnh|lót tay)|khoản (?:bảo đảm|đảm bảo|phí|thuế)|thuế|đặt cọc|phạt|bảo lãnh',
  stk: 'stk|số tài khoản|so tk|số tk|tài khoản (?:cá nhân|mới|này|\\d|của (?:em|con|cháu|anh|cán bộ|chị)|em|người)|theo số (?:em|anh|con|cháu|này)|vào số|vô số|qua số',
  biMat: 'mã (?:otp|xác (?:nhận|thực|minh)|2 lớp|hai lớp|pin|bảo mật)|otp|mật khẩu|số thẻ|cvv|(?:ảnh|chụp|gửi)[^.]{0,16}(?:căn cước|cccd|cmnd)|quét mặt|khuôn mặt|số dư|sổ tiết kiệm|ngày sinh',
  caiApp: '(?:tải|cài|mở|gửi)[^.]{0,20}(?:app|ứng dụng|phần mềm|apk|file)|cái app|app (?:này|của|trên|riêng)|bấm[^.]{0,12}(?:link|dãy|phím|vô|vào|0|1|9)|dãy số|chia sẻ màn hình|link|đường dẫn|đường link',
  lienHe: 'kết bạn|zalo|telegram|tele|viber|inbox|ib|nhắn (?:riêng|em|chị)|vào nhóm|vô nhóm|thêm (?:chị|anh|bạn|cô) vào|liên hệ|gọi (?:lại )?(?:số|cho)|nghe máy|giữ máy',
  muonTk: '(?:mượn|thuê)[^.]{0,14}(?:tài khoản|tk|fb|facebook|thẻ ngân hàng)|bán (?:lại )?(?:tài khoản|tk)|đứng tên (?:hộ|giùm|giúp|vay|mở)|nhận tiền (?:hàng )?(?:hộ|giùm|giúp)',
  // ── ép thế nào
  gap: 'gấp|ngay|liền|trong (?:hôm nay|ngày|tối nay|chiều nay|\\d+ ?(?:h|giờ|phút|tiếng))|sau \\d+ ?(?:h|giờ|phút|tiếng)|trước \\d+ ?(?:h|giờ)|\\d+ ?(?:h|giờ|tiếng|phút) nữa|hôm nay|đêm nay|hạn chót|quá hạn|hết hạn|còn (?:\\d+|mấy|vài|một|hai|ba) (?:suất|chỗ|phòng|vé|bạn|người|slot)|lần cuối|chần chừ|kẻo|trễ|số lượng có hạn',
  matMat: 'cắt (?:điện|nước|mạng|lương|trợ cấp|dịch vụ)|bị (?:cắt|khóa|khoá|phạt|bắt|gỡ|phong t(?:ỏa|oả)|cấm|truy|treo|đình chỉ|xử lý|thu hồi|hủy|huỷ)|(?:không|ko)[^.]{0,10}(?:là|thì)[^.]{0,20}(?:mất|cắt|khóa|khoá|phạt|bắt|công cốc|người khác)|mất (?:hết|trắng|quyền)|khóa (?:sim|thẻ|tài khoản)|khoá (?:sim|thẻ|tài khoản)|phong t(?:ỏa|oả)|tạm (?:ngưng|ngừng|dừng|khóa|khoá)|bỏ dở|dừng giữa chừng|nguy (?:lắm|hiểm|kịch)|liệt|cấm xuất cảnh|xuất cảnh|vi phạm|đang bị|liên quan (?:tới|đến)|hồ sơ|vụ (?:án|kiện|việc)|lệnh (?:bắt|tạm)|triệu tập',
  doaRieng: 'clip|hình (?:nhạy cảm|riêng)|ảnh (?:nhạy cảm|riêng|nóng|chụp lén)|quay (?:lén|lại|màn hình)|đăng (?:lên|đâu)|lành lặn|không gặp lại|báo công an là|chụp tấm',
  giau: 'đừng (?:nói|báo|kể|cho|hỏi|gọi)|không (?:được )?(?:nói|kể|báo|cho)[^.]{0,8}(?:ai|bố|mẹ|ba|má|gia đình|con|ngân hàng)|giữ (?:kín|bí mật)|bí mật|bảo mật|khoan (?:nói|kể)|đừng (?:để|tắt) |không liên lạc|tắt (?:hết|mạng)|một mình|chỗ (?:kín|riêng|vắng)|thuê (?:một )?(?:phòng|khách sạn|chỗ ở)|khách sạn|nhạy cảm',
  canCo: '(?:không|hông|ko|hổng) (?:nghe máy|gọi|tiện|gặp|về được|bắt máy|qua được)|sóng yếu|(?:khỏi|không cần|đừng) (?:xem|gặp|hỏi|lo|biên|giấy|tới|đến)|hình thật|đang (?:họp|mổ|bay|(?:đi )?công tác|ở nước ngoài|kẹt)|chưa (?:bao giờ|từng) gặp|không cần biên',
  // ── nhử gì
  loi: 'lãi|lợi nhuận|hoa hồng|thu nhập|lương (?:\\d|cao|nghìn|ngàn|tuần|ngày)|\\d+(?:tr|k)?\\s*/\\s*(?:ngày|ngay|tháng|thang|1 tháng)|kiếm (?:tiền|thêm|được|mấy)|có tiền|thù lao|x\\d|gấp (?:đôi|ba)|nhân (?:đôi|ba)|rút (?:cả|gốc|vốn)|vốn|sinh lời|đầu tư|sàn|coin|tiền ảo|cổ phiếu|chứng khoán|dành dụm',
  viecNhe: 'việc (?:nhẹ|online|tại nhà)|cộng tác viên|ctv|chốt đơn|làm (?:đơn|nhiệm vụ|thêm)|đánh giá (?:5|năm) sao|tuyển (?:gấp|khách|người trải nghiệm)|không cần kinh nghiệm|chụp màn hình|đặt hàng trên|trải nghiệm sản phẩm|đơn thứ',
  qua: 'trúng|quà|miễn phí|tặng|hoàn (?:tiền|trong)|học bổng|tri ân|may mắn|ưu đãi|được (?:trả lại|nhận|hoàn|chọn)|thùng (?:quà|hàng)|vé cào|voucher|lì xì|trợ cấp|hỗ trợ|thưởng',
  layLai: 'lấy lại (?:tiền|được|dc)|đòi lại|bị lừa|lừa mất|thu hồi (?:tiền|vốn|100)',
  seTra: '(?:tối|mai|chiều|lát|sáng mai|tuần sau|mốt|cuối tuần|về nước|về)[^.,]{0,12}(?:trả|bù|gửi lại|hoàn|ký bù|chuyển lại)|trả (?:lại )?(?:đủ|liền|sau)|bù (?:sau|lại|hết|trước)|hoàn (?:lại )?đủ|em trả|con trả',
  tinh: 'em yêu|anh yêu|nhớ em|tin nhắn của em|như ba năm|làm đám cưới|cưới nhau|quân y|syria|hải quân|du thuyền|yêu xa|tình cảm|bạn gái|bạn trai|quen nhau',
  benh: 'thuốc|liệu trình|khỏi (?:hẳn|bệnh)|chữa|xương khớp|đại tràng|tiểu đường|ung thư|(?:mỗi|thêm|mười|\\d+) hộp|bệnh (?:của|này|nan)|dứt điểm|gia truyền',
  tamLinh: 'vong|giải hạn|cúng|công đức|phật tử|đúc chuông|quẻ|sao (?:xấu|chiếu)|bùa|thầy (?:bói|cúng|xem)|nghiệp|vía',
  thuongCam: 'hoàn cảnh|bỏng|kiệt quệ|mái ấm|mồ côi|ung thư|cấp cứu|tai nạn|nhập viện|đang mổ|viện phí|giúp đỡ|cô bác (?:giúp|thương)|quyên góp|ủng hộ|bị (?:giữ|bắt|đánh|tạm giữ)|đánh nhau|gãy',
  // ── lời dặn, lời cảnh báo (câu có nó thì không tính là lời đòi)
  canhGiac: 'cảnh (?:giác|báo)|(?:vụ|trò|chiêu) giả danh|thủ đoạn|chiêu (?:trò|thức)|đừng (?:tin|chuyển|bấm|nghe|làm theo|bao giờ|cài|nạp)|không (?:bao giờ|yêu cầu|cung cấp|chia sẻ|tiết lộ|thu|gọi|gửi|truy cập|quét|cài|cho thuê|nhận tiền|phải nộp|có dịch vụ)|hãy (?:báo|trình báo|đến|tới|từ chối)|lưu ý|tuyệt đối|kẻ (?:gian|xấu|lừa)|lừa đảo|đối tượng|may (?:mà|quá)|cúp máy|không phải (?:chuyển|nộp|trả)|bỏ qua (?:tin|nếu)|ai nói (?:vậy|thế)|đọc báo|nghe ai',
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
  doiTien: { 'quyên': 'quyen gop' },
  chuyenGia: { 'thầy': 'thay (?:boi|cung|phan|xem|phap|lang)|su thay', 'cô đồng': '' },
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
