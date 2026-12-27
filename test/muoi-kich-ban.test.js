'use strict';
/** Mười kịch bản 2025–2026: luật bắt đủ mức, tin lành cùng chủ đề không bị báo, chuỗi phiên gọi đúng tên. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { analyze } = require('../backend/src/analysis/pipeline');

const GOC = path.join(__dirname, '..');
const nap = (tep) => {
  const { outputFiles } = require('esbuild').buildSync({ entryPoints: [path.join(GOC, tep)], bundle: true, format: 'cjs', platform: 'node', write: false, define: { 'import.meta.env': '{}' } });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', outputFiles[0].text)(m, m.exports, require);
  return m.exports;
};
const C = nap('src/lib/chuoi-phien.ts');
const CAT = nap('src/catalog.ts');
const BAC = { CHUA_THAY: 0, NGHI_NGO: 1, CAO: 2 };
const MAU = fs.readFileSync(path.join(GOC, 'eval/kich-ban-2026/muoi-kich-ban.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
  .map((m) => ({ ...m, kq: analyze({ vanBan: m.noi_dung }) }));
// Báo oan đã biết, ghi trong README của bộ. Danh sách chỉ được ngắn đi.
const BIET_TRUOC = new Set(['kb26-lanh-14']);

test('đủ mười kịch bản, mỗi kịch bản ba tin lừa, không tin nào dưới mức tối thiểu', () => {
  const lua = MAU.filter((m) => m.muc_do !== 'CHUA_THAY');
  for (const k of C.KICH_BAN) assert.strictEqual(lua.filter((m) => m.ho === k).length, 3, k);
  const truot = lua.filter((m) => BAC[m.kq.nhan] < BAC[m.muc_do]).map((m) => m.id);
  assert.deepStrictEqual(truot, []);
});

test('tin lành cùng chủ đề không bị báo', () => {
  const oan = MAU.filter((m) => m.muc_do === 'CHUA_THAY' && m.kq.nhan !== 'CHUA_THAY').map((m) => m.id);
  assert.deepStrictEqual(oan.filter((i) => !BIET_TRUOC.has(i)), []);
});

test('chuỗi phiên gọi đúng tên kịch bản; tin lành thì không gán tên nào', () => {
  const sai = MAU.filter((m) => m.muc_do !== 'CHUA_THAY' && C.kichBanCua(m.kq.maLyDo, m.noi_dung, m.kq.nhan) !== m.ho).map((m) => [m.id, m.ho, C.kichBanCua(m.kq.maLyDo, m.noi_dung, m.kq.nhan)]);
  assert.deepStrictEqual(sai, []);
  for (const m of MAU.filter((x) => x.kq.nhan === 'CHUA_THAY')) assert.strictEqual(C.kichBanCua(m.kq.maLyDo, m.noi_dung, m.kq.nhan), null, m.id);
});

test('chỉ giữ tên kịch bản, không giữ chữ trong tin; hết 30 phút là quên', () => {
  C.xoaChuoi();
  const t = C.ghiLuot(['ID_AUTHORITY_IMPERSONATION'], false, 1e12, { vanBan: 'Tôi là công an quận, số 0912345678', nhan: 'NGHI_NGO' });
  assert.deepStrictEqual(t.kichBan, ['co_quan_phap_luat']);
  assert.ok(!JSON.stringify(t).includes('0912345678'));
  assert.strictEqual(C.docChuoi(1e12 + 31 * 60_000).kichBan, undefined);
});

test('mọi tên kịch bản có đủ hai thứ tiếng, không câu nào dùng nhãn cấm', () => {
  for (const k of C.KICH_BAN) for (const lang of ['vi', 'en']) {
    const s = CAT.tra(CAT.CHUOI_PHIEN, `kb_${k}`, lang);
    assert.ok(s && !/an toàn|\bsafe\b/i.test(s), `${k} ${lang}`);
  }
});
