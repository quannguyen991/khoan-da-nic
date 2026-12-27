'use strict';
/**
 * PHASE 5: luật chặn của tiện ích trình duyệt, nhãn nguồn gốc ảnh, hướng dẫn DNS riêng.
 *
 * Giới hạn 2 KB của RE2 chỉ đo được bằng Chromium thật (đo 27/12/2026: 76/76 được nhận). Ở đây chỉ canh
 * những thứ làm nó vỡ lại: nhóm đuôi quá dài, chữ ngoài ASCII, và việc hỏi trước `isRegexSupported`.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const esbuild = require('esbuild');
const GOC = path.join(__dirname, '..');
const doc = (p) => fs.readFileSync(path.join(GOC, p), 'utf8').replace(/\r\n/g, '\n');
const boChu = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/<!--[\s\S]*?-->/g, '');
const { dung } = require('../scripts/dung-dnr.js');
const { laAllowlist } = require('../extension/tang0-rules.js');
const g = dung();

test('tệp luật đang có khớp với bản sinh lại', () => {
  assert.strictEqual(doc('extension/rules/tinh.json'), g.tinh, 'chạy lại: node scripts/dung-dnr.js');
  assert.strictEqual(doc('extension/dnr-du-lieu.js'), g.dong, 'chạy lại: node scripts/dung-dnr.js');
});

test('luật nằm trong hạn của Chrome, chỉ ASCII, không chặn tên miền chính thức', () => {
  assert.ok(g.bieuThuc.length <= 1000 && g.mien.length <= 30000);
  for (const r of g.bieuThuc) { assert.match(r, /^[\x20-\x7e]+$/); assert.ok(r.match(/\(\?:([^)]*)\)/)[1].split('|').length <= 5, r); }
  for (const m of g.mien) { assert.match(m, /^[a-z0-9.-]+$/); assert.ok(!laAllowlist(m), m); }
  const khop = (u) => g.bieuThuc.some((r) => new RegExp(r).test(u));
  for (const u of ['https://vietcombank-uudai.top/', 'http://www.vneid-capnhat.xyz/x', 'https://dichvucong.gov.vn.capnhat.click:8080/']) assert.ok(khop(u), u);
  for (const u of ['https://vietcombank.com.vn/', 'https://www.vietcombank.com.vn/a.top/', 'https://dichvucong.gov.vn/', 'https://tuoitre.vn/vneid.top/', 'https://bidv.com.vn/?u=http://bidv.top/', 'https://google.com/search?q=vietcombank.top/']) assert.ok(!khop(u), u);
});

test('manifest: vẫn khoá mạng, không xin thêm quyền đọc lịch sử hay chạy mã từ ngoài', () => {
  const m = JSON.parse(doc('extension/manifest.json'));
  assert.strictEqual(m.content_security_policy.extension_pages, "script-src 'self'; object-src 'self'; connect-src 'none'");
  assert.deepStrictEqual(m.permissions, ['activeTab', 'declarativeNetRequest', 'offscreen']);
  for (const f of ['nen.js', 'offscreen.js', 'canh-bao.js', 'offscreen.html', 'canh-bao.html', 'dnr-du-lieu.js']) {
    const s = boChu(doc(`extension/${f}`));
    assert.ok(!/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|LanguageModel|cdn\.|unpkg|jsdelivr|<script[^>]+https?:/.test(s), f);
  }
});

/** Chạy nen.js trong môi trường giả, lấy luật mà nó nạp. */
async function nap(nhan = () => true) {
  const ra = { dong: null, phien: [], nghe: null };
  const nghe = (f) => { ra.nghe = f; };
  const chrome = {
    runtime: { id: 'x', getURL: (p) => `chrome-extension://x/${p}`, onInstalled: { addListener() {} }, onMessage: { addListener: nghe } },
    declarativeNetRequest: {
      getDynamicRules: async () => [{ id: 9 }], updateDynamicRules: async (o) => { ra.dong = o; }, isRegexSupported: async (o) => ({ isSupported: nhan(o.regex) }),
      getSessionRules: async () => ra.phien, updateSessionRules: async (o) => { ra.phien.push(...o.addRules); },
    },
    offscreen: { hasDocument: async () => false, createDocument: async () => {} },
  };
  const ctx = vm.createContext({ chrome, URL, importScripts: () => vm.runInContext(doc('extension/dnr-du-lieu.js'), ctx) });
  vm.runInContext(doc('extension/nen.js'), ctx);
  await ctx.KD_NEN.napLuat();
  return ra;
}

test('một biểu thức bị từ chối thì chỉ bỏ nó, không mất cả lô', async () => {
  const xau = g.bieuThuc[3];
  const { dong } = await nap((r) => r !== xau);
  assert.strictEqual(dong.addRules.length, g.bieuThuc.length); // 1 luật danh sách + 76 − 1
  assert.ok(!dong.addRules.some((r) => r.condition.regexFilter === xau));
  assert.strictEqual(dong.removeRuleIds.length, 1);
  assert.ok(dong.addRules.every((r) => r.action.type === 'redirect' && r.condition.resourceTypes.join() === 'main_frame'), 'trang chính chỉ được dừng lại, không bị chặn cứng');
});

test('§4.6 lối ra: "vẫn vào" chỉ nhận lệnh từ trang cảnh báo, chỉ mở đúng một tên miền', async () => {
  const r = await nap();
  const goi = (url, tu) => new Promise((ok) => { if (!r.nghe({ loai: 'van_vao', url }, { id: 'x', url: tu }, ok)) ok('bo_qua'); });
  assert.strictEqual(await goi('http://a.top/', 'http://a.top/'), 'bo_qua', 'content script trong trang lạ không được tự mở khoá');
  assert.strictEqual(await goi('javascript:alert(1)', 'chrome-extension://x/canh-bao.html#a'), false);
  assert.strictEqual(await goi('http://a.top/b', 'chrome-extension://x/canh-bao.html#a'), true);
  assert.strictEqual(JSON.stringify(r.phien.map((p) => [p.action.type, p.condition.requestDomains])), '[["allow",["a.top"]]]');
  const h = doc('extension/canh-bao.html'); const j = boChu(doc('extension/canh-bao.js'));
  assert.match(h, /min-height: 60px/); assert.match(j, /vẫn vào/); assert.match(j, /chưa biết bên trong có gì/);
  assert.ok(!/an toàn|\bsafe\b|lừa đảo này|innerHTML/i.test(j));
});

test('khung mô hình khai đúng là chưa có mô hình', () => {
  const ctx = vm.createContext({}); vm.runInContext(doc('extension/offscreen.js'), ctx);
  assert.strictEqual(JSON.stringify(ctx.KD_KHUNG.trangThai()), '{"sanSang":false,"lyDo":"CHUA_DONG_GOI_MO_HINH"}');
});

const C = (() => {
  const kq = esbuild.buildSync({ entryPoints: [path.join(GOC, 'src/lib/c2pa.ts')], bundle: true, format: 'cjs', write: false, platform: 'node' });
  const m = { exports: {} }; new Function('module', 'exports', 'require', kq.outputFiles[0].text)(m, m.exports, require); return m.exports;
})();
const nhan = Buffer.from('\0\0\0\x40jumb\0\0\0\x1ejumdc2pa\0\x11\0\x10', 'latin1');
const khoi = (ten, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(ten, 4, 'latin1'); d.copy(b, 8); return b; };
const png = (...k) => new Uint8Array(Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), ...k, khoi('IEND', Buffer.alloc(0))]));
const jpg = (() => { const d = Buffer.alloc(2); d.writeUInt16BE(nhan.length + 2); return new Uint8Array(Buffer.concat([Buffer.from('ffd8ffeb', 'hex'), d, nhan, Buffer.from('ffd9', 'hex')])); })();
const webp = (() => { const c = Buffer.alloc(8); c.write('C2PA', 0, 'latin1'); c.writeUInt32LE(nhan.length, 4); const s = Buffer.alloc(4); s.writeUInt32LE(4 + 8 + nhan.length, 0); return new Uint8Array(Buffer.concat([Buffer.from('RIFF'), s, Buffer.from('WEBP'), c, nhan])); })();

test('C2PA: không nhãn thì im lặng; có nhãn mà chưa có bộ kiểm thì khai chưa kiểm', async () => {
  C.dangKyBoKiemC2pa(null);
  for (const t of [png(), null, new Uint8Array(3)]) assert.deepStrictEqual(await C.xemNguonGoc(t), { loai: 'khong_nhan' });
  for (const t of [png(khoi('caBX', nhan)), jpg, webp]) assert.deepStrictEqual(await C.xemNguonGoc(t), { loai: 'chua_kiem' });
});

test('C2PA: huy hiệu chỉ hiện khi người ký được tin cậy; tự ký, chữ ký hỏng, bộ kiểm lỗi đều không', async () => {
  const thu = async (r) => { C.dangKyBoKiemC2pa({ kiem: async () => { if (r === 'no') throw new Error('x'); return r; } }); return (await C.xemNguonGoc(jpg)).loai; };
  assert.strictEqual(await thu({ trangThai: 'TIN_CAY', nguoiKy: 'Báo A' }), 'huy_hieu');
  for (const r of [{ trangThai: 'DUNG_NHUNG_LA', nguoiKy: 'Vietcombank' }, { trangThai: 'HONG' }, { trangThai: 'TIN_CAY' }, 'no']) assert.strictEqual(await thu(r), 'chua_kiem');
  C.dangKyBoKiemC2pa(null);
  assert.ok(!/khong_nhan'\s*&&/.test(boChu(doc('src/components/SoiAnh.tsx'))), 'không được có câu nào cho ảnh không nhãn');
});

test('DNS riêng: ba bước, khai đủ giới hạn, không đụng VpnService, không tự đổi thiết lập', () => {
  const s = boChu(doc('src/components/DnsRieng.tsx'));
  assert.match(s, /'dns\.quad9\.net'/); for (const m of ['B_1', 'B_2', 'B_3', 'H_VPN', 'H_SOT', 'H_RIENG_TU', 'H_MAT_MANG']) assert.ok(s.includes(`'${m}'`), m);
  assert.ok(!/fetch\(|VpnService|batLocDns/i.test(s));
  const j = doc('android/app/src/main/java/vn/khoanda/app/KhoanDaPlugin.java'); const i = j.indexOf('void moCaiDatMang(');
  assert.match(j.slice(i, i + 400), /ACTION_WIRELESS_SETTINGS/);
  assert.ok(!/private_dns_(mode|specifier)|WRITE_SECURE_SETTINGS/.test(boChu(j)));
});
