'use strict';
/**
 * VÍ AI CẠN PHẢI KÊU LÊN (23/12/2026) — gateway trả 403 insufficient_user_quota, năm khoá
 * Gemini trả 429, app lặng lẽ rơi về rule-only và lỗi đọc được chỉ là của đường cuối.
 */
const test = require('node:test');
const assert = require('node:assert');
const F = require('../backend/src/ai/fable-client');

const ENV = {
  LLM_API_BASE: 'https://chinh.invalid/v1', LLM_API_KEY: 'khoa-bi-mat-1', RISK_LLM_MODEL: 'qwen-thu',
  LLM_API_BASE2: 'https://phu.invalid/v1', LLM_API_KEY2: 'khoa-bi-mat-2', RISK_LLM_MODEL2: 'glm-thu',
};
const HET_TIEN = { ok: false, status: 403, text: async () => '{"error":{"message":"insufficient user quota, remaining: -1,088.9 đ","code":"insufficient_user_quota"}}' };
const TOT = { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: '{"signals":[]}' } }] }) };

async function voiFetch(gia, viec) {
  const cu = globalThis.fetch; const loiCu = console.error; const log = [];
  globalThis.fetch = gia; console.error = (...a) => log.push(a.join(' '));
  F.xoaCauDao();
  try { await viec(log); } finally { globalThis.fetch = cu; console.error = loiCu; F.xoaCauDao(); }
}

test('chưa gọi lượt nào ⇒ `chay: null`, không khai "đang tốt" (§4.3)', () => {
  F.xoaCauDao();
  const t = F.tomTatDuong(ENV);
  assert.strictEqual(t.duong.length, 2);
  assert.ok(t.duong.every((d) => d.chay === null));
  assert.strictEqual(t.hetDuong, false);
});

test('đường chính hết tiền, đường phụ trả lời ⇒ nói ĐÚNG đường nào hỏng, và lượt sau không hỏi lại ví cạn', async () => {
  const goi = [];
  await voiFetch(async (u) => { goi.push(u); return u.includes('chinh') ? HET_TIEN : TOT; }, async (log) => {
    const messages = [{ role: 'user', content: 'x' }];
    const r = await F.goiChat(messages, { env: ENV });
    assert.strictEqual(r.cauHinh.model, 'glm-thu');
    const t = F.tomTatDuong(ENV);
    assert.deepStrictEqual(t.duong.map((d) => [d.chay, d.lyDo]), [[false, 'HET_HAN_MUC'], [true, null]]);
    assert.strictEqual(t.hetDuong, false);
    goi.length = 0;
    await F.goiChat(messages, { env: ENV });
    assert.ok(goi.every((u) => u.includes('phu')), 'ví cạn mà vẫn bắt bác chờ thử lại');
    assert.ok(log.some((l) => l.includes('HET_HAN_MUC')), 'log phải có một dòng cho người vận hành');
  });
});

test('mọi đường đều cạn ⇒ hetDuong, và KHÔNG lộ khoá, địa chỉ, số dư', async () => {
  await voiFetch(async () => HET_TIEN, async (log) => {
    await assert.rejects(F.goiChat([{ role: 'user', content: 'x' }], { env: ENV }));
    const t = F.tomTatDuong(ENV);
    assert.strictEqual(t.hetDuong, true);
    for (const chu of [JSON.stringify(t), log.join('\n')]) assert.ok(!/khoa-bi-mat|invalid|1,088/.test(chu), chu);
  });
});

test('phân biệt ví cạn với gọi quá nhanh và khoá sai — ba cách sửa khác nhau', () => {
  const e = (providerStatus, providerMessage) => new F.LoiNhaCungCap('AI_PROVIDER_ERROR', { providerStatus, providerMessage });
  assert.strictEqual(F.lyDoHong(e(429, 'You exceeded your current quota')), 'HET_HAN_MUC');
  assert.strictEqual(F.lyDoHong(e(429, 'rate limit, slow down')), 'QUA_TAN_SUAT');
  assert.strictEqual(F.lyDoHong(e(402, '')), 'HET_HAN_MUC');
  assert.strictEqual(F.lyDoHong(e(401, '')), 'KHOA_BI_TU_CHOI');
  assert.strictEqual(F.lyDoHong(new F.LoiNhaCungCap('AI_TIMEOUT')), 'AI_TIMEOUT');
});
