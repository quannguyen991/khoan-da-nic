'use strict';
/**
 * BỐN TRANG SỐNG BẰNG DỮ LIỆU THẬT (29/12/2026): /so-lieu, /tinh-trang, /tro-giup, /tiep-can.
 * Khung trang, đầu trang, chân trang nằm ở trang-thong-tin.js; tệp này chỉ giữ chữ và thân trang.
 *
 * ⚠️ KHÔNG CON SỐ NÀO VỀ KHOAN ĐÃ ĐƯỢC GÕ TAY Ở ĐÂY. Chúng đọc từ kho đang nạp trong máy chủ lúc mở trang
 *    (`thu-so-lieu.js`). Không đọc được thì ô đó ghi "chưa đọc được", không để số cũ và không để số 0 (§4.3).
 * ⚠️ Số về Việt Nam là của người khác: mỗi số kèm tên nguồn, ngày và đường dẫn đã mở ra đọc. Đổi số thì mở lại nguồn.
 * ⚠️ Không có số người dùng, số lượt tải, số người được giúp: nhóm chưa có những số đó.
 */
const { EMAIL_LIEN_HE } = require('./trang-gioi-thieu');

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const NGUON_NCA = 'https://vietnamnet.vn/chi-32-12-nan-nhan-bi-lua-dao-truc-tuyen-co-bao-co-quan-chuc-nang-2479618.html';
const NGUON_BCA = 'https://www.sggp.org.vn/nam-2025-thiet-hai-do-lua-dao-truc-tuyen-o-viet-nam-uoc-tinh-tren-6000-ty-dong-post832336.html';

const CHU_DU_LIEU = {
  vi: {
    'so-lieu': {
      ten: 'Số liệu thật',
      moTa: 'Lừa đảo qua mạng ở Việt Nam theo khảo sát và Bộ Công an, tin mới trên báo, và dữ liệu Khoan Đã đang dùng.',
      dan: 'Lừa đảo qua mạng nhắm vào mọi lứa tuổi. Trang này gom số liệu có nguồn, tin mới trên báo và những gì Khoan Đã đang có trong tay.',
      linhVat: 4,
      vnTen: 'Lừa đảo qua mạng ở Việt Nam, năm 2025',
      mat: ['Hơn 6.000 tỷ đồng', 'bị lấy mất trong 11 tháng đầu năm 2025, theo thống kê của Bộ Công an.'],
      tyLeTen: 'Bao nhiêu người cho biết mình bị lừa',
      tyLe: [['Năm 2024', '0,45%', 0.45, 'khoảng 220 người có 1'], ['Năm 2025', '0,18%', 0.18, 'khoảng 555 người có 1']],
      baoTen: 'Bị lừa rồi, họ làm gì',
      bao: [['Báo cơ quan chức năng', '32,12%', 32.12, ''], ['Không làm gì tiếp', '12,03%', 12.03, '']],
      baoGhi: 'Phần còn lại phần lớn chỉ kể cho người thân, bạn bè.',
      vnGhi: 'Khảo sát trực tuyến của Hiệp hội An ninh mạng quốc gia với 60.300 người dùng, từ 1 đến 18/12/2025. Người tham gia tự trả lời, nên con số ngoài đời có thể khác.',
      nguon: 'Nguồn',
      nguonNca: 'VietNamNet, 07/01/2026',
      nguonBca: 'Sài Gòn Giải Phóng, 07/01/2026',
      tinTen: 'Vừa lên báo',
      tinDan: 'Tiêu đề lấy tự động từ các báo và cơ quan nhà nước. Bấm vào để đọc bài gốc.',
      tinLuc: 'Lấy lúc {luc}',
      tinThieu: 'Có nguồn chưa lấy được, nên danh sách này có thể thiếu.',
      tinKhong: 'Lúc này chưa lấy được tin từ các báo. Điều đó không có nghĩa là hôm nay không có vụ nào.',
      canhTen: 'Cảnh báo của cơ quan chức năng',
      canhDan: 'Mỗi bài đều có người đọc và duyệt trước khi đưa vào ứng dụng.',
      canhKhong: 'Chưa đọc được danh sách cảnh báo.',
      docGoc: 'Đọc bài gốc',
      dungTen: 'Khoan Đã đang đối chiếu với gì',
      dungDan: 'Số đọc thẳng từ máy chủ lúc bạn mở trang.',
      dung: {
        khoNen: ['tên miền từng bị báo lừa đảo', 'Gom từ Phishing.Database và CERT Polska, lấy ngày 28/12/2026.'],
        tenMien: ['tên miền đối chiếu đúng từng chữ', 'Có cả tên miền lấy từ tin nhắn lừa đảo tiếng Việt.'],
        dauHieu: ['dấu hiệu trong bộ luật', 'Bộ luật {luat}, chọn mức cảnh báo theo luật viết sẵn.'],
        nganHang: ['ngân hàng có số tổng đài', 'Số lấy từ trang của chính ngân hàng, có người duyệt.'],
      },
      dungGhi: 'Đường dẫn không nằm trong danh sách vẫn có thể là lừa đảo. Trang mới lập mỗi ngày, chưa ai kịp báo.',
      chuaDoc: 'Chưa đọc được',
      doTen: 'Bộ luật nhận ra được bao nhiêu',
      do: [
        ['{dung}/{tong}', 'tin nguy hiểm được xếp đúng Nguy hiểm cao', 'dung', 'tong'],
        ['{nham}/{lanh}', 'tin lành bị xếp nhầm Nguy hiểm cao', 'nham', 'lanh'],
      ],
      doGhi: 'Đo bằng tin mẫu do nhóm tự soạn, không có AI. Tin ngoài đời khó hơn, nên kết quả thật có thể thấp hơn.',
      doNut: 'Xem toàn bộ phép đo',
      chuaCoTen: 'Số nhóm chưa có',
      chuaCo: ['Bao nhiêu người đang dùng', 'Bao nhiêu người đã dừng lại kịp nhờ Khoan Đã', 'Kết quả đo trên tin lừa đảo thật được người nhận cho phép'],
      chuaCoGhi: 'Khi nào đo được, nhóm sẽ ghi vào đây.',
      nut: [['/', 'Kiểm một tin'], ['/kieu-lua', 'Kiểu lừa hay gặp']],
    },
    'tinh-trang': {
      ten: 'Tình trạng hệ thống',
      moTa: 'Máy chủ, phần AI đọc tin, kho lưu và dữ liệu cảnh báo của Khoan Đã đang chạy thế nào.',
      dan: 'Trang này hỏi thẳng máy chủ mỗi lần bạn mở. Có phần đang nghỉ thì bạn vẫn kiểm tin được, và kết quả sẽ ghi rõ phần nào chưa kiểm.',
      linhVat: 1,
      luc: 'Hỏi lúc {luc}, giờ Việt Nam',
      phanTen: 'Từng phần',
      trangThai: { chay: 'Đang chạy', nghi: 'Đang nghỉ', chuaRo: 'Chưa rõ' },
      phan: {
        web: ['Trang web', { chay: 'Bạn mở được trang này nghĩa là máy chủ đang trả lời.' }],
        luat: ['Bộ luật', { chay: 'Bản {luat}. Phần này chọn mức cảnh báo và không cần AI.', chuaRo: 'Chưa đọc được phiên bản.' }],
        ai: ['AI đọc tin', {
          chay: 'Lượt gọi gần nhất có trả lời.',
          nghi: 'Các đường AI đang không trả lời. Bộ luật vẫn kiểm tin, và kết quả ghi rõ là lượt đó không có AI đọc.',
          chuaRo: 'Từ lúc máy chủ khởi động chưa có lượt nào gọi AI, nên chưa biết.',
        }],
        kho: ['Kho lưu', {
          chay: 'Tài khoản và nối máy gia đình được giữ lại khi máy chủ khởi động lại.',
          nghi: 'Kho lưu không mở được hoặc chỉ lưu tạm. Kiểm tin vẫn chạy, còn nối máy gia đình có thể lỗi.',
        }],
        bao: ['Báo cho người nhà', {
          chay: 'Máy chủ đủ cấu hình để gửi thông báo. Máy nhận vẫn cần có mạng và đã cho phép thông báo.',
          nghi: 'Máy chủ chưa gửi được thông báo. Bạn gọi thẳng cho người nhà.',
        }],
        danhSach: ['Danh sách tên miền lừa đảo', {
          chay: 'Đã nạp {soMien} tên miền.',
          nghi: 'Chưa nạp được. Kết quả kiểm đường dẫn có thể thiếu.',
        }],
      },
      khiTen: 'Khi Khoan Đã không mở được',
      khi: ['Khoan chuyển tiền, khoan đọc mã.', 'Gọi ngân hàng bằng số in sau thẻ.', 'Gọi một người nhà bằng số đã lưu, hoặc gọi 113.'],
      ghi: 'Nhóm chưa có số đo thời gian chạy liên tục, nên trang này chỉ nói về lúc bạn mở.',
      nut: [['/lien-he', 'Báo lỗi cho nhóm'], ['/so-lieu', 'Xem số liệu']],
    },
    'tro-giup': {
      ten: 'Trợ giúp',
      moTa: 'Cách kiểm tin nhắn, ảnh, đường dẫn, cuộc gọi, và việc cần làm khi lỡ chuyển tiền.',
      dan: 'Tìm nhanh cách dùng, hoặc việc cần làm ngay.',
      linhVat: 5,
      timNhan: 'Tìm trong trang trợ giúp',
      timGoi: 'Ví dụ: chuyển tiền, iPhone',
      timKhong: 'Chưa có câu nào khớp. Bạn thử từ khác, hoặc viết cho nhóm.',
      timCo: 'Có {n} mục khớp',
      nhom: [
        ['gap', 'canh', 'Đang gấp', [
          ['Có người đang giục tôi chuyển tiền', 'Cúp máy trước. Công an và ngân hàng thật không bắt bạn giữ máy. Sau đó bấm “Dừng lại 60 giây” và gọi cho một người nhà.'],
          ['Tôi lỡ chuyển tiền rồi', 'Gọi ngân hàng bằng số in sau thẻ, nhờ khoá ngân hàng số và tra soát. Rồi gọi 113 hoặc ra công an nơi bạn ở. Trong Khoan Đã, bấm “Vừa lỡ chuyển tiền?” để làm từng bước.'],
          ['Tôi lỡ đọc mã OTP hoặc mật khẩu', 'Gọi ngân hàng để khoá ngay, rồi đổi mật khẩu trên một máy khác. Người gọi có hứa giữ hộ thì cũng đừng đọc thêm.'],
          ['Tôi lỡ cài ứng dụng họ gửi', 'Tắt mạng của máy đó, dùng máy khác gọi ngân hàng. Đừng mở app ngân hàng trên máy vừa cài.'],
        ]],
        ['kiem', 'tim', 'Kiểm một thứ lạ', [
          ['Kiểm được những gì?', 'Tin nhắn, đường dẫn, số điện thoại, mã QR, hoặc bạn kể lại bằng giọng nói. Gửi ảnh cũng được, nhưng có lúc Khoan Đã chưa đọc được chữ trong ảnh. Khi đó kết quả sẽ ghi rõ.'],
          ['Ba mức kết quả nghĩa là gì?', '“Nguy hiểm cao” là có dấu hiệu hay gặp trong các vụ lừa. “Nghi ngờ” là cần hỏi lại trước khi làm. “Chưa thấy dấu hiệu rủi ro” chỉ nói về phần bạn đưa vào, không phải lời bảo đảm.'],
          ['Vì sao có dòng “chưa kiểm được”?', 'Vì có thứ Khoan Đã không thấy, như lời nói trong cuộc gọi hay trang nằm sau đường dẫn. Bạn tính cả phần đó trước khi quyết định.'],
          ['Khoan Đã có mở đường dẫn lạ không?', 'Không. Khoan Đã đọc địa chỉ và đối chiếu với danh sách, không mở trang đó.'],
          ['Báo nhầm thì làm sao?', 'Bấm nút “Tôi ổn” để thoát. Nếu tiện, bạn gửi tin đó cho nhóm sau khi xoá tên và số tài khoản.'],
        ]],
        ['nha', 'nha', 'Dùng cùng người nhà', [
          ['Nối máy với người nhà thế nào?', 'Một bên vào Cài đặt lấy mã sáu số, bên kia nhập mã. Chỉ đọc mã khi hai người đang ở cạnh nhau hoặc chính bạn gọi.'],
          ['Người nhà thấy được gì?', 'Mức cảnh báo và loại tình huống. Không thấy nội dung tin nhắn, số tiền chính xác hay vị trí.'],
          ['Tắt việc báo cho người nhà được không?', 'Được. Mục này tắt sẵn. Người được bảo vệ tự bật và tự tắt trên máy của mình.'],
        ]],
        ['may', 'giay', 'Máy và ứng dụng', [
          ['iPhone dùng được không?', 'Được, bằng bản web. Mở khoanda.com trong Safari, bấm Chia sẻ rồi chọn Thêm vào màn hình chính.'],
          ['Tải bản Android ở đâu?', 'Chỉ ở trang Giới thiệu của khoanda.com. Khoan Đã chưa có trên CH Play và không bao giờ nhắn đường dẫn tải cho bạn.'],
          ['Mất mạng có dùng được không?', 'Màn cấp cứu và số tổng đài ngân hàng vẫn mở được. Kiểm tin đầy đủ thì cần mạng.'],
          ['Đổi cỡ chữ, ngôn ngữ, cách xưng hô ở đâu?', 'Trong Cài đặt, nhóm “Dễ nhìn, dễ bấm”.'],
        ]],
        ['du-lieu', 'khoa', 'Dữ liệu của bạn', [
          ['Tin tôi gửi kiểm đi đâu?', 'Tới máy chủ của Khoan Đã và một dịch vụ AI, đều đặt ngoài Việt Nam. Máy chủ không lưu nội dung tin. Lịch sử nằm trên máy của bạn.'],
          ['Xoá dữ liệu thế nào?', 'Vào Cài đặt, chọn xoá dữ liệu trên máy này. Muốn xoá tài khoản ở máy chủ thì viết thư cho nhóm.'],
          ['Có mất tiền không?', 'Không. Khoan Đã miễn phí và không có quảng cáo.'],
        ]],
      ],
      khongThay: 'Chưa thấy câu của bạn?',
      khongThayMo: 'Viết cho nhóm. Nhóm nhỏ nên có khi vài ngày mới trả lời.',
      khongThayNut: 'Viết thư hỏi',
      nut: [['/', 'Mở Khoan Đã'], ['/kieu-lua', 'Kiểu lừa hay gặp']],
    },
    'tiep-can': {
      ten: 'Dùng được cho nhiều người',
      moTa: 'Khoan Đã làm gì cho người mắt kém, tay run, nghe kém, dùng bàn phím, và còn thiếu gì.',
      dan: 'Lúc hoảng thì ai cũng khó đọc chữ nhỏ và khó bấm trúng nút. Khoan Đã làm cho lúc đó trước.',
      linhVat: 2,
      coTen: 'Đã làm',
      co: [
        ['mat', 'Chữ và màu', 'Ba cỡ chữ trong Cài đặt, chữ nhỏ nhất vẫn từ 14px. Mức cảnh báo luôn có chữ đi kèm màu.'],
        ['ky', 'Nút to', 'Nút cao ít nhất 52px, nút chính 56px, để tay run vẫn bấm trúng.'],
        ['mic', 'Nói và nghe', 'Kể bằng giọng nói thay cho gõ. Kết quả và màn cảnh báo đọc to được.'],
        ['giay', 'Bàn phím và trình đọc màn hình', 'Các trang có lối bỏ qua đầu trang, viền rõ khi đi bằng phím Tab, nút có tên đọc được.'],
        ['dong-ho', 'Chuyển động', 'Máy đang đặt “giảm chuyển động” thì trang giới thiệu bỏ hiệu ứng khi cuộn.'],
        ['hoi', 'Lời lẽ', 'Câu ngắn, ít từ chuyên môn, tiếng Việt và tiếng Anh. Bạn chọn được cách Khoan Đã xưng hô.'],
      ],
      chuaTen: 'Còn thiếu',
      chua: ['Mục tiêu là WCAG 2.2 mức AA. Nhóm chưa kiểm đủ để nói là đã đạt.', 'Chưa thử hết các màn bằng trình đọc màn hình.', 'Chưa có tiếng dân tộc thiểu số và ngôn ngữ ký hiệu.', 'Bản đọc to phụ thuộc giọng có sẵn trên máy.'],
      baoTen: 'Có chỗ nào khó dùng?',
      bao: 'Kể tên màn, máy bạn dùng và chỗ bị kẹt. Lỗi làm người ta không thoát được màn cảnh báo thì nhóm sửa trước.',
      baoNut: 'Báo chỗ khó dùng',
      nut: [['/tro-giup', 'Trang trợ giúp'], ['/lien-he', 'Liên hệ']],
    },
  },
  en: {
    'so-lieu': {
      ten: 'Real figures',
      moTa: 'Online scams in Vietnam from a national survey and the police ministry, fresh headlines, and the data Khoan Đã uses.',
      dan: 'Online scams reach every age group. This page brings together sourced figures, fresh headlines and the data Khoan Đã works with today.',
      linhVat: 4,
      vnTen: 'Online scams in Vietnam, 2025',
      mat: ['Over 6,000 billion VND', 'taken in the first 11 months of 2025, according to the Ministry of Public Security.'],
      tyLeTen: 'How many people said they were scammed',
      tyLe: [['2024', '0.45%', 0.45, 'about 1 person in 220'], ['2025', '0.18%', 0.18, 'about 1 person in 555']],
      baoTen: 'What victims did next',
      bao: [['Reported it to the authorities', '32.12%', 32.12, ''], ['Did nothing further', '12.03%', 12.03, '']],
      baoGhi: 'Most of the rest only told family and friends.',
      vnGhi: 'Online survey of 60,300 users by Vietnam’s National Cybersecurity Association, 1 to 18 December 2025. Answers are self-reported, so the real figures may differ.',
      nguon: 'Source',
      nguonNca: 'VietNamNet, 7 January 2026',
      nguonBca: 'Sài Gòn Giải Phóng, 7 January 2026',
      tinTen: 'Just published',
      tinDan: 'Headlines collected automatically from news sites and public agencies. Open one to read the original.',
      tinLuc: 'Collected at {luc}',
      tinThieu: 'Some sources did not answer, so this list may be incomplete.',
      tinKhong: 'No headlines could be collected right now. That does not mean there were no cases today.',
      canhTen: 'Warnings from Vietnamese authorities',
      canhDan: 'A person reads and approves each article before it goes into the app.',
      canhKhong: 'The list of warnings could not be read.',
      docGoc: 'Read the original',
      dungTen: 'What Khoan Đã checks against',
      dungDan: 'Read straight from the server when you opened this page.',
      dung: {
        khoNen: ['domains reported for scams', 'Collected from Phishing.Database and CERT Polska on 28 December 2026.'],
        tenMien: ['domains matched letter by letter', 'Includes domains taken from Vietnamese scam texts.'],
        dauHieu: ['signals in the rule set', 'Rule set {luat}. Written rules choose the warning level.'],
        nganHang: ['banks with a hotline number', 'Taken from each bank’s own site and approved by a person.'],
      },
      dungGhi: 'A link that is not on the list can still be a scam. New sites appear every day before anyone reports them.',
      chuaDoc: 'Could not be read',
      doTen: 'How much the rules catch',
      do: [
        ['{dung}/{tong}', 'dangerous messages correctly rated High risk', 'dung', 'tong'],
        ['{nham}/{lanh}', 'harmless messages wrongly rated High risk', 'nham', 'lanh'],
      ],
      doGhi: 'Measured on sample messages written by the team, without AI. Real messages are harder, so real results may be lower.',
      doNut: 'See every measurement',
      chuaCoTen: 'Figures we do not have',
      chuaCo: ['How many people use it', 'How many people stopped in time because of Khoan Đã', 'Results on real scam messages shared with permission'],
      chuaCoGhi: 'When we can measure them, they will appear here.',
      nut: [['/', 'Check a message'], ['/kieu-lua', 'Common scams']],
    },
    'tinh-trang': {
      ten: 'System status',
      moTa: 'How the Khoan Đã server, AI reading, storage and warning data are running right now.',
      dan: 'This page asks the server each time you open it. If one part is resting you can still check a message, and the result will say what was not checked.',
      linhVat: 1,
      luc: 'Asked at {luc}, Vietnam time',
      phanTen: 'Part by part',
      trangThai: { chay: 'Running', nghi: 'Resting', chuaRo: 'Not known' },
      phan: {
        web: ['Website', { chay: 'You can see this page, so the server is answering.' }],
        luat: ['Rule set', { chay: 'Version {luat}. It chooses the warning level and does not need AI.', chuaRo: 'The version could not be read.' }],
        ai: ['AI reading', {
          chay: 'The latest call was answered.',
          nghi: 'The AI services are not answering. The rules still check messages, and the result says AI did not read that one.',
          chuaRo: 'Nothing has called the AI since the server started, so we do not know.',
        }],
        kho: ['Storage', {
          chay: 'Accounts and family links survive a server restart.',
          nghi: 'Storage could not be opened or is only temporary. Checking still works, but family links may fail.',
        }],
        bao: ['Alerts to family', {
          chay: 'The server is set up to send notifications. The receiving phone still needs a connection and permission.',
          nghi: 'The server cannot send notifications yet. Call your family directly.',
        }],
        danhSach: ['Scam domain list', {
          chay: '{soMien} domains loaded.',
          nghi: 'Not loaded. Link checks may miss things.',
        }],
      },
      khiTen: 'If Khoan Đã will not open',
      khi: ['Do not send money and do not read out codes.', 'Call your bank on the number printed on your card.', 'Call a family member on a number you already saved, or call 113 in Vietnam.'],
      ghi: 'We do not measure uptime yet, so this page only speaks for the moment you opened it.',
      nut: [['/lien-he', 'Report a problem'], ['/so-lieu', 'See the figures']],
    },
    'tro-giup': {
      ten: 'Help',
      moTa: 'How to check a message, picture, link or call, and what to do if you already sent money.',
      dan: 'Find how something works, or what to do right now.',
      linhVat: 5,
      timNhan: 'Search the help page',
      timGoi: 'For example: money, iPhone',
      timKhong: 'Nothing matches yet. Try another word, or write to us.',
      timCo: '{n} matching answers',
      nhom: [
        ['gap', 'canh', 'Right now', [
          ['Someone is pushing me to send money', 'Hang up first. Real police and real banks do not make you stay on the line. Then tap “Pause for 60 Seconds” and call someone you trust.'],
          ['I already sent money', 'Call your bank on the number printed on your card and ask them to lock digital banking and trace the transfer. Then call the police. In Khoan Đã, open the emergency steps and follow them one by one.'],
          ['I read out a code or password', 'Call your bank to lock the account, then change the password on another device. Do not read out anything else, whatever the caller promises.'],
          ['I installed an app they sent', 'Turn off that phone’s connection and call your bank from another phone. Do not open your banking app on the phone that has it.'],
        ]],
        ['kiem', 'tim', 'Checking something odd', [
          ['What can I check?', 'Messages, links, phone numbers, QR codes, or a story you tell by voice. You can send a picture too, but sometimes the text in it cannot be read. The result will say so.'],
          ['What do the three results mean?', '“High risk” means signals often seen in scams. “Suspicious” means ask before you act. “No clear risk signals found” only speaks about what you gave us. It is not a guarantee.'],
          ['Why does it say something was not checked?', 'Some things are out of sight, such as what was said on a call or the page behind a link. Count that in before you decide.'],
          ['Does Khoan Đã open strange links?', 'No. It reads the address and compares it with lists. It does not open the page.'],
          ['What if it is wrong?', 'Tap “I’m OK” to leave the screen. If you can, send us the message after removing names and account numbers.'],
        ]],
        ['nha', 'nha', 'With your family', [
          ['How do we link two phones?', 'One person opens Settings and gets a six-digit code, the other types it in. Only read the code out when you are together, or when you made the call yourself.'],
          ['What can my family see?', 'The warning level and the type of situation. Not the message, the exact amount or your location.'],
          ['Can I turn alerts off?', 'Yes. They are off to begin with. The person being protected turns them on and off on their own phone.'],
        ]],
        ['may', 'giay', 'Devices and the app', [
          ['Does it work on iPhone?', 'Yes, on the web. Open khoanda.com in Safari, tap Share, then Add to Home Screen.'],
          ['Where do I get the Android app?', 'Only from the Introduction page on khoanda.com. It is not on Google Play, and we never message you a download link.'],
          ['Does it work offline?', 'The emergency screen and bank hotlines still open. Full checks need a connection.'],
          ['Where do I change text size or language?', 'In Settings, under “Easy to see and tap”.'],
        ]],
        ['du-lieu', 'khoa', 'Your data', [
          ['Where does my message go?', 'To the Khoan Đã server and an AI service, both outside Vietnam. The server does not store the message. Your history stays on your device.'],
          ['How do I delete my data?', 'Open Settings and choose to delete data on this device. To delete a server account, write to us.'],
          ['Does it cost anything?', 'No. Khoan Đã is free and has no ads.'],
        ]],
      ],
      khongThay: 'Did not find your question?',
      khongThayMo: 'Write to us. We are a small team, so a reply can take a few days.',
      khongThayNut: 'Write to us',
      nut: [['/', 'Open Khoan Đã'], ['/kieu-lua', 'Common scams']],
    },
    'tiep-can': {
      ten: 'Usable by more people',
      moTa: 'What Khoan Đã does for low vision, shaky hands, hearing loss and keyboard users, and what is missing.',
      dan: 'In a panic, small text is hard to read and small buttons are hard to hit, for anyone. We design for that moment first.',
      linhVat: 2,
      coTen: 'Done',
      co: [
        ['mat', 'Text and colour', 'Three text sizes in Settings, and the smallest text is at least 14px. Warning levels always come with words, not colour alone.'],
        ['ky', 'Large buttons', 'Buttons are at least 52px tall and main buttons 56px, so a shaky hand still hits them.'],
        ['mic', 'Speak and listen', 'Tell your story by voice instead of typing. Results and warning screens can be read aloud.'],
        ['giay', 'Keyboard and screen readers', 'Pages have a skip link, a clear outline when you move with Tab, and buttons with readable names.'],
        ['dong-ho', 'Motion', 'If your device asks for reduced motion, the introduction page drops its scroll effects.'],
        ['hoi', 'Plain words', 'Short sentences and few technical terms, in Vietnamese and English.'],
      ],
      chuaTen: 'Still missing',
      chua: ['The goal is WCAG 2.2 level AA. We have not tested enough to say we meet it.', 'Not every screen has been tried with a screen reader.', 'No minority languages or sign language yet.', 'Reading aloud depends on the voices installed on your device.'],
      baoTen: 'Something hard to use?',
      bao: 'Tell us the screen, your device and where you got stuck. Anything that traps people on a warning screen gets fixed first.',
      baoNut: 'Report a barrier',
      nut: [['/tro-giup', 'Help page'], ['/lien-he', 'Contact']],
    },
  },
};

const CSS_DU_LIEU = `
.sl-luoi{display:grid;gap:20px}
@media (min-width:900px){.sl-luoi{grid-template-columns:1.1fr 1fr 1fr}}
.sl-lon{background:var(--luoi-dem),var(--dem);background-size:26px 26px,26px 26px,auto;color:var(--dem-chu);justify-content:center}
.sl-lon b{font-size:clamp(2rem,4vw,2.9rem);line-height:1.25;color:var(--vang)}
.tt-o.sl-lon p{font-size:1.15rem;color:#fff}
.sl-cot{display:grid;gap:18px}
.sl-cot .so{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:2px 12px;font-weight:700}
.sl-cot .so b{font-size:1.5rem;color:var(--muc-dam);font-variant-numeric:tabular-nums}
.sl-cot small{display:block;font-size:.95rem;color:var(--muc-phu)}
.sl-ray{height:16px;border-radius:0 6px 6px 0;background:var(--tim-nhat);margin:6px 0 4px;overflow:hidden}
.sl-ray i{display:block;height:100%;border-radius:0 6px 6px 0;background:var(--tim)}
.sl-nguon{display:flex;flex-wrap:wrap;gap:0 24px;margin-top:6px}
.sl-nguon a,.tt-o .sl-goc{display:inline-flex;align-items:center;min-height:var(--cham);font-weight:700}
.sl-tin{color:inherit;text-decoration:none;transition:transform .25s var(--ra)}
.sl-tin:hover{transform:translateY(-3px)}
.sl-tin h3{font-size:1.08rem;line-height:1.4;text-decoration:underline;text-decoration-color:var(--tim-1);text-underline-offset:4px;text-decoration-thickness:1.5px}
.sl-tin span,.sl-moc{margin-top:auto;font-size:.95rem;color:var(--muc-phu);font-weight:700}
.sl-moc{margin:0}
.sl-dan{margin:-12px 0 24px;max-width:60ch;color:var(--muc-phu)}
.sl-so{font-size:clamp(1.9rem,3.4vw,2.6rem);font-weight:700;line-height:1.25;color:var(--muc-dam);font-variant-numeric:tabular-nums}
.tt-dam .sl-so{color:var(--vang)}
.sl-so.trong{font-size:1.2rem;color:var(--vang-chu)}
.tr-dau{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}
.tr-chip{display:inline-flex;align-items:center;gap:8px;padding:8px 16px;border-radius:999px;font-weight:700;background:var(--la-nen);color:var(--la-chu)}
.tr-chip::before{content:"";width:11px;height:11px;border-radius:50%;background:currentColor}
.tr-chip.nghi{background:var(--vang-nen);color:var(--vang-chu)}
.tr-chip.nghi::before{border-radius:3px}
.tr-chip.chuaRo{background:var(--tim-nhat);color:var(--muc)}
.tr-chip.chuaRo::before{background:none;box-shadow:inset 0 0 0 2.5px currentColor}
.tg-tim{display:none;padding:40px 0 0}
.co-js .tg-tim{display:block}
.tg-tim label{display:block;font-weight:700;margin-bottom:10px}
.tg-tim input{width:100%;min-height:64px;padding:12px 26px;border:2px solid #7c5cc4;border-radius:999px;background:var(--giay);color:var(--muc);font:inherit;font-size:1.1rem}
.tg-tim input::placeholder{color:var(--muc-phu);opacity:1}
.tg-tim p{margin-top:12px;min-height:1.6em;color:var(--muc-phu);font-weight:700}
.tg-nhom{display:flex;flex-wrap:wrap;gap:12px;padding-top:36px}
.tg-nhom[hidden]{display:none}
.tg-ten{display:flex;align-items:center;gap:14px}
.tg-ten .vong{display:grid;place-items:center;width:52px;height:52px;flex:none;border-radius:50%;background:var(--giay);color:var(--tim);box-shadow:var(--bong-nho)}
[hidden]{display:none!important}
.sl-do{display:flex;flex-direction:column}
.sl-do .sl-ray{margin-top:auto}
`;

const o = (trong, lop = '', thuoc = '') => `<div class="tt-o${lop}"${thuoc}>${trong}</div>`;
const ds = (muc, the = 'ul') => `<${the}>${muc.map((m) => `<li>${esc(m)}</li>`).join('')}</${the}>`;
const khoi = (ten, trong) => `<section class="tt"><div class="khung">${ten ? `<h2>${esc(ten)}</h2>` : ''}${trong}</div></section>`;
const thu = (chuDe) => `mailto:${EMAIL_LIEN_HE}?subject=${encodeURIComponent(chuDe)}`;
const ngoai = (href, chu, lop = '') => `<a${lop ? ` class="${lop}"` : ''} href="${esc(href)}" rel="noopener noreferrer" target="_blank">${esc(chu)}</a>`;

const soDep = (n, l) => Number(n).toLocaleString(l === 'en' ? 'en-US' : 'vi-VN');
const gioDep = (ms, l) => new Intl.DateTimeFormat(l === 'en' ? 'en-GB' : 'vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric',
}).format(new Date(ms));
const ngayDep = (iso, l) => (/^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? (l === 'en' ? iso : iso.split('-').reverse().join('/')) : '');

/** Cột ngang: nhãn, con số viết ra, thanh dài theo `giaTri / tran`. Con số luôn đứng cạnh nhãn nên thanh chỉ là hình. */
const cot = (muc, tran) => `<div class="sl-cot">${muc.map(([nhan, so, giaTri, phu]) => `<div><div class="so"><span>${esc(nhan)}</span><b>${esc(so)}</b></div><div class="sl-ray" aria-hidden="true"><i style="width:${Math.max(1, (giaTri / tran) * 100).toFixed(1)}%"></i></div>${phu ? `<small>${esc(phu)}</small>` : ''}</div>`).join('')}</div>`;

const THAN_DU_LIEU = {
  'so-lieu': (p, l, { soLieu = {} } = {}, { duong }) => {
    const { tin, canhBao, dang = {}, doLuong } = soLieu;
    const oDung = Object.entries(p.dung).map(([ma, [ten, mo]]) => o(`${Number.isFinite(dang[ma]) && dang[ma] > 0
      ? `<b class="sl-so">${soDep(dang[ma], l)}</b>` : `<b class="sl-so trong">${esc(p.chuaDoc)}</b>`}<h3>${esc(ten)}</h3><p>${esc(mo.replace('{luat}', dang.luat || ''))}</p>`)).join('');
    const phanTin = tin?.muc?.length
      ? `<div class="tt-luoi">${tin.muc.map((t) => `<a class="tt-o sl-tin" href="${esc(t.lienKet)}" rel="noopener noreferrer" target="_blank"><h3>${esc(t.tieuDe)}</h3><span>${esc([t.nguon, ngayDep(t.ngay, l)].filter(Boolean).join(', '))}</span></a>`).join('')}</div><p class="tt-ghi">${esc(p.tinLuc.replace('{luc}', gioDep(tin.luc, l)))}.${tin.thieu ? ` ${esc(p.tinThieu)}` : ''}</p>`
      : o(`<p>${esc(p.tinKhong)}</p>`);
    const phanCanh = canhBao?.length
      ? `<div class="tt-luoi">${canhBao.map((c) => o(`<p class="sl-moc">${esc([c.coQuan, ngayDep(c.ngay, l)].filter(Boolean).join(', '))}</p><p>${esc(l === 'en' ? c.tomTatEn : c.tomTat)}</p>${ngoai(c.sourceUrl, p.docGoc, 'sl-goc')}`)).join('')}</div>`
      : o(`<p>${esc(p.canhKhong)}</p>`);
    const phanDo = doLuong ? khoi(p.doTen, `<div class="tt-luoi">${p.do.map(([so, mo, a, b]) => o(`<b class="sl-so">${esc(so.replace(/\{(\w+)\}/g, (_, k) => doLuong[k]))}</b><p>${esc(mo)}</p><div class="sl-ray" aria-hidden="true"><i style="width:${((doLuong[a] / doLuong[b]) * 100).toFixed(1)}%"></i></div>`, ' sl-do')).join('')}${o(`<h3>${esc(p.chuaCoTen)}</h3>${ds(p.chuaCo)}<p>${esc(p.chuaCoGhi)}</p>`, ' tt-dam')}</div><p class="tt-ghi">${esc(p.doGhi)} <a href="${duong('/transparency', l)}">${esc(p.doNut)}</a></p>`) : khoi(p.chuaCoTen, `<div class="tt-luoi">${o(`${ds(p.chuaCo)}<p>${esc(p.chuaCoGhi)}</p>`, ' tt-dam')}</div>`);
    return khoi(p.vnTen, `<div class="sl-luoi">${o(`<b>${esc(p.mat[0])}</b><p>${esc(p.mat[1])}</p>`, ' sl-lon')}${o(`<h3>${esc(p.tyLeTen)}</h3>${cot(p.tyLe, 0.5)}`)}${o(`<h3>${esc(p.baoTen)}</h3>${cot(p.bao, 100)}<p>${esc(p.baoGhi)}</p>`)}</div><p class="tt-ghi">${esc(p.vnGhi)}</p><p class="sl-nguon">${ngoai(NGUON_NCA, `${p.nguon}: ${p.nguonNca}`)}${ngoai(NGUON_BCA, `${p.nguon}: ${p.nguonBca}`)}</p>`)
      + khoi(p.tinTen, `<p class="sl-dan">${esc(p.tinDan)}</p>${phanTin}`)
      + khoi(p.canhTen, `<p class="sl-dan">${esc(p.canhDan)}</p>${phanCanh}`)
      + khoi(p.dungTen, `<p class="sl-dan">${esc(p.dungDan)}</p><div class="tt-luoi bon">${oDung}</div><p class="tt-ghi">${esc(p.dungGhi)}</p>`)
      + phanDo;
  },

  'tinh-trang': (p, l, { tinhTrang = {} } = {}) => {
    const { phan = {}, luat = '', soMien = 0, luc = Date.now() } = tinhTrang;
    const dien = (s) => s.replace('{luat}', luat).replace('{soMien}', soDep(soMien, l));
    return khoi(p.phanTen, `<p class="sl-dan">${esc(p.luc.replace('{luc}', gioDep(luc, l)))}</p><div class="tt-luoi">${Object.entries(p.phan).map(([ma, [ten, loi]]) => {
      // Thiếu câu cho trạng thái đó thì nói "chưa rõ", không bao giờ rơi về "đang chạy" (§4.3).
      const tt = loi[phan[ma]] ? phan[ma] : (ma === 'web' ? 'chay' : 'chuaRo');
      return o(`<div class="tr-dau"><h3>${esc(ten)}</h3><span class="tr-chip ${tt}">${esc(p.trangThai[tt])}</span></div>${loi[tt] ? `<p>${esc(dien(loi[tt]))}</p>` : ''}`);
    }).join('')}</div><p class="tt-ghi">${esc(p.ghi)}</p>`)
      + khoi('', o(`<h2 style="margin:0">${esc(p.khiTen)}</h2>${ds(p.khi, 'ol')}`, ' tt-dam'));
  },

  'tro-giup': (p, l, them, { BT }) => `<section class="tg-tim" role="search"><div class="khung"><label for="tg-o">${esc(p.timNhan)}</label><input id="tg-o" type="search" autocomplete="off" placeholder="${esc(p.timGoi)}"><p id="tg-ket" role="status" data-co="${esc(p.timCo)}" data-khong="${esc(p.timKhong)}"></p></div></section>
  <div class="khung"><nav class="tg-nhom" aria-label="${esc(p.ten)}">${p.nhom.map(([neo, , ten]) => `<a class="nut-nho" href="#${neo}">${esc(ten)}</a>`).join('')}</nav></div>
  ${p.nhom.map(([neo, bt, ten, hoi]) => `<section class="tt" id="${neo}" data-nhom><div class="khung"><h2 class="tg-ten"><span class="vong">${BT[bt]}</span>${esc(ten)}</h2><div class="tt-luoi hai">${hoi.map(([h, d]) => o(`<h3>${esc(h)}</h3><p>${esc(d)}</p>`, '', ' data-muc')).join('')}</div></div></section>`).join('')}
  ${khoi('', o(`<h2 style="margin:0">${esc(p.khongThay)}</h2><p>${esc(p.khongThayMo)}</p><div class="hang-nut"><a class="nut nut-phu" style="width:auto" href="${esc(thu(p.ten))}">${esc(p.khongThayNut)}</a></div>`, ' tt-dam'))}
  <script src="/tro-giup.js" defer></script>`,

  'tiep-can': (p, l, them, { BT }) => khoi(p.coTen, `<div class="tt-luoi">${p.co.map(([bt, ten, mo]) => o(`<span class="vong">${BT[bt]}</span><h3>${esc(ten)}</h3><p>${esc(mo)}</p>`)).join('')}</div>`)
    + khoi('', `<div class="tt-luoi hai">${o(`<h2 style="margin:0">${esc(p.chuaTen)}</h2>${ds(p.chua)}`)}${o(`<h2 style="margin:0">${esc(p.baoTen)}</h2><p>${esc(p.bao)}</p><div class="hang-nut"><a class="nut nut-phu" style="width:auto" href="${esc(thu(p.baoNut))}">${esc(p.baoNut)}</a></div>`, ' tt-dam')}</div>`),
};

const TEN_TRANG_DU_LIEU = ['so-lieu', 'tinh-trang', 'tro-giup', 'tiep-can'];

module.exports = { CHU_DU_LIEU, THAN_DU_LIEU, CSS_DU_LIEU, TEN_TRANG_DU_LIEU, NGUON_NCA, NGUON_BCA };
