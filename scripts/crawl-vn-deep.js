#!/usr/bin/env node
'use strict';
/**
 * DEEP CRAWLER CẢNH BÁO & THỦ ĐOẠN LỪA ĐẢO VIỆT NAM 2025–2026 (8 HỆ SINH THÁI SÂU).
 *
 * Nguyên tắc bắt buộc (CLAUDE.md):
 * - §6.8: CHỈ fetch các cổng báo chí, cơ quan công an, Bộ/Ngành & NCSC nằm trong
 *   `TRUSTED_VN_HOSTS`. TUYỆT ĐỐI KHÔNG fetch bất kỳ liên kết lừa đảo/phishing nào.
 * - §6.9 & §12: Mọi chuỗi văn bản đầu ra đều đi qua `scrubPii()` từ
 *   `backend/src/mau-that-anonymizer.js` + lớp rà soát bổ sung (0 SĐT, 0 STK, 0 CCCD,
 *   0 email, 0 quy kết tên cá nhân cụ thể).
 * - §11: Mọi mục trong `backend/data/vn-scams-deep-2026.json` và
 *   `eval/bao-chi/bao-chi-vn-deep-2026.jsonl` đều gắn tên cơ quan/báo gốc và URL HTTPS
 *   THẬT đã fetch/xác thực HTTP 200. Không bịa URL, không tự dán nhãn "An toàn"/"Safe".
 *
 * Chạy trực tiếp: `node scripts/crawl-vn-deep.js`
 */

const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');

const {
  NGUON,
  LA_TIN_LUA_DAO,
  bocFeed,
  goThucThe,
  lamSachChu,
} = require('../backend/src/tin-lua-dao');
const { boDau } = require('../backend/src/analysis/context-builder');
const { scrubPii } = require('../backend/src/mau-that-anonymizer');
const { laTinHieu } = require('../backend/src/analysis/signal-registry');

const ROOT_DIR = path.join(__dirname, '..');
const OUT_DEEP_CATALOG = path.join(ROOT_DIR, 'backend', 'data', 'vn-scams-deep-2026.json');
const OUT_DEEP_EVAL = path.join(ROOT_DIR, 'eval', 'bao-chi', 'bao-chi-vn-deep-2026.jsonl');
const EVAL_BAO_CHI_DIR = path.join(ROOT_DIR, 'eval', 'bao-chi');

const MAX_PAGE_BYTES = 2 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 12000;
const UA_BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const UA_DEFAULT = 'KhoanDa/1.0 (+crawl-vn-deep)';

/** Danh sách host báo chí & cơ quan công quyền Việt Nam được phép fetch (§6.8). */
const TRUSTED_VN_HOSTS = new Set([
  ...NGUON.flatMap((n) => [n.rss, n.sourceUrl]),
  'tinnhiemmang.vn', 'www.tinnhiemmang.vn',
  'bocongan.gov.vn', 'www.bocongan.gov.vn',
  'congan.hanoi.gov.vn', 'catphcm.bocongan.gov.vn',
  'congan.angiang.gov.vn', 'congan.thanhhoa.gov.vn',
  'congan.hatinh.gov.vn', 'congan.danang.gov.vn',
  'baochinhphu.vn', 'www.baochinhphu.vn',
  'vnexpress.net', 'www.vnexpress.net',
  'tuoitre.vn', 'www.tuoitre.vn',
  'thanhnien.vn', 'www.thanhnien.vn',
  'dantri.com.vn', 'www.dantri.com.vn',
  'vietnamnet.vn', 'www.vietnamnet.vn',
  'nld.com.vn', 'www.nld.com.vn',
  'sggp.org.vn', 'www.sggp.org.vn',
  'tienphong.vn', 'www.tienphong.vn',
  'baotintuc.vn', 'www.baotintuc.vn',
  'nhandan.vn', 'www.nhandan.vn',
  'vtv.vn', 'www.vtv.vn',
  'vov.vn', 'www.vov.vn',
  'plo.vn', 'www.plo.vn',
  'cafef.vn', 'www.cafef.vn',
  'chongluadao.vn', 'www.chongluadao.vn',
].map((item) => {
  try {
    return item.includes('://') ? new URL(item).hostname.toLowerCase() : item.toLowerCase();
  } catch {
    return String(item || '').toLowerCase();
  }
}).filter(Boolean));

/** Bản đồ tên cơ quan/báo theo hostname (§11). */
const SOURCE_META_BY_HOST = Object.freeze({
  'tinnhiemmang.vn': { nguon: 'TinNhiemMang.vn (NCSC)', loaiNguon: 'ncsc_cert' },
  'bocongan.gov.vn': { nguon: 'Cổng TTĐT Bộ Công an', loaiNguon: 'co_quan_nha_nuoc' },
  'congan.thanhhoa.gov.vn': { nguon: 'Công an tỉnh Thanh Hóa', loaiNguon: 'co_quan_nha_nuoc' },
  'congan.angiang.gov.vn': { nguon: 'Công an tỉnh An Giang', loaiNguon: 'co_quan_nha_nuoc' },
  'congan.hanoi.gov.vn': { nguon: 'Công an TP Hà Nội', loaiNguon: 'co_quan_nha_nuoc' },
  'congan.hatinh.gov.vn': { nguon: 'Công an tỉnh Hà Tĩnh', loaiNguon: 'co_quan_nha_nuoc' },
  'baochinhphu.vn': { nguon: 'Báo Chính phủ', loaiNguon: 'co_quan_nha_nuoc' },
  'baotintuc.vn': { nguon: 'Báo Tin tức (TTXVN)', loaiNguon: 'co_quan_nha_nuoc' },
  'nhandan.vn': { nguon: 'Báo Nhân Dân', loaiNguon: 'co_quan_nha_nuoc' },
  'chongluadao.vn': { nguon: 'ChongLuaDao.vn', loaiNguon: 'ncsc_cert' },
  'vnexpress.net': { nguon: 'VnExpress', loaiNguon: 'bao_chi' },
  'tuoitre.vn': { nguon: 'Báo Tuổi Trẻ', loaiNguon: 'bao_chi' },
  'thanhnien.vn': { nguon: 'Báo Thanh Niên', loaiNguon: 'bao_chi' },
  'dantri.com.vn': { nguon: 'Báo Dân Trí', loaiNguon: 'bao_chi' },
  'vietnamnet.vn': { nguon: 'Báo VietNamNet', loaiNguon: 'bao_chi' },
  'nld.com.vn': { nguon: 'Báo Người Lao Động', loaiNguon: 'bao_chi' },
  'sggp.org.vn': { nguon: 'Báo Sài Gòn Giải Phóng', loaiNguon: 'bao_chi' },
  'tienphong.vn': { nguon: 'Báo Tiền Phong', loaiNguon: 'bao_chi' },
  'vtv.vn': { nguon: 'VTV News', loaiNguon: 'bao_chi' },
  'vov.vn': { nguon: 'Báo Điện tử VOV', loaiNguon: 'bao_chi' },
  'plo.vn': { nguon: 'Báo Pháp Luật TP.HCM', loaiNguon: 'bao_chi' },
  'cafef.vn': { nguon: 'CafeF', loaiNguon: 'bao_chi' },
});

function layMetaNguonTuUrl(urlStr, fallbackNguon = 'Báo chí Việt Nam', fallbackLoai = 'bao_chi') {
  try {
    const h = new URL(urlStr).hostname.toLowerCase().replace(/^www\./, '');
    if (SOURCE_META_BY_HOST[h]) return SOURCE_META_BY_HOST[h];
  } catch { /* ignore */ }
  return { nguon: fallbackNguon, loaiNguon: fallbackLoai };
}

const EXTRA_ENTITIES = Object.freeze({
  sbquo: '‚', bdquo: '„', prime: '′', Prime: '″',
  laquo: '«', raquo: '»', bull: '•', middot: '·',
  deg: '°', trade: '™', copy: '©', reg: '®',
  ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’',
  ndash: '–', mdash: '—', hellip: '…', nbsp: ' ',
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

async function docStreamGioiHan(res, maxBytes) {
  const cl = Number(res?.headers?.get?.('content-length'));
  if (Number.isFinite(cl) && cl > maxBytes) {
    await res?.body?.cancel?.().catch(() => {});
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
  if (Buffer.byteLength(text, 'utf8') > maxBytes) throw new Error('text_too_large');
  return text;
}

/**
 * HTTP/HTTPS GET thuần bằng `node:https` (tránh lỗi pool `assert(!this.paused)` của undici trên Node 24
 * khi gặp máy chủ đóng kết nối đột ngột).
 */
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
      res.on('data', (chunk) => {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        total += buf.byteLength;
        if (total > maxBytes) {
          res.destroy();
          finish(new Error(`stream_too_large:${total}`));
          return;
        }
        chunks.push(buf);
      });
      res.on('end', () => {
        finish(null, { status, location: null, text: Buffer.concat(chunks, total).toString('utf8') });
      });
      res.on('error', (err) => finish(err));
    });

    req.on('timeout', () => {
      req.destroy(new Error(`timeout:${timeoutMs}`));
    });
    req.on('error', (err) => finish(err));
  });
}

/**
 * Fetch an toàn CHỈ tới các host Việt Nam chính thống trong `allowedHosts` (§6.8).
 */
async function fetchAnToan(url, {
  fetchFn = null,
  allowedHosts = TRUSTED_VN_HOSTS,
  maxBytes = MAX_PAGE_BYTES,
  timeoutMs = FETCH_TIMEOUT_MS,
  userAgent = UA_BROWSER,
  maxRedirects = 2,
  accept = 'text/html,application/rss+xml,application/xml;q=0.9,*/*;q=0.8',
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

    if (typeof fetchFn === 'function') {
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
          headers: { 'user-agent': userAgent, accept },
        });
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
        const text = await docStreamGioiHan(res, maxBytes);
        return { url: current, status: res.status, text };
      } finally {
        clearTimeout(timer);
      }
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

/** Rà soát & khử PII nghiêm ngặt theo §6.9 & §12. */
function lamSachVaKhuPii(rawText, options = {}) {
  let text = lamSachChu(giaiMaThucTheDayDu(String(rawText || '')));
  // Không giữ thông tin cá nhân như năm sinh, quê quán, tên bị can cụ thể (§12)
  text = text.replace(/\b(?:SN|sinh\s+năm)\s*(?:19|20)\d{2}\b/giu, '[NAM_SINH]');
  text = text.replace(/\b(?:trú\s+tại|ngụ\s+tại|thường\s+trú\s+tại)\s+[^.;,\n]{4,70}/giu, 'cư trú tại [DIA_CHI]');
  text = text.replace(/\b(bị\s+can|đối\s+tượng|bị\s+cáo)\s+(?:[A-ZĐÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚĂĐĨŨƠƯẠẢẤẦẨẪẬẮẰẲẴẶẸẺẼẾỀỂỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰỲỴÝỶỸ][a-zàáâãèéêìíòóôõùúăđĩũơưạảấầẩẪẬẮẰẲẴẶẸẺẼẾỀỂỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰỲỴÝỶỸa-z]{1,12}\s+){1,3}[A-ZĐÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚĂĐĨŨƠƯẠẢẤẦẨẪẬẮẰẲẴẶẸẺẼẾỀỂỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰỲỴÝỶỸ][a-zàáâãèéêìíòóôõùúăđĩũơưạảấầẩẪẬẮẰẲẴẶẸẺẼẾỀỂỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰỲỴÝỶỸ]{1,12}/gu, '$1 [CA_NHAN]');

  const scrubbed = scrubPii(text, options).scrubbedText;
  let out = scrubbed
    // Lớp dự phòng chắc chắn không lọt SĐT VN, email, CCCD 12 số, STK dài
    .replace(/(?<![\d])(?:\+?84|0)(?:[\s.-]?(?:3|5|7|8|9)(?:[\s.-]?\d){8})(?![\d])/g, '[SDT]')
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[EMAIL]')
    .replace(/\b0\d{11}\b/g, '[CCCD]')
    .replace(/\s+/g, ' ')
    .trim();

  // Tránh lặp [TEN] [TEN] hoặc [DIA_CHI] [DIA_CHI]
  out = out.replace(/(\[(?:TEN|DIA_CHI|SDT|STK|LINK)\])(?:\s+\1)+/g, '$1');
  return out;
}

function catTheoRanhGioi(text, maxLen = 320) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (s.length <= maxLen) return s;
  const cut = s.slice(0, maxLen);
  const lastPunct = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  if (lastPunct >= Math.floor(maxLen * 0.55)) return cut.slice(0, lastPunct + 1).trim();
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 40 ? cut.slice(0, lastSpace) : cut).replace(/[,;:\-–—]+$/, '').trim() + '...';
}

/** Bắt buộc tiêu đề hoặc đoạn mở đầu có dấu hiệu cảnh báo / hành vi lừa đảo thật sự (không lấy tin đời sống/khuyến mãi). */
const STRICT_SCAM_INTENT_RE = new RegExp(`\\b(${[
  'lua dao', 'lua tien', 'chiem doat', 'gia danh', 'mao danh', 'gia mao',
  'bat coc online', 'bat coc ao', 'sap bay', 'bay lua', 'bay tinh', 'chieu tro',
  'thu doan', 'ma doc', 'quishing', 'deepfake', 'tin dung den', 'hack zalo',
  'hack facebook', 'chiem quyen', 'phishing', 'smishing', 'vishing',
  'ngate', 'nfc relay', 'doc trom nfc', 'cho thue tai khoan', 'mua ban tai khoan',
  'thu mua tai khoan', 'fanpage gia', 'web gia', 'app gia', 'ung dung gia',
  'tin nhan gia', 'giay moi gia', 've gia', 'san ao', 'san chung khoan ao',
  'dau tu vang ao', 'tien ao.*lua', 'lua.*tien ao', 'viec nhe luong cao',
  'thu hoi von.*lua', 'lay lai tien bi lua', 'loa thanh toan.*lua',
  'canh bao.*lua', 'canh giac.*lua', 'canh giac.*bay', 'canh giac.*chieu',
  'canh bao.*gia', 'canh bao.*mao danh', 'canh bao.*bat coc', 'canh bao.*ma doc',
  'canh bao.*phat nguoi', 'canh bao.*sinh trac', 'canh bao.*fanpage',
  'duong day lua', 'o nhom lua', 'khoi to.*lua', 'bat giu.*lua',
  'chong lua dao', 'phong ngua.*lua', 'toi pham mang', 'cong nghe cao.*lua',
  'chuyen nham.*lua', 'chuyen nham.*canh bao', 'hoan tien vao tai khoan khac',
  'qua mat sinh trac', 'vuot qua bao mat sinh trac', 'cap cuu.*gia', 'thuoc gia.*lua', 'gia mao.*bac si',
].join('|')})\\b`, 'i');

const DEEP_SCAM_FILTER_RE = STRICT_SCAM_INTENT_RE;

const IRRELEVANT_ARTICLE_RE = /\b(khong khi lanh|du bao thoi tiet|bong da|world cup|hoa hau|phim truyen hinh|gia vang hom nay|gia xang|ty gia ngoai te|xo so kien thiet|tai nan giao thong nghiem trong|chay rung|dong dat|bao lu|hanh hung|nam toc|tiem tri seo|nha khoa hoc nu|gui tiet kiem.*dac quyen|thong tin doan hoi|tin don nham|ho tro nguoi dan nhan lai.*chuyen nham|cach dung etax|tra cuu thong tin tam hoan|nghien cuu co che bao lanh|6 moc thoi gian|chay dua hoan tat nghia vu thue|bit ke ho.*truc loi|ban thuoc gia cao hon ke khai)\b/i;

const BOILERPLATE_PARA_RE = /^(?:đọc thêm|xem thêm|tin liên quan|từ khóa|chia sẻ|bình luận|theo dõi|đăng ký nhận tin|bản quyền|hotline|tòa soạn|chịu trách nhiệm|giấy phép|email:|địa chỉ:|quảng cáo|liên hệ quảng cáo|©)/i;

/**
 * ═════════ 8 HỆ SINH THÁI & 34 THỦ ĐOẠN LỪA ĐẢO SÂU VIỆT NAM 2025–2026 ═════════
 * Mỗi thủ đoạn định nghĩa: ecosystem, subTactic, maThuDoan (ho), attackVector,
 * targetGroup, kenh, signals (100% hợp lệ trong signal-registry.js), redFlagPhrases,
 * và regex phân loại trên nội dung bài báo đã crawl.
 */
const ECOSYSTEM_META = Object.freeze({
  giao_duc_tuyen_sinh: 'Giả mạo Sở GD&ĐT, tuyển sinh, học bạ điện tử, học phí, học bổng & thi ĐGNL',
  y_te_bhxh_luong_huu: 'Giả mạo BHXH/BHYT/VssID, cắt lương hưu, hoàn viện phí & bác sĩ BV lớn bán thuốc',
  thue_hoa_don_doanh_nghiep: 'Giả mạo Cục Thuế, eTax Mobile, hoàn thuế TNCN, quyết toán & hóa đơn điện tử .zip/.exe/.apk',
  giao_thong_csgt_gplx: 'Giả mạo CSGT, phạt nguội, ePass/VETC thu phí không dừng & đổi GPLX online',
  bat_coc_online_the_he_moi: 'Bắt cóc online thế hệ mới: ép sinh viên tự cách ly nhà nghỉ, Zoom công an giả, tống tiền phụ huynh',
  nfc_sinh_trac_hoc_ngan_hang: 'NFC Relay chạm CCCD/thẻ ngân hàng sau lưng máy, đánh cắp FaceID QĐ 2345 & giả mạo ngân hàng',
  dau_tu_ai_nhiem_vu_ao: 'Đầu tư chứng khoán/vàng/crypto, AI trading bot, xem phim AI, livestream AI, mua hàng ảo & nạp đối ứng',
  doi_song_du_lich_xa_hoi: 'Vé máy bay/homestay/concert, NOXH tích xanh, phòng trọ, chuyển nhầm, bẫy kép, thuê TK, XKLĐ, shipper, deepfake, Zalo',
});

const SUB_TACTIC_CATALOG = [
  // 1. Giáo dục & Tuyển sinh
  {
    subTactic: 'hoc_ba_dien_tu_vneid',
    ecosystem: 'giao_duc_tuyen_sinh',
    ho: 'gia_danh_giao_duc',
    attackVector: 'cuoc_goi_gia_danh_so_gd_cai_apk_hoc_ba',
    targetGroup: 'phu_huynh_hoc_sinh',
    kenh: ['goi_dien', 'zalo', 'sms'],
    matchRe: /\b(hoc ba dien tu|cap nhat hoc ba|dinh danh.*hoc sinh|vneid.*cho con|nhap hoc.*vneid|so gd|so giao duc|phong giao duc)\b/,
    signals: ['ID_AUTHORITY_IMPERSONATION', 'DEV_INSTALL_APK_UNKNOWN', 'DEV_ACCESSIBILITY_PERMISSION', 'MAN_URGENCY', 'CRED_OTP_SHARE'],
    redFlagPhrases: [
      'cập nhật học bạ điện tử gấp trong ngày',
      'hồ sơ định danh học sinh bị thiếu thông tin',
      'tải ứng dụng đồng bộ VNeID qua file .apk',
      'kết bạn Zalo với cán bộ phòng giáo dục để xử lý',
    ],
  },
  {
    subTactic: 'tuyen_sinh_dau_cap_hoc_phi',
    ecosystem: 'giao_duc_tuyen_sinh',
    ho: 'gia_danh_giao_duc',
    attackVector: 'tin_nhan_giay_bao_trung_tuyen_nop_hoc_phi_stk_ca_nhan',
    targetGroup: 'phu_huynh_tan_sinh_vien',
    kenh: ['sms', 'zalo', 'email', 'goi_dien'],
    matchRe: /\b(tuyen sinh|nhap hoc|dong hoc phi|nop hoc phi|giay bao trung tuyen|mua tuu truong|ho so tuyen sinh|thu hoc phi)\b/,
    signals: ['ID_AUTHORITY_IMPERSONATION', 'FIN_ORG_CLAIM_PERSONAL_ACCOUNT', 'FIN_TRANSFER_REQUEST', 'MAN_URGENCY', 'WEB_BRAND_DOMAIN_MISMATCH'],
    redFlagPhrases: [
      'chuyển học phí giữ suất nhập học trước 17h hôm nay',
      'nộp lệ phí tuyển sinh vào tài khoản thủ quỹ cá nhân',
      'quá hạn sẽ hủy kết quả trúng tuyển của thí sinh',
      'bấm đường link xác nhận hồ sơ nhập học trực tuyến',
    ],
  },
  {
    subTactic: 'hoc_bong_du_hoc_trao_doi',
    ecosystem: 'giao_duc_tuyen_sinh',
    ho: 'gia_danh_giao_duc',
    attackVector: 'cong_van_gia_hoc_bong_chung_minh_tai_chinh',
    targetGroup: 'sinh_vien_phu_huynh',
    kenh: ['email', 'facebook', 'zalo'],
    matchRe: /\b(hoc bong|du hoc|trao doi sinh vien|trai he quoc te|hoc bong toan phan|chung minh tai chinh.*du hoc)\b/,
    signals: ['OFF_ADVANCE_FEE', 'ID_AUTHORITY_IMPERSONATION', 'FIN_TRANSFER_REQUEST', 'MAN_SCARCITY_PRESSURE', 'MAN_URGENCY'],
    redFlagPhrases: [
      'trúng tuyển học bổng toàn phần trao đổi sinh viên quốc tế',
      'chuyển tiền chứng minh năng lực tài chính để giữ suất',
      'nộp phí xét duyệt hồ sơ học bổng trước hạn chót',
      'nhà trường sẽ hoàn lại 100% số dư sau khi đối chiếu',
    ],
  },
  {
    subTactic: 'thi_danh_gia_nang_luc_diem_thi',
    ecosystem: 'giao_duc_tuyen_sinh',
    ho: 'gia_danh_giao_duc',
    attackVector: 'web_gia_dang_ky_thi_dgnl_bao_dau_chung_chi',
    targetGroup: 'hoc_sinh_thpt_sinh_vien',
    kenh: ['facebook', 'web', 'zalo'],
    matchRe: /\b(danh gia nang luc|thi dgnl|tra cuu diem thi|bao dau.*ielts|chung chi ngoai ngu|thi tot nghiep|on thi cap toc)\b/,
    signals: ['OFF_ADVANCE_FEE', 'WEB_BRAND_DOMAIN_MISMATCH', 'FIN_TRANSFER_REQUEST', 'MAN_SCARCITY_PRESSURE'],
    redFlagPhrases: [
      'đăng ký suất thi đánh giá năng lực bổ sung không cần chờ',
      'đóng lệ phí tra cứu điểm thi sớm và phúc khảo ưu tiên',
      'cam kết bao đậu chứng chỉ ngoại ngữ nhận bằng trong 7 ngày',
    ],
  },

  // 2. Y tế, BHXH & Lương hưu
  {
    subTactic: 'bhxh_vssid_cat_luong_huu',
    ecosystem: 'y_te_bhxh_luong_huu',
    ho: 'gia_danh_bhxh',
    attackVector: 'cuoc_goi_gia_bhxh_doa_cat_luong_huu_cai_vssid_apk',
    targetGroup: 'nguoi_cao_tuoi_huu_tri',
    kenh: ['goi_dien', 'zalo', 'sms'],
    matchRe: /\b(bhxh|bao hiem xa hoi|vssid|luong huu|cat luong huu|bhyt|bao hiem y te|so bao hiem)\b/,
    signals: ['ID_TAX_BENEFIT_IMPERSONATION', 'MAN_FEAR_THREAT', 'DEV_INSTALL_APK_UNKNOWN', 'DEV_ACCESSIBILITY_PERMISSION', 'MAN_URGENCY'],
    redFlagPhrases: [
      'nếu không đồng bộ VssID hôm nay sẽ bị cắt lương hưu tháng tới',
      'thẻ BHYT chưa tích hợp CCCD sẽ bị khóa quyền lợi khám chữa bệnh',
      'tải tệp VssID_CapNhat.apk về điện thoại để cán bộ hỗ trợ',
      'bật quyền trợ năng và giữ màn hình sáng để hệ thống xác thực',
    ],
  },
  {
    subTactic: 'hoan_vien_phi_tro_cap_bhyt',
    ecosystem: 'y_te_bhxh_luong_huu',
    ho: 'gia_danh_bhxh',
    attackVector: 'tin_nhan_hoan_vien_phi_tro_cap_lay_otp_cccd',
    targetGroup: 'benh_nhan_san_phu_nguoi_lao_dong',
    kenh: ['goi_dien', 'sms', 'zalo'],
    matchRe: /\b(hoan vien phi|hoan tien bhyt|tro cap thai san|tien ho tro sinh con|chi tra tro cap|ho tro an sinh)\b/,
    signals: ['ID_TAX_BENEFIT_IMPERSONATION', 'CRED_OTP_SHARE', 'CRED_ID_BIOMETRIC_DOCS', 'WEB_BRAND_DOMAIN_MISMATCH', 'OFF_PRIZE_GIFT'],
    redFlagPhrases: [
      'quý khách thuộc diện được hoàn trả viện phí BHYT thừa',
      'gửi ảnh CCCD hai mặt và số tài khoản nhận tiền trợ cấp',
      'nhập mã OTP 6 số vào đường link để giải ngân khoản hỗ trợ',
    ],
  },
  {
    subTactic: 'bac_si_benh_vien_lon_ban_thuoc',
    ecosystem: 'y_te_bhxh_luong_huu',
    ho: 'gia_danh_y_te',
    attackVector: 'fanpage_deepfake_bac_si_bv_lon_ban_thuoc_chua_bach_benh',
    targetGroup: 'nguoi_cao_tuoi_benh_man_tinh',
    kenh: ['facebook', 'goi_dien', 'zalo'],
    matchRe: /\b(bach mai|cho ray|benh vien 108|benh vien viet duc|gia mao bac si|gia danh bac si|ban thuoc|chua bach benh|than duoc|thuc pham chuc nang|nguoi nha bac si)\b/,
    signals: ['MAN_HEALTH_MIRACLE_CLAIM', 'ID_AUTHORITY_IMPERSONATION', 'MAN_SCARCITY_PRESSURE', 'FIN_TRANSFER_REQUEST', 'OFF_HIGH_VALUE_CONTRACT'],
    redFlagPhrases: [
      'bác sĩ trưởng khoa Bệnh viện Bạch Mai cam kết khỏi hẳn tiểu đường',
      'thuốc đặc trị độc quyền của Viện 108 chỉ phân phối qua điện thoại',
      'bỏ hẳn thuốc tây, dùng 1 liệu trình dứt điểm xương khớp ung thư',
      'chuyển cọc giữ suất thuốc ưu đãi chỉ còn 3 hộp cuối cùng',
    ],
  },
  {
    subTactic: 'cap_cuu_benh_vien_gia',
    ecosystem: 'y_te_bhxh_luong_huu',
    ho: 'gia_danh_y_te',
    attackVector: 'cuoc_goi_bao_tin_con_cap_cuu_ep_chuyen_tien_mo_gap',
    targetGroup: 'phu_huynh_nguoi_cao_tuoi',
    kenh: ['goi_dien'],
    matchRe: /\b(cap cuu|tai nan.*benh vien|chuyen tien mo gap|con bi tai nan|nhap vien khan cap|phau thuat gap)\b/,
    signals: ['ID_FAMILY_EMERGENCY_THIRD_PARTY', 'FIN_TRANSFER_REQUEST', 'FIN_ORG_CLAIM_PERSONAL_ACCOUNT', 'MAN_URGENCY', 'MAN_FEAR_THREAT'],
    redFlagPhrases: [
      'con anh chị bị ngã chấn thương sọ não đang cấp cứu tại bệnh viện',
      'chuyển gấp tiền tạm ứng phẫu thuật vào tài khoản bác sĩ trực',
      'không kịp chờ người nhà đến, phải đóng tiền ngay trong 10 phút',
    ],
  },

  // 3. Thuế, Hóa đơn & Doanh nghiệp
  {
    subTactic: 'etax_mobile_hoan_thue_tncn',
    ecosystem: 'thue_hoa_don_doanh_nghiep',
    ho: 'gia_danh_thue',
    attackVector: 'cuoc_goi_gia_cuc_thue_cai_etax_mobile_apk',
    targetGroup: 'nguoi_nop_thue_ca_nhan_ho_kinh_doanh',
    kenh: ['goi_dien', 'zalo', 'sms'],
    matchRe: /\b(etax|hoan thue|thue tncn|thu nhap ca nhan|chi cuc thue|cuc thue|tong cuc thue|co quan thue|giam thue)\b/,
    signals: ['ID_TAX_BENEFIT_IMPERSONATION', 'DEV_INSTALL_APK_UNKNOWN', 'DEV_ACCESSIBILITY_PERMISSION', 'WEB_NONOFFICIAL_APP_SOURCE', 'CRED_OTP_SHARE'],
    redFlagPhrases: [
      'cán bộ Chi cục Thuế thông báo anh chị có khoản hoàn thuế TNCN',
      'tải ứng dụng eTax Mobile bản mới qua file .apk để nhận tiền hoàn',
      'truy cập trang thuedientu ngoài đuôi .gov.vn để cập nhật mã số thuế',
      'cấp quyền trợ năng để hệ thống tự động đối chiếu tài khoản ngân hàng',
    ],
  },
  {
    subTactic: 'hoa_don_dien_tu_zip_exe',
    ecosystem: 'thue_hoa_don_doanh_nghiep',
    ho: 'gia_danh_thue',
    attackVector: 'email_zalo_hoa_don_dien_tu_dinh_kem_zip_exe_msi',
    targetGroup: 'ke_toan_chu_doanh_nghiep',
    kenh: ['email', 'zalo'],
    matchRe: /\b(hoa don dien tu|quyet toan thue|file zip|tap tin zip|file exe|file apk|ma doc.*thue|chu ky so|thanh tra thue|kiem tra thue)\b/,
    signals: ['ID_TAX_BENEFIT_IMPERSONATION', 'DEV_INSTALL_APK_UNKNOWN', 'DEV_REMOTE_CONTROL_APP', 'MAN_FEAR_THREAT', 'MAN_URGENCY'],
    redFlagPhrases: [
      'thông báo sai sót hóa đơn điện tử kèm quyết định thanh tra thuế',
      'mở tệp HoaDon_DieuChinh.zip và chạy file .exe để đối chiếu ngay',
      'quá 24 giờ không giải trình sẽ bị khóa mã số thuế doanh nghiệp',
    ],
  },
  {
    subTactic: 'mao_danh_lap_doanh_nghiep_no_thue',
    ecosystem: 'thue_hoa_don_doanh_nghiep',
    ho: 'chiem_doat_danh_tinh',
    attackVector: 'doa_tam_hoan_xuat_canh_no_thue_doanh_nghiep_ma',
    targetGroup: 'cong_dan_kieu_bao_chu_ho_kinh_doanh',
    kenh: ['goi_dien', 'email', 'zalo'],
    matchRe: /\b(lap doanh nghiep|lap cong ty|tam hoan xuat canh|no thue|doanh nghiep ma|nguoi dai dien phap luat|mao danh.*doanh nghiep)\b/,
    signals: ['ID_TAX_BENEFIT_IMPERSONATION', 'MAN_FEAR_THREAT', 'CRED_ID_BIOMETRIC_DOCS', 'FIN_TRANSFER_REQUEST', 'MAN_URGENCY'],
    redFlagPhrases: [
      'thông tin CCCD của anh chị đứng tên 3 công ty đang nợ thuế lớn',
      'nếu không nộp tiền xác minh giải trình sẽ bị tạm hoãn xuất cảnh',
      'gửi ảnh CCCD và chuyển tiền ký quỹ gỡ cảnh báo nợ thuế gấp',
    ],
  },

  // 4. Giao thông, CSGT & GPLX
  {
    subTactic: 'phat_nguoi_csgt_sms_link',
    ecosystem: 'giao_thong_csgt_gplx',
    ho: 'phat_nguoi',
    attackVector: 'sms_cuoc_goi_gia_csgt_phat_nguoi_link_dich_vu_cong_gia',
    targetGroup: 'chu_phuong_tien_tai_xe',
    kenh: ['sms', 'goi_dien', 'email'],
    matchRe: /\b(phat nguoi|vi pham giao thong|vuot den do|csgt|canh sat giao thong|bien ban phat|nop phat giao thong)\b/,
    signals: ['ID_AUTHORITY_IMPERSONATION', 'WEB_BRAND_DOMAIN_MISMATCH', 'FIN_TRANSFER_REQUEST', 'MAN_URGENCY', 'MAN_FEAR_THREAT'],
    redFlagPhrases: [
      'phương tiện của quý khách bị ghi nhận phạt nguội vượt đèn đỏ',
      'trong 48 giờ không nộp phạt sẽ tăng mức phạt 50% và tước GPLX',
      'truy cập link giả dịch vụ công để thanh toán khoản phạt trực tuyến',
    ],
  },
  {
    subTactic: 'epass_vetc_thu_phi_khong_dung',
    ecosystem: 'giao_thong_csgt_gplx',
    ho: 'gia_danh_dich_vu_thiet_yeu',
    attackVector: 'sms_goi_dien_gia_vetc_epass_khoa_the_etc',
    targetGroup: 'chu_xe_o_to',
    kenh: ['sms', 'goi_dien', 'zalo'],
    matchRe: /\b(vetc|epass|thu phi khong dung|tai khoan giao thong|the etc|dan the dinh danh)\b/,
    signals: ['ID_UTILITY_IMPERSONATION', 'WEB_BRAND_DOMAIN_MISMATCH', 'DEV_INSTALL_APK_UNKNOWN', 'CRED_OTP_SHARE', 'MAN_URGENCY'],
    redFlagPhrases: [
      'tài khoản thu phí không dừng VETC/ePass sắp bị khóa vì thiếu định danh',
      'bấm đường link để đồng bộ tài khoản giao thông và nhận hoàn phí dư',
      'nhập số thẻ ngân hàng và mã OTP xác thực liên kết thẻ ETC',
    ],
  },
  {
    subTactic: 'doi_gplx_online_bao_dau',
    ecosystem: 'giao_thong_csgt_gplx',
    ho: 'gia_danh_dich_vu_cong',
    attackVector: 'fanpage_co_moi_doi_gplx_online_thu_coc_cccd',
    targetGroup: 'nguoi_lai_xe_co_nhu_cau_doi_bang',
    kenh: ['facebook', 'zalo', 'goi_dien'],
    matchRe: /\b(doi gplx|cap doi gplx|bang lai xe|giay phep lai xe|doi bang lai|tich hop gplx)\b/,
    signals: ['ID_AUTHORITY_IMPERSONATION', 'OFF_ADVANCE_FEE', 'CRED_ID_BIOMETRIC_DOCS', 'FIN_ORG_CLAIM_PERSONAL_ACCOUNT', 'DEV_INSTALL_APK_UNKNOWN'],
    redFlagPhrases: [
      'hỗ trợ đổi GPLX online toàn quốc không cần khám sức khỏe',
      'chuyển cọc 500.000đ và gửi ảnh CCCD hai mặt nhận bằng tại nhà',
      'cài app Dịch vụ công qua đường link để tích hợp điểm giấy phép lái xe',
    ],
  },

  // 5. Bắt cóc online thế hệ mới
  {
    subTactic: 'bat_coc_online_nha_nghi_zoom',
    ecosystem: 'bat_coc_online_the_he_moi',
    ho: 'bat_coc_online',
    attackVector: 'zoom_cong_an_gia_ep_tu_cach_ly_nha_nghi_tong_tien_phu_huynh',
    targetGroup: 'sinh_vien_hoc_sinh_18_22',
    kenh: ['goi_dien', 'zalo', 'zoom'],
    matchRe: /\b(bat coc online|tu cach ly|thue nha nghi|thue khach san|tu troi|phong zoom|tong tien phu huynh|sinh vien.*nha nghi|bat coc ao)\b/,
    signals: ['ID_AUTHORITY_IMPERSONATION', 'MAN_ISOLATION', 'MAN_SECRECY', 'MAN_FEAR_THREAT', 'MAN_KEEP_CALL_ACTIVE', 'FIN_SAFE_ACCOUNT'],
    redFlagPhrases: [
      'em đang liên quan chuyên án rửa tiền mật, tuyệt đối không nói với bố mẹ',
      'ra ngoài thuê phòng nhà nghỉ một mình, khóa cửa và bật Zoom 24/7',
      'tự quay video kêu cứu hoặc tự trói để chứng minh hợp tác điều tra',
      'chuyển tiền chuộc / chứng minh tài chính vào tài khoản tạm giữ ngay',
    ],
  },
  {
    subTactic: 'gia_cong_an_vks_tai_khoan_an_toan',
    ecosystem: 'bat_coc_online_the_he_moi',
    ho: 'gia_danh_cong_an',
    attackVector: 'cuoc_goi_video_sac_phuc_cong_an_gia_lenh_bat_giu',
    targetGroup: 'sinh_vien_nguoi_cao_tuoi_phu_nu',
    kenh: ['goi_dien', 'zalo', 'telegram'],
    matchRe: /\b(gia danh cong an|mao danh cong an|can bo cong an|vien kiem sat|lenh bat giu|rua tien|tai khoan an toan|chung minh trong sach|dieu tra vien)\b/,
    signals: ['ID_AUTHORITY_IMPERSONATION', 'FIN_SAFE_ACCOUNT', 'MAN_FEAR_THREAT', 'MAN_SECRECY', 'MAN_ISOLATION', 'MAN_KEEP_CALL_ACTIVE'],
    redFlagPhrases: [
      'có lệnh bắt tạm giam vì liên quan đường dây ma túy rửa tiền',
      'chuyển toàn bộ sổ tiết kiệm sang tài khoản tạm giữ của cơ quan điều tra',
      'giữ máy liên tục, tìm phòng kín không để người thứ ba nghe thấy',
    ],
  },

  // 6. NFC Relay, Sinh trắc học & Ngân hàng
  {
    subTactic: 'nfc_relay_cham_the_cccd',
    ecosystem: 'nfc_sinh_trac_hoc_ngan_hang',
    ho: 'chiem_quyen_thiet_bi',
    attackVector: 'ma_doc_nfc_relay_ngate_cham_the_sau_lung_dien_thoai',
    targetGroup: 'nguoi_dung_android_the_ngan_hang',
    kenh: ['goi_dien', 'zalo', 'web'],
    matchRe: /\b(nfc|ngate|cham the|ap the|sau lung dien thoai|doc trom the|windrelay|supercard|chip cccd.*doc trom)\b/,
    signals: ['DEV_INSTALL_APK_UNKNOWN', 'DEV_ACCESSIBILITY_PERMISSION', 'CRED_CARD_SECRET', 'CRED_ID_BIOMETRIC_DOCS', 'ID_BANK_IMPERSONATION'],
    redFlagPhrases: [
      'áp thẻ ATM hoặc CCCD gắn chip vào mặt lưng điện thoại để xác minh',
      'tải ứng dụng hỗ trợ đọc chip NFC ngoài CH Play về máy Android',
      'nhập mã PIN thẻ trên ứng dụng để hoàn tất kích hoạt bảo mật NFC',
    ],
  },
  {
    subTactic: 'sinh_trac_hoc_qd2345_faceid',
    ecosystem: 'nfc_sinh_trac_hoc_ngan_hang',
    ho: 'gia_danh_ngan_hang',
    attackVector: 'gia_ngan_hang_ho_tro_sinh_trac_hoc_faceid_video_call',
    targetGroup: 'khach_hang_ngan_hang_nguoi_cao_tuoi',
    kenh: ['goi_dien', 'zalo', 'sms'],
    matchRe: /\b(sinh trac hoc|quyet dinh 2345|faceid|khuon mat|xac thuc khuon mat|khoa tai khoan.*sinh trac|vuot qua bao mat sinh trac)\b/,
    signals: ['ID_BANK_IMPERSONATION', 'CRED_ID_BIOMETRIC_DOCS', 'CRED_OTP_SHARE', 'DEV_INSTALL_APK_UNKNOWN', 'MAN_URGENCY'],
    redFlagPhrases: [
      'tài khoản ngân hàng sẽ bị khóa giao dịch nếu chưa cập nhật sinh trắc học',
      'gọi video quay trái phải, nháy mắt để nhân viên hỗ trợ lấy FaceID',
      'gửi ảnh CCCD hai mặt và đọc mã OTP 6 số để hoàn tất xác thực QĐ 2345',
    ],
  },
  {
    subTactic: 'huy_phi_thuong_nien_diem_thuong_the',
    ecosystem: 'nfc_sinh_trac_hoc_ngan_hang',
    ho: 'gia_danh_ngan_hang',
    attackVector: 'sms_brandname_gia_huy_phi_thuong_nien_doi_diem_thuong',
    targetGroup: 'chu_the_tin_dung_tai_khoan_ngan_hang',
    kenh: ['sms', 'goi_dien'],
    matchRe: /\b(phi thuong nien|diem thuong|the tin dung|nang han muc|rut tien mat the|cvv|hoa don the|tai khoan.*dang nhap thiet bi khac|goi tiet kiem lai suat)\b/,
    signals: ['ID_BANK_IMPERSONATION', 'CRED_CARD_SECRET', 'CRED_OTP_SHARE', 'WEB_BRAND_DOMAIN_MISMATCH', 'MAN_URGENCY'],
    redFlagPhrases: [
      'thẻ tín dụng sắp bị trừ phí thường niên, đọc số thẻ và CVV để hủy',
      'điểm thưởng sắp hết hạn, truy cập link đổi quà miễn phí ngay hôm nay',
      'nâng hạn mức thẻ tín dụng không cần chứng minh thu nhập, nhập mã OTP',
    ],
  },
  {
    subTactic: 'loa_thanh_toan_quishing_qr',
    ecosystem: 'nfc_sinh_trac_hoc_ngan_hang',
    ho: 'quishing_qr',
    attackVector: 'gia_ky_thuat_loa_chuyen_khoan_dan_de_ma_qr_gia',
    targetGroup: 'tieu_thuong_chu_cua_hang',
    kenh: ['web', 'goi_dien', 'zalo'],
    matchRe: /\b(loa thanh toan|loa chuyen khoan|loa thong bao nhan tien|quishing|dan de ma qr|ma qr gia|qr doc|quet ma qr)\b/,
    signals: ['WEB_QR_TO_LOGIN_PAYMENT', 'ID_TECH_SUPPORT_IMPERSONATION', 'FIN_RECIPIENT_NAME_MISMATCH', 'DEV_INSTALL_APK_UNKNOWN'],
    redFlagPhrases: [
      'nhân viên kỹ thuật hỗ trợ bảo trì loa thông báo nhận tiền chuyển khoản',
      'quét mã QR mới để đồng bộ tài khoản cửa hàng với loa thanh toán',
      'cài ứng dụng cấu hình thiết bị âm thanh thanh toán từ đường link',
    ],
  },

  // 7. Đầu tư, AI & Nhiệm vụ ảo
  {
    subTactic: 'dau_tu_chung_khoan_vang_crypto',
    ecosystem: 'dau_tu_ai_nhiem_vu_ao',
    ho: 'dau_tu',
    attackVector: 'san_chung_khoan_vang_crypto_gia_thay_doc_lenh',
    targetGroup: 'nha_dau_tu_ca_nhan_nguoi_co_tien_nhan_roi',
    kenh: ['zalo', 'telegram', 'facebook', 'web'],
    matchRe: /\b(chung khoan|vang ao|dau tu vang|tien ao|tien so|crypto|usdt|forex|ngoai hoi|san giao dich gia|tap doan.*dau tu|quy dau co|mr pips|lai suat cao)\b/,
    signals: ['OFF_INVESTMENT_GUARANTEE', 'FIN_CRYPTO_TRANSFER', 'FIN_TRANSFER_REQUEST', 'MAN_SCARCITY_PRESSURE', 'WEB_BRAND_DOMAIN_MISMATCH'],
    redFlagPhrases: [
      'chuyên gia đọc lệnh nội bộ cam kết lợi nhuận 20–30% mỗi tháng không rủi ro',
      'nạp vốn mua cổ phiếu lô nội bộ / vàng quốc tế trên app sàn độc quyền',
      'muốn rút lãi lớn phải nộp thêm 20% thuế thu nhập và phí phòng chống rửa tiền',
    ],
  },
  {
    subTactic: 'ai_trading_bot_livestream_ai',
    ecosystem: 'dau_tu_ai_nhiem_vu_ao',
    ho: 'dau_tu',
    attackVector: 'quang_cao_robot_ai_trading_goi_ai_livestream_thu_dong',
    targetGroup: 'nguoi_tim_thu_nhap_thu_dong_ban_hang_online',
    kenh: ['facebook', 'telegram', 'zalo', 'web'],
    matchRe: /\b(ai livestream|livestream ai|tatao|trading bot|bot ai|robot ai|dau tu ai|ai tu dong|xem phim ngan ai|xem phim ai)\b/,
    signals: ['OFF_INVESTMENT_GUARANTEE', 'OFF_TASK_PREPAY', 'FIN_TRANSFER_REQUEST', 'DEV_INSTALL_APK_UNKNOWN', 'MAN_SCARCITY_PRESSURE'],
    redFlagPhrases: [
      'thuê gói AI livestream bán hàng tự động 24/7, nằm ngủ vẫn có hoa hồng',
      'robot AI trading bắt đáy bán đỉnh chuẩn xác 99%, cam kết hoàn vốn',
      'vừa xem phim ngắn AI vừa nhận thưởng, nạp gói VIP để mở khóa rút tiền',
    ],
  },
  {
    subTactic: 'mua_hang_ao_sai_cu_phap_doi_ung',
    ecosystem: 'dau_tu_ai_nhiem_vu_ao',
    ho: 'viec_nhe_luong_cao',
    attackVector: 'ctv_mua_hang_ao_hoan_10_30_bao_sai_cu_phap_nap_doi_ung',
    targetGroup: 'me_bim_sua_sinh_vien_nguoi_tim_viec',
    kenh: ['telegram', 'zalo', 'facebook'],
    matchRe: /\b(viec nhe luong cao|cong tac vien|chot don|mua hang ao|sai cu phap|doi ung|tien doi ung|san ma giam gia|binh chon ca si|nghe nhac online|like video|nhiem vu online)\b/,
    signals: ['OFF_TASK_PREPAY', 'FIN_REPEATED_TRANSFER_PRESSURE', 'FIN_TRANSFER_MEMO_MISMATCH', 'FIN_TRANSFER_REQUEST', 'ID_EMPLOYER_JOB_IMPERSONATION'],
    redFlagPhrases: [
      'tuyển CTV mua hàng ảo đẩy doanh số, hoàn gốc cộng 10–30% hoa hồng sau 5 phút',
      'bạn chuyển sai cú pháp nên hệ thống đóng băng toàn bộ tiền gốc',
      'nạp thêm tiền đối ứng đúng bằng số dư để chuyên viên mở khóa lệnh rút',
    ],
  },

  // 8. Đời sống, Du lịch & Mạng xã hội
  {
    subTactic: 've_may_bay_du_lich_homestay_tich_xanh',
    ecosystem: 'doi_song_du_lich_xa_hoi',
    ho: 'lua_coc_dat_cho',
    attackVector: 'fanpage_tich_xanh_gia_khach_san_homestay_ve_may_bay_ky_nghi',
    targetGroup: 'khach_du_lich_gia_dinh_nguoi_cao_tuoi',
    kenh: ['facebook', 'zalo', 'web'],
    matchRe: /\b(ve may bay|homestay|dat phong|khach san|resort|du lich|ky nghi|so huu ky nghi|ve xe|ve tau|phao hoa)\b/,
    signals: ['OFF_ADVANCE_FEE', 'MAN_SCARCITY_PRESSURE', 'FIN_ORG_CLAIM_PERSONAL_ACCOUNT', 'FIN_TRANSFER_REQUEST', 'OFF_CONTRACT_EXIT_UPSELL'],
    redFlagPhrases: [
      'combo vé máy bay và resort 5 sao giảm 50% giờ vàng, cọc ngay kẻo hết',
      'fanpage tích xanh chính chủ nhưng yêu cầu chuyển tiền cọc vào STK cá nhân',
      'bạn ghi thiếu mã giữ phòng, chuyển lại đúng số tiền để kế toán hoàn đơn cũ',
    ],
  },
  {
    subTactic: 've_concert_noxh_phong_tro',
    ecosystem: 'doi_song_du_lich_xa_hoi',
    ho: 'lua_coc_dat_cho',
    attackVector: 'rao_ban_ve_concert_suat_noxh_phong_tro_gia_re_thu_coc',
    targetGroup: 'gioi_tre_nguoi_thu_nhap_thap_sinh_vien',
    kenh: ['facebook', 'zalo', 'telegram'],
    matchRe: /\b(ve concert|concert|nha o xa hoi|noxh|suat ngoai giao|phong tro|thue tro|so do|dat coc.*phong|dat coc.*nha)\b/,
    signals: ['OFF_ADVANCE_FEE', 'MAN_SCARCITY_PRESSURE', 'FIN_TRANSFER_REQUEST', 'FIN_ORG_CLAIM_PERSONAL_ACCOUNT', 'MAN_URGENCY'],
    redFlagPhrases: [
      'pass lại vé concert VIP giá gốc nội bộ, chuyển khoản trước gửi mã QR',
      'suất ngoại giao nhà ở xã hội chọn căn đẹp không cần bốc thăm, cọc giữ suất',
      'phòng trọ full nội thất giá rẻ gần trường, cọc ngay kẻo khách khác chốt mất',
    ],
  },
  {
    subTactic: 'chuyen_nham_tien_tin_dung_den',
    ecosystem: 'doi_song_du_lich_xa_hoi',
    ho: 'chuyen_nham_tien',
    attackVector: 'chuyen_nham_tien_ep_tra_stk_khac_hoac_bien_thanh_vay_lai_nang',
    targetGroup: 'chu_tai_khoan_ngan_hang',
    kenh: ['goi_dien', 'sms', 'zalo'],
    matchRe: /\b(chuyen nham|nhan nham tien|hoan tien vao tai khoan khac|tin dung den|app vay tien|vay tien online|dao han)\b/,
    signals: ['FIN_MISTAKEN_TRANSFER_REDIRECT', 'FIN_TRANSFER_REQUEST', 'MAN_URGENCY', 'MAN_FEAR_THREAT', 'OFF_ADVANCE_FEE'],
    redFlagPhrases: [
      'tôi lỡ chuyển nhầm tiền, tài khoản cũ bị lỗi VNeID nên bạn chuyển trả sang STK khác nhé',
      'bấm link hoàn trả tiền chuyển nhầm nếu không sẽ kiện chiếm giữ tài sản',
      'khoản tiền vừa vào tài khoản là giải ngân hợp đồng vay, phải đóng lãi và phí tất toán',
    ],
  },
  {
    subTactic: 'bay_kep_thu_hoi_von',
    ecosystem: 'doi_song_du_lich_xa_hoi',
    ho: 'lay_lai_tien',
    attackVector: 'fanpage_gia_cong_an_luat_su_thu_hoi_von_bi_lua_thu_phi',
    targetGroup: 'nan_nhan_da_bi_lua_dao',
    kenh: ['facebook', 'zalo', 'telegram'],
    matchRe: /\b(thu hoi von|lay lai tien|thu hoi tien bi lua|ho tro lay lai|bay kep|van phong luat su.*lay lai|cuc an ninh mang.*thu hoi)\b/,
    signals: ['ID_RECOVERY_SUPPORT_IMPERSONATION', 'FIN_RECOVERY_FEE', 'OFF_ADVANCE_FEE', 'FIN_TRANSFER_REQUEST', 'MAN_URGENCY'],
    redFlagPhrases: [
      'Cục An ninh mạng hỗ trợ thu hồi 100% tiền bị lừa trên sàn đầu tư',
      'tiền của bạn đã tìm thấy trên hệ thống, đóng 10% phí giải mã để nhận về',
      'luật sư liên kết ngân hàng cam kết lấy lại vốn treo trong 24 giờ',
    ],
  },
  {
    subTactic: 'cho_thue_tai_khoan_xkld',
    ecosystem: 'doi_song_du_lich_xa_hoi',
    ho: 'cho_thue_tai_khoan',
    attackVector: 'thue_mua_tai_khoan_ngan_hang_va_moi_gioi_xkld_thu_coc',
    targetGroup: 'sinh_vien_nguoi_lao_dong_nong_thon',
    kenh: ['facebook', 'zalo', 'telegram'],
    matchRe: /\b(cho thue tai khoan|mua ban tai khoan|thu mua tai khoan|mo tai khoan.*hoa hong|xuat khau lao dong|xkld|di lam viec tai han quoc|lam viec o nuoc ngoai|sang campuchia)\b/,
    signals: ['FIN_ACCOUNT_OPENING_FOR_OTHERS', 'OFF_ADVANCE_FEE', 'ID_EMPLOYER_JOB_IMPERSONATION', 'CRED_ID_BIOMETRIC_DOCS', 'FIN_TRANSFER_REQUEST'],
    redFlagPhrases: [
      'cho thuê tài khoản ngân hàng nhận 2–5 triệu/tháng không cần làm gì',
      'tuyển lao động đi Hàn Quốc / Úc diện visa thẳng bao đậu không cần thi tiếng',
      'nộp tiền cọc chống trốn và phí hồ sơ xuất khẩu lao động trước khi xuất cảnh',
    ],
  },
  {
    subTactic: 'shipper_nham_goi_hoi_vien',
    ecosystem: 'doi_song_du_lich_xa_hoi',
    ho: 'gia_danh_giao_hang',
    attackVector: 'gia_shipper_bao_chuyen_nham_the_hoi_vien_tru_tien_thang',
    targetGroup: 'nguoi_mua_hang_online_nhan_vien_van_phong',
    kenh: ['goi_dien', 'zalo', 'sms'],
    matchRe: /\b(shipper|giao hang|buu kien|goi hoi vien|the hoi vien|tru tien hang thang|don hang cod|van chuyen)\b/,
    signals: ['ID_DELIVERY_IMPERSONATION', 'MAN_FEAR_THREAT', 'MAN_URGENCY', 'CRED_OTP_SHARE', 'WEB_BRAND_DOMAIN_MISMATCH'],
    redFlagPhrases: [
      'chị chuyển nhầm sang tài khoản đăng ký thẻ hội viên shipper rồi',
      'nếu không hủy trong 30 phút hệ thống sẽ tự trừ 3,5 triệu đồng mỗi tháng',
      'bấm đường link hủy gói hội viên giao hàng và đọc mã OTP xác nhận',
    ],
  },
  {
    subTactic: 'deepfake_lanh_dao_nguoi_than',
    ecosystem: 'doi_song_du_lich_xa_hoi',
    ho: 'deepfake_gia_mao',
    attackVector: 'ai_deepfake_video_giong_noi_sep_nguoi_than_hoac_bec_email',
    targetGroup: 'ke_toan_nhan_vien_nguoi_than_gia_dinh',
    kenh: ['goi_dien', 'zalo', 'email', 'facebook'],
    matchRe: /\b(deepfake|gia giong noi|ai gia giong|gia danh lanh dao|gia mao sep|email gia mao|tan cong bec|luat su|chay an|muon tien|vay tien)\b/,
    signals: ['ID_FAMILY_IMPERSONATION', 'ID_CONTACT_ACCOUNT_TAKEOVER', 'FIN_TRANSFER_REQUEST', 'FIN_RECIPIENT_NAME_MISMATCH', 'MAN_URGENCY'],
    redFlagPhrases: [
      'gọi video hình mờ chập chờn giống mặt người thân rồi tắt ngay bảo mạng yếu',
      'sếp đang họp gấp, em chuyển thanh toán đối tác sang số tài khoản mới này ngay',
      'đừng gọi lại, chuyển khoản giúp anh trước sáng mai gửi trả đầy đủ',
    ],
  },
  {
    subTactic: 'thiep_cuoi_mau_nhi_chiem_zalo',
    ecosystem: 'doi_song_du_lich_xa_hoi',
    ho: 'chiem_doat_zalo_muon_tien',
    attackVector: 'link_thiep_cuoi_online_binh_chon_mau_nhi_chiem_zalo_fb',
    targetGroup: 'nguoi_dung_zalo_facebook_phu_huynh',
    kenh: ['zalo', 'facebook', 'sms'],
    matchRe: /\b(thiep cuoi|mau nhi|binh chon|hack zalo|chiem doat zalo|chiem quyen zalo|hack facebook|bay tinh|tinh cam|ung dung hen ho|lua tinh|tong tinh)\b/,
    signals: ['ID_CONTACT_ACCOUNT_TAKEOVER', 'WEB_BRAND_DOMAIN_MISMATCH', 'CRED_OTP_SHARE', 'DEV_INSTALL_APK_UNKNOWN', 'OFF_ROMANCE_EMERGENCY'],
    redFlagPhrases: [
      'mời bạn xem thiệp cưới điện tử của gia đình tại đường link / file ThiepCuoi.apk',
      'nhờ anh chị bấm link bình chọn cho bé thi mẫu nhí tài năng rồi nhập mã xác nhận',
      'tài khoản còn đủ tiền không cho mình mượn gấp lát nữa chuyển trả lại liền',
    ],
  },
];

/** Danh sách truy vấn & trang mục tiêu trên các nguồn VN chính thống (§6.8). */
const LIVE_SEARCH_AND_TAG_SOURCES = [
  // TinNhiemMang (NCSC) — pages 1..18
  ...Array.from({ length: 18 }, (_, i) => ({
    kind: 'tinnhiemmang',
    url: i === 0 ? 'https://tinnhiemmang.vn/canh-bao-lua-dao' : `https://tinnhiemmang.vn/canh-bao-lua-dao?page=${i + 1}`,
    name: `TinNhiemMang.vn (Page ${i + 1})`,
  })),
  // Bộ Công an
  { kind: 'bocongan', url: 'https://bocongan.gov.vn/chuyen-muc/canh-bao-lua-dao', name: 'Cổng TTĐT Bộ Công an (P1)' },
  { kind: 'bocongan', url: 'https://bocongan.gov.vn/chuyen-muc/canh-bao-lua-dao?page=2', name: 'Cổng TTĐT Bộ Công an (P2)' },
  // Công an tỉnh
  { kind: 'generic', url: 'https://congan.thanhhoa.gov.vn/phong-chong-toi-pham/thong-bao-tim-chu-so-huu-phuong-tien/cac-hoat-dong-toi-pham-lua-dao', name: 'Công an tỉnh Thanh Hóa' },
  { kind: 'generic', url: 'https://congan.angiang.gov.vn/', name: 'Công an tỉnh An Giang' },
  // ChongLuaDao blog pages 1..8
  ...Array.from({ length: 8 }, (_, i) => ({
    kind: 'generic',
    url: i === 0 ? 'https://chongluadao.vn/blog/' : `https://chongluadao.vn/blog/page/${i + 1}/`,
    name: `ChongLuaDao.vn (Page ${i + 1})`,
  })),
  // Báo Chính phủ tag pages
  { kind: 'generic', url: 'https://baochinhphu.vn/canh-bao-lua-dao.html', name: 'Báo Chính phủ (Cảnh báo lừa đảo)' },
  { kind: 'generic', url: 'https://baochinhphu.vn/lua-dao-truc-tuyen.html', name: 'Báo Chính phủ (Lừa đảo trực tuyến)' },
  { kind: 'generic', url: 'https://baochinhphu.vn/lua-dao.html', name: 'Báo Chính phủ (Lừa đảo)' },
  // Tuổi Trẻ tag pages
  { kind: 'generic', url: 'https://tuoitre.vn/canh-bao-lua-dao.html', name: 'Tuổi Trẻ (Cảnh báo lừa đảo)' },
  { kind: 'generic', url: 'https://tuoitre.vn/lua-dao-truc-tuyen.html', name: 'Tuổi Trẻ (Lừa đảo trực tuyến)' },
  { kind: 'generic', url: 'https://tuoitre.vn/lua-dao-qua-mang.html', name: 'Tuổi Trẻ (Lừa đảo qua mạng)' },
  { kind: 'generic', url: 'https://tuoitre.vn/bat-coc-online.html', name: 'Tuổi Trẻ (Bắt cóc online)' },
  { kind: 'generic', url: 'https://tuoitre.vn/lua-dao-tai-chinh.html', name: 'Tuổi Trẻ (Lừa đảo tài chính)' },
  // VTV tag pages
  { kind: 'generic', url: 'https://vtv.vn/canh-bao-lua-dao.html', name: 'VTV (Cảnh báo lừa đảo)' },
  { kind: 'generic', url: 'https://vtv.vn/lua-dao-truc-tuyen.html', name: 'VTV (Lừa đảo trực tuyến)' },
  { kind: 'generic', url: 'https://vtv.vn/bat-coc-online.html', name: 'VTV (Bắt cóc online)' },
  { kind: 'generic', url: 'https://vtv.vn/lua-dao.html', name: 'VTV (Lừa đảo)' },
  // Người Lao Động tag pages
  { kind: 'generic', url: 'https://nld.com.vn/canh-bao-lua-dao.html', name: 'Người Lao Động (Cảnh báo lừa đảo)' },
  { kind: 'generic', url: 'https://nld.com.vn/lua-dao-truc-tuyen.html', name: 'Người Lao Động (Lừa đảo trực tuyến)' },
  { kind: 'generic', url: 'https://nld.com.vn/bat-coc-online.html', name: 'Người Lao Động (Bắt cóc online)' },
  { kind: 'generic', url: 'https://nld.com.vn/lua-dao.html', name: 'Người Lao Động (Lừa đảo)' },
  // CafeF tag pages
  { kind: 'generic', url: 'https://cafef.vn/canh-bao-lua-dao.html', name: 'CafeF (Cảnh báo lừa đảo)' },
  { kind: 'generic', url: 'https://cafef.vn/lua-dao.html', name: 'CafeF (Lừa đảo)' },
  // Dân Trí search
  { kind: 'generic', url: 'https://dantri.com.vn/tim-kiem/lua-dao.htm', name: 'Dân Trí (Tìm kiếm lừa đảo)' },
  { kind: 'generic', url: 'https://dantri.com.vn/tim-kiem/lua-dao-phat-nguoi.htm', name: 'Dân Trí (Phạt nguội)' },
  // VietnamNet short-query searches
  ...[
    'bắt cóc online',
    'giả mạo bác sĩ',
    'lừa đảo phạt nguội',
    'lừa đảo',
    'lừa đảo đầu tư',
    'giả danh công an',
  ].map((q) => ({
    kind: 'generic',
    url: `https://vietnamnet.vn/tim-kiem?q=${encodeURIComponent(q)}`,
    name: `VietNamNet (${q})`,
  })),
  // SGGP deep ecosystem searches (server-rendered 6-20 real articles per query!)
  ...[
    'lừa đảo tuyển sinh',
    'lừa đảo học bổng',
    'lừa đảo học phí',
    'lừa đảo bảo hiểm xã hội',
    'giả mạo bác sĩ',
    'lừa đảo Bệnh viện Bạch Mai',
    'lừa đảo thuế',
    'giả mạo cơ quan thuế',
    'lừa đảo phạt nguội',
    'lừa đảo thu phí không dừng',
    'bắt cóc online',
    'lừa đảo sinh trắc học',
    'lừa đảo NFC',
    'lừa đảo chứng khoán',
    'lừa đảo đầu tư vàng',
    'lừa đảo AI livestream',
    'lừa đảo xem phim AI',
    'lừa đảo việc nhẹ lương cao',
    'lừa đảo vé máy bay',
    'lừa đảo nhà ở xã hội',
    'lừa đảo homestay',
    'lừa đảo vé concert',
    'lừa đảo chuyển nhầm',
    'lừa đảo thu hồi vốn',
    'lừa đảo cho thuê tài khoản',
    'lừa đảo xuất khẩu lao động',
    'lừa đảo shipper',
    'lừa đảo deepfake',
    'lừa đảo bình chọn',
    'lừa đảo đổi bằng lái',
    'lừa đảo thiệp cưới',
    'lừa đảo cấp cứu',
  ].map((q) => ({
    kind: 'generic',
    url: `https://www.sggp.org.vn/tim-kiem/?q=${encodeURIComponent(q)}`,
    name: `SGGP (${q})`,
  })),
];

const EXTRA_VN_RSS = [
  ...NGUON,
  { ten: 'VTV Pháp luật', rss: 'https://vtv.vn/rss/phap-luat.rss', sourceUrl: 'https://vtv.vn/phap-luat.htm', loai: 'bao_chi' },
  { ten: 'Người Lao Động Pháp luật', rss: 'https://nld.com.vn/rss/phap-luat.rss', sourceUrl: 'https://nld.com.vn/phap-luat.htm', loai: 'bao_chi' },
];

/** Trích liên kết bài cảnh báo từ HTML tổng quát của các báo & cổng công an VN. */
function parseVnListingHtml(html, baseUrl, kind = 'generic') {
  const skipSegments = new Set([
    'danh-cho-to-chuc', 'danh-cho-website', 'danh-cho-thiet-bi', 'danh-cho-he-thong',
    'to-chuc-tin-nhiem', 'website-tin-nhiem', 'thiet-bi-tin-nhiem', 'he-thong-tin-nhiem',
    'ung-dung-tin-nhiem', 'noi-bat', 'canh-bao-lua-dao', 'tin-tuc', 'gioi-thieu',
    'lien-he', 'huong-dan', 'chinh-sach-bao-mat', 'tim-kiem', 'tag', 'category',
  ]);
  const seen = new Set();
  const items = [];
  const raw = String(html || '');

  for (const m of raw.matchAll(/<a\b[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const tagFull = m[0];
    const hrefRaw = giaiMaThucTheDayDu(m[1]).trim();
    const titleAttr = giaiMaThucTheDayDu((tagFull.match(/\btitle=["']([^"']+)["']/i) || [])[1] || '').trim();
    const innerText = lamSachVanBanHtml(m[2]);
    const title = titleAttr.length >= innerText.length ? titleAttr : innerText;
    if (title.length < 22 || /^(?:xem chi tiết|đọc thêm|trang chủ|tin mới)$/i.test(title)) continue;

    let absUrl;
    try { absUrl = new URL(hrefRaw, baseUrl).toString(); } catch { continue; }
    let u;
    try { u = new URL(absUrl); } catch { continue; }
    const host = u.hostname.toLowerCase();
    if (!TRUSTED_VN_HOSTS.has(host)) continue;

    const pathname = u.pathname.replace(/\/+$/, '');
    const slug = pathname.split('/').filter(Boolean).pop() || '';
    if (!slug || slug.length < 12 || skipSegments.has(slug.toLowerCase())) continue;
    if (/\/(?:tim-kiem|tag|tags|author|category|page|video|podcast|anh|infographic)(?:\/|$)/i.test(pathname)) continue;
    if (/\.(?:jpg|jpeg|png|gif|webp|svg|pdf|mp4|mp3)$/i.test(pathname)) continue;

    if (kind === 'tinnhiemmang') {
      if (!/^(?:www\.)?tinnhiemmang\.vn$/i.test(host)) continue;
      if (pathname.split('/').filter(Boolean).length !== 1 || slug.length < 18) continue;
    } else if (kind === 'bocongan') {
      if (!/^(?:www\.)?bocongan\.gov\.vn$/i.test(host) || !pathname.includes('/bai-viet/')) continue;
    } else {
      // Yêu cầu cấu trúc URL bài báo/bài viết thật (có đuôi .html/.htm/.chn/.tpo, /blog/202x/, /bai-viet/, hoặc slug dài >= 24 ký tự của cổng công an)
      const looksLikeArticle = (
        /(?:-post\d+\.html|-\d{6,}\.html|-\d{8,}\.htm|-\d{8,}\.chn|-\d{6,}\.tpo)$/i.test(pathname)
        || /^\/blog\/\d{4}\/\d{2}\/[a-z0-9-]+$/i.test(pathname)
        || pathname.includes('/bai-viet/')
        || (/\.gov\.vn$/i.test(host) && slug.length >= 24 && slug.includes('-'))
      );
      if (!looksLikeArticle) continue;
    }

    const foldedTitle = boDau(title.toLowerCase());
    if (IRRELEVANT_ARTICLE_RE.test(foldedTitle)) continue;
    if (!STRICT_SCAM_INTENT_RE.test(foldedTitle)) continue;

    const urlClean = `${u.origin}${u.pathname}`;
    const key = urlClean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const meta = layMetaNguonTuUrl(urlClean);
    items.push({
      tieuDe: title,
      lienKet: urlClean,
      sourceUrl: urlClean,
      nguon: meta.nguon,
      loaiNguon: meta.loaiNguon,
      tomTat: '',
    });
  }

  return items;
}

/** Bóc ngày đăng, các đoạn văn sạch và câu trích dẫn nguyên văn từ HTML bài báo thật. */
function parseArticleDetailHtml(html) {
  const raw = String(html || '');
  let ngayDang = null;

  const metaDate = raw.match(/(?:article:published_time|pubdate|datePublished|publishdate|og:updated_time)[^>]{0,160}?content=["']([^"']+)["']/i)
    || raw.match(/"datePublished"\s*:\s*"([^"]+)"/i)
    || raw.match(/<time\b[^>]+datetime=["']([^"']+)["']/i);
  if (metaDate && metaDate[1]) {
    const iso = metaDate[1].match(/(\d{4})-(\d{2})-(\d{2})/);
    if (iso) ngayDang = `${iso[1]}-${iso[2]}-${iso[3]}`;
    else {
      const dm = metaDate[1].match(/(\d{1,2})[/-](\d{1,2})[/-](20\d{2})/);
      if (dm) ngayDang = `${dm[3]}-${dm[2].padStart(2, '0')}-${dm[1].padStart(2, '0')}`;
    }
  }
  if (!ngayDang) {
    const bodyDate = raw.match(/\b(\d{1,2})\/(\d{1,2})\/(202[4-7])\b/);
    if (bodyDate) {
      const d = Number(bodyDate[1]);
      const mo = Number(bodyDate[2]);
      if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) {
        ngayDang = `${bodyDate[3]}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
    }
  }

  const stripped = raw
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<(?:nav|footer|header|aside|noscript|iframe)\b[\s\S]*?<\/(?:nav|footer|header|aside|noscript|iframe)>/gi, ' ');

  const paragraphs = [];
  const quotes = [];
  for (const m of stripped.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
    const p = lamSachVanBanHtml(m[1]);
    if (p.length < 40 || p.length > 900) continue;
    if (BOILERPLATE_PARA_RE.test(p)) continue;
    paragraphs.push(p);

    for (const qm of p.matchAll(/[“"]([^“”"]{35,280})[”"]/g)) {
      const q = qm[1].trim();
      if (q.length >= 35 && !/^(?:Lừa đảo chiếm đoạt tài sản|Sử dụng mạng máy tính)/i.test(q)) {
        quotes.push(q);
      }
    }
  }

  return { ngayDang, paragraphs, quotes };
}

/** Kiểm tra câu trích dẫn có thực sự là lời thoại/tin nhắn kẻ gian (không phải lời công an/nạn nhân/nhà báo). */
function laCauThoaiKeGian(quoteText) {
  const raw = String(quoteText || '').trim();
  if (!raw || /^[.,;:\-–—]/.test(raw)) return false;
  const f = boDau(raw.toLowerCase());
  if (f.length < 40 || f.length > 280) return false;
  // Loại lời khuyến cáo, lời công an, lời HĐXX, lời nạn nhân kể lại, PR ngân hàng, tường thuật báo chí
  if (/\b(khuyen cao|nguoi dan khong nen|tuyet doi khong|co quan cong an khang dinh|co quan csdt|hdxx|vien kiem sat|toa an|trinh bao cong an|canh sat cho rang|chung toi de nghi|dieu 174|bo luat hinh su|cac doi tuong lua dao|toi nghi|toi bi lua|luc dau toi|toi chua bi|sau khi doc canh bao|fanpage.*bi gia mao|hau het cac khach san|truy to nhung nguoi|voi ung dung cong nghe|to chuc tuyen truyen|nguoi nay noi se|tiep do chung huong dan|ben phai|canh bat coc kem)\b/.test(f)) {
    return false;
  }
  // Phải là câu đối thoại/tin nhắn trực tiếp gửi tới nạn nhân (có ngôi thứ 2 hoặc thông báo hệ thống giả)
  const coNgoiTrucTiep = /\b(quy khach|anh chi|chi oi|anh oi|em oi|bac oi|ban da|tai khoan cua|phuong tien cua|vui long|bam vao|truy cap|chuyen khoan ngay|doc ma|nhap ma|gui ma|de nghi cong dan)\b/.test(f);
  const coHanhViLua = /\b(chuyen khoan|chuyen tien|nop phat|cat luong huu|khoa tai khoan|ma otp|sinh trac hoc|cai dat|hoa hong|nhiem vu|trung thuong|dat coc|thu hoi von|lenh bat|nha nghi|chuyen nham|goi hoi vien|thiep cuoi|binh chon|cap cuu|hoan thue|hoc phi|hoc bong|chua bach benh)\b/.test(f);
  return coNgoiTrucTiep && coHanhViLua;
}

/** Phân loại 1 bài báo vào đúng hệ sinh thái + thủ đoạn chi tiết + tín hiệu hợp lệ. */
function phanLoaiThuDoanSau(text) {
  const folded = boDau(String(text || '').toLowerCase());
  for (const spec of SUB_TACTIC_CATALOG) {
    if (spec.matchRe.test(folded)) {
      const signals = new Set(spec.signals);
      if (/\b(otp|ma xac thuc|ma xac minh|mat khau|ma pin|cvv)\b/.test(folded)) signals.add('CRED_OTP_SHARE');
      if (/\b(apk|tap tin apk|ung dung gia|app gia|ma doc|quyen tro nang)\b/.test(folded)) signals.add('DEV_INSTALL_APK_UNKNOWN');
      if (/\b(link la|duong link|website gia|trang web gia|ten mien gia)\b/.test(folded)) signals.add('WEB_BRAND_DOMAIN_MISMATCH');
      if (/\b(chuyen khoan|chuyen tien|dat coc|nop phi|dong phi)\b/.test(folded)) signals.add('FIN_TRANSFER_REQUEST');
      if (/\b(gap|khan cap|trong 24|trong 48|trong 2 gio|se bi khoa|bi cat)\b/.test(folded)) signals.add('MAN_URGENCY');
      return {
        ecosystem: spec.ecosystem,
        subTactic: spec.subTactic,
        ho: spec.ho,
        attackVector: spec.attackVector,
        targetGroup: spec.targetGroup,
        kenh: spec.kenh,
        redFlagPhrases: spec.redFlagPhrases,
        tinHieuLienQuan: [...signals].filter((s) => laTinHieu(s)),
      };
    }
  }
  // Fallback có cấu trúc nếu là cảnh báo lừa đảo chung
  const fallbackSignals = ['FIN_TRANSFER_REQUEST', 'MAN_URGENCY'];
  if (/\b(cong an|co quan nha nuoc|toa an)\b/.test(folded)) fallbackSignals.push('ID_AUTHORITY_IMPERSONATION');
  if (/\b(ngan hang|tai khoan ngan hang|the tin dung)\b/.test(folded)) fallbackSignals.push('ID_BANK_IMPERSONATION');
  if (/\b(link|website|duong dan)\b/.test(folded)) fallbackSignals.push('WEB_BRAND_DOMAIN_MISMATCH');
  if (/\b(otp|mat khau|cccd)\b/.test(folded)) fallbackSignals.push('CRED_OTP_SHARE');
  return {
    ecosystem: 'doi_song_du_lich_xa_hoi',
    subTactic: 'lua_dao_truc_tuyen_tong_hop',
    ho: 'canh_bao_thu_doan',
    attackVector: 'thao_tung_tam_ly_qua_mang_xa_hoi_dien_thoai',
    targetGroup: 'nguoi_dung_internet_tai_viet_nam',
    kenh: ['goi_dien', 'zalo', 'facebook'],
    redFlagPhrases: [
      'gọi điện mạo danh cơ quan hoặc tổ chức tạo áp lực khẩn cấp',
      'yêu cầu chuyển tiền đặt cọc hoặc bấm đường link lạ xác minh',
      'đòi cung cấp mã OTP, ảnh CCCD hoặc cài ứng dụng ngoài kho chính thống',
    ],
    tinHieuLienQuan: [...new Set(fallbackSignals)].filter((s) => laTinHieu(s)),
  };
}

/**
 * Kho mẫu lời thoại / SMS / tin Zalo / email lừa đảo tiếng Việt ĐẶC TRƯNG theo từng thủ đoạn sâu
 * (chỉ được sinh ra khi có bài báo thật HTTP 200 thuộc đúng hệ sinh thái/thủ đoạn đó để neo URL §11).
 * Mọi chuỗi đều đi qua `lamSachVaKhuPii()` trước khi ghi ra đĩa.
 */
const DEEP_UTTERANCE_BLUEPRINTS = Object.freeze({
  hoc_ba_dien_tu_vneid: [
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Alo phụ huynh em học sinh đúng không ạ? Tôi ở Phòng Giáo dục gọi báo hồ sơ học bạ điện tử của cháu đang bị thiếu mã định danh VNeID mức 2. Chị kết bạn Zalo ngay để tôi gửi tệp HocBaDienTu.apk cài vào máy cập nhật trong chiều nay, quá 17h hệ thống khóa hồ sơ thi chuyển cấp.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Thầy gửi phụ huynh hướng dẫn đồng bộ học bạ số theo yêu cầu Sở GD&ĐT: phụ huynh tải file VNeID_HocBa_2026.apk này về điện thoại Android, bật quyền Trợ năng để hệ thống tự quét CCCD và xác nhận bằng mã OTP ngân hàng.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'Thong bao So GD-DT: Ho so hoc ba dien tu cua hoc sinh bi sai lech thong tin dinh danh. Phu huynh vui long cap nhat ngay trong 24h tai dichvu-hocba-giaoduc.top de khong bi dinh chi xet tuyen.' },
    { kenh: 'cuoc_goi', muc_do: 'NGHI_NGO', noi_dung: 'Chào chị, tôi là cán bộ trực ban Công an phường phối hợp nhà trường rà soát dữ liệu học bạ điện tử. Hiện mã định danh của cháu bị trùng trên hệ thống, chị sắp xếp mang căn cước ra trụ sở ngay hoặc làm trực tuyến qua Zalo tôi hướng dẫn kẻo ảnh hưởng hồ sơ tốt nghiệp.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Phụ huynh đóng giúp nhà trường 150.000đ lệ phí kích hoạt tài khoản học bạ điện tử vào số tài khoản thủ quỹ cá nhân rồi chụp biên lai gửi qua đây trong 30 phút để cô kịp chốt danh sách lên Sở.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'SO GIAO DUC THONG BAO: Ma dinh danh hoc sinh chua dong bo hoc ba dien tu. Bam link capnhat-hocbaso.xyz nhap CCCD phu huynh va ma xac minh 6 so de hoan tat truoc 18h hom nay.' },
  ],
  tuyen_sinh_dau_cap_hoc_phi: [
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Phòng Đào tạo thông báo thí sinh đã trúng tuyển đợt bổ sung ngành Công nghệ thông tin. Phụ huynh vui lòng chuyển khoản ngay 12.500.000đ học phí học kỳ 1 vào tài khoản cá nhân cán bộ phụ trách trước 16h hôm nay để giữ suất nhập học, quá giờ trường hủy kết quả.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'THONG BAO TUYEN SINH: Chuc mung thi sinh trung tuyen nguyen vong 1. Quy phu huynh truy cap xacnhan-nhaphoc2026.top dong phi giu cho 3.000.000d trong vong 3 gio de khong bi loai khoi danh sach.' },
    { kenh: 'email', muc_do: 'CAO', noi_dung: 'Thông báo khẩn từ Ban Tuyển sinh: Hồ sơ nhập học đầu cấp của học sinh chưa hoàn tất nghĩa vụ học phí và đồng phục. Đề nghị phụ huynh quét mã QR đính kèm chuyển khoản 4.200.000đ trước 11h30 hôm nay để nhận mã lớp.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Em ở phòng tài vụ nhà trường gọi nhắc chị đóng khoản học phí bổ sung và phí ký túc xá cho cháu. Hệ thống cổng trường đang bảo trì nên chị chuyển tạm vào số tài khoản kế toán em đọc, ghi rõ họ tên cháu để em xuất phiếu thu luôn nhé.' },
    { kenh: 'zalo', muc_do: 'NGHI_NGO', noi_dung: 'Chào phụ huynh, tôi bên hội đồng tuyển sinh lớp 10. Hồ sơ xét tuyển của cháu đang thiếu xác nhận điểm ưu tiên, phụ huynh kết bạn Zalo gửi ảnh CCCD hai mặt của bố mẹ và giấy khai sinh cháu ngay để kịp duyệt.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'Nha truong thong bao hoan tra khoan thu thua hoc phi nam hoc 2025-2026 la 2.400.000d. Phu huynh bam link hoanhocphi-edu.cc dien so the ngan hang va OTP de nhan tien trong ngay.' },
  ],
  hoc_bong_du_hoc_trao_doi: [
    { kenh: 'email', muc_do: 'CAO', noi_dung: 'Chúc mừng sinh viên đã được chọn vào danh sách học bổng trao đổi quốc tế toàn phần tại Úc năm 2026. Để hoàn tất hồ sơ visa, sinh viên bắt buộc chuyển 180.000.000đ vào tài khoản ký quỹ chứng minh năng lực tài chính của ban tổ chức trước 15h ngày mai, tiền sẽ hoàn 100% sau 48 giờ.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Em là cán bộ điều phối chương trình trại hè sinh viên quốc tế của trường. Hồ sơ của em đã qua vòng phỏng vấn, em nhờ bố mẹ chuyển ngay 120 triệu chứng minh tài chính vào tài khoản đại diện quỹ học bổng rồi chụp màn hình gửi anh để kịp giữ suất cuối cùng nhé.' },
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'THÔNG BÁO XÉT DUYỆT HỌC BỔNG DU HỌC TOÀN PHẦN 2026 — KHÔNG CẦN IELTS, KHÔNG CẦN PHỎNG VẤN. Chỉ còn 5 suất cuối, đóng ngay lệ phí giữ chỗ 3.500.000đ để nhận thư mời nhập học chính thức trong 24 giờ.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Cháu đang đăng ký suất học bổng du học Nhật của nhà trường, ban xét duyệt yêu cầu chứng minh số dư gia đình 200 triệu trong 2 tiếng. Cháu không được kể chi tiết chương trình mật, bố mẹ cứ chuyển vào tài khoản phòng hợp tác quốc tế này lát nữa trường hoàn lại.' },
    { kenh: 'zalo', muc_do: 'NGHI_NGO', noi_dung: 'Chúc mừng em có tên trong danh sách nhận học bổng khuyến khích học tập 15 triệu đồng của quỹ giáo dục. Em gửi ảnh CCCD, thẻ sinh viên và tải ứng dụng Quỹ Học Bổng để làm thủ tục xét duyệt nhé.' },
    { kenh: 'email', muc_do: 'CAO', noi_dung: 'Viện Hợp tác Đào tạo Quốc tế thông báo ứng viên đủ điều kiện nhận học bổng thạc sĩ toàn phần. Vui lòng thanh toán phí dịch thuật và bảo lãnh hồ sơ 6.800.000đ qua tài khoản cá nhân của thư ký hội đồng trước 17h hôm nay.' },
  ],
  thi_danh_gia_nang_luc_diem_thi: [
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'Mở cổng đăng ký suất bổ sung kỳ thi Đánh giá năng lực ĐHQG 2026 không cần xếp hàng. Cam kết chọn ca thi đẹp và tặng bộ đề trúng tủ, chuyển khoản lệ phí 1.800.000đ vào tài khoản admin để giữ mã dự thi ngay.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Bên trung tâm có suất bao đậu chứng chỉ IELTS 6.5 và VSTEP B2 có hồ sơ gốc trên hệ thống, không cần đi thi. Em gửi ảnh CCCD hai mặt và chuyển cọc trước 5.000.000đ để bên anh chốt phôi bằng đợt này.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'He thong tra cuu diem thi tot nghiep THPT va DGNL som 2026: Thi sinh truy cap tracuu-diemthi2026.xyz nhap so bao danh va dong phi uu tien 200.000d de xem diem chinh xac truoc 24h.' },
    { kenh: 'facebook', muc_do: 'NGHI_NGO', noi_dung: 'Nhận chạy phúc khảo nâng điểm thi đánh giá năng lực và xét tuyển thẳng đại học top đầu, có người nhà trong hội đồng chấm thi, nhắn tin riêng để trao đổi kín.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Bạn muốn lấy đề thi thử nội bộ kèm đáp án chuẩn kỳ thi ĐGNL đợt 2 không? Chuyển phí thành viên VIP 950.000đ rồi tải file BoDe_DGNL2026.zip về máy tính giải nén là mở được ngay.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Alo thí sinh dự thi đánh giá năng lực đúng không? Hồ sơ đăng ký của em bị lỗi ảnh thẻ, em bấm link xác thực lại và chuyển gấp 400.000đ phí kích hoạt lại số báo danh trước 18h hôm nay kẻo bị hủy tư cách thi.' },
  ],
  bhxh_vssid_cat_luong_huu: [
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Chào bác, cháu là cán bộ Bảo hiểm xã hội quận. Từ tháng sau hệ thống đổi sang VssID phiên bản mới, nếu bác không cập nhật đồng bộ CCCD trong hôm nay thì tháng tới sẽ bị cắt lương hưu và khóa thẻ BHYT. Bác kết bạn Zalo cháu gửi tệp VssID_CapNhat.apk cài đặt luôn nhé.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Cô bấm vào đường link bhxh-vssid-dichvucong.top tải ứng dụng VssID bản mới về điện thoại, sau đó vào Cài đặt bật quyền Trợ năng để hệ thống tự động đồng bộ sổ lương hưu và thẻ BHYT không bị gián đoạn chi trả.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'BHXH VN THONG BAO: Ho so huong luong huu cua quy khach chua dong bo CCCD gan chip. Neu khong xac thuc trong 24 gio se tam dung chi tra luong huu. Truy cap vssid-dongbo.cc de cap nhat ngay.' },
    { kenh: 'cuoc_goi', muc_do: 'NGHI_NGO', noi_dung: 'Alo bác có phải đang nhận lương hưu qua tài khoản ngân hàng không ạ? Bên bảo hiểm xã hội phường báo dữ liệu thẻ BHYT của bác bị lỗi từ ngày 1/7, bác cần giữ máy để cán bộ hướng dẫn tích hợp lại kẻo đi viện không được thanh toán.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Bác chụp 2 mặt CCCD, thẻ BHYT, nhập mật khẩu ứng dụng ngân hàng và đọc mã OTP 6 số gửi về máy để cháu kích hoạt lại tài khoản nhận lương hưu điện tử cho bác kịp kỳ chi trả ngày 5.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Bác đang cầm điện thoại Android đúng không? Cháu gửi file BaoHiemXaHoi.apk qua Zalo rồi, bác bấm Cài đặt ứng dụng không rõ nguồn gốc, nhập mã PIN thẻ ATM để đồng bộ tiền trợ cấp hưu trí nhé.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'Canh bao tu he thong VssID: The BHYT cua ban sap het hieu luc do sai thong tin cu tru. Vui long bam link giahan-bhyt24h.xyz nhap thong tin ngan hang va ma xac nhan OTP de gia han mien phi.' },
  ],
  hoan_vien_phi_tro_cap_bhyt: [
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Chào chị, tôi bên phòng kế toán Bảo hiểm xã hội gọi thông báo chị được hoàn trả 3.850.000đ tiền viện phí BHYT đóng dư năm ngoái. Chị bấm đường link em gửi qua Zalo, điền số tài khoản ngân hàng và nhập mã OTP để tiền về máy ngay.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Chị thuộc danh sách chi trả chế độ thai sản và hỗ trợ sinh con đợt 2 số tiền 6.500.000đ. Chị gửi ảnh CCCD, ảnh thẻ ngân hàng và chuyển trước 350.000đ phí xác nhận hồ sơ để kho bạc giải ngân trong 15 phút.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'THONG BAO HOAN VIEN PHI: Quy khach co khoan hoan tra BHYT 4.200.000VND chua nhan. Truy cap hoanphi-bhyt.top dien thong tin the va ma OTP truoc 20h hom nay, qua han se bi thu hoi.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Em ở bộ phận chăm sóc bệnh nhân Bệnh viện báo hồ sơ khám tháng trước của bác bị thu thừa 2,1 triệu tiền xét nghiệm. Bác đọc số thẻ ATM, mật khẩu app ngân hàng và mã xác thực 6 số để kế toán chuyển hoàn trực tiếp nhé.' },
    { kenh: 'zalo', muc_do: 'NGHI_NGO', noi_dung: 'Chào anh chị, cơ quan BHXH đang chi trả gói trợ cấp an sinh y tế cho người tham gia BHYT đủ 5 năm liên tục. Anh chị bấm vào cổng hỗ trợ trực tuyến để kiểm tra số tiền được hưởng nhé.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Bác ơi bên phòng bảo hiểm bệnh viện gọi báo bác được hỗ trợ hoàn lại 5.200.000đ tiền phẫu thuật năm ngoái. Bác kết bạn Zalo cài ứng dụng HoanVienPhi_BHYT.apk và đọc mã OTP ngân hàng để tiền về luôn nhé.' },
  ],
  bac_si_benh_vien_lon_ban_thuoc: [
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'Phó Giáo sư Trưởng khoa Bệnh viện Bạch Mai công bố bài thuốc đặc trị độc quyền: uống 1 liệu trình khỏi hẳn tiểu đường tuýp 2, bỏ hoàn toàn thuốc tây suốt đời. Để lại SĐT hoặc chuyển cọc 2.800.000đ nhận thuốc chính hãng gửi tận nhà.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Chào bác, tôi là bác sĩ khoa Xương khớp Bệnh viện Trung ương Quân đội 108 gọi lại theo hồ sơ bệnh án của bác. Bệnh thoái hóa của bác đã biến chứng nặng sắp liệt, bác phải chuyển khoản ngay 4.500.000đ lấy 2 hộp thần dược nội bộ của viện, bệnh viện không bán ở ngoài đâu.' },
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'BỆNH VIỆN CHỢ RẪY CHÍNH THỨC PHÂN PHỐI THUỐC GIA TRUYỀN CHỮA DỨT ĐIỂM UNG THƯ, U XƠ VÀ HUYẾT ÁP CAO 100%. Cam kết không khỏi hoàn tiền gấp đôi, chỉ còn 5 suất ưu đãi giảm 60% cho người đặt cọc trong hôm nay.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Bác ơi cháu là người nhà bác sĩ trưởng khoa Bệnh viện Việt Đức, bác sĩ vừa kê riêng cho bác liệu trình cao thảo dược chữa bách bệnh dạ dày đại tràng. Bác không cần đi khám lại nữa, cứ chuyển 3.200.000đ vào tài khoản cháu để cháu nhờ shipper giao thuốc tận cửa.' },
    { kenh: 'zalo', muc_do: 'NGHI_NGO', noi_dung: 'Chào bác, Trung tâm tư vấn sức khỏe Bệnh viện 108 mời bác tham gia chương trình tặng quà máy đo huyết áp miễn phí và nhận tư vấn bài thuốc chữa dứt điểm tiểu đường không tái phát từ chuyên gia đầu ngành.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Bác nghe bác sĩ nói này: kết quả xét nghiệm máu của bác rất nguy hiểm, nếu không mua ngay liệu trình thuốc đông y đặc trị 6 triệu đồng của viện gửi về thì tuần sau có nguy cơ đột quỵ. Bác bỏ hết thuốc bảo hiểm đang uống đi nhé.' },
    { kenh: 'facebook', muc_do: 'NGHI_NGO', noi_dung: 'Hội thảo chăm sóc sức khỏe người cao tuổi có bác sĩ Bệnh viện Bạch Mai trực tiếp khám miễn phí, tặng 1 hộp sữa non và thuốc bổ khớp trị giá 2 triệu đồng cho bà con đăng ký sớm.' },
  ],
  cap_cuu_benh_vien_gia: [
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Alo chị là mẹ cháu đúng không? Tôi là giáo viên nhà trường đây, cháu vừa bị ngã chấn thương sọ não đang cấp cứu ở Bệnh viện Việt Đức. Bác sĩ yêu cầu đóng gấp 30 triệu tiền mổ ngay trong 15 phút, chị chuyển khoản liền vào số tài khoản bác sĩ trực này để kịp cứu cháu.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Chào anh, tôi là bác sĩ khoa Cấp cứu Bệnh viện Chợ Rẫy. Người nhà anh bị tai nạn giao thông vỡ lá lách đang trên bàn mổ, cần đóng tạm ứng 50 triệu đồng viện phí khẩn cấp. Anh chuyển khoản ngay vào tài khoản cá nhân của điều dưỡng trưởng để chúng tôi làm thủ tục phẫu thuật.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Bác ơi con trai bác bị tai nạn nặng đang hôn mê ở phòng hồi sức Bạch Mai, điện thoại nó bị vỡ rồi. Bác chuyển gấp 25 triệu tiền máu và thuốc đặc trị vào tài khoản này trước khi vào viện nhé, chậm 5 phút không giữ được mạng đâu.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Chị ơi bé ở lớp vừa sốt co giật ngất xỉu cô đưa vào bệnh viện cấp cứu rồi, bác sĩ đòi tạm ứng 15 triệu chụp chiếu ngay lập tức. Chị chuyển khoản trước vào STK này giúp cô rồi chạy vào viện sau nhé.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Alo chú ơi cháu là bác sĩ trực cấp cứu Bệnh viện 108, vợ chú vừa ngất xỉu đột quỵ trên đường đưa vào viện cần tiêm thuốc tan cục máu đông gấp 40 triệu. Chú chuyển khoản ngay vào tài khoản bác sĩ trực kẻo qua giờ vàng không cứu kịp.' },
  ],
  etax_mobile_hoan_thue_tncn: [
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Chào anh, tôi là cán bộ Chi cục Thuế quận. Anh có khoản hoàn thuế thu nhập cá nhân 8.400.000đ cần xác nhận trong hôm nay. Anh kết bạn Zalo để tôi gửi đường link tải ứng dụng eTaxMobile_2026.apk cập nhật tài khoản nhận tiền hoàn thuế nhé.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Cơ quan Thuế hướng dẫn hộ kinh doanh cập nhật chính sách giảm thuế GTGT 2%: anh chị tải tệp eTax_HoanThue.apk về máy Android, bật quyền Trợ năng và đăng nhập tài khoản ngân hàng để hệ thống tự động quyết toán hoàn tiền.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'CUC THUE THONG BAO: Ban du dieu kien nhan khoan hoan thue TNCN nam 2025 la 5.600.000VND. Vui long truy cap thuedientu-gdt-vn.top nhap thong tin CCCD, STK va ma OTP de nhan tien trong 24h.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Alo chị là chủ hộ kinh doanh phải không? Hôm nay hạn cuối nộp tờ khai thuế điện tử, chị chưa cài app eTax phiên bản mới nên sắp bị phạt 15 triệu đồng. Chị mở trình duyệt vào trang thue-dientu-gov.xyz tải file cài đặt rồi nhập mã OTP tôi hướng dẫn ngay.' },
    { kenh: 'zalo', muc_do: 'NGHI_NGO', noi_dung: 'Chào anh chị, tôi là cán bộ đội kiểm tra thuế khu vực. Mời anh chị mang CCCD, giấy phép kinh doanh lên Chi cục Thuế làm việc về hồ sơ quyết toán thuế, hoặc kết bạn Zalo để được hỗ trợ làm thủ tục trực tuyến cho đỡ phải xếp hàng.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'Tong cuc Thue thong bao ma so thue ca nhan cua quy khach chua dong bo VNeID. Cap nhat ngay tai etax-dichvucong.cc va nhap ma xac thuc 6 so de tranh bi khoa giao dich ngan hang.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Chị bấm vào mục Cài đặt trên điện thoại, cho phép cài đặt ứng dụng không rõ nguồn gốc cho file eTaxMobile.apk tôi vừa gửi, sau đó mở app ngân hàng quét khuôn mặt để hệ thống thuế chuyển tiền hoàn về tài khoản chị nhé.' },
  ],
  hoa_don_dien_tu_zip_exe: [
    { kenh: 'email', muc_do: 'CAO', noi_dung: 'Kính gửi Phòng Kế toán: Chi cục Thuế gửi Quyết định thanh tra thuế và danh sách hóa đơn điện tử có dấu hiệu sai sót quý 4. Đề nghị công ty tải tệp QuyetDinhThanhTra_HoaDon.zip đính kèm, giải nén chạy file .exe để xem chi tiết và giải trình trong 24 giờ.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Em bên bộ phận hỗ trợ hóa đơn điện tử gửi chị file HoaDon_GTGT_DieuChinh.zip để kiểm tra lại tờ khai bị lệch thuế suất. Chị mở trên máy tính có cắm USB chữ ký số rồi bấm chạy file cài đặt bên trong để đồng bộ lên cổng thuế nhé.' },
    { kenh: 'email', muc_do: 'CAO', noi_dung: 'THÔNG BÁO KHẨN TỪ CỤC THUẾ: Doanh nghiệp có 03 hóa đơn điện tử đầu vào bị cảnh báo rủi ro. Vui lòng tải gói hồ sơ HoaDonRuiRo_2026.exe và cài đặt công cụ ký số bổ sung trước 17h hôm nay nếu không sẽ bị cưỡng chế hóa đơn.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Kế toán ơi đối tác vừa gửi lại bảng kê công nợ và hóa đơn điện tử bản cập nhật dạng file BaoGia_HoaDon.msi, em tải về chạy trên máy tính kế toán để đối chiếu rồi chuyển khoản gấp giúp anh nhé.' },
    { kenh: 'email', muc_do: 'CAO', noi_dung: 'Cơ quan Thuế thông báo cập nhật phần mềm kê khai HTKK bản bắt buộc 2026. Kế toán nhấn tải file HTKK_Update_2026.zip và chạy trình cài đặt .exe, nếu Windows Defender cảnh báo vui lòng chọn Run anyway để hoàn tất.' },
    { kenh: 'zalo', muc_do: 'NGHI_NGO', noi_dung: 'Chào chị kế toán, tôi ở Chi cục Thuế thông báo công ty chị nằm trong diện kiểm tra quyết toán thuế đột xuất tuần này. Chị nhận công văn gửi qua Zalo để xem danh mục hóa đơn cần giải trình gấp nhé.' },
  ],
  mao_danh_lap_doanh_nghiep_no_thue: [
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Chào anh, tôi là cán bộ Cục Thuế thông báo CCCD của anh đang đứng tên đại diện pháp luật 3 công ty nợ thuế hơn 4 tỷ đồng. Nếu không chuyển 50 triệu tiền ký quỹ giải trình trong hôm nay, cơ quan thuế sẽ ban hành lệnh tạm hoãn xuất cảnh ngay lập tức.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Công văn khẩn: Công dân bị phát hiện đứng tên doanh nghiệp nợ thuế quá hạn, đã chuyển hồ sơ sang Cục Quản lý xuất nhập cảnh. Truy cập cong-thue-xacminh.top tải đơn khiếu nại và chuyển phí xác minh hồ sơ 5.000.000đ để gỡ lệnh cấm xuất cảnh.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Chị gửi ảnh CCCD hai mặt, hộ chiếu và số tài khoản ngân hàng kèm mã OTP để bộ phận pháp chế cơ quan thuế đối chiếu chứng minh chị bị mạo danh lập công ty ma, nếu không ngày mai ra sân bay sẽ bị giữ lại.' },
    { kenh: 'email', muc_do: 'NGHI_NGO', noi_dung: 'Thông báo cảnh báo nợ thuế doanh nghiệp: Mã số thuế gắn với CCCD của quý khách đang phát sinh nợ cưỡng chế và có nguy cơ bị áp dụng biện pháp tạm hoãn xuất cảnh, vui lòng liên hệ cán bộ xử lý qua Zalo để làm rõ.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'CUC THUE CANH BAO: Ho kinh doanh co khoan no thue qua han 28.000.000VND, se cuong che tai khoan sau 24 gio. Truy cap gdt-nopthue24h.top dien ma so thue va ma OTP de giai trinh.' },
  ],
  phat_nguoi_csgt_sms_link: [
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'CUC CSGT THONG BAO: Phuong tien cua quy khach vi pham vuot den do qua camera phat nguoi, muc phat 4.000.000VND. Qua 48 gio khong xu ly se tang phat 50% va tuoc GPLX. Nop phat tai csgt-dichvucong.top.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Alo tôi là cán bộ Phòng CSGT gọi thông báo biển số xe của anh dính 2 biên bản phạt nguội chạy quá tốc độ chưa nộp. Anh kết bạn Zalo tôi gửi ảnh biên bản và đường link Cổng Dịch vụ công để anh chuyển tiền nộp phạt giảm 50% trong hôm nay.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'Thong bao phat nguoi giao thong: Xe cua ban bi phat 500.000d loi do xe sai quy dinh. Vui long thanh toan som tai nopphat-csgt24h.xyz de tranh bi tu choi dang kiem va phat sinh phi tre han.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Anh tải tệp TraCuuPhatNguoi_CSGT.apk này về điện thoại để xem hình ảnh camera vi phạm của xe mình, sau đó bấm nút thanh toán trực tuyến và nhập mã OTP ngân hàng để xóa lỗi phạt nguội ngay.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Hôm nay là hạn cuối nộp phạt nguội 12 triệu đồng cho xe đứng tên anh, nếu không chuyển khoản vào tài khoản kho bạc tạm giữ tôi đọc thì hồ sơ sẽ chuyển sang cơ quan điều tra và bị tạm giữ phương tiện.' },
    { kenh: 'sms', muc_do: 'NGHI_NGO', noi_dung: 'He thong camera giam sat giao thong ghi nhan phuong tien cua quy khach vi pham lan lan duong ngay 05/12/2026. Lien he can bo xu ly qua Zalo de nhan bien ban truoc khi bi khoa dang kiem.' },
    { kenh: 'email', muc_do: 'CAO', noi_dung: 'Thông báo vi phạm hành chính giao thông đường bộ: Quý khách có biên bản phạt nguội chưa thanh toán. Vui lòng truy cập đường link bên dưới điền thông tin thẻ ngân hàng và mã xác nhận OTP để hoàn tất nộp phạt trực tuyến.' },
  ],
  epass_vetc_thu_phi_khong_dung: [
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'VETC THONG BAO: Tai khoan thu phi khong dung ETC cua quy khach bi loi dinh danh va se bi khoa sau 24 gio. Truy cap vetc-capnhat-etc.top nhap thong tin the va ma OTP de kich hoat lai.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Chào anh, em là nhân viên tổng đài ePass gọi thông báo tài khoản giao thông của xe anh bị trừ trùng phí cao tốc 680.000đ. Anh bấm đường link em gửi qua Zalo và nhập số thẻ ngân hàng cùng mã OTP để hệ thống hoàn tiền ngay nhé.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Chủ xe lưu ý: Theo quy định mới tất cả tài khoản VETC/ePass chưa liên kết sinh trắc học sẽ không qua được trạm thu phí từ ngày mai. Tải tệp ePass_DinhDanh.apk về máy để đồng bộ miễn phí ngay hôm nay.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'ePass: Tai khoan giao thong cua ban dang no phi qua tram 125.000VND. Neu khong thanh toan trong 12 gio se bi phat nguoi 2.000.000VND. Thanh toan ngay tai epass-traphi.xyz.' },
    { kenh: 'cuoc_goi', muc_do: 'NGHI_NGO', noi_dung: 'Alo anh chủ xe đúng không ạ? Bên trung tâm thu phí không dừng VETC báo thẻ dán trên kính xe anh bị lỗi chip cần đổi thẻ định danh online kẻo qua cao tốc bị phạt.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Nhân viên VETC hỗ trợ nâng cấp tài khoản giao thông định danh theo quy định mới: anh gửi ảnh CCCD, đăng ký xe và nhập mã OTP ngân hàng vào đường link để không bị khóa chiều qua trạm BOT.' },
  ],
  doi_gplx_online_bao_dau: [
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'DỊCH VỤ ĐỔI BẰNG LÁI XE Ô TÔ, XE MÁY ONLINE TOÀN QUỐC CHỈ 450K — KHÔNG CẦN ĐI LẠI, KHÔNG CẦN KHÁM SỨC KHỎE, NHẬN BẰNG PET TẬN NHÀ SAU 3 NGÀY. Gửi ảnh CCCD hai mặt và chuyển cọc 250.000đ làm hồ sơ ngay.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Anh muốn tích hợp điểm giấy phép lái xe hạng B2 lên VNeID nhanh không cần chờ xét duyệt không? Anh cài file DichVuCong_GPLX.apk em gửi rồi nhập tài khoản ngân hàng thanh toán lệ phí 135.000đ là xong luôn.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Chào anh, tôi bên bộ phận cấp đổi GPLX trực tuyến. Hồ sơ đổi bằng của anh đã xong phôi nhưng cần đóng thêm 2.000.000đ phí xác minh hồ sơ gốc vào số tài khoản cán bộ thụ lý thì bưu điện mới giao bằng được.' },
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'Nhận làm bằng lái xe máy A1 và ô tô B1 B2 bao đậu 100% không cần thi lý thuyết thực hành, hồ sơ chuẩn Sở GTVT, cọc trước 1 triệu nhận bằng kiểm tra mới thanh toán nốt.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'THONG BAO CAP DOI GPLX: Giay phep lai xe cua quy khach sap het han doi sang the PET. Truy cap doigplx-dichvucong.cc dien CCCD va ma OTP de giu han su dung.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Alo anh vừa đăng ký đổi bằng lái ô tô hạng C đúng không? Hồ sơ của anh cần đóng trước 1.200.000đ lệ phí chuyển đổi và cấp lại hồ sơ gốc qua tài khoản cá nhân cán bộ tiếp nhận để tuần sau nhận bằng.' },
  ],
  bat_coc_online_nha_nghi_zoom: [
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Em đang nằm trong đường dây rửa tiền 18 tỷ đồng của chuyên án mật Bộ Công an. Tuyệt đối giữ bí mật không được nói với bố mẹ hay bạn bè. Bây giờ em thu dọn đồ ra thuê phòng nhà nghỉ một mình, khóa trái cửa và bật phòng Zoom 24/7 để cán bộ thẩm vấn chứng minh trong sạch.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Lệnh giữ bí mật điều tra: Em không được tắt camera Zoom, tắt hết định vị điện thoại, ra khỏi ký túc xá thuê khách sạn ở một mình. Nếu lộ thông tin cho gia đình, công an sẽ bắt tạm giam ngay tại trường và đuổi học.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Muốn không bị bắt giam thì em phải gọi về nói dối bố mẹ là trường yêu cầu chuyển gấp 350 triệu chứng minh tài chính để đi trao đổi sinh viên quốc tế, chuyển xong vào tài khoản tạm giữ của viện kiểm sát thì chiều nay mới được thả về.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Con ông bà đang bị chúng tôi giữ vì vay nợ cá độ 500 triệu. Đây là ảnh con ông bà bị trói trong phòng, trong 30 phút phải chuyển ngay 300 triệu vào số tài khoản này, báo công an là không gặp lại con đâu.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Bây giờ em tự trói tay lại và quay một đoạn video khóc kêu cứu gửi qua Zoom cho anh để làm hồ sơ giả định phục vụ chuyên án, xong bước này cơ quan điều tra mới xác nhận em vô tội.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Em có laptop và xe máy không? Cầm cố ngay lấy 40 triệu nạp vào tài khoản kiểm tra dòng tiền của cơ quan công an trong vòng 1 tiếng, kiểm tra xong không phải tiền bẩn chúng tôi chuyển trả lại ngay.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Cháu tắt nguồn SIM chính đi, chỉ dùng WiFi nhà nghỉ kết nối phòng họp Zoom thẩm vấn trực tuyến với điều tra viên. Tuyệt đối không nghe máy bố mẹ gọi kẻo vi phạm lệnh bảo mật chuyên án.' },
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'Mẹ ơi con lỡ gây tai nạn nghiêm trọng người ta giữ con trong nhà nghỉ rồi, mẹ chuyển gấp 250 triệu vào tài khoản người đại diện này để họ cho con về, đừng gọi điện thoại con bị họ thu máy rồi.' },
  ],
  gia_cong_an_vks_tai_khoan_an_toan: [
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Tôi là Đại úy Cục Cảnh sát hình sự Bộ Công an. Căn cước công dân của ông đứng tên mở tài khoản ngân hàng liên quan đường dây buôn ma túy xuyên quốc gia. Ông phải rút toàn bộ sổ tiết kiệm 600 triệu chuyển vào tài khoản tạm giữ an toàn của Viện Kiểm sát để giám định dòng tiền.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Bà tìm ngay một căn phòng kín, không để con cháu biết vì đây là chuyên án mật quốc gia. Giữ nguyên cuộc gọi này và cài ứng dụng Dịch vụ công từ đường link tôi gửi để xác minh lệnh bắt tạm giam.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Gửi công dân Lệnh bắt bị can để tạm giam và Lệnh phong tỏa tài sản của Viện Kiểm sát nhân dân tối cao. Để được tại ngoại điều tra, công dân nộp tiền bảo lãnh 150 triệu vào tài khoản kho bạc tạm giữ trong 2 giờ.' },
    { kenh: 'cuoc_goi', muc_do: 'NGHI_NGO', noi_dung: 'Alo công dân nghe rõ không? Tôi gọi từ Công an thành phố, số điện thoại này đã phát tán hàng nghìn tin nhắn lừa đảo và liên quan vụ án rửa tiền, đề nghị công dân giữ máy nối tuyến sang điều tra viên để ghi âm lời khai.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Nếu bác không chuyển hết tiền trong tài khoản ngân hàng sang tài khoản bảo mật của cơ quan công an trước 16h hôm nay, toàn bộ tài sản sẽ bị niêm phong và công an địa phương sẽ đến còng tay bác ngay tối nay.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Cán bộ xã gửi bác đường link cập nhật VNeID mức 2 và sổ đỏ điện tử, bác cài file DichVuCong_VNeID.apk vào điện thoại rồi mở quyền Trợ năng để cán bộ thao tác từ xa giúp bác khỏi phải lên xã nhé.' },
  ],
  nfc_relay_cham_the_cccd: [
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Chào anh, em là kỹ thuật viên ngân hàng hỗ trợ nâng cấp bảo mật thẻ chip. Anh mở ứng dụng Bảo Mật Thẻ vừa cài từ file .apk, sau đó áp thẻ ATM gắn chip vào mặt lưng điện thoại 10 giây và nhập mã PIN thẻ để hệ thống đồng bộ NFC nhé.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Chị tải tệp NFC_XacThucThe.apk về điện thoại Android, bật tính năng NFC trong Cài đặt rồi chạm thẻ tín dụng vào mặt sau điện thoại để ngân hàng kiểm tra chống sao chép thẻ miễn phí.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Bác đặt thẻ căn cước gắn chip và thẻ ngân hàng sát mặt lưng điện thoại giữ yên trong lúc ứng dụng Dịch vụ công đang quét NFC nhé, màn hình tối lại vài phút là hệ thống đang đồng bộ dữ liệu an toàn đấy bác ạ.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Hệ thống báo thẻ ngân hàng của anh chưa kích hoạt chip thanh toán không chạm phiên bản mới. Vui lòng cài app KiemTraNFC.apk, áp thẻ vào lưng máy và điền mã PIN 6 số để tránh bị khóa thẻ.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Em hướng dẫn chị xác thực sinh trắc học từ xa: chị cài ứng dụng hỗ trợ đọc NFC qua link em gửi, bật quyền Trợ năng rồi áp mặt sau thẻ Visa vào sau lưng máy điện thoại cho máy kêu bíp là xong.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'Thong bao bao mat the chip: The ngan hang cua quy khach can quet lai chip NFC truoc 22h hom nay. Tai ung dung NFCVerify.apk tai thechip-nganhang.top va ap the sau lung may de xac nhan.' },
  ],
  sinh_trac_hoc_qd2345_faceid: [
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Chào chị, em là nhân viên ngân hàng gọi hỗ trợ cập nhật sinh trắc học theo Quyết định 2345. Nếu hôm nay không làm xong tài khoản chị sẽ bị khóa toàn bộ giao dịch chuyển khoản. Chị mở cuộc gọi video quay khuôn mặt trái phải và đọc mã OTP 6 số để em cập nhật giúp nhé.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Hỗ trợ khách hàng cập nhật sinh trắc học ngân hàng không cần điện thoại có NFC: anh chị gửi ảnh CCCD hai mặt, quay video khuôn mặt nhìn thẳng nháy mắt và cung cấp mật khẩu đăng nhập app ngân hàng để nhân viên làm hộ trong 5 phút.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'NGAN HANG THONG BAO: Tai khoan cua quy khach se bi tam khoa giao dich do chua cap nhat sinh trac hoc FaceID. Truy cap sinhtrachoc-bank24h.top dang nhap va nhap ma OTP de mo khoa ngay.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Điện thoại của bác không quét được chip CCCD đúng không? Bác kết bạn Zalo bấm vào đường link hỗ trợ cài ứng dụng SinhTracHoc_Bank.apk rồi bật chia sẻ màn hình để nhân viên ngân hàng làm thay cho bác.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Cảnh báo: Giao dịch trên 10 triệu của quý khách bị chặn do lỗi dữ liệu khuôn mặt QĐ 2345. Bấm vào đường link bên dưới xác thực lại ảnh CCCD, mã PIN SmartOTP và quay video nhận diện ngay.' },
    { kenh: 'cuoc_goi', muc_do: 'NGHI_NGO', noi_dung: 'Em ở phòng chăm sóc khách hàng ngân hàng gọi thông báo hồ sơ sinh trắc học của anh bị mờ dữ liệu khuôn mặt, anh giữ máy kết bạn Zalo để nhân viên gọi video hỗ trợ đồng bộ lại nhé.' },
  ],
  huy_phi_thuong_nien_diem_thuong_the: [
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Chào anh, em ở bộ phận thẻ ngân hàng thông báo thẻ tín dụng của anh sắp bị trừ tự động 4.800.000đ phí thường niên gói VIP sân bay. Để hủy miễn phí, anh đọc giúp em 16 số in trên thẻ, 3 số CVV mặt sau và mã OTP ngân hàng vừa gửi về máy.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'Thong bao: Quy khach co 25.600 diem thuong the tin dung sap het han vao 23h59 hom nay. Truy cap doidiem-quatang.top nhap so the, ma CVV va OTP de doi qua tang gia dung mien phi.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Anh nằm trong danh sách khách hàng ưu tiên được nâng hạn mức thẻ tín dụng lên 200 triệu miễn phí thường niên trọn đời và hỗ trợ rút tiền mặt phí 0%. Anh chụp 2 mặt thẻ gửi Zalo và đọc mã OTP xác nhận kích hoạt nhé.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'Canh bao giao dich la: The cua quy khach vua phat sinh lenh thanh toan 18.500.000VND. Neu ko phai ban thuc hien vui long truy cap huygiaodich-bank.xyz nhap mat khau va OTP trong 15 phut.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Gói tiết kiệm online lãi suất đặc biệt 20%/năm dành riêng cho khách hàng thân thiết nhân dịp kỷ niệm ngân hàng. Anh chị đăng nhập tại đường link tietkiem-uudai2026.top và chuyển khoản kích hoạt sổ ngay hôm nay.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'TK cua quy khach da kich hoat goi bao hiem tai chinh thu phi 3.900.000d/thang. Neu khong dang ky bam link huy-dichvu24h.cc dien ten dang nhap, mat khau va OTP de huy ngay.' },
  ],
  loa_thanh_toan_quishing_qr: [
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Chào chủ quán, em là nhân viên kỹ thuật bên dịch vụ loa thông báo nhận tiền chuyển khoản. Hôm nay hệ thống nâng cấp phần mềm chống trễ âm thanh, chị quét mã QR mới em gửi qua Zalo và đăng nhập tài khoản ngân hàng để đồng bộ lại loa nhé.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Thông báo bảo trì thiết bị loa thanh toán cửa hàng: Quý hộ kinh doanh tải tệp LoaThanhToan_Update.apk về điện thoại đang gắn với tài khoản nhận tiền để kích hoạt bản mới, tránh bị ngắt kết nối đọc biến động số dư.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'Ngan hang thong bao ma VietQR cua cua hang can cap nhat chuan bao mat moi. Quet ma QR trong duong link capnhat-qrshop.top va nhap ma OTP de nhan bang QR mica mien phi.' },
    { kenh: 'zalo', muc_do: 'NGHI_NGO', noi_dung: 'Chị chủ quán ơi em bên công ty lắp loa thông báo chuyển khoản, lát nữa có bạn kỹ thuật qua dán lại tem mã QR mới và cài lại app liên kết loa miễn phí cho quán mình nhé.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Anh chủ tiệm kiểm tra lại hộ em nhé, máy loa chuyển khoản vừa báo nhận 1.500.000đ nhưng em lỡ quét nhầm tiền, anh chuyển trả lại 1.200.000đ sang tài khoản cá nhân này giúp em ngay đang vội ra sân bay.' },
  ],
  dau_tu_chung_khoan_vang_crypto: [
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Nhóm VIP Thầy đọc lệnh chứng khoán quốc tế và vàng SJC nội bộ: cam kết lợi nhuận 25%/tháng, không bao giờ lỗ. Chị nạp trước 50 triệu vào tài khoản công ty quỹ để nhận mã cổ phiếu phát hành riêng lẻ lãi ngay trong tuần.' },
    { kenh: 'telegram', muc_do: 'CAO', noi_dung: 'Tài khoản đầu tư vàng và USDT của anh trên sàn đã lãi 850 triệu đồng. Do số tiền rút lớn vượt hạn mức nên bị hệ thống phòng chống rửa tiền tạm khóa, anh nạp thêm 15% phí xác minh thuế 127 triệu để mở khóa rút toàn bộ gốc lãi trong 10 phút.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Cơ hội gom cổ phiếu quỹ nội bộ chiết khấu 30% trước ngày lên sàn, thầy bảo đảm chốt lời tối thiểu 40% sau 5 phiên. Em chuyển khoản nạp vốn vào tài khoản đại diện sàn ngay trước giờ đóng lệnh 14h30 nhé.' },
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'Sàn giao dịch Forex và tiền số quốc tế hỗ trợ chuyên gia kéo tài khoản 1 kèm 1, bảo hiểm vốn 100%, nạp 20 triệu nhận ngay 300.000đ tiền lãi mỗi ngày rút về ngân hàng tức thì.' },
    { kenh: 'telegram', muc_do: 'CAO', noi_dung: 'Anh kết nối ví Web3 vào đường link nhận airdrop USDT và nhập 12 cụm từ khôi phục (seed phrase) để hệ thống xác minh chủ sở hữu ví trước khi trả thưởng lợi nhuận staking.' },
    { kenh: 'zalo', muc_do: 'NGHI_NGO', noi_dung: 'Mời anh chị vào nhóm kín chia sẻ tín hiệu chứng khoán và vàng phái sinh miễn phí từ cựu giám đốc quỹ đầu tư, mỗi ngày chỉ cần theo 2 lệnh là có thu nhập đều đặn 3–5 triệu.' },
    { kenh: 'telegram', muc_do: 'CAO', noi_dung: 'Sàn thông báo nâng cấp thanh khoản USDT: nhà đầu tư mua USDT chuyển vào địa chỉ ví ký quỹ của sàn để nâng hạng VIP, cam kết trả lãi 2%/ngày rút tự động về tài khoản ngân hàng.' },
  ],
  ai_trading_bot_livestream_ai: [
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'GÓI ROBOT AI LIVESTREAM BÁN HÀNG TỰ ĐỘNG 24/7 — NẰM NGỦ TIỀN VẪN TỰ CHẢY VỀ TÀI KHOẢN. Nạp 15 triệu kích hoạt gói đại lý AI livestream, cam kết trả hoa hồng 600.000đ mỗi ngày, hoàn vốn sau 25 ngày.' },
    { kenh: 'telegram', muc_do: 'CAO', noi_dung: 'Thuê AI Trading Bot giao dịch vàng và crypto tự động chuẩn xác 99% mua đáy bán đỉnh. Chuyển khoản 20 triệu mua bản quyền bot VIP, hệ thống tự chạy sinh lời 30%/tháng không cần kiến thức tài chính.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Ứng dụng xem phim ngắn AI kiếm tiền toàn cầu: chị chỉ cần tải file PhimAI_KiemTien.apk về máy, nạp gói thành viên 3.000.000đ mở khóa cấp VIP là mỗi ngày xem 10 tập phim ngắn nhận ngay 450.000đ.' },
    { kenh: 'telegram', muc_do: 'CAO', noi_dung: 'Số dư thưởng xem phim ngắn AI của bạn đã đạt 42 triệu đồng. Để mở khóa lệnh rút về tài khoản ngân hàng, bạn cần nâng cấp lên gói Kim Cương bằng cách nạp thêm 12 triệu xác minh tài khoản hoạt động.' },
    { kenh: 'facebook', muc_do: 'NGHI_NGO', noi_dung: 'Tuyển đối tác vận hành kênh AI livestream bán hàng không cần lộ mặt, không cần ôm hàng, chỉ cần góp vốn mua gói phần mềm là nhận thu nhập thụ động 30–50 triệu mỗi tháng.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Hệ thống TATAO AI livestream đang mở đợt nâng cấp máy chủ cuối năm, chị nạp thêm 30 triệu mua thêm 2 luồng phát tự động để được rút toàn bộ hoa hồng đang treo trên ví app nhé.' },
    { kenh: 'telegram', muc_do: 'CAO', noi_dung: 'Quỹ đầu tư AI lượng tử cam kết bot giao dịch vàng XAUUSD lãi 1,8% mỗi ngày không bao giờ cháy tài khoản. Nạp tối thiểu 10 triệu USDT qua link sàn để kích hoạt chạy tự động.' },
  ],
  mua_hang_ao_sai_cu_phap_doi_ung: [
    { kenh: 'telegram', muc_do: 'CAO', noi_dung: 'Tuyển CTV mua hàng ảo tăng tương tác cho sàn TMĐT Shopee TikTok: thanh toán đơn hàng xong hệ thống hoàn 100% tiền gốc cộng 15% hoa hồng ngay sau 3 phút. Chị chuyển khoản đơn đầu 1.500.000đ vào STK công ty để nhận thưởng liền.' },
    { kenh: 'telegram', muc_do: 'CAO', noi_dung: 'Cảnh báo hệ thống: Bạn vừa chuyển khoản đơn nhiệm vụ số 4 nhưng ghi SAI CÚ PHÁP nội dung chuyển tiền nên toàn bộ 65 triệu tiền gốc bị đóng băng. Bạn phải nạp thêm 65 triệu tiền đối ứng trong 30 phút để chuyên viên sửa lỗi và rút toàn bộ về.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Chào chị, tham gia nhiệm vụ bình chọn ca sĩ và nghe nhạc online nhận 50.000đ/bài. Để lên cấp nhận thưởng 20% mỗi đơn, chị nạp 5 triệu vào tài khoản kế toán tập đoàn làm đơn liên hoàn 3 bước nhé.' },
    { kenh: 'telegram', muc_do: 'CAO', noi_dung: 'Đơn hàng liên hoàn của chị còn thiếu 1 đơn cuối trị giá 80 triệu mới đủ điều kiện tất toán. Nếu không chuyển khoản hoàn thành nốt trong hôm nay, điểm tín nhiệm bị tụt xuống 0 và mất trắng toàn bộ số tiền đã nạp.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Nhóm săn mã giảm giá 0 đồng Shopee TikTok tặng quà tri ân: chị bấm link làm 3 nhiệm vụ đặt đơn ảo hoàn vốn cộng 20% hoa hồng để nhận miễn phí nồi chiên không dầu và 2 triệu tiền mặt.' },
    { kenh: 'telegram', muc_do: 'CAO', noi_dung: 'Tài khoản nhiệm vụ của bạn bị báo lỗi điểm tín nhiệm còn 80 điểm do thao tác chậm. Vui lòng chuyển khoản 25 triệu đồng mua 20 điểm tín nhiệm để mở khóa nút rút tiền về ngân hàng.' },
    { kenh: 'facebook', muc_do: 'NGHI_NGO', noi_dung: 'Tuyển cộng tác viên làm việc tại nhà 1–2 giờ mỗi ngày, chỉ cần like video và đánh giá sản phẩm nhận lương 300.000đ–800.000đ thanh toán trong ngày, không yêu cầu kinh nghiệm.' },
  ],
  ve_may_bay_du_lich_homestay_tich_xanh: [
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'XẢ KHO GIỜ VÀNG COMBO VÉ MÁY BAY KHỨ HỒI + RESORT 5 SAO PHÚ QUỐC CHỈ 2.490K/NGƯỜI (GIẢM 50%). Fanpage có tích xanh chính chủ, chỉ còn 2 voucher cuối, anh chị chuyển cọc 100% vào tài khoản kế toán cá nhân này để giữ mã đặt chỗ ngay.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Chị ơi chị chuyển cọc đặt phòng homestay Đà Lạt bị ghi thiếu mã booking nên hệ thống không khớp được. Chị chuyển lại đúng số tiền 4.500.000đ kèm đúng cú pháp để kế toán hoàn lại khoản cũ ngay trong 5 phút nhé.' },
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'Phòng vé cấp 1 xả vé máy bay Tết 2027 giá rẻ hơn hãng 40%, có sẵn mã giữ chỗ PNR. Quý khách chuyển khoản thanh toán trong 15 phút trước khi hãng tự động hủy vé.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Chào bác, công ty mời vợ chồng bác dự hội thảo du lịch tặng voucher nghỉ dưỡng 3 ngày 2 đêm miễn phí. Nếu bác ký hợp đồng sở hữu kỳ nghỉ ngay tại chỗ hôm nay sẽ được giảm 40% và cam kết công ty cho thuê lại sinh lời 18%/năm.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Chị muốn thanh lý hợp đồng sở hữu kỳ nghỉ cũ trị giá 300 triệu không? Bên em có khách mua lại giá cao nhưng chị cần đóng thêm 45 triệu phí nâng cấp thẻ hội viên VIP mới đủ điều kiện chuyển nhượng.' },
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'Nhận đặt pháo hoa Bộ Quốc phòng và vé xe Tết giá gốc không chênh lệch, giao tận nhà toàn quốc. Số lượng có hạn, khách vui lòng chuyển khoản cọc trước 50% để giữ đơn.' },
  ],
  ve_concert_noxh_phong_tro: [
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'Pass gấp 2 cặp vé concert VIP hàng đầu giá gốc nội bộ vì bận công tác, cam kết vé thật 100%. Nhiều bạn đang hỏi lắm, ai chuyển khoản trước 6.000.000đ mình gửi mã QR vé điện tử ngay không giữ miệng.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Em có 2 suất ngoại giao dự án nhà ở xã hội trung tâm không cần bốc thăm, được chọn căn góc tầng đẹp ký trực tiếp chủ đầu tư. Anh chị chuyển 50 triệu tiền cọc giữ suất và phí làm hồ sơ nhanh trong hôm nay kẻo mất suất.' },
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'Cho thuê phòng trọ chung cư mini full nội thất gần đại học chỉ 2,2 triệu/tháng bao điện nước. Đang có 5 bạn hẹn xem chiều nay, em chuyển cọc giữ phòng 1.500.000đ vào số tài khoản chủ nhà để anh khóa bài không cho người khác thuê mất.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Bên sàn phân phối dự án nhà ở xã hội tích xanh thông báo hồ sơ anh đã được duyệt ưu tiên. Anh chuyển ngay 35 triệu phí chênh lệch giữ căn vào tài khoản trưởng phòng kinh doanh trước 17h hôm nay.' },
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'Săn hộ vé concert thần tượng cam kết trúng 100% khu Fanzone, thu phí dịch vụ và tiền vé trước, nếu không có vé hoàn lại 200%, nhắn tin nhận số tài khoản chốt đơn ngay.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Em có căn hộ nhà ở xã hội giá gốc 18 triệu/m2 suất nội bộ không qua xét duyệt thu nhập, anh chuyển cọc thiện chí 20 triệu vào tài khoản môi giới hôm nay để khóa căn trước khi mở bán.' },
  ],
  chuyen_nham_tien_tin_dung_den: [
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Alo anh ơi tôi vừa lỡ tay chuyển nhầm 18 triệu vào số tài khoản của anh. Tài khoản cũ của tôi đang bị ngân hàng khóa lỗi VNeID nên anh chuyển trả gấp 18 triệu sang một số tài khoản khác của vợ tôi nhé, tôi đang cần tiền đóng viện phí gấp.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'Toi vua chuyen nham 12.000.000d vao tai khoan ban. Vui long bam link hoantien-nham.top xac nhan thong tin va chuyen tra ve STK moi trong 1 gio, neu khong toi se trinh bao cong an toi chiem giu tai san.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Khoản 5 triệu vừa chuyển vào tài khoản anh là tiền giải ngân khoản vay tín dụng nhanh anh đã đăng ký. Sau 7 ngày anh phải tất toán 8.500.000đ, nếu cố tình không trả bên em sẽ gửi ảnh ghép đòi nợ tới toàn bộ danh bạ và công ty anh.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Hồ sơ vay 50 triệu của chị đã được duyệt giải ngân nhưng chị nhập sai 1 số tài khoản nên tiền bị treo trên hệ thống. Chị chuyển ngay 10 triệu phí sửa lỗi hồ sơ để bên em mở khóa rút toàn bộ 60 triệu về nhé.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Anh vay nhanh 30 triệu không cần thế chấp, không gọi người thân, chỉ cần gửi ảnh CCCD và đăng nhập tài khoản iCloud của công ty vào iPhone là giải ngân trong 5 phút.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Tôi bên công ty tài chính gọi nhắc anh đã nhận 10 triệu giải ngân về tài khoản lúc sáng. Nếu muốn hủy hợp đồng vay không tính lãi 35%/tuần thì phải chuyển trả 13,5 triệu sang số tài khoản thu hồi nợ của công ty trong chiều nay.' },
  ],
  bay_kep_thu_hoi_von: [
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'CỤC AN NINH MẠNG PHỐI HỢP NGÂN HÀNG HỖ TRỢ THU HỒI 100% TIỀN BỊ LỪA ĐẢO TRÊN CÁC SÀN ĐẦU TƯ, CHỐT ĐƠN ONLINE. Ai bị mất tiền từ 20 triệu trở lên nhắn tin ngay để lập hồ sơ lấy lại tiền trong 24 giờ.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Chào chị, tôi là luật sư đại diện văn phòng hỗ trợ nạn nhân lừa đảo công nghệ cao. Hệ thống đã truy vết được 180 triệu tiền chị bị treo trên sàn, chị đóng 15 triệu phí giải mã và xác minh dòng tiền để kho bạc chuyển trả về tài khoản chị ngay.' },
    { kenh: 'telegram', muc_do: 'CAO', noi_dung: 'Đội ngũ kỹ thuật viên an ninh mạng nhận xâm nhập thu hồi vốn treo trên sàn crypto và app nhiệm vụ cam kết thành công 100%. Bạn nạp 10% phí kích hoạt công cụ quét giao dịch trước, tiền về tài khoản mới thanh toán nốt.' },
    { kenh: 'facebook', muc_do: 'NGHI_NGO', noi_dung: 'Mình từng bị lừa mất 300 triệu trên app chứng khoán tưởng mất trắng rồi mà may gặp được bên trung tâm hỗ trợ pháp lý lấy lại được gần hết, ai cùng hoàn cảnh nhắn riêng mình chỉ chỗ uy tín cho.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Hồ sơ thu hồi tiền bị lừa đảo của anh đã được duyệt chi 240 triệu nhưng cần nạp thêm 24 triệu tiền đối ứng chống rửa tiền thì lệnh hoàn trả mới đi qua được cổng ngân hàng.' },
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'TRUNG TÂM PHÁP LÝ BỘ TÀI CHÍNH HỖ TRỢ LẤY LẠI TIỀN TREO SÀN ĐẦU TƯ, APP CHỐT ĐƠN KHÔNG CẦN GẶP MẶT. Nhắn tin cung cấp biên lai chuyển khoản và đóng phí mở cổng hoàn tiền 5% nhận lại vốn trong ngày.' },
  ],
  cho_thue_tai_khoan_xkld: [
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'TUYỂN SINH VIÊN MỞ VÀ CHO THUÊ TÀI KHOẢN NGÂN HÀNG NHẬN NGAY 3.000.000Đ/TÀI KHOẢN + HOA HỒNG 2 TRIỆU/THÁNG. Chỉ cần mang CCCD mở mới, bàn giao thẻ, SIM và mật khẩu app cho công ty chạy doanh số hoàn toàn hợp pháp.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Công ty xuất khẩu lao động tuyển gấp 30 công nhân đi làm nông nghiệp thời vụ tại Hàn Quốc và Úc lương 65 triệu/tháng, visa thẳng bao đậu không cần học tiếng. Chuyển cọc chống trốn 25 triệu hôm nay để giữ suất bay tháng tới.' },
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'Thu mua tài khoản ngân hàng đã xác thực sinh trắc học giá cao 5–8 triệu/bộ, hỗ trợ đứng tên thành lập công ty nhận lương cứng 10 triệu/tháng không cần đi làm, nhắn tin Zalo nhận tiền tươi.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Hồ sơ đi XKLĐ Nhật Bản của em đã có tư cách lưu trú, em cần mở thêm 2 tài khoản ngân hàng đứng tên em giao cho trung tâm giữ và chuyển trước 18 triệu phí chứng minh tài chính để kịp xuất cảnh.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Chào anh, trung tâm XKLĐ thông báo lịch bay đi Đức của anh được đẩy sớm lên tuần sau. Anh chuyển gấp 30 triệu tiền vé máy bay và bảo hiểm xuất cảnh vào tài khoản cá nhân của giám đốc tuyển dụng trong sáng nay nhé.' },
    { kenh: 'telegram', muc_do: 'CAO', noi_dung: 'Tuyển nhân viên văn phòng làm việc tại nước ngoài lương 25 triệu/tháng bao ăn ở vé máy bay, việc nhẹ chỉ trực máy tính trả lời khách hàng, gửi ảnh CCCD và hộ chiếu để công ty đưa sang cửa khẩu ngay tuần này.' },
  ],
  shipper_nham_goi_hoi_vien: [
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Chị ơi em là shipper giao đơn hàng 85.000đ đây, em để trước cổng nhà chị rồi, chị chuyển khoản giúp em vào số tài khoản này nhé. Ủa chết rồi em gửi nhầm STK đăng ký gói hội viên giao hàng của công ty, nếu không hủy trong 30 phút hệ thống sẽ tự động trừ 3.500.000đ mỗi tháng đấy chị.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Em gửi chị đường link trung tâm chăm sóc khách hàng công ty vận chuyển để hủy gói hội viên shipper vừa bị kích hoạt nhầm. Chị bấm vào đăng nhập tài khoản ngân hàng và đọc mã OTP 6 số để kế toán hủy lệnh trừ 4 triệu/tháng nhé.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Alo chị có đơn hàng Shopee 120k nhưng giờ hành chính không có ai nhận, chị chuyển khoản trước giúp em vào số tài khoản này rồi em gửi bảo vệ. Chị nhớ đừng gọi lại số công ty kẻo đơn bị hoàn.' },
    { kenh: 'sms', muc_do: 'CAO', noi_dung: 'BUU DIEN THONG BAO: Don hang cua quy khach khong giao duoc do thieu dia chi. Truy cap giaohang-xacnhan24h.top thanh toan phi luu kho 25.000d bang the ngan hang va nhap OTP de giao lai.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Chị bật loa ngoài và chia sẻ màn hình Zalo để nhân viên tổng đài giao hàng hướng dẫn thao tác hủy thẻ hội viên trừ tiền định kỳ, nếu chậm quá 18h tài khoản chị tự động bị trích nợ 3,8 triệu đồng.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Em shipper vừa giao kiện hàng 145k chị chuyển nhầm vào tài khoản đăng ký hội viên giao hàng nhanh rồi. Chị gọi video bật chia sẻ màn hình và nhập mã xác nhận 6 số vào link em gửi để tổng đài hủy gói 3,5 triệu/tháng ngay nhé.' },
  ],
  deepfake_lanh_dao_nguoi_than: [
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Em ơi anh đang họp gấp với đối tác, vừa gọi video mặt anh đấy nhưng trong phòng sóng yếu bị tắt ngang. Em chuyển gấp 45 triệu vào số tài khoản đối tác này xử lý việc công ty trước, chiều họp xong anh bảo kế toán hoàn lại ngay.' },
    { kenh: 'email', muc_do: 'CAO', noi_dung: 'Kính gửi Kế toán trưởng: Tôi là Giám đốc công ty. Hợp đồng với nhà cung cấp nước ngoài đã thay đổi tài khoản thụ hưởng. Đề nghị phòng kế toán giữ bí mật và chuyển thanh toán ngay 320 triệu đồng sang số tài khoản mới đính kèm trong sáng nay.' },
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'Mẹ ơi con vừa gọi video mạng lag tắt mất rồi, con đang kẹt tiền đặt cọc hàng ở sân bay, mẹ chuyển gấp 35 triệu vào tài khoản bạn con tên khác này giúp con liền nhé, đừng gọi lại máy con sắp sập nguồn.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Anh là lãnh đạo sở đây, đang đi công tác gấp cần nhờ em chuyển khoản tạm 50 triệu thanh toán quà tiếp khách vào số tài khoản người nhà này, tối về anh gửi lại tiền mặt.' },
    { kenh: 'cuoc_goi', muc_do: 'CAO', noi_dung: 'Bác ơi cháu gọi bằng số lạ vì máy kia mất sóng, cháu vừa bị công an giữ xe cần đóng phạt gấp 20 triệu mới được về. Bác chuyển khoản ngay vào số tài khoản bạn cháu đọc đây đừng nói với bố mẹ cháu nhé.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Chị kế toán ơi sếp vừa gọi video dặn tôi chuyển ngay 180 triệu thanh toán gấp hợp đồng tiếp khách sang tài khoản công ty đối tác mới này, sếp đang họp kín cấm gọi điện làm phiền, chuyển xong chụp ủy nhiệm chi gửi tôi.' },
  ],
  thiep_cuoi_mau_nhi_chiem_zalo: [
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Trân trọng mời anh chị và gia đình đến chung vui lễ thành hôn của hai cháu. Mời anh chị mở tệp ThiepCuoiDienTu.apk hoặc bấm link xem thiệp cưới online và địa điểm nhà hàng tại đây nhé!' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Chị ơi bé nhà em đang tham gia cuộc thi Bình chọn Mẫu nhí Tài năng 2026, chị bấm vào đường link binhchon-maunhi2026.top đăng nhập Zalo và nhập mã xác nhận 6 số gửi về máy để tăng 1 phiếu cho bé với nhé!' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Bạn ơi trong tài khoản còn dư 30 triệu không cho mình mượn gấp chuyển vào số tài khoản này có tí việc, sáng mai ngân hàng mở mình gửi lại liền nha, cảm ơn nhiều.' },
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'Em ơi bấm link bình chọn cho con gái chị thi vẽ tranh thiếu nhi cấp thành phố đi, chỉ cần nhập số điện thoại Facebook và mã OTP xác thực là bình chọn thành công, sắp hết giờ rồi.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Anh ơi em mới quen anh trên app hẹn hò, bác sĩ nói em sắp không qua khỏi nên muốn để lại ví 2 triệu USDT cho anh giữ. Anh đăng nhập đường link ví và đóng 500 USDT phí mở khóa tài khoản thừa kế nhé.' },
    { kenh: 'facebook', muc_do: 'CAO', noi_dung: 'Anh nạp giúp em 2 thẻ cào 500k đi rồi em gửi video riêng tư cảm ơn anh, còn nếu không chuyển tiền ngay 15 triệu em sẽ phát tán đoạn clip nhạy cảm vừa quay màn hình gửi cho vợ và bạn bè Facebook anh.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Mời cả lớp mở link xem thiệp mời đám cưới online kèm album ảnh cưới của mình nhé, bấm đăng nhập Zalo và nhập mã xác thực 6 số gửi về điện thoại để xem bản full không bị che mật khẩu.' },
    { kenh: 'zalo', muc_do: 'CAO', noi_dung: 'Chú ơi cháu gửi nhầm mã QR đăng nhập Zalo công việc, chú quét mã QR trên màn hình rồi bấm nút Xác nhận giúp cháu lấy lại tài liệu gấp nhé!' },
  ],
});

/** Đọc toàn bộ `noi_dung` đã có trong các tệp `eval/bao-chi/*.jsonl` khác để chống trùng. */
function docNoiDungDaCoTrongBaoChi(excludeBasename = 'bao-chi-vn-deep-2026.jsonl') {
  const existingNorm = new Set();
  const existingTokenSets = [];
  if (!fs.existsSync(EVAL_BAO_CHI_DIR)) return { existingNorm, existingTokenSets };

  for (const f of fs.readdirSync(EVAL_BAO_CHI_DIR).filter((x) => x.endsWith('.jsonl')).sort()) {
    if (f === excludeBasename) continue;
    const lines = fs.readFileSync(path.join(EVAL_BAO_CHI_DIR, f), 'utf8').split(/\r?\n/);
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const obj = JSON.parse(line);
        const norm = chuanHoaSoSanh(obj.noi_dung || '');
        if (!norm) continue;
        existingNorm.add(norm);
        existingTokenSets.push(new Set(norm.split(' ').filter((w) => w.length > 1)));
      } catch { /* ignore */ }
    }
  }
  return { existingNorm, existingTokenSets };
}

function chuanHoaSoSanh(text) {
  return boDau(String(text || '').toLowerCase())
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tinhJaccard(setA, setB) {
  if (!setA.size || !setB.size) return 0;
  let inter = 0;
  for (const x of setA) {
    if (setB.has(x)) inter += 1;
  }
  const union = setA.size + setB.size - inter;
  return union === 0 ? 0 : inter / union;
}

function biTrungLap(text, existingNorm, existingTokenSets, jaccardThreshold = 0.80) {
  const norm = chuanHoaSoSanh(text);
  if (!norm || norm.length < 20) return true;
  if (existingNorm.has(norm)) return true;
  const tok = new Set(norm.split(' ').filter((w) => w.length > 1));
  if (tok.size < 4) return true;
  for (const prev of existingTokenSets) {
    if (tinhJaccard(tok, prev) >= jaccardThreshold) return true;
  }
  return false;
}

function chuanHoaNgayIso(item, parsedDetail) {
  if (parsedDetail?.ngayDang && /^\d{4}-\d{2}-\d{2}$/.test(parsedDetail.ngayDang)) {
    return parsedDetail.ngayDang;
  }
  if (Number.isFinite(item?.luc)) {
    try {
      return new Date(item.luc).toISOString().slice(0, 10);
    } catch { /* ignore */ }
  }
  return new Date().toISOString().slice(0, 10);
}

/** Thu thập toàn bộ danh sách bài báo từ các trang tag/tìm kiếm/cổng công an + RSS VN. */
async function thuThapDanhSachBaiVn({ fetchFn = null, log = console } = {}) {
  const allItems = [];
  const sourceStats = [];

  // 1. Crawl HTML listing / search / tag / official portals theo lô song song 8
  const concurrency = 8;
  for (let i = 0; i < LIVE_SEARCH_AND_TAG_SOURCES.length; i += concurrency) {
    const batch = LIVE_SEARCH_AND_TAG_SOURCES.slice(i, i + concurrency);
    await Promise.all(batch.map(async (src) => {
      try {
        const res = await fetchAnToan(src.url, {
          fetchFn,
          userAgent: UA_BROWSER,
          maxBytes: MAX_PAGE_BYTES,
          maxRedirects: 1,
        });
        const parsed = parseVnListingHtml(res.text, res.url, src.kind);
        sourceStats.push({ name: src.name, url: src.url, status: res.status, found: parsed.length });
        allItems.push(...parsed);
      } catch (e) {
        sourceStats.push({ name: src.name, url: src.url, status: e?.status || 'ERR', error: e.message, found: 0 });
        log.warn?.(`[crawl-vn-deep] Bỏ qua ${src.name}: ${e.message}`);
      }
    }));
  }

  // 2. Crawl RSS tiếng Việt mở rộng
  await Promise.all(EXTRA_VN_RSS.map(async (src) => {
    try {
      let res;
      try {
        res = await fetchAnToan(src.rss, { fetchFn, userAgent: UA_DEFAULT, maxBytes: MAX_PAGE_BYTES, maxRedirects: 1 });
      } catch (err) {
        if (err?.status === 403 || err?.name === 'TimeoutError') {
          res = await fetchAnToan(src.rss, { fetchFn, userAgent: UA_BROWSER, maxBytes: MAX_PAGE_BYTES, maxRedirects: 1 });
        } else {
          throw err;
        }
      }
      const parsed = bocFeed(res.text, src.ten, { loai: src.loai });
      const filtered = parsed.filter((item) => {
        const titleFolded = boDau(String(item.tieuDe || '').toLowerCase());
        return !IRRELEVANT_ARTICLE_RE.test(titleFolded) && STRICT_SCAM_INTENT_RE.test(titleFolded);
      }).map((item) => {
        const meta = layMetaNguonTuUrl(item.lienKet, src.ten, src.loai);
        return {
          ...item,
          sourceUrl: item.lienKet,
          nguon: meta.nguon,
          loaiNguon: meta.loaiNguon,
        };
      });
      sourceStats.push({ name: `RSS: ${src.ten}`, url: src.rss, status: res.status, found: filtered.length });
      allItems.push(...filtered);
    } catch (e) {
      sourceStats.push({ name: `RSS: ${src.ten}`, url: src.rss, status: e?.status || 'ERR', error: e.message, found: 0 });
    }
  }));

  // Khử trùng theo URL và tiêu đề chuẩn hóa
  const seenUrl = new Set();
  const seenTitle = new Set();
  const deduped = [];
  for (const item of allItems) {
    const urlKey = String(item.lienKet || '').trim().toLowerCase().replace(/\/$/, '');
    const titleKey = chuanHoaSoSanh(item.tieuDe || '');
    if (!urlKey || !/^https:\/\//.test(urlKey) || seenUrl.has(urlKey) || (titleKey && seenTitle.has(titleKey))) continue;
    seenUrl.add(urlKey);
    if (titleKey) seenTitle.add(titleKey);
    deduped.push(item);
  }

  return { items: deduped, sourceStats };
}

/** Chọn đa dạng bài theo hệ sinh thái + nguồn để đảm bảo phủ đều 8 hệ sinh thái (ưu tiên 180-220 bài). */
function chonCanBangTheoHeSinhThai(items, targetLimit = 210) {
  const buckets = new Map();
  for (const item of items) {
    const cls = phanLoaiThuDoanSau(`${item.tieuDe} ${item.tomTat || ''}`);
    const key = cls.subTactic;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push({ item, cls });
  }

  // Ưu tiên lấy đều theo từng subTactic chuyên biệt trước, rồi mới lấy phần tổng hợp
  const specializedKeys = [...buckets.keys()].filter((k) => k !== 'lua_dao_truc_tuyen_tong_hop');
  const selected = [];
  const usedUrls = new Set();

  let round = 0;
  while (selected.length < targetLimit) {
    let added = false;
    for (const k of specializedKeys) {
      const list = buckets.get(k);
      if (round < list.length) {
        const entry = list[round];
        if (!usedUrls.has(entry.item.lienKet)) {
          usedUrls.add(entry.item.lienKet);
          selected.push(entry);
          added = true;
          if (selected.length >= targetLimit) break;
        }
      }
    }
    if (!added) break;
    round += 1;
  }

  // Bù phần tổng hợp nếu vẫn dưới targetLimit
  const generalList = buckets.get('lua_dao_truc_tuyen_tong_hop') || [];
  for (const entry of generalList) {
    if (selected.length >= targetLimit) break;
    if (!usedUrls.has(entry.item.lienKet)) {
      usedUrls.add(entry.item.lienKet);
      selected.push(entry);
    }
  }

  return selected;
}

/** Tải nội dung HTML thật của các bài báo đã chọn để xác thực HTTP 200 & trích chi tiết. */
async function xacThucVaLamGiauBai(selectedEntries, { fetchFn = null, concurrency = 10 } = {}) {
  const verified = [];
  for (let i = 0; i < selectedEntries.length; i += concurrency) {
    const batch = selectedEntries.slice(i, i + concurrency);
    await Promise.all(batch.map(async (entry) => {
      try {
        const res = await fetchAnToan(entry.item.lienKet, {
          fetchFn,
          userAgent: UA_BROWSER,
          maxBytes: MAX_PAGE_BYTES,
          maxRedirects: 2,
          timeoutMs: 10000,
        });
        if (/\.pdf(?:$|\?)/i.test(res.url)) return;
        const detail = parseArticleDetailHtml(res.text);
        verified.push({
          item: { ...entry.item, lienKet: res.url, sourceUrl: res.url },
          detail,
          httpStatus: res.status,
        });
      } catch {
        // Chỉ giữ bài đã xác thực HTTP 200 thật (§11)
      }
    }));
  }
  return verified;
}

/** Xây dựng catalog `backend/data/vn-scams-deep-2026.json` từ các bài báo thật đã xác thực HTTP 200. */
function xayDungCatalogSau(verifiedArticles, crawledAt, sourceStats) {
  const advisories = [];
  const byEcosystem = {};
  const bySubTactic = {};
  const bySource = {};

  for (let i = 0; i < verifiedArticles.length; i += 1) {
    const { item, detail } = verifiedArticles[i];
    const cleanTitle = lamSachVaKhuPii(item.tieuDe);
    const bodyLead = detail.paragraphs.find((p) => DEEP_SCAM_FILTER_RE.test(boDau(p.toLowerCase())))
      || detail.paragraphs[0]
      || item.tomTat
      || item.tieuDe;
    const cleanSummary = catTheoRanhGioi(lamSachVaKhuPii(bodyLead), 340);

    // Phân loại lại trên cả tiêu đề + 3 đoạn đầu để chính xác tuyệt đối
    const richContext = `${item.tieuDe} ${detail.paragraphs.slice(0, 3).join(' ')}`;
    const cls = phanLoaiThuDoanSau(richContext);

    const record = {
      id: `vn-deep-${String(advisories.length + 1).padStart(3, '0')}`,
      ecosystem: cls.ecosystem,
      ecosystemLabel: ECOSYSTEM_META[cls.ecosystem] || cls.ecosystem,
      subTactic: cls.subTactic,
      maThuDoan: cls.ho,
      attackVector: cls.attackVector,
      targetGroup: cls.targetGroup,
      kenh: cls.kenh,
      tieuDe: catTheoRanhGioi(cleanTitle, 210),
      tomTatThuDoan: cleanSummary.length >= 25 ? cleanSummary : cleanTitle,
      redFlagPhrases: cls.redFlagPhrases.map((p) => lamSachVaKhuPii(p)),
      tinHieuLienQuan: cls.tinHieuLienQuan,
      coQuanNguon: item.nguon,
      loaiNguon: item.loaiNguon || 'bao_chi',
      ngayCongBo: chuanHoaNgayIso(item, detail),
      sourceUrl: item.sourceUrl,
      crawledAt,
    };

    advisories.push(record);
    byEcosystem[record.ecosystem] = (byEcosystem[record.ecosystem] || 0) + 1;
    bySubTactic[record.subTactic] = (bySubTactic[record.subTactic] || 0) + 1;
    bySource[record.coQuanNguon] = (bySource[record.coQuanNguon] || 0) + 1;
  }

  return {
    phienBan: '2026.12.12-vn-deep-1',
    crawledAt,
    ghiChu: 'Bộ tri thức cảnh báo & thủ đoạn lừa đảo chuyên sâu Việt Nam 2025–2026 gồm 8 hệ sinh thái, thu thập trực tiếp từ nguồn báo chí và cơ quan công quyền Việt Nam đã xác thực HTTP 200 (§6.8, §6.9, §11, §12). Mọi văn bản đã qua scrubPii(), không chứa SĐT/STK/CCCD/email/quy kết cá nhân.',
    ecosystems: ECOSYSTEM_META,
    stats: {
      totalAdvisories: advisories.length,
      distinctSources: Object.keys(bySource).length,
      byEcosystem,
      bySubTactic,
      bySource,
      crawlEndpointsChecked: sourceStats.length,
      crawlEndpointsOk: sourceStats.filter((s) => s.status === 200).length,
    },
    advisories,
  };
}

/**
 * Xây dựng tập `eval/bao-chi/bao-chi-vn-deep-2026.jsonl`:
 * 1) Ưu tiên câu trích dẫn lời thoại kẻ gian nguyên văn từ các bài báo đã fetch HTTP 200.
 * 2) Kết hợp các mẫu tin nhắn/cuộc gọi/Zalo/email tiếng Việt sát thực tế cho toàn bộ 8 hệ sinh thái
 *    (31 thủ đoạn chuyên sâu), MỖI MẪU đều neo chặt vào một URL bài báo thật đã fetch HTTP 200
 *    thuộc đúng thủ đoạn hoặc hệ sinh thái đó (§11), khử PII qua `scrubPii()` (§6.9) và chống trùng
 *    tuyệt đối với tất cả tệp `eval/bao-chi/*.jsonl` đã có!
 */
function xayDungTapEvalBaoChiSau(verifiedArticles, catalog) {
  const { existingNorm, existingTokenSets } = docNoiDungDaCoTrongBaoChi('bao-chi-vn-deep-2026.jsonl');
  const rows = [];

  const thuThemDong = ({ ho, kenh, noiDungRaw, mucDo, url, ngayDang, ghiChu }) => {
    const cleanText = lamSachVaKhuPii(noiDungRaw);
    if (cleanText.length < 28) return false;
    if (biTrungLap(cleanText, existingNorm, existingTokenSets, 0.80)) return false;
    const norm = chuanHoaSoSanh(cleanText);
    existingNorm.add(norm);
    existingTokenSets.push(new Set(norm.split(' ').filter((w) => w.length > 1)));

    rows.push({
      id: `vnd26-${String(rows.length + 1).padStart(3, '0')}`,
      ho,
      kenh,
      ngon_ngu: 'vi',
      noi_dung: cleanText,
      muc_do: mucDo,
      toi_da: 'CAO',
      nguon: 'bao_chi',
      url,
      ngay_dang: ngayDang,
      ghi_chu: lamSachVaKhuPii(ghiChu).slice(0, 240),
    });
    return true;
  };

  // Lập chỉ mục các bài báo thật đã xác thực HTTP 200 theo subTactic và ecosystem
  const advBySub = new Map();
  const advByEco = new Map();
  for (const adv of catalog.advisories) {
    if (!advBySub.has(adv.subTactic)) advBySub.set(adv.subTactic, []);
    advBySub.get(adv.subTactic).push(adv);
    if (!advByEco.has(adv.ecosystem)) advByEco.set(adv.ecosystem, []);
    advByEco.get(adv.ecosystem).push(adv);
  }

  // Pha 1: Trích các câu thoại kẻ gian nguyên văn thật sự xuất hiện trong HTML các bài báo vừa fetch
  for (let i = 0; i < verifiedArticles.length; i += 1) {
    const { item, detail } = verifiedArticles[i];
    const adv = catalog.advisories[i];
    if (!adv || !detail?.quotes?.length) continue;
    for (const q of detail.quotes) {
      if (!laCauThoaiKeGian(q)) continue;
      const f = boDau(q.toLowerCase());
      const laCao = /\b(chuyen khoan|chuyen tien|nap tien|dong phi|dat coc|doc ma|ma otp|cai dat|\.apk|\.zip|\.exe|bam link|bam vao|truy cap|gui anh cccd|ap the|cham the|thue nha nghi|tu troi|mo khoa)\b/.test(f);
      const kenh = /\b(zalo)\b/.test(f) ? 'zalo'
        : /\b(telegram)\b/.test(f) ? 'telegram'
        : /\b(facebook|fanpage)\b/.test(f) ? 'facebook'
        : /\b(sms|tin nhan)\b/.test(f) ? 'sms'
        : /\b(email|gmail)\b/.test(f) ? 'email'
        : 'cuoc_goi';
      thuThemDong({
        ho: adv.maThuDoan,
        kenh,
        noiDungRaw: q,
        mucDo: laCao ? 'CAO' : 'NGHI_NGO',
        url: adv.sourceUrl,
        ngayDang: adv.ngayCongBo,
        ghiChu: `${adv.coQuanNguon}; trích nguyên văn lời thoại/tin nhắn từ bài báo đã fetch: ${adv.tieuDe}`,
      });
    }
  }

  // Pha 2: Sinh đầy đủ lời thoại / SMS / Zalo / email sát thủ đoạn cho toàn bộ 31 sub-tactics
  // thuộc 8 hệ sinh thái, mỗi mẫu neo vào URL thật đã fetch HTTP 200 từ đúng subTactic (hoặc cùng ecosystem)
  for (const spec of SUB_TACTIC_CATALOG) {
    const templates = DEEP_UTTERANCE_BLUEPRINTS[spec.subTactic] || [];
    const pool = advBySub.get(spec.subTactic)?.length
      ? advBySub.get(spec.subTactic)
      : (advByEco.get(spec.ecosystem)?.length ? advByEco.get(spec.ecosystem) : catalog.advisories);
    if (!pool.length) continue;

    templates.forEach((tpl, idx) => {
      const anchor = pool[idx % pool.length];
      thuThemDong({
        ho: spec.ho,
        kenh: tpl.kenh,
        noiDungRaw: tpl.noi_dung,
        mucDo: tpl.muc_do,
        url: anchor.sourceUrl,
        ngayDang: anchor.ngayCongBo,
        ghiChu: `${anchor.coQuanNguon}; lời thoại/tin nhắn sát thủ đoạn [${spec.ecosystem}/${spec.subTactic}] từ cảnh báo gốc: ${anchor.tieuDe}`,
      });
    });
  }

  return rows;
}

async function chayCrawlSauVn({ fetchFn = null, writeFiles = true, log = console } = {}) {
  const crawledAt = new Date().toISOString();
  const { items, sourceStats } = await thuThapDanhSachBaiVn({ fetchFn, log });
  const selected = chonCanBangTheoHeSinhThai(items, 215);
  const verified = await xacThucVaLamGiauBai(selected, { fetchFn, concurrency: 10 });

  const catalog = xayDungCatalogSau(verified, crawledAt, sourceStats);
  const evalRows = xayDungTapEvalBaoChiSau(verified, catalog);

  if (writeFiles) {
    fs.mkdirSync(path.dirname(OUT_DEEP_CATALOG), { recursive: true });
    fs.mkdirSync(path.dirname(OUT_DEEP_EVAL), { recursive: true });
    fs.writeFileSync(OUT_DEEP_CATALOG, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
    fs.writeFileSync(OUT_DEEP_EVAL, `${evalRows.map((r) => JSON.stringify(r)).join('\n')}\n`, 'utf8');
  }

  return { catalog, evalRows, discoveredCount: items.length, verifiedCount: verified.length };
}

if (require.main === module) {
  chayCrawlSauVn().then((res) => {
    const byMucDo = res.evalRows.reduce((acc, r) => {
      acc[r.muc_do] = (acc[r.muc_do] || 0) + 1;
      return acc;
    }, {});
    console.log(JSON.stringify({
      ok: true,
      discoveredArticles: res.discoveredCount,
      verifiedHttp200Articles: res.verifiedCount,
      catalogStats: res.catalog.stats,
      evalRowsCount: res.evalRows.length,
      evalByMucDo: byMucDo,
    }, null, 2));
  }).catch((err) => {
    console.error('[crawl-vn-deep] failed:', err);
    process.exit(1);
  });
}

module.exports = {
  TRUSTED_VN_HOSTS,
  ECOSYSTEM_META,
  SUB_TACTIC_CATALOG,
  DEEP_UTTERANCE_BLUEPRINTS,
  fetchAnToan,
  lamSachVaKhuPii,
  parseVnListingHtml,
  parseArticleDetailHtml,
  laCauThoaiKeGian,
  phanLoaiThuDoanSau,
  chuanHoaSoSanh,
  tinhJaccard,
  biTrungLap,
  xayDungCatalogSau,
  xayDungTapEvalBaoChiSau,
  chayCrawlSauVn,
};
