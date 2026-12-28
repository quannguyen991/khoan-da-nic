/**
 * ═════ RA-ĐA CỘNG ĐỒNG ε-LDP — phía máy bác (27/12/2026) ═════
 *
 * ⚠️ MẶC ĐỊNH TẮT (§12: không đổi mô hình riêng tư). Bác tự bật thì mới có gì rời máy.
 *
 * Mỗi chu kỳ app gửi ĐÚNG MỘT báo cáo đã bị làm nhiễu, kể cả khi chu kỳ đó bác không
 * gặp gì: gửi chỉ khi gặp lừa đảo thì riêng việc CÓ GỬI đã nói lên chuyện vừa xảy ra.
 * Gửi lúc MỞ APP, không gửi ngay sau khi kiểm tin, cùng lý do đó.
 *
 * Ghi nhớ kiểu RAPPOR: mỗi giá trị chỉ bị làm nhiễu "vĩnh viễn" MỘT lần rồi dùng lại.
 * Rút lại từ đầu mỗi tuần thì trung bình nhiều tuần sẽ lộ giá trị thật.
 */
import TS from '../../backend/src/ldp/tham-so.json';
import { api } from '../api-goc';

/** Cấu hình + lớp nhiễu vĩnh viễn. */
export const KHOA_LDP = 'khoan_da_ra_da_ldp';
/** Thứ CHƯA bị làm nhiễu, đang chờ. Nằm khoá riêng để "Xóa dữ liệu" xoá được mà không tạo lại nhiễu. */
export const KHOA_LDP_CHO = 'khoan_da_ra_da_cho';

const D = TS.tinHieu.length;
const CHU_KY_MS = TS.chuKyGio * 3600_000;
const NGAN_SACH_MS = TS.nganSachNgay * 86_400_000;
const RONG = 'rong';

interface TrangThai {
  /** phiên bản bảng tín hiệu của `ghiNho`; khác `TS.phienBan` thì dãy bit cũ trỏ nhầm ô */
  v?: number;
  bat: boolean;
  lanCuoi: number;
  soChuKy: number;
  moNganSach: number;
  /** giá trị ("rong" hoặc mã tín hiệu) → 10 byte đã làm nhiễu lớp một, base64 */
  ghiNho: Record<string, string>;
}
interface Cho { tinHieu: string[]; oMien: number[] }
export interface BaoCao { v: number; a: string; b?: { hat: number; y: number } }

const docJson = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const ghiJson = (k: string, v: unknown): boolean => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

function u32(n: number): Uint32Array { const o = new Uint32Array(n); crypto.getRandomValues(o); return o; }
function deu(n: number): number {
  const tran = Math.floor(0x100000000 / n) * n;
  let x: number; do { x = u32(1)[0]!; } while (x >= tran);
  return x % n;
}
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const tuB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Lớp một: OUE ở ε∞. `v = null` là "không gặp gì" — vector toàn 0, rồi cũng bị làm nhiễu như thường. */
export function lopMot(v: number | null): Uint8Array {
  const r = u32(D); const ra = new Uint8Array(Math.ceil(D / 8));
  for (let i = 0; i < D; i += 1) if (r[i]! < (i === v ? TS.nguong.p1 : TS.nguong.q1)) ra[i >> 3]! |= 1 << (i & 7);
  return ra;
}
/** Lớp hai: SUE, rút MỚI mỗi lần gửi, để hai báo cáo của cùng một máy không giống nhau. */
export function lopHai(b: Uint8Array): Uint8Array {
  const r = u32(D); const ra = new Uint8Array(b.length);
  for (let i = 0; i < D; i += 1) {
    const bit = (b[i >> 3]! >> (i & 7)) & 1;
    if (r[i]! < (bit ? TS.nguong.p2 : TS.nguong.q2)) ra[i >> 3]! |= 1 << (i & 7);
  }
  return ra;
}

/** PHẢI khớp `bam` trong backend/src/ldp/co-che.js — có test so hai bản. */
export function bam(hat: number, x: number, g: number): number {
  let h = (hat ^ Math.imul(x + 1, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h = (h ^ (h >>> 16)) >>> 0;
  return Math.floor((h / 0x100000000) * g);
}
/** Tên miền → 1 trong 4096 ô. Tên miền gốc không rời máy, ô của nó cũng không: chỉ (hạt, y) đã nhiễu. */
export function oCuaMien(mien: string): number {
  let h = 0x811c9dc5;
  for (const c of new TextEncoder().encode(mien.trim().toLowerCase().replace(/^www\./, ''))) h = Math.imul(h ^ c, 0x01000193) >>> 0;
  return bam(0, h, TS.soOMien);
}
export function maHoaMien(o: number | null): { hat: number; y: number } {
  const hat = u32(1)[0]!;
  if (o === null) return { hat, y: deu(TS.g) };
  const E = Math.exp(TS.epsMien);
  const dung = bam(hat, o, TS.g);
  if (u32(1)[0]! < Math.floor((0x100000000 * E) / (E + TS.g - 1))) return { hat, y: dung };
  const x = deu(TS.g - 1);
  return { hat, y: x >= dung ? x + 1 : x };
}

const moi = (gio: number): TrangThai => ({ v: TS.phienBan, bat: true, lanCuoi: 0, soChuKy: 0, moNganSach: gio, ghiNho: {} });

export const dangBat = (): boolean => docJson<TrangThai>(KHOA_LDP)?.bat === true;

export function datBat(bat: boolean, gio = Date.now()): void {
  const cu = docJson<TrangThai>(KHOA_LDP);
  try { localStorage.removeItem(KHOA_LDP_CHO); } catch { /* kho bị chặn thì cũng chưa có gì để gửi */ }
  // Tắt rồi bật lại KHÔNG được rút nhiễu mới: đó là đường lách trần ngân sách.
  if (bat) ghiJson(KHOA_LDP, { ...(cu ?? moi(gio)), bat: true });
  else if (cu) ghiJson(KHOA_LDP, { ...cu, bat: false });
}

/** Ghi tạm trên máy sau một lượt kiểm. CHỈ nhận mã có trong danh sách và số ô; không nhận nội dung. */
export function ghiCho(maLyDo: string[], tenMien: string[] = []): void {
  if (!dangBat()) return;
  const c = docJson<Cho>(KHOA_LDP_CHO) ?? { tinHieu: [], oMien: [] };
  ghiJson(KHOA_LDP_CHO, {
    tinHieu: [...new Set([...c.tinHieu, ...maLyDo.filter((m) => TS.tinHieu.includes(m))])],
    oMien: [...new Set([...c.oMien, ...tenMien.map(oCuaMien)])].slice(0, 50),
  });
}

/**
 * Dựng báo cáo của chu kỳ này, hoặc null nếu chưa tới hạn.
 *
 * ⚠️ MỖI BÁO CÁO CHỈ MỘT TÍN HIỆU, rút ngẫu nhiên. Gửi cả tập k tín hiệu thì ε nhân k.
 * ⚠️ Hết chỗ ghi nhớ thì gửi báo cáo RỖNG, không bỏ gửi: im lặng cũng là thông tin.
 */
export function dungBaoCao(gio = Date.now()): BaoCao | null {
  const tt = docJson<TrangThai>(KHOA_LDP);
  if (!tt?.bat || gio - tt.lanCuoi < CHU_KY_MS) return null;
  // Đổi bảng tín hiệu là đổi nghĩa từng bit: giữ dãy cũ thì máy chủ đếm nhầm tín hiệu.
  if (tt.v !== TS.phienBan || gio - tt.moNganSach >= NGAN_SACH_MS) { tt.v = TS.phienBan; tt.moNganSach = gio; tt.ghiNho = {}; }
  const cho = docJson<Cho>(KHOA_LDP_CHO) ?? { tinHieu: [], oMien: [] };

  let gt = cho.tinHieu.length ? cho.tinHieu[deu(cho.tinHieu.length)]! : RONG;
  // Luôn chừa một chỗ cho "rỗng", vì đó là giá trị phải dùng khi hết chỗ.
  const daDung = Object.keys(tt.ghiNho).filter((k) => k !== RONG).length;
  if (gt !== RONG && !tt.ghiNho[gt] && daDung >= TS.toiDaGiaTriGhiNho - 1) gt = RONG;
  tt.ghiNho[gt] ??= b64(lopMot(gt === RONG ? null : TS.tinHieu.indexOf(gt)));

  const bc: BaoCao = { v: TS.phienBan, a: b64(lopHai(tuB64(tt.ghiNho[gt]!))) };
  // Kênh tên miền theo LỊCH, không theo việc có gặp link hay không.
  if (tt.soChuKy % TS.kenhMienMoiNChuKy === 0) {
    bc.b = maHoaMien(cho.oMien.length ? cho.oMien[deu(cho.oMien.length)]! : null);
  }
  tt.lanCuoi = gio; tt.soChuKy += 1;
  // Ghi TRƯỚC khi gửi. Ghi hỏng mà vẫn gửi thì lần mở app sau sẽ gửi thêm, vỡ trần.
  if (!ghiJson(KHOA_LDP, tt)) return null;
  try { localStorage.removeItem(KHOA_LDP_CHO); } catch { /* đã ghi được dòng trên thì dòng này cũng được */ }
  return bc;
}

/** Gọi khi app mở. Mạng hỏng thì mất báo cáo tuần này; KHÔNG gửi lại (mỗi lần gửi là một lần tốn ε). */
export async function guiNeuToiHan(): Promise<void> {
  const bc = dungBaoCao();
  if (!bc) return;
  try {
    await fetch(api('/api/ra-da/bao-cao'), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(bc),
      credentials: 'omit', referrerPolicy: 'no-referrer',
    });
  } catch { /* mất một báo cáo ẩn danh không đáng làm phiền bác */ }
}

export interface KetQuaSong {
  warmupMode: boolean;
  soBaoCaoChuKyTruoc: number;
  song: { ma: string; uocLuong: number; tang: number; saiSo: number }[];
}
export async function docSong(): Promise<KetQuaSong | null> {
  try {
    const r = await fetch(api('/api/ra-da/song'), { credentials: 'omit' });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
