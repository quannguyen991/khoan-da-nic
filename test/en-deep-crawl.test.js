'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const { laTinHieu } = require('../backend/src/analysis/signal-registry');
const CRAWL = require('../scripts/crawl-en-deep');

const ROOT = path.join(__dirname, '..');
const ADVISORIES_PATH = path.join(ROOT, 'backend', 'data', 'en-scams-deep-2026.json');
const EVAL_PATH = path.join(ROOT, 'eval', 'bao-chi', 'bao-chi-en-deep-2026.jsonl');
const BAO_CHI_DIR = path.join(ROOT, 'eval', 'bao-chi');

const LEAK_PHONE_US_RE = /(?<!\w)(?:\+?1[-.\s]?)?(?:\(\d{3}\)|\d{3})[-.\s]\d{3}[-.\s]\d{4}(?!\w)/;
const LEAK_PHONE_VN_RE = /(?:0|\+84)(?:3|5|7|8|9)\d{8}/;
const LEAK_EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
const LEAK_SSN_RE = /\b\d{3}-\d{2}-\d{4}\b/;
const LEAK_WALLET_RE = /\b(?:0x[a-fA-F0-9]{40}|bc1[a-z0-9]{25,62})\b/i;

test('crawl-en-deep §6.8 safe-host guard blocks untrusted hosts, HTTP, auth URLs, and bad redirects offline', async () => {
  await assert.rejects(
    () => CRAWL.fetchAnToanEn('https://evil-ezpass-toll-pay.top/pay', {
      fetchFn: async () => { throw new Error('must_not_fetch_untrusted'); },
    }),
    /untrusted_crawl_host/,
  );

  await assert.rejects(
    () => CRAWL.fetchAnToanEn('http://consumer.ftc.gov/consumer-alerts', {
      fetchFn: async () => { throw new Error('must_not_fetch_http'); },
    }),
    /disallowed_scheme_or_auth/,
  );

  await assert.rejects(
    () => CRAWL.fetchAnToanEn('https://user:pass@consumer.ftc.gov/consumer-alerts', {
      fetchFn: async () => { throw new Error('must_not_fetch_auth'); },
    }),
    /disallowed_scheme_or_auth/,
  );

  await assert.rejects(
    () => CRAWL.fetchAnToanEn('https://consumer.ftc.gov/redirect-test', {
      fetchFn: async () => ({
        ok: false,
        status: 302,
        headers: { get: () => 'https://attacker-drainer.xyz/steal' },
      }),
    }),
    /untrusted_crawl_host/,
  );
});

test('crawl-en-deep §6.9/§11/§12 scrubber removes phones, vanity numbers, emails, SSNs, crypto wallets, URLs, and safe claims', () => {
  const dirty = [
    'Call Geek Squad at (888) 555-0199 or 1-800-MEDICARE or 0300 123 2040.',
    'Email claims@fake-refund.com with SSN 123-45-6789 and wallet 0xAbCdEf0123456789aBcDeF0123456789AbCdEf01.',
    'Click https://fake-toll-pay.xyz/bill — this transfer is 100% safe.',
  ].join(' ');

  const clean = CRAWL.scrubEnText(dirty);
  assert.ok(!LEAK_PHONE_US_RE.test(clean), `US phone leaked: ${clean}`);
  assert.ok(!/1-800-MEDICARE/i.test(clean), `vanity toll-free leaked: ${clean}`);
  assert.ok(!/0300 123 2040/.test(clean), `UK phone leaked: ${clean}`);
  assert.ok(!LEAK_EMAIL_RE.test(clean), `email leaked: ${clean}`);
  assert.ok(!LEAK_SSN_RE.test(clean), `SSN leaked: ${clean}`);
  assert.ok(!LEAK_WALLET_RE.test(clean), `wallet leaked: ${clean}`);
  assert.ok(!/fake-toll-pay\.xyz/i.test(clean), `URL leaked: ${clean}`);
  assert.ok(!/100%\s*safe/i.test(clean), `§11 safe claim leaked: ${clean}`);
});

test('crawl-en-deep offline HTML parsers and 8-ecosystem classifier work cleanly with valid laTinHieu() IDs', () => {
  const ftcHtml = `
    <article><div class="node__content">
      <h3><a href="/consumer-alerts/2026/05/unpaid-toll-text-scam"><span>Watch out for unpaid toll text scams</span></a></h3>
      <time datetime="2026-05-12T10:00:00Z">May 12, 2026</time>
      <div class="field--name-body">Scammers send fake E-ZPass texts demanding urgent payment.</div>
    </div></article>
  `;
  const ftc = CRAWL.parseFtcConsumerAlertsHtml(ftcHtml);
  assert.strictEqual(ftc.length, 1);
  assert.strictEqual(ftc[0].lienKet, 'https://consumer.ftc.gov/consumer-alerts/2026/05/unpaid-toll-text-scam');

  const mbHtml = `
    <a href="https://www.malwarebytes.com/blog/news/2026/05/fake-claude-search-results-lure-mac-users-into-clickfix-attack">ClickFix</a>
    <a href="https://www.malwarebytes.com/blog/scams/2026/05">Month archive only</a>
  `;
  const mb = CRAWL.parseMalwarebytesIndexHtml(mbHtml);
  assert.strictEqual(mb.length, 1);
  assert.strictEqual(mb[0].lienKet, 'https://www.malwarebytes.com/blog/news/2026/05/fake-claude-search-results-lure-mac-users-into-clickfix-attack');

  const csaHtml = `{"path":"/alerts-and-advisories/advisories/ad-2026-013"}`;
  const csa = CRAWL.parseCsaSgAdvisoriesHtml(csaHtml);
  assert.strictEqual(csa.length, 1);
  assert.strictEqual(csa[0].lienKet, 'https://www.csa.gov.sg/alerts-and-advisories/advisories/ad-2026-013');

  const samples = [
    ['Wrong-number SMS pig butchering crypto investment trap', 'Scammers groom victims via wrong number text into USDT liquidity mining.', 'pig_butchering_crypto'],
    ['E-ZPass unpaid toll smishing text wave', 'Text claims overdue road toll balance with urgent payment link.', 'toll_postal_smishing'],
    ['Fake Geek Squad auto-renewal callback scam', 'Email asks victim to call support and install AnyDesk remote access.', 'tech_support_callback'],
    ['Gold bar courier and Bitcoin ATM government imposter scam', 'Caller impersonates FTC agent ordering victim to buy gold bars for a courier.', 'gov_courier_atm_imposter'],
    ['ClickFix fake CAPTCHA Win+R PowerShell infostealer', 'Page tells users to press Win+R and run mshta PowerShell script.', 'clickfix_meeting_malware'],
    ['AI voice clone grandpa bail scam', 'Scammer uses cloned voice claiming grandson is arrested and needs wire transfer.', 'ai_voice_deepfake_sextortion'],
    ['WhatsApp task optimization review scam', 'Recruiters ask victims to deposit crypto to unlock product review commissions.', 'task_job_mule'],
    ['Quishing QR code stickers on parking meters', 'Fake QR stickers steal credit card details on spoofed payment site.', 'recovery_payment_web3_quishing_travel'],
  ];

  for (const [title, body, expectedEco] of samples) {
    const cls = CRAWL.classifyEnDeep(title, body, 'https://consumer.ftc.gov/test', 'US');
    assert.strictEqual(cls.ecosystem, expectedEco, `expected ${expectedEco}, got ${cls.ecosystem} for "${title}"`);
    assert.ok(cls.tinHieuLienQuan.length >= 1, `missing signals for "${title}"`);
    for (const sig of cls.tinHieuLienQuan) {
      assert.ok(laTinHieu(sig), `invalid signal ID ${sig}`);
    }
  }

  // Dedup check
  const n1 = CRAWL.normalizeForDedup('Your E-ZPass toll balance is overdue! Pay immediately at [LINK].');
  const n2 = CRAWL.normalizeForDedup('Your E-ZPass toll balance is overdue, pay immediately at [LINK]!');
  assert.ok(CRAWL.tokenJaccard(n1, n2) >= 0.9);
  assert.strictEqual(CRAWL.isDuplicateText(n2, [n1], 0.72), true);
});

test('on-disk backend/data/en-scams-deep-2026.json meets schema, §6.8/§6.9/§11/§12, 8-ecosystem & signal contracts', () => {
  assert.ok(fs.existsSync(ADVISORIES_PATH), `Missing ${ADVISORIES_PATH}`);
  const data = JSON.parse(fs.readFileSync(ADVISORIES_PATH, 'utf8'));
  assert.ok(Array.isArray(data.advisories), 'advisories must be an array');
  assert.ok(
    data.advisories.length >= 120,
    `Expected >= 120 deeply structured EN advisories, got ${data.advisories.length}`,
  );

  const seenIds = new Set();
  const seenEcosystems = new Set();
  const seenRegions = new Set();

  for (const adv of data.advisories) {
    assert.ok(adv.id && !seenIds.has(adv.id), `duplicate or missing id: ${adv.id}`);
    seenIds.add(adv.id);

    assert.strictEqual(adv.ngonNgu, 'en', `ngonNgu must be en for ${adv.id}`);
    assert.ok(['US', 'UK', 'AU', 'SG', 'CA', 'EU', 'GLOBAL'].includes(adv.region), `invalid region ${adv.region} at ${adv.id}`);
    seenRegions.add(adv.region);

    assert.ok(CRAWL.ECOSYSTEMS.includes(adv.ecosystem), `invalid ecosystem ${adv.ecosystem} at ${adv.id}`);
    seenEcosystems.add(adv.ecosystem);

    assert.ok(adv.ho && adv.attackVector && adv.coQuanNguon, `missing taxonomy/source at ${adv.id}`);
    assert.ok(Array.isArray(adv.channels) && adv.channels.length >= 1, `missing channels at ${adv.id}`);
    assert.ok(Array.isArray(adv.redFlagPhrases) && adv.redFlagPhrases.length >= 1, `missing redFlagPhrases at ${adv.id}`);
    assert.ok(Array.isArray(adv.tinHieuLienQuan) && adv.tinHieuLienQuan.length >= 1, `missing signals at ${adv.id}`);
    for (const sig of adv.tinHieuLienQuan) {
      assert.ok(laTinHieu(sig), `invalid laTinHieu() "${sig}" at ${adv.id}`);
    }

    assert.match(adv.ngayCongBo, /^\d{4}-\d{2}-\d{2}$/, `invalid ngayCongBo at ${adv.id}`);
    assert.match(adv.sourceUrl, /^https:\/\//, `§11 non-HTTPS sourceUrl at ${adv.id}`);
    const host = new URL(adv.sourceUrl).hostname.toLowerCase();
    assert.ok(CRAWL.TRUSTED_EN_CRAWL_HOSTS.has(host), `§6.8 untrusted sourceUrl host ${host} at ${adv.id}`);

    const textBlob = `${adv.tieuDe} ${adv.tomTatThuDoan}`;
    assert.ok(!LEAK_PHONE_US_RE.test(textBlob), `US phone leak at ${adv.id}: ${textBlob}`);
    assert.ok(!LEAK_PHONE_VN_RE.test(textBlob), `VN phone leak at ${adv.id}`);
    assert.ok(!LEAK_EMAIL_RE.test(textBlob), `email leak at ${adv.id}: ${textBlob}`);
    assert.ok(!LEAK_SSN_RE.test(textBlob), `SSN leak at ${adv.id}`);
    assert.ok(!LEAK_WALLET_RE.test(textBlob), `wallet leak at ${adv.id}`);
    assert.ok(!/\b(100%\s*safe|completely safe|hoàn toàn an toàn)\b/i.test(textBlob), `§11 safe claim at ${adv.id}`);
  }

  // Every one of the 8 required international ecosystems must be represented
  for (const eco of CRAWL.ECOSYSTEMS) {
    assert.ok(seenEcosystems.has(eco), `Missing required ecosystem in en-scams-deep-2026.json: ${eco}`);
  }
  assert.ok(seenRegions.size >= 5, `Expected >= 5 regions (US/UK/AU/SG/CA/GLOBAL), got ${[...seenRegions].join(', ')}`);
});

test('on-disk eval/bao-chi/bao-chi-en-deep-2026.jsonl is bo-danh-gia compatible, PII-clean, verified-URL, and deduplicated', () => {
  assert.ok(fs.existsSync(EVAL_PATH), `Missing ${EVAL_PATH}`);
  const lines = fs.readFileSync(EVAL_PATH, 'utf8').split(/\r?\n/).filter((l) => l.trim());
  assert.ok(lines.length >= 150, `Expected >= 150 EN eval rows, got ${lines.length}`);

  // Load existing eval/bao-chi/*.jsonl for cross-file dedup & ID uniqueness checks
  const legacyRows = CRAWL.loadExistingBaoChiRows(BAO_CHI_DIR, 'bao-chi-en-deep-2026.jsonl');
  const legacyIds = new Set(legacyRows.map((r) => r.id));
  const legacyNorms = legacyRows.map((r) => r.norm).filter(Boolean);

  const seenIds = new Set();
  const seenNorms = [];
  const REQUIRED = ['id', 'ho', 'kenh', 'ngon_ngu', 'noi_dung', 'muc_do', 'toi_da', 'nguon', 'url', 'ngay_dang', 'ghi_chu'];

  for (const line of lines) {
    const row = JSON.parse(line);
    for (const field of REQUIRED) {
      assert.ok(row[field] !== undefined && row[field] !== '', `missing ${field} at ${row.id}`);
    }
    assert.strictEqual(row.ngon_ngu, 'en', `ngon_ngu must be en at ${row.id}`);
    assert.strictEqual(row.nguon, 'bao_chi', `nguon must be bao_chi at ${row.id}`);
    assert.ok(['CAO', 'NGHI_NGO'].includes(row.muc_do), `invalid muc_do ${row.muc_do} at ${row.id}`);
    assert.strictEqual(row.toi_da, 'CAO', `toi_da must be CAO at ${row.id}`);

    assert.ok(!seenIds.has(row.id) && !legacyIds.has(row.id), `duplicate id ${row.id}`);
    seenIds.add(row.id);

    assert.match(row.url, /^https:\/\//, `§11 non-HTTPS url at ${row.id}`);
    const host = new URL(row.url).hostname.toLowerCase();
    assert.ok(CRAWL.TRUSTED_EN_CRAWL_HOSTS.has(host), `§6.8 untrusted url host ${host} at ${row.id}`);
    assert.match(row.ngay_dang, /^\d{4}-\d{2}-\d{2}$/, `invalid ngay_dang at ${row.id}`);

    assert.ok(row.noi_dung.length >= 35, `noi_dung too short at ${row.id}`);
    assert.ok(!LEAK_PHONE_US_RE.test(row.noi_dung), `US phone leak at ${row.id}: ${row.noi_dung}`);
    assert.ok(!LEAK_PHONE_VN_RE.test(row.noi_dung), `VN phone leak at ${row.id}`);
    assert.ok(!LEAK_EMAIL_RE.test(row.noi_dung), `email leak at ${row.id}: ${row.noi_dung}`);
    assert.ok(!LEAK_SSN_RE.test(row.noi_dung), `SSN leak at ${row.id}`);
    assert.ok(!LEAK_WALLET_RE.test(row.noi_dung), `wallet leak at ${row.id}`);
    assert.ok(!/\b(100%\s*safe|completely safe|hoàn toàn an toàn)\b/i.test(row.noi_dung), `§11 safe claim at ${row.id}`);

    const norm = CRAWL.normalizeForDedup(row.noi_dung);
    for (const prev of seenNorms) {
      assert.ok(CRAWL.tokenJaccard(norm, prev) < 0.8, `intra-file duplicate at ${row.id}`);
    }
    for (const leg of legacyNorms) {
      assert.ok(CRAWL.tokenJaccard(norm, leg) < 0.8, `duplicate vs existing eval/bao-chi at ${row.id}`);
    }
    seenNorms.push(norm);
  }
});
