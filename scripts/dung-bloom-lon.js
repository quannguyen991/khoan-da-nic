'use strict';
/**
 * ĐÓNG GÓI BLOOM CỠ LỚN — chạy ở máy dựng bản, không chạy trên điện thoại (28/12/2026).
 *
 *   node scripts/dung-bloom-lon.js --nguon <thư mục> [--p 0.0001] --ra <tệp.kdbf>
 *
 * Thư mục nguồn có `nguon.json`: [{ "tep": "...", "loai": "phishing-database" | "vn-badsite-filter" | "noi-bo",
 * "giayPhep": "MIT" | "CC0-1.0" | "noi-bo", "url": "...", "ngayLay": "YYYY-MM-DD" }].
 * Script KHÔNG tự tải gì. Nguồn không khai giấy phép thì từ chối, không đoán.
 *
 * ⚠️ TRÚNG BLOOM CHỈ LÀ "CẦN XEM LẠI", KHÔNG PHẢI "TRANG LỪA ĐẢO": cứ 1/p tên miền lành có một cái
 *    trúng nhầm. Không được dùng một mình để chặn. Gói nhỏ có hash-prefix vẫn là thứ quyết định chặn.
 *
 * Định dạng .kdbf (số nguyên big-endian): "KDBF" · phiên bản u8=1 · k u8 · 0 u16 · số bit u32 · số mục u32
 * · bitset (LSB trước, cùng phép băm với blocklist-bloom.js) · 8 byte đầu SHA-256 của mọi thứ phía trước.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const readline = require('node:readline');
const B = require('../backend/src/detect/blocklist-bloom');

/** `CERT-PL`: cert.pl/en/warning-list — dùng cho mọi mục đích, kể cả thương mại; không được tỏ ra là NASK/CERT Polska hợp tác (đọc 28/12/2026). */
const GIAY_PHEP = new Set(['MIT', 'CC0-1.0', 'CERT-PL', 'noi-bo']);
/** Điều khoản đọc ngày 28/12/2026: OpenPhish cấm dùng thương mại và phân phối lại; URLhaus miễn phí chỉ cho phi lợi nhuận. */
const CAM = /openphish|urlhaus|abuse\.ch/i;
const TRAN_BIT = 16_777_216;      // trần của bộ đọc trên Android và Node

const DOC_DONG = {
  // Phishing.Database: mỗi dòng một tên miền hoặc một URL.
  'phishing-database': (d) => d,
  // vn-badsite-filter: dạng hosts "0.0.0.0 mien", dạng adblock "||mien^", hoặc tên miền trần.
  'vn-badsite-filter': (d) => d.replace(/^(?:0\.0\.0\.0|127\.0\.0\.1)\s+/, '').replace(/^\|\|/, '').replace(/\^.*$/, ''),
  // CERT Polska: mỗi dòng một tên miền.
  'cert-pl': (d) => d,
  'noi-bo': (d) => d,
};

function kiemNguon(ds) {
  if (!Array.isArray(ds) || !ds.length) throw new Error('nguon.json rỗng');
  for (const n of ds) {
    if (CAM.test(`${n.tep} ${n.loai} ${n.url || ''}`)) throw new Error(`nguồn không được phép phân phối lại: ${n.tep}`);
    if (!DOC_DONG[n.loai]) throw new Error(`không có bộ đọc cho loại "${n.loai}" (${n.tep})`);
    if (!GIAY_PHEP.has(n.giayPhep)) throw new Error(`giấy phép "${n.giayPhep}" chưa được chấp nhận (${n.tep})`);
  }
}

async function docNguon(thuMuc, ds) {
  const tap = new Set(); const thongKe = [];
  for (const n of ds) {
    const truoc = tap.size; let dong = 0; let bo = 0;
    const rl = readline.createInterface({ input: fs.createReadStream(path.join(thuMuc, n.tep), 'utf8'), crlfDelay: Infinity });
    for await (const tho of rl) {
      const s = tho.trim();
      if (!s || /^[#!;]/.test(s)) continue;
      dong += 1;
      const d = B.chuanHoaTenMien(DOC_DONG[n.loai](s));
      // Tên miền chính thức lọt vào danh sách nguồn thì bỏ: nguồn ngoài không được làm mình báo nhầm ngân hàng.
      if (!d || B.laAllowlist(d)) { bo += 1; continue; }
      tap.add(d);
    }
    thongKe.push({ ...n, dong, bo, them: tap.size - truoc });
  }
  return { tap, thongKe };
}

function dongGoi(tap, p = 0.0001) {
  if (!(p >= 1e-6 && p <= 0.01)) throw new Error('p phải nằm trong [1e-6; 0,01]');
  const n = tap.size;
  if (!n) throw new Error('không có tên miền nào');
  const bit = Math.max(256, Math.ceil((-n * Math.log(p)) / (Math.LN2 ** 2) / 8) * 8);
  if (bit > TRAN_BIT) throw new Error(`cần ${bit} bit, bộ đọc trên máy chỉ nhận tới ${TRAN_BIT}: tăng p hoặc bớt nguồn`);
  const k = Math.min(16, Math.max(1, Math.round((bit / n) * Math.LN2)));
  const set = Buffer.alloc(bit / 8);
  for (const d of tap) for (const b of B.viTriBitBloom(B.bamSha256(d), bit, k)) set[b >> 3] |= 1 << (b & 7);
  const dau = Buffer.alloc(16);
  dau.write('KDBF', 0, 'latin1'); dau[4] = 1; dau[5] = k; dau.writeUInt32BE(bit, 8); dau.writeUInt32BE(n, 12);
  const than = Buffer.concat([dau, set]);
  return Buffer.concat([than, crypto.createHash('sha256').update(than).digest().subarray(0, 8)]);
}

/** Trả về gói cùng dạng `taoBoKhopHash` và `BoLocTenMien.apDungTapHashJson` đang nhận: máy khách không cần mã mới. */
function moGoi(buf, phienBan = '0') {
  if (buf.length < 24 || buf.toString('latin1', 0, 4) !== 'KDBF' || buf[4] !== 1) throw new Error('không phải tệp KDBF');
  const than = buf.subarray(0, -8);
  if (!crypto.createHash('sha256').update(than).digest().subarray(0, 8).equals(buf.subarray(-8))) throw new Error('tệp KDBF hỏng');
  const bloomBits = buf.readUInt32BE(8);
  if (than.length !== 16 + bloomBits / 8) throw new Error('tệp KDBF hỏng');
  return { phienBan, thuatToan: 'sha256-bloom', prefixBytes: 8, bloomBits, bloomK: buf[5], bloomBase64: than.subarray(16).toString('base64'), prefixes: [], soLuong: buf.readUInt32BE(12) };
}

/** Đo tỷ lệ trúng nhầm trên tên miền bịa chắc chắn không có trong tập. */
function doTrungNham(goi, tap, soMau = 100_000) {
  const set = Buffer.from(goi.bloomBase64, 'base64'); let trung = 0; let n = 0;
  for (let i = 0; n < soMau; i += 1) {
    const d = `kiem-${i}.vi-du-khong-co.example`;
    if (tap.has(d)) continue;
    n += 1;
    if (B.viTriBitBloom(B.bamSha256(d), goi.bloomBits, goi.bloomK).every((b) => set[b >> 3] & (1 << (b & 7)))) trung += 1;
  }
  return trung / n;
}

async function chinh() {
  const co = (t) => { const i = process.argv.indexOf(t); return i > 0 ? process.argv[i + 1] : null; };
  const nguon = co('--nguon'); const ra = co('--ra');
  if (!nguon || !ra) throw new Error('cần --nguon <thư mục> và --ra <tệp.kdbf>');
  const ds = JSON.parse(fs.readFileSync(path.join(nguon, 'nguon.json'), 'utf8'));
  kiemNguon(ds);
  const { tap, thongKe } = await docNguon(nguon, ds);
  const buf = dongGoi(tap, Number(co('--p') || 0.0001));
  const goi = moGoi(buf);
  const trungNham = doTrungNham(goi, tap);
  fs.writeFileSync(ra, buf);
  fs.writeFileSync(`${ra}.json`, `${JSON.stringify({ soTenMien: tap.size, byte: buf.length, k: goi.bloomK, trungNhamDoDuoc: trungNham, nguon: thongKe }, null, 2)}\n`);
  console.log(`${tap.size} tên miền · ${(buf.length / 1048576).toFixed(2)} MB · k=${goi.bloomK} · trúng nhầm đo được ${(trungNham * 100).toFixed(4)}%`);
}

if (require.main === module) chinh().catch((e) => { console.error(`✖ ${e.message}`); process.exit(1); });
module.exports = { kiemNguon, docNguon, dongGoi, moGoi, doTrungNham };
