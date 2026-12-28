'use strict';
/**
 * /gioi-thieu — trang giới thiệu cho con cháu (24/9/2026).
 *
 * Trang này là nơi dự án tự mô tả mình trước người lạ, nên nó phải qua cùng các
 * hàng rào như app: §11 (không hứa, không "an toàn"), §4.1 (hai ngôn ngữ, cùng
 * khoá), §4.4 (sàn chữ, vùng chạm, cấm nowrap), và không tự quảng bá link .apk trần.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const { dungTrangGioiThieu, CHU, VI_DU, VAN_TAY_CHUNG_CHI } = require('../backend/src/trang-gioi-thieu');
const { canDangNhap } = require('../backend/src/auth');

const APK_GIA = { kichThuocByte: 8356959, bamTep: 'ab'.repeat(32), phienBan: '1.3' };
const BAO = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'eval', 'results', 'latest.json'), 'utf8'));
const vi = dungTrangGioiThieu('vi', { apk: APK_GIA, soDo: BAO });
const en = dungTrangGioiThieu('en', { apk: APK_GIA, soDo: BAO });
const chuDoc = (html) => html
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<style>[\s\S]*?<\/style>/, '')
  .replace(/<[^>]+>/g, ' ');

/** Hai bản dịch phải cùng hình dạng tới tận chuỗi trong cùng, không chỉ cùng khoá ngoài. */
function khopHinh(a, b, cho) {
  assert.strictEqual(typeof a, typeof b, `kiểu lệch ở ${cho}`);
  if (Array.isArray(a)) {
    assert.strictEqual(a.length, b.length, `độ dài lệch ở ${cho}`);
    a.forEach((x, i) => khopHinh(x, b[i], `${cho}[${i}]`));
  } else if (typeof a === 'string') assert.ok(a.trim() && b.trim(), `chuỗi rỗng ở ${cho}`);
}

test('hai ngôn ngữ có đúng cùng một bộ khoá', () => {
  assert.deepStrictEqual(Object.keys(CHU.vi).sort(), Object.keys(CHU.en).sort());
  for (const k of Object.keys(CHU.vi)) {
    khopHinh(CHU.vi[k], CHU.en[k], k);
  }
});

test('lang đúng, và ?lang=en đổi ngôn ngữ thật', () => {
  assert.match(vi, /<html lang="vi">/);
  assert.match(en, /<html lang="en">/);
  assert.match(en, /Pause\. Verify\. Protect\./, 'khẩu hiệu tiếng Anh bắt buộc (§4.1)');
});

test('ba nhãn rủi ro đúng nguyên văn §4.1 ở cả hai ngôn ngữ', () => {
  for (const n of ['Nguy hiểm cao', 'Nghi ngờ', 'Chưa thấy dấu hiệu rủi ro']) assert.ok(vi.includes(n), n);
  for (const n of ['High risk', 'Suspicious', 'No clear risk signals found']) assert.ok(en.includes(n), n);
});

test('§11 — không "an toàn"/"safe", không hứa, không tuyên bố quá', () => {
  for (const [ten, html] of [['vi', vi], ['en', en]]) {
    const chu = chuDoc(html);
    assert.doesNotMatch(chu, /an toàn/i, `${ten}: có chữ "an toàn"`);
    assert.doesNotMatch(chu, /\bsafe\b/i, `${ten}: có chữ "safe"`);
    assert.doesNotMatch(chu, /100\s?%/, `${ten}: "100%"`);
    assert.doesNotMatch(chu, /WCAG compliant/i);
    assert.doesNotMatch(chu, /đã gửi cho người thân/i);
    assert.doesNotMatch(chu, /(sẽ|chắc chắn) lấy lại được tiền|will get (your|their) money back/i);
  }
});

test('không bịa tính năng chưa có: kiểm ảnh, tiện ích trình duyệt, "Đi cùng bác", số "đã xác minh"', () => {
  for (const html of [vi, en]) {
    const chu = chuDoc(html);
    assert.doesNotMatch(chu, /tiện ích trình duyệt|browser extension/i, 'tiện ích chưa phát hành');
    assert.doesNotMatch(chu, /ảnh chụp màn hình|screenshot/i, 'máy chủ chưa có AI đọc ảnh');
    assert.doesNotMatch(chu, /Đi cùng bác|Stay With Me/i);
    assert.doesNotMatch(chu, /đã xác minh|verified (hotline|number)/i);
  }
});

test('lối vào: web, mục cài đặt, số đo công khai, chính sách quyền riêng tư', () => {
  assert.match(vi, /href="\/"/);
  assert.match(vi, /href="#android"/);
  assert.match(vi, /href="\/transparency"/);
  assert.match(en, /href="\/transparency\?lang=en"/);
  assert.match(vi, /href="\/chinh-sach-rieng-tu\.html"/);
});

test('nút ở phần mở đầu dẫn xuống mục cài (có cảnh báo), không trỏ thẳng vào tệp .apk', () => {
  const moDau = vi.slice(vi.indexOf('class="mo-dau"'), vi.indexOf('id="cuoc-goi"'));
  assert.ok(moDau.length > 200, 'không tìm thấy đoạn mở đầu');
  assert.doesNotMatch(moDau, /\.apk/);
  const cai = vi.slice(vi.indexOf('id="android"'));
  assert.ok(cai.indexOf('Khoan Đã không bao giờ gửi link') < cai.indexOf('href="/khoan-da.apk"'),
    'cảnh báo phải đứng trước nút tải');
  assert.match(cai, /tắt lại quyền đó/);
});

test('mục cài hiện mã kiểm tệp và vân tay chứng chỉ', () => {
  const vanTay = VAN_TAY_CHUNG_CHI.toUpperCase().match(/.{2}/g).join(':');
  assert.ok(vi.includes(vanTay), 'thiếu vân tay chứng chỉ dạng 6A:5E:…');
  assert.ok(vi.includes(APK_GIA.bamTep), 'thiếu mã băm tệp');
  assert.match(vi, /8,0 MB/);
  assert.match(en, /8\.0 MB/);
});

test('không có tệp APK ⇒ không có nút tải, chỉ đường sang bản web', () => {
  const khong = dungTrangGioiThieu('vi', { apk: null });
  assert.doesNotMatch(khong, /href="\/khoan-da\.apk"/);
  assert.match(khong, /Tệp cài đặt đang được cập nhật/);
});

test('§4.4 — sàn chữ 14px ở gốc 17px, vùng chạm, cấm nowrap', () => {
  const css = vi.match(/<style>([\s\S]*?)<\/style>/)[1];
  for (const m of css.matchAll(/font-size:\s*([\d.]+)rem/g)) {
    assert.ok(parseFloat(m[1]) * 17 >= 14, `font-size ${m[1]}rem < 14px ở gốc 17px`);
  }
  for (const m of css.matchAll(/font-size:\s*([\d.]+)px/g)) {
    assert.ok(parseFloat(m[1]) >= 14, `font-size ${m[1]}px`);
  }
  assert.doesNotMatch(css, /white-space:\s*nowrap/);
  assert.match(css, /--cham:52px/);
  assert.match(css, /--cham-chinh:max\(56px,3\.5rem\)/);
  for (const m of css.matchAll(/line-height:\s*([\d.]+)(?![\w%])/g)) {
    assert.ok(parseFloat(m[1]) >= 1.1, `line-height ${m[1]}`);
  }
});

test('kể chuyện khi cuộn: KHÔNG có JS (hay tắt chuyển động) vẫn đủ nội dung', () => {
  const css = vi.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, '');
  // Mọi luật làm chữ mờ/ẩn phải nằm sau `.dong` — lớp chỉ script thêm, và chỉ khi không tắt chuyển động.
  for (const m of css.matchAll(/([^{}]+)\{[^}]*opacity:\s*0?\.?\d*[;}]/g)) {
    const bo = m[1].trim();
    if (/opacity:\s*1\b/.test(m[0]) || bo.startsWith('@') || bo.startsWith('from') || bo.startsWith('to')) continue;
    assert.ok(bo.split(',').every((s) => s.trim().startsWith('.dong')), `luật ẩn không nằm sau .dong: ${bo}`);
  }
  const js = fs.readFileSync(path.join(__dirname, '..', 'public', 'gioi-thieu.js'), 'utf8');
  assert.match(js, /prefers-reduced-motion: reduce/, 'script phải tôn trọng tắt chuyển động');
  // Máy chủ thật chỉ cho `script-src 'self'`: script viết thẳng trong trang bị chặn mà không báo cho ai.
  // Từ 25/9 đến 28/12/2026 phần chuyển động đã chết trên web thật theo đúng cách đó, vì bản phát triển nới luật này.
  for (const [, thuoc, than] of vi.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    assert.match(thuoc, /src="\/gioi-thieu\.js"/); assert.strictEqual(than, '');
  }
  assert.match(vi, /<script src="\/gioi-thieu\.js"/);
  // Mọi câu của kịch bản cuộc gọi đều có trong HTML (không sinh bằng script).
  for (const cau of CHU.vi.c1Loi) assert.ok(vi.includes(cau.replace(/"/g, '&quot;')), cau);
});

test('màn hẹp: hiệu ứng hiện KHÔNG trượt ngang (lấn ra ngoài màn ⇒ điện thoại thu nhỏ cả trang)', () => {
  const css = vi.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, '');
  const khoi = css.slice(css.indexOf('.dong .cuoc-goi[data-ghim]{height:auto}'));
  assert.ok(khoi.length > 100, 'thiếu khối màn hẹp cho hiệu ứng');
  assert.match(khoi, /\.dong \[data-hien="trai"\],\.dong \[data-hien="phai"\]\{transform:translateY\(/);
  assert.match(khoi, /\.hien,\.dong \[data-hien="phai"\]\.hien\{transform:none\}/);
  // khối đó phải nằm SAU luật trượt ngang gốc, nếu không luật gốc thắng.
  assert.ok(css.indexOf('[data-hien="phai"]{transform:translateX(48px)}') < css.indexOf('[data-hien="trai"],.dong [data-hien="phai"]{transform:translateY('));
});

test('hình là màn thật và linh vật, không dùng ảnh người vẽ 3D', () => {
  for (const html of [vi, en]) {
    assert.doesNotMatch(html, /anh-gioi-thieu/);
    for (const m of html.matchAll(/<img[^>]*src="\/linh-vat\/[^>]*>/g)) {
      assert.match(m[0], /alt=""/);
      assert.match(m[0], /width="\d+" height="\d+"/, 'thiếu kích thước ⇒ nhảy bố cục');
    }
  }
});

test('ba nấc bố cục: điện thoại <720, máy tính bảng/điện thoại gập 720–899, máy tính ≥900', () => {
  const css = vi.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, '');
  // Hai cột từ 720px — trước 29/9/2026 chỉ từ 900px nên máy tính bảng 800px nhận bản điện thoại kéo giãn.
  assert.match(css, /@media \(min-width:720px\)\{\.chuong-luoi\{grid-template-columns:1fr 1fr/);
  assert.match(css, /@media \(min-width:720px\)\{\.mo-dau-luoi\{grid-template-columns:/);
  assert.match(css, /@media \(min-width:720px\) and \(max-width:899px\)\{/, 'thiếu nấc máy tính bảng');
  assert.match(css, /@media \(min-width:480px\) and \(max-width:719px\)\{/, 'thiếu nấc điện thoại rộng');
  // Không còn luật nào coi 899px là ranh giới "điện thoại" (trừ giới hạn độ rộng hộp cài đặt).
  assert.doesNotMatch(css, /@media \(max-width:899px\)\{\s*\.mo-dau/);
  // Khung điện thoại minh hoạ: tỉ lệ lớn dần theo bề ngang, và lọt trong lề ở mọi nấc.
  const ti = [...css.matchAll(/@media \(min-width:(\d+)px\)\{\.dien-thoai\{--ti:([\d.]+)\}\}/g)].map((m) => [+m[1], +m[2]]);
  assert.ok(ti.length >= 4, 'thiếu các nấc tỉ lệ khung điện thoại');
  const le = (w) => Math.min(56, Math.max(16, w * 0.05));
  for (const [rong, tiLe] of ti) {
    const khung = 390 * tiLe + 20;
    const noiDung = rong >= 720 ? (rong - 2 * le(rong) - (rong >= 900 ? 72 : 40)) / 2 : rong - 2 * le(rong);
    assert.ok(khung <= noiDung + 3, `khung ${Math.round(khung)}px không lọt cột ${Math.round(noiDung)}px ở ${rong}px`);
  }
});

test('ghim cuộc gọi chỉ khi đủ rộng và đủ cao (màn thấp bị che phần dưới khi ghim)', () => {
  const css = vi.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /@media \(max-width:719px\),\(max-height:759px\)\{\s*\.dong \.cuoc-goi\[data-ghim\]\{height:auto\}/);
});

test('phông chữ nạp từ chính web, không gọi Google Fonts', () => {
  assert.doesNotMatch(vi, /fonts\.googleapis|fonts\.gstatic/);
  for (const m of vi.matchAll(/url\((\/phong-chu\/[^)]+)\)/g)) {
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', m[1])), `thiếu tệp ${m[1]}`);
  }
});

// ─── Màn THẬT của app (scripts/chup-man-that.mjs), không vẽ tay — người dùng đòi giống 100% ───
const MAN = ['tro-ly', 'quy-tac', 'khan-cap', 'phuc-hoi', 'trang-chu', 'dang-goi', 'may-tinh', 'ket-qua', 'cap-cuu'];
const THU_MUC_MAN = path.join(__dirname, '..', 'backend', 'src', 'man-that');
const CHU_MAN = {
  // 25/9/2026: màn phục hồi bỏ dòng "Giờ vàng" rồi dòng "Bắt đầu ngay" (tối giản) — dấu nhận màn là câu khung §11.
  vi: { 'tro-ly': 'Bác khoan', 'quy-tac': 'Quy tắc nhà mình', 'khan-cap': 'Để tôi hỏi con rồi gọi lại', 'phuc-hoi': 'làm TĂNG khả năng xử lý',
    'trang-chu': 'Nói cho cháu nghe', 'dang-goi': 'Người ta đang yêu cầu bác', 'may-tinh': 'Có gì lạ? Dán vào đây.', 'ket-qua': 'Nguy hiểm cao', 'cap-cuu': 'Cấp cứu khi vừa bị lừa' },
  en: { 'tro-ly': 'Please hold off', 'quy-tac': 'Your family rule', 'khan-cap': 'Let me ask my family', 'phuc-hoi': 'increase the chance',
    'trang-chu': 'Talk to me', 'dang-goi': 'What are you being asked to do?', 'may-tinh': 'Something odd? Paste it here.', 'ket-qua': 'High risk', 'cap-cuu': 'Emergency help after a scam' },
};

test('trang nhúng đủ chín màn thật, đúng ngôn ngữ, không cho chạy script', () => {
  for (const [lang, html] of [['vi', vi], ['en', en]]) {
    for (const m of MAN) {
      const khung = html.match(new RegExp(`<iframe[^>]*src="/man-that/${m}\\.${lang}\\.html"[^>]*>`));
      assert.ok(khung, `${lang}: thiếu màn ${m}`);
      assert.match(khung[0], /sandbox="allow-same-origin"/, 'sandbox không có allow-scripts');
      assert.match(khung[0], /aria-hidden="true"/);
    }
  }
});

test('tệp màn thật: đủ 18 tệp, đúng trạng thái đã chụp, không script, không link bấm được', () => {
  for (const lang of ['vi', 'en']) {
    for (const m of MAN) {
      const h = fs.readFileSync(path.join(THU_MUC_MAN, `${m}.${lang}.html`), 'utf8');
      assert.doesNotMatch(h, /<script/i, `${m}.${lang}: có script`);
      assert.strictEqual((h.match(/\shref=/g) || []).length, 1, `${m}.${lang}: chỉ được có link tới app.css`);
      assert.ok(h.includes(CHU_MAN[lang][m]), `${m}.${lang}: không thấy "${CHU_MAN[lang][m]}" — chụp sai màn?`);
      assert.doesNotMatch(h, /__ejoy|id="__/, `${m}.${lang}: còn thẻ của tiện ích trình duyệt`);
    }
  }
});

test('CSS của màn thật chỉ trỏ tới phông tự phục vụ còn tồn tại', () => {
  const css = fs.readFileSync(path.join(THU_MUC_MAN, 'app.css'), 'utf8');
  assert.doesNotMatch(css, /fonts\.googleapis|fonts\.gstatic/);
  for (const m of css.matchAll(/url\((["']?)([^)"']+)\1\)/g)) {
    const u = m[2];
    if (u.startsWith('data:') || u.startsWith('#')) continue;
    assert.ok(u.startsWith('/phong-chu/') && fs.existsSync(path.join(__dirname, '..', 'public', u)), `url chết: ${u}`);
  }
});

test('trang giới thiệu không đòi đăng nhập, và máy chủ có route', () => {
  assert.strictEqual(canDangNhap('/gioi-thieu'), false);
  const sv = fs.readFileSync(path.join(__dirname, '..', 'backend', 'server.js'), 'utf8');
  assert.match(sv, /app\.get\(\['\/gioi-thieu', '\/gioi-thieu\/'\]/);
});

// ─── Mục "Thử ba tin nhắn": kết quả in trên trang phải là kết quả THẬT của bộ luật ───
test('ba tin mẫu: nhãn, dấu hiệu và phần chưa kiểm khớp bộ luật thật, câu chữ khớp catalog', async () => {
  const { analyze } = require('../backend/src/analysis/pipeline');
  const catalog = fs.readFileSync(path.join(__dirname, '..', 'src', 'catalog.ts'), 'utf8');
  for (const lang of ['vi', 'en']) {
    assert.deepStrictEqual(VI_DU[lang].map((v) => v.nhan), ['CAO', 'NGHI_NGO', 'CHUA_THAY'], `${lang}: phải đủ ba mức`);
    for (const v of VI_DU[lang]) {
      const kq = await analyze({ vanBan: v.tin, ngonNgu: lang, khongAI: true });
      assert.strictEqual(kq.aiDaChay, false);
      assert.strictEqual(kq.nhan, v.nhan, `${lang}: "${v.tin}"`);
      for (const [ma] of v.dauHieu) assert.ok(kq.maLyDo.includes(ma), `${lang}: bộ luật không bật ${ma}`);
      assert.strictEqual(v.dauHieu.length === 0, kq.maLyDo.length === 0, 'giấu mất dấu hiệu bộ luật thấy');
      assert.deepStrictEqual(v.chuaKiem.map(([ma]) => ma).sort(), [...kq.chuaKiem].sort(), `${lang}: thiếu phần chưa kiểm của "${v.tin}"`);
      for (const [ma, cau] of [...v.dauHieu, ...v.chuaKiem]) {
        // Một mục catalog là `MÃ: c('vi', 'en')`, có mục viết trên nhiều dòng.
        const muc = catalog.match(new RegExp(`^\\s*${ma}:\\s*c\\(([\\s\\S]*?)\\),\\s*$`, 'm'));
        assert.ok(muc && muc[1].includes(`'${cau}'`), `${ma}: câu "${cau}" không có trong catalog`);
      }
    }
  }
});

test('§HĐ luật 3 — "Chưa kiểm được" có ở cả ba thẻ, cùng cỡ chữ với nhãn', () => {
  for (const [html, nhan] of [[vi, CHU.vi.thuChua], [en, CHU.en.thuChua]]) {
    assert.strictEqual(html.split(`<div class="chua"><b>${nhan}:</b><span>`).length - 1, 3);
  }
  const css = vi.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /\.kq \.chip,\.kq \.chua b,\.kq \.chua span\{font-size:[\d.]+rem/, 'ba phần phải chung MỘT luật cỡ chữ');
  const khac = [...css.matchAll(/([^{}]+)\{[^}]*font-size:/g)].map((m) => m[1].trim())
    .filter((bo) => /\.kq[^,]*\.(chua|chip)/.test(bo));
  assert.strictEqual(khac.length, 1, `có luật khác đè cỡ chữ: ${khac.join(' | ')}`);
});

test('thử tin chạy được khi không có JS: radio thật, có nhãn, thẻ hiện bằng CSS', () => {
  assert.strictEqual((vi.match(/<input type="radio" name="thu"/g) || []).length, 3);
  for (const i of [1, 2, 3]) {
    assert.ok(vi.includes(`for="thu-${i}"`));
    assert.ok(vi.includes(`#thu-${i}:checked~.kq-${i}`));
  }
});

// ─── Số đo: chỉ lấy từ eval/results/latest.json ───
test('số chấm và số trong chú giải bằng đúng bảng nhầm lẫn của phép đo', () => {
  const nham = BAO.chiSo.confusion;
  const nhan = { CAO: CHU.vi.nhanCao, NGHI_NGO: CHU.vi.nhanNghiNgo, CHUA_THAY: CHU.vi.nhanChuaThay };
  const lop = { CAO: 'm-cao', NGHI_NGO: 'm-nghi', CHUA_THAY: 'm-chua' };
  const doan = vi.slice(vi.indexOf('id="so-do"'), vi.indexOf('aria-labelledby="h-bang-chung"'));
  const khoi = { CAO: doan.slice(doan.indexOf('cham-to'), doan.indexOf('cham-nho')), CHUA_THAY: doan.slice(doan.indexOf('cham-nho')) };
  for (const goc of ['CAO', 'CHUA_THAY']) {
    let tong = 0;
    for (const ma of Object.keys(nhan)) {
      const n = nham[`${goc}->${ma}`] || 0;
      tong += n;
      assert.ok(khoi[goc].includes(`</i>${nhan[ma]}: ${n}</li>`), `${goc}->${ma}: chú giải không ghi ${n}`);
      const duong = khoi[goc].match(new RegExp(`<path class="${lop[ma]}" d="([^"]*)"`));
      assert.strictEqual(duong ? duong[1].split('h0').length - 1 : 0, n, `${goc}->${ma}: số chấm`);
    }
    assert.ok(khoi[goc].includes(`<h3>${tong} `), `${goc}: tổng ${tong}`);
  }
  assert.ok(doan.includes(BAO.metadata.ruleVersion), 'phải ghi phiên bản bộ luật đã đo');
});

test('không có phép đo ⇒ nói thẳng là chưa có, không hiện con số nào', () => {
  for (const soDo of [null, {}, { chiSo: {} }]) {
    const html = dungTrangGioiThieu('vi', { apk: null, soDo });
    const doan = html.slice(html.indexOf('id="so-do"'), html.indexOf('aria-labelledby="h-bang-chung"'));
    assert.ok(doan.includes(CHU.vi.sdChuaCo));
    assert.doesNotMatch(doan, /m-cao/);
  }
  const sv = fs.readFileSync(path.join(__dirname, '..', 'backend', 'server.js'), 'utf8');
  assert.match(sv, /dungTrangGioiThieu\([^;]*soDo: docKetQua\(\)/, 'máy chủ phải truyền phép đo thật');
});

test('bằng chứng bên ngoài: có nguồn https, và nói rõ không phải số đo của Khoan Đã', () => {
  for (const [html, c, cau] of [[vi, CHU.vi, /không phải số đo của Khoan Đã/], [en, CHU.en, /not a measurement of Khoan Đã/]]) {
    assert.match(html, /href="https:\/\/www\.nottingham\.ac\.uk\//);
    for (const [, , , link] of c.bcKhac) assert.ok(/^https:\/\//.test(link) && html.includes(`href="${link}"`), link);
    assert.match(c.bcGhi, cau);
    assert.deepStrictEqual(c.bcCot.map(([v]) => v), [22, 18, 4]);
  }
});

test('lối nhảy ở đầu trang đều trỏ tới phần có thật', () => {
  for (const [html, c] of [[vi, CHU.vi], [en, CHU.en]]) {
    for (const [d] of c.menu) assert.ok(html.includes(`id="${d.slice(1)}"`), d);
    const id = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.strictEqual(new Set(id).size, id.length, 'trùng id');
  }
});
