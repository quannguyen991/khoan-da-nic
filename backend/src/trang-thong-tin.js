'use strict';
/**
 * CÁC TRANG THÔNG TIN (28/12/2026): /ve-chung-toi, /kieu-lua, /dieu-khoan, /lien-he, /cap-nhat, trang 404,
 * cùng robots.txt, sitemap.xml, security.txt.
 *
 * Người dùng: "làm thêm các thông tin để trở thành 1 web chuẩn hơn, chuyên nghiệp hơn đi". Trước đó mọi địa chỉ
 * lạ đều trả về app với mã 200, và không có chỗ nào nói ai làm Khoan Đã, dùng theo điều kiện gì, liên hệ ra sao.
 *
 * ⚠️ DỰNG Ở MÁY CHỦ, KHÔNG CẦN JS, cùng bộ kiểu với /gioi-thieu (mượn CSS và biểu tượng của trang đó).
 *
 * ⚠️ KHÔNG BỊA. Không số người dùng, không đối tác, không lời khen. Dự án chưa có pháp nhân và trong nhóm có
 * người chưa đủ 18 tuổi ⇒ không nêu tên ai, không tự xưng công ty.
 *
 * ⚠️ CÂU SỰ THẬT Ở /kieu-lua PHẢI TRÙNG `SU_THAT_THEO_HO` trong src/catalog.ts, và số bộ luật ở /cap-nhat phải
 * trùng version.js (test/trang-thong-tin.test.js). Đổi luật thì thêm một mục vào `moc`.
 *
 * ⚠️ KHÔNG XẾP THÀNH CHỒNG THANH NGANG DÀI: dùng ô nhiều cột (người dùng chốt 28/12/2026).
 */
const { CSS, BT, EMAIL_LIEN_HE } = require('./trang-gioi-thieu');
const { dungChanTrang, GOC_WEB, duong, duongNeo } = require('./chan-trang');
const { RULE_VERSION } = require('./version');
const { CHU_DU_LIEU, THAN_DU_LIEU, CSS_DU_LIEU, TEN_TRANG_DU_LIEU } = require('./trang-du-lieu');

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const thu = (chuDe) => `mailto:${EMAIL_LIEN_HE}?subject=${encodeURIComponent(chuDe)}`;

const CHU = {
  vi: {
    nhayNoiDung: 'Bỏ qua, tới nội dung chính',
    menuNhan: 'Các trang',
    menu: [['/gioi-thieu', 'Giới thiệu'], ['/kieu-lua', 'Kiểu lừa hay gặp'], ['/so-lieu', 'Số liệu'], ['/tro-giup', 'Trợ giúp'], ['/ve-chung-toi', 'Về Khoan Đã'], ['/lien-he', 'Liên hệ']],
    menuMo: 'Mở danh sách trang',
    doiNgonNgu: 'English',
    doiNgonNguNhan: 'Xem trang này bằng tiếng Anh',
    veDau: 'Khoan Đã, về trang giới thiệu',
    moApp: 'Mở Khoan Đã',
    trang: {
      've-chung-toi': {
        ten: 'Về Khoan Đã',
        moTa: 'Khoan Đã do ai làm, làm vì điều gì, đã có gì và chưa có gì.',
        dan: 'Kẻ lừa đảo cần bạn vội, và cần bạn một mình. Khoan Đã giữ bạn lại 60 giây và nhắc gọi một người tin cậy. Dự án bắt đầu từ chuyện bố mẹ bị gọi lừa, và nay làm cho mọi lứa tuổi.',
        linhVat: 2,
        aiTieuDe: 'Ai làm',
        ai: [
          'Một nhóm nhỏ làm Khoan Đã để dự thi NextGen 2026. Đây chưa phải công ty.',
          'Nhóm chưa hợp tác với ngân hàng, công an hay cơ quan nào. Ai nói mình đại diện cho Khoan Đã để xin tiền hay xin mã là mạo danh.',
        ],
        giuTieuDe: 'Bốn điều nhóm giữ',
        giu: [
          ['khien', 'Luật cố định chọn mức', 'AI chỉ chỉ ra dấu hiệu trong tin. Mức cảnh báo do một bộ luật viết sẵn quyết định, và AI không hạ được mức đó.'],
          ['mat', 'Nói cả phần chưa kiểm được', 'Ảnh không đọc được thì màn kết quả ghi rõ là chưa đọc được, bằng cỡ chữ của kết luận.'],
          ['di', 'Luôn có lối ra', 'Màn cảnh báo nào cũng có nút để bạn nói mình ổn và quay về.'],
          ['quangCao', 'Không quảng cáo', 'Không bán dữ liệu, không bảng điểm, không trò chơi để giữ người dùng.'],
        ],
        dauTieuDe: 'Dự án đang ở đâu',
        coTen: 'Đã có',
        co: ['Bản web và bản Android, tiếng Việt và tiếng Anh', 'Bộ luật {luat}, có số đo công khai', 'Nối máy bố mẹ với máy con cháu', 'Số tổng đài ngân hàng có ghi nguồn và ngày kiểm'],
        chuaTen: 'Chưa có',
        chua: ['Thử nghiệm rộng với người cao tuổi ngoài gia đình', 'Bản trên CH Play hoặc App Store', 'Hợp tác với ngân hàng hay công an', 'Khả năng chặn cuộc gọi, chặn giao dịch'],
        nut: [['/transparency', 'Xem số đo'], ['/lien-he', 'Liên hệ nhóm']],
      },
      'kieu-lua': {
        ten: 'Kiểu lừa hay gặp',
        moTa: 'Mười tám kiểu lừa đảo qua điện thoại và tin nhắn: câu kẻ gian hay nói, và điều đúng cần nhớ.',
        dan: 'Bạn đọc một lần lúc thong thả, rồi kể lại cho người nhà. Mỗi ô có một câu kẻ gian hay nói và một điều đúng để nhớ.',
        linhVat: 3,
        ghiMau: 'Câu mẫu do nhóm tự soạn, không chép từ tin của ai.',
        nhoTen: 'Điều đúng',
        nhom: [
          ['Mạo danh cơ quan, công ty', [
            ['gia_danh_cong_an', 'Xưng là công an', 'Tài khoản của bà liên quan vụ án. Bà chuyển tiền sang để chúng tôi kiểm tra.'],
            ['gia_danh_ngan_hang', 'Xưng là ngân hàng', 'Thẻ của anh sắp bị khoá. Anh đọc mã vừa gửi về máy để em giữ thẻ.'],
            ['gia_danh_co_quan_thue', 'Xưng là cơ quan thuế', 'Bác còn nợ thuế đất, nộp vào tài khoản này trong hôm nay.'],
            ['gia_danh_dich_vu_thiet_yeu', 'Xưng là điện lực, nhà mạng', 'Nhà bác sắp bị cắt điện. Bác bấm vào đây cài ứng dụng để đóng tiền.'],
            ['gia_danh_giao_hang', 'Xưng là người giao hàng', 'Cháu để hàng ở cổng rồi, bác chuyển tiền giúp cháu nhé.'],
            ['gia_danh_ho_tro_ky_thuat', 'Xưng là hỗ trợ kỹ thuật', 'Máy của bác có vi-rút, để cháu điều khiển máy xử lý cho.'],
          ]],
          ['Mạo danh người quen, đánh vào tình cảm', [
            ['gia_danh_nguoi_than', 'Giọng giống con cháu', 'Mẹ ơi con đang kẹt, mẹ chuyển cho con mười triệu gấp.'],
            ['bao_tin_nguoi_than_gap_nan', 'Báo con cháu gặp nạn', 'Con bác đang cấp cứu, phải đóng tiền ngay mới mổ được.'],
            ['tai_khoan_nguoi_than_bi_chiem', 'Nick người quen nhờ vay', 'Chị ơi app ngân hàng em lỗi, chị chuyển giúp em năm triệu, chiều em trả.'],
            ['nguoi_la_lam_quen', 'Báo đổi số điện thoại', 'Mẹ lưu số mới của con nhé, máy cũ con làm rơi xuống nước.'],
            ['lua_tinh_cam', 'Quen qua mạng rồi hỏi tiền', 'Anh gửi quà về rồi, em đóng giúp anh tiền hải quan nhé.'],
            ['tong_tien_hinh_anh', 'Doạ tung ảnh, clip', 'Không chuyển tiền thì tối nay cả nhà ông xem được clip này.'],
          ]],
          ['Dụ bằng tiền', [
            ['gia_danh_tuyen_dung', 'Việc nhẹ lương cao', 'Ngồi nhà bấm thích, mỗi ngày năm trăm nghìn. Chị nạp trước để nhận nhiệm vụ.'],
            ['du_dau_tu_loi_nhuan_cao', 'Đầu tư lãi lớn', 'Vốn năm mươi triệu, mỗi tháng lãi ba mươi phần trăm, cam kết giữ vốn.'],
            ['trung_thuong_nhan_qua', 'Trúng thưởng', 'Chúc mừng bác trúng xe máy. Bác đóng phí hồ sơ để nhận giải.'],
            ['gia_vo_chuyen_nham', 'Chuyển nhầm tiền', 'Tôi chuyển nhầm cho bà, bà gửi lại vào số tài khoản này.'],
            ['doi_tien_truoc', 'Đòi đặt cọc trước', 'Nhiều người hỏi thuê lắm, bác cọc trước hai triệu em giữ phòng.'],
            ['gia_danh_ho_tro_lay_lai_tien', 'Hứa lấy lại tiền đã mất', 'Bên em lấy lại được tiền bác bị lừa, bác đóng phí hồ sơ trước.'],
          ]],
        ],
        baTen: 'Thấy giống, bạn làm ba việc',
        ba: ['Cúp máy, hoặc thôi trả lời tin.', 'Khoan chuyển tiền, khoan đọc mã, khoan cài ứng dụng.', 'Gọi cho một người nhà bằng số đã lưu từ trước.'],
        roiTen: 'Lỡ chuyển tiền rồi',
        roi: ['Gọi ngân hàng bằng số in sau thẻ, nhờ khoá thẻ, khoá ngân hàng số và tra soát.', 'Giữ lại tin nhắn, biên lai, số tài khoản bên nhận.', 'Báo công an nơi bạn ở, hoặc gọi 113.', 'Ai hứa lấy lại tiền rồi đòi phí trước là đang lừa thêm lần nữa.'],
        roiGhi: 'Làm sớm thì ngân hàng và công an dễ xử lý hơn. Không ai hứa chắc lấy lại được tiền.',
        goiTen: 'Số để gọi',
        goi: [
          ['113', 'Công an', '113'],
          ['156', 'Báo cuộc gọi lừa đảo', '156'],
          ['5656', 'Nhắn tin báo số lừa đảo, theo mẫu LD [số điện thoại] [nội dung]', ''],
          ['115', 'Cấp cứu y tế', '115'],
        ],
        goiGhi: 'Đã đối chiếu với trang chính thức ngày 28/12/2026. Số ngân hàng nằm trong ứng dụng, kèm nguồn và ngày kiểm.',
        nut: [['/', 'Kiểm một tin nhắn'], ['/gioi-thieu', 'Xem Khoan Đã giúp gì']],
      },
      'dieu-khoan': {
        ten: 'Điều khoản sử dụng',
        moTa: 'Khoan Đã làm được gì, không làm được gì, và bạn cần lưu ý gì khi dùng.',
        dan: 'Bạn dùng Khoan Đã nghĩa là đồng ý với các điều dưới đây. Nhóm viết ngắn để ai cũng đọc hết được.',
        ngay: 'Có hiệu lực từ 29/12/2026',
        linhVat: 4,
        muc: [
          ['Khoan Đã là gì', ['Một công cụ miễn phí giúp nhận ra dấu hiệu lừa đảo trong tin nhắn, ảnh, đường dẫn và lời kể. Dự án đang thử nghiệm, do một nhóm nhỏ làm.']],
          ['Kết quả để tham khảo', ['Khoan Đã có thể báo nhầm tin lành và có thể bỏ sót tin lừa. “Chưa thấy dấu hiệu rủi ro” chỉ nói về phần nội dung bạn đưa vào.', 'Quyết định cuối cùng là của bạn. Còn phân vân thì hỏi người nhà, ngân hàng hoặc công an.']],
          ['Những gì Khoan Đã không làm được', ['Không chặn được cuộc gọi hay giao dịch ngân hàng. Không lấy lại được tiền đã chuyển. Không thay cho công an, ngân hàng, luật sư hay bác sĩ.']],
          ['Khi đang gấp', ['Đừng chờ ứng dụng. Gọi 113, gọi ngân hàng bằng số in sau thẻ, hoặc gọi người nhà. Khoan Đã có thể mất mạng hoặc ngừng chạy đúng lúc đó.']],
          ['Nội dung bạn đưa vào', ['Bạn che số thẻ, mật khẩu, mã xác thực và tên người khác trước khi gửi kiểm. Chỉ gửi nội dung bạn có quyền gửi.', 'Chính sách quyền riêng tư nói rõ nội dung đi đâu và có được lưu hay không.']],
          ['AI và dịch vụ bên ngoài', ['Khoan Đã dùng dịch vụ AI của bên thứ ba để đọc tin và tìm dấu hiệu. AI có thể đọc sai. Mức cảnh báo do bộ luật cố định của Khoan Đã quyết định.', 'Khi bạn soi một đường link, tên miền được gửi đi hỏi Cloudflare, Quad9 và vài nơi khác. Danh sách đầy đủ ở Chính sách quyền riêng tư.']],
          ['Tài khoản và nối máy', ['Bạn giữ mật khẩu của mình. Chỉ nối máy với người nhà thật. Con cháu chỉ nối máy khi bố mẹ đồng ý, và bố mẹ gỡ được bất cứ lúc nào.']],
          ['Bài gửi lên Cộng đồng', ['Kể lại cách lừa, đừng nêu tên, số điện thoại hay số tài khoản của ai. Nhóm có quyền không đăng hoặc gỡ bài.']],
          ['Những việc không được làm', ['Không dùng Khoan Đã để theo dõi lén người khác, thử câu chữ lừa đảo, gửi yêu cầu hàng loạt hoặc phá máy chủ. Muốn thử bảo mật thì xem trang Liên hệ trước.']],
          ['Trách nhiệm', ['Khoan Đã được cung cấp miễn phí và đúng như hiện có, không kèm cam kết về độ chính xác hay việc chạy liên tục. Điều này không làm giảm quyền mà pháp luật Việt Nam dành cho bạn.']],
          ['Thay đổi', ['Nhóm có thể sửa hoặc ngừng dịch vụ. Sửa điều khoản thì ngày ở đầu trang đổi theo, và thay đổi lớn được ghi ở trang Có gì mới.']],
          ['Hỏi về điều khoản', [`Gửi thư tới ${EMAIL_LIEN_HE}.`]],
        ],
        nut: [['/chinh-sach-rieng-tu.html', 'Chính sách quyền riêng tư'], ['/lien-he', 'Liên hệ']],
      },
      'lien-he': {
        ten: 'Liên hệ',
        moTa: 'Góp ý, báo nhầm, yêu cầu xoá dữ liệu, báo lỗi bảo mật cho nhóm Khoan Đã.',
        dan: 'Nhóm nhỏ nên có khi vài ngày mới trả lời. Mọi thư đều về cùng một địa chỉ.',
        linhVat: 5,
        gapTen: 'Đang bị lừa, hoặc vừa chuyển tiền?',
        gap: 'Đừng viết thư. Gọi 113 và gọi ngân hàng bằng số in sau thẻ.',
        gapNut: 'Gọi 113',
        gapXem: 'Xem các bước cần làm',
        o: [
          ['', 'hoi', 'Góp ý, báo lỗi', 'Chỗ nào khó đọc, khó bấm hay chạy sai. Kèm tên máy và ảnh chụp màn hình càng tốt.', 'Góp ý Khoan Đã', 'Viết góp ý'],
          ['', 'tim', 'Báo nhầm hoặc bỏ sót', 'Tin lành bị báo nguy hiểm, hay tin lừa mà Khoan Đã im. Bạn xoá tên, số điện thoại, số tài khoản trước khi gửi.', 'Khoan Đã báo nhầm hoặc bỏ sót', 'Gửi tin để xem lại'],
          ['', 'khoa', 'Dữ liệu của bạn', 'Yêu cầu xem hoặc xoá dữ liệu trên máy chủ. Nói rõ bạn dùng tài khoản nào, đừng gửi mật khẩu.', 'Yêu cầu về dữ liệu cá nhân', 'Gửi yêu cầu'],
          ['bao-mat', 'khien', 'Lỗi bảo mật', 'Kể các bước để nhóm thấy lại lỗi. Đừng mở dữ liệu của người khác, đừng làm nghẽn máy chủ, và cho nhóm thời gian sửa trước khi công bố.', 'Lỗi bảo mật Khoan Đã', 'Báo lỗi bảo mật'],
          ['', 'nha', 'Hợp tác, báo chí', 'Trường học, tổ dân phố, ngân hàng, toà soạn muốn dùng thử hoặc hỏi thêm.', 'Hợp tác với Khoan Đã', 'Viết cho nhóm'],
        ],
        thuNhan: 'Địa chỉ thư',
        giaTen: 'Nhận ra người mạo danh Khoan Đã',
        gia: ['Khoan Đã không gọi điện cho bạn trước.', 'Khoan Đã không hỏi mật khẩu, mã xác thực, số thẻ.', 'Khoan Đã không thu tiền và không nhắn đường dẫn tải ứng dụng.'],
        nut: [['/gioi-thieu', 'Xem trang giới thiệu']],
      },
      'cap-nhat': {
        ten: 'Có gì mới',
        moTa: 'Những thay đổi của Khoan Đã, mới nhất ở trên.',
        dan: 'Thay đổi lớn của ứng dụng, bộ luật và bản Android. Mới nhất ở trên.',
        linhVat: 1,
        hienTen: 'Bộ luật đang chạy',
        hienApk: 'Bản Android đang phát',
        hienSo: 'Xem số đo của bộ luật',
        moc: [
          ['30/12/2026', 'Bớt sót tin lừa, bớt báo oan lời dặn', '4.2.0', ['Bắt thêm: đòi trả nợ kèm đường link rút gọn, rao làm bằng cấp và giấy tờ, xưng công an rồi nói “không phải lừa đảo”, mồi nhận tiền trên trang lạ.', 'Lời công an cảnh báo, ví dụ “đọc mã OTP cho người lạ sẽ mất tiền”, không còn bị báo “Nguy hiểm cao”.', 'Sửa lỗi tin viết không dấu đôi khi bị coi nhầm là chuyện kể lại.', 'Trợ lý trò chuyện trả lời đúng điều được hỏi hơn, và giục gọi ngân hàng ngay khi nghe đã lỡ chuyển tiền.']],
          ['30/12/2026', 'Nhận ra thêm cách dẫn dắt qua điện thoại', '4.1.0', ['Bộ luật nhận thêm: chỉ từng nút trong ứng dụng ngân hàng, bảo quay mặt trước máy, cử người đến nhà lấy tiền, trúng suất phải đặt cọc, bảo bấm mã chuyển cuộc gọi, dạy cách trả lời ngân hàng.', 'Chép lời ghi âm nhanh và đúng hơn.', 'Bắt thêm câu mượn lời cảnh báo để xin mã, ví dụ “công an cảnh báo lừa đảo nên anh cho em xin mã OTP”.', 'Đổi AI dự phòng để ảnh chụp tin nhắn vẫn có AI đọc.', 'Trên tin nhắn chữ, số tin lừa bắt được gần như không đổi.']],
          ['29/12/2026', 'Thêm lớp quét thứ hai', '4.0.0', ['Khi bộ luật và AI đều chưa thấy gì, máy so thêm cách viết với các tin lừa đã biết.', 'Lớp này chỉ thêm cảnh báo ở mức Nghi ngờ, không bao giờ hạ mức.', 'Bớt được nhiều tin lừa bị lọt. Đổi lại, tin lành bị báo nhầm nhiều hơn một chút.']],
          ['29/12/2026', 'Nhận thêm nhiều kiểu lừa mới', '3.9.0', ['Bộ luật nhận thêm: vay phải đóng phí trước, làm giấy tờ chui, doạ tung ảnh, đa cấp, mẫu nhí, đi làm nước ngoài, chuyển nhầm tiền.', 'Tin lành bị báo nhầm nhiều hơn một chút.']],
          ['29/12/2026', 'Đọc tin theo ý, chấm nhanh hơn', '3.8.0', ['Bộ luật xét các ý đứng gần nhau, nên kẻ lừa đổi câu chữ thì khó lọt hơn.', 'Bắt thêm tin lừa. Đổi lại, tin lành bị báo nhầm nhiều hơn một chút.', 'Tin dài được chấm nhanh gần gấp đôi.']],
          ['29/12/2026', 'Dùng cho mọi lứa tuổi, có số liệu thật', '', ['Chọn được cách xưng hô: bác và cháu, hoặc bạn và Khoan Đã.', 'Trang Số liệu thật có nguồn, kèm tin mới trên báo.', 'Thêm trang Trợ giúp, Tình trạng hệ thống và Dùng được cho nhiều người.']],
          ['29/12/2026', 'Soi đường link, giao diện máy tính', '', ['Soi đường link: hỏi ba nơi giữ danh sách trang lừa, xem tuổi tên miền và chủ thật của địa chỉ.', 'Trang chủ, màn cảnh báo và các màn khác xếp lại cho màn hình lớn.', 'Thêm trang Kiểu lừa hay gặp, Về Khoan Đã, Điều khoản, Liên hệ.']],
          ['28/12/2026', 'Nhận ra tin lừa nước ngoài', '3.7.0', ['Bộ luật đọc sơ lược mười thứ tiếng, trong đó có tiếng Trung, Hàn, Nhật, Thái và Khmer.', 'Tin tiếng Việt gõ không dấu được đọc đúng nghĩa hơn.', 'Thêm mười hai dấu hiệu, bớt báo nhầm tin lành.']],
          ['27/12/2026', 'Quét mã QR và cấp cứu khi vừa bị lừa', '2.4.0', ['Đọc mã QR ngay trên máy, không tự mở đường dẫn.', 'Các bước cần làm trong giờ đầu sau khi lỡ chuyển tiền.', 'Soi ảnh biên lai để tìm chỗ mâu thuẫn.']],
          ['29/11/2026', 'Hướng dẫn cho lần mở đầu tiên', '', ['Bố mẹ và con cháu có hướng dẫn riêng, kèm chế độ dùng thử.', 'Đưa tệp ghi âm vào để chuyển thành chữ rồi kiểm.']],
          ['03/10/2026', 'Báo cho con ở ba mức', '', ['Máy con nhận được mức cảnh báo, không nhận nội dung tin.', 'Không báo được qua mạng thì máy bố mẹ nhắn SMS, nếu bố mẹ đã bật mục này.', 'Bản Android 1.7.']],
          ['24/09/2026', 'Bản Android và trang giới thiệu', '', ['Bản Android ký bằng khoá riêng của nhóm.', 'Có trang giới thiệu và chính sách quyền riêng tư.', 'Bộ luật chấm mức cao khi có người đòi đọc mã, mã PIN hay số thẻ.']],
          ['23/09/2026', 'Nhờ con xem trước khi chuyển tiền', '', ['Chìa khoá thứ hai: khoản lớn cho người nhận mới thì hỏi con. Mục này tắt sẵn.', 'Số tổng đài ngân hàng chỉ hiện sau khi có người duyệt.']],
          ['22/09/2026', 'Nối máy bố mẹ với con cháu', '', ['Ghép hai máy bằng mã sáu số.', 'Sau cảnh báo có một việc cụ thể để làm tiếp.']],
        ],
        luatNhan: 'Bộ luật',
        nut: [['/transparency', 'Xem số đo'], ['/lien-he', 'Báo lỗi cho nhóm']],
      },
      404: {
        ten: 'Không có trang này',
        moTa: 'Địa chỉ này không có trên Khoan Đã.',
        dan: 'Địa chỉ có thể gõ sai, hoặc trang đã đổi chỗ. Nếu có ai nhắn cho bạn đường dẫn này, bạn khoan làm theo và mở Khoan Đã để kiểm.',
        linhVat: 3,
        nut: [['/', 'Mở Khoan Đã'], ['/kieu-lua', 'Kiểu lừa hay gặp'], ['/lien-he', 'Liên hệ']],
      },
    },
  },
  en: {
    nhayNoiDung: 'Skip to main content',
    menuNhan: 'Pages',
    menu: [['/gioi-thieu', 'Introduction'], ['/kieu-lua', 'Common scams'], ['/so-lieu', 'Figures'], ['/tro-giup', 'Help'], ['/ve-chung-toi', 'About'], ['/lien-he', 'Contact']],
    menuMo: 'Open the list of pages',
    doiNgonNgu: 'Tiếng Việt',
    doiNgonNguNhan: 'Read this page in Vietnamese',
    veDau: 'Khoan Đã, go to the introduction',
    moApp: 'Open Khoan Đã',
    trang: {
      've-chung-toi': {
        ten: 'About Khoan Đã',
        moTa: 'Who makes Khoan Đã, why, what exists today and what does not.',
        dan: 'Scammers need you rushed, and they need you alone. Khoan Đã holds you for 60 seconds and prompts you to call someone you trust. It began with calls to our parents and is now for every age.',
        linhVat: 2,
        aiTieuDe: 'Who makes it',
        ai: [
          'A small team builds Khoan Đã as an entry for NextGen 2026. It is not a company yet.',
          'The team has no partnership with any bank, police force or agency. Anyone who claims to represent Khoan Đã and asks for money or codes is an impostor.',
        ],
        giuTieuDe: 'Four things we hold to',
        giu: [
          ['khien', 'Fixed rules set the level', 'The AI only points out signals in a message. A written rule set decides the warning level, and the AI cannot lower it.'],
          ['mat', 'We say what was not checked', 'If a picture cannot be read, the result says so in the same text size as the verdict.'],
          ['di', 'There is always a way out', 'Every warning screen has a button to say you are fine and go back.'],
          ['quangCao', 'No ads', 'No data sales, no scores, no games to keep people coming back.'],
        ],
        dauTieuDe: 'Where the project stands',
        coTen: 'Exists today',
        co: ['Web and Android versions, in Vietnamese and English', 'Rule set {luat}, with published measurements', 'Linking a parent’s phone with a child’s phone', 'Bank hotlines listed with source and date checked'],
        chuaTen: 'Does not exist yet',
        chua: ['Wide trials with older adults outside the family', 'A Google Play or App Store release', 'Partnerships with banks or police', 'Any ability to block calls or bank transfers'],
        nut: [['/transparency', 'See the measurements'], ['/lien-he', 'Contact the team']],
      },
      'kieu-lua': {
        ten: 'Common scams',
        moTa: 'Eighteen phone and message scams common in Vietnam: what the scammer says, and the fact to remember.',
        dan: 'Read this together once, on a quiet day. Each card has a line scammers use and one fact to remember.',
        linhVat: 3,
        ghiMau: 'The sample lines were written by the team. None is copied from anyone’s messages.',
        nhoTen: 'The fact',
        nhom: [
          ['Posing as an office or company', [
            ['gia_danh_cong_an', 'Posing as police', 'Your account is linked to a case. Transfer the money so we can inspect it.'],
            ['gia_danh_ngan_hang', 'Posing as your bank', 'Your card is about to be locked. Read me the code we just sent so I can keep it open.'],
            ['gia_danh_co_quan_thue', 'Posing as the tax office', 'You still owe land tax. Pay into this account today.'],
            ['gia_danh_dich_vu_thiet_yeu', 'Posing as a utility', 'Your power will be cut. Tap here to install the app and pay.'],
            ['gia_danh_giao_hang', 'Posing as a courier', 'I left your parcel at the gate. Please transfer the money.'],
            ['gia_danh_ho_tro_ky_thuat', 'Posing as tech support', 'Your phone has a virus. Let me control it and fix it for you.'],
          ]],
          ['Posing as someone close', [
            ['gia_danh_nguoi_than', 'A voice like your child', 'Mum, I am stuck. Please send me ten million right away.'],
            ['bao_tin_nguoi_than_gap_nan', 'Your child had an accident', 'Your son is in emergency care. Pay now or they cannot operate.'],
            ['tai_khoan_nguoi_than_bi_chiem', 'A friend’s account asks for a loan', 'My bank app is down. Send five million for me, I will pay you back tonight.'],
            ['nguoi_la_lam_quen', 'A new phone number', 'Mum, save my new number. I dropped my old phone in water.'],
            ['lua_tinh_cam', 'An online romance asks for money', 'I sent you a gift. Could you pay the customs fee for me?'],
            ['tong_tien_hinh_anh', 'Threats to leak a photo or clip', 'Pay, or your whole family sees this clip tonight.'],
          ]],
          ['Money as bait', [
            ['gia_danh_tuyen_dung', 'Easy work, high pay', 'Tap like from home and earn every day. Top up first to get your tasks.'],
            ['du_dau_tu_loi_nhuan_cao', 'High-return investment', 'Put in fifty million, earn thirty percent a month, capital guaranteed.'],
            ['trung_thuong_nhan_qua', 'You won a prize', 'Congratulations, you won a motorbike. Pay the paperwork fee to claim it.'],
            ['gia_vo_chuyen_nham', 'A mistaken transfer', 'I sent you money by mistake. Return it to this account.'],
            ['doi_tien_truoc', 'Deposit first', 'Many people want this room. Send two million now and I will hold it.'],
            ['gia_danh_ho_tro_lay_lai_tien', 'Promises to recover lost money', 'We can recover what you lost. Pay the case fee first.'],
          ]],
        ],
        baTen: 'If it looks similar, do three things',
        ba: ['Hang up, or stop replying.', 'Do not send money, read out codes or install anything yet.', 'Call a family member on the number you already saved.'],
        roiTen: 'Already sent the money',
        roi: ['Call your bank on the number printed on your card. Ask them to lock the card and online banking and to trace the transfer.', 'Keep the messages, the receipt and the receiving account number.', 'Report to your local police, or call 113.', 'Anyone who promises to recover the money for a fee is running a second scam.'],
        roiGhi: 'Acting early makes it easier for the bank and police to work on it. Nobody can promise the money will come back.',
        goiTen: 'Numbers to call, in Vietnam',
        goi: [
          ['113', 'Police', '113'],
          ['156', 'Report scam calls', '156'],
          ['5656', 'Text to report a scam number, in the form LD [phone number] [details]', ''],
          ['115', 'Medical emergency', '115'],
        ],
        goiGhi: 'Compared with official pages on 28 December 2026. Bank hotlines are inside the app, with their source and date checked.',
        nut: [['/', 'Check a message'], ['/gioi-thieu', 'See how Khoan Đã helps']],
      },
      'dieu-khoan': {
        ten: 'Terms of use',
        moTa: 'What Khoan Đã can do, what it cannot do, and what to keep in mind when using it.',
        dan: 'By using Khoan Đã you agree to the points below. We kept them short so that everyone can read them all.',
        ngay: 'Effective 29 December 2026',
        linhVat: 4,
        muc: [
          ['What Khoan Đã is', ['A free tool that helps people notice scam signals in messages, pictures, links and spoken accounts. It is a trial project run by a small team.']],
          ['Results are for reference', ['Khoan Đã can flag a harmless message and can miss a scam. “No clear risk signals found” covers only the content you provided.', 'The final decision is yours. If in doubt, ask your family, your bank or the police.']],
          ['What Khoan Đã cannot do', ['It cannot block calls or bank transfers. It cannot return money already sent. It does not replace the police, a bank, a lawyer or a doctor.']],
          ['In an emergency', ['Do not wait for the app. Call 113, call your bank on the number printed on your card, or call family. Khoan Đã may be offline at that very moment.']],
          ['Content you submit', ['Cover card numbers, passwords, one-time codes and other people’s names before you check something. Submit only content you have the right to submit.', 'The privacy policy explains where content goes and whether it is stored.']],
          ['AI and outside services', ['Khoan Đã uses a third-party AI service to read messages and find signals. The AI can be wrong. The warning level is set by Khoan Đã’s fixed rules.', 'When you check a link, its domain name is sent to Cloudflare, Quad9 and a few other services. The privacy policy has the full list.']],
          ['Accounts and linked phones', ['Keep your password to yourself. Link phones only with real family. Link a parent’s phone only with their agreement; they can remove the link at any time.']],
          ['Posts to the Community', ['Describe the method. Leave out names, phone numbers and account numbers. The team may decline or remove a post.']],
          ['What is not allowed', ['Do not use Khoan Đã to monitor someone in secret, to test scam wording, to send bulk requests or to attack the server. For security testing, read the Contact page first.']],
          ['Responsibility', ['Khoan Đã is provided free and as it is, with no commitment on accuracy or uptime. This does not reduce the rights you have under Vietnamese law.']],
          ['Changes', ['The team may change or stop the service. When the terms change, the date at the top changes too, and larger changes are listed on the What is new page.']],
          ['Questions about these terms', [`Write to ${EMAIL_LIEN_HE}.`]],
        ],
        nut: [['/chinh-sach-rieng-tu.html', 'Privacy policy'], ['/lien-he', 'Contact']],
      },
      'lien-he': {
        ten: 'Contact',
        moTa: 'Send feedback, report a wrong result, ask for data deletion or report a security issue.',
        dan: 'We are a small team, so a reply can take a few days. All mail goes to the same address.',
        linhVat: 5,
        gapTen: 'Being scammed now, or just sent money?',
        gap: 'Do not write to us. In Vietnam, call 113 and call your bank on the number printed on your card.',
        gapNut: 'Call 113',
        gapXem: 'See the steps to take',
        o: [
          ['', 'hoi', 'Feedback and bugs', 'Anything hard to read, hard to press or broken. Your phone model and a screenshot help.', 'Khoan Đã feedback', 'Send feedback'],
          ['', 'tim', 'Wrong result', 'A harmless message flagged as dangerous, or a scam we missed. Remove names, phone and account numbers before sending.', 'Khoan Đã wrong result', 'Send the message'],
          ['', 'khoa', 'Your data', 'Ask to see or delete data on our server. Tell us which account you use. Do not send your password.', 'Personal data request', 'Send a request'],
          ['bao-mat', 'khien', 'Security issues', 'Describe the steps so we can see the issue. Do not open other people’s data, do not overload the server, and give us time to fix it before you publish.', 'Khoan Đã security issue', 'Report an issue'],
          ['', 'nha', 'Partners and press', 'Schools, neighbourhood groups, banks and newsrooms who want to try it or learn more.', 'Working with Khoan Đã', 'Write to the team'],
        ],
        thuNhan: 'Email address',
        giaTen: 'Spotting a fake Khoan Đã',
        gia: ['Khoan Đã never calls you first.', 'Khoan Đã never asks for passwords, one-time codes or card numbers.', 'Khoan Đã never charges money and never texts a download link.'],
        nut: [['/gioi-thieu', 'See the introduction']],
      },
      'cap-nhat': {
        ten: 'What is new',
        moTa: 'Changes to Khoan Đã, newest first.',
        dan: 'Larger changes to the app, the rule set and the Android version. Newest first.',
        linhVat: 1,
        hienTen: 'Rule set in use',
        hienApk: 'Android version available',
        hienSo: 'See how the rules measure',
        moc: [
          ['30/12/2026', 'Fewer missed scams, fewer false alarms on advice', '4.2.0', ['Now catches: a debt demand with a shortened link, offers to make fake degrees and ID papers, someone claiming to be police who says it is “not a scam”, and cash bait on odd websites.', 'Police advice such as “if you read your code to a stranger you will lose money” is no longer marked high risk.', 'Fixed: messages typed without Vietnamese accents were sometimes mistaken for someone retelling a story.', 'The chat assistant answers the question asked, and urges a call to the bank when money has already been sent.']],
          ['30/12/2026', 'Recognises more phone-call tactics', '4.1.0', ['New patterns in Vietnamese: being walked through a banking app button by button, turning your face to the camera, a courier collecting cash, a prize that needs a deposit, dialling a call-forwarding code, and being told what to say to the bank.', 'Recordings are written out faster and more accurately.', 'Catches requests for a code that borrow the wording of a scam warning.', 'A new backup AI model, so screenshots are still read by AI.', 'On text messages, the number of scams caught is almost unchanged.']],
          ['29/12/2026', 'A second scan', '4.0.0', ['When neither the rules nor the AI see anything, the wording is compared with known scam messages.', 'This scan can only add a Suspicious warning. It never lowers a result.', 'Far fewer scams slip through. In exchange, slightly more harmless messages are flagged.']],
          ['29/12/2026', 'Recognises more kinds of scams', '3.9.0', ['New patterns: loans that ask for a fee first, off-the-books paperwork, threats to leak photos, pyramid schemes, child casting, jobs abroad, mistaken transfers.', 'Slightly more harmless messages are flagged.']],
          ['29/12/2026', 'Reads ideas, not just phrases', '3.8.0', ['The rules look at ideas that appear close together, so rewording a scam helps it less.', 'More scams are caught. In exchange, slightly more harmless messages are flagged.', 'Long messages are checked almost twice as fast.']],
          ['29/12/2026', 'For every age, with real figures', '', ['In Vietnamese you can choose how Khoan Đã addresses you.', 'A Real figures page with sources and fresh headlines.', 'New pages: Help, System status and Accessibility.']],
          ['29/12/2026', 'Link checks and a computer layout', '', ['Check a link: three scam-site lists are asked, with the domain’s age and the real owner of the address.', 'Home, the warning screen and the rest are arranged for large screens.', 'New pages: Common scams, About, Terms and Contact.']],
          ['28/12/2026', 'Scam messages in other languages', '3.7.0', ['The rules take a first look at ten languages, including Chinese, Korean, Japanese, Thai and Khmer.', 'Vietnamese typed without accents is read more accurately.', 'Twelve new signals and fewer false alarms on harmless messages.']],
          ['27/12/2026', 'QR codes and first aid after a scam', '2.4.0', ['QR codes are read on the device and links are never opened.', 'Steps to take in the first hour after sending money.', 'Receipt pictures are checked for contradictions.']],
          ['29/11/2026', 'A guide for first use', '', ['Parents and children each get their own guide, with a practice mode.', 'Upload a voice recording to turn it into text and check it.']],
          ['03/10/2026', 'Family alerts at three levels', '', ['The child’s phone gets the warning level, never the message.', 'If the online alert fails, the parent’s phone can text instead, if the parent switched that on.', 'Android version 1.7.']],
          ['24/09/2026', 'Android version and introduction page', '', ['The Android version is signed with the team’s own key.', 'Introduction page and privacy policy published.', 'The rules rate it high when someone demands a code, PIN or card number.']],
          ['23/09/2026', 'Ask your child before a transfer', '', ['Second key: a large amount to a new payee asks your child first. Off by default.', 'Bank hotlines appear only after a person has reviewed them.']],
          ['22/09/2026', 'Linking parents and children', '', ['Two phones link with a six-digit code.', 'Each warning ends with one specific thing to do next.']],
        ],
        luatNhan: 'Rule set',
        nut: [['/transparency', 'See the measurements'], ['/lien-he', 'Report a bug']],
      },
      404: {
        ten: 'This page does not exist',
        moTa: 'There is no such address on Khoan Đã.',
        dan: 'The address may be mistyped, or the page has moved. If someone sent you this link, hold off and open Khoan Đã to check it.',
        linhVat: 3,
        nut: [['/', 'Open Khoan Đã'], ['/kieu-lua', 'Common scams'], ['/lien-he', 'Contact']],
      },
    },
  },
};

/** Câu sự thật theo kiểu lừa, chép từ SU_THAT_THEO_HO ở src/catalog.ts (test giữ hai nơi khớp nhau). */
const SU_THAT = {
  gia_danh_cong_an: ['Công an không làm việc vụ án qua điện thoại, và không bảo ai chuyển tiền để kiểm tra.', 'Police do not handle cases over the phone, and never ask anyone to transfer money to be checked.'],
  gia_danh_ngan_hang: ['Ngân hàng không bao giờ hỏi mật khẩu hay mã OTP của bác.', 'Banks never ask for your password or one-time code.'],
  gia_danh_co_quan_thue: ['Cơ quan thuế không thu thuế vào tài khoản cá nhân của ai.', 'Tax offices do not collect tax into anyone’s personal account.'],
  gia_danh_dich_vu_thiet_yeu: ['Bên điện, nước, nhà mạng không cần bác cài ứng dụng từ đường dẫn trong tin nhắn.', 'Power, water and phone companies do not need you to install an app from a link in a message.'],
  gia_danh_giao_hang: ['Không đặt hàng thì bác không phải trả đồng nào.', 'If you did not order it, you owe nothing.'],
  gia_danh_ho_tro_ky_thuat: ['Hãng máy không tự gọi tới để báo máy bác có vi-rút.', 'Device makers do not call you out of the blue about a virus.'],
  gia_danh_nguoi_than: ['Giọng nói và hình ảnh đều làm giả được. Bác gọi lại số cũ của người đó.', 'Voices and video can be faked. Call that person back on the number you already have.'],
  bao_tin_nguoi_than_gap_nan: ['Bệnh viện cấp cứu trước, không chờ người nhà chuyển tiền rồi mới cứu.', 'Hospitals give emergency care first. They do not wait for a transfer.'],
  tai_khoan_nguoi_than_bi_chiem: ['Người khác có thể đang cầm tài khoản Zalo, Facebook của người quen mà nhắn cho bác.', 'Someone else may be using your friend’s Zalo or Facebook account to message you.'],
  nguoi_la_lam_quen: ['Ai báo đổi số thì bác gọi lại số cũ đã lưu. Người quen thật sẽ không phiền vì chuyện đó.', 'If someone says they have a new number, call the old one you saved. A real friend will not mind.'],
  lua_tinh_cam: ['Chưa gặp mặt lần nào mà đã hỏi tiền thì bác khoan đưa, dù lý do nghe rất thương.', 'If you have never met and they ask for money, hold off, however touching the story.'],
  tong_tien_hinh_anh: ['Trả một lần rồi họ thường đòi tiếp. Bác giữ tin nhắn lại để báo công an.', 'Paying once usually brings more demands. Keep the messages and report to the police.'],
  gia_danh_tuyen_dung: ['Đi làm là được trả tiền, không phải nộp tiền trước.', 'A job pays you. You do not pay first.'],
  du_dau_tu_loi_nhuan_cao: ['Không có chỗ nào vừa lãi cao vừa chắc chắn giữ được vốn.', 'No investment offers both high returns and guaranteed capital.'],
  trung_thuong_nhan_qua: ['Quà tặng thật không bắt bác chuyển tiền trước cho người lạ.', 'A real gift does not require you to send money to a stranger first.'],
  gia_vo_chuyen_nham: ['Chuyển nhầm thật thì ngân hàng đứng ra xử lý. Bác không phải tự chuyển lại.', 'For a real mistaken transfer, the banks sort it out. You do not have to send it back yourself.'],
  doi_tien_truoc: ['Tiền cọc đã chuyển cho người lạ thì rất khó đòi lại.', 'A deposit sent to a stranger is very hard to get back.'],
  gia_danh_ho_tro_lay_lai_tien: ['Công an không thu phí để tìm lại tiền cho người bị lừa.', 'Police do not charge a fee to look for money lost in a scam.'],
};

/** Phần riêng của các trang này; nền chung mượn từ trang giới thiệu. */
const CSS_RIENG = `
body{min-height:100vh;display:flex;flex-direction:column}
main{flex:1}
.tt-dau{margin-top:-92px;padding:148px 0 56px;background:var(--luoi-trang),linear-gradient(120deg,var(--tim-1),var(--tim-2) 60%,#bda0f5);background-size:26px 26px,26px 26px,auto}
.tt-dau .khung{display:grid;gap:28px;align-items:center}
@media (min-width:720px){.tt-dau .khung{grid-template-columns:1fr 220px;gap:48px}}
.tt-dau h1{font-size:clamp(2.1rem,5vw,3.4rem);color:var(--muc-dam);line-height:1.25}
.tt-dau p{margin-top:16px;font-size:1.2rem;max-width:46ch}
.tt-dau .tt-ngay{font-size:1rem;font-weight:700}
.tt-dau img{width:200px;justify-self:end}
@media (max-width:719px){.tt-dau{padding-top:128px}.tt-dau img{display:none}}
.tt-dau .hang-nut{margin-top:28px}
.tt{padding:64px 0}
.tt+.tt{padding-top:0}
.tt h2{font-size:clamp(1.5rem,3vw,2.1rem);color:var(--muc-dam);margin-bottom:24px}
.tt-luoi{display:grid;gap:20px}
@media (min-width:680px){.tt-luoi{grid-template-columns:1fr 1fr}.tt-luoi.bon{grid-template-columns:1fr 1fr}}
@media (min-width:1000px){.tt-luoi{grid-template-columns:repeat(3,1fr)}.tt-luoi.bon{grid-template-columns:repeat(4,1fr)}.tt-luoi.hai{grid-template-columns:1fr 1fr}}
.tt-o{background:var(--giay);border-radius:var(--bo);padding:26px;box-shadow:var(--bong-nho);display:flex;flex-direction:column;gap:12px}
.tt-o h3{font-size:1.2rem;color:var(--muc-dam)}
.tt-o p{color:var(--muc)}
.tt-o .vong{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:var(--tim-nhat);color:var(--tim)}
.tt-o .nut{margin-top:auto;width:100%;padding-inline:16px}
.tt-o ul,.tt-o ol{margin:0;padding-left:1.25em;display:grid;gap:10px}
.tt-o .loi{background:var(--tim-nen);border-radius:18px;padding:14px 16px;font-style:normal}
.tt-o .loi::before{content:"“"}.tt-o .loi::after{content:"”"}
.tt-o .dung b{display:block;color:#166534}
.tt-dam{background:var(--muc-dam);color:var(--dem-chu)}
.tt-dam h2,.tt-dam h3,.tt-dam p{color:#fff}
.tt-gap{background:#7f1d1d}
.tt-gap .nut{width:auto;margin:0}
.tt-gap .hang-nut{margin-top:6px}
.tt-so{font-size:2.2rem;font-weight:700;line-height:1.25;color:var(--muc-dam);font-variant-numeric:tabular-nums}
a.tt-so{display:inline-flex;align-items:center;min-height:var(--cham-chinh);text-underline-offset:6px}
.tt-ghi{margin-top:18px;color:var(--muc-phu)}
.tt-moc time,.tt-moc .luat{font-weight:700;color:var(--tim)}
.tt-moc .hang{display:flex;flex-wrap:wrap;gap:4px 14px}
.tt-thu{font-weight:700;overflow-wrap:anywhere}
`;

for (const l of ['vi', 'en']) Object.assign(CHU[l].trang, CHU_DU_LIEU[l]);

const TEN_TRANG = ['kieu-lua', 've-chung-toi', 'cap-nhat', 'lien-he', 'dieu-khoan', ...TEN_TRANG_DU_LIEU];

const o = (trong, lop = '') => `<div class="tt-o${lop}">${trong}</div>`;
const ds = (muc, the = 'ul') => `<${the}>${muc.map((m) => `<li>${esc(m)}</li>`).join('')}</${the}>`;
const khoi = (ten, trong, neo = '') => `<section class="tt"${neo ? ` id="${neo}"` : ''}><div class="khung">${ten ? `<h2>${esc(ten)}</h2>` : ''}${trong}</div></section>`;

/** Điểm nhảy tới ba nhóm kiểu lừa; mục "Dùng cho ai" ở trang giới thiệu trỏ vào đây. */
const NEO_NHOM_LUA = ['co-quan', 'nguoi-quen', 'tien'];

const THAN = {
  've-chung-toi': (p) => khoi(p.giuTieuDe, `<div class="tt-luoi bon">${p.giu.map(([bt, ten, mo]) => o(`<span class="vong">${BT[bt]}</span><h3>${esc(ten)}</h3><p>${esc(mo)}</p>`)).join('')}</div>`)
    + khoi(p.dauTieuDe, `<div class="tt-luoi">${o(`<h3>${esc(p.coTen)}</h3>${ds(p.co.map((x) => x.replace('{luat}', RULE_VERSION)))}`)}${o(`<h3>${esc(p.chuaTen)}</h3>${ds(p.chua)}`)}${o(`<h3>${esc(p.aiTieuDe)}</h3>${p.ai.map((x) => `<p>${esc(x)}</p>`).join('')}`, ' tt-dam')}</div>`),

  'kieu-lua': (p, l) => p.nhom.map(([ten, muc], i) => khoi(ten, `<div class="tt-luoi">${muc.map(([ho, dau, loi]) => o(`<h3>${esc(dau)}</h3><p class="loi">${esc(loi)}</p><p class="dung"><b>${esc(p.nhoTen)}</b>${esc(SU_THAT[ho][l === 'en' ? 1 : 0])}</p>`)).join('')}</div>${i === p.nhom.length - 1 ? `<p class="tt-ghi">${esc(p.ghiMau)}</p>` : ''}`, NEO_NHOM_LUA[i])).join('')
    + `<section class="tt" id="lam-gi"><div class="khung"><div class="tt-luoi hai">${o(`<h2>${esc(p.baTen)}</h2>${ds(p.ba, 'ol')}`)}${o(`<h2>${esc(p.roiTen)}</h2>${ds(p.roi, 'ol')}<p>${esc(p.roiGhi)}</p>`, ' tt-dam')}</div></div></section>`
    + khoi(p.goiTen, `<div class="tt-luoi bon">${p.goi.map(([so, mo, tel]) => o(`${tel ? `<a class="tt-so" href="tel:${tel}">${so}</a>` : `<span class="tt-so">${so}</span>`}<p>${esc(mo)}</p>`)).join('')}</div><p class="tt-ghi">${esc(p.goiGhi)}</p>`),

  'dieu-khoan': (p) => khoi('', `<div class="tt-luoi hai">${p.muc.map(([ten, doan], i) => o(`<h2 style="font-size:1.25rem;margin:0">${i + 1}. ${esc(ten)}</h2>${doan.map((d) => `<p>${esc(d)}</p>`).join('')}`)).join('')}</div>`),

  'lien-he': (p, l) => khoi('', `<div class="tt-luoi">${o(`<h2 style="margin:0">${esc(p.gapTen)}</h2><p>${esc(p.gap)}</p><div class="hang-nut"><a class="nut nut-phu" href="tel:113">${esc(p.gapNut)}</a><a class="nut nut-phu" href="${duongNeo('/kieu-lua', l, 'lam-gi')}">${esc(p.gapXem)}</a></div>`, ' tt-dam tt-gap')}${p.o.map(([neo, bt, ten, mo, chuDe, nut]) => `<div class="tt-o"${neo ? ` id="${neo}"` : ''}><span class="vong">${BT[bt]}</span><h2 style="font-size:1.2rem;margin:0">${esc(ten)}</h2><p>${esc(mo)}</p><a class="nut nut-phu" href="${esc(thu(chuDe))}">${esc(nut)}</a></div>`).join('')}</div>`)
    + khoi('', `<div class="tt-luoi hai">${o(`<h2 style="margin:0">${esc(p.giaTen)}</h2>${ds(p.gia)}`)}${o(`<h2 style="margin:0">${esc(p.thuNhan)}</h2><p class="tt-thu"><a href="mailto:${EMAIL_LIEN_HE}">${EMAIL_LIEN_HE}</a></p>`)}</div>`),

  'cap-nhat': (p, l, { phienBanApk } = {}) => khoi('', `<div class="tt-luoi hai">${o(`<h2 style="font-size:1.2rem;margin:0">${esc(p.hienTen)}</h2><span class="tt-so">${RULE_VERSION}</span><a class="link-lon" href="${duong('/transparency', l)}">${esc(p.hienSo)}</a>`)}${phienBanApk ? o(`<h2 style="font-size:1.2rem;margin:0">${esc(p.hienApk)}</h2><span class="tt-so">${esc(phienBanApk)}</span><a class="link-lon" href="${duongNeo('/gioi-thieu', l, 'android')}">${esc(l === 'en' ? 'How to install' : 'Cách cài')}</a>`) : ''}</div>`)
    + khoi('', `<div class="tt-luoi hai tt-moc">${p.moc.map(([ngay, ten, luat, muc]) => o(`<div class="hang"><time datetime="${ngay.split('/').reverse().join('-')}">${esc(ngay)}</time>${luat ? `<span class="luat">${esc(p.luatNhan)} ${esc(luat)}</span>` : ''}</div><h2 style="font-size:1.25rem;margin:0">${esc(ten)}</h2>${ds(muc)}`)).join('')}</div>`),

  404: () => '',
  ...THAN_DU_LIEU,
};

/** Dữ liệu cho máy tìm kiếm. Là khối dữ liệu, không phải script chạy, nên CSP `script-src 'self'` không chặn. */
const duLieuMayTim = (ten, p, l) => JSON.stringify({
  '@context': 'https://schema.org',
  '@type': { 've-chung-toi': 'AboutPage', 'lien-he': 'ContactPage', 'tro-giup': 'FAQPage' }[ten] || 'WebPage',
  ...(ten === 'tro-giup' ? { mainEntity: p.nhom.flatMap(([, , , hoi]) => hoi.map(([h, d]) => ({ '@type': 'Question', name: h, acceptedAnswer: { '@type': 'Answer', text: d } }))) } : {}),
  name: p.ten,
  description: p.moTa,
  url: GOC_WEB + duong(`/${ten}`, l),
  inLanguage: l,
  isPartOf: { '@type': 'WebSite', name: 'Khoan Đã', url: `${GOC_WEB}/` },
}).replace(/</g, '\\u003c');

/** Đầu trang dùng chung. `duongNay` là null ở trang 404: không có bản dịch nào để chuyển sang. */
/** Danh sách trang cho màn hẹp: `<details>` thật nên mở được cả khi không có JS. Trang giới thiệu dùng chung. */
function dungMenuNho(l, duongNay) {
  const c = CHU[l];
  return `<details class="menu-nho"><summary aria-label="${esc(c.menuMo)}"><svg class="bt" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></summary><nav aria-label="${esc(c.menuNhan)}">${[['/', c.moApp], ...c.menu].map(([d, chu]) => `<a href="${d === '/' ? '/' : duong(d, l)}"${d === duongNay ? ' aria-current="page"' : ''}>${esc(chu)}</a>`).join('')}</nav></details>`;
}

function dauTrang(ngonNgu, duongNay) {
  const l = ngonNgu === 'en' ? 'en' : 'vi';
  const khac = l === 'vi' ? 'en' : 'vi';
  const c = CHU[l];
  return `<a class="nhay" href="#noi-dung">${esc(c.nhayNoiDung)}</a>
<header class="dau">
  <div class="khung">
    <div class="dau-trong">
      <a class="thuong-hieu" href="${duong('/gioi-thieu', l)}" aria-label="${esc(c.veDau)}"><img src="/logo-192.png" width="44" height="44" alt=""><span>Khoan&nbsp;Đã</span></a>
      <nav class="menu" aria-label="${esc(c.menuNhan)}">${c.menu.map(([d, chu]) => `<a href="${duong(d, l)}"${d === duongNay ? ' aria-current="page"' : ''}>${esc(chu)}</a>`).join('')}</nav>
      ${!duongNay ? '' : `<a class="nut-nho" href="${duong(duongNay, khac)}" hreflang="${khac}" lang="${khac}" aria-label="${esc(c.doiNgonNgu)}, ${esc(c.doiNgonNguNhan)}">${esc(c.doiNgonNgu)}</a>`}
      <a class="nut-nho dam" href="/">${esc(c.moApp)}</a>
      ${dungMenuNho(l, duongNay)}
    </div>
  </div>
</header>`;
}

/** Mục đang đứng trên thanh đầu trang. */
const CSS_DAU = '.menu a[aria-current]{background:var(--tim-nhat);color:var(--muc-dam)}\n';

/** Trang nhiều chữ và bảng (/transparency, chính sách quyền riêng tư): nền và chữ chung, thân bài trong một khung trắng. */
const CSS_VAN_BAN = `${CSS_DAU}
.vb{max-width:64rem;margin:40px auto 72px;padding:clamp(22px,4vw,56px);background:var(--giay);border-radius:var(--bo);box-shadow:var(--bong-nho)}
@media (max-width:1100px){.vb{margin-inline:16px}}
.vb h1{font-size:clamp(1.8rem,4vw,2.6rem);color:var(--muc-dam)}
.vb h2{font-size:1.35rem;color:var(--muc-dam);margin:2.2rem 0 .6rem}
.vb h3{font-size:1.1rem;color:var(--muc-dam);margin:1.4rem 0 .3rem}
.vb p,.vb li{max-width:46rem}
.vb p{margin-top:.7rem}
.vb ul{padding-left:1.2em;margin:.6rem 0}
.vb li{margin:.4rem 0}
.vb .bang{overflow-x:auto}
.vb table{width:100%;border-collapse:collapse;margin:1rem 0;font-size:.95rem}
.vb th,.vb td{text-align:left;vertical-align:top;padding:.75rem .6rem;border-bottom:1px solid var(--tim-vien)}
.vb thead th{color:var(--muc-phu);font-size:.9rem}
.vb code{font-size:.95em;overflow-wrap:anywhere}
.vb dl{display:grid;grid-template-columns:auto 1fr;gap:.4rem 1.2rem}
.vb dt{color:var(--muc-phu)}
.vb dd{margin:0;font-weight:700}
@media (max-width:560px){.vb dl{grid-template-columns:1fr}.vb dd{margin-bottom:.6rem}.vb table{font-size:.9rem}.vb th,.vb td{padding:.6rem .35rem}}
.vb .ghi-chu{background:var(--tim-nen);border-radius:18px;padding:16px 20px;color:var(--muc)}
.vb .canh-bao{display:block;background:var(--vang-nen);border:2px solid var(--vang-dam);border-radius:18px;padding:16px 20px;margin-top:1rem}
.vb .nhan-chua-do{color:var(--vang-chu)}
.vb tr.dat td strong{color:var(--la-chu)}
.vb tr.chua-dat td strong{color:var(--do-chu)}
.vb .ten{display:none}
.vb nav.ngon-ngu{display:flex;flex-wrap:wrap;gap:12px;margin:18px 0}
.vb nav.ngon-ngu a{display:inline-flex;align-items:center;min-height:var(--cham);padding:0 22px;border-radius:999px;box-shadow:inset 0 0 0 2px var(--tim-1);font-weight:700;text-decoration:none}
.vb hr{border:0;margin:56px 0 0}
.vb .hai-bang{display:grid;gap:0 36px}
@media (min-width:860px){.vb .hai-bang{grid-template-columns:1fr 1fr}}
.vb td{font-variant-numeric:tabular-nums}
`;

function dungTrangThongTin(ten, ngonNgu = 'vi', them = {}) {
  const l = ngonNgu === 'en' ? 'en' : 'vi';
  const p = CHU[l].trang[ten];
  if (!p) throw new Error(`Không có trang ${ten}`);
  const la404 = String(ten) === '404';
  const duongNay = la404 ? '/' : `/${ten}`;
  const kich = { 1: [407, 425], 2: [358, 440], 3: [323, 448], 4: [371, 405], 5: [494, 432] }[p.linhVat];
  return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.ten)}${p.ten.includes('Khoan Đã') ? '' : ' | Khoan Đã'}</title>
<meta name="description" content="${esc(p.moTa)}">
<meta name="theme-color" content="#9e76ea">
<link rel="icon" href="/logo-192.png">
${la404 ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${GOC_WEB}${duong(duongNay, l)}">
<link rel="alternate" hreflang="vi" href="${GOC_WEB}${duong(duongNay, 'vi')}">
<link rel="alternate" hreflang="en" href="${GOC_WEB}${duong(duongNay, 'en')}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Khoan Đã">
<meta property="og:title" content="${esc(p.ten)}">
<meta property="og:description" content="${esc(p.moTa)}">
<meta property="og:url" content="${GOC_WEB}${duong(duongNay, l)}">
<meta property="og:image" content="${GOC_WEB}/anh-chia-se.jpg">
<meta property="og:locale" content="${l === 'vi' ? 'vi_VN' : 'en_US'}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${duLieuMayTim(ten, p, l)}</script>`}
<style>${CSS}${CSS_DAU}${CSS_RIENG}${CSS_DU_LIEU}</style>
</head>
<body>
${dauTrang(l, la404 ? null : duongNay)}
<main id="noi-dung">
  <section class="tt-dau">
    <div class="khung">
      <div>
        <h1>${esc(p.ten)}</h1>
        <p>${esc(p.dan)}</p>
        ${p.ngay ? `<p class="tt-ngay">${esc(p.ngay)}</p>` : ''}
        <div class="hang-nut">${p.nut.map(([d, chu], i) => `<a class="nut ${i ? 'nut-phu' : 'nut-dac'}" href="${d === '/' ? '/' : duong(d, l)}">${esc(chu)}</a>`).join('')}</div>
      </div>
      <img src="/linh-vat/${p.linhVat}.webp" alt="" width="${kich[0]}" height="${kich[1]}">
    </div>
  </section>
  ${THAN[ten](p, l, them, { duong, BT })}
</main>
${dungChanTrang(l)}
</body>
</html>`;
}

// ─────────────── tệp cho máy đọc ───────────────

/** /quan-tri-* cố ý KHÔNG kể ở đây: robots.txt ai cũng đọc được, kể tên ra là chỉ đường. */
const ROBOTS = `User-agent: *\nDisallow: /api/\nDisallow: /man-that/\n\nSitemap: ${GOC_WEB}/sitemap.xml\n`;

function dungSitemap() {
  const trang = ['/gioi-thieu', ...TEN_TRANG.map((t) => `/${t}`), '/transparency', '/chinh-sach-rieng-tu.html'];
  const url = (t, l) => esc(GOC_WEB + duong(t, l));
  const muc = trang.flatMap((t) => ['vi', 'en'].map((l) => `  <url><loc>${url(t, l)}</loc><xhtml:link rel="alternate" hreflang="vi" href="${url(t, 'vi')}"/><xhtml:link rel="alternate" hreflang="en" href="${url(t, 'en')}"/></url>`));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n  <url><loc>${GOC_WEB}/</loc></url>\n${muc.join('\n')}\n</urlset>\n`;
}

/** RFC 9116. Hạn tự dời theo ngày trả lời, luôn dưới một năm như RFC khuyên. */
function dungSecurityTxt(bayGio = Date.now()) {
  const han = new Date(bayGio + 180 * 24 * 3600 * 1000).toISOString().replace(/\.\d+Z$/, 'Z');
  return `Contact: mailto:${EMAIL_LIEN_HE}\nExpires: ${han}\nPreferred-Languages: vi, en\nCanonical: ${GOC_WEB}/.well-known/security.txt\nPolicy: ${GOC_WEB}/lien-he#bao-mat\n`;
}

/**
 * Đường nào là của APP (trả index.html), còn lại là 404. Dùng ở server.ts.
 * Đường tắt `/nhanh/*` do NFC, QR và manifest mở; xem src/App.tsx.
 */
const laDuongCuaApp = (p) => p === '/' || p === '/index.html' || /^\/nhanh(?:\/|$)/.test(p);

/** Ngôn ngữ cho trang 404: theo `?lang=`, không có thì theo trình duyệt, không rõ thì tiếng Việt. */
const chonNgonNgu = (lang, acceptLanguage) => {
  const q = String(lang || '').toLowerCase();
  if (q === 'en' || q === 'vi') return q;
  return /^\s*en\b/i.test(String(acceptLanguage || '')) ? 'en' : 'vi';
};

/**
 * Chính sách quyền riêng tư: nội dung nằm ở public/chinh-sach-rieng-tu.html (chợ ứng dụng và APK đọc thẳng tệp đó), ở đây
 * chỉ thay bộ kiểu, thêm đầu trang và chân trang. `?lang=en` bỏ phần tiếng Việt; không khai thì để cả hai như tệp gốc.
 */
function bocChinhSach(html, lang) {
  const l = lang === 'en' ? 'en' : 'vi';
  let s = html.replace(/<style>[\s\S]*?<\/style>/, () => `<link rel="icon" href="/logo-192.png">\n<style>${CSS}${CSS_VAN_BAN}</style>`)
    .replace(/<body>\s*<main>/, () => `<body>\n${dauTrang(l, '/chinh-sach-rieng-tu.html')}\n<main class="vb" id="noi-dung">`)
    .replace('</body>', () => `${dungChanTrang(l)}\n</body>`);
  if (lang === 'en') {
    s = s.replace('<html lang="vi">', '<html lang="en">')
      .replace(/<title>[^<]*<\/title>/, '<title>Privacy policy | Khoan Đã</title>')
      .replace(/(<main[^>]*>)[\s\S]*?(?=<section id="en")/, '$1\n');
  }
  return s;
}

/** Gắn các route vào máy chủ. `layApk` trả thông tin APK hoặc null; `layChinhSach` trả nội dung tệp chính sách hoặc null. */
function ganTrangThongTin(app, { layApk = () => null, layChinhSach = () => null, laySoLieu = async () => ({}), layTinhTrang = async () => ({}) } = {}) {
  /** Dữ liệu riêng của từng trang, đọc lúc mở. */
  const THEM = {
    'cap-nhat': async () => ({ phienBanApk: layApk()?.phienBan }),
    'so-lieu': async (l) => ({ soLieu: await laySoLieu(l) }),
    'tinh-trang': async () => ({ tinhTrang: await layTinhTrang() }),
  };
  app.get('/chinh-sach-rieng-tu.html', (req, res, next) => {
    const html = layChinhSach();
    if (!html) return next();
    const lang = String(req.query.lang || '').toLowerCase();
    res.setHeader('content-type', 'text/html; charset=utf-8');
    return res.send(bocChinhSach(html, lang));
  });
  for (const ten of TEN_TRANG) {
    app.get([`/${ten}`, `/${ten}/`], async (req, res) => {
      const l = String(req.query.lang || '').toLowerCase() === 'en' ? 'en' : 'vi';
      res.setHeader('content-type', 'text/html; charset=utf-8');
      res.setHeader('content-language', l);
      let them = {};
      // Thu dữ liệu hỏng thì vẫn ra trang, các ô tự ghi "chưa đọc được".
      try { them = await THEM[ten]?.(l) ?? {}; } catch (e) { console.error('[trang]', ten, e?.message); }
      if (ten === 'tinh-trang') res.setHeader('cache-control', 'no-store');
      res.send(dungTrangThongTin(ten, l, them));
    });
  }
  app.get('/robots.txt', (req, res) => res.type('text/plain; charset=utf-8').send(ROBOTS));
  app.get('/sitemap.xml', (req, res) => res.type('application/xml; charset=utf-8').send(dungSitemap()));
  app.get(['/.well-known/security.txt', '/security.txt'], (req, res) => res.type('text/plain; charset=utf-8').send(dungSecurityTxt()));
}

function traLoi404(req, res) {
  const l = chonNgonNgu(req.query?.lang, req.headers?.['accept-language']);
  res.status(404);
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('content-language', l);
  res.send(dungTrangThongTin('404', l));
}

module.exports = {
  dungTrangThongTin, ganTrangThongTin, traLoi404, laDuongCuaApp, chonNgonNgu,
  dauTrang, dungMenuNho, bocChinhSach, CSS_VAN_BAN, dungSitemap, dungSecurityTxt, ROBOTS, TEN_TRANG, CHU, SU_THAT,
};
