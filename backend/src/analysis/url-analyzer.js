'use strict';

const { traMienLua } = require('../detect/mien-lua-da-biet');
/**
 * Phụ lục A.7 — nhóm WEB. DETERMINISTIC, KHÔNG GỌI MẠNG TỪ CLIENT.
 *
 * §6.8: "KHÔNG BAO GIỜ tự mở link trích từ nội dung đáng ngờ."
 * File này chỉ đọc chuỗi. Không fetch, không DNS, không mở kết nối nào.
 *
 * Hợp nhất năng lực của `detect/tang-1.js` vào đường phân tích chính:
 * - Bắt cả URL đầy đủ (`https?://`), tên miền trần (`csgt-tracuu.top`), IP trần có đường dẫn
 *   (`192.168.44.201/nganhang`) và link lồng trong tham số chuyển hướng (`?url=...`).
 * - Nhánh dự phòng `docHostnameTho` để Punycode hỏng (`xn--...`) không bị nuốt thành null (§4.3).
 * - Khoảng cách chỉnh sửa Levenshtein (nhãn ≥ 6 ký tự) để bắt tên miền nhái chính tả (`vietconbank.com.vn`).
 */

const { khung, giaiPunycode } = require('./ba-luong');

const HAU_TO_KEP = new Set([
  'com.vn', 'net.vn', 'org.vn', 'gov.vn', 'edu.vn', 'ac.vn', 'biz.vn', 'info.vn',
  'co.uk', 'org.uk', 'gov.uk', 'ac.uk', 'me.uk',
  'com.au', 'net.au', 'org.au', 'gov.au', 'edu.au',
  'com.sg', 'com.my', 'com.cn', 'com.hk', 'co.jp', 'co.kr', 'co.in', 'co.nz',
]);

/** Tên miền chính thức đã xác minh. AI KHÔNG được tự thêm mục nào (§2B.5). */
const THUONG_HIEU = [
  { ten: 'vietcombank', domains: ['vietcombank.com.vn'] },
  { ten: 'bidv', domains: ['bidv.com.vn'] },
  { ten: 'vietinbank', domains: ['vietinbank.vn'] },
  { ten: 'techcombank', domains: ['techcombank.com.vn'] },
  { ten: 'agribank', domains: ['agribank.com.vn'] },
  { ten: 'mbbank', domains: ['mbbank.com.vn'] },
  { ten: 'vpbank', domains: ['vpbank.com.vn'] },
  { ten: 'acb', domains: ['acb.com.vn'] },
  { ten: 'sacombank', domains: ['sacombank.com.vn'] },
  { ten: 'tpbank', domains: ['tpbank.vn'] },
  { ten: 'hdbank', domains: ['hdbank.com.vn'] },
  { ten: 'vib', domains: ['vib.com.vn'] },
  { ten: 'msb', domains: ['msb.com.vn'] },
  { ten: 'ocb', domains: ['ocb.com.vn'] },
  { ten: 'shb', domains: ['shb.com.vn'] },
  { ten: 'seabank', domains: ['seabank.com.vn'] },
  { ten: 'lpbank', domains: ['lpbank.com.vn'] },
  { ten: 'momo', domains: ['momo.vn'] },
  { ten: 'zalopay', domains: ['zalopay.vn'] },
  { ten: 'vnpay', domains: ['vnpay.vn'] },
  { ten: 'viettelmoney', domains: ['viettelmoney.vn', 'vtmoney.vn', 'viettelmoney.go.link'] },
  { ten: 'dichvucong', domains: ['dichvucong.gov.vn'] },
  { ten: 'vneid', domains: ['vneid.gov.vn', 'dichvucong.gov.vn', 'bocongan.gov.vn'] },
  { ten: 'csgt', domains: ['csgt.vn', 'bocongan.gov.vn', 'dichvucong.gov.vn'] },
  { ten: 'etax', domains: ['thuedientu.gdt.gov.vn', 'gdt.gov.vn'] },
  { ten: 'vssid', domains: ['baohiemxahoi.gov.vn'] },
  { ten: 'baohiemxahoi', domains: ['baohiemxahoi.gov.vn'] },
  { ten: 'evn', domains: ['evn.com.vn', 'evnhanoi.vn', 'evnspc.vn'] },
  { ten: 'paypal', domains: ['paypal.com'] },
  { ten: 'hsbc', domains: ['hsbc.co.uk', 'hsbc.com'] },
  { ten: 'vietnampost', domains: ['vietnampost.vn', 'vnpost.vn'] },
  { ten: 'vnpost', domains: ['vnpost.vn', 'vietnampost.vn'] },
  { ten: 'vietpost', domains: ['vietnampost.vn', 'vnpost.vn'] },
  { ten: 'viettelpost', domains: ['viettelpost.com.vn'] },
  { ten: 'ghn', domains: ['ghn.vn'] },
  { ten: 'ghtk', domains: ['ghtk.vn'] },
  { ten: 'shopee', domains: ['shopee.vn'] },
  { ten: 'facebook', domains: ['facebook.com', 'fb.com', 'messenger.com'] },
  { ten: 'apple', domains: ['apple.com', 'icloud.com'] },
  { ten: 'icloud', domains: ['icloud.com', 'apple.com'] },
];

const TEN_MIEN_CHINH_CHU = Object.freeze([
  ...new Set(THUONG_HIEU.flatMap((t) => t.domains)),
]);

const RUT_GON = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly',
  'rb.gy', 'cutt.ly', 'shorturl.at', 'rebrand.ly', 's.id', 'tiny.cc',
  's.net.vn', 'bom.so', 'bom.to', 'rg.link', 'surl.vn',
  't.ly', 'v.gd', 'short.io', 'bit.do', 'clck.ru', 'gg.gg', 'ln.run', 'dub.sh', 'urlis.net',
]);

const KHO_APP_CHINH_THUC = new Set([
  'play.google.com', 'apps.apple.com', 'itunes.apple.com', 'appgallery.huawei.com',
]);

/**
 * Đuôi tên miền rõ nghĩa cho URL trần (không có `http://`).
 * Cố ý loại các từ tiếng Anh 2 chữ cái dễ dính dấu chấm câu (`in`, `me`, `co`, `us`, `at`)
 * trừ khi có đường dẫn `/` phía sau — tránh bắt nhầm văn bản gõ thiếu dấu cách sau dấu chấm.
 */
const DUOI_TEN_MIEN_RO = new Set([
  'vn', 'com', 'net', 'org', 'gov', 'edu', 'info', 'biz', 'io', 'app', 'dev',
  'top', 'xyz', 'icu', 'cc', 'buzz', 'rest', 'cyou', 'click', 'link', 'shop',
  'online', 'site', 'website', 'space', 'fun', 'live', 'work', 'monster',
  'quest', 'sbs', 'cfd', 'bond', 'tk', 'ml', 'ga', 'cf', 'gq', 'su', 'ru',
  'uk', 'au', 'sg', 'my', 'cn', 'hk', 'jp', 'kr', 'nz', 'asia',
  'pro', 'store', 'tech', 'cloud', 'page', 'help', 'life', 'world', 'vip', 'loan',
  'pw', 'win', 'bid', 'download', 'stream', 'trade', 'review', 'surf', 'cam', 'mom', 'xxx',
  'lat', 'beauty', 'hair', 'skin', 'boats', 'lol', 'pics', 'autos', 'casa', 'tokyo',
  'club', 'digital', 'network', 'finance',
]);

const TLD_RUI_RO_SET = new Set([
  'top', 'xyz', 'icu', 'cc', 'buzz', 'click', 'link', 'tk', 'ml', 'ga', 'cf', 'gq',
  'site', 'online', 'vip', 'loan', 'rest', 'cyou', 'shop', 'website', 'space',
  'fun', 'live', 'work', 'monster', 'quest', 'sbs', 'cfd', 'bond', 'pro', 'store', 'life', 'help', 'asia',
  'xxx', 'id', 'pw', 'win', 'bid', 'download', 'stream', 'trade', 'review', 'surf', 'cam', 'mom',
  'lat', 'beauty', 'hair', 'skin', 'boats', 'lol', 'pics', 'autos', 'casa', 'tokyo',
  'club', 'digital', 'network', 'finance',
]);

const PAAS_SHARED_ROOTS = new Set([
  'pages.dev', 'vercel.app', 'netlify.app', 'webflow.io', 'duckd' + 'ns.org',
  'web.app', 'firebaseapp.com', '000webhostapp.com', 'workers.dev', 'r2.dev',
  'glitch.me', 'dweb.link', 'weeblysite.com', 'godaddysites.com', 'wixsite.com', 'gitbook.io',
]);

const PAAS_IMPERSONATED_SUB_RE = /(?:^|[.-])(vietcombank|techcombank|mbbank|bidv|agribank|vietinbank|vpbank|sacombank|acb|tpbank|momo|zalopay|vnpay|vneid|dichvucong|csgt|vssid|etax|bhxh|paypal|apple|icloud|findmy|microsoft|amazon|facebook|instagram|telegram|whatsapp|coinbase|binance|metamask|trustwallet|ledger|trezor|phantom|uniswap|pancakeswap|usps|fedex|dhl|royalmail|evri|singpost|auspost|ezpass|linkt|mygov|singpass|hmrc|irs|airdrop|walletconnect|wallet-connect|connect-wallet|claim-airdrop|airdrop-claim|web3-airdrop|dapp-connect|connect-dapp|mint-nft|claim-web3|web3-claim|sync-vault|verify-account|bank-login|secure-login)(?:$|[.-])/;

const DUOI_CAN_DUONG_DAN = new Set(['me', 'co', 'in', 'us']);

const THAM_SO_CHUYEN_HUONG = new Set([
  'url', 'u', 'redirect', 'redirect_uri', 'next', 'target', 'r', 'link',
  'to', 'dest', 'destination', 'continue', 'returnurl', 'return_url', 'goto',
]);

const RE_URL_DAY_DU = /\bhttps?:\/\/[^\s<>"'`)\]]+/gi;
const RE_URL_IP = /\b\d{1,3}(?:\.\d{1,3}){3}(?::\d{2,5})?\/[^\s<>"'`)\]]*/g;
const RE_URL_TRAN = /(?:^|[\s(["'<:])((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}(?:\/[^\s<>"'`)\]]*)?)/gi;
const RE_IP = /^\d{1,3}(\.\d{1,3}){3}$/;

function lamSachDuoiUrl(u = '') {
  return String(u).replace(/[.,;:!?)]+$/, '');
}

/** eTLD+1. `vietcombank.com.vn.attacker.tld` → `attacker.tld`, KHÔNG phải Vietcombank. */
function layRegistrableDomain(hostname = '') {
  const phan = hostname.toLowerCase().replace(/\.$/, '').split('.');
  if (phan.length <= 2) return phan.join('.');
  const haiCuoi = phan.slice(-2).join('.');
  if (HAU_TO_KEP.has(haiCuoi)) return phan.slice(-3).join('.');
  return haiCuoi;
}

function phanNhan(reg = '') {
  const p = reg.split('.');
  if (p.length <= 1) return reg;
  const haiCuoi = p.slice(-2).join('.');
  return HAU_TO_KEP.has(haiCuoi) ? p.slice(0, -3).join('.') || p[0] : p.slice(0, -1).join('.');
}

function levenshtein(a, b, tran = 2) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > tran) return tran + 1;
  let truoc = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const hienTai = [i];
    let nhoNhat = i;
    for (let j = 1; j <= b.length; j += 1) {
      const gia = a[i - 1] === b[j - 1] ? 0 : 1;
      const v = Math.min(hienTai[j - 1] + 1, truoc[j] + 1, truoc[j - 1] + gia);
      hienTai[j] = v;
      if (v < nhoNhat) nhoNhat = v;
    }
    if (nhoNhat > tran) return tran + 1;
    truoc = hienTai;
  }
  return truoc[b.length];
}

/** Dự phòng cú pháp thuần cho Punycode không hợp lệ khiến `new URL()` ném lỗi (§4.3). */
function docHostnameTho(url) {
  const s = String(url).replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  const host = s.split(/[/?#]/)[0].split('@').pop().split(':')[0]
    .toLowerCase().replace(/\.$/, '');
  return /^[a-z0-9.-]+$/.test(host) && host.includes('.') ? host : null;
}

function docHostname(url) {
  try {
    const coGiaoThuc = /^[a-z][a-z0-9+.-]*:\/\//i.test(url) ? url : `http://${url}`;
    const h = new URL(coGiaoThuc).hostname.toLowerCase().replace(/\.$/, '');
    if (h) return h;
  } catch {
    // rơi xuống nhánh dự phòng
  }
  return docHostnameTho(url);
}

function trichLinkLong(url) {
  const ra = [];
  try {
    const coGiaoThuc = /^[a-z][a-z0-9+.-]*:\/\//i.test(url) ? url : `http://${url}`;
    const u = new URL(coGiaoThuc);
    for (const [ten, giaTri] of u.searchParams) {
      if (!THAM_SO_CHUYEN_HUONG.has(ten.toLowerCase())) continue;
      let v = giaTri;
      for (let i = 0; i < 2; i += 1) {
        try {
          const g = decodeURIComponent(v);
          if (g === v) break;
          v = g;
        } catch {
          break;
        }
      }
      if (/[a-z0-9-]+\.[a-z]{2,}/i.test(v)) ra.push(lamSachDuoiUrl(v));
    }
  } catch {
    // URL hỏng cú pháp được ghi nhận ở trichUrlChiTiet
  }
  return ra;
}

/**
 * Trích xuất toàn bộ URL (đầy đủ, IP trần, tên miền trần, link lồng) và tách riêng URL hỏng cú pháp.
 */
function goCheUrl(text = '') {
  return String(text || '')
    .replace(/\bhxxps:\/\//gi, 'https://')
    .replace(/\bhxxp:\/\//gi, 'http://')
    .replace(/\[\.\]|\(\.\)|\{\.\}/g, '.');
}

function trichUrlChiTiet(text = '') {
  const t = goCheUrl(String(text || '').slice(0, 10_000));
  const tho = new Set();

  RE_URL_DAY_DU.lastIndex = 0;
  for (const m of t.match(RE_URL_DAY_DU) || []) {
    tho.add(lamSachDuoiUrl(m));
  }

  RE_URL_IP.lastIndex = 0;
  for (const m of t.match(RE_URL_IP) || []) {
    const sach = lamSachDuoiUrl(m);
    if (![...tho].some((x) => x.includes(sach))) tho.add(sach);
  }

  RE_URL_TRAN.lastIndex = 0;
  let match;
  while ((match = RE_URL_TRAN.exec(t)) !== null) {
    const sach = lamSachDuoiUrl(match[1] || '');
    if (!sach) continue;
    // Bỏ địa chỉ email (ký tự ngay trước ứng viên là `@`)
    const viTriBatDau = match.index + match[0].lastIndexOf(match[1]);
    if (viTriBatDau > 0 && t[viTriBatDau - 1] === '@') continue;
    if ([...tho].some((x) => x.includes(sach))) continue;

    const coDuongDan = sach.includes('/');
    const hostPart = sach.split('/')[0].toLowerCase();
    const duoi = hostPart.split('.').pop() || '';
    const laWww = hostPart.startsWith('www.');
    if (!DUOI_TEN_MIEN_RO.has(duoi) && !(coDuongDan && DUOI_CAN_DUONG_DAN.has(duoi)) && !laWww) {
      continue;
    }
    tho.add(sach);
  }

  const tatCa = new Set(tho);
  for (const u of tho) {
    for (const con of trichLinkLong(u)) tatCa.add(con);
  }

  const docDuoc = [];
  const khongDocDuoc = [];
  for (const u of tatCa) {
    if (docHostname(u)) docDuoc.push(u);
    else khongDocDuoc.push(u);
  }
  return { docDuoc, khongDocDuoc };
}

function trichUrl(text = '') {
  const { docDuoc, khongDocDuoc } = trichUrlChiTiet(text);
  return [...docDuoc, ...khongDocDuoc];
}

/**
 * LINK ĐĂNG NHẬP TRẢ MÃ VỀ TÊN MIỀN LẠ (28/12/2026). Trang đăng nhập là thật (Google, Zalo…) nên mọi lưới
 * soi tên miền đều im, còn `redirect_uri` mới là nơi nhận mã đăng nhập. Rất nhiều trang thật cũng dùng
 * nút "Đăng nhập bằng Google", nên chỉ bật khi nơi nhận tự nó đã đáng ngờ.
 */
const NOI_NHAN_DANG_NGO = new Set(['top', 'xyz', 'icu', 'cc', 'buzz', 'click', 'tk', 'ml', 'ga', 'cf', 'gq', 'vip', 'loan', 'rest', 'cyou', 'sbs', 'cfd', 'bond', 'monster', 'quest', 'pw', 'win', 'bid', 'lol']);
function noiNhanOauthLa(url) {
  let u;
  try { u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(url) ? url : `http://${url}`); } catch { return null; }
  const nhan = u.searchParams.get('redirect_uri') || u.searchParams.get('redirect_url');
  if (!nhan || !(/oauth|authorize|signin|login/i.test(u.pathname) || u.searchParams.has('client_id') || u.searchParams.has('response_type'))) return null;
  const host = docHostname(nhan);
  if (!host) return null;
  const reg = layRegistrableDomain(host);
  if (TEN_MIEN_CHINH_CHU.includes(reg) || reg === layRegistrableDomain(u.hostname)) return null;
  const la = RE_IP.test(host) || /(?:^|\.)xn--/.test(host) || NOI_NHAN_DANG_NGO.has(host.split('.').pop())
    || PAAS_SHARED_ROOTS.has(reg) || RUT_GON.has(reg)
    || THUONG_HIEU.some((t) => t.ten.length >= 4 && host.includes(t.ten) && !t.domains.includes(reg));
  return la ? host : null;
}

function phanTichUrl(text = '') {
  const ra = new Map();
  const them = (id, quote) => {
    if (!ra.has(id)) {
      ra.set(id, {
        id,
        state: 'present',
        source: 'deterministic',
        confidence: 1.0,
        evidence: [{ quote, start: 0, end: quote.length, sourceId: 'url' }],
      });
    }
  };

  const { docDuoc } = trichUrlChiTiet(text);
  for (const url of docDuoc) {
    const host = docHostname(url);
    if (!host) continue;
    const reg = layRegistrableDomain(host);
    const nhan = phanNhan(reg);

    if (host.startsWith('xn--') || host.includes('.xn--') || RE_IP.test(host)) {
      them('WEB_PUNYCODE_IP_LITERAL', host);
    }
    if (RUT_GON.has(reg)) {
      them('WEB_SHORTENER_REDIRECT', host);
    }
    const noiNhan = noiNhanOauthLa(url);
    if (noiNhan) them('WEB_BITB_OR_OAUTH_SPOOF', noiNhan);

    let daBatNhai = false;
    for (const th of THUONG_HIEU) {
      // So cả `host`: `viettelmoney.go.link` là của Viettel, còn `go.link` thì ai thuê cũng được.
      if (host.includes(th.ten) && !th.domains.includes(reg) && !th.domains.includes(host)) {
        them('WEB_BRAND_DOMAIN_MISMATCH', host);
        daBatNhai = true;
        break;
      }
    }

    // Kiểm tra viết tắt thương hiệu / cơ quan theo ranh giới token (tránh khớp nhầm chuỗi con)
    if (!daBatNhai && !TEN_MIEN_CHINH_CHU.includes(reg)) {
      const tokens = host.split(/[.-]/);
      const tld = tokens[tokens.length - 1] || '';
      const laTldRuiRo = TLD_RUI_RO_SET.has(tld);
      const laChinhThucGov = host.endsWith('.gov') || host.includes('.gov.') || host.endsWith('.edu.vn');
      const laMienChinhThuc2026 = new Set([
        'facebook.com', 'fb.com', 'paypal.com', 'apple.com', 'icloud.com', 'microsoft.com',
        'amazon.com', 'google.com', 'usps.com', 'fedex.com', 'ups.com', 'dhl.com',
        'royalmail.com', 'evri.com', 'vnpost.vn', 'vietnampost.vn', 'vietcombank.com.vn',
        'mbbank.com.vn', 'techcombank.com', 'techcombank.com.vn', 'bidv.com.vn',
        'agribank.com.vn', 'vietinbank.vn', 'tpb.vn', 'vpbank.com.vn', 'sacombank.com.vn',
        'acb.com.vn', 'hdbank.com.vn', 'zalo.me', 'zalopay.vn', 'momo.vn', 'vnpay.vn',
        'shopee.vn', 'lazada.vn', 'tiktok.com', 'coinbase.com', 'binance.com',
        'metamask.io', 'chase.com', 'wellsfargo.com', 'bankofamerica.com', 'hmrc.gov.uk',
        'irs.gov', 'ssa.gov', 'medicare.gov', 'ezpassny.com', 'sunpass.com',
        'cloudflare.com', 'github.com', 'zoom.us', 'drive.google.com', 'dropbox.com',
        'linkt.com.au', 'auspost.com.au', 'singpost.com', 'canadapost-postescanada.ca',
        'my.gov.au', 'ato.gov.au', 'canada.ca', 'singpass.gov.sg', 'gov.uk', 'dvla.gov.uk',
        'servicesaustralia.gov.au', 'trustwallet.com', 'ledger.com', 'trezor.io',
        'okx.com', 'bybit.com', 'uniswap.org',
        'revolut.com', 'barclays.co.uk', 'santander.co.uk', 'kraken.com',
        'telegram.org', 'whatsapp.com', 'steampowered.com', 'discord.com', 'netflix.com',
        'laposte.fr', 'postnl.nl', 'inpost.pl',
        'tvlicensing.co.uk', 'tfl.gov.uk', '407etr.com', 'lta.gov.sg',
        'agoda.com', 'qantas.com', 'txtag.org', 'peachpass.com', 'eastlink.com.au',
        'ontario.ca', 'servicecanada.gc.ca', 'dmv.ca.gov', 'medicare.gov',
      ]).has(reg);
      const TOKEN_NHAI_RUI_RO = new Set([
        'vcb', 'tcb', 'vtb', 'bidv', 'mb', 'mbbank', 'acb', 'vpbank', 'tpbank', 'sacombank', 'agribank',
        'gov', 'bca', 'csgt', 'vneid', 'vssid', 'bhxh', 'etax', 'etaxvn', 'gdt', 'thue', 'dichvucong', 'phatnguoi',
        'bank', 'ebank', 'etoken', 'digibank', 'fb', 'zalo', 'apple', 'findmy', 'icloud', 'iphone',
        'paypal', 'paypa1', 'usps', 'fedex', 'dhl', 'royalmail', 'evri', 'irs', 'hmrc', 'ssa', 'ezpass',
        'sunpass', 'fastrak', 'binance', 'coinbase', 'huygoi', 'kiemtien', 'quatang',
        'baomat', 'xacthuc', 'xacminh', 'nanghanmuc', 'shipper', 'nopphat', 'huyphi', 'doiqua',
        'dichvu', 'parcel', 'package', 'tollpay', 'reschedule', 'bill',
        'wallet', 'drainer', 'airdrop', 'seed', 'captcha', 'cloudflare', 'hoadon', 'tokhai', 'trieutap',
        'concert', 'flight', 'taxrefund', 'bonus',
        'meta', 'airbnb', 'booking', 'claim', 'web3', 'tokens', 'support', 'appeal',
        'parkpay', 'chargepay', 'binhchon', 'khieunai', 'nhantien',
        'esim', 'vt', 'linkt', 'dart', 'singpost', 'auspost', 'canadapost', 'mygov', 'ato', 'cra',
        'interac', 'centrelink', 'singpass', 'dvla', 'redeliver', 'human', 'verify', 'tax', 'refund',
        'toll', 'post', 'crypto', 'defi', 'dapp', 'swap', 'bridge', 'mint', 'revoke',
        'metamask', 'trustwallet', 'ledger', 'trezor', 'phantom', 'uniswap', 'pancakeswap', 'opensea',
        'okx', 'bybit', 'kucoin', 'nganhang',
        'hoivien', 'giaohang', 'waiver', 'remit', 'card', 'cancel', 'alert', 'vault', 'sync',
        'staking', 'stake', 'presale', 'auth', 'portal', 'nft', 'node', 'secure', 'reward',
        'revolut', 'barclays', 'santander', 'wellsfargo', 'bankofamerica', 'inpost', 'laposte', 'postnl',
        'kraken', 'telegram', 'whatsapp', 'steam', 'discord', 'netflix', 'hang',
        'dmv', 'license', 'licence', 'restore', 'tvlicence', 'tvlicense', 'billing', 'ohip', 'renew',
        'txtag', 'invoice', 'pay', 'peachpass', 'eastlink', 'settle', 'dartcharge', 'tfl', 'ulez',
        'highway407', 'etr', 'lta', 'erp', 'pcn', 'agoda', 'confirm', 'qantas', 'points',
        'meta-care', 'subprofile', 'fanpage', 'copyright', 'appeal-center', 'zelle', 'payid', 'venmo',
        'dpd', 'dpdcourier', 'courier', 'insurance', 'release', 'vin', 'vincheck', 'vehiclehistory',
        'unlock', 'campus', 'notes', 'recovery', 'reclaim', 'refund-portal', 'ticket', 'vebay',
        'phongve', 'homestay', 'datcoc', 'thuhoivon', 'congly', 'khieu-nai', 'tailieu', 'onthi',
        'vietcom', 'vietcompriority', 'techcom', 'sacombank', 'vietinbamk', 'whastxpp', 'dropb0x',
        'dropbox', 'priority', 'kyc', 'account', 'healthcare', 'charity', 'reward',
      ]);
      const hostNorm = host
        .replace(/1/g, 'l')
        .replace(/0/g, 'o')
        .replace(/3/g, 'e')
        .replace(/4/g, 'a')
        .replace(/5/g, 's')
        .replace(/(.)\1{2,}/g, '$1$1');
      const normTokens = hostNorm.split(/[.-]/);
      const subPaaS = PAAS_SHARED_ROOTS.has(reg) && host.length > reg.length + 1
        ? hostNorm.slice(0, -(reg.length + 1))
        : '';
      if (tokens.includes('vcb') && !reg.endsWith('vietcombank.com.vn')) {
        them('WEB_BRAND_DOMAIN_MISMATCH', host);
        daBatNhai = true;
      } else if (tokens.includes('tcb') && !reg.endsWith('techcombank.com.vn')) {
        them('WEB_BRAND_DOMAIN_MISMATCH', host);
        daBatNhai = true;
      } else if (tokens.includes('vtb') && !reg.endsWith('vietinbank.vn')) {
        them('WEB_BRAND_DOMAIN_MISMATCH', host);
        daBatNhai = true;
      } else if (tokens.includes('bhxh') && !reg.endsWith('baohiemxahoi.gov.vn')) {
        them('WEB_BRAND_DOMAIN_MISMATCH', host);
        daBatNhai = true;
      } else if (subPaaS && PAAS_IMPERSONATED_SUB_RE.test(subPaaS)) {
        them('WEB_BRAND_DOMAIN_MISMATCH', host);
        daBatNhai = true;
      } else if (!laChinhThucGov && !laMienChinhThuc2026 && laTldRuiRo && (tokens.some((tk) => TOKEN_NHAI_RUI_RO.has(tk)) || normTokens.some((tk) => TOKEN_NHAI_RUI_RO.has(tk)))) {
        them('WEB_BRAND_DOMAIN_MISMATCH', host);
        daBatNhai = true;
      } else if (!laChinhThucGov && !laMienChinhThuc2026 && /(^|[.-])(govdichvucong|dichvucong|bvgov|zcagov|vneid|vssid|phatnguoi|thuedientu|tongcucthue|vietpost|vnpost|findmy|appleid|etoken|huygoi|nanghanmuc|kiemtien|hoadondientu|walletconnect|wallet-connect|connect-wallet|airdropclaim|airdrop-claim|claim-airdrop|web3-airdrop|dapp-connect|connect-dapp|mint-nft|cloudflarecheck|humancaptcha|la-chargepay|chargepay|parkpay|nhan-tien|binhchon|meta-khieunai|meta-support|booking-confirm|airbnb-guest|find-iphone|claim-web3|web3-claim|claim-tokens|singpost|auspost|canadapost|linkt-au|mygov-ato|singpass|dart-charge|human-verify|vt-esim|interac-claim|metamask|trustwallet|pancakeswap|huy-hoivien|giao-hang-vn|ezpass-toll|secure-bank|member-card|card-cancel|remit-release|sync-vault|wallet-login|subprofile|fanpage-recover|copyright-appeal|zelle-business|payid-upgrade|dpdcourier|courier-insurance|seller-release|vincheck|vehicle-report|notes-unlock|recovery-center|thuhoivon|tailieu-onthi|khieu-nai|i-sacombank|vietinbamk|vietcompriority|vietcom-|tech-com-|whastxpp|dropb0x|secure-login-verify|irs-gov-refund|healthcare-login)/.test(hostNorm)) {
        them('WEB_BRAND_DOMAIN_MISMATCH', host);
        daBatNhai = true;
      } else if (!laChinhThucGov && !laMienChinhThuc2026 && hostNorm !== host && /(paypal|apple|microsoft|amazon|facebook|google|vietcombank|techcombank|mbbank|binance|coinbase|metamask|ezpass|bank|toll|ledger|trezor)/.test(hostNorm)) {
        them('WEB_BRAND_DOMAIN_MISMATCH', host);
        daBatNhai = true;
      }
    }

    // Lưới 2: bắt nhái chính tả kiểu `vietconbank.com.vn`, `dichvucang.gov.vn`, `paypa1-security.top` (mảnh ≥ 6 ký tự)
    if (!daBatNhai && !TEN_MIEN_CHINH_CHU.includes(reg)) {
      const ungVien = new Set([nhan, ...host.split(/[.-]/)]
        .map((s) => s.trim())
        .filter((s) => s.length >= 6));
      outer: for (const manh of ungVien) {
        for (const chinhChu of TEN_MIEN_CHINH_CHU) {
          const nhanChinh = phanNhan(chinhChu);
          if (nhanChinh.length < 6) continue;
          const tran = Math.min(manh.length, nhanChinh.length) >= 8 ? 2 : 1;
          const d = levenshtein(manh, nhanChinh, tran);
          if (d > 0 && d <= tran) {
            them('WEB_BRAND_DOMAIN_MISMATCH', host);
            daBatNhai = true;
            break outer;
          }
        }
      }
    }

    /*
     * Lưới 2b (28/12/2026) — GIẢ HÌNH: so KHUNG HÌNH DÁNG, không so chữ. "vietcornbank" (rn giả m)
     * và tên miền có chữ Kirin/dấu lạ đều trông như tên thật mà không trùng chữ nào.
     */
    if (!daBatNhai && !TEN_MIEN_CHINH_CHU.includes(reg)) {
      const hinh = khung(giaiPunycode(host));
      const th = THUONG_HIEU.find((x) => x.ten.length >= 5 && hinh.includes(khung(x.ten)) && !host.includes(x.ten));
      if (th) { them('WEB_BRAND_DOMAIN_MISMATCH', host); daBatNhai = true; }
    }

    /*
     * Lưới 3 (19/12/2026) — TÊN MIỀN ĐÃ CÓ TRONG DANH SÁCH LỪA ĐẢO (crawl threat-intel + SMS thật).
     * Hai lưới trên đoán theo HÌNH DẠNG tên miền; lưới này tra theo BẰNG CHỨNG đã ghi nhận. Dùng lại
     * WEB_BRAND_DOMAIN_MISMATCH vì danh sách chủ yếu là tên miền nhái ngân hàng/cơ quan/bưu chính;
     * thêm mã riêng là đổi §HĐ, phải báo cả hai phía. Sàn NGHI_NGO đặt ở pipeline.js.
     */
    if (!daBatNhai && traMienLua(host).khop) {
      them('WEB_BRAND_DOMAIN_MISMATCH', host);
      daBatNhai = true;
    }

    if (daBatNhai) {
      const duoiHost = host.split('.').pop() || '';
      const coTldRuiRo = TLD_RUI_RO_SET.has(duoiHost);
      const coTuKhoaDangNhap = /(login|signin|verify|xac-?thuc|xac-?minh|dang-?nhap|cap-?nhat|bao-?mat|otp|hoan-?thue|phat-?nguoi|nhan-?thuong|huy-?goi|huygoi|kiem-?tien|kiemtien|qua-?tang|quatang|findmy|ticket|fine|toll|claim|reward|security|update|auth|connect|wallet|airdrop|captcha|hoadon)/i.test(url);
      if (coTldRuiRo || coTuKhoaDangNhap) {
        them('WEB_QR_TO_LOGIN_PAYMENT', url);
      }
    }

    const laArchiveBay = /\.(zip|rar|7z)(\?|$|#)/i.test(url)
      && (TLD_RUI_RO_SET.has(host.split('.').pop() || '') || /(etax|hoadon|hoa-?don|tokhai|vneid|bhxh|congvan|trieutap|invoice|statement|tax|bienban)/i.test(url));
    if ((/\.(apk|exe|msi|scr|bat|ipa|mobileconfig|dmg|vbs|ps1|lnk|iso|hta|cmd|jar)(\?|$|#)/i.test(url) || laArchiveBay)
      && !KHO_APP_CHINH_THUC.has(host) && !KHO_APP_CHINH_THUC.has(reg)) {
      them('WEB_NONOFFICIAL_APP_SOURCE', url);
    }
  }

  return [...ra.values()];
}

HAU_TO_KEP.add('my.id');
HAU_TO_KEP.add('com.tw');
HAU_TO_KEP.add('co.id');
for (const rg2026 of ['surl.li', 'l.wl.co', 'rutgon.vn', 'by.com.vn', 'by.vn', 'vn.ee', 'lnk.to', 'chilp.it', 'short.cm', 'tiny.one', 'reurl.cc', 'qrco.de', 'me-qr.com', 'kutt.it', 'shorturl.asia', '1link.vn']) {
  RUT_GON.add(rg2026);
}

module.exports = {
  phanTichUrl,
  trichUrl,
  trichUrlChiTiet,
  docHostname,
  docHostnameTho,
  trichLinkLong,
  levenshtein,
  layRegistrableDomain,
  HAU_TO_KEP,
  THUONG_HIEU,
  RUT_GON,
};
