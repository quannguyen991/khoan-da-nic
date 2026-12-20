#!/usr/bin/env node
'use strict';
/**
 * CRAWLER WAVE 8 — MỞ RỘNG ĐỒ SỘ: SMS OTP, CUỘC GỌI LỪA ĐẢO 8 LỚP,
 * HỘI THOẠI SOCIAL ENGINEERING, EMAIL PHISHING CỔ ĐIỂN & MỚI (NAZARIO/NIGERIAN FRAUD),
 * TÊN MIỀN ĐỘC HẠI/PHISHING DISCORD & HAGEZI, VÀ RSS CẢNH BÁO AN NINH TOÀN CẦU/VN.
 *
 * §6.8: Chỉ kết nối HTTPS tới `TRUSTED_WAVE8_HOSTS`, không vượt login/CAPTCHA.
 * §6.9 / §12: Khử sạch PII trước khi ghi ra đĩa.
 * §11: KHÔNG gán `nguon: "that"` cho dữ liệu crawl/mở (`nguon: "du_lieu_mo"` / `"bao_chi"`).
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
const OUT_DLM_DIR = path.join(ROOT, 'eval', 'du-lieu-mo');
const BAO_CHI_DIR = path.join(ROOT, 'eval', 'bao-chi');

const OUT_OTP_JSON = path.join(DATA_DIR, 'sms-otp-spam-2026.json');
const OUT_CALLS_8CLASS_JSON = path.join(DATA_DIR, 'scam-calls-8class-2026.json');
const OUT_SE_CONVOS_JSON = path.join(DATA_DIR, 'social-eng-convos-2026.json');
const OUT_AURA_EMAILS_JSON = path.join(DATA_DIR, 'aura-phishing-emails-2026.json');
const OUT_EXTRA_DOMAINS_JSON = path.join(DATA_DIR, 'scam-domains-wave8-2026.json');
const OUT_NEWS_W8_JSON = path.join(DATA_DIR, 'cyber-alerts-wave8-2026-12.json');

const OUT_OTP_JSONL = path.join(OUT_DLM_DIR, 'sms-otp-spam-2026.jsonl');
const OUT_CALLS_JSONL = path.join(OUT_DLM_DIR, 'scam-calls-8class-2026.jsonl');
const OUT_SE_JSONL = path.join(OUT_DLM_DIR, 'social-eng-convos-2026.jsonl');
const OUT_AURA_JSONL = path.join(OUT_DLM_DIR, 'aura-phishing-emails-2026.jsonl');
const OUT_BC_W8_JSONL = path.join(BAO_CHI_DIR, 'bao-chi-wave8-2026-12.jsonl');

const SNAPSHOT_VERSION = '2026.12.19+8';
const TIMEOUT_MS = 12000;
const MAX_REDIRECTS = 4;

const TRUSTED_WAVE8_HOSTS = new Set([
  'huggingface.co',
  'raw.githubusercontent.com',
  'www.sec.gov',
  'www.ic3.gov',
  'www.cyber.gc.ca',
  'www.kaspersky.com',
  'vnexpress.net',
  'tuoitre.vn',
  'dantri.com.vn',
  'vietnamnet.vn',
  'thanhnien.vn',
  'www.sggp.org.vn',
  'tienphong.vn',
  'baotintuc.vn',
  'baochinhphu.vn',
  'vtv.vn',
]);

const SOURCES = {
  smsOtp: 'https://huggingface.co/datasets/alusci/sms-otp-spam-dataset/resolve/main/SMS_OTP_10000_samples.csv',
  scamCalls8: 'https://huggingface.co/datasets/Malikawan512/scam-calls-8class/resolve/main/scam_calls_6500_combined.jsonl',
  seConvo: 'https://huggingface.co/datasets/Ngadou/social-engineering-convo/resolve/main/text.csv',
  nazario: 'https://huggingface.co/datasets/kudzaiprichard/aura-phishing-email-corpus/resolve/main/Nazario.csv',
  nigerianFraud: 'https://huggingface.co/datasets/kudzaiprichard/aura-phishing-email-corpus/resolve/main/Nigerian_Fraud.csv',
  discordScamLinks: 'https://raw.githubusercontent.com/Discord-AntiScam/scam-links/main/list.txt',
  doginoScamUrls: 'https://raw.githubusercontent.com/Dogino/Discord-Phishing-URLs/main/scam-urls.txt',
  hageziFake: 'https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/fake-onlydomains.txt',
  romainMalicious: 'https://raw.githubusercontent.com/romainmarcoux/malicious-domains/main/full-domains-aa.txt',
};

const RSS_W8 = [
  { ten: 'US SEC Press Releases', rss: 'https://www.sec.gov/news/pressreleases.rss', lang: 'en' },
  { ten: 'FBI IC3 CSA', rss: 'https://www.ic3.gov/CSA/RSS', lang: 'en' },
  { ten: 'Canadian Centre for Cyber Security', rss: 'https://www.cyber.gc.ca/api/cccs/atom/v1/get?feed=alerts_advisories&lang=en', lang: 'en' },
  { ten: 'Kaspersky Daily Blog', rss: 'https://www.kaspersky.com/blog/feed/', lang: 'en' },
  { ten: 'VnExpress Kinh doanh', rss: 'https://vnexpress.net/rss/kinh-doanh.rss', lang: 'vi' },
  { ten: 'Tuổi Trẻ Kinh doanh', rss: 'https://tuoitre.vn/rss/kinh-doanh.rss', lang: 'vi' },
  { ten: 'Dân Trí Công nghệ', rss: 'https://dantri.com.vn/rss/cong-nghe.rss', lang: 'vi' },
  { ten: 'VietnamNet Kinh doanh', rss: 'https://vietnamnet.vn/kinh-doanh.rss', lang: 'vi' },
  { ten: 'Thanh Niên Kinh tế', rss: 'https://thanhnien.vn/rss/kinh-te.rss', lang: 'vi' },
  { ten: 'Báo Tin tức Kinh tế', rss: 'https://baotintuc.vn/rss/kinh-te.rss', lang: 'vi' },
  { ten: 'Báo Chính phủ Kinh tế', rss: 'https://baochinhphu.vn/kinh-te.rss', lang: 'vi' },
];

function isTrustedWave8Url(urlStr) {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== 'https:' || u.username || u.password) return false;
    const h = u.hostname.toLowerCase();
    return TRUSTED_WAVE8_HOSTS.has(h) || h.endsWith('.hf.co') || h.endsWith('.huggingface.co');
  } catch {
    return false;
  }
}

function fetchStreamText(urlStr, maxBytes = 12 * 1024 * 1024, redirectsLeft = MAX_REDIRECTS, timeoutMs = TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    if (!isTrustedWave8Url(urlStr)) return reject(new Error(`untrusted_host:${urlStr}`));
    let settled = false;
    const finish = (fn, val) => { if (!settled) { settled = true; clearTimeout(timer); fn(val); } };
    const req = https.get(urlStr, {
      agent: false,
      headers: { 'user-agent': 'KhoanDa/1.0 (+crawl-wave8-massive)', 'accept-encoding': 'identity', connection: 'close' },
      timeout: timeoutMs,
    }, (res) => {
      const st = res.statusCode || 0;
      if (st >= 300 && st < 400 && res.headers.location && redirectsLeft > 0) {
        res.resume();
        let nextUrl;
        try { nextUrl = new URL(res.headers.location, urlStr).toString(); } catch { return finish(reject, new Error('bad_redirect')); }
        clearTimeout(timer);
        settled = true;
        return resolve(fetchStreamText(nextUrl, maxBytes, redirectsLeft - 1, timeoutMs));
      }
      if (st < 200 || st >= 300) { res.resume(); return finish(reject, new Error(`http_${st}`)); }
      const chunks = [];
      let total = 0;
      res.on('data', (c) => {
        const buf = Buffer.isBuffer(c) ? c : Buffer.from(c);
        chunks.push(buf);
        total += buf.byteLength;
        if (total >= maxBytes) { res.destroy(); finish(resolve, Buffer.concat(chunks, total).toString('utf8')); }
      });
      res.on('end', () => finish(resolve, Buffer.concat(chunks, total).toString('utf8')));
      res.on('close', () => finish(resolve, Buffer.concat(chunks, total).toString('utf8')));
      res.on('error', (e) => finish(reject, e));
    });
    const timer = setTimeout(() => { req.destroy(); finish(reject, new Error('hard_timeout')); }, timeoutMs + 5000);
    req.on('timeout', () => { req.destroy(); finish(reject, new Error('timeout')); });
    req.on('error', (e) => finish(reject, e));
  });
}

function parseCsv(text, maxRows = 20000) {
  const rows = []; let row = []; let field = ''; let inQ = false;
  const s = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (inQ) {
      if (c === '"' && s[i + 1] === '"') { field += '"'; i += 1; }
      else if (c === '"') inQ = false;
      else field += c;
    } else if (c === '"') inQ = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') {
      row.push(field.replace(/\r$/, ''));
      rows.push(row);
      row = []; field = '';
      if (rows.length >= maxRows) return rows;
    } else field += c;
  }
  if (field.length > 0 || row.length > 0) { row.push(field.replace(/\r$/, '')); rows.push(row); }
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

function scrubText(raw) {
  let s = decodeHtml(raw).replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
  if (!s) return '';
  s = scrubPii(s, { preserveUrls: true, stripUnverifiedHotlines: false }).text || s;
  return s
    .replace(/(?<![\d.])(?:\+?84|0)(?:3|5|7|8|9)\d{7,9}\b/g, '[SDT]')
    .replace(/(?<![\d.])(?:\+?44\s?7\d{3}|\(?07\d{3}\)?)\s?\d{3}\s?\d{3}\b/g, '[SDT]')
    .replace(/(?<![\d.])(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/g, '[SDT]')
    .replace(/(?<![\d.])\d{3}[-\s]\d{2}[-\s]\d{4}\b/g, '[SSN]')
    .replace(/(?<![\d.])0\d{11}(?!\d)/g, '[CCCD]')
    .replace(/(?<![\d.])\b0\d{9,10}\b/g, '[SDT]')
    .replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, '[EMAIL]')
    .replace(/\b\d{10,16}\b/g, '[STK]')
    .replace(/\s+/g, ' ')
    .trim();
}

function normKey(s) {
  return boDau(String(s || '').toLowerCase()).replace(/[^a-z0-9]+/g, ' ').trim();
}

function stratifiedSample(arr, maxCount) {
  if (arr.length <= maxCount) return arr;
  const step = arr.length / maxCount;
  const out = [];
  for (let i = 0; i < maxCount; i += 1) out.push(arr[Math.floor(i * step)]);
  return out;
}

function parseRssItems(xml) {
  const items = [];
  const reItem = /<(?:item|entry)\b[^>]*>([\s\S]*?)<\/(?:item|entry)>/gi;
  let m;
  while ((m = reItem.exec(xml)) !== null) {
    const b = m[1];
    const title = decodeHtml((b.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
    const desc = decodeHtml((b.match(/<(?:description|summary|content)\b[^>]*>([\s\S]*?)<\/(?:description|summary|content)>/i) || [])[1] || '');
    let link = (b.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i) || [])[1] || '';
    if (!link) {
      const mHref = b.match(/<link\b[^>]*href=["']([^"']+)["']/i);
      if (mHref) link = mHref[1];
    }
    link = decodeHtml(link).trim();
    const pubDate = decodeHtml((b.match(/<(?:pubDate|updated|published)\b[^>]*>([\s\S]*?)<\/(?:pubDate|updated|published)>/i) || [])[1] || '');
    let ngayDang = new Date().toISOString().slice(0, 10);
    const dp = Date.parse(pubDate);
    if (Number.isFinite(dp)) ngayDang = new Date(dp).toISOString().slice(0, 10);
    if (title && /^https:\/\//.test(link)) items.push({ title, desc, link, ngayDang });
  }
  return items;
}

async function crawlSmsOtpSpam() {
  const raw = await fetchStreamText(SOURCES.smsOtp, 6 * 1024 * 1024);
  const rows = parseCsv(raw, 12000);
  const seen = new Set();
  const valids = [];
  const spams = [];

  for (const r of rows.slice(1)) {
    if (r.length < 3) continue;
    const text = scrubText(r[1]);
    const lbl = String(r[2] || '').trim().toLowerCase();
    if (text.length < 15 || !lbl) continue;
    const nk = normKey(text);
    if (!nk || seen.has(nk)) continue;
    seen.add(nk);
    const isSpam = /spam|scam|fake|phish|fraud|not\s*valid|invalid/.test(lbl);
    const rec = { id: `otp-${seen.size}`, label: isSpam ? 'scam' : 'benign', rawLabel: lbl, text };
    if (isSpam) spams.push(rec);
    else valids.push(rec);
  }

  const catalog = {
    version: SNAPSHOT_VERSION,
    crawledAt: new Date().toISOString(),
    sourceName: 'SMS OTP & OTP-Spam Benchmark (alusci/sms-otp-spam-dataset, MIT)',
    sourceUrl: 'https://huggingface.co/datasets/alusci/sms-otp-spam-dataset',
    license: 'MIT',
    rawRowsScanned: rows.length - 1,
    totalUnique: spams.length + valids.length,
    scamCount: spams.length,
    benignCount: valids.length,
    records: [...spams, ...valids],
  };

  const evalRows = [
    ...stratifiedSample(spams, 300).map((r, i) => ({
      id: `odotp-s-${String(i + 1).padStart(4, '0')}`,
      ho: 'otp_spam_sms',
      kenh: 'sms',
      ngon_ngu: 'en',
      noi_dung: r.text,
      muc_do: 'NGHI_NGO',
      toi_da: 'CAO',
      nguon: 'du_lieu_mo',
      source_ref: 'alusci/sms-otp-spam-dataset',
      source_url: catalog.sourceUrl,
    })),
    ...stratifiedSample(valids, 300).map((r, i) => ({
      id: `odotp-b-${String(i + 1).padStart(4, '0')}`,
      ho: 'legit_otp_sms',
      kenh: 'sms',
      ngon_ngu: 'en',
      noi_dung: r.text,
      muc_do: 'CHUA_THAY',
      toi_da: 'CHUA_THAY',
      nguon: 'du_lieu_mo',
      source_ref: 'alusci/sms-otp-spam-dataset',
      source_url: catalog.sourceUrl,
    })),
  ];

  fs.mkdirSync(OUT_DLM_DIR, { recursive: true });
  fs.writeFileSync(OUT_OTP_JSON, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  fs.writeFileSync(OUT_OTP_JSONL, `${evalRows.map((x) => JSON.stringify(x)).join('\n')}\n`, 'utf8');
  return { rawRows: rows.length - 1, unique: catalog.totalUnique, scam: spams.length, benign: valids.length, evalRows: evalRows.length };
}

async function crawlScamCalls8Class() {
  const raw = await fetchStreamText(SOURCES.scamCalls8, 16 * 1024 * 1024);
  const lines = raw.split(/\r?\n/).filter((l) => l.trim());
  const seen = new Set();
  const scams = [];
  const benigns = [];

  for (const line of lines) {
    let o; try { o = JSON.parse(line); } catch { continue; }
    const transcriptTxt = String(o.transcript || '').trim();
    if (transcriptTxt.length < 40) continue;
    const cleaned = scrubText(transcriptTxt).slice(0, 950);
    const nk = normKey(cleaned.slice(0, 180));
    if (!nk || seen.has(nk)) continue;
    seen.add(nk);

    const lblName = String(o.label_name || '').toLowerCase();
    const isScam = o.label === 1 || lblName === 'scam';
    const isBenign = o.label === 0 || /benign|legit|normal|safe|non/.test(lblName);
    if (!isScam && !isBenign) continue;
    const scamType = String(o.scam_type || o.domain || (isScam ? 'scam_call' : 'benign_call')).toLowerCase();

    const rec = {
      id: `call8-${seen.size}`,
      label: isScam ? 'scam' : 'benign',
      scamType,
      hardNegative: Boolean(o.hard_negative),
      text: cleaned,
      lang: 'mixed',
    };
    if (isScam) scams.push(rec);
    else benigns.push(rec);
  }

  const keepScams = stratifiedSample(scams, 1500);
  const keepBenigns = stratifiedSample(benigns, 1500);
  const catalog = {
    version: SNAPSHOT_VERSION,
    crawledAt: new Date().toISOString(),
    sourceName: '8-Class Scam Calls Corpus (Malikawan512/scam-calls-8class, English/Roman-Urdu code-switched)',
    sourceUrl: 'https://huggingface.co/datasets/Malikawan512/scam-calls-8class',
    totalScanned: lines.length,
    totalScamFound: scams.length,
    totalBenignFound: benigns.length,
    storedCount: keepScams.length + keepBenigns.length,
    records: [...keepScams, ...keepBenigns],
  };

  const evalRows = [
    ...stratifiedSample(keepScams, 250).map((r, i) => ({
      id: `odc8-s-${String(i + 1).padStart(4, '0')}`,
      ho: `call8_${r.scamType.replace(/[^a-z0-9]+/g, '_').slice(0, 32)}`,
      kenh: 'cuoc_goi',
      ngon_ngu: 'mixed',
      noi_dung: r.text.slice(0, 700),
      muc_do: 'NGHI_NGO',
      toi_da: 'CAO',
      nguon: 'du_lieu_mo',
      source_ref: 'Malikawan512/scam-calls-8class',
      source_url: catalog.sourceUrl,
    })),
    ...stratifiedSample(keepBenigns, 250).map((r, i) => ({
      id: `odc8-b-${String(i + 1).padStart(4, '0')}`,
      ho: 'call8_benign',
      kenh: 'cuoc_goi',
      ngon_ngu: 'mixed',
      noi_dung: r.text.slice(0, 700),
      muc_do: 'CHUA_THAY',
      toi_da: 'CHUA_THAY',
      nguon: 'du_lieu_mo',
      source_ref: 'Malikawan512/scam-calls-8class',
      source_url: catalog.sourceUrl,
    })),
  ];

  fs.writeFileSync(OUT_CALLS_8CLASS_JSON, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  fs.writeFileSync(OUT_CALLS_JSONL, `${evalRows.map((x) => JSON.stringify(x)).join('\n')}\n`, 'utf8');
  return { scanned: lines.length, scamFound: scams.length, benignFound: benigns.length, stored: catalog.storedCount, evalRows: evalRows.length };
}

async function crawlSocialEngConvos() {
  const raw = await fetchStreamText(SOURCES.seConvo, 6 * 1024 * 1024);
  const rows = parseCsv(raw, 10000);
  const seen = new Set();
  const scams = [];
  const benigns = [];

  for (const r of rows.slice(1)) {
    if (r.length < 2) continue;
    const cleaned = scrubText(r[0]).slice(0, 900);
    if (cleaned.length < 30) continue;
    const nk = normKey(cleaned.slice(0, 180));
    if (!nk || seen.has(nk)) continue;
    seen.add(nk);
    const cls = String(r[1] || '').trim().toLowerCase();
    const isScam = /scam|fraud|phish|social engineering/.test(cls) && !/not|non|legit|safe|benign/.test(cls);
    const rec = { id: `se-${seen.size}`, label: isScam ? 'scam' : 'benign', reason: scrubText(r[2] || ''), text: cleaned };
    if (isScam) scams.push(rec);
    else benigns.push(rec);
  }

  const catalog = {
    version: SNAPSHOT_VERSION,
    crawledAt: new Date().toISOString(),
    sourceName: 'Social Engineering Conversations (Ngadou/social-engineering-convo, Apache 2.0)',
    sourceUrl: 'https://huggingface.co/datasets/Ngadou/social-engineering-convo',
    license: 'Apache-2.0',
    totalUnique: scams.length + benigns.length,
    scamCount: scams.length,
    benignCount: benigns.length,
    records: [...scams, ...benigns],
  };

  const evalRows = [
    ...stratifiedSample(scams, 250).map((r, i) => ({
      id: `odse-s-${String(i + 1).padStart(4, '0')}`,
      ho: 'social_engineering_convo',
      kenh: 'cuoc_goi',
      ngon_ngu: 'en',
      noi_dung: r.text.slice(0, 750),
      muc_do: 'NGHI_NGO',
      toi_da: 'CAO',
      nguon: 'du_lieu_mo',
      source_ref: 'Ngadou/social-engineering-convo',
      source_url: catalog.sourceUrl,
    })),
    ...stratifiedSample(benigns, 250).map((r, i) => ({
      id: `odse-b-${String(i + 1).padStart(4, '0')}`,
      ho: 'benign_conversation',
      kenh: 'cuoc_goi',
      ngon_ngu: 'en',
      noi_dung: r.text.slice(0, 750),
      muc_do: 'CHUA_THAY',
      toi_da: 'CHUA_THAY',
      nguon: 'du_lieu_mo',
      source_ref: 'Ngadou/social-engineering-convo',
      source_url: catalog.sourceUrl,
    })),
  ];

  fs.writeFileSync(OUT_SE_CONVOS_JSON, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  fs.writeFileSync(OUT_SE_JSONL, `${evalRows.map((x) => JSON.stringify(x)).join('\n')}\n`, 'utf8');
  return { unique: catalog.totalUnique, scam: scams.length, benign: benigns.length, evalRows: evalRows.length };
}

async function crawlAuraPhishingEmails() {
  const seen = new Set();
  const records = [];
  const stats = {};

  for (const [name, url, ho] of [
    ['Nazario', SOURCES.nazario, 'nazario_phishing_email'],
    ['Nigerian_Fraud', SOURCES.nigerianFraud, 'advance_fee_419_email'],
  ]) {
    try {
      const raw = await fetchStreamText(url, 8 * 1024 * 1024);
      const rows = parseCsv(raw, 5000);
      let added = 0;
      for (const r of rows.slice(1)) {
        if (r.length < 7) continue;
        const subject = String(r[3] || '');
        const body = String(r[4] || '');
        if (/DON'T DELETE THIS MESSAGE|FOLDER INTERNAL DATA/i.test(subject)) continue;
        const cleaned = scrubText(`${subject}. ${body}`).slice(0, 800);
        if (cleaned.length < 60) continue;
        const nk = normKey(cleaned.slice(0, 180));
        if (!nk || seen.has(nk)) continue;
        seen.add(nk);
        records.push({
          id: `aura-${name.toLowerCase()}-${added + 1}`,
          corpus: name,
          ho,
          label: 'scam',
          text: cleaned,
          source: 'kudzaiprichard/aura-phishing-email-corpus (CC BY 4.0)',
          sourceUrl: 'https://huggingface.co/datasets/kudzaiprichard/aura-phishing-email-corpus',
        });
        added += 1;
        if (added >= 600) break;
      }
      stats[name] = added;
    } catch (err) {
      stats[name] = `err:${err.message}`;
    }
  }

  const catalog = {
    version: SNAPSHOT_VERSION,
    crawledAt: new Date().toISOString(),
    sourceName: 'Aura Phishing Email Corpus (Nazario + Nigerian 419 Advance-Fee Fraud, CC BY 4.0)',
    sourceUrl: 'https://huggingface.co/datasets/kudzaiprichard/aura-phishing-email-corpus',
    license: 'CC-BY-4.0',
    stats,
    totalUnique: records.length,
    records,
  };

  const evalRows = stratifiedSample(records, 500).map((r, i) => ({
    id: `odaura-${String(i + 1).padStart(4, '0')}`,
    ho: r.ho,
    kenh: 'email',
    ngon_ngu: 'en',
    noi_dung: r.text.slice(0, 650),
    muc_do: 'NGHI_NGO',
    toi_da: 'CAO',
    nguon: 'du_lieu_mo',
    source_ref: r.source,
    source_url: r.sourceUrl,
  }));

  fs.writeFileSync(OUT_AURA_EMAILS_JSON, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  fs.writeFileSync(OUT_AURA_JSONL, `${evalRows.map((x) => JSON.stringify(x)).join('\n')}\n`, 'utf8');
  return { totalUnique: records.length, stats, evalRows: evalRows.length };
}

async function crawlExtraScamDomains() {
  const existing = new Set();
  try {
    const prev = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'phishing-domains-crawled.json'), 'utf8'));
    for (const d of prev.domains || []) existing.add(String(d).toLowerCase());
  } catch { /* bỏ qua */ }

  const newDomains = new Set();
  const feedStats = [];

  for (const [name, url] of [
    ['Discord-AntiScam', SOURCES.discordScamLinks],
    ['Dogino-Discord-Phishing', SOURCES.doginoScamUrls],
    ['HaGeZi-Fake', SOURCES.hageziFake],
    ['RomainMarcoux-Malicious', SOURCES.romainMalicious],
  ]) {
    try {
      const raw = await fetchStreamText(url, 4 * 1024 * 1024);
      let added = 0;
      for (const line of raw.split(/\r?\n/)) {
        const s = line.trim();
        if (!s || s.startsWith('#') || s.startsWith('!')) continue;
        const d = chuanHoaTenMien(s);
        if (!d || d.length < 4 || !d.includes('.') || laAllowlist(d)) continue;
        if (/\.(?:gov|edu|mil)(?:\.[a-z]{2})?$/.test(d)) continue;
        if (existing.has(d) || newDomains.has(d)) continue;
        newDomains.add(d);
        added += 1;
        if (added >= 6000) break;
      }
      feedStats.push({ name, status: 200, newAdded: added });
    } catch (err) {
      feedStats.push({ name, status: 'error', error: err.message });
    }
  }

  const domains = [...newDomains].sort();
  const catalog = {
    version: SNAPSHOT_VERSION,
    crawledAt: new Date().toISOString(),
    sourceName: 'Wave 8 Fresh Scam & Fake-Store Domain Feeds (Discord AntiScam, Dogino, HaGeZi Fake, RomainMarcoux)',
    feedStats,
    totalNewUniqueDomains: domains.length,
    domains,
  };
  fs.writeFileSync(OUT_EXTRA_DOMAINS_JSON, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  return { totalNewUniqueDomains: domains.length, feedStats };
}

async function crawlCyberAlertsWave8() {
  const seen = new Set();
  const records = [];
  const feedStats = [];

  const res = await Promise.allSettled(RSS_W8.map(async (f) => ({ f, xml: await fetchStreamText(f.rss, 1024 * 1024) })));
  for (let i = 0; i < res.length; i += 1) {
    const feed = RSS_W8[i];
    const r = res[i];
    if (r.status !== 'fulfilled') {
      feedStats.push({ name: feed.ten, status: 'error', error: r.reason?.message });
      continue;
    }
    const items = parseRssItems(r.value.xml);
    let added = 0;
    for (const it of items) {
      const combined = `${it.title}. ${it.desc}`;
      const folded = boDau(combined.toLowerCase());
      const ok = feed.lang === 'vi'
        ? TLD.LA_TIN_LUA_DAO.test(folded)
        : TLD.LA_TIN_LUA_DAO_EN.test(folded) || /\b(scam|fraud|phishing|ransomware|malware|impersonat|crypto|SEC charges|investment scheme|ponzi|extortion)\b/i.test(combined);
      if (!ok) continue;
      const cleaned = scrubText(it.desc || it.title).slice(0, 380);
      const nk = normKey(cleaned);
      if (cleaned.length < 40 || !nk || seen.has(nk)) continue;
      seen.add(nk);
      records.push({
        id: `cw8-${String(records.length + 1).padStart(3, '0')}`,
        source: feed.ten,
        url: it.link,
        ngayDang: it.ngayDang,
        lang: feed.lang,
        title: scrubText(it.title),
        text: cleaned,
      });
      added += 1;
      if (added >= 25) break;
    }
    feedStats.push({ name: feed.ten, status: 200, items: items.length, added });
  }

  const catalog = {
    version: SNAPSHOT_VERSION,
    crawledAt: new Date().toISOString(),
    sourceName: 'Wave 8 Global Agency & VN Financial Scam Alerts (SEC, IC3, CCCS, Kaspersky, VN Press)',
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

  const evalRows = records.map((r, i) => ({
    id: `bcw8-${String(i + 1).padStart(3, '0')}`,
    ho: r.lang === 'vi' ? 'canh_bao_tai_chinh_vn' : 'global_cyber_fraud_alert',
    kenh: 'khac',
    ngon_ngu: r.lang,
    noi_dung: r.text,
    muc_do: 'NGHI_NGO',
    toi_da: 'CAO',
    nguon: 'bao_chi',
    url: r.url,
    ngay_dang: r.ngayDang,
    ghi_chu: `${r.source}; ${r.title}`,
  }));

  fs.writeFileSync(OUT_NEWS_W8_JSON, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  fs.writeFileSync(OUT_BC_W8_JSONL, `${evalRows.map((x) => JSON.stringify(x)).join('\n')}\n`, 'utf8');
  return { ...catalog.counts, evalRows: evalRows.length };
}

async function runWave8() {
  const summary = { ok: true, version: SNAPSHOT_VERSION };
  for (const [k, fn] of [
    ['smsOtp', crawlSmsOtpSpam],
    ['scamCalls8', crawlScamCalls8Class],
    ['seConvos', crawlSocialEngConvos],
    ['auraEmails', crawlAuraPhishingEmails],
    ['extraDomains', crawlExtraScamDomains],
    ['cyberAlerts', crawlCyberAlertsWave8],
  ]) {
    try { summary[k] = await fn(); } catch (e) { summary[k] = { error: e.message }; }
  }
  console.log(JSON.stringify(summary, null, 2));
  return summary;
}

if (require.main === module) {
  runWave8().catch((err) => { console.error('[crawl-wave8-massive] failed:', err); process.exit(1); });
}

module.exports = {
  TRUSTED_WAVE8_HOSTS,
  isTrustedWave8Url,
  scrubText,
  parseCsv,
  runWave8,
};
