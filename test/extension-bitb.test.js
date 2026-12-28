'use strict';
/** PHA 2 · 28/12/2026 — cửa sổ trình duyệt vẽ giả nằm trong trang (Browser-in-the-Browser). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');
const rules = require('../extension/tang0-rules');
const ma = fs.readFileSync(path.join(__dirname, '../extension/content.js'), 'utf8');

function mo(html, url = 'https://trang-la-nao-do.com/') {
  const dom = new JSDOM(`<!doctype html><body>${html}</body>`, { url, runScripts: 'outside-only' });
  Object.defineProperty(dom.window.navigator, 'language', { value: 'vi-VN', configurable: true });
  dom.window.KhoanDaTang0 = rules;
  vm.runInContext(ma, dom.getInternalVMContext());
  return dom.window;
}
const cuaSo = (thanh, trong = '<input type="password" id="mk">', kieu = 'position:fixed;z-index:9999') =>
  `<div id="gia" style="${kieu}"><div class="thanh">${thanh}</div><form>${trong}<button id="gui">Đăng nhập</button></form></div>`;
const bang = (w) => { const el = w.document.getElementById('khoan-da-ext-banner'); return el?.getAttribute('data-khoan-da-ma') === 'WEB_BITB_OR_OAUTH_SPOOF' ? el : null; };

test('cửa sổ vẽ giả có địa chỉ của nơi khác và ô mật khẩu: hiện cảnh báo và khoá tạm', () => {
  for (const thanh of ['<span>https://vneid.gov.vn/dang-nhap</span>', '<span>https://</span><span>accounts.google.com</span><span>/signin</span>', '🔒 https://id.zalo.me/account',
    '<input type="text" readonly value="https://www.vietcombank.com.vn/login">', 'accounts.google.com/o/oauth2/auth?x=1']) {
    const w = mo(cuaSo(thanh)); const b = bang(w);
    assert.ok(b, thanh); assert.match(b.textContent, /trang-la-nao-do\.com/); assert.ok(w.document.getElementById('gia').hasAttribute('inert'));
  }
});

test('ô mã OTP, ô căn cước và khung nhúng cũng tính', () => {
  for (const trong of ['<input name="otp" maxlength="6">', '<label>Số CCCD <input></label>', '<iframe src="about:blank"></iframe>'])
    assert.ok(bang(mo(cuaSo('https://dichvucong.gov.vn/login', trong, 'position:absolute;z-index:100'))), trong);
});

test('khoá cả bấm lẫn gõ cho tới khi bác bấm "Tôi ổn", rồi trả lại nguyên trạng và không hiện lại', () => {
  const w = mo(cuaSo('https://vneid.gov.vn/dang-nhap')); const d = w.document;
  const thu = (el, loai, KieuSK = w.MouseEvent, them = {}) => el.dispatchEvent(new KieuSK(loai, { bubbles: true, cancelable: true, ...them }));
  assert.equal(thu(d.getElementById('gui'), 'click'), false); assert.equal(thu(d.getElementById('mk'), 'keydown', w.KeyboardEvent, { key: 'a' }), false);
  assert.equal(thu(d.getElementById('mk'), 'keydown', w.KeyboardEvent, { key: 'Escape' }), true, 'phím thoát không bị giữ');
  const dong = d.getElementById('khoan-da-ext-banner-dismiss'); assert.match(dong.textContent, /Tôi ổn/); dong.click();
  assert.equal(d.getElementById('gia').hasAttribute('inert'), false); assert.equal(thu(d.getElementById('mk'), 'keydown', w.KeyboardEvent, { key: 'a' }), true);
  d.body.appendChild(d.createElement('p'));
  return new Promise((xong) => { setTimeout(() => { assert.equal(bang(w), null); xong(); }, 500); });
});

test('cửa sổ được chèn vào sau, hoặc đang ẩn rồi mới hiện ra', async () => {
  const w = mo('<p>Chào bác</p>'); assert.equal(bang(w), null);
  w.document.body.insertAdjacentHTML('beforeend', cuaSo('https://accounts.google.com/signin'));
  await new Promise((r) => { setTimeout(r, 500); }); assert.ok(bang(w));
  const w2 = mo(cuaSo('https://accounts.google.com/signin', undefined, 'position:fixed;z-index:9999;display:none')); assert.equal(bang(w2), null, 'đang ẩn thì chưa báo');
  w2.document.getElementById('gia').style.display = 'block';
  await new Promise((r) => { setTimeout(r, 500); }); assert.ok(bang(w2));
});

test('hộp đăng nhập bình thường thì im', () => {
  const CO = [
    ['hộp đăng nhập không có địa chỉ', cuaSo('<h2>Đăng nhập</h2>')],
    ['địa chỉ nằm giữa câu', cuaSo('<p>Bấm đăng nhập là bác đồng ý với điều khoản tại https://vneid.gov.vn/dieu-khoan của chúng tôi</p>')],
    ['địa chỉ của chính trang này', cuaSo('https://trang-la-nao-do.com/login')],
    ['địa chỉ không nhạy cảm', cuaSo('https://example.org/a')],
    ['không có ô nhập mật khẩu', cuaSo('https://vneid.gov.vn/dang-nhap', '<input type="search">')],
    ['ô mật khẩu nằm trong trang, không phải lớp nổi', cuaSo('https://vneid.gov.vn/dang-nhap', undefined, 'position:static')],
    ['lớp nổi thấp', cuaSo('https://vneid.gov.vn/dang-nhap', undefined, 'position:absolute;z-index:1')],
  ];
  for (const [ten, html] of CO) assert.equal(bang(mo(html)), null, ten);
  assert.equal(bang(mo(cuaSo('https://accounts.google.com/signin'), 'https://dichvucong.gov.vn/')), null, 'trang chính thức');
});
