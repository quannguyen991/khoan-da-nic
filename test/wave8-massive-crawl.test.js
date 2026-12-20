'use strict';
/**
 * Kiểm định Wave 8 — OTP SMS 10K, cuộc gọi lừa đảo 8 lớp (3K), social engineering convos,
 * Aura Nazario + Nigerian 419 emails, 24.000 tên miền mới (Discord/Dogino/HaGeZi Fake/RomainMarcoux)
 * và cảnh báo SEC/IC3/CCCS/Kaspersky/báo chí kinh tế VN.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const CRAWL = require('../scripts/crawl-wave8-massive');
const { laAllowlist } = require('../backend/src/detect/blocklist-bloom');
const B = require('../eval/lib/bo-danh-gia');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'backend', 'data');
const INDEX_PATH = path.join(DATA_DIR, 'scam-knowledge-index.json');

const RE_VN_PHONE = /(?<![\d.])(?:\+?84|0)(?:3|5|7|8|9)\d{7,9}\b/;
const RE_EMAIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const RE_CCCD = /(?<!\d)0\d{11}(?!\d)/;

test('§6.8 / §6.9 — crawl-wave8-massive.js khóa allowlist HTTPS và khử PII/SSN sạch', () => {
  assert.equal(CRAWL.isTrustedWave8Url('https://raw.githubusercontent.com/Discord-AntiScam/scam-links/main/list.txt'), true);
  assert.equal(CRAWL.isTrustedWave8Url('https://www.sec.gov/news/pressreleases.rss'), true);
  assert.equal(CRAWL.isTrustedWave8Url('http://www.sec.gov/news/pressreleases.rss'), false);
  assert.equal(CRAWL.isTrustedWave8Url('https://www.facebook.com/groups/scam'), false);
  assert.equal(CRAWL.isTrustedWave8Url('https://evil.example.com/feed.xml'), false);

  const clean = CRAWL.scrubText('Call 0987654321, SSN 123-45-6789, email a@b.org, CCCD 001099123456');
  assert.equal(RE_VN_PHONE.test(clean), false);
  assert.equal(RE_EMAIL.test(clean), false);
  assert.equal(RE_CCCD.test(clean), false);
  assert.equal(/\b123-45-6789\b/.test(clean), false);
});

test('kho dữ liệu Wave 8 trên đĩa đạt quy mô lớn, không lọt allowlist, 0 PII & khớp index', () => {
  const otp = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'sms-otp-spam-2026.json'), 'utf8'));
  assert.ok(otp.totalUnique >= 9000 && otp.scamCount >= 1000 && otp.benignCount >= 5000);

  const calls = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'scam-calls-8class-2026.json'), 'utf8'));
  assert.ok(calls.storedCount >= 2500 && calls.totalScamFound >= 1500 && calls.totalBenignFound >= 1500);

  const aura = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'aura-phishing-emails-2026.json'), 'utf8'));
  assert.ok(aura.totalUnique >= 1000);

  const doms = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'scam-domains-wave8-2026.json'), 'utf8'));
  assert.ok(doms.totalNewUniqueDomains >= 20000);
  for (const d of doms.domains.slice(0, 1000)) {
    assert.equal(laAllowlist(d), false, `lọt allowlist vào scam-domains-wave8: ${d}`);
    assert.equal(/\.(?:gov|edu|mil)(?:\.[a-z]{2})?$/.test(d), false, `lọt .gov/.edu/.mil: ${d}`);
  }

  const alerts = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'cyber-alerts-wave8-2026-12.json'), 'utf8'));
  assert.ok(alerts.counts.total >= 25 && alerts.counts.okFeeds >= 9);

  const idx = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
  assert.ok(idx.dataCatalogs.length >= 26);
  assert.ok(idx.summary.totalEvalRows >= 9000);
});

test('eval/du-lieu-mo & bao-chi-wave8-2026-12.jsonl đạt schema bo-danh-gia, 0 PII & 0 nguon=that', () => {
  const dlm = B.napDataset(path.join(ROOT, 'eval', 'du-lieu-mo'));
  assert.deepEqual(dlm.loi, [], `lỗi du-lieu-mo: ${dlm.loi.join('; ')}`);
  assert.ok(dlm.mau.length >= 6000, `cần >= 6000 mẫu trong eval/du-lieu-mo, có ${dlm.mau.length}`);
  for (const r of dlm.mau) {
    assert.notEqual(r.nguon, 'that');
  }

  const bcW8 = fs.readFileSync(path.join(ROOT, 'eval', 'bao-chi', 'bao-chi-wave8-2026-12.jsonl'), 'utf8')
    .split(/\r?\n/).filter((l) => l.trim()).map(JSON.parse);
  assert.ok(bcW8.length >= 25);
  for (const r of bcW8) {
    assert.equal(r.nguon, 'bao_chi');
    assert.match(r.url, /^https:\/\//);
    assert.equal(RE_VN_PHONE.test(r.noi_dung), false);
    assert.equal(RE_EMAIL.test(r.noi_dung), false);
    assert.equal(RE_CCCD.test(r.noi_dung), false);
  }
});
