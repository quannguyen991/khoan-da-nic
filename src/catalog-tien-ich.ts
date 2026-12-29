/**
 * CHỮ CỦA BỘ TIỆN ÍCH HẰNG NGÀY VÀ MÀN CẤP CỨU (27/12/2026).
 *
 * Tách khỏi `catalog.ts` để gói chính không phình thêm. Luật y hệt tệp đó: đủ hai
 * ngôn ngữ, không nhãn "an toàn", không hứa lấy lại tiền, không trách ai (§4.1, §11).
 * `test/tien-ich-hang-ngay.test.js` quét tệp này.
 *
 * Con số và câu chữ về ngân hàng, luật lấy từ `docs/KIEM-SO-TONG-DAI-28-12-2026.md`
 * và `docs/KIEM-NGUON-LUAT-KY-THUAT-28-12-2026.md`. Sửa số thì sửa ở đó trước.
 */
import type { Lang } from './catalog';
import { xungHo } from './lib/xung-ho';

type Cap = { vi: string; en: string };
const c = (vi: string, en: string): Cap => ({ vi: xungHo(vi), en });

export const chuTienIch = (bang: Record<string, Cap>, ma: string, lang: Lang): string => bang[ma]?.[lang] ?? '';

// ═══════════════ Thanh trượt xác nhận ═══════════════

export const TRUOT: Record<string, Cap> = {
  KEO: c('Kéo hết sang phải để đồng ý', 'Slide all the way right to agree'),
  XONG: c('Đã đồng ý', 'Agreed'),
  TUNG_NAC: c('Kéo khó? Bấm từng nấc', 'Hard to slide? Tap step by step'),
  NAC: c('Nấc {n} trên 4', 'Step {n} of 4'),
  BUOC: c('Bước {n} trên 3', 'Step {n} of 3'),
  B1: c('Chỗ này chưa khớp', 'This does not add up'),
  B2: c('Ai bảo bác làm việc này?', 'Who told you to do this?'),
  B3: c('Bác tự quyết định', 'You decide'),
  NGUOI_LA: c('Người lạ gọi', 'A stranger called'),
  KHOAN_CHUYEN: c('Khoan chuyển', 'Hold the money'),
  GOI_CON: c('Gọi con cháu', 'Call family'),
  XEM_KY: c('Tôi đã xem kỹ', 'I have looked closely'),
  KHONG_LAM: c('Thôi, không làm nữa', 'Stop, do not do it'),
  THU_CHUYEN: c('Thử chuyển (mô phỏng)', 'Try the transfer (simulation)'),
  LAN_DAU: c('Đây là lần đầu bác chuyển tiền cho {ten}.', 'This is your first transfer to {ten}.'),
  DA_THU: c('Xong phần thử. Không có đồng nào được chuyển thật.', 'Simulation finished. No real money was moved.'),
};

// ═══════════════ Cấp cứu khi vừa mất tiền hoặc lỡ cài app lạ ═══════════════
//
// ⚠️ Không viết "giờ vàng" hay một mốc phút nào: không có nguồn, và dễ bị đọc thành
// "còn chừng đó thời gian để lo". Việc đúng là làm NGAY.

export const CAP_CUU: Record<string, Cap> = {
  NUT_VAO: c('Vừa lỡ chuyển tiền?', 'Just sent money by mistake?'),
  TIEU_DE: c('Cấp cứu khi vừa bị lừa', 'Emergency help after a scam'),
  MO_DAU: c(
    'Chuyện này gặp ở mọi lứa tuổi. Giờ mình làm từng việc, càng sớm càng tốt.',
    'This happens to people of every age. Take it one step at a time, as soon as you can.',
  ),
  KHONG_HUA: c(
    'Không ai hứa chắc lấy lại được tiền. Báo sớm thì ngân hàng và công an dễ xử lý hơn.',
    'No one can promise the money back. Reporting early makes it easier for the bank and police to act.',
  ),
  QUAY_LAI: c('Quay lại', 'Back'),
  GOI_113: c('Gọi 113', 'Call 113'),
  GOI_NHA: c('Gọi {ten}', 'Call {ten}'),
  THEM_NHA: c('Thêm số người nhà', 'Add a family number'),
  NGUOI_NHA: c('người nhà', 'family'),

  M_NGAN_HANG: c('Gọi ngân hàng khoá lại', 'Call the bank to lock it'),
  DOC_CAU: c('Đọc câu này cho tổng đài:', 'Read this to the bank:'),
  CAU_KHOA: c(
    '“Tôi vừa bị lừa. Nhờ khoá thẻ và khoá ngân hàng số giúp tôi. Nhờ ghi nhận tra soát khoản tiền vừa chuyển.”',
    '“I have just been scammed. Please lock my card and my digital banking, and log a dispute for the transfer I just made.”',
  ),
  KHOA_HAI: c(
    'Khoá thẻ chưa chắc đã khoá ngân hàng số. Bác nhờ khoá cả hai.',
    'Locking the card may not lock digital banking. Ask for both.',
  ),

  M_APP: c('Lỡ cài app lạ', 'Installed an unknown app'),
  APP_KHI_NAO: c(
    'Dùng khi lỡ cài app từ đường link, như VNeID giả hay app thuế giả.',
    'Use this if you installed an app from a link, such as a fake VNeID or tax app.',
  ),
  APP_1: c('Bật chế độ máy bay, tắt cả Wi-Fi. Rút SIM nếu rút được.', 'Turn on airplane mode and turn off Wi-Fi. Take out the SIM if you can.'),
  APP_2: c('Đừng mở app ngân hàng. Đừng gõ mật khẩu hay mã PIN trên máy này.', 'Do not open banking apps. Do not type any password or PIN on this phone.'),
  APP_3: c('Mượn máy khác gọi ngân hàng, nhờ khoá thẻ và ngân hàng số.', 'Borrow another phone to call the bank and lock the card and digital banking.'),
  APP_4: c('Trên máy khác, đổi mật khẩu ngân hàng, email và Zalo.', 'On another device, change your bank, email and Zalo passwords.'),
  APP_5: c('Chụp lại tên app lạ, rồi nhờ người rành máy khôi phục cài đặt gốc.', 'Take a photo of the app’s name, then ask someone skilled to factory reset the phone.'),
  APP_6: c('Ra công an phường, xã trình báo, hoặc gọi 113.', 'Report to the local police, or call 113.'),

  M_BANG_CHUNG: c('Gom bằng chứng', 'Gather evidence'),
  BC_TAI_KHOAN: c('Tên và số tài khoản đã nhận tiền', 'Name and account number that received the money'),
  BC_GIO_TIEN: c('Giờ chuyển và số tiền', 'Time and amount of the transfer'),
  BC_BIEN_LAI: c('Ảnh biên lai chuyển tiền', 'A photo of the receipt'),
  BC_SO_GOI: c('Số điện thoại đã gọi cho bác', 'The phone number that called you'),
  BC_TIN_NHAN: c('Ảnh chụp tin nhắn', 'Screenshots of the messages'),
  BC_APP_LINK: c('Tên app hoặc đường link', 'The app name or the link'),
  BC_GHI_CHU: c('Các ô này chỉ để bác nhớ, không gửi đi đâu.', 'These boxes are only a reminder. Nothing is sent anywhere.'),
  LAP_HO_SO: c('Lập tờ trình báo', 'Prepare a report'),

  M_NOI_GI: c('Con cháu nói gì lúc này', 'What family can say now'),
  NOI_1: c('“Bố mẹ gọi cho con là đúng rồi. Giờ mình gọi ngân hàng trước đã.”', '“You did the right thing calling me. Let us call the bank first.”'),
  NOI_2: c('“Nhiều người gặp chuyện này lắm. Lỗi là ở kẻ lừa.”', '“This happens to many people. The scammer is the one at fault.”'),
  NOI_3: c('“Con ở đây. Mình làm từng việc một.”', '“I am here. We will do one thing at a time.”'),
  NOI_HOI: c('Khoan hỏi vì sao. Hỏi: “Lúc đó họ nói những gì?”', 'Do not ask why yet. Ask: “What did they say to you?”'),
  LAN_HAI: c(
    'Mấy ngày tới có thể có người tự xưng công an hay luật sư, hứa lấy lại tiền rồi xin phí. Đó là lừa lần hai. Đừng chuyển thêm đồng nào.',
    'In the coming days someone may claim to be police or a lawyer and offer to recover the money for a fee. That is a second scam. Do not send anything more.',
  ),
  CHIA_SE: c('Mở bảng chia sẻ cho cả nhà', 'Open the share sheet for family'),

  M_KHIEN: c('Bật khiên chờ 24 giờ', 'Turn on the 24-hour hold'),
  KH_LA_GI: c(
    'Trước ngày 1/3/2027, các ngân hàng phải có cách giữ khoản tiền lớn ít nhất 24 giờ trước khi chuyển đi.',
    'Before 1 March 2027, banks must be able to hold large transfers for at least 24 hours.',
  ),
  KH_KHI_NAO: c(
    'Ngân hàng chỉ giữ khi có đủ hai điều: số tiền từ mức đã đặt trở lên, và cả năm qua chưa từng chuyển mức đó cho người nhận này.',
    'The bank holds it only if both are true: the amount reaches the set limit, and you have not sent that much to this payee in the past year.',
  ),
  KH_MUC: c(
    'Mức đặt sẵn là 400 triệu đồng. Khoản nhỏ hơn mức này vẫn đi ngay.',
    'The default limit is 400 million dong. Anything smaller still goes through at once.',
  ),
  KH_HA: c(
    'Nhà mình có thể xin hạ xuống khoảng 5 đến 20 triệu. Chủ tài khoản là người quyết định.',
    'Your family can ask to lower it to about 5 to 20 million. The account holder decides.',
  ),
  KH_B1: c('Gọi tổng đài hoặc ra quầy, hỏi ngân hàng đã có chờ 24 giờ chưa.', 'Call or visit the bank and ask if the 24-hour hold is available yet.'),
  KH_B2: c('Nếu có rồi, nhờ họ hạ mức cho tài khoản này.', 'If it is, ask them to lower the limit for this account.'),
  KH_B3: c('Hỏi cách huỷ lệnh đang chờ. Ghi ra giấy, dán cạnh điện thoại.', 'Ask how to cancel a held transfer. Write it down and keep it by the phone.'),
  KH_HUY: c('Khi cần huỷ, đọc câu này cho tổng đài:', 'To cancel, read this to the bank:'),
  KH_CAU_HUY: c('“Tôi có một lệnh chuyển tiền đang chờ. Tôi muốn huỷ lệnh đó.”', '“I have a transfer on hold. I want to cancel it.”'),
  KH_CHUA_BIET: c(
    'Khoan Đã không biết ngân hàng của nhà mình đã có tính năng này chưa.',
    'Khoan Đã does not know whether your bank offers this yet.',
  ),
  KH_NGUON: c('Theo Công văn 6190/NHNN-TT ngày 14/7/2026 của Ngân hàng Nhà nước.', 'Based on State Bank of Vietnam letter 6190/NHNN-TT, 14 July 2026.'),
};

// ═══════════════ Tiện ích hằng ngày ═══════════════

export const TIEN_ICH: Record<string, Cap> = {
  TIEU_DE: c('Việc hằng ngày', 'Everyday tools'),
  MO_TA: c('Nghe chuyện, tra số, kiểm quảng cáo', 'Stories, phone numbers, ad checks'),
  QUAY_LAI: c('Quay lại', 'Back'),
  M_RADIO: c('Radio Khoan Đã', 'Khoan Đã Radio'),
  M_DANH_BA: c('Số điện thoại cần có', 'Numbers to keep'),
  M_DNS: c('Chặn bớt trang độc hại', 'Block some harmful sites'),
  M_TIN_MAO: c('Tin nhắn mang tên ngân hàng', 'Texts under a bank’s name'),
  M_QUANG_CAO: c('Kiểm quảng cáo thuốc', 'Check a medicine ad'),
  M_DON_HANG: c('Đơn 0 đồng, mua qua livestream', 'Zero-dong parcels and livestream buys'),

  RD_GIOI_THIEU: c('Mỗi chuyện dưới một phút, đọc chậm. Chuyện kể minh hoạ, không phải vụ việc có thật.', 'Each story is under a minute, read slowly. They are illustrations, not real cases.'),
  RD_NGHE: c('Nghe chuyện này', 'Play this story'),
  RD_DUNG: c('Dừng đọc', 'Stop'),
  RD_XEM_CHU: c('Xem chữ', 'Read the text'),
  RD_GUI: c('Mở Zalo hoặc app khác để gửi cả nhà', 'Share with family on Zalo or another app'),
  RD_DA_MO: c('Bảng chia sẻ đã mở. Bác chọn người nhận rồi bấm gửi nhé.', 'The share sheet is open. Choose who to send it to, then tap send.'),
  RD_DA_CHEP: c('Đã chép chuyện này. Bác mở Zalo rồi dán vào nhé.', 'Story copied. Open Zalo and paste it.'),
  RD_KHONG_DUOC: c('Chưa mở được bảng chia sẻ trên máy này.', 'Could not open the share sheet on this device.'),
  RD_KHONG_GIONG: c('Máy này chưa đọc được tiếng Việt. Bác đọc chữ bên dưới nhé.', 'This device cannot read it aloud yet. Please read the text below.'),

  DB_GIOI_THIEU: c('Xem được cả khi mất mạng. Ai gọi tới tự xưng những nơi này, bác cúp máy rồi gọi lại bằng số ở đây.', 'Works offline. If someone calls claiming to be one of these, hang up and call back on the number here.'),
  DB_GOI: c('Gọi {so}', 'Call {so}'),
  DB_SOAN: c('Soạn tin gửi {so}', 'Write a text to {so}'),
  DB_NGUON: c('Nguồn: {nguon}, xem ngày {ngay}', 'Source: {nguon}, seen {ngay}'),
  DB_NGAN_HANG: c('Số tổng đài ngân hàng', 'Bank hotlines'),

  QC_GIOI_THIEU: c('Chọn ảnh quảng cáo, hoặc dán chữ vào. Ảnh được đọc ngay trên máy.', 'Choose a photo of the ad or paste its text. Photos are read on this device.'),
  QC_CHON: c('Chọn ảnh quảng cáo', 'Choose a photo'),
  QC_O_CHU: c('Chữ trong quảng cáo', 'Text of the ad'),
  QC_KIEM: c('Xem quảng cáo này', 'Check this ad'),
  QC_DANG_DOC: c('Cháu đang đọc ảnh…', 'Reading the photo…'),
  QC_KHONG_DOC: c('Cháu chưa đọc được chữ trong ảnh. Bác gõ hoặc dán chữ vào ô bên dưới nhé.', 'Could not read the photo. Please type or paste the text below.'),
  QC_CO: c('Có câu nên xem lại', 'Some lines need a second look'),
  QC_KHONG_GAP: c('Cháu chưa gặp câu nào trong danh sách cần xem lại. Như vậy chưa đủ để tin món hàng này.', 'None of the lines on our watch list came up. That is not enough to trust this product.'),
  QC_CHUA_KIEM: c('Cháu chưa kiểm được', 'What we could not check'),
  CK_CHAT_LUONG: c('Hàng thật hay giả, có hợp bệnh của bác không.', 'Whether the product is genuine or suits your condition.'),
  CK_HO_SO: c('Món này đã công bố với Bộ Y tế chưa.', 'Whether it is registered with the Ministry of Health.'),
  CK_NGUOI: c('Người trong quảng cáo là người thật hay do máy dựng.', 'Whether the person in the ad is real or computer-made.'),
  D_CHUA_KHOI: c('Hứa chữa khỏi hẳn. Không ai được hứa như vậy trong quảng cáo.', 'It promises a full cure. No ad is allowed to promise that.'),
  D_NGUNG_THUOC: c('Bảo bỏ thuốc bác sĩ kê. Bác đừng tự bỏ thuốc, hỏi bác sĩ của mình trước.', 'It tells you to stop prescribed medicine. Do not stop on your own; ask your doctor first.'),
  D_BAC_SI: c('Mượn lời bác sĩ, giáo sư để bán hàng. Hình và giọng nói bây giờ máy dựng được.', 'It uses a doctor or professor to sell. Faces and voices can now be computer-made.'),
  D_GIUC: c('Giục mua ngay vì sắp hết suất.', 'It rushes you because stock is “running out”.'),
  D_COC: c('Đòi chuyển tiền trước.', 'It asks for money up front.'),
  D_THIEU_CAU: c('Cháu chưa đọc thấy câu bắt buộc “không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh”. Có thể ảnh bị cắt mất.', 'We did not read the required line “this is not a medicine and does not replace medicine”. The photo may be cropped.'),
  QC_KIEM_KY: c('Kiểm cả tin này với Khoan Đã', 'Run the full Khoan Đã check'),
  QC_GOI_Y_TE: c('Gọi Cục An toàn thực phẩm', 'Call the Food Administration'),
  QC_TRA_CONG_BO: c('Tra hồ sơ công bố sản phẩm', 'Look up the product registration'),
  QC_TRA_Y_TE: c('Tra cổng công khai y tế', 'Open the health ministry portal'),
  QC_TRA_LUU_Y: c('Hai trang này mở bằng trình duyệt và cần mạng. Có lúc trang không mở được.', 'Both open in your browser and need internet. They are sometimes unavailable.'),

  DH_GIOI_THIEU: c('Shipper đưa một gói hàng nhà mình không đặt.', 'A courier brings a parcel nobody ordered.'),
  DH_1: c('Hỏi cả nhà xem ai đặt. Không ai đặt thì không nhận, không trả tiền.', 'Ask everyone at home who ordered it. If no one did, refuse it and do not pay.'),
  DH_2: c('Đừng quét mã hay bấm link trên gói hàng để “nhận quà” hoặc “hoàn tiền”.', 'Do not scan codes or tap links on the parcel for a “gift” or “refund”.'),
  DH_3: c('Đừng đọc mã trong tin nhắn cho shipper hay người gọi tới.', 'Do not read any text-message code to the courier or a caller.'),
  LS_TIEU_DE: c('Trước khi mua qua livestream', 'Before buying on a livestream'),
  LS_1: c('Hỏi tên người bán, địa chỉ và số điện thoại. Họ né thì thôi.', 'Ask for the seller’s name, address and phone number. If they dodge, walk away.'),
  LS_2: c('Mua ngay trên sàn. Đừng chuyển khoản riêng cho người bán.', 'Pay through the platform. Do not transfer money privately.'),
  LS_3: c('Xem hàng rồi mới trả tiền.', 'Look at the goods before you pay.'),
  LS_NGUON: c('Từ 1/7/2026, Luật Thương mại điện tử 122/2025/QH15 (Điều 24) quy định trách nhiệm của người bán qua livestream.', 'From 1 July 2026, the E-commerce Law 122/2025/QH15 (Article 24) sets duties for livestream sellers.'),
  HOI_NHA: c('Chưa chắc thì hỏi cả nhà một câu.', 'Not sure? Ask the family first.'),
};

// ═══════════════ Quét mã QR ═══════════════

export const QUET_QR: Record<string, Cap> = {
  QUAY_LAI: c('Quay lại', 'Back'),
  TIEU_DE: c('Quét mã QR', 'Check a QR code'),
  GIOI_THIEU: c('Cháu đọc mã ngay trong máy, không gửi ảnh đi đâu và không tự mở gì cả.', 'The code is read on this phone. Nothing is sent and nothing opens by itself.'),
  THA: c('Kéo ảnh thả vào đây cũng được', 'You can also drop a picture here'),
  CHUP: c('Chụp mã QR', 'Take a photo of the code'),
  CHON: c('Chọn ảnh có mã QR', 'Choose a photo with a code'),
  DAN: c('Dán chữ của mã', 'Paste the code text'),
  O_DAN: c('Chữ của mã QR', 'QR code text'),
  DOC: c('Đọc mã này', 'Read this code'),
  DANG_DOC: c('Cháu đang đọc mã…', 'Reading the code…'),
  KHONG_DOC: c('Cháu chưa đọc được mã trong ảnh này. Bác chụp lại gần hơn, đủ sáng, thấy hết cả ô vuông nhé.', 'Could not read a code in this photo. Move closer, use more light, and show the whole square.'),
  L_ca_nhan: c('TÀI KHOẢN CÁ NHÂN (QRIBFTTA)', 'PERSONAL ACCOUNT (QRIBFTTA)'),
  L_don_vi: c('ĐƠN VỊ BÁN HÀNG (QRPUSH)', 'MERCHANT (QRPUSH)'),
  L_the: c('THẺ (QRIBFTTC)', 'CARD (QRIBFTTC)'),
  L_rut_tien: c('RÚT TIỀN Ở CÂY ATM (QRCASH)', 'ATM CASH WITHDRAWAL (QRCASH)'),
  L_khong_ro: c('CHƯA RÕ LOẠI TÀI KHOẢN', 'ACCOUNT TYPE UNKNOWN'),
  Y_ca_nhan: c('Tiền sẽ vào túi một người. Cơ quan nhà nước, ngân hàng, điện lực không thu tiền qua tài khoản cá nhân.', 'The money goes to one person. Government offices, banks and utilities do not collect through personal accounts.'),
  Y_don_vi: c('Mã này tự ghi là của nơi bán hàng.', 'The code says it belongs to a merchant.'),
  Y_the: c('Tiền sẽ vào một chiếc thẻ, không phải tài khoản của cơ quan nào.', 'The money goes to a card, not to an organisation’s account.'),
  Y_rut_tien: c('Mã này dùng để rút tiền. Chỉ quét khi chính bác đang đứng ở cây ATM.', 'This code withdraws cash. Only use it when you are standing at the ATM.'),
  Y_khong_ro: c('Mã không ghi rõ loại, nên cháu chưa biết đây là tài khoản gì.', 'The code does not state a known type.'),
  MAC_DINH: c('Mã không ghi loại, nên cháu xếp theo quy ước chung.', 'The code does not state a type, so this is the default meaning.'),
  NGAN_HANG: c('Ngân hàng', 'Bank'),
  SO_TK: c('Số tài khoản', 'Account number'),
  SO_THE: c('Số thẻ', 'Card number'),
  TEN: c('Tên ghi trong mã', 'Name written in the code'),
  TIEN: c('Số tiền điền sẵn', 'Pre-filled amount'),
  CHUA_DIEN: c('Mã chưa điền số tiền', 'No amount in the code'),
  NOI_DUNG: c('Nội dung chuyển', 'Transfer note'),
  CAN_XEM: c('Chỗ này nên xem lại', 'Please look at this again'),
  CHUA_KIEM: c('Cháu chưa kiểm được', 'What we could not check'),
  CK_NGUOI: c('Người nhận là ai. Loại và tên đều do người làm mã tự ghi.', 'Who the recipient is. The type and name were written by whoever made the code.'),
  CK_TEN: c('Tên thật của chủ tài khoản. Bác xem tên app ngân hàng hiện ra, khác thì dừng.', 'The real account name. Check the name your bank app shows, and stop if it differs.'),
  CK_TOAN_VEN: c('Mã có bị sửa hay cắt thiếu không, vì mã thiếu phần tự kiểm.', 'Whether the code was altered, because its self-check part is missing.'),
  CK_TRANG: c('Trang web này làm gì. Cháu chưa mở và chưa kiểm nó.', 'What this website does. We have not opened or checked it.'),
  TIEN_5: c('Mã điền sẵn {x} đ. Bác đọc lại số này thật chậm trước khi chuyển.', 'The code pre-fills {x} VND. Read the amount slowly before you transfer.'),
  TIEN_400: c('Mã điền sẵn {x} đ. Khoản từ 400 triệu tới người nhận mới có thể được ngân hàng giữ lại 24 giờ (Công văn 6190/NHNN-TT). Ai giục bác chia nhỏ để né là dấu hiệu lừa đảo.', 'The code pre-fills {x} VND. Transfers from 400 million to a new recipient may be held for 24 hours by the bank (letter 6190/NHNN-TT). Being told to split it to avoid the hold is a scam sign.'),
  TRONG_SO: c('Bác đã đánh dấu tài khoản này trước đây.', 'You marked this account before.'),
  DANH_DAU: c('Đánh dấu tài khoản này là đáng ngờ', 'Mark this account as suspicious'),
  BO_DAU: c('Bỏ dấu tài khoản này', 'Remove the mark'),
  DAU_O_MAY: c('Dấu chỉ nằm trong máy này. Cháu không gửi số tài khoản đi đâu.', 'The mark stays on this phone. The account number is not sent anywhere.'),
  DAU_HONG: c('Máy chưa cho lưu dấu này.', 'This phone did not let us save the mark.'),
  HOI_CON: c('Nhờ con xem khoản này', 'Ask family about this transfer'),
  CHEP: c('Chép số tài khoản', 'Copy the account number'),
  CHEP_KEO: c('Kéo để vẫn chép số', 'Slide to copy anyway'),
  DA_CHEP: c('Đã chép số tài khoản.', 'Account number copied.'),
  CHEP_HONG: c('Máy chưa cho chép. Bác đọc số trên màn hình nhé.', 'Copying is blocked. Please read the number on screen.'),
  LINK_TIEU_DE: c('Mã này dẫn tới một trang web', 'This code leads to a website'),
  LINK_Y: c('Đây không phải mã chuyển tiền. Cháu không tự mở trang này.', 'This is not a transfer code. We will not open the page for you.'),
  LENH_TIEU_DE: c('Mã này ra lệnh cho máy', 'This code gives your phone a command'),
  LENH_Y: c('Mã muốn máy tự gọi, nhắn tin hoặc mở ứng dụng. Cháu đã giữ lại, không chạy.', 'It wants the phone to call, text or open an app. We stopped it and did not run it.'),
  KHAC_TIEU_DE: c('Mã này không phải mã chuyển tiền', 'This is not a bank transfer code'),
  KHAC_Y: c('Cháu chỉ đọc được chữ bên dưới.', 'We could only read the text below.'),
  CHU_TRONG_MA: c('Chữ trong mã', 'Text in the code'),
  KIEM_KY: c('Kiểm kỹ với Khoan Đã', 'Run the full Khoan Đã check'),
  KIEM_KY_Y: c('Lần kiểm này có gửi chữ trong mã lên máy chủ Khoan Đã.', 'This check sends the code text to the Khoan Đã server.'),
  QUET_KHAC: c('Quét mã khác', 'Check another code'),
  MAY_TIEU_DE: c('Máy của bác đang mở mấy cửa này', 'These doors are open on your phone'),
  MAY_ADB: c('Gỡ lỗi USB đang bật. Người cắm dây vào máy có thể điều khiển máy.', 'USB debugging is on. Someone with a cable could control this phone.'),
  MAY_NPT: c('Chế độ nhà phát triển đang bật. Bác không tự bật thì nên tắt.', 'Developer options are on. Turn them off if you did not enable them.'),
  MAY_NGAN_HANG: c('Từ 1/3/2026, app ngân hàng có thể tự thoát khi gỡ lỗi USB đang bật (Thông tư 77/2025/TT-NHNN).', 'Since 1 March 2026 bank apps may close themselves while USB debugging is on (Circular 77/2025/TT-NHNN).'),
  MAY_KHONG_DOC: c('Cháu chưa xem được cài đặt của máy.', 'We could not read this phone’s settings.'),
  MAY_NGUON_LA: c('Xem app nào được cài ứng dụng lạ', 'See which apps may install unknown apps'),
};

// ═══════════════ Tin nhắn mạo tên (trạm phát sóng giả) ═══════════════

export const TIN_MAO: Record<string, Cap> = {
  TIEU_DE: c('Tin mang tên ngân hàng vẫn có thể giả', 'A text with your bank’s name can still be fake'),
  Y_1: c('Kẻ gian dùng máy phát sóng giả để gửi tin mang đúng tên như Vietcombank hay VietnamPost.', 'Criminals use fake cell towers to send texts under names like Vietcombank or VietnamPost.'),
  Y_2: c('Tin giả nằm chung một chỗ với các tin thật cũ, nên nhìn tên thì không phân biệt được.', 'The fake text sits in the same thread as real ones, so the name tells you nothing.'),
  Y_3: c('Có đường dẫn trong tin thì đừng bấm. Bác tự mở app ngân hàng, hoặc gọi số in sau thẻ.', 'If it has a link, do not tap it. Open your bank app yourself, or call the number on your card.'),
};

// ═══════════════ DNS riêng trên Android ═══════════════

export const DNS_RIENG: Record<string, Cap> = {
  GIOI_THIEU: c('Android 9 trở lên có sẵn một chỗ để chặn bớt trang độc hại. Bác không cần cài thêm gì.', 'Android 9 and later has a built-in setting that blocks many harmful sites. Nothing to install.'),
  B_1: c('Mở Cài đặt, vào mục Mạng, tìm dòng "DNS riêng tư". Máy Samsung: Kết nối, rồi Cài đặt kết nối khác.', 'Open Settings, go to Network and find "Private DNS". On Samsung: Connections, then More connection settings.'),
  B_2: c('Chọn dòng có chữ "tên máy chủ", rồi dán địa chỉ bên dưới vào.', 'Choose the option with "provider hostname" and paste the address below.'),
  B_3: c('Bấm Lưu, rồi mở thử một trang bác hay đọc xem có vào được không.', 'Tap Save, then open a page you often read to see that it loads.'),
  CHEP: c('Chép địa chỉ này', 'Copy this address'),
  DA_CHEP: c('Đã chép địa chỉ.', 'Address copied.'),
  CHEP_HONG: c('Máy chưa cho chép. Bác gõ theo địa chỉ trên màn hình nhé.', 'Copying is blocked. Please type the address shown.'),
  MO_CAI_DAT: c('Mở Cài đặt mạng', 'Open network settings'),
  MO_HONG: c('Máy này không mở thẳng được. Bác vào Cài đặt giúp cháu nhé.', 'This phone cannot open it directly. Please open Settings yourself.'),
  GIOI_HAN: c('Điều cần biết trước khi bật', 'Before you turn it on'),
  H_VPN: c('Khi máy đang bật VPN thì phần này ngừng chạy.', 'It stops working while a VPN is on.'),
  H_SOT: c('Nó chỉ chặn những trang đã bị báo. Trang mới lập vẫn lọt.', 'It only blocks sites already reported. New ones still get through.'),
  H_RIENG_TU: c('Tên các trang bác mở sẽ gửi tới Quad9, một tổ chức ở Thụy Sĩ, thay cho nhà mạng.', 'The names of sites you open go to Quad9, a Swiss organisation, instead of your carrier.'),
  H_MAT_MANG: c('Nếu tự nhiên mất mạng, bác quay lại đúng chỗ đó và chọn "Tự động".', 'If the internet stops, go back to the same place and choose "Automatic".'),
  NEXT_TIEU_DE: c('Nhà mình đã dùng NextDNS', 'We already use NextDNS'),
  NEXT_Y: c('Con cháu mở hồ sơ NextDNS, mục Private DNS, chép địa chỉ có đuôi dns.nextdns.io rồi dán vào ô ở bước 2.', 'Open your NextDNS profile, find Private DNS, copy the address ending in dns.nextdns.io and paste it in step 2.'),
};

// ═══════════════ Pha 5 (28/12/2026) ═══════════════

/** Câu máy đọc to. Màn khẩn cấp ở chế độ chỉ nghe đọc lần lượt THO → KHONG_CHUYEN → GOI → TOI_ON. */
export const DOC_TO: Record<string, Cap> = {
  CONG_TAC: c('Tự động đọc to mọi cảnh báo', 'Read every alert aloud'),
  CONG_TAC_Y: c('Bác chỉ cần nghe, không cần đọc.', 'Just listen, no reading needed.'),
  CON_CHUA_KIEM: c('Có thứ cháu chưa kiểm được, bác xem trên màn hình.', 'Some things were not checked, please see the screen.'),
  THO: c('Bác hít vào một hơi chậm. Mình không cần vội.', 'Take one slow breath. There is no need to rush.'),
  KHONG_CHUYEN: c('Bác chưa chuyển tiền, chưa đọc mã cho ai.', 'Do not send money and do not read out any code.'),
  GOI_CON: c('Bác bấm nút vàng để gọi cho người nhà.', 'Press the yellow button to call your family.'),
  GOI_113: c('Bác bấm nút vàng để gọi một một ba.', 'Press the yellow button to call one one three.'),
  TOI_ON: c('Nếu bác ổn, kéo xuống cuối màn hình rồi bấm nút cuối cùng để ra ngoài.', 'If you are fine, scroll to the bottom and press the last button to leave.'),
};

export const SO_TIN_CAY: Record<string, Cap> = {
  QUAY_LAI: c('Quay lại', 'Back'),
  TIEU_DE: c('Sổ tin cậy', 'Trusted numbers'),
  MO_DAU: c('Có tin xưng là con cháu hay điện lực, cháu so số trong tin với sổ này.', 'When a message claims to be family or the power company, its number is compared with this list.'),
  KHONG_MO: c('Cháu chưa mở được sổ trên máy này. Bác đóng ứng dụng rồi mở lại giúp cháu.', 'This list could not be opened. Please close the app and open it again.'),
  KHONG_MO_KQ: c('Cháu chưa mở được sổ tin cậy để so số trong tin', 'I could not open your trusted numbers to compare this message'),
  TRONG: c('Sổ chưa có số nào.', 'No numbers saved yet.'),
  THEM: c('Thêm một số', 'Add a number'),
  DAN: c('Chép số từ hoá đơn, giấy tờ, hoặc số đang dùng. Đừng chép từ tin nhắn vừa nhận.', 'Copy numbers from a bill, papers, or a number already in use. Never from a message just received.'),
  CUA_AI: c('Số này của ai', 'Whose number is it'),
  LOAI: c('Loại số', 'Type of number'),
  VAI_con_chau: c('Con cháu', 'Family'),
  VAI_dien_luc: c('Điện lực', 'Power company'),
  VAI_cap_nuoc: c('Cấp nước', 'Water company'),
  VAI_cong_an: c('Công an phường', 'Ward police'),
  LOAI_dien_thoai: c('Số điện thoại', 'Phone number'),
  LOAI_tai_khoan: c('Số tài khoản', 'Bank account'),
  TEN: c('Tên gọi', 'Name'),
  LUU: c('Lưu vào sổ', 'Save'),
  DA_LUU: c('Đã lưu trên máy này.', 'Saved on this phone.'),
  DA_XOA: c('Đã xoá khỏi sổ.', 'Removed from the list.'),
  LOI_LUU: c('Máy chưa lưu được. Sổ cũ vẫn còn nguyên.', 'Could not save. The old list is unchanged.'),
  LOI_SO: c('Số này chưa đúng. Bác xem lại giúp cháu.', 'That number does not look right. Please check it.'),
  DAY: c('Sổ đã đủ 40 số. Bác xoá bớt rồi thêm nhé.', 'The list is full at 40 numbers. Please remove one first.'),
  XOA: c('Xoá', 'Remove'),
  XOA_TEN: c('Xoá {ten}', 'Remove {ten}'),
  XOA_THAT: c('Xoá số này', 'Remove this number'),
  GIU_LAI: c('Giữ lại', 'Keep it'),
  O_DAU: c('Sổ chỉ nằm trên máy này, không gửi đi đâu. Gỡ ứng dụng là sổ mất theo.', 'The list stays on this phone and is never sent anywhere. Removing the app removes it.'),
  LECH_DT: c('Số {so} KHÔNG trùng với số của {ten} bác đã lưu trong sổ tin cậy.', 'The number {so} does NOT match the one you saved for {ten}.'),
  LECH_TK: c('Tài khoản {so} KHÔNG trùng với tài khoản của {ten} bác đã lưu trong sổ tin cậy.', 'Account {so} does NOT match the account you saved for {ten}.'),
  DOC_LECH_DT: c('Số điện thoại trong tin KHÔNG trùng với số của {ten} bác đã lưu.', 'The phone number in this message does NOT match the one you saved for {ten}.'),
  DOC_LECH_TK: c('Số tài khoản trong tin KHÔNG trùng với tài khoản của {ten} bác đã lưu.', 'The account in this message does NOT match the one you saved for {ten}.'),
  LECH_VIEC: c('Bác gọi lại bằng số đã lưu rồi hãy tính tiếp.', 'Call the saved number before doing anything else.'),
  GOI_DA_LUU: c('Gọi số đã lưu', 'Call the saved number'),
};

export const THE_NHANH: Record<string, Cap> = {
  QUAY_LAI: c('Quay lại', 'Back'),
  TIEU_DE: c('Thẻ Khoan Đã', 'Khoan Đã cards'),
  MO_DAU: c('Dành cho con cháu: dán cạnh điện thoại để bố mẹ chạm hoặc quét là mở đúng chỗ.', 'For family: place these by the phone so parents can tap or scan to open the right screen.'),
  T_noi: c('Kể chuyện vừa gặp', 'Say what happened'),
  'T_cap-cuu': c('Vừa lỡ chuyển tiền', 'I just sent money'),
  'T_hoi-con': c('Gọi hoặc nhắn con', 'Call or text family'),
  QR: c('Mã QR mở màn {ten}', 'QR code that opens {ten}'),
  CHEP: c('Chép đường dẫn', 'Copy link'),
  DA_CHEP: c('Đã chép.', 'Copied.'),
  CHEP_HONG: c('Máy chưa cho chép. Anh chị gõ theo địa chỉ trên màn hình nhé.', 'Copying is blocked. Please type the address shown.'),
  IN: c('In ba mã này', 'Print these codes'),
  NFC: c('Ghi thẻ chạm NFC', 'Write an NFC tag'),
  N1: c('Mua thẻ NTAG213. Dán lên đồ kim loại thì chọn loại chống kim loại, thẻ thường sẽ không đọc được.', 'Buy an NTAG213 tag. For metal surfaces pick an on-metal tag, ordinary ones cannot be read there.'),
  N2: c('Cài một ứng dụng ghi thẻ, ví dụ NFC Tools. Chọn ghi thẻ, thêm bản ghi loại URL.', 'Install a tag writing app such as NFC Tools. Choose write, then add a URL record.'),
  N3: c('Dán đường dẫn đã chép vào. Để nó là bản ghi đầu tiên và duy nhất, rồi áp thẻ vào lưng máy.', 'Paste the copied link. Keep it as the first and only record, then hold the tag to the back of the phone.'),
  N4: c('Chạm thử bằng máy của bố mẹ. Đúng màn rồi mới khoá thẻ ở chế độ chỉ đọc. Khoá xong không sửa lại được.', 'Test it with your parent’s phone. Only then lock the tag as read-only. Locking cannot be undone.'),
  N5: c('In mã QR dán ngay bên cạnh, phòng khi máy không có NFC.', 'Print the QR code next to it for phones without NFC.'),
  LUU_Y: c('Điều cần biết', 'Good to know'),
  N_LUU_Y: c('Thẻ chỉ mở màn, không tự gọi và không tự gửi gì. iPhone từ đời XS và phần lớn máy Android có NFC đọc được khi màn hình đang sáng. Thỉnh thoảng xem lại thẻ, vì người khác có thể dán thẻ của họ đè lên.', 'A tag only opens a screen; it never calls or sends anything. iPhone XS and later and most Android phones with NFC read it while the screen is on. Check the tag now and then, because someone could stick theirs on top.'),
  IP: c('iPhone: gõ hai lần vào lưng máy', 'iPhone: tap the back twice'),
  IP_MO: c('Gõ hai lần, máy tự chụp màn hình, đọc chữ trong ảnh rồi mở Khoan Đã để kiểm. Cài một lần, năm bước.', 'Tap twice and the phone takes a screenshot, reads its text and opens Khoan Đã to check it. Set up once, five steps.'),
  I1: c('Mở ứng dụng Phím tắt (Shortcuts), bấm dấu cộng để tạo phím tắt mới.', 'Open the Shortcuts app and tap the plus sign to create a shortcut.'),
  I2: c('Thêm "Chụp ảnh màn hình" (Take Screenshot), rồi "Trích xuất văn bản từ hình ảnh" (Extract Text from Image).', 'Add "Take Screenshot", then "Extract Text from Image".'),
  I3: c('Thêm "Mã hoá URL" (URL Encode) cho phần chữ vừa lấy được.', 'Add "URL Encode" for the extracted text.'),
  I4: c('Thêm "Mở URL" (Open URLs). Dán địa chỉ bên dưới, rồi chèn chữ đã mã hoá vào ngay sau dấu bằng cuối cùng.', 'Add "Open URLs". Paste the address below and insert the encoded text right after the last equals sign.'),
  I5: c('Vào Cài đặt, Trợ năng, Cảm ứng, Chạm vào mặt sau, Chạm hai lần. Chọn phím tắt vừa tạo.', 'Go to Settings, Accessibility, Touch, Back Tap, Double Tap. Choose the new shortcut.'),
  IP_GIOI_HAN: c('Chữ trong ảnh được gửi lên máy chủ Khoan Đã để kiểm, còn ảnh thì ở lại máy. Trang mở trong trình duyệt, và iPhone thường đòi bấm nút Đọc to một lần mới phát tiếng.', 'The text is sent to the Khoan Đã server to be checked; the picture stays on the phone. The page opens in the browser, and iPhone usually needs one tap on Read aloud before it plays sound.'),
};

export const CHIEU: Record<string, Cap> = {
  TIEU_DE: c('Chiêu lừa tuần này, nghe 30 giây', 'This week’s trick, 30 seconds'),
  NGHE: c('Nghe chuyện', 'Listen'),
  DUNG: c('Dừng', 'Stop'),
  XEM_CHU: c('Xem chữ', 'Show the text'),
  TU_VIET: c('Chuyện do Khoan Đã tự viết để cả nhà cùng nghe. Tuần sau có chuyện khác.', 'Written by Khoan Đã for the family, not a real case. A new one next week.'),
};

/** Thẻ cài bản web vào máy (components/CaiVaoMay.tsx). Chỉ hiện khi trình duyệt cho cài. */
export const CAI_MAY = {
  TIEU_DE: c('Cài Khoan Đã vào máy', 'Install Khoan Đã on this device'),
  GIAI_THICH: c('Mở nhanh như một ứng dụng. Trên điện thoại Android, bác còn chia sẻ tin thẳng vào đây được.', 'Opens like an app. On Android phones you can also share a message straight into it.'),
  NUT: c('Cài', 'Install'),
};
