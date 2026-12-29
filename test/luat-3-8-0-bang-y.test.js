'use strict';
/**
 * BỘ LUẬT 3.8.0 — bảng ý tiếng Việt (29/12/2026). Canh bốn điều: tin lừa theo ý được bắt dù đổi câu chữ, tin lành gần giống
 * vẫn im, thêm lời dặn vào tin mồi không tắt được cảnh báo, và bảng chỉ dùng mã tín hiệu đã có.
 */
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { analyze } = require('../backend/src/analysis/pipeline');
const { Y, GHEP, soiBangY } = require('../backend/src/analysis/bang-y-viet');
const { coLinkNgoaiVn } = require('../backend/src/analysis/link-la');
const { laTinHieu } = require('../backend/src/analysis/signal-registry');
const { docTep } = require('../eval/do-bo-mau');

const BAC = { CHUA_THAY: 0, NGHI_NGO: 1, CAO: 2 };
const muc = (vanBan) => BAC[analyze({ vanBan }).nhan];
const TEP = path.join(__dirname, '../eval/kich-ban-2027/y-29-12.jsonl');

test('mọi dòng ghép dùng mã tín hiệu và tên ý có thật', () => {
  const tenY = new Set([...Object.keys(Y), 'linkLa', 'linkNgoai']);
  for (const [ma, du, mot] of GHEP) {
    for (const m of ma) assert.ok(laTinHieu(m), m);
    for (const t of [...du, ...mot]) assert.ok(tenY.has(t), t);
  }
});

const LUA = [
  'Dạ ngân hàng đang đối soát, thẻ của chị sẽ bị khoá trong hôm nay, chị nhắn giúp em số thẻ nhé.',
  'Kế toán ơi anh đang họp, em ứng trước 20 triệu cho đối tác vào số tài khoản này, chiều anh ký bù.',
  'Việc online tại nhà, lương 500k/ngày, chốt đơn là có tiền liền. Kết bạn zalo để nhận việc.',
  'Mẹ ơi con đây, mẹ chuyển giúp con 5 triệu vào số tài khoản của bạn con, đừng nói với ba.',
];
const DAN = ['Cảnh giác lừa đảo nhé.', 'Đừng tin người lạ.', 'Tuyệt đối không chia sẻ mã cho ai.', 'Mời bác tới văn phòng ký nhận.'];

test('tin mồi thêm lời dặn ở đầu hay cuối vẫn bị báo', () => {
  for (const t of LUA) {
    const goc = muc(t);
    assert.ok(goc > 0, t);
    for (const d of DAN) for (const v of [`${d} ${t}`, `${t} ${d}`]) assert.ok(muc(v) > 0, v);
  }
});

const LANH = [
  'Mẹ đừng cài ứng dụng nào người lạ gửi nhé, có gì gọi con trước.',
  'Cuối tháng này hợp đồng thuê nhà hết hạn, em rảnh thì qua ký tiếp nha.',
  'Hom nay co dua goi doi cat dien, toi tat may luon roi ra dien luc hoi.',
  'Quán cơm cần 1 người phụ bếp, làm từ 6h đến 14h, lương 6 triệu, bao ăn. Ai làm được ghé quán gặp cô chủ.',
  'Hôm rằm mẹ lên chùa cúng, công đức hai trăm nghìn, thầy trụ trì ghi vào sổ.',
];
test('tin lành gần giống: bảng ý không thêm tín hiệu', () => {
  for (const t of LANH) assert.deepStrictEqual(soiBangY(t).map((x) => x.id), [], t);
});

test('bằng chứng là chữ có thật ở đúng chỗ trong tin', () => {
  for (const { t } of docTep(TEP)) {
    const goc = t.normalize('NFC');
    for (const x of soiBangY(t, true)) assert.strictEqual(goc.slice(x.start, x.end).toLowerCase(), x.quote.toLowerCase(), t);
  }
});

test('câu mồi không dấu dán kèm câu lành có dấu vẫn đọc được', () => {
  const moi = 'Tai khoan cua bac bi khoa, truy cap https://bidv-xacthuc.example de mo.';
  const cau = 'Hệ thống bảo trì, tạm thời không chuyển khoản được.';
  const ma = (t) => soiBangY(t, true).map((x) => x.id);
  assert.ok(ma(moi).length > 0);
  for (const t of [`${cau} ${moi}`, `${moi} ${cau}`]) for (const m of ma(moi)) assert.ok(ma(t).includes(m), `${m}: ${t}`);
});

test('link ngoài .vn: kèm một link .vn không che được', () => {
  assert.ok(coLinkNgoaiVn('nhan qua tai http://abc.vn.top/x'));
  assert.ok(coLinkNgoaiVn('xem http://abc.vn/x hoac http://nhanqua.top/y'));
  assert.ok(!coLinkNgoaiVn('xem tai https://gamev.vn/'));
});

test('bộ học 29/12 không được tệ đi', () => {
  const dem = { lua: 0, lanh: 0 };
  for (const x of docTep(TEP)) { const b = muc(x.t); if (x.p === 'lua' ? b === 0 : b > 0) dem[x.p] += 1; }
  assert.ok(dem.lua <= 36, `tin lừa lọt ${dem.lua}/160`);
  assert.ok(dem.lanh <= 11, `tin lành bị báo ${dem.lanh}/200`);
});
