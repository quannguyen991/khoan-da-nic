/**
 * TỆP BÁC CHỌN ĐỂ KIỂM: ảnh hoặc PDF (28/12/2026). Cả hai đi chung một biến dạng data URL; `laPdf()` là chỗ
 * duy nhất phân biệt. PDF được đọc ở máy chủ của Khoan Đã, trong bộ nhớ, không lưu lại (cùng cách với ảnh).
 */
export const PDF_TOI_DA = 10 * 1024 * 1024;
export const CHAP_NHAN = 'image/*,application/pdf';

/** Tệp quá lớn thì không gửi lên, nhưng vẫn BÁO là có một tệp chưa đọc (§4.3), nên cần một giá trị riêng. */
export const PDF_QUA_LON = 'data:application/pdf;qua-lon';

export const laPdf = (s?: string | null): boolean => typeof s === 'string' && s.startsWith('data:application/pdf');
export const laTepNhan = (f?: File | null): f is File => Boolean(f && (f.type.startsWith('image/') || f.type === 'application/pdf'));

export function docTep(f: File, xong: (duLieu: string) => void) {
  if (f.type === 'application/pdf' && f.size > PDF_TOI_DA) { xong(PDF_QUA_LON); return; }
  const doc = new FileReader();
  doc.onloadend = () => { if (typeof doc.result === 'string') xong(doc.result); };
  doc.readAsDataURL(f);
}
