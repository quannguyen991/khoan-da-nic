'use strict';
/** Phase 3 (27/12/2026): thanh trượt, màn cấp cứu, việc hằng ngày, ô tiện ích Android. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const GOC = path.join(__dirname, '..');
const doc = (p) => fs.readFileSync(path.join(GOC, p), 'utf8');
function nap(tep) {
  const { outputFiles } = require('esbuild').buildSync({ entryPoints: [path.join(GOC, tep)], bundle: true, format: 'cjs', platform: 'node', write: false, logLevel: 'silent' });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', outputFiles[0].text)(m, m.exports, require);
  return m.exports;
}
const CHU = nap('src/catalog-tien-ich.ts');
const { SO_CONG_ICH, duongGoi } = nap('src/data/tong-dai-cong-ich.ts');
const { CHUYEN, soTieng, TRAN_TIENG, TOC_DO_RADIO } = nap('src/data/radio-khoan-da.ts');
const { kiemQuangCao } = nap('src/lib/kiem-quang-cao.ts');
const { locDanhBa } = nap('src/lib/danh-ba-ngan-hang.ts');

const moiCau = () => {
  const ra = [];
  for (const [bang, o] of Object.entries(CHU)) if (o && typeof o === 'object') for (const [ma, x] of Object.entries(o)) ra.push([`${bang}.${ma}`, x]);
  for (const ch of CHUYEN) { ra.push([ch.ma, ch.ten]); ra.push([ch.ma, ch.noiDung]); }
  for (const s of SO_CONG_ICH) { ra.push([s.ma, s.ten]); ra.push([s.ma, s.viec]); }
  return ra;
};

test('mọi câu có đủ hai ngôn ngữ và không có câu §11 cấm', () => {
  const ds = moiCau();
  assert.ok(ds.length > 100);
  const CAM = [
    /lấy lại được (tiền|100)/i, /chắc chắn lấy lại/i, /hoàn thiện 100/i, /đã gửi cho/i, /đã đọc và hiểu/i,
    /sao (bác )?lại tin/i, /bác đã sai/i, /người già dễ/i, /giờ vàng/i, /giao dịch an toàn/i, /golden hour/i,
    /\bsafe\b/i, /old people/i, /WCAG/i, /điểm thưởng|chuỗi ngày|streak/i,
  ];
  for (const [ten, x] of ds) {
    assert.ok(x.vi?.trim() && x.en?.trim(), `${ten} thiếu một ngôn ngữ`);
    for (const re of CAM) for (const cau of [x.vi, x.en]) {
      // Câu chuyện nói tới KẺ LỪA hứa lấy lại tiền là lời cảnh báo, không phải app hứa.
      if (/lấy lại/.test(re.source) && /(lừa|luật sư|hứa)/.test(cau)) continue;
      assert.ok(!re.test(cau), `${ten}: "${cau}" khớp ${re}`);
    }
  }
});

test('"an toàn" chỉ xuất hiện trong tên Cục An toàn thực phẩm', () => {
  for (const [ten, x] of moiCau()) assert.ok(!/an toàn/i.test(x.vi.replace(/Cục An toàn thực phẩm/g, '')), ten);
});

test('số công ích khớp tài liệu kiểm nguồn, số chưa xác nhận thì không có mặt', () => {
  const tl = doc('docs/KIEM-SO-TONG-DAI-28-12-2026.md').replace(/[\s()]/g, '');
  for (const s of SO_CONG_ICH) assert.ok(tl.includes(s.so.replace(/\s/g, '')), `${s.so} không có trong tài liệu`);
  const app = ['src/data/tong-dai-cong-ich.ts', 'src/catalog-tien-ich.ts', 'src/components/CapCuu60Phut.tsx', 'src/components/TienIchHangNgay.tsx']
    .map((p) => doc(p).replace(/\/\*[\s\S]*?\*\//g, '')).join('\n');
  assert.ok(!/069[.\s]?219|1900 1288|nghidinh15|KHOATHE SOCMND/.test(app));
  assert.strictEqual(duongGoi(SO_CONG_ICH.find((s) => s.so === '5656')), 'sms:5656?body=LD%20');
  assert.strictEqual(duongGoi({ so: '1900 9068', kieu: 'goi' }), 'tel:19009068');
});

test('màn cấp cứu không tự viết số ngân hàng, chỉ lấy từ danh bạ đã duyệt', () => {
  const m = doc('src/components/CapCuu60Phut.tsx');
  assert.match(m, /<DanhSachSoNganHang/);
  assert.ok(!/1[89]00/.test(m));
  assert.ok(!/fetch\(|setTimeout|setInterval/.test(m), 'không gọi mạng, không tự đóng');
  assert.match(doc('public/sw.js'), /'\/config\/support-directory\.json'/);
  assert.match(doc('src/App.tsx'), /view === 'cap_cuu_60' && <CapCuu60Phut/);
  assert.ok(!/import\('\.\/components\/CapCuu60Phut'\)/.test(doc('src/App.tsx')), 'màn cấp cứu không được tải trễ');
});

test('khiên chờ 24 giờ nói đủ hai điều kiện và nói thật điều chưa biết', () => {
  const o = CHU.CAP_CUU;
  assert.match(o.KH_KHI_NAO.vi, /đủ hai điều/);
  assert.match(o.KH_LA_GI.vi, /Trước ngày 1\/3\/2027/);
  assert.match(o.KH_CHUA_BIET.vi, /không biết/);
  for (const x of Object.values(o)) assert.ok(!/mọi (giao dịch|khoản).*24 giờ/.test(x.vi));
});

test('radio: dưới 60 giây theo ước tính 4 tiếng mỗi giây, đọc ở 0,85', () => {
  assert.strictEqual(TOC_DO_RADIO, 0.85);
  assert.ok(CHUYEN.length >= 4);
  for (const ch of CHUYEN) assert.ok(soTieng(`${ch.ten.vi} ${ch.noiDung.vi}`) <= TRAN_TIENG, `${ch.ma}: ${soTieng(`${ch.ten.vi} ${ch.noiDung.vi}`)}`);
  assert.match(CHU.TIEN_ICH.RD_GIOI_THIEU.vi, /không phải vụ việc có thật/);
});

test('quảng cáo thuốc: bắt câu cần xem lại, không báo oan lời khuyên đúng', () => {
  const d = (s) => kiemQuangCao(s).dau;
  assert.deepStrictEqual(d('Viên uống thảo dược chữa khỏi 100% tiểu đường, ngừng thuốc bệnh viện sau 7 ngày').sort(), ['D_CHUA_KHOI', 'D_NGUNG_THUOC', 'D_THIEU_CAU']);
  assert.ok(d('Giáo sư đầu ngành tiết lộ bí quyết, chỉ còn 5 hộp, chuyển khoản trước giữ chỗ').join().includes('D_BAC_SI,D_GIUC,D_COC'));
  assert.ok(d('Bác bỏ thuốc huyết áp đi, uống cái này').includes('D_NGUNG_THUOC'));
  assert.deepStrictEqual(d('Bác đừng tự ý bỏ thuốc, dùng thuốc theo chỉ định của bác sĩ.'), []);
  assert.deepStrictEqual(d('Nên bỏ thuốc lá để tốt cho phổi.'), []);
  assert.deepStrictEqual(d('Thực phẩm bảo vệ sức khỏe. Thực phẩm này không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.'), []);
  for (const s of ['', 'xin chào', 'chữa khỏi hẳn']) assert.strictEqual(kiemQuangCao(s).chuaKiem.length, 3, '§4.3: luôn khai phần chưa kiểm');
  assert.ok(!('nhan' in kiemQuangCao('x')), 'không được thành bộ luật thứ hai');
});

test('tin khoá thẻ chỉ hiện khi có người duyệt riêng và nguồn của chính ngân hàng', () => {
  const { duyetTinKhoa } = require('../scripts/duyet-so-ngan-hang');
  const tho = JSON.parse(doc('public/config/support-directory.json'));
  const url = 'https://www.vietcombank.com.vn/canh-bao';
  const moi = duyetTinKhoa(tho, 'vn-vietcombank', 'the', 'vcb kt  toanbo', '6167', 'nguoi thu', '2026-12-27', url);
  const vcb = (x) => locDanhBa(x).find((m) => m.id === 'vn-vietcombank');
  assert.deepStrictEqual(vcb(moi).tinKhoa, [{ khoa: 'the', cuPhap: 'VCB KT TOANBO', guiToi: '6167' }]);
  assert.throws(() => duyetTinKhoa(tho, 'vn-vietcombank', 'the', 'VCB KT TOANBO', '6167', '', '2026-12-27', url), /THIEU_NGUOI_DUYET/);
  assert.throws(() => duyetTinKhoa(tho, 'vn-vietcombank', 'the', 'VCB KT TOANBO', '6167', 'a', '2026-12-27', 'https://trang-la.com'), /MUC_KHONG_HOP_LE/);
  assert.throws(() => duyetTinKhoa(tho, 'vn-vietcombank', 'ca_hai', 'VCB KT TOANBO', '6167', 'a', '2026-12-27', url), /KHOA_GI/);
  const chuaDuyet = structuredClone(moi);
  chuaDuyet.institutions.find((m) => m.id === 'vn-vietcombank').tinNhanKhoa[0].reviewedBy = '';
  assert.deepStrictEqual(vcb(chuaDuyet).tinKhoa, []);
});

test('thanh trượt có đường không cần kéo, và không bao giờ khoá lối ra', () => {
  const m = doc('src/components/ThanhTruotXacNhan.tsx');
  assert.match(m, /role="slider"/); assert.match(m, /ArrowRight/); assert.match(m, /bamNac/);
  assert.ok(!/setTimeout|setInterval/.test(m));
  assert.match(m, /onClick=\{onThoi\}/);
  assert.ok(!/ThanhTruot|BaBuoc/.test(doc('src/App.tsx')), 'lối "Tôi ổn" ở màn cảnh báo phải là nút một chạm');
});

test('ô tiện ích Android: ba nút, đích có thật, không thêm quyền', () => {
  const j = doc('android/app/src/main/java/vn/khoanda/app/TienIch4x2.java');
  const dich = [...j.matchAll(/khoanda:\/\/loi-tat\/([a-z-]+)/g)].map((m) => m[1]);
  assert.strictEqual(dich.length, 3);
  for (const d of dich) assert.ok(doc('src/App.tsx').includes(`d.loiTat === '${d}'`), `App chưa bắt "${d}"`);
  const mf = doc('android/app/src/main/AndroidManifest.xml').replace(/<!--[\s\S]*?-->/g, '');
  assert.match(mf, /\.TienIch4x2/);
  for (const q of ['READ_MEDIA_IMAGES', 'READ_SMS', 'READ_CALL_LOG', 'QUERY_ALL_PACKAGES', 'REQUEST_INSTALL_PACKAGES', 'USE_FULL_SCREEN_INTENT', 'BIND_ACCESSIBILITY_SERVICE']) assert.ok(!mf.includes(q), q);
  assert.match(doc('android/app/src/main/res/xml/tien_ich_4x2.xml'), /updatePeriodMillis="0"/);
  for (const v of ['values', 'values-en']) for (const n of ['ten', 'mo_ta', 'quet', 'ke', 'kiem']) assert.match(doc(`android/app/src/main/res/${v}/strings.xml`), new RegExp(`name="tien_ich_${n}"`));
});
