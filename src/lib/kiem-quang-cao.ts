/**
 * XEM CHỮ TRONG QUẢNG CÁO THUỐC / THỰC PHẨM CHỨC NĂNG — chạy trên máy, không gửi đi đâu.
 *
 * ⚠️ KHÔNG PHẢI BỘ LUẬT THỨ HAI (§4.2). Hàm này không ra mức rủi ro, chỉ chỉ ra câu nên
 * xem lại. Muốn có kết luận thì màn hình đưa cả đoạn chữ sang đường phân tích chính.
 * ⚠️ `chuaKiem` LUÔN CÓ (§4.3): đọc chữ không biết được hàng thật hay giả.
 */
export type DauQuangCao = 'D_CHUA_KHOI' | 'D_NGUNG_THUOC' | 'D_BAC_SI' | 'D_GIUC' | 'D_COC' | 'D_THIEU_CAU';

export interface KetQuaQuangCao { dau: DauQuangCao[]; chuaKiem: string[] }

/** Câu này mang phủ định thì là LỜI KHUYÊN ĐÚNG ("đừng tự ý bỏ thuốc"), không phải dấu hiệu. */
const PHU_DINH = /(đừng|không nên|không được|không tự ý|chớ|tuyệt đối không|không)\s+(nên\s+|được\s+)?(tự\s+(ý\s+)?)?(ngừng|ngưng|dừng|bỏ)(\s+uống)?\s+thuốc/giu;

/** Đọc trên chữ CÒN DẤU. */
const BO_THUOC = /(?<!\p{L})(dừng|bỏ)\s+(hẳn\s+)?(uống\s+)?(hết\s+)?thuốc(?!\s+(này|lá)(?!\p{L}))/iu;

const boDau = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

const LUAT: readonly [DauQuangCao, RegExp][] = [
  ['D_CHUA_KHOI', /(chua|tri|dieu tri|het|khoi)\s+(khoi|dut diem|tan goc|dut|benh)?\s*(hoan toan|100\s*%|vinh vien|dut diem|tan goc)|(chua|dieu tri|cam ket|dam bao)\s+khoi\b|khong tai phat/],
  // Không có "dung"/"bo" ở đây: mất dấu thì "dùng thuốc" giống "dừng thuốc". Xem `BO_THUOC`.
  ['D_NGUNG_THUOC', /(ngung|khong can|khoi can)\s+(han\s+)?(uong\s+|dung\s+)?(het\s+)?thuoc(?!\s+(nay|la)\b)/],
  ['D_BAC_SI', /(bac si|bs\.|giao su|gs\.|tien si|luong y|nghe si)[^.\n]{0,80}(khuyen|gioi thieu|chia se|bi quyet|tiet lo|cam ket|san pham)/],
  ['D_GIUC', /(chi con|con lai|con dung)\s+\d+\s+(suat|hop|lo|phan)|\d+\s+(suat|hop|nguoi)\s+(cuoi|dau tien)|(chi|duy nhat)\s+(trong\s+)?hom nay|sap het hang/],
  ['D_COC', /(chuyen khoan|chuyen tien|dat coc|thanh toan)\s+(truoc|coc)|coc truoc/],
];

const LA_TPCN = /thuc pham (bao ve suc khoe|chuc nang)|tpcn|tpbvsk|vien uong|thao duoc|dong y|gia truyen/;
const CAU_BAT_BUOC = /khong phai la thuoc.{0,12}khong co tac dung thay the thuoc/s;

export function kiemQuangCao(vanBan: string): KetQuaQuangCao {
  const goc = String(vanBan ?? '').normalize('NFC');
  const chu = boDau(goc.replace(PHU_DINH, ' ')).replace(/[ \t]+/g, ' ');
  const dau = LUAT.filter(([, re]) => re.test(chu)).map(([ma]) => ma);
  if (!dau.includes('D_NGUNG_THUOC') && BO_THUOC.test(goc.replace(PHU_DINH, ' '))) dau.push('D_NGUNG_THUOC');
  if (LA_TPCN.test(chu) && !CAU_BAT_BUOC.test(boDau(goc).replace(/\s+/g, ' '))) dau.push('D_THIEU_CAU');
  return { dau, chuaKiem: ['CK_CHAT_LUONG', 'CK_HO_SO', 'CK_NGUOI'] };
}
