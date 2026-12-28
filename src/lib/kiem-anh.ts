/**
 * SOI ẢNH BIÊN LAI / MÀN HÌNH — chạy trên máy, không gửi ảnh đi (27/12/2026).
 *
 * Ba tầng: (0) dấu phần mềm trong tệp, (1) so khung màn hình với bộ mẫu, (2) chữ và hình các chữ số.
 *
 * ⚠️ KHÔNG KẾT LUẬN "ẢNH THẬT" HAY "ẢNH GIẢ". Chỉ nêu đúng chỗ mâu thuẫn. Không thấy mâu thuẫn KHÔNG phải
 *    bằng chứng là tiền đã vào: `chuaKiem` luôn có `TIEN_DA_VAO` (§4.3).
 * ⚠️ KHÔNG DÙNG ELA: ảnh PNG và ảnh đã qua Zalo nén lại cho kết quả ELA vô nghĩa.
 * ⚠️ KHÔNG ĐOÁN ĐỊNH DẠNG MÃ GIAO DỊCH từng ngân hàng: không ngân hàng nào công bố, các nguồn tìm được
 *    27/12/2026 trái ngược nhau. Đoán sai là vu cho một biên lai thật. Khai ở `chuaKiem`.
 */
export type MaMauThuan =
  | 'SO_TIEN_LECH_DONG' | 'TAI_KHOAN_LECH_DONG' | 'SO_TIEN_SAI_NHOM' | 'SO_VA_CHU_KHAC_NHAU' | 'GIO_TUONG_LAI' | 'NGAY_KHONG_CO'
  | 'THU_SAI_NGAY' | 'TEN_CA_NHAN_CO_QUAN' | 'DIA_CHI_KHONG_GOV';
export type MaLuuY = 'PHAN_MEM_SUA_ANH' | 'PHAN_MEM_TRINH_DUYET' | 'TI_LE_LA' | 'DAU_CACH_LAN_LON' | 'THIEU_MA_GIAO_DICH';
export interface PhatHien<M extends string> { ma: M; chiTiet?: string }
export interface KetQuaAnh {
  mauThuan: PhatHien<MaMauThuan>[]; luuY: PhatHien<MaLuuY>[];
  daKiem: string[]; chuaKiem: string[]; giongMau: string | null;
}
export interface HopChu { chu: string; x: number; y: number; w: number; h: number }
export interface DongChu extends HopChu { tu?: HopChu[] }

// ─────────── Tầng 0: dấu phần mềm ───────────
const PHAN_MEM: [RegExp, string, MaLuuY][] = [
  [/canva/i, 'Canva', 'PHAN_MEM_SUA_ANH'], [/photoshop|8BIM/i, 'Photoshop', 'PHAN_MEM_SUA_ANH'], [/figma/i, 'Figma', 'PHAN_MEM_SUA_ANH'],
  [/picsart/i, 'PicsArt', 'PHAN_MEM_SUA_ANH'], [/\bgimp\b/i, 'GIMP', 'PHAN_MEM_SUA_ANH'], [/snapseed/i, 'Snapseed', 'PHAN_MEM_SUA_ANH'],
  [/headlesschrome|chromium|skia\/pdf|puppeteer|playwright/i, 'Chromium', 'PHAN_MEM_TRINH_DUYET'],
];

/** Chỉ gom chữ trong các KHỐI MÔ TẢ. Quét cả tệp thì điểm ảnh nén có thể tình cờ thành chữ. */
export function khoiMoTa(b: Uint8Array): { loai: 'png' | 'jpeg' | 'webp' | 'khac'; chu: string; docHet: boolean } {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const chuoi = (a: number, z: number) => { let s = ''; for (let i = a; i < Math.min(z, b.length); i += 1) s += String.fromCharCode(b[i]!); return s; };
  let chu = ''; let p: number;
  if (b.length > 8 && dv.getUint32(0) === 0x89504e47) {
    for (p = 8; p + 12 <= b.length;) {
      const dai = dv.getUint32(p); const ten = chuoi(p + 4, p + 8);
      if (ten === 'IEND') return { loai: 'png', chu, docHet: true };
      if (/^(tEXt|iTXt|zTXt|eXIf|caBX)$/.test(ten)) chu += ` ${chuoi(p + 8, p + 8 + Math.min(dai, 200_000))}`;
      p += dai + 12;
    }
    return { loai: 'png', chu, docHet: false };
  }
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    for (p = 2; p + 4 <= b.length && b[p] === 0xff;) {
      const m = b[p + 1];
      if (m === 0xda || m === 0xd9) return { loai: 'jpeg', chu, docHet: true };
      const dai = dv.getUint16(p + 2);
      if (dai < 2) break;
      if ((m! >= 0xe1 && m! <= 0xef) || m === 0xfe) chu += ` ${chuoi(p + 4, p + 2 + dai)}`;
      p += dai + 2;
    }
    return { loai: 'jpeg', chu, docHet: false };
  }
  if (b.length > 16 && chuoi(0, 4) === 'RIFF' && chuoi(8, 12) === 'WEBP') {
    for (p = 12; p + 8 <= b.length;) {
      const dai = dv.getUint32(p + 4, true); const ten = chuoi(p, p + 4);
      if (ten === 'EXIF' || ten === 'XMP ' || ten === 'C2PA') chu += ` ${chuoi(p + 8, p + 8 + dai)}`;
      p += 8 + dai + (dai & 1);
    }
    return { loai: 'webp', chu, docHet: p >= dv.getUint32(4, true) + 8 };
  }
  return { loai: 'khac', chu: '', docHet: false };
}

export function dauPhanMem(b: Uint8Array): { thay: PhatHien<MaLuuY>[]; docHet: boolean } {
  const k = khoiMoTa(b);
  const chu = k.chu.replace(/\0/g, '');       // EXIF/iTXt UTF-16 xen byte 0
  return { thay: PHAN_MEM.filter(([re]) => re.test(chu)).map(([, chiTiet, ma]) => ({ ma, chiTiet })), docHet: k.docHet };
}

// ─────────── Tầng 1: khung màn hình ───────────
export interface DiemAnh { data: Uint8ClampedArray; width: number; height: number }
export interface MauManHinh { id: string; dHash: string; pHash: string; mau: number[] }

function thuNho(a: DiemAnh, w: number, h: number): Float64Array {
  const ra = new Float64Array(w * h);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const x0 = Math.floor((x * a.width) / w), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * a.width) / w));
    const y0 = Math.floor((y * a.height) / h), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * a.height) / h));
    let t = 0; let n = 0;
    for (let j = y0; j < y1; j += 1) for (let i = x0; i < x1; i += 1) {
      const p = (j * a.width + i) * 4;
      t += 0.299 * a.data[p]! + 0.587 * a.data[p + 1]! + 0.114 * a.data[p + 2]!; n += 1;
    }
    ra[y * w + x] = t / n;
  }
  return ra;
}
const hex = (bit: boolean[]) => { let s = ''; for (let i = 0; i < bit.length; i += 4) s += ((+bit[i]! << 3) | (+bit[i + 1]! << 2) | (+bit[i + 2]! << 1) | +bit[i + 3]!).toString(16); return s; };

export function dHash(a: DiemAnh): string {
  const g = thuNho(a, 9, 8); const b: boolean[] = [];
  for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) b.push(g[y * 9 + x]! > g[y * 9 + x + 1]!);
  return hex(b);
}
export function pHash(a: DiemAnh): string {
  const N = 32; const g = thuNho(a, N, N); const he: number[] = [];
  const cos = Array.from({ length: 8 }, (_, u) => Array.from({ length: N }, (_x, i) => Math.cos(((2 * i + 1) * u * Math.PI) / (2 * N))));
  for (let v = 0; v < 8; v += 1) for (let u = 0; u < 8; u += 1) {
    let t = 0;
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) t += g[y * N + x]! * cos[u]![x]! * cos[v]![y]!;
    he.push(t);
  }
  const giua = [...he.slice(1)].sort((x, y) => x - y)[31];
  return hex(he.map((x, i) => i > 0 && x > giua!));
}
export function mauSac(a: DiemAnh): number[] {
  const h = new Array<number>(64).fill(0); let n = 0;
  for (let p = 0; p < a.data.length; p += 16) { h[((a.data[p]! >> 6) << 4) | ((a.data[p + 1]! >> 6) << 2) | (a.data[p + 2]! >> 6)]! += 1; n += 1; }
  return h.map((x) => Math.round((x / n) * 1000) / 1000);
}
export function lechBit(a: string, b: string): number {
  let n = 0;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) { let x = parseInt(a[i] ?? '0', 16) ^ parseInt(b[i] ?? '0', 16); while (x) { n += x & 1; x >>= 1; } }
  return n;
}
/** Giống một khung đã có mẫu. Kẻ gian cũng dựng được khung giống: đây KHÔNG phải điểm cộng cho ảnh. */
export function soMau(a: DiemAnh, ds: MauManHinh[]): string | null {
  if (!ds.length) return null;
  const [d, p, m] = [dHash(a), pHash(a), mauSac(a)];
  let tot: { id: string; lech: number } | null = null;
  for (const x of ds) {
    const lech = lechBit(d, x.dHash) + lechBit(p, x.pHash);
    const giao = m.reduce((t, v, i) => t + Math.min(v, x.mau[i] ?? 0), 0);
    if (lech <= 22 && giao >= 0.7 && (!tot || lech < tot.lech)) tot = { id: x.id, lech };
  }
  return tot?.id ?? null;
}

// ─────────── Tầng 2a: hình các chữ số trong dòng số tiền ───────────
/**
 * Các chữ số cùng một dòng in ra phải cao bằng nhau và cùng nằm trên một đường. Đường có thể hơi nghiêng
 * (ảnh chụp bằng máy khác) nên lấy độ dốc trung vị rồi mới đo độ lệch.
 * `null` = không đo được (mờ, dính chữ, quá nhỏ): KHÁC với "đo rồi, đều".
 */
export function lechDongSo(a: DiemAnh, soChuSo: number): { lech: boolean; tiLe: number } | null {
  const { width: W, height: H, data } = a;
  if (soChuSo < 4 || H < 14 || W * H > 4_000_000) return null;
  const g = new Uint8Array(W * H); const his = new Array<number>(256).fill(0);
  for (let i = 0; i < g.length; i += 1) { g[i] = Math.round(0.299 * data[i * 4]! + 0.587 * data[i * 4 + 1]! + 0.114 * data[i * 4 + 2]!); his[g[i]!]! += 1; }
  let tong = 0; his.forEach((n, v) => { tong += n * v; });
  let wB = 0, sB = 0, tot = -1, nguong = 128;
  for (let v = 0; v < 256; v += 1) {
    wB += his[v]!; if (!wB || wB === g.length) continue; sB += v * his[v]!;
    const kc = wB * (g.length - wB) * (sB / wB - (tong - sB) / (g.length - wB)) ** 2;
    if (kc > tot) { tot = kc; nguong = v; }
  }
  let toi = 0; for (const v of g) if (v <= nguong) toi += 1;
  const mucToi = toi * 2 < g.length;            // chữ là phần ít hơn, dù nền sáng hay tối
  const la = (i: number) => (g[i]! <= nguong) === mucToi;
  const tham = new Uint8Array(g.length); const hop: { x: number; tren: number; duoi: number }[] = []; const ngan: number[] = [];
  for (let s = 0; s < g.length; s += 1) {
    if (tham[s] || !la(s)) continue;
    let x0 = W, x1 = 0, y0 = H, y1 = 0, n = 0; tham[s] = 1; ngan.push(s);
    while (ngan.length) {
      const p = ngan.pop()!; const x = p % W; const y = (p / W) | 0; n += 1;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
        const X = x + dx, Y = y + dy, q = Y * W + X;
        if (X >= 0 && X < W && Y >= 0 && Y < H && !tham[q] && la(q)) { tham[q] = 1; ngan.push(q); }
      }
    }
    if (n >= 6 && x1 - x0 < (y1 - y0 + 1) * 1.4) hop.push({ x: (x0 + x1) / 2, tren: y0, duoi: y1 + 1 });
  }
  const cao = Math.max(0, ...hop.map((h) => h.duoi - h.tren));
  const so = hop.filter((h) => h.duoi - h.tren >= cao * 0.7).sort((p, q) => p.x - q.x).slice(0, soChuSo);
  if (so.length !== soChuSo || cao < 12) return null;
  const tv = (xs: number[]) => { const s = [...xs].sort((p, q) => p - q); const k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1]! + s[k]!) / 2; };
  const lechMax = (lay: (h: typeof so[number]) => number) => {
    const doc: number[] = [];
    so.forEach((p, i) => so.slice(i + 1).forEach((q) => { if (q.x > p.x) doc.push((lay(q) - lay(p)) / (q.x - p.x)); }));
    const k = tv(doc); const c = tv(so.map((h) => lay(h) - k! * h.x));
    return Math.max(...so.map((h) => Math.abs(lay(h) - k! * h.x - c!)));
  };
  const hTv = tv(so.map((h) => h.duoi - h.tren));
  const lon = Math.max(lechMax((h) => h.duoi), lechMax((h) => h.tren));
  return { lech: lon > Math.max(2.5, hTv! * 0.09), tiLe: Math.round((lon / hTv!) * 1000) / 1000 };
}

// ─────────── Tầng 2b: chữ ───────────
export const boDau = (s: string) => s.normalize('NFD').replace(/\p{M}+/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

const DON_VI: Record<string, number> = { khong: 0, mot: 1, hai: 2, ba: 3, bon: 4, tu: 4, nam: 5, lam: 5, sau: 6, bay: 7, tam: 8, chin: 9 };
/** "Năm triệu hai trăm nghìn" → 5200000. Gặp chữ lạ thì `null`, không đoán. */
export function soTuChu(chu: string): number | null {
  const tu = boDau(chu).toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((x) => x && !/^(dong|chan|viet|vnd|le|linh|va)$/.test(x));
  if (!tu.length) return null;
  let tong = 0, nhom = 0, so: number | null = null;
  for (const w of tu) {
    if (w in DON_VI) { if (so !== null) nhom += so; so = DON_VI[w] ?? null; }
    else if (w === 'muoi') { nhom += (so ?? 1) * 10; so = null; }
    else if (w === 'tram') { if (so === null) return null; nhom += so * 100; so = null; }
    else if (/^(nghin|ngan|trieu|ty|ti)$/.test(w)) {
      nhom += so ?? 0; so = null;
      if (!nhom) return null;
      tong += nhom * (w[0] === 'n' ? 1e3 : w === 'trieu' ? 1e6 : 1e9); nhom = 0;
    } else return null;
  }
  const ra = tong + nhom + (so ?? 0);
  return ra > 0 ? ra : null;
}

const TIEN = /(^|[^\d.,])([+-]?\s?\d[\d.,]*\d)\s*(?:vnđ|vnd|đồng|dong|₫|đ)(?![\p{L}])/giu;
const NHOM_DUNG = /^(\d{1,3}(\.\d{3})+(,\d{2})?|\d{1,3}(,\d{3})+(\.\d{2})?|\d+)$/;
export function cacSoTien(chu: string): { tho: string; giaTri: number | null; dung: boolean; lanLon: boolean }[] {
  return [...chu.matchAll(TIEN)].map((m) => {
    const tho = m[2]!.replace(/[+\-\s]/g, '');
    const dung = NHOM_DUNG.test(tho);
    const lanLon = !dung && /^\d{1,3}([.,]\d{3})+$/.test(tho);
    return { tho, dung, lanLon, giaTri: dung || lanLon ? Number(tho.replace(/[.,]\d{2}$/, '').replace(/[.,]/g, '')) : null };
  });
}

const HO = /^(nguyen|tran|le|pham|hoang|huynh|phan|vu|vo|dang|bui|do|ho|ngo|duong|ly|dinh|truong|doan|luong|mai|trinh|dao|cao|ha|lam|ta|to|luu|chau|thai|quach|kieu|tong|chu|vuong|ninh|phung|tang|la|mac|nong|ong|quan)$/;
const TO_CHUC = /\b(cong ty|tnhh|ctcp|co phan|ngan hang|cong an|kho bac|cuc|chi cuc|so|truong|benh vien|quy|hop tac xa|ho kinh doanh|vien|toa an|uy ban|trung tam|doanh nghiep)\b/;
const CO_QUAN = /\b(cong an|toa an|vien kiem sat|co quan dieu tra|cuc thue|chi cuc thue|kho bac|bao hiem xa hoi|bo cong an|cuc canh sat|thi hanh an)\b/;
const NHAN_NGUOI_NHAN = /^(?:ten\s+)?(?:nguoi (?:nhan|thu huong|huong)|don vi thu huong|chu tai khoan(?: nhan)?|tai khoan nhan|ten nguoi nhan)\b[\s:.-]*(.*)$/;

export function tenCaNhan(s: string): boolean {
  const t = boDau(s).toLowerCase().trim();
  const w = t.split(/\s+/);
  return /^[a-z\s]+$/.test(t) && w.length >= 2 && w.length <= 5 && HO.test(w[0]!) && !TO_CHUC.test(t);
}

const THU = [['chu nhat', 0], ['thu hai', 1], ['thu ba', 2], ['thu tu', 3], ['thu nam', 4], ['thu sau', 5], ['thu bay', 6]] as const;

/** `bayGio` là đồng hồ của máy này — máy sai giờ thì câu báo cũng nói rõ là "so với đồng hồ máy này". */
export function kiemChu(dong: string[], bayGio: Date): { mauThuan: PhatHien<MaMauThuan>[]; luuY: PhatHien<MaLuuY>[] } {
  const mauThuan: PhatHien<MaMauThuan>[] = []; const luuY: PhatHien<MaLuuY>[] = [];
  const chu = dong.join('\n'); const kd = dong.map((d) => boDau(d).toLowerCase().trim()); const kdCa = kd.join('\n');

  const tien = cacSoTien(chu);
  for (const x of tien) {
    if (x.lanLon) luuY.push({ ma: 'DAU_CACH_LAN_LON', chiTiet: x.tho });   // máy đọc chữ hay lẫn "." với ","
    else if (!x.dung) mauThuan.push({ ma: 'SO_TIEN_SAI_NHOM', chiTiet: x.tho });
  }
  kd.forEach((d, i) => {
    const m = d.match(/^(?:so tien )?bang chu\b[\s:.-]*(.*)$/); if (!m) return;
    const goc = m[1] || kd[i + 1] || ''; const v = soTuChu(goc);
    const so = tien.map((x) => x.giaTri).filter((x): x is number => x !== null);
    if (v !== null && so.length && !so.includes(v)) mauThuan.push({ ma: 'SO_VA_CHU_KHAC_NHAU', chiTiet: new Intl.NumberFormat('vi-VN').format(v) });
  });

  // Mỗi ngân hàng đặt mã một kiểu, nên chỉ nói "chưa thấy", không phán mã đúng hay sai. Ảnh bị cắt cũng rơi vào đây.
  if (/\bthanh cong\b/.test(kdCa) && tien.length
    && !/\b(ma giao dich|ma gd|so giao dich|ma tham chieu|so tham chieu|ma tra soat|so but toan|ma chuan chi|trace|ref|reference|transaction)\b/.test(kdCa)
    && !/\b(?=[A-Z0-9]*\d)[A-Z]{2,}[A-Z0-9]{6,}\b/.test(chu)) luuY.push({ ma: 'THIEU_MA_GIAO_DICH' });

  for (const m of chu.matchAll(/(?<![\d/.-])(\d{1,2})([/-])(\d{1,2})\2(20\d{2})(?!\d)/g)) {
    const [, d, , t, n] = m; const [D, T, N] = [Number(d), Number(t), Number(n)];
    const ngay = new Date(N, T - 1, D);
    if (ngay.getMonth() !== T - 1 || ngay.getDate() !== D) { mauThuan.push({ ma: 'NGAY_KHONG_CO', chiTiet: m[0] }); continue; }
    const dau = chu.lastIndexOf('\n', m.index) + 1; const cuoiD = chu.indexOf('\n', m.index); const ca = chu.slice(dau, cuoiD < 0 ? undefined : cuoiD);
    const g = ca.match(/(?<!\d)([01]?\d|2[0-3]):([0-5]\d)(?!\d)/);
    const luc = g ? new Date(N, T - 1, D, Number(g[1]), Number(g[2])) : ngay;
    // Hạn hiệu lực, ngày hết hạn, lịch hẹn thì ở tương lai là bình thường.
    const laHan = /\b(het han|hieu luc|den ngay|han |du kien|hen)\b/.test(boDau(ca).toLowerCase());
    if (!laHan && luc.getTime() > bayGio.getTime() + 10 * 60_000) mauThuan.push({ ma: 'GIO_TUONG_LAI', chiTiet: g ? `${g[0]} ${m[0]}` : m[0] });
    const thu = THU.find(([ten]) => boDau(ca).toLowerCase().includes(ten));
    if (thu && thu[1] !== ngay.getDay()) mauThuan.push({ ma: 'THU_SAI_NGAY', chiTiet: m[0] });
  }

  if (CO_QUAN.test(kdCa)) kd.forEach((d, i) => {
    const m = d.match(NHAN_NGUOI_NHAN); if (!m) return;
    const ten = (m[1] || kd[i + 1] || '').trim();
    if (tenCaNhan(ten) && !mauThuan.some((x) => x.ma === 'TEN_CA_NHAN_CO_QUAN')) mauThuan.push({ ma: 'TEN_CA_NHAN_CO_QUAN', chiTiet: ten.toUpperCase() });
  });

  if (/\b(vneid|dinh danh dien tu|dich vu cong)\b/.test(kdCa)) {
    const la = [...kdCa.matchAll(/(?<![@\w.-])((?:[a-z0-9-]+\.)+(?:com|net|org|vn|top|xyz|cc|info|site|online|shop|vip|app|io|me|club|icu))(?![\w.-])/g)]
      .map((m) => m[1]).find((x) => !/(^|\.)gov\.vn$/.test(x!) && !/(^|\.)(google|apple)\.com$/.test(x!));
    if (la) mauThuan.push({ ma: 'DIA_CHI_KHONG_GOV', chiTiet: la });
  }
  return { mauThuan, luuY };
}

/** Ô chứa số tiền lớn nhất: dòng chữ cao nhất có số tiền. Trả thêm số chữ số để đối chiếu với số hình đếm được. */
export function oSoTien(dong: DongChu[]): { hop: HopChu; soChuSo: number } | null {
  const ung = dong.filter((d) => cacSoTien(d.chu).length > 0).sort((a, b) => b.h - a.h)[0];
  if (!ung) return null;
  const tu = (ung.tu ?? []).filter((x) => /\d[.,]\d{3}/.test(x.chu)).sort((a, b) => b.w - a.w)[0];
  if (!tu) return null;
  return { hop: tu, soChuSo: (tu.chu.match(/\d/g) ?? []).length };
}

const NHAN_TAI_KHOAN = /\b(?:so tai khoan|tai khoan (?:nhan|thu huong|huong|dich)|so tk|stk|account (?:number|no))\b/;
/** Ô số tài khoản: một dãy số liền, nằm cùng dòng hoặc ngay dưới chữ "số tài khoản". Không có nhãn thì không đoán. */
export function oTaiKhoan(dong: DongChu[]): { hop: HopChu; soChuSo: number } | null {
  for (let i = 0; i < dong.length; i += 1) {
    const kd = (d?: DongChu) => boDau(d?.chu ?? '').toLowerCase();
    if (!NHAN_TAI_KHOAN.test(kd(dong[i])) && !(NHAN_TAI_KHOAN.test(kd(dong[i - 1])) && !/\d{6}/.test(kd(dong[i - 1])))) continue;
    const tu = (dong[i]!.tu ?? []).find((x) => /^\d{6,19}$/.test(x.chu));
    if (tu) return { hop: tu, soChuSo: tu.chu.length };
  }
  return null;
}

export interface DauVaoAnh {
  dauTep: Uint8Array | null; rong: number; cao: number; diem: DiemAnh | null; dong: DongChu[] | null;
  /** Cắt đúng ô đó từ ảnh GỐC, không phải ảnh đã thu nhỏ. */
  catO: (h: HopChu) => DiemAnh | null; mau: MauManHinh[]; bayGio: Date;
}

export function soiAnh(v: DauVaoAnh): KetQuaAnh {
  const kq: KetQuaAnh = { mauThuan: [], luuY: [], daKiem: [], chuaKiem: ['BIEN_LAI_CO_THAT', 'TIEN_DA_VAO', 'MA_GIAO_DICH'], giongMau: null };
  if (v.dauTep) {
    const d = dauPhanMem(v.dauTep); kq.luuY.push(...d.thay);
    (d.docHet || d.thay.length ? kq.daKiem : kq.chuaKiem).push('DAU_TEP');
  } else kq.chuaKiem.push('DAU_TEP');
  const tl = Math.max(v.rong, v.cao) / Math.max(1, Math.min(v.rong, v.cao));
  if (v.cao <= v.rong || tl < 1.6 || tl > 2.5) kq.luuY.push({ ma: 'TI_LE_LA' });
  if (v.diem && v.mau.length) { kq.giongMau = soMau(v.diem, v.mau); kq.daKiem.push('KHUNG'); } else kq.chuaKiem.push('KHUNG');
  if (!v.dong || !v.dong.length) { kq.chuaKiem.push('CHU', 'HINH_SO', 'HINH_TK'); return kq; }
  const c = kiemChu(v.dong.map((d) => d.chu), v.bayGio);
  kq.mauThuan.push(...c.mauThuan); kq.luuY.push(...c.luuY); kq.daKiem.push('CHU');
  const o = oSoTien(v.dong); const cat = o && v.catO(o.hop); const l = o && cat ? lechDongSo(cat, o.soChuSo) : null;
  if (l) { kq.daKiem.push('HINH_SO'); if (l.lech) kq.mauThuan.unshift({ ma: 'SO_TIEN_LECH_DONG' }); } else kq.chuaKiem.push('HINH_SO');
  const t = oTaiKhoan(v.dong); const catT = t && v.catO(t.hop); const lt = t && catT ? lechDongSo(catT, t.soChuSo) : null;
  if (lt) { kq.daKiem.push('HINH_TK'); if (lt.lech) kq.mauThuan.unshift({ ma: 'TAI_KHOAN_LECH_DONG' }); } else kq.chuaKiem.push('HINH_TK');
  return kq;
}
