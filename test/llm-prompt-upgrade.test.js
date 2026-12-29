'use strict';
/**
 * Kiểm định nâng cấp Wave 5 của `signal-descriptions.js` và `llm-extractor.js`:
 * - Phủ đủ 64 tín hiệu canonical trong `SIGNAL_IDS`.
 * - Tuân thủ §4.2: mô tả & prompt chỉ giải thích nghĩa cờ `present|unknown`, không chứa điểm số / ngưỡng.
 * - Có đủ hướng dẫn chống leetspeak/teencode, dấu hiệu liên hệ giả mạo và ví dụ đối chứng cảnh báo.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SIGNAL_DESCRIPTIONS = require('../backend/src/analysis/signal-descriptions');
const { SIGNAL_IDS, SIGNAL_IDS_CHO_AI } = require('../backend/src/analysis/signal-registry');
const {
  CHI_THI,
  TRUONG_BI_CAM,
  validateExtraction,
} = require('../backend/src/analysis/llm-extractor');

const ROOT = path.join(__dirname, '..');

test('signal-descriptions.js phủ 100% SIGNAL_IDS (64 mã), bao gồm thủ đoạn 2025-2026 và không lộ điểm/ngưỡng (§4.2)', () => {
  assert.equal(SIGNAL_IDS.length, 90);   // 64 cho AI chọn + 26 mã chỉ máy tự bật (29/12/2026)

  const keys = Object.keys(SIGNAL_DESCRIPTIONS);
  for (const id of SIGNAL_IDS) {
    assert.ok(keys.includes(id), `Thiếu mô tả cho SIGNAL_ID: ${id}`);
    assert.equal(typeof SIGNAL_DESCRIPTIONS[id], 'string');
    assert.ok(SIGNAL_DESCRIPTIONS[id].trim().length >= 15, `Mô tả quá ngắn cho ${id}`);
  }

  for (const key of keys) {
    assert.ok(SIGNAL_IDS.includes(key), `Mô tả thừa mã ngoài registry: ${key}`);
    const desc = SIGNAL_DESCRIPTIONS[key].toLowerCase();
    for (const forbidden of ['điểm số', 'chấm điểm', 'trọng số', 'ngưỡng', 'weight', 'threshold', 'score', 'cao hơn', 'thấp hơn']) {
      assert.equal(desc.includes(forbidden), false, `§4.2 vi phạm trong mô tả ${key}: chứa "${forbidden}"`);
    }
  }

  // Kiểm tra sự có mặt của các từ khóa thủ đoạn 2025-2026 vừa nâng cấp
  assert.match(SIGNAL_DESCRIPTIONS.FIN_RECOVERY_FEE, /Mồi nhử cảnh báo|thu hồi tiền/i);
  assert.match(SIGNAL_DESCRIPTIONS.FIN_MISTAKEN_TRANSFER_REDIRECT, /Zelle|PayID|Venmo/i);
  assert.match(SIGNAL_DESCRIPTIONS.CRED_ID_BIOMETRIC_DOCS, /NFC|QĐ 2345|cccd/i);
  assert.match(SIGNAL_DESCRIPTIONS.ID_TECH_SUPPORT_IMPERSONATION, /Meta|Geek Squad|Norton/i);
  assert.match(SIGNAL_DESCRIPTIONS.WEB_BRAND_DOMAIN_MISMATCH, /email dùng 1 lần|brandname/i);
  assert.match(SIGNAL_DESCRIPTIONS.WEB_POPUP_SUPPORT_NUMBER, /VoIP|1-800|1900/i);
});

test('llm-extractor.js CHI_THI giữ nguyên kỷ luật §4.2, hỗ trợ obfuscation/liên hệ giả & phủ đủ 64 tín hiệu', () => {
  assert.equal(typeof CHI_THI, 'string');
  assert.ok(CHI_THI.includes('"state":"present|unknown"'));
  assert.match(CHI_THI, /chuy3n t1en|O\.T\.P|V N e I D/);
  assert.match(CHI_THI, /disposable|VoIP|Zelle\/PayID|callback/i);
  assert.match(CHI_THI, /Ví dụ C, KHÔNG có tín hiệu nào/);
  assert.match(CHI_THI, /Ví dụ D, người cao tuổi kể lan man/);
  assert.match(CHI_THI, /CẢNH BÁO \/ TUYÊN TRUYỀN/);

  for (const id of SIGNAL_IDS_CHO_AI) {
    assert.ok(CHI_THI.includes(`- ${id}:`), `CHI_THI thiếu dòng liệt kê ${id}`);
  }

  // §4.2 — validateExtraction vẫn từ chối trường điểm/nhãn cấm trong JSON do AI trả ra
  const src = fs.readFileSync(path.join(ROOT, 'backend', 'src', 'analysis', 'llm-extractor.js'), 'utf8');
  assert.ok(src.includes('TRUONG_BI_CAM'));
  for (const f of ['riskScore', 'riskLabel', 'critical', 'interventionLevel', 'safe']) {
    assert.ok(TRUONG_BI_CAM.has(f), `TRUONG_BI_CAM thiếu ${f}`);
  }

  const sanitized = validateExtraction({
    riskScore: 99,
    signals: [
      {
        id: 'WEB_POPUP_SUPPORT_NUMBER',
        state: 'present',
        confidence: 0.9,
        evidence: [{ quote: 'Call 1-888-555-0199 immediately', start: 0, end: 29, sourceId: 'van_ban' }],
      },
    ],
  }, 'van_ban');
  assert.equal(sanitized.signals.length, 1);
  assert.equal(sanitized.signals[0].id, 'WEB_POPUP_SUPPORT_NUMBER');
  assert.equal('riskScore' in sanitized, false);
});
