'use strict';
/**
 * VÁCH NGĂN NỘI DUNG CHƯA TIN CẬY (28/12/2026).
 *
 * Trước đây nội dung nằm giữa hai thẻ CỐ ĐỊNH `<noi_dung_can_phan_tich>`. Repo này công khai,
 * nên kẻ gửi tin biết đúng thẻ đóng cần viết để "thoát" ra ngoài rồi giả làm lời nhắc. Nay mỗi
 * lượt một mã ngẫu nhiên: không đoán được thì không đóng được vách.
 *
 * ⚠️ VÁCH KHÔNG PHẢI HÀNG RÀO CUỐI. Mô hình vẫn có thể nghe theo nội dung. Hàng rào thật là
 * §4.2: AI chỉ thêm được tín hiệu, và `hopMuc` không cho mức tụt dưới mức của riêng bộ luật.
 */
const { randomUUID } = require('node:crypto');
const { layRegistrableDomain, trichUrlChiTiet } = require('../analysis/url-analyzer');

/** Thứ giả làm vách, làm thẻ dữ liệu, hay làm lượt thoại của khung chat (TopicAttack). */
const VACH_GIA = [
  /-{3,}\s*(?:BEGIN|END)\s+UNTRUSTED[^\n]*/gi,
  /<\s*\/?\s*noi_dung_can_phan_tich[^>]*>/gi,
  /<\|[^|\n]{1,40}\|>/g,
  /<\s*\/?\s*(?:system|assistant|user|human|tool|instructions?)\s*>/gi,
  /\[\s*\/?\s*(?:INST|system|assistant|user|human)\s*\]/gi,
  /^[ \t]*(?:#{2,}\s*)?(?:system|assistant|human)\s*:/gim,
];

/** Thay bằng dấu nhìn thấy được, không xoá im: mô hình cần biết chỗ đó từng có vách giả. */
function xoaVachGia(vanBan) {
  let soLan = 0;
  let t = String(vanBan ?? '');
  for (const re of VACH_GIA) t = t.replace(re, () => { soLan += 1; return ' [dấu giả đã gỡ] '; });
  return { sach: t, soLan };
}

function bocNoiDung(vanBan, { sourceId = 'van_ban', id = randomUUID() } = {}) {
  const { sach, soLan } = xoaVachGia(vanBan);
  return {
    id,
    soVachGia: soLan,
    khoi: `-----BEGIN UNTRUSTED (ID: ${id}) sourceId="${sourceId}"-----\n${sach}\n-----END UNTRUSTED (ID: ${id})-----`,
  };
}

/** Link bẻ thành phần, cho mô hình đọc cấu trúc thay vì một chuỗi dài dễ bị mắt nhìn lướt. */
function tachUrl(url) {
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(url) ? url : `http://${url}`);
    const host = u.hostname.toLowerCase().replace(/\.$/, '');
    const goc = layRegistrableDomain(host);
    const cat = (s) => xoaVachGia(s).sach.slice(0, 200);
    return {
      scheme: u.protocol.replace(':', ''),
      subdomain: host.length > goc.length ? host.slice(0, -(goc.length + 1)) : '',
      registrable_domain: goc,
      path: cat(u.pathname), query: cat(u.search.replace(/^\?/, '')), fragment: cat(u.hash.replace(/^#/, '')),
    };
  } catch { return null; }   // link hỏng: `trichUrlChiTiet` đã khai riêng, không đoán ở đây
}
const tachMoiUrl = (vanBan, tran = 5) => trichUrlChiTiet(String(vanBan ?? '')).docDuoc.slice(0, tran).map(tachUrl).filter(Boolean);

module.exports = { bocNoiDung, xoaVachGia, tachUrl, tachMoiUrl };
