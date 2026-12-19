#!/usr/bin/env node
'use strict';
/**
 * DEEP ENGLISH / GLOBAL SCAM INTELLIGENCE CRAWLER (2025–2026)
 *
 * Crawls real, verified English scam advisories and quoted scam utterances/scripts
 * across US, UK, AU, SG, CA, and Global cybercrime/government portals:
 *   - US: FTC Consumer Alerts & Press Releases, FBI IC3 PSA/CSA, IRS Newsroom, US SEC
 *   - UK: GOV.UK / HMRC Phishing Examples & Fraud Alerts, NCSC UK
 *   - AU: Scamwatch Australia (NASC), ACSC Australia
 *   - SG: CSA Singapore Advisories
 *   - CA: Canadian Anti-Fraud Centre (CAFC)
 *   - Cybercrime Research: Malwarebytes Labs, Krebs on Security, The Hacker News,
 *     KnowBe4 Blog, Dark Reading, Schneier on Security, Troy Hunt, SANS ISC
 *
 * Mandatory Safety & Policy Contracts (CLAUDE.md):
 *   - §6.8: ONLY fetch HTTPS URLs on `TRUSTED_EN_CRAWL_HOSTS` (official .gov/CERT &
 *     reputable cybercrime outlets). NEVER connect to phishing domains or untrusted hosts.
 *   - §6.9 & §12: Scrub EVERY string with `scrubPii()` + English PII/phone/SSN/wallet
 *     sanitizers; exclude named-individual indictments / personal accusations.
 *   - §11: Keep ONLY REAL fetched & HTTP-200 verified `sourceUrl` / `url` values
 *     (never invent URLs); never emit "Safe" / "An toàn" verdict claims.
 *
 * Run directly: `node scripts/crawl-en-deep.js`
 */

const fs = require('node:fs');
const path = require('node:path');

const { bocFeed, goThucThe, lamSachChu } = require('../backend/src/tin-lua-dao');
const { boDau } = require('../backend/src/analysis/context-builder');
const { scrubPii } = require('../backend/src/mau-that-anonymizer');
const { laTinHieu } = require('../backend/src/analysis/signal-registry');

const ROOT_DIR = path.join(__dirname, '..');
const OUT_ADVISORIES_JSON = path.join(ROOT_DIR, 'backend', 'data', 'en-scams-deep-2026.json');
const OUT_EVAL_JSONL = path.join(ROOT_DIR, 'eval', 'bao-chi', 'bao-chi-en-deep-2026.jsonl');
const EVAL_BAO_CHI_DIR = path.join(ROOT_DIR, 'eval', 'bao-chi');

const MAX_PAGE_BYTES = 2 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 12000;
const UA_BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

/** §6.8 — Strict allowlist of official government, CERT, and cybercrime research hosts. */
const TRUSTED_EN_CRAWL_HOSTS = new Set([
  'consumer.ftc.gov',
  'www.ftc.gov',
  'ftc.gov',
  'www.ic3.gov',
  'ic3.gov',
  'www.sec.gov',
  'sec.gov',
  'www.irs.gov',
  'irs.gov',
  'www.ncsc.gov.uk',
  'ncsc.gov.uk',
  'www.gov.uk',
  'gov.uk',
  'www.cyber.gov.au',
  'cyber.gov.au',
  'www.scamwatch.gov.au',
  'scamwatch.gov.au',
  'moneysmart.gov.au',
  'www.moneysmart.gov.au',
  'www.csa.gov.sg',
  'csa.gov.sg',
  'www.police.gov.sg',
  'police.gov.sg',
  'antifraudcentre-centreantifraude.ca',
  'www.antifraudcentre-centreantifraude.ca',
  'dfpi.ca.gov',
  'www.dfpi.ca.gov',
  'isc.sans.edu',
  'www.bleepingcomputer.com',
  'bleepingcomputer.com',
  'krebsonsecurity.com',
  'www.krebsonsecurity.com',
  'thehackernews.com',
  'www.thehackernews.com',
  'feeds.feedburner.com',
  'www.darkreading.com',
  'darkreading.com',
  'www.malwarebytes.com',
  'malwarebytes.com',
  'blog.knowbe4.com',
  'www.knowbe4.com',
  'www.schneier.com',
  'schneier.com',
  'www.troyhunt.com',
  'troyhunt.com',
  'www.aarp.org',
  'aarp.org',
  'www.bbb.org',
  'bbb.org',
]);

/** The 8 required international 2025–2026 scam ecosystems. */
const ECOSYSTEMS = Object.freeze([
  'pig_butchering_crypto',
  'toll_postal_smishing',
  'tech_support_callback',
  'gov_courier_atm_imposter',
  'clickfix_meeting_malware',
  'ai_voice_deepfake_sextortion',
  'task_job_mule',
  'recovery_payment_web3_quishing_travel',
]);

const EXTRA_ENTITIES = Object.freeze({
  sbquo: '‚', bdquo: '„', prime: '′', Prime: '″',
  laquo: '«', raquo: '»', bull: '•', middot: '·',
  deg: '°', trade: '™', copy: '©', reg: '®',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
  ndash: '–', mdash: '—', hellip: '…', nbsp: ' ',
});

function decodeEntities(str) {
  const step1 = goThucThe(String(str || ''))
    .replace(/&#x26;#(\d+);/gi, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x26;#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number(code);
      return Number.isFinite(n) && n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const n = parseInt(hex, 16);
      return Number.isFinite(n) && n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : '';
    });
  return step1.replace(/&([a-zA-Z]+);/g, (full, name) => (
    Object.prototype.hasOwnProperty.call(EXTRA_ENTITIES, name) ? EXTRA_ENTITIES[name] : full
  ));
}

function stripTagsToText(htmlFrag) {
  return decodeEntities(
    String(htmlFrag || '')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  ).replace(/\s+/g, ' ').trim();
}

function truncateAtBoundary(text, maxLen = 340) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (s.length <= maxLen) return s;
  const sliced = s.slice(0, maxLen);
  const lastPeriod = Math.max(sliced.lastIndexOf('. '), sliced.lastIndexOf('? '), sliced.lastIndexOf('! '));
  if (lastPeriod >= Math.floor(maxLen * 0.55)) {
    return sliced.slice(0, lastPeriod + 1).trim();
  }
  const lastSpace = sliced.lastIndexOf(' ');
  const base = lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced;
  return `${base.replace(/[,;:\s-]+$/, '')}...`;
}

/**
 * §6.9 & §12 — Scrub EVERY English string via `scrubPii()` plus dedicated English
 * phone, toll-free vanity, UK/AU/SG phone, SSN/EIN, email, crypto wallet, and safety-word rules.
 */
function scrubEnText(text) {
  const rawCleaned = lamSachChu(decodeEntities(String(text || '')));
  if (!rawCleaned) return '';

  const scrubbed = scrubPii(rawCleaned);
  let out = String(scrubbed?.scrubbedText || scrubbed?.text || rawCleaned);

  out = out
    // Any remaining email addresses
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[EMAIL]')
    // US SSN / EIN patterns
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[CCCD]')
    // North American phone numbers (with or without leading 1)
    .replace(/(?<!\w)(?:\+?1[-.\s]?)?(?:\(\d{3}\)|\d{3})[-.\s]\d{3}[-.\s]\d{4}(?!\w)/g, '[SDT]')
    // US/CA toll-free vanity numbers (e.g. 833-38V-SAFE, 1-800-MEDICARE, 1-800-CALL-FBI, 1-877-FTC-HELP)
    .replace(/\b(?:1[-.\s]?)?(?:800|833|844|855|866|877|888)[-.\s](?:[A-Z0-9]{2,4}[-.\s][A-Z0-9]{3,5}|[A-Z]{4,10})\b/gi, '[SDT]')
    // UK phone numbers (0300 123 2040, 0800 123 4567, 07700 900123, 020 7946 0958)
    .replace(/\b0(?:300|800|808|845|20|1\d{2,3}|7\d{3})[\s-]?\d{3,4}[\s-]?\d{3,4}\b/g, '[SDT]')
    // AU toll-free / mobile (1800 595 160, 1300 795 995, 0412 345 678)
    .replace(/\b(?:1300|1800)[\s-]?\d{3}[\s-]?\d{3}\b/g, '[SDT]')
    .replace(/\b04\d{2}[\s-]?\d{3}[\s-]?\d{3}\b/g, '[SDT]')
    // SG phone numbers (1800-722-6688, +65 9123 4567, 8123 4567)
    .replace(/\b1800[-\s]?\d{3}[-\s]?\d{4}\b/g, '[SDT]')
    .replace(/\b(?:\+?65[\s-]?)?[689]\d{3}[\s-]?\d{4}\b/g, '[SDT]')
    // Crypto wallet addresses (ETH, BTC bech32, TRON)
    .replace(/\b0x[a-fA-F0-9]{40}\b/g, '[STK]')
    .replace(/\bbc1[a-z0-9]{25,62}\b/gi, '[STK]')
    .replace(/\bT[A-Za-z0-9]{33}\b/g, '[STK]')
    // IBAN / UK sort-code patterns
    .replace(/\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g, '[STK]')
    .replace(/\b\d{2}-\d{2}-\d{2}\b/g, '[STK]')
    // Defanged or raw URLs left in prose
    .replace(/\b(?:https?|hxxps?):\/\/[^\s<>"'`)\]]+/gi, '[LINK]')
    .replace(/\b[a-z0-9-]+(?:\[\.\]|\(\.\))[a-z0-9.-]+(?:\/[^\s<>"'`)\]]*)?/gi, '[LINK]')
    // §11 — Never emit unconditional "Safe" / "An toàn" claims
    .replace(/\b(100%\s*safe|completely safe|guaranteed safe|totally safe|hoàn toàn an toàn|đảm bảo an toàn)\b/gi, '[unverified]')
    .replace(/(?:\[SDT\]\s*\(\s*\[SDT\]\s*\)|\[SDT\]\s*\[SDT\])/g, '[SDT]')
    .replace(/\s+/g, ' ')
    .trim();

  return out;
}

/** Filter out named-individual indictments / sentencing (§12), pure CVE/infra news, and non-scam gov announcements. */
const EXCLUDE_TITLE_OR_BODY_RE = new RegExp([
  '\\b(?:sec charges|ftc sues|doj charges|indicted|indictment|sentenced to|jailed for|prison for|pleads guilty|pleaded guilty|extradited|arrested for|convicted of|settles ftc charges|settle ftc charges|issues redress payments|sends more than \\$|refunds? to consumers|family dollar|premier martial arts|backward hat capital|freedom holding|devious and manipulative)\\b',
  '\\b(?:zero[- ]day vulnerability|buffer overflow|cve-202\\d-\\d+|linux kernel|patch tuesday|post-quantum cryptography|lattice-based cryptography|quantum-safe|microsoft emergency patch|memory corruption|sql injection|remote code execution in|critical vulnerability in|refrigeration and cold chain|operational technology control systems|exposed docker daemons|insecure apis|securing web applications|passwordless authentication|carbonato botnet|trojanpony|ai coding tools|fortigate|fortibleed|supply[- ]chain attack|supply[- ]chain campaign|npm account|general election 2025)\\b',
  '\\b(?:dear accounting officer|accounting officer|parliament|budget speech|ministers? announce|national preparedness month|military consumer month|how to talk to your teens|share your scam story|talk to your friends and family|did you spot a scam\\? here|scams awareness week|taskforce report highlights|launches center to disrupt|online safety act to fine|mobile networks dial up|branded with their name in the sender id|from 1 july 2026|data exposure|crowdstrike outage)\\b',
].join('|'), 'i');

const BOILERPLATE_PARA_RE = new RegExp([
  'we use some essential cookies',
  'you have accepted additional cookies',
  'additional cookies',
  'a singapore government agency website',
  'official website links end with',
  'this publication is licensed under',
  'open government licence',
  'navigation menu',
  'skip to main content',
  'cookie settings',
  'subscribe to our newsletter',
  'sign up for',
  'follow us on',
  'share this page',
  'was this page helpful',
  'report it to the ftc',
  'reportfraud\\.ftc\\.gov',
  'report scams to scamwatch',
  'if you spot a scam.*report it',
  'suspect a .*scam\\? tell the ftc',
  'spotted a scam\\? report it',
  'to help our investigations report all',
  'cybersecurity and infrastructure security agency',
  'internet storm center',
  'all rights reserved',
  'privacy policy',
  'terms of service',
  'leave a reply',
  'related articles',
  'read more:',
  'author:',
  'published on',
  'last updated',
  'page not found',
  'this list is intended as a navigational aide',
  'hmrc uses qr codes in our letters',
  'in the text message we might',
  'we will never ask for your',
  'real providers won.?t demand',
  'real government agents will never',
  'legitimate companies will never',
  'genuine job opportunities are posted on',
  'always check your actual account',
  'talk to someone you trust',
  'if you have questions about',
  'treat that as a warning sign',
  'people should be careful to watch out',
  'stepping up review on a variety',
  'many are responding to the call to give',
  'here.?s how to donate safely',
  'here.?s how to spot',
  'here.?s what to know',
  'before you start searching',
  'getting ready for college',
  'for more information, visit',
  'click here to view',
  'download the pdf',
].join('|'), 'i');

const EN_SCAM_RELEVANCE_RE = new RegExp(`\\b(${[
  'scam', 'scams', 'scammer', 'scammers', 'fraud', 'fraudster', 'fraudsters', 'fraudulent',
  'phishing', 'smishing', 'vishing', 'quishing', 'spoofing', 'spoofed', 'impersonat', 'imposter',
  'pig butchering', 'romance scam', 'romance fraud', 'wrong number', 'liquidity mining', 'whos this', 'polite reply',
  'unpaid toll', 'unpaid tolls', 'overdue toll', 'toll text', 'toll scam', 'tolls', 'e-zpass', 'ezpass', 'sunpass', 'fastrak', 'txtag', 'linkt', 'dart charge',
  'usps', 'royal mail', 'evri', 'auspost', 'australia post', 'singpost', 'canada post', 'parcel', 'delivery fee', 'redelivery', 'customs fee', 'brushing', 'phone return',
  'geek squad', 'norton', 'mcafee', 'auto-renewal', 'auto renewal', 'tech support', 'it support', 'remote access', 'anydesk', 'teamviewer', 'screenconnect', 'quicksupport', 'callback scam', 'refund scam', 'pop-up',
  'gold bar', 'gold bars', 'precious metal', 'cash courier', 'courier', 'bitcoin atm', 'crypto atm', 'gift card', 'wire transfer', 'safe account',
  'irs', 'hmrc', 'ato', 'mygov', 'medicare', 'centrelink', 'singpass', 'social security', 'ssa', 'fbi', 'doj', 'cra', 'tax refund', 'unpaid tax', 'jury duty', 'arrest warrant', 'national insurance',
  'clickfix', 'fake captcha', 'fake update', 'fake browser', 'powershell', 'mshta', 'win\\+r', 'windows \\+ r', 'zoom', 'teams', 'meeting sdk', 'infostealer', 'malicious chrome extension', 'malicious app', 'fake windows', 'ghostdesk', 'stealer', 'malware',
  'deepfake', 'voice clon', 'ai voice', 'grandpa', 'grandkid', 'grandparent', 'virtual kidnapping', 'cfo', 'ceo fraud', 'business email compromise', 'bec', 'sextortion', 'blackmail', 'street view', 'ai companion', 'ai-generated woman', 'artificial intimacy',
  'task scam', 'task optimization', 'whatsapp', 'telegram', 'fake review', 'remote job', 'fake job', 'job scam', 'job offer', 'check clearing', 'fake check', 'parcel mule', 'money mule', 'reshipping', 'employment scam',
  'recovery scam', 'recovery room', 'crypto recovery', 'fake lawyer', 'rental scam', 'concert ticket', 'charity scam', 'disaster', 'zelle', 'venmo', 'interac', 'faster payments', 'apple cash', 'tiktok',
  'wallet drainer', 'seed phrase', 'recovery phrase', 'fake airdrop', 'connect wallet', 'aml checker', 'qr code', 'parking meter', 'ev charger',
  'find my', 'icloud', 'apple id', 'booking\\.com', 'airbnb', 'hotel', 'reservation', 'qantas', 'sim swap', 'passcode', 'otp', 'one-time', 'account takeover', 'credential',
].join('|')})\\b`, 'i');

function isRelevantEnScam(title, summary = '') {
  const combined = `${title || ''} ${summary || ''}`;
  if (EXCLUDE_TITLE_OR_BODY_RE.test(combined)) return false;
  return EN_SCAM_RELEVANCE_RE.test(combined);
}

async function readBoundedStream(res, maxBytes, abortController = null) {
  const cl = Number(res?.headers?.get?.('content-length'));
  if (Number.isFinite(cl) && cl > maxBytes) {
    abortController?.abort();
    throw new Error(`response_too_large:${cl}`);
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
 * §6.8 — Safe HTTPS fetch restricted strictly to `allowedHosts` (`TRUSTED_EN_CRAWL_HOSTS`).
 */
async function fetchAnToanEn(url, {
  fetchFn = globalThis.fetch,
  allowedHosts = TRUSTED_EN_CRAWL_HOSTS,
  maxBytes = MAX_PAGE_BYTES,
  timeoutMs = FETCH_TIMEOUT_MS,
  userAgent = UA_BROWSER,
  maxRedirects = 3,
  accept = 'text/html,application/rss+xml,application/atom+xml,application/xml,text/plain;q=0.9,*/*;q=0.8',
} = {}) {
  let current = url;
  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    let parsed;
    try {
      parsed = new URL(current);
    } catch {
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

    try {
      const res = await fetchFn(current, {
        redirect: 'manual',
        signal: ac.signal,
        headers: {
          'user-agent': userAgent,
          accept,
          'accept-language': 'en-US,en;q=0.9',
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

      const text = await readBoundedStream(res, maxBytes, ac);
      return { url: current, status: res.status, text };
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error('too_many_redirects');
}

// ─────────────────────── PORTAL DISCOVERY PARSERS ───────────────────────

function parseFtcConsumerAlertsHtml(html, baseUrl = 'https://consumer.ftc.gov/consumer-alerts') {
  const items = [];
  const seen = new Set();
  const articleRe = /<article\b[^>]*>([\s\S]*?)<\/article>/gi;
  let m;
  while ((m = articleRe.exec(String(html || ''))) !== null) {
    const block = m[1];
    const linkMatch = block.match(/<h[23][^>]*>[\s\S]*?<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i)
      || block.match(/<a[^>]+href="(\/consumer-alerts\/202[456]\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!linkMatch) continue;
    let href;
    try { href = new URL(linkMatch[1], baseUrl).toString(); } catch { continue; }
    if (!/\/consumer-alerts\/202[456]\//i.test(href) || seen.has(href)) continue;
    seen.add(href);
    const tieuDe = stripTagsToText(linkMatch[2]);
    const timeMatch = block.match(/<time[^>]+datetime="(\d{4}-\d{2}-\d{2})/i);
    const bodyMatch = block.match(/<div[^>]*field--name-body[^>]*>([\s\S]*?)<\/div>/i)
      || block.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    const tomTat = bodyMatch ? stripTagsToText(bodyMatch[1]) : '';
    if (!tieuDe || !isRelevantEnScam(tieuDe, tomTat)) continue;
    items.push({
      tieuDe,
      tomTat,
      lienKet: href,
      nguon: 'FTC Consumer Alerts',
      loaiNguon: 'co_quan_nha_nuoc',
      regionHint: 'US',
      ngayDang: timeMatch ? timeMatch[1] : null,
    });
  }
  return items;
}

function parseIc3PsaIndexHtml(html, baseUrl = 'https://www.ic3.gov/PSA') {
  const items = [];
  const seen = new Set();
  const rx = /<a[^>]+href="(\/PSA\/202[456]\/PSA[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = rx.exec(String(html || ''))) !== null) {
    let href;
    try { href = new URL(m[1], baseUrl).toString(); } catch { continue; }
    if (/\.json$|\.pdf$/i.test(href) || seen.has(href)) continue;
    seen.add(href);
    const tieuDe = stripTagsToText(m[2]);
    if (!tieuDe || tieuDe.length < 12) continue;
    const dateMatch = href.match(/PSA(\d{2})(\d{2})(\d{2})/);
    const ngayDang = dateMatch ? `20${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}` : null;
    items.push({
      tieuDe,
      tomTat: '',
      lienKet: href,
      nguon: 'FBI IC3 Public Service Announcement',
      loaiNguon: 'co_quan_nha_nuoc',
      regionHint: 'US',
      ngayDang,
    });
  }
  return items;
}

function parseScamwatchHtml(html, baseUrl = 'https://www.scamwatch.gov.au/about-us/news-and-alerts') {
  const items = [];
  const seen = new Set();
  const rx = /<a[^>]+href="(\/(?:about-us\/news-and-alerts|types-of-scams)\/[a-z0-9-]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = rx.exec(String(html || ''))) !== null) {
    let href;
    try { href = new URL(m[1], baseUrl).toString(); } catch { continue; }
    if (seen.has(href)) continue;
    const tieuDe = stripTagsToText(m[2]);
    if (!tieuDe || tieuDe.length < 10 || /^(read more|view all|next|previous|news and alerts|types of scams)$/i.test(tieuDe)) continue;
    seen.add(href);
    if (!isRelevantEnScam(tieuDe, href)) continue;
    items.push({
      tieuDe,
      tomTat: '',
      lienKet: href,
      nguon: 'Scamwatch Australia (NASC)',
      loaiNguon: 'co_quan_nha_nuoc',
      regionHint: 'AU',
      ngayDang: null,
    });
  }
  return items;
}

function parseMalwarebytesIndexHtml(html) {
  const items = [];
  const seen = new Set();
  // Match full 2024-2026 article URLs (with year/month/slug) anywhere in HTML or JSON cards
  const rx = /https:\/\/www\.malwarebytes\.com\/blog\/(?:scams|news|threat-intel|phishing|ai)\/(202[456])\/(\d{2})\/([a-z0-9-]{8,})/gi;
  let m;
  while ((m = rx.exec(String(html || ''))) !== null) {
    const href = m[0];
    if (seen.has(href)) continue;
    const slugTitle = m[3].replace(/-/g, ' ');
    if (EXCLUDE_TITLE_OR_BODY_RE.test(slugTitle)) continue;
    if (!isRelevantEnScam(slugTitle, href)) continue;
    seen.add(href);
    items.push({
      tieuDe: slugTitle.charAt(0).toUpperCase() + slugTitle.slice(1),
      tomTat: '',
      lienKet: href,
      nguon: 'Malwarebytes Labs',
      loaiNguon: 'bao_chi',
      regionHint: 'GLOBAL',
      ngayDang: `${m[1]}-${m[2]}-01`,
    });
  }
  return items;
}

function parseIrsNewsroomHtml(html, baseUrl = 'https://www.irs.gov/newsroom/tax-scams-consumer-alerts') {
  const items = [];
  const seen = new Set();
  const rx = /<a[^>]+href="(\/newsroom\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = rx.exec(String(html || ''))) !== null) {
    let href;
    try { href = new URL(m[1], baseUrl).toString(); } catch { continue; }
    if (seen.has(href) || /\/newsroom\/(?:news-releases|topics-in-the-news|fact-sheets|irs-statements|dirty-dozen|tax-scams-consumer-alerts|multimedia|e-news)/i.test(href)) continue;
    const tieuDe = stripTagsToText(m[2]);
    if (!tieuDe || tieuDe.length < 18) continue;
    if (!/\b(scam|phish|smish|fraud|charity|disaster|fake|impersonat|scheme|dirty dozen|tax pro|credit|refund|text|email|identity theft)\b/i.test(`${tieuDe} ${href}`)) continue;
    seen.add(href);
    items.push({
      tieuDe,
      tomTat: '',
      lienKet: href,
      nguon: 'IRS Newsroom',
      loaiNguon: 'co_quan_nha_nuoc',
      regionHint: 'US',
      ngayDang: null,
    });
  }
  return items;
}

function parseCsaSgAdvisoriesHtml(html, baseUrl = 'https://www.csa.gov.sg/alerts-and-advisories/advisories') {
  const items = [];
  const seen = new Set();
  // CSA SG embeds advisory paths in Next.js/HTML payload
  const rx = /\/alerts-and-advisories\/advisories\/(ad-(202[456])-([0-9]+))/gi;
  let m;
  while ((m = rx.exec(String(html || ''))) !== null) {
    let href;
    try { href = new URL(m[0], baseUrl).toString(); } catch { continue; }
    if (seen.has(href)) continue;
    seen.add(href);
    items.push({
      tieuDe: `CSA Singapore Advisory ${m[1].toUpperCase()}`,
      tomTat: '',
      lienKet: href,
      nguon: 'CSA Singapore',
      loaiNguon: 'ncsc_cert',
      regionHint: 'SG',
      ngayDang: `${m[2]}-06-01`,
    });
  }
  return items;
}

function parseCafcIndexHtml(html, baseUrl = 'https://antifraudcentre-centreantifraude.ca/scams-fraudes/azindex-eng.htm') {
  const items = [];
  const seen = new Set();
  const rx = /<a[^>]+href="([^"]+-eng\.htm)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = rx.exec(String(html || ''))) !== null) {
    const rel = m[1];
    if (/index-eng|protect-protegez|report-signalez|victim-victime|medium-moyen|business-entreprise|contact|about|covid-19|ddos/i.test(rel)) continue;
    let href;
    try { href = new URL(rel, baseUrl).toString(); } catch { continue; }
    if (!href.includes('/scams-fraudes/') || seen.has(href)) continue;
    const tieuDe = stripTagsToText(m[2]);
    if (!tieuDe || tieuDe.length < 4) continue;
    seen.add(href);
    items.push({
      tieuDe: `CAFC Scam Advisory: ${tieuDe}`,
      tomTat: '',
      lienKet: href,
      nguon: 'Canadian Anti-Fraud Centre',
      loaiNguon: 'co_quan_nha_nuoc',
      regionHint: 'CA',
      ngayDang: '2026-01-15',
    });
  }
  return items;
}

/** Parse HMRC GOV.UK phishing examples page — ONLY bogus/scam contact sections, never genuine guidance. */
function parseGovUkHmrcExamplesHtml(html, sourceUrl) {
  const cleaned = String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<header[\s\S]*?<\/header>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ');
  const mainMatch = cleaned.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  const body = mainMatch ? mainMatch[1] : cleaned;
  const sections = body.split(/<h[23][^>]*>/i);
  const out = [];
  for (let i = 1; i < sections.length; i += 1) {
    const sec = sections[i];
    const endH = sec.search(/<\/h[23]>/i);
    if (endH === -1) continue;
    const heading = stripTagsToText(sec.slice(0, endH));
    if (!heading || /contents|how to report|related|cookie|licence|genuinely|genuine hmrc|qr codes in our letters/i.test(heading)) continue;
    const rest = sec.slice(endH + 5);
    const paras = [...rest.matchAll(/<(?:p|blockquote|li)[^>]*>([\s\S]*?)<\/(?:p|blockquote|li)>/gi)]
      .map((x) => stripTagsToText(x[1]))
      .filter((t) => t.length >= 45 && !BOILERPLATE_PARA_RE.test(t));
    if (paras.length === 0) continue;
    // Keep only paragraphs explicitly describing scam/phishing/bogus contact (exclude HMRC official guidance & image captions)
    const scamParas = paras.filter((p) => /\b(scam|phish|bogus|fake|fraud|impersonat|pretend|threatening|claim|unpaid|tax refund|rebate|warrant|arrest|penalty|lawsuit|customs duty|gift card|press 1)\b/i.test(p)
      && !/\b(hmrc uses|hmrc will only ever|we advise you not to|we will tell you|genuinely|official guidance|gov\.uk account|image showing|if you have subscribed to the uk government)\b/i.test(p));
    if (scamParas.length === 0) continue;
    out.push({
      heading,
      text: scamParas[0],
      paragraphs: scamParas.slice(0, 3),
      sourceUrl,
    });
  }
  return out;
}

// ─────────────────────── DEEP ARTICLE CONTENT PARSER ───────────────────────

function parseIsoDateFromHtml(html, fallback = null) {
  const metaPatterns = [
    /<meta[^>]+property="article:published_time"[^>]+content="(\d{4}-\d{2}-\d{2})/i,
    /<meta[^>]+name="(?:dcterms\.date|date|pubdate|publishdate|dc\.date\.issued)"[^>]+content="(\d{4}-\d{2}-\d{2})/i,
    /"datePublished"\s*:\s*"(\d{4}-\d{2}-\d{2})/i,
    /<time[^>]+datetime="(\d{4}-\d{2}-\d{2})/i,
  ];
  for (const rx of metaPatterns) {
    const m = String(html || '').match(rx);
    if (m) return m[1];
  }
  const months = {
    january: '01', february: '02', march: '03', april: '04', may: '05', june: '06',
    july: '07', august: '08', september: '09', october: '10', november: '11', december: '12',
  };
  const dmy = String(html || '').match(/\b(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(202[456])\b/i);
  if (dmy) return `${dmy[3]}-${months[dmy[2].toLowerCase()]}-${dmy[1].padStart(2, '0')}`;
  const mdy = String(html || '').match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),\s*(202[456])\b/i);
  if (mdy) return `${mdy[3]}-${months[mdy[1].toLowerCase()]}-${mdy[2].padStart(2, '0')}`;
  if (fallback && /^\d{4}-\d{2}-\d{2}$/.test(fallback)) return fallback;
  return '2026-12-01';
}

function parseDeepArticleHtml(html, fallbackDate = null) {
  const raw = String(html || '');
  const ngayDang = parseIsoDateFromHtml(raw, fallbackDate);

  const ogTitle = raw.match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/i)?.[1];
  const h1Title = raw.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  const rawTitle = ogTitle || h1Title || raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '';
  const title = stripTagsToText(rawTitle)
    .replace(/\s*\|\s*(?:Scamwatch|Consumer Advice|GOV\.UK|Malwarebytes|IRS|Internet Crime Complaint Center.*|Cyber Security Agency.*|CSA|NCSC|Federal Trade Commission).*$/i, '')
    .trim();

  const stripped = raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<header[\s\S]*?<\/header>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<aside[\s\S]*?<\/aside>/gi, ' ')
    .replace(/<form[\s\S]*?<\/form>/gi, ' ');

  const mainScope = stripped.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1]
    || stripped.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]
    || stripped;

  const blockquotes = [];
  for (const m of mainScope.matchAll(/<(?:blockquote|pre)[^>]*>([\s\S]*?)<\/(?:blockquote|pre)>/gi)) {
    const txt = stripTagsToText(m[1]);
    if (txt.length >= 35 && txt.length <= 550 && !BOILERPLATE_PARA_RE.test(txt)) {
      blockquotes.push(txt);
    }
  }

  const paragraphs = [];
  for (const m of mainScope.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)) {
    const txt = stripTagsToText(m[1]);
    if (txt.length >= 45 && !BOILERPLATE_PARA_RE.test(txt)) {
      paragraphs.push(txt);
    }
  }

  const listItems = [];
  for (const m of mainScope.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)) {
    const txt = stripTagsToText(m[1]);
    if (txt.length >= 45 && txt.length <= 360 && !BOILERPLATE_PARA_RE.test(txt)) {
      listItems.push(txt);
    }
  }

  const inlineQuotes = [];
  for (const p of [...paragraphs, ...listItems]) {
    for (const qm of p.matchAll(/[“"]([^”"]{35,340})[”"]/g)) {
      const q = qm[1].trim();
      if (BOILERPLATE_PARA_RE.test(q) || EXCLUDE_TITLE_OR_BODY_RE.test(q)) continue;
      if (/\b(urgent|overdue|toll|tolls|parcel|package|delivery|refund|renew|subscription|charge|verify|account|suspended|locked|warrant|arrest|bitcoin|crypto|wallet|seed phrase|gift card|wire|transfer|gold|courier|grandpa|grandma|mom|dad|emergency|press win|powershell|mshta|captcha|zoom|teams|task|commission|booking|reservation|find my|iphone|icloud|apple id|hmrc|irs|ato|mygov|centrelink|singpass|otp|passcode|code|remote|anydesk|teamviewer|click|pay|fine|penalty|fee|bank|fraud|recover|attorney|lawyer|intimate|video|webcam|street|remote position|whos this|who's this)\b/i.test(q)) {
        inlineQuotes.push(q);
      }
    }
  }

  return { title, ngayDang, blockquotes, inlineQuotes, paragraphs, listItems };
}

// ─────────────────────── ECOSYSTEM, REGION, SIGNAL CLASSIFIER ───────────────────────

function inferRegion(url, text, hint = 'GLOBAL') {
  const combined = `${url || ''} ${text || ''}`;
  if (/\b(singpass|singpost|csa singapore|singapore|paynow|dbs|ocbc|uob)\b/i.test(combined) || /\.gov\.sg/i.test(url || '')) {
    return 'SG';
  }
  if (/\b(hmrc|royal mail|evri|dart charge|action fraud|faster payments|national insurance|dvla|britain|british|£\d)/i.test(combined) || /\.gov\.uk/i.test(url || '')) {
    return 'UK';
  }
  if (/\b(scamwatch|auspost|australia post|linkt|mygov|centrelink|ato\b|australian taxation|acsc|qantas|telstra|optus|australian)/i.test(combined) || /\.gov\.au/i.test(url || '')) {
    return 'AU';
  }
  if (/\b(canada post|interac|cra\b|canada revenue|cafc|canadian|rcmp)/i.test(combined) || /antifraudcentre|\.gc\.ca/i.test(url || '')) {
    return 'CA';
  }
  if (/\b(europol|european|sepa|iban|euro|€\d)/i.test(combined)) {
    return 'EU';
  }
  if (/\b(ftc|fbi|ic3|irs|ssa|social security|medicare|e-zpass|ezpass|sunpass|fastrak|txtag|usps|zelle|venmo|geek squad|veterans|va benefits|u\.s\.|american)/i.test(combined) || /\.(?:ftc|ic3|irs|sec|ca)\.gov/i.test(url || '')) {
    return 'US';
  }
  return hint || 'GLOBAL';
}

const RED_FLAG_LEXICON = [
  ['unpaid toll / late fee threat', /\b(unpaid tolls?|overdue tolls?|toll balance|toll text|toll scam|e-zpass|ezpass|sunpass|fastrak|txtag|linkt|dart charge)\b/i],
  ['postal / parcel redelivery link', /\b(usps|royal mail|evri|auspost|australia post|singpost|canada post|parcel|redelivery|incomplete address|customs fee|delivery fee|brushing|phone return)\b/i],
  ['wrong-number / pig-butchering grooming', /\b(pig butchering|wrong number|whos this|who.s this|polite reply|liquidity mining|fake crypto|crypto trading|investment scam|romance.*invest|invest.*crypto)\b/i],
  ['fake auto-renewal / callback invoice', /\b(geek squad|auto-?renew|renewal|callback|fake purchase|norton|mcafee|paypal invoice|dispute the charge)\b/i],
  ['remote access software takeover', /\b(anydesk|teamviewer|screenconnect|quicksupport|remote access|screen share|tech support|it support|microsoft pop-up)\b/i],
  ['gold bar / cash courier / Bitcoin ATM', /\b(gold bars?|precious metal|cash courier|courier|bitcoin atm|crypto atm|kiosk|safe account|protect your money)\b/i],
  ['government / tax / benefit impersonation', /\b(fbi|ftc|doj|irs|hmrc|ato|mygov|medicare|centrelink|ssa|social security|singpass|cra\b|arrest warrant|jury duty|tax refund|national insurance)\b/i],
  ['ClickFix / fake CAPTCHA / terminal paste', /\b(clickfix|fake captcha|win\s*\+\s*r|powershell|mshta|curl\s*\||fake browser update|fake windows|run dialog|terminal|verify you are human|ghostdesk)\b/i],
  ['fake Zoom / Teams meeting / browser malware', /\b(zoom|microsoft teams|meeting sdk|fake meeting|meeting invite.*malware|malicious chrome extension|whatsapp.*malware|android malware|mac malware|infostealer)\b/i],
  ['AI voice clone / deepfake / BEC wire', /\b(deepfake|voice clon|ai voice|grandpa|grandkid|grandparent|virtual kidnapping|cfo|ceo fraud|business email compromise|bec|wire transfer)\b/i],
  ['AI romance / sextortion blackmail', /\b(sextortion|intimate image|nudify|street view|webcam|blackmail|extortion|ai-generated woman|artificial intimacy|relationship scam|romance scam)\b/i],
  ['WhatsApp / Telegram task optimization trap', /\b(task scam|review.*commission|product boost|fake review|app optimization|recharge|deposit.*unlock|whatsapp|telegram)\b/i],
  ['fake remote job / check-clearing / mule', /\b(fake job|remote job|job offer|job scam|fake check|overpayment|parcel mule|money mule|reshipping|work from home|employment scam)\b/i],
  ['recovery room / fake recovery attorney', /\b(recovery scam|recover.*lost|crypto recovery|fake law firm|pretend to be helpers|upfront fee.*recover|sextortion relief)\b/i],
  ['Zelle / Venmo / Interac / rental / charity trap', /\b(zelle|venmo|interac|faster payments|rental listing|concert ticket|charity scam|disaster relief|pet scam|apple cash|tiktok shop)\b/i],
  ['Web3 wallet drainer / seed phrase / airdrop', /\b(wallet drainer|seed phrase|recovery phrase|private key|fake airdrop|connect.*wallet|look-alike address|aml checker|drainer)\b/i],
  ['quishing / tampered QR code sticker', /\b(quishing|qr code|parking meter|ev charger|scan.*qr)\b/i],
  ['Apple Find My / iCloud credential phishing', /\b(find my|icloud|apple id|lost iphone|stolen iphone|activation lock)\b/i],
  ['Booking.com / Airbnb / travel portal hijack', /\b(booking\.com|airbnb|hotel.*phishing|reservation|extranet|confirm.*payment|qantas|travel scam)\b/i],
  ['OTP / SIM swap / bank credential harvest', /\b(sim swap|one-time|passcode|otp|2fa|credential|bank impersonat|malicious chrome extension|account takeover)\b/i],
];

function extractRedFlags(text) {
  const flags = [];
  for (const [label, rx] of RED_FLAG_LEXICON) {
    if (rx.test(text)) flags.push(label);
    if (flags.length >= 6) break;
  }
  if (flags.length === 0) flags.push('unsolicited urgent verification or payment demand');
  return flags;
}

/**
 * Classify into one of the 8 required ecosystems, canonical `ho`, `attackVector`,
 * `channels`, `redFlagPhrases`, and valid `laTinHieu()` signal IDs.
 */
function classifyEnDeep(title, body, url = '', regionHint = 'GLOBAL') {
  const full = `${title || ''} ${body || ''}`;
  const lower = full.toLowerCase();
  const signals = new Set();
  let ecosystem = 'recovery_payment_web3_quishing_travel';
  let ho = 'payment_app_scam';
  let attackVector = 'phishing_social_engineering';
  const channels = new Set();

  if (/\b(sms|text message|smishing|texted)\b/i.test(full)) channels.add('sms');
  if (/\b(email|inbox|gmail|outlook|phishing email)\b/i.test(full)) channels.add('email');
  if (/\b(phone call|caller|robocall|vishing|call.*number|callback)\b/i.test(full)) channels.add('goi_dien');
  if (/\b(whatsapp)\b/i.test(full)) channels.add('whatsapp');
  if (/\b(telegram)\b/i.test(full)) channels.add('telegram');
  if (/\b(qr code|quishing)\b/i.test(full)) channels.add('qr');
  if (/\b(social media|facebook|instagram|tiktok|linkedin|x\.com|dating app)\b/i.test(full)) channels.add('social');
  if (/\b(website|browser|extension|link|portal|search ad|popup|pop-up|captcha)\b/i.test(full)) channels.add('web');

  // 1. ClickFix & Meeting / Extension / WhatsApp Malware
  if (/\b(clickfix|fake captcha|win\s*\+\s*r|powershell|mshta|curl\s*\||fake browser update|fake windows|meeting sdk|fake zoom|fake teams|chrome extension.*bank|infostealer|stealer malware|redline stealer|mac malware|android malware|malicious app|malware campaigns?|ghostdesk|crypter|gootloader|rogue.*add-in|lattice loader)\b/i.test(lower)) {
    ecosystem = 'clickfix_meeting_malware';
    ho = /\b(zoom|teams|meeting)\b/i.test(lower) ? 'fake_meeting_malware' : 'clickfix_malware';
    attackVector = /\b(clickfix|captcha|powershell|mshta|win\s*\+\s*r)\b/i.test(lower) ? 'browser_clickfix' : 'malicious_installer_extension';
    signals.add('DEV_INSTALL_APK_UNKNOWN');
    signals.add('WEB_NONOFFICIAL_APP_SOURCE');
    signals.add('WEB_BRAND_DOMAIN_MISMATCH');
    if (/\b(bank|credential|password|wallet|whatsapp)\b/i.test(lower)) signals.add('CRED_BANK_LOGIN');
    channels.add('web');
  }
  // 2. Toll-road & Postal / Delivery Smishing
  else if (/\b(unpaid tolls?|overdue tolls?|toll text|toll scam|toll road|toll agency|road toll|e-zpass|ezpass|sunpass|fastrak|txtag|linkt|dart charge|usps|royal mail|evri|auspost|australia post|singpost|canada post|parcel|redelivery|delivery fee|customs fee|brushing scam|phone return scam|fake delivery|unexpected package|package delivery|missed delivery|post office scam|shipping scam|smishing.*delivery|delivery.*text|postal)\b/i.test(lower)) {
    ecosystem = 'toll_postal_smishing';
    ho = /\b(toll|tolls|e-zpass|ezpass|sunpass|fastrak|txtag|linkt|dart charge)\b/i.test(lower) ? 'toll_smishing' : 'postal_smishing';
    attackVector = 'sms_smishing';
    signals.add(ho === 'toll_smishing' ? 'ID_UTILITY_IMPERSONATION' : 'ID_DELIVERY_IMPERSONATION');
    signals.add('WEB_BRAND_DOMAIN_MISMATCH');
    signals.add('MAN_URGENCY');
    signals.add('CRED_CARD_SECRET');
    channels.add('sms');
  }
  // 3. Tech Support & Fake Auto-Renewal Callback
  else if (/\b(geek squad|tech support|it support|microsoft pop-up|pop-up.*support|remote access|anydesk|teamviewer|screenconnect|quicksupport|auto-?renewal|fake purchase callback|callback scam|norton|mcafee|fake invoice.*call|service scam)\b/i.test(lower)) {
    ecosystem = 'tech_support_callback';
    ho = 'tech_support_callback';
    attackVector = /\b(pop-up|popup)\b/i.test(lower) ? 'browser_popup_callback' : 'email_callback';
    signals.add('ID_TECH_SUPPORT_IMPERSONATION');
    signals.add('DEV_REMOTE_CONTROL_APP');
    signals.add('WEB_POPUP_SUPPORT_NUMBER');
    if (/\b(bank|screen|transfer|wire|gift card|pay)\b/i.test(lower)) {
      signals.add('DEV_SCREEN_SHARE_BANKING');
      signals.add('FIN_TRANSFER_REQUEST');
    }
    channels.add('goi_dien');
    channels.add('email');
  }
  // 4. Pig Butchering / Wrong-Number SMS / Crypto Investment Grooming
  else if (/\b(pig butchering|wrong[- ]number|who.?s this.*reply|polite reply.*text|liquidity mining|fake crypto|crypto trading|cryptocurrency investment|investment scam|investment fraud|ai investment scam|offering fraud|ponzi|crypto.*romance|romance.*crypto|sha zhu pan|venture capitalist.*crypto|investment training)\b/i.test(lower)) {
    ecosystem = 'pig_butchering_crypto';
    ho = 'pig_butchering';
    attackVector = /\b(wrong[- ]number|who.?s this|polite reply)\b/i.test(lower) ? 'wrong_number_sms_grooming' : 'whatsapp_telegram_grooming';
    signals.add('FIN_CRYPTO_TRANSFER');
    signals.add('OFF_INVESTMENT_GUARANTEE');
    signals.add('MAN_LOVE_BOMBING');
    signals.add('MAN_COVER_STORY');
    channels.add('whatsapp');
    channels.add('sms');
  }
  // 5. WhatsApp/Telegram Task Optimization & Fake Remote Jobs / Mule
  else if (/\b(task scam|task optimization|online assessor|product boost|fake review|5 stars for sale|rate.*video|app optimization|remote job|job scam|job offer|seasonal work|employment scam|work from home|fake check|parcel mule|money mule|reshipping|check clearing|merchandise.*mule|drone factory)\b/i.test(lower)) {
    ecosystem = 'task_job_mule';
    ho = /\b(task|review|boost|commission|recharge|assessor|5 stars)\b/i.test(lower) ? 'task_optimization_scam' : 'fake_job_mule';
    attackVector = ho === 'task_optimization_scam' ? 'whatsapp_telegram_task' : 'fake_job_recruiter';
    signals.add('ID_EMPLOYER_JOB_IMPERSONATION');
    signals.add('OFF_TASK_PREPAY');
    signals.add('FIN_TRANSFER_REQUEST');
    if (/\b(crypto|usdt)\b/i.test(lower)) signals.add('FIN_CRYPTO_TRANSFER');
    if (/\b(mule|account)\b/i.test(lower)) signals.add('FIN_ACCOUNT_OPENING_FOR_OTHERS');
    channels.add('whatsapp');
    channels.add('sms');
  }
  // 6. Gold-bar / Cash-Courier / Bitcoin ATM Government Imposter
  else if (/\b(gold bars?|precious metal|cash courier|courier.*cash|bitcoin atm|crypto atm|kiosk|government imposter|government impersonat|ftc impersonat|fbi impersonat|doj|ssa|social security|irs|hmrc|ato\b|mygov|medicare|centrelink|singpass|cra\b|tax scam|tax refund|unpaid tax|jury duty|veterans benefits|va benefits|arrest warrant|deactivate your phone|national insurance|dirty dozen|employee retention|clean energy tax|unemployment systems)\b/i.test(lower)) {
    ecosystem = 'gov_courier_atm_imposter';
    ho = /\b(irs|hmrc|ato|mygov|medicare|centrelink|tax|cra\b|va benefits|veterans|national insurance|unemployment)\b/i.test(lower)
      ? 'tax_benefit_imposter'
      : 'gov_imposter_courier';
    attackVector = /\b(gold|courier)\b/i.test(lower)
      ? 'in_person_courier'
      : (/\b(bitcoin atm|crypto atm)\b/i.test(lower) ? 'crypto_atm_kiosk' : 'phone_vishing');
    signals.add(ho === 'tax_benefit_imposter' ? 'ID_TAX_BENEFIT_IMPERSONATION' : 'ID_AUTHORITY_IMPERSONATION');
    signals.add('MAN_FEAR_THREAT');
    signals.add('MAN_URGENCY');
    if (/\b(gold|precious metal)\b/i.test(lower)) signals.add('FIN_PRECIOUS_METAL_PURCHASE');
    if (/\b(courier|cash)\b/i.test(lower)) signals.add('FIN_CASH_COURIER');
    if (/\b(bitcoin|crypto)\b/i.test(lower)) signals.add('FIN_CRYPTO_TRANSFER');
    if (/\b(gift card)\b/i.test(lower)) signals.add('FIN_GIFT_CARD_PAYMENT');
    if (/\b(safe account|protect your money|safekeeping)\b/i.test(lower)) signals.add('FIN_SAFE_ACCOUNT');
    if (/\b(don.t tell|secret)\b/i.test(lower)) signals.add('MAN_SECRECY');
    channels.add('goi_dien');
  }
  // 7. AI Voice Clone / Deepfake BEC / AI Romance / Sextortion
  else if (/\b(deepfake|voice clon|ai voice|grandpa|grandkid|grandparent|emergency scam|virtual kidnapping|ai-generated woman|artificial intimacy|ai romance|ai companion|romance scam|relationship scam|sextortion|intimate image|nudify|blackmail|extortion|business email compromise|ceo fraud|cfo|spear phishing|spoofed executive|vishing|inception)\b/i.test(lower)) {
    ecosystem = 'ai_voice_deepfake_sextortion';
    if (/\b(sextortion|intimate|nudify|blackmail|extortion)\b/i.test(lower)) {
      ho = 'sextortion_email';
      attackVector = 'extortion_email';
      signals.add('MAN_EXTORTION_MEDIA_THREAT');
      signals.add('MAN_FEAR_THREAT');
      signals.add('FIN_CRYPTO_TRANSFER');
      channels.add('email');
    } else if (/\b(grandpa|grandkid|grandparent|kidnapping|emergency|bail)\b/i.test(lower)) {
      ho = 'ai_voice_deepfake';
      attackVector = 'ai_voice_vishing';
      signals.add('ID_FAMILY_IMPERSONATION');
      signals.add('ID_FAMILY_EMERGENCY_THIRD_PARTY');
      signals.add('MAN_URGENCY');
      signals.add('MAN_SECRECY');
      signals.add('FIN_TRANSFER_REQUEST');
      channels.add('goi_dien');
    } else if (/\b(business email compromise|bec|ceo fraud|cfo|spear phishing|invoice|wire transfer|vendor)\b/i.test(lower)) {
      ho = 'bec_deepfake_wire';
      attackVector = 'bec_email_deepfake';
      signals.add('FIN_TRANSFER_REQUEST');
      signals.add('FIN_NEW_RECIPIENT');
      signals.add('MAN_URGENCY');
      channels.add('email');
    } else {
      ho = 'romance_ai_scam';
      attackVector = 'social_media_grooming';
      signals.add('OFF_ROMANCE_EMERGENCY');
      signals.add('MAN_LOVE_BOMBING');
      signals.add('FIN_TRANSFER_REQUEST');
      channels.add('social');
    }
  }
  // 8. Recovery, Web3 Drainer, Quishing, Apple Find My, Booking/Airbnb, Bank/SIM Swap, Payment/Rental/Charity
  else {
    ecosystem = 'recovery_payment_web3_quishing_travel';
    if (/\b(recovery scam|recovery room|recover.*money|recover.*lost|pretend to be helpers|sextortion relief|unclaimed life insurance|debt relief|fake lawyer)\b/i.test(lower)) {
      ho = 'recovery_room_scam';
      attackVector = 'recovery_double_scam';
      signals.add('ID_RECOVERY_SUPPORT_IMPERSONATION');
      signals.add('FIN_RECOVERY_FEE');
      signals.add('OFF_ADVANCE_FEE');
    } else if (/\b(wallet drainer|drain your wallet|seed phrase|recovery phrase|private key|airdrop|look-alike address|aml checker|drainer|metamask|ledger|gta 6.*crypto)\b/i.test(lower)) {
      ho = 'web3_drainer';
      attackVector = 'web3_dapp';
      signals.add('FIN_CRYPTO_TRANSFER');
      signals.add('CRED_PASSWORD_PIN');
      signals.add('WEB_BRAND_DOMAIN_MISMATCH');
      channels.add('web');
    } else if (/\b(qr code|quishing|parking meter|ev charger)\b/i.test(lower)) {
      ho = 'quishing_qr';
      attackVector = 'qr_quishing';
      signals.add('WEB_QR_TO_LOGIN_PAYMENT');
      signals.add('WEB_BRAND_DOMAIN_MISMATCH');
      signals.add('CRED_CARD_SECRET');
      channels.add('qr');
    } else if (/\b(find my|icloud|apple id|apple cash|imessage|stolen iphone|lost iphone)\b/i.test(lower)) {
      ho = 'apple_icloud_phishing';
      attackVector = 'sms_smishing';
      signals.add('CRED_PASSWORD_PIN');
      signals.add('WEB_BRAND_DOMAIN_MISMATCH');
      signals.add('MAN_URGENCY');
      channels.add('sms');
    } else if (/\b(booking\.com|airbnb|hotel|reservation|travel scam|holiday.*scam|flight|airline|qantas|rental listing)\b/i.test(lower)) {
      ho = 'travel_booking_phishing';
      attackVector = 'host_portal_hijack';
      signals.add('WEB_BRAND_DOMAIN_MISMATCH');
      signals.add('CRED_CARD_SECRET');
      signals.add('MAN_URGENCY');
      channels.add('email');
    } else if (/\b(sim swap|sim-swap|port-out|mobile fraud|passkey|1password|password manager|2fa|mfa bypass|account takeover|ea password|google login|facebook accounts stolen|calendly)\b/i.test(lower)) {
      ho = 'sim_swap_takeover';
      attackVector = 'account_takeover';
      signals.add('DEV_SIM_SWAP_ESIM');
      signals.add('CRED_OTP_SHARE');
      signals.add('CRED_PASSWORD_PIN');
    } else if (/\b(bank impersonat|fake bank|bank fraud|bank investigator|bill pay|car dealership|small business|farm equipment|personal loan|card-not-present)\b/i.test(lower)) {
      ho = 'bank_imposter';
      attackVector = 'search_ad_spoofing';
      signals.add('ID_BANK_IMPERSONATION');
      signals.add('CRED_BANK_LOGIN');
      signals.add('FIN_TRANSFER_REQUEST');
    } else if (/\b(charity|giving tuesday|disaster|hurricane|flood|earthquake|sweepstakes|prize|fake.*rewards|tiktok rewards)\b/i.test(lower)) {
      ho = 'charity_disaster_scam';
      attackVector = 'charity_social_lure';
      signals.add('OFF_PRIZE_GIFT');
      signals.add('FIN_TRANSFER_REQUEST');
      signals.add('MAN_URGENCY');
    } else {
      ho = 'payment_app_scam';
      attackVector = 'marketplace_payment_scam';
      signals.add('OFF_ADVANCE_FEE');
      signals.add('FIN_TRANSFER_REQUEST');
      signals.add('WEB_BRAND_DOMAIN_MISMATCH');
    }
  }

  // Enrich cross-cutting valid signals
  if (/\b(otp|one-time|passcode|verification code|2fa code|security code)\b/i.test(lower)) signals.add('CRED_OTP_SHARE');
  if (/\b(gift card|google play card|apple gift card)\b/i.test(lower)) signals.add('FIN_GIFT_CARD_PAYMENT');
  if (/\b(qr code|quishing)\b/i.test(lower)) signals.add('WEB_QR_TO_LOGIN_PAYMENT');
  if (/\b(phishing|spoof|look-alike|fake site|fake website|paid search ad|imposter ad)\b/i.test(lower)) signals.add('WEB_BRAND_DOMAIN_MISMATCH');
  if (/\b(urgent|immediately|24 hours|suspended|arrest|penalty|fine|freeze)\b/i.test(lower)) signals.add('MAN_URGENCY');
  if (/\b(keep.*secret|don't tell|do not tell)\b/i.test(lower)) signals.add('MAN_SECRECY');

  const validSignals = [...signals].filter((id) => laTinHieu(id));
  if (validSignals.length === 0) validSignals.push('FIN_TRANSFER_REQUEST', 'MAN_URGENCY');
  if (channels.size === 0) channels.add('web');

  return {
    ecosystem,
    ho,
    region: inferRegion(url, full, regionHint),
    attackVector,
    channels: [...channels],
    redFlagPhrases: extractRedFlags(full),
    tinHieuLienQuan: validSignals,
  };
}

// ─────────────────────── UTTERANCE SELECTION & DEDUP ───────────────────────

const ACTION_DEMAND_CAO_RE = new RegExp([
  '\\b(?:click|tap|visit|open|follow|scan)\\b[^.]{0,50}\\b(?:link|url|qr|here|below|website|portal|confirm|verify|pay|login|sign in|update|redeliver)\\b',
  '\\b(?:send|transfer|wire|deposit|pay|purchase|buy|hand over|give|withdraw|liquidate)\\b[^.]{0,50}\\b(?:money|funds|cash|gold|bars?|bitcoin|crypto|usdt|gift cards?|fee|fine|toll|tolls|balance|deposit|payment|zelle|venmo|interac|\\$\\d|£\\d)\\b',
  '\\b(?:press|open|paste|run|execute|copy)\\b[^.]{0,50}\\b(?:win\\s*\\+\\s*r|windows\\s*\\+\\s*r|powershell|mshta|terminal|command|script|cmd|run dialog)\\b',
  '\\b(?:install|download|grant|connect)\\b[^.]{0,50}\\b(?:anydesk|teamviewer|screenconnect|quicksupport|remote|app|apk|extension|software|update|sdk|wallet)\\b',
  '\\b(?:provide|enter|share|read|tell|send|confirm|steal|harvest)\\b[^.]{0,50}\\b(?:otp|passcode|verification code|security code|2fa|password|pin|seed phrase|recovery phrase|private key|card details|bank details|login|credentials|ssn|apple id)\\b',
  '\\b(?:call|dial|contact)\\b[^.]{0,45}\\b(?:immediately|within 24 hours|cancel|dispute|refund|stop the charge|reverse the payment|support|\\[sdt\\])\\b',
].join('|'), 'i');

const PURE_ADVICE_OR_POLICY_RE = /\b(never click|always verify|won.?t demand|will never ask|will only ever|we advise you not to|image showing|if you have subscribed to the uk government|official website|genuine job|report scams|report it|how to avoid|how to protect|protect yourself|step up action|online safety act|branded with their name|from 1 july|announced plans to hire|is a great opportunity|talking with parents|back-to-school|national veterans|small business week|talk to someone you trust|if you have questions about|treat that as a warning sign|in the text message we might|people should be careful to watch out|stepping up review|many are responding to the call)\b/i;

function inferPrimaryChannel(text, channels = []) {
  const s = String(text || '');
  if (/\b(whatsapp)\b/i.test(s)) return 'whatsapp';
  if (/\b(telegram)\b/i.test(s)) return 'telegram';
  if (/\b(sms|text message|smishing|texted|e-zpass|ezpass|linkt|usps|royal mail|evri|auspost|find my|unpaid toll)\b/i.test(s)) return 'sms';
  if (/\b(email|subject:|dear customer|phishing email|invoice|sextortion|bec|ceo|cfo|booking\.com|airbnb)\b/i.test(s)) return 'email';
  if (/\b(phone call|caller|call.*back|callback|robocall|vishing|grandpa|grandkid|jury duty|warrant|courier|gold bar|bitcoin atm)\b/i.test(s)) return 'goi_dien';
  if (/\b(facebook|instagram|tiktok|marketplace|dating app)\b/i.test(s)) return 'facebook';
  if (/\b(captcha|clickfix|win\s*\+\s*r|powershell|chrome extension|browser|popup|pop-up|qr code|website|portal|wallet drainer)\b/i.test(s)) return 'web';
  return channels[0] || 'khac';
}

function chooseBestUtterancesFromArticle(parsed, fallbackTitle, fallbackSummary) {
  const candidates = [];

  // 1. Direct quotes & blockquotes first (real scam messages / scripts!)
  for (const q of [...(parsed?.inlineQuotes || []), ...(parsed?.blockquotes || [])]) {
    const clean = scrubEnText(q);
    if (clean.length < 40 || clean.length > 420) continue;
    if (BOILERPLATE_PARA_RE.test(clean) || EXCLUDE_TITLE_OR_BODY_RE.test(clean) || PURE_ADVICE_OR_POLICY_RE.test(clean)) continue;
    candidates.push({ text: truncateAtBoundary(clean, 340), isDirectQuote: true });
  }

  // 2. Concrete scam-tactic paragraphs (describing the exact scam message/lure/script)
  const paras = [...(parsed?.paragraphs || []), ...(parsed?.listItems || [])];
  const scoredParas = [];
  for (const p of paras) {
    const clean = scrubEnText(p);
    if (clean.length < 55 || BOILERPLATE_PARA_RE.test(clean) || EXCLUDE_TITLE_OR_BODY_RE.test(clean)) continue;
    if (PURE_ADVICE_OR_POLICY_RE.test(clean)) continue;
    let score = 0;
    if (/\b(scammer|scammers|fraudster|fraudsters|attacker|attackers|criminal actors|impersonat|posing as|pretending to be|claims? that|sends? fake|text message|phishing email|phone call|instructs?|directs?|demands?|urges?|tricks?|tells? victims?|asks? you to|lures?)\b/i.test(clean)) score += 4;
    if (ACTION_DEMAND_CAO_RE.test(clean)) score += 3;
    if (EN_SCAM_RELEVANCE_RE.test(clean)) score += 2;
    if (/\b(here.?s how|learn more|if you think|in recent months|over the past|last year)\b/i.test(clean)) score -= 2;
    if (score >= 4) scoredParas.push({ text: truncateAtBoundary(clean, 340), score, isDirectQuote: false });
  }
  scoredParas.sort((a, b) => b.score - a.score);
  for (const sp of scoredParas.slice(0, 2)) {
    candidates.push({ text: sp.text, isDirectQuote: false });
  }

  // 3. Fallback summary only if it describes an actual scam mechanism (not generic intro)
  if (candidates.length === 0) {
    const cleanSum = scrubEnText(fallbackSummary || '');
    if (cleanSum.length >= 50 && !BOILERPLATE_PARA_RE.test(cleanSum) && !PURE_ADVICE_OR_POLICY_RE.test(cleanSum) && /\b(scammer|fraudster|attacker|impersonat|phish|smish|fake|malicious|steal|trick|lure|demand|pay|transfer)\b/i.test(cleanSum)) {
      candidates.push({ text: truncateAtBoundary(cleanSum, 340), isDirectQuote: false });
    }
  }

  return candidates;
}

function normalizeForDedup(text) {
  return boDau(String(text || '').toLowerCase())
    .replace(/\[(?:sdt|stk|cccd|link|email|otp|token|ten|dia_chi|unverified)\]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenJaccard(aNorm, bNorm) {
  if (!aNorm || !bNorm) return 0;
  if (aNorm === bNorm) return 1;
  if (aNorm.includes(bNorm) || bNorm.includes(aNorm)) {
    const minLen = Math.min(aNorm.length, bNorm.length);
    const maxLen = Math.max(aNorm.length, bNorm.length);
    if (minLen >= 30 && minLen / maxLen >= 0.72) return 0.9;
  }
  const setA = new Set(aNorm.split(' ').filter((w) => w.length >= 3));
  const setB = new Set(bNorm.split(' ').filter((w) => w.length >= 3));
  if (setA.size === 0 || setB.size === 0) return 0;
  let inter = 0;
  for (const w of setA) {
    if (setB.has(w)) inter += 1;
  }
  return inter / (setA.size + setB.size - inter);
}

function loadExistingBaoChiRows(dir = EVAL_BAO_CHI_DIR, excludeFile = 'bao-chi-en-deep-2026.jsonl') {
  const existing = [];
  if (!fs.existsSync(dir)) return existing;
  for (const fname of fs.readdirSync(dir).filter((f) => f.endsWith('.jsonl') && f !== excludeFile).sort()) {
    const lines = fs.readFileSync(path.join(dir, fname), 'utf8').split(/\r?\n/).filter((l) => l.trim());
    for (const line of lines) {
      try {
        const obj = JSON.parse(line);
        existing.push({
          file: fname,
          id: obj.id,
          url: obj.url || '',
          norm: normalizeForDedup(obj.noi_dung || ''),
        });
      } catch { /* ignore */ }
    }
  }
  return existing;
}

function isDuplicateText(candidateNorm, existingNorms, threshold = 0.72) {
  if (!candidateNorm || candidateNorm.length < 25) return true;
  for (const ex of existingNorms) {
    if (tokenJaccard(candidateNorm, ex) >= threshold) return true;
  }
  return false;
}

// ─────────────────────── LIVE CRAWL PIPELINE ───────────────────────

const RSS_SOURCES = Object.freeze([
  { name: 'FBI IC3 Public Alerts (RSS)', url: 'https://www.ic3.gov/PSA/RSS', loaiNguon: 'co_quan_nha_nuoc', regionHint: 'US' },
  { name: 'FBI IC3 Cyber Advisories', url: 'https://www.ic3.gov/CSA/RSS', loaiNguon: 'co_quan_nha_nuoc', regionHint: 'US' },
  { name: 'FTC Consumer Protection', url: 'https://www.ftc.gov/feeds/press-release-consumer-protection.xml', loaiNguon: 'co_quan_nha_nuoc', regionHint: 'US' },
  { name: 'NCSC UK', url: 'https://www.ncsc.gov.uk/api/1/services/v1/all-rss-feed.xml', loaiNguon: 'ncsc_cert', regionHint: 'UK' },
  { name: 'GOV.UK Fraud & Scam Alerts', url: 'https://www.gov.uk/search/news-and-communications.atom?keywords=scam+phishing', loaiNguon: 'co_quan_nha_nuoc', regionHint: 'UK' },
  { name: 'GOV.UK HMRC Scam Alerts', url: 'https://www.gov.uk/search/news-and-communications.atom?keywords=hmrc+scam', loaiNguon: 'co_quan_nha_nuoc', regionHint: 'UK' },
  { name: 'GOV.UK Delivery & Impersonation', url: 'https://www.gov.uk/search/news-and-communications.atom?keywords=fraud+impersonation', loaiNguon: 'co_quan_nha_nuoc', regionHint: 'UK' },
  { name: 'ACSC Australia', url: 'https://www.cyber.gov.au/rss/advisories', loaiNguon: 'ncsc_cert', regionHint: 'AU' },
  { name: 'Malwarebytes Labs (RSS)', url: 'https://www.malwarebytes.com/blog/feed/index.xml', loaiNguon: 'bao_chi', regionHint: 'GLOBAL' },
  { name: 'Krebs on Security', url: 'https://krebsonsecurity.com/feed/', loaiNguon: 'bao_chi', regionHint: 'US' },
  { name: 'The Hacker News', url: 'https://feeds.feedburner.com/TheHackersNews', loaiNguon: 'bao_chi', regionHint: 'GLOBAL' },
  { name: 'KnowBe4 Blog', url: 'https://blog.knowbe4.com/rss.xml', loaiNguon: 'bao_chi', regionHint: 'GLOBAL' },
  { name: 'Dark Reading', url: 'https://www.darkreading.com/rss.xml', loaiNguon: 'bao_chi', regionHint: 'GLOBAL' },
  { name: 'Schneier on Security', url: 'https://www.schneier.com/feed/atom/', loaiNguon: 'bao_chi', regionHint: 'US' },
  { name: 'Troy Hunt', url: 'https://www.troyhunt.com/rss/', loaiNguon: 'bao_chi', regionHint: 'AU' },
  { name: 'SANS ISC', url: 'https://isc.sans.edu/rssfeed.xml', loaiNguon: 'ncsc_cert', regionHint: 'GLOBAL' },
]);

async function mapConcurrent(items, limit, workerFn) {
  const results = new Array(items.length);
  let idx = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (idx < items.length) {
      const i = idx;
      idx += 1;
      results[i] = await workerFn(items[i], i);
    }
  });
  await Promise.all(runners);
  return results;
}

async function runDeepEnCrawl({
  fetchFn = globalThis.fetch,
  log = console,
  maxArticleFetches = 420,
  targetAdvisoriesMax = 210,
  targetEvalMax = 240,
} = {}) {
  const crawledAt = new Date().toISOString();
  const sourceStats = [];
  const discoveredByUrl = new Map();

  const addDiscovered = (item) => {
    if (!item?.lienKet || !/^https:\/\//i.test(item.lienKet)) return;
    let host;
    try { host = new URL(item.lienKet).hostname.toLowerCase(); } catch { return; }
    if (!TRUSTED_EN_CRAWL_HOSTS.has(host)) return;
    if (discoveredByUrl.has(item.lienKet)) return;
    discoveredByUrl.set(item.lienKet, item);
  };

  log.log?.('[en-deep] 1/4 Discovering from official HTML portals (FTC, IC3, Scamwatch AU, Malwarebytes 2025-2026, IRS, CSA SG, CAFC)...');

  const htmlIndexTasks = [
    // FTC Consumer Alerts pages 0..16
    ...Array.from({ length: 17 }, (_, p) => ({
      name: `FTC Consumer Alerts p${p}`,
      url: p === 0 ? 'https://consumer.ftc.gov/consumer-alerts' : `https://consumer.ftc.gov/consumer-alerts?page=${p}`,
      parse: (txt, u) => parseFtcConsumerAlertsHtml(txt, u),
    })),
    // FBI IC3 PSA archive
    {
      name: 'FBI IC3 PSA Index',
      url: 'https://www.ic3.gov/PSA',
      parse: (txt, u) => parseIc3PsaIndexHtml(txt, u),
    },
    // Scamwatch Australia news & alerts pages 0..5 + types of scams
    ...Array.from({ length: 6 }, (_, p) => ({
      name: `Scamwatch AU News p${p}`,
      url: p === 0 ? 'https://www.scamwatch.gov.au/about-us/news-and-alerts' : `https://www.scamwatch.gov.au/about-us/news-and-alerts?page=${p}`,
      parse: (txt, u) => parseScamwatchHtml(txt, u),
    })),
    {
      name: 'Scamwatch AU Types of Scams',
      url: 'https://www.scamwatch.gov.au/types-of-scams',
      parse: (txt, u) => parseScamwatchHtml(txt, u),
    },
    // Malwarebytes Scams pages 1..26 + Threat Intel pages 1..10 (full 2025-2026 ecosystem coverage!)
    ...Array.from({ length: 26 }, (_, i) => ({
      name: `Malwarebytes Scams p${i + 1}`,
      url: i === 0 ? 'https://www.malwarebytes.com/blog/category/scams' : `https://www.malwarebytes.com/blog/category/scams/page/${i + 1}`,
      parse: (txt) => parseMalwarebytesIndexHtml(txt),
    })),
    ...Array.from({ length: 10 }, (_, i) => ({
      name: `Malwarebytes Threat Intel p${i + 1}`,
      url: i === 0 ? 'https://www.malwarebytes.com/blog/category/threat-intel' : `https://www.malwarebytes.com/blog/category/threat-intel/page/${i + 1}`,
      parse: (txt) => parseMalwarebytesIndexHtml(txt),
    })),
    // IRS Tax Scams & Dirty Dozen
    {
      name: 'IRS Tax Scams',
      url: 'https://www.irs.gov/newsroom/tax-scams-consumer-alerts',
      parse: (txt, u) => parseIrsNewsroomHtml(txt, u),
    },
    {
      name: 'IRS Dirty Dozen',
      url: 'https://www.irs.gov/newsroom/dirty-dozen',
      parse: (txt, u) => parseIrsNewsroomHtml(txt, u),
    },
    // CSA Singapore Advisories (2024-2026)
    {
      name: 'CSA Singapore Advisories',
      url: 'https://www.csa.gov.sg/alerts-and-advisories/advisories',
      parse: (txt, u) => parseCsaSgAdvisoriesHtml(txt, u).slice(0, 45),
    },
    // Canadian Anti-Fraud Centre A-Z
    {
      name: 'CAFC Canada A-Z',
      url: 'https://antifraudcentre-centreantifraude.ca/scams-fraudes/azindex-eng.htm',
      parse: (txt, u) => parseCafcIndexHtml(txt, u),
    },
  ];

  await mapConcurrent(htmlIndexTasks, 6, async (task) => {
    try {
      const fetched = await fetchAnToanEn(task.url, { fetchFn, userAgent: UA_BROWSER });
      const items = task.parse(fetched.text, fetched.url);
      items.forEach(addDiscovered);
      sourceStats.push({ name: task.name, url: task.url, status: fetched.status, discovered: items.length });
    } catch (e) {
      sourceStats.push({ name: task.name, url: task.url, status: e?.status || 'ERR', error: e.message, discovered: 0 });
    }
  });

  log.log?.('[en-deep] 2/4 Discovering from RSS / Atom feeds & GOV.UK HMRC examples...');

  await mapConcurrent(RSS_SOURCES, 6, async (src) => {
    try {
      const fetched = await fetchAnToanEn(src.url, { fetchFn, userAgent: UA_BROWSER });
      const parsed = bocFeed(fetched.text, src.name, { loai: src.loaiNguon });
      let kept = 0;
      for (const it of parsed) {
        if (!isRelevantEnScam(it.tieuDe, it.tomTat)) continue;
        const ngayDang = Number.isFinite(it.luc) ? new Date(it.luc).toISOString().slice(0, 10) : null;
        addDiscovered({
          tieuDe: it.tieuDe,
          tomTat: it.tomTat || '',
          lienKet: it.lienKet,
          nguon: src.name,
          loaiNguon: src.loaiNguon,
          regionHint: src.regionHint,
          ngayDang,
        });
        kept += 1;
      }
      sourceStats.push({ name: src.name, url: src.url, status: fetched.status, discovered: kept });
    } catch (e) {
      sourceStats.push({ name: src.name, url: src.url, status: e?.status || 'ERR', error: e.message, discovered: 0 });
    }
  });

  const hmrcExamplesUrl = 'https://www.gov.uk/government/publications/phishing-and-bogus-emails-hm-revenue-and-customs-examples/phishing-emails-and-bogus-contact-hm-revenue-and-customs-examples';
  let hmrcExamples = [];
  try {
    const fetchedHmrc = await fetchAnToanEn(hmrcExamplesUrl, { fetchFn, userAgent: UA_BROWSER });
    hmrcExamples = parseGovUkHmrcExamplesHtml(fetchedHmrc.text, fetchedHmrc.url);
    sourceStats.push({ name: 'GOV.UK HMRC Phishing Examples', url: hmrcExamplesUrl, status: fetchedHmrc.status, discovered: hmrcExamples.length });
  } catch (e) {
    sourceStats.push({ name: 'GOV.UK HMRC Phishing Examples', url: hmrcExamplesUrl, status: e?.status || 'ERR', error: e.message, discovered: 0 });
  }

  // Prioritize articles across ALL 8 ecosystems + key regional portals (IC3, Scamwatch AU, CAFC CA, CSA SG) before fetching
  const byBucket = new Map();
  for (const item of discoveredByUrl.values()) {
    const preCls = classifyEnDeep(item.tieuDe, `${item.tomTat || ''} ${item.lienKet}`, item.lienKet, item.regionHint);
    let bucketKey = `eco:${preCls.ecosystem}`;
    if (item.regionHint === 'SG') bucketKey = 'region:SG';
    else if (item.nguon === 'FBI IC3 Public Service Announcement') bucketKey = 'src:IC3';
    else if (item.nguon === 'Scamwatch Australia (NASC)') bucketKey = 'src:Scamwatch';
    else if (item.nguon === 'Canadian Anti-Fraud Centre') bucketKey = 'src:CAFC';
    const list = byBucket.get(bucketKey) || [];
    list.push(item);
    byBucket.set(bucketKey, list);
  }
  const orderedToFetch = [];
  let addedAny = true;
  let round = 0;
  while (addedAny && orderedToFetch.length < maxArticleFetches) {
    addedAny = false;
    for (const list of byBucket.values()) {
      if (round < list.length && orderedToFetch.length < maxArticleFetches) {
        orderedToFetch.push(list[round]);
        addedAny = true;
      }
    }
    round += 1;
  }

  log.log?.(`[en-deep] 3/4 Deep-fetching ${orderedToFetch.length} of ${discoveredByUrl.size} discovered articles across ${byBucket.size} ecosystem/region buckets...`);

  const fetchedArticles = await mapConcurrent(orderedToFetch, 10, async (item) => {
    try {
      const res = await fetchAnToanEn(item.lienKet, { fetchFn, userAgent: UA_BROWSER });
      const parsed = parseDeepArticleHtml(res.text, item.ngayDang);
      return { item: { ...item, lienKet: res.url }, parsed, ok: true };
    } catch {
      return { item, parsed: null, ok: false };
    }
  });

  const existingBaoChi = loadExistingBaoChiRows();
  const existingNorms = existingBaoChi.map((r) => r.norm).filter(Boolean);
  const existingUrls = new Set(existingBaoChi.map((r) => r.url).filter(Boolean));

  log.log?.(`[en-deep] 4/4 Building structured advisories & deduplicated eval utterances (against ${existingBaoChi.length} existing eval/bao-chi rows)...`);

  const advisories = [];
  const evalRows = [];
  const usedAdvUrls = new Set();
  const usedEvalNorms = [...existingNorms];
  const ecoAdvCounts = new Map();
  const srcAdvCounts = new Map();
  const MAX_PER_ECOSYSTEM_ADV = 36;
  const MAX_IRS_ADV = 12;

  const pushAdvisory = ({
    title,
    summary,
    sourceUrl,
    coQuanNguon,
    loaiNguon,
    ngayCongBo,
    regionHint,
  }) => {
    if (advisories.length >= targetAdvisoriesMax) return null;
    if (coQuanNguon === 'IRS Newsroom' && (srcAdvCounts.get(coQuanNguon) || 0) >= MAX_IRS_ADV) return null;
    const cleanTitle = truncateAtBoundary(scrubEnText(title), 200);
    const cleanSummary = truncateAtBoundary(scrubEnText(summary), 360);
    if (!cleanTitle || cleanTitle.length < 12 || !cleanSummary || cleanSummary.length < 45) return null;
    if (EXCLUDE_TITLE_OR_BODY_RE.test(cleanTitle) || EXCLUDE_TITLE_OR_BODY_RE.test(cleanSummary)) return null;
    if (PURE_ADVICE_OR_POLICY_RE.test(cleanSummary) && !/\b(scammer|fraudster|attacker|impersonat|phishing|smishing|fake|malicious)\b/i.test(cleanSummary)) return null;
    if (!isRelevantEnScam(cleanTitle, cleanSummary)) return null;

    const cls = classifyEnDeep(cleanTitle, cleanSummary, sourceUrl, regionHint);
    const ecoCount = ecoAdvCounts.get(cls.ecosystem) || 0;
    if (ecoCount >= MAX_PER_ECOSYSTEM_ADV && cls.region !== 'SG') return null;

    const id = `en-deep-${String(advisories.length + 1).padStart(3, '0')}`;
    const adv = {
      id,
      ngonNgu: 'en',
      region: cls.region,
      ecosystem: cls.ecosystem,
      ho: cls.ho,
      attackVector: cls.attackVector,
      channels: cls.channels,
      coQuanNguon,
      loaiNguon,
      ngayCongBo: /^\d{4}-\d{2}-\d{2}$/.test(ngayCongBo || '') ? ngayCongBo : '2026-12-01',
      tieuDe: cleanTitle,
      tomTatThuDoan: cleanSummary,
      redFlagPhrases: cls.redFlagPhrases,
      tinHieuLienQuan: cls.tinHieuLienQuan,
      sourceUrl,
      crawledAt,
    };
    advisories.push(adv);
    ecoAdvCounts.set(cls.ecosystem, ecoCount + 1);
    srcAdvCounts.set(coQuanNguon, (srcAdvCounts.get(coQuanNguon) || 0) + 1);
    return adv;
  };

  const pushEvalUtterance = ({
    text,
    isDirectQuote,
    ho,
    channels,
    region,
    coQuanNguon,
    title,
    url,
    ngayDang,
  }) => {
    if (evalRows.length >= targetEvalMax) return false;
    const clean = truncateAtBoundary(scrubEnText(text), 350);
    if (clean.length < 45) return false;
    if (BOILERPLATE_PARA_RE.test(clean) || EXCLUDE_TITLE_OR_BODY_RE.test(clean) || PURE_ADVICE_OR_POLICY_RE.test(clean)) return false;
    if (!isRelevantEnScam(clean, title)) return false;
    const norm = normalizeForDedup(clean);
    if (isDuplicateText(norm, usedEvalNorms, 0.72)) return false;

    const kenh = inferPrimaryChannel(clean, channels);
    const isHighDemand = ACTION_DEMAND_CAO_RE.test(clean);
    const hasCriticalCue = /\b(urgent|immediately|24 hours|warrant|arrest|suspended|overdue|gift card|bitcoin|crypto|gold bar|courier|anydesk|teamviewer|screenconnect|remote access|powershell|mshta|win\s*\+\s*r|seed phrase|private key|otp|passcode|2fa|password|bank details|card details|login|credentials|click.*link|scan.*qr|wire transfer|fake check)\b/i.test(clean);
    const muc_do = (isDirectQuote && isHighDemand) || (isHighDemand && hasCriticalCue) ? 'CAO' : 'NGHI_NGO';

    const id = `bc2612-endeep-${String(evalRows.length + 1).padStart(3, '0')}`;
    const cleanTitle = truncateAtBoundary(scrubEnText(title), 120);
    evalRows.push({
      id,
      ho,
      kenh,
      ngon_ngu: 'en',
      noi_dung: clean,
      muc_do,
      toi_da: 'CAO',
      nguon: 'bao_chi',
      url,
      ngay_dang: /^\d{4}-\d{2}-\d{2}$/.test(ngayDang || '') ? ngayDang : '2026-12-01',
      ghi_chu: `${coQuanNguon} (${region}); ${isDirectQuote ? 'quoted scam message/script from verified advisory' : 'verified scam tactic excerpt'}: ${cleanTitle}`.slice(0, 240),
    });
    usedEvalNorms.push(norm);
    return true;
  };

  // Process GOV.UK HMRC bogus-contact examples
  for (const ex of hmrcExamples.slice(0, 8)) {
    const adv = pushAdvisory({
      title: `HMRC Phishing & Bogus Contact: ${ex.heading}`,
      summary: ex.text,
      sourceUrl: ex.sourceUrl,
      coQuanNguon: 'GOV.UK / HMRC',
      loaiNguon: 'co_quan_nha_nuoc',
      ngayCongBo: '2026-11-15',
      regionHint: 'UK',
    });
    if (adv) {
      pushEvalUtterance({
        text: ex.text,
        isDirectQuote: true,
        ho: adv.ho,
        channels: adv.channels,
        region: adv.region,
        coQuanNguon: adv.coQuanNguon,
        title: adv.tieuDe,
        url: adv.sourceUrl,
        ngayDang: adv.ngayCongBo,
      });
    }
  }

  // Process deep-fetched verified articles (balanced across buckets)
  for (const rec of fetchedArticles) {
    if (!rec.ok || !rec.parsed) continue;
    const { item, parsed } = rec;
    if (usedAdvUrls.has(item.lienKet)) continue;

    const effectiveTitle = parsed.title && parsed.title.length >= 14 ? parsed.title : item.tieuDe;
    if (!isRelevantEnScam(effectiveTitle, parsed.paragraphs.slice(0, 3).join(' '))) continue;

    const candidates = chooseBestUtterancesFromArticle(parsed, effectiveTitle, item.tomTat);
    if (candidates.length === 0) continue;

    const summaryCand = candidates.find((c) => !c.isDirectQuote) || candidates[0];
    const adv = pushAdvisory({
      title: effectiveTitle,
      summary: summaryCand.text,
      sourceUrl: item.lienKet,
      coQuanNguon: item.nguon,
      loaiNguon: item.loaiNguon,
      ngayCongBo: parsed.ngayDang || item.ngayDang,
      regionHint: item.regionHint,
    });
    if (!adv) continue;
    usedAdvUrls.add(item.lienKet);

    const urlAlreadyInLegacy = existingUrls.has(item.lienKet);
    let emittedForArticle = 0;
    const maxPerArticle = urlAlreadyInLegacy ? 1 : 2;
    for (const c of candidates) {
      if (emittedForArticle >= maxPerArticle) break;
      if (urlAlreadyInLegacy && !c.isDirectQuote) continue;
      const added = pushEvalUtterance({
        text: c.text,
        isDirectQuote: c.isDirectQuote,
        ho: adv.ho,
        channels: adv.channels,
        region: adv.region,
        coQuanNguon: adv.coQuanNguon,
        title: adv.tieuDe,
        url: adv.sourceUrl,
        ngayDang: adv.ngayCongBo,
      });
      if (added) emittedForArticle += 1;
    }
  }

  const countBy = (arr, fn) => {
    const out = {};
    for (const x of arr) {
      const k = fn(x);
      out[k] = (out[k] || 0) + 1;
    }
    return out;
  };

  const payload = {
    phienBan: '2026.12.12-en-deep-v2',
    crawledAt,
    ghiChu: 'Deep 2025-2026 English/global scam advisories crawled live from verified government, CERT, and cybercrime research portals (§6.8 safe hosts only, §6.9 scrubPii clean, §11 verified URLs only, §12 no personal accusations).',
    stats: {
      totalAdvisories: advisories.length,
      totalEvalUtterances: evalRows.length,
      byEcosystem: countBy(advisories, (a) => a.ecosystem),
      byRegion: countBy(advisories, (a) => a.region),
      bySource: countBy(advisories, (a) => a.coQuanNguon),
      evalByHo: countBy(evalRows, (r) => r.ho),
      evalByMucDo: countBy(evalRows, (r) => r.muc_do),
    },
    sources: sourceStats,
    advisories,
  };

  return { payload, evalRows };
}

async function main() {
  const { payload, evalRows } = await runDeepEnCrawl({ log: console });
  fs.mkdirSync(path.dirname(OUT_ADVISORIES_JSON), { recursive: true });
  fs.mkdirSync(path.dirname(OUT_EVAL_JSONL), { recursive: true });

  fs.writeFileSync(OUT_ADVISORIES_JSON, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  fs.writeFileSync(OUT_EVAL_JSONL, `${evalRows.map((r) => JSON.stringify(r)).join('\n')}\n`, 'utf8');

  console.log('\n[en-deep] DONE!');
  console.log(`  Advisories JSON: ${OUT_ADVISORIES_JSON} (${payload.advisories.length} advisories)`);
  console.log(`  Eval JSONL     : ${OUT_EVAL_JSONL} (${evalRows.length} rows)`);
  console.log('  By ecosystem   :', JSON.stringify(payload.stats.byEcosystem));
  console.log('  By region      :', JSON.stringify(payload.stats.byRegion));
  console.log('  Eval by muc_do :', JSON.stringify(payload.stats.evalByMucDo));
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[en-deep] FATAL:', err);
    process.exit(1);
  });
}

module.exports = {
  TRUSTED_EN_CRAWL_HOSTS,
  ECOSYSTEMS,
  RSS_SOURCES,
  decodeEntities,
  stripTagsToText,
  truncateAtBoundary,
  scrubEnText,
  isRelevantEnScam,
  fetchAnToanEn,
  parseFtcConsumerAlertsHtml,
  parseIc3PsaIndexHtml,
  parseScamwatchHtml,
  parseMalwarebytesIndexHtml,
  parseIrsNewsroomHtml,
  parseCsaSgAdvisoriesHtml,
  parseCafcIndexHtml,
  parseGovUkHmrcExamplesHtml,
  parseIsoDateFromHtml,
  parseDeepArticleHtml,
  inferRegion,
  extractRedFlags,
  classifyEnDeep,
  inferPrimaryChannel,
  chooseBestUtterancesFromArticle,
  normalizeForDedup,
  tokenJaccard,
  loadExistingBaoChiRows,
  isDuplicateText,
  runDeepEnCrawl,
};
