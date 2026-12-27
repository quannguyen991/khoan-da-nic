'use strict';
/**
 * LUẬT 2.1.0 — KHUNG BA PHẦN (ai xưng · cớ gì · đòi gì), "đóng trước để được nhận", và bớt báo oan
 * tin nhà mạng. Câu thử viết riêng cho test, không lấy từ bộ chấm.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { analyze } = require('../backend/src/analysis/pipeline');
const { directPrecheck } = require('../backend/src/analysis/direct-precheck');
const { buildContext } = require('../backend/src/analysis/context-builder');

const nhan = (t) => analyze({ vanBan: t }).nhan;
const ma = (t) => directPrecheck(buildContext(t)).map((x) => x.id);

test('bộ tet-2027: tin nguy hiểm không được im, tin lành không bị nâng', () => {
  const ds = fs.readFileSync(path.join(__dirname, '../eval/tet-2027/tet-2027-luyen.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  assert.ok(ds.length >= 80);
  for (const m of ds) {
    const n = nhan(m.noi_dung);
    if (m.muc_do === 'CAO') assert.equal(n, 'CAO', m.noi_dung);
    else if (m.muc_do === 'NGHI_NGO') assert.notEqual(n, 'CHUA_THAY', m.noi_dung);
    else assert.equal(n, 'CHUA_THAY', m.noi_dung);
  }
});

test('đủ ba phần, đảo thứ tự vẫn ra "Nguy hiểm cao"', () => {
  for (const t of [
    'Chuyển trước 500 nghìn vào số tài khoản này thì mới có quà tri ân, tôi là cán bộ phường đây.',
    'Muốn nhận trợ cấp thì quay video xoay mặt gửi cho em, em bên bảo hiểm xã hội.',
    'Sổ đỏ nhà bác sai thông tin, bác tải ứng dụng cháu gửi, cháu là cán bộ địa chính.',
  ]) assert.equal(nhan(t), 'CAO', t);
});

test('thiếu phần đòi thì khung không nổ: thông báo thật của phường, bảo hiểm', () => {
  for (const t of [
    'UBND phường thông báo trợ cấp người cao tuổi tháng 1 phát tại nhà văn hoá sáng thứ hai, bác mang theo căn cước.',
    'Bảo hiểm xã hội tỉnh: lương hưu tháng này chi trả sớm từ ngày 25 để bà con sắm Tết.',
    'Cán bộ địa chính phường hẹn chiều mai đo lại ranh đất, bác ở nhà giúp nhé.',
  ]) assert.equal(nhan(t), 'CHUA_THAY', t);
});

test('đóng trước để được nhận', () => {
  for (const t of [
    'Lệnh rút của bác đang bị treo, bác nạp thêm 5 triệu thì hệ thống hoàn trả đủ cả gốc lẫn lãi.',
    'Khoản vay đã duyệt nhưng sai thông tin, chị nộp 10% để được giải ngân trong chiều nay.',
  ]) assert.equal(nhan(t), 'CAO', t);
});

test('dặn nói dối ngân hàng khi đi rút tiền là "Nguy hiểm cao"', () => {
  assert.equal(nhan('Bác ra ngân hàng rút hết tiền, nhân viên có hỏi thì bảo là rút về sửa nhà, đừng kể với ai.'), 'CAO');
});

test('khuyến mại nạp thẻ của nhà mạng không còn bị đọc thành đòi chuyển tiền', () => {
  const that = '[TB] NẠP THẺ HÔM NAY - NHẬN NGAY KM: Tặng 20% giá trị tất cả thẻ nạp vào tài khoản viễn thông. Nạp thẻ online tại https://vtmoney.vn/km';
  assert.equal(nhan(that), 'CHUA_THAY');
  // Không thành câu thần chú (§12): thêm link lạ, số tài khoản hay lời đòi mã thẻ là mẫu cũ chạy lại.
  const co = (t) => ma(t).some((x) => ['FIN_TRANSFER_REQUEST', 'FIN_GIFT_CARD_PAYMENT'].includes(x));
  assert.ok(co(that.replace('https://vtmoney.vn/km', 'http://nap-the-km.example')));
  assert.ok(co('Tặng 20% giá trị thẻ nạp. Bác nạp tiền vào số tài khoản 0123 của em rồi báo em cộng khuyến mại.'));
});

test('tin chỉ đưa mã OTP cho chủ máy thì không báo; thêm lời đòi đưa mã thì báo', () => {
  assert.equal(nhan('123456 la ma OTP kich hoat SPayLater tren App Shopee, co hieu luc trong 5 phut. KHONG CUNG CAP OTP CHO BAT KY AI.'), 'CHUA_THAY');
  assert.ok(ma('123456 la ma OTP kich hoat vi. Bac doc ma cho em de em mo khoa giup.').includes('CRED_OTP_SHARE'));
});

test('link thật của Viettel Money không bị coi là nhái, link cùng kiểu của người khác thì có', () => {
  const { phanTichUrl } = require('../backend/src/analysis/url-analyzer');
  const nhai = (u) => phanTichUrl(u).some((x) => x.id === 'WEB_BRAND_DOMAIN_MISMATCH');
  assert.equal(nhai('https://viettelmoney.go.link/abc'), false);
  assert.equal(nhai('https://viettelmoney-vay.go.link/abc'), true);
  assert.equal(nhai('https://viettelmoney.go.link.example.com/abc'), true);
});

test('"tài khoản thuê bao" không bị đọc thành "hoàn thuế"', () => {
  assert.ok(!ma('Mời quý khách đăng nhập tài khoản thuê bao Internet trên ứng dụng My Viettel.').includes('ID_TAX_BENEFIT_IMPERSONATION'));
});

test('bài cảnh báo thật kể đủ ba phần vẫn không bị báo', () => {
  assert.notEqual(nhan('Công an tỉnh khuyến cáo: đối tượng giả danh cán bộ dân số, hứa hỗ trợ sinh con rồi yêu cầu nộp phí hồ sơ. Người dân không làm theo.'), 'CAO');
});

test('kể bằng lời đời thường (vi, en): vẫn ra "Nguy hiểm cao"', () => {
  for (const t of [
    'Con nhỏ tổng đài nói thẻ sắp bị khoá, kêu má lật mặt sau đọc ba con số nhỏ nhỏ cho nó.',
    'Cậu bên điện lực bảo tải cái áp ngoài kho, xong cậu ấy cầm máy tôi từ xa, con trỏ tự chạy.',
    'Bọn tôi đang giữ con ông. Bỏ hai trăm triệu vào túi đen đặt dưới gốc cây, đi một mình.',
    'A young man on the phone said there was a charge on my card and had me read him the little numbers that popped up.',
    'My screen went red, I rang the number and now the arrow is moving on its own while he asks me to open my banking.',
  ]) assert.equal(nhan(t), 'CAO', t);
});

test('bộ g6 (lời kể, tiếng miền): không tin nguy hiểm nào tụt quá mức đã đo, không tin lành nào thành "Nguy hiểm cao"', () => {
  const ds = fs.readFileSync(path.join(__dirname, '../eval/g6-12-2026/g6-luyen.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const dem = (muc, ra) => ds.filter((m) => m.muc_do === muc && nhan(m.noi_dung) === ra).length;
  assert.ok(dem('CAO', 'CAO') >= 90);
  assert.equal(dem('NGHI_NGO', 'CHUA_THAY'), 0);
  assert.equal(dem('CHUA_THAY', 'CAO'), 0);
  assert.ok(dem('CHUA_THAY', 'NGHI_NGO') <= 9);
});

test('chuyện thường ngày có đủ chữ "đọc số", "trả tiền", "đưa máy" vẫn không bị báo', () => {
  for (const t of [
    "Con trai tôi cài cho tôi cái app xem camera, nó ngồi cạnh bấm hết, tôi chỉ xem thôi",
    "Cháu gái gọi video bảo bà đưa mặt gần vào máy cho cháu nhìn với",
    "Thợ điện quen đến thay cái ổ cắm hỏng, lấy hai trăm nghìn tiền công",
    "Bác sĩ bảo mẹ em mổ xong ổn rồi, chiều mai xuất viện, viện phí bảo hiểm trả tám mươi phần trăm",
    "Bà ơi chiều con qua lấy cái áo với hộp thuốc bà để ở bàn nhé",
    "Cô tổ trưởng đi thu quỹ khuyến học năm mươi nghìn mỗi nhà, có ghi sổ ký tên",
    "Máy tính tự khởi động lại để cập nhật, chờ mười phút là xong",
    "Em bên cửa hàng điện máy, máy lọc nước nhà bác bảo hành xong rồi, bác ra lấy lúc nào cũng được",
    "Mẹ ơi con gửi mẹ ba triệu tiền ăn tháng này rồi nhé, mẹ kiểm tra giúp con",
    "Ông đi khám mắt, bác sĩ bảo nhìn thẳng, chớp mắt rồi quay đầu sang trái",
    "Cháu bị ngã xe xây xát nhẹ thôi, bà đừng lo, cháu về nhà rồi",
    "Sổ tiết kiệm của bà đến hạn, bà ra quầy tất toán rồi gửi lại kỳ mới",
    "Bên em giao gas, bình mới bốn trăm hai mươi nghìn, bác trả tiền mặt cho cháu giao hàng nhé",
    "Đơn hàng của bạn đã giao thành công. Cảm ơn bạn đã mua sắm.",
    "Nhà trường thông báo phụ huynh nộp học phí tháng 1 là 1.200.000đ tại phòng tài vụ trước ngày 10",
    "Họ hàng góp tiền cúng giỗ mỗi nhà năm trăm nghìn, đưa cho bác Cả",
    "Trung tâm tiêm chủng nhắc bé có lịch tiêm mũi 2 ngày 5/1, mang theo sổ tiêm",
    "Hôm nay ra phường làm định danh mức 2, cán bộ chụp ảnh, lấy vân tay, không mất đồng nào",
    "Ứng dụng ngân hàng bắt quét mặt khi chuyển trên mười triệu, tôi tự làm được rồi",
    "Anh Ba cho mượn năm triệu hôm trước, nay anh hỏi, em trả lại anh rồi nhé",
    "Dì gửi con hai triệu đóng tiền trọ rồi, con nhận được chưa",
    "Câu lạc bộ dưỡng sinh tập ở hội trường sáng thứ bảy, miễn phí, các bác mang giày thể thao",
    "Phòng khám hẹn lại sau một tuần, tiền thuốc bốn trăm nghìn trả tại quầy",
    "Xe khách Hoàng Long: vé ngày 27 Tết đã đặt, giá 350.000đ, trả tiền khi lên xe",
    "The man from the gas company came as booked, showed his ID and serviced the boiler. Forty pounds on the usual bill.",
    "My grandson is on the computer fixing the printer, he had me read the numbers on the back of the printer.",
    "The nurse called to say my blood test is fine and to keep taking the tablets.",
    "She said the bus pass office needs a photo and my old card, so I'm going to the counter Tuesday.",
    "They delivered the sofa today, two lads carried it up, I gave them a tenner each.",
    "The bank lady at the branch helped me reset my card, all done in ten minutes.",
    "I paid the plumber three hundred dollars by check after he fixed the sink, he left a receipt.",
    "Your dentist appointment is on Monday at 10am. Reply YES to confirm.",
    "The pharmacist asked my date of birth and gave me the pills, no charge this time.",
    "He's a nice young man from church, he drives me to the shops on Friday.",
    "Your verification code is 482913. Do not share it with anyone.",
    "The electricity company texted that power will be off Thursday 9 to 12 for repairs.",
    "My daughter sent me fifty dollars for my birthday, I put it in the savings.",
    "The roofer we hired gave a written quote for four thousand and starts in March.",
    "Hôm nay có cô bên hội chữ thập đỏ đến nhà hỏi thăm, tặng túi gạo với chai dầu, ngồi nói chuyện một lúc rồi về",
    "Bác vừa gọi tổng đài điện lực, họ nói tối nay cắt điện sửa đường dây đến mười giờ mới có lại",
    "Thằng cháu bảo máy bác đầy bộ nhớ, nó xoá bớt ảnh cho rồi, giờ chạy nhanh hẳn",
    "Nhân viên bưu điện gọi bảo có giấy báo lương hưu, bác ra lấy lúc nào tiện",
    "Tôi quên mật khẩu, con dâu đặt lại cho, nó ghi vào sổ để trong tủ",
    "Bà nội ngã phòng tắm, đưa vào viện chụp phim không gãy xương, giờ nằm nghỉ ở nhà",
    "Cô y tá trạm xá hỏi bác ở với ai, có ai nấu cơm cho không, rồi dặn uống thuốc đúng giờ",
    "Con gửi tiền qua xe khách cho mẹ hai triệu, mai mẹ ra bến lấy nhé, số xe con nhắn sau",
    "Bên nhà thuốc bảo thuốc huyết áp hết hàng, tuần sau có, họ sẽ gọi lại",
    "Họp lớp cấp ba mỗi người đóng năm trăm nghìn, đưa cho Lan thủ quỹ hôm đó luôn",
    "Anh thợ sửa ti vi nói hỏng nguồn, thay hết ba trăm nghìn, tôi đồng ý, anh làm nửa tiếng là xong",
    "Chị bán rau cho nợ mấy hôm, nay tôi trả chị sáu chục nghìn rồi",
    "Bố ơi con đang họp, tí con gọi lại cho bố nhé",
    "Mẹ gửi cho con ảnh cái đơn thuốc để con mua thêm nhé",
    "Ông bạn già rủ đi chùa đầu năm, xe hợp tác xã mỗi người trăm rưỡi",
    "Bảo vệ toà nhà nhắc chuyển xe xuống hầm trước tám giờ tối",
    "Tôi gửi tiết kiệm một trăm triệu ở quầy, cô giao dịch viên đưa sổ có đóng dấu",
    "Con dâu kêu má đưa cái điện thoại nó cài lại cho chữ to dễ đọc",
    "Ngân hàng nhắn thẻ sắp hết hạn, mời ra chi nhánh gần nhất đổi thẻ mới",
    "Shop báo hết size, hoàn tiền vào thẻ của mình trong ba ngày làm việc",
    "Cháu gửi bà ảnh đám cưới chị Hương nè, bà nhìn có đẹp không",
    "Viện phí con đóng rồi mẹ khỏi lo, mai bác sĩ khám lại",
    "Hôm qua có số lạ gọi, tôi không nghe, để cho nó đổ chuông",
    "Tổ hưu trí mời các cụ dự gặp mặt cuối năm, có liên hoan ngọt, không thu tiền",
    "Ông Tư bán lô đất cho người ta, ra công chứng ký giấy hẳn hoi rồi mới nhận tiền",
    "VNPT: Cuoc thang 12 cua quy khach la 220.000d, thanh toan truoc 15/1 tai diem giao dich hoac My VNPT.",
    "Hẹn 9h sáng mai thợ tới lắp điều hoà, công lắp ba trăm rưỡi trả sau khi xong",
    "Con trai chuyển nhầm cho tôi hai lần tiền điện, tôi bảo thôi tháng sau khỏi gửi",
    "Chị Hoa gọi hỏi mượn cái nồi to để làm cỗ, chiều cho cháu qua lấy",
    "Bên bảo hiểm y tế nhắc thẻ hết hạn 31/12, ra đại lý thu ở phường gia hạn",
    "Cô giáo báo cháu sốt, ông ra đón cháu về sớm giúp con",
    "Siêu thị quay số trúng thưởng, tôi được cái chảo, lấy luôn ở quầy dịch vụ",
    "Hội nông dân cho vay vốn nuôi bò, ai cần thì lên xã nộp đơn, có xét duyệt",
    "Đọc báo thấy vàng lên giá, bà đem cái nhẫn ra tiệm bán được chín triệu",
  ]) assert.equal(nhan(t), 'CHUA_THAY', t);
});
