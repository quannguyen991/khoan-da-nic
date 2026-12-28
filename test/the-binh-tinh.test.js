'use strict';
/**
 * THẺ "THỬ BÌNH TĨNH 5 GIÂY" — canh bốn điều dễ bị "cải tiến" hỏng nhất.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const GOC = path.join(__dirname, '..');
const doc = (p) => fs.readFileSync(path.join(GOC, p), 'utf8');

function napTs(tep) {
  const { text: code } = require('esbuild').buildSync({ entryPoints: [path.join(GOC, tep)], bundle: true, format: 'cjs', write: false }).outputFiles[0];
  const m = { exports: {} };
  new Function('module', 'exports', 'require', code)(m, m.exports, require);
  return m.exports;
}
const L = napTs('src/lib/the-binh-tinh.ts');
const { THE_BINH_TINH_UI: UI } = napTs('src/catalog.ts');
const MAN = doc('src/components/TheBinhTinh.tsx');

test('rút thẻ: phủ đủ 40 thẻ, gần đều, và "đổi thẻ" luôn ra thẻ khác', () => {
  assert.strictEqual(L.SO_THE, 40);
  const dem = new Map();
  const N = 40000;
  for (let i = 0; i < N; i += 1) {
    const t = L.rutThe();
    const k = `${t.huong}|${t.dongTac}|${t.soNgon}`;
    dem.set(k, (dem.get(k) || 0) + 1);
    assert.ok(t.soNgon >= 1 && t.soNgon <= 5);
  }
  assert.strictEqual(dem.size, 40);
  // Kỳ vọng 1000/thẻ, độ lệch chuẩn ~31. 6 sigma để test không chập chờn.
  for (const [k, n] of dem) assert.ok(Math.abs(n - 1000) < 190, `${k}: ${n}`);
  let t = L.rutThe();
  for (let i = 0; i < 2000; i += 1) {
    const m = L.rutThe(t);
    assert.notDeepStrictEqual(m, t);
    t = m;
  }
});

test('mọi quan sát, kể cả "làm được", đều dẫn tới CÙNG một hành động: cúp máy gọi lại', () => {
  for (const q of ['ne_tranh', 'lam_duoc', 'khong_ro']) {
    const k = L.loiKhuyen(q);
    assert.strictEqual(k.hanhDong, 'cup_may_goi_lai');
    assert.ok(UI[k.ma], `thiếu câu cho ${k.ma}`);
  }
  assert.match(UI.KQ_LAM_DUOC.vi, /chưa chắc/);
  assert.match(UI.KQ_LAM_DUOC.en, /does not prove/);
});

test('không câu nào khẳng định người thật, an toàn, hay hứa ngắt cuộc gọi', () => {
  for (const [ma, c] of Object.entries(UI)) {
    assert.ok(c.vi && c.en, `${ma} thiếu một ngôn ngữ`);
    assert.doesNotMatch(c.vi, /an toàn|đã xác minh|đúng là (con|cháu|người thật)|tự (động )?(ngắt|cúp)/i, ma);
    assert.doesNotMatch(c.en, /\bsafe\b|verified|real person confirmed|hang up for you/i, ma);
  }
});

test('mọi mã màn hình dùng đều có trong catalog', () => {
  const ma = [...MAN.matchAll(/chu\('([A-Za-z0-9_]+)'\)/g)].map((m) => m[1]);
  assert.ok(ma.length > 10);
  for (const m of ma) assert.ok(UI[m], `thiếu ${m}`);
  for (const d of L.DONG_TAC) assert.match(UI[`DONG_TAC_${d}`].vi, /\{huong\}/);
  for (const h of ['trai', 'phai']) assert.ok(UI[`HUONG_${h}`]);
});

test('câu gợi nhớ mật khẩu KHÔNG BAO GIỜ được đọc to: loa đang mở, người bên kia nghe thấy', () => {
  const i = MAN.indexOf('const cauDoc =');
  const khoi = MAN.slice(i, MAN.indexOf(';', MAN.indexOf('CUP_MAY_TRUOC', i)));
  assert.ok(i > 0 && khoi.length > 50);
  assert.doesNotMatch(khoi, /goiY|GOI_NHO|matKhau\b/);
  assert.strictEqual((MAN.match(/\bdocTo\(/g) || []).length, 1);
  assert.match(MAN, /docTo\(cauDoc,/);
});

test('không đếm ngược, không tự chuyển bước, không ra mạng, không ngắt cuộc gọi', () => {
  assert.doesNotMatch(MAN, /setTimeout|setInterval|requestAnimationFrame/);
  assert.doesNotMatch(MAN + doc('src/lib/the-binh-tinh.ts'), /fetch\(|\bapi\(|endCall|ketThucCuocGoi/);
});

test('nút gọi lại và lối ra "Tôi ổn" nằm NGOÀI mọi điều kiện bước', () => {
  const sau = MAN.slice(MAN.indexOf('Hành động duy nhất, có mặt ở MỌI bước'));
  assert.match(sau, /GOI_LAI/);
  assert.match(sau, /TOI_ON/);
  assert.doesNotMatch(sau, /buoc ===|buoc !==/);
});

test('vào được từ màn "Đang bị ai gọi?", là màn mà cả chế độ gọn cũng mở được', () => {
  assert.match(doc('src/components/HoiNhanh.tsx'), /setView\('the_binh_tinh'\)/);
  assert.match(doc('src/App.tsx'), /view === 'the_binh_tinh' && <TheBinhTinh/);
});
