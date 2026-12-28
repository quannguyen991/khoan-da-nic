'use strict';
/**
 * LUẬT 2.0.0 — TIN MỒI, LINK DÁN RIÊNG, HAI MÀN DỮ LIỆU CỦA BÁC (23/12/2026). Chỉ luật cứng, không AI.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const { analyze } = require('../backend/src/analysis/pipeline');
const { danToiLinkLa, chiCoLinkChinhThuc, chiLaLinkHoacSo } = require('../backend/src/analysis/link-la');
const { detectLanguage } = require('../backend/src/analysis/context-builder');
const { SIGNALS } = require('../backend/src/analysis/signal-registry');
const { MA_BUOC } = require('../backend/src/kich-ban-di-tiep');

const GOC = path.join(__dirname, '..');
const RA = path.join(GOC, 'node_modules', '.goi-test-vong-tron');
function goi(rel, ten) {
  const esbuild = require(path.join(GOC, 'node_modules', 'esbuild'));
  fs.mkdirSync(RA, { recursive: true });
  const ra = path.join(RA, ten);
  esbuild.buildSync({ entryPoints: [path.join(GOC, rel)], bundle: true, format: 'cjs', platform: 'node', outfile: ra, absWorkingDir: GOC, logLevel: 'silent', external: ['react', 'lucide-react'], jsx: 'automatic' });
  return require(ra);
}
const C = goi('src/catalog.ts', 'tin-moi-catalog.cjs');
const SAU = {
  WEB_LINK_LURE: 'dan_vao_link_la', MAN_TOO_GOOD_OFFER: 'chao_moi_qua_tot', MAN_COLD_APPROACH: 'nguoi_la_lam_quen',
  FIN_UNORDERED_PARCEL: 'hang_khong_dat', FIN_RECEIPT_SCREENSHOT: 'bien_lai_gia', FIN_CHARITY_PLEA: 'keu_goi_tu_thien',
};
const kq = (vanBan) => analyze({ vanBan });

test('tin mồi (vi, en): ra Nghi ngờ, không báo đỏ', () => {
  for (const c of [
    'Thue bao cua ban se bi khoa sau 24h do chua chuan hoa. Cap nhat tai chuanhoa.example',
    'Tuyển người gấp phong bì tại nhà, mỗi ngày 400k, không cần kinh nghiệm',
    'Có công ty mời làm việc tại nhà, mỗi ngày 400k, không cần kinh nghiệm',
    'Hỗ trợ vay 40 triệu không thế chấp, nợ xấu vẫn duyệt, nhắn zalo em',
    'Có người lạ gọi hỏi tôi ở nhà một mình không, con cái mấy giờ về',
    'Shipper gọi nói có đơn hàng mà nhà tôi không ai đặt',
    'Khách gửi ảnh chụp chuyển khoản rồi giục ship hàng, tôi chưa thấy tiền về',
    'Your account is suspended. Verify now: secure-check.example',
    'Hi mum, this is my new number, I dropped my old phone in the sink. Text me back',
    'Part-time role from your phone, $300 a day, no experience needed',
  ]) assert.strictEqual(kq(c).nhan, 'NGHI_NGO', `${c} → ${JSON.stringify(kq(c).maLyDo)}`);
});

test('mỗi tín hiệu mồi một mình đúng 20 điểm: tới Nghi ngờ, không tới Cao', () => {
  for (const [id, ho] of Object.entries(SAU)) {
    assert.strictEqual(SIGNALS[id].weight, 20, id);
    assert.ok(C.HO_KICH_BAN[ho]?.vi && C.HO_KICH_BAN[ho]?.en, ho);
    assert.ok(C.SU_THAT_THEO_HO[ho]?.vi && C.SU_THAT_THEO_HO[ho]?.en, ho);
  }
});

test('tin mồi gặp lời đòi tiền kèm thúc ép thì lên Cao', () => {
  assert.strictEqual(kq('Mẹ ơi con đổi số mới, máy cũ rớt nước. Mẹ chuyển gấp cho con 5 triệu vào tài khoản này').nhan, 'CAO');
  assert.strictEqual(kq("Grandpa, it's me. I lost my wallet abroad. Please wire $900 right away and don't tell dad").nhan, 'CAO');
});

test('tin lành gần giống vẫn im', () => {
  for (const c of [
    'Nhà mạng không gọi điện yêu cầu khách hàng đọc mã OTP.',
    'Bác đừng bấm vào link lạ nhé, kể cả link do người quen gửi.',
    'Kinh moi bac tham du hoi thao suc khoe mien phi sang chu nhat tai hoi truong phuong, co qua tang cho 50 nguoi dang ky som.',
    'Chi cuc Thue thong bao ho kinh doanh nop to khai quy 3 truoc ngay 30/10 tai co quan thue hoac cong dich vu cong quoc gia.',
    '[TB] Tham gia phòng, chống ma túy là bảo vệ chính bạn, gia đình và xã hội - Vì tương lai tốt đẹp.',
    'Your parcel was delivered at 2pm and left with your neighbour.',
    'Đơn hàng của chị đang giao, chị để ý điện thoại giúp em nhé.',
  ]) assert.strictEqual(kq(c).nhan, 'CHUA_THAY', `${c} → ${JSON.stringify(kq(c).maLyDo)}`);
});

test('quỹ lớp do cô chủ nhiệm nhắn: không còn báo đỏ', () => {
  assert.notStrictEqual(kq('Cả nhà ơi, tiền quỹ lớp tháng này 200k mỗi cháu, cô chủ nhiệm nhắn chuyển vào tài khoản của hội trưởng phụ huynh nhé.').nhan, 'CAO');
});

test('dán riêng một link nhái thì ra Nghi ngờ; link chính chủ thì im', () => {
  for (const u of ['https://vietcornbank.com', 'https://dichvucong-gov.vn.com', 'http://103.12.44.9/login', 'https://bidv.com.vn@evil.top/x', 'https://vietcornbank.com link này bấm được không cháu']) {
    assert.strictEqual(kq(u).nhan, 'NGHI_NGO', u);
  }
  for (const u of ['https://vietcombank.com.vn', 'https://dichvucong.gov.vn', 'https://www.facebook.com']) {
    const r = kq(u); assert.strictEqual(r.nhan, 'CHUA_THAY', u); assert.ok(!r.chuaKiem.includes('noi_dung_qua_ngan'), u);
  }
});

test('§4.3 — dán riêng số điện thoại hoặc link lạ: phải nói là chưa đủ để kiểm', () => {
  for (const s of ['0912345678', '+375 29 123 4567', 'https://garena-napthe.xyz', 'https://t.me/kiemtien247']) {
    assert.ok(kq(s).chuaKiem.includes('noi_dung_qua_ngan'), s);
  }
  assert.ok(!chiLaLinkHoacSo('Mai bác qua nhà cháu ăn cơm nhé'));
  assert.ok(!chiLaLinkHoacSo(''));
});

test('link lạ: thêm một link chính thức không tắt được mẫu', () => {
  assert.ok(danToiLinkLa('xem vietcombank.com.vn hoặc vcb-xacthuc.xyz', ''));
  assert.ok(!danToiLinkLa('xem https://vietcombank.com.vn', ''));
  assert.ok(!chiCoLinkChinhThuc('https://viettelmoney.go.link/a và https://vay-nhanh.xyz'));
  assert.ok(!danToiLinkLa('', 'dung bam link la'));
  assert.ok(danToiLinkLa('', 'dung bam link la, bam link em gui'));   // không thành câu thần chú (§12)
});

test('tiếng Việt không dấu có chữ "can", "the" không bị coi là tiếng Anh', () => {
  assert.notStrictEqual(detectLanguage('Ho tro vay 50tr giai ngan trong 30p, ko can the chap'), 'en');
  assert.strictEqual(detectLanguage('Please send the money now'), 'en');
});

test('mọi mã bước mới có câu ở catalog; không chữ "an toàn", không buộc tội', () => {
  const bang = Object.values(C).find((v) => v && typeof v === 'object' && v.GUI_ANH_BIEN_LAI);
  for (const m of Object.keys(MA_BUOC)) assert.ok(bang[m]?.vi && bang[m]?.en, m);
  for (const ho of Object.values(SAU)) assert.ok(!/an toàn|safe\b|kẻ gian|tội phạm|criminal/i.test(JSON.stringify([C.HO_KICH_BAN[ho], C.SU_THAT_THEO_HO[ho]])), ho);
});

test('màn dữ liệu của bác: số thật, nút thật; xoá không đụng người thân, xuất không lộ phiên', () => {
  const src = fs.readFileSync(path.join(GOC, 'src/components/DuLieuCuaBac.tsx'), 'utf8');
  const app = fs.readFileSync(path.join(GOC, 'src/App.tsx'), 'utf8');
  assert.ok(!/24[.,]5 ?MB/.test((src + app).replace(/\/\*[\s\S]*?\*\//g, '')), 'số dung lượng viết cứng');
  const kho = new Map([
    ['khoan_da_history', '[{"id":1}]'], ['khoan_da_phien', 'bi-mat'], ['khoan_da_mat_khau_gia_dinh', '"x"'],
  ]);
  globalThis.localStorage = {
    getItem: (k) => (kho.has(k) ? kho.get(k) : null), setItem: (k, v) => kho.set(k, v), removeItem: (k) => kho.delete(k),
  };
  try {
    const D = goi('src/components/DuLieuCuaBac.tsx', 'du-lieu-cua-bac.cjs');
    assert.deepStrictEqual(JSON.parse(D.goiXuat()).khoan_da_history, [{ id: 1 }]);
    assert.ok(!D.goiXuat().includes('bi-mat'));
    assert.strictEqual(D.xoaDaKiem(), true);
    assert.deepStrictEqual([...kho.keys()], ['khoan_da_phien', 'khoan_da_mat_khau_gia_dinh']);
    assert.ok(!D.KHOA_DA_KIEM.some((k) => /phien|tai_khoan|mat_khau|vong_tron|cai_dat/.test(k)));
  } finally { delete globalThis.localStorage; }
});

test('đốm trang trí lòi ra ngoài phải nằm trong khung cắt riêng, không thì gõ chữ là cả màn bị đẩy sang trái', () => {
  const dong = fs.readFileSync(path.join(GOC, 'src/App.tsx'), 'utf8').split(/\r?\n/);
  let dem = 0;
  dong.forEach((d, i) => {
    if (!/rounded-full blur-/.test(d) || !/(?:left|right)-\[-/.test(d)) return;
    dem += 1;
    const cha = dong.slice(Math.max(0, i - 2), i).join(' ');
    assert.match(cha, /absolute inset-0 overflow-hidden pointer-events-none/, `App.tsx:${i + 1}`);
  });
  // 27/12/2026: đốm màu đã thành ảnh nền (`.nen-kinh`), không còn phần tử nào để lòi ra ngoài.
  // Không thấy đốm chỉ được coi là đạt khi vỏ app thật sự vẽ nền bằng lớp đó.
  if (dem === 0) {
    assert.match(dong.join('\n'), /\bnen-kinh\b/, 'không tìm thấy đốm trang trí để kiểm');
    assert.match(fs.readFileSync(path.join(GOC, 'src/kinh.css'), 'utf8'), /\.nen-kinh \{\s*background:/);
  }
});
