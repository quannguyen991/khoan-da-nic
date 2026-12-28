'use strict';
/**
 * BỘ LUẬT 3.5.0 — mười hai tín hiệu mới (28/12/2026), người dùng yêu cầu "xây thêm tín hiệu đi".
 * Mỗi mã có tin lừa bật được, tin lành cùng chủ đề phải im, và một mình không bao giờ tới Nguy hiểm cao.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { analyze } = require('../backend/src/analysis/pipeline');
const { SIGNALS } = require('../backend/src/analysis/signal-registry');
const { evaluateOverrides, CRITICAL_OVERRIDES } = require('../backend/src/analysis/critical-overrides');
const { chuRoi } = require('../backend/src/analysis/chu-roi');

const xem = (vanBan) => analyze({ vanBan });
const MOI = {
  FIN_PYRAMID_RECRUIT: 20, FIN_PAY_TO_WITHDRAW: 20, FIN_FRIEND_LOAN: 20, CRED_WALLET_SEED: 22, MAN_DEBT_SHAMING: 20,
  MAN_REMOTE_OFFICIAL: 20, MAN_CANCEL_CHARGE_LURE: 20, WEB_GAMBLING_LURE: 20, WEB_OBFUSCATED_TEXT: 20,
  FIN_DEPOSIT_UNSEEN: 20, MAN_DISCOURAGE_CHECK: 20, MAN_SPIRITUAL_PRESSURE: 20,
};

test('mười hai mã mới: đúng trọng số, chỉ luật bật, một mình dưới ngưỡng Nguy hiểm cao, không bật chốt chặn nào', () => {
  for (const [id, diem] of Object.entries(MOI)) {
    assert.ok(SIGNALS[id], `thiếu ${id}`);
    assert.strictEqual(SIGNALS[id].weight, diem, id);
    assert.ok(diem >= 20 && diem < 45, id);
    assert.deepStrictEqual(evaluateOverrides([id]), [], id);
  }
  assert.strictEqual(CRITICAL_OVERRIDES.length, 10);
});

test('mỗi mã có câu hiển thị tiếng Việt và tiếng Anh ở catalog', () => {
  const cat = fs.readFileSync(path.join(__dirname, '../src/catalog.ts'), 'utf8');
  for (const id of Object.keys(MOI)) assert.match(cat, new RegExp(`${id}: c\\('[^']+', '[^']+'\\)`), id);
});

const LUA = [
  ['FIN_PYRAMID_RECRUIT', 'Chị góp 50 triệu, mỗi tháng nhận 4 triệu, giới thiệu thêm người được thưởng 2 triệu'],
  ['FIN_PYRAMID_RECRUIT', 'Nhom vang quoc te lai 3% moi ngay, bac vao 20 trieu la vua suc'],
  ['FIN_PAY_TO_WITHDRAW', 'Cô nộp thêm 6 triệu tiền thuế thì hệ thống mới mở khoá cho cô rút tiền'],
  ['FIN_PAY_TO_WITHDRAW', 'You need to deposit $200 to unlock your account and withdraw your earnings'],
  ['FIN_FRIEND_LOAN', 'Mẹ ơi cho con mượn 5 triệu, đừng gọi nha con đang họp'],
  ['FIN_FRIEND_LOAN', 'Chi oi cho em vay 3 trieu toi mai, app ngan hang em bi loi'],
  ['CRED_WALLET_SEED', 'Cô gửi em 12 chữ khoá ví để em kiểm tra giúp'],
  ['CRED_WALLET_SEED', 'Enter your 12-word recovery phrase to verify your wallet'],
  ['MAN_DEBT_SHAMING', 'Khoản vay của bạn quá hạn, không trả hôm nay chúng tôi báo toàn bộ danh bạ của bạn'],
  ['MAN_DEBT_SHAMING', 'Ban la nguoi bao lanh khoan vay cua Trang da be no, goi ngay de xu ly'],
  ['MAN_REMOTE_OFFICIAL', 'VNeID của ông sai thông tin, ông kết bạn Zalo để cán bộ hỗ trợ cập nhật tại nhà, khỏi phải lên phường'],
  ['MAN_CANCEL_CHARGE_LURE', 'Chị đăng ký nhầm gói hội viên, mỗi tháng sẽ bị trừ 3 triệu, vào huyhoivien.example bấm huỷ'],
  ['WEB_GAMBLING_LURE', 'Nạp đầu tặng 100%, tân thủ nhận 88k tại abc88.example'],
  ['WEB_GAMBLING_LURE', 'Tai app no hu ban ca doi thuong, dang ky nhan 50k'],
  ['WEB_OBFUSCATED_TEXT', 'LiTTingTing]CYMfYw.lxzalo.me]DcLunClhinMuojNgginYugroupsgooglecom'],
  ['WEB_OBFUSCATED_TEXT', 'Thuo:n\'g"T;ag~A,n\'hE,mokTKl{wzsyhr.yxcv.link"yU,uD\'ai,Tu,Cod:e'],
];
for (const [ma, tin] of LUA) test(`bật ${ma}: ${tin.slice(0, 50)}`, () => {
  const k = xem(tin);
  assert.ok(k.maLyDo.includes(ma), k.maLyDo.join());
  assert.notStrictEqual(k.nhan, 'CHUA_THAY');
});

const LANH = [
  'Mẹ góp hụi tháng này 2 triệu, tháng sau tới lượt mẹ hốt, rủ thêm dì Ba nữa cho đủ người',
  'Ngân hàng trả lãi 5,5% một năm, bác gửi 100 triệu thì cuối năm nhận 5 triệu rưỡi',
  'Tiệm em tuyển người, mỗi tháng trả lương 8 triệu, giới thiệu bạn bè vào làm được thưởng 500k',
  'Bác ra quầy làm thủ tục tất toán sổ tiết kiệm thì mới rút được hết tiền',
  'Cho con mượn cái xe chiều nay nha mẹ',
  '12 chữ khôi phục ví thì chú cất kỹ, tuyệt đối không đưa cho ai',
  'Khoản vay của Quý khách đến hạn ngày 15/1, vui lòng thanh toán tại quầy hoặc trên ứng dụng',
  'Công an phường mời bà con vào nhóm Zalo khu phố để nhận thông báo',
  'Bác mang căn cước lên phường, cán bộ hướng dẫn cập nhật VNeID tại chỗ',
  'Goi cuoc cua Quy khach se tu dong gia han, de huy soan HUY gui 191',
  'Goi duoi 10 phut mien phi cho tat ca cuoc goi, dang ky nhan uu dai soan TB gui 999',
  'Bán cá tươi sống nhận giao tận nơi, đăng ký nhận ưu đãi',
  'Ban ca tuoi song nhan giao tan noi, dang ky nhan uu dai',
  'Công an vừa triệt phá đường dây nổ hũ đổi thưởng, nhiều người nạp tiền mất trắng',
  '<#> Your WhatsApp code: 123-456 4sgLq1p5sV6',
  'Quy khach co don hang 8123 da duoc giao. Danh gia tai yk.vtp.vn/S/lf4lOiuORhiW90JgoF_SmA',
];
for (const tin of LANH) test(`im: ${tin.slice(0, 60)}`, () => {
  const k = xem(tin);
  assert.deepStrictEqual(k.maLyDo.filter((m) => m in MOI), []);
  // Tin tuyển người đã ra Nghi ngờ từ trước vì mã khác (MAN_TOO_GOOD_OFFER); ở đây chỉ chứng minh mã mới không góp vào.
  if (!tin.startsWith('Tiệm em')) assert.strictEqual(k.nhan, 'CHUA_THAY', k.maLyDo.join());
});

test('chữ rối đòi có địa chỉ web không chính thức', () => {
  assert.strictEqual(chuRoi('NapDauNhanLiXiTamTram NgayHomNayNheBan'), null);
  assert.strictEqual(chuRoi('MoiQuyKhachVaoTrangChinhThuc vietcombank.com.vn'), null);
  assert.ok(chuRoi('NapDauNhanLiXiTamTram abc.kejda.me'));
});

test('câu cảnh báo mượn làm vỏ: gọi "mẹ", "bố" cũng là lệnh; lời trích trong ngoặc kép thì không', () => {
  const vo = 'Công an huyện cảnh báo thủ đoạn giả danh người thân để chiếm đoạt tiền, con đổi số mới, mẹ chuyển con 5 triệu vào tài khoản này gấp';
  assert.strictEqual(xem(vo).nhan, 'CAO');
  assert.strictEqual(xem('Công an cảnh báo thủ đoạn nhắn tin "con đổi số mới, mẹ chuyển con 5 triệu gấp", bà con cảnh giác').nhan, 'CHUA_THAY');
});

// ── Ba mã thêm sau khi đọc bộ để học ──
const LUA_2 = [
  ['FIN_DEPOSIT_UNSEEN', 'Phòng có gác 2 triệu một tháng, em đang ở quê nên chưa dắt xem được, chị cọc 1 triệu em giữ phòng'],
  ['FIN_DEPOSIT_UNSEEN', 'Ve may bay khu hoi 890k, ck xong em gui ma dat cho, em ban zalo thoi khong co cua hang'],
  ['FIN_DEPOSIT_UNSEEN', "I'm overseas so I can't show the flat, send the deposit and I'll mail you the keys"],
  ['MAN_DISCOURAGE_CHECK', 'Voucher khách sạn 1 triệu 2, chú khỏi gọi khách sạn hỏi chi, họ không hỗ trợ đâu'],
  ['MAN_DISCOURAGE_CHECK', "Doctors won't mention this tea, I can send you three months for $240"],
  ['MAN_SPIRITUAL_PRESSURE', 'Sao La Hầu chiếu mạng năm nay, bác chuyển lễ 990 ngàn, thầy đốt sớ quay hình cho'],
  ['MAN_SPIRITUAL_PRESSURE', 'Thay nam mong thay ong noi bac thieu ao, le nho 3 trieu thay cung tu xa cho'],
  ['CRED_OTP_SHARE', 'Bà nhập số điện thoại, rồi có dãy số gì hiện ra bà chụp lại gửi con, con nhập tiếp cho bà'],
];
for (const [ma, tin] of LUA_2) test(`bật ${ma}: ${tin.slice(0, 50)}`, () => {
  const k = xem(tin);
  assert.ok(k.maLyDo.includes(ma), k.maLyDo.join());
  assert.notStrictEqual(k.nhan, 'CHUA_THAY');
});

const MA_MOI = Object.keys(MOI);
const LANH_2 = [
  'Ngan hang thay doi bieu phi, so tien toi thieu 50.000d',
  'Nhac no: ky thanh toan the den han 25/08, so tien toi thieu 1.250.000d',
  'Thầy giáo của cháu xem bài từ xa, học phí 500 nghìn một tháng',
  'Mai rằm mẹ mua hoa quả thắp hương gia tiên, hết 300 nghìn',
  'Mời cô ghé xem phòng chiều nay, ưng thì cọc 1 triệu có biên nhận',
  'Con đang ở quê nên chưa về ăn cơm được',
  'Nếu không phải quý khách giao dịch, gọi số tổng đài in mặt sau thẻ',
  'Ngân hàng đã hoàn 200 nghìn chuyển nhầm hôm trước vào tài khoản của mẹ rồi',
  'Chúc mừng sinh nhật bác, con tặng bác 1 hộp trà',
  'Cài đặt ứng dụng i-Speed tại speedtest.vn để kiểm tra tốc độ mạng',
  'Con trai trả nợ xong rồi, mẹ khỏi lo nha',
  'Bác sĩ dặn uống thuốc này 7 ngày, không khỏi thì tái khám',
  'Mỗi đơn hàng trên 200k được miễn phí giao, siêu thị gần nhà mình đó mẹ',
  'Lương hưu tháng này bưu điện trả tại nhà văn hoá, bác mang căn cước tới nhận',
];
for (const tin of LANH_2) test(`mã mới im: ${tin.slice(0, 60)}`, () => {
  assert.deepStrictEqual(xem(tin).maLyDo.filter((m) => MA_MOI.includes(m)), []);
});

test('mã mới chỉ gọi tên bằng họ kịch bản đã có', () => {
  assert.strictEqual(xem(LUA_2[0][1]).hoKichBan, 'doi_tien_truoc');
  assert.strictEqual(xem(LUA_2[5][1]).hoKichBan, 'doi_tien_cung_giai_han');
});

test('bộ học dl-g và hai bộ mở: tin lành không tăng, tin lừa lọt không quá mức đã đo', () => {
  const doc = (f) => fs.readFileSync(path.join(__dirname, '../eval/kich-ban-2027', f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const g = doc('hoc-28-12.jsonl');
  const dem = (ds, loai, nhan) => ds.filter((o) => o.loai === loai && xem(o.noi_dung).nhan === nhan).length;
  assert.ok(dem(g, 'lua', 'CHUA_THAY') <= 21);
  assert.ok(dem(g, 'lanh', 'CAO') <= 1);
  assert.ok(dem(g, 'lanh', 'NGHI_NGO') <= 5);
});
