'use strict';
/**
 * BỘ LỌC BINARY FUSE 16-BIT — kho tên miền lừa đảo cỡ lớn, tra ngoại tuyến (PHA 3 · 28/12/2026).
 *
 * Khoảng 2,3 byte mỗi tên miền (100.000 tên miền ≈ 230 KB), tra ba ô nhớ là xong. Cùng một tệp chạy ở ba nơi:
 * tệp này, `extension/tang0-rules.js` và `android/.../BoLocFuse.java`. `test/kho-ten-mien-pha-3.test.js` canh ba bên khớp.
 *
 * ⚠️ TRÚNG BỘ LỌC CHỈ LÀ "CẦN XEM LẠI". Cứ khoảng 65.000 tên miền lành có một cái trúng nhầm, nên `khop` luôn `false`,
 *    không được dùng một mình để chặn (§4.6). Danh sách hash-prefix trong `blocklist-bloom.js` vẫn là thứ quyết định chặn.
 * ⚠️ KHÔNG TRÚNG ≠ ĐÃ KIỂM LÀ SẠCH (§4.3): kho nào cũng thiếu tên miền đăng ký hôm nay.
 *
 * KHOÁ = 8 byte đầu SHA-256(tên miền) — cùng `prefix` của `blocklist-bloom.js`.
 * TỆP .kdff (số nguyên big-endian): "KDFF" · phiên bản u8=1 · số bit u8=16 · 0 u16 · seed u32 · dài đoạn u32
 *   · (số đoạn × dài đoạn) u32 · số ô u32 · số mục u32 · 0 u32 · các ô u16 · 8 byte đầu SHA-256 của mọi thứ phía trước.
 */
const crypto = require('node:crypto');
const B = require('./blocklist-bloom');

const DAU = 32;
const TRAN_O = 2 ** 21;       // giữ phép nhân 32 bit × số ô nằm trong 53 bit chính xác của JavaScript

/** Trộn 64 bit khoá với seed bằng phép nhân 32 bit, để JavaScript và Java ra đúng cùng một số. */
function tron(cao, thap, seed) {
  let a = Math.imul(cao ^ seed, 0x9e3779b1); a ^= a >>> 15;
  a = Math.imul(a ^ thap, 0x85ebca77); a ^= a >>> 13; a = Math.imul(a, 0xc2b2ae3d); a ^= a >>> 16;
  let b = Math.imul(thap ^ ((seed << 16) | (seed >>> 16)), 0xc2b2ae3d); b ^= b >>> 15;
  b = Math.imul(b ^ a, 0x27d4eb2f); b ^= b >>> 13; b = Math.imul(b, 0x165667b1); b ^= b >>> 16;
  let f = Math.imul(a ^ ((b << 13) | (b >>> 19)), 0x9e3779b1); f ^= f >>> 16;
  return [a >>> 0, b >>> 0, f & 0xffff];
}
function viTri(a, b, daiDoan, soODau) {
  const p = Math.floor((a * soODau) / 4294967296); const mat = daiDoan - 1;
  return [p, (p + daiDoan) ^ (b & mat), (p + 2 * daiDoan) ^ ((b >>> 16) & mat)];
}

function taoFuse(cacKhoa) {
  const khoa = [...new Set([...cacKhoa].map((x) => String(x).toLowerCase()))].sort();
  if (!khoa.length || !khoa.every((x) => /^[0-9a-f]{16}$/.test(x))) throw new Error('khoá phải là 16 chữ số hex, ít nhất một khoá');
  const n = khoa.length;
  const daiDoan = 2 ** Math.min(16, Math.max(2, Math.floor(Math.log(Math.max(n, 2)) / Math.log(3.33) + 2.25)));
  const sucChua = Math.ceil(n * Math.max(1.125, 0.875 + (0.25 * Math.log(1e6)) / Math.log(Math.max(n, 2))));
  const soODau = Math.max(1, Math.ceil(sucChua / daiDoan) - 2) * daiDoan; const soO = soODau + 2 * daiDoan;
  if (soO > TRAN_O) throw new Error('quá nhiều tên miền cho một tệp');
  const cao = Uint32Array.from(khoa, (x) => parseInt(x.slice(0, 8), 16)); const thap = Uint32Array.from(khoa, (x) => parseInt(x.slice(8), 16));
  for (let lan = 0; lan < 100; lan += 1) {
    const seed = Math.imul(lan + 1, 0x9e3779b1) >>> 0;       // cố định: cùng đầu vào thì ra cùng tệp
    const dem = new Uint8Array(soO); const gop = new Uint32Array(soO); const o = new Uint32Array(n * 3); const vet = new Uint16Array(n); let tran = false;
    for (let i = 0; i < n; i += 1) {
      const [a, b, f] = tron(cao[i], thap[i], seed); vet[i] = f;
      viTri(a, b, daiDoan, soODau).forEach((p, j) => { o[i * 3 + j] = p; if (dem[p] === 255) tran = true; dem[p] += 1; gop[p] ^= i; });
    }
    if (tran) continue;
    const doi = []; const thuTu = [];
    for (let p = 0; p < soO; p += 1) if (dem[p] === 1) doi.push(p);
    while (doi.length) {
      const p = doi.pop(); if (dem[p] !== 1) continue;
      const i = gop[p]; thuTu.push([i, p]);
      for (let j = 0; j < 3; j += 1) { const q = o[i * 3 + j]; dem[q] -= 1; gop[q] ^= i; if (dem[q] === 1) doi.push(q); }
    }
    if (thuTu.length !== n) continue;
    const bang = new Uint16Array(soO);
    for (let k = n - 1; k >= 0; k -= 1) { const [i, p] = thuTu[k]; bang[p] = vet[i] ^ bang[o[i * 3]] ^ bang[o[i * 3 + 1]] ^ bang[o[i * 3 + 2]] ^ bang[p]; }
    return { seed, daiDoan, soODau, soO, soMuc: n, bang };
  }
  throw new Error('không dựng được bộ lọc');
}

function dongGoi(f) {
  const b = Buffer.alloc(DAU + f.soO * 2); b.write('KDFF', 0, 'latin1'); b[4] = 1; b[5] = 16;
  [f.seed, f.daiDoan, f.soODau, f.soO, f.soMuc].forEach((v, i) => b.writeUInt32BE(v, 8 + i * 4));
  f.bang.forEach((v, i) => b.writeUInt16BE(v, DAU + i * 2));
  return Buffer.concat([b, crypto.createHash('sha256').update(b).digest().subarray(0, 8)]);
}

/** Ném lỗi khi tệp hỏng: đọc nhầm thành "kho rỗng" là im lặng đúng kiểu §4.3 cấm. */
function moGoi(buf) {
  const hong = () => { throw new Error('tệp KDFF hỏng'); };
  if (!Buffer.isBuffer(buf) || buf.length < DAU + 8 || buf.toString('latin1', 0, 4) !== 'KDFF' || buf[4] !== 1 || buf[5] !== 16) hong();
  const than = buf.subarray(0, -8); if (!crypto.createHash('sha256').update(than).digest().subarray(0, 8).equals(buf.subarray(-8))) hong();
  const [seed, daiDoan, soODau, soO, soMuc] = [8, 12, 16, 20, 24].map((i) => buf.readUInt32BE(i));
  if (!daiDoan || daiDoan & (daiDoan - 1) || !soODau || soO !== soODau + 2 * daiDoan || soO > TRAN_O || than.length !== DAU + soO * 2) hong();
  const bang = new Uint16Array(soO); for (let i = 0; i < soO; i += 1) bang[i] = buf.readUInt16BE(DAU + i * 2);
  return { ma: buf.toString('hex', buf.length - 8), seed, daiDoan, soODau, soO, soMuc, bang };
}

function coKhoa(f, hex16) {
  const [a, b, v] = tron(parseInt(hex16.slice(0, 8), 16), parseInt(hex16.slice(8, 16), 16), f.seed);
  const [x, y, z] = viTri(a, b, f.daiDoan, f.soODau);
  return (f.bang[x] ^ f.bang[y] ^ f.bang[z]) === v;
}

const khoaCua = (mien) => B.bamSha256(mien).toString('hex', 0, 8);

let sachCung;
/** Trang chính thức tại Việt Nam: đứng TRƯỚC mọi kho, cả lúc dựng tệp lẫn lúc tra. */
function laMienSachCung(raw) {
  const d = B.chuanHoaTenMien(raw); if (!d) return false;
  // Nạp muộn vì url-analyzer cũng dùng kho này. Dựng một lần: chuẩn hoá lại danh sách mỗi lượt tốn gấp nhiều lần việc tra.
  // eslint-disable-next-line global-require
  sachCung ||= new Set(['gov.vn', 'edu.vn', ...B.ALLOWLIST_MAC_DINH, ...require('../analysis/url-analyzer').TEN_MIEN_CHINH_CHU].map(B.chuanHoaTenMien));
  for (let i = 0; i >= 0; i = d.indexOf('.', i) + 1 || -1) if (sachCung.has(d.slice(i))) return true;
  return false;
}

/** @param {{them?: Iterable<string>, bot?: Iterable<string>}} [delta] phần thêm bớt đã qua kiểm chữ ký (`goi-delta.js`) */
function taoBoKhopFuse(tep, delta = {}) {
  const f = Buffer.isBuffer(tep) ? moGoi(tep) : tep; const them = new Set(delta.them || []); const bot = new Set(delta.bot || []);
  const KHONG = { khop: false, nghiNgo: false, dangNgo: false, khopChacChan: false, mienKhop: null, loai: null, prefix: null };
  return {
    soMuc: f.soMuc + them.size - bot.size,
    kiemTra(raw) {
      const d = B.chuanHoaTenMien(raw);
      if (!d) return { ...KHONG, nghiNgo: true, dangNgo: true, loai: 'khong_doc_duoc' };
      if (laMienSachCung(d)) return KHONG;
      for (const c of B.cacMienUngVien(d)) {
        const k = khoaCua(c);
        if (!bot.has(k) && (them.has(k) || coKhoa(f, k))) return { ...KHONG, nghiNgo: true, dangNgo: true, mienKhop: c, loai: 'fuse_nghi_ngo' };
      }
      return KHONG;
    },
  };
}

module.exports = { taoFuse, dongGoi, moGoi, coKhoa, khoaCua, laMienSachCung, taoBoKhopFuse };
