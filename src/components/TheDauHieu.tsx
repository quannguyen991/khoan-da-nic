/**
 * ══════ THẺ DẤU HIỆU TRÊN MÀN CẢNH BÁO — 29/11/2026 ══════
 *
 * Người dùng chê các dải dấu hiệu cũ "quá xấu": mỗi dấu hiệu một hộp đỏ sẫm có
 * viền trắng mờ và biểu tượng ⚠ vàng, xếp chồng trên nền đỏ — đỏ đè đỏ, chìm và
 * nặng. Chọn bản A: MỘT thẻ trắng, đánh số, chữ đỏ sẫm trên nền trắng — tương phản
 * cao nhất có thể trên màn đỏ, đọc được ngay cả khi đang hoảng.
 *
 * ⚠️ CHỈ ĐỔI CÁCH VẼ. Câu chữ vẫn là `lyDoHien` / `lyDoConLai` từ catalog (§HĐ luật 2),
 * không thêm, không bớt, không đổi thứ tự.
 */
export function TheDauHieu({
  cau,
  tieuDe,
  batDau = 1,
  co = 'lon',
}: {
  cau: string[];
  /** Dòng nhỏ trên đầu thẻ; bỏ trống thì không có. */
  tieuDe?: string;
  /** Số thứ tự của dòng đầu — danh sách "xem thêm" đánh số nối tiếp danh sách chính. */
  batDau?: number;
  /** 'lon' ở màn gấp (16px), 'vua' trong ô gấp "Xem dấu hiệu" (15px). */
  co?: 'lon' | 'vua';
}) {
  if (cau.length === 0) return null;
  return (
    <div className="w-full mb-2 bg-white rounded-[20px] px-4 py-3 text-left shadow-[0_10px_24px_-12px_rgba(0,0,0,0.45)]">
      {tieuDe && (
        <p className="text-[14px] font-bold text-red-800 mb-1">{tieuDe}</p>
      )}
      <ol className="flex flex-col">
        {cau.map((c, i) => (
          <li
            key={c}
            className={`flex items-start gap-3 py-2 ${i > 0 ? 'border-t border-red-100' : ''}`}
          >
            <span
              aria-hidden="true"
              className="w-7 h-7 rounded-full bg-red-50 text-red-700 font-black text-[14px] flex items-center justify-center shrink-0"
            >
              {batDau + i}
            </span>
            <span className={`${co === 'lon' ? 'text-[16px]' : 'text-[15px]'} font-bold text-red-950 leading-snug pt-0.5`}>
              {c}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
