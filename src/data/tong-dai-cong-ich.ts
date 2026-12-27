/**
 * SỐ ĐIỆN THOẠI CÔNG ÍCH — nằm sẵn trong gói, xem được khi mất mạng.
 *
 * ⚠️ MỖI SỐ ĐỀU ĐỌC TỪ TRANG CHÍNH THỨC, ghi ở `docs/KIEM-SO-TONG-DAI-28-12-2026.md`.
 * Số nào không xác nhận được thì KHÔNG nằm ở đây, kể cả khi có người đưa cho:
 *   · 069.219.4053: các nguồn ghi đơn vị khác nhau.
 *   · 1900 1288: chỉ là số điện lực Hà Nội, cả nước dùng 1558 từ 15/8/2026.
 * Số NGÂN HÀNG không để ở đây: chúng phải qua người duyệt (`support-directory.json`).
 */
export interface SoCongIch {
  ma: string;
  ten: { vi: string; en: string };
  viec: { vi: string; en: string };
  so: string;
  /** Gọi (`tel:`) hay nhắn tin (`sms:`). */
  kieu: 'goi' | 'nhan';
  /** Mẫu tin soạn sẵn. Bác tự điền rồi tự bấm gửi. */
  mauTin?: string;
  nguon: string;
  ngay: string;
}

const NGAY = '2026-12-27';

export const SO_CONG_ICH: readonly SoCongIch[] = [
  { ma: 'cong_an', ten: { vi: 'Công an', en: 'Police' }, viec: { vi: 'Bị đe doạ, vừa mất tiền', en: 'Threats, or money just lost' }, so: '113', kieu: 'goi', nguon: 'congan.hanoi.gov.vn', ngay: NGAY },
  { ma: 'cap_cuu', ten: { vi: 'Cấp cứu y tế', en: 'Ambulance' }, viec: { vi: 'Có người đau ốm, tai nạn', en: 'Illness or accident' }, so: '115', kieu: 'goi', nguon: 'tphcm.chinhphu.vn', ngay: NGAY },
  { ma: 'bao_cuoc_goi', ten: { vi: 'Báo cuộc gọi lừa đảo', en: 'Report scam calls' }, viec: { vi: 'Báo số vừa gọi cho bác', en: 'Report the number that called' }, so: '156', kieu: 'goi', nguon: 'nospam.vncert.vn', ngay: NGAY },
  { ma: 'bao_tin_nhan', ten: { vi: 'Nhắn tin báo lừa đảo', en: 'Report by text' }, viec: { vi: 'Soạn: LD, số lạ, rồi nội dung', en: 'Write: LD, the number, then the content' }, so: '5656', kieu: 'nhan', mauTin: 'LD ', nguon: 'nospam.vncert.vn', ngay: NGAY },
  { ma: 'dien_luc', ten: { vi: 'Điện lực cả nước', en: 'Electricity, nationwide' }, viec: { vi: 'Hỏi tiền điện, bị doạ cắt điện', en: 'Bills, or threats to cut power' }, so: '1558', kieu: 'goi', nguon: 'evn.com.vn', ngay: NGAY },
  { ma: 'bao_hiem', ten: { vi: 'Bảo hiểm xã hội', en: 'Social insurance' }, viec: { vi: 'Hỏi lương hưu, thẻ bảo hiểm y tế', en: 'Pension and health card questions' }, so: '1900 9068', kieu: 'goi', nguon: 'baohiemxahoi.gov.vn', ngay: NGAY },
  { ma: 'thuc_pham', ten: { vi: 'Cục An toàn thực phẩm', en: 'Food Administration' }, viec: { vi: 'Hỏi về thực phẩm chức năng', en: 'Questions about supplements' }, so: '024 3846 4489', kieu: 'goi', nguon: 'vfa.gov.vn', ngay: NGAY },
];

/** Địa chỉ bấm được của một số. Tin nhắn chỉ SOẠN SẴN, không tự gửi. */
export function duongGoi(s: Pick<SoCongIch, 'so' | 'kieu' | 'mauTin'>): string {
  const so = s.so.replace(/[^\d+]/g, '');
  if (s.kieu === 'goi') return `tel:${so}`;
  return `sms:${so}${s.mauTin ? `?body=${encodeURIComponent(s.mauTin)}` : ''}`;
}
