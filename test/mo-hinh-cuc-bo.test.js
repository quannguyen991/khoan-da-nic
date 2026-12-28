'use strict';
/** Pha 4: chỗ cắm mô hình ONNX trên máy. Dùng tensor giả; chưa có mô hình thật nào được chạy ở đây. */
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { taoBoTrichCucBo, anhXa, kiemCauHinh } = require('../backend/src/analysis/local-neural-extractor');
const { SIGNAL_IDS, SIGNAL_IDS_CHO_AI } = require('../backend/src/analysis/signal-registry');
const { analyze } = require('../backend/src/analysis/pipeline');

const CH = { nhan: [...SIGNAL_IDS], nguong: SIGNAL_IDS.map(() => 0.8) };
const logit = (bat) => Float32Array.from(SIGNAL_IDS, (id) => (bat.includes(id) ? 6 : -6));
const TIN = 'Em bên kho đây ạ. Chị gửi tiền vào số này giúp em nhé.';
class Tensor { constructor(t, d, dims) { Object.assign(this, { type: t, data: d, dims }); } }

function boGia({ ra = () => logit([]), sua = {}, byte = Buffer.from('gia'), boTep = false, ...khac } = {}) {
  const tm = fs.mkdtempSync(path.join(os.tmpdir(), 'kd-onnx-')); let moLan = 0; let chayLan = 0;
  if (!boTep) { fs.writeFileSync(path.join(tm, 'mo-hinh.onnx'), byte); fs.writeFileSync(path.join(tm, 'cau-hinh.json'), JSON.stringify({ ...CH, sha256: crypto.createHash('sha256').update(byte).digest('hex'), ...sua })); }
  const bo = taoBoTrichCucBo({ thuMuc: tm, tachTu: (s) => [0, ...s.split(' ').map((_, i) => i + 3), 2], ramTrong: () => 8e9,
    napOrt: () => ({ Tensor, InferenceSession: { create: async () => { moLan += 1; return { run: async (v) => { chayLan += 1; assert.strictEqual(v.input_ids.type, 'int64'); assert.deepStrictEqual(v.input_ids.dims, [1, v.input_ids.data.length]); return { logits: { data: await ra(chayLan) } }; } }; } } }), ...khac });
  return { bo, don: () => fs.rmSync(tm, { recursive: true, force: true }), so: () => ({ moLan, chayLan }) };
}
const imLang = async (viec) => { const cu = console.error; console.error = () => {}; try { return await viec(); } finally { console.error = cu; } };

test('ánh xạ: vượt ngưỡng ra present, còn lại unknown; không có absent, điểm hay mức', () => {
  const ra = anhXa(logit(['FIN_TRANSFER_REQUEST']), CH);
  assert.strictEqual(ra.length, SIGNAL_IDS.length); assert.deepStrictEqual(ra.filter((s) => s.state === 'present').map((s) => s.id), ['FIN_TRANSFER_REQUEST']);
  assert.deepStrictEqual([...new Set(ra.map((s) => s.state))].sort(), ['present', 'unknown']);
  assert.deepStrictEqual([...new Set(ra.flatMap((s) => Object.keys(s)))].sort(), ['confidence', 'id', 'state']);
  assert.strictEqual(anhXa([Math.log(4)], { nhan: ['a'], nguong: [0.8] })[0].state, 'unknown', 'bằng đúng ngưỡng thì chưa bật');
  for (const hong of [null, [], [1, 2], [NaN], [Infinity]]) assert.throws(() => anhXa(hong, { nhan: ['a'], nguong: [0.8] }), /DAU_RA_HONG/);
});

test('cấu hình lệch bảng tín hiệu hoặc ngưỡng vô lý thì không nhận mô hình', () => {
  kiemCauHinh(CH);
  for (const c of [null, {}, { ...CH, nhan: CH.nhan.slice(1), nguong: CH.nguong.slice(1) }, { ...CH, nhan: ['MA_LA', ...CH.nhan.slice(1)] }, { ...CH, nhan: [CH.nhan[1], ...CH.nhan.slice(1)] }, { ...CH, nguong: CH.nguong.map(() => 0) }, { ...CH, nguong: CH.nguong.slice(1) }]) assert.throws(() => kiemCauHinh(c), /CAU_HINH_MO_HINH_SAI/);
});

test('chạy được: bằng chứng là đúng câu bật cờ; mã direct-only không được bật; mô hình chỉ mở một lần', async () => {
  const camBat = SIGNAL_IDS.find((id) => !SIGNAL_IDS_CHO_AI.includes(id));
  const g = boGia({ ra: (lan) => logit(lan % 2 === 0 ? ['FIN_TRANSFER_REQUEST', camBat] : []) });
  try {
    const kq = await g.bo.trich(TIN); await g.bo.trich(TIN);
    assert.strictEqual(kq.daChay, true); const bat = kq.signals.filter((s) => s.state === 'present');
    assert.deepStrictEqual(bat.map((s) => [s.id, s.source, s.evidence[0].quote]), [['FIN_TRANSFER_REQUEST', 'local_onnx', 'Chị gửi tiền vào số này giúp em nhé.']]);
    assert.deepStrictEqual(g.so(), { moLan: 1, chayLan: 4 });
  } finally { g.don(); }
});

test('§4.3 — mọi ca hỏng: không ném lỗi, daChay:false, signals là null chứ không phải danh sách rỗng', async () => {
  const ca = [
    ['CHUA_CO_MO_HINH', { boTep: true }], ['CHUA_CO_BO_TACH_TU', { tachTu: null }], ['CAU_HINH_MO_HINH_SAI', { sua: { nguong: [] } }], ['TEP_MO_HINH_SAI', { sua: { sha256: '0'.repeat(64) } }],
    ['THIEU_BO_NHO', { ramTrong: () => 1e6 }], ['THIEU_BO_NHO', { ra: () => { throw new Error('std::bad_alloc'); } }], ['THIEU_BO_NHO', { ra: () => { throw new RangeError('Array buffer allocation failed'); } }],
    ['CHUA_CO_THU_VIEN', { napOrt: () => { throw new Error('Cannot find module'); } }], ['DAU_RA_HONG', { ra: () => Float32Array.from(SIGNAL_IDS, () => NaN) }], ['DAU_RA_HONG', { ra: () => new Float32Array(3) }],
    ['TACH_TU_HONG', { tachTu: () => [1.5] }], ['HET_GIO', { hanMs: 20, ra: () => new Promise((r) => { setTimeout(() => r(logit([])), 200); }) }],
  ];
  for (const [ma, o] of ca) { const g = boGia(o); try { assert.deepStrictEqual(await imLang(() => g.bo.trich(TIN)), { daChay: false, lyDo: ma, signals: null }, ma); } finally { g.don(); } }
  assert.strictEqual((await taoBoTrichCucBo({ thuMuc: '' }).trich(TIN)).lyDo, 'CHUA_CAU_HINH');
  const g = boGia({ ra: () => { throw new Error('hỏng'); } }); try { await imLang(async () => { await g.bo.trich(TIN); await g.bo.trich(TIN); }); assert.strictEqual(g.so().chayLan, 1, 'hỏng rồi thì không thử lại mỗi lượt'); } finally { g.don(); }
});

test('nối vào bộ luật: chỉ cộng cờ, không hạ mức; không chạy thì khai chưa có AI', () => {
  const s = (id, quote) => ({ id, state: 'present', source: 'local_onnx', confidence: 0.9, evidence: [{ quote }] }); const CAU = 'Chị gửi tiền vào số này giúp em nhé.';
  const khong = analyze({ vanBan: TIN }); assert.strictEqual(khong.aiDaChay, false); assert.ok(khong.chuaKiem.includes('ai_khong_chay'));
  const rong = analyze({ vanBan: TIN, neuralSignals: [] }); assert.strictEqual(rong.aiDaChay, true); assert.strictEqual(rong.nhan, khong.nhan);
  const co = analyze({ vanBan: TIN, neuralSignals: [s('FIN_TRANSFER_REQUEST', CAU), s('MAN_URGENCY', CAU), s('ID_DELIVERY_IMPERSONATION', 'Em bên kho đây ạ.')] });
  assert.ok(co.score > khong.score && co.maLyDo.includes('FIN_TRANSFER_REQUEST'));
  const bia = analyze({ vanBan: TIN, neuralSignals: [s('CRED_OTP_SHARE', 'đọc mã OTP cho em')] }); assert.ok(!bia.maLyDo.includes('CRED_OTP_SHARE'), 'câu trích bịa vẫn bị loại');
  const nguy = 'Tôi là công an, bác chuyển hết tiền vào tài khoản an toàn ngay.';
  for (const ds of [[], [{ id: 'FIN_SAFE_ACCOUNT', state: 'unknown', evidence: [] }]]) assert.strictEqual(analyze({ vanBan: nguy, neuralSignals: ds }).nhan, 'CAO');
  const loi = analyze({ vanBan: TIN, neuralSignals: [], aiError: 'AI_TIMEOUT' }); assert.ok(loi.chuaKiem.includes('ai_khong_phan_hoi'));
});

test('bản trong tiện ích trình duyệt ánh xạ y hệt bản máy chủ và vẫn khai chưa có mô hình', () => {
  const ctx = vm.createContext({ console }); vm.runInContext(fs.readFileSync(path.join(__dirname, '../extension/offscreen.js'), 'utf8'), ctx);
  const l = SIGNAL_IDS.map((_, i) => ((i * 37) % 13) - 6); assert.strictEqual(JSON.stringify(ctx.KD_KHUNG.anhXa(l, CH)), JSON.stringify(anhXa(l, CH)));
  assert.throws(() => ctx.KD_KHUNG.anhXa([NaN], { nhan: ['a'], nguong: [0.8] }), /DAU_RA_HONG/); assert.strictEqual(ctx.KD_KHUNG.trangThai().sanSang, false);
});
