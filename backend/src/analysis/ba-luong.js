'use strict';
/**
 * VN-CANON — BA LUỒNG ĐỌC MỘT TIN (28/12/2026). Bản gốc không bao giờ bị ghi đè.
 *
 *   raw_view       nguyên văn, để đối chiếu và đếm ký tự giấu
 *   semantic_view  gỡ ký tự giấu → NFKC → nối chữ bị tách → trả chữ bị thay số → từ ba miền
 *   skeleton_view  giải %xx (≤ 3 lớp) và xn-- → khung hình dáng kiểu UTS #39, chạy trên bản GỐC
 *
 * Vì sao hai luồng riêng: NFKC và bảng đồng hình cãi nhau ở vài chục ký tự (ſ là "s" với
 * NFKC, là "f" với mắt người). Chạy NFKC trước thì mất đúng thứ cần để bắt chữ giả hình.
 *
 * ⚠️ CHỈ THÊM KHẢ NĂNG BẮT (§4.2). `directPrecheck` khớp bản gốc trước, rồi mới tới đây.
 * ⚠️ BẢNG ĐỒNG HÌNH LÀ BẢNG CON, không phải toàn bộ confusables.txt — xem `bang-dong-hinh.json`.
 * HÀM THUẦN: không mạng, không AI, không đồng hồ.
 */
const { domainToUnicode } = require('node:url');
const BANG = require('./bang-dong-hinh.json').bang;
const VN = require('./vn-canon');

const BA_LUONG_VERSION = '1.0.0';

// ─────────────────── Ký tự giấu ───────────────────

const TAG = /[\u{E0000}-\u{E007F}]/gu;
/** Cờ Anh, Scotland, Wales là chuỗi thẻ HỢP LỆ duy nhất: 🏴 + gbeng|gbsct|gbwls + dấu kết. */
const CO_VUNG = /\u{1F3F4}((?:\u{E0067}\u{E0062})(?:\u{E0065}\u{E006E}\u{E0067}|\u{E0073}\u{E0063}\u{E0074}|\u{E0077}\u{E006C}\u{E0073}))\u{E007F}/gu;
const VO_HINH = /[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180E\u200B-\u200F\u2060-\u206F\u3164\uFEFF\uFFA0\u2800]/gu;
const TRANG_LA = /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/gu;
const BIDI = /[\u202A-\u202E\u2066-\u2069]/gu;
const GIAU = new RegExp(`${VO_HINH.source}|${BIDI.source}|${TAG.source}`, 'gu');
/** Giấu GIỮA hai chữ cái mới là né lọc. Gạch nối mềm (U+00AD) là chuyện dàn trang, không tính. */
const GIAU_GIUA_CHU = /(?<=\p{L})[\u200B-\u200F\u2060-\u2064\u2800\u3164\uFEFF\u202A-\u202E\u2066-\u2069]+(?=\p{L})/gu;

const goCoVung = (s) => s.replace(CO_VUNG, '\u{1F3F4}');

/** Chữ ASCII giấu trong khối thẻ U+E0020–E007E: người không thấy, máy đọc được. */
function chuTrongThe(goc) {
  return [...goCoVung(goc).matchAll(/[\u{E0020}-\u{E007E}]+/gu)]
    .map((m) => [...m[0]].map((c) => String.fromCharCode(c.codePointAt(0) - 0xE0000)).join(''))
    .join(' ').trim();
}

/** Đoạn bị ép đọc ngược (U+202E): mắt thấy "vietcombank.com", chuỗi lưu là "moc.knabmocteiv". */
function daoChieu(goc) {
  return goc.replace(/\u202E([^\u202C\n]*)\u202C?/gu, (_, s) => [...s].reverse().join(''));
}

const RE_LINK = /:\/\/|www\.|\S@\S+\.|[\p{L}\p{N}-]{2,}\.[\p{L}]{2,}(?:[/.:?]|$)/iu;

const HE_CHU = [['latin', /\p{Script=Latin}/u], ['kirin', /\p{Script=Cyrillic}/u], ['hylap', /\p{Script=Greek}/u]];
/** Từ trộn Latin với Kirin/Hy Lạp. "µm", "Ω" đứng một mình thì không phải. */
function tuTronHeChu(s) {
  // Tên miền giả hình đã có bộ phân tích link lo; đếm ở cả hai chỗ là chấm một dấu hiệu hai lần.
  const chu = s.split(/\s+/).filter((t) => !RE_LINK.test(t)).join(' ');
  return (chu.match(/\p{L}{3,}/gu) || []).filter((t) => HE_CHU.filter(([, re]) => re.test(t)).length > 1);
}

function doNeLoc(goc) {
  const s = goCoVung(goc);
  const dem = (re) => (s.match(re) || []).length;
  const the = chuTrongThe(goc);
  const tuTron = tuTronHeChu(s);
  const giuaChu = dem(GIAU_GIUA_CHU);
  const dao = /\u202E[^\u202C\n]*\p{L}{3}/u.test(s);
  return {
    voHinh: dem(VO_HINH), the: dem(TAG), bidi: dem(BIDI), trangLa: dem(TRANG_LA),
    giuaChu, tuTron: tuTron.length, chuTrongThe: the, daoChieu: dao,
    /*
     * Chỉ những thứ KHÔNG có cách giải thích lành trong một tin tiếng Việt / tiếng Anh. Một
     * ký tự không-rộng lọt vào khi chép từ web là chuyện thường: dưới ba chỗ thì không tính.
     */
    co: /[A-Za-z]{3}/.test(the) || dao || tuTron.length > 0 || giuaChu >= 3,
  };
}

// ─────────────────── Khung hình dáng ───────────────────

const BO_QUA = /[\p{Default_Ignorable_Code_Point}\p{Cc}]/gu;
const HE_TOAN = /[\u{1D400}-\u{1D7FF}\u{FF01}-\u{FF5E}\u2100-\u214F\u2160-\u217F]/gu;

/**
 * UTS #39 §4 `internalSkeleton`: NFD → bỏ ký tự vô hình → thay theo bảng → NFD.
 * Chữ toán học, chữ toàn rộng, số La Mã: bảng chuẩn đưa về đúng chữ mà NFKC đưa về,
 * nên ở đây tính thay vì liệt kê. Đó là NFKC của TỪNG ký tự ấy, không phải của cả câu.
 */
function internalSkeleton(s) {
  return String(s).normalize('NFD').replace(BO_QUA, '')
    .replace(HE_TOAN, (c) => c.normalize('NFKC'))
    .replace(/[^]/gu, (c) => (Object.hasOwn(BANG, c) ? BANG[c] : c))
    .normalize('NFD');
}
const casefold = (s) => s.toLowerCase().replace(/ß/g, 'ss').replace(/ς/g, 'σ');
/** Hạ chữ TRƯỚC rồi mới lấy khung: "VIETCOMBANK" và "vietcombank" phải ra cùng một khung. */
const khung = (s) => casefold(internalSkeleton(casefold(String(s))));

function giaiPhanTram(s, sau = 3) {
  let t = s;
  for (let i = 0; i < sau; i += 1) {
    const g = t.replace(/(?:%[0-9a-f]{2})+/gi, (x) => { try { return decodeURIComponent(x); } catch { return x; } });
    if (g === t) break;
    t = g;
  }
  return t;
}
const giaiPunycode = (s) => s.replace(/(?:[a-z0-9-]+\.)*xn--[a-z0-9-]+(?:\.[a-z0-9-]+)*/gi, (h) => domainToUnicode(h) || h);

// ─────────────────── Ghép ───────────────────

const SO_THAY_CHU = { '@': 'a', 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' };

function nghia(goc) {
  const sach = daoChieu(goCoVung(goc)).replace(GIAU, '').replace(TRANG_LA, ' ').normalize('NFKC');
  const t = sach.replace(/[^\s]+/gu, (tu) => {
    if (RE_LINK.test(tu)) return tu;
    // "V.N.e.I.D": mỗi mảnh đúng MỘT chữ cái. "TP.HCM", "Ths.Lan" giữ nguyên.
    const noi = tu.replace(/(?<!\p{L})\p{L}(?:[.·•_-]\p{L}(?!\p{L})){2,}/gu, (m) => m.replace(/[.·•_-]/g, ''));
    return noi.replace(/(?<=\p{L})[@013457](?=\p{L})/gu, (c) => SO_THAY_CHU[c]);
  });
  return VN.vnCanon(t) ?? t;
}
const gapDau = (s) => s.normalize('NFD').replace(/\p{Mn}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').normalize('NFC');

function baLuong(goc) {
  const raw = String(goc ?? '');
  const semantic = nghia(raw);
  return {
    raw_view: raw,
    semantic_view: semantic,
    ascii_folded_view: gapDau(semantic).toLowerCase(),
    skeleton_view: khung(giaiPunycode(giaiPhanTram(goCoVung(raw)))),
    neLoc: doNeLoc(raw),
  };
}

/**
 * Bản cho `directPrecheck` khớp thêm một lượt. `null` khi các lượt trước đã đọc được hết,
 * tức gần như mọi tin: không có chữ đọc ngược, chữ giấu trong thẻ, hay 5/7/khoảng trắng lạ.
 */
function banDocThem(goc) {
  const s = String(goc ?? '');
  if (!/[\u{E0020}-\u{E007E}\u202E\u2800\u3164\uFFA0]|\p{L}[57]\p{L}/u.test(s)) return null;
  const the = chuTrongThe(s);
  const t = nghia(s) + (/[A-Za-z]{3}/.test(the) ? `. ${the}` : '');
  return t === s ? null : t;
}

/**
 * Tín hiệu né lọc. DÙNG LẠI mã có sẵn, không đẻ mã thứ 74: thêm mã là đổi §HĐ và làm lệch
 * bảng 73 ô của ra-đa LDP. Một mình nó ra "Nghi ngờ", không tới "Nguy hiểm cao".
 */
function tinHieuNeLoc(neLoc) {
  if (!neLoc.co) return [];
  const loai = [neLoc.chuTrongThe && 'the', neLoc.daoChieu && 'dao_chieu', neLoc.tuTron && 'tron_he_chu', neLoc.giuaChu >= 3 && 'giau_giua_chu'].filter(Boolean);
  const quote = `NE_LOC:${loai.join('+')}`;
  return [{ id: 'MAN_ANALYZER_INJECTION', state: 'present', source: 'deterministic', confidence: 1, evidence: [{ quote, start: 0, end: 0, sourceId: 'ba_luong' }] }];
}

module.exports = { baLuong, banDocThem, tinHieuNeLoc, doNeLoc, internalSkeleton, khung, giaiPhanTram, giaiPunycode, chuTrongThe, daoChieu, BA_LUONG_VERSION };
