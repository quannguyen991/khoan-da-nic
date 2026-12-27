/**
 * Phía máy bác của thẻ báo cáo ẩn danh — RFC 9474, RSABSSA-SHA384-PSS-Randomized.
 * Trình duyệt không có phép RSA mù, nên làm mù và gỡ mù viết bằng BigInt. Chỉ dùng KHOÁ CÔNG KHAI,
 * không có bí mật dài hạn nào ở đây; số làm mù dùng một lần rồi bỏ. Xem docs/specs/bao-cao-an-danh-v1.md.
 */
const NHAN_THE = 'khoan-da/the-bao-cao/v1';
const HLEN = 48;
const SLEN = 48;

export interface KhoaCong { ngay: string; kid: string; n: string; e: string }
export interface The { ngay: string; kid: string; tienTo: string; chuKy: string }
interface DangCho { muGui: string; tienTo: Uint8Array; m: bigint; nghichR: bigint }

const ngauNhien = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const sha384 = async (b: Uint8Array) => new Uint8Array(await crypto.subtle.digest('SHA-384', b as BufferSource));
const noi = (...ds: Uint8Array[]) => { const r = new Uint8Array(ds.reduce((s, d) => s + d.length, 0)); let i = 0; for (const d of ds) { r.set(d, i); i += d.length; } return r; };
const soTuByte = (b: Uint8Array) => { let h = '0x0'; for (const x of b) h += x.toString(16).padStart(2, '0'); return BigInt(h); };
const byteTuSo = (v: bigint, n: number) => { const h = v.toString(16).padStart(n * 2, '0'); return Uint8Array.from({ length: n }, (_, i) => parseInt(h.slice(i * 2, i * 2 + 2), 16)); };
export const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const tuB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

function luyThua(a: bigint, e: bigint, n: bigint) { let r = 1n; let x = a % n; let k = e; while (k > 0n) { if (k & 1n) r = (r * x) % n; x = (x * x) % n; k >>= 1n; } return r; }
/** null khi không có nghịch đảo: RFC 9474 bắt dừng, không được đi tiếp. */
function nghichDao(a: bigint, n: bigint): bigint | null {
  let [r0, r1, t0, t1] = [n, a % n, 0n, 1n];
  while (r1 > 0n) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [t0, t1] = [t1, t0 - q * t1]; }
  return r0 === 1n ? ((t0 % n) + n) % n : null;
}

async function mgf1(hat: Uint8Array, dai: number) {
  const ds: Uint8Array[] = [];
  for (let i = 0; i * HLEN < dai; i += 1) ds.push(await sha384(noi(hat, byteTuSo(BigInt(i), 4))));
  return noi(...ds).slice(0, dai);
}
/** EMSA-PSS-ENCODE, RFC 8017 §9.1.1. */
async function maHoaPss(tin: Uint8Array, soBit: number) {
  const emLen = Math.ceil(soBit / 8);
  const muoi = ngauNhien(SLEN);
  const H = await sha384(noi(new Uint8Array(8), await sha384(tin), muoi));
  const DB = new Uint8Array(emLen - HLEN - 1);
  DB[DB.length - SLEN - 1] = 1; DB.set(muoi, DB.length - SLEN);
  const mask = await mgf1(H, DB.length);
  const che = DB.map((x, i) => x ^ (mask[i] ?? 0));
  che[0] = (che[0] ?? 0) & (0xff >> (8 * emLen - soBit));
  return noi(che, H, Uint8Array.of(0xbc));
}

async function lamMu(khoa: KhoaCong): Promise<DangCho> {
  const nB = tuB64url(khoa.n); const n = soTuByte(nB); const e = soTuByte(tuB64url(khoa.e));
  const soBit = n.toString(2).length;
  if (soBit !== 2048 || e !== 65537n) throw new Error('KHOA_SAI_DANG');
  const tienTo = ngauNhien(32);
  const tin = noi(tienTo, new TextEncoder().encode(`${NHAN_THE}|${khoa.ngay}`));
  const m = soTuByte(await maHoaPss(tin, soBit - 1));
  if (nghichDao(m, n) === null) throw new Error('KHOA_SAI_DANG');
  for (;;) {
    const r = soTuByte(ngauNhien(nB.length));
    const nghichR = r > 0n && r < n ? nghichDao(r, n) : null;
    if (nghichR !== null) return { muGui: b64url(byteTuSo((m * luyThua(r, e, n)) % n, nB.length)), tienTo, m, nghichR };
  }
}

function goMu(khoa: KhoaCong, cho: DangCho, ky: string): The {
  const n = soTuByte(tuB64url(khoa.n)); const z = soTuByte(tuB64url(ky));
  const s = (z * cho.nghichR) % n;
  // Không kiểm thì máy chủ gài được chữ ký hỏng riêng cho từng người để nhận ra họ lúc nộp thẻ.
  if (luyThua(s, soTuByte(tuB64url(khoa.e)), n) !== cho.m) throw new Error('CHU_KY_HONG');
  return { ngay: khoa.ngay, kid: khoa.kid, tienTo: b64url(cho.tienTo), chuKy: b64url(byteTuSo(s, 256)) };
}

/** Xin `so` thẻ. `goi` là hàm gửi số đã làm mù và nhận chữ ký mù, để lớp mạng nằm ngoài tệp này. */
export async function xinThe(khoa: KhoaCong, so: number, goi: (mu: string[]) => Promise<string[]>): Promise<The[]> {
  const cho = await Promise.all(Array.from({ length: so }, () => lamMu(khoa)));
  const ky = await goi(cho.map((c) => c.muGui));
  if (ky.length !== cho.length) throw new Error('CHU_KY_HONG');
  return cho.map((c, i) => goMu(khoa, c, ky[i] ?? ''));
}
