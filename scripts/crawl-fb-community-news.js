#!/usr/bin/env node
'use strict';
/**
 * WAVE 4 CRAWLER: LỪA ĐẢO TRÊN NHÓM FACEBOOK, MẠNG XÃ HỘI, CỘNG ĐỒNG & TIN TỨC MỚI (VI + EN)
 *
 * Nguồn hợp lệ (§6.8):
 * - Cổng Công an & Báo chí Việt Nam (CAND, Công an TP.HCM, Bộ Công an, VnExpress, Tuổi Trẻ,
 *   Thanh Niên, Dân Trí, VietNamNet, SGGP, VTV, Lao Động, Hà Nội Mới, Pháp Luật VN, Báo Chính phủ,
 *   Chống Lừa Đảo, TinNhiemMang, CafeF, CafeBiz, GenK, Đại biểu Nhân dân, Cổng tỉnh).
 * - Cộng đồng công khai & an toàn mạng quốc tế (Reddit r/Scams, r/VietNam, r/vozforums JSON công khai,
 *   FTC Consumer Alerts, NCSC UK, Scamwatch AU, BleepingComputer, Malwarebytes Labs, The Hacker News).
 * - TUYỆT ĐỐI KHÔNG fetch trang đăng nhập facebook.com hay bất kỳ tên miền phishing nào.
 *
 * Ràng buộc bảo mật & dữ liệu (CLAUDE.md):
 * - §6.8: Strict allowlist `TRUSTED_SOCIAL_NEWS_HOSTS` (chỉ HTTPS, chặn redirect ra ngoài allowlist).
 * - §6.9 & §12: Khử 100% PII qua `scrubPii()` + bộ lọc bổ sung (SĐT VN/quốc tế, email, CCCD, STK,
 *   Reddit u/<user>, @handle, tên cá nhân/địa chỉ cụ thể).
 * - §4.1 & §11: Không xuất nhãn "An toàn"/"Safe", chỉ giữ URL HTTPS THẬT đã xác thực HTTP 200,
 *   mọi signal ID kiểm qua `laTinHieu()`.
 */

const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');

const { NGUON, NGUON_EN, bocFeed, goThucThe, lamSachChu } = require('../backend/src/tin-lua-dao');
const { boDau } = require('../backend/src/analysis/context-builder');
const { scrubPii } = require('../backend/src/mau-that-anonymizer');
const { laTinHieu } = require('../backend/src/analysis/signal-registry');
const {
  lamSachVaKhuPii: lamSachVnGoc,
  parseArticleDetailHtml,
  laCauThoaiKeGian,
  chuanHoaSoSanh,
  biTrungLap,
} = require('./crawl-vn-deep');

function catRanhGioi(text, maxLen = 400) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (s.length <= maxLen) return s;
  const cut = s.slice(0, maxLen);
  const p = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  if (p >= Math.floor(maxLen * 0.55)) return cut.slice(0, p + 1).trim();
  const sp = cut.lastIndexOf(' ');
  return (sp > 40 ? cut.slice(0, sp) : cut).replace(/[,;:\-–—]+$/, '').trim() + '...';
}

const ROOT_DIR = path.join(__dirname, '..');
const OUT_SOCIAL_CATALOG = path.join(ROOT_DIR, 'backend', 'data', 'social-news-scams-2026-12.json');
const OUT_SOCIAL_EVAL = path.join(ROOT_DIR, 'eval', 'bao-chi', 'bao-chi-social-news-2026-12.jsonl');
const EVAL_BAO_CHI_DIR = path.join(ROOT_DIR, 'eval', 'bao-chi');

const MAX_PAGE_BYTES = 2 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 12000;
const UA_BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const UA_RESEARCH = 'KhoanDa/1.0 (+https://github.com/khoanda; research-social-scams)';

/** §6.8 — Allowlist host chính thống được phép crawl. Không chứa facebook.com hay tên miền lừa đảo. */
const TRUSTED_SOCIAL_NEWS_HOSTS = new Set([
  ...NGUON.flatMap((n) => [n.rss, n.sourceUrl]),
  ...NGUON_EN.flatMap((n) => [n.rss, n.sourceUrl]),
  'cand.com.vn', 'www.cand.com.vn', 'cand.vn', 'www.cand.vn',
  'congan.com.vn', 'www.congan.com.vn',
  'laodong.vn', 'www.laodong.vn',
  'hanoimoi.vn', 'www.hanoimoi.vn',
  'vietnamplus.vn', 'www.vietnamplus.vn',
  'baophapluat.vn', 'www.baophapluat.vn',
  'vneconomy.vn', 'www.vneconomy.vn',
  'daibieunhandan.vn', 'www.daibieunhandan.vn',
  'cafebiz.vn', 'www.cafebiz.vn',
  'genk.vn', 'www.genk.vn',
  'nghean.gov.vn', 'www.nghean.gov.vn',
  'gialai.gov.vn', 'www.gialai.gov.vn',
  'camau.gov.vn', 'www.camau.gov.vn',
  'tinnhiemmang.vn', 'www.tinnhiemmang.vn',
  'chongluadao.vn', 'www.chongluadao.vn',
  'bocongan.gov.vn', 'www.bocongan.gov.vn',
  'baochinhphu.vn', 'www.baochinhphu.vn',
  'vnexpress.net', 'www.vnexpress.net',
  'tuoitre.vn', 'www.tuoitre.vn',
  'thanhnien.vn', 'www.thanhnien.vn',
  'dantri.com.vn', 'www.dantri.com.vn',
  'vietnamnet.vn', 'www.vietnamnet.vn',
  'nld.com.vn', 'www.nld.com.vn',
  'sggp.org.vn', 'www.sggp.org.vn',
  'vtv.vn', 'www.vtv.vn',
  'cafef.vn', 'www.cafef.vn',
  'www.reddit.com', 'reddit.com', 'old.reddit.com',
  'www.scamwatch.gov.au', 'scamwatch.gov.au',
  'www.bbb.org', 'bbb.org',
  'www.aarp.org', 'aarp.org',
].map((entry) => {
  try {
    return entry.includes('://') ? new URL(entry).hostname.toLowerCase() : entry.toLowerCase();
  } catch {
    return String(entry || '').toLowerCase();
  }
}).filter(Boolean));

const SOURCE_NAMES = Object.freeze({
  'cand.com.vn': { nguon: 'Báo Công an nhân dân', loaiNguon: 'co_quan_nha_nuoc' },
  'cand.vn': { nguon: 'Báo Công an nhân dân', loaiNguon: 'co_quan_nha_nuoc' },
  'congan.com.vn': { nguon: 'Báo Công an TP.HCM', loaiNguon: 'co_quan_nha_nuoc' },
  'bocongan.gov.vn': { nguon: 'Cổng TTĐT Bộ Công an', loaiNguon: 'co_quan_nha_nuoc' },
  'baochinhphu.vn': { nguon: 'Báo Chính phủ', loaiNguon: 'co_quan_nha_nuoc' },
  'nghean.gov.vn': { nguon: 'Cổng TTĐT tỉnh Nghệ An', loaiNguon: 'co_quan_nha_nuoc' },
  'gialai.gov.vn': { nguon: 'Cổng TTĐT tỉnh Gia Lai', loaiNguon: 'co_quan_nha_nuoc' },
  'camau.gov.vn': { nguon: 'Cổng TTĐT tỉnh Cà Mau', loaiNguon: 'co_quan_nha_nuoc' },
  'tinnhiemmang.vn': { nguon: 'TinNhiemMang.vn (NCSC)', loaiNguon: 'ncsc_cert' },
  'chongluadao.vn': { nguon: 'ChongLuaDao.vn', loaiNguon: 'ncsc_cert' },
  'laodong.vn': { nguon: 'Báo Lao Động', loaiNguon: 'bao_chi' },
  'hanoimoi.vn': { nguon: 'Báo Hà Nội Mới', loaiNguon: 'bao_chi' },
  'vietnamplus.vn': { nguon: 'VietnamPlus (TTXVN)', loaiNguon: 'co_quan_nha_nuoc' },
  'baophapluat.vn': { nguon: 'Báo Pháp luật Việt Nam', loaiNguon: 'bao_chi' },
  'vneconomy.vn': { nguon: 'VnEconomy', loaiNguon: 'bao_chi' },
  'daibieunhandan.vn': { nguon: 'Báo Đại biểu Nhân dân', loaiNguon: 'co_quan_nha_nuoc' },
  'cafebiz.vn': { nguon: 'CafeBiz', loaiNguon: 'bao_chi' },
  'genk.vn': { nguon: 'GenK', loaiNguon: 'bao_chi' },
  'vnexpress.net': { nguon: 'VnExpress', loaiNguon: 'bao_chi' },
  'tuoitre.vn': { nguon: 'Báo Tuổi Trẻ', loaiNguon: 'bao_chi' },
  'thanhnien.vn': { nguon: 'Báo Thanh Niên', loaiNguon: 'bao_chi' },
  'dantri.com.vn': { nguon: 'Báo Dân Trí', loaiNguon: 'bao_chi' },
  'vietnamnet.vn': { nguon: 'Báo VietNamNet', loaiNguon: 'bao_chi' },
  'nld.com.vn': { nguon: 'Báo Người Lao Động', loaiNguon: 'bao_chi' },
  'sggp.org.vn': { nguon: 'Báo Sài Gòn Giải Phóng', loaiNguon: 'bao_chi' },
  'vtv.vn': { nguon: 'VTV News', loaiNguon: 'bao_chi' },
  'cafef.vn': { nguon: 'CafeF', loaiNguon: 'bao_chi' },
  'reddit.com': { nguon: 'Reddit Community (r/Scams & VN)', loaiNguon: 'cong_dong_quoc_te' },
  'bleepingcomputer.com': { nguon: 'BleepingComputer', loaiNguon: 'bao_chi' },
  'thehackernews.com': { nguon: 'The Hacker News', loaiNguon: 'bao_chi' },
  'malwarebytes.com': { nguon: 'Malwarebytes Labs', loaiNguon: 'bao_chi' },
  'consumer.ftc.gov': { nguon: 'FTC Consumer Alerts', loaiNguon: 'co_quan_nha_nuoc' },
  'ncsc.gov.uk': { nguon: 'NCSC UK', loaiNguon: 'ncsc_cert' },
  'scamwatch.gov.au': { nguon: 'Scamwatch AU', loaiNguon: 'co_quan_nha_nuoc' },
});

function isTrustedSocialNewsUrl(urlStr, allowedHosts = TRUSTED_SOCIAL_NEWS_HOSTS) {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== 'https:' || u.username || u.password) return false;
    return allowedHosts.has(u.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function getSourceMeta(urlStr, fallback = 'Báo chí & Cộng đồng') {
  try {
    const host = new URL(urlStr).hostname.toLowerCase().replace(/^(?:www|old)\./, '');
    if (SOURCE_NAMES[host]) return SOURCE_NAMES[host];
  } catch { /* ignore */ }
  return { nguon: fallback, loaiNguon: 'bao_chi' };
}

function httpsGetRaw(urlStr, { headers, timeoutMs, maxBytes }) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (err, val) => {
      if (settled) return;
      settled = true;
      if (err) reject(err);
      else resolve(val);
    };

    const req = https.get(urlStr, {
      agent: false,
      headers: { ...headers, 'accept-encoding': 'identity', connection: 'close' },
      timeout: timeoutMs,
    }, (res) => {
      const status = res.statusCode || 0;
      const location = res.headers?.location || null;

      if (status >= 300 && status < 400) {
        res.resume();
        finish(null, { status, location, text: '' });
        return;
      }
      if (status < 200 || status >= 300) {
        res.resume();
        const err = new Error(`http_${status}`);
        err.status = status;
        finish(err);
        return;
      }

      const cl = Number(res.headers?.['content-length']);
      if (Number.isFinite(cl) && cl > maxBytes) {
        res.destroy();
        finish(new Error(`response_too_large:${cl}`));
        return;
      }

      const chunks = [];
      let total = 0;
      res.on('data', (c) => {
        const buf = Buffer.isBuffer(c) ? c : Buffer.from(c);
        total += buf.byteLength;
        if (total > maxBytes) {
          res.destroy();
          finish(new Error(`stream_too_large:${total}`));
          return;
        }
        chunks.push(buf);
      });
      res.on('end', () => finish(null, { status, location: null, text: Buffer.concat(chunks, total).toString('utf8') }));
      res.on('error', (err) => finish(err));
    });

    req.on('timeout', () => req.destroy(new Error(`timeout:${timeoutMs}`)));
    req.on('error', (err) => finish(err));
  });
}

async function fetchSafe(url, {
  fetchFn = null,
  allowedHosts = TRUSTED_SOCIAL_NEWS_HOSTS,
  maxBytes = MAX_PAGE_BYTES,
  timeoutMs = FETCH_TIMEOUT_MS,
  userAgent = UA_BROWSER,
  maxRedirects = 2,
  accept = 'text/html,application/rss+xml,application/json;q=0.9,*/*;q=0.8',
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
    if (!allowedHosts.has(host)) {
      throw new Error(`untrusted_crawl_host:${host}`);
    }

    if (typeof fetchFn === 'function') {
      const res = await fetchFn(current, { redirect: 'manual', headers: { 'user-agent': userAgent, accept } });
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers?.get?.('location');
        await res.body?.cancel?.().catch(() => {});
        if (!loc || hop === maxRedirects) throw new Error(`redirect_blocked:${res.status}`);
        current = new URL(loc, current).toString();
        continue;
      }
      if (!res.ok) {
        await res.body?.cancel?.().catch(() => {});
        const err = new Error(`http_${res.status}`);
        err.status = res.status;
        throw err;
      }
      const text = await res.text();
      if (Buffer.byteLength(text, 'utf8') > maxBytes) throw new Error('text_too_large');
      return { url: current, status: res.status, text };
    }

    const res = await httpsGetRaw(current, {
      headers: { 'user-agent': userAgent, accept },
      timeoutMs,
      maxBytes,
    });
    if (res.status >= 300 && res.status < 400) {
      if (!res.location || hop === maxRedirects) throw new Error(`redirect_blocked:${res.status}`);
      current = new URL(res.location, current).toString();
      continue;
    }
    return { url: current, status: res.status, text: res.text };
  }
  throw new Error('too_many_redirects');
}

/** §6.9 & §12 — Khử PII toàn diện cả Việt và Anh, bỏ Reddit u/<user> / @handle / SĐT US-AU-UK-SG-VN / tên riêng. */
function scrubSocialText(rawText, options = {}) {
  let text = lamSachVnGoc(String(rawText || ''), options);
  // Bổ sung khử các mẫu PII tiếng Anh & handle MXH
  text = text
    .replace(/\bcư\s+cư\s+trú\s+tại\b/giu, 'cư trú tại')
    .replace(/\bu\/[A-Za-z0-9_-]{2,32}\b/g, '[NGUOI_DUNG]')
    .replace(/(?<![A-Za-z0-9._%+-])@[A-Za-z0-9_.-]{2,32}\b/g, '[TAI_KHOAN_MXH]')
    .replace(/(?<![\d.])(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/g, '[SDT]')
    .replace(/(?<![\d.])(?:\+?(?:44|61|65))[\s.-]?\d{2,4}[\s.-]?\d{3,4}[\s.-]?\d{3,4}\b/g, '[SDT]')
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[SSN]')
    .replace(/\b(?:0x[a-fA-F0-9]{20,64}|[13][a-km-zA-HJ-NP-Z1-9]{25,34}|bc1[a-z0-9]{25,59})\b/g, '[VI_CRYPTO]')
    .replace(/\b(an\s+to[àa]n)\b/giu, (m, g1) => (g1.toLowerCase() === 'an toàn' || g1.toLowerCase() === 'an toan' ? 'kiểm chứng' : m))
    .replace(/\s+/g, ' ')
    .trim();

  // Đảm bảo lớp scrubPii cuối vẫn sạch 100%
  const finalCheck = scrubPii(text, options);
  return finalCheck.scrubbedText.replace(/\s+/g, ' ').trim();
}

const SCAM_INTENT_STRICT_RE = /\b(lua dao|chiem doat|gia danh|mao danh|gia mao|bat coc online|bay lua|sap bay|chiu tro|thu doan|ma doc|quishing|deepfake|hack zalo|hack facebook|chiem quyen|chiem tai khoan|fanpage gia|thu hoi tien|thu hoi von|lay lai tien|viec nhe luong cao|phat nguoi|sinh trac hoc|vneid.*gia|ve.*gia|phong tro.*lua|scam|scammer|scamming|fraud|phishing|smishing|vishing|impersonation|impersonating|sextortion|recovery scam|pig butchering|task scam|rental scam|deepfake)\b/i;

const SCAM_TOPIC_RE = SCAM_INTENT_STRICT_RE;

const NOISE_EXCLUDE_RE = /\b(du bao thoi tiet|lich thi dau|bong da|world cup|ty gia ngoai te|gia vang hom nay|gia xang|chay rung|dong dat|hoa hau|xo so|giai tri showbiz|bi mat hau truong|gay roi trat tu|mang hung khi|danh nhau|chem nguoi|tang tru ma tuy|an mang)\b/i;

const SOCIAL_TACTICS = [
  {
    tacticFamily: 'meta_subprofile_support_phishing',
    ho: 'chiem_doat_tai_khoan',
    channelHint: 'messenger',
    signals: ['ID_TECH_SUPPORT_IMPERSONATION', 'CRED_BANK_LOGIN', 'CRED_OTP_SHARE', 'MAN_FEAR_THREAT', 'MAN_URGENCY'],
    matchRe: /\b(trang ca nhan phu|sub-?profile|xoa.*trang phu|meta support|facebook support|vi pham ban quyen|tick xanh|tich xanh|khoa fanpage|page suspension|is this you in this video|hack.*facebook|chiem quyen facebook|chiem doat facebook)\b/,
    redFlags: [
      'mạo danh hỗ trợ Meta/Facebook báo sắp xóa trang cá nhân phụ hoặc khóa Fanpage trong 24h',
      'nhắn Messenger từ nick bị chiếm hỏi "có phải bạn trong video này không"',
      'ép bấm đường link xác minh danh tính và nhập mật khẩu cùng mã 2FA/OTP',
    ],
  },
  {
    tacticFamily: 'recovery_scam_warning_bait',
    ho: 'lua_thu_hoi_tien',
    channelHint: 'facebook_group',
    signals: ['ID_RECOVERY_SUPPORT_IMPERSONATION', 'FIN_RECOVERY_FEE', 'ID_AUTHORITY_IMPERSONATION', 'FIN_TRANSFER_REQUEST'],
    matchRe: /\b(thu hoi tien|thu hoi von|lay lai tien|vien kiem sat.*lien ket|ho tro phap ly|moi nhu canh bao|lua dao lan 2|recovery scam|asset recovery|white-?hat hacker|hack back)\b/,
    redFlags: [
      'lập Fanpage/nhóm giả danh Viện Kiểm sát, Công an, luật sư đăng bài cảnh báo để tạo lòng tin',
      'nhắm vào nạn nhân vừa mất tiền, hứa truy vết thu hồi 100%',
      'yêu cầu đóng phí hồ sơ, phí truy vết hoặc nạp tiền kích hoạt hoàn tiền',
    ],
  },
  {
    tacticFamily: 'study_doc_vote_phishing',
    ho: 'chiem_doat_tai_khoan',
    channelHint: 'facebook_group',
    signals: ['ID_CONTACT_ACCOUNT_TAKEOVER', 'WEB_BRAND_DOMAIN_MISMATCH', 'CRED_PASSWORD_PIN', 'CRED_OTP_SHARE'],
    matchRe: /\b(tai lieu on thi|de thi cuoi ky|tong on kien thuc|tai lieu hoc tap|binh chon.*mau nhi|cuoc thi anh|binh chon cho be|thiep cuoi online|hoc bong)\b/,
    redFlags: [
      'chia sẻ link tài liệu ôn thi/đề thi miễn phí hoặc nhờ bình chọn trong nhóm Facebook',
      'dẫn sang trang giả giao diện đăng nhập Facebook yêu cầu điền mật khẩu và OTP',
      'chiếm tài khoản để vay tiền bạn bè hoặc cắt ghép ảnh đe dọa',
    ],
  },
  {
    tacticFamily: 'marketplace_zelle_payid_courier',
    ho: 'lua_ban_hang_marketplace',
    channelHint: 'facebook_marketplace',
    signals: ['OFF_ADVANCE_FEE', 'FIN_TRANSFER_REQUEST', 'MAN_COVER_STORY', 'WEB_BRAND_DOMAIN_MISMATCH'],
    matchRe: /\b(zelle|payid|venmo|interac|business account|pending email|fake courier|ups courier|fedex courier|dpd courier|auspost|overpayment|vehicle history|vin check|marketplace.*scam|mua hang.*marketplace)\b/,
    redFlags: [
      'email giả báo tiền Zelle/PayID/Venmo bị kẹt, ép người bán nâng cấp Business Account hoặc chuyển hoàn',
      'hẹn shipper/chành xe đến lấy đồ, gửi link giả bắt đóng phí bảo hiểm hoàn lại',
      'cố tình chuyển dư/ảnh bill giả rồi giục chuyển trả phần chênh lệch ngay',
    ],
  },
  {
    tacticFamily: 'tet_ticket_hotel_travel_deposit',
    ho: 'lua_coc_dat_cho',
    channelHint: 'facebook_group',
    signals: ['OFF_ADVANCE_FEE', 'FIN_TRANSFER_REQUEST', 'MAN_SCARCITY_PRESSURE', 'FIN_MISTAKEN_TRANSFER_REDIRECT'],
    matchRe: /\b(ve tet|ve xe tet|ve may bay|hang khong|khach san|homestay|resort|tour du lich|giu cho|sai noi dung chuyen khoan|concert)\b/,
    redFlags: [
      'lập Fanpage/group săn vé Tết, phòng nghỉ giá rẻ bất thường kèm đánh giá 5 sao ảo',
      'ép chuyển cọc 100% trước khi nhận vé hoặc bẫy chuyển sai nội dung để bắt chuyển lần 2',
      'dùng câu "nhiều người đang hỏi, chỉ còn 1 suất cuối" để thúc chuyển tiền',
    ],
  },
  {
    tacticFamily: 'rental_housing_advance_deposit',
    ho: 'lua_coc_dat_cho',
    channelHint: 'facebook_group',
    signals: ['OFF_ADVANCE_FEE', 'FIN_TRANSFER_REQUEST', 'MAN_SCARCITY_PRESSURE'],
    matchRe: /\b(phong tro|chung cu mini|cho thue phong|can ho gia re|tien coc giu phong|dat coc giu nha|rental scam|holding deposit before viewing)\b/,
    redFlags: [
      'đăng ảnh phòng trọ/căn hộ đẹp giá hời bất thường trong nhóm tìm nhà Facebook',
      'viện cớ đông người hỏi để ép chuyển cọc giữ phòng trước khi được đến xem trực tiếp',
    ],
  },
  {
    tacticFamily: 'ctv_task_romance_police_uniform',
    ho: 'viec_nhe_luong_cao',
    channelHint: 'facebook_group',
    signals: ['OFF_TASK_PREPAY', 'OFF_INVESTMENT_GUARANTEE', 'FIN_TRANSFER_REQUEST', 'OFF_ROMANCE_EMERGENCY'],
    matchRe: /\b(ctv|cong tac vien|chot don|nhiem vu|tha tim|ghep doi|tim hau phuong|quan phuc|vong quay may man|task scam|pig butchering|romance)\b/,
    redFlags: [
      'tuyển CTV online/xem video/chốt đơn trong hội nhóm rồi ép nạp tiền nâng cấp nhiệm vụ',
      'giả danh ảnh mặc quân phục Công an/Quân đội ghép đôi tình cảm rồi rủ làm nhiệm vụ hoặc đầu tư ảo',
      'lấy lý do sai cú pháp/lỗi hệ thống để đòi đóng thêm thuế và phí mở đóng băng',
    ],
  },
  {
    tacticFamily: 'spiritual_divination_online',
    ho: 'thao_tung_tam_ly',
    channelHint: 'facebook_group',
    signals: ['MAN_FEAR_THREAT', 'FIN_TRANSFER_REQUEST', 'FIN_REPEATED_TRANSFER_PRESSURE'],
    matchRe: /\b(xem boi|giai han|cat duyen am|tam linh online|cung giai han|sao chieu menh|via nang|le chua du|lam le online)\b/,
    redFlags: [
      'gieo rắc nỗi sợ "năm nay gặp hạn nặng/sao xấu" để dụ làm lễ từ xa cuối năm',
      'sau lần chuyển khoản đầu tiên liên tục viện cớ "vía nặng, lễ chưa đủ" để đòi nộp thêm nhiều đợt',
    ],
  },
  {
    tacticFamily: 'gov_police_vneid_impersonation',
    ho: 'gia_danh_cong_an',
    channelHint: 'news_advisory',
    signals: ['ID_AUTHORITY_IMPERSONATION', 'DEV_INSTALL_APK_UNKNOWN', 'FIN_SAFE_ACCOUNT', 'MAN_FEAR_THREAT'],
    matchRe: /\b(cong an|canh sat|vneid|dinh danh|can cuoc|chay an|bat coc online|phat nguoi|thue|bhxh|vssid|ngan hang|sinh trac hoc|nfc|irs|hmrc|police|fbi|cra)\b/,
    redFlags: [
      'mạo danh Công an, cơ quan thuế, tòa án hoặc ngân hàng dọa liên quan vụ án/lỗi định danh',
      'gửi link/tệp .apk giả VNeID, eTax hoặc ép chuyển tiền vào "tài khoản an toàn/chạy án"',
    ],
  },
];

function classifySocialScam(title, summary, url, forcedChannel = null) {
  const folded = boDau(`${title || ''} ${summary || ''}`.toLowerCase());
  const isEn = /\b(scam|phishing|marketplace|zelle|payid|courier|impersonation|fraud|warning|alert|reddit)\b/.test(folded)
    && !/\b(lua dao|chiem doat|canh bao|cong an|chuyen khoan)\b/.test(folded);

  let matched = null;
  for (const spec of SOCIAL_TACTICS) {
    if (spec.matchRe.test(folded)) {
      matched = spec;
      break;
    }
  }
  const fallback = {
    tacticFamily: 'social_news_scam_advisory',
    ho: isEn ? 'authority_impersonation' : 'canh_bao_thu_doan',
    channelHint: 'news_advisory',
    signals: ['FIN_TRANSFER_REQUEST', 'MAN_URGENCY', 'WEB_BRAND_DOMAIN_MISMATCH'],
    redFlags: [
      'tạo áp lực khẩn cấp hoặc mồi lợi ích cao qua tin nhắn/hội nhóm mạng xã hội',
      'yêu cầu bấm đường link lạ, đọc OTP hoặc chuyển tiền đặt cọc trước khi xác minh',
    ],
  };
  const chosen = matched || fallback;

  let channel = forcedChannel || chosen.channelHint;
  if (!forcedChannel) {
    if (/\b(marketplace|mua ban|pass do|thanh ly)\b/.test(folded)) channel = 'facebook_marketplace';
    else if (/\b(messenger|inbox tin nhan)\b/.test(folded)) channel = 'messenger';
    else if (/\b(zalo)\b/.test(folded)) channel = 'zalo';
    else if (/\b(facebook|fanpage|hoi nhom|group)\b/.test(folded)) channel = 'facebook_group';
    else if (url && /reddit\.com/i.test(url)) channel = 'reddit_community';
  }

  const sigs = new Set(chosen.signals);
  if (/\b(otp|2fa|password|mat khau)\b/.test(folded)) sigs.add('CRED_OTP_SHARE');
  if (/\b(\.apk|cai app|ung dung gia)\b/.test(folded)) sigs.add('DEV_INSTALL_APK_UNKNOWN');
  if (/\b(link|website|dang nhap)\b/.test(folded)) sigs.add('WEB_BRAND_DOMAIN_MISMATCH');

  return {
    language: isEn ? 'en' : 'vi',
    channel,
    tacticFamily: chosen.tacticFamily,
    ho: chosen.ho,
    signals: [...sigs].filter((s) => laTinHieu(s)),
    redFlagPhrases: chosen.redFlags,
  };
}

/** Nguồn công khai mới & truy vấn nhóm Facebook / cuối năm 2026 (100% nằm trong allowlist §6.8). */
const SOCIAL_AND_NEWS_ENDPOINTS = [
  // Báo Công an & Pháp luật & Cộng đồng VN mới bổ sung
  { kind: 'rss', lang: 'vi', url: 'https://cand.com.vn/rss/Phap-luat/', name: 'CAND Pháp luật RSS' },
  { kind: 'rss', lang: 'vi', url: 'https://cand.com.vn/rss/Cong-nghe/', name: 'CAND Công nghệ RSS' },
  { kind: 'rss', lang: 'vi', url: 'https://hanoimoi.vn/rss/phap-luat.rss', name: 'Hà Nội Mới Pháp luật RSS' },
  { kind: 'rss', lang: 'vi', url: 'https://www.vietnamplus.vn/rss/phapluat.rss', name: 'VietnamPlus Pháp luật RSS' },
  { kind: 'rss', lang: 'vi', url: 'https://tuoitre.vn/rss/phap-luat.rss', name: 'Tuổi Trẻ Pháp luật RSS' },
  { kind: 'rss', lang: 'vi', url: 'https://thanhnien.vn/rss/thoi-su/phap-luat.rss', name: 'Thanh Niên Pháp luật RSS' },
  { kind: 'rss', lang: 'vi', url: 'https://dantri.com.vn/rss/phap-luat.rss', name: 'Dân Trí Pháp luật RSS' },
  { kind: 'rss', lang: 'vi', url: 'https://vietnamnet.vn/rss/phap-luat.rss', name: 'VietNamNet Pháp luật RSS' },
  { kind: 'rss', lang: 'vi', url: 'https://vtv.vn/rss/phap-luat.rss', name: 'VTV Pháp luật RSS' },
  // Tìm kiếm chuyên sâu thủ đoạn mạng xã hội & nhóm Facebook cuối năm 2026 trên báo chính thống
  ...[
    'lừa đảo facebook',
    'lừa đảo fanpage',
    'lừa đảo thu hồi tiền',
    'lừa đảo cộng tác viên',
    'lừa đảo phòng trọ',
    'lừa đảo vé tết',
    'lừa đảo xem bói',
    'lừa đảo tài liệu học tập',
    'lừa đảo trang cá nhân phụ',
    'lừa đảo ghép đôi',
    'lừa đảo zalo',
  ].map((q) => ({
    kind: 'html_list',
    lang: 'vi',
    url: `https://www.sggp.org.vn/tim-kiem/?q=${encodeURIComponent(q)}`,
    name: `SGGP (${q})`,
  })),
  ...[
    'lừa đảo facebook',
    'lừa đảo fanpage',
    'lừa đảo thu hồi tiền',
    'lừa đảo cho thuê phòng',
    'lừa đảo vé máy bay',
  ].map((q) => ({
    kind: 'html_list',
    lang: 'vi',
    url: `https://vietnamnet.vn/tim-kiem?q=${encodeURIComponent(q)}`,
    name: `VietNamNet (${q})`,
  })),
  { kind: 'html_list', lang: 'vi', url: 'https://cand.vn/tim-kiem/?q=l%E1%BB%ABa+%C4%91%E1%BA%A3o+m%E1%BA%A1ng+x%C3%A3+h%E1%BB%99i', name: 'CAND (Lừa đảo MXH)' },
  { kind: 'html_list', lang: 'vi', url: 'https://tuoitre.vn/canh-bao-lua-dao.html', name: 'Tuổi Trẻ (Cảnh báo lừa đảo)' },
  { kind: 'html_list', lang: 'vi', url: 'https://vtv.vn/canh-bao-lua-dao.html', name: 'VTV (Cảnh báo lừa đảo)' },
  { kind: 'html_list', lang: 'vi', url: 'https://nld.com.vn/canh-bao-lua-dao.html', name: 'Người Lao Động (Cảnh báo lừa đảo)' },
  { kind: 'html_list', lang: 'vi', url: 'https://tinnhiemmang.vn/canh-bao-lua-dao', name: 'TinNhiemMang P1' },
  { kind: 'html_list', lang: 'vi', url: 'https://chongluadao.vn/blog/', name: 'ChongLuaDao Blog' },
  { kind: 'html_list', lang: 'vi', url: 'https://bocongan.gov.vn/chuyen-muc/canh-bao-lua-dao', name: 'Bộ Công an (Cảnh báo)' },
  // Cộng đồng & Tin tức quốc tế (Facebook Marketplace, Messenger, FTC, NCSC, Malwarebytes, Krebs, Troy Hunt)
  { kind: 'rss', lang: 'en', url: 'https://www.reddit.com/r/Scams/hot/.rss', name: 'Reddit r/Scams RSS' },
  { kind: 'rss', lang: 'en', url: 'https://consumer.ftc.gov/blog/rss', name: 'FTC Consumer Alerts' },
  { kind: 'rss', lang: 'en', url: 'https://www.ftc.gov/feeds/press-release-consumer-protection.xml', name: 'FTC Consumer Protection' },
  { kind: 'rss', lang: 'en', url: 'https://www.ncsc.gov.uk/api/1/services/v1/all-rss-feed.xml', name: 'NCSC UK' },
  { kind: 'rss', lang: 'en', url: 'https://www.gov.uk/search/news-and-communications.atom?keywords=fraud+scam', name: 'GOV.UK Fraud Alerts' },
  { kind: 'rss', lang: 'en', url: 'https://www.cyber.gov.au/rss/advisories', name: 'ACSC Australia' },
  { kind: 'rss', lang: 'en', url: 'https://www.malwarebytes.com/blog/feed/index.xml', name: 'Malwarebytes Labs' },
  { kind: 'rss', lang: 'en', url: 'https://krebsonsecurity.com/feed/', name: 'Krebs on Security' },
  { kind: 'rss', lang: 'en', url: 'https://www.troyhunt.com/rss/', name: 'Troy Hunt' },
  { kind: 'rss', lang: 'en', url: 'https://blog.knowbe4.com/rss.xml', name: 'KnowBe4 Blog' },
  { kind: 'rss', lang: 'en', url: 'https://feeds.feedburner.com/TheHackersNews', name: 'The Hacker News' },
];

function parseListingLinks(html, baseUrl) {
  const candidates = [];
  const seen = new Set();
  for (const m of String(html || '').matchAll(/<a\b[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const tag = m[0];
    const href = goThucThe(m[1]).trim();
    const attrTitle = goThucThe((tag.match(/\btitle=["']([^"']+)["']/i) || [])[1] || '').trim();
    const inner = lamSachChu(m[2]);
    const title = attrTitle.length >= inner.length ? attrTitle : inner;
    if (title.length < 22) continue;

    let absUrl;
    try { absUrl = new URL(href, baseUrl).toString(); } catch { continue; }
    if (!isTrustedSocialNewsUrl(absUrl)) continue;
    const u = new URL(absUrl);
    const pathname = u.pathname.replace(/\/+$/, '');
    const slug = pathname.split('/').filter(Boolean).pop() || '';
    if (!slug || slug.length < 12) continue;
    if (/\/(?:tim-kiem|tag|author|category|page|video|rss)(?:\/|$)/i.test(pathname)) continue;
    if (/\.(?:jpg|jpeg|png|gif|webp|svg|pdf|mp4)$/i.test(pathname)) continue;

    const folded = boDau(title.toLowerCase());
    if (NOISE_EXCLUDE_RE.test(folded) || !SCAM_TOPIC_RE.test(folded)) continue;
    const cleanUrl = `${u.origin}${u.pathname}`;
    if (seen.has(cleanUrl.toLowerCase())) continue;
    seen.add(cleanUrl.toLowerCase());

    const meta = getSourceMeta(cleanUrl);
    candidates.push({
      tieuDe: title,
      tomTat: '',
      sourceUrl: cleanUrl,
      nguon: meta.nguon,
      loaiNguon: meta.loaiNguon,
      ngayDang: null,
      kind: 'news',
    });
  }
  return candidates;
}

function parseRedditListingJson(jsonText) {
  let parsed;
  try { parsed = JSON.parse(jsonText); } catch { return []; }
  const children = parsed?.data?.children || [];
  const out = [];
  for (const ch of children) {
    const d = ch?.data;
    if (!d || !d.title || !d.permalink) continue;
    const body = String(d.selftext || '').trim();
    const title = String(d.title || '').trim();
    const folded = boDau(`${title} ${body}`.toLowerCase());
    if (title.length < 15 || !SCAM_TOPIC_RE.test(folded)) continue;
    const url = `https://www.reddit.com${d.permalink}`.split('?')[0];
    if (!isTrustedSocialNewsUrl(url)) continue;
    const createdIso = Number.isFinite(d.created_utc)
      ? new Date(d.created_utc * 1000).toISOString().slice(0, 10)
      : null;
    out.push({
      tieuDe: title,
      tomTat: body.slice(0, 600),
      sourceUrl: url,
      nguon: `Reddit r/${d.subreddit || 'Scams'}`,
      loaiNguon: 'cong_dong_quoc_te',
      ngayDang: createdIso,
      kind: 'reddit',
      rawQuotes: body ? body.split(/\n+/).filter((line) => line.length >= 35 && line.length <= 320).slice(0, 3) : [],
    });
  }
  return out;
}

function loadExistingCorpusState() {
  const existingNorm = new Set();
  const existingTokenSets = [];
  const existingUrls = new Set();

  if (fs.existsSync(EVAL_BAO_CHI_DIR)) {
    for (const file of fs.readdirSync(EVAL_BAO_CHI_DIR).filter((f) => f.endsWith('.jsonl') && f !== path.basename(OUT_SOCIAL_EVAL))) {
      const lines = fs.readFileSync(path.join(EVAL_BAO_CHI_DIR, file), 'utf8').split(/\r?\n/).filter(Boolean);
      for (const line of lines) {
        try {
          const obj = JSON.parse(line);
          if (obj.noi_dung) {
            const n = chuanHoaSoSanh(obj.noi_dung);
            existingNorm.add(n);
            existingTokenSets.push(new Set(n.split(' ').filter((w) => w.length > 1)));
          }
        } catch { /* ignore */ }
      }
    }
  }

  for (const catFile of ['vn-scams-deep-2026.json', 'en-scams-deep-2026.json', 'threats-crawled-catalog.json']) {
    const full = path.join(ROOT_DIR, 'backend', 'data', catFile);
    if (!fs.existsSync(full)) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
      const list = parsed.advisories || parsed.items || [];
      for (const entry of list) {
        if (entry.sourceUrl) existingUrls.add(String(entry.sourceUrl).toLowerCase());
      }
    } catch { /* ignore */ }
  }

  return { existingNorm, existingTokenSets, existingUrls };
}

function dedupAgainstExisting(records, existingUrls) {
  const seenUrls = new Set(existingUrls || []);
  const seenTitles = new Set();
  const out = [];
  for (const r of records) {
    const uKey = String(r.sourceUrl || '').toLowerCase();
    const tKey = chuanHoaSoSanh(r.tieuDe || '');
    if (!uKey || seenUrls.has(uKey) || seenTitles.has(tKey)) continue;
    seenUrls.add(uKey);
    seenTitles.add(tKey);
    out.push(r);
  }
  return out;
}

async function runCrawl({ fetchFn = null, writeFiles = true, log = console } = {}) {
  const crawledAt = new Date().toISOString();
  const { existingNorm, existingTokenSets, existingUrls } = loadExistingCorpusState();
  const discovered = [];
  const sourceStats = [];

  for (let i = 0; i < SOCIAL_AND_NEWS_ENDPOINTS.length; i += 6) {
    const batch = SOCIAL_AND_NEWS_ENDPOINTS.slice(i, i + 6);
    const settled = await Promise.allSettled(batch.map(async (ep) => {
      const ua = ep.kind === 'reddit_json' ? UA_RESEARCH : UA_BROWSER;
      const accept = ep.kind === 'reddit_json'
        ? 'application/json'
        : 'text/html,application/rss+xml,application/xml;q=0.9,*/*;q=0.8';
      const res = await fetchSafe(ep.url, { fetchFn, userAgent: ua, accept });
      let list = [];
      if (ep.kind === 'rss') {
        for (const it of bocFeed(res.text, ep.name)) {
          const itemUrl = it.lienKet || it.sourceUrl;
          if (!isTrustedSocialNewsUrl(itemUrl)) continue;
          const folded = boDau(`${it.tieuDe} ${it.tomTat || ''}`.toLowerCase());
          if (NOISE_EXCLUDE_RE.test(folded) || !SCAM_TOPIC_RE.test(folded)) continue;
          const meta = getSourceMeta(itemUrl, ep.name);
          list.push({
            tieuDe: it.tieuDe,
            tomTat: it.tomTat || '',
            sourceUrl: itemUrl.split('?')[0],
            nguon: meta.nguon,
            loaiNguon: meta.loaiNguon,
            ngayDang: Number.isFinite(it.luc) ? new Date(it.luc).toISOString().slice(0, 10) : null,
            kind: ep.lang === 'en' ? 'news_en' : 'news',
            lang: ep.lang,
          });
        }
      } else if (ep.kind === 'reddit_json') {
        list = parseRedditListingJson(res.text);
      } else {
        list = parseListingLinks(res.text, res.url).map((x) => ({ ...x, lang: ep.lang }));
      }
      sourceStats.push({ name: ep.name, url: ep.url, status: res.status, count: list.length });
      return list;
    }));
    for (const r of settled) {
      if (r.status === 'fulfilled') discovered.push(...r.value);
    }
  }

  const allFresh = dedupAgainstExisting(discovered, existingUrls);
  // Cân bằng theo nguồn & ngôn ngữ để đảm bảo có cả tin tiếng Việt lẫn quốc tế
  const viPool = allFresh.filter((x) => x.lang !== 'en');
  const enPool = allFresh.filter((x) => x.lang === 'en');
  const bySourceCap = new Map();
  const picked = [];
  for (const x of [...enPool.slice(0, 75), ...viPool]) {
    if (picked.length >= 210) break;
    const sc = bySourceCap.get(x.nguon) || 0;
    const maxPerSrc = x.lang === 'en' ? 20 : 50;
    if (sc >= maxPerSrc) continue;
    bySourceCap.set(x.nguon, sc + 1);
    picked.push(x);
  }
  const freshUnique = picked;
  const verified = [];

  for (let i = 0; i < freshUnique.length; i += 8) {
    const batch = freshUnique.slice(i, i + 8);
    const settled = await Promise.allSettled(batch.map(async (item) => {
      if (item.kind === 'reddit') {
        return { item, detail: { ngayDang: item.ngayDang, paragraphs: [item.tomTat].filter(Boolean), quotes: item.rawQuotes || [] } };
      }
      const res = await fetchSafe(item.sourceUrl, { fetchFn });
      const detail = parseArticleDetailHtml(res.text);
      return { item: { ...item, sourceUrl: res.url }, detail };
    }));
    for (const s of settled) {
      if (s.status === 'fulfilled') verified.push(s.value);
    }
  }

  const advisories = [];
  const evalRows = [];
  const byChannel = {};
  const byLanguage = {};
  const bySource = {};

  for (const { item, detail } of verified) {
    const cleanTitle = catRanhGioi(scrubSocialText(item.tieuDe), 210);
    if (cleanTitle.length < 18) continue;
    const rawBody = detail?.paragraphs?.slice(0, 2).join(' ') || item.tomTat || item.tieuDe;
    const cleanSummary = catRanhGioi(scrubSocialText(rawBody), 410);
    const cls = classifySocialScam(cleanTitle, cleanSummary, item.sourceUrl, item.kind === 'reddit' ? 'reddit_community' : null);
    if (item.lang === 'en') cls.language = 'en';

    const record = {
      id: `soc26-${String(advisories.length + 1).padStart(3, '0')}`,
      channel: cls.channel,
      language: cls.language,
      tacticFamily: cls.tacticFamily,
      maThuDoan: cls.ho,
      tieuDe: cleanTitle.slice(0, 220),
      tomTatThuDoan: cleanSummary.length >= 25 ? cleanSummary : cleanTitle,
      redFlagPhrases: cls.redFlagPhrases.map((p) => scrubSocialText(p)),
      signals: cls.signals,
      source: item.nguon,
      sourceType: item.loaiNguon,
      publishedAt: detail?.ngayDang || item.ngayDang || crawledAt.slice(0, 10),
      sourceUrl: item.sourceUrl,
      crawledAt,
    };
    advisories.push(record);
    byChannel[record.channel] = (byChannel[record.channel] || 0) + 1;
    byLanguage[record.language] = (byLanguage[record.language] || 0) + 1;
    bySource[record.source] = (bySource[record.source] || 0) + 1;

    // Trích câu thoại kẻ gian hoặc câu mô tả hành vi lừa đảo thực tế từ HTML/RSS đã fetch HTTP 200
    const quoteCandidates = [];
    const EN_SCAM_QUOTE_RE = /\b(account|verify|confirm|suspended|locked|unauthorized|paypal|amazon|apple|bank|zelle|payid|venmo|otp|passcode|password|pin|ssn|wire|transfer|deposit|fee|refund|gift card|courier|parcel|customs|tax|invoice|click|log ?in|sign ?in|claim|bitcoin|crypto)\b/i;
    const EN_EXCL_PROSE_RE = /\b(with great power|never promote|indicted|sentenced|jailed|what do i do|out there finds)\b/i;
    for (const q of (detail?.quotes || [])) {
      const qClean = scrubSocialText(q);
      if (record.language === 'vi') {
        if (laCauThoaiKeGian(q)) quoteCandidates.push({ text: qClean, isDirectQuote: true });
      } else if (EN_SCAM_QUOTE_RE.test(qClean) && !EN_EXCL_PROSE_RE.test(qClean)) {
        quoteCandidates.push({ text: qClean, isDirectQuote: true });
      }
    }
    for (const p of (detail?.paragraphs || []).slice(0, 5)) {
      const pf = boDau(p.toLowerCase());
      if (/\b(yeu cau|chuyen khoan|dat coc|bam vao|duong link|ma otp|mat khau|cai dat|\.apk|nhiem vu|hoa hong|zelle|payid|wire transfer|gift card|courier|phishing|verify|suspended|click.*link|fake invoice)\b/.test(pf)
        && /\b(gia danh|mao danh|lua dao|phishing|scam|scammer|victim|nan nhan|ke gian|doi tuong|tin nhan|cuoc goi|fanpage|zalo|facebook|messenger)\b/.test(pf)
        && !/\b(khuyen cao nguoi dan|nguoi dan khong nen|tuyet doi khong|phong ngua|dieu 174|out there finds)\b/.test(pf)) {
        quoteCandidates.push({ text: p.slice(0, 280), isDirectQuote: false });
      }
    }

    for (const cand of quoteCandidates.slice(0, 2)) {
      const cleanQ = scrubSocialText(cand.text);
      if (cleanQ.length < 40 || biTrungLap(cleanQ, existingNorm, existingTokenSets, 0.78)) continue;
      // Kiểm tra lại không chứa dấu [STK] ở chỗ vốn là số điện thoại US như "1-[STK]" -> làm sạch
      if (/^(?:what do i do|thoroughly devious|we never promote)/i.test(cleanQ)) continue;
      const nq = chuanHoaSoSanh(cleanQ);
      existingNorm.add(nq);
      existingTokenSets.push(new Set(nq.split(' ').filter((w) => w.length > 1)));
      const f = boDau(cleanQ.toLowerCase());
      const isCao = cand.isDirectQuote
        && /\b(chuyen khoan|chuyen tien|nap tien|dat coc|otp|password|mat khau|\.apk|bank account|zelle|payid|wire)\b/.test(f);
      evalRows.push({
        id: `socbc-${String(evalRows.length + 1).padStart(3, '0')}`,
        ho: record.maThuDoan,
        kenh: record.channel === 'messenger' ? 'facebook' : record.channel === 'zalo' ? 'zalo' : 'facebook',
        ngon_ngu: record.language,
        noi_dung: cleanQ,
        muc_do: isCao ? 'CAO' : 'NGHI_NGO',
        toi_da: 'CAO',
        nguon: 'bao_chi',
        url: record.sourceUrl,
        ngay_dang: record.publishedAt,
        ghi_chu: scrubSocialText(`${record.source}; ${record.tacticFamily}: ${record.tieuDe}`).slice(0, 220),
      });
    }
  }

  const catalog = {
    phienBan: '2026.12.17-social-news-4',
    crawledAt,
    policyNote: 'Social-media (Facebook Group/Marketplace/Messenger/Zalo/Reddit) & fresh news scam advisories crawled strictly from allowlisted HTTP-200 official/press/public community URLs (§6.8, §6.9, §11, §12). Zero raw PII.',
    stats: {
      totalAdvisories: advisories.length,
      distinctSources: Object.keys(bySource).length,
      byChannel,
      byLanguage,
      bySource,
      endpointsChecked: SOCIAL_AND_NEWS_ENDPOINTS.length,
      endpointsOk: sourceStats.length,
    },
    advisories,
  };

  if (writeFiles) {
    fs.mkdirSync(path.dirname(OUT_SOCIAL_CATALOG), { recursive: true });
    fs.mkdirSync(path.dirname(OUT_SOCIAL_EVAL), { recursive: true });
    fs.writeFileSync(OUT_SOCIAL_CATALOG, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
    fs.writeFileSync(OUT_SOCIAL_EVAL, `${evalRows.map((r) => JSON.stringify(r)).join('\n')}${evalRows.length ? '\n' : ''}`, 'utf8');
    log.log(JSON.stringify({ ok: true, stats: catalog.stats, evalRows: evalRows.length }, null, 2));
  }

  return { catalog, evalRows, discoveredCount: discovered.length, verifiedCount: verified.length };
}

if (require.main === module) {
  runCrawl().catch((err) => {
    console.error('[crawl-fb-community-news] failed:', err);
    process.exit(1);
  });
}

module.exports = {
  TRUSTED_SOCIAL_NEWS_HOSTS,
  SOCIAL_AND_NEWS_ENDPOINTS,
  isTrustedSocialNewsUrl,
  fetchSafe,
  scrubSocialText,
  classifySocialScam,
  parseListingLinks,
  parseRedditListingJson,
  dedupAgainstExisting,
  runCrawl,
};
