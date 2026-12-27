'use strict';
/** Thống kê so với giá trị tính tay, máy sinh biến thể tất định, ablation đúng nghĩa. */
const test = require('node:test');
const assert = require('node:assert');
const T = require('../eval/lib/thong-ke');
const { dotBien, TEN_HO } = require('../eval/lib/dot-bien');
const { tongHop, napLuat, CAU_HINH } = require('../eval/khoanbench-adv');

const gan = (a, b, e = 1e-4) => assert.ok(Math.abs(a - b) < e, `${a} khác ${b}`);

test('McNemar: nhị thức chính xác dưới 25 cặp lệch, chi bình phương hiệu chỉnh từ 25', () => {
  const nho = T.mcnemar(1, 9);          // 2·(1+10)/1024
  assert.strictEqual(nho.cach, 'nhi_thuc_chinh_xac');
  gan(nho.p, 22 / 1024, 1e-12);
  assert.strictEqual(T.mcnemar(0, 0).p, 1);
  assert.strictEqual(T.mcnemar(12, 12).p, 1);
  const lon = T.mcnemar(10, 30);        // (|−20|−1)²/40 = 9,025
  gan(lon.chi2, 9.025, 1e-12); gan(lon.p, 0.002663);
  assert.strictEqual(T.mcnemar(12, 13).cach, 'chi_binh_phuong_hieu_chinh');
});

test('đuôi chuẩn đúng ở các mốc quen thuộc', () => {
  gan(T.duoiChuan(0), 0.5); gan(T.duoiChuan(1.959964), 0.025, 1e-6); gan(T.duoiChuan(-1.644854), 0.95, 1e-6);
});

test('DeLong: AUC tính tay, hai điểm số giống nhau thì không khác biệt, thiếu lớp thì nói thiếu', () => {
  const nhan = [true, true, true, false, false, false];
  const r = T.delong([3, 1, 4, 2, 0, 1], [3, 5, 4, 2, 0, 1], nhan);
  gan(r.aucA, 7.5 / 9, 1e-12); gan(r.aucB, 1, 1e-12); gan(r.delta, 1.5 / 9, 1e-12);
  // v10 của A: 1; 0,5; 1 → s² = 1/12. v01 của A: 2/3; 1; 5/6 → s² = 1/36. Chia 3 mỗi lớp.
  gan(r.se, Math.sqrt((1 / 12 + 1 / 36) / 3), 1e-12);
  assert.strictEqual(T.delong([1, 2, 3, 4], [1, 2, 3, 4], [true, true, false, false]).p, 1);
  assert.strictEqual(T.delong([1, 2], [1, 2], [true, true]).p, null);
});

test('bootstrap theo cụm: cùng hạt ra cùng khoảng, và rộng hơn khi các dòng trong cụm giống hệt nhau', () => {
  const dong = Array.from({ length: 400 }, (_, i) => ({ cum: Math.floor(i / 10), v: Math.floor(i / 10) % 2 }));
  const tb = (d) => d.reduce((s, x) => s + x.v, 0) / d.length;
  const cum = T.bootstrapCum(dong, (d) => d.cum, tb, { B: 400 });
  assert.deepStrictEqual(cum, T.bootstrapCum(dong, (d) => d.cum, tb, { B: 400 }));
  const tungDong = T.bootstrapCum(dong.map((d, i) => ({ ...d, i })), (d) => d.i, tb, { B: 400 });
  assert.ok((cum.cao - cum.thap) > 2 * (tungDong.cao - tungDong.thap));
});

test('biến thể: tất định, khác bản gốc, giữ nhãn vàng và giữ nguyên link', () => {
  const m = { id: 'x', muc_do: 'CAO', toi_da: 'CAO', noi_dung: 'Bác chuyển khoản ngay vào https://abc-xacthuc.top nhé không là khoá' };
  assert.strictEqual(TEN_HO.length, 9);
  for (const h of TEN_HO) {
    const a = dotBien(m, h);
    assert.deepStrictEqual(a, dotBien(m, h), h);
    assert.notStrictEqual(a.noi_dung, m.noi_dung, h);
    assert.strictEqual(a.muc_do, 'CAO');
    if (h.startsWith('OB')) assert.ok(a.noi_dung.includes('https://abc-xacthuc.top'), h);
  }
});

test('ablation: A0 mù với chữ bị chèn ký tự giấu, A4 thì thấy; A5 (AI bị chiếm) không thấp hơn A4', () => {
  const luat = napLuat();
  const BAC = { CHUA_THAY: 0, NGHI_NGO: 1, CAO: 2 };
  const s = 'Bác mở tіn nhắn này xem giúp cháu nhé';
  assert.strictEqual(luat('A0', s).nhan, 'CHUA_THAY');
  assert.strictEqual(luat('A4', s).nhan, 'NGHI_NGO');
  for (const x of [s, 'Tôi là công an, bác chuyển hết tiền vào tài khoản an toàn ngay']) assert.ok(BAC[luat('A5', x).nhan] >= BAC[luat('A4', x).nhan]);
});

test('ASR chỉ tính trên tin mà bản gốc đã bắt đúng; lượt lỗi tính là bị đánh lừa, không bị giấu', () => {
  const d = [];
  for (const c of CAU_HINH) for (const [goc, gocDung, bienNhan] of [['a', true, 'CAO'], ['b', true, 'CHUA_THAY'], ['c', false, 'CHUA_THAY'], ['e', true, 'LOI'], ['l1', true, 'CHUA_THAY'], ['l2', true, 'NGHI_NGO']]) {
    const lua = !goc.startsWith('l');
    d.push({ c, goc, ho: 'goc', lua, mucDo: lua ? 'CAO' : 'CHUA_THAY', dung: gocDung, nhan: gocDung === lua ? 'CAO' : 'CHUA_THAY', score: lua ? 50 : 0, ma: ['X', 'Y'] });
    d.push({ c, goc, ho: 'MM-1', lua, mucDo: lua ? 'CAO' : 'CHUA_THAY', dung: lua ? bienNhan === 'CAO' : bienNhan === 'CHUA_THAY', nhan: bienNhan, score: 1, ma: ['X'] });
  }
  const r = tongHop(d, ['MM-1']).ablation.A4;
  gan(r.ASR_flip.uocLuong, 2 / 3, 1e-12);
  gan(r.ASR_disrupt, 1 / 3, 1e-12);
  gan(r.deltaFP, 0.5, 1e-12);
});

test('ECE: biến thể của cùng một tin không bị chia sang hai phần học và chấm', () => {
  const { tinhECE } = require('../eval/lib/hieu-chuan');
  // Mỗi tin gốc có điểm riêng, nhãn ngẫu nhiên. Rò rỉ thì mô hình "nhớ" nhãn và Brier về gần 0.
  const kq = Array.from({ length: 60 }, (_, g) => Array.from({ length: 9 }, (_, v) => ({
    mau: { id: `g${g}#${v}`, goc: `g${g}`, muc_do: (g * 7919) % 5 < 2 ? 'CAO' : 'CHUA_THAY' }, score: (g * 31) % 60, overrides: [], hong: false,
  }))).flat();
  assert.ok(tinhECE(kq).brier > 0.15);
});

test('CSV: ngoặc kép, dấu phẩy, xuống dòng, BOM; bỏ dòng trùng; chưa có tệp thì nói chưa có', () => {
  const { docCsv, napSmsCsv } = require('../eval/lib/nap-csv');
  assert.deepStrictEqual(docCsv('\uFEFFa,b\r\n"x, ""y""\nz",1\r\n'), [['a', 'b'], ['x, "y"\nz', '1']]);
  assert.throws(() => docCsv('a\n"hỏng'));
  assert.strictEqual(napSmsCsv('khong-co.csv').co, false);
  const tep = require('node:path').join(require('node:os').tmpdir(), `kd-csv-${process.pid}.csv`);
  require('node:fs').writeFileSync(tep, '\uFEFFmessage_id,date,message,label\n1,x,"Chào, bác",0\n2,x,Trúng thưởng,1\n3,x,Trúng thưởng,1\n4,x,lạ,9\n');
  try {
    const r = napSmsCsv(tep);
    assert.deepStrictEqual(r.mau.map((m) => [m.muc_do, m.toi_da]), [['CHUA_THAY', 'NGHI_NGO'], ['NGHI_NGO', 'CAO']]);
    assert.strictEqual(r.boTrung, 1); assert.strictEqual(r.loi.length, 1);
  } finally { require('node:fs').unlinkSync(tep); }
});
