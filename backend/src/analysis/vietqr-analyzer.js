'use strict';
/**
 * PHÂN TÍCH CHUỖI MÃ QR / VIETQR (EMVCo TLV + CRC-16/CCITT + NAPAS BIN) TRONG PIPELINE CHÍNH.
 *
 * - 100% tất định, không gọi mạng (§6.8).
 * - Chỉ phát tín hiệu chuẩn trong `signal-registry.js` và khai `khongDocDuoc` khi mã
 *   VietQR thiếu hoặc sai CRC Tag 63 (§4.2, §4.3).
 * - Hỗ trợ tra cứu BIN ngân hàng Việt Nam (NAPAS), phát hiện merchant sai lệch/giả mạo,
 *   nội dung chuyển khoản đáng ngờ và tạo/đối chiếu mã băm SHA-256 ẩn danh (chỉ TĂNG cảnh giác).
 */

const crypto = require('node:crypto');
const { boDau } = require('./context-builder');

const RE_CHUOI_EMV = /\b000201[0-9A-Za-z ._/-]{16,600}/g;
const RE_SCHEME_NGUY_HIEM = /\b(?:javascript|vbscript|intent|itms-services):[^\s]+/i;
const SERVER_QR_HASH_PEPPER =
  process.env.KHOAN_DA_QR_PEPPER
  || process.env.KHOAN_DA_HASH_PEPPER
  || process.env.KHOAN_DA_THU_KY_SECRET
  || crypto.randomBytes(32).toString('hex');

/**
 * Bảng tra BIN ngân hàng / tổ chức thành viên NAPAS 247 phổ biến tại Việt Nam.
 */
const DANH_BA_BIN_VIETQR = Object.freeze({
  '970436': Object.freeze({ bin: '970436', shortName: 'Vietcombank', fullName: 'Ngân hàng TMCP Ngoại thương Việt Nam', aliases: ['vietcombank', 'vcb', 'ngoai thuong'] }),
  '970415': Object.freeze({ bin: '970415', shortName: 'VietinBank', fullName: 'Ngân hàng TMCP Công thương Việt Nam', aliases: ['vietinbank', 'ctg', 'cong thuong'] }),
  '970418': Object.freeze({ bin: '970418', shortName: 'BIDV', fullName: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam', aliases: ['bidv', 'dau tu va phat trien'] }),
  '970405': Object.freeze({ bin: '970405', shortName: 'Agribank', fullName: 'Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam', aliases: ['agribank', 'nong nghiep', 'vba'] }),
  '970407': Object.freeze({ bin: '970407', shortName: 'Techcombank', fullName: 'Ngân hàng TMCP Kỹ thương Việt Nam', aliases: ['techcombank', 'tcb', 'ky thuong'] }),
  '970422': Object.freeze({ bin: '970422', shortName: 'MB Bank', fullName: 'Ngân hàng TMCP Quân đội', aliases: ['mb bank', 'mbbank', 'quan doi', 'mb'] }),
  '970416': Object.freeze({ bin: '970416', shortName: 'ACB', fullName: 'Ngân hàng TMCP Á Châu', aliases: ['acb', 'a chau'] }),
  '970432': Object.freeze({ bin: '970432', shortName: 'VPBank', fullName: 'Ngân hàng TMCP Việt Nam Thịnh Vượng', aliases: ['vpbank', 'viet nam thinh vuong'] }),
  '970423': Object.freeze({ bin: '970423', shortName: 'TPBank', fullName: 'Ngân hàng TMCP Tiên Phong', aliases: ['tpbank', 'tien phong'] }),
  '970441': Object.freeze({ bin: '970441', shortName: 'VIB', fullName: 'Ngân hàng TMCP Quốc tế Việt Nam', aliases: ['vib', 'quoc te'] }),
  '970403': Object.freeze({ bin: '970403', shortName: 'Sacombank', fullName: 'Ngân hàng TMCP Sài Gòn Thương Tín', aliases: ['sacombank', 'stb', 'sai gon thuong tin'] }),
  '970437': Object.freeze({ bin: '970437', shortName: 'HDBank', fullName: 'Ngân hàng TMCP Phát triển TP.HCM', aliases: ['hdbank', 'hd bank'] }),
  '970443': Object.freeze({ bin: '970443', shortName: 'SHB', fullName: 'Ngân hàng TMCP Sài Gòn - Hà Nội', aliases: ['shb', 'sai gon ha noi'] }),
  '970448': Object.freeze({ bin: '970448', shortName: 'OCB', fullName: 'Ngân hàng TMCP Phương Đông', aliases: ['ocb', 'phuong dong'] }),
  '970426': Object.freeze({ bin: '970426', shortName: 'MSB', fullName: 'Ngân hàng TMCP Hàng Hải Việt Nam', aliases: ['msb', 'hang hai', 'maritime'] }),
  '970431': Object.freeze({ bin: '970431', shortName: 'Eximbank', fullName: 'Ngân hàng TMCP Xuất Nhập khẩu Việt Nam', aliases: ['eximbank', 'eib', 'xuat nhap khau'] }),
  '970429': Object.freeze({ bin: '970429', shortName: 'SCB', fullName: 'Ngân hàng TMCP Sài Gòn', aliases: ['scb', 'ngan hang sai gon'] }),
  '970454': Object.freeze({ bin: '970454', shortName: 'BVBank', fullName: 'Ngân hàng TMCP Bản Việt', aliases: ['bvbank', 'ban viet', 'vietcapital'] }),
  '970406': Object.freeze({ bin: '970406', shortName: 'DongA Bank', fullName: 'Ngân hàng TMCP Đông Á / Vikki Digital Bank', aliases: ['donga bank', 'dong a', 'dab', 'vikki', 'vikki bank'] }),
  '970449': Object.freeze({ bin: '970449', shortName: 'LPBank', fullName: 'Ngân hàng TMCP Lộc Phát Việt Nam', aliases: ['lpbank', 'lienvietpostbank', 'lien viet', 'loc phat'] }),
  '970440': Object.freeze({ bin: '970440', shortName: 'SeABank', fullName: 'Ngân hàng TMCP Đông Nam Á', aliases: ['seabank', 'dong nam a'] }),
  '970425': Object.freeze({ bin: '970425', shortName: 'ABBank', fullName: 'Ngân hàng TMCP An Bình', aliases: ['abbank', 'an binh'] }),
  '970414': Object.freeze({ bin: '970414', shortName: 'OceanBank', fullName: 'Ngân hàng TNHH MTV Việt Nam Hiện Đại (MBV / OceanBank)', aliases: ['oceanbank', 'dai duong', 'mbv'] }),
  '970419': Object.freeze({ bin: '970419', shortName: 'NCB', fullName: 'Ngân hàng TMCP Quốc Dân', aliases: ['ncb', 'quoc dan'] }),
  '970427': Object.freeze({ bin: '970427', shortName: 'VietABank', fullName: 'Ngân hàng TMCP Việt Á', aliases: ['vietabank', 'viet a'] }),
  '970428': Object.freeze({ bin: '970428', shortName: 'Nam A Bank', fullName: 'Ngân hàng TMCP Nam Á', aliases: ['nam a bank', 'nam a', 'namabank'] }),
  '970433': Object.freeze({ bin: '970433', shortName: 'VietBank', fullName: 'Ngân hàng TMCP Việt Nam Thương Tín', aliases: ['vietbank', 'viet nam thuong tin'] }),
  '970438': Object.freeze({ bin: '970438', shortName: 'BaoViet Bank', fullName: 'Ngân hàng TMCP Bảo Việt', aliases: ['baoviet bank', 'bao viet'] }),
  '970439': Object.freeze({ bin: '970439', shortName: 'Public Bank', fullName: 'Ngân hàng TNHH MTV Public Việt Nam', aliases: ['public bank', 'pbvn'] }),
  '970452': Object.freeze({ bin: '970452', shortName: 'KienlongBank', fullName: 'Ngân hàng TMCP Kiên Long', aliases: ['kienlongbank', 'kien long'] }),
  '970458': Object.freeze({ bin: '970458', shortName: 'UOB Vietnam', fullName: 'Ngân hàng TNHH MTV UOB Việt Nam', aliases: ['uob'] }),
  '970424': Object.freeze({ bin: '970424', shortName: 'Shinhan Bank', fullName: 'Ngân hàng TNHH MTV Shinhan Việt Nam', aliases: ['shinhan'] }),
  '970446': Object.freeze({ bin: '970446', shortName: 'Co-opBank', fullName: 'Ngân hàng Hợp tác xã Việt Nam', aliases: ['coopbank', 'co-opbank', 'hop tac xa'] }),
  '422589': Object.freeze({ bin: '422589', shortName: 'CIMB Bank', fullName: 'Ngân hàng TNHH MTV CIMB Việt Nam', aliases: ['cimb'] }),
  '970400': Object.freeze({ bin: '970400', shortName: 'SaigonBank', fullName: 'Ngân hàng TMCP Sài Gòn Công Thương', aliases: ['saigonbank', 'sai gon cong thuong'] }),
  '970408': Object.freeze({ bin: '970408', shortName: 'GPBank', fullName: 'Ngân hàng TMCP Dầu Khí Toàn Cầu', aliases: ['gpbank', 'dau khi toan cau'] }),
  '970409': Object.freeze({ bin: '970409', shortName: 'Bac A Bank', fullName: 'Ngân hàng TMCP Bắc Á', aliases: ['bac a bank', 'bac a', 'bacabank'] }),
  '970412': Object.freeze({ bin: '970412', shortName: 'PVcomBank', fullName: 'Ngân hàng TMCP Đại Chúng Việt Nam', aliases: ['pvcombank', 'dai chung'] }),
  '970421': Object.freeze({ bin: '970421', shortName: 'VRB', fullName: 'Ngân hàng Liên doanh Việt - Nga', aliases: ['vrb', 'viet nga'] }),
  '970430': Object.freeze({ bin: '970430', shortName: 'PGBank', fullName: 'Ngân hàng TMCP Thịnh vượng và Phát triển', aliases: ['pgbank', 'pg bank'] }),
  '970434': Object.freeze({ bin: '970434', shortName: 'Indovina Bank', fullName: 'Ngân hàng TNHH Indovina', aliases: ['indovina', 'ivb'] }),
  '970442': Object.freeze({ bin: '970442', shortName: 'Hong Leong Bank', fullName: 'Ngân hàng TNHH MTV Hong Leong Việt Nam', aliases: ['hong leong', 'hlbv'] }),
  '970444': Object.freeze({ bin: '970444', shortName: 'CBBank', fullName: 'Ngân hàng TNHH MTV Ngoại thương Công nghệ số (VCBNeo / CBBank)', aliases: ['cbbank', 'xay dung', 'vcbneo', 'vcb neo'] }),
  '970457': Object.freeze({ bin: '970457', shortName: 'Woori Bank', fullName: 'Ngân hàng TNHH MTV Woori Việt Nam', aliases: ['woori'] }),
  '970459': Object.freeze({ bin: '970459', shortName: 'DBS Bank', fullName: 'DBS Bank Ltd - Chi nhánh TP.HCM', aliases: ['dbs'] }),
  '970468': Object.freeze({ bin: '970468', shortName: 'Timo', fullName: 'Ngân hàng số Timo by BVBank', aliases: ['timo'] }),
  '963388': Object.freeze({ bin: '963388', shortName: 'Timo Plus', fullName: 'Ngân hàng số Timo Plus', aliases: ['timo plus'] }),
  '963369': Object.freeze({ bin: '963369', shortName: 'Liobank', fullName: 'Ngân hàng số Liobank by OCB', aliases: ['liobank', 'lio by ocb'] }),
  '963311': Object.freeze({ bin: '963311', shortName: 'Vikki', fullName: 'Ngân hàng số Vikki by HDBank', aliases: ['vikki', 'vikki digital bank'] }),
  '546034': Object.freeze({ bin: '546034', shortName: 'CAKE by VPBank', fullName: 'Ngân hàng số CAKE by VPBank', aliases: ['cake'] }),
  '546035': Object.freeze({ bin: '546035', shortName: 'Ubank by VPBank', fullName: 'Ngân hàng số Ubank by VPBank', aliases: ['ubank'] }),
  '971005': Object.freeze({ bin: '971005', shortName: 'ViettelMoney', fullName: 'Trung tâm dịch vụ tài chính số ViettelMoney', aliases: ['viettelmoney', 'viettel money', 'viettelpay'] }),
  '971011': Object.freeze({ bin: '971011', shortName: 'VNPT Money', fullName: 'Trung tâm dịch vụ tài chính VNPT Money', aliases: ['vnpt money', 'vnptpay'] }),
  '971025': Object.freeze({ bin: '971025', shortName: 'MoMo', fullName: 'Ví điện tử MoMo (M_Service)', aliases: ['momo', 'vi momo'] }),
  '971101': Object.freeze({ bin: '971101', shortName: 'ZaloPay', fullName: 'Ví điện tử ZaloPay (Zion)', aliases: ['zalopay', 'zalo pay'] }),
  '458761': Object.freeze({ bin: '458761', shortName: 'HSBC', fullName: 'Ngân hàng TNHH MTV HSBC Việt Nam', aliases: ['hsbc'] }),
  '970410': Object.freeze({ bin: '970410', shortName: 'Standard Chartered', fullName: 'Ngân hàng TNHH MTV Standard Chartered Việt Nam', aliases: ['standard chartered'] }),
  '533948': Object.freeze({ bin: '533948', shortName: 'Citibank', fullName: 'Ngân hàng Citibank Việt Nam', aliases: ['citibank', 'citi'] }),
  '668888': Object.freeze({ bin: '668888', shortName: 'KBank', fullName: 'Ngân hàng Đại chúng Kasikornbank (KBank TP.HCM)', aliases: ['kbank', 'kasikornbank'] }),
  '999888': Object.freeze({ bin: '999888', shortName: 'VBSP', fullName: 'Ngân hàng Chính sách Xã hội Việt Nam', aliases: ['vbsp', 'chinh sach xa hoi'] }),
  '970455': Object.freeze({ bin: '970455', shortName: 'IBK HN', fullName: 'Ngân hàng Công nghiệp Hàn Quốc - CN Hà Nội', aliases: ['ibk', 'ibk ha noi'] }),
  '970456': Object.freeze({ bin: '970456', shortName: 'IBK HCM', fullName: 'Ngân hàng Công nghiệp Hàn Quốc - CN TP.HCM', aliases: ['ibk hcm'] }),
  '970462': Object.freeze({ bin: '970462', shortName: 'Kookmin HN', fullName: 'Ngân hàng Kookmin - CN Hà Nội', aliases: ['kookmin', 'kookmin ha noi'] }),
  '970463': Object.freeze({ bin: '970463', shortName: 'Kookmin HCM', fullName: 'Ngân hàng Kookmin - CN TP.HCM', aliases: ['kookmin hcm'] }),
  '970466': Object.freeze({ bin: '970466', shortName: 'KEB Hana HCM', fullName: 'Ngân hàng KEB Hana - CN TP.HCM', aliases: ['keb hana', 'keb hana hcm'] }),
  '970467': Object.freeze({ bin: '970467', shortName: 'KEB Hana HN', fullName: 'Ngân hàng KEB Hana - CN Hà Nội', aliases: ['keb hana hn'] }),
  '801011': Object.freeze({ bin: '801011', shortName: 'Nonghyup Bank', fullName: 'Ngân hàng NongHyup - CN Hà Nội', aliases: ['nonghyup', 'nh bank'] }),
});

function traCuuBinNganHang(bin = '') {
  const clean = String(bin || '').trim();
  return DANH_BA_BIN_VIETQR[clean] || null;
}

const RE_SHA256 = /^[a-f0-9]{64}$/;

function escapeRegExp(str = '') {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function danhSachCumNganHangNghiemNgat(bank) {
  const sn = boDau(bank.shortName).toLowerCase().replace(/\s+/g, ' ').trim();
  const base = [sn];
  for (const alias of bank.aliases || []) {
    const a = boDau(alias).toLowerCase().replace(/\s+/g, ' ').trim();
    if (!a || a === sn) continue;
    // Chỉ nhận làm nhận diện độc lập các tên riêng rõ ràng của ngân hàng/ví (kết thúc bằng bank/money/pay hoặc từ ghép thương hiệu)
    if (/(?:bank|money|pay)$/.test(a) || /^(viettelmoney|viettel money|coopbank|co-opbank|bacabank|namabank|lienvietpostbank)$/.test(a)) {
      base.push(a);
    }
  }
  return [...new Set(base)];
}

function timNganHangTrongChuoi(text = '') {
  const kd = boDau(String(text || '')).toLowerCase().replace(/\s+/g, ' ').trim();
  if (!kd) return [];
  const khop = [];
  for (const bank of Object.values(DANH_BA_BIN_VIETQR)) {
    let matched = false;
    for (const strictTerm of danhSachCumNganHangNghiemNgat(bank)) {
      if (bank.bin === '970468' && strictTerm === 'timo') {
        if (/(?:^|[^a-z0-9])timo(?:\s+bank)?(?=$|[^a-z0-9])(?!\s+plus\b)/i.test(kd)) {
          matched = true;
          break;
        }
        continue;
      }
      if (bank.bin === '970432' && strictTerm === 'vpbank') {
        if (/(?<!by\s)(?:^|[^a-z0-9])vpbank(?=$|[^a-z0-9])/i.test(kd)) {
          matched = true;
          break;
        }
        continue;
      }
      const reStrict = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(strictTerm)}(?=$|[^a-z0-9])`, 'i');
      if (reStrict.test(kd)) {
        matched = true;
        break;
      }
    }
    if (!matched) {
      for (const alias of bank.aliases || []) {
        const a = boDau(alias).toLowerCase().replace(/\s+/g, ' ').trim();
        if (!a) continue;
        const rePrefix = new RegExp(`(?:^|[^a-z0-9])(?:ngan hang|bank)(?:\\s+tmcp)?\\s+${escapeRegExp(a)}(?=$|[^a-z0-9])`, 'i');
        if (rePrefix.test(kd)) {
          matched = true;
          break;
        }
      }
    }
    if (matched) khop.push(bank);
  }
  return khop;
}

function tinhCrc16Ccitt(bytes) {
  let crc = 0xffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc ^= (bytes[i] ?? 0) << 8;
    for (let b = 0; b < 8; b += 1) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function tachChuoiEmvHopLy(raw = '') {
  const s = String(raw || '').trim();
  const buf = Buffer.from(s, 'utf8');
  let i = 0;
  let hetTai63 = -1;
  while (i + 4 <= buf.length) {
    const tag = buf.subarray(i, i + 2).toString('utf8');
    const lenStr = buf.subarray(i + 2, i + 4).toString('utf8');
    if (!/^\d{2}$/.test(lenStr)) break;
    const len = Number.parseInt(lenStr, 10);
    if (!Number.isFinite(len) || len < 0 || i + 4 + len > buf.length) break;
    i += 4 + len;
    if (tag === '63' && len === 4) {
      hetTai63 = i;
      break;
    }
  }
  if (hetTai63 > 0) {
    return buf.subarray(0, hetTai63).toString('utf8').trim();
  }
  return s;
}

function docTLV(chuoi) {
  const kq = Object.create(null);
  const buf = Buffer.from(String(chuoi || ''), 'utf8');
  let i = 0;
  while (i + 4 <= buf.length) {
    const tag = buf.subarray(i, i + 2).toString('utf8');
    const lenStr = buf.subarray(i + 2, i + 4).toString('utf8');
    if (!/^\d{2}$/.test(lenStr)) break;
    const len = Number.parseInt(lenStr, 10);
    if (!Number.isFinite(len) || len < 0 || i + 4 + len > buf.length) break;
    kq[tag] = buf.subarray(i + 4, i + 4 + len).toString('utf8');
    i += 4 + len;
  }
  return kq;
}

function kiemTraTag63Crc(chuoi) {
  const idx = chuoi.lastIndexOf('6304');
  if (idx < 0 || idx + 8 !== chuoi.length) return null;
  const crcTrongMa = chuoi.slice(idx + 4).toUpperCase();
  if (!/^[0-9A-F]{4}$/.test(crcTrongMa)) return false;
  const payloadBytes = Buffer.from(chuoi.slice(0, idx + 4), 'utf8');
  return tinhCrc16Ccitt(payloadBytes) === crcTrongMa;
}

function hmacSha256Hex(raw, pepper = SERVER_QR_HASH_PEPPER) {
  const s = String(raw || '');
  if (!s) return null;
  return crypto.createHmac('sha256', String(pepper || SERVER_QR_HASH_PEPPER))
    .update(s, 'utf8')
    .digest('hex');
}

function sha256HexNoiBo(raw) {
  const s = String(raw || '');
  if (!s) return null;
  return crypto.createHash('sha256').update(s, 'utf8').digest('hex');
}

/**
 * Tạo bộ băm HMAC-SHA256 dùng pepper máy chủ cho STK, cặp BIN:STK và tên merchant (§6.9).
 */
function tinhHashVietQR({ maBin = null, soTaiKhoan = null, tenChuTaiKhoan = null, pepper = SERVER_QR_HASH_PEPPER } = {}) {
  const stkNorm = typeof soTaiKhoan === 'string' ? soTaiKhoan.trim().replace(/\s+/g, '') : '';
  const binNorm = typeof maBin === 'string' ? maBin.trim() : '';
  const tenNorm = typeof tenChuTaiKhoan === 'string'
    ? boDau(tenChuTaiKhoan).toLowerCase().trim().replace(/\s+/g, ' ')
    : '';

  return {
    hashSoTaiKhoan: stkNorm ? hmacSha256Hex(stkNorm, pepper) : null,
    hashBinSoTaiKhoan: binNorm && stkNorm ? hmacSha256Hex(`${binNorm}:${stkNorm}`, pepper) : null,
    hashMerchant: tenNorm ? hmacSha256Hex(tenNorm, pepper) : null,
  };
}

function tinhHashTraCuuNoiBo({ maBin = null, soTaiKhoan = null, tenChuTaiKhoan = null } = {}) {
  const stkNorm = typeof soTaiKhoan === 'string' ? soTaiKhoan.trim().replace(/\s+/g, '') : '';
  const binNorm = typeof maBin === 'string' ? maBin.trim() : '';
  const tenNorm = typeof tenChuTaiKhoan === 'string'
    ? boDau(tenChuTaiKhoan).toLowerCase().trim().replace(/\s+/g, ' ')
    : '';
  return [
    ['so_tai_khoan', stkNorm ? sha256HexNoiBo(stkNorm) : null],
    ['bin_so_tai_khoan', binNorm && stkNorm ? sha256HexNoiBo(`${binNorm}:${stkNorm}`) : null],
    ['merchant', tenNorm ? sha256HexNoiBo(tenNorm) : null],
  ].filter(([, h]) => Boolean(h));
}

function chuanHoaTapHash(approvedHashes) {
  const set = new Set();
  if (!approvedHashes) return set;
  const items = approvedHashes instanceof Set || Array.isArray(approvedHashes) ? approvedHashes : [];
  for (const h of items) {
    if (typeof h === 'string') {
      const clean = h.trim().toLowerCase();
      if (RE_SHA256.test(clean)) set.add(clean);
    }
  }
  return set;
}

function doiChieuHashDongBo(hashes, { approvedHashes = null, kiemHashCongDong = null } = {}) {
  const ds = [
    ['so_tai_khoan', hashes?.hashSoTaiKhoan],
    ['bin_so_tai_khoan', hashes?.hashBinSoTaiKhoan],
    ['merchant', hashes?.hashMerchant],
  ].filter(([, h]) => Boolean(h));

  const tap = chuanHoaTapHash(approvedHashes);
  const coChecker = tap.size > 0 || typeof kiemHashCongDong === 'function';
  if (!coChecker) {
    return { daKiem: false, trung: false, loaiTrung: [] };
  }

  const loaiTrung = [];
  for (const [loai, h] of ds) {
    let khop = tap.has(h);
    if (!khop && typeof kiemHashCongDong === 'function') {
      const kq = kiemHashCongDong(h);
      if (kq === true || (kq && kq.trung === true)) khop = true;
    }
    if (khop) loaiTrung.push(loai);
  }

  return {
    daKiem: true,
    trung: loaiTrung.length > 0,
    loaiTrung,
  };
}

function phanTichNoiDungMemo(noiDung, them) {
  if (!noiDung) return [];
  const canhBao = [];
  const kd = boDau(noiDung).toLowerCase();

  if (/\b(tam giu|tai khoan an toan|tai khoan bao dam|tai khoan niem phong|tai khoan bao mat|giam dinh nguon goc|kiem tra dong tien|bao lanh|bao lanh toa an|nop tien tai ngoai|chung minh vo toi|giai toa|xac minh tai san|phong toa|phong toa tai san|tu cach ly|zoom tham van|tien chuoc|chuoc nguoi|bat coc|chung minh tai chinh|chung minh nang luc tai chinh|chung minh so du gia dinh)\b/.test(kd)) {
    them('FIN_SAFE_ACCOUNT', noiDung);
    them('FIN_TRANSFER_REQUEST', noiDung);
    them('WEB_QR_TO_LOGIN_PAYMENT', noiDung);
    canhBao.push('MEMO_TAI_KHOAN_TAM_GIU_BAO_LANH');
  }
  if (/\b(phat nguoi|nop phat|vi pham giao thong|khoi to|toa an|lenh bat|giay trieu tap|dong bo vneid|dong bo bhyt|dong bo vssid|dong bo etax|dong bo so do|cap quyen su dung dat|hoc ba dien tu|tich hop giay to|cuc an ninh mang|bo cong an|c06|so gd-dt|so giao duc|ban tuyen sinh|epass|vetc|cap doi gplx|lam bang lai|bao dau|qd 2345|quyet dinh 2345)\b/.test(kd)) {
    them('ID_AUTHORITY_IMPERSONATION', noiDung);
    them('MAN_FEAR_THREAT', noiDung);
    them('FIN_TRANSFER_REQUEST', noiDung);
    them('WEB_QR_TO_LOGIN_PAYMENT', noiDung);
    canhBao.push('MEMO_GIA_DANH_CO_QUAN_PHAT_NGUOI');
  }
  if (/\b(phi ho so|thu hoi von|lay lai tien|phi giai ngan|phi nang han muc|nang han muc|face ?id|sinh trac hoc|huy phi thuong nien|hoan phi the|huy the tin dung|the vip san bay|huy the hoi vien|huy goi hoi vien|huy tu dong tru tien|duy tri hoi vien|phi mo khoa|mo khoa tai khoan|hoan thue|cat dien|phi hai quan|phi nhan qua|phi kiem dich|dong thue nhan qua|phi bao lanh qua|giai phong kien qua|thong quan|tien doi ung|phi doi ung|tien doi ung chong rua tien|phi xac minh thue|phi clearing|clearing fee|compliance fee|phi xac minh remitly|phi mo khoa staking|phi dich thuat va bao lanh|phi uu tien xem diem|phi du thi|loa thong bao nhan tien|bang qr mica|mo the vip|phi kich hoat|phi bao hiem khoan vay|phi xkld|dat coc xkld|coc visa|phi chong tron|ho so du hoc gap|phi phong van lao dong|phi thoat timeshare|phi chuyen nhuong ky nghi|phi thanh ly ky nghi|phi rao ban ky nghi|chuyen sai cu phap|chuyen lai sai noi dung)\b/.test(kd)) {
    them('FIN_RECOVERY_FEE', noiDung);
    them('OFF_ADVANCE_FEE', noiDung);
    them('FIN_TRANSFER_REQUEST', noiDung);
    them('WEB_QR_TO_LOGIN_PAYMENT', noiDung);
    canhBao.push('MEMO_PHI_UNG_TRUOC_HOAC_THU_HOI_VON');
  }
  if (/\b(lam nhiem vu|nap von lam nhiem vu|hoa hong nhiem vu|tang thu nhap nhiem vu|mua hang ao|dat them don|don hang bi treo|hoan thanh don hang|nap them don|kich hoat don hang|don sai cu phap|don lien hoan|mua diem tin nhiem|diem tin nhiem|combo order|am so du|goi robot ai|tatao|luong phat tu dong|goi kim cuong)\b/.test(kd)) {
    them('OFF_TASK_PREPAY', noiDung);
    them('FIN_TRANSFER_REQUEST', noiDung);
    them('WEB_QR_TO_LOGIN_PAYMENT', noiDung);
    canhBao.push('MEMO_NHIEM_VU_ONLINE');
  }
  if (/\b(chuyen nham|chuyen nham sang|tai khoan khac|tra lai tai khoan khac|hoan ve tai khoan khac|tra lai stk khac|hoan ve stk khac|sai noi dung chuyen|sai cu phap)\b/.test(kd)) {
    them('FIN_MISTAKEN_TRANSFER_REDIRECT', noiDung);
    them('FIN_TRANSFER_REQUEST', noiDung);
    them('WEB_QR_TO_LOGIN_PAYMENT', noiDung);
    canhBao.push('MEMO_CHUYEN_NHAM_SANG_TAI_KHOAN_KHAC');
  }
  if (/\b(coc ve concert|coc ve gap|giu ve concert|pass ve concert|giu suat ve|coc gap giu phong|coc phong tro gap|coc homestay gap|chuyen coc gap|chuyen coc lan 2|bo sung tien coc|dat coc giu suat|coc giu suat)\b/.test(kd)) {
    them('FIN_REPEATED_TRANSFER_PRESSURE', noiDung);
    them('FIN_TRANSFER_REQUEST', noiDung);
    them('WEB_QR_TO_LOGIN_PAYMENT', noiDung);
    canhBao.push('MEMO_COC_VE_HOAC_GIU_CHO_KHAN');
  }
  if (/\b(mo khoa vi|xac minh vi usdt|seed phrase|cum tu khoi phuc|ket noi vi|duyet vi web3)\b/.test(kd)) {
    them('FIN_CRYPTO_TRANSFER', noiDung);
    them('CRED_PASSWORD_PIN', noiDung);
    them('FIN_TRANSFER_REQUEST', noiDung);
    them('WEB_QR_TO_LOGIN_PAYMENT', noiDung);
    canhBao.push('MEMO_MO_KHOA_VI_TIEN_AO');
  }
  if (/\b(trung gian p2p|ky quy usdt|mo khoa lenh p2p|phi xac minh p2p|giao dich p2p bi treo)\b/.test(kd)) {
    them('FIN_CRYPTO_TRANSFER', noiDung);
    them('FIN_RECOVERY_FEE', noiDung);
    them('FIN_TRANSFER_REQUEST', noiDung);
    them('WEB_QR_TO_LOGIN_PAYMENT', noiDung);
    canhBao.push('MEMO_KY_QUY_P2P_TIEN_AO');
  }
  return canhBao;
}

function kiemTraMerchantVaBin({
  goc,
  tag38,
  tag01,
  vanBanNgoaiQr,
  tuyChon = {},
  them,
}) {
  const canhBaoMa = [];
  const guid = tag38['00'] || null;
  const serviceCode = tag38['02'] || null;
  const maBin = tag01['00'] ? String(tag01['00']).trim() : null;
  const soTaiKhoan = tag01['01'] ? String(tag01['01']).trim() : null;
  const bankInfo = maBin ? traCuuBinNganHang(maBin) : null;
  const tenChuTaiKhoan = goc['59'] ? goc['59'].trim() : null;
  const thanhPhoMerchant = goc['60'] ? goc['60'].trim() : null;
  const maTienTe = goc['53'] ? goc['53'].trim() : null;
  const maQuocGia = goc['58'] ? goc['58'].trim().toUpperCase() : null;

  let taiKhoanKhongHopLe = false;
  let merchantKhongHopLe = false;

  // Kiểm tra cấu trúc VietQR NAPAS
  if (goc['38']) {
    const laNapas = guid === 'A000000727';
    if (!maBin || !/^\d{6}$/.test(maBin) || !soTaiKhoan || soTaiKhoan.length < 4 || /[^0-9A-Za-z._-]/.test(soTaiKhoan)) {
      taiKhoanKhongHopLe = true;
      canhBaoMa.push('CAU_TRUC_BIN_HOAC_STK_KHONG_HOP_LE');
      them('FIN_TRANSFER_MEMO_MISMATCH', 'INVALID_VIETQR_ACCOUNT');
      them('WEB_QR_TO_LOGIN_PAYMENT', 'INVALID_VIETQR_ACCOUNT');
    } else if (laNapas && !bankInfo) {
      canhBaoMa.push('BIN_NGAN_HANG_CHUA_XAC_MINH');
      them('FIN_NEW_RECIPIENT', `UNKNOWN_BIN:${maBin}`);
    }
  }

  if (maQuocGia === 'VN' && maTienTe && maTienTe !== '704') {
    canhBaoMa.push('TIEN_TE_KHONG_PHAI_VND');
    them('FIN_TRANSFER_MEMO_MISMATCH', `CURRENCY:${maTienTe}`);
  }
  if (guid === 'A000000727' && maQuocGia && maQuocGia !== 'VN') {
    canhBaoMa.push('MA_QUOC_GIA_KHONG_KHOP_VIETQR');
    them('FIN_TRANSFER_MEMO_MISMATCH', `COUNTRY:${maQuocGia}`);
  }

  // Kiểm tra Merchant / Tên chủ tài khoản (Tag 59)
  if ('59' in goc) {
    const tenSach = String(tenChuTaiKhoan || '').trim();
    const tenKd = boDau(tenSach).toLowerCase();
    if (tenSach.length < 2 || /^([.\-_?*#]+|n\/?a|null|undefined|test|unknown|admin|system)$/i.test(tenSach)) {
      merchantKhongHopLe = true;
      canhBaoMa.push('TEN_MERCHANT_KHONG_HOP_LE');
      them('FIN_RECIPIENT_NAME_MISMATCH', tenSach || 'EMPTY_MERCHANT');
      them('WEB_QR_TO_LOGIN_PAYMENT', tenSach || 'EMPTY_MERCHANT');
    } else {
      if (/\b(cong an|bo cong an|canh sat|toa an|vien kiem sat|cuc thue|bao hiem xa hoi|bhxh|dien luc|evn|hai quan|kho bac|cuc an ninh mang|bo tai chinh|tai khoan an toan|tai khoan tam giu|tai khoan bao lanh|tai khoan niem phong|tai khoan bao mat|kiem tra dong tien|thu hoi von|nop phat|tien chuoc|xac minh vneid|ban tuyen sinh|so giao duc|epass|vetc|loa thong bao nhan tien)\b/.test(tenKd)) {
        merchantKhongHopLe = true;
        canhBaoMa.push('TEN_MERCHANT_GIA_DANH_TO_CHUC');
        them('ID_AUTHORITY_IMPERSONATION', tenSach);
        them('FIN_ORG_CLAIM_PERSONAL_ACCOUNT', tenSach);
        them('FIN_RECIPIENT_NAME_MISMATCH', tenSach);
        them('WEB_QR_TO_LOGIN_PAYMENT', tenSach);
      }

      if (bankInfo) {
        const banksInMerchant = timNganHangTrongChuoi(tenSach);
        if (banksInMerchant.length > 0 && !banksInMerchant.some((b) => b.bin === bankInfo.bin)) {
          merchantKhongHopLe = true;
          canhBaoMa.push('TEN_MERCHANT_LECH_NGAN_HANG_BIN');
          them('FIN_RECIPIENT_NAME_MISMATCH', `${tenSach} != ${bankInfo.shortName}`);
          them('FIN_ORG_CLAIM_PERSONAL_ACCOUNT', tenSach);
          them('WEB_QR_TO_LOGIN_PAYMENT', tenSach);
        }
      }

      if (typeof tuyChon.tenNguoiNhanDuKien === 'string' && tuyChon.tenNguoiNhanDuKien.trim()) {
        const kyVongKd = boDau(tuyChon.tenNguoiNhanDuKien).toLowerCase().replace(/\s+/g, ' ').trim();
        const thucKd = tenKd.replace(/\s+/g, ' ').trim();
        if (kyVongKd && thucKd && kyVongKd !== thucKd && !thucKd.includes(kyVongKd) && !kyVongKd.includes(thucKd)) {
          merchantKhongHopLe = true;
          canhBaoMa.push('TEN_NGUOI_NHAN_KHONG_KHOP');
          them('FIN_RECIPIENT_NAME_MISMATCH', `${tenSach}`);
        }
      }
    }
  }

  // Kiểm tra sai lệch ngân hàng kỳ vọng (từ option hoặc văn bản xung quanh QR)
  if (typeof tuyChon.maBinDuKien === 'string' && tuyChon.maBinDuKien.trim() && maBin && tuyChon.maBinDuKien.trim() !== maBin) {
    merchantKhongHopLe = true;
    canhBaoMa.push('NGAN_HANG_KHONG_KHOP_BIN');
    them('FIN_RECIPIENT_NAME_MISMATCH', `BIN:${maBin}`);
    them('WEB_QR_TO_LOGIN_PAYMENT', `BIN:${maBin}`);
  }

  if (bankInfo && typeof tuyChon.tenNganHangDuKien === 'string' && tuyChon.tenNganHangDuKien.trim()) {
    const banksExpected = timNganHangTrongChuoi(tuyChon.tenNganHangDuKien);
    if (banksExpected.length > 0 && !banksExpected.some((b) => b.bin === bankInfo.bin)) {
      merchantKhongHopLe = true;
      canhBaoMa.push('NGAN_HANG_KHONG_KHOP_BIN');
      them('FIN_RECIPIENT_NAME_MISMATCH', `${tuyChon.tenNganHangDuKien} != ${bankInfo.shortName}`);
      them('WEB_QR_TO_LOGIN_PAYMENT', bankInfo.shortName);
    }
  }

  if (bankInfo && vanBanNgoaiQr) {
    const banksInText = timNganHangTrongChuoi(vanBanNgoaiQr);
    if (banksInText.length > 0 && !banksInText.some((b) => b.bin === bankInfo.bin)) {
      merchantKhongHopLe = true;
      canhBaoMa.push('NGAN_HANG_TRONG_TIN_LECH_BIN_QR');
      them('FIN_RECIPIENT_NAME_MISMATCH', `${banksInText[0].shortName} != ${bankInfo.shortName}`);
      them('WEB_QR_TO_LOGIN_PAYMENT', bankInfo.shortName);
    }
  }

  return {
    guid,
    serviceCode,
    maBin,
    nganHang: bankInfo ? bankInfo.shortName : null,
    tenDayDuNganHang: bankInfo ? bankInfo.fullName : null,
    binHopLe: Boolean(bankInfo),
    soTaiKhoan,
    tenChuTaiKhoan,
    thanhPhoMerchant,
    maTienTe,
    maQuocGia,
    taiKhoanKhongHopLe,
    merchantKhongHopLe,
    canhBaoMa,
  };
}

/* ─────────────── NGỮ CẢNH QUANH MÃ (28/12/2026, v3.0 pha 2) ─────────────── */

/** Lời xưng tên cơ quan hoặc đơn vị dịch vụ công, kèm việc trả tiền. "Tiền điện" không đủ: chủ nhà trọ cũng thu tiền điện. */
const RE_XUNG_CO_QUAN = /\b(?:cong an|canh sat|csgt|vien kiem sat|toa an|kho bac|cuc thue|co quan thue|nganh thue|bao hiem xa hoi|bhxh|hai quan|ngan hang nha nuoc|dien luc|evn\w{0,4}|cong ty (?:cap )?nuoc|cong ty dien|uy ban nhan dan|ubnd|phong giao duc|so giao duc|police|tax (?:office|department|authority)|customs|electricity company|power company)\b/;
const RE_TRA_TIEN = /\b(?:thanh toan|chuyen (?:tien|khoan)|dong (?:tien|phi|thue|phat)|nop (?:tien|phi|thue|phat)|tra tien|hoan (?:tien|thue)|pay|payment|transfer|refund|fine)\b/;
const RE_NHAN_TIEN = /\b(?:nhan (?:lai )?(?:tien|qua|thuong|hoan|tro cap|ho tro|luong|\d)|linh (?:tien|thuong|qua)|hoan (?:tien|thue)|tien dien|tien nuoc|hoa don dien|(?:claim|receive|get) (?:your )?(?:money|refund|reward|prize|cash)|(?:electricity|water|power) bill)\b/;
/** Tên một người: họ Việt đứng đầu, hai tới năm từ, không có chữ của tổ chức. */
const RE_TEN_NGUOI = /^(?:nguyen|tran|le|pham|hoang|huynh|phan|vu|vo|dang|bui|do|ho|ngo|duong|ly|dinh|trinh|truong|doan|lam|mai|luong|dao|cao|ha|luu|ta|chau|thai|quach|la|tang|thach|vuong|to|kieu|trieu|nong|ma|lo|quan|tong|nghiem|phung|dam|khuat|giang|ninh|luc|an|lieu|son)(?: [a-z]{1,10}){1,4}$/;
const RE_TEN_TO_CHUC = /\b(?:cty|cong ty|ctcp|tnhh|cp|dien luc|kho bac|trung tam|truong|benh vien|hop tac xa|htx|hkd|ho kinh doanh|shop|cua hang|ngan hang|quy|chi cuc|cuc|vien|phong|ban|nha thuoc)\b/;
const laTenNguoi = (ten) => { const t = boDau(String(ten || '')).toLowerCase().replace(/\s+/g, ' ').trim(); return RE_TEN_NGUOI.test(t) && !RE_TEN_TO_CHUC.test(t); };
const gapChu = (s) => boDau(String(s || '')).toLowerCase().replace(/\s+/g, ' ');

/** "Quishing": mã QR không phải mã chuyển tiền mà mở một trang web, trong khi lời mời nói chuyện tiền. */
function linkLaTrongQr(qrChuoi, vanBanNgoai, them) {
  const qr = String(qrChuoi || '').trim();
  if (!qr || /^000201/.test(qr)) return [];
  const { trichUrl, docHostname } = require('./url-analyzer'); const { laChinhThuc } = require('./link-la');
  const la = trichUrl(qr).map((u) => { try { return docHostname(u); } catch { return null; } }).find((h) => h && !laChinhThuc(h.toLowerCase()));
  const kd = gapChu(vanBanNgoai);
  if (!la || !(RE_TRA_TIEN.test(kd) || RE_NHAN_TIEN.test(kd))) return [];
  them('WEB_QR_TO_LOGIN_PAYMENT', la);
  // Nhận tiền hay đóng tiền điện thì không bao giờ cần mở một trang web không rõ của ai.
  if (RE_NHAN_TIEN.test(kd) || RE_XUNG_CO_QUAN.test(kd)) them('WEB_LINK_LURE', la);
  return ['QR_MO_TRANG_WEB_LA'];
}

/**
 * Phân tích mọi chuỗi VietQR hoặc URI nguy hiểm trong văn bản/QR đầu vào.
 * Giữ tương thích ngược 100% cho `pipeline.js`: trả `{ signals, qrKhongToanVen, chiTiet }`.
 */
function phanTichChuoiQr(vanBan = '', tuyChon = {}) {
  const text = String(vanBan || '').slice(0, 6000).trim();
  if (!text) return { signals: [], qrKhongToanVen: false, chiTiet: [] };

  const ra = new Map();
  let qrKhongToanVen = false;
  const chiTiet = [];

  const them = (id, quote) => {
    if (!ra.has(id)) {
      const trich = String(quote || id).slice(0, 80);
      ra.set(id, {
        id,
        state: 'present',
        source: 'deterministic',
        confidence: 1.0,
        evidence: [{ quote: trich, start: 0, end: trich.length, sourceId: 'qr' }],
      });
    }
  };

  const khopScheme = text.match(RE_SCHEME_NGUY_HIEM);
  if (khopScheme) {
    them('WEB_NONOFFICIAL_APP_SOURCE', khopScheme[0]);
    if (/^intent:/i.test(khopScheme[0]) || /\.apk/i.test(khopScheme[0])) {
      them('DEV_INSTALL_APK_UNKNOWN', khopScheme[0]);
    }
  }

  const canhBaoNguCanh = linkLaTrongQr(tuyChon.qrChuoi, tuyChon.vanBanNgoai, them);
  let thieuTenNguoiNhan = false;

  RE_CHUOI_EMV.lastIndex = 0;
  const dsEmvTho = text.match(RE_CHUOI_EMV) || [];
  const dsEmv = dsEmvTho.map((raw) => tachChuoiEmvHopLy(raw)).filter(Boolean);
  let vanBanNgoaiQr = text;
  for (const chuoi of dsEmv) {
    vanBanNgoaiQr = vanBanNgoaiQr.replace(chuoi, ' ');
  }

  for (const chuoi of dsEmv) {
    const crcHopLe = kiemTraTag63Crc(chuoi);
    const goc = docTLV(chuoi);
    const tag38 = goc['38'] ? docTLV(goc['38']) : {};
    const tag01 = tag38['01'] ? docTLV(tag38['01']) : {};
    const tag62 = goc['62'] ? docTLV(goc['62']) : {};
    const noiDung = (tag62['08'] || tag62['01'] || tag62['05'] || '').trim();
    const soTien = goc['54'] ? Number.parseFloat(goc['54']) : NaN;

    // §4.3 — thiếu Tag 63 hoặc sai CRC là chưa kiểm chứng được tính toàn vẹn mã QR
    if (crcHopLe === null || crcHopLe === false) {
      qrKhongToanVen = true;
    }
    if (crcHopLe === false) {
      them('WEB_QR_TO_LOGIN_PAYMENT', 'CRC_TAG63_MISMATCH');
      them('FIN_TRANSFER_MEMO_MISMATCH', 'CRC_TAG63_MISMATCH');
      them('FIN_NEW_RECIPIENT', 'CRC_TAG63_MISMATCH');
    }

    if (Number.isFinite(soTien) && soTien > 0) {
      them('WEB_QR_TO_LOGIN_PAYMENT', `VIETQR_AMOUNT:${Math.round(soTien)}`);
    }

    const meta = kiemTraMerchantVaBin({
      goc,
      tag38,
      tag01,
      vanBanNgoaiQr,
      tuyChon,
      them,
    });
    if (meta.taiKhoanKhongHopLe) {
      qrKhongToanVen = true;
    }

    const canhBaoMemo = phanTichNoiDungMemo(noiDung, them);

    // Lời quanh mã xưng cơ quan, mà tiền lại vào tài khoản một cá nhân, hoặc mã không ghi tên ai.
    const kdNgoai = gapChu(vanBanNgoaiQr);
    if (RE_XUNG_CO_QUAN.test(kdNgoai) && RE_TRA_TIEN.test(kdNgoai)) {
      if (laTenNguoi(meta.tenChuTaiKhoan)) {
        them('FIN_ORG_CLAIM_PERSONAL_ACCOUNT', meta.tenChuTaiKhoan);
        canhBaoMemo.push('XUNG_CO_QUAN_MA_TAI_KHOAN_CA_NHAN');
      } else if (!meta.tenChuTaiKhoan && meta.soTaiKhoan) thieuTenNguoiNhan = true;
    }
    // Chỉ là lời nhắc trên màn, KHÔNG phải tín hiệu: mua xe máy cũng quét mã 40 triệu.
    if (soTien >= 400_000_000) canhBaoMemo.push('SO_TIEN_TU_400_TRIEU');
    else if (soTien >= 5_000_000) canhBaoMemo.push('SO_TIEN_TU_5_TRIEU');

    const hashes = tinhHashVietQR({
      maBin: meta.maBin,
      soTaiKhoan: meta.soTaiKhoan,
      tenChuTaiKhoan: meta.tenChuTaiKhoan,
      ...(tuyChon?.pepper ? { pepper: tuyChon.pepper } : {}),
    });
    const hashTraCuuNoiBo = tuyChon?.kiemLegacySha256CongDong === true
      ? tinhHashTraCuuNoiBo({
          maBin: meta.maBin,
          soTaiKhoan: meta.soTaiKhoan,
          tenChuTaiKhoan: meta.tenChuTaiKhoan,
        })
      : [];
    const doiChieuCongDong = doiChieuHashDongBo(hashes, tuyChon);
    if (doiChieuCongDong.trung) {
      them('FIN_ORG_CLAIM_PERSONAL_ACCOUNT', 'COMMUNITY_HASH_MATCH');
      them('FIN_TRANSFER_REQUEST', 'COMMUNITY_HASH_MATCH');
      them('FIN_NEW_RECIPIENT', 'COMMUNITY_HASH_MATCH');
      them('WEB_QR_TO_LOGIN_PAYMENT', 'COMMUNITY_HASH_MATCH');
    }

    chiTiet.push({
      crcHopLe,
      qrKhongToanVen: crcHopLe === null || crcHopLe === false || meta.taiKhoanKhongHopLe,
      maBin: meta.maBin,
      nganHang: meta.nganHang,
      tenDayDuNganHang: meta.tenDayDuNganHang,
      binHopLe: meta.binHopLe,
      soTaiKhoan: meta.soTaiKhoan,
      tenChuTaiKhoan: meta.tenChuTaiKhoan,
      soTienVnd: Number.isFinite(soTien) && soTien > 0 ? Math.round(soTien) : null,
      noiDungChuyen: noiDung || null,
      maTienTe: meta.maTienTe,
      maQuocGia: meta.maQuocGia,
      serviceCode: meta.serviceCode,
      canhBaoMa: [
        ...(crcHopLe === false ? ['CRC_TAG63_KHONG_KHOP'] : crcHopLe === null ? ['THIEU_CRC_TAG63'] : []),
        ...meta.canhBaoMa,
        ...canhBaoMemo,
        ...(doiChieuCongDong.trung ? ['TRUNG_HASH_CONG_DONG'] : []),
      ],
      hashes,
      hashTraCuuNoiBo,
      doiChieuCongDong,
    });
  }

  return { signals: [...ra.values()], qrKhongToanVen, thieuTenNguoiNhan, canhBaoNguCanh, chiTiet };
}

/**
 * Kiểm tra chi tiết một chuỗi VietQR đơn lẻ hoặc kèm văn bản ngữ cảnh (dùng cho API chuyên sâu).
 */
function phanTichChiTietVietQR(raw = '', tuyChon = {}) {
  const vanBanGoc = String(tuyChon?.vanBan || '').trim();
  const qrStr = String(raw || '').trim();
  const dauVao = [qrStr, vanBanGoc].filter(Boolean).join('\n');
  const kq = phanTichChuoiQr(dauVao, { ...tuyChon, qrChuoi: qrStr, vanBanNgoai: vanBanGoc });
  const dauTien = kq.chiTiet[0] || null;
  return {
    hopLe: Boolean(dauTien && !dauTien.qrKhongToanVen && dauTien.maBin && dauTien.soTaiKhoan),
    loaiQR: dauTien ? 'vietqr' : (RE_SCHEME_NGUY_HIEM.test(dauVao) ? 'scheme_la' : 'khac'),
    crcHopLe: dauTien ? dauTien.crcHopLe : null,
    qrKhongToanVen: kq.qrKhongToanVen,
    nganHang: dauTien ? dauTien.nganHang : null,
    tenDayDuNganHang: dauTien ? dauTien.tenDayDuNganHang : null,
    maBin: dauTien ? dauTien.maBin : null,
    binHopLe: dauTien ? dauTien.binHopLe : false,
    soTaiKhoan: dauTien ? dauTien.soTaiKhoan : null,
    tenChuTaiKhoan: dauTien ? dauTien.tenChuTaiKhoan : null,
    soTienVnd: dauTien ? dauTien.soTienVnd : null,
    noiDungChuyen: dauTien ? dauTien.noiDungChuyen : null,
    canhBaoMa: [...(dauTien ? dauTien.canhBaoMa : []), ...(kq.canhBaoNguCanh ?? [])],
    hashes: dauTien ? dauTien.hashes : { hashSoTaiKhoan: null, hashBinSoTaiKhoan: null, hashMerchant: null },
    hashTraCuuNoiBo: dauTien ? dauTien.hashTraCuuNoiBo : [],
    doiChieuCongDong: dauTien ? dauTien.doiChieuCongDong : { daKiem: false, trung: false, loaiTrung: [] },
    signals: kq.signals,
  };
}

/**
 * Phiên bản bất đồng bộ hỗ trợ callback kiểm tra cộng đồng dạng Promise (vd: vault-store).
 * Chỉ TĂNG cảnh giác khi trùng hash; không trùng không bao giờ hạ mức.
 */
async function phanTichVietQRKemCongDong(raw = '', tuyChon = {}) {
  const kq = phanTichChiTietVietQR(raw, tuyChon);
  const fn = tuyChon?.kiemHashCongDongAsync;
  if (typeof fn !== 'function') return kq;

  const ds = [
    ['so_tai_khoan', kq.hashes?.hashSoTaiKhoan],
    ['bin_so_tai_khoan', kq.hashes?.hashBinSoTaiKhoan],
    ['merchant', kq.hashes?.hashMerchant],
    ...(Array.isArray(kq.hashTraCuuNoiBo) ? kq.hashTraCuuNoiBo : []),
  ].filter(([, h]) => Boolean(h));

  if (ds.length === 0) return kq;

  const loaiTrung = new Set(kq.doiChieuCongDong?.loaiTrung || []);
  let daKiem = Boolean(kq.doiChieuCongDong?.daKiem);
  for (const [loai, h] of ds) {
    try {
      const r = await Promise.resolve(fn(h));
      daKiem = true;
      if (r === true || (r && r.trung === true)) loaiTrung.add(loai);
    } catch {
      // §6.7: lỗi kho cộng đồng không làm chết phân tích QR
    }
  }

  const coTrung = loaiTrung.size > 0;
  const signals = [...kq.signals];
  const themNeuChuaCo = (id, quote) => {
    if (!signals.some((s) => s.id === id)) {
      signals.push({
        id,
        state: 'present',
        source: 'deterministic',
        confidence: 1.0,
        evidence: [{ quote, start: 0, end: quote.length, sourceId: 'qr' }],
      });
    }
  };
  if (coTrung) {
    themNeuChuaCo('FIN_ORG_CLAIM_PERSONAL_ACCOUNT', 'COMMUNITY_HASH_MATCH');
    themNeuChuaCo('FIN_TRANSFER_REQUEST', 'COMMUNITY_HASH_MATCH');
    themNeuChuaCo('FIN_NEW_RECIPIENT', 'COMMUNITY_HASH_MATCH');
    themNeuChuaCo('WEB_QR_TO_LOGIN_PAYMENT', 'COMMUNITY_HASH_MATCH');
  }

  return {
    ...kq,
    canhBaoMa: coTrung && !kq.canhBaoMa.includes('TRUNG_HASH_CONG_DONG')
      ? [...kq.canhBaoMa, 'TRUNG_HASH_CONG_DONG']
      : kq.canhBaoMa,
    doiChieuCongDong: { daKiem, trung: coTrung, loaiTrung: [...loaiTrung] },
    signals,
  };
}

module.exports = {
  DANH_BA_BIN_VIETQR,
  traCuuBinNganHang,
  timNganHangTrongChuoi,
  phanTichChuoiQr,
  phanTichChiTietVietQR,
  phanTichVietQRKemCongDong,
  tinhHashVietQR,
  tinhCrc16Ccitt,
  kiemTraTag63Crc,
  docTLV,
};
