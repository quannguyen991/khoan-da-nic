'use strict';
/**
 * LUẬT 1.7.0 — MẪU THEO CẤU TRÚC CÂU (23/12/2026).
 *
 * Mỗi thủ đoạn đi kèm một câu LÀNH dùng gần đúng từ vựng đó: mẫu nào chỉ bắt theo
 * từ khoá thì vế lành sẽ đỏ. Chỉ dùng luật cứng, không gọi AI.
 */
const test = require('node:test');
const assert = require('node:assert');

const { buildContext } = require('../backend/src/analysis/context-builder');
const { directPrecheck } = require('../backend/src/analysis/direct-precheck');
const { decide } = require('../backend/src/analysis/decision-engine');
const vi = require('../backend/src/analysis/locale-packs/vi-VN');
const en = require('../backend/src/analysis/locale-packs/en-US');

const tinHieu = (s) => directPrecheck(buildContext(s)).map((x) => x.id);
const co = (s, id) => assert.ok(tinHieu(s).includes(id), `thiếu ${id}: "${s}" → ${tinHieu(s)}`);
const khong = (s, id) => assert.ok(!tinHieu(s).includes(id), `bật nhầm ${id}: "${s}"`);

test('cặp lừa / lành: cùng từ vựng, khác quan hệ giữa các vế', () => {
  const CAP = [
    ['FIN_SAFE_ACCOUNT',
      'Bác chuyển 3.300.000 đồng sang tài khoản này để xác minh, hệ thống sẽ chuyển trả sau 10 phút.',
      'Bác chuyển nhầm thì ngân hàng sẽ kiểm tra giúp bác.'],
    ['FIN_RECOVERY_FEE',
      'Muốn rút được tiền thì anh phải nộp thêm 10 triệu.',
      'Anh ra cây rút tiền rồi nộp học phí cho con nhé.'],
    ['OFF_ADVANCE_FEE',
      'Phòng đẹp lắm, em cọc trước 2 triệu giữ chỗ chứ chưa cần qua xem đâu.',
      'Mời em qua xem phòng, ưng thì mình làm hợp đồng.'],
    ['CRED_CARD_SECRET',
      'Bác đọc giúp cháu dãy số trên mặt thẻ với ba số đằng sau.',
      'Bác đừng đọc cho ai dãy số trên mặt thẻ.'],
    ['MAN_EXTORTION_MEDIA_THREAT',
      'Chuyển 20 triệu, không tao gửi clip cho cả nhà mày xem.',
      'Tối tao gửi clip sinh nhật cho cả nhà mày xem nhé.'],
    ['FIN_MISTAKEN_TRANSFER_REDIRECT',
      'Em chuyển nhầm cho chị 5 triệu, chị trả lại vào số tài khoản khác giúp em.',
      'Em chuyển nhầm cho chị 5 triệu, chị ra ngân hàng làm thủ tục trả lại giúp em.'],
  ];
  for (const [id, lua, lanh] of CAP) { co(lua, id); khong(lanh, id); }
});

test('mẫu cũ không còn khớp vào GIỮA một từ khác', () => {
  khong('Vinaphone tang 50000 dong vao tai khoan khuyen mai', 'FIN_TRANSFER_REQUEST');
  khong('Kho phim moi tai Vinaphim, soan tin de nhan ngay', 'OFF_ADVANCE_FEE');
  khong('Mẹ ơi app của con đang bảo trì, mai con chuyển tiền chợ cho mẹ', 'ID_FAMILY_IMPERSONATION');
  khong('Người nhận tiền mặt đến điểm chi trả như cũ', 'FIN_CASH_COURIER');
  khong('Your security deposit will be returned when the lease ends', 'OFF_ADVANCE_FEE');
  // …mà câu đòi thật vẫn bắt.
  co('Nạp tiền vào ví để mở đơn', 'FIN_TRANSFER_REQUEST');
  co('Wire the $600 security deposit directly to my personal account', 'OFF_ADVANCE_FEE');
  co('Nhân viên sẽ tới nhà nhận tiền mặt', 'FIN_CASH_COURIER');
});

test('số tiền viết đủ dấu chấm không cắt đứt mẫu', () => {
  co('Chuyển thử 2.000.000 đồng vào tài khoản này, tiền sẽ được hoàn sau khi đối soát.', 'FIN_SAFE_ACCOUNT');
});

test('regex dùng lại giữa các lượt cho cùng một kết quả (không dính lastIndex cũ)', () => {
  const a = 'Bác đọc mã OTP vừa nhận cho cháu ngay.';
  const b = 'Chiều nay cả nhà mình ăn cơm lúc 6 giờ nhé.';
  const dau = JSON.stringify(directPrecheck(buildContext(a)));
  for (let i = 0; i < 5; i += 1) {
    assert.deepEqual(tinHieu(b), []);
    assert.equal(JSON.stringify(directPrecheck(buildContext(a))), dau);
  }
});

test('hai gói ngôn ngữ vẫn có cùng bộ mã tín hiệu', () => {
  assert.deepEqual(Object.keys(vi.directPatterns).sort(), Object.keys(en.directPatterns).sort());
});

test('bài dặn cảnh giác dùng đúng từ vựng mới không bị nâng mức', () => {
  for (const s of [
    'Cảnh báo: kẻ gian dọa vận hạn rồi bảo nộp tiền giải hạn. Bà con không chuyển tiền cho người lạ.',
    'Công an không bao giờ yêu cầu chuyển tiền vào tài khoản kiểm tra.',
  ]) {
    const kq = decide(directPrecheck(buildContext(s)));
    assert.equal(kq.riskLabel, 'NO_SIGNS_FOUND', `${s} → ${kq.score}`);
  }
});
