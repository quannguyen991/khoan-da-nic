'use strict';
/**
 * Kiểm định bộ đồng bộ 37 kịch bản (`scripts/sync-scam-scenarios.js`),
 * tập eval `eval/thu-doan-2026/scam-scenarios-37.jsonl`,
 * danh mục `backend/data/scam-scenarios-catalog.json`,
 * và cấu trúc `eval/audio/manifest.example.jsonl`.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const GOC = path.join(__dirname, '..');
const { laTinHieu } = require('../backend/src/analysis/signal-registry');
const B = require('../eval/lib/bo-danh-gia');
const {
  SCENARIO_SPECS,
  FAMILY_DESCRIPTIONS,
  EXTENDED_TACTICS,
  DEFAULT_INPUT_PATH,
  DEFAULT_JSONL_PATH,
  DEFAULT_CATALOG_PATH,
  DEFAULT_EXPANDED_JSONL_PATH,
  DEFAULT_MO_RONG_JSONL_PATH,
  DEFAULT_TACTICS_PATH,
  syncScamScenarios,
} = require('../scripts/sync-scam-scenarios');

const BAC = { CHUA_THAY: 0, NGHI_NGO: 1, CAO: 2 };
const TRUONG_EVAL = ['id', 'ho', 'kenh', 'ngon_ngu', 'noi_dung', 'muc_do', 'toi_da', 'nguon'];

test('tệp scam-scenarios-37.jsonl và scam-scenarios-catalog.json đã được sinh đủ 37 kịch bản', () => {
  assert.ok(fs.existsSync(DEFAULT_JSONL_PATH), 'thiếu eval/thu-doan-2026/scam-scenarios-37.jsonl');
  assert.ok(fs.existsSync(DEFAULT_CATALOG_PATH), 'thiếu backend/data/scam-scenarios-catalog.json');

  const lines = fs.readFileSync(DEFAULT_JSONL_PATH, 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.trim());
  assert.equal(lines.length, 37, 'scam-scenarios-37.jsonl phải có đúng 37 dòng');

  const catalog = JSON.parse(fs.readFileSync(DEFAULT_CATALOG_PATH, 'utf8'));
  assert.equal(catalog.totalScenarios, 37);
  assert.equal(catalog.scenarios.length, 37);
  assert.equal(catalog.sanitized, true);
  assert.equal(catalog.containsRealCases, false);
});

test('scam-scenarios-37.jsonl khớp lược đồ bo-danh-gia, có scenario_family & expected_signals hợp lệ', () => {
  const rows = fs.readFileSync(DEFAULT_JSONL_PATH, 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));

  const seenIds = new Set();
  const seenScenarioIds = new Set();
  const seenFamilies = new Set();

  for (const r of rows) {
    for (const k of TRUONG_EVAL) {
      assert.ok(r[k] !== undefined && r[k] !== null && r[k] !== '', `${r.id} thiếu trường ${k}`);
    }
    assert.ok(!seenIds.has(r.id), `trùng id ${r.id}`);
    seenIds.add(r.id);

    assert.match(r.scenario_id, /^SCAM-(0[1-9]|[12]\d|3[0-7])$/);
    assert.ok(!seenScenarioIds.has(r.scenario_id), `trùng scenario_id ${r.scenario_id}`);
    seenScenarioIds.add(r.scenario_id);

    assert.ok(r.scenario_family in FAMILY_DESCRIPTIONS, `scenario_family lạ: ${r.scenario_family}`);
    seenFamilies.add(r.scenario_family);

    assert.ok(r.muc_do in BAC, `muc_do không hợp lệ: ${r.muc_do}`);
    assert.ok(r.toi_da in BAC, `toi_da không hợp lệ: ${r.toi_da}`);
    assert.ok(BAC[r.muc_do] <= BAC[r.toi_da], `${r.id}: muc_do > toi_da`);
    assert.notEqual(r.nguon, 'that', `${r.id}: bộ kịch bản không được gắn nguon="that"`);

    assert.ok(Array.isArray(r.expected_signals) && r.expected_signals.length > 0, `${r.id} thiếu expected_signals`);
    for (const sig of r.expected_signals) {
      assert.ok(laTinHieu(sig), `${r.id}: tín hiệu không có trong signal-registry.js: ${sig}`);
    }
  }

  for (const requiredFamily of [
    'grooming_multi_day',
    'offline_seminar_contract',
    'technical_apk_nfc_qr',
    'authority_impersonation',
  ]) {
    assert.ok(seenFamilies.has(requiredFamily), `thiếu nhóm kịch bản ${requiredFamily}`);
  }
});

test('bo-danh-gia.napDataset() nạp sạch toàn bộ eval/thu-doan-2026 không lỗi', () => {
  const { mau, loi } = B.napDataset(path.join(GOC, 'eval', 'thu-doan-2026'));
  assert.deepEqual(loi, []);
  assert.ok(mau.length >= 89 + 37, `kỳ vọng >= 126 mẫu trong thu-doan-2026, nhận ${mau.length}`);
});

test('catalog và jsonl sạch số giả/SĐT/tên cá nhân/real_cases và không tự gán nhãn "An toàn"', () => {
  const jsonlRaw = fs.readFileSync(DEFAULT_JSONL_PATH, 'utf8');
  const catalog = JSON.parse(fs.readFileSync(DEFAULT_CATALOG_PATH, 'utf8'));

  // Không chứa số điện thoại / STK giả bị lọt hay tên người/shop từ nguồn gốc
  const camXuatHien = [
    '035834733',
    '8819826097',
    '19006769',
    '1900545454',
    'Nguyễn Minh Ánh Clothing',
    'Lâm Nhã Phương Boutique',
    'Đức Tân',
    'ông T.',
    'em TLT',
    'tên Huy',
    'bgddt@icd-edu.vn',
    'Cụ bà Hồng',
    'Nguyễn Thị Oanh',
    'Vũ Thị Thanh',
  ];

  const catalogText = JSON.stringify(catalog);
  for (const term of camXuatHien) {
    assert.ok(!jsonlRaw.includes(term), `jsonl còn sót "${term}"`);
    assert.ok(!catalogText.includes(term), `catalog còn sót "${term}"`);
  }

  for (const sc of catalog.scenarios) {
    assert.ok(Array.isArray(sc.steps) && sc.steps.length > 0, `${sc.id} thiếu steps`);
    assert.ok(Array.isArray(sc.redFlags) && sc.redFlags.length > 0, `${sc.id} thiếu redFlags`);
    assert.ok(Array.isArray(sc.prevention) && sc.prevention.length > 0, `${sc.id} thiếu prevention`);
    assert.ok(Array.isArray(sc.sampleUtterances) && sc.sampleUtterances.length > 0, `${sc.id} thiếu sampleUtterances`);
    assert.ok(!('real_cases' in sc), `${sc.id} không được chứa real_cases thô`);
    for (const sig of sc.expectedSignals) {
      assert.ok(laTinHieu(sig), `catalog ${sc.id}: tín hiệu lạ ${sig}`);
    }
    // Kiểm tra các trường văn bản không chứa chuỗi SĐT Việt Nam (03/05/07/08/09 + 7-9 số)
    const noUrls = JSON.stringify({ ...sc, officialSources: [] });
    assert.equal(/(?<![\d.])(?:\+84|0)(?:3|5|7|8|9)\d{7,9}\b/.test(noUrls), false, `${sc.id} còn sót SĐT`);
  }
});

test('syncScamScenarios là tất định (chạy 2 lần ra byte giống hệt nhau)', { skip: !fs.existsSync(DEFAULT_INPUT_PATH) }, () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kd-sync-'));
  try {
    const j1 = path.join(tmpDir, 'a.jsonl');
    const c1 = path.join(tmpDir, 'a.json');
    const j2 = path.join(tmpDir, 'b.jsonl');
    const c2 = path.join(tmpDir, 'b.json');
    const e1 = path.join(tmpDir, 'exp-a.jsonl');
    const e2 = path.join(tmpDir, 'exp-b.jsonl');
    const m1 = path.join(tmpDir, 'mr-a.jsonl');
    const m2 = path.join(tmpDir, 'mr-b.jsonl');
    const t1 = path.join(tmpDir, 'tac-a.json');
    const t2 = path.join(tmpDir, 'tac-b.json');

    syncScamScenarios({ jsonlPath: j1, catalogPath: c1, expandedJsonlPath: e1, moRongJsonlPath: m1, tacticsPath: t1 });
    syncScamScenarios({ jsonlPath: j2, catalogPath: c2, expandedJsonlPath: e2, moRongJsonlPath: m2, tacticsPath: t2 });

    assert.equal(fs.readFileSync(j1, 'utf8'), fs.readFileSync(j2, 'utf8'));
    assert.equal(fs.readFileSync(c1, 'utf8'), fs.readFileSync(c2, 'utf8'));
    assert.equal(fs.readFileSync(e1, 'utf8'), fs.readFileSync(e2, 'utf8'));
    assert.equal(fs.readFileSync(m1, 'utf8'), fs.readFileSync(m2, 'utf8'));
    assert.equal(fs.readFileSync(t1, 'utf8'), fs.readFileSync(t2, 'utf8'));
    assert.equal(Object.keys(SCENARIO_SPECS).length, 37);
    assert.ok(EXTENDED_TACTICS.length >= 65, `kỳ vọng >= 65 thủ đoạn, nhận ${EXTENDED_TACTICS.length}`);
    assert.equal(EXTENDED_TACTICS.length, 110);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('eval/audio/README.md và manifest.example.jsonl phủ đa phương ngữ, nhiễu nền, ngắt quãng và phủ định', () => {
  const readmePath = path.join(GOC, 'eval', 'audio', 'README.md');
  const manifestPath = path.join(GOC, 'eval', 'audio', 'manifest.example.jsonl');
  assert.ok(fs.existsSync(readmePath), 'thiếu eval/audio/README.md');
  assert.ok(fs.existsSync(manifestPath), 'thiếu eval/audio/manifest.example.jsonl');

  const readme = fs.readFileSync(readmePath, 'utf8');
  for (const kw of ['bac', 'trung', 'nam', 'interruption', 'không chuyển tiền', 'NGUONG_GHI_AM']) {
    assert.ok(readme.includes(kw), `eval/audio/README.md thiếu mục ${kw}`);
  }

  const manifestRows = fs.readFileSync(manifestPath, 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));

  const dialects = new Set(manifestRows.map((r) => r.dialect));
  const conditions = new Set(manifestRows.map((r) => r.condition));
  const noises = new Set(manifestRows.map((r) => r.noise_profile));

  for (const d of ['bac', 'trung', 'nam']) assert.ok(dialects.has(d), `manifest thiếu phương ngữ ${d}`);
  for (const c of ['interruption', 'negation_benign', 'negation_adversarial', 'silence_or_noise']) {
    assert.ok(conditions.has(c), `manifest thiếu condition ${c}`);
  }
  assert.ok(noises.size >= 3, 'manifest cần nhiều mức nhiễu nền khác nhau');

  for (const r of manifestRows) {
    assert.ok(r.expected_label in BAC, `${r.id} nhãn không hợp lệ`);
    for (const sig of r.expected_signals || []) {
      assert.ok(laTinHieu(sig), `audio manifest ${r.id}: tín hiệu lạ ${sig}`);
    }
  }
});

test('scam-tactics-extended.json hợp lệ, đủ >= 65 thủ đoạn 2025-2026 và ánh xạ đúng signal-registry', () => {
  assert.ok(fs.existsSync(DEFAULT_TACTICS_PATH), 'thiếu backend/data/scam-tactics-extended.json');
  const catalog = JSON.parse(fs.readFileSync(DEFAULT_TACTICS_PATH, 'utf8'));
  assert.equal(catalog.sanitized, true);
  assert.equal(catalog.containsRealCases, false);
  assert.ok(catalog.tacticCount >= 65, `kỳ vọng >= 65 thủ đoạn, nhận ${catalog.tacticCount}`);
  assert.equal(catalog.tacticCount, EXTENDED_TACTICS.length);
  assert.equal(catalog.tactics.length, EXTENDED_TACTICS.length);
  assert.equal(catalog.families.length, 8);
  assert.ok(catalog.sourceDocuments.length >= 8);

  const rawText = JSON.stringify(catalog);
  assert.equal(/(?<![\d.])(?:\+84|0)(?:3|5|7|8|9)\d{7,9}\b/.test(rawText), false, 'tactics còn sót SĐT VN');
  assert.equal(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(rawText), false, 'tactics còn sót email cá nhân');

  const ids = new Set();
  const regions = new Set();
  for (const tac of catalog.tactics) {
    assert.ok(tac.id && !ids.has(tac.id), `trùng hoặc thiếu tactic id: ${tac.id}`);
    ids.add(tac.id);
    regions.add(tac.region);
    assert.ok(Array.isArray(tac.primarySignalIds) && tac.primarySignalIds.length > 0, `${tac.id} thiếu primarySignalIds`);
    for (const sig of [...tac.primarySignalIds, ...(tac.supportingSignalIds || [])]) {
      assert.ok(laTinHieu(sig), `${tac.id}: tín hiệu lạ ${sig}`);
    }
  }
  assert.ok(regions.has('vn') && regions.has('global'), 'scam-tactics-extended phải phủ cả thủ đoạn VN và quốc tế');

  for (const [sigId, tacticIds] of Object.entries(catalog.signalToTacticIndex)) {
    assert.ok(laTinHieu(sigId), `signalToTacticIndex chứa tín hiệu lạ: ${sigId}`);
    assert.ok(Array.isArray(tacticIds) && tacticIds.length > 0, `signalToTacticIndex[${sigId}] rỗng`);
    for (const tid of tacticIds) assert.ok(ids.has(tid), `signalToTacticIndex[${sigId}] trỏ tới ${tid} không tồn tại`);
  }
});

test('scam-scenarios-expanded-2026.jsonl (>=220 mẫu) và mo-rong-2026-12.jsonl (>=180 mẫu) đa ngôn ngữ, không trùng lặp và sạch PII', () => {
  assert.ok(fs.existsSync(DEFAULT_EXPANDED_JSONL_PATH), 'thiếu eval/thu-doan-2026/scam-scenarios-expanded-2026.jsonl');
  assert.ok(fs.existsSync(DEFAULT_MO_RONG_JSONL_PATH), 'thiếu eval/mo-rong/mo-rong-2026-12.jsonl');

  const phoneRe = /(?<![\d.])(?:\+84|0)(?:3|5|7|8|9)\d{7,9}\b/;
  const emailRe = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;

  const parseAndVerify = (filePath, expectedMinCount) => {
    const rows = fs.readFileSync(filePath, 'utf8')
      .split(/\r?\n/)
      .filter((l) => l.trim())
      .map((l) => JSON.parse(l));
    assert.ok(rows.length >= expectedMinCount, `${path.basename(filePath)} cần >= ${expectedMinCount} mẫu, nhận ${rows.length}`);

    const ids = new Set();
    const langs = new Set();
    const tokenSets = [];
    for (const row of rows) {
      for (const field of TRUONG_EVAL) assert.ok(field in row, `${row.id} thiếu trường ${field}`);
      assert.ok(!ids.has(row.id), `trùng id ${row.id}`);
      ids.add(row.id);
      assert.notEqual(row.nguon, 'that', `${row.id} không được gán nguon='that'`);
      assert.ok(row.muc_do in BAC && row.toi_da in BAC, `${row.id} nhãn ngoài bảng chuẩn`);
      assert.ok(BAC[row.muc_do] <= BAC[row.toi_da], `${row.id} muc_do vượt toi_da`);
      assert.equal(phoneRe.test(row.noi_dung), false, `${row.id} còn sót SĐT VN`);
      assert.equal(emailRe.test(row.noi_dung), false, `${row.id} còn sót email`);
      langs.add(row.ngon_ngu);
      for (const sig of row.expected_signals || []) {
        assert.ok(laTinHieu(sig), `${row.id}: expected_signal lạ ${sig}`);
      }
      tokenSets.push({
        id: row.id,
        tokens: new Set(row.noi_dung.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean)),
      });
    }
    for (let i = 0; i < tokenSets.length; i += 1) {
      for (let j = i + 1; j < tokenSets.length; j += 1) {
        let inter = 0;
        for (const w of tokenSets[i].tokens) if (tokenSets[j].tokens.has(w)) inter += 1;
        const union = tokenSets[i].tokens.size + tokenSets[j].tokens.size - inter;
        const sim = union === 0 ? 0 : inter / union;
        assert.ok(sim < 0.8, `trùng lặp >= 0.8 giữa ${tokenSets[i].id} và ${tokenSets[j].id} (${sim.toFixed(2)})`);
      }
    }
    for (const lang of ['vi', 'en', 'mixed']) {
      assert.ok(langs.has(lang), `${path.basename(filePath)} thiếu ngôn ngữ ${lang}`);
    }
    return rows;
  };

  parseAndVerify(DEFAULT_EXPANDED_JSONL_PATH, 220);
  const mrRows = parseAndVerify(DEFAULT_MO_RONG_JSONL_PATH, 180);
  const mrScams = mrRows.filter((r) => r.toi_da !== 'CHUA_THAY');
  const mrControls = mrRows.filter((r) => r.toi_da === 'CHUA_THAY');
  assert.ok(mrScams.length >= 120, `mo-rong-2026-12 phải có >= 120 mẫu lừa đảo, nhận ${mrScams.length}`);
  assert.ok(mrControls.length >= 60, `mo-rong-2026-12 phải có >= 60 mẫu đối chứng lành, nhận ${mrControls.length}`);

  const thuDoan = B.napDataset(path.join(GOC, 'eval', 'thu-doan-2026'));
  assert.deepEqual(thuDoan.loi, []);
  assert.ok(thuDoan.mau.length >= 346, `thu-doan-2026 phải >= 346 mẫu, nhận ${thuDoan.mau.length}`);

  const moRong = B.napDataset(path.join(GOC, 'eval', 'mo-rong'));
  assert.deepEqual(moRong.loi, []);
  assert.ok(moRong.mau.length >= 316, `mo-rong phải >= 316 mẫu, nhận ${moRong.mau.length}`);
});
