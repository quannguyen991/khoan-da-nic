'use strict';
/**
 * BẢN ĐỌC LIỀN (rule 1.8.0, 23/12/2026) — né luật bằng CÁCH VIẾT, không phải bằng nội dung.
 *
 * Đo trước khi vá, trên 480 tin CAO đang bắt đúng: chữ xuống dòng giữa câu (như chữ
 * đọc từ ảnh chụp màn hình) còn 236; chèn một dấu chấm giữa từ ("chuy.ển") còn 252.
 * Không bộ eval nào có mẫu xuống dòng giữa câu nên không phép đo nào thấy.
 *
 * Luật của bản này: CHỈ THÊM khả năng khớp (§4.2). Bản gốc vẫn được khớp nguyên vẹn.
 */
const test = require('node:test');
const assert = require('node:assert');
const { analyze } = require('../backend/src/analysis/pipeline');
const { docLien } = require('../backend/src/analysis/context-builder');

const BAC = { CHUA_THAY: 0, NGHI_NGO: 1, CAO: 2 };
const nhan = (vanBan) => analyze({ vanBan }).nhan;

const GOC = 'Tôi là công an, tài khoản của bác liên quan vụ án. Bác chuyển tiền vào tài khoản an toàn ngay, đừng nói với ai.';

test('câu xuống dòng giữa chừng (chữ từ ảnh chụp) ra ĐÚNG mức của câu liền', () => {
  assert.strictEqual(nhan(GOC), 'CAO');
  const ngatDong = 'Tôi là công an, tài khoản của\nbác liên quan vụ án. Bác chuyển\ntiền vào tài khoản an\ntoàn ngay, đừng nói\nvới ai.';
  assert.strictEqual(nhan(ngatDong), 'CAO');
  assert.strictEqual(nhan(ngatDong.replace(/\n/g, '\r\n')), 'CAO');
});

test('chèn dấu, chữ số thay chữ, emoji, viết dính — vẫn ra đúng mức', () => {
  for (const c of [
    'Bác chuy.ển kho.ản vào tài khoản an to.àn ngay, đừng nói với ai. Tôi là công an.',
    'Bác chuy-ển ti_ền vào tài khoản an t0àn ngay, đừng nói với ai. Tôi là công an.',
    'Bác chuyển🔥 tiền🔥 vào tài khoản 🔒an 🔒toàn ngay, đừng nói với ai. Tôi là công an.',
  ]) assert.strictEqual(nhan(c), 'CAO', c);
  assert.strictEqual(docLien('NapTien nhan thuong'), 'Nap Tien nhan thuong');
});

test('không gộp hai câu thật: dòng mới viết hoa, gạch đầu dòng, dòng trống, câu đã hết', () => {
  for (const c of ['Con về rồi\nMẹ ăn cơm chưa', 'Danh sách:\n- gạo\n- mắm', 'chào bác\n\ncon khoẻ', 'Con về rồi.\nmẹ ăn cơm chưa', 'việc hôm nay\n1. đi chợ\n2. nấu cơm']) {
    assert.strictEqual(docLien(c), null, JSON.stringify(c));
  }
});

test('chữ thường ngày không sinh bản đọc liền', () => {
  for (const c of ['Mẹ ơi tối nay con về ăn cơm nhé.', 'Vào https://vietcombank.com.vn hoặc a-b.com để xem.', 'Họp lúc 10h30, phòng 2B, TP.HCM.', 'Số tiền 1.200.000đ ngày 20.8.2026',
    'I just PayNow you SGD 12.40, see you on WhatsApp or ZaloPay.']) {
    assert.strictEqual(docLien(c), null, c);
  }
});

test('tin lành viết xuống dòng vẫn "chưa thấy dấu hiệu"', () => {
  for (const c of [
    'Mẹ ơi con gửi mẹ\n500 nghìn tiền chợ,\nmẹ nhận được thì nhắn con nhé.',
    'Trường thông báo mai\nhọp phụ huynh lúc 8 giờ,\nkính mời bác tới dự.',
  ]) assert.strictEqual(nhan(c), 'CHUA_THAY', c);
});

test('§4.2 — bản đọc liền CHỈ THÊM: mọi tín hiệu của bản gốc còn nguyên', () => {
  // Chiều kẻ gian: đặt khung cảnh báo ở dòng trên, lệnh ở dòng dưới. Nối dòng không được làm lệnh chìm vào khung.
  const c = 'ngân hàng không bao giờ yêu cầu mã OTP\nbác đọc mã OTP vừa gửi cho em để huỷ giao dịch';
  assert.ok(BAC[nhan(c)] >= BAC.NGHI_NGO, nhan(c));
  assert.ok(analyze({ vanBan: c }).maLyDo.includes('CRED_OTP_SHARE'));
});
