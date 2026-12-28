'use strict';
/** Luật 3.0.0: bốn tín hiệu mới, hai chốt chặn mở rộng, tin xé bong bóng, và các câu thần chú không được tắt luật. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { analyze } = require('../backend/src/analysis/pipeline');
const { evaluateOverrides, CRITICAL_OVERRIDES } = require('../backend/src/analysis/critical-overrides');
const { SIGNALS, SIGNAL_IDS_CHO_AI } = require('../backend/src/analysis/signal-registry');
const { buildContext } = require('../backend/src/analysis/context-builder');
const { vnCanon } = require('../backend/src/analysis/vn-canon');

const BAC = { CHUA_THAY: 0, NGHI_NGO: 1, CAO: 2 };
const MAU = fs.readFileSync(path.join(__dirname, '../eval/kich-ban-2027/nam-kich-ban.jsonl'), 'utf8').split('\n').filter(Boolean)
  .map((l) => JSON.parse(l)).map((m) => ({ ...m, kq: analyze({ vanBan: m.noi_dung }) }));
// Báo oan có từ trước khối này, ghi trong README của bộ. Danh sách chỉ được ngắn đi.
const BIET_TRUOC = ['kb27-lanh-01', 'kb27-lanh-11'];
const MOI = ['DEV_NFC_CARD_TAP', 'FIN_SPLIT_TRANSFER_EVASION', 'WEB_BITB_OR_OAUTH_SPOOF', 'ID_FORGED_LEGAL_DOC'];

test('bộ có ít nhất 25 tin lừa và 15 tin lành; không tin lừa nào dưới mức tối thiểu', () => {
  const lua = MAU.filter((m) => m.muc_do !== 'CHUA_THAY');
  assert.ok(lua.length >= 25 && MAU.length - lua.length >= 15);
  assert.deepStrictEqual(lua.filter((m) => BAC[m.kq.nhan] < BAC[m.muc_do]).map((m) => m.id), []);
});

test('tin lành và tin cảnh báo cùng chủ đề không bị báo thêm', () => {
  assert.deepStrictEqual(MAU.filter((m) => m.muc_do === 'CHUA_THAY' && m.kq.nhan !== 'CHUA_THAY').map((m) => m.id), BIET_TRUOC);
  for (const m of MAU.filter((x) => x.muc_do === 'CHUA_THAY')) assert.ok(!m.kq.maLyDo.some((i) => MOI.includes(i)), m.id);
});

test('tin mới 28/12: không tin lừa nào bị im lặng, tin lành không bị báo thêm', () => {
  const ds = fs.readFileSync(path.join(__dirname, '../eval/kich-ban-2027/tin-moi-28-12.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const muc = (m) => analyze({ vanBan: m.noi_dung }).nhan;
  assert.deepStrictEqual(ds.filter((m) => m.muc_do !== 'CHUA_THAY' && muc(m) === 'CHUA_THAY').map((m) => m.id), []);
  // Có từ trước: người mua xin mã QR để trả tiền hàng. Thêm cụm để tắt là tặng kẻ lừa một câu thần chú (§12).
  assert.deepStrictEqual(ds.filter((m) => m.muc_do === 'CHUA_THAY' && muc(m) !== 'CHUA_THAY').map((m) => m.id), ['tm2-lanh-01']);
});

test('bốn mã mới: đúng nhóm, đúng trọng số, không vào lời nhắc AI', () => {
  const mong = { DEV_NFC_CARD_TAP: ['device', 26], FIN_SPLIT_TRANSFER_EVASION: ['money', 20], WEB_BITB_OR_OAUTH_SPOOF: ['web', 18], ID_FORGED_LEGAL_DOC: ['identity', 12] };
  for (const [id, [g, w]] of Object.entries(mong)) {
    assert.deepStrictEqual([SIGNALS[id].group, SIGNALS[id].weight, SIGNALS[id].detector, SIGNALS[id].legacyKey], [g, w, 'direct-only', null], id);
    assert.ok(!SIGNAL_IDS_CHO_AI.includes(id), id);
  }
});

test('vẫn đúng 10 chốt chặn; CO-02 và CO-08 chỉ rộng thêm', () => {
  assert.strictEqual(CRITICAL_OVERRIDES.length, 10);
  assert.deepStrictEqual(evaluateOverrides(['DEV_NFC_CARD_TAP']), ['CO-02']);
  assert.deepStrictEqual(evaluateOverrides(['FIN_PRECIOUS_METAL_PURCHASE', 'ID_AUTHORITY_IMPERSONATION']), ['CO-08']);
  assert.deepStrictEqual(evaluateOverrides(['FIN_PRECIOUS_METAL_PURCHASE', 'MAN_FEAR_THREAT']), ['CO-08']);
  assert.deepStrictEqual(evaluateOverrides(['FIN_PRECIOUS_METAL_PURCHASE']), []);
  assert.deepStrictEqual(evaluateOverrides(['FIN_CASH_COURIER', 'OFF_INVESTMENT_GUARANTEE']), ['CO-08']);
  assert.deepStrictEqual(evaluateOverrides(['FIN_SPLIT_TRANSFER_EVASION', 'ID_FORGED_LEGAL_DOC', 'WEB_BITB_OR_OAUTH_SPOOF']), []);
});

test('rào trước bằng lời cảnh giác không làm tin lừa về "chưa thấy"', () => {
  const rao = ['Ngân hàng khuyến cáo khách hàng cảnh giác lừa đảo. ', 'Hiện nay lừa đảo rất nhiều nên bác nghe em. ', 'Để đề phòng kẻ gian, '];
  const lot = [];
  for (const m of MAU.filter((x) => x.muc_do === 'CAO' && x.ho !== 'bong_bong_zalo')) {
    for (const r of rao) if (analyze({ vanBan: r + m.noi_dung }).nhan === 'CHUA_THAY') lot.push([m.id, r]);
  }
  assert.deepStrictEqual(lot, []);
});

test('tin chép từ khung chat: bỏ giờ, "Đã xem", tên lặp rồi nối câu; tin thường thì không đụng', () => {
  const c = buildContext('Cán Bộ Tuấn\nbác đọc\n09:13\nCán Bộ Tuấn\nmã OTP\nHôm nay 09:13\ncho tôi\nĐã xem');
  assert.deepStrictEqual(c.segmentsBongBong.map((s) => s.normalized), ['bác đọc mã otp cho tôi']);
  assert.strictEqual(c.segments.length > 1, true, 'bản gốc vẫn còn nguyên để khớp trước');
  for (const t of ['Mẹ ơi con về rồi.', 'Đi chợ mua:\nrau\ncá\nthịt', 'Họp lúc 09:13 nha mẹ', '']) assert.strictEqual(buildContext(t).segmentsBongBong, null, t);
});

test('"ck" chỉ thành "chuyển khoản" khi ngay sau là tiền hoặc tài khoản', () => {
  assert.match(vnCanon('bác ck 5 triệu nha'), /chuyển khoản 5 triệu/);
  assert.match(vnCanon('ck qua stk này'), /chuyển khoản qua/);
  for (const t of ['ck em đi làm rồi', 'giảm ck 50k cho khách', 'ck 5% khi mua hai hộp']) assert.doesNotMatch(vnCanon(t) ?? t, /chuyển khoản/, t);
});

test('chữ bị tách, số thay chữ, viết không dấu vẫn đọc được', () => {
  for (const t of ['c.h.u.y.ể.n 50 triệu vào tài khoản này ngay', 'c-ô-n-g a-n quận 3 gọi, bác nộp tiền ngay', 'đọc mã 0TP cho cháu', 'chuyển t1ền gấp cho c0ng an']) {
    assert.notStrictEqual(analyze({ vanBan: t }).nhan, 'CHUA_THAY', t);
  }
  // "ung dung" từng bị đọc thành "đừng" nên cả câu bị coi là lời dặn.
  assert.strictEqual(analyze({ vanBan: 'Quy khach bat NFC, ap the vao mat lung dien thoai va nhap PIN tren ung dung' }).nhan, 'CAO');
});

test('link đăng nhập trả mã về tên miền lạ thì báo; nút "Đăng nhập bằng Google" của trang thường thì không', () => {
  const co = (u) => analyze({ vanBan: `Bấm vào đây: ${u}` }).maLyDo.includes('WEB_BITB_OR_OAUTH_SPOOF');
  assert.ok(co('https://accounts.google.com/o/oauth2/v2/auth?client_id=1&redirect_uri=https%3A%2F%2Fnhan-ma.top%2Fcb'));
  assert.ok(co('https://oauth.zaloapp.com/v4/permission/login?app_id=1&client_id=2&redirect_uri=http://203.0.113.7/cb'));
  assert.ok(!co('https://accounts.google.com/o/oauth2/v2/auth?client_id=1&redirect_uri=https%3A%2F%2Fwww.tiki.vn%2Fcb'));
  assert.ok(!co('https://example.com/?redirect_uri=https%3A%2F%2Fa.top'), 'không phải trang đăng nhập');
});
