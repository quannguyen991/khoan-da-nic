'use strict';
/**
 * BẢN TIN LỪA ĐẢO (29/12/2026). Thêm nguồn báo, bỏ tin lạc đề và chia tin theo thủ đoạn.
 * Các tiêu đề lạc đề dưới đây lấy từ đúng lượt đọc thật ngày 29/12, lúc chúng còn lọt vào mục tin.
 */
const test = require('node:test');
const assert = require('node:assert');
const { phanLoaiTin, locBanTin, NHOM_TIN } = require('../backend/src/ban-tin');
const { NGUON, NGUON_EN, layTinMoi } = require('../backend/src/tin-lua-dao');

const BAY_GIO = Date.parse('2026-12-29T12:00:00+07:00');
const tin = (tieuDe, them = {}) => ({ tieuDe, tomTat: '', lienKet: `https://bao.vn/${encodeURIComponent(tieuDe)}`, nguon: 'Báo thử', luc: BAY_GIO - 3600_000, ...them });
const loc = (ds, lang = 'vi') => locBanTin(ds, { lang, bayGio: BAY_GIO }).map((x) => x.tieuDe);

test('tin lạc đề không vào bản tin', () => {
  for (const t of [
    'Diễn viên được tại ngoại, tài khoản ngân hàng không còn tiền',
    'Tài xế trả lại gần 4,5 tỉ đồng bị chuyển khoản nhầm',
    'Lộ thủ đoạn giúp Cây xanh trúng thầu gần 4.000 tỷ đồng',
    'Vụ chiếm đoạt con dấu tại đại học: Vợ không có thẩm quyền bãi nhiệm chồng',
    'Ngân hàng tăng phí duy trì tài khoản từ tháng sau',
    'Giá lúa hôm nay tăng nhẹ tại Đồng bằng sông Cửu Long',
    'Tỉnh táo với chiêu trò mượn gió bẻ măng',
    'Thủ đoạn trốn hơn 600 tỷ tiền thuế của nữ đại gia tại loạt dự án',
    'Gần 800 hồ sơ quan trắc môi trường bị làm sai lệch, giả mạo',
    'Em bị bắt oan do anh trai mạo danh để dụ tình, hiếp dâm',
  ]) assert.deepStrictEqual(loc([tin(t)]), [], t);
});

test('tin lừa đảo thật vẫn giữ, kể cả bài không có chữ "lừa đảo"', () => {
  for (const t of [
    'Người đàn ông suýt bị lừa tiền khi mua xe máy qua mạng xã hội',
    'Giả làm dịch vụ đáo hạn ngân hàng để chiếm đoạt 6,7 tỷ đồng',
    'Cảnh báo mã độc giả dạng phim truyền hình nhắm vào người dùng Windows',
    'Giả shipper gọi báo chuyển nhầm hội viên trừ tiền hàng tháng',
    'Chiêu trò chạm NFC đọc trộm dữ liệu thẻ để rút tiền',
    'Cảnh giác chiêu bắt cóc online ép sinh viên gọi tiền chuộc',
    'Công an cảnh báo thủ đoạn mạo danh nhân viên điện lực',
  ]) assert.deepStrictEqual(loc([tin(t)]), [t], t);
});

test('chia đúng nhóm thủ đoạn', () => {
  for (const [t, nhom] of [
    ['Công an cảnh báo thủ đoạn giả danh cán bộ tòa án gọi điện', 'gia_danh'],
    ['Sập bẫy đầu tư tiền ảo, mất hơn 2 tỷ đồng', 'dau_tu'],
    ['Cảnh báo lừa đảo tuyển cộng tác viên việc nhẹ lương cao', 'dau_tu'],
    ['Bẫy lừa tình cảm qua ứng dụng hẹn hò', 'tinh_cam'],
    ['Mã độc giả ứng dụng thuế đánh cắp tài khoản ngân hàng', 'cong_nghe'],
    ['Đặt cọc vé máy bay Tết rồi bị lừa', 'mua_ban'],
    ['Không đọc mã OTP cho người lạ, tránh mất tiền trong tài khoản ngân hàng', 'ngan_hang'],
    ['Lừa đảo người cao tuổi ở quê', 'khac'],
    ['Mở phòng khám đông y lừa đảo hàng trăm người', 'suc_khoe'],
    ['Thuê người giả chủ đất, lừa đảo bằng sổ đỏ giả', 'nha_dat'],
    ['Cảnh giác chiêu "xem phim ngắn nhận thưởng" để lừa đảo', 'dau_tu'],
    ['Cảnh báo lừa đảo bán vé xe dịp Tết', 'mua_ban'],
  ]) {
    assert.strictEqual(phanLoaiTin(tin(t), 'vi').nhom, nhom, t);
    assert.ok(NHOM_TIN.includes(nhom));
  }
  assert.strictEqual(phanLoaiTin(tin('New toll scam texts target drivers'), 'en').nhom, 'mua_ban');
  assert.strictEqual(phanLoaiTin(tin('Scammers impersonate police officers on the phone'), 'en').nhom, 'gia_danh');
});

test('đánh dấu bài chỉ cách nhận ra thủ đoạn, khác bài đưa tin vụ án', () => {
  assert.strictEqual(phanLoaiTin(tin('Công an cảnh báo chiêu lừa nhận quà tri ân'), 'vi').canhBao, true);
  assert.strictEqual(phanLoaiTin(tin('Khởi tố nhóm lừa đảo chiếm đoạt tài sản'), 'vi').canhBao, false);
});

test('một vụ được nhiều báo đăng gần như cùng tiêu đề thì chỉ giữ một bài', () => {
  const a = 'Giả làm dịch vụ đáo hạn ngân hàng, người phụ nữ chiếm đoạt 6,7 tỷ đồng';
  const b = 'Người phụ nữ giả làm dịch vụ đáo hạn ngân hàng để chiếm đoạt 6,7 tỷ đồng';
  const c = 'Cảnh báo thủ đoạn giả làm nhân viên ngân hàng gọi điện xin mã OTP';
  assert.deepStrictEqual(loc([tin(a), tin(b, { nguon: 'Báo khác' }), tin(c)]), [a, c]);
});

test('tin cũ quá 60 ngày bị bỏ, tin không ghi ngày vẫn giữ', () => {
  const cu = tin('Cảnh báo lừa đảo qua điện thoại', { luc: BAY_GIO - 61 * 86400_000 });
  const khongNgay = tin('Cảnh báo lừa đảo qua tin nhắn', { luc: null });
  assert.deepStrictEqual(loc([cu, khongNgay]), [khongNgay.tieuDe]);
});

test('có thêm nguồn, mỗi nguồn đủ tên và địa chỉ https, không trùng', () => {
  assert.ok(NGUON.length >= 40, `VN còn ${NGUON.length}`);
  assert.ok(NGUON_EN.length >= 21, `EN còn ${NGUON_EN.length}`);
  for (const ds of [NGUON, NGUON_EN]) {
    for (const n of ds) assert.ok(n.ten && n.rss.startsWith('https://') && n.sourceUrl.startsWith('https://'), n.ten);
    assert.strictEqual(new Set(ds.map((n) => n.rss)).size, ds.length, 'có địa chỉ lặp');
    assert.strictEqual(new Set(ds.map((n) => n.ten)).size, ds.length, 'có tên lặp');
  }
});

test('layTinMoi trả tới 90 tin, mỗi tin có nhóm, và nói rõ đọc được mấy nguồn', async () => {
  const muc = Array.from({ length: 120 }, (_, i) => `<item><title>Cảnh báo lừa đảo mã h${i} k${i} n${i} qua điện thoại</title><link>https://bao.vn/${i}</link><pubDate>${new Date().toUTCString()}</pubDate></item>`).join('');
  const fetchFn = async (url) => (String(url).includes('hong')
    ? new Response('', { status: 500 })
    : new Response(`<rss><channel>${muc}</channel></rss>`, { status: 200 }));
  const d = await layTinMoi('vi', { fetchFn, nguonTuyChon: [{ ten: 'A', rss: 'https://a.vn/rss', loai: 'bao_chi' }, { ten: 'B', rss: 'https://hong.vn/rss', loai: 'bao_chi' }] });
  assert.strictEqual(d.tin.length, 90);
  assert.ok(d.tin.every((x) => NHOM_TIN.includes(x.nhom) && typeof x.canhBao === 'boolean'));
  assert.deepStrictEqual([d.soNguon, d.soNguonDoc], [2, 1]);
});
