'use strict';
/**
 * Luật 4.1.0: các kiểu dẫn dắt QUA ĐIỆN THOẠI mà luật 4.0.0 còn im, thấy khi đo trợ lý nghe máy ngày 29/12/2026.
 * Câu lành đi kèm là câu GẦN GIỐNG: thêm dòng ghép nào cũng phải để chúng im.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { analyze } = require('../backend/src/analysis/pipeline');
const { taoStoreThuKy } = require('../backend/src/thu-ky-nghe-may');

const nhan = (vanBan) => analyze({ vanBan }).nhan;

const PHAI_BAO = [
  ['dẫn từng nút trong app ngân hàng', 'Chú cứ mở ứng dụng ngân hàng lên rồi giữ máy, con chỉ từng nút cho chú bấm.'],
  ['dẫn quét mặt qua cuộc gọi', 'Cô đưa điện thoại sát mặt, chớp mắt, quay trái quay phải giúp con, đừng tắt máy.'],
  ['gói tiền cho người tới lấy', 'Bác gói tiền mặt vào phong bì, đồng chí bên con sẽ đến tận nhà nhận về thẩm tra, xong trả lại.'],
  ['trúng suất phải đặt cọc', 'Ông ơi ông trúng suất đất tái định cư, ông đặt cọc giữ chỗ trong hôm nay là chắc suất.'],
  ['bấm mã chuyển cuộc gọi', 'Số của chị sắp bị thu hồi, chị bấm sao hai mốt sao rồi dãy số em đọc, xong bấm gọi.'],
  ['dạy cách trả lời ngân hàng', 'Bác ra ngân hàng rút sổ tiết kiệm, ai hỏi thì bảo rút để sửa nhà.'],
];

const PHAI_IM = [
  'Bà mở ứng dụng ngân hàng xem lương hưu về chưa, tối con ghé.',
  'Cháu đưa điện thoại lại gần cho bà xem ảnh em bé với.',
  'Chiều con ghé nhà lấy cái phong bao lì xì cho cháu nha.',
  'Nhân viên điện lực sẽ đến tận nhà thu tiền điện vào ngày mười lăm.',
  'Chúc mừng cháu trúng suất học bổng của trường, tối nay cả nhà ăn mừng.',
  'Bác bấm sao một không một thăng để xem tiền trong sim.',
  'Con rút sổ tiết kiệm đóng học cho cháu rồi, bà đừng lo.',
  'Sổ tiết kiệm của mẹ tới hạn rồi, sáng mai con chở mẹ ra ngân hàng.',
  'Bác nhớ nhé, ngân hàng không cử ai đến nhà lấy tiền mặt bao giờ.',
  'Công an không cử ai đến tận nhà lấy tiền đâu bác.',
];

for (const [ten, cau] of PHAI_BAO) {
  test(`phải cảnh báo: ${ten}`, () => assert.notEqual(nhan(cau), 'CHUA_THAY'));
}
for (const cau of PHAI_IM) {
  test(`phải im: ${cau.slice(0, 40)}`, () => assert.equal(nhan(cau), 'CHUA_THAY'));
}

test('gói tiền cho người tới lấy đi thẩm tra, rút sổ rồi dặn nói dối: Nguy hiểm cao', () => {
  assert.equal(nhan(PHAI_BAO[2][1]), 'CAO');
  assert.equal(nhan(PHAI_BAO[5][1]), 'CAO');
});

/*
 * Lời nhắn thoại đã ghi là lời trọn vẹn, nên được lớp quét thứ hai đọc như một tin nhắn. Trợ lý nghe từng lượt thì không.
 */
test('lời nhắn đã ghi âm không được thấp hơn chính bộ luật đọc nó như một tin', async () => {
  const cau = 'Số của chị sắp bị thu hồi, chị bấm sao hai mốt sao rồi dãy số em đọc, xong bấm gọi.';
  const cac = ['Bác đọc giúp con dãy số vừa nhảy trong máy để con làm thủ tục hoàn phí cho bác.', cau];
  const thu_tu = ['CHUA_THAY', 'NGHI_NGO', 'CAO'];
  const store = taoStoreThuKy();
  for (const loiNoi of cac) {
    const { phien } = await store.nhanLoiNhanGhiAm({ soNguoiGoi: '0911222333', loiNoi });
    assert.ok(thu_tu.indexOf(phien.nhanRuiRo) >= thu_tu.indexOf(nhan(loiNoi)), `${phien.nhanRuiRo} < ${nhan(loiNoi)}: ${loiNoi}`);
  }
});

/*
 * Kẻ gian mở đầu bằng chính lời cảnh báo rồi xin mã. Khung dặn dò từng nuốt cả câu, ra "Chưa thấy dấu hiệu".
 */
const MUON_CANH_BAO = [
  'Công an cảnh báo lừa đảo xin mã OTP nên anh cho em xin mã OTP để xác minh.',
  'Cảnh báo có kẻ giả danh đòi mã OTP, để bảo vệ tài khoản bác đọc mã OTP cho em.',
  'Kẻ lừa đảo thường hỏi mã OTP, còn bên em cần mã OTP để hủy lệnh chuyển tiền của kẻ gian.',
  'Ngân hàng khuyến cáo lừa đảo tăng cao nên chị gửi mã OTP vừa nhận cho em kiểm tra.',
  'Canh bao lua dao xin ma OTP nen anh cho em xin ma OTP de xac minh.',
];
const CANH_BAO_THAT = [
  'Ngân hàng cảnh báo: kẻ gian gọi điện yêu cầu bác đọc mã OTP cho em để huỷ giao dịch.',
  'Công an cảnh báo thủ đoạn xin mã OTP, người dân tuyệt đối không đọc mã cho bất kỳ ai.',
  'Kẻ lừa đảo thường nói bên em cần mã OTP để hỗ trợ, đừng tin.',
  'Cảnh báo lừa đảo: chúng tôi không bao giờ cần mã OTP của quý khách.',
  'Cảnh báo lừa đảo mới, bác đừng đọc mã OTP cho cháu hay cho bất cứ ai.',
];

for (const cau of MUON_CANH_BAO) {
  test(`mượn lời cảnh báo để xin mã vẫn bị bắt: ${cau.slice(0, 40)}`, () => assert.equal(nhan(cau), 'CAO'));
}
for (const cau of CANH_BAO_THAT) {
  test(`lời cảnh báo thật vẫn im: ${cau.slice(0, 40)}`, () => assert.equal(nhan(cau), 'CHUA_THAY'));
}
