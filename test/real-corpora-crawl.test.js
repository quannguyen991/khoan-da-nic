'use strict';
/**
 * Kiểm định Wave 6 — Bộ dữ liệu tin nhắn lừa đảo thật (CC BY 4.0 / UCI / Smishing)
 * & trích dẫn báo chí + tin thật đời thường (`scripts/crawl-real-corpora.js`).
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const CRAWL = require('../scripts/crawl-real-corpora');
const B = require('../eval/lib/bo-danh-gia');

const ROOT = path.join(__dirname, '..');
const VN_SMS_JSON = path.join(ROOT, 'backend', 'data', 'real-sms-vn-2026.json');
const EN_SMS_JSON = path.join(ROOT, 'backend', 'data', 'real-sms-en-global.json');
const NEWS_JSON = path.join(ROOT, 'backend', 'data', 'real-news-corpus-2026-12.json');
const DU_LIEU_MO_DIR = path.join(ROOT, 'eval', 'du-lieu-mo');
const BAO_CHI_QUOTES = path.join(ROOT, 'eval', 'bao-chi', 'bao-chi-trich-dan-va-tin-that-2026-12.jsonl');
const INDEX_PATH = path.join(ROOT, 'backend', 'data', 'scam-knowledge-index.json');

const RE_VN_PHONE = /(?<![\d.])(?:\+?84|0)(?:3|5|7|8|9)\d{7,9}\b/;
const RE_EMAIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const RE_CCCD = /(?<!\d)0\d{11}(?!\d)/;

test('§6.8 / §6.9 — crawl-real-corpora.js khóa allowlist HTTPS và khử PII sạch', () => {
  assert.equal(CRAWL.isTrustedCorporaUrl('https://huggingface.co/datasets/trannguyenthaituan/vietnamese_sms_dataset/raw/main/full_dataset.csv'), true);
  assert.equal(CRAWL.isTrustedCorporaUrl('https://raw.githubusercontent.com/justmarkham/DAT5/master/data/SMSSpamCollection.txt'), true);
  assert.equal(CRAWL.isTrustedCorporaUrl('http://vnexpress.net/rss/phap-luat.rss'), false);
  assert.equal(CRAWL.isTrustedCorporaUrl('https://www.facebook.com/groups/example'), false);
  assert.equal(CRAWL.isTrustedCorporaUrl('https://evil.example.com/data.csv'), false);

  const raw = 'Lien he 0987654321, email scammer@example.org, CCCD 001099123456, STK 19034567890123 de nhan tien.';
  const clean = CRAWL.scrubRealMessage(raw);
  assert.equal(RE_VN_PHONE.test(clean), false, `còn SĐT VN: ${clean}`);
  assert.equal(RE_EMAIL.test(clean), false, `còn email: ${clean}`);
  assert.equal(RE_CCCD.test(clean), false, `còn CCCD: ${clean}`);
  assert.ok(!/\b19034567890123\b/.test(clean), `còn STK: ${clean}`);

  // Bóc trích dẫn nguyên văn trong ngoặc kép & loại bỏ câu khuyến cáo
  const html = `
    <p>Đối tượng nhắn: “Tài khoản VNeID của bạn chưa định danh mức 2, bấm vào link xác minh ngay kẻo bị khóa trong 24 giờ.”</p>
    <p>Công an cho biết: “Người dân tuyệt đối không bấm vào đường link lạ hay gửi mã OTP cho bất kỳ ai.”</p>
  `;
  const quotes = CRAWL.extractQuotesFromArticleHtml(html);
  assert.equal(quotes.length, 1);
  assert.match(quotes[0], /VNeID/);
});

test('kho dữ liệu thật trên đĩa (VN SMS, EN SMS, News & Quotes) đạt số lượng lớn, sạch PII & gắn nguồn trung thực', () => {
  const vn = JSON.parse(fs.readFileSync(VN_SMS_JSON, 'utf8'));
  assert.ok(vn.scamCount >= 500, `cần >= 500 VN scam SMS thật, có ${vn.scamCount}`);
  assert.ok(vn.benignCount >= 1000, `cần >= 1000 VN benign SMS thật, có ${vn.benignCount}`);
  assert.match(vn.sourceUrl, /^https:\/\//);

  const en = JSON.parse(fs.readFileSync(EN_SMS_JSON, 'utf8'));
  assert.ok(en.scamCount >= 700, `cần >= 700 EN scam/smishing SMS thật, có ${en.scamCount}`);
  assert.ok(en.benignCount >= 1000, `cần >= 1000 EN benign ham SMS thật, có ${en.benignCount}`);

  const news = JSON.parse(fs.readFileSync(NEWS_JSON, 'utf8'));
  assert.ok(news.counts.total >= 150, `cần >= 150 tin báo chí + trích dẫn + tin thật, có ${news.counts.total}`);
  assert.ok(news.counts.benignNews >= 50, `cần >= 50 tin thật đời thường, có ${news.counts.benignNews}`);
  for (const r of news.records) {
    assert.match(r.url, /^https:\/\//);
    assert.equal(RE_VN_PHONE.test(r.text), false, `PII SĐT ở ${r.id}`);
    assert.equal(RE_EMAIL.test(r.text), false, `PII email ở ${r.id}`);
    assert.equal(RE_CCCD.test(r.text), false, `PII CCCD ở ${r.id}`);
  }
});

test('eval/du-lieu-mo & bao-chi-trich-dan-va-tin-that-2026-12.jsonl đạt lược đồ bo-danh-gia và KHÔNG gắn nguon=that', () => {
  const dlm = B.napDataset(DU_LIEU_MO_DIR);
  assert.deepEqual(dlm.loi, [], `lỗi napDataset(du-lieu-mo): ${dlm.loi.join('; ')}`);
  assert.ok(dlm.mau.length >= 2000, `cần >= 2000 mẫu SMS thật trong eval/du-lieu-mo, có ${dlm.mau.length}`);

  const ids = new Set();
  for (const r of dlm.mau) {
    assert.notEqual(r.nguon, 'that', `${r.id} không được gán nguon='that'`);
    assert.equal(r.nguon, 'du_lieu_mo');
    assert.ok(!ids.has(r.id), `trùng id ${r.id}`);
    ids.add(r.id);
    assert.equal(RE_VN_PHONE.test(r.noi_dung), false, `PII SĐT ở ${r.id}`);
    assert.equal(RE_EMAIL.test(r.noi_dung), false, `PII email ở ${r.id}`);
    assert.equal(RE_CCCD.test(r.noi_dung), false, `PII CCCD ở ${r.id}`);
  }

  const bcRows = fs.readFileSync(BAO_CHI_QUOTES, 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));
  assert.ok(bcRows.length >= 60, `cần >= 60 dòng báo chí trích dẫn + tin thật, có ${bcRows.length}`);
  for (const r of bcRows) {
    assert.equal(r.nguon, 'bao_chi');
    assert.match(r.url, /^https:\/\//);
    assert.equal(RE_VN_PHONE.test(r.noi_dung), false, `PII SĐT ở ${r.id}`);
    assert.equal(RE_EMAIL.test(r.noi_dung), false, `PII email ở ${r.id}`);
    assert.equal(RE_CCCD.test(r.noi_dung), false, `PII CCCD ở ${r.id}`);
  }

  const idx = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
  const catIds = new Set(idx.dataCatalogs.map((c) => c.id));
  assert.ok(catIds.has('real-sms-vn-2026'));
  assert.ok(catIds.has('real-sms-en-global'));
  assert.ok(catIds.has('real-news-corpus-2026-12'));
  assert.ok(idx.evalSuites.some((s) => s.id === 'du-lieu-mo'));
});
