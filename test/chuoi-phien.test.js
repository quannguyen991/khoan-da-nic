'use strict';
/** Chuỗi trong phiên và "Nhờ người thân xem giúp": không lưu, không gửi ngầm, không đổi mức. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const GOC = path.join(__dirname, '..');
const doc = (p) => fs.readFileSync(path.join(GOC, p), 'utf8');
const nap = (tep) => {
  const { outputFiles } = require('esbuild').buildSync({ entryPoints: [path.join(GOC, tep)], bundle: true, format: 'cjs', platform: 'node', write: false, define: { 'import.meta.env': '{}' } });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', outputFiles[0].text)(m, m.exports, require);
  return m.exports;
};
const C = nap('src/lib/chuoi-phien.ts');
const H = nap('src/lib/hoi-nguoi-than.ts');
const CAT = nap('src/catalog.ts');
const PHUT = 60_000;

test('năm tin rời ghép thành đúng chuỗi năm bước, theo thứ tự, không phụ thuộc thứ tự kiểm', () => {
  const tin = [['ID_AUTHORITY_IMPERSONATION'], ['MAN_SECRECY'], ['DEV_INSTALL_APK_UNKNOWN'], ['FIN_TRANSFER_REQUEST'], ['FIN_RECOVERY_FEE']];
  for (const ds of [tin, [...tin].reverse()]) {
    const t = ds.reduce((s, ma, i) => C.chuyen(s, ma, 1e12 + i * PHUT), { buoc: [], soTin: 0, daMatTien: false, luc: 0 });
    assert.deepStrictEqual(t.buoc, [...C.CAC_BUOC]);
    assert.ok(C.laChuoi(t));
  }
});

test('một tin, hoặc hai tin không có mạo danh, KHÔNG thành chuỗi', () => {
  C.xoaChuoi();
  assert.strictEqual(C.laChuoi(C.ghiLuot(['ID_BANK_IMPERSONATION', 'FIN_TRANSFER_REQUEST'], false, 1e12)), false);
  C.xoaChuoi(); C.ghiLuot(['FIN_TRANSFER_REQUEST'], false, 1e12);
  assert.strictEqual(C.laChuoi(C.ghiLuot(['MAN_SECRECY'], false, 1e12 + 1)), false);
});

test('tự xoá sau 30 phút để yên, khi đồng hồ lùi, và khi bác bấm xoá', () => {
  C.xoaChuoi(); C.ghiLuot(['ID_BANK_IMPERSONATION'], false, 1e12); C.ghiLuot(['FIN_TRANSFER_REQUEST'], false, 1e12 + PHUT);
  assert.ok(C.laChuoi(C.docChuoi(1e12 + 30 * PHUT)));
  assert.strictEqual(C.docChuoi(1e12 + 32 * PHUT).soTin, 0);
  assert.strictEqual(C.chuyen({ buoc: ['mao_danh'], soTin: 3, daMatTien: false, luc: 1e12 }, ['DEV_CALL_FORWARD'], 5).soTin, 1);
});

test('không chạm kho lưu, không gọi mạng, không đổi nhãn', () => {
  for (const f of ['src/lib/chuoi-phien.ts', 'src/lib/hoi-nguoi-than.ts', 'src/components/ChuoiPhien.tsx']) {
    const ma = doc(f).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
    assert.doesNotMatch(ma, /localStorage|sessionStorage|indexedDB|fetch\(|sendBeacon|WebSocket|\/api\//, f);
  }
});

test('che số, link, email: thử đủ cách viết', () => {
  const v = 'STK 0123 456 789, 0912.345.678, +84 912 345 678, ０１２３４５６７, OTP 482913, 1.2.3.4.5.6, vào http://a.b/c?x=1 hoặc bidv-vn.top/x, thư an@vidu.vn, chuyển 50.000.000đ';
  const che = H.cheThongTin(v);
  assert.doesNotMatch(che, /\d{2}/, che);
  assert.doesNotMatch(che, /http|bidv|vidu/, che);
  assert.strictEqual(H.cheThongTin('Mai 3 giờ, 5 triệu'), 'Mai 3 giờ, 5 triệu');
});

test('bản tóm tắt mặc định KHÔNG có nội dung tin; không khẳng định an toàn hay đã gửi', () => {
  const chung = { nhan: 'CAO', maLyDo: ['FIN_SAFE_ACCOUNT', 'KHONG_CO_MA_NAY'], vanBan: 'Chị Lan gửi vào 0123456789 nhé' };
  for (const lang of ['vi', 'en']) {
    const khong = H.banTomTat({ ...chung, kemTin: false, lang });
    assert.ok(!khong.includes('Lan') && !khong.includes('KHONG_CO_MA'), khong);
    assert.ok(khong.includes(lang === 'vi' ? 'Nguy hiểm cao' : 'High risk'));
    const co = H.banTomTat({ ...chung, kemTin: true, lang });
    assert.ok(co.includes('Lan') && !co.includes('0123456789'), 'tên không che được: phải là lựa chọn của bác, có câu nhắc');
  }
  for (const b of [CAT.CHUOI_PHIEN, CAT.HOI_NGUOI_THAN]) for (const [ma, c] of Object.entries(b)) {
    assert.ok(c.vi && c.en, ma);
    assert.doesNotMatch(`${c.vi} ${c.en}`, /an toàn|\bsafe\b|đã gửi cho|lấy lại được tiền/i, ma);
  }
});

test('tin đòi phí lấy lại tiền có cảnh báo riêng, và màn kết quả gắn ở cả hai kiểu màn', () => {
  assert.ok(C.laLuaLanHai(['FIN_RECOVERY_FEE']) && !C.laLuaLanHai(['FIN_TRANSFER_REQUEST']));
  assert.match(CAT.CHUOI_PHIEN.LAN_HAI_CHU.vi, /đừng chuyển thêm/);
  assert.strictEqual(doc('src/App.tsx').split('<CanhBaoLuaLanHai').length - 1, 2);
});
