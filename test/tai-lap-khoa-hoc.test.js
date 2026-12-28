'use strict';
/** PHASE 6: cỡ mẫu tính lại được, SBOM đúng khuôn và tất định, tài liệu không nói quá số đo. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const GOC = path.join(__dirname, '..');
const doc = (p) => fs.readFileSync(path.join(GOC, p), 'utf8');
const T = require('../scripts/tinh-co-mau.js');
const { dung } = require('../scripts/tao-sbom.js');

test('cỡ mẫu: t-test chính xác, bù bỏ cuộc, McNemar; bảng trong tài liệu khớp số tính', () => {
  const c = T.capDoi({ d: 0.5 }), h = T.haiNhom({ d: 0.5 });
  assert.deepStrictEqual([c, T.buBoCuoc(c, 0.15), h, T.buBoCuoc(h, 0.15, 4)], [34, 40, 128, 152]);
  // Lực kiểm định công bố rộng rãi cho hai ca này: 0,8078 và 0,8015.
  assert.ok(Math.abs(T.lucT(33, 0.5 * Math.sqrt(34), 0.05) - 0.8078) < 5e-4);
  assert.ok(Math.abs(T.lucT(126, 0.5 * Math.sqrt(32), 0.05) - 0.8015) < 5e-4);
  const d = doc('docs/research/co-mau.md');
  for (const [p, l] of [[10, 5], [10, 4], [8, 4], [5, 3], [5, 2], [3, 1]]) {
    const n = String(T.mcnemar({ pDoi: p / 100, lech: l / 100 })).replace(/\B(?=(\d{3})+$)/g, '.');
    assert.ok(d.includes(`| ${p}% | ${l} điểm | ${n} |`), `${p}% ${l} điểm phải là ${n}`);
  }
});

test('SBOM: CycloneDX 1.6, không trùng mã, có băm, tất định, tự khai là chưa đủ', () => {
  const b = dung();
  assert.deepStrictEqual([b.bomFormat, b.specVersion, b.compositions[0].aggregate], ['CycloneDX', '1.6', 'incomplete']);
  assert.match(b.serialNumber, /^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.strictEqual(JSON.stringify(dung()), JSON.stringify(b));
  assert.strictEqual(new Set(b.components.map((c) => c['bom-ref'])).size, b.components.length);
  const DAI = { 'SHA-1': 40, 'SHA-256': 64, 'SHA-384': 96, 'SHA-512': 128 };
  for (const c of b.components) {
    assert.match(c.purl, /^pkg:(npm|maven)\/\S+@\S+$/); assert.ok(['required', 'optional', 'excluded'].includes(c.scope));
    if (c.purl.startsWith('pkg:npm')) assert.ok(c.hashes.every((x) => x.content.length === DAI[x.alg]), c.purl);
  }
  const khai = JSON.parse(doc('package.json'));
  for (const t of Object.keys(khai.dependencies)) assert.ok(b.components.some((c) => (c.group ? `${c.group}/${c.name}` : c.name) === t && c.scope !== 'excluded'), t);
});

test('tài liệu nói đúng số đo và không nói quá', () => {
  const l = doc('docs/research/phan-tich-loi-va-ket-qua-am.md');
  const r = JSON.parse(doc('eval/results/latest.json')); const a = JSON.parse(doc('eval/results/khoanbench-adv.json'));
  const pt = (x) => `${(x * 100).toFixed(1).replace('.', ',')}%`;
  // Tài liệu gắn với một phiên bản luật. Đo lại bằng bản khác thì viết bản mới, đừng để số cũ đứng tên bản mới.
  assert.ok(l.includes(`Bộ luật ${r.metadata.ruleVersion}`), 'latest.json đã đổi phiên bản luật, cập nhật phân tích lỗi');
  for (const x of [pt(r.chiSo.dangerousRecall), pt(r.chiSo.highRiskFP), pt(r.chiSo.fpTrenLatChat), pt(a.ablation.A0.ASR_flip.uocLuong), pt(a.ablation.A4.ASR_flip.uocLuong), pt(a.ablation.A4.theoHo['OB-1'].FP), pt(a.ablation.A4.theoHo['OB-2'].FP), pt(a.ablation.A1.RA), pt(a.ablation.A4.RA)]) assert.ok(l.includes(x), x);
  assert.ok(l.includes(`bộ luật ${a.metadata.ruleVersion}`), 'bộ chống né phải ghi đúng phiên bản luật nó được đo');
  assert.strictEqual(r.metadata.aiDaChay, false); assert.match(l, /không gọi AI/);
  assert.match(l, /Không có mẫu thật nào/); assert.match(doc('docs/research/README.md'), /Chưa có nghiên cứu nào/);
  assert.match(doc('docs/research/mau-dang-ky-truoc-osf.md'), /Chưa nộp/); assert.match(doc('docs/research/chuoi-cung-ung.md'), /chưa đạt L1/);
});
