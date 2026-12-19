'use strict';
/**
 * §6.8 — HÀNG RÀO SSRF VÀ KIỂM CHUYỂN HƯỚNG URL.
 *
 * ⚠️ §6.8: "KHÔNG BAO GIỜ tự mở link trích từ nội dung đáng ngờ."
 * Module này KHÔNG mở link. Nó quyết định một URL có ĐƯỢC PHÉP mở hay không,
 * và câu trả lời mặc định là KHÔNG.
 *
 * §6.8 đòi: giới hạn số hop · chặn localhost · chặn dải IP nội bộ · chặn
 * metadata endpoint · chỉ http/https · resolve lại DNS ở MỖI hop.
 *
 * Hàm thuần, không gọi mạng. Việc resolve DNS thuộc về nơi thực sự đi mở link;
 * ở đây ta chỉ dựng luật và kiểm chuỗi.
 */

const SO_HOP_TOI_DA = 3;

const LUOC_DO_CHO_PHEP = new Set(['http:', 'https:']);

/** Endpoint metadata của các nhà cung cấp đám mây — mục tiêu SSRF kinh điển. */
const METADATA_ENDPOINT = new Set([
  '169.254.169.254',     // AWS · Azure · GCP
  'metadata.google.internal',
  'metadata.goog',
  '100.100.200.200',     // Alibaba
]);

const TEN_NOI_BO = /^(localhost|.*\.local|.*\.internal|.*\.localdomain)$/i;

/** Dải IPv4 riêng tư / đặc biệt, theo RFC 1918 · 3927 · 6598 · 5735. */
function laIpNoiBo(host) {
  const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  if ([a, Number(m[2]), Number(m[3]), Number(m[4])].some((x) => x > 255)) return true; // dị dạng: chặn
  if (a === 10) return true;                       // 10.0.0.0/8
  if (a === 127) return true;                      // loopback
  if (a === 0) return true;                        // 0.0.0.0/8
  if (a === 169 && b === 254) return true;         // link-local
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true;         // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  if (a >= 224) return true;                       // multicast + reserved
  return false;
}

/** Giải mã chuỗi IPv6 (nén hoặc đầy đủ `0:0:0:0:0:0:0:1`, kèm hoặc không kèm IPv4 đuôi) thành 8 nhóm 16-bit. */
function phanTichIpv6(raw) {
  const clean = String(raw || '').replace(/^\[|\]$/g, '').split('%')[0].toLowerCase();
  if (!clean.includes(':')) return null;

  const tach = clean.split('::');
  if (tach.length > 2) return null;

  const docPhan = (phan) => {
    if (!phan) return [];
    const tokens = phan.split(':');
    const out = [];
    for (let i = 0; i < tokens.length; i += 1) {
      const tok = tokens[i];
      if (i === tokens.length - 1 && tok.includes('.')) {
        const m = tok.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
        if (!m) return null;
        const octs = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
        if (octs.some((o) => o > 255)) return null;
        out.push((octs[0] << 8) | octs[1], (octs[2] << 8) | octs[3]);
      } else {
        if (!/^[0-9a-f]{1,4}$/.test(tok)) return null;
        out.push(parseInt(tok, 16));
      }
    }
    return out;
  };

  if (tach.length === 1) {
    const g = docPhan(tach[0]);
    return g && g.length === 8 ? g : null;
  }

  const trai = docPhan(tach[0]);
  const phai = docPhan(tach[1]);
  if (!trai || !phai) return null;
  const thieu = 8 - (trai.length + phai.length);
  if (thieu < 1) return null;
  return [...trai, ...new Array(thieu).fill(0), ...phai];
}

function laIpv6NoiBo(host) {
  const clean = String(host || '').replace(/^\[|\]$/g, '').split('%')[0].toLowerCase();
  if (!clean.includes(':')) return false;

  const g = phanTichIpv6(clean);
  if (!g) return true; // IPv6 dị dạng: chặn mặc định

  // :: (unspecified) và ::1 / 0:0:0:0:0:0:0:1 (loopback)
  const dau7Bang0 = g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0 && g[6] === 0;
  if (dau7Bang0 && (g[7] === 0 || g[7] === 1)) return true;

  if ((g[0] & 0xfe00) === 0xfc00) return true;   // fc00::/7 unique local
  if ((g[0] & 0xffc0) === 0xfe80) return true;   // fe80::/10 link-local
  if ((g[0] & 0xffc0) === 0xfec0) return true;   // fec0::/10 deprecated site-local
  if ((g[0] & 0xff00) === 0xff00) return true;   // ff00::/8 multicast

  // ::ffff:0:0/96 (IPv4-mapped) và ::/96 (IPv4-compatible)
  const dau5Bang0 = g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0;
  if (dau5Bang0 && (g[5] === 0xffff || g[5] === 0)) {
    const ip = [g[6] >> 8, g[6] & 0xff, g[7] >> 8, g[7] & 0xff].join('.');
    return laIpNoiBo(ip);
  }

  // 64:ff9b::/96 (NAT64 well-known) và 64:ff9b:1::/48 (NAT64 local-use)
  if (g[0] === 0x0064 && g[1] === 0xff9b) {
    if (g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0) return true;
    if (g[2] === 0x0001) return true;
  }

  // 2001:db8::/32 (documentation)
  if (g[0] === 0x2001 && g[1] === 0x0db8) return true;

  return false;
}

/**
 * @returns {{choPhep:boolean, lyDo:string|null, hostname:string|null}}
 * Mặc định là TỪ CHỐI. Mọi nhánh không hiểu được đều rơi về từ chối.
 */
function kiemUrl(url) {
  let u;
  try { u = new URL(String(url)); } catch { return { choPhep: false, lyDo: 'url_khong_doc_duoc', hostname: null }; }

  if (!LUOC_DO_CHO_PHEP.has(u.protocol)) {
    // javascript:, data:, file:, ftp:, intent:… đều rơi vào đây.
    return { choPhep: false, lyDo: 'luoc_do_khong_cho_phep', hostname: u.hostname };
  }

  const host = u.hostname.toLowerCase();
  if (!host) return { choPhep: false, lyDo: 'khong_co_hostname', hostname: null };
  if (METADATA_ENDPOINT.has(host)) return { choPhep: false, lyDo: 'metadata_endpoint', hostname: host };
  if (TEN_NOI_BO.test(host)) return { choPhep: false, lyDo: 'ten_mien_noi_bo', hostname: host };
  if (laIpNoiBo(host)) return { choPhep: false, lyDo: 'ip_noi_bo', hostname: host };
  if (host.includes(':') && laIpv6NoiBo(host)) return { choPhep: false, lyDo: 'ipv6_noi_bo', hostname: host };
  if (host.startsWith('[') && laIpv6NoiBo(host)) return { choPhep: false, lyDo: 'ipv6_noi_bo', hostname: host };
  // Cổng lạ thường là dịch vụ nội bộ; chỉ cho cổng web tiêu chuẩn.
  if (u.port && !['80', '443', ''].includes(u.port)) {
    return { choPhep: false, lyDo: 'cong_khong_chuan', hostname: host };
  }

  return { choPhep: true, lyDo: null, hostname: host };
}

/**
 * Kiểm một chuỗi chuyển hướng. §6.8 đòi resolve lại DNS Ở MỖI HOP — nghĩa là
 * KHÔNG được kiểm hop đầu rồi tin cả chuỗi. Hàm này áp `kiemUrl` cho TỪNG hop.
 */
function kiemChuoiChuyenHuong(danhSachUrl = []) {
  if (danhSachUrl.length > SO_HOP_TOI_DA) {
    return { choPhep: false, lyDo: 'qua_nhieu_hop', hopHong: null, soHop: danhSachUrl.length };
  }
  for (let i = 0; i < danhSachUrl.length; i += 1) {
    const kq = kiemUrl(danhSachUrl[i]);
    if (!kq.choPhep) return { choPhep: false, lyDo: kq.lyDo, hopHong: i, soHop: danhSachUrl.length };
  }
  return { choPhep: true, lyDo: null, hopHong: null, soHop: danhSachUrl.length };
}

module.exports = {
  kiemUrl, kiemChuoiChuyenHuong, laIpNoiBo, laIpv6NoiBo,
  SO_HOP_TOI_DA, LUOC_DO_CHO_PHEP, METADATA_ENDPOINT,
};
