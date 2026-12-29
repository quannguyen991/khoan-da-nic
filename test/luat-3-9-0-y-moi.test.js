'use strict';
/**
 * BỘ LUẬT 3.9.0 — 13 nhóm ý thêm vào bảng (29/12/2026). Canh: mỗi kiểu lừa mới được bắt ở câu KHÔNG có trong bộ mẫu, tin lành
 * dùng đúng những chữ đó vẫn im, chữ mất dấu trùng nhau không gây báo nhầm, và bộ đo kèm AI không gửi tin thật ra ngoài.
 */
const test = require('node:test');
const assert = require('node:assert');
const { analyze } = require('../backend/src/analysis/pipeline');
const { boDau } = require('../backend/src/analysis/context-builder');
const { duocGui } = require('../eval/do-kem-ai');
const muc = (vanBan) => ({ CHUA_THAY: 0, NGHI_NGO: 1, CAO: 2 })[analyze({ vanBan }).nhan];

const LUA = [
  'Hồ sơ vay của mình được duyệt rồi, mình đóng phí bảo đảm một triệu, nhận xong em trả lại cùng khoản vay.',
  'Anh đi đường tiểu ngạch cho nhanh, đặt trước hai chục triệu em lo.',
  'Con mày đang trong tay tao, chuẩn bị ba trăm triệu.',
  'Chị vào sớm thì ăn chắc, giới thiệu thêm người là có hoa hồng.',
  'Bé được chọn vào vòng casting, mẹ đóng phí hồ sơ ảnh cho bé.',
  'Em chuyển nhầm cho anh hai triệu, anh bấm vào link này trả lại giúp em.',
  'Muốn xoá lỗi thì chuyển cho em tiền cà phê, khỏi lập biên bản.',
];
test('kiểu lừa mới: câu chưa từng có trong bộ mẫu vẫn được bắt, có dấu và không dấu', () => {
  for (const t of LUA) { assert.ok(muc(t) > 0, t); assert.ok(muc(boDau(t)) > 0, `bỏ dấu: ${t}`); }
});

const LANH = [
  'Ba đưa tiền mặt cho thằng Tí đóng tiền học thêm giùm con nha.',
  'Bảo hiểm xã hội: quá trình đóng của bạn đã cập nhật đến tháng 11.',
  'Thuế đất phi nông nghiệp năm nay nhà mình hết 143 nghìn, có biên lai.',
  'Mẹ thuê bao tháng này còn 50.000đ trong tài khoản nha.',
  'Con nộp hồ sơ du học ở trường rồi, tuần sau phỏng vấn.',
  'Bữa em bán được bầy vịt em đem 3 triệu rưỡi qua trả anh Tư.',
];
test('tin lành dùng đúng những chữ đó vẫn im, có dấu và không dấu', () => {
  for (const t of LANH) { assert.equal(muc(t), 0, t); assert.equal(muc(boDau(t)), 0, `bỏ dấu: ${t}`); }
});

test('"ủng hộ vào số tài khoản" kèm lời ngăn hỏi lại vẫn là lời đòi tiền khi gõ không dấu', () => {
  assert.ok(muc('Chau be bi bong nang, xin bac ung ho vao stk 0900000506 cua hang xom, bac khoi goi benh vien mat cong.') > 0);
});

test('đo kèm AI: chỉ tin tự soạn được gửi đi', () => {
  assert.equal(duocGui({ nguon: 'synthetic' }), true);
  for (const r of [{ nguon: 'that' }, { nguon: 'sms-that' }, {}, null, { nguon: ['synthetic'] }]) assert.equal(duocGui(r), false);
});
