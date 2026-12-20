'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const { scrubPii } = require('../backend/src/mau-that-anonymizer');
const { analyze } = require('../backend/src/analysis/pipeline');
const { BO_KICH_BAN_THU_KY, chayDanhGiaBoLuatThuKy } = require('../backend/src/thu-ky-kich-ban');
const B = require('../eval/lib/bo-danh-gia');

const ADV_PATH = path.join(ROOT, 'eval', 'thu-doan-2026', 'scam-adversarial-bilingual-2026.jsonl');
const EN_GLOBAL_PATH = path.join(ROOT, 'eval', 'mo-rong', 'mo-rong-en-global-2026.jsonl');
const INDEX_PATH = path.join(ROOT, 'backend', 'data', 'scam-knowledge-index.json');

const REQUIRED_FIELDS = ['id', 'ho', 'kenh', 'ngon_ngu', 'noi_dung', 'muc_do', 'toi_da', 'nguon'];
const RANK = { CHUA_THAY: 0, NGHI_NGO: 1, CAO: 2 };

const RE_VN_PHONE = /(?<![\d.])(?:\+84|0)(?:3|5|7|8|9)\d{7,9}\b/;
const RE_US_PHONE = /(?<![\d.])(?:\+1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/;
const RE_EMAIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const RE_CCCD = /(?<!\d)0\d{11}(?!\d)/;

function readJsonl(filePath) {
  return fs.readFileSync(filePath, 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line));
}

function tokenize(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter(Boolean)
  );
}

function jaccard(a, b) {
  let inter = 0;
  for (const w of a) if (b.has(w)) inter += 1;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

function assertCleanCorpus(rows, label, { minRows, maxRows, minControls, requiredLangs }) {
  assert.ok(rows.length >= minRows && rows.length <= maxRows, `${label}: expected ${minRows}-${maxRows} rows, got ${rows.length}`);

  const ids = new Set();
  const langs = new Set();
  const tokenSets = [];
  let controls = 0;

  for (const row of rows) {
    for (const field of REQUIRED_FIELDS) {
      assert.ok(row[field] !== undefined && row[field] !== null && String(row[field]).trim() !== '', `${label}/${row.id}: missing ${field}`);
    }
    assert.ok(!ids.has(row.id), `${label}: duplicate id ${row.id}`);
    ids.add(row.id);
    assert.notEqual(row.nguon, 'that', `${label}/${row.id}: synthetic sample must not set nguon='that'`);
    assert.ok(row.muc_do in RANK && row.toi_da in RANK, `${label}/${row.id}: invalid muc_do/toi_da`);
    assert.ok(RANK[row.muc_do] <= RANK[row.toi_da], `${label}/${row.id}: muc_do > toi_da`);

    const pii = scrubPii(row.noi_dung, { preserveUrls: true });
    assert.deepEqual(pii.maskedTypes, [], `${label}/${row.id}: scrubPii flagged ${pii.maskedTypes.join(',')}`);
    assert.equal(RE_VN_PHONE.test(row.noi_dung), false, `${label}/${row.id}: raw VN phone`);
    assert.equal(RE_US_PHONE.test(row.noi_dung), false, `${label}/${row.id}: raw US phone`);
    assert.equal(RE_EMAIL.test(row.noi_dung), false, `${label}/${row.id}: raw email`);
    assert.equal(RE_CCCD.test(row.noi_dung), false, `${label}/${row.id}: raw 12-digit CCCD`);

    langs.add(row.ngon_ngu);
    if (row.toi_da === 'CHUA_THAY') controls += 1;

    const tok = tokenize(row.noi_dung);
    for (const prev of tokenSets) {
      const sim = jaccard(tok, prev.tokens);
      assert.ok(sim < 0.8, `${label}: intra-file overlap >= 0.8 between ${row.id} and ${prev.id} (${sim.toFixed(2)})`);
    }
    tokenSets.push({ id: row.id, tokens: tok });
  }

  assert.ok(controls >= minControls, `${label}: expected >= ${minControls} benign controls, got ${controls}`);
  for (const lang of requiredLangs) {
    assert.ok(langs.has(lang), `${label}: missing language ${lang}`);
  }
  return { ids, tokenSets, controls };
}

test('scam-adversarial-bilingual-2026.jsonl: 180-220 rows, PII-clean, adversarial/dialect coverage & 0 benign FP', () => {
  assert.ok(fs.existsSync(ADV_PATH), 'missing scam-adversarial-bilingual-2026.jsonl');
  const rows = readJsonl(ADV_PATH);
  assertCleanCorpus(rows, 'scam-adversarial-bilingual-2026', {
    minRows: 180,
    maxRows: 220,
    minControls: 40,
    requiredLangs: ['vi', 'en', 'mixed'],
  });

  const allText = rows.map((r) => r.noi_dung).join('\n');
  assert.match(allText, /O\.T\.P|O T P|O-T-P/, 'missing spaced OTP obfuscation');
  assert.match(allText, /V\s*N\s*e\s*I\s*D|V\.N\.e\.I\.D/i, 'missing obfuscated VNeID');
  assert.match(allText, /A\.P\.K|A P K/i, 'missing obfuscated APK');
  assert.match(allText, /chuy3n|c0ng an|t4i kh0an|acc0unt/i, 'missing leetspeak evasion');
  assert.match(allText, /gởi dùm|bển|zô link|nha bác/i, 'missing Vietnamese regional dialects');

  // Strict 0 FP on all benign counterfactual controls
  for (const row of rows.filter((r) => r.toi_da === 'CHUA_THAY')) {
    const res = analyze({ vanBan: row.noi_dung });
    assert.equal(res.nhan, 'CHUA_THAY', `${row.id}: benign control false positive -> ${res.nhan} (${res.maLyDo.join(',')})`);
  }

  const suite = B.napDataset(path.join(ROOT, 'eval', 'thu-doan-2026'));
  assert.deepEqual(suite.loi, []);
});

test('mo-rong-en-global-2026.jsonl: 160-200 rows, US/UK/AU/SG/CA coverage, PII-clean & 0 benign EN FP', () => {
  assert.ok(fs.existsSync(EN_GLOBAL_PATH), 'missing mo-rong-en-global-2026.jsonl');
  const rows = readJsonl(EN_GLOBAL_PATH);
  assertCleanCorpus(rows, 'mo-rong-en-global-2026', {
    minRows: 160,
    maxRows: 200,
    minControls: 60,
    requiredLangs: ['en'],
  });

  for (const row of rows) {
    assert.equal(row.ngon_ngu, 'en', `${row.id}: expected ngon_ngu='en'`);
  }

  const joined = rows.map((r) => r.noi_dung).join('\n');
  for (const kw of [
    'IRS', 'HMRC', 'ATO', 'Centrelink', 'Singpass', 'CRA',
    'E-ZPass', 'Linkt', 'Dart Charge',
    'USPS', 'Royal Mail', 'Evri', 'Australia Post', 'SingPost', 'Canada Post',
    'Geek Squad', 'McAfee', 'Norton',
    'gold bars', 'Bitcoin ATM',
    'PowerShell', 'Terminal',
    'Recovery Phrase', 'Connect Wallet',
    'Booking.com', 'Airbnb',
    'Venmo', 'Zelle',
  ]) {
    assert.ok(joined.toLowerCase().includes(kw.toLowerCase()), `mo-rong-en-global-2026 missing coverage for "${kw}"`);
  }

  // Strict 0 FP on all 60+ English benign controls
  for (const row of rows.filter((r) => r.toi_da === 'CHUA_THAY')) {
    const res = analyze({ vanBan: row.noi_dung });
    assert.equal(res.nhan, 'CHUA_THAY', `${row.id}: EN benign control false positive -> ${res.nhan} (${res.maLyDo.join(',')})`);
  }

  const suite = B.napDataset(path.join(ROOT, 'eval', 'mo-rong'));
  assert.deepEqual(suite.loi, []);
});

test('cross-dataset deduplication: zero ID collisions and < 0.8 Jaccard overlap against existing suites', () => {
  const advRows = readJsonl(ADV_PATH);
  const enRows = readJsonl(EN_GLOBAL_PATH);
  const newRows = [...advRows, ...enRows];
  const newToks = newRows.map((r) => ({ id: r.id, tokens: tokenize(r.noi_dung) }));

  // Check advRows vs enRows
  for (let i = 0; i < advRows.length; i += 1) {
    for (let j = advRows.length; j < newToks.length; j += 1) {
      assert.notEqual(newToks[i].id, newToks[j].id);
      const sim = jaccard(newToks[i].tokens, newToks[j].tokens);
      assert.ok(sim < 0.8, `cross overlap >= 0.8 between ${newToks[i].id} and ${newToks[j].id} (${sim.toFixed(2)})`);
    }
  }

  // Check against all other files in eval/dataset, eval/thu-doan-2026, eval/mo-rong
  const existing = [];
  for (const dir of ['dataset', 'thu-doan-2026', 'mo-rong']) {
    const fullDir = path.join(ROOT, 'eval', dir);
    for (const f of fs.readdirSync(fullDir).filter((x) => x.endsWith('.jsonl'))) {
      if (f === 'scam-adversarial-bilingual-2026.jsonl' || f === 'mo-rong-en-global-2026.jsonl') continue;
      for (const r of readJsonl(path.join(fullDir, f))) {
        existing.push({ id: r.id, file: `${dir}/${f}`, tokens: tokenize(r.noi_dung) });
      }
    }
  }

  const existingIds = new Set(existing.map((x) => x.id));
  for (const nr of newToks) {
    assert.equal(existingIds.has(nr.id), false, `ID collision with existing dataset: ${nr.id}`);
    for (const ex of existing) {
      const sim = jaccard(nr.tokens, ex.tokens);
      assert.ok(sim < 0.8, `overlap >= 0.8 between ${nr.id} and ${ex.id} (${ex.file}): ${sim.toFixed(2)}`);
    }
  }
});

test('thu-ky-kich-ban.js: >= 145 scenarios including EN/bilingual/dialect/multi-turn, 100% pass & 0% FP', () => {
  assert.ok(BO_KICH_BAN_THU_KY.length >= 145, `expected >= 145 scenarios, got ${BO_KICH_BAN_THU_KY.length}`);

  const ids = new Set();
  let multiTurn = 0;
  let enOrBilingual = 0;

  for (const kb of BO_KICH_BAN_THU_KY) {
    assert.ok(!ids.has(kb.id), `duplicate scenario id ${kb.id}`);
    ids.add(kb.id);
    if (kb.cacLuot.length > 1) multiTurn += 1;
    const text = kb.cacLuot.map((l) => l.loiNoi || '').join(' ');
    if (/\b(Hello|Good morning|Grandma|IRS|Geek Squad|Booking\.com|PowerShell|seed phrase)\b/i.test(text)) {
      enOrBilingual += 1;
    }
    if (kb.soNguoiGoi && kb.soNguoiGoi !== 'Số lạ') {
      assert.ok(kb.soNguoiGoi.includes('***'), `${kb.id}: caller phone must be masked (${kb.soNguoiGoi})`);
    }
  }

  assert.ok(multiTurn >= 35, `expected >= 35 multi-turn scenarios, got ${multiTurn}`);
  assert.ok(enOrBilingual >= 15, `expected >= 15 EN/bilingual call scenarios, got ${enOrBilingual}`);

  const evalRes = chayDanhGiaBoLuatThuKy();
  assert.equal(evalRes.soKichBanDat, evalRes.tongKichBan, JSON.stringify(evalRes.chiTiet.filter((x) => !x.dat), null, 2));
  assert.equal(evalRes.tyLeDatPhanTram, 100);
  assert.equal(evalRes.recallDangNgoPhanTram, 100);
  assert.equal(evalRes.baoNhamHopLePhanTram, 0);
});

test('backend/data/scam-knowledge-index.json: valid versioned metadata, existing paths & zero PII', () => {
  assert.ok(fs.existsSync(INDEX_PATH), 'missing backend/data/scam-knowledge-index.json');
  const raw = fs.readFileSync(INDEX_PATH, 'utf8');
  const pii = scrubPii(raw, { preserveUrls: true });
  assert.deepEqual(pii.maskedTypes, [], `scam-knowledge-index.json contains PII markers: ${pii.maskedTypes.join(',')}`);

  const idx = JSON.parse(raw);
  assert.equal(idx.sanitized, true);
  assert.equal(idx.zeroPiiVerified, true);
  assert.ok(idx.schemaVersion && idx.indexVersion);
  assert.ok(Array.isArray(idx.dataCatalogs) && idx.dataCatalogs.length >= 5);
  assert.ok(Array.isArray(idx.evalSuites) && idx.evalSuites.length >= 5);

  for (const cat of idx.dataCatalogs) {
    assert.ok(fs.existsSync(path.join(ROOT, cat.path)), `missing indexed data catalog: ${cat.path}`);
    assert.ok(cat.recordCount > 0, `empty recordCount in ${cat.path}`);
  }
  for (const suite of idx.evalSuites) {
    assert.ok(fs.existsSync(path.join(ROOT, suite.path)), `missing indexed eval suite: ${suite.path}`);
    assert.ok(suite.rowCount > 0, `empty suite rowCount: ${suite.id}`);
    for (const file of suite.files) {
      assert.ok(fs.existsSync(path.join(ROOT, file.path)), `missing indexed eval file: ${file.path}`);
    }
  }

  assert.ok(idx.summary.voiceCopilotScenarioCount >= 145);
  assert.equal(idx.summary.voiceCopilotScenarioCount, BO_KICH_BAN_THU_KY.length);
  const thuDoanSuite = idx.evalSuites.find((s) => s.id === 'thu-doan-2026');
  const moRongSuite = idx.evalSuites.find((s) => s.id === 'mo-rong');
  assert.ok(thuDoanSuite.files.some((f) => f.path.endsWith('scam-adversarial-bilingual-2026.jsonl')));
  assert.ok(moRongSuite.files.some((f) => f.path.endsWith('mo-rong-en-global-2026.jsonl')));
});
