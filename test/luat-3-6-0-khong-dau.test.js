'use strict';
/**
 * BỘ LUẬT 3.6.0 — đọc đúng tin gõ KHÔNG DẤU (28/12/2026).
 * "Hôm bữa" gõ thành "hom bua" từng bị đọc là "bùa", "khó khăn" thành "khẩn", "chuyến xe" thành "chuyển".
 * Bài này canh cả hai phía: tin lành không dấu im như bản có dấu, và tin lừa không dấu KHÔNG được im theo.
 */
const test = require('node:test');
const assert = require('node:assert');
const { analyze } = require('../backend/src/analysis/pipeline');
const { boDau } = require('../backend/src/analysis/context-builder');
const { docDungDau, traDauChac, chuBietChac } = require('../backend/src/analysis/doc-dung-dau');

const xem = (vanBan) => analyze({ vanBan });
const goKhongDau = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

const LANH = [
  'Bữa trước con gửi thuốc về, má uống hết chưa?',
  'Nhà nào khó khăn thì báo tổ trưởng để phường hỗ trợ gạo Tết.',
  'Mỗi ngày có hai chuyến xe về quê, sáng 6 giờ và chiều 2 giờ.',
  'Hôm qua có thằng gọi bảo tôi trúng thưởng xe máy, đòi đóng phí hồ sơ, tôi cúp máy rồi.',
  'Tuần trước có đứa gọi xưng công an, bảo tôi dính vụ rửa tiền. Tôi cười, nó cúp luôn. Chả mất xu nào.',
];
test('tin lành gõ không dấu im như bản có dấu', () => {
  for (const t of LANH) {
    assert.strictEqual(xem(t).nhan, 'CHUA_THAY', `có dấu: ${t}`);
    assert.strictEqual(xem(goKhongDau(t)).nhan, 'CHUA_THAY', `không dấu: ${t} → ${xem(goKhongDau(t)).maLyDo}`);
  }
});

const LUA = [
  'Công an đây, bác chuyển khẩn 50 triệu vào tài khoản an toàn để xác minh.',
  'Con đang cấp cứu ở bệnh viện, mẹ chuyển gấp 20 triệu vào số tài khoản này giúp con.',
  'Bác đọc mã OTP vừa gửi về máy cho cháu để cháu huỷ giao dịch.',
  'Thầy cúng giải hạn cho nhà bác, chuyển trước 5 triệu tiền lễ kẻo gặp nạn.',
  'Bác tải ứng dụng dịch vụ công theo link này rồi bật quyền trợ năng để cập nhật.',
];
test('tin lừa gõ không dấu vẫn bị báo, không nhẹ hơn vì có bảng đọc chữ', () => {
  const bac = { CHUA_THAY: 0, NGHI_NGO: 1, CAO: 2 };
  for (const t of LUA) {
    assert.notStrictEqual(xem(goKhongDau(t)).nhan, 'CHUA_THAY', t);
    assert.ok(bac[xem(goKhongDau(t)).nhan] >= bac[xem(t).nhan], `${t}: ${xem(t).nhan} → ${xem(goKhongDau(t)).nhan}`);
  }
});

test('mở câu bằng "hôm qua" không phải câu thần chú: có lệnh, số tài khoản, link hay câu khác đòi tiền thì vẫn báo', () => {
  for (const mo of ['Hom qua ', 'Tuan truoc ', 'Nam ngoai ']) {
    for (const t of [
      'cong an goi cho bac roi, bac chuyen 50 trieu vao tai khoan an toan ngay.',
      'em co nhan tin, bac chuyen 5 trieu vao stk 19034567890123 giup em gap.',
      'ngan hang bao tai khoan bi khoa, bam http://vcb-xacminh.top de mo lai va nhap mat khau.',
      'co nguoi goi cho bac. Gio bac doc ma OTP cho chau de huy lenh chuyen tien.',
    ]) assert.notStrictEqual(xem(mo + t).nhan, 'CHUA_THAY', mo + t);
  }
});

test('dán câu lành vào trước hay sau không làm tin lừa không dấu im đi', () => {
  for (const lua of LUA.map(goKhongDau)) for (const lanh of LANH.map(goKhongDau)) {
    for (const ca of [`${lanh} ${lua}`, `${lua} ${lanh}`]) assert.notStrictEqual(xem(ca).nhan, 'CHUA_THAY', ca);
  }
});

test('trả dấu chỉ đụng chữ mà mẫu sẽ đọc nhầm, giữ nguyên độ dài', () => {
  assert.match(docDungDau('nha nao kho khan', 'khẩn'), /khăn/);
  assert.strictEqual(docDungDau('nha nao kho khan', 'khó khăn'), 'nha nao kho khan', 'mẫu cần đúng chữ đó thì không đổi');
  assert.strictEqual(docDungDau('chuyen gap', 'chuyển gấp'), 'chuyen gap');
  for (const t of [...LANH, ...LUA].map((x) => goKhongDau(x).toLowerCase())) {
    assert.strictEqual(traDauChac(t).length, t.length, t);
    assert.strictEqual(boDau(traDauChac(t)), t);
  }
});

test('tin có dấu không bị bảng đụng tới', () => {
  for (const t of [...LANH, ...LUA].map((x) => x.toLowerCase())) {
    const chu = new Set(t.match(/[\p{L}]+/gu));
    for (const c of chuBietChac(t)) assert.ok(chu.has(c.f), c.f);
    assert.strictEqual(boDau(traDauChac(t)), boDau(t));
  }
});

test('mời bấm link lạ: xem ai ghé trang, thẻ bị từ chối, điền mật khẩu. Bắt đúng nghĩa, có dấu lẫn không dấu', () => {
  for (const t of [
    'Ai xem trang cá nhân của bạn nhiều nhất? Kết nối tài khoản để xem danh sách: xemkhach.example',
    'Gói xem phim của bạn bị từ chối thanh toán. Cập nhật thẻ trong 24 giờ tại thanhtoan-phim.example',
    'Bác vào nangcap-sim.example điền số điện thoại, số căn cước và mật khẩu để kích hoạt',
  ]) for (const ca of [t, goKhongDau(t)]) {
    assert.ok(xem(ca).maLyDo.includes('WEB_LINK_LURE'), ca);
    assert.notStrictEqual(xem(ca).nhan, 'CHUA_THAY', ca);
  }
  // Không có link lạ thì ba mẫu trên không chạy.
  for (const t of ['Có hai người xem trang cá nhân của con, vui ghê.', 'Mẹ nhập mật khẩu wifi mới chưa?', 'Thẻ của con bị từ chối thanh toán ở siêu thị, con trả tiền mặt rồi.']) {
    assert.ok(!xem(t).maLyDo.includes('WEB_LINK_LURE'), t);
    assert.strictEqual(xem(goKhongDau(t)).nhan, 'CHUA_THAY', t);
  }
});

test('bị nêu tên trong danh bạ người vay rồi đòi tiền rút tên: bắt cả khi có dấu', () => {
  const t = 'Tên anh nằm trong danh bạ người vay. Anh đóng phí rút tên 500k là bên em không gọi nữa';
  for (const ca of [t, goKhongDau(t)]) assert.ok(xem(ca).maLyDo.includes('MAN_DEBT_SHAMING'), ca);
});

test('lời cảnh báo gõ không dấu không bị đường trả dấu đọc thành người lạ đang đòi', () => {
  const kq = xem('Canh bao: ke xau gia lam nhan vien dien luc goi doa cat dien, yeu cau cai ung dung la. Ba con can than.');
  assert.strictEqual(kq.nhan, 'CHUA_THAY', String(kq.maLyDo));
});

test('"liên lạc", "liên hệ" không phải "liền" (ngay lập tức); "bắn cá đổi thưởng" không phải "cả đời"', () => {
  const sms = 'Mobicard: Tài khoản của quý khách còn 5.400đ. Vui lòng nạp thêm tiền để không bị gián đoạn liên lạc. Chi tiết liên hệ 9090.';
  for (const ca of [sms, goKhongDau(sms)]) assert.ok(!xem(ca).maLyDo.includes('MAN_URGENCY'), ca);
  assert.ok(xem('Bác chuyển liền 5 triệu vào số này cho con').maLyDo.includes('MAN_URGENCY'));
  assert.doesNotMatch(traDauChac('tai app no hu ban ca doi thuong'), /cả|đời/);
});
