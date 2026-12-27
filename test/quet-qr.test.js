'use strict';
/** Phase 4 (27/12/2026): quét QR trong máy, lọc cuộc gọi, khung giọng nói, thẻ 5 giây, cô lập bàn phím. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const GOC = path.join(__dirname, '..');
const doc = (p) => fs.readFileSync(path.join(GOC, p), 'utf8');
const JAVA = 'android/app/src/main/java/vn/khoanda/app/';
/** Chỉ còn mã chạy: chú thích hay nhắc tên thứ bị cấm. */
const boChuThich = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
function nap(tep) {
  const { outputFiles } = require('esbuild').buildSync({ entryPoints: [path.join(GOC, tep)], bundle: true, format: 'cjs', platform: 'node', write: false, logLevel: 'silent' });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', outputFiles[0].text)(m, m.exports, require);
  return m.exports;
}
const { phanTichVietQR, tinhCrc16Ccitt } = nap('src/lib/vietqr-inspector.ts');
const { DANH_BA_BIN_VIETQR } = require('../backend/src/analysis/vietqr-analyzer');
const { DoIm, NHAC_SAU_MS, HET_CAU_MS, MO_HINH, chonBoNghe, dangKyBoNghe } = nap('src/lib/giong-noi.ts');
const { QUET_QR, TIN_MAO } = nap('src/catalog-tien-ich.ts');

const tlv = (t, v) => `${t}${String(Buffer.byteLength(v)).padStart(2, '0')}${v}`;
function ma({ bin = '970436', stk = '0011001234567', dichVu = 'QRIBFTTA', tien = '', ten = '', nd = '', guid = 'A000000727', te = '704' } = {}) {
  const t38 = tlv('00', guid) + tlv('01', tlv('00', bin) + tlv('01', stk)) + (dichVu ? tlv('02', dichVu) : '');
  const than = tlv('00', '01') + tlv('01', '12') + tlv('38', t38) + tlv('53', te) + (tien ? tlv('54', tien) : '')
    + tlv('58', 'VN') + (ten ? tlv('59', ten) : '') + (nd ? tlv('62', tlv('08', nd)) : '') + '6304';
  return than + tinhCrc16Ccitt(new TextEncoder().encode(than));
}

test('CRC-16/CCITT-FALSE đúng vector chuẩn "123456789" → 29B1', () => {
  assert.strictEqual(tinhCrc16Ccitt(new TextEncoder().encode('123456789')), '29B1');
});

test('bộ vẽ mã QR: mọi cỡ 1 → 8 đều có máy đọc lại đúng', () => {
  const { taoMaTranQr } = nap('src/lib/tao-ma-qr.ts');
  const jsQR = require('jsqr');
  const co = new Set();
  for (const dai of [10, 30, 50, 75, 100, 130, 140, 154, 160, 190]) {
    const s = 'Az09'.repeat(50).slice(0, dai);
    const { size: n, modules } = taoMaTranQr(s);
    co.add(n);
    const o = 5; const w = (n + 8) * o; const d = new Uint8ClampedArray(w * w * 4).fill(255);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) if (modules[Math.floor(y / o) - 4]?.[Math.floor(x / o) - 4]) { const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = 0; }
    assert.strictEqual(jsQR(d, w, w)?.data, s, `${dai} ký tự, cỡ ${n}`);
  }
  assert.strictEqual(co.size, 8);
});

test('huy hiệu theo trường 38.02; thiếu trường này là đơn vị bán hàng nhưng phải nói là mặc định', () => {
  const l = (dichVu) => phanTichVietQR(ma({ dichVu }));
  assert.strictEqual(l('QRIBFTTA').loaiNhan, 'ca_nhan');
  assert.strictEqual(l('QRPUSH').loaiNhan, 'don_vi');
  assert.strictEqual(l('QRIBFTTC').loaiNhan, 'the');
  assert.strictEqual(l('QRCASH').loaiNhan, 'rut_tien');
  assert.strictEqual(l('LA').loaiNhan, null);
  assert.deepStrictEqual([l('').loaiNhan, l('').loaiNhanMacDinh, l('QRPUSH').loaiNhanMacDinh], ['don_vi', true, false]);
  for (const [m, chu] of [['L_ca_nhan', 'TÀI KHOẢN CÁ NHÂN (QRIBFTTA)'], ['L_don_vi', 'ĐƠN VỊ BÁN HÀNG (QRPUSH)'], ['L_the', 'THẺ (QRIBFTTC)']]) assert.strictEqual(QUET_QR[m].vi, chu);
});

test('số tài khoản hiện đủ 19 số, không cắt giữa', () => {
  const stk = '1234567890123456789';
  assert.strictEqual(phanTichVietQR(ma({ stk })).soTaiKhoan, stk);
  assert.ok(!/soTaiKhoan[^\n]*slice/.test(doc('src/components/QuetQR.tsx')));
});

test('link giấu trong nội dung chuyển bị nêu ra; tên cửa hàng có đuôi .vn thì không', () => {
  for (const nd of ['xem https://a.vn/x', 'vao nhan-qua.top', 'tai vneid.apk', 'abc.com/hoan-tien', 'intent://x']) assert.ok(phanTichVietQR(ma({ nd })).linkAn, nd);
  for (const nd of ['Thanh toan tiki.vn don 123', 'tien an trua', 'TT HD 12.500', 'Tra no a.Vinh']) assert.strictEqual(phanTichVietQR(ma({ nd })).linkAn, null, nd);
  assert.strictEqual(phanTichVietQR(ma({ ten: 'SHOPEE.VN' })).linkAn, null);
});

test('mã sửa một chữ số thì sai CRC; sai NAPAS hoặc sai tiền tệ thì nói ra', () => {
  const m = ma({ tien: '500000' });
  assert.strictEqual(phanTichVietQR(m).crcHopLe, true);
  assert.deepStrictEqual(phanTichVietQR(m).canhBaoNoiDung, []);
  assert.strictEqual(phanTichVietQR(m.replace('0011001234567', '0011001234568')).crcHopLe, false);
  assert.match(phanTichVietQR(ma({ guid: 'A000000999' })).canhBaoNoiDung.join(), /NAPAS/);
  assert.match(phanTichVietQR(ma({ te: '840' })).canhBaoNoiDung.join(), /840/);
});

test('bảng mã ngân hàng ở máy khớp bảng ở máy chủ, cả hai chiều', () => {
  const o = Object.fromEntries([...doc('src/lib/vietqr-inspector.ts').matchAll(/'(\d{6})': '([^']+)'/g)].map((m) => [m[1], m[2]]));
  assert.deepStrictEqual(o, Object.fromEntries(Object.entries(DANH_BA_BIN_VIETQR).map(([k, v]) => [k, v.shortName])));
});

test('sổ đánh dấu: chỉ lưu mã băm, bỏ được, và có thật tên là BIN:SỐ', async () => {
  const kho = new Map();
  globalThis.localStorage = { getItem: (k) => kho.get(k) ?? null, setItem: (k, v) => { kho.set(k, v); } };
  const { bamTaiKhoan, coTrongSo, datDauTaiKhoan } = nap('src/lib/so-den-tai-khoan.ts');
  const b = await bamTaiKhoan('970436', '0011 0012 34567');
  assert.strictEqual(b, require('node:crypto').createHash('sha256').update('970436:0011001234567').digest('hex'));
  assert.notStrictEqual(b, await bamTaiKhoan('970415', '0011001234567'), 'cùng số, khác ngân hàng là hai người');
  assert.strictEqual(await bamTaiKhoan(null, '1'), null);
  assert.strictEqual(coTrongSo(b), false);
  assert.ok(datDauTaiKhoan(b, true) && coTrongSo(b));
  assert.ok(![...kho.values()].join().includes('0011001234567'));
  assert.ok(datDauTaiKhoan(b, false) && !coTrongSo(b));
  globalThis.localStorage.setItem = () => { throw new Error('đầy'); };
  assert.strictEqual(datDauTaiKhoan(b, true), false);
  delete globalThis.localStorage;
});

test('màn quét: không mạng, không tự mở link, luôn khai phần chưa kiểm, nghi ngờ thì phải kéo mới chép', () => {
  const m = boChuThich(doc('src/components/QuetQR.tsx'));
  assert.ok(!/fetch\(|window\.open|location\.|<a\b|getUserMedia/.test(m));
  assert.match(m, /chuaKiem\(\[chu\('CK_NGUOI'\)/);
  assert.match(m, /canhBao\.length > 0\s*\? <ThanhTruotXacNhan/);
  assert.match(m, /goLoiUsb/);
  for (const t of ['src/lib/doc-qr-anh.ts', 'src/lib/so-den-tai-khoan.ts']) assert.ok(!/fetch\(/.test(doc(t)), t);
  for (const x of [...Object.values(QUET_QR), ...Object.values(TIN_MAO)]) {
    assert.ok(x.vi && x.en);
    assert.ok(!/an toàn/i.test(x.vi) && !/\bsafe\b/i.test(x.en), x.vi);
  }
});

test('lọc cuộc gọi: trả lời hệ thống trước tiên, không bao giờ chặn, không quyền nhạy cảm', () => {
  const j = boChuThich(doc(JAVA + 'LocCuocGoiDen.java'));
  const than = j.slice(j.indexOf('public void onScreenCall'));
  assert.ok(than.indexOf('respondToCall(') < than.indexOf('KhoNhanSoDienThoai.traCuu'), 'phải trả lời trước khi tra số');
  assert.ok(!/setDisallowCall\(true\)|setRejectCall\(true\)|setSilenceCall\(true\)/.test(j));
  const sau = boChuThich(doc(JAVA + 'SauCuocGoiActivity.java'));
  assert.match(sau, /ACTION_SENDTO, Uri\.parse\("smsto:5656"\)/); assert.match(sau, /ACTION_DIAL, Uri\.parse\("tel:156"\)/);
  assert.ok(!/ACTION_CALL\b|SmsManager|Http|SharedPreferences|Log\./.test(sau));
  const mf = boChuThich(doc('android/app/src/main/AndroidManifest.xml'));
  assert.match(mf, /android\.telecom\.action\.POST_CALL/);
  assert.ok(!/READ_CALL_LOG|READ_SMS|READ_CONTACTS/.test(mf));
  for (const v of ['values', 'values-en']) {
    const s = doc(`android/app/src/main/res/${v}/strings.xml`);
    assert.match(s, /name="so_la_gioi_han">[^<]*Zalo[^<]*Messenger/);
    assert.match(s, /name="sau_goi_tin_mau">LD %1\$s/);
  }
});

test('khung giọng nói: nhắc ở 4 giây, hết câu ở 6 giây, chưa nói thì không bao giờ là hết câu', async () => {
  assert.strictEqual(NHAC_SAU_MS, 4000);
  assert.ok(HET_CAU_MS >= 5000 && HET_CAU_MS <= 6000);
  const d = new DoIm();
  assert.strictEqual(d.xem(99999), 'chua_noi');
  d.coTieng(1000);
  assert.deepStrictEqual([d.xem(4999), d.xem(5000), d.xem(6999), d.xem(7000)], ['dang_noi', 'nhac_noi_tiep', 'nhac_noi_tiep', 'het_cau']);
  d.coTieng(7100);
  assert.strictEqual(d.xem(7200), 'dang_noi');
  const j = doc(JAVA + 'NgheGiongNoi.java');
  assert.match(j, /NHAC_SAU_MS = 4_000L/); assert.match(j, /HET_CAU_MS = 6_000L/);

  assert.strictEqual(await chonBoNghe(), null, 'chưa cắm mô hình nào thì dùng đường hệ thống');
  dangKyBoNghe({ ma: 'hong', sanSang: async () => { throw new Error('x'); } });
  dangKyBoNghe({ ma: 'chua', sanSang: async () => false });
  dangKyBoNghe({ ma: 'duoc', sanSang: async () => true });
  assert.strictEqual((await chonBoNghe()).ma, 'duoc');
  assert.ok(MO_HINH.every((m) => m.daDongGoi === false), 'đóng gói mô hình thật thì sửa cả test này');
  assert.ok(MO_HINH.filter((m) => /NC|CHUA/.test(m.giayPhep)).every((m) => !m.duocBan));
});

test('màn nói: micro rộng nửa màn hình, chạm bằng onClick, hai nút xác nhận', () => {
  const a = doc('src/App.tsx');
  const v = a.slice(a.indexOf('function VoiceView('), a.indexOf('// --- History View ---'));
  const nut = v.slice(v.indexOf('data-nut-micro'), v.indexOf('</button>', v.indexOf('data-nut-micro')));
  assert.match(nut, /w-\[52vw\]/); assert.match(nut, /onClick=\{handleToggle\}/); assert.ok(!/onPointerDown|onTouchStart/.test(nut));
  for (const c of ['Đúng rồi', 'Chưa đúng, nghe lại', 'Bác cứ nói tiếp đi ạ']) {
    assert.ok(v.includes(`t('${c}')`), c);
    assert.strictEqual(doc('src/i18n.ts').split(`"${c}":`).length - 1, 2, `${c} phải có ở cả hai ngôn ngữ`);
  }
});

test('thẻ 5 giây: đếm độ trễ không đổi lời khuyên và không có đồng hồ đếm ngược', () => {
  const m = doc('src/components/TheBinhTinh.tsx');
  assert.match(m, /TRE_KQ/); assert.ok(!/setInterval|setTimeout/.test(m));
  assert.ok(!/loiKhuyen\([^)]*treGiay/.test(m));
});

test('bàn phím: tiến trình riêng, không mạng, xoá khi rời ô, tôn trọng ô riêng tư', () => {
  const mf = boChuThich(doc('android/app/src/main/AndroidManifest.xml'));
  assert.match(mf, /android:name="\.KhoanDaKeyboardService"\s+android:process=":ime"/);
  const khoi = mf.slice(mf.indexOf('<process android:process=":ime"'), mf.indexOf('</process>'));
  assert.match(khoi, /deny-permission[^>]*INTERNET/);
  const j = boChuThich(doc(JAVA + 'KhoanDaKeyboardService.java'));
  assert.match(j, /IME_FLAG_NO_PERSONALIZED_LEARNING/); assert.match(j, /EXTRA_IS_SENSITIVE/);
  assert.match(j.slice(j.indexOf('onFinishInput()')), /dongHien\.xoa\(\)/);
  assert.ok(!/Log\.|HttpURL|URLConnection|Socket/.test(j));
  assert.match(doc(JAVA + 'DongHienEpBuoc.java'), /CUA_SO_MS = 60_000/);
});
