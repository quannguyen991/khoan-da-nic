/** Chữ của màn Bản tin lừa đảo. Mã nhóm trùng `NHOM_TIN` trong backend/src/ban-tin.js. */
import type { Lang } from './catalog';
import { xungHo } from './lib/xung-ho';

type Cap = { vi: string; en: string };
const c = (vi: string, en: string): Cap => ({ vi: xungHo(vi), en });

export const chuBanTin = (ma: keyof typeof BAN_TIN, lang: Lang): string => BAN_TIN[ma][lang];

export const BAN_TIN = {
  TIEU_DE: c('Bản tin lừa đảo', 'Scam news'),
  O_NGAN: c('Bản tin', 'News'),
  GIOI_THIEU: c('Tiêu đề và đoạn mở đầu là của báo. Bấm vào để đọc bài gốc.', 'Headlines and openings come from the publisher. Tap to read the original.'),
  QUAY_LAI: c('Quay lại', 'Back'),
  LOC: c('Lọc tin theo thủ đoạn', 'Filter by type of scam'),
  DANG_LAY: c('Đang lấy tin từ các báo…', 'Getting the latest headlines…'),
  TRONG: c('Chưa có tin nào lấy về được lúc này.', 'No headlines could be loaded right now.'),
  XEM_THEM: c('Xem thêm tin', 'Show more'),
  TIM: c('Tìm trong tin', 'Search the news'),
  KHONG_KHOP: c('Không có tin nào khớp.', 'No headlines match.'),
  CHIA_SE: c('Chia sẻ bài này', 'Share this article'),
  DA_CHEP: c('Đã chép đường dẫn.', 'Link copied.'),
  KHONG_CHIA_SE: c('Chưa chia sẻ được. Bác bấm vào bài rồi chép địa chỉ.', 'Could not share. Open the article and copy its address.'),
  THU_LAI: c('Thử lấy lại', 'Try again'),
  NGHE: c('Nghe bài này', 'Listen to this article'),
  DUNG: c('Dừng đọc', 'Stop reading'),
  KHONG_DOC: c('Máy chưa đọc được bài này.', 'This device could not read it aloud.'),
  MOI: c('Mới', 'New'),
  TIN_CU: c('Đang hiện tin lưu lúc {luc}.', 'Showing headlines saved at {luc}.'),
  XEM_TAT_CA: c('Xem tất cả bản tin', 'See all scam news'),
  DOC_DUOC: c('Lần này đọc được {n}/{m} nguồn báo và cơ quan cảnh báo, lúc {luc}.', 'Read {n} of {m} news and agency sources at {luc}.'),
  CHUA_KIEM: c('Những thứ chưa kiểm được', 'Not checked'),
};

export const NHOM_BAN_TIN = {
  tat_ca: c('Tất cả', 'All'),
  canh_bao: c('Cách nhận ra', 'How to spot'),
  gia_danh: c('Giả danh', 'Impersonation'),
  ngan_hang: c('Ngân hàng', 'Banking'),
  dau_tu: c('Đầu tư, việc làm', 'Jobs, investing'),
  mua_ban: c('Mua bán', 'Shopping'),
  cong_nghe: c('Công nghệ', 'Tech tricks'),
  nha_dat: c('Nhà đất', 'Property'),
  suc_khoe: c('Sức khoẻ', 'Health'),
  tinh_cam: c('Tình cảm', 'Romance'),
  khac: c('Vụ khác', 'Other cases'),
};
export type MaNhom = keyof typeof NHOM_BAN_TIN;
