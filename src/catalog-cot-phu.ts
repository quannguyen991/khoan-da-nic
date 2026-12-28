/**
 * CỘT "BÁC NÊN BIẾT" BÊN PHẢI CÁC MÀN NGẮN TRÊN MÁY TÍNH — 28/12/2026.
 *
 * Người dùng gửi ảnh: "giao diện còn lỗi rất nhiều". Các màn này chỉ có một hai nút, để nguyên thì hai phần
 * ba màn hình trống trơn. Mỗi màn ba điều ngắn, lấy từ hành vi THẬT của app; đổi hành vi thì sửa ở đây.
 * Luật như `catalog.ts`: đủ hai ngôn ngữ, không nhãn "an toàn", không hứa, không trách.
 */
import type { Lang } from './i18n';
import { xungHo } from './lib/xung-ho';

type Cap = { vi: string; en: string };
const c = (vi: string, en: string): Cap => ({ vi: xungHo(vi), en });

export const COT_PHU_TEN = c('Bác nên biết', 'Good to know');

export const COT_PHU: Record<string, Cap[]> = {
  quet_qr: [
    c('Nhận tiền thì không cần quét mã. Ai bảo quét để nhận tiền là đáng ngờ.', 'You never scan a code to receive money. Anyone who says so is worth doubting.'),
    c('Mã dẫn tới trang web: cháu chỉ hiện địa chỉ, không tự mở.', 'If the code points to a website, Khoan Đã shows the address and does not open it.'),
    c('Mã chuyển tiền: bác so tên người nhận trước khi bấm.', 'If it is a payment code, compare the payee before you pay.'),
  ],
  soi_anh: [
    c('Ảnh biên lai rất dễ làm giả.', 'A receipt picture is easy to fake.'),
    c('Muốn biết tiền về chưa, bác mở ứng dụng ngân hàng xem số dư.', 'To know if money arrived, check the balance in your bank app.'),
    c('Cháu chỉ ra chỗ mâu thuẫn, không kết luận ảnh thật hay giả.', 'Khoan Đã points out contradictions. It does not rule a picture real or fake.'),
  ],
  chia_khoa: [
    c('Con chỉ thấy khoảng tiền, không thấy số chính xác.', 'Your child sees a money range, never the exact amount.'),
    c('Mục này tắt sẵn. Chỉ bác bật được, bác tự chọn mức tiền.', 'It is off by default. Only you can switch it on and pick the amount.'),
    c('Đây là lớp hỏi lại trong nhà, không nối với ngân hàng.', 'This is a family check. It is not connected to your bank.'),
  ],
  ghep_con_chau: [
    c('Bác lấy mã 6 số, con nhập trên máy của con.', 'You get a 6-digit code and your child enters it on their phone.'),
    c('Chỉ đọc mã khi con ở cạnh, hoặc khi bác tự gọi cho con.', 'Read it out only when they are beside you, or when you made the call.'),
    c('Lỡ nối nhầm thì gỡ được ngay.', 'Linked the wrong person? You can remove them at once.'),
  ],
  theo_doi_72h: [
    c('Kẻ gian hay quay lại, bảo nộp phí để lấy lại tiền.', 'Scammers often return and ask for a fee to get the money back.'),
    c('Giữ lại tin nhắn, biên lai và số tài khoản bên nhận.', 'Keep the messages, receipts and the receiving account number.'),
    c('Có đợt theo dõi thì cháu nhắc ở mốc 2, 24, 48 và 72 giờ.', 'During a watch, Khoan Đã reminds you at 2, 24, 48 and 72 hours.'),
  ],
  doi_phan_ung: [
    c('Mỗi người một việc, tối đa ba người.', 'One job each, three people at most.'),
    c('Người lo ngân hàng nên là người hay nghe máy.', 'Give the bank job to someone who usually picks up.'),
    c('Luôn là bác bấm gọi. Cháu không tự gọi ai.', 'You always place the call. Khoan Đã never calls anyone by itself.'),
  ],
  quy_tac_gia_dinh: [
    c('Đặt lúc cả nhà đang bình tĩnh.', 'Set it while everyone is calm.'),
    c('Tối đa ba câu, câu nào cũng ngắn.', 'Three sentences at most, all short.'),
    c('Khi có cảnh báo, cháu nhắc lại đúng câu bác đã đặt.', 'When a warning shows, Khoan Đã repeats your own words.'),
  ],
  con_cai_giup: [
    c('Con ngồi cạnh bố mẹ khi làm năm bước này.', 'Sit beside your parent while doing these five steps.'),
    c('Con chỉ nhận mức cảnh báo, không đọc được tin nhắn của bố mẹ.', 'You receive the alert level only, never your parent’s messages.'),
    c('Xong rồi, bấm gọi thử một lần cho bố mẹ quen.', 'When done, place one test call so it feels familiar.'),
  ],
  ho_so_vu_viec: [
    c('Ghi được gì thì ghi, không cần đủ.', 'Write what you can. It does not have to be complete.'),
    c('Mang tờ này tới ngân hàng hoặc công an phường.', 'Take this page to your bank or the local police.'),
    c('Đi cùng một người nhà thì tốt hơn.', 'Bring a family member along if you can.'),
  ],
  add_family: [
    c('Số này hiện ngay trên màn khẩn cấp, một chạm là gọi.', 'This number shows on the emergency screen, one tap to call.'),
    c('Dùng số bác đã biết từ trước, đừng chép từ tin vừa nhận.', 'Use a number you already know, not one from a new message.'),
    c('Danh sách nằm trên máy này.', 'The list stays on this device.'),
  ],
  profile: [
    c('Không cần tài khoản vẫn kiểm tin được.', 'You can check messages without an account.'),
    c('Tài khoản dùng để nối máy với con cháu.', 'An account is for linking with your family.'),
    c('Khoan Đã không bao giờ gọi điện hỏi mật khẩu.', 'Khoan Đã never calls to ask for your password.'),
  ],
  privacy: [
    c('Tin nhắn chỉ rời máy khi bác bấm kiểm.', 'A message leaves this device only when you press check.'),
    c('Kiểm xong, máy chủ không lưu nội dung tin.', 'After a check, the server does not store the message.'),
    c('Không quảng cáo, không bán dữ liệu.', 'No ads and no selling of data.'),
  ],
  device_data: [
    c('Lịch sử, người thân và cài đặt nằm trên máy này.', 'History, family list and settings stay on this device.'),
    c('Xoá dữ liệu trình duyệt là các mục đó mất theo.', 'Clearing browser data removes them too.'),
    c('Sắp đổi máy thì bác lưu ra tệp trước.', 'Changing devices? Save a file first.'),
  ],
  cuu_giu: [
    c('Cúp máy không phải là vô lễ.', 'Hanging up is not rude.'),
    c('Công an không làm việc vụ án qua điện thoại.', 'Police do not handle a case over the phone.'),
    c('Người thật sẽ chờ được bác gọi lại.', 'A genuine caller can wait for you to call back.'),
  ],
  cong_dong: [
    c('Kể kẻ gian xưng là ai và đòi gì.', 'Say who they claimed to be and what they asked for.'),
    c('Đừng ghi tên, số điện thoại hay số tài khoản.', 'Leave out names, phone numbers and account numbers.'),
    c('Bài chỉ hiện ra sau khi có người duyệt.', 'A post appears only after a person reviews it.'),
  ],
  gop_y: [
    c('Chỗ nào khó đọc, khó bấm, bác cứ nói thẳng.', 'If something is hard to read or press, say so plainly.'),
    c('Bấm gửi thì ứng dụng thư mở ra, bác xem lại rồi gửi.', 'Your mail app opens so you can review before sending.'),
    c('Báo nhầm hay bỏ sót đều nên kể. Đội dùng để chỉnh bộ luật.', 'Tell us about false alarms and misses. We use them to adjust the rules.'),
  ],
};
COT_PHU.account = COT_PHU.profile ?? [];

export const docCotPhu = (x: Cap, lang: Lang): string => (lang === 'en' ? x.en : x.vi);
