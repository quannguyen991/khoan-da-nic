'use strict';
/**
 * TRẦN CHỜ CHUNG VÀ KHOÁ HẾT LƯỢT NGÀY (23/12/2026).
 *
 * Đo cùng ngày: app chỉ chờ 30 giây với tin chữ, còn chuỗi AI cộng trần của từng đường (35 + 45 giây mỗi
 * khoá) nên máy chủ gọi tiếp cho một câu trả lời không còn ai đọc, và ăn mất lượt miễn phí (20 lượt/ngày
 * mỗi khoá). Khoá đã hết lượt ngày thì 5 phút sau vẫn bị gọi lại.
 */
const test = require('node:test');
const assert = require('node:assert');
const F = require('../backend/src/ai/fable-client');

const ENV = {
  LLM_API_BASE: 'https://chinh.invalid/v1', LLM_API_KEY: 'k1', RISK_LLM_MODEL: 'qwen-thu',
  LLM_API_BASE2: 'https://phu.invalid/v1', LLM_API_KEY2: 'k2', RISK_LLM_MODEL2: 'glm-thu',
};
const HOI = [{ role: 'user', content: 'x' }];
const TOT = { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: '{"signals":[]}' } }] }) };
const loi = (status, than) => ({ ok: false, status, text: async () => than });
/** Máy chủ treo: chỉ kết thúc khi bị huỷ. */
const treo = (signal) => new Promise((_, hong) => {
  const giu = setTimeout(() => hong(new Error('test treo quá lâu')), 20_000);
  signal.addEventListener('abort', () => { clearTimeout(giu); hong(Object.assign(new Error('abort'), { name: 'AbortError' })); });
});

async function voiFetch(gia, viec) {
  const cu = globalThis.fetch; const loiCu = console.error;
  globalThis.fetch = gia; console.error = () => {};
  F.xoaCauDao();
  try { await viec(); } finally { globalThis.fetch = cu; console.error = loiCu; F.xoaCauDao(); }
}

test('đường chính treo: cắt đúng trần chung, không gọi tiếp đường sau khi hết giờ', async () => {
  const goi = [];
  await voiFetch((u, o) => { goi.push(u); return treo(o.signal); }, async () => {
    const t = Date.now();
    await assert.rejects(F.goiChat(HOI, { env: ENV, hanChot: Date.now() + 2000 }), { ma: 'AI_TIMEOUT' });
    assert.ok(Date.now() - t < 3500, `mất ${Date.now() - t} ms`);
    assert.strictEqual(goi.length, 1);
  });
});

test('đường chính hỏng nhanh: đường dự phòng vẫn được dùng trong phần giờ còn lại', async () => {
  await voiFetch(async (u) => (u.includes('chinh') ? loi(403, '{"error":{"message":"insufficient user quota"}}') : TOT), async () => {
    const r = await F.goiChat(HOI, { env: ENV, hanChot: Date.now() + 5000 });
    assert.strictEqual(r.cauHinh.model, 'glm-thu');
  });
});

test('bị cắt vì sắp hết giờ thì không tính lỗi cho đường đó', async () => {
  await voiFetch((u, o) => treo(o.signal), async () => {
    for (let i = 0; i < 3; i += 1) await assert.rejects(F.goiChat(HOI, { env: ENV, hanChot: Date.now() + 1600 }));
    assert.strictEqual(F.locDuongConSong(F.layCacDuong(ENV), Date.now()).length, 2);
    assert.ok(F.tomTatDuong(ENV).duong.every((d) => d.chay === null));
  });
});

test('không đủ giờ cho một lượt thì không gọi, và nói rõ là quá giờ', async () => {
  const goi = [];
  await voiFetch(async (u) => { goi.push(u); return TOT; }, async () => {
    await assert.rejects(F.goiChat(HOI, { env: ENV, hanChot: Date.now() + 200 }), { ma: 'AI_TIMEOUT' });
    assert.strictEqual(goi.length, 0);
  });
});

// Đúng dạng thân lỗi Google đo ngày 23/12/2026: tên hạn mức và giờ chờ nằm SAU ký tự thứ 300.
const HET_LUOT_NGAY = JSON.stringify([{ error: {
  code: 429,
  message: `You exceeded your current quota, please check your plan and billing details. ${'Xem thêm ở trang hướng dẫn. '.repeat(12)}Please retry in 16h42m20.09s.`,
  details: [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier', quotaValue: '20' }] }],
} }]);
const HET_LUOT_PHUT = '{"error":{"code":429,"message":"You exceeded your current quota. quotaId: GenerateRequestsPerMinutePerProjectPerModel-FreeTier. Please retry in 33s."}}';
const G = { GOOGLE_AI_STUDIO_KEY_1: 'g1' };   // GEMINI_API_KEY đứng một mình thành đường CHÍNH, khoá cầu dao khác
const GIO = 3600_000;

test('khoá hết lượt NGÀY thì nghỉ tới giờ nhà cung cấp báo, không phải 5 phút', async () => {
  await voiFetch(async (u) => (u.includes('phu') ? TOT : loi(429, HET_LUOT_NGAY)), async () => {
    const env = { ...G, LLM_API_BASE2: ENV.LLM_API_BASE2, LLM_API_KEY2: 'k2', RISK_LLM_MODEL2: 'glm-thu', LLM_API_BASE: ENV.LLM_API_BASE, LLM_API_KEY: 'k1', RISK_LLM_MODEL: 'qwen-thu' };
    const duong = F.layCacDuong(env);
    const gemini = duong.find((d) => d.noiChay === 'gemini');
    await assert.rejects(F.goiChat(HOI, { env: G }));
    const conSong = (sau) => F.locDuongConSong(duong, Date.now() + sau).some((d) => d.nhanKhoa === gemini.nhanKhoa);
    assert.strictEqual(conSong(6 * 60_000), false, '6 phút sau vẫn phải nghỉ');
    assert.strictEqual(conSong(16 * GIO), false);
    assert.strictEqual(conSong(17 * GIO), true, 'qua giờ báo thì dùng lại');
  });
});

test('quá nhịp theo PHÚT thì chỉ nghỉ ngắn như cũ', async () => {
  await voiFetch(async () => loi(429, HET_LUOT_PHUT), async () => {
    const env = { ...ENV, ...G };
    const duong = F.layCacDuong(env);
    await assert.rejects(F.goiChat(HOI, { env }));
    assert.strictEqual(F.locDuongConSong(duong, Date.now() + 6 * 60_000).length, duong.length);
  });
});

test('/api/analyze trả lời trong trần chờ kể cả khi AI treo, và khai thật là không có AI đọc', async () => {
  const http = require('node:http');
  const aiTreo = http.createServer(() => {});
  await new Promise((r) => aiTreo.listen(0, '127.0.0.1', r));
  // Đặt trước khi nạp server: dotenv không ghi đè biến đã có, nên test không chạm khoá thật.
  Object.assign(process.env, {
    LLM_API_BASE: `http://127.0.0.1:${aiTreo.address().port}/v1`, LLM_API_KEY: 'gia', RISK_LLM_MODEL: 'gia',
    LLM_API_BASE2: '', LLM_API_KEY2: '', LLM_DU_PHONG_BASE: '', LLM_CUC_BO: '', GEMINI_API_KEY: '', GEMINI_API_KEYS: '',
    GOOGLE_AI_STUDIO_KEY_1: '', GOOGLE_AI_STUDIO_KEY_2: '', GOOGLE_AI_STUDIO_KEY_3: '', GOOGLE_AI_STUDIO_KEY_4: '', GOOGLE_AI_STUDIO_KEY_5: '',
    AI_HAN_CHOT_MS: '2000',
  });
  const { app } = require('../backend/server');
  const may = app.listen(0);
  const loiCu = console.error; console.error = () => {};
  F.xoaCauDao();
  try {
    await new Promise((r) => may.once('listening', r));
    const t = Date.now();
    const res = await fetch(`http://127.0.0.1:${may.address().port}/api/analyze`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ vanBan: 'Mai cháu qua chơi, bà nhớ để phần cơm nhé.' }),
      signal: AbortSignal.timeout(15_000),
    });
    const j = await res.json();
    assert.ok(Date.now() - t < 6000, `mất ${Date.now() - t} ms`);
    assert.strictEqual(j.aiDaChay, false);
    assert.ok(j.chuaKiem.length > 0);
  } finally {
    console.error = loiCu; F.xoaCauDao();
    may.close(); aiTreo.closeAllConnections(); aiTreo.close();
  }
});
