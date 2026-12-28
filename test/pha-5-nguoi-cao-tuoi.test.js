'use strict';
/** Pha 5 (28/12/2026): sổ tin cậy, thẻ hỏi con, đường dẫn ngắn, chống chạm đúp, chỉ nghe, chiêu lừa mỗi tuần. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const GOC = path.join(__dirname, '..');
const doc = (p) => fs.readFileSync(path.join(GOC, p), 'utf8').replace(/\r\n/g, '\n');
const boChuThich = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
function nap(tep) {
  const { outputFiles } = require('esbuild').buildSync({ entryPoints: [path.join(GOC, tep)], bundle: true, format: 'cjs', platform: 'node', write: false, logLevel: 'silent' });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', outputFiles[0].text)(m, m.exports, require);
  return m.exports;
}
const SO = nap('src/lib/so-tin-cay.ts');
const HOI = nap('src/lib/hoi-nguoi-than.ts');
const LOI = nap('src/lib/loi-tat-nhanh.ts');
const CHAM = nap('src/lib/cham-mot-lan.ts');
const DOC = nap('src/lib/tu-doc.ts');
const { CHIEU_TUAN, chieuCuaTuan, TRAN_TIENG_TUAN } = nap('src/data/chieu-tuan-nay.ts');
const CAT = nap('src/catalog-tien-ich.ts');
const APP = doc('src/App.tsx');

const muc = (vai, loai, so, ten = vai) => ({ id: so, vai, loai, so, ten });
const SO_NHA = [muc('con_chau', 'dien_thoai', '0912 345 678', 'Con trai'), muc('con_chau', 'tai_khoan', '19001234567', 'Con trai'), muc('dien_luc', 'dien_thoai', '1900 6769', 'Điện lực')];

test('sổ tin cậy: tin xưng con mà số lệch thì nói ra, đúng tên và đúng loại số', () => {
  const l = SO.doiChieuSo('Mẹ ơi con đổi số rồi, gọi con số 0987.654.321 nhé', null, SO_NHA);
  assert.deepStrictEqual(l, [{ vai: 'con_chau', loai: 'dien_thoai', soLa: '0987654321', tenDaLuu: ['Con trai'], soGoi: '0912 345 678' }]);
  assert.strictEqual(SO.doiChieuSo('Me oi con day, chuyen vao stk 0123456789 giup con', null, SO_NHA)[0].loai, 'tai_khoan', 'tin không dấu vẫn nhận ra');
  assert.strictEqual(SO.doiChieuSo('Mẹ ơi quét mã này giúp con', '55566677788', SO_NHA)[0].soLa, '55566677788', 'số trong mã VietQR cũng được so');
  assert.strictEqual(SO.doiChieuSo('Điện lực thông báo, gọi 1900 1234 để khỏi bị cắt điện', null, SO_NHA)[0].vai, 'dien_luc');
});

test('sổ tin cậy: không có gì để so thì im, không suy đoán', () => {
  const im = [
    ['Mẹ ơi con đây, số con 0912 345 678', 'trùng số đã lưu'], ['Mẹ ơi con đây, số con +84 912 345 678', 'cùng số viết kiểu +84'],
    ['Shop giao hàng, gọi 0987654321', 'không xưng vai nào'], ['Công an phường mời bác, gọi 0987654321', 'chưa lưu số công an nào'],
    ['Mẹ ơi con cần 50.000.000 đồng', 'số tiền không phải số điện thoại'], ['Mẹ ơi gửi vào tài khoản 5000000 đ nhé', 'số tiền đứng sau chữ tài khoản'], ['', 'tin trống'],
  ];
  for (const [tin, vi] of im) assert.deepStrictEqual(SO.doiChieuSo(tin, null, SO_NHA), [], vi);
  assert.deepStrictEqual(SO.doiChieuSo('Mẹ ơi gọi 0987654321', null, []), []);
  assert.strictEqual(SO.trichSo('0912345678 0987654321').length, 2, 'hai số cạnh nhau không bị dính làm một');
  assert.strictEqual(SO.trichSo('gọi 09\u200b87654321').length, 1, 'ký tự ẩn chen giữa không giấu được số');
});

test('sổ tin cậy ở lại trên máy: không mạng, không vào gói phân tích, khoá không xuất ra được', () => {
  for (const f of ['src/lib/so-tin-cay.ts', 'src/components/SoTinCay.tsx']) assert.doesNotMatch(boChuThich(doc(f)), /fetch\(|sendBeacon|WebSocket|\/api\/|api\(|localStorage/, f);
  assert.match(doc('src/lib/so-tin-cay.ts'), /generateKey\(\{ name: 'AES-GCM', length: 256 \}, false,/);
  const than = APP.slice(APP.indexOf('body: JSON.stringify({\n          vanBan: vanBanGui'), APP.indexOf('if (!res.ok) {\n        throw new Error(`Server returned'));
  assert.ok(than.length > 50); assert.doesNotMatch(than, /TinCay|chuDaDoc|tuDoc/);
  // Trùng sổ không được đọc thành lời bảo đảm: không có câu nào cho ca đó.
  assert.ok(Object.keys(CAT.SO_TIN_CAY).every((k) => !/^(KHOP|TRUNG)/.test(k)));
});

test('sổ tin cậy: không mở được sổ khác với sổ trống (§4.3)', async () => {
  assert.strictEqual(await SO.docSoTinCay(), null, 'Node không có IndexedDB: phải là null, không phải []');
  assert.strictEqual(await SO.luuSoTinCay([]), false);
  const ma = doc('src/components/SoTinCay.tsx'); assert.match(ma, /ds === null && <p role="alert"/); assert.match(ma, /ds\?\.length === 0/);
});

test('thẻ hỏi con: tối đa ba dấu hiệu, có kiểu lừa và câu chờ 24 giờ, che mọi dãy số', () => {
  const ban = HOI.banTomTat({ nhan: 'CAO', maLyDo: ['FIN_SAFE_ACCOUNT', 'FIN_TRANSFER_REQUEST', 'CRED_OTP_SHARE', 'MAN_URGENCY'], hoKichBan: 'gia_danh_cong_an', vanBan: 'STK 0123456789, OTP 482913, CCCD 001 203 004 005, gọi 0912.345.678', kemTin: true, lang: 'vi' });
  assert.strictEqual(ban.split('\n').filter((d) => d.startsWith('- ')).length, 3);
  assert.match(ban, /giả danh công an/); assert.match(ban, /24 giờ/); assert.doesNotMatch(ban, /\d{3}/);
  const la = HOI.banTomTat({ nhan: null, maLyDo: [], hoKichBan: 'ma_la_0123456789', vanBan: '', kemTin: false, lang: 'vi' }); assert.doesNotMatch(la, /0123|ma_la/);
});

test('thẻ hỏi con chỉ mở khi bác bấm, và có mặt ở cả mức Cao lẫn Nghi ngờ', () => {
  const ma = boChuThich(doc('src/components/TheHoiConChau.tsx'));
  assert.doesNotMatch(ma, /useEffect|fetch\(|\/api\//, 'không có việc gì tự chạy');
  assert.strictEqual(ma.split('moBangChiaSe(ban)').length - 1, 1); assert.match(ma, /onClick=\{cham\(\(\) => \{ onMo\?\.\(\); void moBangChiaSe\(ban\)/);
  assert.match(APP, /\{laCao && !laDienTap && theHoiCon\}/); assert.match(APP, /\{!laChuaThay && theHoiCon\}/);
  for (const c of Object.values(nap('src/catalog.ts').HOI_NGUOI_THAN)) assert.doesNotMatch(`${c.vi} ${c.en}`, /đã gửi cho|has been sent/i);
});

test('đường dẫn ngắn: đúng ba màn, đường lạ bị bỏ, chữ chia sẻ đọc được từ cả hai chỗ', () => {
  const d = (x) => LOI.docLoiVao(`https://khoanda.com${x}`);
  for (const ma of ['noi', 'cap-cuu', 'hoi-con']) assert.deepStrictEqual(d(`/nhanh/${ma}`), { nhanh: ma });
  for (const x of ['/', '/nhanh/', '/nhanh/chuyen-tien', '/nhanh/noi/them', '/?text=abc', '/nhanh/chia-se', '/#text=abc']) assert.strictEqual(d(x), null, x);
  assert.deepStrictEqual(d('/nhanh/chia-se?text=xin%20ch%C3%A0o&url=https%3A%2F%2Fa.vn'), { chu: 'xin chào\nhttps://a.vn', tuDoc: true });
  assert.deepStrictEqual(d('/#chia_se=1&autoRun=1&autoSpeak=1&text=m%C3%A3%20OTP'), { chu: 'mã OTP', tuDoc: true });
  assert.strictEqual(d(`/?chia_se=1&text=${'a'.repeat(9000)}`).chu.length, 5000);
  assert.strictEqual(LOI.docLoiVao('khong phai dia chi'), null);
  for (const g of ['https://localhost', 'http://localhost:3000', '']) assert.strictEqual(LOI.gocTrang(g), 'https://khoanda.com', 'mã in ra giấy phải mở được trên máy khác');
  assert.match(APP, /replaceState\(null, '', '\/'\)/);
});

test('bảng chia sẻ của trình duyệt trỏ vào đường còn nguyên sau khi bị thay phần truy vấn', () => {
  assert.strictEqual(JSON.parse(doc('public/manifest.json')).share_target.action, '/nhanh/chia-se');
  assert.match(doc('public/sw.js'), /url\.pathname === '\/nhanh\/chia-se' \? '\/' : request/, 'nội dung chia sẻ không được đi theo địa chỉ trang lên máy chủ');
});

test('Android: Chia sẻ thì tự kiểm và tự đọc; đường https chỉ mở ba màn', () => {
  const j = doc('android/app/src/main/java/vn/khoanda/app/NhanChiaSe.java'); assert.match(j, /r\.tuDoc = !soiBienLai;/);
  for (const [a, b] of [['noi', 'ke-chuyen'], ['cap-cuu', 'cap-cuu'], ['hoi-con', 'goi-nguoi-than']]) { assert.ok(j.includes(`"/nhanh/${a}".equals(duong)) return "${b}"`)); assert.ok(APP.includes(`d.loiTat === '${b}'`), b); }
  assert.match(doc('android/app/src/main/AndroidManifest.xml'), /android:scheme="https" android:host="khoanda\.com" android:pathPrefix="\/nhanh\/"/);
  assert.match(APP, /handleAnalyze\(d\.vanBan \?\? '', d\.anh \?\? null, undefined, null, d\.tuDoc === true\)/);
  assert.ok(APP.indexOf('if (d.tuChup && d.anh)') < APP.indexOf('d.tuDoc === true'), 'ảnh máy tự chụp vẫn đợi bác bấm');
});

test('chống chạm đúp: chạm đầu chạy ngay, chạm sau trong 600 ms bị bỏ, và không khoá mãi', () => {
  CHAM.khoaCham(-1e6);
  assert.deepStrictEqual([0, 150, 599, 600, 900, 1200].map((t) => CHAM.nhanCham(t)), [true, false, false, true, false, true]);
  CHAM.khoaCham(5000); assert.strictEqual(CHAM.nhanCham(5300), false, 'màn vừa hiện: chạm thứ hai của lần trước không trúng nút mới'); assert.strictEqual(CHAM.nhanCham(5600), true);
  assert.match(APP, /onClick=\{cham\(handleCallRelative\)\}/); assert.match(APP, /onClick=\{cham\(\(\) => \{ ghiHanhDong\(laKhanCap \? 'toi_on'/); assert.match(APP, /useEffect\(\(\) => \{ khoaCham\(\); \}, \[\]\)/);
  const css = doc('public/vung-cham-san.css'); assert.match(css, /:is\(button, a, summary\):is\([^)]*\.nut-toi\) \{\n  min-inline-size: var\(--touch-target-primary\);\n  min-block-size: var\(--touch-target-primary\);/);
});

test('chỉ nghe: bản ngắn nói cả thứ chưa kiểm được, bản khẩn cấp kết thúc bằng lối ra', () => {
  for (const lang of ['vi', 'en']) {
    const n = DOC.cauDocNgan({ dau: 'Kết quả: Nghi ngờ.', viec: 'Gọi con.', coChuaKiem: true, lang }); assert.ok(n.endsWith(CAT.DOC_TO.CON_CHUA_KIEM[lang]));
    const g = DOC.cauDocTranAn({ dau: 'x.', coSo: false, lang }); assert.ok(g.includes(CAT.DOC_TO.GOI_113[lang]) && g.endsWith(CAT.DOC_TO.TOI_ON[lang]));
  }
  assert.doesNotMatch(DOC.cauDocNgan({ dau: 'a', viec: 'b', coChuaKiem: false, lang: 'vi' }), /chưa kiểm/);
  assert.match(APP, /: dauGap\)/, 'tắt công tắc thì màn khẩn cấp vẫn đọc câu lệnh');
  // 28/12/2026, thấy khi mở app thật: người chỉ nghe không biết số lệch, và tin chia sẻ thứ hai không được đọc.
  assert.match(APP, /const cauDayDu = `\$\{phanDau\}\$\{phanLech\}/); assert.match(APP, /dau: `\$\{phanDau\}\$\{phanLech\}`/);
  assert.match(APP, /Boolean\(cauTuDoc\) && lechSo\.xong/); assert.match(APP, /<WarningView key=\{luotKiem\}/); assert.match(APP, /if \(!trangThaiNguoiDung\) setLuotKiem\(/);
});

test('chiêu lừa mỗi tuần: ngắn, đủ hai ngôn ngữ, đổi vào thứ Hai, không chấm điểm, không lưu', () => {
  assert.ok(CHIEU_TUAN.length >= 4);
  const tieng = (s) => s.split(/\s+/).filter((x) => /[\p{L}\d]/u.test(x)).length;
  for (const x of CHIEU_TUAN) {
    assert.ok(tieng(x.ke.vi) <= TRAN_TIENG_TUAN, `${x.ma}: ${tieng(x.ke.vi)} tiếng`);
    for (const k of ['ten', 'ke', 'hoi', 'a', 'b', 'giai']) for (const l of ['vi', 'en']) { assert.ok(x[k][l]?.trim(), `${x.ma}.${k}.${l}`); assert.doesNotMatch(x[k][l], /an toàn|\bsafe\b|bác đã sai|sai rồi|người già/i); }
  }
  const t = (s) => chieuCuaTuan(new Date(s)).ma;
  assert.strictEqual(t('2026-12-28T00:01'), t('2027-01-03T23:59'), 'cùng tuần, qua cả năm mới'); assert.notStrictEqual(t('2027-01-03T23:59'), t('2027-01-04T00:01'));
  assert.strictEqual(new Set(CHIEU_TUAN.map((_, i) => chieuCuaTuan(new Date(2026, 11, 28 + 7 * i)).ma)).size, CHIEU_TUAN.length);
  assert.doesNotMatch(boChuThich(doc('src/components/ChieuTuanNay.tsx')), /localStorage|điểm|streak|fetch\(/);
});

test('màn mới: chữ nằm trong catalog, không gõ thẳng tiếng Việt vào JSX', () => {
  for (const f of ['SoTinCay', 'TheHoiConChau', 'TheNhanh', 'ChieuTuanNay']) assert.doesNotMatch(boChuThich(doc(`src/components/${f}.tsx`)), /[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹếềệểễốồộổỗớờợởỡứừựửữấầậẩẫắằặẳẵ]/i, f);
});

test('service worker bỏ nội dung chia sẻ khỏi yêu cầu gửi máy chủ', async () => {
  const nghe = {}; const da = [];
  const ctx = vm.createContext({ URL, Response, console, self: { addEventListener: (k, f) => { nghe[k] = f; }, location: { origin: 'https://khoanda.com' } }, caches: {}, fetch: async (r) => { da.push(typeof r === 'string' ? r : r.url); return 'ok'; } });
  vm.runInContext(doc('public/sw.js'), ctx);
  for (const u of ['/nhanh/chia-se?text=bi-mat', '/nhanh/noi']) { let p; nghe.fetch({ request: { url: `https://khoanda.com${u}`, method: 'GET', mode: 'navigate' }, respondWith: (x) => { p = x; } }); await p; }
  assert.deepStrictEqual(da, ['/', 'https://khoanda.com/nhanh/noi']);
});
