/**
 * TRA CỨU & GẮN NHÃN SỐ ĐIỆN THOẠI CỤC BỘ (100% OFFLINE).
 *
 * Khớp logic với `KhoNhanSoDienThoai.java` trên Android (`CallScreeningService`).
 * - Chỉ lưu nhãn người dùng tự gán trên máy (`localStorage`), không tải danh bạ lên mạng (§6.9).
 * - Không bao giờ nói "An toàn" (§4.1 · §11) và không hứa chặn cuộc gọi (§12).
 */

export type MaNhanSdt =
  | 'QUOC_TE_RUI_RO'
  | 'QUOC_TE_LA'
  | 'DAU_SO_TONG_DAI_AO'
  | 'DAU_SO_1900'
  | 'GIA_CONG_AN'
  | 'GIA_NGAN_HANG'
  | 'GIA_GIAO_HANG'
  | 'QUANG_CAO'
  | 'NGUOI_QUEN'
  | 'CHUA_CO_NHAN';

export interface KetQuaNhanSdt {
  soChuanHoa: string;
  maNhan: MaNhanSdt;
  nguon: 'tu_gan' | 'dau_so_tu_dong' | 'chua_co';
  canCanhBao: boolean;
  tieuDe: string;
  moTa: string;
}

const KHOA_LUU = 'khoan_da_nhan_sdt_v1';

export const DAU_SO_QUOC_TE_RUI_RO: readonly string[] = [
  '+224', '+232', '+252', '+375', '+371', '+381', '+563', '+255',
  '+881', '+882', '+883', '+231', '+247', '+257', '+216', '+229',
  '+234', '+674', '+676',
];

export const DAU_SO_TONG_DAI_AO_VN: readonly string[] = [
  '024999', '028999', '024888', '028888', '024777', '028777',
  '024666', '028666', '059', '099',
];

export const CAC_NHAN_TU_GAN: ReadonlyArray<{ ma: MaNhanSdt; vi: string; en: string }> = [
  { ma: 'GIA_CONG_AN', vi: 'Giả công an / cơ quan', en: 'Fake police / authority' },
  { ma: 'GIA_NGAN_HANG', vi: 'Giả ngân hàng / ví', en: 'Fake bank / wallet' },
  { ma: 'GIA_GIAO_HANG', vi: 'Shipper / giao hàng giả', en: 'Fake delivery / courier' },
  { ma: 'QUANG_CAO', vi: 'Quảng cáo / làm phiền', en: 'Spam / telemarketing' },
  { ma: 'NGUOI_QUEN', vi: 'Người quen của nhà', en: 'Known family contact' },
];

export function chuanHoaSoDienThoai(raw: string): string {
  const s = String(raw || '').trim();
  const coCong = s.startsWith('+');
  const chiSo = s.replace(/[^0-9]/g, '');
  if (!chiSo) return '';
  if (coCong) {
    if (chiSo.startsWith('84') && chiSo.length >= 10) return `0${chiSo.slice(2)}`;
    return `+${chiSo}`;
  }
  if (chiSo.startsWith('00')) {
    const sau = chiSo.slice(2);
    if (sau.startsWith('84') && sau.length >= 10) return `0${sau.slice(2)}`;
    return `+${sau}`;
  }
  if (chiSo.startsWith('84') && chiSo.length >= 10) return `0${chiSo.slice(2)}`;
  return chiSo;
}

export function docKhoNhanSdt(): Record<string, MaNhanSdt> {
  try {
    const raw = localStorage.getItem(KHOA_LUU);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function luuNhanSdtCucBo(soRaw: string, maNhan: MaNhanSdt | null): void {
  const so = chuanHoaSoDienThoai(soRaw);
  if (!so) return;
  try {
    const kho = docKhoNhanSdt();
    if (!maNhan || maNhan === 'CHUA_CO_NHAN') {
      delete kho[so];
    } else {
      kho[so] = maNhan;
    }
    localStorage.setItem(KHOA_LUU, JSON.stringify(kho));
  } catch {
    // ignore storage errors
  }
}

function moTaNhan(ma: MaNhanSdt, lang: 'vi' | 'en'): { tieuDe: string; moTa: string } {
  const en = lang === 'en';
  switch (ma) {
    case 'QUOC_TE_RUI_RO':
      return en
        ? { tieuDe: 'High-risk international prefix', moTa: 'Frequently abused for impersonation or callback scams. Do not read OTPs or transfer money.' }
        : { tieuDe: 'Đầu số quốc tế rủi ro cao', moTa: 'Đầu số nước ngoài thường bị dùng để giả danh cơ quan hoặc nháy máy lừa đảo. Không đọc mã OTP hay chuyển tiền.' };
    case 'QUOC_TE_LA':
      return en
        ? { tieuDe: 'Unfamiliar international number', moTa: 'Verify carefully if you are not expecting an overseas call. Authorities in Vietnam do not work via foreign numbers.' }
        : { tieuDe: 'Đầu số quốc tế lạ', moTa: 'Cơ quan công an, thuế, ngân hàng Việt Nam không gọi làm việc bằng đầu số nước ngoài.' };
    case 'DAU_SO_TONG_DAI_AO':
      return en
        ? { tieuDe: 'Virtual landline / VoIP prefix', moTa: 'Commonly used by spoofed hotlines pretending to be banks, utilities, or couriers. Verify independently.' }
        : { tieuDe: 'Đầu số tổng đài ảo hay bị giả mạo', moTa: 'Đầu số này hay bị lợi dụng giả danh ngân hàng, điện lực, giao hàng hoặc đòi nợ. Hãy gọi lại số chính thức để kiểm chứng.' };
    case 'DAU_SO_1900':
      return en
        ? { tieuDe: '1900 paid hotline prefix', moTa: 'Verify this 1900 number directly on the official website or the back of your bank card before calling back.' }
        : { tieuDe: 'Đầu số 1900 tính cước', moTa: 'Kiểm tra đúng số in ở mặt sau thẻ ngân hàng hoặc trang chính thức trước khi gọi lại.' };
    case 'GIA_CONG_AN':
      return en
        ? { tieuDe: 'Labeled: Fake police / authority', moTa: 'Previously tagged on this device as an authority impersonator.' }
        : { tieuDe: 'Đã gắn nhãn: Giả công an / cơ quan', moTa: 'Số này từng được gắn nhãn giả danh cơ quan chức năng trên máy của gia đình.' };
    case 'GIA_NGAN_HANG':
      return en
        ? { tieuDe: 'Labeled: Fake bank / wallet', moTa: 'Previously tagged on this device as a bank impersonator.' }
        : { tieuDe: 'Đã gắn nhãn: Giả ngân hàng / ví', moTa: 'Số này từng được gắn nhãn giả danh ngân hàng hoặc ví điện tử trên máy.' };
    case 'GIA_GIAO_HANG':
      return en
        ? { tieuDe: 'Labeled: Fake delivery / courier', moTa: 'Previously tagged on this device as a fake shipper/delivery scam.' }
        : { tieuDe: 'Đã gắn nhãn: Shipper / giao hàng giả', moTa: 'Số này từng được gắn nhãn giả danh giao hàng thu phí trên máy.' };
    case 'QUANG_CAO':
      return en
        ? { tieuDe: 'Labeled: Spam / telemarketing', moTa: 'Previously tagged on this device as nuisance/advertising.' }
        : { tieuDe: 'Đã gắn nhãn: Quảng cáo / làm phiền', moTa: 'Số này từng được đánh dấu làm phiền trên máy.' };
    case 'NGUOI_QUEN':
      return en
        ? { tieuDe: 'Labeled: Known family contact', moTa: 'Marked by your family. Still verify with your daily family code if asked for urgent money.' }
        : { tieuDe: 'Đã gắn nhãn: Người quen của nhà', moTa: 'Số đã lưu bởi gia đình. Nếu hỏi mượn tiền gấp, vẫn nên đối chiếu mật hiệu gia đình hôm nay.' };
    default:
      return en
        ? { tieuDe: 'No warning label found yet', moTa: 'Not matched to risky prefixes or local tags yet. Stay cautious if asked for money, OTPs, or app installs.' }
        : { tieuDe: 'Chưa thấy nhãn cảnh báo trên máy', moTa: 'Số này chưa khớp đầu số rủi ro hay nhãn đã lưu. Vẫn cần cảnh giác nếu người gọi đòi tiền, OTP hoặc cài ứng dụng.' };
  }
}

export function traCuuNhanSdt(soRaw: string, lang: 'vi' | 'en' = 'vi', khoTuGan = docKhoNhanSdt()): KetQuaNhanSdt {
  const so = chuanHoaSoDienThoai(soRaw);
  if (!so) {
    const m = moTaNhan('CHUA_CO_NHAN', lang);
    return { soChuanHoa: '', maNhan: 'CHUA_CO_NHAN', nguon: 'chua_co', canCanhBao: false, ...m };
  }
  const tuGan = khoTuGan[so];
  if (tuGan) {
    const m = moTaNhan(tuGan, lang);
    return { soChuanHoa: so, maNhan: tuGan, nguon: 'tu_gan', canCanhBao: tuGan !== 'NGUOI_QUEN', ...m };
  }
  if (so.startsWith('+')) {
    const ma: MaNhanSdt = DAU_SO_QUOC_TE_RUI_RO.some((p) => so.startsWith(p))
      ? 'QUOC_TE_RUI_RO'
      : 'QUOC_TE_LA';
    return { soChuanHoa: so, maNhan: ma, nguon: 'dau_so_tu_dong', canCanhBao: true, ...moTaNhan(ma, lang) };
  }
  if (so.startsWith('1900')) {
    return { soChuanHoa: so, maNhan: 'DAU_SO_1900', nguon: 'dau_so_tu_dong', canCanhBao: true, ...moTaNhan('DAU_SO_1900', lang) };
  }
  if (DAU_SO_TONG_DAI_AO_VN.some((p) => so.startsWith(p))) {
    return { soChuanHoa: so, maNhan: 'DAU_SO_TONG_DAI_AO', nguon: 'dau_so_tu_dong', canCanhBao: true, ...moTaNhan('DAU_SO_TONG_DAI_AO', lang) };
  }
  return { soChuanHoa: so, maNhan: 'CHUA_CO_NHAN', nguon: 'chua_co', canCanhBao: false, ...moTaNhan('CHUA_CO_NHAN', lang) };
}
