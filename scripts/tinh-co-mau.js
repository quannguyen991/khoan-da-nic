'use strict';
/**
 * CỠ MẪU CHO HAI NGHIÊN CỨU — tính lại được, không chép số.
 *
 *   node scripts/tinh-co-mau.js
 *
 * · t-test: lực kiểm định chính xác qua phân phối t phi tâm (tích phân số), hai phía.
 * · McNemar: công thức xấp xỉ chuẩn của Connor (1987) cho cặp nhị phân, hai phía.
 */
const phi = (x) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
/** Phân phối chuẩn tích luỹ, dùng erfc của W. J. Cody rút gọn (Numerical Recipes), sai số < 1,2e-7. */
function Phi(x) {
  const z = Math.abs(x) / Math.SQRT2; const t = 1 / (1 + 0.5 * z);
  const e = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? 1 - e / 2 : e / 2;
}
function doi(f, dich, a, b) { for (let i = 0; i < 200; i += 1) { const m = (a + b) / 2; if (f(m) < dich) a = m; else b = m; } return (a + b) / 2; }
const zP = (p) => doi(Phi, p, -10, 10);
function lnGamma(x) {
  const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x; const t = x + 5.5 - (x + 0.5) * Math.log(x + 5.5); let s = 1.000000000190015;
  for (const c of g) { y += 1; s += c / y; }
  return -t + Math.log(2.5066282746310005 * s / x);
}
/** P(T ≤ t) với T ~ t phi tâm(df, delta): lấy tích phân theo S = sqrt(chi2_df / df). */
function tPhiTam(t, df, delta) {
  const hs = Math.log(2) + (df / 2) * Math.log(df / 2) - lnGamma(df / 2);
  const f = (s) => (s <= 0 ? 0 : Phi(t * s - delta) * Math.exp(hs + (df - 1) * Math.log(s) - (df * s * s) / 2));
  const rong = 10 / Math.sqrt(2 * df); const a = Math.max(0, 1 - rong), b = 1 + rong; const n = 2000, h = (b - a) / n;
  let tong = f(a) + f(b);
  for (let i = 1; i < n; i += 1) tong += (i % 2 ? 4 : 2) * f(a + i * h);
  return tong * h / 3;
}
const tToiHan = (alpha, df) => doi((x) => tPhiTam(x, df, 0), 1 - alpha / 2, 0, 50);
function lucT(df, delta, alpha) { const c = tToiHan(alpha, df); return 1 - tPhiTam(c, df, delta) + tPhiTam(-c, df, delta); }
const nhoNhat = (luc, dich, tu = 3) => { let n = tu; while (luc(n) < dich) n += 1; return n; };

const capDoi = ({ d, alpha = 0.05, luc = 0.8 }) => nhoNhat((n) => lucT(n - 1, d * Math.sqrt(n), alpha), luc);
const haiNhom = ({ d, alpha = 0.05, luc = 0.8 }) => 2 * nhoNhat((n) => lucT(2 * n - 2, d * Math.sqrt(n / 2), alpha), luc);
/** `pDoi`: tỉ lệ cặp mà hai bên cho kết quả khác nhau. `lech`: chênh lệch hai chiều. */
function mcnemar({ pDoi, lech, alpha = 0.05, luc = 0.8 }) {
  const a = zP(1 - alpha / 2), b = zP(luc);
  return Math.ceil((a * Math.sqrt(pDoi) + b * Math.sqrt(pDoi - lech * lech)) ** 2 / (lech * lech));
}
/** Số đăng ký sau khi bù phần bỏ cuộc, làm tròn lên cho chia hết `boi`. */
const buBoCuoc = (n, tiLe, boi = 1) => Math.ceil(n / (1 - tiLe) / boi - 1e-9) * boi;

module.exports = { capDoi, haiNhom, mcnemar, buBoCuoc, lucT, Phi, zP };

if (require.main === module) {
  const c = capDoi({ d: 0.5 }), h = haiNhom({ d: 0.5 });
  console.log(`Cùng người, d=0,5: ${c} người, đăng ký ${buBoCuoc(c, 0.15)} (bù 15%)`);
  console.log(`Hai nhóm, d=0,5: ${h} người, đăng ký ${buBoCuoc(h, 0.15, 4)} (bù 15%, chia hết 4)`);
  for (const [pDoi, lech] of [[0.10, 0.05], [0.10, 0.045], [0.10, 0.04], [0.08, 0.04], [0.05, 0.03], [0.05, 0.02], [0.03, 0.01]]) {
    console.log(`McNemar, ${(pDoi * 100)}% cặp khác nhau, chênh ${(lech * 100)} điểm: ${mcnemar({ pDoi, lech })} mẫu`);
  }
}
