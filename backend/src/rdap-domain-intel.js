'use strict';
/**
 * §6.8 · §4.2 · §4.3 — TRA CỨU TUỔI TÊN MIỀN QUA RDAP & DNS AN TOÀN PHÍA MÁY CHỦ.
 *
 * ══════════ NGUYÊN TẮC BẮT BUỘC ══════════
 *
 * ① §6.8 — TUYỆT ĐỐI KHÔNG TẢI HTML / TRANG ĐÍCH CỦA TÊN MIỀN ĐANG KIỂM.
 *    Module này CHỈ hỏi DNS công khai và máy chủ RDAP chính thức (IANA/registry).
 *    Mọi chuyển hướng chỉ được phép tới hostname RDAP đã xác minh.
 *
 * ② CHỐNG SSRF & DNS REBINDING NGHIÊM NGẶT.
 *    Chặn IP nội bộ, loopback (kể cả `0:0:0:0:0:0:0:1`), link-local, site-local
 *    `fec0::/10`, NAT64 `64:ff9b::/96`, CGNAT, multicast, metadata endpoint, tên
 *    miền `.local`/`.internal`/`.localdomain`, IP literal. Kết nối HTTPS thật ghim
 *    đúng địa chỉ IP công khai đã kiểm tra (`lookup` pinning) để chống TOCTOU.
 *
 * ③ GIỚI HẠN LUỒNG DỮ LIỆU & THỜI GIAN.
 *    Kiểm tra sớm `Content-Length` và cắt luồng đọc ngay khi vượt 512KB trước
 *    khi giải mã chuỗi.
 *
 * ④ §4.3 / §4.2 / §11 — KHÔNG KIỂM ĐƯỢC ≠ AN TOÀN, `anhHuongMuc: false`.
 */

const dns = require('node:dns').promises;
const https = require('node:https');
const { kiemUrl, laIpNoiBo, laIpv6NoiBo, SO_HOP_TOI_DA } = require('./link-shield');
const { docHostname, layRegistrableDomain, phanTichUrl, TEN_MIEN_CHINH_CHU } = require('./analysis/url-analyzer');

const TIMEOUT_MAC_DINH_MS = 4000;
const CACHE_TTL_MAC_DINH_MS = 6 * 60 * 60 * 1000;       // 6 giờ cho kết quả hợp lệ
const CACHE_LOI_TTL_MAC_DINH_MS = 2 * 60 * 1000;        // 2 phút cho lỗi tạm thời
const MAX_CACHE = 500;
const NGAY_MOI_DANG_KY_MAC_DINH = 30;
const MAX_RDAP_BYTES = 512 * 1024;

const RE_DOMAIN_HOP_LE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
const RE_IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;

/**
 * Bản đồ máy chủ RDAP theo TLD (tránh gửi thẳng truy vấn về tên miền lạ).
 * Đối chiếu bảng IANA `data.iana.org/rdap/dns.json` ngày 28/12/2026. Hai chỗ KHÔNG có trong bảng đó:
 * `io` (tổ chức quản lý tên miền tự công bố) và `vn` (VNNIC chưa đăng ký với IANA; thử ngày 28/12/2026 thì máy chủ
 * không trả lời HTTPS). Hỏi `.vn` mà không được thì phải ra `khong_kiem_duoc_rdap`, không phải "không thấy gì" (§4.3).
 */
const RDAP_BY_TLD = Object.freeze({
  com: 'https://rdap.verisign.com/com/v1/domain/',
  net: 'https://rdap.verisign.com/net/v1/domain/',
  org: 'https://rdap.publicinterestregistry.org/rdap/domain/',
  info: 'https://rdap.identitydigital.services/rdap/domain/',
  pro: 'https://rdap.identitydigital.services/rdap/domain/',
  io: 'https://rdap.identitydigital.services/rdap/domain/',
  app: 'https://pubapi.registry.google/rdap/domain/',
  dev: 'https://pubapi.registry.google/rdap/domain/',
  page: 'https://pubapi.registry.google/rdap/domain/',
  top: 'https://rdap.zdnsgtld.com/top/domain/',
  xyz: 'https://rdap.centralnic.com/xyz/domain/',
  online: 'https://rdap.radix.host/rdap/domain/',
  site: 'https://rdap.radix.host/rdap/domain/',
  store: 'https://rdap.radix.host/rdap/domain/',
  tech: 'https://rdap.centralnic.com/tech/domain/',
  space: 'https://rdap.radix.host/rdap/domain/',
  fun: 'https://rdap.radix.host/rdap/domain/',
  website: 'https://rdap.radix.host/rdap/domain/',
  shop: 'https://rdap.gmoregistry.net/rdap/domain/',
  pw: 'https://rdap.radix.host/rdap/domain/',
  club: 'https://rdap.nic.club/domain/',
  click: 'https://rdap.registry.click/rdap/domain/',
  icu: 'https://rdap.centralnic.com/icu/domain/',
  vip: 'https://rdap.nic.vip/domain/',
  cc: 'https://tld-rdap.verisign.com/cc/v1/domain/',
  buzz: 'https://rdap.nic.buzz/domain/',
  sbs: 'https://rdap.centralnic.com/sbs/domain/',
  cfd: 'https://rdap.centralnic.com/cfd/domain/',
  cyou: 'https://rdap.centralnic.com/cyou/domain/',
  loan: 'https://rdap.nic.loan/domain/',
  rest: 'https://rdap.registry.bar/rdap/domain/',
  vn: 'https://rdap.vnnic.vn/domain/',
  uk: 'https://rdap.nominet.uk/uk/domain/',
  au: 'https://rdap.auda.org.au/domain/',
  sg: 'https://rdap.sgnic.sg/rdap/domain/',
  jp: 'https://rdap.jprs.jp/rdap/domain/',
});

const RDAP_FALLBACK_BASE = 'https://rdap.org/domain/';

/** Tập hostname máy chủ RDAP chính thức được phép trong điều hướng (IANA / RIR / Registry). */
const RDAP_VERIFIED_HOSTS = new Set([
  'rdap.org',
  'rdap.iana.org',
  'rdap.verisign.com',
  'rdap.publicinterestregistry.org',
  'rdap.identitydigital.services',
  'pubapi.registry.google',
  'rdap.zdnsgtld.com',
  'rdap.centralnic.com',
  'rdap.gmoregistry.net',
  'rdap.nic.club',
  'rdap.radix.host',
  'rdap.registry.click',
  'rdap.registry.bar',
  'tld-rdap.verisign.com',
  'rdap.nominet.uk',
  'rdap.auda.org.au',
  'rdap.sgnic.sg',
  'rdap.jprs.jp',
  'rdap.arin.net',
  'rdap.ripe.net',
  'rdap.apnic.net',
  'rdap.lacnic.net',
  'rdap.afrinic.net',
  'rdap.afilias.net',
  'rdap.donuts.co',
  'rdap.teleinfo.cn',
  'rdap.vnnic.vn',
]);

const RDAP_VERIFIED_SUFFIXES = Object.freeze([
  '.verisign.com',
  '.publicinterestregistry.org',
  '.identitydigital.services',
  '.registry.google',
  '.centralnic.com',
  '.gmoregistry.net',
  '.nominet.uk',
  '.auda.org.au',
  '.sgnic.sg',
  '.jprs.jp',
  '.iana.org',
  '.arin.net',
  '.ripe.net',
  '.apnic.net',
  '.lacnic.net',
  '.afrinic.net',
  '.afilias.net',
  '.donuts.co',
]);

function laMayChuRdapHopLe(urlStr, extraAllowedHosts = null) {
  let u;
  try { u = new URL(urlStr); } catch { return false; }
  if (u.protocol !== 'https:') return false;
  if (u.port) return false;
  if (u.username || u.password) return false;
  const host = u.hostname.toLowerCase();
  const hopPath = /\/(?:domain|rdap)\//i.test(u.pathname);
  if (!hopPath) return false;
  if (extraAllowedHosts && extraAllowedHosts.has(host)) return true;
  if (RDAP_VERIFIED_HOSTS.has(host)) return true;
  if (RDAP_VERIFIED_SUFFIXES.some((suf) => {
    if (!host.endsWith(suf)) return false;
    const prefix = host.slice(0, host.length - suf.length);
    return /^rdap(?:[-.][a-z0-9-]+)?$/.test(prefix);
  })) return true;
  // Cho phép máy chủ dạng `rdap.nic.<tld>` (chính xác 3 nhãn, ví dụ `rdap.nic.fr`)
  if (/^rdap\.nic\.[a-z]{2,16}$/.test(host)) return true;
  return false;
}

function lamSachChuoiNgan(s, toiDa = 100) {
  return String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, toiDa);
}

/**
 * Tách và kiểm tra an toàn sơ bộ cho tên miền / URL đầu vào (thuần đồng bộ, không mạng).
 */
function kiemTraAnToanTenMien(dauVao) {
  const raw = typeof dauVao === 'string' ? dauVao.trim() : '';
  if (!raw || raw.length > 512) {
    return { hopLe: false, biChanSsrf: false, lyDo: 'ten_mien_khong_hop_le', hostname: null, registrableDomain: null };
  }

  if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
    let u;
    try { u = new URL(raw); } catch {
      return { hopLe: false, biChanSsrf: false, lyDo: 'ten_mien_khong_hop_le', hostname: null, registrableDomain: null };
    }
    if (u.protocol !== 'https:' && u.protocol !== 'http:') {
      return { hopLe: false, biChanSsrf: true, lyDo: 'luoc_do_khong_cho_phep', hostname: null, registrableDomain: null };
    }
    if (u.username || u.password) {
      return { hopLe: false, biChanSsrf: true, lyDo: 'url_chua_thong_tin_xac_thuc', hostname: null, registrableDomain: null };
    }
  }

  const hostname = docHostname(raw);
  if (!hostname) {
    return { hopLe: false, biChanSsrf: false, lyDo: 'ten_mien_khong_hop_le', hostname: null, registrableDomain: null };
  }

  if (RE_IPV4.test(hostname) || hostname.includes(':') || hostname.startsWith('[')) {
    const noiBo = laIpNoiBo(hostname) || laIpv6NoiBo(hostname);
    return {
      hopLe: false,
      biChanSsrf: true,
      lyDo: noiBo ? 'ip_noi_bo' : 'khong_tra_rdap_cho_ip_tran',
      hostname,
      registrableDomain: null,
    };
  }

  const kUrl = kiemUrl(`https://${hostname}/`);
  if (!kUrl.choPhep) {
    return { hopLe: false, biChanSsrf: true, lyDo: kUrl.lyDo || 'ten_mien_bi_chan', hostname, registrableDomain: null };
  }

  if (hostname.endsWith('.arpa') || !RE_DOMAIN_HOP_LE.test(hostname)) {
    return { hopLe: false, biChanSsrf: false, lyDo: 'ten_mien_khong_hop_le', hostname, registrableDomain: null };
  }

  const registrableDomain = layRegistrableDomain(hostname);
  if (!registrableDomain || !RE_DOMAIN_HOP_LE.test(registrableDomain)) {
    return { hopLe: false, biChanSsrf: false, lyDo: 'ten_mien_khong_hop_le', hostname, registrableDomain: null };
  }

  return { hopLe: true, biChanSsrf: false, lyDo: null, hostname, registrableDomain };
}

function chonRdapUrl(registrableDomain) {
  const tld = registrableDomain.split('.').pop()?.toLowerCase() || '';
  const base = RDAP_BY_TLD[tld] || RDAP_FALLBACK_BASE;
  return `${base}${encodeURIComponent(registrableDomain)}`;
}

function trichThongTinRdap(json, now, newlyRegisteredDays) {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;

  const events = Array.isArray(json.events) ? json.events : [];
  const timEvent = (actions) => {
    for (const act of actions) {
      const ev = events.find((e) => String(e?.eventAction || '').toLowerCase() === act && e?.eventDate);
      if (ev) {
        const ms = Date.parse(String(ev.eventDate));
        if (Number.isFinite(ms)) return { iso: new Date(ms).toISOString(), ms };
      }
    }
    return null;
  };

  const reg = timEvent(['registration', 'registered']);
  const changed = timEvent(['last changed', 'last update of rdap database']);
  const exp = timEvent(['expiration', 'registrar expiration']);

  const domainAgeDays = reg ? Math.max(0, Math.floor((now - reg.ms) / 86_400_000)) : null;
  const isNewlyRegistered = typeof domainAgeDays === 'number' ? domainAgeDays <= newlyRegisteredDays : null;

  let registrar = null;
  const entities = Array.isArray(json.entities) ? json.entities : [];
  for (const ent of entities) {
    const roles = Array.isArray(ent?.roles) ? ent.roles.map((r) => String(r).toLowerCase()) : [];
    if (!roles.includes('registrar')) continue;
    const vcard = Array.isArray(ent?.vcardArray?.[1]) ? ent.vcardArray[1] : [];
    const fn = vcard.find((row) => Array.isArray(row) && row[0] === 'fn' && typeof row[3] === 'string');
    if (fn && fn[3]) {
      registrar = lamSachChuoiNgan(fn[3], 100);
      break;
    }
    if (typeof ent?.handle === 'string' && ent.handle.trim()) {
      registrar = lamSachChuoiNgan(ent.handle, 60);
      break;
    }
  }

  const status = Array.isArray(json.status)
    ? json.status.filter((s) => typeof s === 'string').map((s) => lamSachChuoiNgan(s, 40)).slice(0, 8)
    : [];

  return {
    domainAgeDays,
    isNewlyRegistered,
    registrationDate: reg ? reg.iso : null,
    lastChangedDate: changed ? changed.iso : null,
    expirationDate: exp ? exp.iso : null,
    registrar,
    status,
  };
}

function voiTimeout(promise, ms, maLoi = 'het_gio') {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const err = new Error(maLoi);
      err.name = 'AbortError';
      err.ma = maLoi;
      reject(err);
    }, ms);
    timer.unref?.();
    Promise.resolve(promise).then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); },
    );
  });
}

/**
 * Phân giải DNS và trả danh sách IP công khai đã kiểm tra (hoặc lý do chặn SSRF).
 */
async function phanGiaiIpCongKhai(hostname, lookupFn) {
  if (!hostname) return { ok: false, biChanSsrf: false, lyDo: 'khong_co_hostname', ips: [] };
  if (laIpNoiBo(hostname) || laIpv6NoiBo(hostname)) {
    return { ok: false, biChanSsrf: true, lyDo: 'ip_noi_bo', ips: [] };
  }
  try {
    const kq = await lookupFn(hostname, { all: true });
    const ds = Array.isArray(kq) ? kq : [kq];
    if (ds.length === 0) return { ok: false, biChanSsrf: false, lyDo: 'dns_rong', ips: [] };
    const ips = [];
    for (const item of ds) {
      const ip = String(item?.address || '');
      if (!ip || laIpNoiBo(ip) || laIpv6NoiBo(ip)) {
        return { ok: false, biChanSsrf: true, lyDo: 'dns_tro_ve_ip_noi_bo', ips: [] };
      }
      const family = item?.family || (ip.includes(':') ? 6 : 4);
      ips.push({ address: ip, family });
    }
    return { ok: true, biChanSsrf: false, lyDo: null, ips };
  } catch {
    return { ok: false, biChanSsrf: false, lyDo: 'dns_that_bai', ips: [] };
  }
}

/**
 * Đọc luồng HTTP với giới hạn byte cứng TRƯỚC KHI giải mã toàn bộ chuỗi.
 */
async function docStreamGioiHan(res, maxBytes) {
  const clHeader = res?.headers?.get ? res.headers.get('content-length') : res?.headers?.['content-length'];
  if (clHeader !== null && clHeader !== undefined && clHeader !== '') {
    const cl = Number(clHeader);
    if (Number.isFinite(cl) && cl > maxBytes) {
      await res?.body?.cancel?.().catch(() => undefined);
      return { ok: false, lyDo: 'rdap_qua_lon', text: null };
    }
  }

  if (res?.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        total += value.byteLength || value.length || 0;
        if (total > maxBytes) {
          await reader.cancel('MAX_RDAP_BYTES').catch(() => undefined);
          return { ok: false, lyDo: 'rdap_qua_lon', text: null };
        }
        chunks.push(Buffer.from(value));
      }
      return { ok: true, lyDo: null, text: Buffer.concat(chunks, total).toString('utf8') };
    } catch {
      await reader.cancel('READ_ERROR').catch(() => undefined);
      return { ok: false, lyDo: 'rdap_khong_doc_duoc', text: null };
    }
  }

  // Dự phòng cho mock trong unit test chỉ cài `res.text()`
  try {
    const text = await res.text();
    if (typeof text !== 'string' || Buffer.byteLength(text, 'utf8') > maxBytes) {
      return { ok: false, lyDo: 'rdap_qua_lon', text: null };
    }
    return { ok: true, lyDo: null, text };
  } catch {
    return { ok: false, lyDo: 'rdap_khong_doc_duoc', text: null };
  }
}

/**
 * Kết nối HTTPS ghim đúng IP công khai đã kiểm (chống DNS rebinding TOCTOU).
 */
function goiHttpsGhimIp(urlStr, pinnedIp, timeoutMs, maxBytes) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr);
    if (u.protocol !== 'https:' || u.port) {
      reject(new Error('rdap_port_khong_duoc_phep'));
      return;
    }
    const req = https.request({
      protocol: 'https:',
      hostname: u.hostname,
      port: 443,
      path: `${u.pathname}${u.search}`,
      method: 'GET',
      servername: u.hostname,
      timeout: timeoutMs,
      lookup: (_host, opts, cb) => {
        if (typeof opts === 'function') return opts(null, pinnedIp.address, pinnedIp.family);
        if (opts && opts.all) return cb(null, [{ address: pinnedIp.address, family: pinnedIp.family }]);
        return cb(null, pinnedIp.address, pinnedIp.family);
      },
      headers: {
        accept: 'application/rdap+json, application/json',
        'user-agent': 'KhoanDa/1.0 (+rdap-domain-intel)',
      },
    }, (res) => {
      const status = Number(res.statusCode || 0);
      const clRaw = res.headers['content-length'];
      if (clRaw !== undefined) {
        const cl = Number(clRaw);
        if (Number.isFinite(cl) && cl > maxBytes) {
          res.destroy();
          resolve({ status, headers: res.headers, tooLarge: true, text: null });
          return;
        }
      }
      if (status >= 300 && status < 400) {
        res.destroy();
        resolve({ status, headers: res.headers, tooLarge: false, text: null });
        return;
      }
      const chunks = [];
      let total = 0;
      let aborted = false;
      res.on('data', (chunk) => {
        if (aborted) return;
        total += chunk.length;
        if (total > maxBytes) {
          aborted = true;
          res.destroy();
          resolve({ status, headers: res.headers, tooLarge: true, text: null });
          return;
        }
        chunks.push(chunk);
      });
      res.on('end', () => {
        if (aborted) return;
        resolve({ status, headers: res.headers, tooLarge: false, text: Buffer.concat(chunks, total).toString('utf8') });
      });
      res.on('error', reject);
    });
    req.on('timeout', () => {
      const e = new Error('rdap_het_gio');
      e.name = 'AbortError';
      req.destroy(e);
    });
    req.on('error', reject);
    req.end();
  });
}

async function hoiRdapAnToan(urlBanDau, { fetchFn, lookupFn, timeoutMs, allowedRdapHosts }) {
  let hienTai = urlBanDau;
  for (let hop = 0; hop <= SO_HOP_TOI_DA; hop += 1) {
    const kUrl = kiemUrl(hienTai);
    if (!kUrl.choPhep || !hienTai.startsWith('https://')) {
      return { ok: false, biChanSsrf: true, lyDo: kUrl.lyDo || 'rdap_url_khong_hop_le', data: null };
    }
    if (!laMayChuRdapHopLe(hienTai, allowedRdapHosts)) {
      return { ok: false, biChanSsrf: true, lyDo: 'rdap_redirect_khong_duoc_phep', data: null };
    }

    const kDns = await voiTimeout(phanGiaiIpCongKhai(kUrl.hostname, lookupFn), timeoutMs, 'dns_het_gio')
      .catch(() => ({ ok: false, biChanSsrf: false, lyDo: 'dns_het_gio', ips: [] }));
    if (!kDns.ok) {
      return { ok: false, biChanSsrf: kDns.biChanSsrf === true, lyDo: kDns.lyDo, data: null };
    }

    let status = 0;
    let loc = null;
    let ct = '';
    let docKetQua = null;

    if (typeof fetchFn === 'function') {
      let res;
      try {
        res = await fetchFn(hienTai, {
          method: 'GET',
          redirect: 'manual',
          signal: AbortSignal.timeout(timeoutMs),
          pinnedIp: kDns.ips[0],
          headers: {
            accept: 'application/rdap+json, application/json',
            'user-agent': 'KhoanDa/1.0 (+rdap-domain-intel)',
          },
        });
      } catch (e) {
        return { ok: false, biChanSsrf: false, lyDo: e?.name === 'AbortError' ? 'rdap_het_gio' : 'rdap_loi_ket_noi', data: null };
      }
      status = Number(res?.status || 0);
      loc = res?.headers?.get ? res.headers.get('location') : res?.headers?.location;
      ct = String((res?.headers?.get ? res.headers.get('content-type') : res?.headers?.['content-type']) || '').toLowerCase();

      if (status >= 300 && status < 400 && loc) {
        await res?.body?.cancel?.().catch(() => undefined);
        let tiep;
        try { tiep = new URL(loc, hienTai).toString(); } catch {
          return { ok: false, biChanSsrf: false, lyDo: 'rdap_redirect_khong_hop_le', data: null };
        }
        hienTai = tiep;
        continue;
      }
      if (!res?.ok) {
        await res?.body?.cancel?.().catch(() => undefined);
        return { ok: false, biChanSsrf: false, lyDo: `rdap_http_${status}`, data: null };
      }
      if (ct.includes('text/html')) {
        await res?.body?.cancel?.().catch(() => undefined);
        return { ok: false, biChanSsrf: false, lyDo: 'rdap_khong_phai_json', data: null };
      }
      docKetQua = await docStreamGioiHan(res, MAX_RDAP_BYTES);
    } else {
      let rawRes;
      try {
        rawRes = await goiHttpsGhimIp(hienTai, kDns.ips[0], timeoutMs, MAX_RDAP_BYTES);
      } catch (e) {
        return { ok: false, biChanSsrf: false, lyDo: e?.name === 'AbortError' ? 'rdap_het_gio' : 'rdap_loi_ket_noi', data: null };
      }
      status = rawRes.status;
      loc = rawRes.headers?.location || null;
      ct = String(rawRes.headers?.['content-type'] || '').toLowerCase();
      if (status >= 300 && status < 400 && loc) {
        let tiep;
        try { tiep = new URL(loc, hienTai).toString(); } catch {
          return { ok: false, biChanSsrf: false, lyDo: 'rdap_redirect_khong_hop_le', data: null };
        }
        hienTai = tiep;
        continue;
      }
      if (rawRes.tooLarge) {
        return { ok: false, biChanSsrf: false, lyDo: 'rdap_qua_lon', data: null };
      }
      if (status < 200 || status >= 300) {
        return { ok: false, biChanSsrf: false, lyDo: `rdap_http_${status}`, data: null };
      }
      if (ct.includes('text/html')) {
        return { ok: false, biChanSsrf: false, lyDo: 'rdap_khong_phai_json', data: null };
      }
      docKetQua = { ok: true, lyDo: null, text: rawRes.text };
    }

    if (!docKetQua?.ok) {
      return { ok: false, biChanSsrf: false, lyDo: docKetQua?.lyDo || 'rdap_khong_doc_duoc', data: null };
    }

    try {
      return { ok: true, biChanSsrf: false, lyDo: null, data: JSON.parse(docKetQua.text) };
    } catch {
      return { ok: false, biChanSsrf: false, lyDo: 'rdap_json_hong', data: null };
    }
  }
  return { ok: false, biChanSsrf: false, lyDo: 'rdap_qua_nhieu_hop', data: null };
}

/** Ba mã này là câu trả lời thật của DNS ("không có bản ghi"); mọi mã khác nghĩa là chưa hỏi được. */
const DNS_KHONG_CO = new Set(['ENODATA', 'ENOTFOUND', 'NXDOMAIN']);

/** Hỏi MX, SPF, DMARC qua DNS công khai. Không kết nối tới máy chủ nào của tên miền đang kiểm (§6.8). */
async function hoiBanGhiThu(mien, { resolveMxFn, resolveTxtFn, timeoutMs }) {
  const hoi = (hua) => voiTimeout(hua, timeoutMs, 'dns_het_gio').then((v) => ({ ok: true, v: Array.isArray(v) ? v : [] }), (e) => ({ ok: DNS_KHONG_CO.has(e?.code), v: [] }));
  const [mx, txt, dmarc] = await Promise.all([hoi(resolveMxFn(mien)), hoi(resolveTxtFn(mien)), hoi(resolveTxtFn(`_dmarc.${mien}`))]);
  const co = (r, re) => (r.ok ? r.v.some((dong) => re.test([].concat(dong).join(''))) : null);
  return { coMx: mx.ok ? mx.v.some((m) => m && m.exchange) : null, coSpf: co(txt, /^v=spf1(?:\s|$)/i), coDmarc: co(dmarc, /^v=DMARC1\s*(?:;|$)/i) };
}

/** Bối cảnh cho người đọc kết quả: chỉ gắn khi TÊN đang giống ngân hàng/cơ quan. Không đổi mức (`anhHuongMuc: false`). */
function nguCanhGiaDanh(kq) {
  const chinhChu = TEN_MIEN_CHINH_CHU.includes(kq.registrableDomain);
  if (!kq.domain || kq.biChanSsrf || chinhChu || !phanTichUrl(`https://${kq.domain}`).some((t) => t.id === 'WEB_BRAND_DOMAIN_MISMATCH')) return [];
  const ra = [];
  if (typeof kq.domainAgeDays === 'number' && kq.domainAgeDays < NGAY_MOI_DANG_KY_MAC_DINH) ra.push('GIA_DANH_TEN_MIEN_MOI');
  if (kq.banGhiThu && (kq.banGhiThu.coSpf === false || kq.banGhiThu.coDmarc === false)) ra.push('GIA_DANH_THIEU_SPF_DMARC');
  return ra;
}

function taoBoTraCuuRdap({
  fetchFn = null,
  lookupFn = dns.lookup,
  // Thay `lookupFn` (bộ kiểm) mà không thay hai hàm này thì bỏ hẳn bước hỏi thư, để không ra mạng thật.
  resolveMxFn = lookupFn === dns.lookup ? dns.resolveMx.bind(dns) : null,
  resolveTxtFn = lookupFn === dns.lookup ? dns.resolveTxt.bind(dns) : null,
  timeoutMs = TIMEOUT_MAC_DINH_MS,
  cacheTtlMs = CACHE_TTL_MAC_DINH_MS,
  errorCacheTtlMs = CACHE_LOI_TTL_MAC_DINH_MS,
  newlyRegisteredDays = NGAY_MOI_DANG_KY_MAC_DINH,
  nowFn = () => Date.now(),
  allowedRdapHosts = null,
} = {}) {
  const cache = new Map();
  const extraHosts = allowedRdapHosts ? new Set([...allowedRdapHosts].map((h) => String(h).toLowerCase())) : null;

  const ghiCache = (key, value, ttl) => {
    if (!Number.isFinite(ttl) || ttl <= 0) return;
    if (!cache.has(key) && cache.size >= MAX_CACHE) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }
    cache.set(key, { value, hetHanLuc: nowFn() + ttl });
  };

  async function traCuuTenMienRdap(dauVao, tuyChon = {}) {
    const kq = await traGoc(dauVao, tuyChon);
    return { ...kq, banGhiThu: kq.banGhiThu || null, nguCanh: nguCanhGiaDanh(kq) };
  }

  async function traGoc(dauVao, tuyChon) {
    const now = Number.isFinite(tuyChon?.now) ? tuyChon.now : nowFn();
    const kt = kiemTraAnToanTenMien(dauVao);
    if (!kt.hopLe) {
      return {
        domain: kt.hostname,
        registrableDomain: kt.registrableDomain,
        domainAgeDays: null,
        isNewlyRegistered: null,
        registrationDate: null,
        lastChangedDate: null,
        expirationDate: null,
        registrar: null,
        status: [],
        rdapChecked: false,
        dnsChecked: false,
        hasDnsRecord: null,
        biChanSsrf: kt.biChanSsrf,
        lyDoLoi: kt.lyDo,
        chuaKiem: [kt.biChanSsrf ? 'ten_mien_noi_bo_bi_chan' : 'khong_kiem_duoc_rdap'],
        tuCache: false,
        checkedAt: now,
        anhHuongMuc: false,
      };
    }

    const negKey = `neg:${kt.hostname}`;
    const posKey = `pos:${kt.registrableDomain}`;

    if (tuyChon?.boQuaCache !== true && cache.has(negKey)) {
      const cachedNeg = cache.get(negKey);
      if (cachedNeg.hetHanLuc > now) {
        return { ...cachedNeg.value, domain: kt.hostname, tuCache: true };
      }
      cache.delete(negKey);
    }

    // 1. Luôn kiểm tra DNS của đúng `hostname` trước (kể cả khi dùng cache tích cực của parent domain).
    const dnsHost = await voiTimeout(phanGiaiIpCongKhai(kt.hostname, lookupFn), timeoutMs, 'dns_het_gio')
      .catch(() => ({ ok: false, biChanSsrf: false, lyDo: 'dns_het_gio', ips: [] }));
    if (!dnsHost.ok && dnsHost.biChanSsrf) {
      const blocked = {
        domain: kt.hostname,
        registrableDomain: kt.registrableDomain,
        domainAgeDays: null,
        isNewlyRegistered: null,
        registrationDate: null,
        lastChangedDate: null,
        expirationDate: null,
        registrar: null,
        status: [],
        rdapChecked: false,
        dnsChecked: true,
        hasDnsRecord: null,
        biChanSsrf: true,
        lyDoLoi: dnsHost.lyDo,
        chuaKiem: ['ten_mien_noi_bo_bi_chan'],
        tuCache: false,
        checkedAt: now,
        anhHuongMuc: false,
      };
      ghiCache(negKey, blocked, errorCacheTtlMs);
      return blocked;
    }

    if (tuyChon?.boQuaCache !== true && cache.has(posKey)) {
      const cachedPos = cache.get(posKey);
      if (cachedPos.hetHanLuc > now) {
        return { ...cachedPos.value, domain: kt.hostname, tuCache: true };
      }
      cache.delete(posKey);
    }

    let dnsChecked = dnsHost.ok;
    let hasDnsRecord = dnsHost.ok ? true : null;
    if (!dnsHost.ok && dnsHost.lyDo === 'dns_that_bai') {
      dnsChecked = true;
      hasDnsRecord = false;
    }

    if (kt.hostname !== kt.registrableDomain) {
      const dnsReg = await voiTimeout(phanGiaiIpCongKhai(kt.registrableDomain, lookupFn), timeoutMs, 'dns_het_gio')
        .catch(() => ({ ok: false, biChanSsrf: false, lyDo: 'dns_het_gio', ips: [] }));
      if (!dnsReg.ok && dnsReg.biChanSsrf) {
        const blocked = {
          domain: kt.hostname,
          registrableDomain: kt.registrableDomain,
          domainAgeDays: null,
          isNewlyRegistered: null,
          registrationDate: null,
          lastChangedDate: null,
          expirationDate: null,
          registrar: null,
          status: [],
          rdapChecked: false,
          dnsChecked: true,
          hasDnsRecord: null,
          biChanSsrf: true,
          lyDoLoi: dnsReg.lyDo,
          chuaKiem: ['ten_mien_noi_bo_bi_chan'],
          tuCache: false,
          checkedAt: now,
          anhHuongMuc: false,
        };
        ghiCache(negKey, blocked, errorCacheTtlMs);
        return blocked;
      }
    }

    // 2. Truy vấn RDAP chính thức (KHÔNG fetch trang đích).
    const chuaKiem = [];
    if (!dnsChecked) chuaKiem.push('khong_phan_giai_duoc_dns');

    const rdapUrl = chonRdapUrl(kt.registrableDomain);
    const [rdapRes, banGhiThu] = await Promise.all([
      hoiRdapAnToan(rdapUrl, { fetchFn, lookupFn, timeoutMs, allowedRdapHosts: extraHosts }),
      resolveMxFn && resolveTxtFn ? hoiBanGhiThu(kt.registrableDomain, { resolveMxFn, resolveTxtFn, timeoutMs }) : null,
    ]);
    if (banGhiThu && Object.values(banGhiThu).includes(null)) chuaKiem.push('khong_kiem_duoc_ban_ghi_thu');

    if (!rdapRes.ok) {
      chuaKiem.push(rdapRes.biChanSsrf ? 'ten_mien_noi_bo_bi_chan' : 'khong_kiem_duoc_rdap');
      const kqLoi = {
        domain: kt.hostname,
        registrableDomain: kt.registrableDomain,
        domainAgeDays: null,
        isNewlyRegistered: null,
        registrationDate: null,
        lastChangedDate: null,
        expirationDate: null,
        registrar: null,
        status: [],
        rdapChecked: false,
        dnsChecked,
        hasDnsRecord,
        biChanSsrf: rdapRes.biChanSsrf === true,
        lyDoLoi: rdapRes.lyDo,
        banGhiThu,
        chuaKiem: [...new Set(chuaKiem)],
        tuCache: false,
        checkedAt: now,
        anhHuongMuc: false,
      };
      ghiCache(negKey, kqLoi, errorCacheTtlMs);
      return kqLoi;
    }

    const thongTin = trichThongTinRdap(rdapRes.data, now, newlyRegisteredDays);
    if (!thongTin) {
      chuaKiem.push('khong_kiem_duoc_rdap');
      const kqRac = {
        domain: kt.hostname,
        registrableDomain: kt.registrableDomain,
        domainAgeDays: null,
        isNewlyRegistered: null,
        registrationDate: null,
        lastChangedDate: null,
        expirationDate: null,
        registrar: null,
        status: [],
        rdapChecked: false,
        dnsChecked,
        hasDnsRecord,
        biChanSsrf: false,
        lyDoLoi: 'rdap_du_lieu_khong_hop_le',
        banGhiThu,
        chuaKiem: [...new Set(chuaKiem)],
        tuCache: false,
        checkedAt: now,
        anhHuongMuc: false,
      };
      ghiCache(negKey, kqRac, errorCacheTtlMs);
      return kqRac;
    }

    if (thongTin.domainAgeDays === null) {
      chuaKiem.push('khong_co_ngay_dang_ky_ten_mien');
    }

    const kq = {
      domain: kt.hostname,
      registrableDomain: kt.registrableDomain,
      domainAgeDays: thongTin.domainAgeDays,
      isNewlyRegistered: thongTin.isNewlyRegistered,
      registrationDate: thongTin.registrationDate,
      lastChangedDate: thongTin.lastChangedDate,
      expirationDate: thongTin.expirationDate,
      registrar: thongTin.registrar,
      status: thongTin.status,
      rdapChecked: true,
      dnsChecked,
      hasDnsRecord,
      biChanSsrf: false,
      lyDoLoi: null,
      banGhiThu,
      chuaKiem: [...new Set(chuaKiem)],
      tuCache: false,
      checkedAt: now,
      anhHuongMuc: false,
    };

    ghiCache(posKey, kq, kq.chuaKiem.length ? Math.min(cacheTtlMs, errorCacheTtlMs) : cacheTtlMs);
    return kq;
  }

  return {
    traCuuTenMienRdap,
    xoaCacheRdap: () => cache.clear(),
    kichThuocCache: () => cache.size,
  };
}

const macDinh = taoBoTraCuuRdap();

module.exports = {
  ...macDinh,
  taoBoTraCuuRdap,
  kiemTraAnToanTenMien,
  trichThongTinRdap,
  chonRdapUrl,
  laMayChuRdapHopLe,
  goiHttpsGhimIp,
  RDAP_BY_TLD,
  RDAP_FALLBACK_BASE,
  RDAP_VERIFIED_HOSTS,
  MAX_RDAP_BYTES,
  TIMEOUT_MAC_DINH_MS,
  NGAY_MOI_DANG_KY_MAC_DINH,
};
