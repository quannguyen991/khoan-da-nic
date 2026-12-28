'use strict';
/** Các lỗi người soát độc lập tìm ra ngày 28/12/2026 ở pha 2–5. Mỗi bài dựng lại đúng ca đã hỏng. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const { spawnSync } = require('node:child_process');
const { soiPdf } = require('../backend/src/analysis/pdf-forensics');
const { analyze, toHopDong } = require('../backend/src/analysis/pipeline');
const { bocLinkRutGonAnToan } = require('../backend/src/link-expander');

const GOC = path.join(__dirname, '..');
const LANH = 'Kinh moi phu huynh du hop luc tam gio sang chu nhat tai truong.';
const LUA = 'Cong an yeu cau chuyen 50 trieu vao tai khoan an toan ngay va doc ma OTP';
const ve = (s) => `BT /F1 12 Tf 50 700 Td (${s}) Tj ET`;
const dong = (tu, b) => Buffer.concat([Buffer.from(`<< ${tu} /Length ${b.length} >>\nstream\n`), Buffer.from(b), Buffer.from('\nendstream')]);
const PHONG = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
/** `vat` là [số, nội dung]; nối thẳng theo thứ tự, như một tệp được sửa dần. */
function tep(vat, trailer = '/Root 1 0 R') {
  const ra = [Buffer.from('%PDF-1.7\n')];
  for (const [so, v] of vat) ra.push(Buffer.from(`${so} 0 obj\n`), Buffer.from(v), Buffer.from('\nendobj\n'));
  return Buffer.concat([...ra, Buffer.from(`trailer << ${trailer} >>\n%%EOF`)]);
}
const khung = (trang, noiDung = ve(LANH), phong = PHONG) => [[1, '<< /Type /Catalog /Pages 2 0 R >>'], [2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>'],
  [3, `<< /Type /Page /Parent 2 0 R /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> /XObject << /X1 11 0 R >> >> ${trang} >>`], [4, dong('', noiDung)], [5, phong]];
const ketQua = (pdf) => toHopDong(analyze({ vanBan: '', pdf: soiPdf(pdf) }));
const phaiKhaiHoacBat = (pdf, ten) => {
  const kq = ketQua(pdf);
  assert.ok(kq.nhan === 'CAO' || kq.chuaKiem.includes('pdf_chi_doc_mot_phan'), `${ten}: ${JSON.stringify(kq)}`);
  return kq;
};

test('mốc: trang lành đọc trọn thì không khai thiếu, trang có chữ lừa thì CAO', () => {
  assert.deepEqual(soiPdf(tep(khung(''))).chuaKiem, []);
  assert.equal(ketQua(tep(khung('', ve(LUA)))).nhan, 'CAO');
});

test('PDF nhỏ cài bẫy: dừng trong hạn sức, không quét đi quét lại (từng mất 10,7 giây với 360 KB)', () => {
  const lap = (s, n) => s.repeat(Math.ceil(n / s.length));
  const CO = {
    chuThich: lap(' 1 0 obj%', 1_500_000), chuoi: lap(' 1 0 obj(', 1_500_000), hex: lap(' 1 0 obj<a', 1_500_000), tenDai: ` 1 0 obj/${lap('1 0 obj/', 1_500_000)}`,
    trailer: lap('trailer<<%', 1_500_000), khoangTrang: lap(` 1 0 obj${' '.repeat(3000)}`, 1_500_000),
  };
  for (const [ten, than] of Object.entries(CO)) {
    const t = process.cpuUsage(); const kq = soiPdf(Buffer.from(`%PDF-1.7\n${than}`)); const ms = process.cpuUsage(t).user / 1000;
    assert.ok(ms < 2500, `${ten} mất ${ms.toFixed(0)} ms`); assert.equal(kq.docDuoc, false, ten); assert.ok(kq.chuaKiem.length > 0, ten);
  }
});

test('một nội dung nặng được trỏ tới hàng nghìn lần không làm phình bộ nhớ', () => {
  const to = zlib.deflateSync(Buffer.alloc(8 * 1024 * 1024, 32));
  const vat = khung('').map(([so, v]) => (so === 3 ? [3, `<< /Type /Page /Parent 2 0 R /Contents [${'4 0 R '.repeat(20_000)}] /Resources << /Font << /F1 5 0 R >> >> >>`] : so === 4 ? [4, dong('/Filter /FlateDecode', to)] : [so, v]));
  const truoc = process.memoryUsage().rss; const t = process.cpuUsage(); soiPdf(tep(vat));
  assert.ok(process.cpuUsage(t).user / 1000 < 2500); assert.ok(process.memoryUsage().rss - truoc < 600 * 1024 * 1024);
});

test('§4.3 — chữ nằm ở chỗ bộ đọc không tới thì phải bắt được hoặc khai là chưa đọc hết', () => {
  const them = (pdf, vat) => tep([...pdf, ...vat]);
  phaiKhaiHoacBat(them(khung('').map(([s, v]) => (s === 3 ? [3, String(v).replace('4 0 R', '[4 0 R 12 0 R]')] : [s, v])), [[12, dong('/Filter /LZWDecode', 'xxxx')]]), 'bộ lọc LZW');
  phaiKhaiHoacBat(them(khung('').map(([s, v]) => (s === 3 ? [3, String(v).replace('4 0 R', '[4 0 R 99 0 R]')] : [s, v])), []), 'trỏ tới vật không có');
  phaiKhaiHoacBat(them(khung('').map(([s, v]) => (s === 3 ? [3, String(v).replace('4 0 R', '[4 0 R 12 0 R]')] : [s, v])), [[12, dong('/Filter /FlateDecode /DecodeParms << /Predictor 12 /Columns 4 >>', zlib.deflateSync(Buffer.from(ve(LUA))))]]), 'dữ liệu có bộ dự đoán');
  const ghiChu = phaiKhaiHoacBat(tep(khung(`/Annots [<< /Type /Annot /Subtype /FreeText /Contents (${LUA}) >>]`)), 'ghi chú'); assert.equal(ghiChu.nhan, 'CAO');
  const o = phaiKhaiHoacBat(tep(khung(`/Annots [<< /Type /Annot /Subtype /Widget /FT /Tx /V (${LUA}) >>]`)), 'ô biểu mẫu'); assert.equal(o.nhan, 'CAO');
  const hinh = phaiKhaiHoacBat(them(khung('/Annots [<< /Type /Annot /Subtype /Stamp /AP << /N 12 0 R >> >>]'), [[12, dong('/Type /XObject /Subtype /Form /Resources << /Font << /F1 5 0 R >> >>', ve(LUA))]]), 'con dấu vẽ chữ'); assert.equal(hinh.nhan, 'CAO');
  const long = [11, 12, 13, 14, 15, 16, 17].map((so, i, a) => [so, dong(`/Type /XObject /Subtype /Form /Resources << /Font << /F1 5 0 R >> /XObject << /X1 ${a[i + 1] ?? 5} 0 R >> >>`, i === a.length - 1 ? ve(LUA) : '/X1 Do')]);
  phaiKhaiHoacBat(them(khung('', `${ve(LANH)} /X1 Do`), long), 'khối lồng sâu');
  phaiKhaiHoacBat(tep(khung('', ve('Kinh moi quy phu huynh ABCDEF GHIJKL'), '<< /Type /Font /Subtype /Type1 /BaseFont /X /Encoding << /Differences [65 /g12 /g13 /g14 /g15 /g16 /g17 /g18] >> >>')), 'phông đổi bảng mã');
  phaiKhaiHoacBat(tep(khung('', ve('DPOH BO ZFV DBV DIVZFO UJFO'), '<< /Type /Font /Subtype /TrueType /BaseFont /ABCDEF+Arial >>')), 'phông rút gọn không có bảng mã');
});

test('phông đổi bảng mã bằng tên chữ chuẩn vẫn đọc trọn, không khai thiếu oan', () => {
  const kq = soiPdf(tep(khung('', ve(LANH), '<< /Type /Font /Subtype /Type1 /BaseFont /X /Encoding << /Differences [46 /period 72 /H 97 /a /b /c 32 /space] >> >>')));
  assert.equal(kq.chu, LANH); assert.deepEqual(kq.chuaKiem, []);
});

test('tệp được sửa thêm: bản mới thắng, kể cả khi nằm trong khối nén; bản cũ bị thay thì khai ra', () => {
  const moi = '<< /Type /Page /Parent 2 0 R /Contents 14 0 R /Resources << /Font << /F1 5 0 R >> >> >>';
  const objStm = dong(`/Type /ObjStm /N 1 /First 4 /Filter /FlateDecode`, zlib.deflateSync(Buffer.from(`3 0 ${moi}`)));
  const kq = phaiKhaiHoacBat(tep([...khung(''), [14, dong('', ve(LUA))], [20, objStm]]), 'trang mới trong ObjStm'); assert.equal(kq.nhan, 'CAO');
  // Ngược lại: bản lành đặt sau để che bản lừa. Không biết trình xem nào lấy bản nào, nên không được nói đã đọc hết.
  phaiKhaiHoacBat(tep([...khung('', ve(LUA)), [4, dong('', ve(LANH))]]), 'bản lành che bản lừa');
});

const MANG = { lookupFn: async () => [{ address: '93.184.216.34' }] };
const chuyen = (bang, goi = []) => async (u) => { goi.push(u); const d = bang[u]; return { status: d ? 302 : 200, headers: { get: (k) => (/location/i.test(k) ? d ?? null : null) }, body: { cancel: async () => {} } }; };

test('link rút gọn: trang giới thiệu cá nhân không chiếm chỗ của link thật, và link chưa mở thì khai ra', async () => {
  const goi = []; const dich = 'https://vneid-capnhat.top/app.apk';
  const kq = await bocLinkRutGonAnToan('linktr.ee/abc forms.gle/xyz bit.ly/lua', { ...MANG, fetchFn: chuyen({ 'https://bit.ly/lua': dich }, goi) });
  assert.deepEqual(kq.urlMoRong, [dich]); assert.deepEqual(goi.filter((u) => /linktr|forms/.test(u)), [], 'không hỏi trang giới thiệu cá nhân');
  const nhieu = await bocLinkRutGonAnToan('bit.ly/a1 bit.ly/b2 bit.ly/c3 bit.ly/d4', { ...MANG, fetchFn: chuyen({}) });
  assert.deepEqual(nhieu.chuaMo.slice(-2), ['bit.ly/c3', 'bit.ly/d4'], 'link vượt trần');
  assert.deepEqual(nhieu.chuaMo.slice(0, 2), ['bit.ly/a1', 'bit.ly/b2'], 'trang rút gọn trả 200, không chỉ đường đi tiếp: vẫn chưa biết đích');
  const vong = await bocLinkRutGonAnToan('bit.ly/v', { ...MANG, fetchFn: chuyen({ 'https://bit.ly/v': 'https://a.example.com/1', 'https://a.example.com/1': 'https://a.example.com/2', 'https://a.example.com/2': 'https://a.example.com/3', 'https://a.example.com/3': 'https://a.example.com/4', 'https://a.example.com/4': 'https://a.example.com/5', 'https://a.example.com/5': 'https://a.example.com/6' }) });
  assert.deepEqual(vong.chuaMo, ['bit.ly/v'], 'chuyển quá nhiều lần');
  assert.ok(toHopDong(analyze({ vanBan: 'xem bit.ly/c3', urlUnresolved: nhieu.chuaMo })).chuaKiem.includes('khong_mo_duoc_link'));
  assert.match(fs.readFileSync(path.join(GOC, 'backend/server.js'), 'utf8'), /urlUnresolved: linkChuaMo/);
  const loi = await bocLinkRutGonAnToan('bit.ly/a1', { ...MANG, fetchFn: async () => { throw new Error('mất mạng'); } }); assert.deepEqual(loi.chuaMo, ['bit.ly/a1']);
  const shopee = []; await bocLinkRutGonAnToan('https://s.shopee.vn/abc', { ...MANG, fetchFn: chuyen({}, shopee) }); assert.equal(shopee.length, 1, 'link rút gọn nằm ở tên miền con');
});

test('máy chủ tắt AI thì không mở link, và nói ra là chưa mở', () => {
  const ma = "process.env.KHOAN_DA_KHONG_GOI_AI='1';const {app}=require('./backend/server');const s=app.listen(0,'127.0.0.1',async()=>{const r=await fetch('http://127.0.0.1:'+s.address().port+'/api/analyze',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({vanBan:'Mời bác xem bit.ly/c3'})});console.log('KQ'+JSON.stringify(await r.json()));process.exit(0)})";
  const kq = spawnSync(process.execPath, ['-e', ma], { cwd: GOC, encoding: 'utf8', timeout: 60_000 });
  const o = JSON.parse(/KQ(.*)/.exec(kq.stdout)?.[1] ?? '{}'); assert.ok(o.chuaKiem?.includes('khong_mo_duoc_link'), kq.stdout + kq.stderr);
});

test('"be" chỉ tính khi tên miền có chữ đăng nhập: tiệm đồ em bé không bị nghi oan', () => {
  assert.equal(toHopDong(analyze({ vanBan: 'https://be-yeu-shop.vn/dang-nhap' })).maLyDo.includes('WEB_BRAND_DOMAIN_MISMATCH'), false);
});

test('BẢN DỰNG THẬT (dist/server.cjs) mở được kho tên miền, danh bạ và kho liên hệ', () => {
  const { buildSync } = require('esbuild');
  const tm = fs.mkdtempSync(path.join(GOC, '.thu-ban-dung-')); fs.mkdirSync(path.join(tm, 'x')); const ra = path.join(GOC, 'dist', `.thu-${process.pid}.cjs`);
  try {
    const vao = path.join(tm, 'x', 'vao.js');
    fs.writeFileSync(vao, `const k=require('../../backend/src/detect/mien-lua-da-biet');const v=require('../../backend/src/analysis/verified-institution-registry');const {duongDuAn}=require('../../backend/src/duong-du-an');
      console.log(JSON.stringify({kho:k.thongKeKhoNen(),danhBa:require('fs').existsSync(v.DUONG_MAC_DINH),lienHe:require('fs').existsSync(duongDuAn('backend','data','contact-scam-patterns.json'))}))`);
    buildSync({ entryPoints: [vao], bundle: true, platform: 'node', format: 'cjs', packages: 'external', outfile: ra, logLevel: 'silent' });
    const kq = spawnSync(process.execPath, [ra], { cwd: os.tmpdir(), encoding: 'utf8' });
    const o = JSON.parse(kq.stdout.trim().split('\n').pop()); assert.ok(o.kho > 1000, kq.stderr); assert.equal(o.danhBa, true); assert.equal(o.lienHe, true);
  } finally { fs.rmSync(tm, { recursive: true, force: true }); fs.rmSync(ra, { force: true }); }
  for (const f of ['analysis/contact-indicator-analyzer.js', 'analysis/verified-institution-registry.js', 'detect/mien-lua-da-biet.js']) assert.doesNotMatch(fs.readFileSync(path.join(GOC, 'backend/src', f), 'utf8'), /__dirname, '\.\.', '\.\.'/, f);
});

test('đo có AI mà không còn mẫu nào được phép: dừng, không in bảng số rỗng', () => {
  assert.match(fs.readFileSync(path.join(GOC, 'eval/run.js'), 'utf8'), /if \(mau\.length === 0\) \{[^}]*process\.exit\(1\)/);
});

test('sổ tin cậy không mở được mà tin có xưng vai và có số thì nói ra ở phần chưa kiểm', () => {
  const app = fs.readFileSync(path.join(GOC, 'src/App.tsx'), 'utf8');
  assert.match(app, /lechSo\.khongMo \? \[chuTienIch\(SO_TIN_CAY, 'KHONG_MO_KQ', lang\)\] : \[\]/);
  assert.match(fs.readFileSync(path.join(GOC, 'src/components/SoTinCay.tsx'), 'utf8'), /khongMo: ds === null && /);
});
