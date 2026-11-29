'use strict';
/**
 * SÀN "MÃ QR DẪN TỚI TÊN MIỀN GIẢ THƯƠNG HIỆU" — thêm 29/11/2026.
 *
 * Đo trên khoanda.com 29/11/2026, gửi đúng như app gửi (vanBan = link, qrChuoi = link):
 *   http://vcb-hoantien.xyz/nhan-tien  →  NGHI_NGO  (WEB_BRAND_DOMAIN_MISMATCH + WEB_QR_TO_LOGIN_PAYMENT)
 * Cùng tên miền đó mà đi kèm một câu giục ("xác minh ngay") thì ra CAO. Nhưng mã QR
 * KHÔNG có câu nào cả: bản thân việc đưa mã cho bác quét đã là lời giục. Một mã QR
 * mở ra trang giả ngân hàng là chính cú lừa, không phải "dấu hiệu nghi ngờ".
 */

const test = require('node:test');
const assert = require('node:assert');

process.env.KHOAN_DA_KHONG_GOI_AI = '1';
const { analyze } = require('../backend/src/analysis/pipeline');

const quetQr = (chuoi) => analyze({ vanBan: chuoi, qrChuoi: chuoi });

test('QR dẫn tới tên miền giả ngân hàng ⇒ CAO', () => {
  for (const link of [
    'http://vcb-hoantien.xyz/nhan-tien?id=123',
    'https://vietconbank-login.top/xacminh',
    'https://momo-nhanthuong.top/nhan',
    'https://hdbank-baomat.site/login',
  ]) {
    const r = quetQr(link);
    assert.ok(r.maLyDo.includes('WEB_BRAND_DOMAIN_MISMATCH'), `${link} -> [${r.maLyDo}]`);
    assert.strictEqual(r.nhan, 'CAO', `${link} -> ${r.nhan} [${r.maLyDo}]`);
  }
});

test('QR dẫn tới trang thật hoặc trang lạ không mạo thương hiệu ⇒ KHÔNG lên CAO', () => {
  for (const link of [
    'https://vietcombank.com.vn/',
    'https://vnexpress.net/suc-khoe',
    'https://quan-pho-ba-ha.top/menu',
  ]) {
    const r = quetQr(link);
    assert.notStrictEqual(r.nhan, 'CAO', `${link} -> ${r.nhan} [${r.maLyDo}]`);
  }
});

test('cùng link giả nhưng DÁN VÀO TIN (không phải quét QR) ⇒ giữ nguyên NGHI_NGO', () => {
  const r = analyze({ vanBan: 'http://vcb-hoantien.xyz/nhan-tien?id=123' });
  assert.strictEqual(r.nhan, 'NGHI_NGO', `[${r.maLyDo}]`);
});

test('sàn chỉ NÂNG: VietQR chuyển khoản hợp lệ vẫn là CHUA_THAY', () => {
  const qr = '00020101021238570010A000000727012700069704360113001100123456702'
    + '08QRIBFTTA53037045405500005802VN62160812tien an trua6304';
  const { tinhCrc16Ccitt } = require('../backend/src/analysis/vietqr-analyzer');
  const day = qr + tinhCrc16Ccitt(Buffer.from(qr, 'utf8'));
  const r = analyze({ vanBan: `${day}\n[QR] Chuyển tới Vietcombank`, qrChuoi: day });
  assert.strictEqual(r.nhan, 'CHUA_THAY', `[${r.maLyDo}]`);
});
