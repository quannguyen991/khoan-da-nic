'use strict';
/**
 * BẢN TIN LỪA ĐẢO — lọc bỏ bài lạc đề và chia theo thủ đoạn, chỉ dựa trên TIÊU ĐỀ của báo (29/12/2026).
 *
 * §12: không tóm tắt lại, không quy kết ai. Nhóm ở đây là KIỂU THỦ ĐOẠN, không phải kết luận về người trong bài.
 * Phần này không đụng gì tới việc chấm mức rủi ro của tin người dùng gửi vào.
 */
const { boDau } = require('./analysis/context-builder');

const NHOM_TIN = Object.freeze(['gia_danh', 'dau_tu', 'ngan_hang', 'mua_ban', 'cong_nghe', 'tinh_cam', 'suc_khoe', 'nha_dat', 'khac']);
const CU_NHAT_MS = 60 * 86400_000;

const chu = (t) => boDau(String(t || '').toLowerCase());

/* Tiếng Việt bỏ dấu: "lua" còn là lúa, lửa, nên chỉ nhận khi đi thành cụm. */
const RO_LA_LUA_DAO = /\b(lua dao|lua lay|lua tien|lua ban|lua mua|bi lua|chieu lua|bay lua|sap bay|gia danh|mao danh|gia mao|gia lam|gia dang|chiem doat (tai san|tien|hon|gan|\d|tai khoan|zalo|facebook)|canh bao|canh giac|ma doc|deepfake|bat coc online|quishing|qr gia|otp|chiem quyen|gia shipper|shipper gia|scam\w*|phishing)\b/;
const THU_DOAN_CO_TIEN = /\b(thu doan|chieu tro)\b.{0,60}\b(lua|gia danh|gia mao|chiem doat|qua mang|tai khoan|rut tien|doc trom)\b|\b(lua|gia danh)\b.{0,60}\b(thu doan|chieu tro)\b/;
/* Cũng có chữ "giả mạo", "chiếm đoạt" nhưng là chuyện khác. */
const TOI_KHAC = /\b(tron thue|hiep dam|giet nguoi|trung thau|dau thau|quan trac)\b/;

const NHOM_VI = [
  ['gia_danh', /\b(gia danh|mao danh|bat coc online|gia (lam )?(cong an|canh sat|can bo|nhan vien)|phat nguoi|vneid|lenh bat)\b/],
  ['tinh_cam', /\b(tinh cam|hen ho|tong tinh|bay tinh|ket ban|nguoi yeu)\b/],
  ['suc_khoe', /\b(phong kham|dong y|thuoc|thuc pham chuc nang|chua benh|bac si|benh vien|sua gia)\b/],
  ['nha_dat', /\b(so do|chu dat|nha dat|dat nen|bat dong san|dat dai|thue nha)\b/],
  ['dau_tu', /\b(dau tu|tien ao|tien so|tien ma hoa|forex|co phieu|chung khoan|viec nhe|viec lam|cong tac vien|lam them|xuat khau lao dong|xkld|da cap|lai cao|huy dong von|gop von|goi von|tien luong tu|nhan thuong|lam nhiem vu)\b/],
  ['cong_nghe', /\b(ma doc|deepfake|ung dung|app|web|link|duong link|qr|quishing|sim|hack|chiem quyen|phishing|email|nfc|facebook|zalo|telegram)\b/],
  ['mua_ban', /\b(mua|ban hang|dat coc|ve may bay|ve xe|ve tau|ban ve|ve concert|tour|du lich|shipper|giao hang|trung thuong|qua tang|khuyen mai|tu thien|thue phong|dat phong)\b/],
  ['ngan_hang', /\b(ngan hang|tai khoan|otp|chuyen khoan|the tin dung|sinh trac|dao han|vay)\b/],
];
const NHOM_EN = [
  ['gia_danh', /\b(impersonat\w*|imposters?|police|irs|arrest warrant|government official)\b/],
  ['tinh_cam', /\b(romance|sextortion|dating)\b/],
  ['dau_tu', /\b(invest\w*|crypto\w*|job|task scam|pig butchering|ponzi)\b/],
  ['mua_ban', /\b(shopping|toll|delivery|package|gift cards?|refund|invoice|charity)\b/],
  ['cong_nghe', /\b(malware|phishing|smishing|app|apps|qr|deepfake|tech support|clickfix|ransomware|spyware)\b/],
  ['ngan_hang', /\b(bank\w*|check fraud|account takeover|wire|payment)\b/],
];
const CANH_BAO = /\b(canh bao|canh giac|khuyen cao|thu doan|chieu|nhan dien|phong tranh|luu y|tranh bi|how to|warning|alert|beware|tips|avoid)\b/;

function phanLoaiTin(muc, lang = 'vi') {
  const t = chu(muc?.tieuDe);
  const [nhom] = (lang === 'en' ? NHOM_EN : NHOM_VI).find(([, re]) => re.test(t)) || ['khac'];
  return { nhom, canhBao: CANH_BAO.test(t) };
}

/** Hai tiêu đề dùng gần như cùng một bộ chữ ⇒ cùng một bài đăng lại. */
function gioNhau(a, b) {
  let chung = 0;
  for (const tu of a) if (b.has(tu)) chung += 1;
  return chung / (a.size + b.size - chung) >= 0.7;
}

/** Giữ bài nói thẳng chuyện lừa đảo và còn mới, gắn thêm nhóm. Tiếng Anh đã lọc đủ chặt ở nguồn. */
function locBanTin(ds, { lang = 'vi', bayGio = Date.now() } = {}) {
  const daCo = [];
  return ds
    .filter((muc) => {
      if (Number.isFinite(muc.luc) && bayGio - muc.luc > CU_NHAT_MS) return false;
      const t = chu(muc.tieuDe);
      if (lang !== 'en' && (TOI_KHAC.test(t) || !(RO_LA_LUA_DAO.test(t) || THU_DOAN_CO_TIEN.test(t)))) return false;
      const bo = new Set(t.split(/[^a-z0-9]+/).filter(Boolean));
      if (daCo.some((x) => gioNhau(x, bo))) return false;
      daCo.push(bo);
      return true;
    })
    .map((muc) => ({ ...muc, ...phanLoaiTin(muc, lang) }));
}

module.exports = { phanLoaiTin, locBanTin, NHOM_TIN };
