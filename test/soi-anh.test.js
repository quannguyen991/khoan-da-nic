'use strict';
/** Phase 4 — soi ảnh biên lai. Bắt đúng mâu thuẫn, KHÔNG vu cho biên lai bình thường, không gửi ảnh đi. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { buildSync } = require('esbuild');

const doc = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const nap = (p) => { const m = { exports: {} }; new Function('module', 'exports', 'require', buildSync({ entryPoints: [require('node:path').join(__dirname, '..', p)], bundle: true, format: 'cjs', write: false }).outputFiles[0].text)(m, m.exports, require); return m.exports; };
const K = nap('src/lib/kiem-anh.ts');
const LUC = new Date(2026, 11, 27, 15, 0);          // Chủ nhật
const ma = (...dong) => K.kiemChu(dong, LUC).mauThuan.map((x) => x.ma);

test('biên lai bình thường không bị báo mâu thuẫn nào', () => {
  for (const b of [
    ['Chuyển tiền thành công', '1.500.000 VND', 'Chủ nhật 27/12/2026 14:32', 'Tên người nhận', 'NGUYEN THI HOA', 'Nội dung: tra tien an', 'Mã giao dịch FT26361123456789'],
    ['Giao dịch thành công', '-2,350,000 VND', '14:32:10 26/12/2026', 'Người thụ hưởng: CONG TY TNHH ABC', 'Phí: 0 VND'],
    ['Số tiền: 5.200.000 đ', 'Bằng chữ: Năm triệu hai trăm nghìn đồng chẵn', 'Phí 3.300 đ'],
    ['12.000,00 VND', 'Thẻ hết hạn 31/12/2029'],
    ['Nộp thuế thành công', 'Người thụ hưởng: KHO BAC NHA NUOC HA NOI', '1.000.000 VND'],
    ['Đăng nhập VNeID', 'vneid.gov.vn', 'Tải trên play.google.com'],
    ['Liên hệ hotro@bank.com.vn', 'Dịch vụ công quốc gia dichvucong.gov.vn'],
  ]) assert.deepStrictEqual(ma(...b), [], b.join(' | '));
});

test('từng loại mâu thuẫn được gọi đúng tên', () => {
  const ca = [
    [['15.00.000 VND'], 'SO_TIEN_SAI_NHOM'], [['1.5000.000 đ'], 'SO_TIEN_SAI_NHOM'],
    [['Số tiền 500.000 đ', 'Bằng chữ: Năm triệu đồng'], 'SO_VA_CHU_KHAC_NHAU'],
    [['14:32 28/12/2026'], 'GIO_TUONG_LAI'], [['23:59 27/12/2026'], 'GIO_TUONG_LAI'],
    [['31/02/2026'], 'NGAY_KHONG_CO'], [['Thứ hai, 27/12/2026 10:00'], 'THU_SAI_NGAY'],
    [['Nội dung: nop tien phat Cong an quan 1', 'Người nhận: TRAN VAN NAM'], 'TEN_CA_NHAN_CO_QUAN'],
    [['Người thụ hưởng', 'LE THI B', 'Tòa án nhân dân'], 'TEN_CA_NHAN_CO_QUAN'],
    [['Đăng nhập VNeID', 'vneid-xacthuc.com'], 'DIA_CHI_KHONG_GOV'], [['Dịch vụ công', 'dichvucong-gov.vn'], 'DIA_CHI_KHONG_GOV'],
  ];
  for (const [d, m] of ca) assert.deepStrictEqual(ma(...d), [m], d.join(' | '));
  // Máy đọc chữ hay lẫn "." và ",": chỉ nhắc nhìn lại, không gọi là mâu thuẫn.
  const l = K.kiemChu(['1.500,000 VND'], LUC);
  assert.deepStrictEqual([l.mauThuan.length, l.luuY[0].ma], [0, 'DAU_CACH_LAN_LON']);
});

test('đọc số tiền bằng chữ; chữ lạ thì không đoán', () => {
  for (const [c, n] of [['Năm triệu hai trăm nghìn đồng', 5200000], ['Mười lăm triệu', 15e6], ['Hai mươi mốt nghìn', 21000], ['Một trăm linh năm triệu', 105e6], ['Một tỷ hai trăm triệu đồng chẵn', 12e8]]) assert.strictEqual(K.soTuChu(c), n, c);
  for (const c of ['', 'abc triệu', 'triệu']) assert.strictEqual(K.soTuChu(c), null, c);
});

/** Vẽ chữ số kiểu 7 đoạn, đủ để có hình liền một khối. */
function veSo(so, { lech = -1, dy = 0, tl = 1, dem = 0, toi = false, nghieng = 0 } = {}) {
  const DOAN = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgcde', 'abc', 'abcdefg', 'abcfgd'];
  const cao = 30, rong = 16, W = so.length * 24 + 20, H = 60; const data = new Uint8ClampedArray(W * H * 4).fill(toi ? 20 : 250);
  const to = (x, y, w, h) => { for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) { const J = Math.round(j + i * nghieng); if (J >= 0 && J < H && i < W) data.fill(toi ? 240 : 20, (J * W + i) * 4, (J * W + i) * 4 + 3); } };
  [...so].forEach((c, k) => {
    const x = 10 + k * 24; if (!/\d/.test(c)) { to(x + 8, 42, 3, 3); return; }
    const s = k === lech ? tl : 1; const h = Math.round(cao * s), w = rong; const y = 15 + (cao - h) + (k === lech ? dy : 0); const g = (h >> 1) - 1;
    const O = { a: [0, 0, w, 3], b: [w - 3, 0, 3, g + 2], c: [w - 3, g, 3, h - g], d: [0, h - 3, w, 3], e: [0, g, 3, h - g], f: [0, 0, 3, g + 2], g: [0, g, w, 3] };
    for (const d of DOAN[Number(c)]) { const [a, b, ww, hh] = O[d]; to(x + a, y + b, ww, hh); }
  });
  return { a: { data, width: W, height: H }, n: (so.match(/\d/g) || []).length + dem };
}

test('chữ số lệch dòng hoặc khác cỡ bị bắt; đều, nền tối, ảnh nghiêng thì không', () => {
  const do_ = (s, o) => { const v = veSo(s, o); return K.lechDongSo(v.a, v.n); };
  for (const o of [{}, { toi: true }, { nghieng: 0.04 }]) assert.strictEqual(do_('12.750.000', o).lech, false, JSON.stringify(o));
  for (const o of [{ lech: 0, dy: 5 }, { lech: 4, dy: -5 }, { lech: 1, tl: 0.8 }]) assert.strictEqual(do_('12.750.000', o).lech, true, JSON.stringify(o));
  assert.strictEqual(do_('12.750.000', { dem: 2 }), null, 'đếm không khớp thì khai là không đo được');
  assert.strictEqual(K.lechDongSo({ data: new Uint8ClampedArray(40 * 40 * 4).fill(255), width: 40, height: 40 }, 6), null);
});

const khoi = (ten, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(ten, 4, 'latin1'); d.copy(b, 8); return b; };
const png = (...k) => new Uint8Array(Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), ...k]));

test('dấu phần mềm chỉ tính trong khối mô tả; đọc dở thì khai là chưa đọc hết', () => {
  const canva = png(khoi('iTXt', Buffer.from('XML:com.adobe.xmp\0\0\0\0\0<xmp:CreatorTool>Canva (Renderer)</xmp:CreatorTool>')), khoi('IEND', Buffer.alloc(0)));
  assert.deepStrictEqual(K.dauPhanMem(canva), { thay: [{ ma: 'PHAN_MEM_SUA_ANH', chiTiet: 'Canva' }], docHet: true });
  assert.deepStrictEqual(K.dauPhanMem(png(khoi('IDAT', Buffer.from('..Canva Figma..')), khoi('IEND', Buffer.alloc(0)))).thay, [], 'chữ trong điểm ảnh không tính');
  assert.strictEqual(K.dauPhanMem(canva.slice(0, 40)).docHet, false);
  const ex = Buffer.from('Exif\0\0Adobe Photoshop 25.0'); const len = Buffer.alloc(2); len.writeUInt16BE(ex.length + 2);
  assert.strictEqual(K.dauPhanMem(new Uint8Array(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe1]), len, ex, Buffer.from([0xff, 0xda, 0, 2])]))).thay[0].chiTiet, 'Photoshop');
  for (const rac of [[], [1, 2, 3], [0xff, 0xd8, 0xff, 0xe1, 0, 0]]) assert.doesNotThrow(() => K.dauPhanMem(new Uint8Array(rac)));
});

const nen = (f, w = 90, h = 190) => { const data = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) data.set([...f(x / w, y / h), 255], (y * w + x) * 4); return { data, width: w, height: h }; };
const manA = (x, y) => (y < 0.25 ? [20, 120, 60] : y > 0.85 && x > 0.1 && x < 0.9 ? [20, 120, 60] : x < 0.4 && y % 0.1 < 0.03 ? [60, 60, 60] : [250, 250, 250]);
const manB = (x, y) => (x > 0.5 ? [180, 30, 40] : y % 0.3 < 0.1 ? [30, 30, 90] : [240, 220, 200]);
const mauCua = (id, a) => ({ id, dHash: K.dHash(a), pHash: K.pHash(a), mau: K.mauSac(a) });

test('so khung: nhận lại ảnh đổi cỡ, không nhận nhầm khung khác, kho rỗng thì khai chưa kiểm', () => {
  const ds = [mauCua('A', nen(manA)), mauCua('B', nen(manB))];
  assert.strictEqual(K.soMau(nen(manA, 332, 720), ds), 'A'); assert.strictEqual(K.soMau(nen(manB, 200, 400), ds), 'B');
  assert.strictEqual(K.soMau(nen((x, y) => [255 * x, 255 * y, 90]), ds), null);
  assert.strictEqual(K.soMau(nen(manA), []), null);
  const kho = JSON.parse(doc('src/config/mau-man-hinh.json'));
  assert.ok(Buffer.byteLength(JSON.stringify(kho)) < 200_000);
  for (const m of kho.mau) assert.ok(/^[0-9a-f]{16}$/.test(m.dHash) && /^[0-9a-f]{16}$/.test(m.pHash) && m.mau.length === 64, m.id);
});

const vao = (x) => ({ dauTep: null, rong: 1080, cao: 2340, diem: nen(manA), dong: null, catO: () => null, mau: [], bayGio: LUC, ...x });

test('soiAnh: không đọc được gì thì mọi thứ nằm ở chuaKiem; luôn khai "tiền đã vào chưa"', () => {
  const k = K.soiAnh(vao({}));
  assert.deepStrictEqual([k.mauThuan, k.luuY, k.daKiem], [[], [], []]);
  assert.deepStrictEqual([...k.chuaKiem].sort(), ['BIEN_LAI_CO_THAT', 'CHU', 'DAU_TEP', 'HINH_SO', 'HINH_TK', 'KHUNG', 'MA_GIAO_DICH', 'TIEN_DA_VAO']);
  const v = veSo('12.750.000', { lech: 0, dy: 5 }); const o = { chu: '12.750.000', x: 0, y: 0, w: v.a.width, h: 60 };
  const co = K.soiAnh(vao({ dong: [{ ...o, chu: '12.750.000 VND', tu: [o] }], catO: () => v.a }));
  assert.deepStrictEqual(co.mauThuan, [{ ma: 'SO_TIEN_LECH_DONG' }]);
  assert.ok(co.daKiem.includes('HINH_SO') && co.chuaKiem.includes('TIEN_DA_VAO'));
});

test('số tài khoản: chữ số lệch dòng bị bắt, không đo được thì khai, số điện thoại hay mã giao dịch không bị nhận nhầm', () => {
  const dong = (chu, a, nhan) => { const o = { chu, x: 0, y: 0, w: a.width, h: 60 }; return [...(nhan ? [{ chu: nhan, x: 0, y: 0, w: 1, h: 20 }] : []), { ...o, tu: [o] }]; };
  const soi = (so, o, nhan) => { const v = veSo(so, o); return K.soiAnh(vao({ dong: dong(so, v.a, nhan), catO: () => v.a })); };
  assert.deepStrictEqual(soi('0123456789', { lech: 6, dy: -5 }, 'Số tài khoản nhận').mauThuan, [{ ma: 'TAI_KHOAN_LECH_DONG' }]);
  const deu = soi('0123456789', {}, 'Tài khoản thụ hưởng'); assert.deepStrictEqual(deu.mauThuan, []); assert.ok(deu.daKiem.includes('HINH_TK'));
  for (const nhan of ['Điện thoại', 'Mã giao dịch', null]) { const k = soi('0123456789', { lech: 6, dy: -5 }, nhan); assert.deepStrictEqual(k.mauThuan, []); assert.ok(k.chuaKiem.includes('HINH_TK'), String(nhan)); }
});

test('biên lai không thấy mã giao dịch: chỉ là lưu ý, không phải mâu thuẫn', () => {
  const xem = (...d) => K.kiemChu(d, LUC);
  const thieu = xem('Chuyển tiền thành công', '5.000.000 VND', 'NGUYEN THI HOA');
  assert.ok(thieu.luuY.some((x) => x.ma === 'THIEU_MA_GIAO_DICH')); assert.deepStrictEqual(thieu.mauThuan, []);
  for (const m of ['Mã giao dịch: 123456', 'Số tham chiếu 99812', 'FT26361123456789', 'Trace: 88121', 'Mã GD MBVCB.123.456'])
    assert.ok(!xem('Chuyển tiền thành công', '5.000.000 VND', m).luuY.some((x) => x.ma === 'THIEU_MA_GIAO_DICH'), m);
  assert.deepStrictEqual(xem('Con gửi mẹ 5.000.000 đ nhé').luuY, [], 'không phải biên lai thì không nhắc');
});

test('màn soi: có đủ câu hai thứ tiếng, không nói thật/giả, không gọi mạng, chuaKiem cùng cỡ chữ', () => {
  const { SOI_ANH } = nap('src/catalog.ts'); const nguon = doc('src/lib/kiem-anh.ts');
  const maTrongMa = [...nguon.slice(0, nguon.indexOf('export interface PhatHien')).matchAll(/'([A-Z_]{5,})'/g)].map((m) => m[1]);
  assert.ok(maTrongMa.length >= 12);
  for (const m of [...maTrongMa, ...['TIEN_DA_VAO', 'MA_GIAO_DICH', 'DAU_TEP', 'KHUNG', 'CHU', 'HINH_SO', 'HINH_TK', 'BIEN_LAI_CO_THAT'].map((x) => `CK_${x}`)]) assert.ok(SOI_ANH[m]?.vi && SOI_ANH[m]?.en, m);
  assert.doesNotMatch(JSON.stringify(SOI_ANH), /100%|ảnh (thật|giả)|an toàn|\b(safe|genuine|fake)\b/i);
  const man = doc('src/components/SoiAnh.tsx');
  for (const s of [nguon, man]) assert.doesNotMatch(s, /\bfetch\(|XMLHttpRequest|localStorage|'\/api/);
  assert.match(man, /KHONG_THAY[\s\S]*CHUA_DOC_DUOC/); assert.match(man, /text-\[20px\][^>]*>\{chu\(kq\.daKiem/);
  assert.match(man, /text-\[20px\][^>]*>\{kq\.chuaKiem\.map/); assert.match(man, /NHAC_SO_DU/);
  const app = doc('src/App.tsx'); const i = app.indexOf("d.loiTat === 'soi-bien-lai'");
  assert.ok(i > 0); assert.doesNotMatch(app.slice(i, i + 260).split('return;')[0], /handleAnalyze/);
});

test('công cụ tạo mẫu đọc PNG đúng từng điểm', async () => {
  const { docPng } = await import('../scripts/tao-mau-man-hinh.mjs');
  const w = 5, h = 4; const anh = nen((x, y) => [Math.round(x * 200), Math.round(y * 200), 7], w, h);
  const tho = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y += 1) { tho[y * 16] = 1; for (let x = 0; x < w; x += 1) for (let c = 0; c < 3; c += 1) tho[y * 16 + 1 + x * 3 + c] = anh.data[(y * w + x) * 4 + c] - (x ? anh.data[(y * w + x - 1) * 4 + c] : 0); }
  const d = Buffer.alloc(13); d.writeUInt32BE(w, 0); d.writeUInt32BE(h, 4); d[8] = 8; d[9] = 2;
  assert.deepStrictEqual([...docPng(Buffer.from(png(khoi('IHDR', d), khoi('IDAT', zlib.deflateSync(tho)), khoi('IEND', Buffer.alloc(0))))).data], [...anh.data]);
});
