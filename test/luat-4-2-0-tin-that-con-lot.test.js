'use strict';
/**
 * Luật 4.2.0 (30/12/2026): bốn kiểu lấy từ tin nhắn thật mà 4.1.0 còn im. Mỗi kiểu kèm tin lành gần giống phải vẫn im.
 */
const test = require('node:test');
const assert = require('node:assert');
const { analyze } = require('../backend/src/analysis/pipeline');

const PHAI_BAO = [
  'Thong bao: Hom nay la ngay cuoi cung thanh toan khoan vay. Vui long thanh toan qua ung dung. http://103.12.45.6:8080',
  '[Vi de dang] Thông báo: Hôm nay là hạn cuối cùng trả khoản nợ. Vui lòng thanh toán qua ứng dụng. https://bit.ly/4tVZggw',
  '[Vi de dang] Thong bao: Hom nay la ngay cuoi cung thanh toan khoan vay. Vui long thanh toan qua ung dung. https://bit.ly/4tVZggw',
  'Bên em nhận làm bằng đại học, cao đẳng, căn cước công dân, đăng ký xe, GPLX các hạng. Giao hàng toàn quốc 0912345678',
  'Anh chi oi: E nhan lam l/Xe. CMND. Can Cuoc. Bang Dai Hoc. THPT. Cao Dang. Nhan hang thu tien. E: 0912345678. Xin cam on!',
  'Nhà 51/9 đường 475. Anh xác minh lại em Dũng công an khu vực. Ko phải lừa đảo cung cấp thông tin em cái.',
  'Em Ye quy khach Fifa World Cup thoi gian dang ky nhan 888k sap het han, truy cap ngay Qh88-vip.biz',
];

const PHAI_IM = [
  'Ngân hàng nhắc: ngày cuối cùng thanh toán khoản vay là 25/12. Quý khách vui lòng thanh toán tại quầy hoặc trên ứng dụng.',
  'Hạn cuối đóng tiền điện là ngày 20, bố nhớ trả khoản nợ cho chú Ba nhé.',
  'Công an phường nhận làm căn cước công dân cho người dân vào sáng thứ bảy.',
  'Trường đại học thông báo nhận bằng tốt nghiệp tại phòng đào tạo, mang theo căn cước công dân.',
  'Anh ơi em không phải lừa đảo đâu, em là Dũng bạn cũ của anh đây.',
  'Công an khu vực đến nhà xác minh tạm trú, không phải lừa đảo đâu mẹ, con thấy chú Dũng rồi.',
  'Viettel tặng bạn 50k khi đăng ký gói mới, chương trình sắp hết hạn, xem tại viettel.vn',
];

test('bốn kiểu tin lừa thật không còn im', () => {
  const sai = PHAI_BAO.filter((c) => analyze({ vanBan: c }).nhan === 'CHUA_THAY');
  assert.deepStrictEqual(sai, []);
});

test('tin lành gần giống vẫn im', () => {
  const sai = PHAI_IM.map((c) => [c, analyze({ vanBan: c }).nhan]).filter(([, n]) => n !== 'CHUA_THAY');
  assert.deepStrictEqual(sai, []);
});

test('tin không dấu: "thời gian đăng ký nhận" không bị coi là chuyện kể, còn chuyện kể thật vẫn được nhận', () => {
  const { buildContext } = require('../backend/src/analysis/context-builder');
  const loai = (c) => buildContext(c).segments[0].speechAct;
  assert.notStrictEqual(loai('thoi gian dang ky nhan qua sap het, anh chi nhan ngay'), 'warning_education');
  assert.strictEqual(loai('hom truoc me da bi ke gian goi dien xung la cong an'), 'warning_education');
});
