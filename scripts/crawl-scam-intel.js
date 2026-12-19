#!/usr/bin/env node
'use strict';
/**
 * CRAWLER TIN LỪA ĐẢO, CẢNH BÁO AN TOÀN MẠNG & TÊN MIỀN PHISHING TRỰC TIẾP.
 *
 * Nguyên tắc bắt buộc (CLAUDE.md):
 * - §6.8: Chỉ gọi nguồn báo chí, cổng cảnh báo chính thức (.gov, NCSC/CERT, FTC, FBI IC3)
 *   và các feed threat-intel công khai (OpenPhish, Phishing Army, PhishStats, Phishing.Database).
 *   TUYỆT ĐỐI KHÔNG fetch/kết nối tới các tên miền phishing thu thập được.
 * - §6.9 & §12: Mọi mô tả trích xuất đều được khử PII bằng `scrubPii()` từ `mau-that-anonymizer.js`
 *   (không lưu SĐT, STK, CCCD, OTP, email, địa chỉ, hay quy kết tên cá nhân cụ thể).
 * - §11: Giữ nguyên tên nguồn và URL gốc đã fetch thành công (`sourceUrl` / `url`), không bịa URL,
 *   và không gắn nhãn "An toàn" / "Safe".
 *
 * Chạy trực tiếp: `node scripts/crawl-scam-intel.js`
 */

const fs = require('node:fs');
const path = require('node:path');

const {
  NGUON,
  NGUON_EN,
  LA_TIN_LUA_DAO,
  LA_TIN_LUA_DAO_EN,
  bocFeed,
  goThucThe,
  lamSachChu,
} = require('../backend/src/tin-lua-dao');
const { boDau } = require('../backend/src/analysis/context-builder');
const { scrubPii } = require('../backend/src/mau-that-anonymizer');
const { chuanHoaTenMien, laAllowlist, ALLOWLIST_MAC_DINH, HAU_TO_KEP } = require('../backend/src/detect/blocklist-bloom');
const { laTinHieu } = require('../backend/src/analysis/signal-registry');

const ROOT_DIR = path.join(__dirname, '..');
const OUT_THREATS_CATALOG = path.join(ROOT_DIR, 'backend', 'data', 'threats-crawled-catalog.json');
const OUT_PHISHING_DOMAINS = path.join(ROOT_DIR, 'backend', 'data', 'phishing-domains-crawled.json');
const OUT_PHISHING_INDICATORS = path.join(ROOT_DIR, 'backend', 'data', 'phishing-indicators-2026.json');
const OUT_EVAL_VI = path.join(ROOT_DIR, 'eval', 'bao-chi', 'bao-chi-12-12-2026.jsonl');
const OUT_EVAL_EN = path.join(ROOT_DIR, 'eval', 'bao-chi', 'bao-chi-intl-12-12-2026.jsonl');

const MAX_PAGE_BYTES = 2 * 1024 * 1024;
const MAX_BLOCKLIST_BYTES = 20 * 1024 * 1024;
const PHISHING_SNAPSHOT_VERSION = '2026.12.18+5';
const FETCH_TIMEOUT_MS = 12000;
const UA_DEFAULT = 'KhoanDa/1.0 (+crawl-scam-intel)';
const UA_BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

/** Tập host báo chí, cơ quan công quyền và nguồn threat-intel được phép fetch trực tiếp (§6.8). */
const TRUSTED_CRAWL_HOSTS = new Set([
  ...NGUON.flatMap((n) => [n.rss, n.sourceUrl]),
  ...NGUON_EN.flatMap((n) => [n.rss, n.sourceUrl]),
  'tinnhiemmang.vn',
  'www.tinnhiemmang.vn',
  'bocongan.gov.vn',
  'www.bocongan.gov.vn',
  'chongluadao.vn',
  'www.chongluadao.vn',
  'vnexpress.net',
  'tuoitre.vn',
  'nld.com.vn',
  'dantri.com.vn',
  'vietnamnet.vn',
  'thanhnien.vn',
  'baochinhphu.vn',
  'baotintuc.vn',
  'nhandan.vn',
  'sggp.org.vn',
  'www.sggp.org.vn',
  'tienphong.vn',
  'consumer.ftc.gov',
  'www.ftc.gov',
  'www.sec.gov',
  'www.ic3.gov',
  'www.ncsc.gov.uk',
  'www.gov.uk',
  'www.cyber.gov.au',
  'isc.sans.edu',
  'www.bleepingcomputer.com',
  'krebsonsecurity.com',
  'thehackernews.com',
  'feeds.feedburner.com',
  'www.darkreading.com',
  'www.schneier.com',
  'www.troyhunt.com',
  'blog.knowbe4.com',
  'www.malwarebytes.com',
  'openphish.com',
  'raw.githubusercontent.com',
  'phishing.army',
  'api.phishstats.info',
  'blocklistproject.github.io',
  'hole.cert.pl',
  'urlhaus.abuse.ch',
].map((item) => {
  try {
    return item.includes('://') ? new URL(item).hostname.toLowerCase() : item.toLowerCase();
  } catch {
    return String(item || '').toLowerCase();
  }
}).filter(Boolean));

/** Nền tảng hosting/rút gọn dùng chung: KHÔNG BAO GIỜ đưa tên miền gốc vào danh sách chặn. */
const SHARED_PLATFORM_ROOTS = new Set([
  'blogspot.com', 'vercel.app', 'pages.dev', 'github.io', 'gitlab.io',
  'netlify.app', 'web.app', 'firebaseapp.com', 'appspot.com', 'workers.dev',
  'r2.dev', 'wixsite.com', 'weebly.com', 'weeblysite.com', 'wordpress.com', '000webhostapp.com',
  '000webhost.com', 'duckdns.org', 'herokuapp.com', 'fly.dev', 'railway.app', 'glitch.me',
  'replit.app', 'repl.co', 'cloudfront.net', 'azurewebsites.net', 'amazonaws.com',
  's3.amazonaws.com', 'googleapis.com', 'storage.googleapis.com', 'docs.google.com',
  'sites.google.com', 'forms.gle', 'linktr.ee', 'canva.com', 'notion.site', 'notion.so',
  'myshopify.com', 'squarespace.com', 'wix.com', 'webflow.io', 'godaddysites.com',
  'hostingerapp.com', 'bolt.host', 'framer.app', 'framer.website', 'framer.ai', 'carrd.co',
  'tilda.ws', 'onrender.com', 'render.com', 'supabase.co', 'replit.dev',
  'glitch.com', 'webflow.com', 'webnode.page', 'webnode.com', 'jimdofree.com',
  'strikingly.com', 'mystrikingly.com', 'ucoz.com', 'substack.com', 'medium.com',
  'amplifyapp.com', 'fleek.co', 'ddns.net', 'hopto.org', 'sytes.net', 'zapto.org',
  'no-ip.org', 'ngrok.io', 'ngrok-free.app', 'trycloudflare.com', 'b-cdn.net',
  'fastly.net', 'akamaized.net', 'edgekey.net', 'azureedge.net', 'windows.net',
  'blob.core.windows.net', 'web.core.windows.net', 'surge.sh', 'pythonanywhere.com',
  'site123.me', 'gitbook.io', 'typeform.com', 'tally.so', 'jotform.com', 'airtable.com',
  'figma.site', 'bubbleapps.io', 'rf.gd', 'epizy.com', 'infinityfreeapp.com', 'free.nf',
  'wuaze.com', 'great-site.net', 'unaux.com', 'pantheonsite.io', 'kinsta.cloud',
  'wpenginepowered.com', 'hubspotpagebuilder.com', 'hs-sites.com', 'mailchi.mp',
  'beehiiv.com', 'ghost.io', 'hashnode.dev', 'eth.limo', 'eth.link',
  'ipfs.io', 'dweb.link', 'ipfs.dweb.link', 'pinata.cloud', 'mypinata.cloud',
  'arweave.net', 'w3s.link', 'nftstorage.link', 'cf-ipfs.com',
  'bit.ly', 'tinyurl.com', 'cutt.ly',
  'shorturl.at', 'rebrand.ly', 't.co', 'goo.gl', 'ow.ly', 'is.gd',
  't.me', 'telegram.me', 'wa.me', 'zalo.me', 'fb.com', 'facebook.com',
  'instagram.com', 'tiktok.com', 'youtube.com', 'youtu.be', 'x.com', 'twitter.com',
  'linkedin.com', 'discord.gg', 'discord.com', 'dropbox.com', 'box.com',
  'onedrive.live.com', '1drv.ms', 'sharepoint.com',
]);

/** Miền thử nghiệm lành tính hoặc nền tảng lớn tuyệt đối không đưa vào danh sách chặn phishing. */
const EXCLUDED_BENIGN_OR_TEST = new Set([
  'amiprotected.it', 'www.amiprotected.it', 'example.com', 'example.org',
  'example.net', 'localhost', 'google.com', 'www.google.com', 'google.com.vn',
  'gstatic.com', 'googleusercontent.com', 'github.com', 'www.github.com',
  'apple.com', 'icloud.com', 'microsoft.com', 'live.com', 'outlook.com',
  'office.com', 'amazon.com', 'paypal.com', 'cloudflare.com', 'wikipedia.org',
  'yahoo.com', 'adobe.com', 'netflix.com', 'spotify.com', 'shopify.com',
  'wordpress.org', 'binance.com', 'coinbase.com', 'kraken.com', 'metamask.io',
  'ethereum.org', 'etherscan.io', 'polygonscan.com', 'bscscan.com', 'solana.com',
  'uniswap.org', 'opensea.io', 'phantom.app', 'ledger.com', 'trezor.io',
  'trustwallet.com', 'polkadot.network', 'stripe.com', 'jsdelivr.net', 'unpkg.com',
  'akamai.net', 'fastly.com', 'azure.com', 'digitalocean.com', 'oracle.com',
  'samsung.com', 'zoom.us', 'slack.com', 'atlassian.com', 'gitlab.com',
  'npmjs.com', 'pypi.org', 'mozilla.org', 'w3.org', 'iana.org', 'icann.org',
  'letsencrypt.org', 'teamviewer.com', 'anydesk.com', 'dhl.com', 'fedex.com',
  'ups.com', 'usps.com', 'royalmail.com', 'chase.com', 'wellsfargo.com',
  'bankofamerica.com', 'citibank.com', 'hsbc.com', 'shopee.com', 'lazada.com',
  'roblox.com', 'www.roblox.com', 'discord.com', 'tiki.vn', 'lazada.vn',
  'zalo.vn', 'zalocdn.com', 'vng.com.vn', 'fpt.vn', 'vnpt.vn', 'viettel.vn',
  'mobifone.vn', 'vinaphone.com.vn', 'vnexpress.net', 'tuoitre.vn',
  'thanhnien.vn', 'dantri.com.vn', 'vietnamnet.vn', 'baochinhphu.vn',
  'tinnhiemmang.vn', 'chongluadao.vn', 'bocongan.gov.vn',
  'bidvest.co.za', 'bidvest.co.ke', 'bidvest.com', 'bidvestbank.co.za',
]);

const EXTRA_ENTITIES = Object.freeze({
  sbquo: '‚', bdquo: '„', prime: '′', Prime: '″',
  laquo: '«', raquo: '»', bull: '•', middot: '·',
  deg: '°', trade: '™', copy: '©', reg: '®',
});

function giaiMaThucTheDayDu(str) {
  const step1 = goThucThe(String(str || ''));
  return step1.replace(/&([a-zA-Z]+);/g, (full, name) => (
    Object.prototype.hasOwnProperty.call(EXTRA_ENTITIES, name) ? EXTRA_ENTITIES[name] : full
  ));
}

function lamSachVanBanHtml(htmlFrag) {
  const noTags = String(htmlFrag || '').replace(/<[^>]+>/g, ' ');
  return giaiMaThucTheDayDu(noTags).replace(/\s+/g, ' ').trim();
}

function layRegistrableDomainDonGian(domain) {
  const parts = String(domain || '').toLowerCase().split('.').filter(Boolean);
  if (parts.length <= 2) return parts.join('.');
  const last2 = parts.slice(-2).join('.');
  if (HAU_TO_KEP.has(last2) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return last2;
}

async function docStreamGioiHan(res, maxBytes, abortController = null) {
  const cl = Number(res?.headers?.get?.('content-length'));
  if (Number.isFinite(cl) && cl > maxBytes) {
    abortController?.abort();
    return Promise.reject(new Error(`response_too_large:${cl}`));
  }
  if (res?.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const buf = Buffer.isBuffer(value) ? value : Buffer.from(value);
        total += buf.byteLength;
        if (total > maxBytes) {
          abortController?.abort();
          try { await reader.cancel(); } catch { /* ignore */ }
          throw new Error(`stream_too_large:${total}`);
        }
        chunks.push(buf);
      }
      return Buffer.concat(chunks, total).toString('utf8');
    } finally {
      if (typeof reader.releaseLock === 'function') {
        try { reader.releaseLock(); } catch { /* ignore */ }
      }
    }
  }
  const text = await res.text();
  if (Buffer.byteLength(text, 'utf8') > maxBytes) {
    throw new Error('text_too_large');
  }
  return text;
}

/**
 * Fetch an toàn chỉ tới các host báo chí / cơ quan / threat-intel được liệt kê trong `allowedHosts`.
 */
async function fetchAnToan(url, {
  fetchFn = globalThis.fetch,
  allowedHosts = TRUSTED_CRAWL_HOSTS,
  maxBytes = MAX_PAGE_BYTES,
  timeoutMs = FETCH_TIMEOUT_MS,
  userAgent = UA_DEFAULT,
  maxRedirects = 2,
  accept = 'text/html,application/rss+xml,application/atom+xml,application/xml,application/json,text/plain;q=0.9,*/*;q=0.8',
} = {}) {
  let current = url;
  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    let parsed;
    try { parsed = new URL(current); } catch {
      throw new Error(`invalid_url:${current}`);
    }
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      throw new Error(`disallowed_scheme_or_auth:${current}`);
    }
    const host = parsed.hostname.toLowerCase();
    if (allowedHosts && !allowedHosts.has(host)) {
      throw new Error(`untrusted_crawl_host:${host}`);
    }

    const ac = new AbortController();
    const timer = setTimeout(() => {
      const te = new Error(`timeout:${timeoutMs}`);
      te.name = 'TimeoutError';
      ac.abort(te);
    }, timeoutMs);
    timer.unref?.();

    let res;
    try {
      res = await fetchFn(current, {
        redirect: 'manual',
        signal: ac.signal,
        headers: {
          'user-agent': userAgent,
          accept,
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers?.get?.('location');
        ac.abort();
        if (!loc || hop === maxRedirects) {
          throw new Error(`redirect_blocked:${res.status}`);
        }
        current = new URL(loc, current).toString();
        continue;
      }

      if (!res.ok) {
        ac.abort();
        const err = new Error(`http_${res.status}`);
        err.status = res.status;
        throw err;
      }

      const text = await docStreamGioiHan(res, maxBytes, ac);
      return { url: current, status: res.status, text };
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error('too_many_redirects');
}

/** Trích các bài cảnh báo từ trang danh sách của `tinnhiemmang.vn/canh-bao-lua-dao`. */
function parseTinNhiemMangHtml(html, baseUrl = 'https://tinnhiemmang.vn') {
  const skipSlugs = new Set([
    'danh-cho-to-chuc', 'danh-cho-website', 'danh-cho-thiet-bi', 'danh-cho-he-thong',
    'to-chuc-tin-nhiem', 'website-tin-nhiem', 'thiet-bi-tin-nhiem', 'he-thong-tin-nhiem',
    'ung-dung-tin-nhiem', 'noi-bat', 'canh-bao-lua-dao', 'tin-tuc', 'gioi-thieu',
    'lien-he', 'huong-dan', 'chinh-sach-bao-mat',
  ]);
  const seen = new Set();
  const items = [];
  const raw = String(html || '');

  for (const m of raw.matchAll(/<a\b[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const hrefRaw = giaiMaThucTheDayDu(m[1]).trim();
    const title = lamSachVanBanHtml(m[2]);
    if (title.length < 25 || /^xem chi tiết$/i.test(title)) continue;
    let absUrl;
    try { absUrl = new URL(hrefRaw, baseUrl).toString(); } catch { continue; }
    let u;
    try { u = new URL(absUrl); } catch { continue; }
    if (!/^(?:www\.)?tinnhiemmang\.vn$/i.test(u.hostname)) continue;
    const slug = u.pathname.replace(/^\/+|\/+$/g, '');
    if (!slug || slug.includes('/') || slug.length < 18 || skipSlugs.has(slug.toLowerCase())) continue;
    const key = absUrl.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({
      tieuDe: title,
      lienKet: absUrl,
      sourceUrl: absUrl,
      nguon: 'TinNhiemMang.vn (NCSC)',
      loaiNguon: 'ncsc_cert',
      tomTat: '',
      luc: null,
    });
  }
  return items;
}

/** Trích các bài cảnh báo lừa đảo từ `bocongan.gov.vn/chuyen-muc/canh-bao-lua-dao`. */
function parseBoconganHtml(html, baseUrl = 'https://bocongan.gov.vn') {
  const seen = new Set();
  const items = [];
  const raw = String(html || '');
  for (const m of raw.matchAll(/<a\b[^>]+href=["']([^"']*\/bai-viet\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const hrefRaw = giaiMaThucTheDayDu(m[1]).trim();
    const titleRaw = lamSachVanBanHtml(m[2]);
    const title = titleRaw.replace(/\s+\d{1,2}\/\d{1,2}(?:\/\d{2,4})?$/, '').trim();
    if (title.length < 25) continue;
    if (!LA_TIN_LUA_DAO.test(boDau(title.toLowerCase()))) continue;
    let absUrl;
    try { absUrl = new URL(hrefRaw, baseUrl).toString(); } catch { continue; }
    const key = absUrl.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({
      tieuDe: title,
      lienKet: absUrl,
      sourceUrl: absUrl,
      nguon: 'Cổng TTĐT Bộ Công an',
      loaiNguon: 'co_quan_nha_nuoc',
      tomTat: '',
      luc: null,
    });
  }
  return items;
}

/** Trích các cảnh báo lừa đảo chính thức từ `consumer.ftc.gov/consumer-alerts`. */
function parseFtcConsumerAlertsHtml(html, baseUrl = 'https://consumer.ftc.gov/consumer-alerts') {
  const seen = new Set();
  const items = [];
  const raw = String(html || '');
  const blocks = raw.split(/<article\b[^>]*>/i).slice(1);
  for (const rawBlock of blocks) {
    const endIdx = rawBlock.search(/<\/article>/i);
    const block = endIdx >= 0 ? rawBlock.slice(0, endIdx) : rawBlock;
    const linkMatch = block.match(/<a\b[^>]+href=["']([^"']*\/consumer-alerts\/\d{4}\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/i);
    if (!linkMatch) continue;
    const hrefRaw = giaiMaThucTheDayDu(linkMatch[1]).trim();
    const title = lamSachVanBanHtml(linkMatch[2]);
    if (title.length < 18) continue;
    let absUrl;
    try { absUrl = new URL(hrefRaw, baseUrl).toString(); } catch { continue; }
    const key = absUrl.toLowerCase();
    if (seen.has(key)) continue;

    const timeMatch = block.match(/<time\b[^>]+datetime=["']([^"']+)["']/i);
    const parsedTime = timeMatch ? Date.parse(timeMatch[1]) : NaN;

    const bodyMatch = block.match(/<div\b[^>]*field--name-body[^>]*>([\s\S]*?)(?:<\/article>|<\/div>\s*<\/div>\s*<\/div>\s*<\/div>)/i);
    const summary = bodyMatch ? lamSachVanBanHtml(bodyMatch[1]).slice(0, 220) : '';
    const folded = boDau(`${title} ${summary}`.toLowerCase());
    if (!LA_TIN_LUA_DAO_EN.test(folded)) continue;

    seen.add(key);
    items.push({
      tieuDe: title,
      lienKet: absUrl,
      sourceUrl: absUrl,
      nguon: 'FTC Consumer Alerts',
      loaiNguon: 'co_quan_nha_nuoc',
      tomTat: summary,
      luc: Number.isFinite(parsedTime) ? parsedTime : null,
    });
  }
  return items;
}

const BOILERPLATE_PARA_RE = /^(?:dịch vụ tín nhiệm mạng|an official website of the united states|the \.gov means it|the site is secure|menu cfg:|skip to|we use .*cookies|essential cookies|accept cookies|manage .*cookies|make the web a better place|sharing the sans|the federal trade commission works to promote|learn more about consumer topics|copyright\b|©|đăng nhập\b|theo dõi\b|chia sẻ\b|share this\b|cookie\b|subscribe\b|sign up\b|related articles|bài viết liên quan|please enable javascript|javascript is required)/i;

const DANGLING_QUOTE_END_RE = /\b(?:như|là|rằng|bằng|về|với|của|cho|to|for|of|with|that|like|as)$/i;
const SCAM_QUOTE_SIGNAL_RE = /\b(lừa|giả|mạo|chuyển|cọc|nộp|tiền|link|app|tài khoản|otp|xác thực|xác minh|cài đặt|vneid|ship|đơn hàng|bình chọn|kỳ nghỉ|scam|scammer|phish|steal|password|passcode|money|wire|gift card|crypto|redirect|impersonat|malware|fraud|takeover|fake|extort|hijack)\b/i;
const IRRELEVANT_CRIME_OR_CORP_RE = /\b(tắc kè hoa|động vật hoang dã|giống ngoại nhập|bán con giống|ly hôn|hôn nhân|khai tử \d+ người thân|tâm lộc phát|shark bình|diễn viên|lạm dụng tín nhiệm|tập huấn kỹ năng|fortigate|chaos ransomware|turntag|optimizely|scrutiny panel|deceptive pricing|automotive group|rocket money|shein to pay|hims and hers|progress residential|toast inc|thai opposition|waterplum)\b/i;

function catTheoRanhGioi(text, maxLen = 320, daCatSan = false) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (s.length <= maxLen && (!daCatSan || /[.!?…"”)]$/.test(s))) return s;
  const limit = Math.min(s.length, maxLen);
  const sub = s.slice(0, limit);
  const lastPeriod = Math.max(sub.lastIndexOf('. '), sub.lastIndexOf('? '), sub.lastIndexOf('! '));
  if (lastPeriod >= Math.min(80, Math.floor(limit * 0.45))) {
    return sub.slice(0, lastPeriod + 1).trim();
  }
  const lastSpace = sub.lastIndexOf(' ');
  if (lastSpace >= 40) return `${sub.slice(0, lastSpace).replace(/[,;:\-]+$/, '').trim()}...`;
  return sub;
}

/** Tách ngày đăng ISO `YYYY-MM-DD`, đoạn văn bản mô tả thủ đoạn và các câu trích dẫn từ HTML bài báo. */
function parseArticleContentHtml(html) {
  const raw = String(html || '');
  let ngayDang = null;
  const metaDate = raw.match(/(?:article:published_time|pubdate|publishdate|datePublished)["'][^>]*content=["'](\d{4}-\d{2}-\d{2})/i)
    || raw.match(/<time[^>]+datetime=["'](\d{4}-\d{2}-\d{2})/i);
  if (metaDate) {
    ngayDang = metaDate[1];
  } else {
    const vnDate = raw.match(/\b(\d{1,2})\/(\d{1,2})\/(202[4-9])\b/);
    if (vnDate) {
      ngayDang = `${vnDate[3]}-${vnDate[2].padStart(2, '0')}-${vnDate[1].padStart(2, '0')}`;
    }
  }

  const stripped = raw
    .replace(/<(script|style|noscript|nav|header|footer|aside|form|svg)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');

  const paragraphs = [];
  const seenPara = new Set();
  for (const m of stripped.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
    const text = lamSachVanBanHtml(m[1]);
    if (text.length < 45 || text.length > 700) continue;
    if (BOILERPLATE_PARA_RE.test(text)) continue;
    const norm = text.toLowerCase();
    if (seenPara.has(norm)) continue;
    seenPara.add(norm);
    paragraphs.push(text);
    if (paragraphs.length >= 16) break;
  }

  const quotes = [];
  const seenQuotes = new Set();
  const bodyJoined = paragraphs.join('\n');
  for (const m of bodyJoined.matchAll(/[“"]([^“”"\n]{45,320})[”"]/g)) {
    const q = m[1].replace(/\s+/g, ' ').trim();
    if (!q || q.split(/\s+/).length < 7) continue;
    if (DANGLING_QUOTE_END_RE.test(q) || !SCAM_QUOTE_SIGNAL_RE.test(q)) continue;
    if (/^(?:để|và|nhưng|hoặc|tuy nhiên|theo)\b/i.test(q)) continue;
    const key = q.toLowerCase();
    if (seenQuotes.has(key)) continue;
    seenQuotes.add(key);
    quotes.push(q);
  }

  return { ngayDang, paragraphs, quotes };
}

/**
 * Chuẩn hoá và phân loại tên miền phishing:
 * - Bỏ IP trần, Allowlist mặc định, .gov/.edu/.mil, miền test như `amiprotected.it`, và root của nền tảng dùng chung.
 * - Tách riêng `standalone` (miền độc lập) và `sharedSubdomain` (subdomain lừa đảo trên nền tảng dùng chung).
 */
const PRIORITY_VN_BRAND_RE = /(?:vietcombank|vietinbank|techcombank|agribank|sacombank|seabank|lpbank|eximbank|namabank|vietqr|vneid|dichvucong|thuedientu|phatnguoi|bocongan|vietnampost|viettelpost|viettelmoney|mobifone|vinaphone|zalopay|vnpay)|(?:^|[.-])(?:bidv|acb|vcb|tcb|vib|msb|ocb|shb|mbbank|vpbank|tpbank|hdbank|abbank|napas|bhxh|vssid|csgt|congan|viettel|vnpost|ghtk|ghn|momo|evn|zalo|shopee|lazada)(?:[.-]|$)|(?:etax[.-]?(?:vn|gdt|thue|hoanthue)|(?:login|verify|secure|xacthuc|dangnhap|capnhat|nganhang|congan|thuedientu|dichvucong|phatnguoi|vneid|bhxh|vssid|hoanthue|dinhdanh)[a-z0-9.-]*\.vn$)/i;
const PRIORITY_CRYPTO_BRAND_RE = /(?:metamask|coinbase|binance|ledger|trezor|trustwallet|phantom|uniswap|opensea|kraken|kucoin|bybit|bitget|solflare|walletconnect|pancakeswap|etherscan|eigenlayer|layerzero|arbitrum|optimism|starknet|berachain|hyperliquid|polymarket|blockchain|web3claim|drainer)|(?:^|[.-])(?:okx|aave|lido|rabby|airdrop|seedphrase|claimtoken|claimdrop|cryptowallet|deficlaim|connectwallet|revokecash)(?:[.-]|$)/i;
const PRIORITY_POSTAL_TOLL_RE = /(?:fedex|ezpass|sunpass|fastrak|royalmail|auspost|canadapost|laposte|correos|postnl|inpost|singpost|swiss-?post|dpd-?parcel|parcel-?track|unpaid-?toll|toll-?pay)|(?:^|[.-])(?:dhl|usps|ups|evri|hermes|gls|dpd|toll|parcel|customs|delivery)(?:[.-]|$)/i;
const PRIORITY_BANK_FINANCE_RE = /(?:paypal|wellsfargo|bankofamerica|citibank|barclays|santander|revolut|societegenerale|bnpparibas|creditagricole|americanexpress|capitalone|commbank|westpac|anzbank|dbsbank|ocbcbank|maybank|kasikorn|scotiabank|rbcbank|lloydsbank|natwest|halifax)|(?:^|[.-])(?:chase|hsbc|amex|wise|stripe|ingbank|nordea|rabobank)(?:[.-]|$)/i;
const PRIORITY_TECH_SOCIAL_RE = /(?:icloud|microsoft|office365|outlook|onedrive|netflix|facebook|instagram|telegram|whatsapp|tiktok|amazon|steam|roblox|discord|geek-?squad|dropbox|docusign|adobe|linkedin)|(?:^|[.-])apple(?:id|pay|store|care|support|-login|-verify|-secure)|(?:login|verify|secure|support|unlock|icloud)[.-]?apple(?:[.-]|$)/i;
const PRIORITY_GLOBAL_BRAND_RE = new RegExp(`(?:${PRIORITY_CRYPTO_BRAND_RE.source}|${PRIORITY_POSTAL_TOLL_RE.source}|${PRIORITY_BANK_FINANCE_RE.source}|${PRIORITY_TECH_SOCIAL_RE.source})`, 'i');
const PRIORITY_BRAND_RE = new RegExp(`(?:${PRIORITY_VN_BRAND_RE.source}|${PRIORITY_GLOBAL_BRAND_RE.source})`, 'i');

const EXISTING_RISKY_TLDS = new Set([
  'top', 'xyz', 'vip', 'icu', 'buzz', 'click', 'link', 'tk', 'ml', 'ga', 'cf', 'gq', 'loan',
  'rest', 'cyou', 'shop', 'online', 'site', 'website', 'space', 'fun', 'live', 'work',
  'monster', 'quest', 'sbs', 'cfd', 'bond', 'pro', 'store', 'life', 'help', 'asia',
  'win', 'bid', 'club', 'cam', 'bar', 'autos', 'pw', 'stream', 'download', 'xin', 'cc', 'mobi',
  'casa', 'lat', 'wang', 'kim', 'date', 'review', 'party',
]);

const INDICATOR_TRACKED_TOKENS = [
  'login', 'verify', 'verification', 'secure', 'security', 'account', 'update', 'support',
  'auth', 'portal', 'confirm', 'validate', 'unlock', 'restore', 'billing', 'invoice',
  'refund', 'payment', 'pay', 'bank', 'banking', 'card', 'wallet', 'connect', 'claim',
  'airdrop', 'token', 'reward', 'bonus', 'stake', 'staking', 'swap', 'bridge', 'mint',
  'dapp', 'web3', 'crypto', 'defi', 'nft', 'sync', 'node', 'rpc', 'presale', 'revoke',
  'parcel', 'delivery', 'track', 'tracking', 'post', 'express', 'customs', 'toll',
  'help', 'service', 'client', 'online', 'app', 'id', 'cloud', 'mail', 'webmail',
  'xacthuc', 'dangnhap', 'capnhat', 'hoanthue', 'phatnguoi', 'dichvucong', 'vneid', 'nganhang',
];
const INDICATOR_TRACKED_TOKEN_SET = new Set(INDICATOR_TRACKED_TOKENS);

const BRAND_INDICATOR_DEFS = [
  // VN targets
  { brand: 'vietcombank', group: 'vn', re: /vietcombank|(?:^|[.-])vcb(?:[.-]|$)/i },
  { brand: 'bidv', group: 'vn', re: /(?:^|[.-])bidv(?:[.-]|$)/i },
  { brand: 'vietinbank', group: 'vn', re: /vietinbank/i },
  { brand: 'techcombank', group: 'vn', re: /techcombank|(?:^|[.-])tcb(?:[.-]|$)/i },
  { brand: 'mbbank', group: 'vn', re: /mbbank/i },
  { brand: 'vpbank', group: 'vn', re: /vpbank/i },
  { brand: 'agribank', group: 'vn', re: /agribank/i },
  { brand: 'sacombank', group: 'vn', re: /sacombank/i },
  { brand: 'tpbank', group: 'vn', re: /tpbank/i },
  { brand: 'acb', group: 'vn', re: /(?:^|[.-])acb(?:[.-]|$)/i },
  { brand: 'vneid_dichvucong', group: 'vn', re: /vneid|dichvucong|bocongan|thuedientu|phatnguoi|bhxh|vssid/i },
  { brand: 'viettel_vnpost', group: 'vn', re: /viettel|vnpost|vietnampost|ghtk|ghn/i },
  { brand: 'shopee_lazada_vn', group: 'vn', re: /shopee|lazada/i },
  { brand: 'momo_zalopay_vnpay', group: 'vn', re: /zalopay|vnpay|(?:^|[.-])momo(?:[.-]|$)/i },
  // Global banks / finance
  { brand: 'paypal', group: 'bank_finance', re: /paypal/i },
  { brand: 'chase', group: 'bank_finance', re: /(?:^|[.-])chase(?:[.-]|$)/i },
  { brand: 'wellsfargo', group: 'bank_finance', re: /wellsfargo/i },
  { brand: 'bankofamerica', group: 'bank_finance', re: /bankofamerica/i },
  { brand: 'hsbc', group: 'bank_finance', re: /(?:^|[.-])hsbc(?:[.-]|$)/i },
  { brand: 'santander', group: 'bank_finance', re: /santander/i },
  { brand: 'barclays', group: 'bank_finance', re: /barclays/i },
  { brand: 'revolut', group: 'bank_finance', re: /revolut/i },
  { brand: 'creditagricole_sg_bnp', group: 'bank_finance', re: /creditagricole|societegenerale|bnpparibas/i },
  // Postal / delivery / toll
  { brand: 'dhl', group: 'postal_toll', re: /(?:^|[.-])dhl(?:[.-]|$)/i },
  { brand: 'usps', group: 'postal_toll', re: /(?:^|[.-])usps(?:[.-]|$)/i },
  { brand: 'fedex', group: 'postal_toll', re: /fedex/i },
  { brand: 'ups', group: 'postal_toll', re: /(?:^|[.-])ups(?:[.-]|$)/i },
  { brand: 'royalmail_evri', group: 'postal_toll', re: /royalmail|(?:^|[.-])evri(?:[.-]|$)/i },
  { brand: 'inpost_laposte_postnl', group: 'postal_toll', re: /inpost|laposte|postnl|auspost|canadapost|correos/i },
  { brand: 'ezpass_toll', group: 'postal_toll', re: /ezpass|sunpass|fastrak|(?:^|[.-])toll(?:[.-]|$)/i },
  // Crypto / Web3 drainers
  { brand: 'metamask', group: 'crypto_drainer', re: /metamask/i },
  { brand: 'coinbase', group: 'crypto_drainer', re: /coinbase/i },
  { brand: 'binance', group: 'crypto_drainer', re: /binance/i },
  { brand: 'ledger_trezor', group: 'crypto_drainer', re: /ledger|trezor/i },
  { brand: 'trustwallet_phantom', group: 'crypto_drainer', re: /trustwallet|phantom|solflare/i },
  { brand: 'uniswap_pancakeswap', group: 'crypto_drainer', re: /uniswap|pancakeswap|opensea/i },
  { brand: 'walletconnect_dapp', group: 'crypto_drainer', re: /walletconnect|etherscan|revokecash/i },
  { brand: 'kraken_kucoin_bybit_okx', group: 'crypto_drainer', re: /kraken|kucoin|bybit|bitget|(?:^|[.-])okx(?:[.-]|$)/i },
  { brand: 'l2_airdrop_protocols', group: 'crypto_drainer', re: /arbitrum|optimism|layerzero|eigenlayer|starknet|hyperliquid|berachain|polymarket/i },
  // Tech / social / streaming
  { brand: 'microsoft_office', group: 'tech_social', re: /microsoft|office365|outlook|onedrive/i },
  { brand: 'apple_icloud', group: 'tech_social', re: /icloud|(?:^|[.-])apple(?:id|pay|store|care|support|-login|-verify|-secure)|(?:login|verify|secure|support|unlock)[.-]?apple/i },
  { brand: 'amazon', group: 'tech_social', re: /amazon/i },
  { brand: 'netflix', group: 'tech_social', re: /netflix/i },
  { brand: 'facebook_instagram', group: 'tech_social', re: /facebook|instagram/i },
  { brand: 'telegram_whatsapp', group: 'tech_social', re: /telegram|whatsapp/i },
  { brand: 'steam_roblox_discord', group: 'tech_social', re: /steam|roblox|discord/i },
];

function phanLoaiNhomMien(domain, sourceName = '') {
  const d = String(domain || '').toLowerCase();
  if (PRIORITY_VN_BRAND_RE.test(d)) return 'vn_lookalike';
  if (PRIORITY_CRYPTO_BRAND_RE.test(d) || /metamask|scamsniffer|polkadot/i.test(sourceName)) {
    return 'crypto_drainer';
  }
  if (PRIORITY_BANK_FINANCE_RE.test(d)) return 'bank_finance';
  if (PRIORITY_POSTAL_TOLL_RE.test(d)) return 'postal_toll';
  if (PRIORITY_TECH_SOCIAL_RE.test(d)) return 'tech_social';
  return 'general_phish';
}

function trichTokenMienTuDong(line) {
  const rawLine = String(line || '').trim();
  if (!rawLine || rawLine.startsWith('#') || rawLine.startsWith('!') || rawLine.startsWith(';') || rawLine.startsWith('//')) {
    return '';
  }
  const noComment = rawLine.split('#')[0].trim();
  if (!noComment || noComment.startsWith('//')) return '';
  const parts = noComment.split(/\s+/);
  let tok = ((parts[0] === '0.0.0.0' || parts[0] === '127.0.0.1') && parts[1])
    ? parts[1].trim()
    : parts[0].trim();
  if (tok.startsWith('||')) tok = tok.slice(2).split('^')[0];
  if (tok.startsWith('*.')) tok = tok.slice(2);
  if (tok.startsWith('.')) tok = tok.slice(1);
  return tok.trim();
}

const ALLOWLIST_FAST_SET = new Set(ALLOWLIST_MAC_DINH.map((a) => chuanHoaTenMien(a)).filter(Boolean));
const FAST_PLAIN_HOST_RE = /^[a-z0-9](?:[a-z0-9.-]{1,251}[a-z0-9])$/;

function chuanHoaMienNhanh(rawHostOrUrl) {
  const s = String(rawHostOrUrl || '').trim();
  if (!s) return '';
  if (s.length <= 253 && s.includes('.') && !s.includes('..') && FAST_PLAIN_HOST_RE.test(s)) {
    return s;
  }
  return chuanHoaTenMien(s);
}

function timHauToCon(labels, set) {
  for (let i = 1; i <= labels.length - 2; i += 1) {
    const suffix = labels.slice(i).join('.');
    if (set.has(suffix)) return suffix;
  }
  return null;
}

function phanLoaiMienPhishing(rawHostOrUrl) {
  const clean = chuanHoaMienNhanh(rawHostOrUrl);
  if (!clean) return { hopLe: false, lyDo: 'invalid_domain' };
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(clean)) return { hopLe: false, lyDo: 'raw_ip' };
  if (/^0{6,}/.test(clean) || /^\d+\.\d+\./.test(clean) || /^0[35789]\d{8}(?:\.|-|$)/.test(clean)) {
    return { hopLe: false, lyDo: 'synthetic_or_numeric_noise' };
  }
  if (/(?:^|[.-])bidvest(?:[.-]|$)/i.test(clean)) {
    return { hopLe: false, lyDo: 'excluded_benign_or_test' };
  }

  const labels = clean.split('.');
  if (labels.length < 2) return { hopLe: false, lyDo: 'single_label' };
  const tld = labels[labels.length - 1];
  if (!/^[a-z]{2,24}$/.test(tld)) return { hopLe: false, lyDo: 'invalid_tld' };
  if (labels.some((l) => !l || l.length > 63 || l.startsWith('-') || l.endsWith('-'))) {
    return { hopLe: false, lyDo: 'malformed_label' };
  }

  if (EXCLUDED_BENIGN_OR_TEST.has(clean)) return { hopLe: false, lyDo: 'excluded_benign_or_test' };
  if (ALLOWLIST_FAST_SET.has(clean) || timHauToCon(labels, ALLOWLIST_FAST_SET)) {
    return { hopLe: false, lyDo: 'allowlisted' };
  }
  if (/\.(?:gov|edu|mil|int|arpa|local|internal|invalid|test|gob|gouv)(?:\.[a-z]{2})?$/.test(clean)
      || /\.ac\.[a-z]{2}$/.test(clean)
      || /\.go\.(?:jp|kr|id|th)$/.test(clean)) {
    return { hopLe: false, lyDo: 'reserved_or_gov_tld' };
  }

  const reg = layRegistrableDomainDonGian(clean);
  if (EXCLUDED_BENIGN_OR_TEST.has(reg) || ALLOWLIST_FAST_SET.has(reg) || timHauToCon(labels, EXCLUDED_BENIGN_OR_TEST)) {
    return { hopLe: false, lyDo: 'excluded_root' };
  }

  const priorityBrand = PRIORITY_BRAND_RE.test(clean);

  if (SHARED_PLATFORM_ROOTS.has(clean)) {
    return { hopLe: false, lyDo: 'shared_platform_root' };
  }
  if (SHARED_PLATFORM_ROOTS.has(reg)) {
    return { hopLe: true, kind: 'sharedSubdomain', domain: clean, root: reg, tld, priorityBrand };
  }
  const sharedRoot = timHauToCon(labels, SHARED_PLATFORM_ROOTS);
  if (sharedRoot) {
    return { hopLe: true, kind: 'sharedSubdomain', domain: clean, root: sharedRoot, tld, priorityBrand };
  }

  return { hopLe: true, kind: 'standalone', domain: clean, root: reg, tld, priorityBrand };
}

/** Phân tích nội dung feed blocklist dạng dòng URL (OpenPhish), hosts (`0.0.0.0`), dòng domain hoặc JSON (PhishStats / MetaMask / ScamSniffer / Polkadot). */
function parsePhishingFeedText(text, sourceName = 'Feed', { jsonField = null } = {}) {
  const raw = String(text || '').trim();
  if (!raw) return [];
  const results = [];

  if (raw.startsWith('[') || raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw);
      let list = [];
      if (Array.isArray(parsed)) {
        list = parsed;
      } else if (jsonField && Array.isArray(parsed[jsonField])) {
        list = parsed[jsonField];
      } else if (Array.isArray(parsed.blacklist)) {
        list = parsed.blacklist;
      } else if (Array.isArray(parsed.deny)) {
        list = parsed.deny;
      } else if (Array.isArray(parsed.data)) {
        list = parsed.data;
      }
      for (const item of list) {
        const rawUrl = typeof item === 'string'
          ? item
          : (item?.url || item?.host || item?.domain || '');
        const cleanedTok = rawUrl.startsWith('*.') ? rawUrl.slice(2) : rawUrl;
        const info = phanLoaiMienPhishing(cleanedTok);
        if (!info.hopLe) continue;
        results.push({
          ...info,
          source: sourceName,
          score: (item && typeof item === 'object' && Number.isFinite(Number(item.score))) ? Number(item.score) : null,
        });
      }
      return results;
    } catch {
      return [];
    }
  }

  for (const line of raw.split(/\r?\n/)) {
    const token = trichTokenMienTuDong(line);
    if (!token) continue;
    const info = phanLoaiMienPhishing(token);
    if (!info.hopLe) continue;
    results.push({ ...info, source: sourceName, score: null });
  }
  return results;
}

/** Khử PII theo §6.9 và làm sạch câu theo §12 (không giữ số ĐT, STK, CCCD, OTP, email, địa chỉ, tên cá nhân). */
function lamSachVaKhuPii(text) {
  let rawCleaned = lamSachChu(text)
    .replace(/&#x26;#(\d+);/gi, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x26;#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));
  if (!rawCleaned) return '';
  const scrubbed = scrubPii(rawCleaned);
  let out = String(scrubbed?.scrubbedText || scrubbed?.text || rawCleaned)
    .replace(/\b(?:SN|sinh năm)\s*\d{4}\b/gi, '[NAM_SINH]')
    .replace(/\b\p{Lu}\p{Ll}{0,15}(?:\s+\p{Lu}\p{Ll}{0,15}){1,4}\s*\(\s*\d{1,3}\s*tuổi(?:\s*,\s*(?:trú|quê|ngụ)[^)]*)?\)/gu, '[CA_NHAN] (đã ẩn thông tin cư trú)')
    .replace(/\b(bị can|bị cáo|nghi phạm|đối tượng|nạn nhân|bắt giữ|bắt tạm giam|khởi tố|tuyên phạt)\s+\p{Lu}\p{Ll}{0,15}(?:\s+\p{Lu}\p{Ll}{0,15}){1,4}\b/gu, '$1 [CA_NHAN]')
    .replace(/\b(?:ông|bà|anh|chị|em)\s+\p{Lu}(?:\.\p{Lu})+\.?(?=\s|[,.()]|$)/gu, 'nạn nhân')
    .replace(/\(\s*\d{1,3}\s*tuổi\s*,\s*(?:trú|quê|ngụ)[^)]+\)/giu, '(đã ẩn nơi cư trú)')
    .replace(/\b(?:trú\s+(?:tại|ở)|thường trú\s+(?:tại|ở)|ngụ\s+(?:tại|ở)?)\s+(?:tổ dân phố|thôn|xóm|khu phố|ấp|bản|phường|xã|P\.|X\.)[^,.;)]+(?:,\s*[^,.;)]+){0,3}/giu, 'trú tại [DIA_CHI]')
    .replace(/\b(?:ông|bà|anh|chị|em)\s+\p{Lu}\.(?=\s|[,.]|$)/gu, 'nạn nhân')
    .replace(/\s+/g, ' ')
    .trim();
  // Tránh khẳng định "An toàn" / "Safe" đứng độc lập ngoài trích dẫn "tài khoản an toàn" của kẻ gian.
  out = out.replace(/\b(hoàn toàn an toàn|đảm bảo an toàn|100%\s*safe|completely safe)\b/gi, '[cần kiểm chứng]');
  return out;
}

/** Chấm điểm độ liên quan tới thủ đoạn lừa đảo người dùng cuối / an toàn số để lọc bỏ tin hình sự đời sống ngoài phạm vi. */
function laTinThuDoanLienQuan(item, lang = 'vi') {
  const txt = `${item?.tieuDe || ''} ${item?.tomTat || ''}`;
  if (IRRELEVANT_CRIME_OR_CORP_RE.test(txt)) return false;
  if (item?.loaiNguon === 'ncsc_cert' || /tinnhiemmang|chongluadao|ftc\.gov|ic3\.gov|ncsc\.gov\.uk|cyber\.gov\.au/i.test(item?.lienKet || '')) {
    return true;
  }
  const f = boDau(txt.toLowerCase());
  if (lang === 'vi') {
    return /\b(truc tuyen|khong gian mang|mang xa hoi|qua mang|zalo|telegram|whatsapp|facebook|fanpage|sms|tin nhan|cuoc goi|vneid|otp|sinh trac hoc|phat nguoi|ky nghi|dat phong|ve xe|ve may bay|ve concert|shipper|giao hang|viec nhe|cong tac vien|tien ao|tien so|ma doc|deepfake|sim farm|phone farm|san ma giam gia|binh chon|nghe nhac|gia danh|mao danh|tai khoan ngan hang|chuyen khoan|duong link|app gia|phan mem|loa thanh toan|email gia mao|trao thuong|trung thuong|vay tien|lua dao|chiem doat)\b/.test(f);
  }
  return /\b(scam|scams|scammer|phishing|smishing|vishing|quishing|spoofing|impersonat|deepfake|sextortion|identity theft|gift card|wire transfer|romance|tech support|robocall|passcode|otp|fake app|account takeover|money mule|credential|social engineering|pig butchering|crypto|investment fraud|offering fraud|ponzi|sim swap|qr code|toll|tax refund|ezpass|geek squad|task scam|job scam|charity scam|payment fraud|hijack bank|remote access|recovery scam|check fraud|fake invoice|malware|spyware|business email compromise|bec|sec charges.*fraud|fraud scheme)\b/.test(f);
}

/** Ánh xạ văn bản sang `ho` kịch bản chuẩn và danh sách tín hiệu hợp lệ (`signal-registry.js`). */
function phanLoaiHoVaTinHieu(text, lang = 'vi') {
  const folded = boDau(String(text || '').toLowerCase());
  const signals = new Set();
  let ho = lang === 'en' ? 'scam_advisory' : 'canh_bao_thu_doan';

  if (/\b(bat coc online|tu cach ly|tien chuoc)\b/.test(folded)) {
    ho = 'bat_coc_online';
    signals.add('ID_AUTHORITY_IMPERSONATION');
    signals.add('MAN_ISOLATION');
    signals.add('MAN_FEAR_THREAT');
    signals.add('FIN_TRANSFER_REQUEST');
  } else if (/\b(phat nguoi|vi pham giao thong|csgt|canh sat giao thong)\b/.test(folded)) {
    ho = 'phat_nguoi';
    signals.add('ID_AUTHORITY_IMPERSONATION');
    signals.add('WEB_BRAND_DOMAIN_MISMATCH');
  } else if (/\b(vneid|dinh danh dien tu|dinh danh muc)\b/.test(folded)) {
    ho = 'vneid';
    signals.add('ID_AUTHORITY_IMPERSONATION');
    signals.add('DEV_INSTALL_APK_UNKNOWN');
  } else if (/\b(quishing|ma qr|qr code)\b/.test(folded)) {
    ho = 'qr_app_doc_chia_se_man_hinh';
    signals.add('CRED_BANK_LOGIN');
    signals.add('WEB_BRAND_DOMAIN_MISMATCH');
  } else if (/\b(binh chon|nghe nhac online|viec nhe luong cao|cong tac vien|don hang ao|task scam|job scam|seasonal work)\b/.test(folded)) {
    ho = lang === 'en' ? 'task_job_scam' : 'viec_nhe_luong_cao';
    signals.add('OFF_EASY_MONEY_TASK');
    signals.add('FIN_TRANSFER_REQUEST');
  } else if (/\b(ho tro lay lai tien|lay lai tien|thu hoi von|recovery scam)\b/.test(folded)) {
    ho = lang === 'en' ? 'recovery_scam' : 'lay_lai_tien';
    signals.add('ID_RECOVERY_SUPPORT_IMPERSONATION');
    signals.add('FIN_RECOVERY_FEE');
  } else if (/\b(so huu ky nghi|hop dong ky nghi|ky nghi du lich|mua ban ky nghi)\b/.test(folded)) {
    ho = 'so_huu_ky_nghi';
    signals.add('FIN_ADVANCE_FEE');
    signals.add('MAN_URGENCY');
  } else if (/\b(shipper|giao hang|nhan nham|usps|evri|dhl|customs fee|parcel|delivery)\b/.test(folded)) {
    ho = lang === 'en' ? 'delivery_customs_fee' : 'gia_danh_giao_hang';
    signals.add('ID_DELIVERY_IMPERSONATION');
    signals.add('FIN_TRANSFER_REQUEST');
  } else if (/\b(dat phong|khach san|du lich|ve may bay|ve xe|concert|fanpage gia mao|rental|ticket|phao hoa)\b/.test(folded)) {
    ho = 'lua_coc_dat_cho';
    signals.add('FIN_ADVANCE_FEE');
    signals.add('WEB_BRAND_DOMAIN_MISMATCH');
  } else if (/\b(bay tinh|tinh online|lua tinh cam|pig butchering|romance|whatsapp|lam quen|gia gai)\b/.test(folded)) {
    ho = lang === 'en' ? 'romance_scam' : 'tinh_cam';
    signals.add('FIN_CRYPTO_TRANSFER');
    signals.add('MAN_COVER_STORY');
  } else if (/\b(sim swap|sim-swap|sim farm|phone farm|khoa sim|chuyen doi esim)\b/.test(folded)) {
    ho = lang === 'en' ? 'account_takeover' : 'cuop_sim';
    signals.add('DEV_SIM_SWAP_ESIM');
  } else if (/\b(dau tu|tien ao|tien so|crypto|cryptocurrency|investment|chung khoan|san thuong mai|ma giam gia)\b/.test(folded)) {
    ho = lang === 'en' ? 'crypto_investment' : 'dau_tu';
    signals.add('FIN_CRYPTO_TRANSFER');
    signals.add('OFF_GUARANTEED_PROFIT');
  } else if (/\b((?:gia danh|mao danh|tu xung|xung danh)\s+(?:bo\s+)?(?:cong an|canh sat|toa an|vien kiem sat|co quan chuc nang|thue)|impersonating\s+(?:police|government|irs|hmrc|officer))\b/.test(folded)) {
    ho = lang === 'en' ? 'authority_impersonation' : 'gia_danh_cong_an';
    signals.add('ID_AUTHORITY_IMPERSONATION');
    signals.add('MAN_FEAR_THREAT');
  } else if (/\b(ngan hang|sinh trac hoc|bank|banking|the tin dung|chrome extension.*bank|payment fraud)\b/.test(folded)) {
    ho = lang === 'en' ? 'bank_impersonation' : 'gia_danh_ngan_hang';
    signals.add('ID_BANK_IMPERSONATION');
    signals.add('CRED_BANK_LOGIN');
  } else if (/\b(deepfake|ma doc|trojan|spyware|ransomware|geek squad|remote access|anydesk|teamviewer|cai dat.*phan mem|apk)\b/.test(folded)) {
    ho = lang === 'en' ? 'tech_support' : 'chiem_quyen_thiet_bi';
    signals.add('DEV_REMOTE_CONTROL_APP');
    signals.add('DEV_INSTALL_APK_UNKNOWN');
  } else if (/\b(charity|quyen gop|tu thien)\b/.test(folded)) {
    ho = 'charity_scam';
    signals.add('FIN_TRANSFER_REQUEST');
    signals.add('MAN_URGENCY');
  } else if (/\b(small business|mua ban|shop|doanh nghiep|bec|business email compromise|hoa don|lap 3 cong ty|lap doanh nghiep)\b/.test(folded)) {
    ho = lang === 'en' ? 'bec_invoice_scam' : 'chiem_doat_danh_tinh';
    signals.add('FIN_TRANSFER_REQUEST');
  }

  if (/\b(otp|ma xac thuc|mat khau|passcode|password|pin|cvv)\b/.test(folded)) {
    signals.add('CRED_OTP_SHARE');
  }
  if (/\b(link|duong dan|website|trang web|url|phishing|domain)\b/.test(folded)) {
    signals.add('WEB_BRAND_DOMAIN_MISMATCH');
  }

  return {
    ho,
    tinHieuLienQuan: [...signals].filter((s) => laTinHieu(s)),
  };
}

function uocLuongKenhVaMucDo(text, ho, lang = 'vi', isQuote = false) {
  const folded = boDau(String(text || '').toLowerCase());
  let kenh = 'khac';
  if (/\b(zalo)\b/.test(folded)) kenh = 'zalo';
  else if (/\b(telegram)\b/.test(folded)) kenh = 'telegram';
  else if (/\b(whatsapp)\b/.test(folded)) kenh = 'whatsapp';
  else if (/\b(facebook|fanpage)\b/.test(folded)) kenh = 'facebook';
  else if (/\b(cuoc goi|goi dien|vishing|phone call|caller|robocall)\b/.test(folded)) kenh = 'goi_dien';
  else if (/\b(sms|tin nhan|smishing|text message)\b/.test(folded)) kenh = 'sms';
  else if (/\b(email|gmail|phishing email)\b/.test(folded)) kenh = 'email';
  else if (/\b(website|web gia|link|duong dan|chrome extension|app gia|apk)\b/.test(folded)) kenh = 'web';

  const coHanhDongCao = isQuote && /\b(yeu cau.*(?:chuyen|nap|dong phi|cai dat|nhap otp|gui ma|bam link|dang nhap)|bat.*(?:chuyen tien|cai dat|doc otp)|chuyen khoan ngay|gui ma otp|nhap.*otp|cai dat.*(?:apk|phan mem|dich vu cong)|send.*(?:gift card|money|wire|crypto)|click.*link.*(?:verify|login|password)|enter.*(?:password|passcode|otp)|transfer.*money|install.*app)\b/.test(folded);
  const mucDo = coHanhDongCao ? 'CAO' : 'NGHI_NGO';

  return { kenh, muc_do: mucDo, toi_da: 'CAO', ho, ngon_ngu: lang };
}

/** Chọn đoạn/câu trích dẫn thực tế mô tả chiêu trò từ bài báo đã fetch. */
function chonMoTaThuDoanTuBai(parsedArticle, fallbackTitle, fallbackSummary) {
  for (const q of parsedArticle?.quotes || []) {
    const cleanQ = lamSachVaKhuPii(q);
    if (cleanQ.length >= 45 && !/\b(an toàn|safe)\b/i.test(cleanQ)) {
      return { text: catTheoRanhGioi(cleanQ, 320, true), isQuote: true };
    }
  }
  const cleanParas = (parsedArticle?.paragraphs || []).filter((p) => {
    if (BOILERPLATE_PARA_RE.test(p) || IRRELEVANT_CRIME_OR_CORP_RE.test(p)) return false;
    return !/\b(take unpaid roles|essential cookies|internet storm center|promote competition and protect)\b/i.test(p);
  });
  const candidates = cleanParas.filter((p) => {
    const f = boDau(p.toLowerCase());
    return /\b(thu doan|doi tuong|ke gian|mao danh|gia danh|lua dao|chiem doat|duong dan|otp|chuyen khoan|scam|scammer|fraud|phishing|impersonat|victim|malicious|redirect|fake|passcode|hijack|posing as|steal)\b/.test(f);
  });
  const cleanSummary = BOILERPLATE_PARA_RE.test(fallbackSummary || '') ? '' : (fallbackSummary || '');
  const usedParagraph = candidates[0] || cleanParas[0];
  const chosen = usedParagraph || cleanSummary || fallbackTitle;
  const daCatTuRss = !usedParagraph && Boolean(cleanSummary) && cleanSummary.length >= 210;
  return {
    text: catTheoRanhGioi(lamSachVaKhuPii(chosen), 340, daCatTuRss),
    isQuote: false,
  };
}

function chuanHoaNgayIso(item, parsedArticle) {
  if (parsedArticle?.ngayDang && /^\d{4}-\d{2}-\d{2}$/.test(parsedArticle.ngayDang)) {
    return parsedArticle.ngayDang;
  }
  if (Number.isFinite(item?.luc)) {
    try {
      return new Date(item.luc).toISOString().slice(0, 10);
    } catch { /* ignore */ }
  }
  return new Date().toISOString().slice(0, 10);
}

/** Xây dựng danh sách JSONL hợp lệ cho `eval/bao-chi/*.jsonl` từ các bài đã crawl. */
function taoDongEvalBaoChi({ id, item, parsedArticle, lang }) {
  const { text, isQuote } = chonMoTaThuDoanTuBai(parsedArticle, item.tieuDe, item.tomTat);
  const cleanTitle = lamSachVaKhuPii(item.tieuDe);
  const noiDung = text.length >= 30 ? text : cleanTitle;
  const fullContext = `${cleanTitle} ${noiDung}`;
  const { ho } = phanLoaiHoVaTinHieu(fullContext, lang);
  const { kenh, muc_do, toi_da } = uocLuongKenhVaMucDo(fullContext, ho, lang, isQuote);
  const ngayDang = chuanHoaNgayIso(item, parsedArticle);

  return {
    id,
    ho,
    kenh,
    ngon_ngu: lang,
    noi_dung: noiDung,
    muc_do,
    toi_da,
    nguon: 'bao_chi',
    url: item.lienKet,
    ngay_dang: ngayDang,
    ghi_chu: `${item.nguon}; ${isQuote ? 'trích dẫn thủ đoạn từ bài gốc' : 'mô tả thủ đoạn trích từ nguồn công khai đã khử PII'}: ${cleanTitle}`.slice(0, 240),
  };
}

/** Xây dựng một mục trong `backend/data/threats-crawled-catalog.json`. */
function taoMucCatalogThuDoan({ id, item, parsedArticle, lang, crawledAt }) {
  const cleanTitle = lamSachVaKhuPii(item.tieuDe);
  const { text } = chonMoTaThuDoanTuBai(parsedArticle, cleanTitle, item.tomTat);
  const fullContext = `${cleanTitle} ${text}`;
  const { ho, tinHieuLienQuan } = phanLoaiHoVaTinHieu(fullContext, lang);

  return {
    id,
    ngonNgu: lang,
    maThuDoan: ho,
    coQuanNguon: item.nguon,
    loaiNguon: item.loaiNguon || 'bao_chi',
    ngayCongBo: chuanHoaNgayIso(item, parsedArticle),
    tieuDe: catTheoRanhGioi(cleanTitle, 200),
    tomTatThuDoan: catTheoRanhGioi(text || cleanTitle, 320),
    tinHieuLienQuan,
    sourceUrl: item.lienKet,
    crawledAt,
  };
}

async function thuThapRssTheoNgonNgu(nguonList, filterRegex, { fetchFn = globalThis.fetch, log = console } = {}) {
  const results = [];
  const stats = [];

  await Promise.all(nguonList.map(async (src) => {
    let usedUa = UA_DEFAULT;
    try {
      let fetched;
      try {
        fetched = await fetchAnToan(src.rss, {
          fetchFn,
          maxBytes: MAX_PAGE_BYTES,
          userAgent: usedUa,
          maxRedirects: 0,
        });
      } catch (err) {
        if (err?.status === 403 || err?.name === 'AbortError' || err?.name === 'TimeoutError') {
          usedUa = UA_BROWSER;
          fetched = await fetchAnToan(src.rss, {
            fetchFn,
            maxBytes: MAX_PAGE_BYTES,
            userAgent: usedUa,
            maxRedirects: 0,
          });
        } else {
          throw err;
        }
      }
      const parsed = bocFeed(fetched.text, src.ten, { loai: src.loai });
      const filtered = parsed.filter((item) => {
        const titleFolded = boDau(String(item.tieuDe || '').toLowerCase());
        const fullFolded = boDau(`${item.tieuDe} ${item.tomTat || ''}`.toLowerCase());
        return filterRegex.test(titleFolded) || (src.loai === 'ncsc_cert' && filterRegex.test(fullFolded));
      });
      stats.push({ name: src.ten, url: src.rss, status: fetched.status, totalItems: parsed.length, scamItems: filtered.length });
      results.push(...filtered);
    } catch (e) {
      stats.push({ name: src.ten, url: src.rss, status: e?.status || 'ERR', error: e.message, totalItems: 0, scamItems: 0 });
      log.warn?.(`[crawl] Bỏ qua nguồn ${src.ten} (${src.rss}): ${e.message}`);
    }
  }));

  return { items: results, stats };
}

async function thuThapHtmlChinhThuc({ fetchFn = globalThis.fetch, log = console } = {}) {
  const items = [];
  const enItems = [];
  const stats = [];
  const enStats = [];

  for (let page = 1; page <= 10; page += 1) {
    const url = page === 1
      ? 'https://tinnhiemmang.vn/canh-bao-lua-dao'
      : `https://tinnhiemmang.vn/canh-bao-lua-dao?page=${page}`;
    const name = page === 1 ? 'TinNhiemMang.vn (NCSC)' : `TinNhiemMang.vn (Page ${page})`;
    try {
      const fetched = await fetchAnToan(url, { fetchFn, userAgent: UA_BROWSER, maxBytes: MAX_PAGE_BYTES });
      const parsed = parseTinNhiemMangHtml(fetched.text, url);
      stats.push({ name, url, status: fetched.status, scamItems: parsed.length });
      if (parsed.length === 0) break;
      items.push(...parsed);
    } catch (e) {
      stats.push({ name, url, status: e?.status || 'ERR', error: e.message, scamItems: 0 });
      log.warn?.(`[crawl] Bỏ qua cổng HTML ${name}: ${e.message}`);
      break;
    }
  }

  try {
    const bcaUrl = 'https://bocongan.gov.vn/chuyen-muc/canh-bao-lua-dao';
    const fetched = await fetchAnToan(bcaUrl, { fetchFn, userAgent: UA_BROWSER, maxBytes: MAX_PAGE_BYTES });
    const parsed = parseBoconganHtml(fetched.text, bcaUrl);
    stats.push({ name: 'Cổng TTĐT Bộ Công an', url: bcaUrl, status: fetched.status, scamItems: parsed.length });
    items.push(...parsed);
  } catch (e) {
    stats.push({ name: 'Cổng TTĐT Bộ Công an', url: 'https://bocongan.gov.vn/chuyen-muc/canh-bao-lua-dao', status: e?.status || 'ERR', error: e.message, scamItems: 0 });
    log.warn?.(`[crawl] Bỏ qua cổng HTML Cổng TTĐT Bộ Công an: ${e.message}`);
  }

  for (let page = 0; page <= 2; page += 1) {
    const url = page === 0
      ? 'https://consumer.ftc.gov/consumer-alerts'
      : `https://consumer.ftc.gov/consumer-alerts?page=${page}`;
    const name = page === 0 ? 'FTC Consumer Alerts (HTML)' : `FTC Consumer Alerts (Page ${page})`;
    try {
      const fetched = await fetchAnToan(url, { fetchFn, userAgent: UA_BROWSER, maxBytes: MAX_PAGE_BYTES });
      const parsed = parseFtcConsumerAlertsHtml(fetched.text, url);
      enStats.push({ name, url, status: fetched.status, scamItems: parsed.length });
      if (parsed.length === 0) break;
      enItems.push(...parsed);
    } catch (e) {
      enStats.push({ name, url, status: e?.status || 'ERR', error: e.message, scamItems: 0 });
      log.warn?.(`[crawl] Bỏ qua cổng HTML ${name}: ${e.message}`);
      break;
    }
  }

  return { items, enItems, stats, enStats };
}

/** Đọc luồng blocklist theo từng dòng để quét file 5–11MB mà không giữ toàn bộ file trong RAM. */
async function streamBlocklistAnToan(url, {
  fetchFn = globalThis.fetch,
  maxBytes = MAX_BLOCKLIST_BYTES,
  timeoutMs = 20000,
  maxRedirects = 2,
  onLine,
} = {}) {
  let current = url;
  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    let parsed;
    try { parsed = new URL(current); } catch { throw new Error(`invalid_url:${current}`); }
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      throw new Error(`disallowed_scheme_or_auth:${current}`);
    }
    const host = parsed.hostname.toLowerCase();
    if (!TRUSTED_CRAWL_HOSTS.has(host)) {
      throw new Error(`untrusted_crawl_host:${host}`);
    }

    const ac = new AbortController();
    const timer = setTimeout(() => {
      const te = new Error(`timeout:${timeoutMs}`);
      te.name = 'TimeoutError';
      ac.abort(te);
    }, timeoutMs);
    timer.unref?.();

    try {
      const res = await fetchFn(current, {
        redirect: 'manual',
        signal: ac.signal,
        headers: { 'user-agent': UA_DEFAULT, accept: 'text/plain,application/json,*/*' },
      });

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers?.get?.('location');
        ac.abort();
        if (!loc || hop === maxRedirects) throw new Error(`redirect_blocked:${res.status}`);
        current = new URL(loc, current).toString();
        continue;
      }
      if (!res.ok) {
        ac.abort();
        const err = new Error(`http_${res.status}`);
        err.status = res.status;
        throw err;
      }

      if (res?.body && typeof res.body.getReader === 'function' && onLine) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let leftover = '';
        let total = 0;
        let lineCount = 0;
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const buf = Buffer.isBuffer(value) ? value : Buffer.from(value);
            total += buf.byteLength;
            if (total > maxBytes) {
              ac.abort();
              throw new Error(`stream_too_large:${total}`);
            }
            leftover += decoder.decode(buf, { stream: true });
            let nlIdx;
            while ((nlIdx = leftover.indexOf('\n')) !== -1) {
              const line = leftover.slice(0, nlIdx);
              leftover = leftover.slice(nlIdx + 1);
              lineCount += 1;
              onLine(line, lineCount);
            }
          }
          leftover += decoder.decode();
          if (leftover.trim()) {
            lineCount += 1;
            onLine(leftover, lineCount);
          }
        } finally {
          if (typeof reader.releaseLock === 'function') {
            try { reader.releaseLock(); } catch { /* ignore */ }
          }
        }
        return { url: current, status: res.status, streamedLines: lineCount, text: null };
      }

      const text = await docStreamGioiHan(res, maxBytes, ac);
      return { url: current, status: res.status, streamedLines: 0, text };
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error('too_many_redirects');
}

function layMauDeu(arr, limit) {
  if (!Array.isArray(arr) || limit <= 0) return [];
  if (arr.length <= limit) return arr;
  const step = arr.length / limit;
  const out = [];
  for (let i = 0; i < limit; i += 1) {
    out.push(arr[Math.min(arr.length - 1, Math.floor(i * step))]);
  }
  return out;
}

function tangDem(map, key, delta = 1) {
  if (!key) return;
  map.set(key, (map.get(key) || 0) + delta);
}

function topTuMap(map, limit = 30) {
  return [...map.entries()]
    .sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0]))
    .slice(0, limit);
}

function taoBoTichLuyChiBao() {
  return {
    totalRawCandidatesScanned: 0,
    totalStandaloneScanned: 0,
    totalSharedSubdomainsScanned: 0,
    tldCounts: new Map(),
    standaloneTldCounts: new Map(),
    sharedRootCounts: new Map(),
    brandCounts: new Map(),
    brandGroups: new Map(),
    tokenCounts: new Map(),
    categoryCounts: new Map(),
    cryptoTotalScanned: 0,
    cryptoTldCounts: new Map(),
    cryptoSharedRootCounts: new Map(),
    cryptoTokenCounts: new Map(),
    cryptoCompoundCounts: new Map(),
  };
}

function ghiNhanChiBaoMien(acc, entry, sourceName, precomputedCategory = null) {
  const domain = entry.domain;
  const isCryptoSource = /metamask|scamsniffer|polkadot/i.test(sourceName);
  const category = precomputedCategory || (entry.priorityBrand
    ? phanLoaiNhomMien(domain, sourceName)
    : (isCryptoSource ? 'crypto_drainer' : 'general_phish'));

  acc.totalRawCandidatesScanned += 1;
  if (entry.kind === 'standalone') {
    acc.totalStandaloneScanned += 1;
    tangDem(acc.standaloneTldCounts, entry.tld);
  } else if (entry.kind === 'sharedSubdomain') {
    acc.totalSharedSubdomainsScanned += 1;
    tangDem(acc.sharedRootCounts, entry.root);
  }

  tangDem(acc.tldCounts, entry.tld);
  tangDem(acc.categoryCounts, category);

  if (entry.priorityBrand) {
    for (const def of BRAND_INDICATOR_DEFS) {
      if (def.re.test(domain)) {
        tangDem(acc.brandCounts, def.brand);
        acc.brandGroups.set(def.brand, def.group);
      }
    }
  }

  const labelPart = entry.kind === 'sharedSubdomain' && entry.root
    ? domain.slice(0, Math.max(0, domain.length - entry.root.length - 1))
    : domain.split('.').slice(0, -1).join('.');
  const rawTokens = labelPart.split(/[.-]+/).filter((t) => t.length >= 2 && t.length <= 24);
  const seenTokens = new Set();
  for (const tok of rawTokens) {
    if (INDICATOR_TRACKED_TOKEN_SET.has(tok) && !seenTokens.has(tok)) {
      seenTokens.add(tok);
      tangDem(acc.tokenCounts, tok);
    }
  }

  if (category === 'crypto_drainer' || isCryptoSource) {
    acc.cryptoTotalScanned += 1;
    tangDem(acc.cryptoTldCounts, entry.tld);
    if (entry.kind === 'sharedSubdomain' && entry.root) {
      tangDem(acc.cryptoSharedRootCounts, entry.root);
    }
    for (const tok of seenTokens) {
      tangDem(acc.cryptoTokenCounts, tok);
    }
    if (rawTokens.length >= 2) {
      for (let i = 0; i < rawTokens.length - 1; i += 1) {
        const a = rawTokens[i];
        const b = rawTokens[i + 1];
        if (INDICATOR_TRACKED_TOKEN_SET.has(a) && INDICATOR_TRACKED_TOKEN_SET.has(b) && a !== b) {
          tangDem(acc.cryptoCompoundCounts, `${a}-${b}`);
        }
      }
    }
  }
}

function taoThongKeChiBaoPhishing(acc, { standaloneEntries, sharedEntries, sourceStats, crawledAt }) {
  const total = Math.max(1, acc.totalRawCandidatesScanned);
  const totalShared = Math.max(1, acc.totalSharedSubdomainsScanned);
  const totalCrypto = Math.max(1, acc.cryptoTotalScanned);

  const sampledBrandCounts = new Map();
  const sampledCategoryCounts = new Map();
  for (const e of [...standaloneEntries, ...sharedEntries]) {
    tangDem(sampledCategoryCounts, e.category || 'general_phish');
    if (e.brandPriority) {
      for (const def of BRAND_INDICATOR_DEFS) {
        if (def.re.test(e.domain)) tangDem(sampledBrandCounts, def.brand);
      }
    }
  }

  const totalStandalone = Math.max(1, acc.totalStandaloneScanned);
  const topAbusedTlds = topTuMap(acc.tldCounts, 40).map(([tld, count]) => ({
    tld,
    count,
    sharePct: Number(((count * 100) / total).toFixed(2)),
    inCurrentRiskyTlds: EXISTING_RISKY_TLDS.has(tld),
  }));

  const topAbusedStandaloneTlds = topTuMap(acc.standaloneTldCounts, 40).map(([tld, count]) => ({
    tld,
    count,
    sharePct: Number(((count * 100) / totalStandalone).toFixed(2)),
    inCurrentRiskyTlds: EXISTING_RISKY_TLDS.has(tld),
  }));

  const topSharedHostingRoots = topTuMap(acc.sharedRootCounts, 30).map(([root, count]) => ({
    root,
    count,
    sharePct: Number(((count * 100) / totalShared).toFixed(2)),
  }));

  const topImpersonatedBrands = topTuMap(acc.brandCounts, 45).map(([brand, count]) => ({
    brand,
    group: acc.brandGroups.get(brand) || 'other',
    corpusCount: count,
    sampledCount: sampledBrandCounts.get(brand) || 0,
  }));

  const recurringPhishingTokens = topTuMap(acc.tokenCounts, 50).map(([token, count]) => ({
    token,
    count,
    sharePct: Number(((count * 100) / total).toFixed(2)),
  }));

  const newlySurgingTlds = topAbusedStandaloneTlds
    .filter((t) => !t.inCurrentRiskyTlds && !['com', 'net', 'org', 'info', 'io', 'co', 'de', 'uk', 'fr', 'pl', 'ru', 'br', 'au', 'ca', 'jp', 'vn', 'in', 'it', 'es', 'nl', 'eu', 'ch', 'se', 'be', 'at', 'cz', 'ro', 'tr', 'id', 'my', 'sg', 'ph', 'th', 'kr', 'tw', 'hk', 'mx', 'ar', 'cl', 'za', 'nz', 'us', 'me', 'tv', 'ai', 'app', 'dev'].includes(t.tld))
    .slice(0, 15);

  return {
    phienBan: PHISHING_SNAPSHOT_VERSION,
    generatedAt: crawledAt,
    policyNote: 'Computed strictly from public open threat-intel feeds without connecting to target phishing domains (§6.8, §6.9). Zero PII stored.',
    corpusStats: {
      totalRawCandidatesScanned: acc.totalRawCandidatesScanned,
      totalStandaloneScanned: acc.totalStandaloneScanned,
      totalSharedSubdomainsScanned: acc.totalSharedSubdomainsScanned,
      uniqueSampledStandalone: standaloneEntries.length,
      uniqueSampledSharedSubdomains: sharedEntries.length,
      liveFeedCount: sourceStats.filter((s) => s.status === 200).length,
      feedBreakdown: sourceStats,
    },
    categoryDistribution: {
      corpusScanned: Object.fromEntries(topTuMap(acc.categoryCounts, 20)),
      sampledDataset: Object.fromEntries(topTuMap(sampledCategoryCounts, 20)),
    },
    topAbusedTlds,
    topAbusedStandaloneTlds,
    topSharedHostingRoots,
    topImpersonatedBrands,
    vnImpersonatedBrands: topImpersonatedBrands.filter((b) => b.group === 'vn'),
    recurringPhishingTokens,
    cryptoDrainerPatterns: {
      totalScanned: acc.cryptoTotalScanned,
      sampledStandalone: standaloneEntries.filter((e) => e.category === 'crypto_drainer').length,
      sampledSharedSubdomains: sharedEntries.filter((e) => e.category === 'crypto_drainer').length,
      topTlds: topTuMap(acc.cryptoTldCounts, 20).map(([tld, count]) => ({
        tld,
        count,
        sharePct: Number(((count * 100) / totalCrypto).toFixed(2)),
      })),
      topSharedRoots: topTuMap(acc.cryptoSharedRootCounts, 15).map(([root, count]) => ({ root, count })),
      topTokens: topTuMap(acc.cryptoTokenCounts, 30).map(([token, count]) => ({ token, count })),
      topCompoundBigrams: topTuMap(acc.cryptoCompoundCounts, 25).map(([pattern, count]) => ({ pattern, count })),
    },
    recommendationsForRuleSynthesizer: {
      surgingCandidateRiskyTlds: newlySurgingTlds.map((t) => t.tld),
      topAbusedPaaSPlatforms: topSharedHostingRoots.slice(0, 12).map((r) => r.root),
      topCryptoDrainerTokens: topTuMap(acc.cryptoTokenCounts, 15).map(([token]) => token),
      topPhishingActionTokens: recurringPhishingTokens.slice(0, 20).map((t) => t.token),
    },
  };
}

async function thuThapMienPhishing({
  fetchFn = globalThis.fetch,
  maxStandalone = 12000,
  maxSharedSubdomains = 1500,
  log = console,
} = {}) {
  const feeds = [
    { name: 'OpenPhish', url: 'https://openphish.com/feed.txt', format: 'lines', maxBytes: MAX_PAGE_BYTES, maxRedirects: 2, fresh: true, timeoutMs: 15000, stride: 1, priorityCap: 700, generalCap: 700, sharedCap: 400 },
    { name: 'PhishStats', url: 'https://api.phishstats.info/api/phishing?_sort=-id&_size=100', format: 'json', maxBytes: MAX_PAGE_BYTES, maxRedirects: 1, fresh: true, timeoutMs: 15000, stride: 1, priorityCap: 250, generalCap: 250, sharedCap: 120 },
    { name: 'Phishing.Database (New Today)', url: 'https://raw.githubusercontent.com/mitchellkrogza/Phishing.Database/master/phishing-domains-NEW-today.txt', format: 'lines', maxBytes: MAX_PAGE_BYTES, maxRedirects: 1, fresh: true, timeoutMs: 20000, stride: 1, priorityCap: 400, generalCap: 400, sharedCap: 150 },
    { name: 'URLhaus (Abuse.ch)', url: 'https://urlhaus.abuse.ch/downloads/hostfile/', format: 'lines', maxBytes: MAX_BLOCKLIST_BYTES, maxRedirects: 1, fresh: true, timeoutMs: 25000, stride: 4, priorityCap: 500, generalCap: 500, sharedCap: 150 },
    { name: 'CERT.PL', url: 'https://hole.cert.pl/domains/v2/domains.txt', format: 'lines', maxBytes: MAX_BLOCKLIST_BYTES, maxRedirects: 1, fresh: false, timeoutMs: 35000, stride: 18, priorityCap: 550, generalCap: 500, sharedCap: 150 },
    { name: 'BlocklistProject (Phishing)', url: 'https://blocklistproject.github.io/Lists/phishing.txt', format: 'lines', maxBytes: MAX_BLOCKLIST_BYTES, maxRedirects: 1, fresh: false, timeoutMs: 35000, stride: 25, priorityCap: 500, generalCap: 450, sharedCap: 150 },
    { name: 'BlocklistProject (Scam)', url: 'https://blocklistproject.github.io/Lists/scam.txt', format: 'lines', maxBytes: MAX_BLOCKLIST_BYTES, maxRedirects: 1, fresh: false, timeoutMs: 25000, stride: 3, priorityCap: 350, generalCap: 400, sharedCap: 100 },
    { name: 'BlocklistProject (Fraud)', url: 'https://blocklistproject.github.io/Lists/fraud.txt', format: 'lines', maxBytes: MAX_BLOCKLIST_BYTES, maxRedirects: 1, fresh: false, timeoutMs: 35000, stride: 20, priorityCap: 480, generalCap: 450, sharedCap: 120 },
    { name: 'Phishing.Database (Active)', url: 'https://raw.githubusercontent.com/Phishing-Database/Phishing.Database/master/phishing-domains-ACTIVE.txt', format: 'lines', maxBytes: MAX_BLOCKLIST_BYTES, maxRedirects: 1, fresh: false, timeoutMs: 45000, stride: 45, priorityCap: 550, generalCap: 500, sharedCap: 150 },
    { name: 'PhishingArmy', url: 'https://phishing.army/download/phishing_army_blocklist.txt', format: 'lines', maxBytes: MAX_BLOCKLIST_BYTES, maxRedirects: 1, fresh: false, timeoutMs: 35000, stride: 20, priorityCap: 500, generalCap: 450, sharedCap: 140 },
    { name: 'HaGeZi TIF Mini', url: 'https://raw.githubusercontent.com/hagezi/dns-blocklists/main/domains/tif.mini.txt', format: 'lines', maxBytes: MAX_BLOCKLIST_BYTES, maxRedirects: 1, fresh: false, timeoutMs: 35000, stride: 30, priorityCap: 550, generalCap: 500, sharedCap: 140 },
    { name: 'HaGeZi Fake-Shop', url: 'https://raw.githubusercontent.com/hagezi/dns-blocklists/main/domains/fake.txt', format: 'lines', maxBytes: MAX_BLOCKLIST_BYTES, maxRedirects: 1, fresh: false, timeoutMs: 35000, stride: 30, priorityCap: 550, generalCap: 500, sharedCap: 140 },
    { name: 'DigitalSide Threat-Intel', url: 'https://raw.githubusercontent.com/davidonzo/Threat-Intel/master/lists/latestdomains.txt', format: 'lines', maxBytes: MAX_BLOCKLIST_BYTES, maxRedirects: 1, fresh: false, timeoutMs: 25000, stride: 5, priorityCap: 400, generalCap: 400, sharedCap: 100 },
    { name: 'MetaMask Eth-Phishing-Detect', url: 'https://raw.githubusercontent.com/MetaMask/eth-phishing-detect/main/src/config.json', format: 'json', jsonField: 'blacklist', maxBytes: MAX_BLOCKLIST_BYTES, maxRedirects: 1, fresh: false, timeoutMs: 35000, stride: 18, priorityCap: 550, generalCap: 500, sharedCap: 140 },
    { name: 'ScamSniffer', url: 'https://raw.githubusercontent.com/scamsniffer/scam-database/main/blacklist/domains.json', format: 'json', maxBytes: MAX_BLOCKLIST_BYTES, maxRedirects: 1, fresh: false, timeoutMs: 40000, stride: 45, priorityCap: 600, generalCap: 500, sharedCap: 200 },
    { name: 'Polkadot Phishing', url: 'https://raw.githubusercontent.com/polkadot-js/phishing/master/all.json', format: 'json', jsonField: 'deny', maxBytes: MAX_BLOCKLIST_BYTES, maxRedirects: 1, fresh: false, timeoutMs: 30000, stride: 10, priorityCap: 400, generalCap: 400, sharedCap: 120 },
    { name: 'Scam-Blocklist (Jarelllama)', url: 'https://raw.githubusercontent.com/jarelllama/Scam-Blocklist/main/lists/wildcard_domains/scams.txt', format: 'lines', maxBytes: MAX_BLOCKLIST_BYTES, maxRedirects: 1, fresh: false, timeoutMs: 45000, stride: 60, priorityCap: 550, generalCap: 500, sharedCap: 150 },
    { name: 'ShadowWhisperer (Scam)', url: 'https://raw.githubusercontent.com/ShadowWhisperer/BlockLists/master/Lists/Scam', format: 'lines', maxBytes: MAX_BLOCKLIST_BYTES, maxRedirects: 1, fresh: false, timeoutMs: 25000, stride: 3, priorityCap: 350, generalCap: 400, sharedCap: 80 },
  ];

  const freshMap = new Map();
  const vnPriorityMap = new Map();
  const priorityMap = new Map();
  const standaloneMap = new Map();
  const sharedFreshMap = new Map();
  const sharedPriorityMap = new Map();
  const sharedGeneralPool = [];
  const sourceStats = [];
  const indicatorAcc = taoBoTichLuyChiBao();

  const chonMienPhanBo = (candidates, maxKeep) => {
    const picked = [];
    const seen = new Set();
    const brandCounts = new Map();
    const vnFirst = [];
    const globalRest = [];
    for (const c of candidates) {
      if (PRIORITY_VN_BRAND_RE.test(c.domain)) vnFirst.push(c);
      else globalRest.push(c);
    }
    for (const c of vnFirst) {
      if (picked.length >= maxKeep || seen.has(c.domain)) continue;
      seen.add(c.domain);
      picked.push(c);
    }
    const perBrandCap = 36;
    const remaining = Math.max(0, maxKeep - picked.length);
    for (const c of layMauDeu(globalRest, remaining * 3)) {
      if (picked.length >= maxKeep) break;
      if (seen.has(c.domain)) continue;
      const m = c.domain.match(PRIORITY_GLOBAL_BRAND_RE);
      const brandKey = m ? m[0].replace(/^[.-]+|[.-]+$/g, '').toLowerCase() : 'other';
      const used = brandCounts.get(brandKey) || 0;
      if (used >= perBrandCap) continue;
      brandCounts.set(brandKey, used + 1);
      seen.add(c.domain);
      picked.push(c);
    }
    for (const c of layMauDeu(globalRest, remaining)) {
      if (picked.length >= maxKeep) break;
      if (seen.has(c.domain)) continue;
      seen.add(c.domain);
      picked.push(c);
    }
    return picked;
  };

  for (const f of feeds) {
    let parsedCount = 0;
    let keptPriority = 0;
    let keptStandalone = 0;
    let keptShared = 0;
    let validIdx = 0;
    const sourcePriorityPool = [];
    const sourceGeneralPool = [];
    const sourceSharedPriority = [];
    const sourceSharedGeneral = [];

    const isCryptoFeed = /metamask|scamsniffer|polkadot/i.test(f.name);
    const tiepNhanEntry = (entry) => {
      validIdx += 1;
      const category = entry.priorityBrand
        ? phanLoaiNhomMien(entry.domain, f.name)
        : (isCryptoFeed ? 'crypto_drainer' : 'general_phish');
      ghiNhanChiBaoMien(indicatorAcc, entry, f.name, category);

      if (entry.kind === 'standalone') {
        const rec = {
          domain: entry.domain,
          tld: entry.tld,
          source: f.name,
          category,
          score: entry.score ?? null,
          brandPriority: entry.priorityBrand === true,
        };
        if (category === 'vn_lookalike' && !vnPriorityMap.has(rec.domain)) {
          vnPriorityMap.set(rec.domain, rec);
        }
        if (f.fresh) {
          if (!freshMap.has(rec.domain)) {
            freshMap.set(rec.domain, rec);
            if (rec.brandPriority) keptPriority += 1;
            else keptStandalone += 1;
          }
          return;
        }
        if (rec.brandPriority) {
          if (sourcePriorityPool.length < 24000) sourcePriorityPool.push(rec);
        } else if (validIdx % f.stride === 0 && sourceGeneralPool.length < 6000) {
          sourceGeneralPool.push(rec);
        }
        return;
      }

      if (entry.kind === 'sharedSubdomain') {
        const sRec = {
          domain: entry.domain,
          root: entry.root,
          tld: entry.tld,
          source: f.name,
          category,
          brandPriority: entry.priorityBrand === true,
        };
        if (f.fresh) {
          if (!sharedFreshMap.has(sRec.domain)) {
            sharedFreshMap.set(sRec.domain, sRec);
            keptShared += 1;
          }
        } else if (sRec.brandPriority) {
          if (sourceSharedPriority.length < 6000) sourceSharedPriority.push(sRec);
        } else if (validIdx % 20 === 0 && sourceSharedGeneral.length < 1200) {
          sourceSharedGeneral.push(sRec);
        }
      }
    };

    try {
      let status = 200;
      if (f.format === 'json') {
        const res = await fetchAnToan(f.url, {
          fetchFn,
          maxBytes: f.maxBytes,
          maxRedirects: f.maxRedirects,
          timeoutMs: f.timeoutMs || 25000,
          userAgent: UA_DEFAULT,
        });
        status = res.status;
        const parsed = parsePhishingFeedText(res.text, f.name, { jsonField: f.jsonField || null });
        parsedCount = parsed.length;
        for (const entry of parsed) tiepNhanEntry(entry);
      } else {
        const res = await streamBlocklistAnToan(f.url, {
          fetchFn,
          maxBytes: f.maxBytes,
          maxRedirects: f.maxRedirects,
          timeoutMs: f.timeoutMs || 35000,
          onLine: (line) => {
            const token = trichTokenMienTuDong(line);
            if (!token) return;
            const info = phanLoaiMienPhishing(token);
            if (!info.hopLe) return;
            parsedCount += 1;
            tiepNhanEntry(info);
          },
        });
        status = res.status;
        if (res.text) {
          const parsed = parsePhishingFeedText(res.text, f.name);
          parsedCount = parsed.length;
          for (const entry of parsed) tiepNhanEntry(entry);
        }
      }

      if (!f.fresh) {
        for (const pRec of chonMienPhanBo(sourcePriorityPool, f.priorityCap || 450)) {
          if (!freshMap.has(pRec.domain) && !priorityMap.has(pRec.domain)) {
            priorityMap.set(pRec.domain, pRec);
            keptPriority += 1;
          }
        }
        for (const gRec of layMauDeu(sourceGeneralPool, f.generalCap || 420)) {
          if (!freshMap.has(gRec.domain) && !priorityMap.has(gRec.domain) && !standaloneMap.has(gRec.domain)) {
            standaloneMap.set(gRec.domain, gRec);
            keptStandalone += 1;
          }
        }
        for (const spRec of chonMienPhanBo(sourceSharedPriority, Math.ceil((f.sharedCap || 100) * 0.65))) {
          if (!sharedFreshMap.has(spRec.domain) && !sharedPriorityMap.has(spRec.domain)) {
            sharedPriorityMap.set(spRec.domain, spRec);
            keptShared += 1;
          }
        }
        for (const sgRec of layMauDeu(sourceSharedGeneral, Math.ceil((f.sharedCap || 100) * 0.5))) {
          sharedGeneralPool.push(sgRec);
          keptShared += 1;
        }
      }

      sourceStats.push({
        name: f.name,
        url: f.url,
        status,
        parsedCandidates: parsedCount,
        newPriority: keptPriority,
        newStandalone: keptStandalone,
        newSharedSubdomains: keptShared,
      });
    } catch (e) {
      sourceStats.push({ name: f.name, url: f.url, status: e?.status || 'ERR', error: e.message });
      log.warn?.(`[crawl] Bỏ qua phishing feed ${f.name}: ${e.message}`);
    }
  }

  const combinedMap = new Map();
  // Ưu tiên: (1) VN lookalikes (giới hạn e-commerce shopee/lazada <= 180 để không lấn áp ngân hàng/cơ quan VN),
  // (2) Fresh feeds hôm nay, (3) xen kẽ đều Priority giữa tất cả 14 nguồn, (4) xen kẽ General đa nguồn
  let vnEcomCount = 0;
  for (const [k, v] of vnPriorityMap) {
    if (combinedMap.size >= maxStandalone) break;
    if (/(?:shopee|lazada)/i.test(k)) {
      if (vnEcomCount >= 180) continue;
      vnEcomCount += 1;
    }
    combinedMap.set(k, v);
  }
  for (const [k, v] of freshMap) {
    if (combinedMap.size >= maxStandalone) break;
    if (!combinedMap.has(k)) combinedMap.set(k, v);
  }
  const xenKeTheoNguon = (itemsMap) => {
    const bySource = new Map();
    for (const v of itemsMap.values()) {
      if (!bySource.has(v.source)) bySource.set(v.source, []);
      bySource.get(v.source).push(v);
    }
    const out = [];
    let idx = 0;
    while (true) {
      let added = false;
      for (const list of bySource.values()) {
        if (idx < list.length) {
          out.push(list[idx]);
          added = true;
        }
      }
      if (!added) break;
      idx += 1;
    }
    return out;
  };
  for (const v of xenKeTheoNguon(priorityMap)) {
    if (combinedMap.size >= maxStandalone) break;
    if (!combinedMap.has(v.domain)) combinedMap.set(v.domain, v);
  }
  for (const v of xenKeTheoNguon(standaloneMap)) {
    if (combinedMap.size >= maxStandalone) break;
    if (!combinedMap.has(v.domain)) combinedMap.set(v.domain, v);
  }

  const combinedShared = new Map();
  for (const [k, v] of sharedFreshMap) {
    if (combinedShared.size >= maxSharedSubdomains) break;
    combinedShared.set(k, v);
  }
  for (const v of xenKeTheoNguon(sharedPriorityMap)) {
    if (combinedShared.size >= maxSharedSubdomains) break;
    if (!combinedShared.has(v.domain)) combinedShared.set(v.domain, v);
  }
  for (const sRec of sharedGeneralPool) {
    if (combinedShared.size >= maxSharedSubdomains) break;
    if (!combinedShared.has(sRec.domain)) combinedShared.set(sRec.domain, sRec);
  }

  const standaloneEntries = [...combinedMap.values()].slice(0, maxStandalone);
  const sharedEntries = [...combinedShared.values()].slice(0, maxSharedSubdomains);
  const crawledAt = new Date().toISOString();

  const indicators = taoThongKeChiBaoPhishing(indicatorAcc, {
    standaloneEntries,
    sharedEntries,
    sourceStats,
    crawledAt,
  });

  const phishingData = {
    phienBan: PHISHING_SNAPSHOT_VERSION,
    crawledAt,
    policyNote: 'Extracted strictly from public open threat-intel feeds without fetching target phishing URLs (§6.8). Prioritizes VN lookalikes + fresh live feeds + balanced global bank/postal/toll/crypto-drainer domains and excludes ALLOWLIST_MAC_DINH, .gov/.edu/.mil, benign CDNs/shared roots, IPs, paths, amiprotected.it, and bidvest.',
    sources: sourceStats,
    totalPriorityBrandDomains: standaloneEntries.filter((e) => e.brandPriority).length,
    totalVnLookalikeDomains: standaloneEntries.filter((e) => e.category === 'vn_lookalike').length,
    totalCryptoDrainerDomains: standaloneEntries.filter((e) => e.category === 'crypto_drainer').length,
    totalStandaloneDomains: standaloneEntries.length,
    totalSharedPlatformSubdomains: sharedEntries.length,
    domains: standaloneEntries.map((e) => e.domain),
    subdomainsOnSharedHosts: sharedEntries.map((e) => e.domain),
    entries: standaloneEntries.map((e) => ({ ...e, crawledAt })),
  };

  return { phishingData, indicators };
}

function khuTrungTinTheoLinkHoacTieuDe(items) {
  const seenUrl = new Set();
  const seenTitle = new Set();
  const out = [];
  for (const item of items) {
    const urlKey = String(item.lienKet || '').trim().toLowerCase().replace(/\/$/, '');
    const titleKey = boDau(String(item.tieuDe || '').toLowerCase()).replace(/[^a-z0-9]+/g, ' ').trim();
    if (!urlKey || seenUrl.has(urlKey) || (titleKey && seenTitle.has(titleKey))) continue;
    seenUrl.add(urlKey);
    if (titleKey) seenTitle.add(titleKey);
    out.push(item);
  }
  return out;
}

/** Chọn đa dạng bài theo nguồn để tránh 1 báo chiếm hết danh sách. */
function chonDaDangTheoNguon(items, limit) {
  const bySource = new Map();
  for (const item of items) {
    const key = item.nguon || 'khac';
    if (!bySource.has(key)) bySource.set(key, []);
    bySource.get(key).push(item);
  }
  const selected = [];
  let idx = 0;
  while (selected.length < limit) {
    let added = false;
    for (const list of bySource.values()) {
      if (idx < list.length) {
        selected.push(list[idx]);
        added = true;
        if (selected.length >= limit) break;
      }
    }
    if (!added) break;
    idx += 1;
  }
  return selected;
}

async function lamGiauNoiDungBai(items, { fetchFn = globalThis.fetch, limit = 24, concurrency = 6 } = {}) {
  const picked = chonDaDangTheoNguon(items, limit);
  const enriched = new Map();
  for (let i = 0; i < picked.length; i += concurrency) {
    const batch = picked.slice(i, i + concurrency);
    await Promise.all(batch.map(async (item) => {
      try {
        let res;
        try {
          res = await fetchAnToan(item.lienKet, { fetchFn, userAgent: UA_BROWSER, maxBytes: MAX_PAGE_BYTES, maxRedirects: 1 });
        } catch {
          return;
        }
        if (/\.pdf(?:$|\?)/i.test(res.url)) return;
        const parsed = parseArticleContentHtml(res.text);
        if (parsed.paragraphs.length || parsed.quotes.length || parsed.ngayDang) {
          enriched.set(item.lienKet, parsed);
        }
      } catch { /* giữ fallback RSS title + summary */ }
    }));
  }
  return { picked, enriched };
}

function locTrungNoiDungVaDanhSo(rows, prefixId) {
  const seenText = new Set();
  const out = [];
  for (const row of rows) {
    const key = boDau(String(row.noi_dung || '').toLowerCase()).replace(/[^a-z0-9]+/g, ' ').trim();
    if (!key || seenText.has(key)) continue;
    seenText.add(key);
    out.push({
      ...row,
      id: `${prefixId}-${String(out.length + 1).padStart(3, '0')}`,
    });
  }
  return out;
}

async function chayCrawlPhishingVaChiBao({
  fetchFn = globalThis.fetch,
  writeFiles = true,
  maxStandalone = 12000,
  maxSharedSubdomains = 1500,
  log = console,
} = {}) {
  const { phishingData, indicators } = await thuThapMienPhishing({
    fetchFn,
    maxStandalone,
    maxSharedSubdomains,
    log,
  });
  if (writeFiles) {
    fs.mkdirSync(path.dirname(OUT_PHISHING_DOMAINS), { recursive: true });
    fs.writeFileSync(OUT_PHISHING_DOMAINS, `${JSON.stringify(phishingData, null, 2)}\n`, 'utf8');
    fs.writeFileSync(OUT_PHISHING_INDICATORS, `${JSON.stringify(indicators, null, 2)}\n`, 'utf8');
  }
  return { phishingData, indicators };
}

async function chayCrawl({ fetchFn = globalThis.fetch, writeFiles = true, log = console } = {}) {
  const crawledAt = new Date().toISOString();

  const [vnRss, enRss, htmlOfficial, phishingBundle] = await Promise.all([
    thuThapRssTheoNgonNgu(NGUON, LA_TIN_LUA_DAO, { fetchFn, log }),
    thuThapRssTheoNgonNgu(NGUON_EN, LA_TIN_LUA_DAO_EN, { fetchFn, log }),
    thuThapHtmlChinhThuc({ fetchFn, log }),
    thuThapMienPhishing({ fetchFn, log }),
  ]);
  const { phishingData, indicators } = phishingBundle;

  const vnItemsAll = khuTrungTinTheoLinkHoacTieuDe([...htmlOfficial.items, ...vnRss.items])
    .filter((item) => laTinThuDoanLienQuan(item, 'vi'));
  const enItemsAll = khuTrungTinTheoLinkHoacTieuDe([...(htmlOfficial.enItems || []), ...enRss.items])
    .filter((item) => laTinThuDoanLienQuan(item, 'en'));

  const [vnEnriched, enEnriched] = await Promise.all([
    lamGiauNoiDungBai(vnItemsAll, { fetchFn, limit: 130, concurrency: 8 }),
    lamGiauNoiDungBai(enItemsAll, { fetchFn, limit: 85, concurrency: 8 }),
  ]);

  const viCatalogItems = chonDaDangTheoNguon(vnItemsAll, 130).map((item, idx) => taoMucCatalogThuDoan({
    id: `crawl-vi-${String(idx + 1).padStart(3, '0')}`,
    item,
    parsedArticle: vnEnriched.enriched.get(item.lienKet),
    lang: 'vi',
    crawledAt,
  }));

  const enCatalogItems = chonDaDangTheoNguon(enItemsAll, 85).map((item, idx) => taoMucCatalogThuDoan({
    id: `crawl-en-${String(idx + 1).padStart(3, '0')}`,
    item,
    parsedArticle: enEnriched.enriched.get(item.lienKet),
    lang: 'en',
    crawledAt,
  }));

  const advisories = [...viCatalogItems, ...enCatalogItems];
  const threatsCatalog = {
    phienBan: '2026.12.12+2',
    crawledAt,
    ghiChu: 'Tổng hợp trực tiếp từ các nguồn báo chí & cơ quan an toàn mạng công khai (mọi mô tả đã khử PII theo §6.9, giữ nguyên tên nguồn và URL gốc theo §11, không quy kết cá nhân theo §12).',
    sources: {
      viRss: vnRss.stats,
      viHtml: htmlOfficial.stats,
      enRss: enRss.stats,
      enHtml: htmlOfficial.enStats,
    },
    stats: {
      totalAdvisories: advisories.length,
      viCount: viCatalogItems.length,
      enCount: enCatalogItems.length,
      viEnrichedArticles: vnEnriched.enriched.size,
      enEnrichedArticles: enEnriched.enriched.size,
    },
    advisories,
  };

  const viEvalRows = locTrungNoiDungVaDanhSo(
    vnEnriched.picked.slice(0, 115).map((item, idx) => taoDongEvalBaoChi({
      id: `bc2612-vi-${String(idx + 1).padStart(3, '0')}`,
      item,
      parsedArticle: vnEnriched.enriched.get(item.lienKet),
      lang: 'vi',
    })),
    'bc2612-vi',
  );

  const enEvalRows = locTrungNoiDungVaDanhSo(
    enEnriched.picked.slice(0, 75).map((item, idx) => taoDongEvalBaoChi({
      id: `bc2612-en-${String(idx + 1).padStart(3, '0')}`,
      item,
      parsedArticle: enEnriched.enriched.get(item.lienKet),
      lang: 'en',
    })),
    'bc2612-en',
  );

  if (writeFiles) {
    fs.mkdirSync(path.dirname(OUT_THREATS_CATALOG), { recursive: true });
    fs.mkdirSync(path.dirname(OUT_EVAL_VI), { recursive: true });
    fs.writeFileSync(OUT_THREATS_CATALOG, `${JSON.stringify(threatsCatalog, null, 2)}\n`, 'utf8');
    fs.writeFileSync(OUT_PHISHING_DOMAINS, `${JSON.stringify(phishingData, null, 2)}\n`, 'utf8');
    fs.writeFileSync(OUT_PHISHING_INDICATORS, `${JSON.stringify(indicators, null, 2)}\n`, 'utf8');
    fs.writeFileSync(OUT_EVAL_VI, `${viEvalRows.map((r) => JSON.stringify(r)).join('\n')}\n`, 'utf8');
    fs.writeFileSync(OUT_EVAL_EN, `${enEvalRows.map((r) => JSON.stringify(r)).join('\n')}\n`, 'utf8');
  }

  return { threatsCatalog, phishingData, indicators, viEvalRows, enEvalRows };
}

if (require.main === module) {
  const phishingOnly = process.argv.includes('--phishing-only');
  const runner = phishingOnly ? chayCrawlPhishingVaChiBao() : chayCrawl();
  runner.then((res) => {
    if (phishingOnly) {
      console.log(JSON.stringify({
        ok: true,
        mode: 'phishing-only',
        phishingDomains: {
          phienBan: res.phishingData.phienBan,
          standalone: res.phishingData.totalStandaloneDomains,
          vnLookalikes: res.phishingData.totalVnLookalikeDomains,
          cryptoDrainers: res.phishingData.totalCryptoDrainerDomains,
          priorityBrand: res.phishingData.totalPriorityBrandDomains,
          sharedSubdomains: res.phishingData.totalSharedPlatformSubdomains,
          corpusScanned: res.indicators.corpusStats.totalRawCandidatesScanned,
          liveFeedCount: res.indicators.corpusStats.liveFeedCount,
          sources: res.phishingData.sources,
        },
      }, null, 2));
      return;
    }
    console.log(JSON.stringify({
      ok: true,
      advisories: res.threatsCatalog.stats,
      phishingDomains: {
        standalone: res.phishingData.totalStandaloneDomains,
        sharedSubdomains: res.phishingData.totalSharedPlatformSubdomains,
        sources: res.phishingData.sources,
      },
      evalRows: {
        vi: res.viEvalRows.length,
        en: res.enEvalRows.length,
      },
    }, null, 2));
  }).catch((err) => {
    console.error('[crawl-scam-intel] failed:', err);
    process.exit(1);
  });
}

module.exports = {
  TRUSTED_CRAWL_HOSTS,
  SHARED_PLATFORM_ROOTS,
  EXCLUDED_BENIGN_OR_TEST,
  PRIORITY_BRAND_RE,
  PRIORITY_VN_BRAND_RE,
  PRIORITY_CRYPTO_BRAND_RE,
  PRIORITY_POSTAL_TOLL_RE,
  PRIORITY_BANK_FINANCE_RE,
  giaiMaThucTheDayDu,
  lamSachVanBanHtml,
  parseTinNhiemMangHtml,
  parseBoconganHtml,
  parseFtcConsumerAlertsHtml,
  parseArticleContentHtml,
  trichTokenMienTuDong,
  phanLoaiNhomMien,
  phanLoaiMienPhishing,
  parsePhishingFeedText,
  lamSachVaKhuPii,
  phanLoaiHoVaTinHieu,
  uocLuongKenhVaMucDo,
  taoDongEvalBaoChi,
  taoMucCatalogThuDoan,
  taoBoTichLuyChiBao,
  ghiNhanChiBaoMien,
  taoThongKeChiBaoPhishing,
  thuThapMienPhishing,
  chayCrawlPhishingVaChiBao,
  fetchAnToan,
  chayCrawl,
};
