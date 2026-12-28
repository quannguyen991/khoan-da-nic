'use strict';
/**
 * PHÂN TÍCH DẤU HIỆU LIÊN HỆ LỪA ĐẢO (100% OFFLINE — §6.8 KHÔNG GỌI MẠNG).
 *
 * Phân tích email (disposable, free webmail mạo danh cơ quan/ngân hàng, TLD rủi ro),
 * đầu số VoIP / vệ tinh / quốc tế rủi ro cao, số tổng đài giả trên hóa đơn callback,
 * và SMS brandname giả mạo bằng bộ tri thức cục bộ đã nạp từ:
 *   - `backend/data/disposable-email-domains.json`
 *   - `backend/data/contact-scam-patterns.json`
 *
 * §4.2: Chỉ phát tín hiệu canonical (`laTinHieu()`), KHÔNG tự chấm điểm hay quyết nhãn.
 */

const fs = require('node:fs');
const path = require('node:path');

const { boDau } = require('./context-builder');
const { laTinHieu } = require('./signal-registry');
const { duongDuAn } = require('../duong-du-an');
const { ALLOWLIST_MAC_DINH } = require('../detect/blocklist-bloom');

const DATA_DIR = duongDuAn('backend', 'data');
const DISPOSABLE_PATH = path.join(DATA_DIR, 'disposable-email-domains.json');
const PATTERNS_PATH = path.join(DATA_DIR, 'contact-scam-patterns.json');

const RE_EMAIL = /\b([a-z0-9._%+-]{1,64})@([a-z0-9.-]+\.[a-z]{2,18})\b/gi;
const RE_PHONE_INTL = /(?:^|[^\d])(\+(?:00|870|881|882|883|224|231|234|247|252|371|375|855|856|95|63)(?:[\s.-]?\d){6,12})(?![\d])/g;
const RE_TOLL_FREE = /\b(?:1[-.\s]?(?:800|888|877|866|855|844|833)[-.\s]?\d{3}[-.\s]?\d{4}|0800[-.\s]?\d{3,4}[-.\s]?\d{3,4}|1900[-.\s]?\d{4,6})\b/g;

const WARNING_EDUCATIONAL_RE = /\b(tuyet doi khong|khuyen cao nguoi dan|khuyen cao an toan|nguoi dan khong nen|canh giac voi|will never call|never call back|never share|never send|scam alert:|consumer alert:|security tip:|security reminder:|never click|community tip:|beware of)\b/i;

const ALLOWLIST_SET = new Set(ALLOWLIST_MAC_DINH.map((d) => d.toLowerCase()));

let cachedKnowledge = null;

function napTriThucLienHe() {
  if (cachedKnowledge) return cachedKnowledge;
  let disposableSet = new Set();
  let patterns = {
    freeWebmailDomains: ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com', 'proton.me', 'mail.ru', 'yandex.ru'],
    riskyEmailTlds: ['top', 'xyz', 'icu', 'cc', 'shop', 'click', 'site', 'live', 'sbs', 'tk', 'ml', 'ga', 'cf', 'gq', 'vip', 'online', 'buzz'],
    highRiskInternationalPrefixes: [],
    freemailImpersonationKeywords: { authority: [], bankOrPayment: [], techOrPlatform: [] },
    callbackBrands: ['norton', 'mcafee', 'geek squad', 'paypal', 'amazon', 'apple id', 'microsoft'],
    spoofedBrandnames: [],
  };

  try {
    if (fs.existsSync(DISPOSABLE_PATH)) {
      const raw = JSON.parse(fs.readFileSync(DISPOSABLE_PATH, 'utf8'));
      if (Array.isArray(raw.domains)) {
        disposableSet = new Set(raw.domains.map((d) => String(d).toLowerCase()));
      }
    }
  } catch { /* fallback rỗng nếu thiếu file */ }

  try {
    if (fs.existsSync(PATTERNS_PATH)) {
      const rawP = JSON.parse(fs.readFileSync(PATTERNS_PATH, 'utf8'));
      if (rawP && typeof rawP === 'object') patterns = { ...patterns, ...rawP };
    }
  } catch { /* giữ fallback */ }

  const freeSet = new Set((patterns.freeWebmailDomains || []).map((d) => String(d).toLowerCase()));
  const riskyTldSet = new Set((patterns.riskyEmailTlds || []).map((t) => String(t).toLowerCase()));
  const authKw = [...new Set((patterns.freemailImpersonationKeywords?.authority || []).map((k) => k.toLowerCase().replace(/[^a-z0-9]/g, '')))].filter(Boolean);
  const bankKw = [...new Set((patterns.freemailImpersonationKeywords?.bankOrPayment || []).map((k) => k.toLowerCase().replace(/[^a-z0-9]/g, '')))].filter(Boolean);
  const techKw = [...new Set((patterns.freemailImpersonationKeywords?.techOrPlatform || []).map((k) => k.toLowerCase().replace(/[^a-z0-9]/g, '')))].filter(Boolean);

  cachedKnowledge = { disposableSet, freeSet, riskyTldSet, authKw, bankKw, techKw, patterns };
  return cachedKnowledge;
}

function khopTuKhoaLocal(local, localFlat, kwList) {
  const segs = local.split(/[._+-]+/).filter(Boolean);
  for (const kw of kwList) {
    if (kw.length <= 5) {
      if (segs.some((s) => s === kw || (s.startsWith(kw) && /^\d+$/.test(s.slice(kw.length))))) {
        return true;
      }
    } else if (localFlat.includes(kw)) {
      return true;
    }
  }
  return false;
}

function laTinHieuHopLeVaDayDu(signalsMap, id, quote, sourceId) {
  if (!laTinHieu(id)) return;
  const cleanQuote = String(quote || '').trim().slice(0, 120);
  if (!cleanQuote) return;
  if (!signalsMap.has(id)) {
    signalsMap.set(id, {
      id,
      state: 'present',
      confidence: 0.92,
      source: 'deterministic',
      evidence: [{ quote: cleanQuote, start: 0, end: cleanQuote.length, sourceId }],
    });
  }
}

function phanTichLienHe(text = '', options = {}) {
  const raw = String(text || '');
  if (!raw.trim()) return [];
  const sourceId = options.sourceId || 'van_ban';
  const folded = boDau(raw.toLowerCase());

  if (WARNING_EDUCATIONAL_RE.test(folded)) {
    return [];
  }

  const kb = napTriThucLienHe();
  const ra = new Map();

  // 1. Phân tích địa chỉ Email
  RE_EMAIL.lastIndex = 0;
  let mEmail;
  while ((mEmail = RE_EMAIL.exec(raw)) !== null) {
    const fullEmail = mEmail[0];
    const local = mEmail[1].toLowerCase();
    const dom = mEmail[2].toLowerCase();
    if (ALLOWLIST_SET.has(dom) || /\.(?:gov|edu)(?:\.[a-z]{2})?$/i.test(dom)) continue;

    const localFlat = local.replace(/[._-]+/g, '');
    const tld = dom.split('.').pop() || '';

    // 1a. Disposable / burner email domain
    if (kb.disposableSet.has(dom)) {
      laTinHieuHopLeVaDayDu(ra, 'WEB_BRAND_DOMAIN_MISMATCH', fullEmail, sourceId);
    }

    // 1b. Email trên đuôi tên miền rủi ro cao (.top, .xyz, .icu, .shop...)
    if (kb.riskyTldSet.has(tld)) {
      laTinHieuHopLeVaDayDu(ra, 'WEB_BRAND_DOMAIN_MISMATCH', fullEmail, sourceId);
    }

    // 1c. Free webmail nhưng local-part hoặc ngữ cảnh mạo danh cơ quan / ngân hàng / nền tảng
    if (kb.freeSet.has(dom)) {
      const idx = mEmail.index;
      const winStart = Math.max(0, idx - 90);
      const winEnd = Math.min(raw.length, idx + fullEmail.length + 90);
      const around = boDau(raw.slice(winStart, winEnd).toLowerCase());

      const matchedAuth = khopTuKhoaLocal(local, localFlat, kb.authKw);
      const matchedBank = khopTuKhoaLocal(local, localFlat, kb.bankKw);
      const matchedTech = khopTuKhoaLocal(local, localFlat, kb.techKw);

      const coToChucQuanhEmail = /\b(?:bo cong an|cong an|vien kiem sat|toa an|cuc thue|chi cuc thue|bhxh|vssid|vneid|irs|hmrc|ato|singpass|vietcombank|techcombank|mbbank|bidv|paypal|zelle|payid|venmo|meta support|facebook support)\b/.test(around);
      const coYeuCauNghiVan = /\b(?:email chinh thuc|official email|send[^.!?\n]{0,30}receipt|gui[^.!?\n]{0,30}bien lai|upgrade[^.!?\n]{0,30}business|business account|pending[^.!?\n]{0,30}payment|hoa don|hoan thue|truy vet|xac minh|suspended|verify)\b/.test(around);
      const coNhuCauGiaDanhNguCanh = coToChucQuanhEmail && coYeuCauNghiVan;

      if (matchedAuth || matchedBank || matchedTech || coNhuCauGiaDanhNguCanh) {
        laTinHieuHopLeVaDayDu(ra, 'WEB_BRAND_DOMAIN_MISMATCH', fullEmail, sourceId);
        if (matchedAuth) laTinHieuHopLeVaDayDu(ra, 'ID_AUTHORITY_IMPERSONATION', fullEmail, sourceId);
        if (matchedBank) laTinHieuHopLeVaDayDu(ra, 'ID_BANK_IMPERSONATION', fullEmail, sourceId);
        if (matchedTech) laTinHieuHopLeVaDayDu(ra, 'ID_TECH_SUPPORT_IMPERSONATION', fullEmail, sourceId);
      }
    }
  }

  // 2. Đầu số quốc tế / VoIP / vệ tinh rủi ro cao đi kèm dấu hiệu mạo danh hoặc ép gọi/chuyển tiền
  RE_PHONE_INTL.lastIndex = 0;
  let mIntl;
  const coBoiCanhRuiRoVoip = /\b(cong an|dieu tra|vien kiem sat|toa an|cuc thue|ngan hang|khoa tai khoan|chuyen khoan|chuyen tien|nap tien|hoa hong|nhiem vu|viec nhe|san giao dich|bitcoin|usdt|police|warrant|lawsuit|irs|hmrc|customs|urgent|wire|transfer|gift card|otp)\b/.test(folded);
  if (coBoiCanhRuiRoVoip) {
    while ((mIntl = RE_PHONE_INTL.exec(raw)) !== null) {
      const num = mIntl[1].trim();
      laTinHieuHopLeVaDayDu(ra, 'WEB_POPUP_SUPPORT_NUMBER', num, sourceId);
      if (/\b(cong an|dieu tra|vien kiem sat|toa an|cuc thue|police|warrant|irs|hmrc)\b/.test(folded)) {
        laTinHieuHopLeVaDayDu(ra, 'ID_AUTHORITY_IMPERSONATION', num, sourceId);
      }
    }
  }

  // 3. Số tổng đài toll-free (1-800/888/877/866/855/844/833, 0800) hoặc 1900 trong bẫy hóa đơn / callback
  const coBayCallback = /\b(billed|charged|unauthorized charge|auto-?renew|renewal|subscription|dispute|cancel(?:lation)?|refund|virus|trojan|infected|giao dich la|tru tien tu dong|gia han tu dong|goi (?:ngay|lai)|call (?:immediately|now|support|billing|refund|cancellation))\b/.test(folded);
  if (coBayCallback) {
    RE_TOLL_FREE.lastIndex = 0;
    let mTf;
    while ((mTf = RE_TOLL_FREE.exec(raw)) !== null) {
      laTinHieuHopLeVaDayDu(ra, 'WEB_POPUP_SUPPORT_NUMBER', mTf[0], sourceId);
      for (const b of kb.patterns.callbackBrands || []) {
        if (folded.includes(b)) {
          const targetId = (b === 'paypal') ? 'ID_BANK_IMPERSONATION' : 'ID_TECH_SUPPORT_IMPERSONATION';
          laTinHieuHopLeVaDayDu(ra, targetId, b, sourceId);
          break;
        }
      }
    }
  }

  // 4. SMS Brandname giả mạo (lệch ký tự / dấu gạch ngang, có ranh giới từ rõ ràng)
  for (const fakeBrand of kb.patterns.spoofedBrandnames || []) {
    if (!fakeBrand) continue;
    const escaped = String(fakeBrand).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const reBrand = new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, 'i');
    if (reBrand.test(raw)) {
      laTinHieuHopLeVaDayDu(ra, 'WEB_BRAND_DOMAIN_MISMATCH', fakeBrand, sourceId);
    }
  }

  return [...ra.values()];
}

module.exports = {
  phanTichLienHe,
  napTriThucLienHe,
};
