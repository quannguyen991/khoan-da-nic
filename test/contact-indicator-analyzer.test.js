'use strict';
/**
 * Kiểm tra bộ phân tích dấu hiệu liên hệ lừa đảo offline (`contact-indicator-analyzer.js`),
 * tích hợp vào `pipeline.js` & `tang-0.js`, và tuân thủ §6.8 / §4.2 / 0-FP quy chuẩn.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { phanTichLienHe, napTriThucLienHe } = require('../backend/src/analysis/contact-indicator-analyzer');
const { analyze } = require('../backend/src/analysis/pipeline');
const { analyze: detectTier0 } = require('../backend/src/detect');
const { laTinHieu } = require('../backend/src/analysis/signal-registry');

const ROOT = path.join(__dirname, '..');

test('§6.8 — contact-indicator-analyzer.js chạy 100% offline, không gọi mạng và crawler khóa host', () => {
  const src = fs.readFileSync(
    path.join(ROOT, 'backend', 'src', 'analysis', 'contact-indicator-analyzer.js'),
    'utf8',
  );
  for (const forbidden of ['fetch(', 'http.get', 'https.get', 'axios', 'net.connect']) {
    assert.equal(src.includes(forbidden), false, `§6.8 vi phạm: chứa ${forbidden}`);
  }
  assert.equal(/\bdns\./.test(src), false, '§6.8 vi phạm: chứa dns.');

  const crawlerSrc = fs.readFileSync(
    path.join(ROOT, 'scripts', 'crawl-contact-indicators.js'),
    'utf8',
  );
  assert.match(crawlerSrc, /TRUSTED_CONTACT_HOSTS/);
  assert.match(crawlerSrc, /https:/);
});

test('napTriThucLienHe() nạp >= 100,000 disposable email domains & contact scam patterns cục bộ', () => {
  const kb = napTriThucLienHe();
  assert.ok(kb.disposableSet.size >= 100000, `Expected >= 100k disposable domains, got ${kb.disposableSet.size}`);
  assert.ok(kb.freeSet.has('gmail.com'));
  assert.ok(kb.riskyTldSet.has('xyz'));
  assert.ok(Array.isArray(kb.patterns.spoofedBrandnames) && kb.patterns.spoofedBrandnames.length >= 5);
});

test('phanTichLienHe() bắt đúng disposable/risky-TLD email, freemail mạo danh, VoIP, toll-free callback & brandname giả', () => {
  const cases = [
    {
      name: 'disposable email domain',
      text: 'Please submit your KYC passport scan via verify@mailinator.com immediately.',
      expectedIds: ['WEB_BRAND_DOMAIN_MISMATCH'],
    },
    {
      name: 'risky-TLD email domain',
      text: 'Lien he bo phan ho tro: support@bank-check.xyz de xac minh tai khoan.',
      expectedIds: ['WEB_BRAND_DOMAIN_MISMATCH'],
    },
    {
      name: 'freemail mạo danh cơ quan thuế',
      text: 'Chi cục Thuế thông báo hoàn thuế: gửi biên lai về cucthue.hoanthue@gmail.com ngay hôm nay.',
      expectedIds: ['WEB_BRAND_DOMAIN_MISMATCH', 'ID_AUTHORITY_IMPERSONATION'],
    },
    {
      name: 'freemail mạo danh ngân hàng',
      text: 'Tài khoản bị tạm khóa, liên hệ gấp vietcombank.cskh@yahoo.com để xác minh.',
      expectedIds: ['WEB_BRAND_DOMAIN_MISMATCH', 'ID_BANK_IMPERSONATION'],
    },
    {
      name: 'freemail mạo danh Meta/Facebook support',
      text: 'Meta Business alert: contact meta.support247@outlook.com within 24 hours to appeal.',
      expectedIds: ['WEB_BRAND_DOMAIN_MISMATCH', 'ID_TECH_SUPPORT_IMPERSONATION'],
    },
    {
      name: 'đầu số quốc tế / VoIP rủi ro kèm bối cảnh điều tra/chuyển khoản',
      text: 'Cơ quan công an điều tra yêu cầu chuyển khoản xác minh hoặc gọi ngay +855 96123456.',
      expectedIds: ['WEB_POPUP_SUPPORT_NUMBER', 'ID_AUTHORITY_IMPERSONATION'],
    },
    {
      name: 'hóa đơn callback toll-free PayPal',
      text: 'PayPal Notification: Your account has been billed $823.00 for BTC purchase. Call 1-888-555-0199 immediately to dispute.',
      expectedIds: ['WEB_POPUP_SUPPORT_NUMBER', 'ID_BANK_IMPERSONATION'],
    },
    {
      name: 'SMS brandname giả mạo ký tự',
      text: 'Tin nhan tu V1etcombank thong bao tai khoan dang bi tam giu.',
      expectedIds: ['WEB_BRAND_DOMAIN_MISMATCH'],
    },
  ];

  for (const c of cases) {
    const sigs = phanTichLienHe(c.text);
    const ids = new Set(sigs.map((s) => s.id));
    for (const s of sigs) {
      assert.ok(laTinHieu(s.id), `§4.2 tín hiệu lạ: ${s.id}`);
      assert.equal(s.state, 'present');
    }
    for (const exp of c.expectedIds) {
      assert.ok(ids.has(exp), `${c.name}: thiếu ${exp}, nhận [${[...ids].join(', ')}]`);
    }
  }
});

test('phanTichLienHe() giữ 0 FP trên email cá nhân bình thường, miền .gov.vn, ngân hàng thật và bài cảnh báo', () => {
  const benign = [
    'Mọi thắc mắc liên hệ bộ phận hỗ trợ chính thức: support@vietcombank.com.vn hoặc dichvucong@chinhphu.gov.vn.',
    'Gửi giúp chị bản kế hoạch họp thứ 2 qua email first.name@gmail.com và creator@gmail.com nhé.',
    'Bạn mình gửi ảnh du lịch qua metal.fan@gmail.com và minh.nguyen@gmail.com lúc sáng.',
    'Tối mai anh từ Phnom Penh bay về, cần đón ở sân bay gọi số +855 23999111 giúp anh nha.',
    'Cảnh giác với các email tự xưng cucthue.hoanthue@gmail.com đòi phí hoàn thuế — tuyệt đối không chuyển tiền.',
    'Scam alert: PayPal will never call or ask you to call 1-888-555-0199 for an $823 invoice.',
  ];

  for (const text of benign) {
    const sigs = phanTichLienHe(text);
    assert.deepEqual(sigs, [], `Báo nhầm (FP) cho câu lành: ${text}`);
  }
});

test('tích hợp pipeline.analyze() và Tầng 0 (R4 / R9) phát hiện đúng dấu hiệu liên hệ', () => {
  const out = analyze({
    vanBan: 'PayPal Notification: Your account has been billed $823.00. Contact paypal.verify@mailinator.com or call 1-888-555-0199 immediately to dispute.',
    kenh: 'email',
    ngonNgu: 'en',
  });
  const sigIds = out.maLyDo || (out.signals || []).map((s) => s.id);
  assert.ok(sigIds.includes('WEB_BRAND_DOMAIN_MISMATCH'), `pipeline thiếu WEB_BRAND_DOMAIN_MISMATCH (${sigIds.join(',')})`);
  assert.ok(sigIds.includes('WEB_POPUP_SUPPORT_NUMBER'), `pipeline thiếu WEB_POPUP_SUPPORT_NUMBER (${sigIds.join(',')})`);

  const t0R4 = detectTier0({
    nguon: 'sms',
    nguoiGui: 'ThongBao',
    noiDung: 'Xac minh ho so ngay qua support@scam-verify.xyz de khong bi khoa.',
  });
  assert.ok((t0R4.luatKhopVoi || []).includes('R4'), `Tầng 0 R4 phải bắt email .xyz (${JSON.stringify(t0R4.luatKhopVoi)})`);

  const t0R9 = detectTier0({
    nguon: 'sms',
    nguoiGui: '+85596123456',
    noiDung: 'Toi o Cuc Thue yeu cau anh xac minh ho so nop phat ngay.',
  });
  assert.ok((t0R9.luatKhopVoi || []).includes('R9'), `Tầng 0 R9 phải bắt +855 xưng danh (${JSON.stringify(t0R9.luatKhopVoi)})`);
});
