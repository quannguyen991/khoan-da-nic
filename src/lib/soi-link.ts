/** Gọi /api/soi-link và đọc dần từng dòng (29/12/2026). Hàm thuần tách riêng để có bài kiểm. */
import { api } from '../api-goc';

export interface KetLuanLink { nhan: 'CAO' | 'NGHI_NGO' | 'CHUA_THAY'; maLyDo: string[]; daKiem: string[]; chuaKiem: string[]; hoKichBan: string | null; aiDaChay: boolean; canThiep: string; tam?: boolean }
export interface NguonLink { ma: string; trangThai: 'THAY' | 'LUU_Y' | 'KHONG_THAY' | 'THONG_TIN' | 'KHONG_KIEM_DUOC'; vi?: string; [k: string]: unknown }
export interface DauLink { link: string; host: string; mien: string; dichRutGon: boolean; chinhChu: boolean; trangThat: string | null; nguon: string[]; chupDuoc: boolean; diaChiGui: string }
export interface TrangLink {
  tieuDe: string; diaChiCuoi: string; cloudflareThay: boolean; docDuoc: boolean; oNhap: string[]; tepCai: string[];
  guiSang: string | null; xung: { ten: string; chinhThuc: string } | null; doiMien: string | null;
}
export type DongSoi = ({ loai: 'bat_dau' } & DauLink) | ({ loai: 'nguon' } & NguonLink) | ({ loai: 'ket_luan' } & KetLuanLink) | { loai: 'het' } | { loai: 'loi' };

const THU_TU = ['CHUA_THAY', 'NGHI_NGO', 'CAO'];
export const mucCaoHon = (a: string, b: string): boolean => THU_TU.indexOf(a) > THU_TU.indexOf(b);

/**
 * §4.2 — xem thêm bên trong trang chỉ được LÀM TĂNG cảnh giác. Lượt đầu có AI đọc cả đường link, lượt sau thì không, nên máy
 * chủ có thể trả mức thấp hơn: giữ mức cao của lượt đầu, chỉ thay phần "chưa kiểm được" theo lượt sau.
 */
export function gopLuotSau(dau: KetLuanLink, sau: KetLuanLink): KetLuanLink {
  const cao = mucCaoHon(sau.nhan, dau.nhan) ? sau : dau;
  return {
    ...cao,
    maLyDo: [...new Set([...dau.maLyDo, ...sau.maLyDo])],
    daKiem: [...new Set([...dau.daKiem, ...sau.daKiem])],
    chuaKiem: sau.chuaKiem,
    aiDaChay: dau.aiDaChay || sau.aiDaChay,
    tam: false,
  };
}

/** Cả ô chỉ có đúng một đường link (không kèm câu nào): khi đó câu hỏi chính là đường link. */
export function chiMotLink(chu: string): string | null {
  const s = chu.trim();
  if (!s || /\s/.test(s) || s.length > 2000 || s.includes('@')) return null;
  if (/^https?:\/\/[^/]+\.[^/]+/i.test(s)) return s;
  return /^(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[/?#]\S*)?$/i.test(s) ? s : null;
}

/** Đường link đầu tiên nằm trong một tin nhắn dài. Bỏ dấu câu dính ở cuối. */
export function linkTrongTin(tin: string): string | null {
  const m = /https?:\/\/[^\s<>"']+|(?<![\p{L}\d@.-])(?:[a-z0-9-]+\.)+(?:com|vn|net|org|info|top|xyz|shop|online|site|club|vip|cc|co|io|me|ly|app|link|click|live|icu|store|website)(?![\p{L}\d.-])(?:\/[^\s<>"']*)?/iu.exec(tin);
  return m ? chiMotLink(m[0].replace(/[).,;:!?…\]]+$/, '')) : null;
}

/** Tách địa chỉ để tô đậm phần thuộc về chủ trang. */
export function tachDiaChi(link: string, mien: string): { truoc: string; chu: string; sau: string } {
  const i = link.toLowerCase().indexOf(mien.toLowerCase());
  if (!mien) return { truoc: link, chu: '', sau: '' };
  const m = /^([a-z][a-z0-9+.-]*:\/\/)([^/?#]*)/i.exec(link);
  // Tên miền thật luôn nằm ở CUỐI phần máy chủ: "vietcombank.com.vn.trang-la.top" thuộc về trang-la.top.
  const giaoThuc = m?.[1]?.length ?? 0;
  const cuoi = m ? giaoThuc + (m[2] ?? '').toLowerCase().replace(/:\d+$/, '').lastIndexOf(mien.toLowerCase()) : i;
  if (cuoi < 0 || (m && cuoi < giaoThuc)) return { truoc: link, chu: '', sau: '' };
  return { truoc: link.slice(0, cuoi), chu: link.slice(cuoi, cuoi + mien.length), sau: link.slice(cuoi + mien.length) };
}

/** Địa chỉ đưa vào bản tóm tắt: chặn ứng dụng nhắn tin tự biến nó thành link bấm được. */
export const voHieuLink = (link: string): string => link.replace(/^http/i, 'hxxp').replace(/\./g, '[.]');

export async function soiLink(link: string, bao: (d: DongSoi) => void, signal: AbortSignal): Promise<'xong' | 'link_hong' | 'loi'> {
  const r = await fetch(api('/api/soi-link'), { method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ link }) });
  if (r.status === 400) return 'link_hong';
  if (!r.ok || !r.body) return 'loi';
  const doc = r.body.getReader();
  const giai = new TextDecoder();
  let du = ''; let coKetLuan = false;
  for (;;) {
    const { done, value } = await doc.read();
    du += giai.decode(value, { stream: !done });
    const dong = du.split('\n');
    du = dong.pop() ?? '';
    for (const x of dong) {
      if (!x) continue;
      const d = JSON.parse(x) as DongSoi;
      if (d.loai === 'loi') return 'loi';
      if (d.loai === 'ket_luan' && !d.tam) coKetLuan = true;
      bao(d);
    }
    if (done) break;
  }
  // §4.3 — đứt giữa chừng, chưa có kết luận cuối thì nói là chưa kiểm được.
  return coKetLuan ? 'xong' : 'loi';
}

const nghi = (ms: number, signal: AbortSignal) => new Promise<void>((ok, hong) => {
  const t = setTimeout(ok, ms);
  signal.addEventListener('abort', () => { clearTimeout(t); hong(new DOMException('', 'AbortError')); }, { once: true });
});

export type KetQuaChup = { ok: true; ma: string; trang: TrangLink; aiThay: string[]; ketLuan: KetLuanLink } | { ok: false; maLoi: string };

/** Cloudflare khuyên hỏi lại mỗi 10–30 giây; quá hai phút thì thôi. */
export async function chupTrang(link: string, signal: AbortSignal): Promise<KetQuaChup> {
  const r = await fetch(api('/api/soi-link/chup'), { method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ link, dongY: true }) });
  const k = await r.json().catch(() => null);
  if (!k?.ok) return { ok: false, maLoi: k?.maLoi ?? 'LOI_DICH_VU' };
  for (let i = 0; i < 12; i += 1) {
    if (!(k.luotCu && i === 0)) await nghi(10_000, signal);
    const q = await fetch(api(`/api/soi-link/chup/${k.ma}`), { signal });
    const d = await q.json().catch(() => null);
    if (d?.trangThai === 'XONG') return { ok: true, ma: k.ma, trang: d.trang, aiThay: d.aiThay ?? [], ketLuan: d.ketLuan };
    if (d?.trangThai !== 'DANG_CHAY') return { ok: false, maLoi: 'HONG' };
  }
  return { ok: false, maLoi: 'QUA_LAU' };
}

/** Lấy ảnh thành `blob:`: bản Android chạy khác gốc với máy chủ nên thẻ <img> trỏ thẳng sẽ bị CSP chặn. */
export async function layAnhChup(ma: string, co: 'desktop' | 'mobile', signal: AbortSignal): Promise<string | null> {
  const r = await fetch(api(`/api/soi-link/chup/${ma}/anh?co=${co}`), { signal });
  return r.ok ? URL.createObjectURL(await r.blob()) : null;
}
