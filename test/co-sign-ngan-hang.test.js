'use strict';
/** Phase 5.1 — Co-Sign v1.0. Chữ ký trong test là ECDSA thật, xác minh bằng @simplewebauthn/server. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { isoBase64URL, isoCBOR } = require('@simplewebauthn/server/helpers');
const { verifyAuthenticationResponse, verifyRegistrationResponse } = require('@simplewebauthn/server');
const C = require('../backend/src/chia-khoa-ngan-hang');
const { taoMayXacThuc } = require('./helper/may-xac-thuc-gia');
void isoCBOR;

const doc = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const RP = { rpID: 'localhost', origin: 'http://localhost:8089' };

async function dung({ m = 1, than = ['con_a', 'con_b'] } = {}) {
  let luc = 1_800_000_000_000; const bang = new Map();
  const kho = {
    doc: async (_b, id) => structuredClone(bang.get(id)),
    taoMoi: async (_b, id, ban) => (bang.has(id) ? false : (bang.set(id, structuredClone(ban)), true)),
    doiTrongKhoa: async (_b, id, fn) => { const x = fn(structuredClone(bang.get(id))); bang.set(id, structuredClone(x)); return x; },
  };
  const may = {}; const khoa = {};
  for (const n of ['me', ...than, 'nguoi_la']) {
    may[n] = await taoMayXacThuc(RP);
    const de = isoBase64URL.fromUTF8String('dk');
    const r = await verifyRegistrationResponse({ response: may[n].dangKy(de), expectedChallenge: de, expectedOrigin: RP.origin, expectedRPID: RP.rpID });
    khoa[n] = r.registrationInfo.credential;
  }
  const xacMinh = async ({ nguoi, phanHoi, challenge, loai }) => {
    try {
      return (await verifyAuthenticationResponse({ response: phanHoi, expectedChallenge: challenge, expectedOrigin: RP.origin, expectedRPID: RP.rpID, expectedType: loai, credential: { ...khoa[nguoi], counter: 0 }, requireUserVerification: true })).verified;
    } catch { return false; }
  };
  const S = C.taoCoSign({ kho, xacMinh, dongHo: () => luc });
  const chinhSach = { bat: true, datBoi: 'CHINH_CHU', nguoiThan: than, canM: m, nguongVnd: 5_000_000 };
  const mo = async (them = {}) => {
    const soan = C.lapLenh({ txId: `tx_${Math.random().toString(36).slice(2, 12).padEnd(8, '0')}`, soTien: 7_500_000, soTaiKhoan: '0123456789', destBankBIN: '970436', coPResult: 'MATCH', ...them });
    return { soan, ...(await S.moYeuCau({ chuId: 'me', chinhSach, soan, phanHoiChinhChu: await may.me.ky(soan.loiChinhChu) })) };
  };
  const ky = async (y, n, dongY, de = C.deBaiNguoiThan(y.txDigest, dongY)) => S.nguoiThanKy(y.txId, n, { dongY, phanHoi: await may[n].ky(de) });
  return { S, may, mo, ky, chinhSach, bang, toi: (ms) => { luc += ms; } };
}
const loi = (ma) => (e) => { assert.strictEqual(e.ma, ma); return true; };

test('txDigest: đổi bất kỳ trường nào là đổi băm; nối có độ dài nên không ghép nhầm', () => {
  const l = { txId: 'tx_00000001', amountSpec: '5_10:abc', destBankBIN: '970436', destAccountMask: '****6789', coPResult: 'MATCH', seniorAssertionHash: 'h', expiresAt: 1 };
  const goc = C.tinhTxDigest(l);
  for (const k of Object.keys(l)) assert.notStrictEqual(C.tinhTxDigest({ ...l, [k]: `${l[k]}1` }), goc, k);
  assert.notStrictEqual(C.bam('x', '12', '3'), C.bam('x', '1', '23'));
  // Véc-tơ mẫu trong đặc tả phải tính ra đúng như mã.
  const spec = doc('docs/specs/fido2-family-cosign-v1.0.md');
  const v = JSON.parse(spec.match(/<!-- vec-to -->\s*```json\s*([\s\S]*?)```/)[1]);
  assert.strictEqual(C.tinhTxDigest(v.lenh), v.txDigest);
});

test('1 trong 2 người thân ký là đủ; lệnh chỉ dùng được một lần, đúng số tiền và tài khoản', async () => {
  const d = await dung(); const y = await d.mo();
  await assert.rejects(d.S.dungLenh(y.txId, y.soan.biMat), loi('CHUA_DU_CHU_KY'));
  assert.deepStrictEqual(await d.ky(y, 'con_b', true), { trangThai: 'DU_CHU_KY' });
  await assert.rejects(d.S.dungLenh(y.txId, { ...y.soan.biMat, soTien: 9_900_000 }), loi('CAM_KET_SAI'));
  await assert.rejects(d.S.dungLenh(y.txId, { ...y.soan.biMat, soTaiKhoan: '9999996789' }), loi('CAM_KET_SAI'), 'cùng 4 số cuối vẫn phải bị bắt');
  assert.deepStrictEqual(await d.S.dungLenh(y.txId, y.soan.biMat), { trangThai: 'DA_DUNG' });
  await assert.rejects(d.S.dungLenh(y.txId, y.soan.biMat), loi('DA_DUNG'));
});

test('chữ ký sai đều bị từ chối: người lạ, khoá người khác, lật ý kiến, giao dịch khác, ký hai lần, quá giờ', async () => {
  const d = await dung({ m: 2 }); const y = await d.mo(); const y2 = await d.mo();
  await assert.rejects(d.ky(y, 'nguoi_la', true), loi('KHONG_TRONG_DANH_SACH'));
  await assert.rejects(d.S.nguoiThanKy(y.txId, 'con_a', { dongY: true, phanHoi: await d.may.con_b.ky(C.deBaiNguoiThan(y.txDigest, true)) }), loi('CHU_KY_SAI'));
  await assert.rejects(d.ky(y, 'con_a', true, C.deBaiNguoiThan(y.txDigest, false)), loi('CHU_KY_SAI'));
  await assert.rejects(d.ky(y, 'con_a', true, C.deBaiNguoiThan(y2.txDigest, true)), loi('CHU_KY_SAI'));
  assert.deepStrictEqual(await d.ky(y, 'con_a', true), { trangThai: 'CHO_NGUOI_THAN' });
  await assert.rejects(d.ky(y, 'con_a', true), loi('DA_CHO_Y_KIEN'));
  d.toi(C.HAN_NGUOI_THAN_MS + 1);
  await assert.rejects(d.ky(y, 'con_b', true), loi('HET_HAN'));
  assert.strictEqual((await d.S.trangThai(y.txId, 'me')).trangThai, 'HET_HAN', 'im lặng không phải đồng ý, cũng không phải từ chối');
});

test('không ai một mình phủ quyết: một người từ chối, người kia vẫn đồng ý được', async () => {
  const d = await dung(); const y = await d.mo();
  assert.strictEqual((await d.ky(y, 'con_a', false)).trangThai, 'CHO_NGUOI_THAN');
  assert.strictEqual((await d.ky(y, 'con_b', true)).trangThai, 'DU_CHU_KY');
});

test('van xả: mọi người từ chối, sau 24 giờ chính chủ ký lại là đi được; trước đó thì không', async () => {
  const d = await dung(); const y = await d.mo();
  await d.ky(y, 'con_a', false); assert.strictEqual((await d.ky(y, 'con_b', false)).trangThai, 'KHONG_DU_CHU_KY');
  await assert.rejects(d.S.xinVanXa(y.txId, 'me'), loi('CHUA_DU_24_GIO'));
  d.toi(C.VAN_XA_MS);
  await assert.rejects(d.S.xinVanXa(y.txId, 'con_a'), loi('KHONG_PHAI_CHINH_CHU'));
  const { challenge } = await d.S.xinVanXa(y.txId, 'me');
  await assert.rejects(d.S.moVanXa(y.txId, 'me', await d.may.me.ky(y.soan.loiChinhChu)), loi('CHU_KY_CHINH_CHU_SAI'), 'chữ ký cũ không dùng lại được');
  await assert.rejects(d.S.moVanXa(y.txId, 'me', await d.may.con_a.ky(challenge)), loi('CHU_KY_CHINH_CHU_SAI'));
  assert.deepStrictEqual(await d.S.moVanXa(y.txId, 'me', await d.may.me.ky(challenge)), { trangThai: 'MO_BOI_CHINH_CHU', moBang: 'SAU_24_GIO' });
  assert.strictEqual((await d.S.dungLenh(y.txId, y.soan.biMat)).trangThai, 'DA_DUNG');
  const z = await d.mo(); d.toi(C.HAN_VAN_MS + 1); await assert.rejects(d.S.xinVanXa(z.txId, 'me'), loi('HET_HAN'));
});

test('mở ngay bằng VNeID hoặc tại quầy; cách khác bị từ chối', async () => {
  const d = await dung(); const y = await d.mo();
  await assert.rejects(d.S.moTrucTiep(y.txId, { cach: 'SMS_OTP', maDoiChieu: '12345678' }), loi('CACH_MO_KHONG_HOP_LE'));
  assert.strictEqual((await d.S.moTrucTiep(y.txId, { cach: 'VNEID', maDoiChieu: 'ref-0000001' })).trangThai, 'MO_BOI_CHINH_CHU');
});

test('người thân chỉ thấy khoảng tiền, ngân hàng, 4 số cuối; đầu vào có số dư hay lịch sử bị từ chối', async () => {
  const d = await dung(); const y = await d.mo({ coPResult: 'UNAVAILABLE' });
  const man = await d.S.manNguoiThan(y.txId, 'con_a');
  assert.deepStrictEqual(Object.keys(man).sort(), ['chuaKiemTenNguoiNhan', 'coPResult', 'destAccountMask', 'destBankBIN', 'expiresAt', 'khoangTien', 'txDigest']);
  assert.deepStrictEqual([man.khoangTien, man.destAccountMask, man.chuaKiemTenNguoiNhan], ['5_10', '****6789', true]);
  for (const s of [JSON.stringify(man), JSON.stringify([...d.bang.values()])]) assert.doesNotMatch(s, /7500000|0123456789/, 'số chính xác không được nằm trong kho hay trên máy người thân');
  await assert.rejects(d.S.manNguoiThan(y.txId, 'nguoi_la'), loi('KHONG_TRONG_DANH_SACH'));
  for (const k of ['soDu', 'lichSu', 'tenNguoiNhan']) assert.throws(() => C.lapLenh({ txId: 'tx_00000001', soTien: 6e6, soTaiKhoan: '0123456789', destBankBIN: '970436', coPResult: 'MATCH', [k]: 1 }), loi('TRUONG_KHONG_DUOC_PHEP'));
});

test('SPC của chính chủ: số tiền trong chữ ký phải khớp lệnh', async () => {
  const d = await dung();
  const thu = async (value) => {
    const soan = C.lapLenh({ txId: `tx_spc_${value}`, soTien: 7_500_000, soTaiKhoan: '0123456789', destBankBIN: '970436', coPResult: 'MATCH' });
    const cd = Buffer.from(JSON.stringify({ type: 'payment.get', challenge: soan.loiChinhChu, origin: RP.origin, crossOrigin: false, payment: { total: { currency: 'VND', value } } }));
    return d.S.moYeuCau({ chuId: 'me', chinhSach: d.chinhSach, soan, phanHoiChinhChu: await d.may.me._ky(cd, '') });
  };
  assert.ok((await thu('7500000')).txDigest);
  await assert.rejects(thu('75000'), loi('SPC_SAI_SO_TIEN'));
});

test('chỉ chính chủ bật; dưới ngưỡng hay người nhận quen thì không mời ai', async () => {
  const d = await dung(); const cs = d.chinhSach;
  assert.strictEqual(C.canCoSign({ ...cs, bat: false }, { soTien: 9e6, nguoiNhanMoi: true }), false);
  assert.strictEqual(C.canCoSign(cs, { soTien: 9e6, nguoiNhanMoi: false }), false);
  assert.deepStrictEqual([4_999_999, 5_000_000].map((soTien) => C.canCoSign(cs, { soTien, nguoiNhanMoi: true })), [false, true]);
  for (const x of [{ datBoi: 'con_a' }, { canM: 3 }, { nguoiThan: ['a', 'a'] }, { nguoiThan: [] }]) assert.throws(() => C.canCoSign({ ...cs, ...x }, { soTien: 9e6, nguoiNhanMoi: true }));
  await assert.rejects(d.mo({ soTien: 4_000_000 }), loi('DUOI_NGUONG'));
});

test('chưa gắn vào máy chủ; tài liệu nói rõ chưa nối ngân hàng; OpenAPI khớp mã', () => {
  assert.doesNotMatch(doc('backend/server.js'), /chia-khoa-ngan-hang/);
  const spec = doc('docs/specs/fido2-family-cosign-v1.0.md');
  assert.match(spec, /Chưa có ngân hàng nào/);
  assert.doesNotMatch(spec, /đã được Ngân hàng Nhà nước (chấp thuận|công nhận)|lấy lại được tiền/);
  const api = JSON.parse(doc('docs/specs/co-sign-v1.0.openapi.json')); const s = api.components.schemas;
  assert.match(api.openapi, /^3\.1/);
  assert.deepStrictEqual(Object.keys(s.LenhMoi.properties).filter((k) => k !== 'phanHoiChinhChu').sort(), [...C.TRUONG_LENH].sort());
  assert.deepStrictEqual(s.CoPResult.enum, [...C.COP]);
  assert.deepStrictEqual(s.TrangThai.enum, [...Object.values(C.TRANG_THAI)]);
  assert.deepStrictEqual(s.ManNguoiThan.properties.khoangTien.enum, Object.keys(C.KHOANG_TIEN));
  assert.strictEqual(s.ManNguoiThan.additionalProperties, false);
});
