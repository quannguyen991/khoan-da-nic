/**
 * CHỮ CỦA HỘP HƯỚNG DẪN, TRANG GIỚI THIỆU LẦN ĐẦU VÀ KHU "KIỂU LỪA HAY GẶP" (28/12/2026).
 *
 * Người dùng: "phần giới thiệu cũng quá ít thông tin". Mọi câu ở đây mô tả việc app ĐANG làm được, lấy
 * theo trang `/gioi-thieu` đã rà. Luật như `catalog.ts`: đủ hai ngôn ngữ, không nhãn "an toàn", không hứa
 * lấy lại tiền hay chặn cuộc gọi, không trách ai (§4.1, §11). Canh bởi test/huong-dan-day-du.test.js.
 */
import type { Lang } from './catalog';
import { xungHo } from './lib/xung-ho';

type Cap = { vi: string; en: string };
const c = (vi: string, en: string): Cap => ({ vi: xungHo(vi), en });

export type Muc = { ma: string; ten: Cap; mo: Cap };
const m = (ma: string, ten: Cap, mo: Cap): Muc => ({ ma, ten, mo });
export const doc = (x: Cap, lang: Lang): string => x[lang];

// ═══════════════ Hộp hướng dẫn của bác ═══════════════

export const HD = {
  TIEU_DE: c('Khoan Đã giúp bác việc gì?', 'What can Khoan Đã do for you?'),
  MUC_LUC: c('Các bước hướng dẫn', 'Guide steps'),
  BUOC: c('Bước {so}/{tong}', 'Step {so} of {tong}'),
  TIN_MAU: c('Ví dụ một tin nhắn lừa', 'Example of a scam message'),
  THAY: c('Cháu thấy', 'Signals found'),
  CAU_CUP_MAY: c('“Để tôi hỏi con rồi gọi lại.”', '“Let me ask my family and call you back.”'),
  CAU_CUP_MAY_Y: c('Câu có sẵn để bác cúp máy', 'A ready-made line for hanging up'),
  DAU_HIEU: c('Gặp một trong những điều này là nên đưa cháu xem', 'Show it to Khoan Đã if you see any of these'),
  CON_THAY: c('Con cháu thấy', 'Family can see'),
  CON_KHONG_THAY: c('Con cháu không thấy', 'Family cannot see'),
  DU_MUC: c(
    'Đang ở chế độ siêu đơn giản? Vào Cài đặt tắt đi là thấy đủ mọi mục.',
    'Using super simple mode? Turn it off in Settings to see every section.',
  ),
  RIENG_TU: c(
    'Nội dung chỉ rời máy khi bác bấm kiểm. Máy chủ không lưu nội dung tin.',
    'Your text leaves this device only when you press check. The server does not store it.',
  ),
} as const;

export const DAU_HIEU_LA: Cap[] = [
  c('Giục chuyển tiền', 'Rushing you to send money'),
  c('Xin mã OTP, mật khẩu', 'Asking for codes or passwords'),
  c('Gửi đường link lạ', 'Sending an unknown link'),
  c('Bảo cài ứng dụng', 'Telling you to install an app'),
  c('Báo trúng thưởng', 'Saying you won a prize'),
  c('Dặn đừng kể với ai', 'Telling you to keep it secret'),
];
export const CON_THAY: Cap[] = [c('Mức cảnh báo', 'The alert level'), c('Loại tình huống', 'The kind of situation'), c('Nút bác đã bấm', 'Which button you pressed')];
export const CON_KHONG_THAY: Cap[] = [c('Nội dung tin nhắn', 'The message itself'), c('Số tài khoản, số tiền chính xác', 'Account numbers, exact amounts'), c('Vị trí của bác', 'Your location')];

export type MaBuoc = 'DUA' | 'DOC' | 'DUNG' | 'NHA' | 'THU';

export const BUOC_HD: { ma: MaBuoc; ngan: Cap; ten: Cap; mo: Cap; nhac?: Cap; diem: Muc[] }[] = [
  {
    ma: 'DUA',
    ngan: c('Gặp chuyện lạ', 'Something odd'),
    ten: c('Nhận tin hay cuộc gọi lạ?', 'Got a strange message or call?'),
    mo: c('Bác đưa cháu xem, cách nào tiện thì dùng.', 'Show it to Khoan Đã whichever way is easiest.'),
    diem: [
      m('dan', c('Dán tin nhắn, đường link', 'Paste a message or link'), c('Chép tin lạ rồi dán vào ô ở trang chủ. Tin không dấu cũng đọc được.', 'Copy the message and paste it on the home screen. Vietnamese without accents works too.')),
      m('anh', c('Gửi ảnh, PDF', 'Send a photo or PDF'), c('Ảnh chụp màn hình, giấy mời, biên lai chuyển tiền.', 'Screenshots, letters, transfer receipts.')),
      m('noi', c('Kể bằng giọng nói', 'Say it out loud'), c('Bác bấm micro rồi kể lại. Không cần gõ chữ.', 'Tap the microphone and describe it. No typing needed.')),
    ],
    nhac: c('Đang có người gọi? Bấm “Đang bị ai gọi?” rồi chọn điều họ đang đòi.', 'On a call right now? Tap “Someone calling you?” and pick what they are asking for.'),
  },
  {
    ma: 'DOC',
    ngan: c('Đọc dấu hiệu', 'Reading the signs'),
    ten: c('Cháu chỉ ra dấu hiệu lừa', 'Khoan Đã points out scam signals'),
    mo: c('Có ba mức. Mức nào cũng kèm lý do và việc nên làm.', 'There are three levels, each with reasons and what to do next.'),
    diem: [
      m('CAO', c('', ''), c('Bác dừng lại và gọi người nhà.', 'Stop and call your family.')),
      m('NGHI_NGO', c('', ''), c('Khoan làm theo. Bác gọi lại số chính thức để hỏi.', 'Do not act yet. Call the official number and ask.')),
      m('CHUA_THAY', c('', ''), c('Không phải lời bảo đảm. Người gửi lạ thì bác vẫn hỏi con cháu.', 'This is not a guarantee. If the sender is unknown, still ask your family.')),
    ],
    nhac: c('Phần nào chưa kiểm được, cháu ghi ngay dưới kết luận.', 'Anything that could not be checked is listed right below the result.'),
  },
  {
    ma: 'DUNG',
    ngan: c('Dừng 60 giây', '60-second pause'),
    ten: c('Bị giục chuyển tiền? Bấm nút đỏ', 'Pushed to send money? Press the red button'),
    mo: c('Màn hình đếm 60 giây để cơn vội qua đi.', 'The screen counts 60 seconds so the rush can pass.'),
    diem: [
      m('khoan', c('Khoan chuyển, khoan đọc mã', 'No transfer, no codes'), c('Trong 60 giây đó bác chưa làm gì cả.', 'For those 60 seconds, do nothing.')),
      m('goi', c('Gọi người nhà hoặc 113', 'Call family or the police'), c('Nút gọi nằm sẵn trên màn hình.', 'The call buttons are already on screen.')),
      m('lo', c('Lỡ chuyển rồi?', 'Already sent it?'), c('Bấm “Vừa lỡ chuyển tiền?” để có số ngân hàng và từng việc cần làm.', 'Tap “Just sent money by mistake?” for bank numbers and each step to take.')),
    ],
    nhac: c('Bấm nhầm không sao. Màn nào cũng có nút để thoát ra.', 'Pressed it by accident? Every screen has a way out.'),
  },
  {
    ma: 'NHA',
    ngan: c('Có con cháu bên cạnh', 'Family at your side'),
    ten: c('Chuẩn bị một lần cùng con cháu', 'Set it up once with your family'),
    mo: c('Lúc bị ép, bác chỉ cần một chạm để gọi.', 'When someone pressures you, one tap reaches them.'),
    diem: [
      m('so', c('Lưu số người nhà', 'Save a family number'), c('Vào Gia đình, thêm tên và số điện thoại.', 'Open Family and add a name and number.')),
      m('noi-may', c('Nối máy bằng mã 6 số', 'Link phones with a 6-digit code'), c('Bác bật báo động thì máy con nhận được khi có nguy hiểm.', 'If you switch alerts on, their phone is told when there is danger.')),
      m('mat-khau', c('Đặt mật khẩu gia đình', 'Set a family password'), c('Ai xưng là con cháu mà không nói được thì bác dừng lại.', 'If a caller claims to be family but cannot say it, stop.')),
    ],
    nhac: c('Báo cho con tắt sẵn. Chỉ bác bật được, trên chính máy của bác.', 'Family alerts start switched off. Only you can turn them on, on your own device.'),
  },
  {
    ma: 'THU',
    ngan: c('Thử một lần', 'Try it once'),
    ten: c('Thử ngay với tin mẫu', 'Try it with a sample'),
    mo: c('Không cần dữ liệu thật, không báo cho ai.', 'No real data needed, and nobody is alerted.'),
    diem: [],
  },
];

// ═══════════════ Kiểu lừa hay gặp — trang chủ máy tính ═══════════════

export const KIEU_LUA = {
  TIEU_DE: c('Những kiểu lừa hay gặp', 'Common scam patterns'),
  Y: c('Bấm một ô để điền tin mẫu vào khung kiểm tra. Tin do đội tự soạn.', 'Click one to put its sample into the check box. Samples are written by our team.'),
  THU: c('Thử tin này', 'Try this one'),
  LOI_CHAO: c('Cháu chỉ ra dấu hiệu lừa và nói rõ phần nào chưa kiểm được.', 'Khoan Đã points out scam signals and says what it could not check.'),
  CACH_DUNG: c('Cách dùng', 'How it works'),
} as const;

/** `ma` trỏ tới `data/tinh-huong-thu.ts`; `ho` trỏ tới câu "một điều cần nhớ" trong `SU_THAT_THEO_HO`. */
export const O_KIEU_LUA: { ma: string; ho: string; ten: Cap }[] = [
  { ma: 'gia-danh-cong-an', ho: 'gia_danh_cong_an', ten: c('Xưng là công an', 'Claiming to be police') },
  { ma: 'con-gap-nan', ho: 'bao_tin_nguoi_than_gap_nan', ten: c('Báo tin con cháu gặp nạn', '“Your child is in hospital”') },
  { ma: 'trung-thuong', ho: 'trung_thuong_nhan_qua', ten: c('Trúng thưởng, nộp phí trước', 'A prize with a fee first') },
  { ma: 'gia-danh-dien-luc', ho: 'gia_danh_dich_vu_thiet_yeu', ten: c('Xưng là điện lực, gửi link', 'A “power company” link') },
];

// ═══════════════ Màn Gia đình trên máy tính: ba việc chuẩn bị ═══════════════

export const CHUAN_BI: { view: 'ghep_con_chau' | 'mat_khau_gia_dinh' | 'quy_tac_gia_dinh'; ten: Cap; mo: Cap }[] = [
  { view: 'ghep_con_chau', ten: c('Nối máy với con cháu', 'Link with family'), mo: c('Lấy mã 6 số, con nhập trên máy của con. Bác bật báo động thì con nhận được.', 'Get a 6-digit code for them to enter. Turn alerts on and they are told.') },
  { view: 'mat_khau_gia_dinh', ten: c('Mật khẩu gia đình', 'Family password'), mo: c('Một câu chỉ nhà mình biết, để nhận ra người giả làm con cháu.', 'A phrase only your family knows, to spot someone pretending to be family.') },
  { view: 'quy_tac_gia_dinh', ten: c('Quy tắc nhà mình', 'Family rules'), mo: c('Tối đa ba câu cả nhà cùng đặt. Cháu nhắc lại đúng lúc cần.', 'Up to three rules you agree on together, repeated when needed.') },
];

// ═══════════════ Trang giới thiệu lần đầu ═══════════════

export const GT = {
  BA_MUC: c('Mỗi lần kiểm có một trong ba mức', 'Every check gives one of three levels'),
  BA_MUC_Y: c(
    'AI chỉ đánh dấu dấu hiệu. Bộ luật cố định mới quyết mức, nên cùng một tin luôn cho cùng một mức.',
    'AI only marks the signals. Fixed rules decide the level, so the same message always gets the same result.',
  ),
  CO_GI: c('Trước, trong và sau cuộc gọi', 'Before, during and after the call'),
  CACH_LAM: c('Cách Khoan Đã làm việc', 'How Khoan Đã works'),
  HOI_DAP: c('Bác hay hỏi', 'Common questions'),
} as const;

export const GT_NHOM: { ma: string; ten: Cap; muc: Muc[] }[] = [
  {
    ma: 'truoc',
    ten: c('Trước khi có chuyện', 'Before anything happens'),
    muc: [
      m('quy-tac', c('Quy tắc nhà mình', 'Family rules'), c('Tối đa ba câu cả nhà cùng đặt, app nhắc lại đúng lúc cần.', 'Up to three rules the family agrees on, repeated when needed.')),
      m('mat-khau', c('Mật khẩu gia đình', 'Family password'), c('Để nhận ra ai đang giả làm con cháu.', 'So you can tell who is pretending to be family.')),
      m('di', c('Kiểm tra trước khi đi', 'Check before you go'), c('Bốn câu hỏi trước khi đi hội thảo hay ra ngân hàng.', 'Four questions before a seminar or a trip to the bank.')),
      m('bai', c('Năm bài học ngắn', 'Five short lessons'), c('Mỗi bài một kiểu lừa, có câu đố.', 'One scam pattern each, with a quiz.')),
    ],
  },
  {
    ma: 'trong',
    ten: c('Lúc đang bị ép', 'While you are being pushed'),
    muc: [
      m('tin', c('Kiểm tin nhắn, đường link, ảnh', 'Check messages, links, photos'), c('Dán vào là thấy dấu hiệu.', 'Paste it in and see the signals.')),
      m('goi', c('Đang bị ai gọi?', 'Someone calling you?'), c('Sáu ô cho sáu kiểu đòi hỏi, bấm là có việc nên làm.', 'Six tiles for six kinds of demand, each with what to do.')),
      m('qr', c('Quét mã QR', 'Check a QR code'), c('Đọc ngay trong máy, không tự mở link.', 'Read on this device; links are never opened for you.')),
      m('dung', c('Dừng 60 giây', 'Pause for 60 seconds'), c('Màn lớn, ít chữ, có nút gọi người nhà.', 'A big, simple screen with a call-family button.')),
    ],
  },
  {
    ma: 'sau',
    ten: c('Sau khi lỡ chuyển tiền', 'After money was sent'),
    muc: [
      m('cuu', c('Từng việc cần làm ngay', 'What to do right away'), c('Có câu đọc sẵn cho tổng đài. Mở được khi mất mạng.', 'Includes what to say to the hotline. Works offline.')),
      m('nh', c('Tổng đài 11 ngân hàng', 'Hotlines for 11 banks'), c('Số lấy từ trang của chính ngân hàng.', 'Numbers taken from the banks’ own sites.')),
      m('nhac', c('Nhắc trong 72 giờ', 'Reminders for 72 hours'), c('Vì kẻ gian hay quay lại đòi “phí lấy lại tiền”.', 'Because scammers often return asking for a “recovery fee”.')),
      m('ho-so', c('Hồ sơ để in', 'A record to print'), c('Gom thời điểm và dấu hiệu thành một bản đưa ngân hàng.', 'Times and signals gathered in one sheet for the bank.')),
    ],
  },
];

export const GT_KHONG_LAM: Muc[] = [
  m('quang-cao', c('Không quảng cáo', 'No ads'), c('Miễn phí, không bán dữ liệu.', 'Free, and your data is never sold.')),
  m('doc-len', c('Không đọc lén', 'No snooping'), c('Không đọc SMS, nhật ký cuộc gọi hay danh bạ. Không theo dõi vị trí.', 'No access to SMS, call logs or contacts. No location tracking.')),
  m('hua', c('Không hứa quá', 'No big promises'), c('Không chặn được cuộc gọi hay giao dịch. Việc khoá thẻ là của ngân hàng.', 'It cannot block calls or transfers. Locking a card is up to the bank.')),
];

export const GT_HOI_DAP: { hoi: Cap; dap: Cap }[] = [
  {
    hoi: c('Tin nhắn của bác đi đâu?', 'Where does my message go?'),
    dap: c('Chỉ rời máy khi bác bấm kiểm. Máy chủ không lưu nội dung. Máy chủ và dịch vụ AI đặt ngoài Việt Nam.', 'It leaves this device only when you press check. The server does not store it. The server and the AI service are outside Vietnam.'),
  },
  {
    hoi: c('Báo nhầm thì sao?', 'What if it is wrong?'),
    dap: c('Có lúc báo nhầm. Màn khẩn cấp nào cũng có lối thoát ra, và bác báo lại được cho đội.', 'It is wrong sometimes. Every emergency screen has a way out, and you can tell us about it.'),
  },
  {
    hoi: c('“Chưa thấy dấu hiệu rủi ro” nghĩa là gì?', 'What does “No clear risk signals found” mean?'),
    dap: c('Là chưa thấy gì trong phần bác đưa vào. Đó không phải lời bảo đảm.', 'Nothing was seen in what you gave it. It is not a guarantee.'),
  },
  {
    hoi: c('Mất mạng có dùng được không?', 'Does it work offline?'),
    dap: c('Các bước xử lý khi lỡ chuyển tiền và số tổng đài ngân hàng vẫn mở được. Kiểm tin đầy đủ thì cần mạng.', 'The steps after a mistaken transfer and the bank hotlines still open. A full check needs a connection.'),
  },
];
