/**
 * HỘP HƯỚNG DẪN VÀ TRANG GIỚI THIỆU — 28/12/2026.
 *
 * Người dùng gửi ảnh: trên máy tính, hộp hướng dẫn bị kéo rộng hết khung, nền trong nên chữ phía sau lộ ra,
 * và bên trong chỉ có một câu. Lỗi nằm ở `bo-cuc.css`: luật dành cho MÀN áp nhầm vào HỘP THOẠI.
 */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const doc = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const boGhiChu = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const css = boGhiChu(doc('src/bo-cuc.css'));
const cat = boGhiChu(doc('src/catalog-huong-dan.ts'));
const hd = doc('src/components/HuongDan.tsx');
const gt = doc('src/components/GioiThieuTinhNang.tsx');
const mayTinh = doc('src/components/MayTinh.tsx');

/** Mọi cặp c('vi', 'en'); chấp nhận xuống dòng giữa hai câu. */
const cap = [...cat.matchAll(/\bc\(\s*'((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)',?\s*\)/g)].map((m) => [m[1], m[2]]);

test('hộp thoại trên máy tính không bị coi là một màn', () => {
  const luat = css.split('}').map((x) => x.split('{')[0].trim()).filter((x) => /\.vo-app\[data-ben\] > \.absolute\.inset-0/.test(x));
  assert.ok(luat.length >= 4, 'không còn thấy luật bố cục màn phủ');
  for (const l of luat) assert.match(l, /\.absolute\.inset-0:not\(\[role="dialog"\]\)/, `kéo giãn cả hộp thoại: ${l}`);
  assert.match(hd, /role="dialog"[^>]*className="hop-phu"/);
});

test('hộp hướng dẫn: mặt đặc, có trần bề rộng, phủ lên cả mục lục trái', () => {
  const hop = /\.hd-hop \{([^}]*)\}/.exec(css)[1];
  assert.match(hop, /background: #fff;/, 'nền trong thì chữ phía sau lẫn vào chữ hộp');
  const tran = [...css.matchAll(/\.hd-hop \{[^}]*max-width: (\d+)rem/g)].map((m) => Number(m[1]));
  assert.ok(tran.length === 2 && tran.every((x) => x <= 72), `trần bề rộng: ${tran}`);
  const z = (lop) => Number(new RegExp(`\\${lop} \\{[^}]*z-index: (\\d+)`).exec(css)[1]);
  assert.ok(z('.hop-phu') > z('.mt-ben'), 'mục lục trái nổi lên trên lớp phủ');
});

test('hộp hướng dẫn đóng được bằng phím Escape và nút X, không nhốt người dùng (§4.6)', () => {
  assert.match(hd, /e\.key === 'Escape'\) \{ e\.stopPropagation\(\); dong\(\);/);
  assert.match(hd, /onClick=\{dong\} aria-label=\{t\('Bỏ qua'\)\}/);
});

test('mỗi bước có nội dung thật, không phải một câu trơ trọi', () => {
  const buoc = cat.slice(cat.indexOf('export const BUOC_HD'), cat.indexOf('export const KIEU_LUA')).split(/\n    ma: '/).slice(1);
  assert.strictEqual(buoc.length, 5);
  for (const b of buoc.slice(0, 4)) assert.strictEqual((b.match(/\n {6}m\('/g) ?? []).length, 3, b.slice(0, 40));
});

test('mọi câu có đủ hai ngôn ngữ; không hứa quá, không nhãn cấm (§4.1, §11)', () => {
  assert.strictEqual(cap.length, (cat.match(/\bc\(/g) ?? []).length, 'có câu không đọc được theo cặp vi/en');
  assert.ok(cap.length > 60);
  for (const [vi, en] of cap) {
    assert.strictEqual(vi === '', en === '', `thiếu một ngôn ngữ: ${vi || en}`);
    assert.ok(!/an toàn|bảo đảm lấy lại|chắc chắn lấy lại|100%/i.test(vi), vi);
    assert.ok(!/\bsafe\b|\bguaranteed\b|100%/i.test(en), en);
  }
});

test('ba mức lấy tên và màu từ catalog, không viết tay', () => {
  assert.match(hd, /tra\(NHAN, ma, lang\)/);
  assert.match(hd, /MAU_NHAN\[ma\]/);
  for (const ma of ['CAO', 'NGHI_NGO', 'CHUA_THAY']) assert.ok(cat.includes(`m('${ma}', c('', '')`), ma);
  assert.match(cat, /m\('CHUA_THAY'[^\n]*Không phải lời bảo đảm/);
});

test('ô "kiểu lừa hay gặp" trỏ đúng tin mẫu và câu cần nhớ; bấm chỉ điền, không tự gửi', () => {
  const tin = doc('src/data/tinh-huong-thu.ts');
  const catChinh = doc('src/catalog.ts');
  const suThat = catChinh.slice(catChinh.indexOf('SU_THAT_THEO_HO'));
  const o = [...cat.matchAll(/\{ ma: '([^']+)', ho: '([^']+)'/g)];
  assert.strictEqual(o.length, 4);
  for (const [, ma, ho] of o) {
    assert.ok(tin.includes(`ma: '${ma}'`), ma);
    assert.ok(suThat.includes(`  ${ho}: c(`), ho);
  }
  const i = mayTinh.indexOf('const dienMau');
  const than = mayTinh.slice(i, mayTinh.indexOf('\n  };', i));
  assert.ok(i > 0 && !/onAnalyze|kiem\(\)/.test(than));
});

test('trang giới thiệu không xếp mục thành các dòng kẻ ngang', () => {
  assert.ok(!/divide-y|border-y/.test(gt));
});
