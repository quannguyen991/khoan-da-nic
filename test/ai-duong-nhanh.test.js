'use strict';
/**
 * ĐƯỜNG GEMINI NHANH CHO TIN CHỮ (28/12/2026).
 * Đo bằng đúng lời nhắc của app: `gemini-3.6-flash` có lượt chạm trần 28 giây, `gemini-3.5-flash-lite` 1–5 giây.
 * Gateway chính hết ví nên mọi lượt đều rơi xuống Gemini, tức bác nào cũng phải chờ con số đó.
 */
const test = require('node:test');
const assert = require('node:assert');
const F = require('../backend/src/ai/fable-client');

const ENV = { LLM_API_BASE: 'https://chinh.test/v1', LLM_API_KEY: 'k', RISK_LLM_MODEL: 'qwen-thu', GOOGLE_AI_STUDIO_KEY_1: 'g1', GOOGLE_AI_STUDIO_KEY_2: 'g2' };
const HOI = [{ role: 'user', content: 'x' }];
const TOT = { ok: true, json: async () => ({ choices: [{ message: { content: '{}' } }] }) };
const HET_VI = { ok: false, status: 402, text: async () => 'Insufficient balance' };

async function voi(tra, lam) {
  const goc = globalThis.fetch; const goi = [];
  globalThis.fetch = async (u, o) => { const model = JSON.parse(o.body).model; goi.push(model); return tra(model); };
  F.xoaCauDao();
  try { await lam(goi); } finally { globalThis.fetch = goc; F.xoaCauDao(); }
}

test('gateway hết ví: tin chữ đi đường nhanh trước, không đợi model chậm', async () => {
  await voi((m) => (m === 'qwen-thu' ? HET_VI : TOT), async (goi) => {
    const r = await F.goiChat(HOI, { env: ENV });
    assert.deepStrictEqual(goi, ['qwen-thu', 'gemini-3.5-flash-lite']);
    assert.strictEqual(r.cauHinh.model, 'gemini-3.5-flash-lite', '§11: khai đúng model đã trả lời');
    assert.strictEqual(r.cauHinh.noiChay, 'gemini');
  });
});

test('đường nhanh hỏng cả hai khoá thì vẫn còn model lớn hơn đỡ', async () => {
  await voi((m) => (m === 'gemini-3-flash-preview' ? TOT : HET_VI), async (goi) => {
    const r = await F.goiChat(HOI, { env: ENV });
    assert.deepStrictEqual(goi, ['qwen-thu', 'gemini-3.5-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3-flash-preview']);
    assert.strictEqual(r.cauHinh.model, 'gemini-3-flash-preview');
  });
});

/* 30/12/2026: `3.6-flash` hỏng 8/8 lượt chữ, 5/5 lượt ảnh. Nó chỉ còn là đường chót, phòng khi bản preview bị gỡ. */
test('bản preview bị gỡ ở mọi khoá thì còn 3.6-flash', async () => {
  await voi((m) => (m === 'gemini-3.6-flash' ? TOT : HET_VI), async (goi) => {
    const r = await F.goiChat(HOI, { env: ENV, canThiGiac: true });
    assert.deepStrictEqual(goi, ['gemini-3-flash-preview', 'gemini-3-flash-preview', 'gemini-3.6-flash']);
    assert.strictEqual(r.cauHinh.model, 'gemini-3.6-flash');
  });
});

test('tin có ảnh KHÔNG đi đường nhanh: chưa đo bản nhẹ đọc ảnh', async () => {
  await voi(() => TOT, async (goi) => {
    await F.goiChat(HOI, { env: ENV, canThiGiac: true });
    assert.deepStrictEqual(goi, ['gemini-3-flash-preview']);
  });
});

test('đường nhanh bỏ cuộc sớm để còn giờ cho đường sau, và tắt được bằng cấu hình', () => {
  const nhanh = F.chuoiDuong(ENV).filter((d) => d.model === 'gemini-3.5-flash-lite');
  assert.strictEqual(nhanh.length, 2);
  for (const d of nhanh) { assert.ok(d.timeout <= 8000); assert.strictEqual(d.coThiGiac, false); }
  assert.ok(!F.chuoiDuong({ ...ENV, GEMINI_MODEL_NHANH: 'tat' }).some((d) => /lite/.test(d.model)));
  assert.ok(!F.chuoiDuong({ ...ENV, GEMINI_MODEL: 'gemini-tu-chon' }).some((d) => /lite|3\.6|preview/.test(d.model)), 'người vận hành đã chọn model thì theo họ');
  assert.ok(!F.chuoiDuong({ LLM_API_BASE: ENV.LLM_API_BASE, LLM_API_KEY: 'k' }).some((d) => d.noiChay === 'gemini'), 'không có khoá thì không dựng đường');
});

test('khoá đầu kẹt thì khoá thứ hai chạy đua, không bắt bác chờ hết trần', async () => {
  let lan = 0;
  const ket = () => new Promise((r) => { setTimeout(() => r(TOT), 6000).unref(); });
  await voi((m) => (m === 'qwen-thu' ? HET_VI : (lan++ === 0 ? ket() : TOT)), async (goi) => {
    const t = Date.now();
    const r = await F.goiChat(HOI, { env: ENV });
    assert.ok(Date.now() - t < 4000, `mất ${Date.now() - t} ms`);
    assert.strictEqual(goi.length, 3);
    assert.strictEqual(r.cauHinh.nhanKhoa, 'gemini#1', 'khai đúng khoá đã trả lời');
  });
});

test('khoá đầu kẹt rồi cả hai cùng hỏng thì vẫn xuống model cũ', async () => {
  const cham = () => new Promise((r) => { setTimeout(() => r(HET_VI), 2700); });
  await voi((m) => (m === 'gemini-3-flash-preview' ? TOT : m === 'qwen-thu' ? HET_VI : cham()), async () => {
    assert.strictEqual((await F.goiChat(HOI, { env: ENV })).cauHinh.model, 'gemini-3-flash-preview');
  });
});

test('/api/suc-khoe kể đủ đường nhanh', () => {
  assert.ok(F.tomTatDuong(ENV).duong.some((d) => d.model === 'gemini-3.5-flash-lite' && d.chay === null));
});
