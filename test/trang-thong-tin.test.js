'use strict';
/**
 * CÁC TRANG THÔNG TIN (28/12/2026) — trang-thong-tin.js, chan-trang.js, trang 404, robots, sitemap, security.txt.
 *
 * Trang giới thiệu dự án trước người lạ nên qua cùng hàng rào với app: không nhãn "an toàn", không hứa lấy lại tiền,
 * đủ hai ngôn ngữ, và con số nào nêu ra cũng phải trùng với nguồn trong mã.
 */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const T = require('../backend/src/trang-thong-tin');
const { CHU_CHAN, GOC_WEB, duong } = require('../backend/src/chan-trang');
const { canDangNhap } = require('../backend/src/auth');
const { RULE_VERSION } = require('../backend/src/version');
const { app } = require('../backend/server');

const doc = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const MOI_TRANG = [...T.TEN_TRANG, '404'];
const CHU_DOC = (html) => html.replace(/<style>[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
const DUNG = ['vi', 'en'].flatMap((l) => MOI_TRANG.map((t) => [l, t, T.dungTrangThongTin(t, l, { phienBanApk: '1.7' })]));

function khopHinh(a, b, cho) {
  assert.strictEqual(typeof a, typeof b, `kiểu lệch ở ${cho}`);
  if (Array.isArray(a)) {
    assert.strictEqual(a.length, b.length, `độ dài lệch ở ${cho}`);
    a.forEach((x, i) => khopHinh(x, b[i], `${cho}[${i}]`));
  } else if (a && typeof a === 'object') {
    assert.deepStrictEqual(Object.keys(a).sort(), Object.keys(b).sort(), `khoá lệch ở ${cho}`);
    for (const k of Object.keys(a)) khopHinh(a[k], b[k], `${cho}.${k}`);
  }
}

async function voiMayChu(viec) {
  const sv = http.createServer(app);
  await new Promise((r) => { sv.listen(0, '127.0.0.1', r); });
  try { return await viec(`http://127.0.0.1:${sv.address().port}`); } finally { await new Promise((r) => { sv.close(r); }); }
}

test('hai ngôn ngữ cùng hình dạng tới chuỗi trong cùng', () => {
  khopHinh(T.CHU.vi, T.CHU.en, 'CHU');
  khopHinh(CHU_CHAN.vi, CHU_CHAN.en, 'CHU_CHAN');
});

test('không trang nào chứa câu cấm (§11), không nêu tên người, không tự xưng công ty', () => {
  for (const [l, t, html] of DUNG) {
    const chu = CHU_DOC(html);
    assert.doesNotMatch(chu, /an toàn|\bsafe(?:ly|ty)?\b|100\s*%/i, `${l}/${t}`);
    assert.doesNotMatch(chu, /đã gửi cho người thân|WCAG compliant|cam kết lấy lại|we guarantee/i, `${l}/${t}`);
    assert.doesNotMatch(chu, /undefined|\[object|\{luat\}|NaN/, `${l}/${t}`);
  }
  assert.match(CHU_DOC(T.dungTrangThongTin('ve-chung-toi', 'vi')), /Đây chưa phải công ty/);
  assert.match(CHU_DOC(T.dungTrangThongTin('dieu-khoan', 'vi')), /Không lấy lại được tiền đã chuyển/);
});

test('câu sự thật trùng từng chữ với SU_THAT_THEO_HO trong app', () => {
  const cat = doc('src/catalog.ts');
  const bang = cat.slice(cat.indexOf('export const SU_THAT_THEO_HO')).split('\n};')[0];
  const dung = new Set();
  for (const [, muc] of T.CHU.vi.trang['kieu-lua'].nhom) for (const [ho] of muc) dung.add(ho);
  assert.strictEqual(dung.size, 18);
  assert.deepStrictEqual([...dung].sort(), Object.keys(T.SU_THAT).sort());
  for (const [ho, [vi, en]] of Object.entries(T.SU_THAT)) {
    assert.ok(bang.includes(`${ho}: c('${vi}', '${en}')`), `${ho} lệch với catalog`);
  }
});

test('đổi bộ luật thì trang "Có gì mới" phải có mục tương ứng, và mục xếp mới nhất trước', () => {
  for (const l of ['vi', 'en']) {
    const moc = T.CHU[l].trang['cap-nhat'].moc;
    assert.strictEqual(moc.map((m) => m[2]).find(Boolean), RULE_VERSION, `thiếu mục cho bộ luật ${RULE_VERSION}`);
    const so = moc.map(([n]) => Number(n.split('/').reverse().join('')));
    assert.deepStrictEqual(so, [...so].sort((a, b) => b - a));
  }
});

test('mỗi trang: một h1, có đường nhảy qua đầu trang, bản dịch kia và địa chỉ chính thức', () => {
  for (const [l, t, html] of DUNG) {
    assert.strictEqual((html.match(/<h1/g) || []).length, 1, `${l}/${t}`);
    assert.match(html, /<a class="nhay" href="#noi-dung">/);
    assert.match(html, new RegExp(`<html lang="${l}">`));
    if (t === '404') { assert.match(html, /name="robots" content="noindex"/); continue; }
    assert.ok(html.includes(`<link rel="canonical" href="${GOC_WEB}${duong(`/${t}`, l)}">`), `${l}/${t}`);
    assert.ok(html.includes(`href="${duong(`/${t}`, l === 'vi' ? 'en' : 'vi')}" hreflang=`), `${l}/${t} thiếu nút đổi ngôn ngữ`);
    const ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1]);
    assert.strictEqual(ld.url, GOC_WEB + duong(`/${t}`, l));
  }
});

test('mọi liên kết trong các trang đều dẫn tới một trang có thật, và mở được khi chưa đăng nhập', async () => {
  const noi = new Set();
  for (const [, , html] of DUNG) for (const m of html.matchAll(/href="(\/[^"]*)"/g)) noi.add(m[1].replace(/&amp;/g, '&'));
  const cua = [...noi].filter((d) => d !== '/' && !/\.(?:png|webp|woff2)$/.test(d));
  assert.ok(cua.length >= 14, `chỉ thấy ${cua.length} liên kết`);
  await voiMayChu(async (goc) => {
    for (const d of cua) {
      const [duongDan, neo] = d.split('#');
      const r = await fetch(goc + duongDan);
      assert.strictEqual(r.status, 200, d);
      const html = await r.text();
      if (neo) assert.ok(html.includes(`id="${neo}"`), `${d} không có điểm nhảy`);
      const p = duongDan.split('?')[0];
      if (p !== '/chinh-sach-rieng-tu.html') assert.strictEqual(canDangNhap(p), false, p);
    }
  });
});

test('robots, sitemap, security.txt', async () => {
  await voiMayChu(async (goc) => {
    const rb = await (await fetch(`${goc}/robots.txt`)).text();
    assert.match(rb, /Disallow: \/api\//);
    assert.doesNotMatch(rb, /quan-tri/, 'robots.txt ai cũng đọc được, đừng chỉ đường tới trang quản trị');
    const sm = await (await fetch(`${goc}/sitemap.xml`)).text();
    for (const t of T.TEN_TRANG) assert.ok(sm.includes(`<loc>${GOC_WEB}/${t}</loc>`), t);
    const r = await fetch(`${goc}/.well-known/security.txt`);
    assert.match(r.headers.get('content-type'), /text\/plain/);
    const st = await r.text();
    assert.match(st, /^Contact: mailto:/m);
    const con = Date.parse(/^Expires: (.+)$/m.exec(st)[1]) - Date.now();
    assert.ok(con > 0 && con < 365 * 24 * 3600 * 1000, 'hạn phải ở tương lai và dưới một năm');
  });
});

test('địa chỉ lạ trả 404 thật; đường của app và đường tắt vẫn vào app', () => {
  for (const p of ['/', '/index.html', '/nhanh/noi', '/nhanh/cap-cuu', '/nhanh/hoi-con', '/nhanh/chia-se']) assert.ok(T.laDuongCuaApp(p), p);
  for (const p of ['/khong-co', '/nhanhx', '/admin', '/lien-he/abc']) assert.ok(!T.laDuongCuaApp(p), p);
  const sv = doc('server.ts');
  assert.match(sv, /app\.get\('\*', \(req, res\) => \{\s*if \(!laDuongCuaApp\(req\.path\)\) return traLoi404\(req, res\);/);
  assert.ok(sv.indexOf("express.static(distPath)") < sv.indexOf("app.get('*'"), 'tệp tĩnh phải đứng trước 404');
  let ma = 0; let than = '';
  T.traLoi404({ query: {}, headers: { 'accept-language': 'en-US,en;q=0.9' } }, { status: (x) => { ma = x; }, setHeader() {}, send: (x) => { than = x; } });
  assert.strictEqual(ma, 404);
  assert.match(than, /<html lang="en">/);
  assert.strictEqual(T.chonNgonNgu('', undefined), 'vi');
});

test('chính sách quyền riêng tư: bọc khung chung mà không mất nội dung; ?lang=en chỉ còn tiếng Anh', () => {
  const goc = doc('public/chinh-sach-rieng-tu.html');
  const ca = T.bocChinhSach(goc, '');
  assert.match(ca, /class="chan-kd"/);
  const than = (s, id) => new RegExp(`<section id="${id}"[\\s\\S]*?</section>`).exec(s)?.[0];
  assert.strictEqual(than(ca, 'vi'), than(goc, 'vi'));
  assert.strictEqual(than(ca, 'en'), than(goc, 'en'));
  const en = T.bocChinhSach(goc, 'en');
  assert.strictEqual(than(en, 'vi'), undefined);
  assert.strictEqual(than(en, 'en'), than(goc, 'en'));
});

test('chính sách nói tới mọi mục có gửi hoặc lưu: đóng góp mẫu, cộng đồng, chìa khoá thứ hai', () => {
  const s = doc('public/chinh-sach-rieng-tu.html');
  for (const c of ['Đóng góp mẫu ẩn danh', 'Cộng đồng cảnh giác', 'chìa khoá thứ hai', 'Anonymous sample contribution', 'Posting to the Community', 'Second key']) assert.ok(s.includes(c), c);
});
