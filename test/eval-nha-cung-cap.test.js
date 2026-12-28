'use strict';
/** Pha 4: hai đường đo miễn phí. Trọng tâm: mẫu không tự soạn KHÔNG BAO GIỜ rời máy, và dừng giữa chừng thì không ra số. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { chonNhaCungCap, kiemTruoc, nguonMau, taoGianNhip } = require('../eval/lib/nha-cung-cap');
const B = require('../eval/lib/bo-danh-gia');
const dem = require('../eval/lib/bo-nho-dem');
const { goiChat } = require('../backend/src/ai/fable-client');

const mau = (id, o = {}) => ({ id, noi_dung: `thử ${id}`, muc_do: 'CHUA_THAY', toi_da: 'CHUA_THAY', ngon_ngu: 'vi', nguon: 'tai_dung', _lo: 'x', ...o });
const gemini = (env = {}) => ({ ...chonNhaCungCap({ EVAL_PROVIDER: 'gemini_free', GEMINI_FREE_API_KEY: 'khoa-gia', ...env }), nhip: async () => {} });

test('chỉ mẫu tự soạn được gửi đi; nhãn lạ, mẫu thật, tin người dùng báo, nguồn mở đều bị từ chối', async () => {
  for (const n of ['that', 'nguoi_dung_bao', 'nguon_mo', 'bao_chi', 'nhan_moi_chua_xet', undefined]) assert.notStrictEqual(nguonMau({ nguon: n }), 'synthetic', String(n));
  assert.notStrictEqual(nguonMau({ nguon: 'tai_dung', source: 'real_consented' }), 'synthetic');
  assert.strictEqual(nguonMau({ nguon: 'tai_dung', source: 'synthetic' }), 'synthetic');
  let soGoi = 0; const goi = async () => { soGoi += 1; return { signals: [], loi: null }; };
  await assert.rejects(B.chayMotMau(mau('a', { nguon: 'nguoi_dung_bao' }), { dungAi: true, dungCache: false, nha: gemini(), goi }), /không phải mẫu tự soạn/);
  await assert.rejects(B.chayTatCa([mau('b', { nguon: 'that' })], { dungAi: true, dungCache: false, nha: gemini(), goi }), /không được gửi đi/);
  assert.strictEqual(soGoi, 0);
});

test('nhịp gọi nằm trong 5–15 lượt/phút và được giữ kể cả khi gọi dồn', async () => {
  for (const [vao, ra] of [['999', 15], ['1', 5], [undefined, 10], ['12', 12]]) assert.strictEqual(chonNhaCungCap({ EVAL_PROVIDER: 'gemini_free', GEMINI_FREE_API_KEY: 'x', EVAL_RPM: vao }).rpm, ra);
  let gio = 0; const luc = []; const nhip = taoGianNhip(10, { gio: () => gio, nghi: async (ms) => { luc.push(ms); } });
  await Promise.all([nhip(), nhip(), nhip()]); assert.deepStrictEqual(luc, [6000, 12000]);
  gio = 60_000; await nhip(); assert.strictEqual(luc.length, 2);
});

test('gemini_free chỉ dùng một khoá; ollama chỉ được ở trong máy; tên lạ thì báo lỗi', () => {
  assert.strictEqual(gemini({ GEMINI_FREE_API_KEY: 'k1,k2' }).duong.key, 'k1');
  assert.strictEqual(chonNhaCungCap({}), null);
  assert.throws(() => chonNhaCungCap({ EVAL_PROVIDER: 'gemini_free' }), /GEMINI_FREE_API_KEY/);
  assert.throws(() => chonNhaCungCap({ EVAL_PROVIDER: 'khac' }), /không có/);
  for (const b of ['http://10.0.0.5:11434', 'https://ollama.example.com', 'http://127.0.0.1.evil.com']) assert.throws(() => chonNhaCungCap({ EVAL_PROVIDER: 'ollama', EVAL_OLLAMA_BASE: b }), /chính máy này/, b);
  const o = chonNhaCungCap({ EVAL_PROVIDER: 'ollama' });
  assert.strictEqual(o.duong.model, 'qwen3:1.7b'); assert.strictEqual(o.duong.base, 'http://127.0.0.1:11434/v1'); assert.ok(o.choPhep(mau('t', { nguon: 'that' })));
});

test('ollama: thiếu mô hình hoặc cửa sổ ngữ cảnh nhỏ thì dừng TRƯỚC khi đo', async () => {
  const o = chonNhaCungCap({ EVAL_PROVIDER: 'ollama' });
  const gia = (ten, ctx) => async (u) => ({ ok: true, json: async () => (u.endsWith('/tags') ? { models: ten ? [{ name: ten }] : [] } : u.endsWith('/ps') ? { models: [{ name: ten, context_length: ctx }] } : {}) });
  await assert.rejects(kiemTruoc(o, gia(null)), /ollama pull qwen3:1\.7b/);
  await assert.rejects(kiemTruoc(o, gia('qwen3:1.7b', 4096)), /OLLAMA_CONTEXT_LENGTH/);
  await assert.rejects(kiemTruoc(o, async () => { throw new TypeError('fetch failed'); }), /chưa chạy/);
  await kiemTruoc(o, gia('qwen3:1.7b', 32768));
});

test('lưu sau từng mẫu, hết hạn mức ngày thì dừng ngay, chạy lại chỉ gọi phần còn thiếu', async () => {
  const ma = `kd-thu-${process.pid}-${Date.now()}`; const nha = gemini(); nha.songSong = 1; nha.duong = { ...nha.duong, model: ma };
  const ds = [1, 2, 3, 4, 5, 6].map((i) => mau(`${ma}-${i}`)); const V = require('../backend/src/version');
  const tep = ds.map((m) => { const k = dem.khoaCache(m.noi_dung, { model: ma, promptVersion: V.PROMPT_VERSION, mucSuyLuan: nha.duong.mucSuyLuan }); return path.join(dem.THU_MUC, k.slice(0, 2), `${k}.json`); });
  try {
    let n = 0; const het = async () => { n += 1; return n <= 2 ? { signals: [], loi: null, moHinhThat: ma } : { signals: [], loi: 'AI_PROVIDER_ERROR', chiTiet: { providerStatus: 429, nghiMs: 3_600_000 } }; };
    const a = await B.chayTatCa(ds, { dungAi: true, songSong: 1, nha, goi: het });
    assert.strictEqual(n, 3, 'mẫu hết hạn mức không được thử lại'); assert.strictEqual(a.filter(Boolean).length, 3); assert.strictEqual(tep.filter((t) => fs.existsSync(t)).length, 2);
    let m = 0; const b = await B.chayTatCa(ds, { dungAi: true, songSong: 1, nha, goi: async () => { m += 1; return { signals: [], loi: null, moHinhThat: ma }; } });
    assert.strictEqual(m, 4); assert.ok(b.every((r) => r && !r.hong)); assert.strictEqual(b[0].moHinhThat, ma, 'đệm phải nhớ mô hình đã trả lời');
  } finally { for (const t of tep) { fs.rmSync(t, { force: true }); try { fs.rmdirSync(path.dirname(t)); } catch { /* còn tệp khác */ } } }
});

test('bộ đo chỉ định một đường thì không rơi sang đường dự phòng', async (t) => {
  const cu = globalThis.fetch; const den = []; t.after(() => { globalThis.fetch = cu; });
  globalThis.fetch = async (u) => { den.push(u); return { ok: false, status: 500, text: async () => 'x' }; };
  await assert.rejects(goiChat([{ role: 'user', content: 'a' }], { duong: { base: 'http://a.test/v1', key: 'k', model: 'm', timeout: 1000, noiChay: 'gemini' }, env: { LLM_API_BASE: 'http://b.test/v1', LLM_API_KEY: 'k' } }));
  assert.deepStrictEqual(den, ['http://a.test/v1/chat/completions']);
});

test('dòng lệnh: thiếu cấu hình hoặc đòi ghi đè latest.json thì dừng', () => {
  const chay = (env, ...co) => spawnSync(process.execPath, ['eval/run.js', '--ai', ...co], { cwd: path.join(__dirname, '..'), encoding: 'utf8', env: { ...process.env, ...env } });
  const a = chay({ EVAL_PROVIDER: 'khong-co' }); assert.strictEqual(a.status, 1); assert.match(a.stdout, /không có/);
  const b = chay({ EVAL_PROVIDER: 'gemini_free', GEMINI_FREE_API_KEY: 'x' }, '--ghi'); assert.strictEqual(b.status, 1); assert.match(b.stdout, /không ghi đè latest/);
});
