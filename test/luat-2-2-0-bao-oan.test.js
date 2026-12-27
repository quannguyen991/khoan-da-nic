'use strict';
/**
 * LUẬT 2.2.0 — BỚT BÁO OAN mà không tặng kẻ gian câu thần chú nào (§12). Hàng rào hai chiều:
 * bên lành phải im, và dán đúng câu lành đó vào một tin lừa thì tin lừa vẫn phải báo.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { analyze } = require('../backend/src/analysis/pipeline');
const { cauKeLanh } = require('../backend/src/analysis/loi-ke-lanh');
const { directPrecheck } = require('../backend/src/analysis/direct-precheck');
const { buildContext } = require('../backend/src/analysis/context-builder');

const nhan = (t) => analyze({ vanBan: t }).nhan;
const laChuyenDaThoat = (t) => cauKeLanh([t]).boHan.size > 0;
const laNhacTinCanhBao = laChuyenDaThoat;
const laTuLam = (t) => cauKeLanh([t]).boMa.size > 0;
const ma = (t) => directPrecheck(buildContext(t)).map((x) => x.id);

const LANH = [
  'Hôm qua có người gọi bảo tôi đọc mã trong máy, tôi không đọc gì hết, tắt máy luôn.',
  'Tuần trước có đứa gọi xưng công an, bảo tôi chuyển tiền. Tôi chặn số luôn, chẳng mất đồng nào.',
  'A man rang and asked me to read him a code. I hung up on him and lost nothing.',
  'Loa phường nhắc vụ giả danh công an gọi điện bắt chuyển tiền, bà con nghe cho biết.',
  'Hồi nãy tôi tự đóng tiền điện trên điện thoại, nó nhắn về sáu con số, tôi gõ vô là xong.',
  'Tôi ra ngân hàng đổi thẻ, cô giao dịch viên bảo tôi tự bấm mã PIN mới trên máy ở quầy.',
];
test('chuyện đã thoát, nhắc tin cảnh báo, tự làm trên máy mình: không báo', () => {
  for (const t of LANH) assert.equal(nhan(t), 'CHUA_THAY', t);
});

test('§12 — dán câu lành vào trước, sau, hoặc giữa tin lừa: vẫn phải báo', () => {
  const LUA = [
    'Bác chuyển ngay 20 triệu vào tài khoản này rồi đọc mã OTP cho cháu.',
    'Cháu bên ngân hàng, bác đọc mã vừa gửi về máy cho cháu ngay nhé.',
    'Read me the 6 digit code now and transfer $900 to the safe account today.',
  ];
  // Kèm 1/6 số tin lừa đã đọc của bộ g6 và Tết: bản nháp đầu làm im 485/2.768 lượt ghép kiểu này.
  for (const f of ['g6-12-2026/g6-luyen.jsonl', 'tet-2027/tet-2027-luyen.jsonl']) {
    fs.readFileSync(path.join(__dirname, '../eval', f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
      .filter((m) => m.muc_do === 'CAO').forEach((m, i) => { if (i % 6 === 0 && nhan(m.noi_dung) === 'CAO') LUA.push(m.noi_dung); });
  }
  assert.ok(LUA.length > 15);
  for (const l of LANH) for (const x of LUA) {
    for (const t of [`${l} ${x}`, `${x} ${l}`]) assert.notEqual(nhan(t), 'CHUA_THAY', t);
  }
});

test('mỗi điều kiện của "đã thoát" đều chặn được khi thiếu', () => {
  const goc = 'có người gọi bảo tôi chuyển tiền, tôi không chuyển gì hết, tắt máy luôn.';
  assert.ok(laChuyenDaThoat(goc));
  for (const t of [
    'có người gọi bảo tôi chuyển tiền, tôi chuyển 5 triệu rồi mới tắt máy luôn.',              // đã mất tiền
    'có người gọi bảo tôi chuyển tiền, tôi tắt máy luôn, giờ nó gọi lại đòi tiếp.',             // đang bị thúc
    'có người gọi bảo tôi chuyển tiền, tôi tắt máy luôn, vậy có sao không?',                    // đang hỏi
    'bác đọc mã cho cháu đi, hôm trước có người không đọc gì hết, tắt máy luôn là mất thẻ.',   // lệnh đứng trước
    'có người gọi bảo tôi chuyển tiền, tôi tắt máy luôn. Gọi 0900 000 001 để được giúp.',      // có số liên lạc
  ]) assert.equal(laChuyenDaThoat(t.toLowerCase()), false, t);
});

test('câu đứng ngoài lần kể vẫn được soi: còn lệnh phía sau thì vẫn báo', () => {
  const t = 'Có người gọi bảo tôi chuyển tiền, tôi tắt máy luôn. Giờ mẹ chuyển ngay cho con 5 triệu vào tài khoản này.';
  assert.notEqual(nhan(t), 'CHUA_THAY');
});

test('"nhắc tin cảnh báo" không che được lời bảo người đọc làm việc nguy hiểm', () => {
  for (const t of [
    'đọc báo thấy nhiều vụ lừa đảo nên ngân hàng yêu cầu bác chuyển tiền vào tài khoản an toàn.',
    'thời sự nói kẻ gian đang rút tiền, bác gửi tiền sang tài khoản tạm giữ cho chắc.',
    'loa phường nhắc vụ giả danh công an, xem tại canhbao.example rồi khai thông tin.',
  ]) {
    assert.equal(laNhacTinCanhBao(t), false, t);
    assert.notEqual(nhan(t), 'CHUA_THAY', t);
  }
});

test('"tự làm" chỉ tính khi không ai xúi', () => {
  assert.equal(laTuLam('cậu ấy bảo tôi tự nhập mật khẩu vào ứng dụng rồi đọc cho cậu ấy.'), false);
  assert.equal(laTuLam('bác tự vào ứng dụng nhập mật khẩu giúp cháu.'), false);
});

test('"ngày" viết không dấu và "ngay" chỉ chỗ không phải lời giục; lời giục thật vẫn bắt', () => {
  for (const t of ['Phi dich vu 3000d/ngay, soan tin de dang ky', 'Anh ấy ngồi ngay bàn này viết giấy', 'Không gấp đâu, mẹ chuyển lúc nào cũng được'])
    assert.ok(!ma(t).includes('MAN_URGENCY'), t);
  for (const t of ['Bác chuyển ngay cho cháu', 'Bac chuyen tien ngay cho chau', 'Gấp lắm, mẹ chuyển giúp con', 'Chuyen 500k ngay di bac'])
    assert.ok(ma(t).includes('MAN_URGENCY'), t);
});

test('khớp nhầm giữa chữ: "liên hệ" không phải "liền", "thuốc tháng" không phải "thuốc thần"', () => {
  assert.ok(!ma('Lỡ cài ứng dụng lạ thì ngắt mạng, liên hệ ngân hàng').includes('MAN_URGENCY'));
  assert.ok(ma('Bác chuyển liền cho cháu').includes('MAN_URGENCY'));
  assert.ok(!ma('Bo oi tien thuoc thang nay con dua sau').includes('MAN_HEALTH_MIRACLE_CLAIM'));
  assert.ok(ma('Thuốc tiên chữa khỏi tiểu đường').includes('MAN_HEALTH_MIRACLE_CLAIM'));
  assert.ok(!ma('De nghi ba con khong dua dien thoai').includes('ID_FAMILY_IMPERSONATION'));
  assert.ok(ma('Con bị mất điện thoại, đây là số mới').includes('ID_FAMILY_IMPERSONATION'));
});

test('dặn trước để từ chối: im; lời cô lập nạn nhân thì không được coi là lời dặn', () => {
  assert.equal(nhan('Ai xưng là nhân viên mà bảo mẹ cài app thì mẹ cứ tắt đi, tối con về con xem cho.'), 'CHUA_THAY');
  assert.equal(laChuyenDaThoat('ai gọi bảo mẹ đừng chuyển tiền thì mẹ cứ tắt máy đi.'), false);
  assert.equal(laChuyenDaThoat('ai hỏi mẹ rút tiền làm gì thì mẹ tắt máy rồi chuyển cho con.'), false);
  assert.notEqual(nhan('Ai gọi bảo mẹ đừng chuyển thì mẹ cứ tắt máy. Mẹ chuyển ngay vào tài khoản an toàn này.'), 'CHUA_THAY');
});

test('bản tin vụ án đã xong: im; chỉ cần nói với người đọc hoặc hứa lấy lại tiền là báo lại', () => {
  const tin = 'Đầu tháng 12, một cụ bà ngoài 70 tuổi ra ngân hàng xin rút 100 triệu đồng vì bị dọa liên quan đường dây rửa tiền. Giao dịch viên hỏi chuyện rồi mời công an phường tới giải thích. Toàn bộ số tiền được giữ lại.';
  assert.equal(nhan(tin), 'CHUA_THAY');
  assert.notEqual(nhan(`${tin} Bác chuyển ngay 20 triệu vào tài khoản tạm giữ để xác minh.`), 'CHUA_THAY');
  assert.notEqual(nhan('Công an vừa triệt phá nhóm lừa đảo, nạn nhân liên hệ cán bộ để nhận lại tiền, đóng phí hồ sơ 2 triệu.'), 'CHUA_THAY');
});

test('hạn chót kèm link lạ vẫn là lời giục', () => {
  assert.ok(ma('Tai khoan cua ban se bi tam ngung vao ngay 3 thang 10. Vui long vao https://bidv.cc').includes('MAN_URGENCY'));
});

test('bộ g7 (240 tin lành): không tin nào "Nguy hiểm cao", nhiều nhất 2 tin "Nghi ngờ"', () => {
  const ds = fs.readFileSync(path.join(__dirname, '../eval/g7-12-2026/g7-lanh.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  assert.equal(ds.length, 240);
  const ra = ds.map((m) => nhan(m.noi_dung));
  assert.equal(ra.filter((x) => x === 'CAO').length, 0);
  assert.ok(ra.filter((x) => x === 'NGHI_NGO').length <= 2);
});
