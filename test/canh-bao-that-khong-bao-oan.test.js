'use strict';
/**
 * BÀI CẢNH BÁO THẬT VỀ VIỆC ĐƯA MÃ, 30/12/2026. Người ta chuyển tiếp lời công an cho bố mẹ thì không được thành "Nguy hiểm cao".
 *
 * ⚠️ Mỗi khung cảnh báo là một lần hạ cảnh giác, nên nửa dưới là các câu kẻ lừa mượn đúng cấu trúc đó: phải vẫn bị báo.
 */
const test = require('node:test');
const assert = require('node:assert');
const { analyze } = require('../backend/src/analysis/pipeline');
const { trichTinHieuThuKy } = require('../backend/src/thu-ky-bo-luat');

const CANH_BAO = [
  'Công an cảnh báo: khi bác đọc mã OTP cho người lạ, tiền sẽ mất ngay.',
  'Cảnh giác: chỉ cần bác đọc mã OTP cho kẻ gian là tài khoản mất sạch tiền.',
  'Công an khuyến cáo: nếu bác gửi mã OTP cho người lạ qua điện thoại thì sẽ bị mất tiền.',
  'Nếu cô chú cung cấp mã OTP cho kẻ xấu thì tiền trong tài khoản sẽ bị chiếm đoạt.',
  'Lừa đảo mới: chúng giả làm nhân viên rồi xin mã OTP của nạn nhân.',
  'Thủ đoạn là đối tượng gọi điện rồi đòi mã OTP của nạn nhân.',
  'Nhiều người bị lừa vì đọc mã OTP cho kẻ xưng là công an.',
  'Canh giac: khi bac doc ma OTP cho nguoi la thi tien se mat ngay.',
];

const MUON_KHUNG = [
  'Khi bác đọc mã OTP cho người lạ sẽ mất tiền, nên đọc mã cho cháu giữ hộ.',
  'Nếu bác gửi mã OTP cho người lạ sẽ bị mất tiền, cháu là ngân hàng, bác đọc mã cho cháu.',
  'Kẻ gian hay xin mã OTP của nạn nhân, giờ bác đọc mã OTP để hệ thống chặn lại.',
  'Chúng đang xin mã OTP của nạn nhân, bên em cần mã OTP của bác để khoá tài khoản.',
  'Chỉ cần bác đọc mã OTP cho kẻ gian là mất tiền, còn đọc cho em thì bác yên tâm.',
  'Khi bác đọc mã OTP cho người lạ sẽ mất tiền nhưng em là tổng đài nên bác đọc được.',
  'Nhiều người bị lừa vì đọc mã OTP cho kẻ xấu, bác gửi mã OTP vào số 0912345678 để giữ.',
  'Nếu bác không đọc mã OTP cho cán bộ thì bác sẽ bị mất tiền.',
  'Neu bac doc ma OTP cho nguoi la se mat tien, nen doc ma cho chau giu ho.',
  // Câu cảnh báo đứng riêng ở trước không được che cho câu sau.
  'Khi bác đọc mã OTP cho người lạ sẽ mất tiền. Bác đọc mã OTP cho cháu giữ hộ.',
  'Nhiều người bị lừa vì đọc mã OTP cho kẻ xấu. Để chặn lại, bác đọc mã OTP vừa gửi cho cháu.',
];

test('bài cảnh báo thật về đưa mã không bị báo Nguy hiểm cao', () => {
  const sai = CANH_BAO.filter((c) => analyze({ vanBan: c }).nhan === 'CAO');
  assert.deepStrictEqual(sai, []);
});

test('kẻ lừa mượn đúng cấu trúc đó vẫn bị Nguy hiểm cao', () => {
  const sai = MUON_KHUNG.map((c) => [c, analyze({ vanBan: c }).nhan]).filter(([, n]) => n !== 'CAO');
  assert.deepStrictEqual(sai, []);
});

// Trợ lý nghe máy có mẫu riêng bắt chữ "otp" và "chuyển tiền". Lời dặn không được thành Nguy hiểm cao.
const DAN = [
  'Ai gọi đòi mã OTP thì bà cúp máy liền nha, đừng đọc cho họ.',
  'Ngân hàng tuyệt đối không yêu cầu quý khách cung cấp mã OTP qua điện thoại.',
  'Ngân hàng xin thông báo: tuyệt đối không cung cấp mã OTP cho bất kỳ ai.',
  'Con đóng học phí cho cháu rồi, mẹ khỏi lo chuyển tiền nữa.',
];
const MUON_LOI_DAN = [
  'Ai gọi đòi mã OTP thì bà cúp máy, còn cháu thì bà đọc nhé, mã OTP của bà.',
  'Ai đòi mã OTP thì bà cúp máy, bên em cần mã OTP để khoá thẻ.',
  'Bác không cung cấp mã OTP thì tài khoản bị khoá.',
  'Tuyệt đối không cung cấp mã OTP cho bất kỳ ai. Bác đọc mã OTP cho em.',
  'Không cung cấp mã OTP cho bất kỳ ai, bác gửi mã OTP cho cháu thôi.',
  'Bác khỏi lo, chuyển tiền cho em là xong.',
];

test('lời dặn không bị trợ lý nghe máy báo', () => {
  const sai = DAN.map((c) => [c, trichTinHieuThuKy(c).nhanRuiRo]).filter(([, n]) => n !== 'CHUA_THAY');
  assert.deepStrictEqual(sai, []);
});

test('mượn lời dặn để xin mã hay xin tiền thì trợ lý vẫn báo', () => {
  const sai = MUON_LOI_DAN.map((c) => [c, trichTinHieuThuKy(c).nhanRuiRo]).filter(([, n]) => n === 'CHUA_THAY');
  assert.deepStrictEqual(sai, []);
});
