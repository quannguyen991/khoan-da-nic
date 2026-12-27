'use strict';
/** Chỉ số thêm 27/12/2026: precision, ECE, độ trễ, tách nguồn, cổng so mốc. */
const test = require('node:test');
const assert = require('node:assert');
const H = require('../eval/lib/hieu-chuan');
const { soVoiMoc } = require('../eval/lib/so-moc');
const { tinhChiSo } = require('../eval/lib/bo-danh-gia');

const m = (id, muc, score, o = {}) => ({
  mau: { id, muc_do: muc, toi_da: muc, ngon_ngu: 'vi', nguon: o.nguon || 'tu_soan', ...o.mau },
  nhan: o.nhan || (score >= 45 ? 'CAO' : score >= 20 ? 'NGHI_NGO' : 'CHUA_THAY'),
  score, overrides: o.overrides || [], hong: Boolean(o.hong), msLuat: o.ms ?? 1,
});

test('đẳng điệu: xác suất không bao giờ giảm khi điểm tăng', () => {
  const bac = H.hocDangDieu([[0, 0], [10, 1], [20, 0], [30, 1], [40, 0], [50, 1]].map(([x, y]) => ({ x, y })));
  for (let i = 1; i < bac.length; i += 1) assert.ok(bac[i][1] >= bac[i - 1][1]);
});

test('ECE: điểm phân lớp hoàn hảo ⇒ gần 0; điểm vô nghĩa ⇒ xác suất về tỷ lệ nền, không bịa tự tin', () => {
  const tot = Array.from({ length: 200 }, (_, i) => m(`t${i}`, i % 2 ? 'CAO' : 'CHUA_THAY', i % 2 ? 60 : 5));
  assert.ok(H.tinhECE(tot).ece < 0.01);
  const vo = Array.from({ length: 400 }, (_, i) => m(`v${i}`, i % 2 ? 'CAO' : 'CHUA_THAY', 30));
  const r = H.tinhECE(vo);
  assert.ok(Math.abs(r.brier - 0.25) < 0.01, 'điểm không mang thông tin thì Brier phải là 0,25');
});

test('ECE: thiếu một lớp hoặc quá ít mẫu ⇒ null kèm lý do, KHÔNG phải 0', () => {
  const mot = Array.from({ length: 100 }, (_, i) => m(`x${i}`, 'CAO', 60));
  assert.strictEqual(H.tinhECE(mot).ece, null);
  assert.strictEqual(H.tinhECE([]).ece, null);
});

test('precision: không báo CAO lượt nào ⇒ null, không phải 100%', () => {
  assert.strictEqual(H.tinhPrecision([m('a', 'CHUA_THAY', 0)]).precisionCao, null);
  assert.strictEqual(H.tinhPrecision([m('a', 'CAO', 60), m('b', 'CHUA_THAY', 60)]).precisionCao, 0.5);
});

test('phân vị là một lượt đã xảy ra', () => {
  assert.strictEqual(H.phanVi([5, 1, 3], 0.5), 3);
  assert.strictEqual(H.phanVi(Array.from({ length: 100 }, (_, i) => i + 1), 0.95), 95);
  assert.strictEqual(H.phanVi([], 0.5), null);
});

test('mẫu tự soạn và mẫu thật KHÔNG gộp; nhóm rỗng là null chứ không phải 0% hay 100%', () => {
  const r = H.tachTheoNguon([m('a', 'CAO', 60), m('b', 'CAO', 0, { nguon: 'that' })], tinhChiSo);
  assert.strictEqual(r.synthetic.chiSo.dangerousRecall, 1);
  assert.strictEqual(r.real_consented.chiSo.dangerousRecall, 0);
  const rong = H.tachTheoNguon([m('a', 'CAO', 60)], tinhChiSo).real_consented;
  assert.deepStrictEqual(rong, { soMau: 0, chiSo: null });
});

test('cổng so mốc: tụt là đỏ, khác bộ mẫu hoặc khác chế độ thì từ chối so', () => {
  const b = (g = {}) => ({
    metadata: { datasetVersion: 'd', cheDo: 'chi_bo_luat', ruleVersion: '1', ...g.metadata },
    chiSo: { dangerousRecall: 0.9, highRiskFP: 0.01, fpTrenLatChat: 0, ...g.chiSo }, precision: { precisionCao: 0.9 },
  });
  assert.ok(soVoiMoc(b(), b()).ok);
  assert.ok(soVoiMoc(b({ chiSo: { dangerousRecall: 0.95 } }), b()).ok);
  assert.ok(!soVoiMoc(b({ chiSo: { dangerousRecall: 0.89 } }), b()).ok);
  assert.ok(!soVoiMoc(b({ chiSo: { highRiskFP: 0.02 } }), b()).ok);
  assert.ok(!soVoiMoc(b(), b({ metadata: { cheDo: 'bo_luat_va_ai' } })).ok);
  assert.ok(!soVoiMoc(b(), b({ metadata: { ruleVersion: '0' } })).ok, 'mốc cũ hơn luật hiện tại phải đỏ');
});

test('--offline khoá mạng thật: fetch và socket đều ném lỗi', () => {
  const s = require('node:fs').readFileSync(require('node:path').join(__dirname, '../eval/run.js'), 'utf8');
  assert.match(s, /globalThis\.fetch = chan/);
  assert.match(s, /Socket\.prototype\.connect = chan/);
});
