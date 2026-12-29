'use strict';
/**
 * RA-ĐA ε-LDP — chứng minh bằng số, không bằng lời.
 *
 * Bộ mã hoá đem mô phỏng là ĐÚNG tệp chạy trên máy bác (`src/lib/ra-da-ldp.ts`), và bộ
 * ước lượng là đúng tệp chạy trên máy chủ. Mô phỏng một bản viết lại thì chỉ chứng minh
 * được bản viết lại.
 *
 * ⚠️ Ngưỡng thống kê đặt rộng (≥ 5 sigma mỗi ca) để test không chập chờn.
 */
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');

const GOC = path.join(__dirname, '..');
const TS = require('../backend/src/ldp/tham-so.json');
const C = require('../backend/src/ldp/co-che');
const R = require('../backend/src/ldp/ra-da-cong-dong');
const { SIGNAL_IDS } = require('../backend/src/analysis/signal-registry');
const { taoBoNhoTam, kiemTruongCam } = require('../backend/src/vault-store');

function napKhach() {
  const kho = new Map();
  globalThis.localStorage = {
    getItem: (k) => (kho.has(k) ? kho.get(k) : null), setItem: (k, v) => kho.set(k, String(v)), removeItem: (k) => kho.delete(k),
  };
  const { outputFiles } = require('esbuild').buildSync({
    entryPoints: [path.join(GOC, 'src/lib/ra-da-ldp.ts')], bundle: true, format: 'cjs', platform: 'node', write: false,
    define: { 'import.meta.env': '{}' },
  });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', outputFiles[0].text)(m, m.exports, require);
  return { K: m.exports, kho };
}
const { K, kho } = napKhach();
const D = TS.tinHieu.length;
const bit = (b, i) => (b[i >> 3] >> (i & 7)) & 1;
const ln = Math.log;

// ── Riêng tư: tính từ NGƯỠNG NGUYÊN, không từ công thức ──

test('danh sách tín hiệu khớp sổ đăng ký, đúng thứ tự (lệch là đếm nhầm tín hiệu)', () => {
  // Ra-đa đếm THỦ ĐOẠN. `MAN_SCAM_LIKE_WORDING` chỉ nói "cách viết giống", không phải thủ đoạn, nên cố ý không vào (29/12/2026).
  assert.deepStrictEqual(TS.tinHieu, SIGNAL_IDS.filter((id) => id !== 'MAN_SCAM_LIKE_WORDING'), 'đổi sổ tín hiệu thì phải dựng lại tham-so.json và TĂNG phienBan');
  assert.strictEqual(D, 89);
  assert.strictEqual(TS.phienBan, 3, 'bảng 89 tín hiệu là phiên bản 3');
});

test('ε thực của ngưỡng nguyên không vượt ε khai — cả lớp vĩnh viễn, một lượt, và kênh tên miền', () => {
  const eps = (p, q) => ln((p * (1 - q)) / (q * (1 - p)));   // hai vector một-nóng khác nhau đúng hai bit
  const [p1, q1, p2, q2] = ['p1', 'q1', 'p2', 'q2'].map((k) => TS.nguong[k] / 2 ** 32);
  assert.ok(eps(p1, q1) <= TS.epsVinhVien, `ε∞ = ${eps(p1, q1)}`);
  assert.ok(eps(p1, q1) > TS.epsVinhVien - 1e-6);
  const x = C.gopHaiLop({ ...TS.nguong });
  assert.ok(eps(x.p, x.q) <= TS.epsMotLuot + 1e-7, `ε₁ = ${eps(x.p, x.q)}`);
  assert.ok(Math.abs(eps(x.p, x.q) - TS.epsMotLuot) < 1e-6);
  assert.strictEqual(p2 + q2, 1);
  for (const e of [1, 2, 3, 4]) {
    for (const d of [21, 73]) {
      const p = C.thamSoGrr(e, d).p / 2 ** 32;
      assert.ok(ln(p / ((1 - p) / (d - 1))) <= e, `GRR ε=${e} d=${d}`);
    }
    const o = C.thamSoOue(e);
    assert.ok(eps(o.p / 2 ** 32, o.q / 2 ** 32) <= e);
  }
});

test('không có số thực ngẫu nhiên nào trong đường làm nhiễu', () => {
  const fs = require('node:fs');
  for (const f of ['src/lib/ra-da-ldp.ts', 'backend/src/ldp/co-che.js', 'backend/src/ldp/ra-da-cong-dong.js']) {
    assert.doesNotMatch(fs.readFileSync(path.join(GOC, f), 'utf8'), /Math\.random|laplace\(|gauss\(/i, f);
  }
});

test('chọn cơ chế theo phương sai: OUE ở ε ≤ 3, GRR ở ε ≥ 4, và 1.412 máy khớp lý thuyết', () => {
  for (const e of [0.5, 1, 2, 3]) assert.strictEqual(C.chonCoChe(e, 73), 'OUE');
  for (const e of [3.2, 4, 5]) assert.strictEqual(C.chonCoChe(e, 73), 'GRR');
  assert.strictEqual(C.soMayCan(C.phuongSai('OUE', 3, 73), 0.05, 4), 1412);
  assert.strictEqual(C.thamSoOlh(3).g, TS.g);
});

test('băm ở máy khách và máy chủ ra cùng ô, và chia đều', () => {
  const dem = new Array(TS.g).fill(0);
  for (let i = 0; i < 21000; i += 1) {
    const hat = (i * 2654435761) >>> 0;
    const o = C.bam(hat, i % 4096, TS.g);
    if (i < 3000) assert.strictEqual(K.bam(hat, i % 4096, TS.g), o);
    dem[o] += 1;
  }
  for (const n of dem) assert.ok(Math.abs(n - 1000) < 200, `ô lệch: ${n}`);
});

// ── Độ đúng: Monte Carlo ──

const N = 10000;
/** 20% máy gặp tín hiệu 7, 10% gặp tín hiệu 40, 70% không gặp gì. */
const that = (i) => (i % 10 < 2 ? 7 : i % 10 === 2 ? 40 : null);

test(`L-OSUE, ${N} máy: không chệch, và sai số chuẩn khớp lý thuyết`, () => {
  const dem = new Array(D).fill(0);
  for (let i = 0; i < N; i += 1) {
    const b = K.lopHai(K.lopMot(that(i)));
    for (let j = 0; j < D; j += 1) dem[j] += bit(b, j);
  }
  const { p, q } = R.XS_A;
  const u = C.uocLuong(dem, N, p, q);
  const seLT = Math.sqrt((q * (1 - q)) / N) / (p - q);
  assert.ok(Math.abs(u[7].f - 0.2) < 5 * u[7].se, `f(7)=${u[7].f}`);
  assert.ok(Math.abs(u[40].f - 0.1) < 5 * u[40].se, `f(40)=${u[40].f}`);
  // 71 tín hiệu không ai gặp: độ lệch chuẩn THỰC ĐO của ước lượng phải bằng SE lý thuyết.
  const nen = u.filter((_, j) => j !== 7 && j !== 40).map((x) => x.f);
  const tb = nen.reduce((a, b) => a + b, 0) / nen.length;
  const sd = Math.sqrt(nen.reduce((a, b) => a + b * b, 0) / nen.length);
  assert.ok(Math.abs(tb) < 5 * (seLT / Math.sqrt(nen.length)), `trung bình ${tb}`);
  assert.ok(sd / seLT > 0.6 && sd / seLT < 1.45, `SE thực/lý thuyết = ${sd / seLT}`);
});

test('OUE · GRR · OLH ở n=2000: ước lượng nằm trong 5 sai số chuẩn', () => {
  const n = 2000; const f = 0.3;
  const oue = new Array(73).fill(0);
  const grr = new Array(73).fill(0);
  const olh = new Array(200).fill(0);
  for (let i = 0; i < n; i += 1) {
    const v = i < n * f ? 5 : 11;
    C.maHoaOue(v, 3, 73).forEach((b, j) => { oue[j] += b; });
    grr[C.maHoaGrr(v, 4, 73)] += 1;
    const { hat, y } = C.maHoaOlh(v, 3);
    for (let j = 0; j < 200; j += 1) if (C.bam(hat, j, 21) === y) olh[j] += 1;
  }
  const E3 = Math.exp(3); const E4 = Math.exp(4);
  for (const [ten, dem, p, q] of [['OUE', oue, 0.5, 1 / (E3 + 1)], ['GRR', grr, E4 / (E4 + 72), 1 / (E4 + 72)], ['OLH', olh, E3 / (E3 + 20), 1 / 21]]) {
    const u = C.uocLuong(dem, n, p, q)[5];
    assert.ok(Math.abs(u.f - f) < 5 * u.se, `${ten}: ${u.f} ± ${u.se}`);
  }
});

test('chiếu không âm: không âm, tổng ≤ 1, và giữ nguyên khi đã hợp lệ', () => {
  const x = C.chieuKhongAm([0.9, 0.5, -0.2, 0.1]);
  assert.ok(x.every((v) => v >= 0) && x.reduce((a, b) => a + b, 0) <= 1 + 1e-9);
  assert.deepStrictEqual(C.chieuKhongAm([0.2, 0, 0.1]), [0.2, 0, 0.1]);
});

// ── Phát hiện sóng, qua đúng đường nhận báo cáo ──

const b64 = (b) => Buffer.from(b).toString('base64');
function raDa(luc) {
  const k = taoBoNhoTam();
  // Test này đo THỐNG KÊ nên không để tầng lưu trữ làm chậm: nhận xong mới ghi.
  const dh = { t: luc };
  return { r: R.taoRaDaCongDong({ layKho: async () => k, gio: () => dh.t }), k, dh };
}
const ipNgau = (i) => `${10 + (i % 200)}.${(i >> 3) % 250}.${(i * 7) % 250}.1`;

test('sóng 5% MỚI bị phát hiện, đúng tín hiệu, và chu kỳ yên ả thì không báo sóng giả', async () => {
  const { r, dh } = raDa(100 * R.CHU_KY_MS + 1);
  const gui = async (n, vs) => {
    for (let i = 0; i < n; i += 1) {
      const kq = await r.nhan({ v: TS.phienBan, a: b64(K.lopHai(K.lopMot(vs(i)))) }, ipNgau(i));
      // 6 sigma: thi thoảng một báo cáo thật cũng bị loại, nhưng phải rất hiếm.
      if (!kq.ok) assert.strictEqual(kq.maLoi, 'BAO_CAO_SAI_DANG');
    }
  };
  const nen = (i) => (i % 5 === 0 ? 3 : null);
  await gui(20000, nen); dh.t += R.CHU_KY_MS;
  await gui(20000, nen); dh.t += R.CHU_KY_MS;
  const yen = await r.docSong();
  assert.strictEqual(yen.warmupMode, false);
  assert.deepStrictEqual(yen.song, [], 'tín hiệu 3 phổ biến nhưng KHÔNG tăng: không phải sóng');
  // 20.000 máy so với nền 40.000: mức tăng 5% nằm ở ~6,8 sigma, quá ngưỡng 4 sigma với xác suất ~99,7%.
  await gui(20000, (i) => (i % 20 === 1 ? 20 : nen(i))); dh.t += R.CHU_KY_MS;
  const co = await r.docSong();
  assert.deepStrictEqual(co.song.map((s) => s.ma), [TS.tinHieu[20]]);
  assert.ok(Math.abs(co.song[0].uocLuong - 0.05) < 0.03);
  assert.strictEqual(co.anhHuongMuc, false);
});

test('ngưỡng 4 sigma: ở đúng cỡ mẫu lý thuyết, sóng 5% vượt ngưỡng khoảng một nửa số lần', () => {
  const { p, q } = R.XS_A;
  const n = C.soMayCan((q * (1 - q)) / (p - q) ** 2, 0.05, 4);
  assert.ok(n > 4500 && n < 4800, `n = ${n}: cao hơn hẳn 1.412 vì L-OSUE có thêm lớp nhiễu`);
  // Mô phỏng nhị thức nhanh trên một bit: 200 lượt, mỗi lượt n máy.
  const crypto = require('node:crypto');
  let trung = 0;
  for (let l = 0; l < 200; l += 1) {
    const u = new Uint32Array(n);
    crypto.randomFillSync(u);
    let c = 0;
    for (let i = 0; i < n; i += 1) if (u[i] / 2 ** 32 < (i < n * 0.05 ? p : q)) c += 1;
    if ((c / n - q) / (p - q) > 4 * Math.sqrt((q * (1 - q)) / n) / (p - q)) trung += 1;
  }
  assert.ok(trung > 55 && trung < 145, `vượt ngưỡng ${trung}/200`);
});

test('ít máy ⇒ warmupMode, KHÔNG báo sóng dù mọi máy cùng gặp một tín hiệu', async () => {
  const { r, dh } = raDa(100 * R.CHU_KY_MS + 1);
  for (let t = 0; t < 2; t += 1) {
    for (let i = 0; i < 300; i += 1) await r.nhan({ v: TS.phienBan, a: b64(K.lopHai(K.lopMot(t ? 9 : null))) }, ipNgau(i));
    dh.t += R.CHU_KY_MS;
  }
  const kq = await r.docSong();
  assert.strictEqual(kq.warmupMode, true);
  assert.deepStrictEqual(kq.song, []);
  assert.strictEqual((await raDa(5 * R.CHU_KY_MS).r.docSong()).warmupMode, true, 'kho trống cũng là chưa đủ dữ liệu');
});

// ── Chống đầu độc ──

test('từ chối: sai phiên bản, sai dạng, vector toàn 1, bit thừa, và một mạng góp quá phần', async () => {
  const { r } = raDa(1e12);
  const tot = () => ({ v: TS.phienBan, a: b64(K.lopHai(K.lopMot(null))) });
  assert.strictEqual((await r.nhan({ ...tot(), v: TS.phienBan - 1 }, '1.1.1.1')).maLoi, 'PHIEN_BAN_KHONG_KHOP');
  const day = Buffer.alloc(10, 255); day[9] = 1;
  // Vector toàn 0 KHÔNG bị loại: báo cáo thật vẫn ra như vậy, xác suất cỡ vài phần triệu.
  for (const a of [b64(day), b64(Buffer.alloc(9)), 'x', null, `${'/'.repeat(14)}==`]) {
    assert.strictEqual((await r.nhan({ v: TS.phienBan, a }, '1.1.1.1')).maLoi, 'BAO_CAO_SAI_DANG', String(a));
  }
  for (const b of [{ hat: -1, y: 0 }, { hat: 1.5, y: 0 }, { hat: 1, y: TS.g }, {}]) {
    assert.strictEqual((await r.nhan({ ...tot(), b }, '1.1.1.1')).maLoi, 'BAO_CAO_SAI_DANG');
  }
  let nhanDuoc = 0; let chan = 0;
  for (let i = 0; i < 60; i += 1) {
    const kq = await r.nhan(tot(), `9.9.9.${i}`);
    if (kq.ok) nhanDuoc += 1; else if (kq.maLoi === 'RATE_LIMITED') chan += 1;
  }
  assert.ok(nhanDuoc <= R.TRAN_MANG_SAN && chan >= 30);
  assert.strictEqual(R.mangCua('::ffff:9.9.9.1'), '9.9.9');
});

test('kho chỉ giữ bộ đếm: không IP, không báo cáo lẻ, qua được hàng rào trường cấm', async () => {
  const { r, k } = raDa(1e12);
  await r.nhan({ v: TS.phienBan, a: b64(K.lopHai(K.lopMot(1))), b: K.maHoaMien(K.oCuaMien('vi-du.top')) }, '203.0.113.7');
  const [o] = await k.liet(R.BANG);
  assert.deepStrictEqual(Object.keys(o).sort(), ['demA', 'demB', 'id', 'nA', 'nB', 'phienBan']);
  assert.ok(!JSON.stringify(o).includes('203.0'));
  assert.strictEqual(kiemTruongCam(o), null);
});

// ── Hành vi trên máy bác ──

const GIO = 1_800_000_000_000;
const CK = TS.chuKyGio * 3600_000;

test('MẶC ĐỊNH TẮT: chưa bật thì không ghi tạm, không dựng báo cáo', () => {
  kho.clear();
  K.ghiCho(['FIN_SAFE_ACCOUNT'], ['x.top']);
  assert.strictEqual(kho.size, 0);
  assert.strictEqual(K.dungBaoCao(GIO), null);
});

test('bảng tín hiệu lên phiên bản mới: lớp nhiễu ghi nhớ của bảng cũ bị bỏ, không gửi lệch ô', () => {
  kho.clear(); K.datBat(true, GIO);
  K.ghiCho([TS.tinHieu[4]], []);
  assert.ok(K.dungBaoCao(GIO + CK));
  const [khoa] = [...kho.keys()].filter((k) => /"ghiNho"/.test(kho.get(k)));
  const cu = JSON.parse(kho.get(khoa));
  assert.strictEqual(cu.v, TS.phienBan);
  const nhanCu = 'AAAAAAAAAAAAAA==';
  kho.set(khoa, JSON.stringify({ ...cu, v: TS.phienBan - 1, ghiNho: Object.fromEntries(Object.keys(cu.ghiNho).map((k) => [k, nhanCu])) }));
  K.ghiCho([TS.tinHieu[4]], []);
  const bc = K.dungBaoCao(GIO + 2 * CK);
  assert.strictEqual(bc.v, TS.phienBan);
  const sau = JSON.parse(kho.get(khoa));
  assert.strictEqual(sau.v, TS.phienBan);
  assert.ok(!Object.values(sau.ghiNho).includes(nhanCu), 'lớp nhiễu của bảng cũ còn sót');
});

test('mỗi chu kỳ đúng một báo cáo, có cả khi không gặp gì, và máy chủ đọc được', () => {
  kho.clear(); K.datBat(true, GIO);
  const bc = K.dungBaoCao(GIO + 1);
  assert.ok(bc, 'chu kỳ không gặp gì VẪN gửi: im lặng cũng là thông tin');
  assert.strictEqual(K.dungBaoCao(GIO + CK), null);
  assert.ok(K.dungBaoCao(GIO + CK + 1));
  assert.deepStrictEqual(Object.keys(bc).sort(), ['a', 'b', 'v']);
  assert.ok(TS.chuKyGio >= 6);
});

test('thứ chưa làm nhiễu bị xoá ngay sau khi gửi, và không bao giờ nằm trong báo cáo', () => {
  kho.clear(); K.datBat(true, GIO);
  K.ghiCho(['FIN_SAFE_ACCOUNT', 'KHONG_CO_MA_NAY', 'Nguyễn Văn A'], ['lua-dao.top']);
  assert.ok(!JSON.stringify([...kho]).includes('lua-dao'), 'tên miền gốc không được lưu, kể cả trên máy');
  assert.ok(!JSON.stringify([...kho]).includes('Nguyễn'));
  const bc = JSON.stringify(K.dungBaoCao(GIO + 1));
  assert.doesNotMatch(bc, /FIN_|lua-dao/);
  assert.strictEqual(kho.has(K.KHOA_LDP_CHO), false);
});

test('ghi nhớ: cùng giá trị dùng lại đúng lớp nhiễu cũ; tối đa ba giá trị trong một kỳ ngân sách', () => {
  kho.clear(); K.datBat(true, GIO);
  let t = GIO + 1; const thay = new Set();
  for (const ma of ['FIN_SAFE_ACCOUNT', 'FIN_SAFE_ACCOUNT', 'CRED_OTP_SHARE', 'MAN_URGENCY', 'MAN_SECRECY', 'WEB_LINK_LURE']) {
    K.ghiCho([ma]); assert.ok(K.dungBaoCao(t)); t += CK;
    const g = JSON.parse(kho.get(K.KHOA_LDP)).ghiNho;
    Object.entries(g).forEach(([k, v]) => thay.add(`${k}:${v}`));
  }
  assert.strictEqual(thay.size, TS.toiDaGiaTriGhiNho, 'mỗi giá trị đúng MỘT lớp nhiễu, và không quá trần');
  // Tắt rồi bật lại không được rút nhiễu mới.
  K.datBat(false); K.datBat(true, t);
  assert.strictEqual(Object.keys(JSON.parse(kho.get(K.KHOA_LDP)).ghiNho).length, TS.toiDaGiaTriGhiNho);
});

test('kho máy không ghi được ⇒ KHÔNG gửi (gửi mà không nhớ đã gửi là vỡ trần)', () => {
  kho.clear(); K.datBat(true, GIO);
  const cu = globalThis.localStorage.setItem;
  globalThis.localStorage.setItem = () => { throw new Error('QuotaExceeded'); };
  try { assert.strictEqual(K.dungBaoCao(GIO + 1), null); } finally { globalThis.localStorage.setItem = cu; }
});
