'use strict';
/**
 * Kiểm định Wave 7 — Ca lừa đảo thật DFPI, tên miền recovery scams FCA,
 * hội thoại điện thoại đa lượt, email phishing/safe, tin tuyển dụng thật/giả,
 * báo chí/MXH VN + Quốc tế 18/18 feeds & 120 kịch bản FB/quốc tế.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const CRAWL = require('../scripts/crawl-wave7-cases');
const { analyze } = require('../backend/src/analysis/pipeline');
const B = require('../eval/lib/bo-danh-gia');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'backend', 'data');
const INDEX_PATH = path.join(DATA_DIR, 'scam-knowledge-index.json');
const W7_SCENARIOS = path.join(ROOT, 'eval', 'thu-doan-2026', 'scam-wave7-fb-global-2026.jsonl');
const BC_W7 = path.join(ROOT, 'eval', 'bao-chi', 'bao-chi-wave7-2026-12.jsonl');

const RE_VN_PHONE = /(?<![\d.])(?:\+?84|0)(?:3|5|7|8|9)\d{7,9}\b/;
const RE_EMAIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const RE_CCCD = /(?<!\d)0\d{11}(?!\d)/;

test('§6.8 / §6.9 — crawl-wave7-cases.js khóa allowlist HTTPS và khử PII sạch', () => {
  assert.equal(CRAWL.isTrustedWave7Url('https://huggingface.co/datasets/referencesource/dfpi-crypto-scam-tracker/resolve/main/data/records.jsonl'), true);
  assert.equal(CRAWL.isTrustedWave7Url('https://vtv.vn/rss/phap-luat.rss'), true);
  assert.equal(CRAWL.isTrustedWave7Url('http://vtv.vn/rss/phap-luat.rss'), false);
  assert.equal(CRAWL.isTrustedWave7Url('https://www.facebook.com/groups/scam'), false);
  assert.equal(CRAWL.isTrustedWave7Url('https://evil.example.com/feed.xml'), false);

  const clean = CRAWL.scrubCaseText('Goi 0912345678, email test@evil.org, CCCD 001099123456, STK 12345678901234');
  assert.equal(RE_VN_PHONE.test(clean), false);
  assert.equal(RE_EMAIL.test(clean), false);
  assert.equal(RE_CCCD.test(clean), false);
});

test('kho dữ liệu thật Wave 7 trên đĩa đủ số lượng, 0 PII và có trong scam-knowledge-index.json', () => {
  const dfpi = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'dfpi-real-crypto-cases-2026.json'), 'utf8'));
  assert.ok(dfpi.totalUnique >= 500, `cần >= 500 ca DFPI thật, có ${dfpi.totalUnique}`);
  assert.ok(dfpi.extractedDomains.length >= 200);

  const recov = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'recovery-scam-domains-2026.json'), 'utf8'));
  assert.ok(recov.totalDomains >= 25, `cần >= 25 tên miền recovery scam, có ${recov.totalDomains}`);

  const dlg = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'scam-dialogues-en-2026.json'), 'utf8'));
  assert.ok(dlg.totalUnique >= 1000 && dlg.scamCount >= 500 && dlg.benignCount >= 500);

  const eml = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'phishing-benign-emails-2026.json'), 'utf8'));
  assert.ok(eml.totalUnique >= 1000 && eml.scamCount >= 500 && eml.benignCount >= 500);

  const sw7 = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'social-fb-press-wave7-2026-12.json'), 'utf8'));
  assert.ok(sw7.counts.total >= 100 && sw7.counts.vi >= 40 && sw7.counts.en >= 40);
  assert.equal(sw7.counts.okFeeds, sw7.counts.totalFeeds);

  const idx = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
  assert.ok(idx.dataCatalogs.length >= 20);
  assert.ok(idx.summary.totalEvalRows >= 7500);
});

test('scam-wave7-fb-global-2026.jsonl (120 mẫu) & eval/du-lieu-mo / bao-chi-wave7 hợp lệ, 0 nguon=that, 0/30 FP', () => {
  const dlm = B.napDataset(path.join(ROOT, 'eval', 'du-lieu-mo'));
  assert.deepEqual(dlm.loi, [], `lỗi du-lieu-mo: ${dlm.loi.join('; ')}`);
  assert.ok(dlm.mau.length >= 4500, `cần >= 4500 mẫu trong eval/du-lieu-mo, có ${dlm.mau.length}`);
  for (const r of dlm.mau) {
    assert.notEqual(r.nguon, 'that');
  }

  const bcW7 = fs.readFileSync(BC_W7, 'utf8').split(/\r?\n/).filter((l) => l.trim()).map(JSON.parse);
  assert.ok(bcW7.length >= 100);
  for (const r of bcW7) {
    assert.equal(r.nguon, 'bao_chi');
    assert.match(r.url, /^https:\/\//);
    assert.equal(RE_VN_PHONE.test(r.noi_dung), false);
    assert.equal(RE_EMAIL.test(r.noi_dung), false);
    assert.equal(RE_CCCD.test(r.noi_dung), false);
  }

  const rows = fs.readFileSync(W7_SCENARIOS, 'utf8').split(/\r?\n/).filter((l) => l.trim()).map(JSON.parse);
  assert.equal(rows.length, 120);
  const scams = rows.filter((r) => r.toi_da !== 'CHUA_THAY');
  const controls = rows.filter((r) => r.toi_da === 'CHUA_THAY');
  assert.equal(scams.length, 90);
  assert.equal(controls.length, 30);

  let detected = 0;
  let benignFp = 0;
  for (const r of scams) {
    const out = analyze({ vanBan: r.noi_dung, kenh: r.kenh, ngonNgu: r.ngon_ngu });
    if (out.nhan !== 'CHUA_THAY') detected += 1;
  }
  for (const r of controls) {
    const out = analyze({ vanBan: r.noi_dung, kenh: r.kenh, ngonNgu: r.ngon_ngu });
    if (out.nhan === 'CAO') benignFp += 1;
  }
  assert.ok(detected >= 86, `Wave 7 scenarios recall cần >= 86/90, đạt ${detected}/90`);
  assert.equal(benignFp, 0, `Wave 7 benign controls báo đỏ oan: ${benignFp}/30`);
});
