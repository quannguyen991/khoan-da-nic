'use strict';
/**
 * SOI ĐƯỜNG LINK NHIỀU PHÍA (29/12/2026) — backend/src/soi-link + hai sàn trong pipeline.js.
 * Mạng ngoài đều là hàm giả. Điều canh chừng: §4.3 (nguồn hỏng không được thành "chưa thấy"), §6.8 (không chạm vào trang
 * đang hỏi), §4.2 (mọi thứ thêm vào chỉ nâng mức), và lời đồng ý trước khi gửi địa chỉ đi quét công khai.
 */
const { test } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const express = require('express');

const { analyze } = require('../backend/src/analysis/pipeline');
const { taoBoHoiNguon, demPhiaChan, goiCauHoiDns, MA_NGUON, NGUON_CHAN } = require('../backend/src/soi-link/nguon');
const { taoMayChup, diaChiGui } = require('../backend/src/soi-link/chup-trang');
const { docTrang } = require('../backend/src/soi-link/doc-trang');
const { taoRouterSoiLink, docLink, trangThatCua, gopKetLuan } = require('../backend/src/soi-link');

const MA = '0193d6a0-1111-7222-8333-444444444444';
const json = (x, ma = 200, h = {}) => new Response(JSON.stringify(x), { status: ma, headers: h });
const A = (...ip) => ({ Status: 0, Answer: ip.map((data) => ({ type: 1, data })) });
const HOP_DONG = ['aiDaChay', 'canThiep', 'chuaKiem', 'daKiem', 'hoKichBan', 'maLyDo', 'nhan'];

/** Mạng giả: mặc định tên miền có thật, không ai chặn. `sua` thay câu trả lời theo máy chủ. */
function mangGia(sua = {}, goi = []) {
  return async (url) => {
    const u = new URL(url); goi.push(u);
    const loai = u.searchParams.get('type');
    if (sua[u.hostname]) return sua[u.hostname](u);
    if (u.hostname === 'security.cloudflare-dns.com') return json(A('203.0.113.7'));
    if (u.hostname === 'cloudflare-dns.com') return json(loai === '1' ? A('203.0.113.7') : loai === '2' ? { Status: 0, Answer: [{ type: 2, data: 'ns1.example.net.' }] } : { Status: 0, Answer: [{ type: 15, data: '0 .' }] });
    if (u.hostname === 'stat.ripe.net') return json(u.pathname.includes('prefix') ? { data: { asns: [{ holder: 'MANG-THU' }] } } : { data: { located_resources: [{ location: 'VN' }] } });
    if (u.hostname === 'archive.org') return json({ archived_snapshots: { closest: { timestamp: '20100203000000' } } });
    throw new Error(`gọi ra ngoài danh sách: ${u.hostname}`);
  };
}
const RDAP = async () => ({ rdapChecked: true, registrationDate: '2010-01-01', expirationDate: '2030-01-01', lastChangedDate: null, domainAgeDays: 6000, isNewlyRegistered: false, registrar: 'NOI-BAN' });
const boGia = (them = {}) => taoBoHoiNguon({
  fetchFn: mangGia(), quad9Fn: async () => ({ ma: 0, soTra: 1, soThamQuyen: 0 }), traCuuRdap: RDAP,
  traMienLua: () => ({ khop: false }), nghiNgoMienLua: () => false, soMienTrongKho: () => 500, ...them,
});
const hoi = async (bo, host = 'example.com') => Object.fromEntries((await bo.hoiTatCa({ host, goc: host })).map((n) => [n.ma, n]));

test('mọi nguồn trả lời: ba phía "chưa thấy", bốn phía cho thông tin; chỉ gọi máy chủ cố định và chỉ gửi tên miền', async () => {
  const goi = [];
  const k = await hoi(boGia({ fetchFn: mangGia({}, goi) }));
  for (const ma of NGUON_CHAN) assert.strictEqual(k[ma].trangThai, 'KHONG_THAY', ma);
  assert.deepStrictEqual([k.mang.ip, k.mang.nhaMang, k.mang.nuoc], ['203.0.113.7', 'MANG-THU', 'VN']);
  assert.deepStrictEqual([k.may_chu_ten.ns, k.may_chu_ten.coThu], [['ns1.example.net'], false]);
  assert.strictEqual(k.kho_luu_tru.tuNgay, '2010-02-03');
  assert.strictEqual(k.so_dang_ky.trangThai, 'THONG_TIN');
  for (const u of goi) assert.ok(['cloudflare-dns.com', 'security.cloudflare-dns.com', 'stat.ripe.net', 'archive.org'].includes(u.hostname), u.hostname);
});

test('§4.3 — nguồn hỏng, quá giờ hay trả rỗng đều là KHONG_KIEM_DUOC, không bao giờ là "chưa thấy"', async () => {
  const hong = () => Promise.reject(new Error('mất mạng'));
  const het = await hoi(boGia({ fetchFn: hong, quad9Fn: hong, traCuuRdap: hong, soMienTrongKho: () => 0 }));
  assert.deepStrictEqual(Object.keys(het), [...MA_NGUON]);
  for (const ma of MA_NGUON) assert.strictEqual(het[ma].trangThai, 'KHONG_KIEM_DUOC', ma);
  for (const [may, tra] of [['security.cloudflare-dns.com', () => json({}, 503)], ['security.cloudflare-dns.com', () => json({ Status: 2 })], ['cloudflare-dns.com', () => json({}, 500)]]) {
    assert.strictEqual((await hoi(boGia({ fetchFn: mangGia({ [may]: tra }) }))).loc_cloudflare.trangThai, 'KHONG_KIEM_DUOC');
  }
  assert.strictEqual((await hoi(boGia({ fetchFn: mangGia({ 'archive.org': () => json({ archived_snapshots: {} }) }) }))).kho_luu_tru.trangThai, 'KHONG_KIEM_DUOC');
  assert.strictEqual((await hoi(boGia({ traCuuRdap: async () => ({ rdapChecked: false }) }))).so_dang_ky.trangThai, 'KHONG_KIEM_DUOC');
});

test('bị chặn khác không tồn tại: cả hai bộ lọc đều đối chiếu với bản phân giải không lọc', async () => {
  const chan = await hoi(boGia({ fetchFn: mangGia({ 'security.cloudflare-dns.com': () => json(A('0.0.0.0')) }), quad9Fn: async () => ({ ma: 3, soTra: 0, soThamQuyen: 0 }) }));
  assert.strictEqual(chan.loc_cloudflare.trangThai, 'THAY');
  assert.strictEqual(chan.loc_quad9.trangThai, 'THAY');
  const khongCo = await hoi(boGia({ fetchFn: mangGia({ 'cloudflare-dns.com': () => json({ Status: 3 }), 'security.cloudflare-dns.com': () => json({ Status: 3 }) }), quad9Fn: async () => ({ ma: 3, soTra: 0, soThamQuyen: 0 }) }));
  for (const ma of ['loc_cloudflare', 'loc_quad9']) assert.deepStrictEqual([khongCo[ma].trangThai, khongCo[ma].vi], ['KHONG_KIEM_DUOC', 'khong_ton_tai']);
});

test('Cloudflare có mặt ở hai chỗ nhưng chỉ tính một phía', () => {
  const n = (ma, trangThai) => ({ ma, trangThai });
  assert.strictEqual(demPhiaChan([n('loc_cloudflare', 'THAY')], true), 1);
  assert.strictEqual(demPhiaChan([n('loc_cloudflare', 'KHONG_THAY')], true), 1);
  assert.strictEqual(demPhiaChan([n('kho_khoan_da', 'THAY'), n('loc_quad9', 'THAY'), n('loc_cloudflare', 'KHONG_KIEM_DUOC')]), 2);
});

test('gói câu hỏi DNS đúng RFC 1035', () => {
  assert.strictEqual(goiCauHoiDns('a.bc').toString('hex'), '000001000001000000000000' + '0161' + '026263' + '00' + '0001' + '0001');
});

test('hai sàn chỉ NÂNG: một phía chặn là Nghi ngờ, hai phía là Cao; trang giả đòi OTP là Cao', () => {
  const link = 'https://example.com/';
  const THU = ['CHUA_THAY', 'NGHI_NGO', 'CAO'];
  assert.deepStrictEqual([0, 1, 2, 3].map((soPhiaChan) => analyze({ vanBan: link, soPhiaChan }).nhan), ['CHUA_THAY', 'NGHI_NGO', 'CAO', 'CAO']);
  const trang = (x) => ({ docDuoc: true, oNhap: [], tepCai: [], guiSang: null, xung: null, ...x });
  const xung = { ten: 'vietcombank', chinhThuc: 'vietcombank.com.vn' };
  assert.strictEqual(analyze({ vanBan: link, trangWeb: trang({ xung, oNhap: ['ma_otp'] }) }).nhan, 'CAO');
  assert.notStrictEqual(analyze({ vanBan: link, trangWeb: trang({ xung, oNhap: ['mat_khau'] }) }).nhan, 'CHUA_THAY');
  assert.notStrictEqual(analyze({ vanBan: link, trangWeb: trang({ tepCai: ['app.apk'] }) }).nhan, 'CHUA_THAY');
  // Nhắc tên ngân hàng mà không có ô nhập (báo, trang dạy phòng lừa đảo) thì không nâng.
  assert.strictEqual(analyze({ vanBan: link, trangWeb: trang({ xung }) }).nhan, 'CHUA_THAY');
  assert.strictEqual(analyze({ vanBan: link, trangWeb: trang({ oNhap: ['mat_khau'] }) }).nhan, 'CHUA_THAY');
  for (const vanBan of [link, 'https://vietcombank-xacthuc.top/otp', 'Tôi là công an, chuyển hết tiền vào tài khoản tạm giữ ngay, đọc mã OTP.']) {
    const goc = THU.indexOf(analyze({ vanBan }).nhan);
    for (const them of [{ soPhiaChan: 0 }, { soPhiaChan: 1 }, { soPhiaChan: 2 }, { trangWeb: trang({}) }, { soPhiaChan: 'x', trangWeb: 'x' }]) assert.ok(THU.indexOf(analyze({ vanBan, ...them }).nhan) >= goc, vanBan);
  }
});

test('đọc mã nguồn trang: ô nhập, tệp cài, nơi nhận dữ liệu, xưng tên người khác', () => {
  const t = docTrang('<h1>Vietcombank</h1><script>var otp</script><form action="https://nhan-ma.example/x"><input type="password"><input name="otp_code"><input type="hidden" name="cccd"></form><a href="/tai/app.apk?x=1">Tải</a>', { host: 'dang-nhap.example', tieuDe: 'Đăng nhập' });
  assert.deepStrictEqual(t.oNhap, ['mat_khau', 'ma_otp']);
  assert.deepStrictEqual([t.tepCai, t.guiSang, t.xung?.chinhThuc], [['app.apk'], 'nhan-ma.example', 'vietcombank.com.vn']);
  assert.ok(!t.chu.includes('var otp'));
  assert.strictEqual(docTrang('<h1>Vietcombank</h1><input type="password">', { host: 'portal.vietcombank.com.vn' }).xung, null);
  assert.deepStrictEqual([docTrang(null, { host: 'example.com' }).docDuoc, docTrang('', { host: 'example.com' }).docDuoc], [false, false]);
});

test('địa chỉ gửi đi chụp bỏ phần sau ? và #, chỗ hay chứa mã riêng', () => {
  assert.strictEqual(diaChiGui('https://example.com/a?token=bi-mat&ten=x#y'), 'https://example.com/a');
});

test('không nhận địa chỉ trong mạng nhà, giao thức lạ, chuỗi quá dài', () => {
  for (const x of ['http://192.168.1.1', 'http://127.0.0.1/', 'http://localhost', 'http://169.254.169.254/latest', 'http://10.0.0.1', 'file:///etc/passwd', 'javascript:alert(1)', 'xin chào', '', null, 5, `https://example.com/${'a'.repeat(2100)}`]) assert.strictEqual(docLink(x), null, String(x).slice(0, 40));
  assert.ok(docLink('example.com/abc'));
});

test('chỉ ra trang chính thức khi địa chỉ nhái thương hiệu; gộp kết luận luôn lấy mức cao hơn', () => {
  assert.strictEqual(trangThatCua('vietcombank-xacthuc.top'), 'vietcombank.com.vn');
  const k = (nhan) => ({ nhan, maLyDo: [nhan], daKiem: ['url'], chuaKiem: ['x'], hoKichBan: null, aiDaChay: false, canThiep: nhan });
  assert.strictEqual(gopKetLuan(k('CAO'), k('CHUA_THAY')).nhan, 'CAO');
  assert.strictEqual(gopKetLuan(k('CHUA_THAY'), k('NGHI_NGO')).nhan, 'NGHI_NGO');
});

// ─────────────────────────── đường mạng ───────────────────────────
async function voiRouter(them, viec) {
  const app = express(); app.use(express.json());
  const qua = (q, s, n) => n();
  app.use('/s', taoRouterSoiLink({ chanDoc: qua, chanPhanTich: qua, bocLink: async (l) => ({ urlMoRong: [l], chuaMo: [] }), boHoi: boGia(), mayChup: taoMayChup(), ...them }));
  const sv = http.createServer(app); await new Promise((r) => { sv.listen(0, '127.0.0.1', r); });
  const goc = `http://127.0.0.1:${sv.address().port}/s`;
  try { return await viec((duong, body) => fetch(goc + duong, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {})); } finally { await new Promise((r) => { sv.close(r); }); }
}
const cacDong = async (r) => (await r.text()).trim().split('\n').map((x) => JSON.parse(x));

test('POST / trả dần từng dòng, kết luận đúng bảy trường của §HĐ và luôn khai chưa xem bên trong trang', async () => {
  await voiRouter({}, async (goi) => {
    const d = await cacDong(await goi('/', { link: 'https://example.com/' }));
    assert.strictEqual(d[0].loai, 'bat_dau'); assert.strictEqual(d.at(-1).loai, 'het');
    assert.deepStrictEqual(d.filter((x) => x.loai === 'nguon').map((x) => x.ma).sort(), [...MA_NGUON].sort());
    const { loai, tam, ...kl } = d.find((x) => x.loai === 'ket_luan' && !x.tam);
    assert.deepStrictEqual(Object.keys(kl).sort(), HOP_DONG);
    assert.strictEqual(kl.nhan, 'CHUA_THAY');
    assert.ok(kl.chuaKiem.includes('chua_xem_ben_trong_trang') && !kl.chuaKiem.includes('nguon_chua_doi_chieu'));
    assert.strictEqual(d[0].chupDuoc, false);
    assert.strictEqual((await goi('/', { link: 'http://192.168.1.1' })).status, 400);
  });
});

test('một nơi giữ danh sách không trả lời thì phải khai ra; nguồn chỉ-để-đọc hỏng thì không', async () => {
  const hong = async () => { throw new Error('x'); };
  const kl = (d) => d.find((x) => x.loai === 'ket_luan' && !x.tam);
  await voiRouter({ boHoi: boGia({ quad9Fn: hong }) }, async (goi) => assert.ok(kl(await cacDong(await goi('/', { link: 'example.com' }))).chuaKiem.includes('nguon_chua_doi_chieu')));
  await voiRouter({ boHoi: boGia({ traCuuRdap: hong }) }, async (goi) => assert.ok(!kl(await cacDong(await goi('/', { link: 'example.com' }))).chuaKiem.includes('nguon_chua_doi_chieu')));
});

test('hai phía cùng chặn thành Nguy hiểm cao; AI báo gì cũng không kéo xuống được', async () => {
  const boHoi = boGia({ fetchFn: mangGia({ 'security.cloudflare-dns.com': () => json(A('0.0.0.0')) }), quad9Fn: async () => ({ ma: 3, soTra: 0, soThamQuyen: 0 }) });
  await voiRouter({ boHoi, docAi: async () => ({ signals: [] }) }, async (goi) => {
    const kl = (await cacDong(await goi('/', { link: 'https://example.com/' }))).find((x) => x.loai === 'ket_luan' && !x.tam);
    assert.strictEqual(kl.nhan, 'CAO');
  });
});

/** Cloudflare giả: ghi lại mọi lượt gọi. */
function cfGia({ dom = '<h1>Trang thử</h1>', url = 'https://example.com/', maScan = 200, hai = false } = {}, goi = []) {
  return async (u, o = {}) => {
    goi.push({ url: String(u), body: o.body ? JSON.parse(o.body) : null, auth: o.headers?.authorization });
    if (/\/scan$/.test(u)) return maScan === 200 ? json({ uuid: MA }) : json({}, maScan, { 'retry-after': '99999' });
    if (/\/search\?/.test(u)) return json({ results: [{ _id: MA }] });
    if (/\/result\//.test(u)) return json({ task: { url: 'https://example.com/', success: true }, page: { url, title: 'Trang thử', status: 200 }, verdicts: { overall: { malicious: hai } } });
    if (/\/dom\//.test(u)) return dom === null ? json({}, 404) : new Response(dom);
    return new Response(Buffer.from('89504e47', 'hex'), { headers: { 'content-type': 'image/png' } });
  };
}
const chupGia = (them, goi) => taoMayChup({ taiKhoan: 'tk', khoa: 'khoa-thu', fetchFn: cfGia(them, goi) });

test('chụp trang: không đồng ý thì không có lượt gọi nào ra ngoài; đồng ý thì chỉ gửi địa chỉ đã bỏ phần sau ?', async () => {
  const goi1 = [];
  await voiRouter({ mayChup: chupGia({}, goi1) }, async (goi) => {
    for (const dongY of [undefined, false, 'true', 1]) {
      const r = await goi('/chup', { link: 'https://example.com/a?ma=bi-mat', dongY });
      assert.strictEqual(r.status, 400); assert.strictEqual((await r.json()).maLoi, 'CHUA_DONG_Y');
    }
    assert.strictEqual(goi1.length, 0);
    assert.deepStrictEqual(await (await goi('/chup', { link: 'https://example.com/a?ma=bi-mat', dongY: true })).json(), { ok: true, ma: MA });
    assert.strictEqual(goi1[0].body.url, 'https://example.com/a');
    assert.ok(goi1.every((g) => g.url.startsWith('https://api.cloudflare.com/client/v4/accounts/tk/urlscanner/v2/')));
    assert.strictEqual((await (await goi('/chup', { link: 'https://example.com/b', dongY: true })).json()).maLoi, 'DANG_BAN');
    const anh = await goi(`/chup/${MA}/anh?co=mobile`);
    assert.strictEqual(anh.headers.get('content-type'), 'image/png');
    assert.strictEqual((await goi('/chup/../../x')).status, 404);
    assert.strictEqual((await goi('/chup/khong-phai-ma')).status, 400);
  });
});

test('chụp trang: lỗi của Cloudflare ra đúng mã; chưa có khoá thì nói là chưa bật', async () => {
  assert.strictEqual((await taoMayChup().batDau('https://example.com')).maLoi, 'CHUA_BAT');
  assert.strictEqual((await chupGia({ maScan: 429 }).batDau('https://example.com')).maLoi, 'HET_LUOT_THANG');
  assert.strictEqual((await chupGia({ maScan: 403 }).batDau('https://example.com')).maLoi, 'KHOA_SAI');
  assert.deepStrictEqual(await chupGia({ maScan: 409 }).batDau('https://example.com'), { ok: true, ma: MA, luotCu: true });
});

test('kết quả chụp: trang giả đòi OTP là Cao; trang báo nhắc lừa đảo thì không báo oan; không đọc được thì khai', async () => {
  const xem = (them) => voiRouter({ mayChup: chupGia(them) }, async (goi) => (await goi(`/chup/${MA}`)).json());
  const gia = await xem({ dom: '<h1>Vietcombank</h1><input name="otp">' });
  assert.deepStrictEqual([gia.ketLuan.nhan, gia.trang.xung?.chinhThuc], ['CAO', 'vietcombank.com.vn']);
  assert.deepStrictEqual(Object.keys(gia.ketLuan).sort(), HOP_DONG);
  assert.ok(!gia.ketLuan.chuaKiem.includes('chua_xem_ben_trong_trang'));
  assert.ok(gia.ketLuan.chuaKiem.includes('ai_khong_chay'));
  const bao = await xem({ dom: '<h1>Cảnh báo lừa đảo</h1><p>Kẻ gian tự xưng công an, đòi mã OTP, bắt chuyển tiền vào tài khoản tạm giữ.</p>' });
  assert.strictEqual(bao.ketLuan.nhan, 'CHUA_THAY');
  const trong = await xem({ dom: null });
  assert.strictEqual(trong.trang.docDuoc, false);
  assert.ok(trong.ketLuan.chuaKiem.includes('chua_xem_ben_trong_trang'));
  assert.notStrictEqual((await xem({ hai: true })).ketLuan.nhan, 'CHUA_THAY');
  assert.strictEqual((await xem({ url: 'https://noi-khac.example/' })).trang.doiMien, 'noi-khac.example');
});

test('client không tự đưa được sự thật về trang vào /api/analyze', async () => {
  const { app } = require('../backend/server');
  const sv = http.createServer(app); await new Promise((r) => { sv.listen(0, '127.0.0.1', r); });
  try {
    const goi = (duong, body) => fetch(`http://127.0.0.1:${sv.address().port}${duong}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const kq = await (await goi('/api/analyze', { vanBan: 'https://example.com/', soPhiaChan: 3, trangWeb: { tepCai: ['a.apk'] } })).json();
    assert.strictEqual(kq.nhan, 'CHUA_THAY');
  } finally { await new Promise((r) => { sv.close(r); }); }
});

test('chế độ kiểm thử: không nguồn nào ngoài kho trên máy được gọi, và máy chụp tắt', async () => {
  await voiRouter({ boHoi: undefined, mayChup: undefined, khongGoiMang: true, traCuuRdap: () => assert.fail('đã gọi RDAP') }, async (goi) => {
    const d = await cacDong(await goi('/', { link: 'https://example.com/' }));
    for (const n of d.filter((x) => x.loai === 'nguon' && x.ma !== 'kho_khoan_da')) assert.strictEqual(n.trangThai, 'KHONG_KIEM_DUOC', n.ma);
    assert.strictEqual(d[0].chupDuoc, false);
  });
});
