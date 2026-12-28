'use strict';
/** MÀN SOI ĐƯỜNG LINK, phần giao diện (29/12/2026): chữ, hàm tách link, và các ràng buộc §HĐ / §6.8 của màn. */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
require('tsx/cjs');

const { SOI_LINK, TEN_NGUON, O_TRANG_DOI, LOI_CHUP } = require('../src/catalog-soi-link.ts');
const { CHUA_KIEM } = require('../src/catalog.ts');
const L = require('../src/lib/soi-link.ts');
const { MA_NGUON } = require('../backend/src/soi-link/nguon');
const doc = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const MAN = doc('src/components/SoiLink.tsx');
const CSS = doc('src/soi-link.css');

test('đủ hai ngôn ngữ, không câu cấm (§11), chỗ {x} có ở cả hai bên', () => {
  for (const [ten, bang] of Object.entries({ SOI_LINK, TEN_NGUON, O_TRANG_DOI, LOI_CHUP })) for (const [k, v] of Object.entries(bang)) {
    assert.ok(v.vi && v.en, `${ten}.${k}`);
    // "fixed safety rules" là câu bắt buộc trong CLAUDE.md §4.1, nói về bộ luật chứ không nói về trang.
    assert.doesNotMatch(`${v.vi} ${v.en}`.replace('fixed safety rules', ''), /an toàn|\bsafe(?:ly|ty)?\b|100\s*%|lấy lại (?:được )?tiền/i, `${ten}.${k}`);
    assert.strictEqual(v.vi.includes('{x}'), v.en.includes('{x}'), `${ten}.${k}`);
  }
});

test('mọi mã máy chủ có thể trả đều có chữ', () => {
  assert.deepStrictEqual(Object.keys(TEN_NGUON).sort(), [...MA_NGUON].sort());
  const may = doc('backend/src/soi-link/chup-trang.js');
  for (const [, ma] of may.matchAll(/'((?:CHUA_BAT|DANG_BAN|VUA_QUET|HET_LUOT_THANG|KHOA_SAI|LOI_DICH_VU))'/g)) assert.ok(LOI_CHUP[ma], ma);
  for (const ma of ['chua_xem_ben_trong_trang', 'nguon_chua_doi_chieu']) {
    assert.ok(CHUA_KIEM[ma]?.vi && CHUA_KIEM[ma]?.en, ma);
    assert.ok(doc('backend/src/soi-link/index.js').includes(`'${ma}'`), ma);
  }
});

test('§HĐ luật 3 — phần chưa kiểm được cùng cỡ chữ với nhãn mức, và không bị gấp lại', () => {
  assert.match(CSS, /\.sl-ket \.sl-muc \{ font-size: var\(--sl-muc\)/);
  assert.match(CSS, /\.sl-chua li \{ font-size: var\(--sl-muc\)/);
  assert.strictEqual((CSS.match(/--sl-muc:/g) || []).length, 1);
  assert.doesNotMatch(MAN, /<details/);
});

test('§6.8 — không có chỗ bấm nào mở trang đang soi; §4.2 — màn không tự ra mức', () => {
  assert.doesNotMatch(MAN, /<a\b|href=|window\.open|location\.|<iframe/);
  assert.doesNotMatch(MAN, /nhan:\s*'(?:CAO|NGHI_NGO|CHUA_THAY)'/);
  assert.ok(MAN.indexOf("s('CONG_KHAI')") < MAN.indexOf("s('DONG_Y_CHUP')"), 'lời báo công khai phải đứng trước nút đồng ý');
});

test('chỉ khi cả ô là một link mới sang màn soi link; tin nhắn có link vẫn đi đường kiểm tin', () => {
  for (const x of ['https://example.com/a?b=1', ' vietcombank-xacthuc.top ', 'bit.ly/3xYz']) assert.ok(L.chiMotLink(x), x);
  for (const x of ['', 'xin chào', 'vào example.com nhé', 'a@example.com', '0912.345.678', 'chuyển 5.000.000', 'v.v.']) assert.strictEqual(L.chiMotLink(x), null, x);
});

test('lấy link trong tin: bỏ dấu câu dính cuối, không nhận nhầm email, số tiền, chữ viết liền sau dấu chấm', () => {
  assert.strictEqual(L.linkTrongTin('Vào vnpost-giaohang.top/xn. Gấp'), 'vnpost-giaohang.top/xn');
  assert.strictEqual(L.linkTrongTin('xem (https://example.com/a?b=1).'), 'https://example.com/a?b=1');
  for (const x of ['gửi về ten@gmail.com', 'phí 1.500.000đ', 'Con về rồi.Mẹ ăn chưa', 'chào bác']) assert.strictEqual(L.linkTrongTin(x), null, x);
});

test('tô đậm đúng chủ thật của địa chỉ, kể cả khi tên ngân hàng đứng trước', () => {
  assert.deepStrictEqual(L.tachDiaChi('https://vietcombank.com.vn.trang-la.top/vietcombank.com.vn', 'trang-la.top'), { truoc: 'https://vietcombank.com.vn.', chu: 'trang-la.top', sau: '/vietcombank.com.vn' });
  assert.strictEqual(L.tachDiaChi('https://example.com:8443/example.com', 'example.com').sau, ':8443/example.com');
  assert.strictEqual(L.tachDiaChi('https://EXAMPLE.com/', 'example.com').chu, 'EXAMPLE.com');
});

test('§4.2 — kết quả chụp trang không hạ được mức của lượt đầu', () => {
  const k = (nhan, them) => ({ nhan, maLyDo: [nhan], daKiem: ['url'], chuaKiem: [], hoKichBan: null, aiDaChay: false, canThiep: nhan, ...them });
  const g = L.gopLuotSau(k('CAO', { aiDaChay: true, chuaKiem: ['chua_xem_ben_trong_trang'] }), k('CHUA_THAY', { chuaKiem: ['ai_khong_chay'] }));
  assert.deepStrictEqual([g.nhan, g.canThiep, g.chuaKiem, g.aiDaChay], ['CAO', 'CAO', ['ai_khong_chay'], true]);
  assert.strictEqual(L.gopLuotSau(k('CHUA_THAY'), k('NGHI_NGO')).nhan, 'NGHI_NGO');
});

test('soi link nguy hiểm ở máy tính vẫn báo cho con như kiểm tin', () => {
  const app = doc('src/App.tsx');
  const ham = app.slice(app.indexOf('const xongLuotSoiLink'), app.indexOf('const moSoiLink'));
  for (const x of ['chonLoaiBaoCon(kl)', 'guiBaoDong(', 'nhanSmsDuPhong(', 'setHistoryItems(', 'ghiCho(', 'canhBaoRaNgoaiApp()']) assert.ok(ham.includes(x), x);
  assert.match(MAN, /void onXong\(cuoi, dia\)/);
});

test('bản tóm tắt để gửi đi không còn link bấm được', () => {
  assert.strictEqual(L.voHieuLink('https://a.example.com/x'), 'hxxps://a[.]example[.]com/x');
});

test('đứt mạng giữa chừng, chưa có kết luận cuối thì báo lỗi chứ không coi là xong', async () => {
  const goc = globalThis.fetch;
  const chay = async (than, status = 200) => { globalThis.fetch = async () => new Response(than, { status }); return L.soiLink('x', () => {}, new AbortController().signal); };
  try {
    assert.strictEqual(await chay('{"loai":"bat_dau"}\n{"loai":"ket_luan","tam":true}\n'), 'loi');
    assert.strictEqual(await chay('{"loai":"ket_luan","tam":false}\n{"loai":"het"}\n'), 'xong');
    assert.strictEqual(await chay('{"loai":"loi"}\n'), 'loi');
    assert.strictEqual(await chay('{}', 400), 'link_hong');
    assert.strictEqual(await chay('', 500), 'loi');
  } finally { globalThis.fetch = goc; }
});

test('quyền riêng tư nói rõ hai việc gửi đi của lượt soi link, ở cả hai ngôn ngữ', () => {
  const s = doc('public/chinh-sach-rieng-tu.html');
  for (const c of ['Khi bạn soi một đường link', 'hiện công khai', 'Quad9', 'RIPE NCC', 'When you check a link', 'publicly visible']) assert.ok(s.includes(c), c);
});
