'use strict';
/**
 * CƠ CHẾ ε-LDP RỜI RẠC — OUE · GRR · OLH · L-OSUE (27/12/2026).
 *
 * Tài liệu: Wang và cộng sự, USENIX Security 2017 (OUE, OLH, GRR); Arcolezi và cộng
 * sự, arXiv 2111.04636 (L-OSUE); Erlingsson và cộng sự, CCS 2014 (RAPPOR).
 *
 * ⚠️ KHÔNG CÓ NHIỄU SỐ THỰC. Laplace/Gauss sinh bằng dấu phẩy động rò bit thấp của
 * đầu vào. Ở đây chỉ có hai phép: so một số nguyên 32 bit với một NGƯỠNG NGUYÊN, và
 * rút đều một số nguyên bằng loại phần dư. Ngưỡng làm tròn về phía KÍN HƠN (p xuống,
 * q lên) nên ε thực không bao giờ vượt ε khai — có test tính lại từ ngưỡng nguyên.
 */
const crypto = require('node:crypto');

const M = 2 ** 32;
const u32 = () => crypto.randomBytes(4).readUInt32LE(0);
const tung = (nguong) => u32() < nguong;
function deu(n) {
  const tran = Math.floor(M / n) * n;
  let x; do { x = u32(); } while (x >= tran);
  return x % n;
}

// ── Tham số ──
const thamSoOue = (eps) => ({ p: M / 2, q: Math.ceil(M / (Math.exp(eps) + 1)) });
function thamSoGrr(eps, d) {
  const E = Math.exp(eps);
  // p + (d-1)q = 1 với q lấy từ phần còn lại chia đều, nên chỉ p cần ngưỡng.
  return { p: Math.floor((M * E) / (E + d - 1)) };
}
const thamSoOlh = (eps) => ({ g: Math.max(2, Math.round(Math.exp(eps) + 1)) });

/** Phương sai của ước lượng tần suất tại f=0, cho n=1. So cơ chế bằng số này, không bằng cảm giác. */
function phuongSai(coChe, eps, d) {
  const E = Math.exp(eps);
  const v = (p, q) => (q * (1 - q)) / (p - q) ** 2;
  if (coChe === 'OUE') return v(0.5, 1 / (E + 1));
  if (coChe === 'GRR') return v(E / (E + d - 1), 1 / (E + d - 1));
  if (coChe === 'OLH') { const { g } = thamSoOlh(eps); return v(E / (E + g - 1), 1 / g); }
  throw new Error('CO_CHE_LA');
}

/**
 * Đề bài nêu "OUE khi ε ≤ 3, GRR khi ε ≥ 4" và bỏ trống khoảng giữa. Với d=73, GRR bắt
 * đầu thắng ở ε ≈ 3,164 (d < 3e^ε + 2). Chọn theo phương sai thì khớp cả hai đầu đề bài.
 */
const chonCoChe = (eps, d) => (phuongSai('GRR', eps, d) < phuongSai('OUE', eps, d) ? 'GRR' : 'OUE');

/** Số máy tối thiểu để tần suất f nổi lên `k` sai số chuẩn trên nền trống. */
const soMayCan = (phuongSaiMotMay, f, k) => Math.ceil((k * k * phuongSaiMotMay) / (f * f));

// ── Mã hoá ── (`v = null` nghĩa là "chu kỳ này không gặp gì": một báo cáo hợp lệ như mọi báo cáo khác)
function maHoaOue(v, eps, d) {
  const { p, q } = thamSoOue(eps);
  return Uint8Array.from({ length: d }, (_, i) => (tung(i === v ? p : q) ? 1 : 0));
}
function maHoaGrr(v, eps, d) {
  const { p } = thamSoGrr(eps, d);
  if (tung(p)) return v;
  const x = deu(d - 1);
  return x >= v ? x + 1 : x;
}

/** Băm 32 bit có hạt giống (bộ trộn cuối của MurmurHash3). CHỈ để chia ô, không phải băm mật mã. */
function bam(hat, x, g) {
  let h = (hat ^ Math.imul(x + 1, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h = (h ^ (h >>> 16)) >>> 0;
  return Math.floor((h / M) * g);
}
function maHoaOlh(v, eps) {
  const { g } = thamSoOlh(eps);
  const hat = u32();
  return { hat, y: v === null ? deu(g) : maHoaGrr(bam(hat, v, g), eps, g) };
}

// ── Ước lượng phía máy chủ ──
/** f̂(v) = (c/n − q) / (p − q), không chệch. Âm là chuyện thường; chỉ chiếu khi HIỂN THỊ. */
function uocLuong(dem, n, p, q) {
  return Array.from(dem, (c) => {
    const r = c / n;
    return { f: (r - q) / (p - q), se: Math.sqrt(Math.max(r * (1 - r), q * (1 - q)) / n) / (p - q) };
  });
}

/** Chiếu không âm; tổng vượt 1 thì trừ đều (norm-sub). Tổng dưới 1 giữ nguyên vì có báo cáo rỗng. */
function chieuKhongAm(f) {
  let x = f.map((v) => Math.max(0, v));
  for (let i = 0; i < 100; i += 1) {
    const duong = x.filter((v) => v > 0);
    const du = duong.reduce((a, b) => a + b, 0) - 1;
    if (du <= 1e-12) break;
    x = x.map((v) => (v > 0 ? Math.max(0, v - du / duong.length) : 0));
  }
  return x;
}

/** Xác suất đầu-cuối của L-OSUE sau hai lớp, từ ngưỡng nguyên. */
function gopHaiLop({ p1, q1, p2, q2 }) {
  const [a, b, c, d] = [p1, q1, p2, q2].map((x) => x / M);
  return { p: a * c + (1 - a) * d, q: b * c + (1 - b) * d };
}

const demBit = (buf) => buf.reduce((s, b) => { let x = b; let k = 0; while (x) { x &= x - 1; k += 1; } return s + k; }, 0);

module.exports = {
  M, thamSoOue, thamSoGrr, thamSoOlh, phuongSai, chonCoChe, soMayCan,
  maHoaOue, maHoaGrr, maHoaOlh, bam, uocLuong, chieuKhongAm, gopHaiLop, demBit, deu,
};
