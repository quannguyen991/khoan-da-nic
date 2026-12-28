'use strict';
/** PHA 2 · 28/12/2026 — QR chứa link lạ dưới lời mời tiền, QR cá nhân giữa lời xưng cơ quan, số tiền cài sẵn. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { analyze, toHopDong } = require('../backend/src/analysis/pipeline');
const { phanTichChiTietVietQR, tinhCrc16Ccitt } = require('../backend/src/analysis/vietqr-analyzer');

const o = (t, v) => `${t}${String(Buffer.byteLength(v)).padStart(2, '0')}${v}`;
function vietqr({ ten, tien, bin = '970436', stk = '0123456789', noiDung } = {}) {
  let s = o('00', '01') + o('01', tien ? '12' : '11') + o('38', o('00', 'A000000727') + o('01', o('00', bin) + o('01', stk)) + o('02', 'QRIBFTTA')) + o('53', '704');
  if (tien) s += o('54', String(tien));
  s += o('58', 'VN'); if (ten) s += o('59', ten); if (noiDung) s += o('62', o('08', noiDung));
  s += '6304'; return s + tinhCrc16Ccitt(Buffer.from(s, 'utf8'));
}
const ma = (kq) => kq.signals.filter((s) => s.state === 'present').map((s) => s.id);

test('QR mở trang web lạ dưới lời mời nhận tiền hoặc đóng tiền điện', () => {
  for (const vanBan of ['Quét mã để nhận tiền hoàn', 'Quét mã QR thanh toán tiền điện tháng này', 'Quét mã nhận quà 500k']) {
    const kq = analyze({ vanBan, qrChuoi: 'https://abc-xyz123.com/p/1' });
    assert.ok(ma(kq).includes('WEB_QR_TO_LOGIN_PAYMENT'), vanBan);
    assert.notEqual(kq.riskLabel, 'NO_SIGNS_FOUND', vanBan);
  }
});

test('QR mở trang chính thức, hoặc trang lạ mà không nói tới tiền, thì không gắn cờ', () => {
  for (const [vanBan, qrChuoi] of [['Quét mã thanh toán tiền điện', 'https://cskh.evnhcmc.vn/thanhtoan'], ['Quét mã xem thực đơn', 'https://quanngon.vn/menu'], ['Quét mã nhận tiền', vietqr({ ten: 'NGUYEN THI HOA' })]])
    assert.equal(analyze({ vanBan, qrChuoi }).riskLabel, 'NO_SIGNS_FOUND', vanBan);
});

test('QR của một cá nhân giữa lời xưng cơ quan', () => {
  for (const vanBan of ['Điện lực thông báo: quét mã thanh toán tiền điện kẻo bị cắt', 'Công an phường yêu cầu bác quét mã nộp phạt', 'Chi cục thuế mời quét mã đóng thuế']) {
    const kq = analyze({ vanBan, qrChuoi: vietqr({ ten: 'NGUYEN VAN HUNG' }) });
    assert.ok(ma(kq).includes('FIN_ORG_CLAIM_PERSONAL_ACCOUNT'), vanBan);
    assert.notEqual(kq.riskLabel, 'NO_SIGNS_FOUND', vanBan);
  }
});

test('QR của công ty điện lực, và QR cá nhân không kèm lời xưng cơ quan, không bị gắn cờ này', () => {
  for (const [vanBan, ten] of [['Điện lực thông báo: quét mã thanh toán tiền điện', 'CTY DIEN LUC HA NOI'], ['Cháu gửi bác mã, bác chuyển tiền điện tháng này cho cháu nhé', 'NGUYEN VAN HUNG'], ['Công an phường khuyên bà con cẩn thận', 'NGUYEN VAN HUNG']])
    assert.ok(!analyze({ vanBan, qrChuoi: vietqr({ ten }) }).signals.some((s) => s.id === 'FIN_ORG_CLAIM_PERSONAL_ACCOUNT' && s.evidence[0].quote === 'NGUYEN VAN HUNG'), vanBan);
});

test('§4.3 — mã không ghi tên người nhận giữa lời xưng cơ quan thì KHAI là chưa đối được tên', () => {
  const kq = toHopDong(analyze({ vanBan: 'Điện lực mời bác quét mã nộp tiền điện', qrChuoi: vietqr() }));
  assert.ok(kq.chuaKiem.includes('qr_khong_ghi_ten_nguoi_nhan'));
  const thuong = toHopDong(analyze({ vanBan: 'Cháu gửi bác mã', qrChuoi: vietqr() }));
  assert.ok(!thuong.chuaKiem.includes('qr_khong_ghi_ten_nguoi_nhan'));
});

test('màn quét QR nhắc số tiền lớn bằng câu trong danh mục, cả hai thứ tiếng', () => {
  const doc = (p) => require('node:fs').readFileSync(require('node:path').join(__dirname, '..', p), 'utf8');
  for (const m of ['TIEN_5', 'TIEN_400']) assert.match(doc('src/catalog-tien-ich.ts'), new RegExp(`${m}: c\\('[^']*\\{x\\}[^']*', '[^']*\\{x\\}`), m);
  assert.match(doc('src/components/QuetQR.tsx'), />= 400_000_000 \? 'TIEN_400'[\s\S]{0,60}>= 5_000_000 \? 'TIEN_5'/);
});

test('số tiền lớn cài sẵn: có mã nhắc, không tự đổi mức', () => {
  const m = (tien) => phanTichChiTietVietQR(vietqr({ ten: 'NGUYEN THI HOA', tien })).canhBaoMa;
  assert.ok(!m(4_999_999).some((x) => x.startsWith('SO_TIEN')));
  assert.ok(m(5_000_000).includes('SO_TIEN_TU_5_TRIEU'));
  assert.ok(m(400_000_000).includes('SO_TIEN_TU_400_TRIEU') && !m(400_000_000).includes('SO_TIEN_TU_5_TRIEU'));
  const muc = (tien) => analyze({ vanBan: '', qrChuoi: vietqr({ ten: 'NGUYEN THI HOA', tien }) }).riskLabel;
  assert.equal(muc(400_000_000), muc(100_000));
});
