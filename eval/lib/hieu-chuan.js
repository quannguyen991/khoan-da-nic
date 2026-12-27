'use strict';
/**
 * PRECISION · HIỆU CHUẨN (ECE) · ĐỘ TRỄ · TÁCH NGUỒN MẪU — phần chỉ số thêm 27/12/2026.
 *
 * ⚠️ ĐIỂM LUẬT KHÔNG PHẢI XÁC SUẤT. `score` là tổng trọng số có trần 69; 45 điểm
 * không có nghĩa "45% là lừa đảo". Đem score/69 đi tính ECE là chấm một lời hứa
 * mà sản phẩm chưa từng đưa ra. Nên ở đây điểm được QUY ĐỔI sang xác suất bằng
 * hồi quy đẳng điệu (PAV) theo KIỂM CHỨNG CHÉO: xác suất của một mẫu chỉ học từ
 * các mẫu ở phần KHÁC. Học và chấm trên cùng mẫu thì ECE luôn ra gần 0.
 *
 * ⚠️ SỐ NÀY KHÔNG ĐI VÀO SẢN PHẨM. §4.2: mức do `decision-engine.js` quyết, không
 * có đường nào từ xác suất ở đây quay lại đổi mức. Nó chỉ trả lời câu "điểm cao
 * hơn có thật sự nguy hiểm hơn không".
 */

const crypto = require('node:crypto');

const SO_PHAN = 5;
const SO_O = 10;

/** Chia phần theo mã băm của id: chạy lại ra đúng phép chia cũ, không cần hạt giống. */
const phanCua = (id, k = SO_PHAN) => crypto.createHash('sha256').update(String(id)).digest().readUInt32BE(0) % k;

/** Pool-adjacent-violators: trả về các bậc [diemToiThieu, xacSuat], không giảm. */
function hocDangDieu(diem) {
  const gop = new Map();
  for (const { x, y } of diem) {
    const g = gop.get(x) || { x, tong: 0, n: 0 };
    g.tong += y; g.n += 1; gop.set(x, g);
  }
  const khoi = [];
  for (const g of [...gop.values()].sort((a, b) => a.x - b.x)) {
    khoi.push({ ...g });
    while (khoi.length > 1
      && khoi[khoi.length - 2].tong / khoi[khoi.length - 2].n > khoi[khoi.length - 1].tong / khoi[khoi.length - 1].n) {
      const sau = khoi.pop();
      const truoc = khoi[khoi.length - 1];
      truoc.tong += sau.tong; truoc.n += sau.n;
    }
  }
  return khoi.map((k) => [k.x, k.tong / k.n]);
}

function doanXacSuat(bac, x) {
  let p = bac.length ? bac[0][1] : 0;
  for (const [moc, xs] of bac) { if (x >= moc) p = xs; else break; }
  return p;
}

/**
 * ECE theo ô rộng đều nhau, trên xác suất kiểm chứng chéo.
 * Chỉ dùng mẫu có nhãn RÕ hai đầu (CAO / CHUA_THAY): mẫu vàng NGHI_NGO không có
 * đáp án "có phải lừa đảo không", ép về 0 hay 1 đều là bịa nhãn.
 */
function tinhECE(kqVao, { soPhan = SO_PHAN, soO = SO_O } = {}) {
  const ds = kqVao
    .filter((r) => !r.mau.dan_xuat_tu && !r.hong && Number.isFinite(r.score) && r.mau.muc_do !== 'NGHI_NGO')
    // Chốt chặn đẩy thẳng lên CAO bất kể điểm, nên thang điểm phải thể hiện điều đó.
    .map((r) => ({
      // Biến thể của cùng một tin phải nằm cùng phần, không thì mẫu học thấy sẵn đáp án của mẫu chấm.
      id: r.mau.goc ?? r.mau.id,
      x: (r.overrides?.length ? 1000 : 0) + r.score,
      y: r.mau.muc_do === 'CAO' ? 1 : 0,
    }));
  const duong = ds.filter((d) => d.y === 1).length;
  if (ds.length < soPhan * 10 || duong === 0 || duong === ds.length) {
    return { ece: null, lyDo: 'khong_du_mau_hai_lop', soMau: ds.length };
  }
  const o = Array.from({ length: soO }, () => ({ n: 0, tongP: 0, tongY: 0 }));
  let brier = 0;
  for (let k = 0; k < soPhan; k += 1) {
    const bac = hocDangDieu(ds.filter((d) => phanCua(d.id, soPhan) !== k));
    for (const d of ds.filter((e) => phanCua(e.id, soPhan) === k)) {
      const p = doanXacSuat(bac, d.x);
      const i = Math.min(soO - 1, Math.floor(p * soO));
      o[i].n += 1; o[i].tongP += p; o[i].tongY += d.y;
      brier += (p - d.y) ** 2;
    }
  }
  return {
    ece: o.reduce((s, b) => s + Math.abs(b.tongP - b.tongY), 0) / ds.length,
    brier: brier / ds.length,
    soMau: ds.length,
    phuongPhap: `dang_dieu_kiem_chung_cheo_${soPhan}_phan_${soO}_o`,
    o: o.map((b, i) => ({
      tu: i / soO, den: (i + 1) / soO, n: b.n,
      duDoanTB: b.n ? b.tongP / b.n : null, thucTe: b.n ? b.tongY / b.n : null,
    })).filter((b) => b.n > 0),
  };
}

/**
 * PRECISION của mức CAO. Mẫu vàng NGHI_NGO mà ra CAO: tính là sai khi vượt
 * `toi_da`, còn trong `toi_da` thì người gán nhãn đã chấp nhận.
 */
function tinhPrecision(kqVao) {
  const baoCao = kqVao.filter((r) => !r.mau.dan_xuat_tu && r.nhan === 'CAO');
  if (!baoCao.length) return { precisionCao: null, soBaoCao: 0 };
  const dung = baoCao.filter((r) => r.mau.toi_da === 'CAO').length;
  return { precisionCao: dung / baoCao.length, soBaoCao: baoCao.length };
}

/** Phân vị theo hạng gần nhất — luôn là một lượt ĐÃ XẢY RA, không nội suy. */
function phanVi(ds, p) {
  if (!ds.length) return null;
  const s = [...ds].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil(p * s.length) - 1))];
}

/** Độ trễ TẦNG LUẬT trên máy chạy eval. Không phải độ trễ người dùng cảm thấy. */
function tinhDoTre(kqVao) {
  const ms = kqVao.map((r) => r.msLuat).filter(Number.isFinite);
  const tron = (x) => (x === null ? null : Math.round(x * 100) / 100);
  return { soLuot: ms.length, p50: tron(phanVi(ms, 0.5)), p95: tron(phanVi(ms, 0.95)), pham_vi: 'tang_luat_tren_may_do' };
}

/**
 * `synthetic` và `real_consented` KHÔNG BAO GIỜ gộp. Mẫu thật là mẫu đã qua
 * `kiemMauThat` (có người duyệt, có đồng ý). Tin do báo chí trích KHÔNG phải mẫu
 * thật có đồng ý, nên nằm ở nhóm tự soạn/công khai.
 */
const nguonCua = (mau) => (mau.nguon === 'that' ? 'real_consented' : 'synthetic');

function tachTheoNguon(kqVao, tinhChiSo) {
  const ra = {};
  for (const ten of ['synthetic', 'real_consented']) {
    const lat = kqVao.filter((r) => !r.mau.dan_xuat_tu && nguonCua(r.mau) === ten);
    ra[ten] = lat.length
      ? { soMau: lat.length, chiSo: { ...tinhChiSo(lat), ...tinhPrecision(lat) } }
      : { soMau: 0, chiSo: null };   // rỗng là RỖNG, không phải 0% hay 100%
  }
  return ra;
}

module.exports = { hocDangDieu, doanXacSuat, tinhECE, tinhPrecision, tinhDoTre, phanVi, nguonCua, tachTheoNguon };
