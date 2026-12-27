'use strict';
/** Thống kê cho KhoanBench-Adv. Hàm thuần, không phụ thuộc gói ngoài; test so với giá trị tính tay. */

/** Bộ sinh số có hạt giống: cùng hạt thì ra cùng khoảng tin cậy, báo cáo lặp lại được. */
function taoNgauNhien(hat = 20261228) {
  let a = hat >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Đuôi trên của phân phối chuẩn, xấp xỉ erfc (Numerical Recipes, sai số tương đối < 1,2e-7). */
function duoiChuan(z) {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.5 * x);
  const r = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806
    + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z >= 0 ? r / 2 : 1 - r / 2;
}

/**
 * McNemar hai phía. b: chỉ A đúng, c: chỉ B đúng. Dưới 25 cặp lệch thì dùng nhị thức chính xác:
 * xấp xỉ chi bình phương ở cỡ đó cho p quá đẹp.
 */
function mcnemar(b, c) {
  const n = b + c;
  if (n === 0) return { b, c, p: 1, cach: 'khong_co_cap_lech' };
  if (n < 25) {
    let tong = 0; let hang = 0.5 ** n;      // C(n,0)/2^n
    for (let i = 0; i <= Math.min(b, c); i += 1) { tong += hang; hang = (hang * (n - i)) / (i + 1); }
    return { b, c, p: Math.min(1, 2 * tong), cach: 'nhi_thuc_chinh_xac' };
  }
  const chi2 = (Math.max(0, Math.abs(b - c) - 1) ** 2) / n;
  return { b, c, chi2, p: Math.min(1, 2 * duoiChuan(Math.sqrt(chi2))), cach: 'chi_binh_phuong_hieu_chinh' };
}

const trungBinh = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const hiepPhuongSai = (a, b) => { const x = trungBinh(a); const y = trungBinh(b); return a.reduce((s, v, i) => s + (v - x) * (b[i] - y), 0) / (a.length - 1); };

/** DeLong cho hai điểm số trên CÙNG mẫu. `nhan[i]` là true nếu mẫu là lừa đảo. */
function delong(diemA, diemB, nhan) {
  const duong = []; const am = [];
  nhan.forEach((n, i) => (n ? duong : am).push(i));
  if (duong.length < 2 || am.length < 2) return { aucA: null, aucB: null, delta: null, p: null, lyDo: 'moi_lop_can_it_nhat_2_mau' };
  const psi = (x, y) => (x > y ? 1 : x === y ? 0.5 : 0);
  const thanhPhan = (d) => ({
    v10: duong.map((i) => trungBinh(am.map((j) => psi(d[i], d[j])))),
    v01: am.map((j) => trungBinh(duong.map((i) => psi(d[i], d[j])))),
  });
  const A = thanhPhan(diemA); const B = thanhPhan(diemB);
  const aucA = trungBinh(A.v10); const aucB = trungBinh(B.v10);
  const ps = (k, n) => (hiepPhuongSai(A[k], A[k]) + hiepPhuongSai(B[k], B[k]) - 2 * hiepPhuongSai(A[k], B[k])) / n;
  const phuongSai = ps('v10', duong.length) + ps('v01', am.length);
  const delta = aucB - aucA;
  if (!(phuongSai > 1e-15)) return { aucA, aucB, delta, se: 0, p: Math.abs(delta) < 1e-12 ? 1 : null, lyDo: 'phuong_sai_bang_0' };
  const se = Math.sqrt(phuongSai); const z = delta / se;
  return { aucA, aucB, delta, se, z, p: Math.min(1, 2 * duoiChuan(Math.abs(z))) };
}

/**
 * Bootstrap theo CỤM. Chín biến thể của một tin không độc lập với nhau; lấy lại từng dòng thì
 * khoảng tin cậy hẹp giả tạo. Lấy lại cả cụm (tin gốc) thay cho từng dòng.
 */
function bootstrapCum(dong, cumCua, thongKe, { B = 1000, hat = 20261228 } = {}) {
  const cum = [...dong.reduce((m, d) => { const k = cumCua(d); (m.get(k) || m.set(k, []).get(k)).push(d); return m; }, new Map()).values()];
  if (cum.length < 2) return { uocLuong: thongKe(dong), thap: null, cao: null, soCum: cum.length, B: 0 };
  const rnd = taoNgauNhien(hat);
  const ds = [];
  for (let i = 0; i < B; i += 1) {
    const lay = [];
    for (let j = 0; j < cum.length; j += 1) for (const d of cum[Math.floor(rnd() * cum.length)]) lay.push(d);
    const v = thongKe(lay);
    if (Number.isFinite(v)) ds.push(v);
  }
  ds.sort((a, b) => a - b);
  const pv = (p) => ds[Math.min(ds.length - 1, Math.max(0, Math.round(p * (ds.length - 1))))];
  return { uocLuong: thongKe(dong), thap: pv(0.025), cao: pv(0.975), soCum: cum.length, B: ds.length };
}

module.exports = { taoNgauNhien, duoiChuan, mcnemar, delong, bootstrapCum };
