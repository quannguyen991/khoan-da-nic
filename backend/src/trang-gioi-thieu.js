'use strict';
/**
 * /gioi-thieu — TRANG GIỚI THIỆU KHOAN ĐÃ (làm lại 28/12/2026).
 *
 * Người đọc chính là CON CHÁU 30–50 tuổi, người sẽ cài app giúp bố mẹ (PRODUCT.md).
 * Hai nửa. Nửa đầu KỂ CHUYỆN: mở đầu → một cuộc gọi (ghim lại, từng câu ép hiện ra) →
 * "Khoan đã." với ba màn thật → 60 giây. Nửa sau TRẢ LỜI CÂU HỎI, có thanh đầu trang để
 * nhảy thẳng tới: thử ba tin → 16 tính năng → bạn thấy gì → chuẩn bị → lỡ chuyển → cách
 * quyết định → số đo → bằng chứng bên ngoài → web/Android → cài → không làm → hỏi đáp.
 *
 * ⚠️ KHÔNG CÓ JS VẪN ĐỦ NỘI DUNG. Mọi trạng thái "ẩn chờ hiện" chỉ bật khi script chạy
 * và thêm lớp `dong` vào <html>; `prefers-reduced-motion` ⇒ không thêm lớp đó. Mục "Thử
 * ba tin nhắn" chạy bằng <input type=radio>, không bằng script.
 *
 * ⚠️ KHÔNG XẾP DANH SÁCH THÀNH CHỒNG THANH NGANG DÀI (người dùng chốt 28/12/2026). Dùng ô,
 * cột, hoặc chữ thoáng nhiều cột. Hỏi đáp cũng vậy: để mở hết, không phải hộp gập.
 *
 * ⚠️ HÌNH LÀ MÀN THẬT CỦA APP (scripts/chup-man-that.mjs), cộng linh vật sẵn có. Không
 * dùng ảnh người vẽ 3D nữa. Khung cuộc gọi "Số lạ" là hình minh hoạ, không phải màn của app.
 *
 * ⚠️ MỖI TÍNH NĂNG NÊU Ở ĐÂY ĐÃ ĐỐI CHIẾU VỚI CODE. Cố ý KHÔNG nêu: "Đi cùng bác", số khẩn
 * cấp "đã xác minh", tiện ích trình duyệt (chưa phát hành), bàn phím (chưa có trong APK
 * đang phát). Thêm/bớt tính năng thì sửa trang này CÙNG commit.
 *
 * ⚠️ SỐ ĐO KHÔNG GÕ TAY: máy chủ đọc eval/results/latest.json rồi truyền vào `soDo`. Kết quả
 * của ba tin mẫu (`VI_DU`) có test chạy lại qua bộ luật thật; luật đổi mà quên sửa là đỏ.
 *
 * ⚠️ MỌI CHUỖI NGƯỜI ĐỌC NẰM TRONG `CHU` và `VI_DU` (test chặn hai ngôn ngữ lệch khoá).
 *
 * ⚠️ NÚT TẢI APK KHÔNG TRỎ THẲNG VÀO TỆP. Nút ở phần mở đầu dẫn xuống mục cài đặt, nơi
 * có cảnh báo "Khoan Đã không bao giờ gửi link tải app" và bước tắt lại quyền cài từ
 * nguồn không rõ — chính bộ luật của app chấm tin mời tải .apk là CAO.
 */
const fs = require('node:fs');
const crypto = require('node:crypto');
const { dungChanTrang, CSS_CHAN, GOC_WEB, duong, duongNeo } = require('./chan-trang');

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Chứng chỉ ký bản phát hành (khoá tạo bằng scripts/tao-khoa-phat-hanh.js, CN=Khoan Da, C=VN). */
const VAN_TAY_CHUNG_CHI = '6a5ee25c2572d4dad07fb0bfce5fb640b01ae43f39d06c107eb5f02270f2812f';
const EMAIL_LIEN_HE = 'quannxm.sags@gmail.com';

/**
 * Linh vật sẵn có, CẮT SÁT viền trong suốt (public/linh-vat/N.webp, từ public/minh-hoa-N.webp).
 * Ảnh gốc 768×512 chỉ dùng 31–47% khung, nên khi đặt vào cột linh vật trông bé và lạc lõng.
 * [rộng, cao] thật của từng tệp — đặt vào width/height để không nhảy bố cục khi ảnh tải.
 */
const KICH_LINH_VAT = { 1: [407, 425], 2: [358, 440], 3: [323, 448], 4: [371, 405], 5: [494, 432] };

const CHU = {
  vi: {
    tieuDeTrang: 'Khoan Đã — dừng lại trước cuộc gọi và tin nhắn lừa đảo',
    moTa: 'Dán tin nhắn lạ hoặc kể lại cuộc gọi. Khoan Đã chỉ ra dấu hiệu lừa đảo, giữ bạn lại 60 giây và nhắc gọi một người tin cậy. Dùng cho mọi lứa tuổi.',
    khauHieu: 'Dừng lại. Kiểm tra. Bảo vệ.',
    nhayNoiDung: 'Bỏ qua, tới nội dung chính',
    doiNgonNgu: 'English',
    doiNgonNguNhan: 'Xem trang này bằng tiếng Anh',
    veDau: 'Khoan Đã — về đầu trang giới thiệu',
    h1a: 'Kẻ lừa đảo cần bạn vội.',
    h1b: 'Khoan Đã giúp bạn dừng lại.',
    dan: 'Dán tin nhắn lạ hoặc kể lại cuộc gọi. Khoan Đã chỉ ra dấu hiệu lừa đảo, giữ bạn lại 60 giây và nhắc gọi một người tin cậy.',
    nutWeb: 'Mở Khoan Đã trên web',
    nutAndroid: 'Cài bản Android',
    ghiNho: 'Miễn phí · Không quảng cáo · Tiếng Việt và tiếng Anh',
    aiTieuDe: 'Kẻ lừa đảo đánh vào đúng thứ bạn đang cần.',
    aiDan: 'Người đi học, người đi làm, người bán hàng, người có tuổi: mỗi người gặp một kiểu khác nhau.',
    ai: [
      ['sach', 'Học sinh, sinh viên', 'Có người xưng công an, bắt giữ máy và giấu gia đình.', 'co-quan'],
      ['nh', 'Người đang tìm việc', 'Việc nhẹ lương cao, nhưng phải nạp tiền trước mới được làm.', 'tien'],
      ['giay', 'Người bán hàng, làm tự do', 'Khách gửi biên lai giả, hoặc bảo bấm link để nhận tiền.', 'tien'],
      ['nha', 'Người đang thuê nhà, đi xa', 'Phòng đẹp giá rẻ, vé giờ chót, và lời giục đặt cọc ngay.', 'tien'],
      ['chuoi', 'Người hẹn hò qua mạng', 'Quen chưa gặp mặt mà đã hỏi tiền, rủ đầu tư hoặc doạ tung ảnh.', 'nguoi-quen'],
      ['khien', 'Bố mẹ, ông bà', 'Cuộc gọi doạ khoá tài khoản, hay giọng giống hệt con cháu.', 'nguoi-quen'],
    ],
    aiXem: 'Xem kiểu lừa này',
    dai: { khoNen: 'tên miền từng bị báo lừa đảo', dauHieu: 'dấu hiệu bộ luật nhận ra', kieu: 'kiểu lừa có câu mẫu', nganHang: 'ngân hàng có số tổng đài' },
    daiNhan: 'Khoan Đã đang có gì',
    daiXem: 'Xem số liệu thật và tin mới trên báo',
    c1TieuDe: 'Chín giờ sáng, một số lạ gọi tới.',
    c1Loi: [
      '“Tôi là cán bộ công an.”',
      '“Tài khoản của anh chị liên quan đến một vụ án.”',
      '“Chuyển hết tiền sang tài khoản tạm giữ, ngay bây giờ.”',
      '“Không được nói với ai, kể cả người nhà.”',
    ],
    c1Ket: 'Gấp gáp và cô lập. Kẻ lừa đảo chỉ cần hai thứ đó.',
    c1Ghi: 'Kịch bản dựng lại để minh hoạ.',
    c2TieuDe: 'Khoan đã.',
    duLieuMau: 'Chụp từ app thật. Dữ liệu mẫu: người thân tên Lan.',
    c3TieuDe: '60 giây để cơn vội qua đi.',
    giay: 'giây',
    c3Diem: [
      'Một nút ở màn chính là tới màn Khẩn cấp.',
      'Gọi ngay cho người nhà, hoặc gọi 113.',
      'Một câu nói sẵn để cúp máy cho lịch sự.',
    ],
    c4TieuDe: 'Lo cho bố mẹ? Bạn biết kịp.',
    c4Doan: 'Khi bố mẹ bật “báo cho con”, gặp tình huống nguy hiểm cao là bạn nhận cảnh báo trên Chrome. Không ai phản ứng sau 60 giây thì báo lần hai.',
    c4Phu: 'Bạn chỉ nhận mức cảnh báo, không đọc được tin nhắn của bố mẹ. Báo cho con tắt sẵn, và chỉ bố mẹ bật được, trên chính máy của mình.',
    c5TieuDe: 'Chuẩn bị một lần, cả nhà cùng làm.',
    c5Dan: 'Trước khi có cuộc gọi nào:',
    c5Viec: [
      ['Lưu số một người tin cậy', 'Nút “Gọi người nhà” gọi thẳng cho người đó.'],
      ['Nối máy bằng mã 6 số', 'Một máy lấy mã trong Cài đặt, máy kia nhập vào.'],
      ['Đặt quy tắc nhà mình', 'Tối đa ba câu, Khoan Đã nhắc lại đúng lúc cần.'],
      ['Đặt mật khẩu gia đình', 'Ai xưng là người nhà mà không nói được thì dừng lại.'],
      ['Học năm bài ngắn', 'Các kiểu lừa hay gặp, mỗi bài có câu đố.'],
    ],
    capQuyTac: 'Màn “Quy tắc nhà mình” thật, sau khi đặt một quy tắc cùng con.',
    c6TieuDe: 'Lỡ chuyển rồi? Bạn không phải một mình.',
    c6Doan: 'App nhắc dừng cuộc gọi và không chuyển thêm, rồi chỉ từng bước làm tăng khả năng xử lý: câu đọc cho tổng đài, số của 11 ngân hàng, bằng chứng cần giữ.',
    c6Phu: 'Kẻ gian hay quay lại lần hai, kiểu “nộp phí để lấy lại tiền”. App nhắc ở các mốc sau sự cố; bản Android nhắc cả khi app đã đóng.',
    c6Moc: ['2 giờ', '24 giờ', '48 giờ', '72 giờ'],
    c6MocNhan: 'Các mốc nhắc sau sự cố',
    capPhucHoi: 'Màn thật sau khi bấm “Tôi đã lỡ chuyển tiền hoặc đọc mã rồi”, rồi “Xem việc tiếp theo”.',
    qdTieuDe: 'AI chỉ trích dấu hiệu. Bộ luật cố định mới quyết mức rủi ro.',
    qdDoan: 'Cùng một tin luôn cho cùng một kết luận, và đổi ngôn ngữ không làm đổi kết luận.',
    qdBuoc: ['Tin nhắn hoặc lời kể', 'AI đánh dấu dấu hiệu', 'Bộ luật cố định', 'Một trong ba mức'],
    qdBuocNhan: 'Đường đi của một lượt kiểm',
    qdBaMuc: 'Chỉ có ba mức',
    nhanCao: 'Nguy hiểm cao',
    nhanNghiNgo: 'Nghi ngờ',
    nhanChuaThay: 'Chưa thấy dấu hiệu rủi ro',
    qdKhongHua: 'Không mức nào hứa rằng bạn đã hết nguy hiểm. Phần nào chưa kiểm được, app ghi ngay dưới kết luận, cùng cỡ chữ.',
    qdLink: 'Xem số đo công khai của bộ luật',
    ssTieuDe: 'Bản web hay bản Android?',
    ssWebTen: 'Bản web, mở trên mọi máy, kể cả iPhone',
    ssAndroidTen: 'Bản Android làm thêm',
    ssHang: [
      ['Kiểm tin nhắn, nói cho cháu nghe', true, true],
      ['Đang bị ai gọi?, Khẩn cấp, dừng 60 giây', true, true],
      ['Quy tắc nhà mình, mật khẩu gia đình, bài học', true, true],
      ['Nối máy với con cháu, báo cho con', true, true],
      ['Tự xem tin nhắn đến', false, true],
      ['Cảnh báo đè lên màn hình, kể cả lúc đang gọi', false, true],
      ['Báo khi mã OTP về hoặc tiền đi ra trong lúc gọi', false, true],
      ['Nhắc khi cuộc gọi kéo dài', false, true],
      ['Nhắc 72 giờ cả khi app đã đóng', false, true],
    ],
    caiTieuDe: 'Cài bản Android',
    caiCanhBaoTieuDe: 'Chỉ tải ở đúng trang này',
    caiCanhBao: 'Khoan Đã chưa có trên CH Play. Khoan Đã không bao giờ gửi link tải ứng dụng qua tin nhắn, Zalo hay cuộc gọi. Ai gửi cho bạn một link “Khoan Đã” là giả.',
    caiBuoc: [
      'Trên điện thoại Android, mở trang này bằng Chrome rồi bấm “Tải tệp APK”.',
      'Mở tệp vừa tải. Máy hỏi có cho Chrome cài ứng dụng không: bấm cho phép.',
      'Cài xong, tắt lại quyền đó: Cài đặt → Ứng dụng → Chrome → Cài ứng dụng không rõ nguồn. Tên mục có thể khác tuỳ máy.',
      'Mở Khoan Đã, rồi lưu số một người bạn tin. Cài giúp bố mẹ thì lưu số của bạn.',
      'Muốn app tự xem tin nhắn đến: Android 13 trở lên có thể báo “cài đặt bị hạn chế”. Vào Thông tin ứng dụng của Khoan Đã, bấm dấu ba chấm ở góc trên, chọn cho phép cài đặt bị hạn chế, rồi bật lại. Chỉ làm bước này với Khoan Đã, đừng làm theo khi người lạ bảo bật cho ứng dụng khác.',
    ],
    caiDiaChiNhan: 'Đang đọc trên máy tính? Gõ địa chỉ này vào Chrome trên điện thoại:',
    caiNut: 'Tải tệp APK',
    caiPhienBan: 'Khoan Đã {v} · {kt}',
    caiMayCu: 'Máy đã cài bản thử trước đây thì gỡ bản cũ ra rồi mới cài bản này.',
    caiIphone: 'iPhone: dùng bản web, rồi bấm Chia sẻ, chọn Thêm vào màn hình chính.',
    caiKiemTep: 'Kiểm tệp (cho người rành kỹ thuật)',
    caiVanTay: 'Dấu vân tay chứng chỉ ký (SHA-256)',
    caiBamTep: 'Mã băm tệp (SHA-256)',
    caiChuaCo: 'Tệp cài đặt đang được cập nhật. Tạm thời bạn dùng bản web nhé.',
    kkTieuDe: 'Những điều Khoan Đã cố ý không làm',
    kk: [
      'Không quảng cáo, không bán dữ liệu.',
      'Không điểm thưởng, không chuỗi ngày. Một ứng dụng phòng lừa đảo tốt không cần bạn mở mỗi ngày.',
      'Người nhà không xem được nội dung tin nhắn của bạn, chỉ nhận mức cảnh báo.',
      'Không đọc SMS, nhật ký cuộc gọi hay danh bạ. Không theo dõi vị trí.',
      'Không hứa chặn cuộc gọi hay chặn giao dịch.',
    ],
    kkLink: 'Đọc chính sách quyền riêng tư',
    dongTieuDe: 'Khoan Đã đang trong giai đoạn thử nghiệm.',
    dongDoan: 'Dự án dự thi NextGen 2026. Chúng tôi chưa thử rộng với người dùng ngoài gia đình. Nếu bạn muốn dùng thử và góp ý, hãy viết cho chúng tôi.',
    dongNutThu: 'Viết thư góp ý',
    menuNhan: 'Các phần của trang',
    menu: [
      ['#cho-ai', 'Dùng cho ai'],
      ['#tinh-nang', 'Tính năng'],
      ['#thu', 'Thử một tin'],
      ['#so-do', 'Số đo'],
      ['#hoi-dap', 'Hỏi đáp'],
      ['#android', 'Cài đặt'],
    ],
    nutMoApp: 'Mở Khoan Đã',
    capMayTinh: 'Trang chủ thật của Khoan Đã trên máy tính',
    capKetQua: 'Màn thật khi một tin bị xếp Nguy hiểm cao',
    goiSoLa: 'Số lạ',
    goiDang: 'Đang gọi · 04:12',
    c2Tieu2: 'Ba lối dừng lại, lối nào cũng một chạm từ màn chính.',
    baManNhan: 'Ba màn thật của Khoan Đã, vuốt ngang để xem',
    baMan: [
      [
        'tro-ly',
        'Nói cho cháu nghe',
        'Kể bằng giọng nói. Có dấu hiệu, câu đầu tiên là lời nhắc dừng lại. Lời nhắc này do bộ luật cố định thêm vào, không chờ AI.',
      ],
      [
        'dang-goi',
        'Đang bị ai gọi?',
        'Sáu ô cho sáu kiểu đòi hỏi: chuyển tiền, đọc mã, cài ứng dụng, gửi giấy tờ. Bấm một ô là có việc nên làm ngay.',
      ],
      [
        'khan-cap',
        'Khẩn cấp',
        'Gọi người nhà, gọi 113, hoặc đọc sẵn một câu để cúp máy. Luôn có nút về trang chủ để thoát ra.',
      ],
    ],
    thuTieuDe: 'Thử ba tin nhắn',
    thuDan: 'Bấm vào một tin để xem Khoan Đã trả lời gì.',
    thuNhom: 'Chọn một tin nhắn',
    thuThay: 'Dấu hiệu thấy được',
    thuKhongThay: 'Không thấy dấu hiệu nào trong lời nhắn này. Điều đó không có nghĩa là hết nguy hiểm: nếu người gửi lạ, bạn vẫn nên hỏi thêm một người tin cậy.',
    thuChua: 'Chưa kiểm được',
    thuGhi: 'Tin do đội tự soạn. Kết quả lấy từ bộ luật thật của app, lượt chạy không có AI.',
    thuNut: 'Kiểm tin của bạn trong app',
    tnTieuDe: 'Trước, trong và sau cuộc gọi',
    tnDan: 'Bạn không phải nhớ hết. Màn chính trên điện thoại chỉ có bốn nút lớn, phần còn lại nằm sẵn bên trong.',
    tn: [
      [
        'truoc',
        'Trước khi có chuyện',
        [
          ['nha', 'Quy tắc nhà mình', 'Tối đa ba câu cả nhà cùng đặt, app nhắc lại đúng lúc cần.'],
          ['khoa', 'Mật khẩu gia đình', 'Ai xưng là người nhà mà không nói được thì dừng lại.'],
          ['di', 'Kiểm tra trước khi đi', 'Bốn câu hỏi trước khi đi hội thảo, gặp người mới quen, ra ngân hàng.'],
          ['sach', 'Năm bài học ngắn', 'Năm kiểu lừa hay gặp, mỗi bài có một câu đố.'],
        ],
      ],
      [
        'trong',
        'Lúc đang bị ép',
        [
          ['tin', 'Kiểm tin nhắn, đường link', 'Dán vào là thấy dấu hiệu, kèm phần chưa kiểm được.'],
          ['qr', 'Quét mã QR', 'Đọc ngay trong máy, không tự mở link, không tự chuyển tiền.'],
          ['hinh', 'Thử bình tĩnh 5 giây', 'Việc nhỏ để nhờ người gọi video làm thử, khi họ trông giống người quen.'],
          ['dong-ho', 'Dừng 60 giây', 'Màn lớn, ít chữ, có câu nói sẵn để cúp máy.'],
        ],
      ],
      [
        'sau',
        'Sau khi lỡ chuyển',
        [
          ['cuu', 'Cấp cứu khi vừa bị lừa', 'Câu đọc cho tổng đài và từng việc cần làm. Mở được khi mất mạng.'],
          ['nh', 'Tổng đài 11 ngân hàng', 'Số lấy từ trang của chính ngân hàng, có ghi ngày kiểm lại.'],
          ['lich', 'Nhắc trong 72 giờ', 'Vì kẻ gian hay quay lại, kiểu “nộp phí để lấy lại tiền”.'],
          ['giay', 'Hồ sơ 72 giờ', 'Gom thời điểm và dấu hiệu thành một bản để in, đưa ngân hàng.'],
        ],
      ],
      [
        'con',
        'Khi bạn lo cho bố mẹ',
        [
          ['chuong', 'Nhận cảnh báo', 'Bố mẹ bật thì bạn được báo khi có chuyện.'],
          ['hoi', 'Trả lời “có phải con không?”', 'Có người xưng là bạn, bố mẹ hỏi thẳng tới máy của bạn.'],
          [
            'ky',
            'Chìa khoá thứ hai',
            'Khoản lớn cho người nhận mới, bố mẹ nhờ bạn xác nhận. Đây là lớp hỏi lại trong nhà, không nối với ngân hàng.',
          ],
          ['mic', 'Lời nhắn bằng giọng bạn', 'Ghi tối đa 15 giây, chỉ lưu trên máy bố mẹ.'],
        ],
      ],
    ],
    thayTieuDe: 'Bạn thấy',
    thay: ['Mức cảnh báo', 'Loại tình huống', 'Nút bố mẹ đã bấm'],
    khongThayTieuDe: 'Bạn không thấy',
    khongThay: ['Nội dung tin nhắn', 'Số tài khoản, số tiền chính xác', 'Vị trí của bố mẹ'],
    noiTieuDe: 'Lúc bố mẹ gọi, nói gì trước?',
    noiCau: [
      '“Bố mẹ gọi cho con là đúng rồi. Giờ mình gọi ngân hàng trước đã.”',
      '“Nhiều người gặp chuyện này lắm. Lỗi là ở kẻ lừa.”',
      '“Con ở đây. Mình làm từng việc một.”',
    ],
    capCapCuu: 'Màn “Cấp cứu khi vừa bị lừa” thật, mở từ trang chủ.',
    sdTieuDe: 'Đo được bao nhiêu, nói bấy nhiêu',
    sdDan: 'Mỗi chấm là một tin nhắn mẫu, tô màu theo mức bộ luật đã xếp.',
    sdNguyHiem: '{n} tin đáng lẽ là Nguy hiểm cao',
    sdLanh: '{n} tin vô hại',
    sdHinh: 'Biểu đồ chấm: {ds}',
    sdGhi: 'Bộ luật {ver}, chạy không có AI. Tất cả là mẫu do đội tự soạn. Chưa có tin lừa đảo thật nào được người nhận cho phép dùng để đo, nên ngoài đời kết quả có thể thấp hơn.',
    sdChuaCo: 'Chưa có phép đo nào được ghi lại cho phiên bản này.',
    bcTieuDe: 'Nút bấm giữ người ta lại tốt hơn dòng chữ',
    bcDoan: 'Vì vậy Khoan Đã đặt nút “Dừng lại” và “Gọi người nhà” lên trước, lời giải thích để sau.',
    bcTruc: 'Tỉ lệ người chuyển tiền cho kẻ lừa',
    bcCot: [
      [22, 'Màn chuyển tiền thông thường'],
      [18, 'Thêm lời cảnh báo'],
      [4, 'Cảnh báo đúng lúc, kèm nút huỷ hoặc để sau'],
    ],
    bcGhi: 'Thí nghiệm với khoảng 10.000 người lớn ở Anh trên một app ngân hàng mô phỏng, 2023. Đây không phải số đo của Khoan Đã.',
    bcNguon: 'Akesson, Gathergood và Quispe-Torreblanca (2023)',
    bcKhac: [
      [
        'Dừng lại, kể với người mình tin',
        'Cơ quan bảo vệ người tiêu dùng Mỹ khuyên như vậy, vì kẻ lừa luôn ép làm ngay.',
        'FTC, How To Avoid a Scam',
        'https://consumer.ftc.gov/articles/how-avoid-scam',
      ],
      [
        'Báo cho một người thân đã chọn',
        'Quỹ hưu trí Singapore cho thành viên chọn tối đa hai người nhận bản sao thông báo của các giao dịch quan trọng, từ tháng 2/2026.',
        'CPF Board',
        'https://www.cpf.gov.sg/member/infohub/news/news-releases/cpfb-launches-tc-notification-service-and-cpf-safety-switch1',
      ],
    ],
    capTrangChu: 'Màn chính trên điện thoại: bốn nút lớn.',
    hdTieuDe: 'Hỏi đáp',
    hd: [
      [
        'Tôi còn trẻ, có cần không?',
        'Có lúc cần. Việc làm thêm, thuê trọ, mua vé, mua bán qua mạng đều có kiểu lừa riêng. Khoan Đã xét lời lẽ trong tin, không xét tuổi của bạn.',
      ],
      [
        'Bố mẹ không rành điện thoại thì sao?',
        'Màn chính có bốn nút lớn, và bố mẹ có thể nói thay vì gõ. Bạn cài giúp một lần, lưu số của mình vào là dùng được.',
      ],
      [
        'Tin nhắn tôi kiểm đi đâu?',
        'Chỉ rời máy khi bạn bấm kiểm hoặc bấm gửi. Máy chủ không lưu nội dung. Máy chủ và dịch vụ AI đặt ngoài Việt Nam.',
      ],
      [
        '“Chưa thấy dấu hiệu rủi ro” nghĩa là gì?',
        'Là chưa thấy gì trong phần bạn đưa vào. Nó không phải lời bảo đảm. Phần nào chưa kiểm được, app ghi ngay bên dưới.',
      ],
      [
        'App báo nhầm thì sao?',
        'Màn khẩn cấp nào cũng có lối thoát ra. Báo nhầm có xảy ra, số lần đo được nằm ở phần Số đo.',
      ],
      [
        'Có chặn được cuộc gọi hay giao dịch không?',
        'Không. Khoan Đã giúp bạn dừng lại và gọi một người tin cậy. Việc khoá thẻ, khoá tài khoản là của ngân hàng.',
      ],
      [
        'Mất mạng có dùng được không?',
        'Màn cấp cứu và số tổng đài ngân hàng mở được khi mất mạng. Kiểm tin đầy đủ thì cần mạng.',
      ],
      [
        'iPhone dùng được không?',
        'Được, bằng bản web. Các phần tự xem tin nhắn đến và cảnh báo lúc đang gọi chỉ có trên Android.',
      ],
      ['Có mất tiền không?', 'Không. Bản thử nghiệm miễn phí và không có quảng cáo.'],
      [
        'Ai lấy được mã nối máy thì sao?',
        'Mã chỉ hiện khi bấm lấy. Chỉ đọc mã khi hai người ở cạnh nhau, hoặc khi chính người lấy mã gọi đi. Lỡ nối nhầm thì gỡ được ngay.',
      ],
    ],
  },

  en: {
    tieuDeTrang: 'Khoan Đã — pause before a scam call or message wins',
    moTa: 'Paste a strange message or describe a call. Khoan Đã points out scam signals, holds you for 60 seconds and prompts you to call someone you trust. For any age.',
    khauHieu: 'Pause. Verify. Protect.',
    nhayNoiDung: 'Skip to main content',
    doiNgonNgu: 'Tiếng Việt',
    doiNgonNguNhan: 'View this page in Vietnamese',
    veDau: 'Khoan Đã — back to the top of the page',
    h1a: 'Scammers need you to hurry.',
    h1b: 'Khoan Đã helps you pause.',
    dan: 'Paste a strange message or describe the call. Khoan Đã points out the scam signals, holds you for 60 seconds and prompts you to call someone you trust.',
    nutWeb: 'Open Khoan Đã on the web',
    nutAndroid: 'Install the Android app',
    ghiNho: 'Free · No ads · Vietnamese and English',
    aiTieuDe: 'Scams find people where they need something.',
    aiDan: 'Students, job seekers, sellers, older parents: each group meets a different trick.',
    ai: [
      ['sach', 'Students', 'A caller posing as police keeps them on the line and tells them to hide it from family.', 'co-quan'],
      ['nh', 'Job seekers', 'Easy work, high pay, but you have to put money in first.', 'tien'],
      ['giay', 'Sellers and freelancers', 'A buyer sends a fake receipt, or a link to tap to receive the money.', 'tien'],
      ['nha', 'Renters and travellers', 'A lovely cheap room, a last-minute ticket, and pressure to pay a deposit now.', 'tien'],
      ['chuoi', 'People dating online', 'Someone never met in person asks for money, pushes an investment or threatens to share photos.', 'nguoi-quen'],
      ['khien', 'Parents and grandparents', 'A call threatening to lock the account, or a voice just like a grandchild’s.', 'nguoi-quen'],
    ],
    aiXem: 'See this kind of scam',
    dai: { khoNen: 'domains reported for scams', dauHieu: 'signals the rules look for', kieu: 'kinds of scam with sample lines', nganHang: 'banks with a hotline number' },
    daiNhan: 'What Khoan Đã has today',
    daiXem: 'See real figures and fresh headlines',
    c1TieuDe: 'Nine in the morning, an unknown number calls.',
    c1Loi: [
      '“This is the police.”',
      '“Your account is linked to a criminal case.”',
      '“Move all your money to a holding account, right now.”',
      '“Do not tell anyone, not even your family.”',
    ],
    c1Ket: 'Urgency and isolation. That is all a scammer needs.',
    c1Ghi: 'A re-enacted scenario, for illustration.',
    c2TieuDe: 'Hold on.',
    duLieuMau: 'Captured from the real app. Sample data: a family member named Lan.',
    c3TieuDe: '60 seconds for the rush to pass.',
    giay: 'sec',
    c3Diem: [
      'One tap on the main screen opens Emergency.',
      'Call family right away, or call the police.',
      'A ready-made line: “Let me ask my family and call you back.”',
    ],
    c4TieuDe: 'Worried about your parents? You find out in time.',
    c4Doan: 'When your parents switch on “alert my family”, you get an alert in Chrome whenever they hit a high-risk situation. If nobody responds within 60 seconds, it alerts again.',
    c4Phu: 'You receive the alert level only, never their messages. Alerts are off by default, and only your parents can switch them on, on their own phone.',
    c5TieuDe: 'Set it up once, together.',
    c5Dan: 'Before any call comes:',
    c5Viec: [
      ['Save the number of someone you trust', 'The “Call family” button rings them directly.'],
      ['Link phones with a 6-digit code', 'One phone shows the code in Settings; the other types it in.'],
      ['Write your family rules', 'Up to three sentences, shown again exactly when needed.'],
      ['Set a family password', 'Anyone calling as a relative who cannot say it gets a pause.'],
      ['Five short lessons', 'The common scam patterns, each with a quiz.'],
    ],
    capQuyTac: 'The real family rules screen, after setting one rule together with a child.',
    c6TieuDe: 'Money already gone? You are not alone.',
    c6Doan: 'The app says hang up and send nothing more, then walks through the steps that improve the chance of resolving it: what to tell the hotline, numbers for 11 banks, the evidence to keep.',
    c6Phu: 'Scammers often come back a second time, as in “pay a fee to get your money back”. The app reminds at set points after the incident; the Android app reminds even when closed.',
    c6Moc: ['2 hours', '24 hours', '48 hours', '72 hours'],
    c6MocNhan: 'Reminder points after an incident',
    capPhucHoi: 'The real screen after tapping “I already sent money or read out a code”, then “See what to do next”.',
    qdTieuDe: 'AI only extracts signals. Fixed rules decide the risk level.',
    qdDoan: 'The same message always gets the same result, and switching language cannot change it.',
    qdBuoc: ['A message or a story', 'AI marks the signals', 'Fixed rules', 'One of three levels'],
    qdBuocNhan: 'How one check flows',
    qdBaMuc: 'There are only three levels',
    nhanCao: 'High risk',
    nhanNghiNgo: 'Suspicious',
    nhanChuaThay: 'No clear risk signals found',
    qdKhongHua: 'No level promises you are out of danger. Whatever could not be checked is listed right under the result, in the same size.',
    qdLink: 'See the published measurements of the rules',
    ssTieuDe: 'Web app or Android app?',
    ssWebTen: 'The web app, on any phone, iPhone included',
    ssAndroidTen: 'The Android app adds',
    ssHang: [
      ['Check messages, Talk to me', true, true],
      ['Someone calling you?, Emergency, 60-second pause', true, true],
      ['Family rules, family password, lessons', true, true],
      ['Link phones with family, alert family', true, true],
      ['Screen incoming messages', false, true],
      ['Warning over other apps, including during calls', false, true],
      ['Warn when a code arrives or money leaves mid-call', false, true],
      ['Long-call reminder', false, true],
      ['72-hour reminders even when the app is closed', false, true],
    ],
    caiTieuDe: 'Install the Android app',
    caiCanhBaoTieuDe: 'Download only from this page',
    caiCanhBao: 'Khoan Đã is not on Google Play yet. Khoan Đã never sends app download links by message, Zalo or phone call. Anyone who sends you a “Khoan Đã” link is not us.',
    caiBuoc: [
      'On an Android phone, open this page in Chrome and tap “Download the APK”.',
      'Open the downloaded file. When the phone asks whether Chrome may install apps, allow it.',
      'After installing, switch that permission off again: Settings → Apps → Chrome → Install unknown apps. Menu names vary by phone.',
      'Open Khoan Đã, then save the number of someone you trust. Setting it up for a parent? Save your own.',
      'To screen incoming messages: Android 13 and later may say “restricted setting”. Open Khoan Đã’s App info, tap the three dots at the top, allow restricted settings, then switch it on again. Only do this for Khoan Đã, never when a stranger asks you to do it for another app.',
    ],
    caiDiaChiNhan: 'Reading this on a computer? Type this address into Chrome on the phone:',
    caiNut: 'Download the APK',
    caiPhienBan: 'Khoan Đã {v} · {kt}',
    caiMayCu: 'If a test version was installed before, uninstall it first.',
    caiIphone: 'iPhone: use the web app, then tap Share and choose Add to Home Screen.',
    caiKiemTep: 'Verify the file (for technical readers)',
    caiVanTay: 'Signing certificate fingerprint (SHA-256)',
    caiBamTep: 'File hash (SHA-256)',
    caiChuaCo: 'The installer is being updated. Please use the web app for now.',
    kkTieuDe: 'What Khoan Đã deliberately does not do',
    kk: [
      'No ads, no selling data.',
      'No points, no streaks. A good anti-scam app does not need you to open it every day.',
      'Family members cannot read your messages; they only receive the alert level.',
      'No reading SMS, call logs or contacts. No location tracking.',
      'No promise to block calls or stop transactions.',
    ],
    kkLink: 'Read the privacy policy',
    dongTieuDe: 'Khoan Đã is in its testing stage.',
    dongDoan: 'A NextGen 2026 entry. We have not yet tested widely outside our own families. If you would like to try it and tell us what works, write to us.',
    dongNutThu: 'Write to us',
    menuNhan: 'Sections of this page',
    menu: [
      ['#cho-ai', 'Audience'],
      ['#tinh-nang', 'Features'],
      ['#thu', 'Try it'],
      ['#so-do', 'Measurements'],
      ['#hoi-dap', 'Questions'],
      ['#android', 'Install'],
    ],
    nutMoApp: 'Open Khoan Đã',
    capMayTinh: 'The real Khoan Đã home screen on a computer',
    capKetQua: 'The real screen when a message is rated High risk',
    goiSoLa: 'Unknown number',
    goiDang: 'On call · 04:12',
    c2Tieu2: 'Three ways to pause, each one tap from the home screen.',
    baManNhan: 'Three real Khoan Đã screens, swipe sideways to see them',
    baMan: [
      [
        'tro-ly',
        'Talk to me',
        'Describe it by voice. If there is a signal, the first sentence is a reminder to hold off. Fixed rules add that reminder, without waiting for the AI.',
      ],
      [
        'dang-goi',
        'Someone calling you?',
        'Six tiles for six kinds of demand: send money, read out a code, install an app, send ID papers. One tap shows what to do now.',
      ],
      [
        'khan-cap',
        'Emergency',
        'Call family, call the police, or read out a ready-made line and hang up. There is always a way back to the home screen.',
      ],
    ],
    thuTieuDe: 'Try three messages',
    thuDan: 'Pick a message to see what Khoan Đã answers.',
    thuNhom: 'Pick a message',
    thuThay: 'Signals found',
    thuKhongThay: 'No signals were found in this text. That does not mean the danger is over: if the sender is a stranger, still ask someone you trust.',
    thuChua: 'Not checked',
    thuGhi: 'Messages written by our team. Results come from the app’s real fixed rules, run without AI.',
    thuNut: 'Check your own message in the app',
    tnTieuDe: 'Before, during and after the call',
    tnDan: 'You do not have to remember it all. The phone home screen has four big buttons; the rest is already inside.',
    tn: [
      [
        'truoc',
        'Before anything happens',
        [
          ['nha', 'Family rules', 'Up to three sentences you write together, shown again when needed.'],
          ['khoa', 'Family password', 'Anyone calling as a relative who cannot say it gets a pause.'],
          ['di', 'Check before you go', 'Four questions before a seminar, meeting someone new, or a bank visit.'],
          ['sach', 'Five short lessons', 'Five common scam patterns, each with one quiz question.'],
        ],
      ],
      [
        'trong',
        'While they are being pushed',
        [
          ['tin', 'Check a message or link', 'Paste it to see the signals, and what could not be checked.'],
          ['qr', 'Read a QR code', 'Read on the phone. It never opens the link or sends money by itself.'],
          ['hinh', 'The 5-second calm test', 'A small thing to ask of a video caller who looks like family.'],
          ['dong-ho', 'Pause for 60 Seconds', 'A big screen with few words and a ready line for hanging up.'],
        ],
      ],
      [
        'sau',
        'After money is gone',
        [
          ['cuu', 'Just been scammed', 'What to tell the bank and what to do next. Opens without internet.'],
          ['nh', '11 bank hotlines', 'Numbers taken from each bank’s own website, with the date we last checked.'],
          ['lich', '72-hour reminders', 'Scammers often come back, as in “pay a fee to get your money back”.'],
          ['giay', '72-hour record', 'Times and signals gathered into one page to print for the bank.'],
        ],
      ],
      [
        'con',
        'When you look out for your parents',
        [
          ['chuong', 'Get alerts', 'If your parents switch it on, you hear when something happens.'],
          [
            'hoi',
            'Answer “is that really you?”',
            'When a caller claims to be you, your parents ask your phone directly.',
          ],
          [
            'ky',
            'Second key',
            'For a large sum to someone new, your parents ask you to confirm. It is a check inside the family, not linked to any bank.',
          ],
          ['mic', 'A message in your voice', 'Up to 15 seconds, kept only on your parents’ phone.'],
        ],
      ],
    ],
    thayTieuDe: 'You see',
    thay: ['The alert level', 'The type of situation', 'The button they pressed'],
    khongThayTieuDe: 'You do not see',
    khongThay: ['What the message says', 'Account numbers or exact amounts', 'Where your parents are'],
    noiTieuDe: 'When they call you, what do you say first?',
    noiCau: [
      '“You did the right thing calling me. Let us call the bank first.”',
      '“This happens to many people. The scammer is the one at fault.”',
      '“I am here. We will do one thing at a time.”',
    ],
    capCapCuu: 'The real “Just been scammed” screen, opened from the home screen.',
    sdTieuDe: 'We say only what we measured',
    sdDan: 'Each dot is one sample message, coloured by the level the rules gave it.',
    sdNguyHiem: '{n} messages that should be High risk',
    sdLanh: '{n} harmless messages',
    sdHinh: 'Dot chart: {ds}',
    sdGhi: 'Rules version {ver}, run without AI. Every sample was written by our team. No real scam message has yet been cleared by its recipient for testing, so real-world results may be lower.',
    sdChuaCo: 'No measurement has been recorded for this version.',
    bcTieuDe: 'Buttons hold people back better than words',
    bcDoan: 'That is why Khoan Đã puts “Pause” and “Call family” first and the explanation after.',
    bcTruc: 'Share of people who paid the scammer',
    bcCot: [
      [22, 'Ordinary payment screen'],
      [18, 'With a warning added'],
      [4, 'Warning when risky, plus cancel or postpone buttons'],
    ],
    bcGhi: 'An experiment with about 10,000 UK adults using a simulated bank app, 2023. This is not a measurement of Khoan Đã.',
    bcNguon: 'Akesson, Gathergood and Quispe-Torreblanca (2023)',
    bcKhac: [
      [
        'Stop, and tell someone you trust',
        'That is the advice of the US consumer protection agency, because scammers always push people to act now.',
        'FTC, How To Avoid a Scam',
        'https://consumer.ftc.gov/articles/how-avoid-scam',
      ],
      [
        'Alert a relative chosen in advance',
        'Since February 2026, Singapore’s retirement fund lets members name up to two people who get a copy of notices about important transactions.',
        'CPF Board',
        'https://www.cpf.gov.sg/member/infohub/news/news-releases/cpfb-launches-tc-notification-service-and-cpf-safety-switch1',
      ],
    ],
    capTrangChu: 'The phone home screen: four big buttons.',
    hdTieuDe: 'Questions',
    hd: [
      [
        'I am young. Do I need this?',
        'Sometimes. Part-time jobs, rentals, tickets and online sales each have their own scams. Khoan Đã looks at the words in the message, not at your age.',
      ],
      [
        'What if my parents are not good with phones?',
        'The home screen has four big buttons, and they can talk instead of typing. You set it up once and save your number.',
      ],
      [
        'Where do my messages go?',
        'They leave your device only when you tap check or send. Our server does not store the content. The server and the AI service are outside Vietnam.',
      ],
      [
        'What does “No clear risk signals found” mean?',
        'That nothing was found in what you gave the app. It is not a guarantee. Whatever could not be checked is listed right below.',
      ],
      [
        'What if it raises a false alarm?',
        'Every emergency screen has a way out. False alarms do happen; the measured count is in the Measurements section.',
      ],
      [
        'Can it block calls or transfers?',
        'No. Khoan Đã helps you pause and call someone you trust. Locking a card or an account is up to the bank.',
      ],
      [
        'Does it work without internet?',
        'The “Just been scammed” screen and the bank hotlines open offline. A full message check needs internet.',
      ],
      [
        'Does it work on iPhone?',
        'Yes, as a web app. Screening incoming messages and warnings during calls are Android only.',
      ],
      ['Does it cost anything?', 'No. The test version is free and has no ads.'],
      [
        'What if someone else gets the linking code?',
        'The code appears only on request. Read it out only when you are together, or when the person holding the code made the call. A wrong link can be removed at once.',
      ],
    ],
  },
};

/**
 * Ba tin mẫu của mục "Thử ba tin nhắn": [mã, câu]. Mã là mã bộ luật THẬT trả về cho đúng
 * tin đó (lượt không có AI); câu chép nguyên từ src/catalog.ts. test/trang-gioi-thieu.test.js
 * chạy lại cả sáu tin và đối chiếu từng mã, từng câu.
 */
const VI_DU = {
  vi: [
    {
      tin: 'Tôi là cán bộ công an. Tài khoản của ông liên quan đến một vụ án. Chuyển hết tiền sang tài khoản tạm giữ ngay, không được nói với ai.',
      nhan: 'CAO',
      dauHieu: [['ID_AUTHORITY_IMPERSONATION', 'Xưng là công an, viện kiểm sát, toà án'], ['FIN_TRANSFER_REQUEST', 'Yêu cầu chuyển tiền'], ['MAN_URGENCY', 'Thúc phải làm ngay'], ['MAN_SECRECY', 'Dặn đừng nói với ai']],
      chuaKiem: [['ai_khong_chay', 'Lượt này không có AI đọc nội dung']],
    },
    {
      tin: 'Mẹ ơi điện thoại con hỏng, con nhắn bằng số mới này nhé.',
      nhan: 'NGHI_NGO',
      dauHieu: [['MAN_COLD_APPROACH', 'Số lạ bắt chuyện hoặc báo đổi số'], ['MAN_COVER_STORY', 'Dựng một câu chuyện để giải thích']],
      chuaKiem: [['chua_nghe_duoc_cuoc_goi', 'Khoan Đã chưa nghe được cuộc gọi'], ['ai_khong_chay', 'Lượt này không có AI đọc nội dung']],
    },
    {
      tin: 'Đơn hàng của bạn đang giao, shipper sẽ gọi trong chiều nay. Cảm ơn bạn đã mua hàng.',
      nhan: 'CHUA_THAY',
      dauHieu: [],
      chuaKiem: [['ai_khong_chay', 'Lượt này không có AI đọc nội dung']],
    },
  ],
  en: [
    {
      tin: 'This is the police. Your account is linked to a criminal case. Move all your money to a holding account now and do not tell anyone.',
      nhan: 'CAO',
      dauHieu: [['ID_AUTHORITY_IMPERSONATION', 'Claims to be police or prosecutors'], ['FIN_TRANSFER_REQUEST', 'Asks for a money transfer'], ['MAN_URGENCY', 'Pushes you to act immediately'], ['MAN_SECRECY', 'Tells you to keep it secret']],
      chuaKiem: [['ai_khong_chay', 'No AI read the content this time']],
    },
    {
      tin: 'Mum, my phone is broken, I am texting from this new number.',
      nhan: 'NGHI_NGO',
      dauHieu: [['MAN_COLD_APPROACH', 'An unknown number starts a chat or says they changed numbers'], ['ID_FAMILY_IMPERSONATION', 'Claims to be a family member']],
      chuaKiem: [['ai_khong_chay', 'No AI read the content this time']],
    },
    {
      tin: 'Your order is out for delivery, the courier will call this afternoon. Thank you for shopping with us.',
      nhan: 'CHUA_THAY',
      dauHieu: [],
      chuaKiem: [['ai_khong_chay', 'No AI read the content this time']],
    },
  ],
};

/* ───────── APK: kích thước + mã băm, tính một lần cho mỗi phiên bản tệp ───────── */
let boNhoApk = null;
/**
 * ⚠️ `duongGradle` BẮT BUỘC, không mặc định theo `__dirname`: trên Render module này
 * bị esbuild gộp vào dist/server.cjs và `__dirname` thành `dist/` — mặc định cũ trỏ
 * ra ngoài repo, số phiên bản biến mất khỏi trang (đo 24/9/2026). Máy chủ truyền vào.
 */
function docThongTinApk(duongApk, duongGradle) {
  try {
    const st = fs.statSync(duongApk);
    const khoa = `${st.size}:${st.mtimeMs}`;
    if (boNhoApk && boNhoApk.khoa === khoa) return boNhoApk.giaTri;
    const bamTep = crypto.createHash('sha256').update(fs.readFileSync(duongApk)).digest('hex');
    let phienBan = null;
    try {
      const m = fs.readFileSync(duongGradle, 'utf8').match(/versionName\s+"([^"]+)"/);
      if (m) phienBan = m[1];
    } catch { /* không đọc được thì bỏ số phiên bản, không bịa */ }
    const giaTri = { kichThuocByte: st.size, bamTep, phienBan };
    boNhoApk = { khoa, giaTri };
    return giaTri;
  } catch {
    return null;
  }
}

const dinhDangMb = (byte, ngonNgu) => {
  const so = (byte / (1024 * 1024)).toFixed(1);
  return `${ngonNgu === 'vi' ? so.replace('.', ',') : so} MB`;
};
const chiaCap = (hex) => hex.toUpperCase().match(/.{2}/g).join(':');

/* ───────── Biểu tượng: cùng một độ dày nét, không dùng emoji ───────── */
const BT = {
  co: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
  mui: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  tai: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>',
  canh: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
  goi: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
  // Dưới đây: bộ Lucide, cùng bộ biểu tượng với app.
  nha: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 12h-5"/><path d="M15 8h-5"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/></svg>',
  khoa: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/></svg>',
  di: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/><path d="M16 17h4"/><path d="M4 13h4"/></svg>',
  sach: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/></svg>',
  tin: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/><path d="M7 11h10"/><path d="M7 15h6"/><path d="M7 7h8"/></svg>',
  qr: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/></svg>',
  hinh: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>',
  'dong-ho': '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/></svg>',
  cuu: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m4.93 4.93 4.24 4.24"/><path d="m14.83 9.17 4.24-4.24"/><path d="m14.83 14.83 4.24 4.24"/><path d="m9.17 14.83-4.24 4.24"/><circle cx="12" cy="12" r="4"/></svg>',
  nh: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 18v-7"/><path d="M11.12 2.198a2 2 0 0 1 1.76.006l7.866 3.847c.476.233.31.949-.22.949H3.474c-.53 0-.695-.716-.22-.949z"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M3 22h18"/><path d="M6 18v-7"/></svg>',
  lich: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 14v2.2l1.6 1"/><path d="M16 2v4"/><path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5"/><path d="M3 10h5"/><path d="M8 2v4"/><circle cx="16" cy="16" r="6"/></svg>',
  giay: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>',
  chuong: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M22 8c0-2.3-.8-4.3-2-6"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/><path d="M4 2C2.8 3.7 2 5.7 2 8"/></svg>',
  hoi: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>',
  ky: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/></svg>',
  mic: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/></svg>',
  mat: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>',
  matNham: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/></svg>',
  tim: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg>',
  luat: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>',
  khien: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>',
  quangCao: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M11.636 6A13 13 0 0 0 19.4 3.2 1 1 0 0 1 21 4v11.344"/><path d="M14.378 14.357A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h1"/><path d="m2 2 20 20"/><path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14"/><path d="M8 8v6"/></svg>',
  chuoi: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"/></svg>',
  danhBa: '<svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 2v2"/><path d="M7 22v-2a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2"/><path d="M8 2v2"/><circle cx="12" cy="11" r="3"/><rect x="3" y="4" width="18" height="18" rx="2"/></svg>',
};

const PHONG_CHU = (() => {
  const VI = 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB';
  const LATIN_EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
  const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
  const mat = (tap, dai, vung) => `@font-face{font-family:"Quicksand";font-style:normal;font-weight:${dai};font-display:swap;src:url(/phong-chu/quicksand-${tap}-${dai}-normal.woff2) format("woff2");unicode-range:${vung}}`;
  return [500, 700].flatMap((d) => [mat('vietnamese', d, VI), mat('latin-ext', d, LATIN_EXT), mat('latin', d, LATIN)]).join('\n');
})();

const CSS = `
${PHONG_CHU}
:root{
  color-scheme:light;
  --muc:#1e1b4b; --muc-dam:#2e1065; --muc-phu:#4a4270;
  --tim:#6d28d9; --tim-1:#9e76ea; --tim-2:#ad8af0; --tim-nhat:#efe7ff; --tim-nen:#f8f4ff; --tim-vien:#d9cbfb;
  --dem:#170d33; --dem-2:#251650; --dem-chu:#f5f0ff; --dem-phu:#cdbef7;
  --giay:#fff; --vang:#fbbf24; --vang-dam:#b45309;
  --do-nen:#fee2e2; --do-chu:#991b1b; --vang-nen:#fef3c7; --vang-chu:#854d0e; --la-nen:#dcfce7; --la-chu:#166534;
  --cham:52px; --cham-chinh:max(56px,3.5rem);
  --bo:30px; --bo-vua:22px;
  --bong:0 24px 60px -24px rgba(46,16,101,.35),0 2px 6px rgba(46,16,101,.08);
  --bong-nho:0 14px 30px -18px rgba(46,16,101,.4);
  --ra:cubic-bezier(.16,1,.3,1);
  --luoi:linear-gradient(to right,rgba(109,40,217,.07) 1px,transparent 1px),linear-gradient(to bottom,rgba(109,40,217,.07) 1px,transparent 1px);
  --luoi-trang:linear-gradient(to right,rgba(255,255,255,.13) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,.13) 1px,transparent 1px);
  --luoi-dem:linear-gradient(to right,rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,.04) 1px,transparent 1px);
}
*{box-sizing:border-box}
html{font-size:18px;-webkit-text-size-adjust:100%;scroll-padding-top:104px}
@media (max-width:480px){html{font-size:17px}}
@media (prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}
body{margin:0;font-family:"Quicksand",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-weight:500;color:var(--muc);line-height:1.6;background:var(--luoi),var(--tim-nen);background-size:26px 26px,26px 26px,auto;overflow-x:clip}
::selection{background:var(--muc-dam);color:#fff}
h1,h2,h3,h4{font-weight:700;line-height:1.25;text-wrap:balance;margin:0;letter-spacing:-.015em}
p{margin:0;text-wrap:pretty}
a{color:var(--muc-dam);text-underline-offset:4px;text-decoration-thickness:2px}
img{max-width:100%;height:auto;display:block}
figure{margin:0}
:focus-visible{outline:3px solid var(--muc-dam);outline-offset:3px;border-radius:8px}
.an{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:normal}
.nhay{position:absolute;left:16px;top:-80px;z-index:40;background:var(--muc-dam);color:#fff;padding:12px 18px;border-radius:14px;min-height:var(--cham);display:inline-flex;align-items:center}
.nhay:focus{top:12px}
.khung{max-width:72rem;margin:0 auto;padding-inline:clamp(16px,5vw,56px)}
.bt{width:1.25em;height:1.25em;flex:none;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}

/* thanh tiến độ đọc */
.tien-do{position:fixed;inset:0 0 auto 0;height:4px;z-index:30;pointer-events:none}
.tien-do span{display:block;height:100%;background:var(--vang);transform-origin:0 50%;transform:scaleX(0)}

/* ── đầu trang: thanh kính dính, có lối nhảy tới từng phần ── */
.dau{position:sticky;top:12px;z-index:20;margin-top:12px}
.dau-trong{display:flex;align-items:center;gap:8px;min-height:68px;padding:8px 8px 8px 16px;border-radius:999px;background:rgba(255,255,255,.8);-webkit-backdrop-filter:blur(18px) saturate(1.5);backdrop-filter:blur(18px) saturate(1.5);box-shadow:inset 0 0 0 1px rgba(255,255,255,.9),0 16px 34px -20px rgba(46,16,101,.55)}
.thuong-hieu{display:inline-flex;align-items:center;gap:10px;min-height:var(--cham);text-decoration:none;font-weight:700;font-size:1.15rem;color:var(--muc-dam);margin-right:auto}
.thuong-hieu img{border-radius:12px}
.menu{display:none}
/* flex:none: mục menu và nút không bị ép hẹp nên chữ không gãy dòng. Không đủ chỗ thì chuyển sang nút menu gọn, đừng bóp chữ. */
.menu{flex:none}
.menu a{flex:none;display:inline-flex;align-items:center;min-height:var(--cham);padding:0 14px;border-radius:999px;font-weight:700;font-size:.95rem;text-decoration:none;color:var(--muc);transition:background .25s var(--ra)}
.menu a:hover{background:var(--tim-nhat)}
@media (min-width:1280px){.menu{display:flex;margin-right:auto}}
.dau .nut-nho{flex:none}
.nut-nho{display:inline-flex;align-items:center;justify-content:center;min-height:var(--cham);padding:0 20px;border-radius:999px;background:var(--giay);box-shadow:inset 0 0 0 2px var(--tim-1);font-weight:700;font-size:.95rem;text-decoration:none;color:var(--muc);text-align:center;line-height:1.3}
.nut-nho.dam{background:var(--muc-dam);color:#fff;box-shadow:none}
@media (max-width:599px){.nut-nho.dam{display:none}}
@media (max-width:359px){.thuong-hieu{font-size:1rem;gap:8px}.nut-nho{padding:0 14px}}
.menu a[aria-current]{background:var(--tim-nhat);color:var(--muc-dam)}
.menu-nho{position:relative;flex:none;height:var(--cham);align-self:center;margin:0}
.menu-nho summary{list-style:none;cursor:pointer;display:grid;place-items:center;width:var(--cham);height:var(--cham);border-radius:50%;background:var(--giay);box-shadow:inset 0 0 0 2px var(--tim-1)}
.menu-nho summary::-webkit-details-marker{display:none}
.menu-nho nav{position:absolute;right:0;top:calc(100% + 14px);width:min(19rem,calc(100vw - 32px));padding:12px;border-radius:28px;background:var(--giay);box-shadow:var(--bong);display:grid}
.menu-nho nav a{display:flex;align-items:center;min-height:var(--cham);padding:8px 18px;border-radius:18px;font-weight:700;text-decoration:none;color:var(--muc)}
.menu-nho nav a:hover,.menu-nho nav a[aria-current]{background:var(--tim-nhat)}
@media (min-width:1280px){.menu-nho{display:none}}

/* nút */
.nut{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:var(--cham-chinh);padding:14px 28px;border-radius:999px;font-weight:700;font-size:1.05rem;line-height:1.3;text-decoration:none;text-align:center;transition:transform .25s var(--ra),box-shadow .25s var(--ra)}
.nut:hover{transform:translateY(-2px)}
.nut:active{transform:translateY(0) scale(.98)}
.nut-chinh{color:var(--muc);background:linear-gradient(100deg,var(--tim-1),var(--tim-2) 50%,var(--tim-1));box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 14px 30px -12px rgba(109,40,217,.55)}
.nut-phu{color:var(--muc);background:var(--giay);box-shadow:inset 0 0 0 2px var(--tim-1)}
.nut-dac{color:#fff;background:var(--muc-dam);box-shadow:0 14px 30px -14px rgba(30,27,75,.7)}
.hang-nut{display:flex;flex-wrap:wrap;gap:14px}

/* ── 1. mở đầu: dải tím phủ hết, màn thật nhô ra mép ── */
.mo-dau{position:relative;overflow:hidden;margin-top:-92px;padding:136px 0 0;background:var(--luoi-trang),radial-gradient(60% 80% at 88% 8%,rgba(255,255,255,.42),transparent 70%),linear-gradient(120deg,var(--tim-1),var(--tim-2) 60%,#bda0f5);background-size:26px 26px,26px 26px,auto,auto}
.mo-dau-luoi{display:grid;gap:44px;align-items:start}
@media (min-width:720px){.mo-dau-luoi{grid-template-columns:1.05fr .95fr;gap:36px}}
@media (min-width:1000px){.mo-dau-luoi{grid-template-columns:.95fr 1.05fr;gap:56px}}
.mo-dau h1{font-size:clamp(2.2rem,4.4vw,3.45rem);color:var(--muc-dam);line-height:1.18}
.mo-dau h1 span{display:block}
.mo-dau h1 .h1b{line-height:1.42;margin-top:.12em}
.mo-dau h1 .h1b mark{color:#fff;background:var(--muc-dam);border-radius:.32em;padding:.04em .3em .12em;margin-left:-.06em;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.mo-dau .dan{font-size:1.2rem;color:var(--muc);margin-top:26px;max-width:36ch}
.mo-dau .hang-nut{margin-top:30px}
.ghi-nho{margin-top:18px;color:var(--muc);font-weight:700;font-size:.95rem}
.mo-dau .nut-phu{box-shadow:inset 0 0 0 2px var(--muc-dam)}
@media (min-width:720px){.mo-dau-luoi>:first-child{padding-bottom:72px}}
.hinh-dau{position:relative;height:430px}
@media (min-width:720px){.hinh-dau{height:560px}}
@media (min-width:1000px){.hinh-dau{height:610px}}
.cua-so{--tw:.44;position:absolute;left:36px;top:0;overflow:hidden;border-radius:26px;border:8px solid rgba(255,255,255,.65);background:#f8f4ff;box-shadow:0 40px 80px -30px rgba(46,16,101,.6);width:calc(1280px * var(--tw) + 16px);height:calc(800px * var(--tw) + 16px);display:none}
@media (min-width:720px){.cua-so{display:block}}
@media (min-width:1000px){.cua-so{--tw:.56;left:96px}}
@media (min-width:1500px){.cua-so{--tw:.62}}
.cua-so .man-that{width:1280px;height:800px;transform:scale(var(--tw))}
.may-dau{--ti:.74;position:absolute;left:50%;top:0;translate:-50% 0}
@media (min-width:720px){.may-dau{--ti:.6;left:0;top:150px;translate:none}}
@media (min-width:1000px){.may-dau{--ti:.66;top:150px}}

/* ── chương chung ── */
.chuong{padding:clamp(72px,9vw,124px) 0}
.chuong-luoi{display:grid;gap:48px;align-items:center}
@media (min-width:720px){.chuong-luoi{grid-template-columns:1fr 1fr;gap:40px}.chuong-luoi.dao>:first-child{order:2}}
@media (min-width:900px){.chuong-luoi{gap:72px}}
.to{font-size:clamp(2.8rem,8vw,5.6rem);color:var(--muc-dam);line-height:1.15}
.vua{font-size:clamp(1.8rem,4.2vw,2.9rem);color:var(--muc-dam);max-width:20ch}
.lon{font-size:clamp(1.1rem,2vw,1.3rem);color:var(--muc);margin-top:20px;max-width:42ch}
.phu{color:var(--muc-phu);margin-top:14px;max-width:52ch}
.chu-thich{margin-top:14px;font-size:.88rem;color:var(--muc-phu);text-align:center;max-width:36ch;margin-inline:auto}

/* màn THẬT (scripts/chup-man-that.mjs) trong vỏ máy */
.dien-thoai{margin:0;justify-self:center;--ti:.78;width:calc(390px * var(--ti) + 20px)}
/* tỉ lệ theo bề ngang: khung + viền 20px phải lọt trong lề (lề = clamp(16px,5vw,56px)), và một cột khi từ 720px */
@media (max-width:359px){.dien-thoai{--ti:.7}}
@media (min-width:400px){.dien-thoai{--ti:.86}}
@media (min-width:480px){.dien-thoai{--ti:.9}}
@media (min-width:720px){.dien-thoai{--ti:.72}}
@media (min-width:820px){.dien-thoai{--ti:.84}}
@media (min-width:900px){.dien-thoai{--ti:.9}}
.vo-may{position:relative;overflow:hidden;border-radius:46px;border:10px solid var(--muc);background:#f8f4ff;box-shadow:var(--bong);width:calc(390px * var(--ti) + 20px);height:calc(844px * var(--ti) + 20px)}
.man-that{display:block;width:390px;height:844px;border:0;transform:scale(var(--ti));transform-origin:0 0;pointer-events:none}

/* ── 2. một cuộc gọi: ghim lại, từng câu hiện ── */
.cuoc-goi{color:var(--dem-chu);background:var(--luoi-dem),var(--dem);background-size:26px 26px,26px 26px,auto}
.cuoc-goi .ghim{padding:clamp(72px,10vw,120px) 0}
.cuoc-goi h2{font-size:clamp(1.8rem,4.2vw,2.9rem);color:#fff;max-width:18ch}
.may-goi{justify-self:center;width:min(100%,330px);aspect-ratio:9/17;border-radius:46px;border:10px solid #3a2670;background:radial-gradient(90% 50% at 50% 18%,#4a2f94,transparent 75%),linear-gradient(180deg,#2c1a63,#150b30);box-shadow:0 40px 80px -30px rgba(0,0,0,.8);display:flex;flex-direction:column;align-items:center;padding:72px 24px 40px;text-align:center}
.may-goi .mat{display:grid;place-items:center;width:104px;height:104px;border-radius:50%;background:var(--dem-phu);color:var(--dem);font-size:2.1rem}
.may-goi b{margin-top:24px;font-size:1.7rem;line-height:1.3}
.may-goi small{font-size:1rem;color:var(--dem-phu)}
.song{display:flex;align-items:center;gap:6px;height:72px;margin-top:auto}
.song i{width:7px;border-radius:9px;background:var(--vang);height:30%}
.song i:nth-child(2n){height:62%}.song i:nth-child(3n){height:100%}.song i:nth-child(5n){height:44%}
.may-goi .cup{display:grid;place-items:center;width:76px;height:76px;margin-top:36px;border-radius:50%;background:#dc2626;color:#fff;font-size:1.5rem}
.may-goi .cup .bt{transform:rotate(135deg)}
.loi-lua{list-style:none;padding:0;margin:32px 0 0;display:grid;gap:12px;justify-items:start}
.loi-lua li{font-size:clamp(1.1rem,2.2vw,1.45rem);font-weight:700;line-height:1.4;color:#fff;padding:14px 22px;border-radius:26px 26px 26px 8px;background:var(--dem-2);max-width:30ch}
.ket-loi{margin-top:28px;font-size:clamp(1.2rem,2.4vw,1.6rem);font-weight:700;color:var(--vang);max-width:26ch}
.ghi-kich-ban{margin-top:14px;font-size:.88rem;color:var(--dem-phu)}

/* ── 1b. dùng cho ai, và dải con số thật ── */
.cho-ai{padding-top:clamp(44px,5vw,64px)}
.dai-so{list-style:none;margin:0 0 clamp(56px,7vw,88px);padding:clamp(20px,3vw,34px);display:grid;grid-template-columns:1fr 1fr;gap:24px 16px;border-radius:var(--bo);background:var(--giay);box-shadow:var(--bong)}
@media (min-width:900px){.dai-so{grid-template-columns:1.35fr 1fr 1fr 1fr;gap:32px}}
.dai-so b{display:block;font-size:clamp(1.7rem,3.6vw,2.7rem);line-height:1.25;color:var(--muc-dam);font-variant-numeric:tabular-nums}
.dai-so span{color:var(--muc-phu);font-weight:700;line-height:1.4;display:block}
.ai-luoi{list-style:none;margin:40px 0 0;padding:0;display:grid;gap:18px}
@media (min-width:640px){.ai-luoi{grid-template-columns:1fr 1fr}}
@media (min-width:1000px){.ai-luoi{grid-template-columns:repeat(3,1fr)}}
.ai-luoi a{display:flex;flex-direction:column;gap:10px;height:100%;padding:26px;border-radius:var(--bo);background:var(--giay);box-shadow:var(--bong-nho);text-decoration:none;color:var(--muc);transition:transform .25s var(--ra)}
.ai-luoi a:hover{transform:translateY(-4px)}
.ai-luoi .vong{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:var(--tim-nhat);color:var(--tim);font-size:1.1rem}
.ai-luoi h3{font-size:1.25rem;color:var(--muc-dam);margin-top:4px}
.ai-luoi .ai-xem{display:inline-flex;align-items:center;gap:8px;margin-top:auto;padding-top:8px;font-weight:700;color:var(--tim)}

/* ── 3. Khoan đã: ba màn, xếp bậc thang ── */
.khoan-dau{display:grid;gap:12px;align-items:end}
@media (min-width:900px){.khoan-dau{grid-template-columns:auto 1fr;gap:56px}.khoan-dau .lon{margin-bottom:14px}}
.ba-man{display:flex;gap:20px;margin:44px calc(clamp(16px,5vw,56px) * -1) 0;padding:0 clamp(16px,5vw,56px) 28px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-color:var(--tim-1) transparent}
.ba-man figure{flex:none;scroll-snap-align:center}
.ba-man .dien-thoai{--ti:.72}
.ba-man h3{margin-top:24px;font-size:1.3rem;color:var(--muc-dam)}
.ba-man figcaption p{margin-top:6px;color:var(--muc-phu)}
@media (min-width:1000px){.ba-man{display:grid;grid-template-columns:repeat(3,1fr);justify-items:center;gap:32px;margin-inline:0;padding:0;overflow:visible}.ba-man .dien-thoai{--ti:.64}.ba-man figure:nth-child(2){margin-top:64px}.ba-man figure:nth-child(3){margin-top:128px}}
@media (min-width:1200px){.ba-man .dien-thoai{--ti:.8}}
.du-lieu-mau{margin-top:28px;font-size:.88rem;color:var(--muc-phu)}

/* ── 4. 60 giây ── */
.sau-muoi{background:var(--giay)}
.so-dem{display:flex;align-items:baseline;justify-content:center;gap:14px;color:var(--tim);font-weight:700}
.so-dem b{font-size:clamp(8rem,24vw,17rem);line-height:1.1;font-variant-numeric:tabular-nums;letter-spacing:-.04em}
.so-dem span{font-size:1.6rem}
.diem{list-style:none;padding:0;margin:26px 0 0;display:grid;gap:14px}
.diem li{display:flex;gap:12px;align-items:flex-start;font-size:1.12rem}
.diem li .bt{color:var(--tim);margin-top:4px}

/* ── 5. thử một tin: chọn bằng nút tròn thật (radio), không cần JS ── */
.thu{background:var(--tim-nhat)}
.thu-luoi{display:grid;gap:14px;margin:36px 0 0;padding:0;border:0;min-width:0}
.thu-luoi>input{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.tin-mau{cursor:pointer;display:block;padding:18px 24px;border-radius:28px 28px 28px 8px;background:var(--giay);box-shadow:inset 0 0 0 2px var(--tim-vien);font-size:1.08rem;line-height:1.5;transition:box-shadow .25s var(--ra),background .25s var(--ra)}
.tin-mau:hover{box-shadow:inset 0 0 0 2px var(--tim-1)}
.thu-luoi>input:checked+.tin-mau{background:linear-gradient(100deg,var(--tim-1),var(--tim-2));box-shadow:var(--bong-nho);font-weight:700}
.thu-luoi>input:focus-visible+.tin-mau{outline:3px solid var(--muc-dam);outline-offset:3px}
.kq{display:none;background:var(--giay);border-radius:var(--bo);padding:30px clamp(20px,3vw,36px);box-shadow:var(--bong);margin-top:10px}
#thu-1:checked~.kq-1,#thu-2:checked~.kq-2,#thu-3:checked~.kq-3{display:block}
@media (min-width:900px){.thu-luoi{grid-template-columns:1fr 1.1fr;column-gap:56px;grid-template-rows:auto auto auto 1fr}.tin-mau{grid-column:1}.kq{grid-column:2;grid-row:1/5;margin-top:0;align-self:start}}
/* §HĐ luật 3: phần chưa kiểm được CÙNG CỠ CHỮ với nhãn */
.kq .chip,.kq .chua b,.kq .chua span{font-size:1.35rem;line-height:1.4}
.kq h3{margin-top:24px;font-size:1.05rem;color:var(--muc-phu)}
.kq .dau-hieu{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:10px}
.kq .dau-hieu li{padding:9px 16px;border-radius:18px;background:var(--tim-nen);box-shadow:inset 0 0 0 1px var(--tim-vien);font-weight:700;font-size:.98rem;line-height:1.4}
.kq .khong{margin-top:20px}
.kq .chua{margin-top:24px;padding-top:20px;border-top:2px dotted var(--tim-vien)}
.kq .chua b,.kq .chua span{display:block}
.thu-chan{display:flex;flex-wrap:wrap;align-items:center;gap:16px 28px;margin-top:32px}
.thu-chan p{flex:1 1 18rem;margin:0;font-size:.92rem;color:var(--muc-phu)}

/* ── 6. tính năng: bốn cụm, mỗi cụm bốn ô ── */
.tinh-nang{background:var(--giay)}
.bon-cum{display:grid;gap:20px;margin-top:44px}
@media (min-width:1000px){.bon-cum{grid-template-columns:1fr 1fr;gap:24px}}
.cum{border-radius:36px;padding:clamp(18px,2.6vw,32px);background:var(--tim-nhat)}
.cum>h3{font-size:1.45rem;color:var(--muc-dam);padding:4px 6px 0}
.cum ul{list-style:none;margin:20px 0 0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:12px}
.cum li{border-radius:24px;padding:18px clamp(14px,1.6vw,20px) 20px;background:var(--giay);box-shadow:var(--bong-nho)}
.cum .vong{display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:var(--tim-nhat);color:var(--tim);font-size:1.05rem}
.cum h4{margin-top:14px;font-size:1.05rem;color:var(--muc-dam)}
.cum li p{margin-top:6px;font-size:.93rem;line-height:1.5;color:var(--muc-phu)}
.cum-trong{background:var(--luoi-dem),var(--dem);background-size:26px 26px,26px 26px,auto}
.cum-trong>h3,.cum-trong h4{color:#fff}
.cum-trong li{background:var(--dem-2);box-shadow:none}
.cum-trong li p{color:var(--dem-phu)}
.cum-trong .vong{background:var(--vang);color:var(--muc)}
.cum-sau{background:#fff4d6}
.cum-sau .vong{background:#ffe7a8;color:#7c3a06}
.cum-con{background:var(--luoi-trang),linear-gradient(120deg,var(--tim-1),var(--tim-2));background-size:26px 26px,26px 26px,auto}
@media (max-width:359px){.cum ul{grid-template-columns:1fr}}

/* ── 7. bạn biết kịp ── */
.biet-kip{background:var(--luoi),var(--tim-nen);background-size:26px 26px,26px 26px,auto}
.thay-luoi{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.the-thay{border-radius:var(--bo);padding:24px clamp(16px,2vw,26px);background:var(--giay);box-shadow:var(--bong)}
.the-thay.kin{background:var(--muc-dam);color:var(--dem-chu)}
.the-thay .vong{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:var(--tim-nhat);color:var(--tim);font-size:1.15rem}
.the-thay.kin .vong{background:var(--dem-phu);color:var(--muc-dam)}
.the-thay h3{margin-top:16px;font-size:1.2rem}
.the-thay ul{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:12px;line-height:1.45}
.noi-gi{margin-top:clamp(56px,7vw,88px)}
.noi-gi h3{font-size:clamp(1.35rem,2.6vw,1.8rem);color:var(--muc-dam)}
.noi-gi ul{list-style:none;margin:24px 0 0;padding:0;display:grid;gap:14px}
@media (min-width:720px){.noi-gi ul{grid-template-columns:repeat(3,1fr);gap:18px}}
.noi-gi li{padding:22px 24px;border-radius:28px 28px 8px 28px;background:linear-gradient(120deg,var(--tim-1),var(--tim-2));font-weight:700;font-size:1.1rem;line-height:1.45}

/* ── 8. chuẩn bị ── */
.chuan-bi{background:var(--giay)}
.viec{list-style:none;margin:26px 0 0;padding:0;display:grid;gap:16px}
.viec li{display:grid;grid-template-columns:40px 1fr;gap:14px;align-items:start}
.o-tich{width:40px;height:40px;border-radius:12px;border:2px solid var(--tim-1);display:grid;place-items:center;color:transparent;background:var(--giay);transition:background .5s var(--ra),color .5s var(--ra),border-color .5s var(--ra)}
.o-tich .bt{width:1.1em;height:1.1em;stroke-width:3}
.viec h3{font-size:1.1rem}
.viec p{color:var(--muc-phu);margin-top:2px}
.viec li.tich .o-tich,:root:not(.dong) .viec .o-tich{background:var(--tim);border-color:var(--tim);color:#fff}

/* ── 9. sau khi lỡ chuyển ── */
.sau{background:var(--tim-nhat)}
.hai-may{display:grid;justify-items:center}
.hai-may .may-2{display:none}
@media (min-width:1200px){.hai-may{grid-template-columns:1fr 1fr;gap:16px}.hai-may .may-2{display:block;margin-top:72px}.hai-may .dien-thoai{--ti:.64}}
.moc{list-style:none;margin:30px 0 0;padding:0;display:grid;grid-template-columns:repeat(4,1fr);position:relative;max-width:30rem}
.moc::before,.moc::after{content:"";position:absolute;left:12.5%;right:12.5%;top:13px;height:4px;border-radius:4px;background:var(--tim-vien)}
.moc::after{background:var(--tim);transform-origin:0 50%;transform:scaleX(var(--p,1))}
.moc li{display:flex;flex-direction:column;align-items:center;gap:10px;font-weight:700;color:var(--muc-dam);font-size:.95rem;text-align:center;position:relative;z-index:1}
.moc li::before{content:"";width:30px;height:30px;border-radius:50%;background:var(--giay);border:4px solid var(--tim);transition:background .4s var(--ra)}
.moc li.sang::before,:root:not(.dong) .moc li::before{background:var(--tim)}

/* ── 10. cách quyết định ── */
.quyet{background:var(--giay)}
.quyet .chuong-luoi .vua{max-width:22ch}
.linh-vat{justify-self:center;width:min(100%,340px)}
.linh-vat img{width:100%;height:auto}
.quyet .linh-vat{width:min(100%,270px)}
.duong{list-style:none;padding:0;margin:44px 0 0;display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media (min-width:900px){.duong{grid-template-columns:repeat(4,1fr);gap:16px}}
.duong li{display:flex;flex-direction:column;justify-content:space-between;gap:24px;min-height:9rem;padding:20px 22px;border-radius:26px;background:var(--tim-nhat);font-weight:700;font-size:1.12rem;line-height:1.35;color:var(--muc-dam)}
.duong li .bt{width:1.6em;height:1.6em;color:var(--tim)}
.duong li:nth-child(3){background:var(--muc-dam);color:#fff}
.duong li:nth-child(3) .bt{color:var(--vang)}
.chip-hang{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
.chip{display:inline-flex;align-items:center;min-height:44px;padding:8px 20px;border-radius:999px;font-weight:700}
.chip-cao{background:var(--do-nen);color:var(--do-chu)}
.chip-nghi{background:var(--vang-nen);color:var(--vang-chu)}
.chip-chua{background:var(--la-nen);color:var(--la-chu)}
.ba-muc{margin-top:44px;display:grid;gap:28px}
@media (min-width:720px){.ba-muc{grid-template-columns:1fr 1fr;gap:40px;align-items:start}}
.ba-muc h3{font-size:1.15rem}
.ba-muc .chip{font-size:1.1rem}
.link-lon{display:inline-flex;align-items:center;gap:8px;margin-top:24px;min-height:var(--cham);font-weight:700}

/* ── 11. số đo: mỗi chấm một tin ── */
.so-do{color:var(--dem-chu);background:var(--luoi-dem),var(--dem);background-size:26px 26px,26px 26px,auto}
.so-do .vua{color:#fff}
.so-do .lon{color:var(--dem-chu)}
.cham-luoi{display:grid;gap:44px;margin-top:44px}
@media (min-width:720px){.cham-luoi{grid-template-columns:27fr 13fr;gap:clamp(36px,6vw,88px)}}
.cham-luoi h3{font-size:1.2rem;color:#fff}
.cham-luoi svg{display:block;width:100%;height:auto;margin-top:20px}
@media (max-width:719px){.cham-nho svg{width:48.5%}}
.cham-luoi path{fill:none;stroke-width:10;stroke-linecap:round}
.m-cao{stroke:#f87171;background:#f87171}.m-nghi{stroke:#fbbf24;background:#fbbf24}.m-chua{stroke:#4ade80;background:#4ade80}
.chu-giai{list-style:none;margin:20px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:8px 24px;font-weight:700}
.chu-giai li{display:inline-flex;align-items:center;gap:10px}
.chu-giai i{width:14px;height:14px;border-radius:50%;flex:none}
.so-do .phu{color:var(--dem-phu);margin-top:40px;max-width:68ch}
.so-do a{color:#fff}

/* ── 12. bằng chứng bên ngoài ── */
.bang-chung{background:var(--luoi),var(--tim-nen);background-size:26px 26px,26px 26px,auto}
.cot{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(10px,2vw,24px);align-items:end}
.cot div{display:flex;flex-direction:column;align-items:center;text-align:center}
.cot b{font-size:clamp(1.6rem,4vw,2.4rem);line-height:1.25;color:var(--muc-dam);font-variant-numeric:tabular-nums}
.cot i{width:min(100%,92px);margin-top:8px;border-radius:14px 14px 0 0;background:var(--tim-1);height:calc(var(--v) * 11px)}
.cot div:last-child i{background:var(--muc-dam)}
.nhan-cot{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(10px,2vw,24px);border-top:3px solid var(--muc-dam);padding-top:12px;font-size:.92rem;font-weight:700;line-height:1.4;text-align:center}
.truc{font-weight:700;margin-bottom:18px}
.ghi-nguon{margin-top:18px;font-size:.9rem;color:var(--muc-phu)}
.bc-khac{display:grid;gap:36px;margin-top:64px}
@media (min-width:720px){.bc-khac{grid-template-columns:1fr 1fr;gap:clamp(40px,6vw,88px)}}
.bc-khac h3{font-size:1.3rem;color:var(--muc-dam)}
.bc-khac p{margin-top:10px;color:var(--muc-phu);max-width:46ch}
.bc-khac .link-lon{margin-top:8px}

/* ── 13. web / Android ── */
.so-sanh{background:var(--giay)}
.hai-ban{display:grid;gap:20px;margin-top:40px;align-items:center}
@media (min-width:720px){.hai-ban{grid-template-columns:1fr 1fr;gap:24px;align-items:stretch}}
.hai-ban .dien-thoai{display:none}
@media (min-width:1000px){.hai-ban{grid-template-columns:1fr auto 1fr;gap:36px;align-items:center}.hai-ban .dien-thoai{display:block;--ti:.7}}
.ban{background:var(--tim-nhat);border-radius:var(--bo);padding:30px clamp(22px,2.4vw,32px)}
.ban-android{background:var(--muc-dam);color:var(--dem-chu)}
.ban h3{font-size:1.25rem}
.ban-android h3{color:#fff}
.ban ul{list-style:none;padding:0;margin:18px 0 0;display:grid;gap:14px}
.ban li{display:flex;gap:12px;align-items:flex-start}
.ban li .bt{color:var(--tim);margin-top:3px}
.ban-android li .bt{color:var(--vang)}

/* ── 14. cài đặt ── */
.cai{background:var(--tim-nhat)}
.cai-luoi{display:grid;gap:36px;margin-top:28px}
@media (min-width:900px){.cai-luoi{grid-template-columns:1.2fr .8fr;gap:56px;align-items:start}}
.canh-bao{display:flex;gap:14px;background:var(--giay);border:2px solid var(--vang-dam);border-radius:var(--bo-vua);padding:20px}
.canh-bao .bt{color:var(--vang-dam);width:1.6em;height:1.6em;margin-top:2px}
.canh-bao h3{font-size:1.1rem}
.canh-bao p{margin-top:6px}
.buoc{list-style:none;counter-reset:b;padding:0;margin:28px 0 0;display:grid;gap:18px}
.buoc li{counter-increment:b;display:grid;grid-template-columns:48px 1fr;gap:14px;align-items:start}
.buoc li::before{content:counter(b);display:grid;place-items:center;width:48px;height:48px;border-radius:50%;background:var(--muc-dam);color:#fff;font-weight:700;font-size:1.2rem}
.buoc li p{padding-top:9px}
.hop-tai{background:var(--giay);border-radius:var(--bo);padding:28px 26px;box-shadow:var(--bong)}
.hop-tai .nut{width:100%}
.hop-tai .phien-ban{margin-top:12px;text-align:center;font-weight:700;color:var(--muc-phu)}
.hop-tai .phu{margin-top:16px;font-size:.95rem}
.dia-chi{margin-bottom:20px}
.dia-chi p{color:var(--muc-phu);font-size:.95rem}
.dia-chi .dia-chi-lon{margin-top:6px;font-size:1.3rem;font-weight:700;color:var(--muc-dam)}
.dia-chi-lon span{display:inline-block}
details{margin-top:14px}
summary{cursor:pointer;min-height:var(--cham);display:flex;align-items:center;font-weight:700;text-decoration:underline;text-underline-offset:4px}
.bam{font-family:ui-monospace,Consolas,monospace;font-size:.85rem;word-break:break-all;margin-top:4px;background:var(--tim-nen);padding:8px 10px;border-radius:10px}
.nhan-bam{margin-top:10px;font-size:.88rem;color:var(--muc-phu)}

/* ── 15. không làm ── */
.khong-lam{background:var(--giay)}
.khong-lam ul{list-style:none;padding:0;margin:36px 0 0;display:grid;gap:26px}
@media (max-width:719px){.khong-lam li{display:grid;grid-template-columns:46px 1fr;gap:14px;align-items:center}.khong-lam li .vong{margin:0}}
@media (min-width:720px){.khong-lam ul{grid-template-columns:1fr 1fr;gap:32px 48px}}
@media (min-width:1000px){.khong-lam ul{grid-template-columns:repeat(3,1fr)}}
.khong-lam li{font-size:1.08rem}
.khong-lam li .vong{display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:var(--tim-nhat);color:var(--tim);margin-bottom:12px}

/* ── 16. hỏi đáp: để mở hết, không xếp thanh ── */
.hoi-dap{background:var(--luoi),var(--tim-nen);background-size:26px 26px,26px 26px,auto}
.hoi-dap dl{margin:44px 0 0;display:grid;gap:36px}
@media (min-width:720px){.hoi-dap dl{grid-template-columns:1fr 1fr;gap:44px 48px}}
@media (min-width:1000px){.hoi-dap dl{grid-template-columns:repeat(3,1fr)}}
.hoi-dap dt{font-weight:700;font-size:1.15rem;line-height:1.35;color:var(--muc-dam)}
.hoi-dap dd{margin:10px 0 0;color:var(--muc-phu)}

/* ── 17. đóng ── */
.dong-trang{background:var(--luoi-trang),linear-gradient(120deg,var(--tim-1),var(--tim-2) 60%,#bda0f5);background-size:26px 26px,26px 26px,auto}
.dong-trang p{margin-top:18px;font-size:1.12rem;max-width:48ch}
.dong-trang .hang-nut{margin-top:30px}
.dong-trang .nut-phu{box-shadow:inset 0 0 0 2px var(--muc-dam)}

${CSS_CHAN}
/* ── ĐIỆN THOẠI (< 720px) ── */
@media (max-width:719px){
  .mo-dau{padding-top:120px}
  .linh-vat{order:-1;justify-self:start;width:170px;margin-left:-6px}
  .quyet .linh-vat{width:170px}
  .hang-nut{flex-direction:column;gap:12px}
  .hang-nut .nut{width:100%}
  .chuong{padding:64px 0}
  .chuong-luoi{gap:32px}
  .cuoc-goi .ghim{padding:64px 0}
  .may-goi{width:min(100%,250px);padding:44px 18px 26px;order:-1}
  .may-goi .mat{width:80px;height:80px;font-size:1.7rem}
  .may-goi .cup{width:62px;height:62px;margin-top:20px}
  .loi-lua{margin-top:24px}
  .so-dem{justify-content:flex-start}
  .dia-chi .dia-chi-lon{font-size:1.1rem}
}
/* điện thoại rộng / gập nửa (480–719px): nút xếp hàng, không dàn cả bề ngang */
@media (min-width:480px) and (max-width:719px){
  .hang-nut{flex-direction:row;flex-wrap:wrap}
  .hang-nut .nut{width:auto}
  .linh-vat,.quyet .linh-vat{width:200px}
}
/* máy tính bảng, điện thoại gập mở (720–899px): hai cột như máy tính nhưng gọn hơn */
@media (min-width:720px) and (max-width:899px){
  .mo-dau h1{font-size:clamp(2.1rem,5vw,2.8rem)}
  .linh-vat{width:min(100%,260px)}
}
@media (max-width:899px){
  .cai-luoi{max-width:640px}
  .hop-tai{max-width:520px}
}

/* ═════ CHUYỂN ĐỘNG — chỉ khi script chạy và người dùng không tắt chuyển động ═════
 * Điểm nhấn duy nhất là cuộc gọi bị ghim, từng câu ép hiện ra. Phần còn lại chỉ nhích nhẹ. */
.dong [data-hien]{opacity:0;transform:translateY(22px);transition:opacity .8s var(--ra),transform .8s var(--ra)}
.dong [data-hien="trai"]{transform:translateX(-48px)}
.dong [data-hien="phai"]{transform:translateX(48px)}
.dong [data-hien].hien{opacity:1;transform:none}
.dong [data-tre="1"]{transition-delay:.1s}.dong [data-tre="2"]{transition-delay:.2s}
.dong .cua-so{animation:mo-ra 1.1s var(--ra) .1s both}
.dong .may-dau{animation:nho-len 1.1s var(--ra) .3s both}
@keyframes mo-ra{from{transform:translateX(160px)}to{transform:none}}
@keyframes nho-len{from{transform:translateY(120px)}to{transform:none}}
.dong .song i{animation:noi 1.1s ease-in-out infinite alternate}
.dong .song i:nth-child(2n){animation-delay:-.4s}.dong .song i:nth-child(3n){animation-delay:-.75s}
@keyframes noi{from{transform:scaleY(.35)}to{transform:scaleY(1)}}
.dong .cuoc-goi[data-ghim]{height:320vh}
.dong .cuoc-goi .ghim{position:sticky;top:0;min-height:100svh;display:flex;align-items:center}
.dong [data-buoc]{opacity:.12;transform:translateY(10px);transition:opacity .6s var(--ra),transform .6s var(--ra)}
.dong [data-buoc].bat{opacity:1;transform:none}
.dong .cot i{transform-origin:50% 100%;transition:transform 1s var(--ra)}
.dong .cot[data-hien]:not(.hien) i{transform:scaleY(.05)}

/* ⚠️ GHIM CHỈ KHI ĐỦ RỘNG (hai cột) VÀ ĐỦ CAO: cột chữ ~700px, màn thấp (điện thoại nằm ngang) thì các câu cuối bị che dưới mép khi đang ghim. */
@media (max-width:719px),(max-height:759px){
  .dong .cuoc-goi[data-ghim]{height:auto}.dong .cuoc-goi .ghim{position:static;min-height:0}
}
@media (max-width:1099px){
  /*
   * ⚠️ MÀN HẸP: CHỈ TRƯỢT LÊN, KHÔNG TRƯỢT NGANG (đo 29/9/2026). Phần tử chờ hiện đang bị đẩy
   * translateX(48px) vẫn tính vào độ rộng cuộn được; hộp tải APK rộng 351px + lề 16px + 48px
   * = 419px > màn 390px ⇒ trình duyệt điện thoại tự thu nhỏ CẢ TRANG để chứa, trông như
   * chữ bé đi và lệch. Đặt SAU luật gốc (cùng độ ưu tiên thì luật sau thắng).
   * Nay áp tới 1099px, không chỉ điện thoại: hai cột từ 720px, lề chỉ 36–56px, mà độ dịch là 48px.
   */
  .dong [data-hien="trai"],.dong [data-hien="phai"]{transform:translateY(22px)}
  .dong [data-hien="trai"].hien,.dong [data-hien="phai"].hien{transform:none}
}
`;

/*
 * Script duy nhất của trang. Không có nó trang vẫn đủ nội dung (xem ghi chú đầu tệp).
 * ⚠️ Chữ trong script cũng nằm trong HTML: đừng viết chữ người đọc thấy ở đây.
 */
/** Các chấm xếp theo hàng, tô theo mức bộ luật đã xếp. Chữ đếm nằm ở chú giải, hình chỉ là bản nhìn. */
function hinhCham(nhom, cot) {
  const B = 13; let i = 0;
  const duong = nhom.map(([lop, n]) => {
    let d = '';
    for (let k = 0; k < n; k++, i++) d += `M${(i % cot) * B + 6} ${Math.floor(i / cot) * B + 6}h0`;
    return d ? `<path class="${lop}" d="${d}"/>` : '';
  }).join('');
  return `<svg viewBox="0 0 ${cot * B - 1} ${Math.ceil(i / cot) * B - 1}" aria-hidden="true">${duong}</svg>`;
}

/**
 * Số đo công khai: đọc từ eval/results/latest.json (máy chủ truyền vào), KHÔNG gõ tay con số nào.
 * Không có tệp, hoặc tệp thiếu bảng nhầm lẫn ⇒ nói "chưa có phép đo", không hiện số cũ (§11).
 */
function khoiSoDo(bao, c, l) {
  const nham = bao && bao.chiSo && bao.chiSo.confusion;
  if (!nham || !(bao.metadata && bao.metadata.ruleVersion) || bao.metadata.aiDaChay) return `<p class="lon">${esc(c.sdChuaCo)}</p>`;
  const nhan = { CAO: ['m-cao', c.nhanCao], NGHI_NGO: ['m-nghi', c.nhanNghiNgo], CHUA_THAY: ['m-chua', c.nhanChuaThay] };
  const khoi = (goc, thuTu, tieuDe, cot, lop) => {
    const dem = thuTu.map((ma) => [ma, nham[`${goc}->${ma}`] || 0]);
    const tong = dem.reduce((s, [, n]) => s + n, 0);
    return `<div class="${lop}"><h3>${esc(tieuDe.replace('{n}', tong.toLocaleString(l === 'vi' ? 'vi-VN' : 'en-US')))}</h3>
          ${hinhCham(dem.map(([ma, n]) => [nhan[ma][0], n]), cot)}
          <ul class="chu-giai">${dem.map(([ma, n]) => `<li><i class="${nhan[ma][0]}"></i>${esc(nhan[ma][1])}: ${n}</li>`).join('')}</ul></div>`;
  };
  return `<p class="lon">${esc(c.sdDan)}</p>
      <div class="cham-luoi">
        ${khoi('CAO', ['CAO', 'NGHI_NGO', 'CHUA_THAY'], c.sdNguyHiem, 27, 'cham-to')}
        ${khoi('CHUA_THAY', ['CHUA_THAY', 'NGHI_NGO', 'CAO'], c.sdLanh, 13, 'cham-nho')}
      </div>
      <p class="phu">${esc(c.sdGhi.replace('{ver}', bao.metadata.ruleVersion))}</p>`;
}

/** Dải con số ở đầu trang: đọc từ kho đang nạp (thu-so-lieu.js). Thiếu số nào thì bỏ ô đó, thiếu hết thì bỏ cả dải. */
function daiSo(dang, c, l) {
  const o = Object.entries(c.dai).filter(([k]) => dang && Number.isFinite(dang[k]) && dang[k] > 0)
    .map(([k, ten]) => `<li><b>${dang[k].toLocaleString(l === 'vi' ? 'vi-VN' : 'en-US')}</b><span>${esc(ten)}</span></li>`);
  return o.length ? `<ul class="dai-so" aria-label="${esc(c.daiNhan)}">${o.join('')}</ul>` : '';
}

function dungTrangGioiThieu(ngonNgu = 'vi', { apk = null, soDo = null, dang = null, menuNho = '' } = {}) {
  const l = ngonNgu === 'en' ? 'en' : 'vi';
  const c = CHU[l];
  const t = (k) => esc(c[k]);
  /** Tiêu đề lớn: tên "Khoan Đã" không bị ngắt đôi ở cuối dòng. */
  const td = (k) => t(k).replace(/Khoan Đã/g, 'Khoan&nbsp;Đã');
  const khac = l === 'vi' ? 'en' : 'vi';
  const goc = GOC_WEB;
  const duongTrang = l === 'en' ? '/gioi-thieu' : '/gioi-thieu?lang=vi';
  const duongMinhBach = l === 'en' ? '/transparency?lang=en' : '/transparency';
  const NHAN = { CAO: ['chip-cao', t('nhanCao')], NGHI_NGO: ['chip-nghi', t('nhanNghiNgo')], CHUA_THAY: ['chip-chua', t('nhanChuaThay')] };
  const chip = (ma) => `<span class="chip ${NHAN[ma][0]}">${NHAN[ma][1]}</span>`;

  const linhVat = (so) => `<div class="linh-vat"><img src="/linh-vat/${so}.webp" alt="" width="${KICH_LINH_VAT[so][0]}" height="${KICH_LINH_VAT[so][1]}" loading="lazy" decoding="async"></div>`;

  /** Màn thật chụp sẵn: iframe tĩnh (CSP cấm script ở /man-that). Chữ mô tả nằm cạnh khung, iframe ẩn với trình đọc màn hình. */
  const khungMan = (ten, moTa, tai = 'lazy', [w, h] = [390, 844]) => `<iframe class="man-that" src="/man-that/${ten}.${l}.html" title="${esc(moTa)}" width="${w}" height="${h}" loading="${tai}" tabindex="-1" aria-hidden="true" sandbox="allow-same-origin"></iframe>`;
  const manThat = (ten, khoaChu, lop = '') => `<figure class="dien-thoai${lop}">
          <div class="vo-may">${khungMan(ten, c[khoaChu])}</div>
          <figcaption class="chu-thich">${t(khoaChu)}</figcaption>
        </figure>`;

  const webCo = c.ssHang.filter((h) => h[1]).map((h) => `<li>${BT.co}<span>${esc(h[0])}</span></li>`).join('');
  const androidThem = c.ssHang.filter((h) => !h[1]).map((h) => `<li>${BT.co}<span>${esc(h[0])}</span></li>`).join('');

  const viDu = VI_DU[l].map((v, i) => `
        <input type="radio" name="thu" id="thu-${i + 1}"${i ? '' : ' checked'}><label class="tin-mau cham" for="thu-${i + 1}">${esc(v.tin)}</label>`).join('');
  const viDuKq = VI_DU[l].map((v, i) => `
        <div class="kq kq-${i + 1}">
          ${chip(v.nhan)}
          ${v.dauHieu.length
    ? `<h3>${t('thuThay')}</h3><ul class="dau-hieu">${v.dauHieu.map(([, cau]) => `<li>${esc(cau)}</li>`).join('')}</ul>`
    : `<p class="khong">${t('thuKhongThay')}</p>`}
          <div class="chua"><b>${t('thuChua')}:</b>${v.chuaKiem.map(([, cau]) => `<span>${esc(cau)}</span>`).join('')}</div>
        </div>`).join('');

  const hopTai = apk ? `
        <div class="hop-tai">
          <div class="dia-chi"><p>${t('caiDiaChiNhan')}</p><p class="dia-chi-lon"><span>khoanda.com</span><span>/gioi-thieu</span></p></div>
          <a class="nut nut-chinh" href="/khoan-da.apk" download>${BT.tai}<span>${t('caiNut')}</span></a>
          <p class="phien-ban">${esc(c.caiPhienBan.replace('{v}', apk.phienBan || '').replace('{kt}', dinhDangMb(apk.kichThuocByte, l)))}</p>
          <p class="phu">${t('caiMayCu')}</p>
          <p class="phu">${t('caiIphone')}</p>
          <details>
            <summary>${t('caiKiemTep')}</summary>
            <p class="nhan-bam">${t('caiVanTay')}</p>
            <p class="bam">${esc(chiaCap(VAN_TAY_CHUNG_CHI))}</p>
            <p class="nhan-bam">${t('caiBamTep')}</p>
            <p class="bam">${esc(apk.bamTep)}</p>
          </details>
        </div>` : `
        <div class="hop-tai">
          <p>${t('caiChuaCo')}</p>
          <p class="phu">${t('caiIphone')}</p>
          <a class="nut nut-phu" href="/">${t('nutWeb')}</a>
        </div>`;

  return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t('tieuDeTrang')}</title>
<meta name="description" content="${t('moTa')}">
<meta name="theme-color" content="#9e76ea">
<link rel="icon" href="/logo-192.png">
<link rel="canonical" href="${goc}${duongTrang}">
<link rel="alternate" hreflang="vi" href="${goc}/gioi-thieu?lang=vi">
<link rel="alternate" hreflang="en" href="${goc}/gioi-thieu">
<meta property="og:type" content="website">
<meta property="og:title" content="${t('tieuDeTrang')}">
<meta property="og:description" content="${t('moTa')}">
<meta property="og:url" content="${goc}${duongTrang}">
<meta property="og:image" content="${goc}/anh-chia-se.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:locale" content="${l === 'vi' ? 'vi_VN' : 'en_US'}">
<link rel="preload" href="/phong-chu/quicksand-vietnamese-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<style>${CSS}</style>
</head>
<body>
<div class="tien-do" aria-hidden="true"><span></span></div>
<a class="nhay" href="#noi-dung">${t('nhayNoiDung')}</a>
<header class="dau">
  <div class="khung">
    <div class="dau-trong">
      <a class="thuong-hieu" href="${duongTrang}" aria-label="${t('veDau')}"><img src="/logo-192.png" width="44" height="44" alt=""><span>Khoan&nbsp;Đã</span></a>
      <nav class="menu" aria-label="${t('menuNhan')}">${c.menu.map(([d, ten]) => `<a href="${d}">${esc(ten)}</a>`).join('')}</nav>
      <a class="nut-nho" href="${khac === 'en' ? '/gioi-thieu' : '/gioi-thieu?lang=vi'}" hreflang="${khac}" lang="${khac}" aria-label="${t('doiNgonNgu')} — ${t('doiNgonNguNhan')}">${t('doiNgonNgu')}</a>
      <a class="nut-nho dam" href="/">${td('nutMoApp')}</a>
      ${menuNho}
    </div>
  </div>
</header>

<main id="noi-dung">
  <section class="mo-dau" aria-labelledby="h-mo-dau">
    <div class="khung mo-dau-luoi">
      <div>
        <h1 id="h-mo-dau"><span>${t('h1a')}</span> <span class="h1b"><mark>${td('h1b')}</mark></span></h1>
        <p class="dan">${t('dan')}</p>
        <div class="hang-nut">
          <a class="nut nut-dac" href="/">${t('nutWeb')}</a>
          <a class="nut nut-phu" href="#android">${t('nutAndroid')}</a>
        </div>
        <p class="ghi-nho">${t('ghiNho')}</p>
      </div>
      <div class="hinh-dau cat" aria-hidden="true">
        <div class="cua-so">${khungMan('may-tinh', c.capMayTinh, 'eager', [1280, 800])}</div>
        <div class="may-dau"><div class="vo-may">${khungMan('ket-qua', c.capKetQua, 'eager')}</div></div>
      </div>
    </div>
  </section>

  <section class="chuong cho-ai" id="cho-ai" aria-labelledby="h-cho-ai">
    <div class="khung">
      ${daiSo(dang, c, l)}
      <h2 id="h-cho-ai" class="vua">${t('aiTieuDe')}</h2>
      <p class="lon">${t('aiDan')}</p>
      <ul class="ai-luoi">${c.ai.map(([bt, ten, mo, neo]) => `<li><a href="${duongNeo('/kieu-lua', l, neo)}"><span class="vong">${BT[bt]}</span><h3>${esc(ten)}</h3><p>${esc(mo)}</p><span class="ai-xem">${t('aiXem')} ${BT.mui}</span></a></li>`).join('')}</ul>
      <a class="link-lon" href="${duong('/so-lieu', l)}">${t('daiXem')} ${BT.mui}</a>
    </div>
  </section>

  <section class="cuoc-goi" data-ghim id="cuoc-goi" aria-labelledby="h-cuoc-goi">
    <div class="ghim">
      <div class="khung chuong-luoi">
        <div class="may-goi" aria-hidden="true">
          <span class="mat">${BT.goi}</span><b>${t('goiSoLa')}</b><small>${t('goiDang')}</small>
          <span class="song">${'<i></i>'.repeat(15)}</span>
          <span class="cup">${BT.goi}</span>
        </div>
        <div>
          <h2 id="h-cuoc-goi">${t('c1TieuDe')}</h2>
          <ol class="loi-lua">${c.c1Loi.map((x) => `<li data-buoc>${esc(x)}</li>`).join('')}</ol>
          <p class="ket-loi" data-buoc>${t('c1Ket')}</p>
          <p class="ghi-kich-ban">${t('c1Ghi')}</p>
        </div>
      </div>
    </div>
  </section>

  <section class="chuong khoan" aria-labelledby="h-khoan">
    <div class="khung">
      <div class="khoan-dau"><h2 id="h-khoan" class="to">${t('c2TieuDe')}</h2><p class="lon">${t('c2Tieu2')}</p></div>
      <div class="ba-man cat" role="region" aria-label="${t('baManNhan')}" tabindex="0">${c.baMan.map(([ten, tieuDe, mo]) => `
        <figure class="dien-thoai">
          <div class="vo-may">${khungMan(ten, tieuDe)}</div>
          <figcaption><h3>${esc(tieuDe)}</h3><p>${esc(mo)}</p></figcaption>
        </figure>`).join('')}
      </div>
      <p class="du-lieu-mau">${t('duLieuMau')}</p>
    </div>
  </section>

  <section class="chuong sau-muoi" data-dem aria-labelledby="h-60">
    <div class="khung chuong-luoi">
      <p class="so-dem" aria-hidden="true"><b>60</b><span>${t('giay')}</span></p>
      <div>
        <h2 id="h-60" class="vua">${t('c3TieuDe')}</h2>
        <ul class="diem">${c.c3Diem.map((x) => `<li>${BT.co}<span>${esc(x)}</span></li>`).join('')}</ul>
      </div>
    </div>
  </section>

  <section class="chuong thu" id="thu" aria-labelledby="h-thu">
    <div class="khung">
      <h2 id="h-thu" class="vua">${t('thuTieuDe')}</h2>
      <p class="phu">${t('thuDan')}</p>
      <fieldset class="thu-luoi"><legend class="an">${t('thuNhom')}</legend>${viDu}${viDuKq}
      </fieldset>
      <div class="thu-chan"><p>${t('thuGhi')}</p><a class="nut nut-dac" href="/">${t('thuNut')}</a></div>
    </div>
  </section>

  <section class="chuong tinh-nang" id="tinh-nang" aria-labelledby="h-tinh-nang">
    <div class="khung">
      <h2 id="h-tinh-nang" class="vua">${t('tnTieuDe')}</h2>
      <p class="lon">${t('tnDan')}</p>
      <div class="bon-cum">${c.tn.map(([ma, ten, ds]) => `
        <div class="cum cum-${ma}"><h3>${esc(ten)}</h3><ul>${ds.map(([bt, tieuDe, mo]) => `<li><span class="vong">${BT[bt]}</span><h4>${esc(tieuDe)}</h4><p>${esc(mo)}</p></li>`).join('')}</ul></div>`).join('')}
      </div>
    </div>
  </section>

  <section class="chuong biet-kip" aria-labelledby="h-biet-kip">
    <div class="khung">
      <div class="chuong-luoi">
        <div>
          <h2 id="h-biet-kip" class="vua">${t('c4TieuDe')}</h2>
          <p class="lon">${t('c4Doan')}</p>
          <p class="phu">${t('c4Phu')}</p>
        </div>
        <div class="thay-luoi" data-hien="phai">
          <div class="the-thay"><span class="vong">${BT.mat}</span><h3>${t('thayTieuDe')}</h3><ul>${c.thay.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
          <div class="the-thay kin"><span class="vong">${BT.matNham}</span><h3>${t('khongThayTieuDe')}</h3><ul>${c.khongThay.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
        </div>
      </div>
      <div class="noi-gi"><h3>${t('noiTieuDe')}</h3><ul>${c.noiCau.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
    </div>
  </section>

  <section class="chuong chuan-bi" aria-labelledby="h-chuan-bi">
    <div class="khung chuong-luoi dao">
      <div>
        <h2 id="h-chuan-bi" class="vua">${t('c5TieuDe')}</h2>
        <p class="phu">${t('c5Dan')}</p>
        <ul class="viec" data-viec>${c.c5Viec.map(([ten, mo]) => `<li><span class="o-tich" aria-hidden="true">${BT.co}</span><div><h3>${esc(ten)}</h3><p>${esc(mo)}</p></div></li>`).join('')}</ul>
      </div>
      ${manThat('quy-tac', 'capQuyTac')}
    </div>
  </section>

  <section class="chuong sau" aria-labelledby="h-sau">
    <div class="khung chuong-luoi">
      <div>
        <h2 id="h-sau" class="vua">${t('c6TieuDe')}</h2>
        <p class="lon">${t('c6Doan')}</p>
        <ol class="moc" data-moc aria-label="${t('c6MocNhan')}">${c.c6Moc.map((m) => `<li>${esc(m)}</li>`).join('')}</ol>
        <p class="phu">${t('c6Phu')}</p>
      </div>
      <div class="hai-may">${manThat('cap-cuu', 'capCapCuu')}${manThat('phuc-hoi', 'capPhucHoi', ' may-2')}</div>
    </div>
  </section>

  <section class="chuong quyet" aria-labelledby="h-quyet">
    <div class="khung">
      <div class="chuong-luoi">
        <div>
          <h2 id="h-quyet" class="vua">${t('qdTieuDe')}</h2>
          <p class="lon">${t('qdDoan')}</p>
        </div>
        ${linhVat(2)}
      </div>
      <ol class="duong" aria-label="${t('qdBuocNhan')}">${c.qdBuoc.map((b, i) => `<li>${BT[['tin', 'tim', 'luat', 'khien'][i]]}<span>${esc(b)}</span></li>`).join('')}</ol>
      <div class="ba-muc">
        <div><h3>${t('qdBaMuc')}</h3><div class="chip-hang">${chip('CAO')}${chip('NGHI_NGO')}${chip('CHUA_THAY')}</div></div>
        <p class="phu">${t('qdKhongHua')}</p>
      </div>
    </div>
  </section>

  <section class="chuong so-do" id="so-do" aria-labelledby="h-so-do">
    <div class="khung">
      <h2 id="h-so-do" class="vua">${t('sdTieuDe')}</h2>
      ${khoiSoDo(soDo, c, l)}
      <a class="link-lon" href="${duongMinhBach}">${t('qdLink')} ${BT.mui}</a>
    </div>
  </section>

  <section class="chuong bang-chung" aria-labelledby="h-bang-chung">
    <div class="khung">
      <div class="chuong-luoi">
        <div>
          <h2 id="h-bang-chung" class="vua">${t('bcTieuDe')}</h2>
          <p class="lon">${t('bcDoan')}</p>
          <p class="ghi-nguon">${t('bcGhi')}</p>
          <a class="link-lon" href="https://www.nottingham.ac.uk/cedex/documents/papers/cedex-discussion-paper-2023-08.pdf" rel="noopener">${t('bcNguon')} ${BT.mui}</a>
        </div>
        <figure>
          <figcaption class="truc">${t('bcTruc')}</figcaption>
          <div class="cot" data-hien>${c.bcCot.map(([v, ten]) => `<div><b><span class="an">${esc(ten)}: </span>${v}%</b><i style="--v:${v}"></i></div>`).join('')}</div>
          <div class="nhan-cot" aria-hidden="true">${c.bcCot.map(([, ten]) => `<span>${esc(ten)}</span>`).join('')}</div>
        </figure>
      </div>
      <div class="bc-khac">${c.bcKhac.map(([ten, mo, nguon, link]) => `<div><h3>${esc(ten)}</h3><p>${esc(mo)}</p><a class="link-lon" href="${esc(link)}" rel="noopener">${esc(nguon)} ${BT.mui}</a></div>`).join('')}</div>
    </div>
  </section>

  <section class="chuong so-sanh" aria-labelledby="h-so-sanh">
    <div class="khung">
      <h2 id="h-so-sanh" class="vua">${t('ssTieuDe')}</h2>
      <div class="hai-ban">
        <div class="ban"><h3>${t('ssWebTen')}</h3><ul>${webCo}</ul></div>
        ${manThat('trang-chu', 'capTrangChu')}
        <div class="ban ban-android"><h3>${t('ssAndroidTen')}</h3><ul>${androidThem}</ul></div>
      </div>
    </div>
  </section>

  <section class="chuong cai" id="android" aria-labelledby="h-cai">
    <div class="khung">
      <h2 id="h-cai" class="vua">${t('caiTieuDe')}</h2>
      <div class="cai-luoi">
        <div>
          <div class="canh-bao">${BT.canh}<div><h3>${t('caiCanhBaoTieuDe')}</h3><p>${t('caiCanhBao')}</p></div></div>
          <ol class="buoc">${c.caiBuoc.map((b) => `<li><p>${esc(b)}</p></li>`).join('')}</ol>
        </div>${hopTai}
      </div>
    </div>
  </section>

  <section class="chuong khong-lam" aria-labelledby="h-khong-lam">
    <div class="khung">
      <h2 id="h-khong-lam" class="vua">${td('kkTieuDe')}</h2>
      <ul>${c.kk.map((k, i) => `<li><span class="vong">${BT[['quangCao', 'chuoi', 'matNham', 'danhBa', 'goi'][i]]}</span>${esc(k)}</li>`).join('')}</ul>
      <a class="link-lon" href="/chinh-sach-rieng-tu.html${l === 'en' ? '?lang=en' : ''}">${t('kkLink')} ${BT.mui}</a>
    </div>
  </section>

  <section class="chuong hoi-dap" id="hoi-dap" aria-labelledby="h-hoi-dap">
    <div class="khung">
      <h2 id="h-hoi-dap" class="vua">${t('hdTieuDe')}</h2>
      <dl>${c.hd.map(([hoi, dap]) => `<div><dt>${esc(hoi)}</dt><dd>${esc(dap)}</dd></div>`).join('')}</dl>
    </div>
  </section>

  <section class="chuong dong-trang" aria-labelledby="h-dong">
    <div class="khung chuong-luoi">
      <div>
        <h2 id="h-dong" class="vua">${td('dongTieuDe')}</h2>
        <p>${t('dongDoan')}</p>
        <div class="hang-nut">
          <a class="nut nut-dac" href="/">${t('nutWeb')}</a>
          <a class="nut nut-phu" href="mailto:${EMAIL_LIEN_HE}">${t('dongNutThu')}</a>
        </div>
      </div>
      ${linhVat(1)}
    </div>
  </section>
</main>

${dungChanTrang(l)}
<script src="/gioi-thieu.js" defer></script>
</body>
</html>`;
}

module.exports = { CSS, BT, dungTrangGioiThieu, docThongTinApk, CHU, VI_DU, VAN_TAY_CHUNG_CHI, EMAIL_LIEN_HE };
