'use strict';
/**
 * ĐỌC MÃ NGUỒN TRANG đã được máy cách ly của Cloudflare dựng sẵn (29/12/2026). Hàm thuần: chỉ đọc chuỗi, không chạy gì
 * trong đó, không gọi mạng. Trả về SỰ THẬT về trang ("có ô nhập mã OTP"), không trả mức — mức do bộ luật ra (§4.2).
 */
const { THUONG_HIEU, layRegistrableDomain } = require('../analysis/url-analyzer');

const TRAN_DOM = 1_500_000;
const O_NHAP = Object.freeze({
  mat_khau: /type\s*=\s*["']?password|(?:name|id|placeholder)\s*=\s*["'][^"']*(?:passw|mật khẩu|mat ?khau)/i,
  ma_otp: /one-time-code|(?:name|id|placeholder|aria-label)\s*=\s*["'][^"']*(?:\botp|otp\b|mã xác (?:thực|minh)|ma ?xac ?(?:thuc|minh)|smart ?otp)/i,
  so_the: /cc-(?:number|csc|exp)|(?:name|id|placeholder|aria-label)\s*=\s*["'][^"']*(?:card.?num|\bcvv|\bcvc|số thẻ|so ?the)/i,
  cccd: /(?:name|id|placeholder|aria-label)\s*=\s*["'][^"']*(?:cccd|cmnd|căn cước|can ?cuoc|national.?id)/i,
});
const TEP_CAI = /\.(?:apk|xapk|mobileconfig|ipa)(?:[?#]|$)/i;

const giaiMa = (s) => s.replace(/&(?:amp|lt|gt|quot|nbsp|#39|#x27);/gi, (m) => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&nbsp;': ' ' }[m.toLowerCase()] ?? "'"));
const boThe = (s) => giaiMa(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

function chuNhinThay(dom) {
  return boThe(dom.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|noscript|svg|template|head)\b[\s\S]*?<\/\1\s*>/gi, ' '));
}

/** Thương hiệu được xưng ngay ở tên trang hoặc tiêu đề lớn, trong khi tên miền không phải của họ. */
function xungThuongHieu(tieuDe, goc) {
  const chu = ` ${tieuDe.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  const th = THUONG_HIEU.find((t) => t.ten.length >= 4 && !t.canh && chu.includes(` ${t.ten} `) && !t.domains.some((d) => layRegistrableDomain(d) === goc));
  return th ? { ten: th.ten, chinhThuc: th.domains[0] } : null;
}

function docTrang(domTho, { host, tieuDe = '' }) {
  const dom = String(domTho || '').slice(0, TRAN_DOM);
  const goc = layRegistrableDomain(host);
  const oNhapTho = (dom.match(/<(?:input|textarea|select)\b[^>]*>/gi) || []).filter((t) => !/type\s*=\s*["']?hidden/i.test(t));
  const oNhap = Object.keys(O_NHAP).filter((k) => oNhapTho.some((t) => O_NHAP[k].test(t)));

  const tepCai = new Set();
  for (const m of dom.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["']/gi)) {
    if (TEP_CAI.test(m[1])) tepCai.add(giaiMa(m[1]).split(/[?#]/)[0].split('/').pop().slice(0, 80));
  }
  let guiSang = null;
  for (const m of dom.matchAll(/<form\b[^>]*\baction\s*=\s*["'](https?:\/\/[^"']+)["']/gi)) {
    try { const h = new URL(giaiMa(m[1])).hostname; if (layRegistrableDomain(h) !== goc) { guiSang = h; break; } } catch { /* địa chỉ hỏng: bỏ */ }
  }
  const h1 = boThe(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(dom)?.[1] || '');
  return {
    docDuoc: dom.length > 0,
    oNhap,
    tepCai: [...tepCai].slice(0, 3),
    guiSang: oNhap.length > 0 ? guiSang : null,
    xung: xungThuongHieu(`${tieuDe} ${h1}`, goc),
    chu: chuNhinThay(dom).slice(0, 5000),
  };
}

module.exports = { docTrang, chuNhinThay, xungThuongHieu };
