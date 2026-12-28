/**
 * ĐƯỜNG DẪN NGẮN CHO THẺ NFC, MÃ QR VÀ PHÍM TẮT IPHONE (Pha 5).
 *
 *   /nhanh/noi       mở màn kể chuyện và nghe luôn
 *   /nhanh/cap-cuu   mở màn cấp cứu 60 phút
 *   /nhanh/hoi-con   mở danh sách người thân để gọi hoặc nhắn
 *   /nhanh/chia-se   nội dung từ bảng chia sẻ của điện thoại
 *
 * Chỉ mở MÀN. Không đường nào tự gọi, tự nhắn hay tự gửi: ai cũng dán được một mã QR lên tường.
 *
 * ⚠️ Phím tắt iPhone đặt chữ sau dấu `#`: phần đó trình duyệt giữ lại trên máy, không gửi theo địa chỉ trang.
 */
export type LoiNhanh = 'noi' | 'cap-cuu' | 'hoi-con';
export const LOI_NHANH: readonly LoiNhanh[] = ['noi', 'cap-cuu', 'hoi-con'];
const TRAN_CHU = 5000;

export function docLoiVao(href: string): { nhanh: LoiNhanh } | { chu: string; tuDoc: boolean } | null {
  let u: URL; try { u = new URL(href); } catch { return null; }
  const m = /^\/nhanh\/([a-z-]+)\/?$/.exec(u.pathname);
  const ma = m?.[1];
  const nhanh = LOI_NHANH.find((x) => x === ma);
  if (nhanh) return { nhanh };
  const sauThang = new URLSearchParams(u.hash.slice(1));
  const p = sauThang.has('chia_se') ? sauThang : u.searchParams;
  if (ma !== 'chia-se' && !p.has('chia_se')) return null;
  const phan = [p.get('text') || p.get('title'), p.get('url')].map((x) => x?.trim()).filter(Boolean) as string[];
  const chu = [...new Set(phan)].join('\n').slice(0, TRAN_CHU);
  return chu ? { chu, tuDoc: ma === 'chia-se' || p.get('autoSpeak') === '1' } : null;
}

/** Trong APK địa chỉ trang là `localhost`, đem in ra thẻ thì máy khác không mở được. */
export const TRANG_CHINH = 'https://khoanda.com';
export function gocTrang(goc: string = typeof location === 'undefined' ? '' : location.origin): string {
  return /^https:\/\/(?!localhost(?::|$))/.test(goc) ? goc : TRANG_CHINH;
}
