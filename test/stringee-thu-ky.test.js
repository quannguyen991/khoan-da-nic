// Thư ký nhận cuộc gọi qua Stringee: chào, nói rõ là máy và đang ghi âm, nhận MỘT lời nhắn,
// chép thành chữ, bộ luật chấm, báo con theo đúng công tắc bố mẹ đã bật. Không gọi mạng thật.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const { taoRouterStringee } = require('../backend/src/routes/stringee-routes');
const { laDuongBanGhi, taiBanGhi } = require('../backend/src/stringee-ghi-am');
const { taoQuanLyStoreThuKy } = require('../backend/src/thu-ky-nghe-may');
const { soanThongBaoHaiPhia } = require('../backend/src/push-hai-phia');
const TK = require('../backend/src/tai-khoan');
const QT = require('../backend/src/quy-tac-bao');

const KHOA = 'duong-bi-mat-gia-chi-de-thu-123456';
const BAN_GHI = 'https://api.stringee.com/v1/call/recording/call-vn-1-thu';
const ENV = {
  KHOAN_DA_STRINGEE_DUONG: KHOA,
  KHOAN_DA_STRINGEE_SO_CHU: '0900000001',
  KHOAN_DA_URL_CONG_KHAI: 'https://vi-du.test/',
  STRINGEE_API_KEY_SID: 'SK.0.thu',
  STRINGEE_API_KEY_SECRET: 'bi-mat-gia',
  GEMINI_API_KEY: 'khoa-gia',
};

function khoTam() {
  const m = new Map();
  return {
    doc: async (b, k) => m.get(`${b}/${k}`),
    luu: async (b, k, v) => { m.set(`${b}/${k}`, structuredClone(v)); },
  };
}

/** Dựng máy chủ thử với chủ đường dây `bo1`, một người con `con1`. */
async function dung({ env = ENV, quyTac = {}, loiNhan = '', chep, tai, them = {} } = {}) {
  const kho = khoTam();
  await kho.luu(TK.BANG_SO, '0900000001', { id: 'bo1' });
  await QT.datQuyTac(kho, 'bo1', quyTac);
  const daBao = [];
  const daTai = [];
  const quanLyThuKy = taoQuanLyStoreThuKy(10, kho);
  const router = taoRouterStringee({
    env,
    KP: { khoChung: async () => kho, danhSachDaGhep: async () => ['con1'] },
    quanLyThuKy,
    guiPushHaiPhia: async (g) => { daBao.push(g); return { endpointOk: true }; },
    tai: tai || (async (url) => { daTai.push(url); return Buffer.from('RIFF-gia'); }),
    chep: chep || (async () => (loiNhan ? { ok: true, vanBan: loiNhan } : { ok: false, vanBan: '', maLoi: 'KHONG_CO_TIENG_NOI' })),
    ...them,
  });
  const app = express();
  app.use(express.json());
  app.use('/api/stringee', router);
  const may = app.listen(0);
  const goc = `http://127.0.0.1:${may.address().port}/api/stringee`;
  const goi = async (duong, o) => {
    const r = await fetch(goc + duong, o);
    const chu = await r.text();
    let than = null;
    try { than = JSON.parse(chu); } catch { /* 404 của express là HTML */ }
    return { ma: r.status, than };
  };
  const bao = (id, than) => goi(`/${KHOA}/su-kien/${id}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(than),
  });
  /** Gọi trọn một cuộc: hỏi kịch bản, rồi báo có bản ghi. */
  const motCuoc = async (callId = 'call-1') => {
    const kb = await goi(`/${KHOA}/tra-loi?from=84911222333&to=x`);
    const id = kb.than.find((v) => v.action === 'recordMessage').eventUrl.split('/').pop();
    const kq = await bao(id, { type: 'recording', recording_url: BAN_GHI, call_id: callId });
    await router.xong();
    return kq;
  };
  return { goi, bao, motCuoc, router, daBao, daTai, kho, store: () => quanLyThuKy.layStore('tk:bo1'), dong: () => may.close() };
}

test('mặc định TẮT: chưa đặt đường bí mật thì không có gì ở đó', async () => {
  for (const env of [{}, { ...ENV, KHOAN_DA_STRINGEE_DUONG: 'ngan' }]) {
    const m = await dung({ env });
    assert.strictEqual((await m.goi(`/${KHOA}/tra-loi`)).ma, 404);
    assert.strictEqual((await m.goi('/ngan/tra-loi')).ma, 404);
    assert.strictEqual((await m.bao('x', {})).ma, 404);
    m.dong();
  }
});

test('đoán sai đường bí mật thì 404', async () => {
  const m = await dung();
  assert.strictEqual((await m.goi('/sai-hoan-toan/tra-loi')).ma, 404);
  assert.strictEqual((await m.goi(`/${KHOA}x/tra-loi`)).ma, 404);
  m.dong();
});

test('lời chào báo là máy, có ghi âm và chép chữ TRƯỚC khi ghi; không lộ số người gọi trong đường dẫn', async () => {
  const m = await dung();
  const { ma, than } = await m.goi(`/${KHOA}/tra-loi?from=84911222333&to=b`);
  assert.strictEqual(ma, 200);
  assert.deepStrictEqual(than.map((v) => v.action), ['talk', 'recordMessage', 'talk']);
  for (const cau of [/trợ lý tự động/, /ghi âm/, /chép thành chữ/, /cúp máy/]) assert.match(than[0].text, cau);
  assert.strictEqual(than[0].bargeIn, false, 'người gọi không được cắt ngang lời báo ghi âm');
  assert.ok(than[1].eventUrl.startsWith(`https://vi-du.test/api/stringee/${KHOA}/su-kien/`));
  assert.ok(!than[1].eventUrl.includes('84911222333'));
  assert.strictEqual(than[1].format, 'wav');
  assert.strictEqual(than[1].timeout, '30');
  assert.ok(!/an toàn/i.test(JSON.stringify(than)));
  m.dong();
});

test('KHÔNG ghi âm khi không có ai nhận hoặc không xử lý được', async () => {
  const truong = [
    { env: { ...ENV, KHOAN_DA_STRINGEE_SO_CHU: '' } },
    { env: { ...ENV, KHOAN_DA_STRINGEE_SO_CHU: '0999999999' } },
    { env: { ...ENV, STRINGEE_API_KEY_SECRET: '' } },
    { env: { ...ENV, GEMINI_API_KEY: '' } },
    { them: { khongGoiAi: true } },
  ];
  for (const t of truong) {
    const m = await dung(t);
    const { than } = await m.goi(`/${KHOA}/tra-loi?from=1`);
    assert.deepStrictEqual(than.map((v) => v.action), ['talk'], JSON.stringify(t));
    m.dong();
  }
});

test('bố mẹ tắt Thư ký thì không ghi âm', async () => {
  for (const tat of [{ batTroLy: false }, { cheDo: 'tat' }]) {
    const m = await dung();
    m.store().capNhatCauHinh(tat);
    const { than } = await m.goi(`/${KHOA}/tra-loi?from=1`);
    assert.deepStrictEqual(than.map((v) => v.action), ['talk']);
    m.dong();
  }
});

test('lời giả công an đòi chuyển tiền: bộ luật ra CAO, lưu cho gia đình, báo con', async () => {
  const m = await dung({
    quyTac: { baoKhiCao: true },
    loiNhan: 'Tôi là công an. Bác đang dính tới đường dây rửa tiền, chuyển tiền vào tài khoản an toàn ngay và không được nói cho ai.',
  });
  await m.motCuoc();
  const ds = m.store().layDanhSachCuocGoi();
  assert.strictEqual(ds.length, 1);
  assert.strictEqual(ds[0].nhanRuiRo, 'CAO');
  assert.strictEqual(m.daBao.length, 1);
  assert.strictEqual(m.daBao[0].nguoiNhanId, 'con1');
  assert.strictEqual(m.daBao[0].payloadNguoiThan.nhan, 'CAO');
  assert.deepStrictEqual(m.daTai, [BAN_GHI]);
  m.dong();
});

test('bố mẹ CHƯA bật công tắc thì không báo con, nhưng vẫn lưu', async () => {
  const m = await dung({ loiNhan: 'Tôi là công an, chuyển tiền vào tài khoản an toàn ngay.' });
  await m.motCuoc();
  assert.strictEqual(m.daBao.length, 0);
  assert.strictEqual(m.store().layDanhSachCuocGoi().length, 1);
  m.dong();
});

test('§4.3 — không tải được hoặc không chép được thì KHÔNG là "chưa thấy", và nói rõ là chưa nghe được', async () => {
  const hong = [
    { tai: async () => null },
    { loiNhan: '' },
    { chep: async () => { throw new Error('mat mang'); } },
  ];
  for (const t of hong) {
    const m = await dung({ ...t, quyTac: { baoKhiChuaKiem: true } });
    await m.motCuoc();
    const [cg] = m.store().layDanhSachCuocGoi();
    assert.notStrictEqual(cg.nhanRuiRo, 'CHUA_THAY');
    assert.match(cg.summary, /chưa nghe được/);
    assert.strictEqual(m.daBao[0].payloadNguoiThan.nhan, 'CHUA_KIEM');
    m.dong();
  }
});

test('thông báo "chưa nghe được" không gọi nó là nghi ngờ hay nguy hiểm', () => {
  const t = soanThongBaoHaiPhia({ nhan: 'CHUA_KIEM', tenNguoiCaoTuoi: 'Bà Tư' });
  assert.match(t.noiDung, /Bà Tư/);
  assert.match(t.noiDung, /chưa kiểm được/);
  assert.ok(!/nghi ngờ|nguy hiểm|an toàn/i.test(`${t.tieuDe} ${t.noiDung}`));
  assert.strictEqual(t.khan, false);
});

test('một cuộc báo hai lần chỉ xử lý một lần', async () => {
  const m = await dung({ loiNhan: 'Cháu giao hàng, lát nữa cháu qua.' });
  await m.motCuoc('call-9');
  await m.motCuoc('call-9');
  assert.strictEqual(m.daTai.length, 1);
  m.dong();
});

test('dãy số dài trong lời nhắn bị che trước khi lưu cho gia đình', async () => {
  const m = await dung({ loiNhan: 'Cháu giao hàng đây, mã đơn của bác là 123456789012, chiều cháu qua.' });
  await m.motCuoc();
  const chu = JSON.stringify(m.store().layDanhSachCuocGoi());
  assert.ok(!chu.includes('123456789012'));
  m.dong();
});

test('chỉ tải từ đúng kho ghi âm của Stringee', async () => {
  assert.ok(laDuongBanGhi(BAN_GHI));
  for (const xau of [
    'http://api.stringee.com/v1/call/recording/x',
    'https://api.stringee.com.ke-xau.test/v1/call/recording/x',
    'https://ke-xau.test/v1/call/recording/x',
    'https://api.stringee.com/v1/call/log',
    'https://api.stringee.com/v1/call/recording/../../x',
    'https://a@ke-xau.test/v1/call/recording/x',
    'khong-phai-url',
  ]) assert.ok(!laDuongBanGhi(xau), xau);
  let soLanGoi = 0;
  const kq = await taiBanGhi('https://ke-xau.test/x', { sid: 'a', biMat: 'b' }, { goi: async () => { soLanGoi += 1; } });
  assert.strictEqual(kq, null);
  assert.strictEqual(soLanGoi, 0);
});

test('tải bản ghi: mang token, không đi theo chuyển hướng, chặn tệp quá lớn', async () => {
  const da = [];
  const tra = (buf) => async (url, o) => {
    da.push(o);
    return { ok: true, headers: { get: () => null }, arrayBuffer: async () => buf };
  };
  const ch = { sid: 'SK.0.thu', biMat: 'bi-mat-gia' };
  const kq = await taiBanGhi(BAN_GHI, ch, { goi: tra(new Uint8Array([1, 2, 3]).buffer) });
  assert.deepStrictEqual([...kq], [1, 2, 3]);
  assert.ok(da[0].headers['X-STRINGEE-AUTH']);
  assert.strictEqual(da[0].redirect, 'error');
  assert.strictEqual(await taiBanGhi(BAN_GHI, ch, { goi: tra(new ArrayBuffer(4 * 1024 * 1024)), choMs: 0 }), null);
});

test('không nối máy, không hỏi vặn: chặn việc biến thành máy tự động "câu" kẻ gọi', () => {
  const nguon = fs.readFileSync(path.join(__dirname, '..', 'backend', 'src', 'routes', 'stringee-routes.js'), 'utf8');
  assert.ok(!/action:\s*'(connect|input)'/.test(nguon));
});

test('máy chủ thật gắn đường này và dùng CHUNG kho Thư ký với trang của con', () => {
  const nguon = fs.readFileSync(path.join(__dirname, '..', 'backend', 'server.js'), 'utf8');
  const khoi = nguon.slice(nguon.indexOf("app.use('/api/stringee'"), nguon.indexOf("app.use('/api/stringee'") + 300);
  for (const ten of ['KP', 'quanLyThuKy', 'guiPushHaiPhia', 'guiThatFcmV1', 'khongGoiAi: KHONG_GOI_AI']) {
    assert.ok(khoi.includes(ten), ten);
  }
});

test('chép lời dùng model còn phục vụ (2.5-flash trả 404 với khoá mới, đo 29/12/2026)', async () => {
  const { goBangAmThanh } = require('../backend/src/go-bang-am-thanh');
  const da = [];
  const goi = async (url) => { da.push(url); return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: 'chào' }] } }] }) }; };
  await goBangAmThanh({ base64: 'AA==', mimeType: 'audio/wav' }, { env: { GEMINI_API_KEY: 'gia' }, goi });
  await goBangAmThanh({ base64: 'AA==', mimeType: 'audio/wav' }, { env: { GEMINI_API_KEY: 'gia', GEMINI_AUDIO_MODEL: 'khac' }, goi });
  assert.match(da[0], /models\/gemini-3\.5-transcribe:generateContent$/);
  assert.match(da[1], /models\/khac:generateContent$/);
});

test('kho máy chủ không giữ nguyên văn lời nhắn; bộ nhớ đang chạy vẫn giữ cho con xem', async () => {
  const kho = khoTam();
  const s = taoQuanLyStoreThuKy().layStore('tk:rieng-tu');
  await s.taiTuKho(kho);
  const { phien } = await s.nhanLoiNhanGhiAm({
    soNguoiGoi: '0912345678',
    loiNoi: 'Tôi là Hùng, giỏ "xoài tím" tôi để trước cổng, chị Lan ra lấy giúp tôi.',
  });
  const daLuu = JSON.stringify(await kho.doc('thu_ky_cuoc_goi', 'tk:rieng-tu'));
  assert.ok(!/xoài|Hùng|Lan|0912345678/.test(daLuu), daLuu);
  assert.match(daLuu, /"nhanRuiRo":"(CHUA_THAY|NGHI_NGO|CAO)"/);
  assert.match(phien.summary, /xoài tím/);
});
