import { useCallback, type SyntheticEvent } from 'react';

/**
 * CHỐNG CHẠM ĐÚP DO RUN TAY (Pha 5, 28/12/2026).
 *
 * Chạm đầu chạy ngay, các chạm trong 600 ms sau đó bị bỏ. KHÔNG đợi hết 600 ms rồi mới chạy: nút gọi con mà trễ
 * nửa giây thì bác tưởng máy hỏng và bấm tiếp.
 *
 * ⚠️ MỐC DÙNG CHUNG CẢ APP, không riêng từng nút. Ca hỏng thật của tay run là chạm thứ hai rơi trúng nút của MÀN VỪA
 *    HIỆN RA ở đúng chỗ đó, nên màn khẩn cấp cũng gọi `khoaCham()` lúc mở.
 * ⚠️ Chạm bị bỏ KHÔNG gia hạn khoá. Gia hạn thì người run liên tục không bao giờ bấm được nút gọi.
 */
export const KHOA_RUN_TAY_MS = 600;
let moc = Number.NEGATIVE_INFINITY;

export function khoaCham(luc: number = performance.now()): void { moc = luc; }

export function nhanCham(luc: number = performance.now()): boolean {
  if (luc - moc < KHOA_RUN_TAY_MS) return false;
  moc = luc;
  return true;
}

/** `onClick={cham(() => …)}`. Với thẻ `<a href="tel:">` thì `cham()` trần là đủ để chặn chạm thứ hai. */
export function useAntiTremorClick() {
  return useCallback((lam?: () => void) => (e?: SyntheticEvent) => {
    if (!nhanCham()) { e?.preventDefault(); e?.stopPropagation(); return; }
    lam?.();
  }, []);
}
