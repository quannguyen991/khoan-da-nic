'use strict';
/**
 * SOI TỆP PDF — đọc cấu trúc và chữ, KHÔNG BAO GIỜ chạy gì trong tệp (28/12/2026, v3.0 pha 2).
 *
 * Kẻ gian gửi "lệnh bắt", "quyết định phong toả" bằng PDF qua Zalo. Mô-đun này trả lời ba câu:
 *   (1) tệp do phần mềm nào tạo, (2) có trường chữ ký số không, (3) trong tệp có chữ gì.
 * Phần chữ đi qua đúng `pipeline.analyze()` như mọi tin khác (§4.2).
 *
 * ⚠️ JavaScript, lệnh mở chương trình và tệp đính kèm trong PDF chỉ được GHI NHẬN là có. Không giải mã để chạy.
 * ⚠️ CÓ CHỮ KÝ SỐ ≠ CHỮ KÝ ĐÚNG. Mô-đun không kiểm chứng thư, nên luôn khai `pdf_chua_kiem_chu_ky`.
 *    Không có chữ ký số cũng không phải bằng chứng giả: đa số PDF thật không có.
 * ⚠️ Đọc không ra chữ thì NÓI là không ra (§4.3): bốn mã `pdf_*` ở dưới, không bao giờ im lặng.
 * HÀM THUẦN: không mạng, không ghi đĩa. Có trần dung lượng, trần giải nén, trần số trang.
 */
const zlib = require('node:zlib');

const TOI_DA_BYTE = 10 * 1024 * 1024;
const TOI_DA_GIAI_NEN = 24 * 1024 * 1024;   // cộng dồn cả tệp: chặn "bom nén"
const TOI_DA_TRANG = 40;
const TOI_DA_CHU = 5000;                    // bằng trần của pipeline (§6.10)
const TOI_DA_SAU = 40;
/**
 * HẠN SỨC: tệp cố ý viết để làm treo máy (mười nghìn đối tượng cùng trỏ vào một mảng khổng lồ, bảng chữ nối chồng
 * nhau) vẫn nhỏ hơn 10 MB. Đếm bước chứ không đếm giờ, để cùng một tệp luôn cho cùng một kết quả.
 */
const TOI_DA_BUOC = 3_000_000;   // 36 tệp thật đo 28/12/2026: nhiều nhất 380 nghìn bước
/**
 * Bước là số mẩu cú pháp; byte phải đếm riêng. Người soát 28/12/2026: " 1 0 obj%" lặp lại trên một dòng dài làm mỗi vật quét
 * lại cả dòng, 360 KB mất 10,7 giây mà gần như không tốn bước nào. Tệp hợp lệ lớn nhất: 10 MB gốc cộng 24 MB sau giải nén.
 */
const TOI_DA_QUET = 64 * 1024 * 1024;
class HetSuc extends Error {}
let conBuoc = TOI_DA_BUOC; let conQuet = TOI_DA_QUET;
const tru = (n = 1) => { conBuoc -= n; if (!(conBuoc >= 0)) throw new HetSuc('hết hạn sức'); };
const quet = (n) => { conQuet -= n; if (!(conQuet >= 0)) throw new HetSuc('hết hạn sức quét'); };
/** Vật hỏng thì bỏ qua đi tiếp; hết hạn sức thì dừng cả tệp, không để từng vật một thử lại. */
const boQua = (e) => { if (e instanceof HetSuc) throw e; };

const MA_LOI_PDF = Object.freeze({
  QUA_LON: 'pdf_qua_lon', HONG: 'pdf_hong', KHOA: 'pdf_bi_khoa', ANH_QUET: 'pdf_khong_co_chu',
});

// ─────────────────── Đọc cú pháp ───────────────────

const TRANG = new Set([0, 9, 10, 12, 13, 32]);
const NGAN = new Set([...'()<>[]{}/%'].map((c) => c.charCodeAt(0)));
class Ten { constructor(s) { this.ten = s; } }
class Tro { constructor(n) { this.so = n; } }
class Lenh { constructor(s) { this.lenh = s; } }
const HET = Symbol('het');

/** Bộ đọc một lượt, dùng chung cho thân đối tượng và dòng lệnh vẽ trang. */
class Doc {
  constructor(buf, p = 0) { this.b = buf; this.p = p; this.sau = 0; }

  bo() {
    const { b } = this; const dau = this.p;
    for (;;) {
      while (this.p < b.length && TRANG.has(b[this.p])) this.p += 1;
      if (b[this.p] !== 37) { quet(this.p - dau); return; }   // %
      while (this.p < b.length && b[this.p] !== 10 && b[this.p] !== 13) this.p += 1;
    }
  }

  tuTho() {
    const dau = this.p;
    while (this.p < this.b.length && !TRANG.has(this.b[this.p]) && !NGAN.has(this.b[this.p])) this.p += 1;
    quet(this.p - dau);
    return this.b.latin1Slice(dau, this.p);
  }

  chuoi() {
    const ra = []; let mo = 1; const { b } = this; this.p += 1;
    while (this.p < b.length) {
      let c = b[this.p]; this.p += 1; tru();
      if (c === 92) {
        c = b[this.p]; this.p += 1;
        const t = { 110: 10, 114: 13, 116: 9, 98: 8, 102: 12 }[c];
        if (t !== undefined) ra.push(t);
        else if (c >= 48 && c <= 55) {
          let v = c - 48;
          for (let i = 0; i < 2 && b[this.p] >= 48 && b[this.p] <= 55; i += 1) { v = v * 8 + b[this.p] - 48; this.p += 1; }
          ra.push(v & 255);
        } else if (c === 13) { if (b[this.p] === 10) this.p += 1; } else if (c !== 10) ra.push(c);
        continue;
      }
      if (c === 40) mo += 1;
      if (c === 41) { mo -= 1; if (mo === 0) break; }
      ra.push(c);
    }
    return Buffer.from(ra);
  }

  /** @returns giá trị; `Lenh` cho từ khoá; `HET` khi hết dữ liệu hoặc gặp dấu đóng */
  gia(trongTrang = false) {
    tru();
    this.bo();
    const { b } = this;
    if (this.p >= b.length) return HET;
    const c = b[this.p];
    if (c === 47) {
      this.p += 1;
      return new Ten(this.tuTho().replace(/#([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))));
    }
    if (c === 40) return this.chuoi();
    if (c === 60 && b[this.p + 1] === 60) {
      this.p += 2;
      if ((this.sau += 1) > TOI_DA_SAU) throw new Error('lồng quá sâu');
      const o = new Map();
      for (;;) {
        this.bo();
        if (this.p >= b.length) break;
        if (b[this.p] === 62) { this.p += 2; break; }
        const k = this.gia(trongTrang); if (!(k instanceof Ten)) { if (k === HET) break; continue; }
        const v = this.gia(trongTrang); if (v === HET) break;
        o.set(k.ten, v);
      }
      this.sau -= 1;
      return o;
    }
    if (c === 60) {
      const z = b.indexOf(62, this.p); const het = z < 0 ? b.length : z; quet(het - this.p);
      let h = b.latin1Slice(this.p + 1, het).replace(/[^0-9a-f]/gi, ''); if (h.length % 2) h += '0';
      this.p = het + 1; tru(h.length);
      return Buffer.from(h, 'hex');
    }
    if (c === 91) {
      this.p += 1;
      if ((this.sau += 1) > TOI_DA_SAU) throw new Error('lồng quá sâu');
      const ds = [];
      for (;;) {
        this.bo();
        if (this.p >= b.length) break;
        if (b[this.p] === 93) { this.p += 1; break; }
        const truoc = this.p; const v = this.gia(trongTrang);
        if (v === HET) { if (this.p === truoc) this.p += 1; continue; }
        ds.push(v);
      }
      this.sau -= 1;
      return ds;
    }
    if (NGAN.has(c)) { this.p += 1; return trongTrang ? new Lenh(String.fromCharCode(c)) : HET; }
    const t = this.tuTho();
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(t)) {
      if (!trongTrang && /^\d+$/.test(t)) {
        const m = /^[\0\t\n\f\r ]+\d+[\0\t\n\f\r ]+R(?![A-Za-z0-9])/.exec(b.latin1Slice(this.p, Math.min(b.length, this.p + 24)));
        if (m) { this.p += m[0].length; return new Tro(Number(t)); }
      }
      return Number(t);
    }
    return new Lenh(t);
  }
}

const tenCua = (v) => (v instanceof Ten ? v.ten : undefined);

function ascii85(b) {
  const ra = []; let nhom = [];
  for (const c of b) {
    if (c === 126) break;
    if (c === 122 && !nhom.length) { ra.push(0, 0, 0, 0); continue; }
    if (c < 33 || c > 117) continue;
    nhom.push(c - 33);
    if (nhom.length === 5) { const v = nhom.reduce((t, x) => t * 85 + x, 0); ra.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255); nhom = []; }
  }
  if (nhom.length > 1) {
    const n = nhom.length; while (nhom.length < 5) nhom.push(84);
    const v = nhom.reduce((t, x) => t * 85 + x, 0);
    ra.push(...[(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255].slice(0, n - 1));
  }
  return Buffer.from(ra);
}

class Tep {
  constructor(buf) { this.buf = buf; this.vat = new Map(); this.trailer = []; this.daGiai = 0; this.hutChu = false; }

  /** Quét thẳng "N G obj" thay vì tin bảng xref: tệp hỏng bảng xref vẫn đọc được, và không bị xref dắt đi lạc. */
  nap() {
    const s = this.buf.latin1Slice();
    const re = /(?:^|[\0\t\n\f\r >])(\d{1,8})[\0\t\n\f\r ]+\d{1,5}[\0\t\n\f\r ]+obj(?![a-z])/g;
    for (let m = re.exec(s); m; m = re.exec(s)) {
      const d = new Doc(this.buf, m.index + m[0].length);
      let v; try { v = d.gia(); } catch (e) { boQua(e); continue; }
      if (v === HET) continue;
      const vat = { v, o: m.index };
      if (v instanceof Map) {
        d.bo();
        if (s.startsWith('stream', d.p)) {
          let a = d.p + 6; if (s[a] === '\r') a += 1; if (s[a] === '\n') a += 1;
          const dai = v.get('Length'); let z = typeof dai === 'number' ? a + dai : -1;
          if (z < a || z > s.length || !/^[\0\t\n\f\r ]*endstream/.test(s.slice(z, z + 16))) z = s.indexOf('endstream', a);
          if (z < 0) { z = s.length; this.cut = true; }
          vat.tho = [a, z]; re.lastIndex = z; quet(z - a);
        } else re.lastIndex = Math.max(re.lastIndex, d.p);
      }
      this.dat(Number(m[1]), vat);
      if (this.vat.size > 200_000) break;
    }
    for (const t of s.matchAll(/trailer[\0\t\n\f\r ]*(?=<<)/g)) { try { const v = new Doc(this.buf, t.index + t[0].length).gia(); if (v instanceof Map) this.trailer.push(v); } catch (e) { boQua(e); /* trailer hỏng */ } }
    for (const { v } of this.vat.values()) if (v instanceof Map && tenCua(v.get('Type')) === 'XRef') this.trailer.push(v);
    this.khoa = this.trailer.some((t) => t.has('Encrypt'));
    if (this.khoa) return;
    for (const x of [...this.vat.values()]) {
      if (!(x.v instanceof Map) || tenCua(x.v.get('Type')) !== 'ObjStm' || !x.tho) continue;
      const b = this.giai(x); if (!b) continue;
      const dau = new Doc(b); const n = this.lay(x.v.get('N')); const goc = this.lay(x.v.get('First')); const ds = [];
      for (let i = 0; i < Math.min(Number(n) || 0, 20_000); i += 1) { const so = dau.gia(); const o = dau.gia(); if (typeof so !== 'number' || typeof o !== 'number') break; ds.push([so, o]); }
      // Vật sau bắt đầu ở đâu thì vật trước hết ở đó: không cho hàng nghìn vật cùng trỏ về một khối lớn để bắt đọc đi đọc lại.
      const moc = [...new Set(ds.map(([, o]) => o))].sort((x1, x2) => x1 - x2); const ke = new Map(moc.map((o, i) => [o, moc[i + 1]])); const daDoc = new Set();
      for (const [so, o] of ds) { if (daDoc.has(o)) continue; daDoc.add(o); try { const v = new Doc(b.subarray(0, ke.get(o) === undefined ? b.length : goc + ke.get(o)), goc + o).gia(); if (v !== HET) this.dat(so, { v, o: x.o }); } catch (e) { boQua(e); /* bỏ đối tượng hỏng */ } }
    }
  }

  /**
   * Cùng số hiệu xuất hiện hai lần: bản nằm sau trong tệp là bản sửa. Nhưng tệp cố ý có thể để bản lành đằng sau mà bảng xref trỏ về
   * bản lừa, nên hễ một trang hay một khối nội dung bị thay thì khai là chưa đọc hết (§4.3).
   */
  dat(so, moi) {
    const cu = this.vat.get(so);
    if (cu && (cu.tho || moi.tho || [cu, moi].some((x) => x.v instanceof Map && ['Page', 'Pages'].includes(tenCua(x.v.get('Type')))))) this.hutChu = true;
    if (!cu || moi.o >= cu.o) this.vat.set(so, moi);
  }

  lay(v) { for (let i = 0; v instanceof Tro && i < 8; i += 1) v = this.vat.get(v.so)?.v; return v; }

  /** @returns {Buffer|null} `null` = ảnh nén, bộ lọc lạ, dữ liệu hỏng, hoặc đã chạm trần giải nén */
  giai(x) {
    if (!x?.tho) return null;
    if (x.ra !== undefined) return x.ra;
    let b = this.buf.subarray(...x.tho);
    const f = this.lay(x.v.get('Filter')); const loc = (Array.isArray(f) ? f : [f]).map((y) => tenCua(this.lay(y))).filter(Boolean);
    x.ra = null;
    // Có bộ dự đoán (Predictor) thì dữ liệu còn bị xáo, mô-đun không gỡ: đọc ra rác mà không báo lỗi.
    const dp = this.lay(x.v.get('DecodeParms') ?? x.v.get('DP')); if ((Array.isArray(dp) ? dp : [dp]).some((y) => this.lay(this.lay(y)?.get?.('Predictor')) > 1)) { this.hutChu = true; return null; }
    for (const ten of loc) {
      quet(b.length);
      if (ten === 'FlateDecode' || ten === 'Fl') {
        const con = TOI_DA_GIAI_NEN - this.daGiai; if (con <= 0) { this.hutChu = true; return null; }
        try { b = zlib.inflateSync(b, { maxOutputLength: con, finishFlush: zlib.constants.Z_SYNC_FLUSH }); } catch (e) {
          // Bom nén: đã chạm trần thì thôi hẳn, không để từng dòng lệnh một lần nữa bung tới trần.
          if (e.code === 'ERR_BUFFER_TOO_LARGE') this.daGiai = TOI_DA_GIAI_NEN;
          this.hutChu = true; return null;
        }
        this.daGiai += b.length;
      } else if (ten === 'ASCIIHexDecode' || ten === 'AHx') b = Buffer.from(b.latin1Slice().split('>')[0].replace(/[^0-9a-f]/gi, ''), 'hex');
      else if (ten === 'ASCII85Decode' || ten === 'A85') b = ascii85(b);
      else { this.hutChu = true; return null; }   // LZW, RunLength, ảnh nén…
    }
    x.ra = b;
    return b;
  }

  vatCua(v) { return v instanceof Tro ? this.vat.get(v.so) : undefined; }
}

// ─────────────────── Chữ ───────────────────

const utf16be = (b) => { let s = ''; for (let i = 0; i + 1 < b.length; i += 2) s += String.fromCharCode((b[i] << 8) | b[i + 1]); return s; };
function chuThuong(v) {
  if (!Buffer.isBuffer(v)) return '';
  if (v[0] === 0xfe && v[1] === 0xff) return utf16be(v.subarray(2));
  if (v[0] === 0xef && v[1] === 0xbb && v[2] === 0xbf) return v.toString('utf8', 3);
  return v.latin1Slice();
}

function docCMap(b) {
  const bang = new Map(); let byte = 2; const d = new Doc(b); let ngan = [];
  for (let i = 0; i < 400_000; i += 1) {
    const v = d.gia(true); if (v === HET) break;
    if (!(v instanceof Lenh)) { ngan.push(v); continue; }
    if (v.lenh === 'endcodespacerange') byte = ngan.find(Buffer.isBuffer)?.length || 2;
    else if (v.lenh === 'endbfchar') for (let k = 0; k + 1 < ngan.length; k += 2) { if (Buffer.isBuffer(ngan[k]) && Buffer.isBuffer(ngan[k + 1])) bang.set(ngan[k].readUIntBE(0, Math.min(4, ngan[k].length) || 1), utf16be(ngan[k + 1])); }
    else if (v.lenh === 'endbfrange') {
      for (let k = 0; k + 2 < ngan.length; k += 3) {
        const [a, z, t] = [ngan[k], ngan[k + 1], ngan[k + 2]]; if (!Buffer.isBuffer(a) || !Buffer.isBuffer(z) || !a.length || !z.length) continue;
        const x = a.readUIntBE(0, Math.min(4, a.length)); const y = Math.min(z.readUIntBE(0, Math.min(4, z.length)), x + 65_535);
        tru(Math.max(0, y - x));
        for (let c = x; c <= y; c += 1) {
          if (Array.isArray(t)) { if (Buffer.isBuffer(t[c - x])) bang.set(c, utf16be(t[c - x])); } else if (Buffer.isBuffer(t)) {
            const goc = utf16be(t); bang.set(c, goc.slice(0, -1) + String.fromCharCode(goc.charCodeAt(goc.length - 1) + c - x));
          }
        }
      }
    }
    if (/^(?:begin|end)/.test(v.lenh)) ngan = [];
  }
  return { bang, byte };
}

/** Bề rộng từng ký tự (phần nghìn cỡ chữ): cần để biết hai mẩu chữ dính nhau hay cách nhau. */
function beRong(tep, f) {
  const con = tep.lay(tep.lay(f.get('DescendantFonts'))?.[0]);
  if (con instanceof Map) {
    const m = new Map(); const w = tep.lay(con.get('W')); const md = tep.lay(con.get('DW'));
    for (let i = 0; Array.isArray(w) && i < w.length;) {
      tru();
      const c = tep.lay(w[i]); const x = tep.lay(w[i + 1]);
      if (Array.isArray(x)) { tru(x.length); x.forEach((v, k) => m.set(c + k, tep.lay(v))); i += 2; } else { const v = tep.lay(w[i + 2]); tru(Math.max(0, Math.min(x, c + 65_535) - c) || 0); for (let k = c; k <= Math.min(x, c + 65_535); k += 1) m.set(k, v); i += 3; }
    }
    return (c) => m.get(c) ?? (typeof md === 'number' ? md : 1000);
  }
  const ds = tep.lay(f.get('Widths')); const dau = tep.lay(f.get('FirstChar')) || 0;
  return (c) => { const v = Array.isArray(ds) ? tep.lay(ds[c - dau]) : undefined; return typeof v === 'number' && v > 0 ? v : 500; };
}

/** Tên nét chữ trong `/Differences`. Chỉ nhận tên chắc chắn; tên lạ thì khai là chưa đọc hết. */
const TEN_NET = { space: ' ', nbspace: ' ', period: '.', comma: ',', hyphen: '-', minus: '-', colon: ':', semicolon: ';', slash: '/', parenleft: '(', parenright: ')', question: '?', exclam: '!', percent: '%', at: '@', underscore: '_', ampersand: '&', plus: '+', equal: '=', quotesingle: "'", quoteright: '’', quoteleft: '‘', quotedblleft: '“', quotedblright: '”', quotedbl: '"', endash: '–', emdash: '—', bullet: '•', fi: 'fi', fl: 'fl', ff: 'ff', ffi: 'ffi', ffl: 'ffl', zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9' };
const chuCuaNet = (ten) => (/^[A-Za-z]$/.test(ten) ? ten : TEN_NET[ten] ?? (/^uni[0-9A-F]{4}$/.test(ten) ? String.fromCharCode(parseInt(ten.slice(3), 16)) : undefined));

/** Phông một byte không kèm bảng ToUnicode. */
function bangMaDon(tep, f) {
  const enc = tep.lay(f.get('Encoding')); const doi = new Map();
  if (enc instanceof Map) {
    let ma = 0; const ds = tep.lay(enc.get('Differences')); if (Array.isArray(ds)) tru(ds.length);
    for (const x of Array.isArray(ds) ? ds : []) { const v = tep.lay(x); if (typeof v === 'number') ma = v; else if (v instanceof Ten) { doi.set(ma, chuCuaNet(v.ten)); ma += 1; } }
  }
  // Phông rút gọn nhúng trong tệp mà không nói bảng mã: mã 65 chưa chắc đã là chữ A.
  const khongRo = enc === undefined && /^[A-Z]{6}\+/.test(tenCua(tep.lay(f.get('BaseFont'))) ?? '');
  return (c) => {
    if (khongRo) tep.hutChu = true;
    if (!doi.has(c)) return String.fromCharCode(c);
    const s = doi.get(c); if (s === undefined) tep.hutChu = true;
    return s ?? '';
  };
}

const PHONG_MAC_DINH = { byte: 1, chu: (c) => String.fromCharCode(c), rong: () => 500 };
function phongChu(tep, v, nho) {
  const khoa = v instanceof Tro ? v.so : null;
  if (khoa !== null && nho.has(khoa)) return nho.get(khoa);
  const f = tep.lay(v); let kq = PHONG_MAC_DINH;
  if (f instanceof Map) {
    const kep = tenCua(tep.lay(f.get('Subtype'))) === 'Type0';
    const tu = tep.giai(tep.vatCua(f.get('ToUnicode'))); const rong = beRong(tep, f);
    if (tu) {
      const { bang, byte } = docCMap(tu);
      kq = { byte: kep ? byte : 1, rong, chu: (c) => { const x = bang.get(c); if (x === undefined) tep.hutChu = true; return x ?? ''; } };
    } else if (kep) kq = { byte: 2, rong, chu: () => { tep.hutChu = true; return ''; } };   // chỉ có số hiệu nét chữ
    else kq = { byte: 1, rong, chu: bangMaDon(tep, f) };
  }
  if (khoa !== null) nho.set(khoa, kq);
  return kq;
}

const nhan = (m, n) => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3], m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]];
const DON_VI = [1, 0, 0, 1, 0, 0];

/**
 * Chạy qua dòng lệnh vẽ trang, chỉ nhặt chữ. Không vẽ, không mở gì.
 * Phải theo toạ độ: PDF in từ trình duyệt đặt từng chữ một, đọc theo thứ tự lệnh sẽ ra "l ừ a đ ả o".
 */
function chuCuaDong(tep, b, taiNguyen, ra, nhoFont, sau, ctm0 = DON_VI) {
  const fonts = tep.lay(tep.lay(taiNguyen)?.get?.('Font')); const xobj = tep.lay(tep.lay(taiNguyen)?.get?.('XObject'));
  const d = new Doc(b); let ngan = []; const kho = [];
  let g = { ctm: ctm0, font: PHONG_MAC_DINH, co: 1, tc: 0, tw: 0, tz: 1, tl: 0 }; let tm = DON_VI; let dong = DON_VI;
  const xuong = (x, y) => { dong = nhan([1, 0, 0, 1, x, y], dong); tm = dong; };
  const viet = (x) => {
    if (!Buffer.isBuffer(x)) return;
    const { font, co } = g;
    for (let i = 0; i + font.byte <= x.length; i += font.byte) {
      const c = x.readUIntBE(i, font.byte); const s = font.chu(c); const m = nhan(tm, g.ctm);
      const w = (font.rong(c) / 1000) * co;
      const cao = Math.hypot(m[2], m[3]) * Math.abs(co) || 1; const ngang = Math.hypot(m[0], m[1]);
      if (s) {
        if (ra.vt) {
          const dy = Math.abs(m[5] - ra.vt.y); const dx = m[4] - ra.vt.x;
          if (dy > cao * 0.45 || dx < -cao * 2) ra.push('\n');
          else if (dx > cao * 0.16 && !/^\s/.test(s)) ra.push(' ');
        }
        ra.push(s); ra.dai += s.length; ra.vt = { x: m[4] + w * ngang, y: m[5] };
      }
      tm = nhan([1, 0, 0, 1, (w + g.tc + (font.byte === 1 && c === 32 ? g.tw : 0)) * g.tz, 0], tm);
    }
  };
  for (let i = 0; i < 2_000_000 && ra.dai < TOI_DA_CHU * 3; i += 1) {
    let v; try { v = d.gia(true); } catch { tep.hutChu = true; break; }
    if (v === HET) break;
    if (!(v instanceof Lenh)) { ngan.push(v); if (ngan.length > 64) ngan.shift(); continue; }
    const so = ngan.map((x) => (typeof x === 'number' ? x : 0)); const cuoi = ngan[ngan.length - 1]; const s1 = so[so.length - 1] ?? 0;
    switch (v.lenh) {
      case 'q': if (kho.length < 200) kho.push(g); g = { ...g }; break;
      case 'Q': g = kho.pop() ?? g; break;
      case 'cm': if (so.length >= 6) g.ctm = nhan(so.slice(-6), g.ctm); break;
      case 'BT': tm = DON_VI; dong = DON_VI; break;
      case 'Tf': g.font = phongChu(tep, fonts instanceof Map ? fonts.get(tenCua(ngan[ngan.length - 2])) : undefined, nhoFont); g.co = s1; break;
      case 'Tc': g.tc = s1; break;
      case 'Tw': g.tw = s1; break;
      case 'Tz': g.tz = s1 / 100 || 1; break;
      case 'TL': g.tl = s1; break;
      case 'Td': xuong(so[0] ?? 0, s1); break;
      case 'TD': g.tl = -s1; xuong(so[0] ?? 0, s1); break;
      case 'Tm': if (so.length >= 6) { dong = so.slice(-6); tm = dong; } break;
      case 'T*': xuong(0, -g.tl); break;
      case 'Tj': viet(cuoi); break;
      case "'": xuong(0, -g.tl); viet(cuoi); break;
      case '"': g.tw = so[0] ?? 0; g.tc = so[1] ?? 0; xuong(0, -g.tl); viet(cuoi); break;
      case 'TJ': if (Array.isArray(cuoi)) for (const x of cuoi) { if (typeof x === 'number') tm = nhan([1, 0, 0, 1, (-x / 1000) * g.co * g.tz, 0], tm); else viet(x); } break;
      case 'Do': {
        const x = xobj instanceof Map ? tep.vatCua(xobj.get(tenCua(cuoi))) : undefined;
        const loai = x?.v instanceof Map ? tenCua(tep.lay(x.v.get('Subtype'))) : undefined;
        if (loai === 'Image') ra.coAnh = true;
        if (loai === 'Form' && sau >= 4) tep.hutChu = true;
        else if (loai === 'Form') {
          const con = tep.giai(x); const m = tep.lay(x.v.get('Matrix'));
          if (con) chuCuaDong(tep, con, x.v.get('Resources') ?? taiNguyen, ra, nhoFont, sau + 1, Array.isArray(m) && m.length === 6 ? nhan(m.map((k) => Number(tep.lay(k)) || 0), g.ctm) : g.ctm);
        }
        break;
      }
      case 'BI': { const z = b.indexOf('EI', d.p, 'latin1'); ra.coAnh = true; d.p = z < 0 ? b.length : z + 2; break; }
      default:
    }
    ngan = [];
  }
}

function thuaKe(tep, trang, khoa) {
  for (let o = trang, i = 0; o instanceof Map && i < 32; o = tep.lay(o.get('Parent')), i += 1) if (o.has(khoa)) return o.get(khoa);
  return undefined;
}

/** Trang theo đúng thứ tự của cây trang; cây hỏng thì lấy theo thứ tự đối tượng. */
function cacTrang(tep) {
  const ra = []; const da = new Set();
  const di = (v, sau) => {
    const o = tep.lay(v); if (!(o instanceof Map) || da.has(o) || sau > 32 || ra.length > 5000) return; da.add(o);
    const kids = tep.lay(o.get('Kids'));
    if (Array.isArray(kids)) { tru(kids.length); kids.forEach((k) => di(k, sau + 1)); } else if (tenCua(tep.lay(o.get('Type'))) === 'Page') ra.push(o);
  };
  for (const t of tep.trailer) di(tep.lay(t.get('Root'))?.get?.('Pages'), 0);
  for (const x of tep.vat.values()) if (x.v instanceof Map && tenCua(tep.lay(x.v.get('Type'))) === 'Page' && !da.has(x.v)) ra.push(x.v);
  return ra;
}

function docChu(tep) {
  const ra = []; ra.dai = 0; ra.coAnh = false;
  const trang = cacTrang(tep);
  const nhoFont = new Map(); const lienKet = new Set();
  for (const t of trang.slice(0, TOI_DA_TRANG)) {
    const nd = tep.lay(t.get('Contents')); const ds = Array.isArray(nd) ? nd : [t.get('Contents')];
    tru(ds.length);
    const doan = ds.map((x) => { const b = tep.giai(tep.vatCua(x)); if (!b && x !== undefined) tep.hutChu = true; if (b) quet(b.length); return b; }).filter(Boolean);
    if (doan.length) chuCuaDong(tep, Buffer.concat(doan.flatMap((x) => [x, Buffer.from('\n')])), thuaKe(tep, t, 'Resources'), ra, nhoFont, 0);
    ra.push('\n'); ra.vt = null;
    const ct = tep.lay(t.get('Annots'));
    if (Array.isArray(ct)) tru(ct.length);
    for (const a0 of Array.isArray(ct) ? ct : []) {
      const a = tep.lay(a0); if (!(a instanceof Map)) continue;
      // Ghi chú, con dấu, ô biểu mẫu: người mở tệp nhìn thấy chữ ở đây như chữ trên trang. Đọc cả hình vẽ lẫn chữ khai kèm.
      const hinh = tep.vatCua(tep.lay(a.get('AP'))?.get?.('N')); const dau = ra.length;
      if (hinh?.tho) { const b = tep.giai(hinh); if (b) { quet(b.length); chuCuaDong(tep, b, hinh.v.get('Resources') ?? thuaKe(tep, t, 'Resources'), ra, nhoFont, 0); } }
      const daCo = ra.slice(dau).join('').replace(/\s+/g, '');
      for (const v of [a.get('Contents'), a.get('V'), tep.lay(a.get('Parent'))?.get?.('V')]) { const s = chuThuong(tep.lay(v)); if (s.trim() && !daCo.includes(s.replace(/\s+/g, ''))) { ra.push('\n', s.slice(0, TOI_DA_CHU)); ra.dai += s.length; } }
      ra.push('\n'); ra.vt = null;
      const u = chuThuong(tep.lay(tep.lay(a.get('A'))?.get?.('URI'))); if (u && lienKet.size < 20) lienKet.add(u.slice(0, 500));
    }
  }
  const chu = ra.join('').normalize('NFC').replace(/[^\S\n]+/g, ' ').replace(/ ?\n[\s]*/g, '\n').trim();
  return { chu, lienKet: [...lienKet], soTrang: trang.length, coAnh: ra.coAnh };
}

// ─────────────────── Phần mềm tạo tệp ───────────────────

/** Nhóm `thiet_ke`: công cụ vẽ và in từ trang web. Cơ quan tố tụng không soạn lệnh bắt bằng những thứ này. */
const PHAN_MEM = [
  [/canva/i, 'Canva', 'thiet_ke'], [/photoshop/i, 'Photoshop', 'thiet_ke'], [/figma/i, 'Figma', 'thiet_ke'], [/picsart/i, 'PicsArt', 'thiet_ke'],
  [/headless ?chrome|puppeteer|playwright|skia\/pdf|chromium/i, 'Chrome', 'thiet_ke'], [/wkhtmltopdf/i, 'wkhtmltopdf', 'thiet_ke'],
  [/\bwps\b|kingsoft/i, 'WPS', 'van_phong'], [/microsoft.{0,12}word|word (?:for|20\d\d)/i, 'Word', 'van_phong'], [/libreoffice|openoffice/i, 'LibreOffice', 'van_phong'],
];

/** TIÊU ĐỀ giấy tố tụng: một dòng riêng, ngắn, viết HOA. Bài báo in ra PDF cũng có chữ "lệnh bắt" nhưng nằm giữa câu. */
const GIAY_TO_TUNG = /^(?:LENH (?:BAT|PHONG TOA|TRUY NA|KHAM XET|TAM GIAM)|QUYET DINH (?:KHOI TO|BAT|TAM GIAM|PHONG TOA)|GIAY TRIEU TAP|ARREST WARRANT|WARRANT OF ARREST|COURT SUMMONS)\b/;
const laGiayToTung = (chu) => chu.slice(0, 1500).split('\n').some((d) => d.trim().length <= 70 && GIAY_TO_TUNG.test(d.trim().normalize('NFD').replace(/\p{M}+/gu, '').replace(/Đ/g, 'D')));

/**
 * @param {Buffer|Uint8Array} dauVao
 * @returns {{ docDuoc: boolean, maLoi: string|null, chu: string, biCat: boolean, docMotPhan: boolean, lienKet: string[],
 *   soTrang: number, phanMem: {ten: string, nhom: string}|null, coChuKySo: boolean, coMaChay: boolean, coTepKem: boolean,
 *   giayToTung: boolean, chuaKiem: string[] }}
 */
function soiPdf(dauVao) {
  const kq = {
    docDuoc: false, maLoi: null, chu: '', biCat: false, docMotPhan: false, lienKet: [], soTrang: 0, phanMem: null,
    coChuKySo: false, coMaChay: false, coTepKem: false, giayToTung: false, chuaKiem: [],
  };
  const hong = (ma) => ({ ...kq, maLoi: ma, chuaKiem: [ma] });
  if (!dauVao || !dauVao.length) return hong(MA_LOI_PDF.HONG);
  if (dauVao.length > TOI_DA_BYTE) return hong(MA_LOI_PDF.QUA_LON);
  const buf = Buffer.isBuffer(dauVao) ? dauVao : Buffer.from(dauVao.buffer, dauVao.byteOffset, dauVao.byteLength);
  if (!/%PDF-\d/.test(buf.latin1Slice(0, Math.min(buf.length, 1024)))) return hong(MA_LOI_PDF.HONG);

  conBuoc = TOI_DA_BUOC; conQuet = TOI_DA_QUET;
  const tep = new Tep(buf); let nd;
  try {
    tep.nap();
    const info = tep.trailer.map((t) => tep.lay(t.get('Info'))).find((x) => x instanceof Map);
    let dau = tep.khoa ? '' : ['Producer', 'Creator'].map((k) => chuThuong(tep.lay(info?.get(k)))).join(' ');
    for (const x of tep.vat.values()) {
      if (!(x.v instanceof Map)) continue;
      const loai = tenCua(x.v.get('Type'));
      if (loai === 'Metadata' && !tep.khoa) dau += ` ${(tep.giai(x)?.toString('utf8') ?? '').match(/<(?:xmp:CreatorTool|pdf:Producer)>[^<]{0,200}/g)?.join(' ') ?? ''}`;
      if (x.v.has('ByteRange') && x.v.has('Contents')) kq.coChuKySo = true;
      if (x.v.has('JS') || x.v.has('JavaScript') || ['JavaScript', 'Launch'].includes(tenCua(x.v.get('S')))) kq.coMaChay = true;
      if (x.v.has('EmbeddedFiles') || loai === 'EmbeddedFile') kq.coTepKem = true;
    }
    const pm = PHAN_MEM.find(([re]) => re.test(dau)); if (pm) kq.phanMem = { ten: pm[1], nhom: pm[2] };
    if (tep.khoa) return hong(MA_LOI_PDF.KHOA);
    nd = docChu(tep);
  } catch { return hong(MA_LOI_PDF.HONG); }

  // Tệp cụt mà không ra chữ nào là tệp hỏng, không phải "trang chỉ có ảnh quét".
  if (!nd.soTrang || (tep.cut && nd.chu.length < 12)) return hong(MA_LOI_PDF.HONG);
  Object.assign(kq, { soTrang: nd.soTrang, lienKet: nd.lienKet });
  if (kq.coChuKySo) kq.chuaKiem.push('pdf_chua_kiem_chu_ky');
  if ((nd.chu.match(/\p{L}/gu) || []).length < 12) { kq.maLoi = MA_LOI_PDF.ANH_QUET; kq.chuaKiem.unshift(kq.maLoi); return kq; }

  kq.docDuoc = true;
  kq.biCat = nd.chu.length > TOI_DA_CHU || nd.soTrang > TOI_DA_TRANG;
  kq.chu = nd.chu.slice(0, TOI_DA_CHU);
  // Trang có cả ảnh lẫn chữ, hoặc có phông không giải được: chữ trong đó có thể chính là chỗ đòi tiền.
  kq.docMotPhan = kq.biCat || nd.coAnh || tep.hutChu || tep.cut === true;
  if (kq.docMotPhan) kq.chuaKiem.push('pdf_chi_doc_mot_phan');
  kq.giayToTung = laGiayToTung(kq.chu);
  return kq;
}

/** Tín hiệu suy từ CHÍNH TỆP, bổ sung cho phần chữ. Word và WPS chỉ là ngữ cảnh: cơ quan thật cũng soạn bằng chúng. */
function tinHieuTuPdf(kq) {
  if (!kq?.giayToTung || kq.phanMem?.nhom !== 'thiet_ke') return [];
  const quote = `PDF_TAO_BANG:${kq.phanMem.ten}`;
  return [{ id: 'ID_FORGED_LEGAL_DOC', state: 'present', source: 'deterministic', confidence: 1.0, evidence: [{ quote, start: 0, end: quote.length, sourceId: 'pdf' }] }];
}

const MA_CHUA_KIEM_PDF = Object.freeze([...Object.values(MA_LOI_PDF), 'pdf_chi_doc_mot_phan', 'pdf_chua_kiem_chu_ky']);

/** Tệp gửi lên dạng base64 hoặc data URL. `undefined` = không gửi gì; gửi mà hỏng thì vẫn trả kết quả CÓ mã lỗi. */
function docPdfGui(raw) {
  if (raw === undefined || raw === null || raw === '') return undefined;
  if (typeof raw !== 'string') return soiPdf(null);
  // Ứng dụng báo tệp quá 10 MB mà không tải lên; hoặc base64 dài hơn mức 10 MB có thể sinh ra.
  if (/^data:application\/pdf;qua-lon/.test(raw) || raw.length > Math.ceil(TOI_DA_BYTE * 4 / 3) + 200) {
    return { ...soiPdf(null), maLoi: MA_LOI_PDF.QUA_LON, chuaKiem: [MA_LOI_PDF.QUA_LON] };
  }
  return soiPdf(Buffer.from(raw.replace(/^data:[^,]{0,100},/, ''), 'base64'));
}

module.exports = { docPdfGui, soiPdf, tinHieuTuPdf, MA_LOI_PDF, MA_CHUA_KIEM_PDF, TOI_DA_BYTE, TOI_DA_CHU };
