#!/usr/bin/env node
'use strict';
/**
 * CRAWLER DẤU HIỆU LIÊN HỆ LỪA ĐẢO (DISPOSABLE EMAIL DOMAINS + CONTACT SCAM PATTERNS).
 *
 * §6.8: Chỉ fetch HTTPS tới `TRUSTED_CONTACT_HOSTS` (`raw.githubusercontent.com`),
 * tuyệt đối không lưu dữ liệu cá nhân thật (chỉ lưu tên miền email dùng 1 lần công khai
 * và mẫu quy tắc đầu số/brandname).
 */

const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');

const { ALLOWLIST_MAC_DINH, chuanHoaTenMien } = require('../backend/src/detect/blocklist-bloom');

const ROOT_DIR = path.join(__dirname, '..');
const OUT_DISPOSABLE_EMAILS = path.join(ROOT_DIR, 'backend', 'data', 'disposable-email-domains.json');
const OUT_CONTACT_PATTERNS = path.join(ROOT_DIR, 'backend', 'data', 'contact-scam-patterns.json');

const TRUSTED_CONTACT_HOSTS = new Set(['raw.githubusercontent.com']);
const SNAPSHOT_VERSION = '2026.12.18+5';
const MAX_BYTES = 5 * 1024 * 1024;
const TIMEOUT_MS = 15000;

const LEGITIMATE_PROVIDERS = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.com.vn', 'ymail.com',
  'outlook.com', 'hotmail.com', 'live.com', 'msn.com', 'icloud.com', 'me.com',
  'mac.com', 'proton.me', 'protonmail.com', 'zoho.com', 'aol.com', 'fastmail.com',
  'gmx.com', 'mail.com', ...ALLOWLIST_MAC_DINH,
]);

const DISPOSABLE_FEEDS = [
  {
    name: 'disposable-email-domains-blocklist',
    url: 'https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/main/disposable_email_blocklist.conf',
  },
  {
    name: 'ivolo-disposable-email-domains',
    url: 'https://raw.githubusercontent.com/ivolo/disposable-email-domains/master/index.json',
  },
];

function isTrustedContactUrl(urlStr) {
  try {
    const u = new URL(urlStr);
    return u.protocol === 'https:' && !u.username && !u.password && TRUSTED_CONTACT_HOSTS.has(u.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function httpsGetText(urlStr) {
  return new Promise((resolve, reject) => {
    const req = https.get(urlStr, {
      agent: false,
      headers: { 'user-agent': 'KhoanDa/1.0 (+crawl-contact-indicators)', connection: 'close', 'accept-encoding': 'identity' },
      timeout: TIMEOUT_MS,
    }, (res) => {
      const st = res.statusCode || 0;
      if (st < 200 || st >= 300) {
        res.resume();
        reject(new Error(`http_${st}`));
        return;
      }
      const chunks = [];
      let total = 0;
      res.on('data', (c) => {
        const buf = Buffer.isBuffer(c) ? c : Buffer.from(c);
        total += buf.byteLength;
        if (total > MAX_BYTES) { res.destroy(); reject(new Error('stream_too_large')); return; }
        chunks.push(buf);
      });
      res.on('end', () => resolve({ status: st, text: Buffer.concat(chunks, total).toString('utf8') }));
      res.on('error', reject);
    });
    req.on('timeout', () => req.destroy(new Error(`timeout:${TIMEOUT_MS}`)));
    req.on('error', reject);
  });
}

async function fetchSafe(urlStr, { fetchFn = null } = {}) {
  let u;
  try { u = new URL(urlStr); } catch { throw new Error(`invalid_url:${urlStr}`); }
  if (u.protocol !== 'https:' || u.username || u.password) throw new Error(`disallowed_scheme_or_auth:${urlStr}`);
  if (!TRUSTED_CONTACT_HOSTS.has(u.hostname.toLowerCase())) throw new Error(`untrusted_crawl_host:${u.hostname}`);

  if (typeof fetchFn === 'function') {
    const res = await fetchFn(urlStr, { redirect: 'manual' });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers?.get?.('location') || '';
      if (!isTrustedContactUrl(new URL(loc, urlStr).toString())) throw new Error(`untrusted_crawl_host:${loc}`);
      throw new Error(`redirect_blocked:${res.status}`);
    }
    if (!res.ok) throw new Error(`http_${res.status}`);
    return { url: urlStr, status: res.status, text: await res.text() };
  }
  const res = await httpsGetText(urlStr);
  return { url: urlStr, status: res.status, text: res.text };
}

function parseDomainList(rawText) {
  const txt = String(rawText || '').trim();
  if (!txt) return [];
  let rawItems;
  if (txt.startsWith('[')) {
    try { rawItems = JSON.parse(txt); } catch { rawItems = []; }
  } else {
    rawItems = txt.split(/\r?\n/);
  }
  const set = new Set();
  for (const item of rawItems) {
    const dom = chuanHoaTenMien(String(item || '').replace(/#.*$/, '').trim());
    if (!dom || !dom.includes('.')) continue;
    if (/\.(?:gov|edu|mil)(?:\.[a-z]{2})?$/i.test(dom)) continue;
    if (LEGITIMATE_PROVIDERS.has(dom)) continue;
    if (/^[a-z0-9.-]+\.[a-z]{2,18}$/i.test(dom)) set.add(dom);
  }
  return [...set].sort();
}

function buildContactScamPatterns(crawledAt) {
  return {
    version: SNAPSHOT_VERSION,
    updatedAt: crawledAt,
    policyNote: 'Static pattern knowledge for contact-indicator analysis (zero real PII stored; all patterns generalize prefix/domain/brand spoofing mechanics).',
    freeWebmailDomains: [
      'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.com.vn', 'ymail.com',
      'outlook.com', 'hotmail.com', 'live.com', 'icloud.com', 'proton.me',
      'protonmail.com', 'mail.ru', 'yandex.ru', 'qq.com', '163.com', '126.com',
    ],
    riskyEmailTlds: [
      'top', 'xyz', 'icu', 'cc', 'shop', 'click', 'site', 'live', 'sbs',
      'tk', 'ml', 'ga', 'cf', 'gq', 'vip', 'online', 'buzz', 'cfd', 'work',
    ],
    highRiskInternationalPrefixes: [
      { prefix: '+00', label: 'Đầu số VoIP giả mạo (+00)' },
      { prefix: '+870', label: 'Vệ tinh Inmarsat (+870)' },
      { prefix: '+881', label: 'Vệ tinh quốc tế (+881)' },
      { prefix: '+882', label: 'Mạng quốc tế (+882)' },
      { prefix: '+883', label: 'Mạng quốc tế (+883)' },
      { prefix: '+224', label: 'Quốc tế rủi ro cao (+224)' },
      { prefix: '+231', label: 'Quốc tế rủi ro cao (+231)' },
      { prefix: '+234', label: 'Quốc tế rủi ro cao (+234)' },
      { prefix: '+247', label: 'Quốc tế rủi ro cao (+247)' },
      { prefix: '+252', label: 'Quốc tế rủi ro cao (+252)' },
      { prefix: '+371', label: 'Quốc tế rủi ro cao (+371)' },
      { prefix: '+375', label: 'Quốc tế rủi ro cao (+375)' },
      { prefix: '+855', label: 'Khu vực biên giới rủi ro (+855)' },
      { prefix: '+95', label: 'Khu vực biên giới rủi ro (+95)' },
      { prefix: '+63', label: 'Khu vực rủi ro cao (+63)' },
      { prefix: '+856', label: 'Khu vực biên giới rủi ro (+856)' },
    ],
    freemailImpersonationKeywords: {
      authority: ['cucthue', 'tongcucthue', 'etax', 'congan', 'bocongan', 'vks', 'viensat', 'toaan', 'bhxh', 'vssid', 'vneid', 'dichvucong', 'csgt', 'irs', 'hmrc', 'ato', 'mygov', 'singpass', 'medicare', 'servicecanada', 'cra'],
      bankOrPayment: ['vietcombank', 'vcb', 'techcombank', 'mbbank', 'bidv', 'agribank', 'vietinbank', 'vpbank', 'sacombank', 'acb', 'tpbank', 'momo', 'zalopay', 'vnpay', 'paypal', 'zelle', 'payid', 'venmo', 'interac', 'barclays', 'lloyds', 'commbank', 'dbs'],
      techOrPlatform: ['meta', 'facebook', 'fb-support', 'subprofile', 'apple', 'icloud', 'microsoft', 'geeksquad', 'norton', 'mcafee', 'amazon', 'shopee', 'lazada', 'tiktok'],
    },
    callbackBrands: ['norton', 'mcafee', 'geek squad', 'paypal', 'amazon', 'apple id', 'microsoft', 'best buy', 'lifelock'],
    spoofedBrandnames: [
      'V1etcombank', 'Vietcom-Bank', 'Techcom-Bank', 'MB-Bank', 'CSGT-VN', 'eTax-VN',
      'BHXH-VN', 'VNeID-VN', 'Meta-Care', 'Meta-VN', 'Zelle-Pay', 'PayID-AU', 'HMRC-UK',
    ],
  };
}

async function runContactCrawl({ fetchFn = null, writeFiles = true, log = console } = {}) {
  const crawledAt = new Date().toISOString();
  const domainSet = new Set();
  const feedStats = [];

  for (const feed of DISPOSABLE_FEEDS) {
    try {
      const res = await fetchSafe(feed.url, { fetchFn });
      const parsed = parseDomainList(res.text);
      for (const d of parsed) domainSet.add(d);
      feedStats.push({ name: feed.name, url: feed.url, status: res.status, count: parsed.length });
    } catch (err) {
      feedStats.push({ name: feed.name, url: feed.url, status: 'error', error: err.message, count: 0 });
    }
  }

  const domains = [...domainSet].sort();
  if (domains.length === 0) {
    throw new Error('no_disposable_email_domains_fetched');
  }

  const emailCatalog = {
    version: SNAPSHOT_VERSION,
    crawledAt,
    totalDomains: domains.length,
    sources: feedStats,
    domains,
  };
  const patternCatalog = buildContactScamPatterns(crawledAt);

  if (writeFiles) {
    fs.mkdirSync(path.dirname(OUT_DISPOSABLE_EMAILS), { recursive: true });
    fs.writeFileSync(OUT_DISPOSABLE_EMAILS, `${JSON.stringify(emailCatalog, null, 2)}\n`, 'utf8');
    fs.writeFileSync(OUT_CONTACT_PATTERNS, `${JSON.stringify(patternCatalog, null, 2)}\n`, 'utf8');
    log.log(JSON.stringify({ ok: true, disposableEmailDomains: domains.length, feedStats }, null, 2));
  }

  return { emailCatalog, patternCatalog, feedStats };
}

if (require.main === module) {
  runContactCrawl().catch((err) => {
    console.error('[crawl-contact-indicators] failed:', err);
    process.exit(1);
  });
}

module.exports = {
  TRUSTED_CONTACT_HOSTS,
  isTrustedContactUrl,
  fetchSafe,
  parseDomainList,
  buildContactScamPatterns,
  runContactCrawl,
};
