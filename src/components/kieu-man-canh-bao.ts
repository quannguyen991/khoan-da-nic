/**
 * MỘT BỘ KIỂU cho mọi khung và nút phụ trên màn cảnh báo (27/12/2026).
 * Trước đó mỗi khối tự khai viền, góc bo và nền riêng, đặt cạnh nhau trông như ghép từ nhiều app.
 * Chỉ có BA kiểu bề mặt: nút chính (vàng, có sẵn), nút phụ, khung tối. Khối mới thì dùng lại, đừng khai thêm.
 */
export const KHUNG_TOI = 'w-full mb-2 rounded-[22px] border-2 border-white/30 bg-black/30 p-4 text-white';
export const NUT_PHU_TOI = 'w-full min-h-[56px] rounded-[18px] border-2 border-white/40 bg-white/15 px-4 py-3 text-[17px] font-bold leading-snug text-white flex items-center justify-center gap-2';
