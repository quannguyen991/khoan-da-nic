/**
 * GIỌNG ĐỌC VÀ LỜI GỌI bác đã chọn (27/12/2026).
 *
 * ⚠️ KHÔNG GHI "GIỌNG BẮC / TRUNG / NAM" TRÊN NÚT. Android và trình duyệt chỉ cho biết ngôn ngữ và một
 *    mã nội bộ của giọng, không cho biết vùng miền. Đoán rồi ghi lên nút là khai một điều không biết.
 *    Bác nghe thử từng giọng máy đang có và chọn giọng quen tai.
 */
const KHOA = 'khoan_da_giong_doc';
export type LoiGoi = 'bac' | 'co_chu';
export interface ChonGiong { giong: string | null; loiGoi: LoiGoi }

export function docChonGiong(): ChonGiong {
  try {
    const x = JSON.parse(localStorage.getItem(KHOA) || '{}') as Partial<ChonGiong>;
    return { giong: typeof x.giong === 'string' ? x.giong.slice(0, 200) : null, loiGoi: x.loiGoi === 'co_chu' ? 'co_chu' : 'bac' };
  } catch { return { giong: null, loiGoi: 'bac' }; }
}
export function luuChonGiong(x: ChonGiong): void {
  try { localStorage.setItem(KHOA, JSON.stringify(x)); } catch { /* kho đầy: lượt này vẫn dùng được, lần sau về mặc định */ }
}
