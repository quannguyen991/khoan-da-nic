'use strict';
/**
 * KIỂM TRA TIỆN ÍCH TRÌNH DUYỆT MV3 TẦNG 0:
 *  - DOM Form Guard (password/OTP/CCCD/CVV + .apk/AnyDesk/UltraViewer/RustDesk)
 *  - Tạm dừng gửi 5 giây có thể thoát ngay qua nút >=52px 'Tôi ổn · Đóng' (§4.4, §4.6)
 *  - Đối chiếu hash tên miền offline trong tang0-rules.js, 0 telemetry (§6.8, §6.9)
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');

const GOC = path.join(__dirname, '..');
const EXT_DIR = path.join(GOC, 'extension');
const extRules = require('../extension/tang0-rules');
const contentCode = fs.readFileSync(path.join(EXT_DIR, 'content.js'), 'utf8');
const popupCode = fs.readFileSync(path.join(EXT_DIR, 'popup.js'), 'utf8');
const popupHtml = fs.readFileSync(path.join(EXT_DIR, 'popup.html'), 'utf8');

function mountContent(html, url, lang = 'vi-VN') {
  const dom = new JSDOM(html, { url, runScripts: 'outside-only' });
  Object.defineProperty(dom.window.navigator, 'language', {
    value: lang,
    configurable: true,
  });
  dom.window.KhoanDaTang0 = extRules;
  vm.runInContext(contentCode, dom.getInternalVMContext());
  return dom;
}

test('manifest.json tuân thủ MV3 tối thiểu quyền, all_frames và khóa outbound network (connect-src none)', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(EXT_DIR, 'manifest.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(manifest.permissions, ['activeTab', 'declarativeNetRequest', 'offscreen']);
  assert.match(manifest.content_security_policy?.extension_pages || '', /connect-src 'none'/);
  assert.equal(manifest.content_scripts?.[0]?.all_frames, true);

  for (const f of ['tang0-rules.js', 'content.js', 'popup.js']) {
    const src = fs.readFileSync(path.join(EXT_DIR, f), 'utf8');
    assert.ok(!/\bfetch\(|XMLHttpRequest|sendBeacon|new WebSocket/.test(src), `${f} không được gửi dữ liệu ra mạng`);
  }
});

test('tang0-rules.js nhận diện danh sách hash mặc định, form nhạy cảm và trigger tải công cụ điều khiển từ xa', () => {
  const hashHit = extRules.kiemTraTenMien('login.vneid-hotro247.com');
  assert.equal(hashHit.dangNgo, true);
  assert.equal(hashHit.nguon, 'hash_offline');

  assert.equal(extRules.kiemTraTenMien('dichvucong.gov.vn').dangNgo, false);
  assert.equal(extRules.kiemTraTenMien('vietcombank.com.vn').dangNgo, false);

  const crawledHit = extRules.kiemTraTenMien('1z1vcbdigibank.zvietcombank.com');
  assert.equal(crawledHit.dangNgo, true);
  assert.equal(crawledHit.nguon, 'hash_offline');

  const formRes = extRules.kiemTraMoTaForm({
    fields: [
      { type: 'password', name: 'matkhau', id: 'pw', placeholder: 'Mật khẩu' },
      { type: 'text', name: 'otp', autocomplete: 'one-time-code', labelText: 'Mã OTP' },
      { type: 'text', name: 'cccd', placeholder: 'Số CCCD' },
      { type: 'text', name: 'cvv', autocomplete: 'cc-csc', labelText: 'Mã CVV' },
    ],
  });
  assert.equal(formRes.nhayCam, true);
  assert.deepEqual(
    formRes.nhom.sort(),
    ['CRED_CARD_SECRET', 'CRED_ID_BIOMETRIC_DOCS', 'CRED_OTP_SHARE', 'CRED_PASSWORD_PIN'],
  );

  const searchForm = extRules.kiemTraMoTaForm({
    fields: [{ type: 'search', name: 'q', placeholder: 'Tìm kiếm bài viết' }],
  });
  assert.equal(searchForm.nhayCam, false);

  assert.equal(extRules.kiemTraMoTaForm({
    fields: [{ type: 'password', name: 'Passwd' }],
    protocol: 'https:',
    hostname: 'accounts.google.com',
  }).nhayCam, false, 'đăng nhập chỉ có mật khẩu trên HTTPS chuẩn không báo giả');

  assert.equal(extRules.kiemTraMoTaForm({
    fields: [{ type: 'password', name: 'pw' }],
    protocol: 'http:',
    hostname: 'login.example.org',
  }).nhayCam, true, 'nhập mật khẩu qua HTTP không mã hóa phải cảnh báo');

  assert.equal(extRules.kiemTraVanBan('TeamViewer 15 released faster Linux client yesterday').coDauHieu, false);
  assert.equal(extRules.kiemTraVanBan('TeamViewer phát hành bản cập nhật 15.3').coDauHieu, false);
  assert.equal(extRules.kiemTraVanBan('TeamViewer releases version 15 update').coDauHieu, false);
  assert.equal(extRules.kiemTraVanBan('Review: AnyDesk vs TeamViewer comparison. Install size: 4MB').coDauHieu, false);
  assert.equal(extRules.kiemTraVanBan('Bản tin cảnh giác chiêu trò tải file apk lạ').coDauHieu, false);
  assert.equal(extRules.kiemTraVanBan('Nhập mật khẩu của bạn').coDauHieu, false);
  assert.equal(extRules.kiemTraVanBan('Nhập mã OTP được gửi tới số điện thoại').coDauHieu, false);
  assert.equal(extRules.kiemTraVanBan('Nhập mã OTP vào link này để xác minh ngay').coDauHieu, true);
  assert.equal(extRules.kiemTraVanBan('Phải đọc mã OTP cho cán bộ ngay').coDauHieu, true);
  assert.equal(extRules.kiemTraVanBan('Tải về AnyDesk và gửi mã ID để cán bộ kiểm tra').coDauHieu, true);

  const enDomain = extRules.kiemTraTenMien('login.vneid-hotro247.com');
  assert.ok(enDomain.lyDoEn && !/[àáảãạăâđèéêìíòóôơùúưỳý]/i.test(enDomain.lyDoEn));

  for (const [href, label, expTool] of [
    ['https://example.org/files/bo-cong-an.apk', 'Tải ứng dụng', 'APK'],
    ['https://example.org/dl/AnyDesk.exe', 'Tải ngay', 'AnyDesk'],
    ['https://example.org/setup', 'Tải xuống UltraViewer', 'UltraViewer'],
    ['https://example.org/remote/rustdesk-1.2.msi', 'Cài đặt', 'RustDesk'],
  ]) {
    const dl = extRules.kiemTraLienKetTai(href, label, false);
    assert.equal(dl.nguyHiem, true, `${href} phải bị cảnh báo`);
    assert.equal(dl.tenCongCu, expTool);
  }
});

test('DOM Form Guard: im lặng trên allowlist & HTTPS password login, chặn JS handler ở window capture 5s và luôn có Tôi ổn · Đóng >= 52px', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });

  // 1) Trang ngân hàng allowlist: không hiện banner, không chặn submit
  const allowDom = mountContent(
    `<!doctype html><html><body>
      <form id="f"><input type="password" name="pw" /><input name="otp" autocomplete="one-time-code" /><button type="submit">Đăng nhập</button></form>
    </body></html>`,
    'https://vietcombank.com.vn/login',
  );
  assert.equal(allowDom.window.document.getElementById('khoan-da-ext-banner'), null);
  const allowSub = new allowDom.window.Event('submit', { bubbles: true, cancelable: true });
  allowDom.window.document.getElementById('f').dispatchEvent(allowSub);
  assert.equal(allowSub.defaultPrevented, false);

  // 1b) Đăng nhập chỉ có mật khẩu trên HTTPS chuẩn (accounts.google.com, kể cả chữ "Nhập mật khẩu của bạn"): KHÔNG gây mỏi cảnh báo
  const googleDom = mountContent(
    `<!doctype html><html><body>
      <p>Nhập mật khẩu của bạn</p>
      <form id="fg"><input type="password" name="Passwd" /><button id="gbtn" type="submit">Next</button></form>
    </body></html>`,
    'https://accounts.google.com/v3/signin',
  );
  assert.equal(googleDom.window.document.getElementById('khoan-da-ext-banner'), null);
  let googleSubmitRan = 0;
  googleDom.window.document.getElementById('fg').addEventListener('submit', (e) => {
    e.preventDefault();
    googleSubmitRan += 1;
  });
  googleDom.window.document.getElementById('fg').dispatchEvent(
    new googleDom.window.Event('submit', { bubbles: true, cancelable: true }),
  );
  assert.equal(googleSubmitRan, 1);

  // 2) Trang lạ có form CCCD + OTP + CVV + <button type="button">: chặn cả page JS submit/click/Enter ở window capture trong 5s
  const scamDom = mountContent(
    `<!doctype html><html><body>
      <form id="f2">
        <label for="cccd">Số CCCD</label><input id="cccd" name="cccd" type="text" />
        <input id="otp-in" name="otp" placeholder="Mã OTP" type="text" />
        <input name="cvv" placeholder="Mã CVV" type="text" />
        <button id="btn-submit" type="submit">Xác nhận</button>
        <button id="btn-type-button" type="button">Tiếp tục</button>
        <button id="btn-type-ok" type="button">OK</button>
        <button id="btn-type-cancel" type="button">Hủy</button>
      </form>
    </body></html>`,
    'https://portal-check.example.org/verify',
  );
  const doc = scamDom.window.document;
  const banner = doc.getElementById('khoan-da-ext-banner');
  assert.ok(banner, 'phải hiện banner cho form nhạy cảm trên trang lạ');
  const dismissBtn = banner.querySelector('button');
  assert.equal(dismissBtn.textContent, 'Tôi ổn · Đóng');
  assert.match(dismissBtn.style.cssText, /min-height:\s*52px/);
  assert.ok(!/white-space:\s*nowrap/i.test(dismissBtn.style.cssText), '§4.4 cấm nowrap trên nút');

  const form2 = doc.getElementById('f2');
  const btnTypeButton = doc.getElementById('btn-type-button');
  const btnTypeOk = doc.getElementById('btn-type-ok');
  const btnTypeCancel = doc.getElementById('btn-type-cancel');
  const otpIn = doc.getElementById('otp-in');
  let pageSubmitted = 0;
  let pageBtnClicked = 0;
  let pageOkClicked = 0;
  let pageCancelClicked = 0;
  let pageEnterRan = 0;
  form2.addEventListener('submit', (e) => {
    e.preventDefault();
    pageSubmitted += 1;
  });
  btnTypeButton.addEventListener('click', () => {
    pageBtnClicked += 1;
  });
  btnTypeOk.addEventListener('click', () => {
    pageOkClicked += 1;
  });
  btnTypeCancel.addEventListener('click', () => {
    pageCancelClicked += 1;
  });
  otpIn.addEventListener('keydown', () => {
    pageEnterRan += 1;
  });

  const sub1 = new scamDom.window.Event('submit', { bubbles: true, cancelable: true });
  form2.dispatchEvent(sub1);
  assert.equal(sub1.defaultPrevented, true, 'lần gửi đầu phải tạm giữ 5 giây');
  assert.equal(pageSubmitted, 0, 'handler JS của trang không được chạy trong lúc tạm giữ 5s');
  assert.equal(doc.getElementById('khoan-da-ext-banner').getAttribute('data-khoan-da-hold-ms'), '5000');

  // Nút type="button" ("Tiếp tục", "OK") bị chặn stopImmediatePropagation; nút "Hủy" không bị chặn
  const btnClick1 = new scamDom.window.MouseEvent('click', { bubbles: true, cancelable: true });
  btnTypeButton.dispatchEvent(btnClick1);
  assert.equal(btnClick1.defaultPrevented, true);
  assert.equal(pageBtnClicked, 0);

  const okClick1 = new scamDom.window.MouseEvent('click', { bubbles: true, cancelable: true });
  btnTypeOk.dispatchEvent(okClick1);
  assert.equal(okClick1.defaultPrevented, true);
  assert.equal(pageOkClicked, 0);

  const cancelClick = new scamDom.window.MouseEvent('click', { bubbles: true, cancelable: true });
  btnTypeCancel.dispatchEvent(cancelClick);
  assert.equal(cancelClick.defaultPrevented, false);
  assert.equal(pageCancelClicked, 1);

  const enterEv1 = new scamDom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
  otpIn.dispatchEvent(enterEv1);
  assert.equal(enterEv1.defaultPrevented, true);
  assert.equal(pageEnterRan, 0);

  // Biến động DOM trong lúc đang giữ 5 giây không được ghi đè banner đếm ngược
  const extraMsg = scamDom.window.document.createElement('p');
  extraMsg.textContent = 'Tai ve AnyDesk va gui ma ID de kiem tra';
  doc.body.appendChild(extraMsg);
  t.mock.timers.tick(1300);
  const bannerDuringHold = doc.getElementById('khoan-da-ext-banner');
  assert.equal(bannerDuringHold.getAttribute('data-khoan-da-hold-ms'), '5000');

  // Sau 5 giây, không khóa vĩnh viễn người dùng (§4.6)
  t.mock.timers.tick(3800);
  assert.equal(doc.getElementById('khoan-da-ext-banner').getAttribute('data-khoan-da-hold-ms'), '0');
  const sub2 = new scamDom.window.Event('submit', { bubbles: true, cancelable: true });
  form2.dispatchEvent(sub2);
  assert.equal(pageSubmitted, 1, 'hết 5 giây thì handler của trang được phép chạy');

  // Trường hợp bấm "Tôi ổn · Đóng" ngay trong lúc đang tạm giữ 5s trên trang HTTP/OTP: thoát tức thì
  const scamDom2 = mountContent(
    `<!doctype html><html><body>
      <form id="f3"><input name="otp" autocomplete="one-time-code" /><button type="submit">Gửi</button></form>
    </body></html>`,
    'https://portal-check-2.example.org/',
  );
  const f3 = scamDom2.window.document.getElementById('f3');
  let f3Ran = 0;
  f3.addEventListener('submit', (e) => {
    e.preventDefault();
    f3Ran += 1;
  });
  const sA = new scamDom2.window.Event('submit', { bubbles: true, cancelable: true });
  f3.dispatchEvent(sA);
  assert.equal(sA.defaultPrevented, true);
  assert.equal(f3Ran, 0);
  scamDom2.window.document.getElementById('khoan-da-ext-banner').querySelector('button').click();
  assert.equal(scamDom2.window.document.getElementById('khoan-da-ext-banner'), null);
  const sB = new scamDom2.window.Event('submit', { bubbles: true, cancelable: true });
  f3.dispatchEvent(sB);
  assert.equal(f3Ran, 1, 'đã bấm Tôi ổn thì cho gửi ngay');

  // Kiểm tra bản dịch tiếng Anh không lọt chuỗi tiếng Việt và giữ nút >=52px
  const enDom = mountContent(
    `<!doctype html><html><body>
      <form id="f-en"><input name="otp" autocomplete="one-time-code" /><button type="submit">Verify</button></form>
    </body></html>`,
    'https://portal-check-en.example.org/',
    'en-US',
  );
  const enBanner = enDom.window.document.getElementById('khoan-da-ext-banner');
  const enBtn = enBanner.querySelector('button');
  assert.equal(enBtn.textContent, "I'm OK · Dismiss");
  assert.match(enBtn.style.cssText, /min-height:\s*52px/);
  assert.ok(!/[àáảãạăâđèéêìíòóôơùúưỳý]/i.test(enBanner.textContent.replace(/Khoan Đã/g, '')), 'banner tiếng Anh không được lọt chữ Việt');
});

test('DOM Form Guard chặn click trigger tải .apk / AnyDesk / UltraViewer / RustDesk cho tới khi bấm Tôi ổn', () => {
  const dom = mountContent(
    `<!doctype html><html><body>
      <a id="ad" href="https://files.example.org/AnyDesk.exe">Tải AnyDesk</a>
      <button id="uv" type="button" data-download="https://files.example.org/UltraViewer_setup.exe">Tải UltraViewer</button>
      <a id="rd" href="https://files.example.org/rustdesk-host.apk">Tải RustDesk</a>
    </body></html>`,
    'https://support-helper.example.org/',
  );
  const doc = dom.window.document;
  assert.ok(doc.getElementById('khoan-da-ext-banner'));

  for (const id of ['ad', 'uv', 'rd']) {
    const ev = new dom.window.MouseEvent('click', { bubbles: true, cancelable: true });
    doc.getElementById(id).dispatchEvent(ev);
    assert.equal(ev.defaultPrevented, true, `phải chặn click trigger ${id}`);
  }
  // Đóng cảnh báo nút uv rồi bấm lại -> cho qua (§4.6)
  const uvEv = new dom.window.MouseEvent('click', { bubbles: true, cancelable: true });
  doc.getElementById('uv').dispatchEvent(uvEv);
  assert.equal(uvEv.defaultPrevented, true);
  doc.getElementById('khoan-da-ext-banner').querySelector('button').click();
  const uvEvAfter = new dom.window.MouseEvent('click', { bubbles: true, cancelable: true });
  doc.getElementById('uv').dispatchEvent(uvEvAfter);
  assert.equal(uvEvAfter.defaultPrevented, false);
});

test('popup.html & popup.js: tối thiểu 52px, dùng bác/song ngữ VI-EN đầy đủ và không chứa An toàn / Safe', () => {
  assert.match(popupHtml, /min-height:\s*52px/);
  assert.ok(!/min-height:\s*44px/.test(popupHtml));

  // Tiếng Việt
  const viDom = new JSDOM(popupHtml, { url: 'https://extension.local/popup.html', runScripts: 'outside-only' });
  Object.defineProperty(viDom.window.navigator, 'language', { value: 'vi-VN', configurable: true });
  viDom.window.KhoanDaTang0 = extRules;
  vm.runInContext(popupCode, viDom.getInternalVMContext());

  const viDoc = viDom.window.document;
  viDoc.getElementById('o-nhap').value = 'https://vneid-hotro247.com/tai-rustdesk';
  viDoc.getElementById('nut-kiem').click();

  const kqVi = viDoc.getElementById('kq');
  assert.equal(kqVi.className, 'canh-bao');
  assert.ok(!/\bsafe\b|an toàn/i.test(kqVi.textContent), '§11 không chứa An toàn / Safe');
  assert.ok(!/\bbạn\b/i.test(kqVi.textContent), '§4.5 dùng bác, không dùng bạn');
  assert.ok(/bác/.test(kqVi.textContent));
  const dismissVi = viDoc.getElementById('nut-toi-on');
  assert.ok(dismissVi);
  assert.equal(dismissVi.textContent, 'Tôi ổn · Đóng');
  assert.match(dismissVi.style.cssText, /min-height:\s*52px/);
  dismissVi.click();
  assert.equal(kqVi.style.display, 'none');

  // Tiếng Anh
  const enDom = new JSDOM(popupHtml, { url: 'https://extension.local/popup.html', runScripts: 'outside-only' });
  Object.defineProperty(enDom.window.navigator, 'language', { value: 'en-US', configurable: true });
  enDom.window.KhoanDaTang0 = extRules;
  vm.runInContext(popupCode, enDom.getInternalVMContext());

  const enDoc = enDom.window.document;
  enDoc.getElementById('o-nhap').value = 'https://vneid-hotro247.com/tai-rustdesk';
  enDoc.getElementById('nut-kiem').click();

  const kqEn = enDoc.getElementById('kq');
  assert.equal(kqEn.className, 'canh-bao');
  assert.ok(!/[àáảãạăâđèéêìíòóôơùúưỳý]/i.test(kqEn.textContent.replace(/Khoan Đã/g, '')), 'popup EN không được lọt chuỗi Việt');
  assert.ok(!/\bsafe\b/i.test(kqEn.textContent));
  const dismissEn = enDoc.getElementById('nut-toi-on');
  assert.equal(dismissEn.textContent, "I'm OK · Dismiss");
  assert.match(dismissEn.style.cssText, /min-height:\s*52px/);
});
