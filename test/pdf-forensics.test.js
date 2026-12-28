'use strict';
/** PHA 2 · 28/12/2026 — soi tệp PDF: đọc cấu trúc, không chạy gì trong tệp, và nói rõ khi không đọc được (§4.3). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { soiPdf, docPdfGui, tinHieuTuPdf, MA_CHUA_KIEM_PDF, TOI_DA_BYTE } = require('../backend/src/analysis/pdf-forensics');
const { analyze, toHopDong } = require('../backend/src/analysis/pipeline');

const hex = (s) => Buffer.from(s, 'utf16le').swap16().toString('hex');
/** PDF nhỏ nhất đủ để thử: phông Type0 với bảng ToUnicode, dòng lệnh trang có nén hoặc không. */
function taoPdf({ dong = [], creator = 'Microsoft Word 2019', nen = true, them = '', trailer = '', trang = '', vatThem = [] } = {}) {
  const cmap = 'begincmap 1 begincodespacerange <0000> <FFFF> endcodespacerange 1 beginbfrange <0000> <FFFF> <0000> endbfrange endcmap';
  const ve = `BT /F1 14 Tf 60 780 Td ${dong.map((d) => `<${hex(d)}> Tj 0 -22 Td`).join(' ')} ET ${them}`;
  const dongNen = (s) => (nen ? { d: '/Filter /FlateDecode', b: zlib.deflateSync(Buffer.from(s, 'latin1')) } : { d: '', b: Buffer.from(s, 'latin1') });
  const stream = (s) => { const x = dongNen(s); return Buffer.concat([Buffer.from(`<< /Length ${x.b.length} ${x.d} >>\nstream\n`), x.b, Buffer.from('\nendstream')]); };
  const vat = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> /XObject << /I0 9 0 R >> >> ${trang} >>`, stream(ve),
    '<< /Type /Font /Subtype /Type0 /ToUnicode 6 0 R /DescendantFonts [7 0 R] >>', stream(cmap), '<< /Type /Font /Subtype /CIDFontType2 /DW 500 >>',
    `<< /Creator (${creator}) /Producer (${creator}) >>`, '<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /Length 1 >>\nstream\nx\nendstream', ...vatThem];
  const ds = [Buffer.from('%PDF-1.7\n')];
  vat.forEach((v, i) => ds.push(Buffer.from(`${i + 1} 0 obj\n`), Buffer.isBuffer(v) ? v : Buffer.from(v, 'latin1'), Buffer.from('\nendobj\n')));
  ds.push(Buffer.from(`trailer << /Root 1 0 R /Info 8 0 R ${trailer} >>\n%%EOF`));
  return Buffer.concat(ds);
}
const LENH_BAT = ['LỆNH BẮT TẠM GIAM', 'Cơ quan cảnh sát điều tra Bộ Công an yêu cầu ông Nguyễn Văn A', 'giữ bí mật, không được báo ai, chuyển 50 triệu tiền bảo lãnh', 'vào tài khoản 0123456789 trước 17 giờ hôm nay.'];
const kiem = (pdf, vanBan = '') => toHopDong(analyze({ vanBan, pdf: soiPdf(pdf) }));

test('đọc đúng chữ tiếng Việt, tệp nén và không nén', () => {
  for (const nen of [true, false]) {
    const kq = soiPdf(taoPdf({ dong: LENH_BAT, nen }));
    assert.equal(kq.docDuoc, true); assert.equal(kq.chu, LENH_BAT.join('\n')); assert.deepEqual(kq.chuaKiem, []);
  }
});

test('chữ đặt rời từng ký tự (PDF in từ trình duyệt) vẫn ghép lại thành từ', () => {
  const veRoi = (s) => `BT /F1 10 Tf ${[...s].map((c, i) => `1 0 0 1 ${50 + i * 5} 700 Tm <${hex(c)}> Tj`).join(' ')} ET`;
  assert.equal(soiPdf(taoPdf({ them: veRoi('chuyển tiền ngay đi') })).chu, 'chuyển tiền ngay đi');
});

test('lệnh bắt gửi bằng PDF: chữ trong tệp đi qua đúng bộ luật chung', () => {
  assert.equal(kiem(taoPdf({ dong: LENH_BAT })).nhan, 'CAO', 'soạn bằng Word vẫn bị bắt nhờ chữ');
  const kq = kiem(taoPdf({ dong: LENH_BAT, creator: 'Canva' }));
  assert.equal(kq.nhan, 'CAO'); assert.ok(kq.maLyDo.includes('ID_FORGED_LEGAL_DOC')); assert.deepEqual(kq.daKiem, ['tep_pdf']);
  assert.equal(kiem(taoPdf({ dong: ['GIẤY MỜI HỌP PHỤ HUYNH', 'Kính mời phụ huynh em Nguyễn Văn B dự họp lúc 8 giờ chủ nhật.'] })).nhan, 'CHUA_THAY');
});

test('phần mềm tạo tệp: Canva, Chrome là dấu hiệu khi tệp là giấy tố tụng; Word và WPS chỉ là ngữ cảnh', () => {
  const co = (creator, dong) => tinHieuTuPdf(soiPdf(taoPdf({ creator, dong }))).length;
  const tieuDe = ['LỆNH BẮT TẠM GIAM', 'Họ và tên: Nguyễn Văn A, sinh năm 1950.'];
  for (const c of ['Canva', 'Mozilla/5.0 HeadlessChrome/151.0', 'wkhtmltopdf 0.12', 'Adobe Photoshop']) assert.equal(co(c, tieuDe), 1, c);
  for (const c of ['Microsoft Word 2019', 'WPS Writer', '']) assert.equal(co(c, tieuDe), 0, c);
  assert.equal(co('Canva', ['Thực đơn đám cưới', 'Món khai vị gồm gỏi và súp cua']), 0);
  assert.equal(co('Skia/PDF', ['Báo mới hôm nay', 'Công an đọc lệnh bắt tạm giam đối tượng lừa đảo người già']), 0, 'bài báo in ra PDF');
  assert.equal(soiPdf(taoPdf({ creator: 'WPS Writer', dong: tieuDe })).phanMem.ten, 'WPS');
});

test('§4.3 — hỏng, khoá, quét, quá lớn: mỗi cách một mã, và không bao giờ ra "chưa thấy dấu hiệu"', () => {
  const CO = {
    pdf_hong: Buffer.from('%PDF-1.7\nabc'), pdf_bi_khoa: taoPdf({ dong: LENH_BAT, trailer: '/Encrypt 8 0 R' }),
    pdf_khong_co_chu: taoPdf({ them: 'q 500 0 0 700 0 0 cm /I0 Do Q' }), pdf_qua_lon: Buffer.alloc(TOI_DA_BYTE + 1),
  };
  for (const [ma, tep] of Object.entries(CO)) {
    const kq = kiem(tep); assert.deepEqual([kq.chuaKiem.includes(ma), kq.daKiem], [true, []], ma); assert.notEqual(kq.nhan, 'CHUA_THAY', ma);
    const kem = kiem(tep, 'Con gửi bố mẹ tệp này nhé'); assert.ok(kem.chuaKiem.includes(ma)); assert.notEqual(kem.nhan, 'CHUA_THAY', `${ma} kèm chữ`);
  }
  for (const rac of [null, Buffer.alloc(0), Buffer.from('MZ\x90'), taoPdf({ dong: LENH_BAT }).subarray(0, 200)]) assert.equal(soiPdf(rac).docDuoc, false);
  assert.ok(analyze({ vanBan: '', pdf: {} }).chuaKiem.includes('pdf_hong'), 'đối tượng rỗng cũng phải khai');
});

test('§4.3 — đọc được một phần và chữ ký số chưa kiểm thì khai ra', () => {
  const anh = soiPdf(taoPdf({ dong: LENH_BAT, them: '/I0 Do' })); assert.ok(anh.docDuoc && anh.chuaKiem.includes('pdf_chi_doc_mot_phan'));
  const ky = soiPdf(taoPdf({ dong: LENH_BAT, vatThem: ['<< /Type /Sig /ByteRange [0 1 2 3] /Contents <00> >>'] }));
  assert.equal(ky.coChuKySo, true); assert.ok(ky.chuaKiem.includes('pdf_chua_kiem_chu_ky'));
  assert.equal(kiem(taoPdf({ dong: LENH_BAT, vatThem: ['<< /Type /Sig /ByteRange [0 1 2 3] /Contents <00> >>'] })).nhan, 'CAO', 'có chữ ký số không hạ mức');
});

test('mã chạy trong tệp chỉ được ghi nhận, và mô-đun không có đường nào để chạy hay gọi mạng', () => {
  globalThis.__pdfDaChay = false;
  const kq = soiPdf(taoPdf({ dong: LENH_BAT, vatThem: ['<< /S /JavaScript /JS (globalThis.__pdfDaChay = true) >>'] }));
  assert.equal(kq.coMaChay, true); assert.equal(globalThis.__pdfDaChay, false);
  const ma = fs.readFileSync(path.join(__dirname, '../backend/src/analysis/pdf-forensics.js'), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  assert.doesNotMatch(ma, /\beval\b|new Function|child_process|\bvm\b|\bfetch\b|node:(?:https?|net|dns|fs)/);
});

test('đường dẫn gắn trong tệp cũng được soi', () => {
  const kq = kiem(taoPdf({ dong: ['Mời bác bấm vào nút bên dưới để xem hồ sơ của mình'], trang: '/Annots [<< /Type /Annot /A << /S /URI /URI (https://vietcombank-xacminh.top/login) >> >>]' }));
  assert.ok(kq.maLyDo.includes('WEB_BRAND_DOMAIN_MISMATCH'));
});

test('tệp cố ý làm treo máy: dừng đúng hạn sức', () => {
  const bom = zlib.deflateSync(Buffer.alloc(80 * 1024 * 1024, 65));
  const nhieuBom = Array.from({ length: 30 }, () => Buffer.concat([Buffer.from(`<< /Type /ObjStm /N 20000 /First 0 /Filter /FlateDecode /Length ${bom.length} >>\nstream\n`), bom, Buffer.from('\nendstream')]));
  const mang = `[${'1 '.repeat(400_000)}]`; const dau = Array.from({ length: 20_000 }, (_, i) => `${i + 100} 0`).join(' ');
  const chong = zlib.deflateSync(Buffer.from(`${dau} ${mang}`));
  const objStm = Buffer.concat([Buffer.from(`<< /Type /ObjStm /N 20000 /First ${dau.length + 1} /Filter /FlateDecode /Length ${chong.length} >>\nstream\n`), chong, Buffer.from('\nendstream')]);
  for (const vatThem of [nhieuBom, [objStm], ['['.repeat(100_000)], [`(${'('.repeat(2_000_000)}`]]) {
    const t = process.cpuUsage(); const kq = soiPdf(taoPdf({ dong: LENH_BAT, vatThem })); const ms = process.cpuUsage(t).user / 1000;
    assert.ok(ms < 2500, `mất ${ms.toFixed(0)} ms`); assert.equal(typeof kq.docDuoc, 'boolean');
  }
});

test('tệp gửi lên máy chủ: base64, data URL, và lời báo tệp quá lớn', () => {
  const b = taoPdf({ dong: LENH_BAT }).toString('base64');
  assert.equal(docPdfGui(undefined), undefined); assert.equal(docPdfGui(b).docDuoc, true); assert.equal(docPdfGui(`data:application/pdf;base64,${b}`).docDuoc, true);
  assert.deepEqual(docPdfGui('data:application/pdf;qua-lon').chuaKiem, ['pdf_qua_lon']); assert.deepEqual(docPdfGui({}).chuaKiem, ['pdf_hong']);
});

test('mọi mã PDF có câu tiếng Việt và tiếng Anh trong danh mục', () => {
  const cat = fs.readFileSync(path.join(__dirname, '../src/catalog.ts'), 'utf8');
  for (const m of [...MA_CHUA_KIEM_PDF, 'tep_pdf', 'qr_khong_ghi_ten_nguoi_nhan']) assert.match(cat, new RegExp(`\\b${m}: c\\('[^']+', '[^']+'\\)`), m);
});

test('đo qua HTTP: tệp đi hết đường máy chủ, tệp vài MB không bị chặn, tệp hỏng không ra "chưa thấy dấu hiệu"', async () => {
  process.env.KHOAN_DA_KHONG_GOI_AI = '1';
  const server = require('../backend/server').app.listen(0);
  await new Promise((r) => server.once('listening', r));
  const goi = async (duong, body) => {
    const r = await fetch(`http://127.0.0.1:${server.address().port}${duong}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return { ma: r.status, kq: await r.json() };
  };
  const b64 = (b) => `data:application/pdf;base64,${b.toString('base64')}`;
  try {
    const that = await goi('/api/analyze', { pdf: b64(taoPdf({ dong: LENH_BAT })) });
    assert.equal(that.ma, 200); assert.equal(that.kq.nhan, 'CAO'); assert.ok(that.kq.daKiem.includes('tep_pdf'));
    assert.equal(Object.keys(that.kq).length, 7, 'hợp đồng vẫn đúng bảy trường');
    const nang = await goi('/api/analyze', { pdf: b64(Buffer.concat([taoPdf({ dong: LENH_BAT }), Buffer.alloc(3_000_000, 32)])) });
    assert.equal(nang.ma, 200); assert.equal(nang.kq.nhan, 'CAO');
    const hong = await goi('/api/analyze', { vanBan: 'Bác xem giúp cháu tệp này.', pdf: b64(Buffer.from('không phải pdf')) });
    assert.notEqual(hong.kq.nhan, 'CHUA_THAY'); assert.ok(hong.kq.chuaKiem.includes('pdf_hong'));
  } finally { server.close(); }
});
