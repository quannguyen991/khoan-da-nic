#!/usr/bin/env node
'use strict';
/**
 * CRAWLER WAVE 7 — CA LỪA ĐẢO THẬT, HỘI THOẠI GIỌNG NÓI, EMAIL PHISHING,
 * CRYPTO/RECOVERY SCAMS & CẢNH BÁO MẠNG XÃ HỘI/BÁO CHÍ VN + QUỐC TẾ (§6.8, §6.9, §11, §12).
 *
 * Nguồn công khai, allowlisted HTTPS, KHÔNG vượt đăng nhập/CAPTCHA:
 *   1. `referencesource/dfpi-crypto-scam-tracker` — Báo cáo nạn nhân THẬT của DFPI California
 *      (rất nhiều ca xuất phát từ Facebook, WhatsApp, Nextdoor, dating apps -> crypto/pig butchering).
 *   2. `ocodata/crypto-recovery-scams-2026-11` (CC BY 4.0) — Danh sách website lừa đảo
 *      thu hồi tiền lần 2 (recovery scams) do FCA/dfpi/cơ quan công bố năm 2026.
 *   3. `BothBosu/scam-dialogue` (Apache 2.0) — Hội thoại điện thoại lừa đảo & lành đa lượt.
 *   4. `darkknight25/phishing_benign_email_dataset` (MIT) — Email phishing + benign đối chứng.
 *   5. `zefang-liu/phishing-email-dataset` (LGPL-3.0) — Kho lớn email phishing/safe thật (sample cân bằng).
 *   6. `agnialf/Internship-Job-Scam-Dataset` — Tin tuyển dụng thật/giả (từ EMSCAD/internships).
 *   7. RSS báo chí & cơ quan an ninh VN/EN mở rộng (VTV Pháp luật, VTV Công nghệ, VnExpress Đời sống,
 *      Tuổi Trẻ Công nghệ, Thanh Niên Đời sống, SGGP Xã hội, Tiền Phong Xã hội, Báo Tin tức Xã hội,
 *      ChongLuaDao.vn, KnowBe4, WeLiveSecurity, Unit 42, Malwarebytes, Proofpoint, FTC, GOV.UK, NCSC UK).
 *
 * Kỷ luật dữ liệu:
 *   - KHÔNG bao giờ gán `nguon: "that"` (chỉ dành cho `eval/mau-that/` có `nguoi_duyet`).
 *   - Gắn `nguon: "du_lieu_mo"` cho kho mở công khai, `nguon: "bao_chi"` cho báo chí/cơ quan.
 *   - Khử PII nghiêm ngặt §6.9/§12 trước khi ghi ra đĩa.
 */

const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');
const crypto = require('node:crypto');

const { boDau } = require('../backend/src/analysis/context-builder');
const { scrubPii } = require('../backend/src/mau-that-anonymizer');
const { laAllowlist, chuanHoaTenMien } = require('../backend/src/detect/blocklist-bloom');
const TLD = require('../backend/src/tin-lua-dao');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'backend', 'data');
const OUT_DFPI_JSON = path.join(DATA_DIR, 'dfpi-real-crypto-cases-2026.json');
const OUT_RECOVERY_JSON = path.join(DATA_DIR, 'recovery-scam-domains-2026.json');
const OUT_DIALOGUE_JSON = path.join(DATA_DIR, 'scam-dialogues-en-2026.json');
const OUT_EMAILS_JSON = path.join(DATA_DIR, 'phishing-benign-emails-2026.json');
const OUT_SOCIAL_W7_JSON = path.join(DATA_DIR, 'social-fb-press-wave7-2026-12.json');

const OUT_DLM_DIR = path.join(ROOT, 'eval', 'du-lieu-mo');
const OUT_DFPI_JSONL = path.join(OUT_DLM_DIR, 'dfpi-real-cases-2026.jsonl');
const OUT_DIALOGUE_JSONL = path.join(OUT_DLM_DIR, 'scam-dialogues-en-2026.jsonl');
const OUT_EMAIL_JSONL = path.join(OUT_DLM_DIR, 'phishing-benign-emails-2026.jsonl');
const OUT_JOB_JSONL = path.join(OUT_DLM_DIR, 'job-scams-en-2026.jsonl');

const BAO_CHI_DIR = path.join(ROOT, 'eval', 'bao-chi');
const OUT_BC_W7_JSONL = path.join(BAO_CHI_DIR, 'bao-chi-wave7-2026-12.jsonl');

const SNAPSHOT_VERSION = '2026.12.19+7';
const TIMEOUT_MS = 10000;
const MAX_BYTES = 25 * 1024 * 1024;
const MAX_REDIRECTS = 4;

const TRUSTED_WAVE7_HOSTS = new Set([
  'huggingface.co',
  'us.aws.cdn.hf.co',
  'cas-bridge.xethub.hf.co',
  'cdn-lfs.hf.co',
  'cdn-lfs-us-1.hf.co',
  'cdn-lfs-eu-1.hf.co',
  'raw.githubusercontent.com',
  'vtv.vn',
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
  'blog.knowbe4.com',
  'www.welivesecurity.com',
  'www.proofpoint.com',
  'unit42.paloaltonetworks.com',
  'www.malwarebytes.com',
  'consumer.ftc.gov',
  'www.ftc.gov',
  'www.gov.uk',
  'www.ncsc.gov.uk',
  'www.ic3.gov',
  'www.cyber.gc.ca',
  'www.bleepingcomputer.com',
  'krebsonsecurity.com',
  'feeds.feedburner.com',
  'thehackernews.com',
]);

const HF_SOURCES = {
  dfpiCrypto: 'https://huggingface.co/datasets/referencesource/dfpi-crypto-scam-tracker/resolve/main/data/records.jsonl',
  cryptoRecovery: 'https://huggingface.co/datasets/ocodata/crypto-recovery-scams-2026-11/resolve/main/crypto-recovery-scams-2026-11.csv',
  scamDialogue: 'https://huggingface.co/datasets/BothBosu/scam-dialogue/resolve/main/scam-dialogue_all.csv',
  phishBenignEmail: 'https://huggingface.co/datasets/darkknight25/phishing_benign_email_dataset/resolve/main/phishing%20and%20benign%20email%20dataset.jsonl',
  zefangEmail: 'https://huggingface.co/datasets/zefang-liu/phishing-email-dataset/resolve/main/Phishing_Email.csv',
  internshipJob: 'https://huggingface.co/datasets/agnialf/Internship-Job-Scam-Dataset/resolve/main/internship_job_scam_dataset.csv',
};

const RSS_WAVE7 = [
  // VN social/life/tech/law feeds (báo cáo hội nhóm FB, Zalo, thủ đoạn mới + tin thật)
  { ten: 'VTV Pháp luật', rss: 'https://vtv.vn/rss/phap-luat.rss', lang: 'vi', kind: 'scam_vn' },
  { ten: 'VTV Công nghệ', rss: 'https://vtv.vn/rss/cong-nghe.rss', lang: 'vi', kind: 'scam_vn' },
  { ten: 'VnExpress Đời sống', rss: 'https://vnexpress.net/rss/doi-song.rss', lang: 'vi', kind: 'scam_vn' },
  { ten: 'Tuổi Trẻ Công nghệ', rss: 'https://tuoitre.vn/rss/cong-nghe.rss', lang: 'vi', kind: 'scam_vn' },
  { ten: 'Thanh Niên Đời sống', rss: 'https://thanhnien.vn/rss/doi-song.rss', lang: 'vi', kind: 'scam_vn' },
  { ten: 'Sài Gòn Giải Phóng Xã hội', rss: 'https://www.sggp.org.vn/rss/xahoi-122.rss', lang: 'vi', kind: 'scam_vn' },
  { ten: 'Tiền Phong Xã hội', rss: 'https://tienphong.vn/rss/xa-hoi-2.rss', lang: 'vi', kind: 'scam_vn' },
  { ten: 'Báo Tin tức Xã hội', rss: 'https://baotintuc.vn/rss/xa-hoi.rss', lang: 'vi', kind: 'scam_vn' },
  { ten: 'VietnamNet Thời sự', rss: 'https://vietnamnet.vn/thoi-su.rss', lang: 'vi', kind: 'scam_vn' },
  { ten: 'ChongLuaDao.vn', rss: 'https://chongluadao.vn/blog/feed/', lang: 'vi', kind: 'scam_vn' },
  // Global cyber/scam threat blogs & agencies
  { ten: 'KnowBe4 Blog', rss: 'https://blog.knowbe4.com/rss.xml', lang: 'en', kind: 'scam_en' },
  { ten: 'WeLiveSecurity (ESET)', rss: 'https://www.welivesecurity.com/en/rss/feed/', lang: 'en', kind: 'scam_en' },
  { ten: 'Unit 42 (Palo Alto)', rss: 'https://unit42.paloaltonetworks.com/feed/', lang: 'en', kind: 'scam_en' },
  { ten: 'Malwarebytes Labs', rss: 'https://www.malwarebytes.com/blog/feed/index.xml', lang: 'en', kind: 'scam_en' },
  { ten: 'Proofpoint Threat Insight', rss: 'https://www.proofpoint.com/us/rss.xml', lang: 'en', kind: 'scam_en' },
  { ten: 'FTC Consumer Alerts', rss: 'https://consumer.ftc.gov/blog/rss', lang: 'en', kind: 'scam_en' },
  { ten: 'GOV.UK Fraud Alerts', rss: 'https://www.gov.uk/search/news-and-communications.atom?keywords=fraud+scam', lang: 'en', kind: 'scam_en' },
  { ten: 'NCSC UK', rss: 'https://www.ncsc.gov.uk/api/1/services/v1/all-rss-feed.xml', lang: 'en', kind: 'scam_en' },
];

const EXTRA_SCAM_VN_RE = /(?:lua dao|chiem doat|gia danh|mao danh|gia mao|fb|facebook|fanpage|messenger|zalo|telegram|hoi nhom|group|marketplace|san giao dich|chuyen khoan|dat coc|vneid|vssid|bhxh|phat nguoi|cuc thue|sinh trac hoc|nfc|ma qr|quishing|bat coc online|viec nhe|ctv|nhiem vu|hoa hong|bua yeu|tam linh|giai han|ve tet|phong tro|homestay|thu hoi tien|thu hoi von|tin dung den|vay app|deepfake|sim rac|link la|app gia|ma doc)/i;
const EXTRA_SCAM_EN_RE = /(?:scam|phish|smish|vish|fraud|impersonat|romance|pig.?butcher|task scam|recovery scam|crypto|wallet drainer|giveaway|marketplace|facebook|messenger|whatsapp|telegram|deepfake|fake invoice|callback|gift card|zelle|payid|venmo|account takeover|credential|extortion|sextortion|job offer|remote job|check scam|overpayment)/i;

function isTrustedWave7Url(urlStr) {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== 'https:' || u.username || u.password) return false;
    const h = u.hostname.toLowerCase();
    return TRUSTED_WAVE7_HOSTS.has(h) || h.endsWith('.hf.co') || h.endsWith('.huggingface.co');
  } catch {
    return false;
  }
}

function fetchHttpsText(urlStr, redirectsLeft = MAX_REDIRECTS, timeoutMs = TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    if (!isTrustedWave7Url(urlStr)) {
      return reject(new Error(`untrusted_host:${urlStr}`));
    }
    let settled = false;
    const done = (fn, val) => {
      if (!settled) { settled = true; clearTimeout(timer); fn(val); }
    };
    const req = https.get(urlStr, {
      agent: false,
      headers: {
        'user-agent': 'KhoanDa/1.0 (+crawl-wave7-cases)',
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
    const timer = setTimeout(() => { req.destroy(); done(reject, new Error('hard_timeout')); }, timeoutMs + 2000);
    req.on('timeout', () => { req.destroy(); done(reject, new Error('timeout')); });
    req.on('error', (e) => done(reject, e));
  });
}

function parseCsv(text, maxRows = 50000) {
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
      if (rows.length >= maxRows) return rows;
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

function decodeHtml(str) {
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

function scrubCaseText(raw) {
  let s = decodeHtml(raw).replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
  if (!s) return '';
  const sc = scrubPii(s, { preserveUrls: true, stripUnverifiedHotlines: false });
  s = sc.text || s;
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
  return boDau(String(s || '').toLowerCase()).replace(/[^a-z0-9]+/g, ' ').trim();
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

function stratifiedSample(arr, maxCount) {
  if (arr.length <= maxCount) return arr;
  const step = arr.length / maxCount;
  const out = [];
  for (let i = 0; i < maxCount; i += 1) {
    out.push(arr[Math.floor(i * step)]);
  }
  return out;
}

function detectChannel(text) {
  const f = boDau(String(text || '').toLowerCase());
  if (/marketplace/.test(f)) return 'facebook';
  if (/facebook|fanpage|messenger|hoi nhom|fb\b/.test(f)) return 'facebook';
  if (/whatsapp/.test(f)) return 'whatsapp';
  if (/telegram/.test(f)) return 'telegram';
  if (/zalo/.test(f)) return 'zalo';
  if (/email|gmail|inbox/.test(f)) return 'email';
  if (/sms|text message|tin nhan/.test(f)) return 'sms';
  return 'khac';
}

function guessDfpiHo(text, scamType = '') {
  const f = `${scamType} ${text}`.toLowerCase();
  if (/romance|pig butcher|dating|tinder|hinge|bumble|whatsapp.*relationship|wrong number/.test(f)) return 'pig_butchering_romance_crypto';
  if (/recovery|reclaim|hacked|retrieve.*funds|chargeback/.test(f)) return 'crypto_recovery_scam';
  if (/job|task|recruit|commission|optimize|salary|work from home/.test(f)) return 'job_task_crypto_scam';
  if (/impersonat|agent|sec|fbi|irs|bank|support|coinbase|binance|meta/.test(f)) return 'authority_or_platform_impersonation';
  if (/airdrop|giveaway|mining|staking|smart contract|liquidity|defi/.test(f)) return 'fake_crypto_investment';
  return 'real_crypto_scam_complaint';
}

function parseRssItems(xml) {
  const items = [];
  const reItem = /<(?:item|entry)\b[^>]*>([\s\S]*?)<\/(?:item|entry)>/gi;
  let m;
  while ((m = reItem.exec(xml)) !== null) {
    const block = m[1];
    const title = decodeHtml((block.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
    const desc = decodeHtml((block.match(/<(?:description|summary|content)\b[^>]*>([\s\S]*?)<\/(?:description|summary|content)>/i) || [])[1] || '');
    let link = (block.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i) || [])[1] || '';
    if (!link) {
      const mHref = block.match(/<link\b[^>]*href=["']([^"']+)["']/i);
      if (mHref) link = mHref[1];
    }
    link = decodeHtml(link).trim();
    const pubDate = decodeHtml((block.match(/<(?:pubDate|updated|published)\b[^>]*>([\s\S]*?)<\/(?:pubDate|updated|published)>/i) || [])[1] || '');
    let ngayDang = new Date().toISOString().slice(0, 10);
    const dParsed = Date.parse(pubDate);
    if (Number.isFinite(dParsed)) ngayDang = new Date(dParsed).toISOString().slice(0, 10);
    if (title && /^https:\/\//.test(link)) {
      items.push({ title, desc, link, ngayDang });
    }
  }
  return items;
}

function extractSocialPlatformTag(text) {
  const f = boDau(String(text || '').toLowerCase());
  const tags = [];
  if (/facebook|fanpage|messenger|hoi nhom|\bfb\b/.test(f)) tags.push('facebook');
  if (/marketplace/.test(f)) tags.push('marketplace');
  if (/zalo/.test(f)) tags.push('zalo');
  if (/telegram/.test(f)) tags.push('telegram');
  if (/whatsapp/.test(f)) tags.push('whatsapp');
  if (/tiktok/.test(f)) tags.push('tiktok');
  if (/nextdoor|hinge|tinder|bumble|instagram|wechat|line/.test(f)) tags.push('dating_social');
  return tags.length ? tags : ['general_online'];
}

async function crawlDfpiRealCases() {
  const raw = await fetchHttpsText(HF_SOURCES.dfpiCrypto, MAX_REDIRECTS, 20000);
  const lines = raw.split(/\r?\n/).filter((l) => l.trim());
  const seen = new Set();
  const records = [];
  const extractedDomains = new Set();

  for (const line of lines) {
    let obj;
    try { obj = JSON.parse(line); } catch { continue; }
    const narrativeRaw = String(obj.complaint_narrative || obj.narrative || obj.description || '').trim();
    if (narrativeRaw.length < 60) continue;
    const cleaned = scrubCaseText(narrativeRaw).slice(0, 900);
    const nk = normKey(cleaned.slice(0, 200));
    if (!nk || seen.has(nk)) continue;
    seen.add(nk);

    // Rút tên miền lừa đảo trong báo cáo nạn nhân (bỏ allowlist & redacted)
    const rawWeb = String(obj.website || obj.url || '');
    for (const tok of `${rawWeb} ${narrativeRaw}`.match(/\b[a-z0-9][a-z0-9-]{2,}\.(?:top|xyz|vip|cc|icu|shop|click|site|online|live|org|net|com|io|co|us|info|app|pro|ltd|club)\b/gi) || []) {
      const d = chuanHoaTenMien(tok);
      if (d && !laAllowlist(d) && !/^(facebook|whatsapp|telegram|instagram|tiktok|gmail|yahoo|outlook|coinbase|binance|kraken|apple|google|microsoft|nextdoor|tinder|hinge|bumble|linkedin|youtube|reddit|amazon|paypal|zelle|venmo|ebay|craigslist)\./i.test(d)) {
        extractedDomains.add(d);
      }
    }

    records.push({
      id: `dfpi-${String(records.length + 1).padStart(4, '0')}`,
      scamType: String(obj.scam_type || obj.type || 'crypto_scam').trim(),
      ho: guessDfpiHo(cleaned, String(obj.scam_type || '')),
      channel: detectChannel(cleaned),
      platforms: extractSocialPlatformTag(cleaned),
      text: cleaned,
      source: 'California DFPI Crypto Scam Tracker (via HuggingFace)',
      sourceUrl: 'https://huggingface.co/datasets/referencesource/dfpi-crypto-scam-tracker',
    });
  }

  const catalog = {
    version: SNAPSHOT_VERSION,
    crawledAt: new Date().toISOString(),
    sourceName: 'California DFPI Real Victim Crypto Scam Tracker (public narratives, PII-scrubbed)',
    sourceUrl: 'https://huggingface.co/datasets/referencesource/dfpi-crypto-scam-tracker',
    policyNote: 'Real victim complaint narratives reported to CA DFPI (many initiated on Facebook/WhatsApp/Nextdoor/dating apps), scrubbed for PII. Not tagged nguon="that".',
    totalUnique: records.length,
    extractedDomainsCount: extractedDomains.size,
    extractedDomains: [...extractedDomains].sort().slice(0, 600),
    records,
  };

  const evalSlice = stratifiedSample(records, 350).map((r, i) => ({
    id: `oddfpi-${String(i + 1).padStart(4, '0')}`,
    ho: r.ho,
    kenh: r.channel,
    ngon_ngu: 'en',
    noi_dung: r.text.slice(0, 650),
    muc_do: 'NGHI_NGO',
    toi_da: 'CAO',
    nguon: 'du_lieu_mo',
    source_ref: 'referencesource/dfpi-crypto-scam-tracker',
    source_url: r.sourceUrl,
  }));

  fs.mkdirSync(OUT_DLM_DIR, { recursive: true });
  fs.writeFileSync(OUT_DFPI_JSON, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  fs.writeFileSync(OUT_DFPI_JSONL, `${evalSlice.map((x) => JSON.stringify(x)).join('\n')}\n`, 'utf8');

  return { dfpiTotal: records.length, dfpiEval: evalSlice.length, dfpiDomains: catalog.extractedDomains.length };
}

async function crawlRecoveryDomains() {
  const raw = await fetchHttpsText(HF_SOURCES.cryptoRecovery, MAX_REDIRECTS, 15000);
  const rows = parseCsv(raw, 10000);
  const header = (rows[0] || []).map((h) => h.trim().toLowerCase());
  const iHost = header.indexOf('host');
  const iSource = header.indexOf('source');
  const iDate = header.indexOf('date');
  const iFcaClone = header.indexOf('fca_clone');
  const iFeeFirst = header.indexOf('fee_first');
  const iPromise = header.indexOf('promise');
  const iPolice = header.indexOf('police_partner');

  const seen = new Set();
  const entries = [];
  for (const r of rows.slice(1)) {
    const rawHost = String(r[iHost] || '').trim().toLowerCase();
    if (!rawHost || rawHost.includes('*') || !rawHost.includes('.')) continue;
    const host = chuanHoaTenMien(rawHost);
    if (!host || laAllowlist(host) || seen.has(host)) continue;
    seen.add(host);
    entries.push({
      domain: host,
      source: String(r[iSource] || 'public_registry').trim(),
      date: String(r[iDate] || '').trim(),
      fcaClone: String(r[iFcaClone] || '').trim() === 'yes',
      feeFirst: String(r[iFeeFirst] || '').trim() === 'yes',
      guaranteedPromise: String(r[iPromise] || '').trim() === 'yes',
      fakePolicePartner: String(r[iPolice] || '').trim() === 'yes',
    });
  }

  const catalog = {
    version: SNAPSHOT_VERSION,
    crawledAt: new Date().toISOString(),
    sourceName: 'Public Crypto Recovery Scam Websites 2026 (CC BY 4.0)',
    sourceUrl: 'https://huggingface.co/datasets/ocodata/crypto-recovery-scams-2026-11',
    license: 'CC-BY-4.0',
    totalDomains: entries.length,
    domains: entries.map((e) => e.domain).sort(),
    entries,
  };
  fs.writeFileSync(OUT_RECOVERY_JSON, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  return { recoveryDomains: entries.length };
}

async function crawlScamDialogues() {
  const raw = await fetchHttpsText(HF_SOURCES.scamDialogue, MAX_REDIRECTS, 20000);
  const rows = parseCsv(raw, 10000);
  const scams = [];
  const benigns = [];
  const seen = new Set();

  for (const r of rows.slice(1)) {
    if (r.length < 3) continue;
    const cleaned = scrubCaseText(r[0]).slice(0, 1200);
    if (cleaned.length < 50) continue;
    const nk = normKey(cleaned.slice(0, 200));
    if (!nk || seen.has(nk)) continue;
    seen.add(nk);
    const dType = String(r[1] || '').trim().toLowerCase();
    const lbl = String(r[2] || '').trim();
    const isScam = lbl === '1' || /scam|fraud/i.test(lbl) || (dType && !/non|legit|normal|benign/i.test(dType) && lbl !== '0');
    const rec = {
      id: `dlg-${String(seen.size).padStart(4, '0')}`,
      type: dType || (isScam ? 'scam_call' : 'benign_call'),
      label: isScam ? 'scam' : 'benign',
      text: cleaned,
      source: 'BothBosu/scam-dialogue (Apache 2.0)',
      sourceUrl: 'https://huggingface.co/datasets/BothBosu/scam-dialogue',
    };
    if (isScam) scams.push(rec);
    else benigns.push(rec);
  }

  const catalog = {
    version: SNAPSHOT_VERSION,
    crawledAt: new Date().toISOString(),
    sourceName: 'Multi-Turn Scam & Non-Scam Phone Dialogues (Apache 2.0)',
    sourceUrl: 'https://huggingface.co/datasets/BothBosu/scam-dialogue',
    license: 'Apache-2.0',
    totalUnique: scams.length + benigns.length,
    scamCount: scams.length,
    benignCount: benigns.length,
    records: [...scams, ...benigns],
  };

  const evalScams = stratifiedSample(scams, 250);
  const evalBenigns = stratifiedSample(benigns, 250);
  const evalRows = [
    ...evalScams.map((r, i) => ({
      id: `oddlg-s-${String(i + 1).padStart(4, '0')}`,
      ho: `dialogue_${r.type.replace(/[^a-z0-9]+/g, '_')}`,
      kenh: 'cuoc_goi',
      ngon_ngu: 'en',
      noi_dung: r.text.slice(0, 800),
      muc_do: 'NGHI_NGO',
      toi_da: 'CAO',
      nguon: 'du_lieu_mo',
      source_ref: r.source,
      source_url: r.sourceUrl,
    })),
    ...evalBenigns.map((r, i) => ({
      id: `oddlg-b-${String(i + 1).padStart(4, '0')}`,
      ho: 'dialogue_benign_call',
      kenh: 'cuoc_goi',
      ngon_ngu: 'en',
      noi_dung: r.text.slice(0, 800),
      muc_do: 'CHUA_THAY',
      toi_da: 'CHUA_THAY',
      nguon: 'du_lieu_mo',
      source_ref: r.source,
      source_url: r.sourceUrl,
    })),
  ];

  fs.writeFileSync(OUT_DIALOGUE_JSON, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  fs.writeFileSync(OUT_DIALOGUE_JSONL, `${evalRows.map((x) => JSON.stringify(x)).join('\n')}\n`, 'utf8');
  return { dlgTotal: catalog.totalUnique, dlgScam: scams.length, dlgBenign: benigns.length, dlgEval: evalRows.length };
}

async function crawlPhishingEmails() {
  const seen = new Set();
  const scams = [];
  const benigns = [];

  // 1. darkknight25/phishing_benign_email_dataset (MIT)
  try {
    const raw1 = await fetchHttpsText(HF_SOURCES.phishBenignEmail, MAX_REDIRECTS, 15000);
    for (const line of raw1.split(/\r?\n/)) {
      if (!line.trim()) continue;
      let o; try { o = JSON.parse(line); } catch { continue; }
      const joined = `${o.subject ? `${o.subject}. ` : ''}${o.body || ''}`.trim();
      const cleaned = scrubCaseText(joined).slice(0, 800);
      if (cleaned.length < 30) continue;
      const nk = normKey(cleaned.slice(0, 180));
      if (!nk || seen.has(nk)) continue;
      seen.add(nk);
      const isScam = /phish|scam|malic|fraud/i.test(String(o.label || ''));
      const rec = {
        id: `eml-dk-${seen.size}`,
        label: isScam ? 'scam' : 'benign',
        intent: String(o.intent || '').trim() || (isScam ? 'phishing_email' : 'benign_email'),
        text: cleaned,
        source: 'darkknight25/phishing_benign_email_dataset (MIT)',
        sourceUrl: 'https://huggingface.co/datasets/darkknight25/phishing_benign_email_dataset',
      };
      if (isScam) scams.push(rec);
      else benigns.push(rec);
    }
  } catch (err) {
    console.warn('[crawl-wave7] darkknight25 skipped:', err.message);
  }

  // 2. zefang-liu/phishing-email-dataset (LGPL-3.0, stream tối đa 8MB rồi ngắt để lấy mẫu cân bằng nhanh)
  let zefScam = 0;
  let zefBenign = 0;
  try {
    const raw2 = await new Promise((resolve, reject) => {
      const follow = (urlStr, left) => {
        if (!isTrustedWave7Url(urlStr)) return reject(new Error(`untrusted_host:${urlStr}`));
        const req = https.get(urlStr, { headers: { 'user-agent': 'KhoanDa/1.0', 'accept-encoding': 'identity' }, timeout: 20000 }, (res) => {
          const st = res.statusCode || 0;
          if (st >= 300 && st < 400 && res.headers.location && left > 0) {
            res.resume();
            return follow(new URL(res.headers.location, urlStr).toString(), left - 1);
          }
          if (st < 200 || st >= 300) { res.resume(); return reject(new Error(`http_${st}`)); }
          const chunks = []; let total = 0; let done = false;
          const finish = () => { if (!done) { done = true; resolve(Buffer.concat(chunks, total).toString('utf8')); } };
          res.on('data', (c) => {
            chunks.push(c); total += c.length;
            if (total >= 6 * 1024 * 1024) { res.destroy(); finish(); }
          });
          res.on('end', finish);
          res.on('close', finish);
          res.on('error', () => finish());
        });
        req.on('error', reject);
      };
      follow(HF_SOURCES.zefangEmail, 4);
    });
    const rows = parseCsv(raw2, 4000);
    for (const r of rows.slice(1)) {
      if (r.length < 3) continue;
      const lbl = String(r[2] || '').trim().toLowerCase();
      const isScam = lbl.includes('phishing');
      const isSafe = lbl.includes('safe');
      if (!isScam && !isSafe) continue;
      if (isScam && zefScam >= 500) continue;
      if (isSafe && zefBenign >= 500) continue;
      const cleaned = scrubCaseText(r[1]).slice(0, 750);
      if (cleaned.length < 40 || cleaned.length > 760) continue;
      const nk = normKey(cleaned.slice(0, 180));
      if (!nk || seen.has(nk)) continue;
      seen.add(nk);
      const rec = {
        id: `eml-zl-${seen.size}`,
        label: isScam ? 'scam' : 'benign',
        intent: isScam ? 'phishing_email_real' : 'safe_email_real',
        text: cleaned,
        source: 'zefang-liu/phishing-email-dataset (LGPL-3.0)',
        sourceUrl: 'https://huggingface.co/datasets/zefang-liu/phishing-email-dataset',
      };
      if (isScam) { scams.push(rec); zefScam += 1; }
      else { benigns.push(rec); zefBenign += 1; }
    }
  } catch (err) {
    console.warn('[crawl-wave7] zefang-liu skipped:', err.message);
  }

  const catalog = {
    version: SNAPSHOT_VERSION,
    crawledAt: new Date().toISOString(),
    sourceName: 'Public Phishing & Safe Email Corpora (darkknight25 + zefang-liu)',
    sources: [
      { name: 'darkknight25/phishing_benign_email_dataset', url: 'https://huggingface.co/datasets/darkknight25/phishing_benign_email_dataset' },
      { name: 'zefang-liu/phishing-email-dataset', url: 'https://huggingface.co/datasets/zefang-liu/phishing-email-dataset' },
    ],
    totalUnique: scams.length + benigns.length,
    scamCount: scams.length,
    benignCount: benigns.length,
    records: [...scams, ...benigns],
  };

  const evalScams = stratifiedSample(scams, 400);
  const evalBenigns = stratifiedSample(benigns, 400);
  const evalRows = [
    ...evalScams.map((r, i) => ({
      id: `odeml-s-${String(i + 1).padStart(4, '0')}`,
      ho: 'phishing_email_real',
      kenh: 'email',
      ngon_ngu: 'en',
      noi_dung: r.text.slice(0, 600),
      muc_do: 'NGHI_NGO',
      toi_da: 'CAO',
      nguon: 'du_lieu_mo',
      source_ref: r.source,
      source_url: r.sourceUrl,
    })),
    ...evalBenigns.map((r, i) => ({
      id: `odeml-b-${String(i + 1).padStart(4, '0')}`,
      ho: 'benign_email_real',
      kenh: 'email',
      ngon_ngu: 'en',
      noi_dung: r.text.slice(0, 600),
      muc_do: 'CHUA_THAY',
      toi_da: 'CHUA_THAY',
      nguon: 'du_lieu_mo',
      source_ref: r.source,
      source_url: r.sourceUrl,
    })),
  ];

  fs.writeFileSync(OUT_EMAILS_JSON, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  fs.writeFileSync(OUT_EMAIL_JSONL, `${evalRows.map((x) => JSON.stringify(x)).join('\n')}\n`, 'utf8');
  return { emailTotal: catalog.totalUnique, emailScam: scams.length, emailBenign: benigns.length, emailEval: evalRows.length };
}

async function crawlJobScams() {
  const raw = await fetchHttpsText(HF_SOURCES.internshipJob, MAX_REDIRECTS, 20000);
  const rows = parseCsv(raw, 6000);
  const header = (rows[0] || []).map((h) => h.trim().toLowerCase());
  const iText = header.indexOf('text');
  const iLabel = header.indexOf('label');
  const iFraud = header.indexOf('original_fraudulent');
  const seen = new Set();
  const scams = [];
  const benigns = [];

  for (const r of rows.slice(1)) {
    const cleaned = scrubCaseText(r[iText] || '').slice(0, 650);
    if (cleaned.length < 60) continue;
    const nk = normKey(cleaned.slice(0, 180));
    if (!nk || seen.has(nk)) continue;
    seen.add(nk);
    const isFraud = String(r[iFraud] || '').trim() === '1' || /scam|fake|fraud|1/i.test(String(r[iLabel] || ''));
    if (isFraud && scams.length < 250) {
      scams.push({
        id: `odjob-s-${String(scams.length + 1).padStart(4, '0')}`,
        ho: 'fake_job_recruitment',
        kenh: 'khac',
        ngon_ngu: 'en',
        noi_dung: cleaned,
        muc_do: 'NGHI_NGO',
        toi_da: 'CAO',
        nguon: 'du_lieu_mo',
        source_ref: 'agnialf/Internship-Job-Scam-Dataset',
        source_url: 'https://huggingface.co/datasets/agnialf/Internship-Job-Scam-Dataset',
      });
    } else if (!isFraud && benigns.length < 250) {
      benigns.push({
        id: `odjob-b-${String(benigns.length + 1).padStart(4, '0')}`,
        ho: 'benign_job_posting',
        kenh: 'khac',
        ngon_ngu: 'en',
        noi_dung: cleaned,
        muc_do: 'CHUA_THAY',
        toi_da: 'CHUA_THAY',
        nguon: 'du_lieu_mo',
        source_ref: 'agnialf/Internship-Job-Scam-Dataset',
        source_url: 'https://huggingface.co/datasets/agnialf/Internship-Job-Scam-Dataset',
      });
    }
    if (scams.length >= 250 && benigns.length >= 250) break;
  }

  const all = [...scams, ...benigns];
  fs.writeFileSync(OUT_JOB_JSONL, `${all.map((x) => JSON.stringify(x)).join('\n')}\n`, 'utf8');
  return { jobScam: scams.length, jobBenign: benigns.length, jobEval: all.length };
}

function loadExistingBaoChi() {
  const norms = new Set();
  const toks = [];
  if (!fs.existsSync(BAO_CHI_DIR)) return { norms, toks };
  for (const f of fs.readdirSync(BAO_CHI_DIR)) {
    if (!f.endsWith('.jsonl') || f === path.basename(OUT_BC_W7_JSONL)) continue;
    for (const line of fs.readFileSync(path.join(BAO_CHI_DIR, f), 'utf8').split(/\r?\n/)) {
      if (!line.trim()) continue;
      try {
        const o = JSON.parse(line);
        const nk = normKey(o.noi_dung);
        if (nk) norms.add(nk);
        toks.push(tokenSet(o.noi_dung));
      } catch { /* bỏ qua */ }
    }
  }
  return { norms, toks };
}

async function crawlSocialPressWave7() {
  const { norms, toks } = loadExistingBaoChi();
  const seen = new Set();
  const records = [];
  const feedStats = [];

  const isDup = (text) => {
    const nk = normKey(text);
    if (!nk || norms.has(nk) || seen.has(nk)) return true;
    const t = tokenSet(text);
    for (const p of toks) {
      if (jaccard(t, p) >= 0.72) return true;
    }
    return false;
  };

  const results = await Promise.allSettled(RSS_WAVE7.map(async (f) => ({ f, xml: await fetchHttpsText(f.rss) })));
  for (let i = 0; i < results.length; i += 1) {
    const feed = RSS_WAVE7[i];
    const r = results[i];
    if (r.status !== 'fulfilled') {
      feedStats.push({ name: feed.ten, status: 'error', error: r.reason?.message });
      continue;
    }
    const items = parseRssItems(r.value.xml);
    let added = 0;
    for (const it of items) {
      if (added >= 30) break;
      const combined = `${it.title}. ${it.desc}`;
      const folded = boDau(combined.toLowerCase());
      const isScam = feed.lang === 'vi'
        ? (TLD.LA_TIN_LUA_DAO.test(folded) || EXTRA_SCAM_VN_RE.test(folded)) && /lua dao|chiem doat|gia danh|mao danh|canh bao|sap bay|thu doan|chieu tro|bi lua|mat tien|bat coc|tin dung den|vay app|link la|app gia|ma doc/.test(folded)
        : (TLD.LA_TIN_LUA_DAO_EN.test(folded) || EXTRA_SCAM_EN_RE.test(folded));
      if (!isScam) continue;

      const cleaned = scrubCaseText(it.desc || it.title).slice(0, 380);
      if (cleaned.length < 40 || isDup(cleaned)) continue;
      seen.add(normKey(cleaned));
      toks.push(tokenSet(cleaned));
      records.push({
        id: `sw7-${String(records.length + 1).padStart(3, '0')}`,
        source: feed.ten,
        url: it.link,
        ngayDang: it.ngayDang,
        lang: feed.lang,
        platforms: extractSocialPlatformTag(combined),
        title: scrubCaseText(it.title),
        text: cleaned,
      });
      added += 1;
    }
    feedStats.push({ name: feed.ten, status: 200, items: items.length, scamAdded: added });
  }

  const catalog = {
    version: SNAPSHOT_VERSION,
    crawledAt: new Date().toISOString(),
    sourceName: 'Wave 7 Vietnamese & Global Social/Press Scam Warnings',
    counts: {
      total: records.length,
      vi: records.filter((r) => r.lang === 'vi').length,
      en: records.filter((r) => r.lang === 'en').length,
      okFeeds: feedStats.filter((f) => f.status === 200).length,
      totalFeeds: feedStats.length,
    },
    feedStats,
    records,
  };

  const evalRows = records.slice(0, 120).map((r, i) => ({
    id: `bcw7-${String(i + 1).padStart(3, '0')}`,
    ho: r.platforms.includes('facebook') ? 'facebook_social_scam_news' : 'canh_bao_thu_doan',
    kenh: r.platforms.includes('facebook') ? 'facebook' : (r.platforms.includes('zalo') ? 'zalo' : 'khac'),
    ngon_ngu: r.lang,
    noi_dung: r.text,
    muc_do: 'NGHI_NGO',
    toi_da: 'CAO',
    nguon: 'bao_chi',
    url: r.url,
    ngay_dang: r.ngayDang,
    ghi_chu: `${r.source}; ${r.title}`,
  }));

  fs.writeFileSync(OUT_SOCIAL_W7_JSON, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  fs.writeFileSync(OUT_BC_W7_JSONL, `${evalRows.map((x) => JSON.stringify(x)).join('\n')}\n`, 'utf8');
  return { ...catalog.counts, evalRows: evalRows.length };
}

async function runWave7() {
  const summary = { ok: true, version: SNAPSHOT_VERSION };
  const tasks = [
    ['dfpi', crawlDfpiRealCases],
    ['recovery', crawlRecoveryDomains],
    ['dialogues', crawlScamDialogues],
    ['emails', crawlPhishingEmails],
    ['jobs', crawlJobScams],
    ['socialPress', crawlSocialPressWave7],
  ];
  for (const [key, fn] of tasks) {
    try {
      summary[key] = await fn();
    } catch (err) {
      summary[key] = { error: err.message };
    }
  }
  console.log(JSON.stringify(summary, null, 2));
  return summary;
}

if (require.main === module) {
  runWave7().catch((err) => {
    console.error('[crawl-wave7-cases] failed:', err);
    process.exit(1);
  });
}

module.exports = {
  TRUSTED_WAVE7_HOSTS,
  isTrustedWave7Url,
  scrubCaseText,
  parseCsv,
  parseRssItems,
  runWave7,
};
