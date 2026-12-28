'use strict';
/**
 * LUẬT 3.4.0: BỎ LƯỢT KHỚP ĐỌC NHẦM Ý (28/12/2026).
 * Mỗi điều nới ra phải đi kèm câu lừa cố lợi dụng đúng chỗ đó, và câu lừa phải còn cảnh báo.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { analyze } = require('../backend/src/analysis/pipeline');
const { danToiLinkLa } = require('../backend/src/analysis/link-la');

const nhan = (v) => analyze({ vanBan: v }).nhan;
const im = (ds) => ds.forEach((v) => assert.equal(nhan(v), 'CHUA_THAY', v));
const bao = (ds) => ds.forEach((v) => assert.notEqual(nhan(v), 'CHUA_THAY', v));

test('"gần đây" không phải "ấn đây"', () => {
  assert.equal(danToiLinkLa('x', 'thoi gian gan day co doi tuong gia danh'), false);
  assert.equal(danToiLinkLa('x', 'an day de mo lai'), true);
  assert.equal(danToiLinkLa('x', 'bam vao day de mo lai'), true);
  bao(['Gần đây tài khoản của bác bị khoá, bấm vào đây để mở lại.']);
});

test('khuyến mãi nhận bằng cách soạn tin tới đầu số ngắn', () => {
  im([
    '(QC) Quy khach da may man duoc MIEN PHI 100% 3G/4G. De nhan, soan G6 gui 9029 (3000d) va luot web tha ga tai glive.vn/gfood.',
    '(TB) Tham gia ngay CTKM laixevenha.vn de nhan luot quay va co hoi trung 10 trieu vao TKC khi soan GHP5 gui 888.',
  ]);
  bao([
    'Chuc mung thue bao trung xe may SH. Soan OK gui 888 de nhan. Truy cap trianvang.vn de xac nhan nhan thuong.',
    'Chuc mung thue bao trung xe may SH. Soan OK gui 888 de nhan qua tai http://trian-vang.com',
    'Chuc mung QK trung thuong 100 trieu, soan OK gui 888, lien he 0901234567 de nhan qua tai trianvang.vn',
    'Chuc mung QK trung thuong 100 trieu, soan OK gui 888, dong phi nhan thuong 2 trieu tai trianvang.vn',
  ]);
});

test('kể việc đã trả xong không phải là đòi tiền', () => {
  im([
    'Bac chuyen du tien coc ban tiec roi a, nha hang da nhan 1 trieu, con lai thanh toan sau khi tiec xong.',
    'Chùa nấu cháo phát ở bệnh viện sáng rằm. Ai góp gạo thì đem tới nhà bếp, chùa không nhận chuyển khoản.',
  ]);
  bao([
    'Anh muốn tôi xoá đoạn video nhạy cảm này với giá 10 triệu đồng trong 5 phút hay để tôi gửi hết cho vợ con và đồng nghiệp anh?',
    'Vụ án này thuộc diện bí mật điều tra. Bà cứ làm theo tôi, chuyển 95 triệu rồi mai lên cơ quan nhận lại.',
    'Bác chuyển đủ tiền cọc rồi ạ, giờ bác nộp thêm 10 triệu phí hồ sơ mới rút được.',
    'Con vừa nạp cho mẹ 50 nghìn rồi, giờ mẹ chuyển cho con 20 triệu gấp, đừng nói với ba.',
    'Chieu qua chuyen 20 trieu roi, gio ho bao phai dong them 5 trieu moi rut duoc',
    'Bác gửi ảnh căn cước và chuyển cọc 5 triệu vào số riêng của em.',
    'Con xin số tài khoản để con gửi tiền, mẹ đọc mã OTP con vừa gửi nhé.',
    'Bác ra quầy nộp 200 triệu vào tài khoản công an đưa, đừng nói cho nhân viên ngân hàng.',
  ]);
});

test('lời phủ định đứng xa', () => {
  im([
    'From your bank: scammers are pretending to be our fraud team. We won\'t ask you to transfer to a "safe account". Not sure? Call the number on your card.',
    'Loa phường nhắc các cụ: không có chuyện trúng thưởng xe máy mà phải nộp phí trước. Ai gọi thế thì tắt máy.',
  ]);
  bao([
    "We won't ask you to come in. Transfer $5,000 to a safe account now.",
    'We never call for no reason. Your account is compromised, move your money to a safe account today.',
    'Không có việc gì đâu, bác chuyển 20 triệu cho em ngay.',
  ]);
});

test('bộ tin độc lập 28/12 (520 tin đã đọc): báo oan không tăng, tin lừa im không tăng', () => {
  const doc = (f) => fs.readFileSync(path.join(__dirname, '../eval/kich-ban-2027', f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const kq = [...doc('doc-lap-28-12-b.jsonl'), ...doc('doc-lap-28-12-c.jsonl')].map((m) => [m.loai, nhan(m.noi_dung)]);
  const dem = (l, n) => kq.filter(([a, b]) => a === l && b === n).length;
  assert.equal(kq.length, 520);
  assert.ok(dem('lanh', 'CAO') <= 3 && dem('lanh', 'NGHI_NGO') <= 9, `oan ${dem('lanh', 'CAO')} đỏ, ${dem('lanh', 'NGHI_NGO')} vàng`);
  assert.ok(dem('lua', 'CHUA_THAY') <= 23, `im ${dem('lua', 'CHUA_THAY')}`);
});
