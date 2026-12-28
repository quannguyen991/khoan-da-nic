/**
 * BỐ CỤC — chỗ cuộn trên mọi khổ và giao diện máy tính riêng (28/12/2026).
 *
 * Hai lỗi thật đứng sau tệp này:
 *  1. Vỏ app cao đúng 100dvh và cắt phần tràn. Màn số tổng đài ngân hàng cao 2.559px mà không khai chỗ
 *     cuộn, nên bác chỉ thấy ba ngân hàng đầu và không có cách nào xuống tiếp.
 *  2. Từ 1024px trở lên app từng là bản điện thoại kéo giãn. Người dùng yêu cầu làm khác hẳn.
 */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const doc = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const css = doc('src/bo-cuc.css').replace(/\/\*[\s\S]*?\*\//g, '');
const app = doc('src/App.tsx');
const mayTinh = doc('src/components/MayTinh.tsx');

/** Phần CSS nằm ngoài mọi @media: áp cho cả điện thoại. */
const ngoaiMedia = css.slice(0, css.indexOf('@media'));

test('màn dài cuộn được trên mọi khổ, không chỉ trên máy tính', () => {
  const m = /\.vo-app > \.mx-auto:not\(\.absolute\), \.vo-app > \.min-h-screen \{([^}]*)\}/.exec(ngoaiMedia);
  assert.ok(m, 'thiếu luật chỗ cuộn chung');
  assert.match(m[1], /overflow-y: auto/);
  assert.match(m[1], /min-height: 0/);
  assert.match(m[1], /touch-action: pan-y/, 'vỏ app chặn chạm, màn con phải mở lại hướng dọc');
  assert.match(doc('src/index.css'), /@import "\.\/bo-cuc\.css";/);
  assert.match(app, /className="vo-app /, 'vỏ app mất lớp mà CSS bám vào');
});

test('mục lục bên trái không có mặt trên màn cảnh báo (§4.6)', () => {
  const m = /KHONG_MUC_LUC = new Set\(\[([^\]]*)\]\)/.exec(mayTinh);
  assert.ok(m && m[1].includes("'warning'"), 'màn khẩn cấp phải bỏ hết điều hướng');
  assert.match(app, /isDesktopScreen && coMucLuc\(view\) && \(\s*<ThanhMucMayTinh/);
});

test('trang chủ máy tính dùng chung đường chấm, không có nhãn viết tay', () => {
  assert.match(app, /<NhaMayTinh[\s\S]{0,300}onAnalyze=\{handleAnalyze\}/);
  assert.ok(!/fetch\(|\bapi\(/.test(mayTinh), 'trang chủ máy tính tự gọi mạng — phải đi qua handleAnalyze');
  assert.match(mayTinh, /tra\(NHAN, l\.risk, lang\)/);
  assert.ok(!/an toàn['"`]/i.test(mayTinh.replace(/\/\*[\s\S]*?\*\//g, '')));
});

test('dán vào trang chủ chỉ điền ô, không tự gửi đi', () => {
  const i = mayTinh.indexOf('const khiDan');
  const than = mayTinh.slice(i, mayTinh.indexOf("addEventListener('paste'", i));
  assert.ok(i > 0 && than.length > 0);
  assert.ok(!/onAnalyze|kiem\(\)/.test(than), 'dán xong tự gửi: bác chưa kịp thấy mình gửi gì');
});

test('§HĐ luật 3: bố cục máy tính không phóng riêng nhãn trên màn cảnh báo', () => {
  const luat = css.split('}').filter((x) => x.includes('[data-man="warning"]') && /\bh1\b/.test(x.split('{')[0]));
  for (const l of luat) assert.ok(!/font-size/.test(l), `nhãn to hơn phần chưa kiểm: ${l.trim().slice(0, 90)}`);
});

test('§4.6: ở mức cao trên máy tính, lối ra dính đáy màn', () => {
  assert.match(css, /\[data-gap\] > :nth-child\(4\):not\(:has\(> :nth-child\(3\)\)\) \{ position: sticky; bottom: 0;/);
  assert.match(app, /data-gap=\{manGapGap \|\| undefined\}/);
});

test('mỗi câu trong khung máy tính đều có bản tiếng Anh', () => {
  const i18n = doc('src/i18n.ts');
  const en = i18n.slice(i18n.indexOf('  en: {\n'));
  const khoa = [...mayTinh.matchAll(/\bt\('([^']+)'\)/g)].map((m) => m[1]);
  assert.ok(khoa.length > 20);
  assert.deepStrictEqual(khoa.filter((k) => !en.includes(`"${k}":`)), []);
});

/*
 * 28/12/2026 — người dùng: "đừng làm kiểu như này, không thích kiểu toàn đường ngang kẻ sang".
 * Việc ngang hàng nhau thì mỗi việc một ô; trên máy tính không nút nào kéo hết bề ngang màn.
 */
test('danh sách việc là lưới ô, không phải các dòng kẻ ngang chồng nhau', () => {
  const kinh = doc('src/kinh.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const dau = doc('src/components/DauMan.tsx');
  assert.match(kinh, /\.luoi-o \{ display: grid; grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/, 'điện thoại phải là hai cột');
  assert.match(kinh, /\.o-viec \{[^}]*flex-direction: column/);
  assert.match(dau, /<div className="luoi-o">\{children\}<\/div>/);
  assert.strictEqual((dau.match(/className="kinh o-viec flex"/g) ?? []).length, 2, 'cả ô là nút lẫn ô là đường link');
  for (const t of ['src/kinh.css', 'src/bo-cuc.css', 'src/App.tsx']) assert.ok(!doc(t).includes('hang-kinh'), `${t} còn dòng kẻ ngang`);
});

test('máy tính: nút và ô nhập đứng một mình có trần bề rộng', () => {
  const m = /\.vo-app\[data-ben\] :is\(([^)]*)\)\.w-full:not\(textarea\) \{ max-width: (\d+)rem; \}/.exec(css);
  assert.ok(m, 'mất trần bề rộng nút trên máy tính');
  assert.ok(Number(m[2]) <= 30, `trần ${m[2]}rem lại thành thanh dài`);
  for (const l of ['.nut-tim', '.nut-do', '.nut-xanh', '.nut-trang', '.o-nhap']) assert.ok(m[1].includes(l), l);
});

test('"Đang bị ai gọi": cuộc gọi video nằm trong lưới cùng năm nhánh', () => {
  const hoi = doc('src/components/HoiNhanh.tsx');
  const luoi = hoi.slice(hoi.indexOf('className="luoi-hoi luoi-o'));
  assert.ok(luoi.indexOf("setView('the_binh_tinh')") > 0 && luoi.indexOf("setView('the_binh_tinh')") < luoi.indexOf('MA_NHANH.map'));
});

test('ô chọn quy tắc có tên ngắn đủ cho mọi mẫu, và câu đầy đủ vẫn hiện ở bước sửa', () => {
  const cat = doc('src/catalog.ts');
  const khoa = (ten) => [...cat.slice(cat.indexOf(`export const ${ten}`)).split('\n};')[0].matchAll(/^ {2}([A-Z_]+): c\(/gm)].map((x) => x[1]).sort();
  assert.ok(khoa('QUY_TAC_MAU').length >= 5);
  assert.deepStrictEqual(khoa('QUY_TAC_NGAN'), khoa('QUY_TAC_MAU'));
  assert.match(doc('src/components/QuyTacGiaDinh.tsx'), /setCau\(m === 'TUY_CHINH' \? '' : \(tra\(QUY_TAC_MAU, m, lang\)/);
});

test('lịch sử: nhãn mức đứng dòng riêng, không chen cùng hàng với nút lưu', () => {
  assert.match(ngoaiMedia, /\.dong-lich-su > div:nth-child\(2\) \{ order: 3; flex: 1 0 100%; \}/, 'ở 375px nhãn sẽ gãy ba dòng, ngày đè nút lưu');
});

test('màn khẩn cấp do bác tự bấm: việc cần làm bên trái, đồng hồ lớn bên phải, không bỏ trống nửa màn', () => {
  assert.match(app, /data-tu-dung=\{\(heroGap && tuBamDung\) \|\| undefined\}/);
  assert.match(css, /\[data-tu-dung\] > :nth-child\(3\) > \.viec-gap[^{]*\{ display: grid;/);
  assert.match(css, /\[data-tu-dung\] \.viec-gap > :is\(\[role="timer"\], \.het-gio\) \{ grid-column: 2;/);
  assert.ok(!/viec-gap|data-tu-dung/.test(ngoaiMedia), 'luật này chỉ dành cho máy tính, điện thoại giữ một cột');
});

test('cột "Bác nên biết": màn nào cũng có thật, đủ hai ngôn ngữ, không câu cấm', () => {
  const tep = doc('src/catalog-cot-phu.ts');
  const views = /export type ViewState = ([^;]+);/.exec(app)[1];
  const man = [...tep.matchAll(/^ {2}([a-z0-9_]+): \[$/gm)].map((m) => m[1]);
  assert.ok(man.length >= 15);
  for (const v of man) assert.ok(views.includes(`'${v}'`), `${v} không phải một màn`);
  const cap = [...tep.matchAll(/^ {4}c\((.+)\),$/gm)].map((m) => m[1]);
  assert.strictEqual(cap.length, man.length * 3, 'mỗi màn đúng ba điều');
  for (const x of cap) {
    assert.match(x, /^'[^']+', '[^']+'$/, x);
    assert.doesNotMatch(x, /an toàn|\bsafe\b|100%/i);
  }
});
