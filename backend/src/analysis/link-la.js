'use strict';
/**
 * TIN NÀY CÓ DẪN NGƯỜI ĐỌC TỚI MỘT ĐƯỜNG LINK KHÔNG RÕ CHỦ KHÔNG? (rule 2.0.0, 23/12/2026)
 *
 * Dùng cho mẫu có `canLink` trong locale pack: "tài khoản bị khoá" đứng một mình là chuyện
 * thường, đi kèm một link lạ mới là mồi. Hàm thuần, không mạng.
 *
 * Tên miền chính thức ở đây chỉ làm cho MẪU MỚI không nổ. Nó không tắt tín hiệu nào khác và
 * không hạ mức (§12): chỉ cần tin có THÊM một link lạ là mẫu vẫn nổ.
 */
const { trichUrl, docHostname, gocDungChung, THUONG_HIEU } = require('./url-analyzer');

/** Tên miền là thật, nhưng trang trên đó do người lạ mở: "zalo.me/0912…" dẫn tới một người không rõ là ai. */
const AI_CUNG_MO_DUOC = new Set(['zalo.me', 'zaloapp.com', 'tiktok.com']);

const CHINH_THUC = [
  ...THUONG_HIEU.flatMap((t) => t.domains).filter((d) => !AI_CUNG_MO_DUOC.has(d)),
  'gov.vn', 'edu.vn', 'gov', 'gov.uk', 'nhs.uk', 'gov.au', 'gc.ca', 'canada.ca', 'gov.sg', 'edu',
  'viettel.vn', 'vietteltelecom.vn', 'vtmoney.vn', 'myvt.page.link', 'viettelmoney.go.link', 'myviettel.go.link', 'vtmoney.onelink.me', 'vnptmoney.vn', 'mymobifone.page.link', 'ncovi.vn', 'tokhaiyte.vn', 'vinaphone.com.vn', 'vietnamobile.com.vn', 'vnpt.com.vn', 'vnpt.vn', 'mobifone.vn', 'tv360.vn', 'mytv.com.vn', 'fpt.vn', 'fpt.com.vn',
  'vnpost.vn', 'vietnampost.vn', 'ghn.vn', 'ghtk.vn', 'viettelpost.vn', 'shopee.vn', 'lazada.vn', 'tiki.vn', 'thegioididong.com', 'dienmayxanh.com',
  'play.google.com', 'apps.apple.com', 'google.com', 'apple.com', 'microsoft.com', 'amazon.com', 'amazon.co.uk',
  'usps.com', 'ups.com', 'fedex.com', 'dhl.com', 'royalmail.com', 'auspost.com.au', 'canadapost.ca',
];

// `sites.google.com` là của Google nhưng trang trên đó thì ai cũng mở được.
const laChinhThuc = (host) => !gocDungChung(host) && CHINH_THUC.some((d) => host === d || host.endsWith(`.${d}`));

// `\b` trước động từ là bắt buộc (28/12/2026): thiếu nó, "thời gian gần đây" đọc thành "ấn đây" và mọi tin có chữ "gần đây" bị coi là dẫn tới link lạ.
/** Lời chỉ tới một link mà chính link không nằm trong chữ ("bấm link em gửi", "[liên kết đã ẩn]"). */
const NHAC_LINK = /(?:duong dan|duong link|\blinks?\b|\blien ket (?:nay|sau|ben duoi|dinh kem|duoi|em|toi|chau|da|rut|trong)|\b(?:mo|bam|nhan|theo|tai|qua) lien ket|\b(?:bam|nhan|click|an) (?:vao |vo )?(?:day|nut)\b|quet (?:cai )?(?:ma|qr)\b|\bqr\b|\btrang (?:duoc |em |toi |chau )?gui\b|\b(?:tap|click|press) (?:here|below)|\bscan (?:the|this)|\battached (?:page|form))/;

/** `.example` là đuôi dành riêng cho mẫu thử (RFC 2606), không bao giờ có thật; mẫu thử dùng nó thay cho link sống. */
const LINK_MAU_THU = /(?:^|[^a-z0-9])[a-z0-9-]+(?:\.[a-z0-9-]+)*\.example\b/i;

/**
 * Lời dặn "đừng bấm link lạ" cũng có chữ "link". Xét TỪNG chỗ: chỗ nào nằm sau lời cấm hoặc là "link lạ"
 * thì không tính; "đừng bấm link lạ, bấm link em gửi" vẫn tính nhờ chỗ thứ hai (không thành câu thần chú).
 */
const LOI_CAM = /\b(?:khong|dung|cho co|tuyet doi khong|do not|don t|don't|never|thay vi|instead of|avoid)\b[^.,;:!?]{0,60}$/;
function coLoiChiLink(folded) {
  const re = new RegExp(NHAC_LINK.source, 'g');
  for (let m = re.exec(folded); m; m = re.exec(folded)) {
    const truoc = folded.slice(Math.max(0, m.index - 70), m.index);
    const sau = folded.slice(m.index + m[0].length, m.index + m[0].length + 14);
    if (!LOI_CAM.test(truoc) && !/^\s*(?:la|strange|unknown)\b/.test(sau) && !/(?:strange|suspicious|unexpected)[^.]{0,16}$/.test(truoc)) return true;
    if (m.index === re.lastIndex) re.lastIndex += 1;
  }
  return false;
}

/** @returns {boolean} */
function danToiLinkLa(raw, folded) {
  const tho = String(raw || '');
  if (LINK_MAU_THU.test(tho)) return true;
  const hosts = trichUrl(tho).map((u) => { try { return String(docHostname(u) || '').toLowerCase(); } catch { return ''; } })
    .filter((h) => h && !/^[\dx.]+$/.test(h));   // "0900.000.xxx" là số điện thoại đã che, không phải tên miền
  if (hosts.length > 0) return hosts.some((h) => !laChinhThuc(h));
  return coLoiChiLink(folded);
}

/**
 * Có link lạ nằm NGOÀI đuôi .vn. Quảng cáo nhà mạng thật dùng hàng chục tên miền .vn không có trong danh sách, còn tin mồi
 * phần lớn dùng đuôi rẻ. Xét từng link: kèm thêm một link .vn vào tin mồi cũng không che được link kia.
 */
function coLinkNgoaiVn(raw) {
  const tho = String(raw || '');
  if (LINK_MAU_THU.test(tho)) return true;
  return trichUrl(tho).map((u) => { try { return String(docHostname(u) || '').toLowerCase(); } catch { return ''; } })
    .some((h) => h && !/^[\dx.]+$/.test(h) && !h.endsWith('.vn') && !laChinhThuc(h));
}

/** Mọi link trong tin đều là của nơi chính thức (và có ít nhất một link). */
function chiCoLinkChinhThuc(raw) {
  const tho = String(raw || '');
  const hosts = trichUrl(tho).map((u) => { try { return String(docHostname(u) || '').toLowerCase(); } catch { return ''; } })
    .filter((h) => h && !/^[\dx.]+$/.test(h));
  return hosts.length > 0 && !LINK_MAU_THU.test(tho) && hosts.every(laChinhThuc);
}

/**
 * Cả tin chỉ là một link hoặc một số điện thoại, cùng lắm kèm câu hỏi ngắn ("link này bấm được không cháu").
 * Tin mồi có lời lẽ riêng thì đã có mẫu khác lo.
 */
function chiLaLinkHoacSo(vanBan) {
  const tho = String(vanBan || '');
  const conLai = tho
    .replace(/(?:https?:\/\/|www\.)\S+/gi, ' § ')
    .replace(/\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?:\/\S*)?/gi, ' § ')
    .replace(/\+?\d[\d\s().-]{5,}\d/g, ' § ');
  if (!conLai.includes('§')) return false;
  const tu = conLai.replace(/§/g, ' ').split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t));
  return tu.length === 0 || (tu.length <= 10 && /\?|không|khong|\bko\b|được|duoc|gì|check|is this|okay|\bok\b/i.test(conLai) && !/\d/.test(conLai));
}

/** Tín hiệu cho biết chính cái link là đồ nhái (tên miền mạo thương hiệu, địa chỉ IP trần, chữ giả). */
function linkNhaiDungMotMinh(web) {
  return web.find((s) => s.id === 'WEB_BRAND_DOMAIN_MISMATCH' || s.id === 'WEB_PUNYCODE_IP_LITERAL') || null;
}

module.exports = { danToiLinkLa, coLinkNgoaiVn, chiCoLinkChinhThuc, chiLaLinkHoacSo, linkNhaiDungMotMinh, laChinhThuc };
