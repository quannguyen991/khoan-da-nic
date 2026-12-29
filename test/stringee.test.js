// Phần nối với Stringee. Chỉ dùng khoá GIẢ, không gọi mạng thật.
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const S = require('../backend/src/stringee');

const SID = 'SK.0.thu';
const BIMAT = 'bi-mat-gia-chi-de-thu';
const cauHinh = { sid: SID, biMat: BIMAT };
const BAY_GIO = 1_800_000_000_000; // mili giây
const giai = (phan) => JSON.parse(Buffer.from(phan, 'base64url').toString('utf8'));

test('thiếu một trong hai biến môi trường thì coi như chưa cài', () => {
  assert.strictEqual(S.docCauHinh({}), null);
  assert.strictEqual(S.docCauHinh({ STRINGEE_API_KEY_SID: SID }), null);
  assert.strictEqual(S.docCauHinh({ STRINGEE_API_KEY_SECRET: BIMAT }), null);
  assert.strictEqual(S.docCauHinh({ STRINGEE_API_KEY_SID: '  ', STRINGEE_API_KEY_SECRET: BIMAT }), null);
  assert.deepStrictEqual(
    S.docCauHinh({ STRINGEE_API_KEY_SID: ` ${SID} `, STRINGEE_API_KEY_SECRET: `${BIMAT}\r` }),
    cauHinh,
  );
});

test('token REST đúng hình dạng tài liệu Stringee và chữ ký kiểm được', () => {
  const token = S.taoToken(cauHinh, { bayGio: BAY_GIO });
  const [dau, than, ky] = token.split('.');
  assert.deepStrictEqual(giai(dau), { typ: 'JWT', alg: 'HS256', cty: 'stringee-api;v=1' });
  const tai = giai(than);
  assert.strictEqual(tai.iss, SID);
  assert.strictEqual(tai.jti, `${SID}_1800000000`);
  assert.strictEqual(tai.exp, 1_800_000_000 + 300);
  assert.strictEqual(tai.rest_api, true);
  assert.strictEqual(tai.userId, undefined);
  assert.strictEqual(ky, crypto.createHmac('sha256', BIMAT).update(`${dau}.${than}`).digest('base64url'));
});

test('token cho người dùng mang userId và KHÔNG mang quyền REST', () => {
  const tai = giai(S.taoToken(cauHinh, { userId: 'u1', bayGio: BAY_GIO }).split('.')[1]);
  assert.strictEqual(tai.userId, 'u1');
  assert.strictEqual('rest_api' in tai, false);
});

test('chưa cài khoá thì không gọi mạng', async () => {
  let soLanGoi = 0;
  const kq = await S.kiemKetNoi(null, { goi: async () => { soLanGoi += 1; } });
  assert.strictEqual(kq, 'chua_cai');
  assert.strictEqual(soLanGoi, 0);
});

test('kiểm kết nối: chỉ ĐỌC, gửi token ở header, không để khoá bí mật lọt ra ngoài', async () => {
  const da = [];
  const goi = async (url, o) => {
    da.push({ url, o });
    return { ok: true, status: 200, json: async () => ({ r: 0 }) };
  };
  assert.strictEqual(await S.kiemKetNoi(cauHinh, { goi, bayGio: BAY_GIO }), 'ket_noi_duoc');
  assert.strictEqual(da.length, 1);
  assert.strictEqual(da[0].url, 'https://api.stringee.com/v1/call/log?limit=1');
  assert.strictEqual(da[0].o.method, 'GET');
  assert.strictEqual(da[0].o.headers['X-STRINGEE-AUTH'], S.taoToken(cauHinh, { bayGio: BAY_GIO }));
  assert.ok(!JSON.stringify(da).includes(BIMAT));
});

test('mọi kiểu hỏng đều KHÔNG được báo là kết nối được', async () => {
  const voi = (tra) => S.kiemKetNoi(cauHinh, { goi: tra });
  const tra = (status, than) => async () => ({ ok: status < 400, status, json: async () => than });
  assert.strictEqual(await voi(tra(401, {})), 'bi_tu_choi');
  assert.strictEqual(await voi(tra(200, { r: 2 })), 'bi_tu_choi');
  assert.strictEqual(await voi(tra(200, {})), 'bi_tu_choi');
  assert.strictEqual(await voi(tra(500, {})), 'may_chu_loi');
  assert.strictEqual(await voi(async () => ({ ok: true, status: 200, json: async () => { throw new Error('html'); } })), 'may_chu_loi');
  assert.strictEqual(await voi(async () => { throw new Error('mat mang'); }), 'khong_toi_duoc');
});
