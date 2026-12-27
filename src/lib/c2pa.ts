/**
 * NHÃN NGUỒN GỐC ẢNH (C2PA) — CHỈ CÓ TIN TỐT, KHÔNG CÓ TIN XẤU (27/12/2026).
 *
 * ⚠️ Ảnh không mang nhãn là chuyện thường: Zalo, Facebook và ảnh chụp màn hình đều làm mất nhãn. Nên
 *    "không có nhãn" không hiện gì cả, không bao giờ bị coi là dấu hiệu giả.
 * ⚠️ "Chữ ký đúng" chưa đủ để hiện huy hiệu: ai cũng tự tạo được khoá rồi tự ký. Bộ kiểm phải đối chiếu
 *    người ký với danh sách được tin cậy (`TIN_CAY`). Chữ ký đúng mà người ký lạ thì tính là chưa kiểm được.
 * ⚠️ CHƯA ĐÓNG GÓI BỘ KIỂM NÀO. Khi thêm `@contentauth/c2pa-web` thì dùng bản từ 0.8.3 trở lên
 *    (CVE-2026-34711), tệp .wasm phục vụ từ chính máy chủ này và tắt mọi lượt tải manifest từ xa.
 */
import { khoiMoTa } from './kiem-anh';

export type TrangThaiKy = 'TIN_CAY' | 'DUNG_NHUNG_LA' | 'HONG';
export interface BoKiemC2pa { kiem(tep: Uint8Array): Promise<{ trangThai: TrangThaiKy; nguoiKy?: string }> }
export type NguonGoc = { loai: 'khong_nhan' } | { loai: 'chua_kiem' } | { loai: 'huy_hieu'; nguoiKy: string };

let boKiem: BoKiemC2pa | null = null;
export function dangKyBoKiemC2pa(b: BoKiemC2pa | null): void { boKiem = b; }

/** Tìm khối JUMBF mang tên `c2pa` trong phần mô tả của tệp. Có khối này KHÔNG có nghĩa là chữ ký đúng. */
export function coNhanC2pa(tep: Uint8Array): boolean {
  const k = khoiMoTa(tep);
  return /jumb[\s\S]{0,64}c2pa/.test(k.chu);
}

export async function xemNguonGoc(tep: Uint8Array | null): Promise<NguonGoc> {
  if (!tep || !coNhanC2pa(tep)) return { loai: 'khong_nhan' };
  if (!boKiem) return { loai: 'chua_kiem' };
  try {
    const r = await boKiem.kiem(tep);
    return r.trangThai === 'TIN_CAY' && r.nguoiKy ? { loai: 'huy_hieu', nguoiKy: r.nguoiKy } : { loai: 'chua_kiem' };
  } catch { return { loai: 'chua_kiem' }; }
}
