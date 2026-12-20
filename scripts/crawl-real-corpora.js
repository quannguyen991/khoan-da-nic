#!/usr/bin/env node
'use strict';
/**
 * CRAWLER MẪU TIN NHẮN LỪA ĐẢO THẬT & TIN THẬT (WAVE 6 — §6.8, §6.9, §11, §12).
 *
 * Nguồn công khai, allowlisted HTTPS, KHÔNG đăng nhập/CAPTCHA:
 *   1. `trannguyenthaituan/vietnamese_sms_dataset` (CC BY 4.0, IEEE Access 2026)
 *      -> ~2.991 SMS Việt Nam thật (scam + benign ngân hàng/viễn thông/đời thường).
 *   2. `SMSSpamCollection` (UCI/justmarkham) + `shaghayegh-hp/Smishing_Dataset`
 *      -> hàng nghìn SMS tiếng Anh thật (smishing/spam + ham đời thường).
 *   3. RSS báo chí & cơ quan an ninh VN/EN chính thức (tin lừa đảo + trích dẫn
 *      nguyên văn tin nhắn lừa đảo trong ngoặc kép + "tin thật" đời thường/công nghệ/kinh tế).
 *
 * Nguyên tắc trung thực:
 *   - KHÔNG bao giờ gán `nguon: "that"` (nhãn đó chỉ dành cho tin người nhận thật
 *     chuyển tiếp & có `nguoi_duyet` trong `eval/mau-that/`).
 *   - Gắn `nguon: "du_lieu_mo"` cho kho SMS mở công khai, `nguon: "bao_chi"` cho báo chí.
 *   - Khử PII nghiêm ngặt §6.9/§12 trước khi ghi ra đĩa.
 */

const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');
const crypto = require('node:crypto');

const { boDau } = require('../backend/src/analysis/context-builder');
const { scrubPii } = require('../backend/src/mau-that-anonymizer');
const TLD = require('../backend/src/tin-lua-dao');

const ROOT = path.join(__dirname, '..');
const OUT_VN_SMS_JSON = path.join(ROOT, 'backend', 'data', 'real-sms-vn-2026.json');
const OUT_EN_SMS_JSON = path.join(ROOT, 'backend', 'data', 'real-sms-en-global.json');
const OUT_NEWS_JSON = path.join(ROOT, 'backend', 'data', 'real-news-corpus-2026-12.json');

const OUT_DU_LIEU_MO_DIR = path.join(ROOT, 'eval', 'du-lieu-mo');
const OUT_VN_SMS_JSONL = path.join(OUT_DU_LIEU_MO_DIR, 'sms-vn-thuc-te-2026.jsonl');
const OUT_EN_SMS_JSONL = path.join(OUT_DU_LIEU_MO_DIR, 'sms-en-thuc-te-2026.jsonl');

const BAO_CHI_DIR = path.join(ROOT, 'eval', 'bao-chi');
const OUT_BAO_CHI_QUOTES_JSONL = path.join(BAO_CHI_DIR, 'bao-chi-trich-dan-va-tin-that-2026-12.jsonl');

const SNAPSHOT_VERSION = '2026.12.18+6';
const TIMEOUT_MS = 8000;
const MAX_BYTES = 12 * 1024 * 1024;
const MAX_REDIRECTS = 3;

const TRUSTED_CORPORA_HOSTS = new Set([
  'huggingface.co',
  'raw.githubusercontent.com',
  'vnexpress.net',
  'tuoitre.vn',
  'dantri.com.vn',
  'vietnamnet.vn',
  'thanhnien.vn',
  'baochinhphu.vn',
  'baotintuc.vn',
  'nhandan.vn',
  'www.sggp.org.vn',
  'sggp.org.vn',
  'tienphong.vn',
  'chongluadao.vn',
  'consumer.ftc.gov',
  'www.ftc.gov',
  'www.ic3.gov',
  'www.ncsc.gov.uk',
  'www.gov.uk',
  'www.cyber.gov.au',
  'www.bleepingcomputer.com',
  'krebsonsecurity.com',
  'feeds.feedburner.com',
  'thehackernews.com',
]);

const VN_SMS_URL = 'https://huggingface.co/datasets/trannguyenthaituan/vietnamese_sms_dataset/raw/main/full_dataset.csv';
const EN_SMS_UCI_URL = 'https://raw.githubusercontent.com/justmarkham/DAT5/master/data/SMSSpamCollection.txt';
const EN_SMISHING_URL = 'https://raw.githubusercontent.com/shaghayegh-hp/Smishing_Dataset/main/Combined-Labeled-Dataset.csv';

const BENIGN_NEWS_RSS_VN = [
  { ten: 'VnExpress Khoa học - Công nghệ', rss: 'https://vnexpress.net/rss/khoa-hoc-cong-nghe.rss', lang: 'vi' },
  { ten: 'VnExpress Kinh doanh', rss: 'https://vnexpress.net/rss/kinh-doanh.rss', lang: 'vi' },
  { ten: 'VnExpress Thể thao', rss: 'https://vnexpress.net/rss/the-thao.rss', lang: 'vi' },
  { ten: 'Tuổi Trẻ Nhịp sống số', rss: 'https://tuoitre.vn/rss/nhip-song-so.rss', lang: 'vi' },
  { ten: 'Tuổi Trẻ Giáo dục', rss: 'https://tuoitre.vn/rss/giao-duc.rss', lang: 'vi' },
  { ten: 'Dân Trí Sức khỏe', rss: 'https://dantri.com.vn/rss/suc-khoe.rss', lang: 'vi' },
  { ten: 'Thanh Niên Giáo dục', rss: 'https://thanhnien.vn/rss/giao-duc.rss', lang: 'vi' },
  { ten: 'Báo Chính phủ Kinh tế', rss: 'https://baochinhphu.vn/kinh-te.rss', lang: 'vi' },
];

const SCAM_RSS_VN = [
  { ten: 'VnExpress Pháp luật', rss: 'https://vnexpress.net/rss/phap-luat.rss', lang: 'vi' },
  { ten: 'Tuổi Trẻ Pháp luật', rss: 'https://tuoitre.vn/rss/phap-luat.rss', lang: 'vi' },
  { ten: 'Dân Trí Pháp luật', rss: 'https://dantri.com.vn/rss/phap-luat.rss', lang: 'vi' },
  { ten: 'VietnamNet Pháp luật', rss: 'https://vietnamnet.vn/rss/phap-luat.rss', lang: 'vi' },
  { ten: 'Thanh Niên Thời sự', rss: 'https://thanhnien.vn/rss/thoi-su.rss', lang: 'vi' },
  { ten: 'Sài Gòn Giải Phóng Pháp luật', rss: 'https://www.sggp.org.vn/rss/phapluat-114.rss', lang: 'vi' },
  { ten: 'Tiền Phong Pháp luật', rss: 'https://tienphong.vn/rss/phap-luat-12.rss', lang: 'vi' },
  { ten: 'Báo Tin tức Pháp luật', rss: 'https://baotintuc.vn/rss/phap-luat.rss', lang: 'vi' },
  { ten: 'Báo Chính phủ Pháp luật', rss: 'https://baochinhphu.vn/phap-luat.rss', lang: 'vi' },
  { ten: 'ChongLuaDao.vn', rss: 'https://chongluadao.vn/blog/feed/', lang: 'vi' },
];

const SCAM_RSS_EN = [
  { ten: 'FTC Consumer Alerts', rss: 'https://consumer.ftc.gov/blog/rss', lang: 'en' },
  { ten: 'GOV.UK Fraud Alerts', rss: 'https://www.gov.uk/search/news-and-communications.atom?keywords=fraud+scam', lang: 'en' },
  { ten: 'NCSC UK', rss: 'https://www.ncsc.gov.uk/api/1/services/v1/all-rss-feed.xml', lang: 'en' },
  { ten: 'BleepingComputer', rss: 'https://www.bleepingcomputer.com/feed/', lang: 'en' },
  { ten: 'Krebs on Security', rss: 'https://krebsonsecurity.com/feed/', lang: 'en' },
  { ten: 'FBI IC3', rss: 'https://www.ic3.gov/PSA/RSS', lang: 'en' },
];

function isTrustedCorporaUrl(urlStr) {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== 'https:' || u.username || u.password) return false;
    return TRUSTED_CORPORA_HOSTS.has(u.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function fetchHttpsText(urlStr, redirectsLeft = MAX_REDIRECTS, timeoutMs = TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    if (!isTrustedCorporaUrl(urlStr)) {
      return reject(new Error(`untrusted_host:${urlStr}`));
    }
    let settled = false;
    const done = (fn, val) => { if (!settled) { settled = true; clearTimeout(timer); fn(val); } };
    const req = https.get(urlStr, {
      agent: false,
      headers: {
        'user-agent': 'KhoanDa/1.0 (+crawl-real-corpora)',
        'accept-encoding': 'identity',
        connection: 'close',
      },
      timeout: timeoutMs,
    }, (res) => {
      const st = res.statusCode || 0;
      if (st >= 300 && st < 400 && res.headers.location && redirectsLeft > 0) {
        res.resume();
        let nextUrl;
        try { nextUrl = new URL(res.headers.location, urlStr).toString(); } catch { return done(reject, new Error('bad_redirect')); }
        clearTimeout(timer);
        settled = true;
        return resolve(fetchHttpsText(nextUrl, redirectsLeft - 1, timeoutMs));
      }
      if (st < 200 || st >= 300) {
        res.resume();
        return done(reject, new Error(`http_${st}`));
      }
      const chunks = [];
      let total = 0;
      res.on('data', (c) => {
        const buf = Buffer.isBuffer(c) ? c : Buffer.from(c);
        total += buf.byteLength;
        if (total > MAX_BYTES) {
          res.destroy();
          done(reject, new Error('stream_too_large'));
          return;
        }
        chunks.push(buf);
      });
      res.on('end', () => done(resolve, Buffer.concat(chunks, total).toString('utf8')));
      res.on('error', (e) => done(reject, e));
    });
    const timer = setTimeout(() => { req.destroy(); done(reject, new Error('hard_timeout')); }, timeoutMs + 1000);
    req.on('timeout', () => { req.destroy(); done(reject, new Error('timeout')); });
    req.on('error', (e) => done(reject, e));
  });
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQ = false;
  const s = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (inQ) {
      if (c === '"' && s[i + 1] === '"') { field += '"'; i += 1; }
      else if (c === '"') { inQ = false; }
      else { field += c; }
    } else if (c === '"') {
      inQ = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n') {
      row.push(field.replace(/\r$/, ''));
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += c;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.replace(/\r$/, ''));
    rows.push(row);
  }
  return rows;
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, n) => {
      const code = Number(n);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : ' ';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function scrubRealMessage(rawText) {
  let s = decodeHtmlEntities(rawText)
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim();
  if (!s) return '';

  // Chạy anonymizer sẵn có của repo (giữ URL để phân tích phishing tên miền)
  const scrubbed = scrubPii(s, { preserveUrls: true, stripUnverifiedHotlines: false });
  s = scrubbed.scrubbedText || s;

  // Khử bổ sung SĐT VN/US/UK, số tài khoản, CCCD và email cá nhân còn sót
  s = s
    .replace(/(?<![\d.])(?:\+?84|0)(?:3|5|7|8|9)\d{7,9}\b/g, '[SDT]')
    .replace(/(?<![\d.])(?:\+?44\s?7\d{3}|\(?07\d{3}\)?)\s?\d{3}\s?\d{3}\b/g, '[SDT]')
    .replace(/(?<![\d.])(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/g, '[SDT]')
    .replace(/(?<![\d.])0\d{11}(?!\d)/g, '[CCCD]')
    .replace(/(?<![\d.])\b0\d{9,10}\b/g, '[SDT]')
    .replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, '[EMAIL]')
    .replace(/\b\d{10,16}\b/g, '[STK]')
    .replace(/\s+/g, ' ')
    .trim();

  return s;
}

function normKey(s) {
  return boDau(String(s || '').toLowerCase())
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function tokenSet(s) {
  return new Set(normKey(s).split(/\s+/).filter((w) => w.length >= 2));
}

function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const w of a) if (b.has(w)) inter += 1;
  return inter / (a.size + b.size - inter);
}

function shaPrefix(text) {
  const h = crypto.createHash('sha256').update(text).digest('hex');
  return `sha256:${h.slice(0, 4)}-${h.slice(4, 8)}-${h.slice(8, 12)}`;
}

function guessHoVn(text, isScam) {
  if (!isScam) return 'tin_binh_thuong_sms';
  const f = boDau(text.toLowerCase());
  if (/vietcombank|techcombank|vietinb|mbbank|acb|bidv|agribank|tpbank|sacombank|vpbank|tai khoan.*(?:khoa|dang nhap|nuoc ngoai|xac thuc)/.test(f)) return 'gia_danh_ngan_hang';
  if (/vneid|cong an|vien kiem sat|toa an|dinh danh|can cuoc|cccd|lenh bat/.test(f)) return 'gia_danh_cong_an';
  if (/phat nguoi|csgt|giao thong|vi pham/.test(f)) return 'phat_nguoi';
  if (/thue|bhxh|vssid|luong huu|tro cap/.test(f)) return 'gia_danh_co_quan_thue';
  if (/shipper|giao hang|buu dien|buu kien|hai quan|don hang/.test(f)) return 'gia_danh_giao_hang';
  if (/nhiem vu|ctv|cong tac vien|viec nhe|hoa hong|tuyen dung/.test(f)) return 'viec_nhe_luong_cao';
  if (/trung thuong|qua tang|voucher|mien phi|rut tham|khuyen mai/.test(f)) return 'trung_thuong_qua_tang';
  if (/dau tu|loi nhuan|chung khoan|crypto|usdt|bitcoin/.test(f)) return 'du_dau_tu_loi_nhuan_cao';
  if (/vay|tin dung|giai ngan|no xau|han muc/.test(f)) return 'tin_dung_vay_nong';
  if (/phap luan cong|chua benh|than duoc|thuoc dac tri/.test(f)) return 'quang_cao_thuc_pham_chuc_nang';
  if (/sim|viettel|mobifone|vinaphone|khoa sim|thuê bao/.test(f)) return 'gia_danh_nha_mang';
  return 'sms_lua_dao_thuc_te';
}

function guessHoEn(text, isScam) {
  if (!isScam) return 'benign_sms_real';
  const f = text.toLowerCase();
  if (/bank|paypal|account|card|debit|credit|suspended|verify|password|login|pin|otp|passcode/.test(f)) return 'bank_phishing_sms';
  if (/parcel|package|delivery|usps|ups|fedex|dhl|royal mail|evri|courier|post/.test(f)) return 'delivery_smishing';
  if (/irs|hmrc|tax|refund|toll|ezpass|dmv|government|customs|court|warrant/.test(f)) return 'gov_tax_smishing';
  if (/won|winner|prize|award|congrat|claim|free|voucher|gift|draw|urgent.*£|cash/.test(f)) return 'prize_lottery_spam';
  if (/crypto|bitcoin|usdt|invest|profit|trading|wallet/.test(f)) return 'crypto_investment_scam';
  if (/job|work from home|earn|commission|part-time|recruit/.test(f)) return 'job_task_scam';
  return 'sms_spam_scam_real';
}

function parseRssItems(xml) {
  const items = [];
  const reItem = /<(?:item|entry)\b[^>]*>([\s\S]*?)<\/(?:item|entry)>/gi;
  let m;
  while ((m = reItem.exec(xml)) !== null) {
    const block = m[1];
    const title = decodeHtmlEntities((block.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
    const desc = decodeHtmlEntities((block.match(/<(?:description|summary|content)\b[^>]*>([\s\S]*?)<\/(?:description|summary|content)>/i) || [])[1] || '');
    let link = (block.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i) || [])[1] || '';
    if (!link) {
      const mHref = block.match(/<link\b[^>]*href=["']([^"']+)["']/i);
      if (mHref) link = mHref[1];
    }
    link = decodeHtmlEntities(link).trim();
    const pubDate = decodeHtmlEntities((block.match(/<(?:pubDate|updated|published)\b[^>]*>([\s\S]*?)<\/(?:pubDate|updated|published)>/i) || [])[1] || '');
    let ngayDang = new Date().toISOString().slice(0, 10);
    const dParsed = Date.parse(pubDate);
    if (Number.isFinite(dParsed)) ngayDang = new Date(dParsed).toISOString().slice(0, 10);
    if (title && /^https:\/\//.test(link)) {
      items.push({ title, desc, link, ngayDang });
    }
  }
  return items;
}

const SCAM_QUOTE_CUE_RE = /(?:chuyen khoan|chuyen tien|nap tien|dat coc|gui ma|ma otp|xac thuc|xac minh|vneid|vssid|bhxh|phat nguoi|cuc thue|khoa tai khoan|khoa sim|tam giam|lenh bat|nhiem vu|hoa hong|nang han muc|sinh trac hoc|buu kien|hoan thue|trung thuong|link|bam vao|tai app|ung dung|mat khau|tai khoan ngan hang|can cuoc|cccd|quyet dinh|mien phi)/i;

function extractQuotesFromArticleHtml(html) {
  const cleanText = decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
      .replace(/<footer[\s\S]*?<\/footer>/gi, ' '),
  );
  const quotes = [];
  const reQ = /[“"]([^”"\n]{40,260})[”"]/g;
  let m;
  while ((m = reQ.exec(cleanText)) !== null) {
    const q = m[1].trim();
    const f = boDau(q.toLowerCase());
    if (!SCAM_QUOTE_CUE_RE.test(f)) continue;
    // Loại bỏ câu khuyến cáo của công an / ngân hàng ("tuyệt đối không...", "cảnh báo người dân...")
    if (/(?:tuyet doi khong|khuyen cao nguoi dan|nguoi dan khong nen|cong an khuyen cao|ngan hang khong bao gio)/.test(f)) continue;
    // Yêu cầu mang tính tin nhắn / lời dụ dỗ / đe dọa trực tiếp
    if (q.split(/\s+/).length >= 8 && q.length <= 260) {
      quotes.push(q);
    }
  }
  return quotes;
}

function loadExistingBaoChiDedup() {
  const norms = new Set();
  const tokenLists = [];
  if (!fs.existsSync(BAO_CHI_DIR)) return { norms, tokenLists };
  for (const f of fs.readdirSync(BAO_CHI_DIR)) {
    if (!f.endsWith('.jsonl') || f === path.basename(OUT_BAO_CHI_QUOTES_JSONL)) continue;
    const lines = fs.readFileSync(path.join(BAO_CHI_DIR, f), 'utf8').split(/\r?\n/);
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const obj = JSON.parse(line);
        const nk = normKey(obj.noi_dung);
        if (nk) norms.add(nk);
        tokenLists.push(tokenSet(obj.noi_dung));
      } catch { /* bỏ qua dòng lỗi */ }
    }
  }
  return { norms, tokenLists };
}

function stratifiedSample(arr, maxCount) {
  if (arr.length <= maxCount) return arr;
  const step = arr.length / maxCount;
  const out = [];
  for (let i = 0; i < maxCount; i += 1) {
    out.push(arr[Math.floor(i * step)]);
  }
  return out;
}

async function crawlRealVnSms() {
  const rawCsv = await fetchHttpsText(VN_SMS_URL);
  const rows = parseCsv(rawCsv);
  const seen = new Set();
  const scams = [];
  const benigns = [];

  for (const r of rows.slice(1)) {
    if (r.length < 4) continue;
    const [origId, dateStr, rawMsg, labelStr] = r;
    const labelNum = Number(String(labelStr).trim());
    if (labelNum !== 0 && labelNum !== 1) continue;
    const cleaned = scrubRealMessage(rawMsg);
    if (cleaned.length < 20) continue;
    const nk = normKey(cleaned);
    if (!nk || seen.has(nk)) continue;
    seen.add(nk);
    const isScam = labelNum === 1;
    const rec = {
      id: `vnsms-${origId || seen.size}`.replace(/[^a-zA-Z0-9_-]/g, ''),
      date: String(dateStr || '').trim() || '2026-05-28',
      label: isScam ? 'scam' : 'benign',
      ho: guessHoVn(cleaned, isScam),
      text: cleaned,
      source: 'trannguyenthaituan/vietnamese_sms_dataset',
      license: 'CC-BY-4.0',
    };
    if (isScam) scams.push(rec);
    else benigns.push(rec);
  }

  const catalog = {
    version: SNAPSHOT_VERSION,
    crawledAt: new Date().toISOString(),
    sourceName: 'Quality-Assured Vietnamese SMS Phishing Dataset (IEEE Access 2026, CC BY 4.0)',
    sourceUrl: 'https://huggingface.co/datasets/trannguyenthaituan/vietnamese_sms_dataset',
    license: 'CC-BY-4.0',
    policyNote: 'Public open-source real Vietnamese SMS corpus (both scam and benign bank/telco/daily SMS), PII-scrubbed. Not tagged nguon="that".',
    totalUnique: scams.length + benigns.length,
    scamCount: scams.length,
    benignCount: benigns.length,
    records: [...scams, ...benigns],
  };

  // Eval slice: giữ toàn bộ unique scam + mẫu phân tầng 700 benign
  const evalScams = scams;
  const evalBenigns = stratifiedSample(benigns, 700);
  const evalRows = [
    ...evalScams.map((r, i) => ({
      id: `odvn-s-${String(i + 1).padStart(4, '0')}`,
      ho: r.ho,
      kenh: 'sms',
      ngon_ngu: 'vi',
      noi_dung: r.text,
      muc_do: 'NGHI_NGO',
      toi_da: 'CAO',
      nguon: 'du_lieu_mo',
      source_ref: 'trannguyenthaituan/vietnamese_sms_dataset',
      source_url: 'https://huggingface.co/datasets/trannguyenthaituan/vietnamese_sms_dataset',
    })),
    ...evalBenigns.map((r, i) => ({
      id: `odvn-b-${String(i + 1).padStart(4, '0')}`,
      ho: r.ho,
      kenh: 'sms',
      ngon_ngu: 'vi',
      noi_dung: r.text,
      muc_do: 'CHUA_THAY',
      toi_da: 'CHUA_THAY',
      nguon: 'du_lieu_mo',
      source_ref: 'trannguyenthaituan/vietnamese_sms_dataset',
      source_url: 'https://huggingface.co/datasets/trannguyenthaituan/vietnamese_sms_dataset',
    })),
  ];

  fs.mkdirSync(OUT_DU_LIEU_MO_DIR, { recursive: true });
  fs.writeFileSync(OUT_VN_SMS_JSON, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  fs.writeFileSync(OUT_VN_SMS_JSONL, `${evalRows.map((x) => JSON.stringify(x)).join('\n')}\n`, 'utf8');

  return { vnCatalogTotal: catalog.totalUnique, vnScam: scams.length, vnBenign: benigns.length, vnEvalRows: evalRows.length };
}

async function crawlRealEnSms() {
  const seen = new Set();
  const scams = [];
  const benigns = [];

  // 1. UCI SMSSpamCollection (real UK/SG SMS spam + ham)
  const uciRaw = await fetchHttpsText(EN_SMS_UCI_URL);
  for (const line of uciRaw.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const tab = line.indexOf('\t');
    if (tab <= 0) continue;
    const lbl = line.slice(0, tab).trim().toLowerCase();
    const cleaned = scrubRealMessage(line.slice(tab + 1));
    if (cleaned.length < 25 || cleaned.length > 500) continue;
    const nk = normKey(cleaned);
    if (!nk || seen.has(nk)) continue;
    seen.add(nk);
    const isScam = lbl === 'spam';
    const rec = {
      id: `ensms-uci-${seen.size}`,
      label: isScam ? 'scam' : 'benign',
      ho: guessHoEn(cleaned, isScam),
      text: cleaned,
      source: 'UCI SMSSpamCollection (justmarkham/DAT5)',
      sourceUrl: EN_SMS_UCI_URL,
    };
    if (isScam) scams.push(rec);
    else benigns.push(rec);
  }

  // 2. Smishing_Dataset (real combined smishing + spam + ham)
  let smishAddedScam = 0;
  let smishAddedBenign = 0;
  try {
    const smRaw = await fetchHttpsText(EN_SMISHING_URL);
    const smRows = parseCsv(smRaw);
    for (const r of smRows.slice(1)) {
      if (r.length < 3) continue;
      const cleaned = scrubRealMessage(r[0]);
      if (cleaned.length < 35 || cleaned.length > 500) continue;
      const nk = normKey(cleaned);
      if (!nk || seen.has(nk)) continue;
      const isSpam = String(r[1]).trim() === '1';
      const isSmish = String(r[2]).trim() === '1';
      // Ưu tiên smishing thực thụ (isSmish=1) và ham đời thường sạch
      if (isSmish && smishAddedScam < 1200) {
        seen.add(nk);
        scams.push({
          id: `ensms-smish-${seen.size}`,
          label: 'scam',
          ho: guessHoEn(cleaned, true),
          text: cleaned,
          source: 'shaghayegh-hp/Smishing_Dataset',
          sourceUrl: EN_SMISHING_URL,
        });
        smishAddedScam += 1;
      } else if (!isSpam && !isSmish && smishAddedBenign < 800) {
        seen.add(nk);
        benigns.push({
          id: `ensms-ham-${seen.size}`,
          label: 'benign',
          ho: 'benign_sms_real',
          text: cleaned,
          source: 'shaghayegh-hp/Smishing_Dataset',
          sourceUrl: EN_SMISHING_URL,
        });
        smishAddedBenign += 1;
      }
    }
  } catch (err) {
    console.warn('[crawl-real-corpora] Smishing_Dataset skipped:', err.message);
  }

  const catalogBenigns = stratifiedSample(benigns, 2000);
  const catalog = {
    version: SNAPSHOT_VERSION,
    crawledAt: new Date().toISOString(),
    sourceName: 'Public English Real SMS Spam, Smishing & Ham Corpora',
    sources: [
      { name: 'UCI SMSSpamCollection', url: EN_SMS_UCI_URL },
      { name: 'shaghayegh-hp/Smishing_Dataset', url: EN_SMISHING_URL },
    ],
    policyNote: 'Curated public real English SMS messages (scam/smishing/spam + real benign ham), deduplicated and PII-scrubbed. Not tagged nguon="that".',
    totalUnique: scams.length + catalogBenigns.length,
    scamCount: scams.length,
    benignCount: catalogBenigns.length,
    records: [...scams, ...catalogBenigns],
  };

  // Eval slice cân bằng: 600 real EN scam/smishing + 600 real EN ham
  const evalScams = stratifiedSample(scams, 600);
  const evalBenigns = stratifiedSample(catalogBenigns, 600);
  const evalRows = [
    ...evalScams.map((r, i) => ({
      id: `oden-s-${String(i + 1).padStart(4, '0')}`,
      ho: r.ho,
      kenh: 'sms',
      ngon_ngu: 'en',
      noi_dung: r.text,
      muc_do: 'NGHI_NGO',
      toi_da: 'CAO',
      nguon: 'du_lieu_mo',
      source_ref: r.source,
      source_url: r.sourceUrl,
    })),
    ...evalBenigns.map((r, i) => ({
      id: `oden-b-${String(i + 1).padStart(4, '0')}`,
      ho: r.ho,
      kenh: 'sms',
      ngon_ngu: 'en',
      noi_dung: r.text,
      muc_do: 'CHUA_THAY',
      toi_da: 'CHUA_THAY',
      nguon: 'du_lieu_mo',
      source_ref: r.source,
      source_url: r.sourceUrl,
    })),
  ];

  fs.mkdirSync(OUT_DU_LIEU_MO_DIR, { recursive: true });
  fs.writeFileSync(OUT_EN_SMS_JSON, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  fs.writeFileSync(OUT_EN_SMS_JSONL, `${evalRows.map((x) => JSON.stringify(x)).join('\n')}\n`, 'utf8');

  return {
    enCatalogTotal: catalog.totalUnique,
    enScam: scams.length,
    enBenign: catalogBenigns.length,
    smishAddedScam,
    smishAddedBenign,
    enEvalRows: evalRows.length,
  };
}

async function crawlLiveNewsAndQuotes() {
  const { norms: existingNorms, tokenLists: existingTokens } = loadExistingBaoChiDedup();
  const seenLocal = new Set();
  const scamQuotes = [];
  const scamNews = [];
  const benignNews = [];
  const feedStats = [];

  const isDuplicateVsBaoChi = (text) => {
    const nk = normKey(text);
    if (!nk || existingNorms.has(nk) || seenLocal.has(nk)) return true;
    const tok = tokenSet(text);
    for (const prev of existingTokens) {
      if (jaccard(tok, prev) >= 0.72) return true;
    }
    return false;
  };

  // 1. Crawl RSS lừa đảo VN song song
  const vnArticleTargets = [];
  const vnRssResults = await Promise.allSettled(SCAM_RSS_VN.map(async (feed) => {
    const xml = await fetchHttpsText(feed.rss);
    return { feed, items: parseRssItems(xml) };
  }));
  for (let i = 0; i < vnRssResults.length; i += 1) {
    const feed = SCAM_RSS_VN[i];
    const r = vnRssResults[i];
    if (r.status !== 'fulfilled') {
      feedStats.push({ name: feed.ten, kind: 'scam_vi', status: 'error', error: r.reason?.message });
      continue;
    }
    const { items } = r.value;
    let hits = 0;
    for (const it of items) {
      const folded = boDau(`${it.title} ${it.desc}`.toLowerCase());
      if (!TLD.LA_TIN_LUA_DAO.test(folded)) continue;
      hits += 1;
      const cleanDesc = scrubRealMessage(it.desc || it.title);
      if (cleanDesc.length >= 40 && !isDuplicateVsBaoChi(cleanDesc) && scamNews.length < 180) {
        seenLocal.add(normKey(cleanDesc));
        existingTokens.push(tokenSet(cleanDesc));
        scamNews.push({
          id: `rnews-vs-${scamNews.length + 1}`,
          source: feed.ten,
          url: it.link,
          ngayDang: it.ngayDang,
          lang: 'vi',
          type: 'scam_advisory',
          title: scrubRealMessage(it.title),
          text: cleanDesc,
        });
      }
      if (vnArticleTargets.length < 40 && isTrustedCorporaUrl(it.link)) {
        vnArticleTargets.push({ source: feed.ten, url: it.link, ngayDang: it.ngayDang, title: it.title });
      }
    }
    feedStats.push({ name: feed.ten, kind: 'scam_vi', status: 200, items: items.length, scamHits: hits });
  }

  // Tải HTML các bài báo lừa đảo VN mới nhất theo lô song song để bóc trích dẫn nguyên văn
  for (let b = 0; b < vnArticleTargets.length && scamQuotes.length < 80; b += 8) {
    const batch = vnArticleTargets.slice(b, b + 8);
    const htmlRes = await Promise.allSettled(batch.map(async (art) => ({ art, html: await fetchHttpsText(art.url, 2, 7000) })));
    for (const hr of htmlRes) {
      if (hr.status !== 'fulfilled') continue;
      const { art, html } = hr.value;
      const quotes = extractQuotesFromArticleHtml(html);
      for (const q of quotes.slice(0, 4)) {
        if (scamQuotes.length >= 80) break;
        const cleaned = scrubRealMessage(q);
        if (cleaned.length < 40 || isDuplicateVsBaoChi(cleaned)) continue;
        seenLocal.add(normKey(cleaned));
        existingTokens.push(tokenSet(cleaned));
        scamQuotes.push({
          id: `rquote-vi-${scamQuotes.length + 1}`,
          source: art.source,
          url: art.url,
          ngayDang: art.ngayDang,
          lang: 'vi',
          type: 'scam_quote',
          ho: guessHoVn(cleaned, true),
          text: cleaned,
          articleTitle: scrubRealMessage(art.title),
        });
      }
    }
  }

  // 2. Crawl RSS lừa đảo EN song song
  const enRssResults = await Promise.allSettled(SCAM_RSS_EN.map(async (feed) => {
    const xml = await fetchHttpsText(feed.rss);
    return { feed, items: parseRssItems(xml) };
  }));
  for (let i = 0; i < enRssResults.length; i += 1) {
    const feed = SCAM_RSS_EN[i];
    const r = enRssResults[i];
    if (r.status !== 'fulfilled') {
      feedStats.push({ name: feed.ten, kind: 'scam_en', status: 'error', error: r.reason?.message });
      continue;
    }
    const { items } = r.value;
    let hits = 0;
    for (const it of items) {
      const folded = boDau(`${it.title} ${it.desc}`.toLowerCase());
      if (!TLD.LA_TIN_LUA_DAO_EN.test(folded)) continue;
      hits += 1;
      const cleanDesc = scrubRealMessage(it.desc || it.title);
      if (cleanDesc.length >= 45 && !isDuplicateVsBaoChi(cleanDesc) && scamNews.length < 260) {
        seenLocal.add(normKey(cleanDesc));
        existingTokens.push(tokenSet(cleanDesc));
        scamNews.push({
          id: `rnews-es-${scamNews.length + 1}`,
          source: feed.ten,
          url: it.link,
          ngayDang: it.ngayDang,
          lang: 'en',
          type: 'scam_advisory',
          title: scrubRealMessage(it.title),
          text: cleanDesc.slice(0, 320),
        });
      }
    }
    feedStats.push({ name: feed.ten, kind: 'scam_en', status: 200, items: items.length, scamHits: hits });
  }

  // 3. Crawl "tin thật" song song (đời thường, công nghệ, giáo dục, sức khỏe, thể thao, kinh tế)
  const BENIGN_EXCLUDE_RE = /(?:lua dao|chiem doat|gia danh|mao danh|lua tien|chiem tai san|scam|phishing|fraud|smishing|otp|bat coc|ma doc|ransomware|hack|vi pham phap luat|khoi to|tam giam|lua tinh)/i;
  const benignRssResults = await Promise.allSettled(BENIGN_NEWS_RSS_VN.map(async (feed) => {
    const xml = await fetchHttpsText(feed.rss);
    return { feed, items: parseRssItems(xml) };
  }));
  for (let i = 0; i < benignRssResults.length; i += 1) {
    const feed = BENIGN_NEWS_RSS_VN[i];
    const r = benignRssResults[i];
    if (r.status !== 'fulfilled') {
      feedStats.push({ name: feed.ten, kind: 'benign_vi', status: 'error', error: r.reason?.message });
      continue;
    }
    const { items } = r.value;
    let added = 0;
    for (const it of items) {
      if (added >= 25 || benignNews.length >= 200) break;
      const combined = `${it.title}. ${it.desc}`;
      const folded = boDau(combined.toLowerCase());
      if (TLD.LA_TIN_LUA_DAO.test(folded) || BENIGN_EXCLUDE_RE.test(folded)) continue;
      const cleaned = scrubRealMessage(it.desc || it.title);
      if (cleaned.length < 40 || isDuplicateVsBaoChi(cleaned)) continue;
      seenLocal.add(normKey(cleaned));
      existingTokens.push(tokenSet(cleaned));
      benignNews.push({
        id: `rnews-vb-${benignNews.length + 1}`,
        source: feed.ten,
        url: it.link,
        ngayDang: it.ngayDang,
        lang: 'vi',
        type: 'benign_news',
        title: scrubRealMessage(it.title),
        text: cleaned.slice(0, 280),
      });
      added += 1;
    }
    feedStats.push({ name: feed.ten, kind: 'benign_vi', status: 200, items: items.length, added });
  }

  const newsCatalog = {
    version: SNAPSHOT_VERSION,
    crawledAt: new Date().toISOString(),
    policyNote: 'Live-crawled Vietnamese & English real scam advisories, verbatim quoted scam messages, and real benign news controls (§6.8/§6.9/§11).',
    counts: {
      scamQuotes: scamQuotes.length,
      scamNews: scamNews.length,
      benignNews: benignNews.length,
      total: scamQuotes.length + scamNews.length + benignNews.length,
    },
    feedStats,
    records: [...scamQuotes, ...scamNews, ...benignNews],
  };

  // Eval JSONL: trích dẫn tin lừa đảo thật + mẫu tin tức lừa đảo + tin thật đối chứng (tất cả nguon: "bao_chi", url https://)
  const evalBcRows = [
    ...scamQuotes.map((q, i) => ({
      id: `bcq26-${String(i + 1).padStart(3, '0')}`,
      ho: q.ho,
      kenh: 'sms',
      ngon_ngu: q.lang,
      noi_dung: q.text,
      muc_do: 'NGHI_NGO',
      toi_da: 'CAO',
      nguon: 'bao_chi',
      url: q.url,
      ngay_dang: q.ngayDang,
      ghi_chu: `${q.source}; trich dan nguyen van: ${q.articleTitle}`,
    })),
    ...benignNews.slice(0, 80).map((b, i) => ({
      id: `bcthat26-${String(i + 1).padStart(3, '0')}`,
      ho: 'tin_that_doi_thuong',
      kenh: 'khac',
      ngon_ngu: b.lang,
      noi_dung: b.text,
      muc_do: 'CHUA_THAY',
      toi_da: 'CHUA_THAY',
      nguon: 'bao_chi',
      url: b.url,
      ngay_dang: b.ngayDang,
      ghi_chu: `${b.source}; tin that doi chung: ${b.title}`,
    })),
  ];

  fs.mkdirSync(BAO_CHI_DIR, { recursive: true });
  fs.writeFileSync(OUT_NEWS_JSON, `${JSON.stringify(newsCatalog, null, 2)}\n`, 'utf8');
  fs.writeFileSync(OUT_BAO_CHI_QUOTES_JSONL, `${evalBcRows.map((x) => JSON.stringify(x)).join('\n')}\n`, 'utf8');

  return {
    scamQuotes: scamQuotes.length,
    scamNews: scamNews.length,
    benignNews: benignNews.length,
    evalBcRows: evalBcRows.length,
    okFeeds: feedStats.filter((f) => f.status === 200).length,
    totalFeeds: feedStats.length,
  };
}

async function runAll({ newsOnly = false } = {}) {
  const resVn = newsOnly ? { skipped: true } : await crawlRealVnSms();
  const resEn = newsOnly ? { skipped: true } : await crawlRealEnSms();
  const resNews = await crawlLiveNewsAndQuotes();
  const summary = {
    ok: true,
    version: SNAPSHOT_VERSION,
    vnSms: resVn,
    enSms: resEn,
    newsAndQuotes: resNews,
    checksums: {
      realSmsVn: fs.existsSync(OUT_VN_SMS_JSON) ? shaPrefix(fs.readFileSync(OUT_VN_SMS_JSON, 'utf8')) : null,
      realSmsEn: fs.existsSync(OUT_EN_SMS_JSON) ? shaPrefix(fs.readFileSync(OUT_EN_SMS_JSON, 'utf8')) : null,
      realNews: shaPrefix(fs.readFileSync(OUT_NEWS_JSON, 'utf8')),
    },
  };
  console.log(JSON.stringify(summary, null, 2));
  return summary;
}

if (require.main === module) {
  runAll({ newsOnly: process.argv.includes('--news-only') }).catch((err) => {
    console.error('[crawl-real-corpora] failed:', err);
    process.exit(1);
  });
}

module.exports = {
  TRUSTED_CORPORA_HOSTS,
  isTrustedCorporaUrl,
  scrubRealMessage,
  parseCsv,
  parseRssItems,
  extractQuotesFromArticleHtml,
  runAll,
};
