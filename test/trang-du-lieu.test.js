'use strict';
/**
 * TRANG SỐ LIỆU THẬT VÀ TÌNH TRẠNG HỆ THỐNG (29/12/2026) — trang-du-lieu.js, thu-so-lieu.js.
 * Con số phải đọc từ nguồn; nguồn hỏng thì ô đó biến mất hoặc nói "chưa rõ", không hiện số cũ hay số bịa.
 */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const T = require('../backend/src/trang-thong-tin');
const { thuSoLieu, thuDang, thuTinhTrang, trangThaiAi, layTin } = require('../backend/src/thu-so-lieu');
const { dungTrangGioiThieu } = require('../backend/src/trang-gioi-thieu');
const { SIGNAL_IDS } = require('../backend/src/analysis/signal-registry');
const bao = require('../eval/results/latest.json');

const doc = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const TIN = (tieuDe, them = {}) => ({ tieuDe, nguon: 'Báo A', lienKet: 'https://bao.vn/a', luc: Date.UTC(2026, 11, 28, 20), ...them });
const tra = (tin) => async () => ({ tin, luc: Date.now(), chuaLayDuoc: [] });

test('tin báo: chỉ lấy tiêu đề nói về lừa đảo, có nguồn và liên kết; ngày tính theo giờ Việt Nam', async () => {
  const kq = await layTin('vi', { layTinFn: tra([
    TIN('Cảnh báo chiêu lừa đảo mới'), TIN('Giá vàng hôm nay'), TIN('Giả danh công an', { nguon: '' }), TIN('Giả danh ngân hàng', { lienKet: 'javascript:alert(1)' }),
  ]) });
  assert.deepStrictEqual(kq.muc.map((x) => x.tieuDe), ['Cảnh báo chiêu lừa đảo mới']);
  assert.strictEqual(kq.muc[0].ngay, '2026-12-29');
});

test('báo chậm, báo hỏng hoặc không có tin hợp: trả null, trang vẫn dựng được và không thay bằng tin mẫu', async () => {
  const t0 = Date.now();
  assert.strictEqual(await layTin('vi', { layTinFn: () => new Promise(() => {}), hanMs: 30 }), null);
  assert.ok(Date.now() - t0 < 1000, 'không được đứng chờ báo');
  assert.strictEqual(await layTin('vi', { layTinFn: async () => { throw new Error('mat mang'); } }), null);
  const soLieu = await thuSoLieu('vi', { layTinFn: tra([]), layDoLuong: () => null });
  assert.strictEqual(soLieu.tin, null);
  assert.strictEqual(soLieu.doLuong, null);
  const html = T.dungTrangThongTin('so-lieu', 'vi', { soLieu });
  assert.doesNotMatch(html, /undefined|NaN|null</);
  assert.doesNotMatch(html, /Bộ luật nhận ra được bao nhiêu/, 'không có phép đo thì không có mục phép đo');
});

test('con số trên trang trùng với kho đang nạp và với latest.json', async () => {
  const soLieu = await thuSoLieu('vi', { layTinFn: tra([TIN('Cảnh báo lừa đảo')]), layDoLuong: () => bao });
  const html = T.dungTrangThongTin('so-lieu', 'vi', { soLieu });
  const dang = thuDang();
  assert.strictEqual(dang.dauHieu, SIGNAL_IDS.length);
  assert.strictEqual(dang.kieu, Object.keys(T.SU_THAT).length);
  assert.ok(html.includes(dang.khoNen.toLocaleString('vi-VN')));
  const c = bao.chiSo;
  assert.ok(html.includes(`${c.confusion['CAO->CAO']}/${c.soNguyHiem}`));
  assert.ok(html.includes(`${c.confusion['CHUA_THAY->CAO']}/${c.soLanh}`));
});

test('mọi con số bên ngoài đều có liên kết nguồn; cảnh báo cơ quan chỉ lấy bài đã duyệt', async () => {
  const soLieu = await thuSoLieu('vi', { layTinFn: tra([]) });
  assert.ok(soLieu.canhBao.length > 0);
  for (const c of soLieu.canhBao) assert.match(c.sourceUrl, /^https:\/\//);
  const html = T.dungTrangThongTin('so-lieu', 'vi', { soLieu });
  // assert.ok thay cho assert.match: hỏng thì khỏi in cả trang ra màn hình.
  for (const m of [/60\.300/, /href="https:\/\/vietnamnet\.vn\//, /href="https:\/\/[^"]*sggp\.org\.vn\//, /Số nhóm chưa có/]) assert.ok(m.test(html), String(m));
});

test('tình trạng: AI hỏng hết thì "nghỉ", chưa ai gọi thì "chưa rõ", kho chỉ trong RAM thì không ghi "đang chạy"', () => {
  assert.strictEqual(trangThaiAi(null), 'nghi');
  assert.strictEqual(trangThaiAi({ duong: [{ chay: false }], hetDuong: true }), 'nghi');
  assert.strictEqual(trangThaiAi({ duong: [{ chay: null }] }), 'chuaRo');
  assert.strictEqual(trangThaiAi({ duong: [{ chay: false }, { chay: true }] }), 'chay');
  const tt = thuTinhTrang({ khoGiuDuoc: false, baoDuoc: false });
  assert.strictEqual(tt.phan.kho, 'nghi');
  assert.strictEqual(tt.phan.bao, 'nghi');
  assert.match(T.dungTrangThongTin('tinh-trang', 'vi', { tinhTrang: tt }), /Đang nghỉ/);
});

test('trang giới thiệu: dải con số đọc từ kho; không có kho thì bỏ cả dải; sáu nhóm người đều trỏ tới mục có thật', () => {
  const dang = thuDang();
  const kieuLua = T.dungTrangThongTin('kieu-lua', 'vi');
  for (const l of ['vi', 'en']) {
    const co = dungTrangGioiThieu(l, { dang, menuNho: T.dungMenuNho(l, '/gioi-thieu') });
    assert.ok(co.includes(dang.khoNen.toLocaleString(l === 'vi' ? 'vi-VN' : 'en-US')));
    assert.match(co, /<details class="menu-nho">/);
    assert.doesNotMatch(dungTrangGioiThieu(l), /class="dai-so"/);
    const neo = [...co.matchAll(/href="\/kieu-lua[^"#]*#([a-z-]+)"/g)].map((m) => m[1]);
    assert.strictEqual(neo.length, 6);
    for (const n of neo) assert.ok(kieuLua.includes(`id="${n}"`), n);
  }
});

test('app: hàng người thân không bịa số điện thoại; khối tin báo không có tin thì không hiện', () => {
  assert.doesNotMatch(doc('src/App.tsx').replace(/\/\*[\s\S]*?\*\//g, ''), /0988 \*\*\* 888/);
  assert.match(doc('src/components/VuaLenBao.tsx'), /if \(tin\.length === 0\) return null;/);
});

test('thanh menu đầu trang: chữ không bị ép xuống dòng, hẹp quá thì đổi hẳn sang nút menu gọn', () => {
  const css = doc('backend/src/trang-gioi-thieu.js');
  for (const s of ['.menu{flex:none}', '.menu a{flex:none;', '.dau .nut-nho{flex:none}']) assert.ok(css.includes(s), s);
  const moc = [...css.matchAll(/@media \(min-width:(\d+)px\)\{\.menu(?:-nho)?\{display/g)].map((m) => Number(m[1]));
  assert.strictEqual(moc.length, 2);
  assert.strictEqual(moc[0], moc[1], 'hai mốc lệch nhau thì có bề rộng mất cả hai menu');
  assert.ok(moc[0] >= 1220, 'dưới 1220px thanh đủ mục bị tràn (đã đo)');
  for (const l of ['vi', 'en']) {
    const nav = /<nav class="menu"[^>]*>(.*?)<\/nav>/s.exec(dungTrangGioiThieu(l))[1];
    const chu = [...nav.matchAll(/>([^<]+)<\/a>/g)].map((m) => m[1]);
    assert.ok(chu.length >= 5 && chu.join('').length <= 52, `${l}: ${chu.join(' | ')}`);
  }
});
