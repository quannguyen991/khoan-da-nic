/**
 * Tạo MỘT mẫu khung màn hình từ ảnh PNG chụp thật, chỉ in ra vài con số (không giữ ảnh).
 *   node scripts/tao-mau-man-hinh.mjs <ma-mau> <anh.png>
 * Dán kết quả vào `mau` trong src/config/mau-man-hinh.json. Ảnh phải do người có quyền cung cấp.
 */
import fs from 'node:fs';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

export function docPng(b) {
  if (b.readUInt32BE(0) !== 0x89504e47) throw new Error('Chỉ nhận PNG');
  let p = 8, W, H, sau, loai; const idat = []; let bang = null;
  while (p < b.length) {
    const n = b.readUInt32BE(p); const t = b.toString('latin1', p + 4, p + 8); const d = b.subarray(p + 8, p + 8 + n);
    if (t === 'IHDR') { W = d.readUInt32BE(0); H = d.readUInt32BE(4); sau = d[8]; loai = d[9]; if (d[12]) throw new Error('PNG đan dòng: hãy lưu lại dạng thường'); }
    if (t === 'PLTE') bang = d; if (t === 'IDAT') idat.push(d); p += n + 12;
  }
  const kenh = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[loai];
  if (sau !== 8 || !kenh) throw new Error('Chỉ nhận PNG 8 bit');
  const r = zlib.inflateSync(Buffer.concat(idat)); const s = W * kenh; const o = Buffer.alloc(s * H);
  for (let y = 0; y < H; y += 1) {
    const f = r[y * (s + 1)];
    for (let x = 0; x < s; x += 1) {
      const a = x >= kenh ? o[y * s + x - kenh] : 0; const u = y ? o[(y - 1) * s + x] : 0; const c = y && x >= kenh ? o[(y - 1) * s + x - kenh] : 0;
      const q = a + u - c; const [pa, pb, pc] = [Math.abs(q - a), Math.abs(q - u), Math.abs(q - c)];
      o[y * s + x] = r[y * (s + 1) + 1 + x] + [0, a, u, (a + u) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][f];
    }
  }
  const data = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i += 1) {
    const v = [...o.subarray(i * kenh, i * kenh + kenh)];
    const rgb = loai === 3 ? [...bang.subarray(v[0] * 3, v[0] * 3 + 3)] : kenh < 3 ? [v[0], v[0], v[0]] : v.slice(0, 3);
    data.set([...rgb, 255], i * 4);
  }
  return { data, width: W, height: H };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , id, tep] = process.argv;
  if (!id || !tep) { console.error('Dùng: node scripts/tao-mau-man-hinh.mjs <ma-mau> <anh.png>'); process.exit(1); }
  const require = createRequire(import.meta.url);
  const nguon = fs.readFileSync(fileURLToPath(new URL('../src/lib/kiem-anh.ts', import.meta.url)), 'utf8');
  const m = { exports: {} };
  new Function('module', 'exports', require('esbuild').transformSync(nguon, { loader: 'ts', format: 'cjs' }).code)(m, m.exports);
  const a = docPng(fs.readFileSync(tep));
  console.log(JSON.stringify({ id, dHash: m.exports.dHash(a), pHash: m.exports.pHash(a), mau: m.exports.mauSac(a) }));
}
