(function (root) {
  'use strict';

  const ALLOWLIST_DOMAINS = [
    'gov.vn', 'chinhphu.vn', 'dichvucong.gov.vn', 'bocongan.gov.vn', 'csgt.vn',
    'gdt.gov.vn', 'thuedientu.gdt.gov.vn', 'baohiemxahoi.gov.vn', 'vneid.gov.vn',
    'evn.com.vn', 'evnhanoi.vn', 'evnspc.vn',
    'vietcombank.com.vn', 'bidv.com.vn', 'vietinbank.vn', 'agribank.com.vn',
    'techcombank.com.vn', 'mbbank.com.vn', 'vpbank.com.vn', 'acb.com.vn',
    'tpbank.vn', 'sacombank.com.vn', 'hdbank.com.vn', 'vib.com.vn',
    'msb.com.vn', 'ocb.com.vn', 'shb.com.vn', 'seabank.com.vn',
    'momo.vn', 'zalopay.vn', 'vnpay.vn', 'viettelmoney.vn',
    'vietnampost.vn', 'vnpost.vn', 'viettelpost.com.vn', 'ghn.vn', 'ghtk.vn', 'shopee.vn',
  ];

  const RISKY_TLDS = new Set([
    'top', 'xyz', 'vip', 'icu', 'buzz', 'click', 'link', 'tk', 'ml', 'ga', 'cf', 'gq', 'loan',
    'rest', 'cyou', 'shop', 'online', 'site', 'website', 'space', 'fun', 'live', 'work',
    'monster', 'quest', 'sbs', 'cfd', 'bond', 'pro', 'store', 'life', 'help', 'asia',
  ]);

  const SHORTENERS = new Set([
    'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'cutt.ly',
    'rebrand.ly', 'ow.ly', 'shorturl.at', 's.net.vn', 'bom.so', 'by.com.vn',
  ]);

  const IMPERSONATION_KEYWORDS = [
    'bocongan', 'congan', 'canhsat', 'vienkiemsat', 'toaan',
    'dichvucong', 'vneid', 'vssid', 'bhxh', 'etax', 'cucthue', 'tongcucthue', 'phatnguoi',
    'dienluc', 'vietnampost', 'vietpost', 'vnpost', 'viettelpost',
    'vietcombank', 'bidv', 'vietinbank', 'agribank', 'techcombank',
    'mbbank', 'vpbank', 'sacombank', 'tpbank', 'hdbank', 'seabank',
    'momopay', 'zalopay', 'vnpay', 'viettelmoney',
  ];

  const COMPOUND_SUFFIXES = [
    'xacthuc', 'baomat', 'capnhat', 'hoanthue', 'phatnguoi', 'tracuuphat',
    'dichvucong', 'sinhtrachoc', 'online', 'gov', 'vn',
  ];

  function boDau(s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase();
  }

  function laAllowlist(host) {
    const h = String(host || '').trim().toLowerCase().replace(/\.+$/, '');
    if (!h) return false;
    return ALLOWLIST_DOMAINS.some((a) => h === a || h.endsWith('.' + a));
  }

  function kiemTraTenMien(host) {
    const h = String(host || '').trim().toLowerCase().replace(/\.+$/, '');
    if (!h || laAllowlist(h)) return { dangNgo: false, lyDo: null };
    if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(h)) {
      return { dangNgo: true, lyDo: 'Địa chỉ IP thuần thay vì tên miền chính thức' };
    }
    if (h.includes('xn--')) {
      return { dangNgo: true, lyDo: 'Tên miền chứa ký tự mã hóa quốc tế (punycode)' };
    }
    if (SHORTENERS.has(h)) {
      return { dangNgo: true, lyDo: 'Đường link rút gọn che giấu đích đến thật' };
    }
    const parts = h.split('.');
    const tld = parts[parts.length - 1] || '';
    const flat = h.replace(/[-_]/g, '');
    for (const kw of IMPERSONATION_KEYWORDS) {
      if (flat.includes(kw)) {
        if (RISKY_TLDS.has(tld)) {
          return { dangNgo: true, lyDo: `Tên miền đuôi .${tld} chứa từ khóa mạo danh (${kw})` };
        }
        if (kw === 'dichvucong' && flat.includes('gov')) {
          return { dangNgo: true, lyDo: 'Tên miền ghép giả dạng cổng dịch vụ công (.gov.vn thật chỉ kết thúc bằng .gov.vn)' };
        }
        if (COMPOUND_SUFFIXES.some((sf) => flat.includes(kw + sf) || flat.includes(sf + kw))) {
          return { dangNgo: true, lyDo: `Tên miền ghép mạo danh thương hiệu (${kw})` };
        }
      }
    }
    return { dangNgo: false, lyDo: null };
  }

  function kiemTraVanBan(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return { coDauHieu: false, lyDo: [] };
    const kd = boDau(text);
    const lyDo = [];

    const urlRe = /(?:^|[\s(\[<"':])(?:https?:\/\/)?((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24})(\/[^\s<>"')\]]*)?/gi;
    let m;
    while ((m = urlRe.exec(text)) !== null) {
      const host = (m[1] || '').toLowerCase();
      const full = (m[0] || '').toLowerCase();
      if (/\.apk(\?|#|$)/i.test(full)) {
        lyDo.push('Chứa đường dẫn tải tệp cài đặt .apk ngoài kho chính thức');
      }
      const domRes = kiemTraTenMien(host);
      if (domRes.dangNgo && domRes.lyDo) {
        lyDo.push(`${host}: ${domRes.lyDo}`);
      }
    }

    const coMa = /\b(otp|ma xac thuc|ma xac nhan|mat khau|ma pin|ma cvv)\b/i.test(kd);
    const coEp = /\b(doc ma|gui ma|nhap ma|cung cap|xac thuc|ngay|khan cap|ngay lap tuc|phong toa|khoi to|tam giu)\b/i.test(kd);
    const coBiMat = /\b(giu bi mat|dung noi voi ai|khong bao gia dinh|khong duoc ke)\b/i.test(kd);
    const coCaiApp = /(?:^|\s|\.)apk\b|\b(anydesk|teamviewer|ultraview|rustdesk|quyen tro nang|chia se man hinh|file apk)\b/i.test(kd);

    if (coMa && coEp && !/\b(khong chia se|tuyet doi khong|khong cung cap)\b/i.test(kd)) {
      lyDo.push('Nhắc mã OTP/mật khẩu kèm yêu cầu gửi hoặc thúc ép');
    }
    if (coCaiApp) {
      lyDo.push('Nhắc cài ứng dụng điều khiển từ xa, tệp APK hoặc bật quyền Trợ năng');
    }
    if (coBiMat) {
      lyDo.push('Yêu cầu giữ bí mật, không báo với người thân');
    }

    const uniq = Array.from(new Set(lyDo));
    return { coDauHieu: uniq.length > 0, lyDo: uniq };
  }

  const api = { ALLOWLIST_DOMAINS, laAllowlist, kiemTraTenMien, kiemTraVanBan };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.KhoanDaTang0 = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
