'use strict';
/** Thẻ báo cáo ẩn danh: chữ ký do OpenSSL kiểm (bên thứ ba), một thẻ một lần, đồng thuận rồi vẫn chờ người. */
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const crypto = require('node:crypto');
const B = require('../backend/src/blind-rsa');
const { mangCua } = require('../backend/src/ldp/ra-da-cong-dong');

const GOC = path.join(__dirname, '..');
const { outputFiles } = require('esbuild').buildSync({ entryPoints: [path.join(GOC, 'src/lib/blind-rsa.ts')], bundle: true, format: 'cjs', platform: 'node', write: false });
const M = { exports: {} };
new Function('module', 'exports', 'crypto', outputFiles[0].text)(M, M.exports, crypto.webcrypto);
const May = M.exports;

const dung = (t0 = Date.UTC(2026, 11, 27, 5)) => {
  const kho = new Map(); const dh = { t: t0 };
  const may = B.taoBaoCaoAnDanh({
    layKho: async () => ({ doc: async (b, i) => (kho.has(i) ? JSON.parse(kho.get(i)) : null), luu: async (b, i, o) => { kho.set(i, JSON.stringify(o)); } }),
    mangCua, gio: () => dh.t,
  });
  let thay = [];
  const xin = async (so = 1, ip = '1.2.3.4') => {
    const khoa = await may.congBoKhoa();
    return May.xinThe(khoa, so, async (mu) => { thay = mu; const r = await may.capThe({ kid: khoa.kid, mu }, ip); if (!r.ok) throw new Error(r.maLoi); return r.ky; });
  };
  const nop = (t, muc = 'lua-dao-vidu.top', ip = '9.9.9.9', loai = 'ten_mien') => may.nhanBaoCao({ ...t, loai, giaTri: muc }, ip);
  return { may, kho, dh, xin, nop, thay: () => thay };
};

test('thẻ xin được thì OpenSSL công nhận là chữ ký RSA-PSS SHA-384 thật', async () => {
  const khoa = await B.sinhKhoa();
  const cong = { ngay: '2026-12-27', kid: khoa.kid, n: khoa.n, e: khoa.e };
  const [t] = await May.xinThe(cong, 1, async (mu) => mu.map((m) => B.kyMu(khoa, Buffer.from(m, 'base64url')).toString('base64url')));
  const tt = Buffer.from(t.tienTo, 'base64url'); const ck = Buffer.from(t.chuKy, 'base64url');
  assert.ok(B.kiemThe(khoa, '2026-12-27', tt, ck));
  assert.ok(!B.kiemThe(khoa, '2026-12-28', tt, ck), 'thẻ gắn với đúng một ngày');
  assert.ok(!B.kiemThe(await B.sinhKhoa(), '2026-12-27', tt, ck));
});

test('thứ máy chủ thấy lúc cấp không xuất hiện lại lúc nộp; máy chủ ký hỏng thì máy bác từ chối', async () => {
  const h = dung();
  const [t] = await h.xin();
  const thay = h.thay()[0];
  assert.ok(!Object.values(t).includes(thay));
  const khoa = await h.may.congBoKhoa();
  await assert.rejects(May.xinThe(khoa, 1, async (mu) => mu), /CHU_KY_HONG/);
});

test('một thẻ dùng một lần, kể cả nộp hai lượt cùng lúc; thẻ sửa và thẻ cũ bị trả lại', async () => {
  const h = dung();
  const [a, b] = await h.xin(2);
  const r = await Promise.all([h.nop(a), h.nop(a)]);
  assert.deepStrictEqual(r.map((x) => x.ok).sort(), [false, true]);
  assert.strictEqual((await h.nop({ ...b, tienTo: a.tienTo })).maLoi, 'THE_KHONG_THAT');
  h.dh.t += 2 * 86400e3;
  assert.strictEqual((await h.nop(b)).maLoi, 'THE_HET_HAN');
});

test('giới hạn: quá số thẻ mỗi lượt hoặc mỗi mạng thì dừng, mạng khác không bị vạ lây', async () => {
  const h = dung();
  await assert.rejects(h.xin(B.K_MOI_LUOT + 1), /THE_SAI_DANG/);
  const khoa = await h.may.congBoKhoa();
  const mu = Buffer.alloc(256, 1).toString('base64url');
  for (let i = 0; i < B.TRAN_MANG; i += 1) assert.ok((await h.may.capThe({ kid: khoa.kid, mu: [mu] }, '5.5.5.5')).ok);
  assert.strictEqual((await h.may.capThe({ kid: khoa.kid, mu: [mu] }, '5.5.5.9')).maLoi, 'RATE_LIMITED');
  assert.ok((await h.may.capThe({ kid: khoa.kid, mu: [mu] }, '6.6.6.6')).ok);
  assert.strictEqual((await h.may.capThe({ kid: khoa.kid, mu: [Buffer.alloc(256, 255).toString('base64url')] }, '6.6.6.6')).maLoi, 'THE_SAI_DANG');
});

test('không nhận trang chính thức, lời kể hay số tài khoản trần', () => {
  assert.strictEqual(B.docMucTieu('ten_mien', 'https://www.vietcombank.com.vn/x'), null);
  assert.strictEqual(B.docMucTieu('ten_mien', 'ông Nguyễn Văn A'), null);
  assert.strictEqual(B.docMucTieu('bam_stk', '970436:0123456789'), null);
  assert.strictEqual(B.docMucTieu('ten_mien', 'https://dang-nhap.xac-thuc.top/a?b=1'), 'xac-thuc.top');
});

test('đồng thuận: một mạng dội bao nhiêu cũng chưa đủ; đủ ngày, đủ thẻ, đủ mạng thì CHỜ NGƯỜI duyệt', async () => {
  const mot = dung(); const nhieu = dung();
  const trang = (h) => [...h.kho.values()].map((x) => JSON.parse(x)).find((x) => x.loai)?.trangThai;
  for (let d = 0; d < 3; d += 1) {
    for (let i = 0; i < 4; i += 1) {
      assert.ok((await mot.nop((await mot.xin())[0])).ok);
      assert.ok((await nhieu.nop((await nhieu.xin())[0], undefined, `${i + 1}.0.0.1`)).ok);
    }
    if (d < 2) assert.strictEqual(trang(nhieu), 'dang_gom');
    mot.dh.t += 86400e3; nhieu.dh.t += 86400e3;
  }
  assert.strictEqual(trang(mot), 'dang_gom');
  assert.strictEqual(trang(nhieu), 'cho_nguoi_duyet');
});

test('kho không chứa IP, không chứa thẻ, và mã mạng ngày cũ chỉ còn là con số', async () => {
  const h = dung();
  const [a, b] = await h.xin(2, '203.0.113.7');
  await h.nop(a, undefined, '203.0.113.7'); h.dh.t += 86400e3;
  const [c] = await h.xin(1, '203.0.113.7'); await h.nop(c, undefined, '203.0.113.7');
  const het = [...h.kho.values()].join('\n');
  for (const x of ['203.0.113', a.tienTo, a.chuKy, b.tienTo]) assert.ok(!het.includes(x));
  const muc = [...h.kho.values()].map((x) => JSON.parse(x)).find((x) => x.loai);
  assert.strictEqual(muc.ngay['2026-12-27'].mang, 1);
});
