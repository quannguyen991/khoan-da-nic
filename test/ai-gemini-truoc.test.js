'use strict';
/**
 * GEMINI ĐỨNG TRƯỚC CỔNG TRUNG GIAN. 30/12/2026, chủ dự án chọn: cổng qwen hết hạn mức và không
 * đọc được ảnh, nên mọi lượt đều phải qua nó rồi mới tới Gemini.
 *
 * Kèm một chốt: Gemini treo cả nhà cung cấp thì không được thử hết sáu khoá rồi hết giờ, phải
 * còn kịp sang cổng dự phòng.
 */
const test = require('node:test');
const assert = require('node:assert');
const F = require('../backend/src/ai/fable-client');

const ENV = {
  LLM_API_BASE: 'https://cong.example/v1', LLM_API_KEY: 'k', RISK_LLM_MODEL: 'qwen-thu',
  GEMINI_API_KEY: 'g0', GOOGLE_AI_STUDIO_KEY_1: 'g1', GOOGLE_AI_STUDIO_KEY_2: 'g2', GOOGLE_AI_STUDIO_KEY_3: 'g3',
};
const HOI = [{ role: 'user', content: 'x' }];
const TOT = { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: '{"a":1}' } }] }) };
const treo = (tin) => new Promise((_, tuChoi) => {
  tin.addEventListener('abort', () => tuChoi(Object.assign(new Error('abort'), { name: 'AbortError' })));
});

async function voiFetch(gia, chay) {
  const that = global.fetch;
  global.fetch = gia;
  F.xoaCauDao();
  try { await chay(); } finally { global.fetch = that; F.xoaCauDao(); }
}

test('có khoá Gemini và cổng trung gian ⇒ Gemini đứng trước, cổng làm dự phòng', () => {
  const duong = F.layCacDuong(ENV);
  assert.strictEqual(duong[0].noiChay, 'gemini');
  assert.strictEqual(duong.at(-1).model, 'qwen-thu');
  assert.strictEqual(duong.at(-1).laDuPhong, true);
  assert.strictEqual(duong[0].timeout, 20_000, 'đường đầu không được chờ tới 45 giây');
});

test('cổng đứng trước các đường chót gemini-3.6-flash', () => {
  const chuoi = F.chuoiDuong(ENV);
  assert.strictEqual(chuoi[0].model, 'gemini-3.5-flash-lite');
  const cong = chuoi.findIndex((d) => d.model === 'qwen-thu');
  const chot = chuoi.findIndex((d) => d.model === 'gemini-3.6-flash');
  assert.ok(cong > 0 && cong < chot, `cổng ${cong}, chót ${chot}`);
  assert.strictEqual(chuoi[chot].timeout, 45_000);
});

test('AI_UU_TIEN=gateway trả lại thứ tự cũ; không có khoá Gemini thì không đổi gì', () => {
  assert.strictEqual(F.layCacDuong({ ...ENV, AI_UU_TIEN: 'gateway' })[0].model, 'qwen-thu');
  const chiCong = F.layCacDuong({ LLM_API_BASE: ENV.LLM_API_BASE, LLM_API_KEY: 'k', RISK_LLM_MODEL: 'qwen-thu' });
  assert.deepStrictEqual(chiCong.map((d) => d.model), ['qwen-thu']);
});

test('mô hình chạy tại chỗ vẫn đứng đầu: nội dung không được tự ra ngoài', () => {
  const duong = F.layCacDuong({ ...ENV, LLM_CUC_BO: '1' });
  assert.strictEqual(duong[0].laCucBo, true);
});

test('hai đường Gemini treo ⇒ bỏ các khoá còn lại, sang cổng dự phòng', async () => {
  const goi = [];
  const env = { ...ENV, GEMINI_MODEL_NHANH: 'tat', GEMINI_TIMEOUT_MS: '40' };
  await voiFetch(async (u, o) => {
    goi.push(u.includes('cong.example') ? 'cong' : 'gemini');
    return u.includes('cong.example') ? TOT : treo(o.signal);
  }, async () => {
    const r = await F.goiChat(HOI, { env });
    assert.strictEqual(r.cauHinh.model, 'qwen-thu');
    assert.deepStrictEqual(goi, ['gemini', 'gemini', 'cong']);
  });
});

test('Gemini báo lỗi nhanh (hết lượt) thì vẫn thử lần lượt đủ các khoá', async () => {
  const khoa = [];
  const env = { ...ENV, GEMINI_MODEL_NHANH: 'tat' };
  await voiFetch(async (u, o) => {
    if (u.includes('cong.example')) return TOT;
    khoa.push(o.headers.authorization.slice(-2));
    return khoa.length < 4 ? { ok: false, status: 429, text: async () => 'quota' } : TOT;
  }, async () => {
    const r = await F.goiChat(HOI, { env });
    assert.strictEqual(r.cauHinh.noiChay, 'gemini');
    assert.deepStrictEqual(khoa, ['g0', 'g1', 'g2', 'g3']);
  });
});

test('/api/suc-khoe khai đúng đường đang đứng đầu', () => {
  const sv = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'backend', 'server.js'), 'utf8');
  assert.match(sv, /const c = layCacDuong\(\)\[0\] \|\| layCauHinh\(\);/);
});
