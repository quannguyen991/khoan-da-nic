/**
 * CHỮ CỦA MÀN "SOI ĐƯỜNG LINK" — 29/12/2026. Luật như `catalog.ts`: đủ hai ngôn ngữ, không nhãn "an toàn", không hứa,
 * không trách. Nhãn mức KHÔNG nằm ở đây: lấy từ `NHAN` trong catalog.ts (§4.1).
 */
import type { Lang } from './i18n';
import { xungHo } from './lib/xung-ho';

type Cap = { vi: string; en: string };
const c = (vi: string, en: string): Cap => ({ vi: xungHo(vi), en });

export const SOI_LINK = {
  TIEU_DE: c('Soi đường link', 'Check a link'),
  PHU: c('Dán địa chỉ trang web. Cháu hỏi nhiều nơi cùng lúc, không tự mở trang.', 'Paste a web address. Khoan Đã asks several sources at once and does not open the page itself.'),
  O_NHAP: c('Địa chỉ trang web cần soi', 'Web address to check'),
  GOI_Y: c('Ví dụ: ten-trang.com', 'For example: site-name.com'),
  SOI_TU_TIN: c('Soi kỹ đường link trong tin', 'Look closely at the link'),
  SOI: c('Soi ngay', 'Check now'),
  DANG_SOI: c('Đang hỏi…', 'Asking…'),
  LINK_HONG: c('Cháu chưa đọc được địa chỉ này. Bác chép lại cả đường link nhé.', 'This address could not be read. Please copy the whole link again.'),
  MAT_MANG: c('Chưa hỏi được máy chủ. Bác thử lại sau ít phút, và khoan bấm vào link.', 'The server could not be reached. Try again in a few minutes, and hold off opening the link.'),
  QUAY_LAI: c('Quay lại', 'Back'),
  KET_LUAN: c('Kết luận', 'Result'),
  CHO_KET_LUAN: c('Đang hỏi các nơi…', 'Asking the sources…'),
  LY_DO: c('Vì sao', 'Why'),
  LUAT_QUYET: c('Mức này do bộ luật cố định đưa ra. AI chỉ chỉ ra dấu hiệu.', 'This level comes from fixed safety rules. AI only points out signals.'),
  CHUA_KIEM: c('Chưa kiểm được', 'Not checked'),

  DIA_CHI: c('Đọc địa chỉ', 'Reading the address'),
  CHU_TRANG: c('Chủ trang là phần tô đậm. Chữ ở phần khác ai cũng tự đặt được.', 'The highlighted part is the real owner. Anyone can write anything in the rest.'),
  TRANG_THAT: c('Trang chính thức là {x}. Địa chỉ này là trang khác.', 'The official site is {x}. This address is a different site.'),
  CHINH_CHU: c('Tên miền này trùng với tên miền chính thức cháu đang lưu.', 'This domain matches an official domain on our list.'),
  DICH_RUT_GON: c('Link rút gọn này dẫn tới địa chỉ trên.', 'The short link leads to the address above.'),
  KHONG_TON_TAI: c('Tên miền này hiện không có trên mạng. Có thể đã bị gỡ, hoặc gõ thiếu chữ.', 'This domain is not on the internet right now. It may have been taken down, or a letter is missing.'),

  DAY_DOC: c('Đọc địa chỉ thế nào', 'How to read an address'),
  VD_1: c('Tên ngân hàng đứng trước không có nghĩa gì. Chủ trang là phần cuối, ngay trước dấu gạch chéo.', 'A bank name at the front means nothing. The owner is the last part, right before the slash.'),
  VD_2: c('Chữ r và n đứng sát nhau trông như chữ m. Nhìn từng chữ một.', 'The letters r and n side by side look like m. Read letter by letter.'),
  VD_3: c('Link rút gọn giấu nơi đến. Dán vào đây để biết nó dẫn tới đâu.', 'A short link hides where it goes. Paste it here to find out.'),
  CAC_PHIA: c('Các phía đã hỏi', 'Sources asked'),
  CO_THAY: c('Có trong danh sách trang lừa', 'On a list of scam sites'),
  DANG_CHAN: c('Đang chặn trang này', 'Blocking this site'),
  CHUA_CHAN: c('Chưa chặn', 'Not blocking it'),
  CHUA_THAY_KHO: c('Chưa thấy trong {x} tên miền', 'Not among {x} domains'),
  KHONG_TRA_LOI: c('Chưa trả lời', 'No answer yet'),
  KHONG_CO_TREN_MANG: c('Tên miền không có trên mạng', 'Domain is not online'),
  DANG_HOI: c('Đang hỏi', 'Asking'),
  LUAT: c('Bộ luật Khoan Đã', 'Khoan Đã rules'),
  LUAT_THAY: c('Thấy {x} dấu hiệu', '{x} signals found'),
  LUAT_KHONG: c('Chưa thấy dấu hiệu trong địa chỉ', 'No signal seen in the address'),
  AI: c('AI đọc', 'AI reading'),
  AI_DA: c('Đã đọc, kết quả gộp vào bộ luật', 'Done, merged into the rules'),
  AI_KHONG: c('Lượt này không có AI đọc', 'No AI reading this time'),
  QUET: c('Máy quét trang Cloudflare', 'Cloudflare page scan'),
  QUET_THAY: c('Báo trang có hại', 'Reports a harmful page'),
  QUET_KHONG: c('Chưa báo gì', 'Reports nothing'),
  QUET_CHUA: c('Chưa mở trang', 'Page not opened'),

  THONG_TIN: c('Thông tin thêm', 'More information'),
  CHUA_TRA: c('Chưa tra được', 'Not found'),
  NGAY_DANG_KY: c('Ngày đăng ký', 'Registered'),
  TUOI_MOI: c('Mới {x} ngày. Trang lừa thường rất mới.', 'Only {x} days old. Scam sites are often very new.'),
  NGAY_HET_HAN: c('Ngày hết hạn', 'Expires'),
  NHA_DANG_KY: c('Nơi bán tên miền', 'Registrar'),
  IP: c('Địa chỉ máy chủ', 'Server address'),
  NHA_MANG: c('Nhà mạng', 'Network'),
  NUOC: c('Dải địa chỉ thuộc', 'Address range from'),
  MAY_CHU_TEN: c('Máy chủ tên miền', 'Name servers'),
  THU: c('Nhận thư điện tử', 'Accepts email'),
  CO: c('Có', 'Yes'),
  KHONG: c('Không', 'No'),
  LUU_TRU: c('Bản lưu cũ nhất', 'Oldest archived copy'),
  NGUON_TIN: c('Cháu chỉ gửi tên miền đi hỏi. Nguồn: sổ đăng ký tên miền, RIPE, Internet Archive.', 'Only the domain name is sent to these sources: domain registries, RIPE, Internet Archive.'),

  TRANG_NHIN: c('Trang trông thế nào', 'What the page looks like'),
  CHUA_MO: c('Cháu chưa mở trang này', 'This page has not been opened'),
  TAT_CHUP: c('Phần chụp trang chưa bật ở máy chủ này. Cháu mới đọc địa chỉ và hỏi các nơi giữ danh sách.', 'Page capture is not switched on at this server. So far only the address was read and the lists were asked.'),
  XIN_CHUP: c('Cloudflare có thể mở trang trong máy cách ly rồi chụp lại. Máy của bác không chạm vào trang.', 'Cloudflare can open the page in an isolated machine and take a picture. Your device never touches the page.'),
  SE_GUI: c('Địa chỉ gửi đi:', 'Address that will be sent:'),
  CONG_KHAI: c('Địa chỉ này sẽ hiện công khai ở Cloudflare. Có tên hay mã riêng của bác trong đó thì đừng gửi.', 'This address will be publicly visible at Cloudflare. If it contains your name or a private code, do not send it.'),
  DONG_Y_CHUP: c('Đồng ý, chụp trang này', 'I agree, capture this page'),
  DANG_CHUP: c('Đang mở trang trong máy cách ly. Thường mất nửa phút.', 'Opening the page in an isolated machine. This usually takes half a minute.'),
  ANH_TRANG: c('Ảnh chụp trang {x}', 'Screenshot of {x}'),
  MAY_TINH: c('Xem kiểu máy tính', 'Desktop view'),
  DIEN_THOAI: c('Xem kiểu điện thoại', 'Phone view'),
  THU_LAI: c('Thử lại', 'Try again'),
  KHAC_NGUOI: c('Trang lừa có thể hiện khác nhau với mỗi người. Ảnh này là lúc Cloudflare mở.', 'A scam page can look different to each visitor. This is what Cloudflare saw.'),

  TRONG_TRANG: c('Bên trong trang', 'Inside the page'),
  TEN_TRANG: c('Tên trang', 'Page title'),
  DOI: c('Trang đòi nhập', 'The page asks for'),
  KHONG_DOI: c('Chưa thấy ô đòi thông tin riêng', 'No field asking for private details was seen'),
  XUNG: c('Trang tự xưng {x}, nhưng tên miền không phải của {x}', 'The page presents itself as {x}, but the domain is not {x}’s'),
  TEP: c('Trang mời tải ứng dụng ngoài kho chính thức', 'The page offers an app outside the official stores'),
  GUI_SANG: c('Thông tin nhập vào được gửi sang {x}', 'What you type is sent to {x}'),
  DOI_MIEN: c('Trang tự chuyển sang {x}', 'The page redirects to {x}'),
  AI_THAY: c('AI thấy trong chữ của trang', 'AI noticed in the page text'),
  KHONG_DOC_TRONG: c('Chụp được ảnh nhưng chưa đọc được bên trong trang.', 'The picture was taken, but the inside of the page could not be read.'),

  NEN_LAM: c('Bác nên làm gì', 'What to do'),
  DUNG_NHAP: c('Đừng đăng nhập, đừng nhập mã hay số thẻ ở trang này.', 'Do not log in or enter codes or card numbers on this page.'),
  VAO_THAT: c('Cần vào thì tự gõ {x}, đừng bấm từ tin nhắn.', 'If you need the site, type {x} yourself. Do not tap from a message.'),
  VAO_APP: c('Cần thì mở ứng dụng chính thức, hoặc gọi số in trên thẻ.', 'If needed, open the official app or call the number on your card.'),
  GOI: c('Gọi {x}', 'Call {x}'),
  HOI_CON: c('Hỏi con cháu trước khi bấm.', 'Ask your family before you tap.'),
  CHUA_THAY_1: c('Chưa thấy dấu hiệu chưa có nghĩa là trang tin được.', 'Seeing no signs does not mean the page can be trusted.'),
  CHUA_THAY_2: c('Trang đòi mã OTP hay số thẻ thì dừng lại.', 'If the page asks for a one-time code or card number, stop.'),
  CHUA_THAY_3: c('So lại phần tô đậm của địa chỉ với giấy tờ bác có.', 'Compare the highlighted part of the address with papers you have.'),

  CHEP: c('Chép bản tóm tắt', 'Copy a summary'),
  DA_CHEP: c('Đã chép. Bác dán vào tin nhắn cho con.', 'Copied. Paste it into a message to your family.'),
  KHONG_CHEP: c('Máy chưa cho chép. Bác chụp màn hình này nhé.', 'Copying was blocked. Please take a screenshot instead.'),
  IN: c('In bản này', 'Print this'),
  LO_NHAP: c('Tôi lỡ nhập thông tin rồi', 'I already entered my details'),
  KE_CONG_DONG: c('Kể với cộng đồng', 'Tell the community'),
  TOM_TAT: c('Khoan Đã đã soi đường link', 'Khoan Đã checked this link'),
} satisfies Record<string, Cap>;

/** Tên từng nguồn; khoá trùng `MA_NGUON` ở backend/src/soi-link/nguon.js (có test đối chiếu). */
export const TEN_NGUON: Record<string, Cap> = {
  kho_khoan_da: c('Kho trang lừa của Khoan Đã', 'Khoan Đã scam-site list'),
  loc_cloudflare: c('Bộ lọc Cloudflare', 'Cloudflare filter'),
  loc_quad9: c('Bộ lọc Quad9', 'Quad9 filter'),
  so_dang_ky: c('Sổ đăng ký tên miền', 'Domain registry'),
  mang: c('Nhà mạng', 'Network'),
  may_chu_ten: c('Máy chủ tên miền', 'Name servers'),
  kho_luu_tru: c('Internet Archive', 'Internet Archive'),
};

export const O_TRANG_DOI: Record<string, Cap> = {
  mat_khau: c('Mật khẩu', 'Password'),
  ma_otp: c('Mã OTP', 'One-time code'),
  so_the: c('Số thẻ', 'Card number'),
  cccd: c('Số căn cước', 'ID number'),
};

/** Khoá trùng `maLoi` của POST /api/soi-link/chup. */
export const LOI_CHUP: Record<string, Cap> = {
  CHUA_BAT: SOI_LINK.TAT_CHUP,
  DANG_BAN: c('Đang có người khác chụp. Bác đợi mười giây rồi thử lại.', 'Another capture is running. Wait ten seconds and try again.'),
  VUA_QUET: c('Trang này vừa được quét, chưa lấy lại được ảnh. Bác thử lại sau vài phút.', 'This page was just scanned and the picture is not available yet. Try again in a few minutes.'),
  HET_LUOT_THANG: c('Tháng này đã hết lượt chụp.', 'No captures left this month.'),
  LOI_DICH_VU: c('Cloudflare chưa chụp được trang này. Phần trên vẫn đúng.', 'Cloudflare could not capture this page. The results above still stand.'),
  KHOA_SAI: c('Phần chụp trang ở máy chủ đang trục trặc.', 'Page capture at the server is having trouble.'),
  HONG: c('Cloudflare chưa mở được trang này. Trang có thể đã bị gỡ.', 'Cloudflare could not open this page. It may have been taken down.'),
  QUA_LAU: c('Chờ lâu quá mà chưa có ảnh. Bác thử lại nhé.', 'This took too long. Please try again.'),
};

export type MaChu = keyof typeof SOI_LINK;
export const docSoi = (ma: MaChu, lang: Lang, x?: string | number): string => SOI_LINK[ma][lang].split('{x}').join(String(x ?? ''));
export const docCap = (b: Record<string, Cap>, ma: string, lang: Lang): string => b[ma]?.[lang] ?? '';
