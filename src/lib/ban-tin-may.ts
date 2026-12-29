/** Phần chạy trên máy của màn Bản tin (test: test/ban-tin-may.test.js). */
export type TinBao = { tieuDe: string; tomTat?: string; lienKet: string; nguon: string; luc?: number | null; nhom?: string; canhBao?: boolean };
export type BanLuu = { tin: TinBao[]; luc: number; soNguon?: number; soNguonDoc?: number; chuaLayDuoc: string[] };

const khongDau = (s: string) => s.normalize('NFD').replace(/\p{Mn}/gu, '').replace(/đ/gi, 'd').toLowerCase();

/** Giữ tin chứa ĐỦ mọi từ trong ô tìm, ở tiêu đề, đoạn mở đầu hoặc tên báo. */
export function locTheoChu<T extends TinBao>(ds: T[], chu: string): T[] {
  const tu = khongDau(chu).split(/\s+/).filter(Boolean);
  if (tu.length === 0) return ds;
  return ds.filter((x) => {
    const o = khongDau(`${x.tieuDe} ${x.tomTat ?? ''} ${x.nguon}`);
    return tu.every((t) => o.includes(t));
  });
}

/** §11: tin không có tên báo hoặc đường dẫn http thì không hiện. */
export const tinHopLe = (ds: unknown): TinBao[] =>
  (Array.isArray(ds) ? ds : []).filter((x): x is TinBao => Boolean(x?.tieuDe && x?.nguon && /^https?:\/\//.test(x?.lienKet ?? '')));

/** Đọc bản tin đã lưu trên máy. Hỏng, trống hoặc không biết lưu lúc nào thì coi như không có. */
export function docBanLuu(tho: string | null): BanLuu | null {
  try {
    const d = JSON.parse(tho ?? '');
    const tin = tinHopLe(d?.tin);
    if (!tin.length || typeof d.luc !== 'number') return null;
    return { tin, luc: d.luc, soNguon: d.soNguon, soNguonDoc: d.soNguonDoc, chuaLayDuoc: Array.isArray(d.chuaLayDuoc) ? d.chuaLayDuoc : [] };
  } catch {
    return null;
  }
}
