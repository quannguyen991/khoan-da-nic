/**
 * "CHIÊU LỪA TUẦN NÀY" — nghe khoảng 30 giây, rồi một câu hỏi (Pha 5).
 *
 * ⚠️ TỰ VIẾT, KHÔNG PHẢI VỤ VIỆC THẬT; màn hình nói rõ điều đó. Không điểm, không chuỗi ngày, không xếp hạng, và không
 *    ghi lại bác đã trả lời gì. Chọn câu nào cũng nghe cùng một lời giải thích, không có câu chê.
 * ⚠️ 30 giây ở tốc độ 0,85 là khoảng 105 tiếng. Ước tính theo số tiếng, chưa bấm giờ trên máy thật.
 */
type Chu = { vi: string; en: string };
export interface ChieuTuan { ma: string; ten: Chu; ke: Chu; hoi: Chu; a: Chu; b: Chu; giai: Chu }
export const TRAN_TIENG_TUAN = 105;

export const CHIEU_TUAN: readonly ChieuTuan[] = [
  {
    ma: 'cong_an_ban_vang',
    ten: { vi: 'Giả công an, giục bán vàng', en: 'Fake police, sell your gold' },
    ke: {
      vi: 'Chuông reo. Đầu dây xưng là cán bộ công an. Họ nói tên bác dính vào một vụ án, tiền trong nhà phải nộp để kiểm tra. Bác bảo nhà chỉ có ít vàng cưới. Họ nói ngay: bác ra tiệm bán đi, rồi chuyển vào tài khoản này, xong việc sẽ trả lại. Họ dặn không được kể với ai, kể cả con.',
      en: 'The phone rings. The caller says he is a police officer. Your name is tied to a case, and money at home must be handed over for checking. You only have some wedding gold. Sell it now, he says, and send the money to this account. It will be returned later. And tell nobody, not even your children.',
    },
    hoi: { vi: 'Lúc đó mình làm gì?', en: 'What do we do now?' },
    a: { vi: 'Cúp máy, gọi con', en: 'Hang up, call family' },
    b: { vi: 'Ra tiệm hỏi giá vàng', en: 'Ask the gold price' },
    giai: {
      vi: 'Mình cúp máy trước, rồi gọi con. Công an không nhận tiền hay vàng qua điện thoại. Câu dặn giấu con là dấu hiệu rõ nhất. Muốn hỏi cho chắc, mình tới công an phường.',
      en: 'Hang up first, then call your family. Police do not collect money or gold by phone. Being told to hide it from your children is the clearest sign. To be sure, go to your ward police office.',
    },
  },
  {
    ma: 'cat_dien',
    ten: { vi: 'Giả điện lực, doạ cắt điện', en: 'Fake power company' },
    ke: {
      vi: 'Gần trưa, trời nóng. Có người gọi tới, nói là nhân viên điện lực. Nhà bác còn thiếu tiền điện, hai tiếng nữa sẽ cắt. Muốn khỏi cắt thì kết bạn với số này, họ gửi cho một ứng dụng để đóng tiền. Giọng họ gấp lắm, giục bác làm luôn khi còn đang nghe máy.',
      en: 'It is nearly noon and very hot. A caller says he is from the power company. You owe money and the power goes off in two hours. To stop it, add this number as a contact and he will send an app to pay. He sounds rushed and wants it done while you are still on the call.',
    },
    hoi: { vi: 'Mình nên làm gì trước?', en: 'What comes first?' },
    a: { vi: 'Cúp máy, gọi 1558', en: 'Hang up, call 1558' },
    b: { vi: 'Cài ứng dụng họ gửi', en: 'Install their app' },
    giai: {
      vi: 'Mình cúp máy rồi tự gọi 1558, số của điện lực cả nước. Ứng dụng người lạ gửi có thể cho họ xem màn hình và bấm thay mình. Hoá đơn tiền điện thì xem trong giấy báo hoặc hỏi con.',
      en: 'Hang up and call 1558 yourself, the national power line. An app sent by a stranger can let them see your screen and tap for you. Check the bill on paper or ask your family.',
    },
  },
  {
    ma: 'don_khong_dong',
    ten: { vi: 'Đơn hàng 0 đồng', en: 'The zero-dong parcel' },
    ke: {
      vi: 'Người giao hàng gọi: bác có một món quà, giá không đồng, chỉ trả tiền phí gửi ba chục nghìn. Bác không nhớ mình đặt gì. Họ bảo con bác đặt đó. Lát sau họ nhắn thêm một đường dẫn, nói bác lỡ đăng ký hội viên, phải bấm vào huỷ, không thì mỗi tháng bị trừ tiền.',
      en: 'A courier calls. You have a gift, price zero, just pay a small delivery fee. You do not remember ordering. Your child did, he says. Later he sends a link: you joined a paid membership by mistake and must tap it to cancel, or money will be taken every month.',
    },
    hoi: { vi: 'Đường dẫn đó thì sao?', en: 'What about that link?' },
    a: { vi: 'Không bấm, hỏi con', en: 'Leave it, ask family' },
    b: { vi: 'Bấm vào để huỷ', en: 'Tap it to cancel' },
    giai: {
      vi: 'Mình không bấm, và hỏi con có đặt hàng không. Chưa đặt thì chưa nhận, chưa trả tiền. Chuyện trừ tiền mỗi tháng là để mình hoảng mà bấm vào trang của họ.',
      en: 'Do not tap it. Ask whether anyone at home ordered something. No order, no payment. The monthly charge story is there to scare you into opening their page.',
    },
  },
  {
    ma: 'giong_con_cap_cuu',
    ten: { vi: 'Giọng giống con, gọi cấp cứu', en: 'It sounds like your child' },
    ke: {
      vi: 'Nửa đêm có số lạ gọi. Giọng nghe đúng là con gái, vừa khóc vừa nói: mẹ ơi con bị tai nạn, điện thoại hỏng rồi, mẹ chuyển tiền viện phí cho bác sĩ gấp. Rồi một người khác cầm máy đọc số tài khoản. Máy tính bây giờ bắt chước được giọng người, chỉ cần nghe vài câu.',
      en: 'A strange number calls at midnight. It sounds just like your daughter, crying: I had an accident, my phone is broken, send the hospital money now. Then someone else reads out an account number. Computers can now copy a voice after hearing only a few sentences.',
    },
    hoi: { vi: 'Làm sao biết có phải con?', en: 'How can we tell?' },
    a: { vi: 'Gọi số con đã lưu', en: 'Call the saved number' },
    b: { vi: 'Nghe giọng là biết', en: 'The voice is enough' },
    giai: {
      vi: 'Mình cúp máy, gọi lại số con đã lưu. Không được thì gọi người khác trong nhà. Hỏi mật khẩu gia đình cũng tốt. Giọng nói bây giờ bắt chước được, nên nghe giống chưa đủ.',
      en: 'Hang up and call the number you saved. No answer? Call someone else in the family. Asking for the family password helps too. Voices can be copied, so sounding right is not enough.',
    },
  },
  {
    ma: 'nang_cap_sim',
    ten: { vi: 'Doạ khoá sim trong ngày', en: 'Your SIM will be locked' },
    ke: {
      vi: 'Có người gọi, nói là nhà mạng. Sim của bác sắp bị khoá vì thông tin chưa đúng. Muốn giữ số thì đọc cho họ dãy số vừa nhắn tới máy. Đúng lúc đó có tin nhắn đến, trong đó có sáu chữ số. Họ giục: bác đọc nhanh, mã sắp hết hạn.',
      en: 'A caller says he is from your phone company. Your SIM will be locked because your details are wrong. To keep the number, read out the digits just sent to you. A message arrives with six digits. Quick, he says, the code is about to expire.',
    },
    hoi: { vi: 'Sáu chữ số đó là gì?', en: 'What are those digits?' },
    a: { vi: 'Mã riêng, không đọc', en: 'My code, keep it' },
    b: { vi: 'Đọc cho họ giữ sim', en: 'Read it to keep the SIM' },
    giai: {
      vi: 'Đó là mã riêng của mình. Ai có mã thì vào được tài khoản của mình. Mình không đọc cho ai, kể cả người xưng nhà mạng hay ngân hàng. Cần làm lại sim thì mang giấy tờ ra cửa hàng.',
      en: 'It is your own code. Whoever has it can enter your account. Read it to no one, even someone claiming to be the phone company or bank. For SIM problems, take your papers to the shop.',
    },
  },
  {
    ma: 'viec_nhe_luong_cao',
    ten: { vi: 'Việc nhẹ, trả tiền ngay', en: 'Easy work, quick pay' },
    ke: {
      vi: 'Trên mạng có người mời làm việc nhẹ ở nhà: bấm thích vài trang, được trả năm chục nghìn. Họ trả thật hai lần. Lần thứ ba họ bảo phải nạp một triệu mới nhận được việc lớn. Nạp rồi, họ nói bác làm sai một bước, phải nạp thêm năm triệu mới rút ra được.',
      en: 'Someone online offers easy work at home: like a few pages and get a little money. They really pay, twice. The third time you must deposit a million to get bigger jobs. After that they say you made a mistake and must deposit five million more to withdraw.',
    },
    hoi: { vi: 'Có nên nạp thêm không?', en: 'Should we deposit more?' },
    a: { vi: 'Dừng, không nạp', en: 'Stop, no deposit' },
    b: { vi: 'Nạp để rút tiền ra', en: 'Deposit to withdraw' },
    giai: {
      vi: 'Mình dừng ở đây, không nạp thêm. Hai lần trả đầu là để mình tin. Việc thật thì người ta trả tiền cho mình, không bắt mình nộp trước. Giữ lại tin nhắn, kể cho con nghe.',
      en: 'Stop here and deposit nothing more. The first two payments were to win your trust. Real work pays you, it does not ask you to pay first. Keep the messages and tell your family.',
    },
  },
];

const TUAN = 7 * 24 * 3600 * 1000;
/** Đổi vào 0 giờ thứ Hai theo giờ của máy. Cả nhà mở cùng tuần thì nghe cùng một chuyện. */
export function chieuCuaTuan(ngay: Date = new Date()): ChieuTuan {
  const thuHai = Date.UTC(ngay.getFullYear(), ngay.getMonth(), ngay.getDate() - ((ngay.getDay() + 6) % 7));
  const so = Math.round((thuHai - Date.UTC(2026, 0, 5)) / TUAN);
  return CHIEU_TUAN[((so % CHIEU_TUAN.length) + CHIEU_TUAN.length) % CHIEU_TUAN.length] as ChieuTuan;
}
