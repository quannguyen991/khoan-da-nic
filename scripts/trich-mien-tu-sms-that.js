'use strict';
/**
 * TRÍCH TÊN MIỀN PHISHING TỪ KHO SMS THẬT ĐÃ CRAWL.
 *
 *   node scripts/trich-mien-tu-sms-that.js
 *
 * Đọc  backend/data/real-sms-vn-2026.json  (tin lừa đảo thật, tiếng Việt)
 *      backend/data/real-sms-en-global.json (CHỈ nguồn Smishing_Dataset)
 * Ghi  backend/data/phishing-domains-sms-that.json
 *
 * ⚠️ CHỈ LẤY URL VIẾT RÕ (có `http(s)://` hoặc `www.`). Tin SMS không dấu, không cách
 * sau dấu chấm, nên "tri.Co mot cach" hay "khac.Do la" trông y hệt tên miền. Lấy nhầm
 * một tên miền vô hại vào bộ lọc DNS Android là chặn nhầm trang của người dùng.
 *
 * ⚠️ KHÔNG LẤY UCI SMSSpamCollection. Đó là spam quảng cáo Anh năm 2005 (nhạc chuông,
 * thi nhắn tin), lẫn cả tên miền thương hiệu thật như orange.co.uk. Spam không phải
 * phishing, và bộ lọc này chặn ở tầng DNS.
 *
 * ⚠️ LOẠI: allowlist chính thức · tên miền chính chủ trong url-analyzer · link rút gọn ·
 * gốc nền tảng dùng chung · mọi tên miền (kể cả tên miền cha) từng xuất hiện trong tin
 * LÀNH của cùng kho. Thà sót một tên miền lừa đảo còn hơn chặn nhầm trang thật.
 *
 * ⚠️ RÒ RỈ ĐO LƯỜNG. `eval/du-lieu-mo/` lấy mẫu từ chính hai kho này. Con số bắt được
 * nhờ danh sách này trên `du-lieu-mo` là đo TRONG MẪU — không được đưa lên slide như năng
 * lực của bộ luật. Đo 19/12/2026 (luật 1.6.13): bật danh sách → bắt 424/1.296 tin lừa thật;
 * tắt danh sách (cả đường tra máy chủ lẫn hash) → 246/1.296, đúng bằng trước khi nối. Toàn bộ
 * phần tăng là trong mẫu. Danh sách vẫn có giá trị thật khi chạy: đó là tên miền lừa đảo có thật.
 */

const fs = require('node:fs');
const path = require('node:path');
const { chuanHoaTenMien, laAllowlist, cacMienUngVien } = require('../backend/src/detect/blocklist-bloom');
const { layRegistrableDomain, THUONG_HIEU, RUT_GON } = require('../backend/src/analysis/url-analyzer');
const { SHARED_PLATFORM_ROOTS, EXCLUDED_BENIGN_OR_TEST } = require('./crawl-scam-intel');

const GOC = path.join(__dirname, '..');
const DATA = path.join(GOC, 'backend', 'data');
const RA = path.join(DATA, 'phishing-domains-sms-that.json');

const NGUON_EN_DUOC_LAY = new Set(['shaghayegh-hp/Smishing_Dataset']);
const RE_URL_RO = /(?:https?:\/\/\s?|(?<![a-z0-9.-])www\.)([a-z0-9][a-z0-9.-]*\.[a-z]{2,})/gi;

const MIEN_CHINH_CHU = new Set(THUONG_HIEU.flatMap((t) => t.domains || []));

/** Link rút gọn / deeplink / gốc hosting mà RUT_GON và SHARED_PLATFORM_ROOTS chưa có. */
const NEN_TANG_BO_SUNG = new Set([
  'fb.me', 'app.link', 'onelink.me', 'me2.do', 'ead.me', 'jmp.su', 'e.vg', 'exe.it', 'go.link',
  'onlinehome.us', 'myclickfunnels.com', 'blob.core.windows.net', 'duckdns.org', '000webhostapp.com',
  'herokuapp.com', 'wixsite.com', 'softr.app',
]);

/** Gốc blogspot theo mã nước (blogspot.de, blogspot.sg…) là nền tảng dùng chung. */
const laGocBlogspot = (reg) => /^blogspot\.[a-z.]+$/.test(reg);

/**
 * Tên thương hiệu ngân hàng + đuôi .vn trơn (vietcombank.vn, techcombank.vn): tin lừa nhắc
 * tới, nhưng rất có thể chính ngân hàng giữ tên miền này. Không đủ bằng chứng để chặn DNS.
 */
const RE_THUONG_HIEU_VN_TRON = /^(?:vietcombank|techcombank|vietinbank|bidv|agribank|sacombank|mbbank|vpbank|acb|tpbank|vib|shb|msb|hdbank|ocb|seabank|eximbank|momo|zalopay|viettel|vinaphone|mobifone)\.vn$/;

/** Hậu tố cấp hai (ccSLD): "com.bd", "io.vn" không phải tên miền của ai cả. */
const RE_HAU_TO_CAP_HAI = /^(?:com|net|org|co|gov|edu|ac|io|id|biz|info|name|or|ne|go|mil|int|pro|web|my)\.[a-z]{2}$/;

/**
 * TLD phải có thật. Lấy tập TLD từ chính kho phishing đã crawl (9.700+ tên miền, nhiều nguồn)
 * cộng một nhóm phổ biến. "kubet.napthuong" là chữ dính chấm, không phải tên miền.
 */
const TLD_HOP_LE = (() => {
  const t = new Set(['com', 'net', 'org', 'info', 'biz', 'vn', 'us', 'uk', 'me', 'co', 'io', 'top', 'xyz',
    'vip', 'cc', 'online', 'site', 'shop', 'store', 'club', 'live', 'app', 'link', 'click', 'cf', 'ml', 'tk', 'ga', 'gq']);
  try {
    const c = JSON.parse(fs.readFileSync(path.join(DATA, 'phishing-domains-crawled.json'), 'utf8'));
    for (const d of c.domains || []) t.add(String(d).split('.').pop());
  } catch { /* thiếu tệp thì dùng nhóm phổ biến */ }
  return t;
})();

/**
 * Kho Smishing tiếng Anh nhắc cả tên miền THẬT của thương hiệu bị giả mạo (gloworld.com,
 * mtnnow.com, olx.com). Với tin tiếng Anh chỉ giữ tên miền có HÌNH DẠNG nhái: gạch nối, chữ
 * số, hoặc TLD không phải .com/.net/.org. Tên miền .com trơn thì thà bỏ sót.
 */
const RE_HINH_DANG_NHAI = /[-\d]/;
const TLD_TRON = new Set(['com', 'net', 'org', 'co.uk', 'com.au']);

function trichHost(text) {
  const ra = [];
  for (const m of String(text || '').matchAll(RE_URL_RO)) {
    const raw = m[0].toLowerCase().startsWith('www.') ? `www.${m[1]}` : m[1];
    const d = chuanHoaTenMien(raw.replace(/^www\./, ''));
    if (d) ra.push(d);
  }
  return ra;
}

function laMienLoai(d) {
  const reg = layRegistrableDomain(d);
  if (!reg || reg === d.split('.').slice(-1)[0]) return true;
  if (laAllowlist(d)) return true;
  if (MIEN_CHINH_CHU.has(reg) || MIEN_CHINH_CHU.has(d)) return true;
  if (RUT_GON.has(reg)) return true;
  // Gốc nền tảng dùng chung: giữ subdomain cụ thể, bỏ chính cái gốc.
  if (SHARED_PLATFORM_ROOTS.has(d)) return true;
  if (NEN_TANG_BO_SUNG.has(d) || laGocBlogspot(d)) return true;
  if (RE_THUONG_HIEU_VN_TRON.test(reg)) return true;
  if (/(^|\.)blogspot\.[a-z.]+$/.test(d) && !/^[^.]+\.blogspot\./.test(d)) return true;
  if (RE_HAU_TO_CAP_HAI.test(d) || RE_HAU_TO_CAP_HAI.test(reg)) return true;
  if (!TLD_HOP_LE.has(d.split('.').pop())) return true;
  if (EXCLUDED_BENIGN_OR_TEST.has(d) || EXCLUDED_BENIGN_OR_TEST.has(reg)) return true;
  if (/\.(?:gov|edu|mil)(?:\.[a-z]{2})?$/.test(d)) return true;
  return false;
}

function trich() {
  const vn = JSON.parse(fs.readFileSync(path.join(DATA, 'real-sms-vn-2026.json'), 'utf8'));
  const en = JSON.parse(fs.readFileSync(path.join(DATA, 'real-sms-en-global.json'), 'utf8'));
  const banGhi = [
    ...vn.records.map((r) => ({ ...r, ngonNgu: 'vi' })),
    ...en.records.filter((r) => NGUON_EN_DUOC_LAY.has(r.source)).map((r) => ({ ...r, ngonNgu: 'en' })),
  ];

  // Mọi tên miền + tên miền cha xuất hiện trong tin LÀNH → không bao giờ vào danh sách.
  const lanh = new Set();
  for (const r of banGhi) {
    if (r.label !== 'benign') continue;
    for (const d of trichHost(r.text)) for (const c of cacMienUngVien(d)) lanh.add(c);
  }

  const dem = new Map();
  let biLoai = 0;
  for (const r of banGhi) {
    if (r.label !== 'scam') continue;
    for (const d of trichHost(r.text)) {
      const reg = layRegistrableDomain(d);
      const vaoLanh = cacMienUngVien(d).some((c) => lanh.has(c));
      if (laMienLoai(d) || vaoLanh) { biLoai += 1; continue; }
      if (r.ngonNgu === 'en') {
        const duoi = reg.split('.').slice(1).join('.');
        const nhan = reg.split('.')[0];
        if (TLD_TRON.has(duoi) && !RE_HINH_DANG_NHAI.test(nhan)) { biLoai += 1; continue; }
      }
      // Subdomain trên nền tảng dùng chung giữ nguyên host; còn lại khoá theo tên miền đăng ký.
      const khoa = (SHARED_PLATFORM_ROOTS.has(reg) || NEN_TANG_BO_SUNG.has(reg) || laGocBlogspot(reg)) ? d : reg;
      const cu = dem.get(khoa) || { mien: khoa, soTin: 0, ngonNgu: new Set(), ho: new Set() };
      cu.soTin += 1;
      cu.ngonNgu.add(r.ngonNgu);
      if (r.ho) cu.ho.add(r.ho);
      dem.set(khoa, cu);
    }
  }

  const entries = [...dem.values()]
    .map((e) => ({ mien: e.mien, soTin: e.soTin, ngonNgu: [...e.ngonNgu].sort(), ho: [...e.ho].sort() }))
    .sort((a, b) => a.mien.localeCompare(b.mien));

  return {
    phienBan: '2026.12.19+1',
    taoLuc: new Date().toISOString().slice(0, 10),
    policyNote: 'Tên miền trích từ URL viết rõ trong tin lừa đảo/smishing THẬT (real-sms-vn-2026, Smishing_Dataset). '
      + 'Không mở các URL này (§6.8). Đã loại allowlist, tên miền chính chủ, link rút gọn, gốc nền tảng dùng chung '
      + 'và mọi tên miền xuất hiện trong tin lành cùng kho. Không chứa nội dung tin nhắn, không chứa số điện thoại.',
    nguon: ['trannguyenthaituan/vietnamese_sms_dataset (CC BY 4.0)', 'shaghayegh-hp/Smishing_Dataset'],
    canhBaoDoLuong: 'eval/du-lieu-mo lấy từ cùng kho — số bắt được nhờ danh sách này trên du-lieu-mo là đo trong mẫu.',
    soLuotBiLoai: biLoai,
    tongSo: entries.length,
    domains: entries.map((e) => e.mien),
    entries,
  };
}

if (require.main === module) {
  const kq = trich();
  fs.writeFileSync(RA, `${JSON.stringify(kq, null, 2)}\n`, 'utf8');
  console.log(`[sms-that] ${kq.tongSo} tên miền → ${path.relative(GOC, RA)} (loại ${kq.soLuotBiLoai} lượt)`);
}

module.exports = { trich, trichHost, laMienLoai };
