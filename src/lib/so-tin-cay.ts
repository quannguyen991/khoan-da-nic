/**
 * SỔ TIN CẬY CỦA NHÀ MÌNH (Pha 5, 28/12/2026) — số điện thoại, số tài khoản bác tự ghi, nằm trên đúng máy này.
 *
 * ⚠️ KHÔNG GỬI ĐI ĐÂU. Không `fetch`, không vào phong bì phân tích. Có test canh.
 * ⚠️ SỔ CHỈ LÀM TĂNG CẢNH GIÁC (§4.2). Số trùng với sổ thì KHÔNG nói gì: số gọi đến giả được, nên "trùng sổ" không phải lời bảo đảm.
 * ⚠️ Mã hoá ở đây là mức nhẹ: khoá nằm cùng máy, chỉ tránh việc mở tệp ra là đọc được. Màn hình không hứa hơn thế.
 */
export type VaiSo = 'con_chau' | 'dien_luc' | 'cap_nuoc' | 'cong_an';
export type LoaiSo = 'dien_thoai' | 'tai_khoan';
export interface MucTinCay { id: string; vai: VaiSo; ten: string; loai: LoaiSo; so: string }
export const VAI: readonly VaiSo[] = ['con_chau', 'dien_luc', 'cap_nuoc', 'cong_an'];
export const TOI_DA_MUC = 40;

const goTrang = (s: string) => s.normalize('NFKC').replace(/[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g, '');
export function chuanSo(s: string): string {
  const c = goTrang(String(s ?? '')).replace(/[^\d]/g, '');
  return /^84[235789]\d{8,9}$/.test(c) ? `0${c.slice(2)}` : c;
}
export function mucHopLe(loai: LoaiSo, so: string): boolean {
  const c = chuanSo(so);
  return loai === 'dien_thoai' ? /^\d{3,11}$/.test(c) : /^\d{6,19}$/.test(c);
}

/** Lời xưng trong tin. Tin không có dấu thì so với bản bỏ dấu của chính mẫu đó. */
const XUNG: Record<VaiSo, string> = {
  con_chau: 'con (?:trai|gái|dâu|rể)|cháu (?:nội|ngoại|đây)|con đây|con là con|(?:bố|ba|mẹ|má|ông|bà|bác) ơi|con của (?:bác|bố|mẹ|bà|ông)',
  dien_luc: 'điện lực|evn|tiền điện|cắt điện',
  cap_nuoc: 'cấp nước|tiền nước|cắt nước|công ty nước',
  cong_an: 'công an|cảnh sát|cán bộ điều tra',
};
const boDau = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
const mauXung = (nguon: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${nguon})(?![\\p{L}\\p{N}])`, 'iu');
export function vaiDuocXung(vanBan: string): VaiSo[] {
  const chu = goTrang(vanBan).normalize('NFC');
  const coDau = boDau(chu) !== chu;
  return VAI.filter((v) => mauXung(coDau ? XUNG[v] : boDau(XUNG[v])).test(chu));
}

const DIEN_THOAI = /(?<!\d)(?:(?:\+?84|0)[\s.-]?(?:2(?:[\s.-]?\d){9}|[35789](?:[\s.-]?\d){8})|1[89]00(?:[\s.-]?\d){4,6})(?!\d)/g;
const TAI_KHOAN = /(?<![\p{L}])(?:stk|s[ốo] tk|t[àa]i kho[ảa]n|tk)(?![\p{L}])[^\d\n]{0,40}(\d(?:[\s.-]?\d){5,18})(?!\d)(?!\s*(?:đ|vnd|vnđ|triệu|tr\b|k\b))/giu;

export function trichSo(vanBan: string, stkQr?: string | null): { loai: LoaiSo; so: string }[] {
  const chu = goTrang(vanBan);
  const tk = [...[...chu.matchAll(TAI_KHOAN)].map((m) => chuanSo(m[1] ?? '')), stkQr ? chuanSo(stkQr) : ''].filter(Boolean);
  const dt = [...chu.matchAll(DIEN_THOAI)].map((m) => chuanSo(m[0])).filter((s) => !tk.includes(s));
  return [...[...new Set(tk)].map((so) => ({ loai: 'tai_khoan' as const, so })), ...[...new Set(dt)].map((so) => ({ loai: 'dien_thoai' as const, so }))];
}

export interface LechSo { vai: VaiSo; loai: LoaiSo; soLa: string; tenDaLuu: string[]; soGoi: string | null }

/** Tin xưng vai nào thì so với số CÙNG LOẠI bác đã lưu cho vai đó. Bác chưa lưu số loại đó thì không có gì để so, và không nói. */
export function doiChieuSo(vanBan: string, stkQr: string | null | undefined, so: readonly MucTinCay[]): LechSo[] {
  const thay = trichSo(vanBan, stkQr);
  if (!thay.length) return [];
  const daCo = new Set(so.map((m) => chuanSo(m.so)));
  const ra: LechSo[] = [];
  for (const vai of vaiDuocXung(vanBan)) {
    const cuaVai = so.filter((m) => m.vai === vai);
    for (const { loai, so: soLa } of thay) {
      const cungLoai = cuaVai.filter((m) => m.loai === loai);
      if (!cungLoai.length || daCo.has(soLa)) continue;
      ra.push({ vai, loai, soLa, tenDaLuu: [...new Set(cungLoai.map((m) => m.ten))].slice(0, 3), soGoi: cuaVai.find((m) => m.loai === 'dien_thoai')?.so ?? null });
    }
  }
  return ra.slice(0, 2);
}

// ─────────── Cất trên máy: IndexedDB, AES-GCM, khoá không xuất ra được ───────────
const TEN_KHO = 'khoan_da_so_tin_cay';
function moKho(): Promise<IDBDatabase> {
  return new Promise((ok, hong) => {
    const r = indexedDB.open(TEN_KHO, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('kho'); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => hong(r.error);
    r.onblocked = () => hong(new Error('BI_CHAN'));
  });
}
const cho = <T,>(r: IDBRequest<T>) => new Promise<T>((ok, hong) => { r.onsuccess = () => ok(r.result); r.onerror = () => hong(r.error); });
async function voiKho<T>(kieu: IDBTransactionMode, viec: (k: IDBObjectStore) => Promise<T>): Promise<T> {
  const db = await moKho();
  try { return await viec(db.transaction('kho', kieu).objectStore('kho')); } finally { db.close(); }
}
const laMuc = (m: unknown): m is MucTinCay => {
  const x = m as MucTinCay | null;
  return !!x && typeof x.id === 'string' && VAI.includes(x.vai) && typeof x.ten === 'string' && (x.loai === 'dien_thoai' || x.loai === 'tai_khoan') && mucHopLe(x.loai, x.so);
};

/** `null` = không mở được sổ. Khác với `[]` = sổ trống (§4.3). */
export async function docSoTinCay(): Promise<MucTinCay[] | null> {
  try {
    const [khoa, goi] = await voiKho('readonly', (k) => Promise.all([cho(k.get('khoa')), cho(k.get('so'))]));
    if (!goi) return [];
    const tho = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: goi.iv }, khoa, goi.duLieu);
    const ds: unknown = JSON.parse(new TextDecoder().decode(tho));
    return Array.isArray(ds) ? ds.filter(laMuc) : null;
  } catch { return null; }
}
export async function luuSoTinCay(ds: readonly MucTinCay[]): Promise<boolean> {
  try {
    const moi = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const duLieu = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, moi, new TextEncoder().encode(JSON.stringify(ds.slice(0, TOI_DA_MUC))));
    // Khoá mới và sổ mới vào CÙNG một giao dịch: đứt giữa chừng thì sổ cũ còn nguyên với khoá cũ.
    await voiKho('readwrite', (k) => new Promise<void>((ok, hong) => {
      k.put(moi, 'khoa'); k.put({ iv, duLieu }, 'so');
      k.transaction.oncomplete = () => ok(); k.transaction.onerror = () => hong(k.transaction.error); k.transaction.onabort = () => hong(k.transaction.error);
    }));
    return true;
  } catch { return false; }
}
