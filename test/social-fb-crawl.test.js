'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const CRAWL = require('../scripts/crawl-fb-community-news');
const { scrubPii } = require('../backend/src/mau-that-anonymizer');
const { laTinHieu } = require('../backend/src/analysis/signal-registry');
const { analyze } = require('../backend/src/analysis/pipeline');
const B = require('../eval/lib/bo-danh-gia');

const ROOT = path.join(__dirname, '..');
const CATALOG_PATH = path.join(ROOT, 'backend', 'data', 'social-news-scams-2026-12.json');
const EVAL_BC_PATH = path.join(ROOT, 'eval', 'bao-chi', 'bao-chi-social-news-2026-12.jsonl');
const EVAL_FB_PATH = path.join(ROOT, 'eval', 'thu-doan-2026', 'scam-facebook-social-2026.jsonl');

const REQUIRED_FIELDS = ['id', 'ho', 'kenh', 'ngon_ngu', 'noi_dung', 'muc_do', 'toi_da', 'nguon'];
const RE_VN_PHONE = /(?<![\d.])(?:\+?84|0)(?:3|5|7|8|9)\d{7,9}\b/;
const RE_US_PHONE = /(?<![\d.])(?:\+1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/;
const RE_EMAIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const RE_CCCD = /(?<!\d)0\d{11}(?!\d)/;

function readJsonl(filePath) {
  return fs.readFileSync(filePath, 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));
}

function tokenize(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter(Boolean),
  );
}

function jaccard(a, b) {
  let inter = 0;
  for (const w of a) if (b.has(w)) inter += 1;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

test('crawl-fb-community-news.js: offline §6.8 allowlist, §6.9/§12 scrubber & social scam classifier', async () => {
  await assert.rejects(
    () => CRAWL.fetchSafe('https://www.facebook.com/groups/chothuephongtro', {
      fetchFn: async () => { throw new Error('must_not_fetch_facebook_login'); },
    }),
    /untrusted_crawl_host/,
  );
  await assert.rejects(
    () => CRAWL.fetchSafe('https://evil-meta-subprofile.top/appeal', {
      fetchFn: async () => { throw new Error('must_not_fetch_phishing'); },
    }),
    /untrusted_crawl_host/,
  );
  await assert.rejects(
    () => CRAWL.fetchSafe('http://vnexpress.net/phap-luat.rss', {
      fetchFn: async () => { throw new Error('must_not_fetch_http'); },
    }),
    /disallowed_scheme_or_auth/,
  );
  await assert.rejects(
    () => CRAWL.fetchSafe('https://tinnhiemmang.vn/canh-bao-lua-dao', {
      fetchFn: async () => ({
        ok: false,
        status: 302,
        headers: { get: () => 'https://bad-dropper.xyz/payload.apk' },
        body: { cancel: async () => {} },
      }),
    }),
    /untrusted_crawl_host/,
  );

  const dirty = 'User u/scam_victim or @helper_99 called 0912345678 / +1 (415) 555-0192, email test@example.com, CCCD 079091001234, wallet 0x1234567890abcdef1234567890abcdef12345678; hứa an toàn.';
  const clean = CRAWL.scrubSocialText(dirty);
  assert.equal(RE_VN_PHONE.test(clean), false, `leaked VN phone: ${clean}`);
  assert.equal(RE_US_PHONE.test(clean), false, `leaked US phone: ${clean}`);
  assert.equal(RE_EMAIL.test(clean), false, `leaked email: ${clean}`);
  assert.equal(RE_CCCD.test(clean), false, `leaked CCCD: ${clean}`);
  assert.ok(!clean.includes('u/scam_victim'), 'must mask reddit handle');
  assert.ok(!clean.includes('@helper_99'), 'must mask social handle');
  assert.ok(!/\ban toàn\b/i.test(clean), 'must not emit An toàn label');

  const clsMeta = CRAWL.classifySocialScam('Cảnh báo thủ đoạn xóa trang cá nhân phụ (Sub-profile) trên Facebook', '', 'https://sggp.org.vn/a.html');
  assert.equal(clsMeta.tacticFamily, 'meta_subprofile_support_phishing');
  assert.equal(clsMeta.channel, 'facebook_group');
  for (const sig of clsMeta.signals) assert.ok(laTinHieu(sig), `invalid signal ${sig}`);

  const clsMkt = CRAWL.classifySocialScam('Zelle Business Account upgrade scam on Facebook Marketplace courier', '', 'https://consumer.ftc.gov/a');
  assert.equal(clsMkt.tacticFamily, 'marketplace_zelle_payid_courier');
  assert.equal(clsMkt.language, 'en');
  for (const sig of clsMkt.signals) assert.ok(laTinHieu(sig), `invalid signal ${sig}`);
});

test('backend/data/social-news-scams-2026-12.json & bao-chi-social-news-2026-12.jsonl: valid §11 URLs, signals & 0 PII', () => {
  assert.ok(fs.existsSync(CATALOG_PATH), 'missing social-news-scams-2026-12.json');
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  assert.ok(Array.isArray(catalog.advisories) && catalog.advisories.length >= 120, `expected >= 120 advisories, got ${catalog.advisories?.length}`);

  const urls = new Set();
  const langs = new Set();
  for (const adv of catalog.advisories) {
    assert.ok(adv.sourceUrl && adv.sourceUrl.startsWith('https://'), `${adv.id}: non-https URL`);
    assert.ok(CRAWL.isTrustedSocialNewsUrl(adv.sourceUrl), `${adv.id}: untrusted URL ${adv.sourceUrl}`);
    assert.ok(!urls.has(adv.sourceUrl), `${adv.id}: duplicate sourceUrl`);
    urls.add(adv.sourceUrl);
    assert.ok(Array.isArray(adv.signals) && adv.signals.length >= 2, `${adv.id}: missing signals`);
    for (const s of adv.signals) assert.ok(laTinHieu(s), `${adv.id}: invalid signal ${s}`);
    const pii = scrubPii(`${adv.tieuDe}. ${adv.tomTatThuDoan}`, { preserveUrls: true });
    assert.deepEqual(pii.maskedTypes, [], `${adv.id}: PII leaked (${pii.maskedTypes.join(',')})`);
    assert.ok(!/^(?:An toàn|Safe)$/i.test(adv.tieuDe));
    langs.add(adv.language);
  }
  assert.ok(langs.has('vi') && langs.has('en'), `expected bilingual VI + EN advisories, got ${[...langs].join(',')}`);

  assert.ok(fs.existsSync(EVAL_BC_PATH), 'missing bao-chi-social-news-2026-12.jsonl');
  const bcRows = readJsonl(EVAL_BC_PATH);
  assert.ok(bcRows.length >= 40, `expected >= 40 crawled bao-chi rows, got ${bcRows.length}`);
  for (const r of bcRows) {
    assert.equal(r.nguon, 'bao_chi');
    assert.ok(r.url && CRAWL.isTrustedSocialNewsUrl(r.url), `${r.id}: invalid url ${r.url}`);
    const pii = scrubPii(r.noi_dung, { preserveUrls: true });
    assert.deepEqual(pii.maskedTypes, [], `${r.id}: PII leaked`);
  }
});

test('eval/thu-doan-2026/scam-facebook-social-2026.jsonl: 150 rows, 0 PII, <0.8 overlap, >=92% recall & 0/30 FP', () => {
  assert.ok(fs.existsSync(EVAL_FB_PATH), 'missing scam-facebook-social-2026.jsonl');
  const rows = readJsonl(EVAL_FB_PATH);
  assert.equal(rows.length, 150);

  const ids = new Set();
  const toks = [];
  let scamTot = 0;
  let scamHit = 0;
  let benTot = 0;

  for (const r of rows) {
    for (const f of REQUIRED_FIELDS) {
      assert.ok(r[f] !== undefined && r[f] !== null && String(r[f]).trim() !== '', `${r.id}: missing ${f}`);
    }
    assert.ok(!ids.has(r.id), `duplicate id ${r.id}`);
    ids.add(r.id);
    assert.notEqual(r.nguon, 'that');
    const pii = scrubPii(r.noi_dung, { preserveUrls: true });
    assert.deepEqual(pii.maskedTypes, [], `${r.id}: scrubPii flagged ${pii.maskedTypes.join(',')}`);
    assert.equal(RE_VN_PHONE.test(r.noi_dung), false, `${r.id}: raw VN phone`);
    assert.equal(RE_US_PHONE.test(r.noi_dung), false, `${r.id}: raw US phone`);
    assert.equal(RE_EMAIL.test(r.noi_dung), false, `${r.id}: raw email`);
    assert.equal(RE_CCCD.test(r.noi_dung), false, `${r.id}: raw CCCD`);

    const tok = tokenize(r.noi_dung);
    for (const prev of toks) {
      assert.ok(jaccard(tok, prev.tokens) < 0.8, `intra overlap >= 0.8 between ${r.id} and ${prev.id}`);
    }
    toks.push({ id: r.id, tokens: tok });

    const res = analyze({ vanBan: r.noi_dung });
    if (r.toi_da === 'CHUA_THAY') {
      benTot += 1;
      assert.equal(res.nhan, 'CHUA_THAY', `${r.id}: benign FP -> ${res.nhan} (${res.maLyDo.join(',')})`);
    } else {
      scamTot += 1;
      if (res.nhan !== 'CHUA_THAY') scamHit += 1;
    }
  }

  assert.equal(benTot, 30);
  assert.equal(scamTot, 120);
  const recall = scamHit / scamTot;
  assert.ok(recall >= 0.92, `expected >= 92% recall on social scams, got ${(recall * 100).toFixed(1)}% (${scamHit}/${scamTot})`);

  // Cross-file dedup check against other files in eval/thu-doan-2026 & eval/mo-rong
  for (const dir of ['thu-doan-2026', 'mo-rong']) {
    const fullDir = path.join(ROOT, 'eval', dir);
    for (const f of fs.readdirSync(fullDir).filter((x) => x.endsWith('.jsonl'))) {
      if (f === 'scam-facebook-social-2026.jsonl') continue;
      for (const other of readJsonl(path.join(fullDir, f))) {
        assert.notEqual(ids.has(other.id), true, `ID collision with ${dir}/${f}: ${other.id}`);
        const ot = tokenize(other.noi_dung);
        for (const cur of toks) {
          assert.ok(jaccard(cur.tokens, ot) < 0.8, `cross overlap >= 0.8 between ${cur.id} and ${other.id} (${dir}/${f})`);
        }
      }
    }
  }

  const suite = B.napDataset(path.join(ROOT, 'eval', 'thu-doan-2026'));
  assert.deepEqual(suite.loi, []);
});
