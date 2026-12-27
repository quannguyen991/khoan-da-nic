/**
 * RADIO KHOAN ĐÃ — chuyện ngắn dưới một phút.
 *
 * ⚠️ TỰ VIẾT, KHÔNG PHẢI VỤ VIỆC THẬT. Màn hình nói rõ điều đó (§11: không kể chuyện
 * bịa như thể có thật). Không nêu tên người, tên ngân hàng, hay số vụ.
 * Giọng kể là "cả nhà mình", không phải "người già dễ bị lừa".
 *
 * ⚠️ DƯỚI 60 GIÂY Ở TỐC ĐỘ 0,85: máy đọc khoảng 4 tiếng mỗi giây, nên mỗi chuyện
 * tối đa 220 tiếng. Có test đếm. Đây là ước tính, chưa đo bằng đồng hồ trên máy thật.
 */
export const TOC_DO_RADIO = 0.85;
export const TRAN_TIENG = 220;

export interface ChuyenRadio { ma: string; ten: { vi: string; en: string }; noiDung: { vi: string; en: string } }

export const CHUYEN: readonly ChuyenRadio[] = [
  {
    ma: 'con_cap_cuu',
    ten: { vi: 'Con nằm viện, chuyển tiền gấp', en: 'Your child is in hospital, send money' },
    noiDung: {
      vi: 'Buổi trưa, điện thoại nhà bác Tư reo. Đầu bên kia xưng là cô giáo, nói cháu ngã cầu thang, phải nộp tiền mổ ngay. Có tiếng trẻ con khóc. Bác Tư run tay, nhưng nhớ lời cả nhà dặn: khoan đã. Bác cúp máy, bấm số đã lưu của con gái. Con gái nói: cháu đang ngồi ăn cơm ở lớp mà mẹ. Cả nhà thở phào. Từ hôm đó, nhà bác đặt một mật khẩu riêng. Ai gọi báo chuyện gấp mà không biết mật khẩu, cả nhà cúp máy, rồi gọi lại số đã lưu. Tối nay, nhà mình cũng đặt một mật khẩu nhé.',
      en: 'At noon the phone rings. A caller says she is a teacher: your grandchild fell and needs money for surgery now. A child is crying. The family rule is simple: hold on. Hang up and call the saved number. The child is having lunch at school. Since then the family keeps a password. If a caller with urgent news does not know it, they hang up and call back. Why not choose one tonight?',
    },
  },
  {
    ma: 'dinh_danh_gia',
    ten: { vi: 'Cập nhật định danh qua điện thoại', en: 'Updating your ID by phone' },
    noiDung: {
      vi: 'Có người gọi cho chú Năm, xưng là công an phường. Họ bảo giấy tờ của chú bị sai, phải cài một ứng dụng để sửa. Họ gửi đường link và nói sẽ hướng dẫn từng bước. Chú Năm nói: tôi ra phường làm cho chắc. Bên kia đổi giọng, giục chú làm ngay kẻo bị khoá. Chú cúp máy, đi bộ ra phường. Cán bộ trực cười: bên cháu không bao giờ gửi link cài ứng dụng qua điện thoại. Cả nhà mình nhớ một câu thôi: giấy tờ thì ra tận nơi, ứng dụng thì không cài theo lời người gọi.',
      en: 'A caller says he is from the ward police. Your ID is wrong and you must install an app to fix it. He sends a link. The answer: I will come to the office. The caller gets angry and says it must be now. Hang up and walk there. The officer smiles: we never send app links by phone. One rule for the whole family: do paperwork in person, and never install an app because a caller says so.',
    },
  },
  {
    ma: 'cat_dien',
    ten: { vi: 'Doạ cắt điện trong hai giờ', en: 'Power cut in two hours' },
    noiDung: {
      vi: 'Tin nhắn tới giữa bữa cơm: nhà bác nợ tiền điện, hai giờ nữa sẽ cắt, bấm vào đây để trả. Cô Lan định bấm cho xong. Cậu con trai nói: khoan đã mẹ, mình gọi điện lực hỏi thử. Hai mẹ con mở danh bạ trong Khoan Đã, bấm số điện lực. Tổng đài kiểm tra và nói nhà mình không nợ đồng nào. Cái link kia dẫn tới một trang giả để lấy mật khẩu ngân hàng. Tin nào vừa doạ vừa giục, cả nhà mình đừng bấm link trong tin. Mình tự gọi số đã lưu để hỏi.',
      en: 'A message arrives at dinner: you owe for electricity, power goes off in two hours, tap here to pay. Hold on, says the son, let us call the power company. They use the saved number. No debt at all. The link led to a fake page that steals bank passwords. If a message threatens and rushes you, do not tap its link. Call the number you already have.',
    },
  },
  {
    ma: 'lay_lai_tien',
    ten: { vi: 'Người hứa lấy lại tiền', en: 'The one who promises your money back' },
    noiDung: {
      vi: 'Bác Hai từng bị lừa mất một khoản. Hai tuần sau, có người nhắn: tôi là luật sư, tôi lấy lại được tiền cho bác, chỉ cần nộp trước một ít phí. Bác Hai mừng lắm. Nhưng bác hỏi con trước. Con nói: mẹ ơi, kẻ gian hay quay lại lần hai, vì chúng biết mình đang mong lấy lại tiền. Hai mẹ con không chuyển thêm đồng nào, mang tin nhắn đó ra công an phường. Ai hứa lấy lại tiền mà đòi phí trước, nhà mình dừng lại, và hỏi nhau một câu.',
      en: 'After losing money, a message comes two weeks later: I am a lawyer, I can get it back, just pay a small fee first. It sounds like good news. Ask the family first. Scammers often come back a second time, because they know you are hoping. Send nothing more, and take the message to the police. If anyone promises your money back for a fee, stop and ask each other.',
    },
  },
];

/** Số tiếng (âm tiết viết rời) của một đoạn tiếng Việt. */
export const soTieng = (s: string): number => s.split(/\s+/).filter((x) => /[\p{L}\d]/u.test(x)).length;
