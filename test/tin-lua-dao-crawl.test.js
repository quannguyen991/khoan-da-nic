'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const TLD = require('../backend/src/tin-lua-dao');
const { boDau } = require('../backend/src/analysis/context-builder');
const { laTinHieu } = require('../backend/src/analysis/signal-registry');
const {
  laAllowlist,
  taoBoLocNhoGon,
  taoBoKhopHash,
} = require('../backend/src/detect/blocklist-bloom');
const CRAWL = require('../scripts/crawl-scam-intel');

const ROOT = path.join(__dirname, '..');

test('tin-lua-dao.js mở rộng nguồn VN/EN sống và nhận diện thủ đoạn 2025-2026 không báo nhầm §11', () => {
  assert.ok(TLD.NGUON.length >= 24, `NGUON cần >= 24 nguồn VN, hiện có ${TLD.NGUON.length}`);
  assert.ok(TLD.NGUON_EN.length >= 15, `NGUON_EN cần >= 15 nguồn EN, hiện có ${TLD.NGUON_EN.length}`);

  for (const list of [TLD.NGUON, TLD.NGUON_EN]) {
    const names = list.map((n) => n.ten);
    assert.strictEqual(new Set(names).size, names.length, 'tên nguồn không được trùng');
    for (const n of list) {
      assert.match(n.rss, /^https:\/\//);
      assert.match(n.sourceUrl, /^https:\/\//);
    }
  }

  const khopVi = (s) => TLD.LA_TIN_LUA_DAO.test(boDau(s.toLowerCase()));
  for (const viScam of [
    'Cảnh giác chiêu bắt cóc online ép sinh viên tự cách ly gọi tiền chuộc',
    'Chiêu nhận nhầm tiền qua tài khoản để ép vay nặng lãi',
    'Giả shipper gọi báo chuyển nhầm hội viên trừ tiền hàng tháng',
    'Cảnh báo thủ đoạn quishing dán mã QR giả chiếm đoạt tài khoản',
    'Chiêu trò chạm NFC đọc trộm dữ liệu thẻ để rút tiền',
    'Lừa đảo hỗ trợ lấy lại tiền bị treo trên mạng',
    'Bẫy lừa tình cảm qua ứng dụng hẹn hò dụ đầu tư tiền số',
    'Phòng vé giả và vé concert giả nở rộ dịp lễ',
    'Đường dây lừa đảo sở hữu kỳ nghỉ du lịch quy mô lớn',
    'Cảnh báo lừa đảo XKLĐ thu tiền cọc rồi bỏ trốn',
    'Doanh nghiệp thiệt hại vì lừa đảo BEC giả mạo sếp gửi email',
  ]) {
    assert.ok(khopVi(viScam), `LA_TIN_LUA_DAO phải khớp: ${viScam}`);
  }

  for (const viLanh of [
    'Ba công an hiến máu cứu phạm nhân qua nguy kịch',
    'Lực lượng huấn luyện chó bẹc giê nghiệp vụ biên phòng',
    'Nông dân lắp béc phun sương tưới cây tiết kiệm nước',
    'Apple mở rộng tính năng chip NFC cho thanh toán không chạm',
    'Người dân nhận nhầm xe máy tại bãi giữ xe siêu thị',
  ]) {
    assert.ok(!khopVi(viLanh), `LA_TIN_LUA_DAO không được báo nhầm: ${viLanh}`);
  }

  const khopEn = (s) => TLD.LA_TIN_LUA_DAO_EN.test(boDau(s.toLowerCase()));
  for (const enScam of [
    'FBI warns of pig butchering romance crypto traps',
    'New E-ZPass unpaid toll scam smishing texts target drivers',
    'Fake Geek Squad auto-renewal invoice and tax refund quishing surge',
    'WhatsApp task scam lures victims with easy review commissions',
    'Attackers deploy malicious extension for bank impersonation',
    'ClickFix fake captcha and fake update lures spread infostealer',
    'FTC scam alert warns seniors of bank imposter scams',
  ]) {
    assert.ok(khopEn(enScam), `LA_TIN_LUA_DAO_EN phải khớp: ${enScam}`);
  }

  for (const enLanh of [
    'Police brass band performs autumn charity concert downtown',
    'Central bank discusses quarterly interest rate outlook',
  ]) {
    assert.ok(!khopEn(enLanh), `LA_TIN_LUA_DAO_EN không được báo nhầm: ${enLanh}`);
  }
});

test('crawl-scam-intel parsers, lọc miền phishing & bảo vệ §6.8 / §6.9 hoạt động đúng offline', async () => {
  // 1. Parser TinNhiemMang & BoCongAn
  const tnHtml = `
    <a href="https://tinnhiemmang.vn/danh-cho-to-chuc">Tín nhiệm mạng Dành cho tổ chức Xem chi tiết</a>
    <a href="https://tinnhiemmang.vn/canh-bao-thu-doan-bat-coc-online-2026">CẢNH BÁO THỦ ĐOẠN BẮT CÓC ONLINE CHIẾM ĐOẠT TÀI SẢN</a>
  `;
  const tnItems = CRAWL.parseTinNhiemMangHtml(tnHtml);
  assert.strictEqual(tnItems.length, 1);
  assert.strictEqual(tnItems[0].nguon, 'TinNhiemMang.vn (NCSC)');

  const bcaHtml = `
    <a href="/bai-viet/hoi-nghi-tong-ket-nam-2026-111">Hội nghị tổng kết công tác năm 2026</a>
    <a href="/bai-viet/canh-bao-thu-doan-lua-dao-gia-danh-cong-an-222">Cảnh báo thủ đoạn lừa đảo giả danh Công an chiếm đoạt tài sản 12/12/2026</a>
  `;
  const bcaItems = CRAWL.parseBoconganHtml(bcaHtml);
  assert.strictEqual(bcaItems.length, 1);
  assert.strictEqual(bcaItems[0].sourceUrl, 'https://bocongan.gov.vn/bai-viet/canh-bao-thu-doan-lua-dao-gia-danh-cong-an-222');

  const ftcHtml = `
    <article class="node--1"><div class="node__content">
      <h3><a href="https://consumer.ftc.gov/consumer-alerts/2026/12/family-dollar-shoppers-refund"><span>Family Dollar shoppers: You may be eligible to receive money</span></a></h3>
      <time datetime="2026-12-03T14:40:00Z">December 3, 2026</time>
      <div class="field--name-body"><div class="field__item">Store overcharged prices on items at checkout.</div></div>
    </div></article>
    <article class="node--2"><div class="node__content">
      <h3><a href="/consumer-alerts/2026/11/watch-out-bank-imposter-scams"><span>Watch out for bank imposter scams asking for gift cards</span></a></h3>
      <time datetime="2026-11-20T10:00:00Z">November 20, 2026</time>
      <div class="field--name-body"><div class="field__item">Scammers pretend to be bank fraud investigators.</div></div>
    </div></article>
  `;
  const ftcItems = CRAWL.parseFtcConsumerAlertsHtml(ftcHtml);
  assert.strictEqual(ftcItems.length, 1);
  assert.strictEqual(ftcItems[0].nguon, 'FTC Consumer Alerts');
  assert.strictEqual(ftcItems[0].sourceUrl, 'https://consumer.ftc.gov/consumer-alerts/2026/11/watch-out-bank-imposter-scams');

  // 2. Article content parser & PII scrubber
  const artHtml = `
    <html><head><meta property="article:published_time" content="2026-12-12T08:00:00Z"></head>
    <body>
      <nav><p>We use some essential cookies to make this website work.</p></nav>
      <p>Kẻ gian giả danh công an gọi tới bị can Nguyễn Văn Thử (45 tuổi, trú tại tổ dân phố Số 5, P.An Dương), số điện thoại 0912345678, yêu cầu chuyển tiền tới STK 19031234567890 và đọc mã OTP là 482913.</p>
    </body></html>
  `;
  const parsed = CRAWL.parseArticleContentHtml(artHtml);
  assert.strictEqual(parsed.ngayDang, '2026-12-12');
  assert.strictEqual(parsed.paragraphs.length, 1);
  const cleanText = CRAWL.lamSachVaKhuPii(parsed.paragraphs[0]);
  assert.ok(!cleanText.includes('0912345678'));
  assert.ok(!cleanText.includes('19031234567890'));
  assert.ok(!cleanText.includes('482913'));
  assert.ok(!cleanText.includes('Nguyễn Văn Thử'));

  // 3. Phishing domain cleaner: loại bỏ allowlist, .gov, amiprotected.it, IP, shared root
  const feedSample = [
    '# Harmless filtering test: amiprotected.it',
    'https://amiprotected.it/',
    'https://www.amiprotected.it/login',
    'https://bidvest.co.ke/',
    'https://vietcombank.com.vn/login',
    'https://dichvucong.gov.vn/',
    'http://192.168.1.50/admin',
    'https://vercel.app/',
    'https://evil-verify-wallet.vercel.app/secret?email=victim@gmail.com',
    'https://secure-login-vcb-update.top/auth?token=abc',
    '0.0.0.0 fake-shopee-promo.top # BlocklistProject hosts format',
    '127.0.0.1 vietcombank-xacthuc.top',
  ].join('\n');
  const parsedDomains = CRAWL.parsePhishingFeedText(feedSample, 'UnitFeed');
  assert.deepStrictEqual(
    parsedDomains.map((d) => [d.kind, d.domain]),
    [
      ['sharedSubdomain', 'evil-verify-wallet.vercel.app'],
      ['standalone', 'secure-login-vcb-update.top'],
      ['standalone', 'fake-shopee-promo.top'],
      ['standalone', 'vietcombank-xacthuc.top'],
    ],
  );

  // 3b. JSON threat-intel feeds (MetaMask blacklist-only, Polkadot deny-only, ScamSniffer array)
  const mmParsed = CRAWL.parsePhishingFeedText(JSON.stringify({
    whitelist: ['metamask.io', 'benign-partner.org'],
    fuzzylist: ['etherscan.io'],
    blacklist: ['metamask-airdrop-claim.top', 'wallet-connect-sync.pages.dev'],
  }), 'MetaMask Eth-Phishing-Detect', { jsonField: 'blacklist' });
  assert.deepStrictEqual(
    mmParsed.map((d) => [d.kind, d.domain]),
    [
      ['standalone', 'metamask-airdrop-claim.top'],
      ['sharedSubdomain', 'wallet-connect-sync.pages.dev'],
    ],
  );

  const ssParsed = CRAWL.parsePhishingFeedText(JSON.stringify([
    'claim-drop-web3.xyz',
    'ethereum.org',
    'drainer-mint.vercel.app',
  ]), 'ScamSniffer');
  assert.deepStrictEqual(
    ssParsed.map((d) => [d.kind, d.domain]),
    [
      ['standalone', 'claim-drop-web3.xyz'],
      ['sharedSubdomain', 'drainer-mint.vercel.app'],
    ],
  );

  const dotParsed = CRAWL.parsePhishingFeedText(JSON.stringify({
    allow: ['polkadot.network', 'github.io'],
    deny: ['polkadot-reward-claim.top'],
  }), 'Polkadot Phishing', { jsonField: 'deny' });
  assert.deepStrictEqual(
    dotParsed.map((d) => [d.kind, d.domain]),
    [['standalone', 'polkadot-reward-claim.top']],
  );

  for (const trueBrand of [
    'vietcombank-xacthuc.top',
    'vneid-capnhat.vn',
    'appleid-verify-secure.com',
    'bidv-smartbanking-login.top',
  ]) {
    assert.ok(CRAWL.PRIORITY_BRAND_RE.test(trueBrand), `PRIORITY_BRAND_RE phải khớp ${trueBrand}`);
  }
  for (const falseBrand of [
    'acbedmedical.com',
    'applewatchafib.com',
    'abc.hanu.vn',
    'bidvest.co.ke',
  ]) {
    assert.ok(!CRAWL.PRIORITY_BRAND_RE.test(falseBrand), `PRIORITY_BRAND_RE không được khớp nhầm ${falseBrand}`);
  }

  // 4. §6.8 Guard trong fetchAnToan
  await assert.rejects(
    () => CRAWL.fetchAnToan('https://evil-phishing-target.top/login', { fetchFn: async () => { throw new Error('must_not_call'); } }),
    /untrusted_crawl_host/,
  );
  await assert.rejects(
    () => CRAWL.fetchAnToan('https://openphish.com/feed.txt', {
      fetchFn: async () => ({
        ok: false,
        status: 302,
        headers: { get: () => 'https://attacker-untrusted.top/payload' },
      }),
    }),
    /untrusted_crawl_host/,
  );
});

test('tệp dữ liệu đã crawl trên đĩa đạt chuẩn §6.9, §11, §12 và tương thích blocklist-bloom / eval', () => {
  const catalogPath = path.join(ROOT, 'backend', 'data', 'threats-crawled-catalog.json');
  const domainsPath = path.join(ROOT, 'backend', 'data', 'phishing-domains-crawled.json');
  const evalViPath = path.join(ROOT, 'eval', 'bao-chi', 'bao-chi-12-12-2026.jsonl');
  const evalEnPath = path.join(ROOT, 'eval', 'bao-chi', 'bao-chi-intl-12-12-2026.jsonl');

  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  assert.ok(Array.isArray(catalog.advisories) && catalog.advisories.length >= 150, `Cần >= 150 advisories, có ${catalog.advisories?.length}`);
  for (const adv of catalog.advisories) {
    assert.ok(adv.id && adv.tieuDe && adv.tomTatThuDoan);
    assert.ok(adv.coQuanNguon && /^https:\/\//.test(adv.sourceUrl), `§11 thiếu nguồn/URL: ${adv.id}`);
    assert.match(adv.ngayCongBo, /^\d{4}-\d{2}-\d{2}$/);
    for (const sig of adv.tinHieuLienQuan || []) {
      assert.ok(laTinHieu(sig), `tín hiệu không hợp lệ ${sig} ở ${adv.id}`);
    }
    assert.ok(!/(?:0|\+84)(?:3|5|7|8|9)\d{8}/.test(adv.tomTatThuDoan), `lộ SĐT ở ${adv.id}`);
  }

  const phish = JSON.parse(fs.readFileSync(domainsPath, 'utf8'));
  assert.strictEqual(phish.phienBan, '2026.12.18+5');
  assert.ok(Array.isArray(phish.domains) && phish.domains.length >= 6000, `Cần >= 6000 domains, có ${phish.domains?.length}`);
  assert.ok(
    Array.isArray(phish.subdomainsOnSharedHosts) && phish.subdomainsOnSharedHosts.length >= 800,
    `Cần >= 800 shared subdomains, có ${phish.subdomainsOnSharedHosts?.length}`,
  );
  const distinctDomainSources = new Set((phish.entries || []).map((e) => e.source).filter(Boolean));
  assert.ok(distinctDomainSources.size >= 10, `Cần đa dạng >= 10 nguồn domain, có ${distinctDomainSources.size}`);
  for (const d of phish.domains) {
    assert.ok(!laAllowlist(d), `lọt allowlist vào domains: ${d}`);
    assert.ok(!CRAWL.EXCLUDED_BENIGN_OR_TEST.has(d), `lọt tên miền test/nền tảng: ${d}`);
    assert.ok(!CRAWL.SHARED_PLATFORM_ROOTS.has(d), `lọt root hosting: ${d}`);
    assert.ok(!/(?:^|[.-])bidvest(?:[.-]|$)/i.test(d), `lọt bidvest vào domains: ${d}`);
    assert.ok(!/\.(?:gov|edu|mil)(?:\.[a-z]{2})?$/.test(d), `lọt .gov/.edu/.mil vào domains: ${d}`);
    assert.ok(!/[/?#]/.test(d), `chứa path/query: ${d}`);
    assert.ok(!/^(?:0{6,}|\d+\.\d+\.)/.test(d), `nhiễu IP/000000: ${d}`);
  }
  for (const sd of phish.subdomainsOnSharedHosts) {
    assert.ok(!laAllowlist(sd), `lọt allowlist vào sharedSubdomains: ${sd}`);
    assert.ok(!CRAWL.SHARED_PLATFORM_ROOTS.has(sd), `lọt root hosting vào sharedSubdomains: ${sd}`);
    assert.ok(!/(?:^|[.-])bidvest(?:[.-]|$)/i.test(sd), `lọt bidvest vào sharedSubdomains: ${sd}`);
    assert.ok(!/[/?#]/.test(sd), `sharedSubdomain chứa path/query: ${sd}`);
  }

  // Kiểm tra file thống kê chỉ báo phishing-indicators-2026.json
  const indicatorsPath = path.join(ROOT, 'backend', 'data', 'phishing-indicators-2026.json');
  const indicators = JSON.parse(fs.readFileSync(indicatorsPath, 'utf8'));
  assert.strictEqual(indicators.phienBan, '2026.12.18+5');
  assert.ok(indicators.corpusStats.liveFeedCount >= 10, `Cần >= 10 live feeds HTTP 200, có ${indicators.corpusStats.liveFeedCount}`);
  assert.ok(indicators.corpusStats.totalRawCandidatesScanned >= 500000);
  assert.ok(Array.isArray(indicators.topAbusedStandaloneTlds) && indicators.topAbusedStandaloneTlds.length >= 20);
  assert.ok(Array.isArray(indicators.topImpersonatedBrands) && indicators.topImpersonatedBrands.length >= 15);
  assert.ok(Array.isArray(indicators.recurringPhishingTokens) && indicators.recurringPhishingTokens.length >= 20);
  assert.ok(indicators.cryptoDrainerPatterns && indicators.cryptoDrainerPatterns.totalScanned >= 100000);

  // Nạp thử 7500 tên miền vào bộ lọc Bloom offline
  const goiBloom = taoBoLocNhoGon(phish.domains.slice(0, 7500), { phienBan: '2026.12.18+5' });
  const matcher = taoBoKhopHash(goiBloom);
  assert.strictEqual(matcher.kiemTra(phish.domains[0]).khopChacChan, true);
  assert.strictEqual(matcher.kiemTra('vietcombank.com.vn').khopChacChan, false);

  const seenIds = new Set();
  let totalEvalRows = 0;
  for (const [filePath, lang] of [[evalViPath, 'vi'], [evalEnPath, 'en']]) {
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/).filter((l) => l.trim());
    assert.ok(lines.length >= 25, `${path.basename(filePath)} phải có >= 25 dòng, có ${lines.length}`);
    totalEvalRows += lines.length;
    for (const line of lines) {
      const row = JSON.parse(line);
      for (const reqField of ['id', 'ho', 'kenh', 'ngon_ngu', 'noi_dung', 'muc_do', 'toi_da', 'nguon']) {
        assert.ok(row[reqField] !== undefined && row[reqField] !== '', `thiếu ${reqField} ở ${row.id}`);
      }
      assert.strictEqual(row.ngon_ngu, lang);
      assert.ok(!seenIds.has(row.id), `trùng id ${row.id}`);
      seenIds.add(row.id);
      assert.match(row.url, /^https:\/\//);
      assert.match(row.ngay_dang, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(!/(?:0|\+84)(?:3|5|7|8|9)\d{8}/.test(row.noi_dung), `lộ SĐT ở ${row.id}`);
      assert.ok(!/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(row.noi_dung), `lộ email ở ${row.id}`);
    }
  }
  assert.ok(totalEvalRows >= 140, `Tổng số dòng eval 12-12-2026 cần >= 140, hiện có ${totalEvalRows}`);
});
