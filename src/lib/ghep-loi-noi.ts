/**
 * GHÉP CHỮ TỪ BỘ NHẬN GIỌNG (Web Speech API) — 29/11/2026.
 *
 * Người dùng báo: nói "công an bảo tôi chuyển khoản" thì hiện nhiều dòng
 * "công / công an / công an bảo…". Chrome Android trả kết quả CỘNG DỒN: mỗi
 * phần tử trong `event.results` chứa lại cả phần trước, và thường đều `isFinal`.
 * Nối thẳng các phần tử là lặp chữ.
 *
 * Hàm thuần, không đụng DOM — để test được bằng `node --test`.
 */

export type MotKetQua = { transcript: string; isFinal: boolean };

/** Gọn khoảng trắng và xuống dòng thành một dấu cách. */
export const gonChu = (s: string): string => (s || '').replace(/\s+/g, ' ').trim();

const soKhop = (s: string): string => gonChu(s).toLocaleLowerCase('vi');

/**
 * Đọc toàn bộ `event.results` của MỘT lượt nghe, trả về phần đã chốt và phần tạm.
 * Phần tử sau bắt đầu bằng phần tử trước ⇒ là bản cộng dồn, thay chứ không nối.
 */
export function ghepKetQuaNghe(results: ArrayLike<MotKetQua>): { chot: string; tam: string } {
  const doan: MotKetQua[] = [];
  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    if (!r) continue;
    const text = gonChu(r.transcript ?? '');
    if (!text) continue;
    const truoc = doan[doan.length - 1];
    if (truoc) {
      const a = soKhop(truoc.transcript);
      const b = soKhop(text);
      if (b === a || (a.startsWith(b) && truoc.isFinal)) {
        // Bản lặp lại hoặc bản cũ ngắn hơn bản đã chốt — bỏ.
        if (r.isFinal && !truoc.isFinal) truoc.isFinal = true;
        continue;
      }
      if (b.startsWith(a + ' ')) {
        if (truoc.isFinal && !r.isFinal) {
          // Đã chốt phần đầu, phần đuôi còn đang nói dở.
          doan.push({ transcript: gonChu(text.slice(truoc.transcript.length)), isFinal: false });
        } else {
          doan[doan.length - 1] = { transcript: text, isFinal: r.isFinal };
        }
        continue;
      }
    }
    doan.push({ transcript: text, isFinal: !!r.isFinal });
  }
  const chot = gonChu(doan.filter((d) => d.isFinal).map((d) => d.transcript).join(' '));
  const tam = gonChu(doan.filter((d) => !d.isFinal).map((d) => d.transcript).join(' '));
  return { chot, tam };
}

/** Nối hai đoạn bằng đúng một dấu cách; đoạn sau đã chứa đoạn trước thì giữ đoạn sau. */
export function noiDoan(truoc: string, sau: string): string {
  const a = gonChu(truoc);
  const b = gonChu(sau);
  if (!a) return b;
  if (!b) return a;
  if (soKhop(b) === soKhop(a) || soKhop(b).startsWith(soKhop(a) + ' ')) return b;
  return `${a} ${b}`;
}
