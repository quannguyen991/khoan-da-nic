/**
 * SỔ TÀI KHOẢN BÁC ĐÃ ĐÁNH DẤU — chỉ nằm trong máy này.
 *
 * Lưu `SHA256("BIN:SỐ_TÀI_KHOẢN")`, không lưu số thô.
 *
 * ⚠️ SHA-256 KHÔNG MUỐI CỦA MỘT SỐ TÀI KHOẢN LÀ DÒ NGƯỢC ĐƯỢC: số tài khoản chỉ có chừng
 * chục chữ số. Băm ở đây để người mở lén bộ nhớ máy không đọc ngay ra số, KHÔNG phải để
 * gửi đi. Vì vậy sổ này không có đường lên mạng; muốn đối chiếu cộng đồng thì đi lối khác.
 *
 * ⚠️ SỔ BẮT ĐẦU RỖNG. Không đóng gói sẵn "danh sách đen" nào: chưa có nguồn nào cho phép,
 * và một mục sai là quy kết oan một người (§11, §12). Mục trong sổ do chính bác đánh dấu.
 */
import { tinhSha256Hex } from './vietqr-inspector';

const KHOA = 'khoan_da_so_den_tai_khoan';
const TRAN = 500;

export async function bamTaiKhoan(bin: string | null, soTaiKhoan: string | null): Promise<string | null> {
  const so = (soTaiKhoan ?? '').replace(/[\s.-]+/g, '').toUpperCase();
  return bin && so ? tinhSha256Hex(`${bin}:${so}`) : null;
}

function doc(): string[] {
  try {
    const d: unknown = JSON.parse(localStorage.getItem(KHOA) ?? '[]');
    return Array.isArray(d) ? d.filter((x): x is string => typeof x === 'string' && /^[0-9a-f]{64}$/.test(x)) : [];
  } catch {
    return [];
  }
}

export const coTrongSo = (bam: string | null): boolean => bam !== null && doc().includes(bam);

/** @returns `false` khi máy không cho ghi (chế độ riêng tư, bộ nhớ đầy): màn phải nói ra. */
export function datDauTaiKhoan(bam: string, danhDau: boolean): boolean {
  const con = doc().filter((x) => x !== bam);
  if (danhDau) con.push(bam);
  try {
    localStorage.setItem(KHOA, JSON.stringify(con.slice(-TRAN)));
    return true;
  } catch {
    return false;
  }
}
