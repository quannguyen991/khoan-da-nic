'use strict';
/** PHA 2 · 28/12/2026 — thương hiệu mới, hosting dùng chung, mạo danh trong đường dẫn, chữ giả hình. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { phanTichUrl, trichUrl, TEN_MIEN_CHINH_CHU } = require('../backend/src/analysis/url-analyzer');
const { laChinhThuc } = require('../backend/src/analysis/link-la');
const { analyze } = require('../backend/src/analysis/pipeline');

const ma = (t) => phanTichUrl(t).map((s) => s.id);
const nhai = (t) => ma(t).includes('WEB_BRAND_DOMAIN_MISMATCH');

test('tên miền mang tên thương hiệu mới mà không phải của họ', () => {
  for (const u of ['https://eximbank-vn.com', 'https://pvcombank-khuyenmai.net', 'https://namabank.top/login', 'https://baca-bank.xyz',
    'https://zalo-xacminh.top', 'https://vnpt-dangnhap.com/login', 'https://viettel-nhanqua.xyz', 'https://mobifone.click/doi-qua',
    'https://timo-login.com', 'https://grab-trungthuong.top', 'https://lazada-hoantien.com', 'https://sawaco-thanhtoan.com', 'https://baoviet.icu',
    'https://be-dangnhap.top', 'https://xanhsm-taixe.com', 'https://tiktokshop-vn.net', 'https://prudential-hoantien.xyz']) assert.ok(nhai(u), u);
});

test('trang thật của thương hiệu, và trang lành trùng chữ, không bị gọi là nhái', () => {
  const that = [...TEN_MIEN_CHINH_CHU.map((d) => `https://${d}/dang-nhap`), 'https://id.zalo.me/account/login', 'https://cskh.cpc.vn/dang-nhap', 'https://cskh.evnhcmc.vn/tracuu',
    'https://www.grab.com/vn/', 'https://greensm.com', 'https://seller-vn.tiktok.com/account/login', 'https://cskh.npc.com.vn/dang-nhap'];
  const lanh = ['https://bebe.vn', 'https://www.cakeshop.vn', 'https://tiembanhcake.com.vn', 'https://aeonmall.com.vn', 'https://daoviet.vn', 'https://cucumber.com',
    'https://viettelstore.vn/dien-thoai', 'https://manulife.com', 'https://www.tiktok.com/@a/video/1', 'https://best-express.vn', 'https://labe.vn', 'https://myviettel.go.link/1sXhJ?a=dang-nhap', 'https://mymobifone.page.link/dang-nhap'];
  for (const u of [...that, ...lanh]) assert.ok(!nhai(u), `${u} bị gọi là nhái`);
});

test('mạo danh nằm trong đường dẫn', () => {
  for (const u of ['https://tenmienla.xyz/vietcombank/login', 'https://abc.ladipage.vn/vneid-xac-thuc', 'https://sites.google.com/view/dichvucong/dang-nhap',
    'https://hotro24h.com/bidv/xac-minh', 'https://hotro24h.com/vietcombank-xac-minh', 'http://103.1.2.3/vietinbank/login.php', 'https://a.top/?bank=techcombank&act=verify', 'https://abc.github.io/zalo/login']) assert.ok(nhai(u), u);
});

test('bài báo, cổng thanh toán và đăng nhập hộ có tên thương hiệu trong đường dẫn thì im', () => {
  for (const u of ['https://vnexpress.net/vietcombank-huong-dan-khach-hang-xac-thuc-sinh-trac-hoc-4761234.html', 'https://tuoitre.vn/canh-bao-gia-mao-vneid-de-lua-dao-20261201.htm',
    'https://shop.vn/thanh-toan/momo/verify', 'https://shop.vn/auth/facebook/login', 'https://abc.gov.vn/vneid/dang-nhap', 'https://thuvienphapluat.vn/vneid/huong-dan-dang-nhap.html',
    'https://hoctienganh.vn/apple/vocabulary', 'https://github.com/abc/vietcombank']) assert.ok(!nhai(u), `${u} bị gọi là nhái`);
});

test('hosting dùng chung không được coi là trang chính thức', () => {
  assert.equal(laChinhThuc('sites.google.com'), false);
  assert.equal(laChinhThuc('docs.google.com'), true);
  // Hồi quy: tin tuyển dụng lừa "zalo.me/0912…" từng bị hạ mức vì zalo.me được coi là nơi chính thức.
  for (const h of ['zalo.me', 'www.tiktok.com']) assert.equal(laChinhThuc(h), false, h);
  for (const h of ['vietcombank.ladipage.vn', 'bidv.trycloudflare.com', 'vneid.notion.site', 'agribank.my.canva.site', 'mbbank.up.railway.app', 'acb.onrender.com'])
    assert.ok(nhai(`https://${h}`), h);
});

test('link rút gọn mới, kể cả nhận theo cả tên máy hoặc theo đường dẫn', () => {
  for (const u of ['https://rutgon.com.vn/a1', 'https://s.shopee.vn/x9', 'https://vn.shp.ee/abc', 'https://linktr.ee/ai-do', 'https://beacons.ai/abc', 'https://forms.gle/abc', 'https://zalo.me/s/12345/'])
    assert.ok(ma(u).includes('WEB_SHORTENER_REDIRECT'), u);
  assert.ok(!ma('https://shopee.vn/ao-khoac').includes('WEB_SHORTENER_REDIRECT'));
  assert.ok(!ma('https://zalo.me/0912345678').includes('WEB_SHORTENER_REDIRECT'));
});

test('chữ hệ khác giả hình ngay trên tên miền trần', () => {
  for (const u of ['vietсombank.com.vn', 'vao biԁv.com.vn ngay', 'mbbаnk.com.vn/login', 'vіetinbank.vn']) {
    assert.ok(trichUrl(u).length > 0, `${u} không được nhận là link`);
    assert.ok(nhai(u), u);
  }
  for (const t of ['Con ăn cơm xong.Mai con về nhé', 'Bác khoẻ không ạ.Cháu chào bác', 'Привет.Как дела', 'giá 2.500.000đ/tháng', 'Đ/c Nguyễn Văn Á.Bình'])
    assert.deepEqual(ma(t), [], t);
});

test('thêm lưới chỉ làm tăng cảnh giác trên cả câu tin nhắn', () => {
  const lua = analyze({ vanBan: 'Tài khoản của bạn sắp bị khoá, đăng nhập ngay https://abc.ladipage.vn/vietcombank/login để xác minh' });
  assert.notEqual(lua.riskLabel, 'NO_SIGNS_FOUND');
  const lanh = analyze({ vanBan: 'Hoá đơn tiền điện tháng 12 của bà đã có, xem tại https://cskh.evnhcmc.vn/tracuu' });
  assert.equal(lanh.riskLabel, 'NO_SIGNS_FOUND');
});
