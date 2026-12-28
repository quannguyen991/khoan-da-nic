'use strict';
/**
 * RA-ĐA CỘNG ĐỒNG ε-LDP — phía máy chủ (27/12/2026).
 *
 * Nhận báo cáo ĐÃ BỊ LÀM NHIỄU TRÊN MÁY, cộng vào bộ đếm rồi BỎ báo cáo. Kho chỉ giữ
 * bộ đếm theo tuần: không IP, không mã máy, không từng báo cáo riêng lẻ.
 *
 * ⚠️ KHÔNG ĐỤNG MỨC RỦI RO (§4.2). Kết quả là ngữ cảnh để hiển thị.
 *
 * ⚠️ GIỚI HẠN PHẢI NÓI RA: vì không có mã máy nên máy chủ KHÔNG kiểm được "mỗi máy một
 * báo cáo mỗi chu kỳ" — app tự giữ nhịp. Thứ chặn ở đây (theo mạng, theo dạng báo cáo)
 * làm đầu độc tốn công hơn, KHÔNG làm cho nó bất khả thi.
 */
const crypto = require('node:crypto');
const TS = require('./tham-so.json');
const C = require('./co-che');

const D = TS.tinHieu.length;
const SO_BYTE = Math.ceil(D / 8);
/** Đúng dạng base64 của SO_BYTE byte. Trước 3.5.0 viết cứng cho 10 byte: sổ vượt 80 tín hiệu là mọi báo cáo bị từ chối. */
const DEM = (3 - (SO_BYTE % 3)) % 3;
const DANG_B64 = new RegExp(`^[A-Za-z0-9+/]{${4 * Math.ceil(SO_BYTE / 3) - DEM}}={${DEM}}$`);
const CHU_KY_MS = TS.chuKyGio * 3600 * 1000;
const BANG = 'ra_da_ldp';
const NEN_CHU_KY = 4;               // nền so sánh = bốn chu kỳ trước gộp lại
const SONG_TOI_THIEU = 0.05;
const K_A = 4;
const K_B = 5;                      // 4096 ô: ở 4 sigma cứ ~8 lượt quét có một sóng giả
const TRAN_MANG_SAN = 20;           // một mạng luôn được góp tới đây (nhà đông người, NAT nhà mạng)
const TRAN_MANG_TY_LE = 0.05;       // quá mức đó thì không quá 5% tổng chu kỳ

const XS_A = C.gopHaiLop(TS.nguong);
const XS_B = (() => { const E = Math.exp(TS.epsMien); return { p: E / (E + TS.g - 1), q: 1 / TS.g }; })();

/** Số bit 1 của báo cáo thật nằm sát kỳ vọng. Vector toàn 1 (đẩy mọi tín hiệu cùng lúc) bị loại. */
const BIT_TB = D * XS_A.q;
const BIT_LECH = 6 * Math.sqrt(D * XS_A.q * (1 - XS_A.q)) + 1;

function docBaoCao(b) {
  if (!b || typeof b !== 'object' || b.v !== TS.phienBan) return { loi: 'PHIEN_BAN_KHONG_KHOP' };
  let a = null; let m = null;
  if (typeof b.a !== 'string' || !DANG_B64.test(b.a)) return { loi: 'BAO_CAO_SAI_DANG' };
  a = Buffer.from(b.a, 'base64');
  if (a.length !== SO_BYTE) return { loi: 'BAO_CAO_SAI_DANG' };
  if (a[SO_BYTE - 1] >> (D % 8 || 8)) return { loi: 'BAO_CAO_SAI_DANG' };   // bit thừa phải bằng 0
  if (Math.abs(C.demBit(a) - BIT_TB) > BIT_LECH) return { loi: 'BAO_CAO_SAI_DANG' };
  if (b.b !== undefined) {
    const { hat, y } = b.b || {};
    if (!Number.isInteger(hat) || hat < 0 || hat >= C.M || !Number.isInteger(y) || y < 0 || y >= TS.g) return { loi: 'BAO_CAO_SAI_DANG' };
    m = { hat, y };
  }
  return { a, m };
}

const rong = (id) => ({ id, phienBan: TS.phienBan, nA: 0, demA: new Array(D).fill(0), nB: 0, demB: new Array(TS.soOMien).fill(0) });

/** /24 với IPv4, /48 với IPv6. Chỉ dùng trong RAM, đã băm muối ngẫu nhiên của tiến trình. */
function mangCua(ip) {
  const s = String(ip || '').replace(/^::ffff:/, '');
  if (/^\d+\.\d+\.\d+\.\d+$/.test(s)) return s.split('.').slice(0, 3).join('.');
  return s.split(':').slice(0, 3).join(':') || 'khong_ro';
}

function taoRaDaCongDong({ layKho, gio = Date.now } = {}) {
  const muoi = crypto.randomBytes(32);
  const nho = new Map();            // id chu kỳ → bộ đếm
  let mang = { id: null, dem: new Map() };
  let noi = Promise.resolve();
  const idNay = () => Math.floor(gio() / CHU_KY_MS);

  async function lay(id) {
    if (nho.has(id)) return nho.get(id);
    const kho = await layKho();
    const cu = await kho.doc(BANG, String(id));
    // Đổi tham số giữa chừng thì số cũ không cộng được với số mới.
    const o = cu && cu.phienBan === TS.phienBan && cu.demA?.length === D ? cu : rong(id);
    if (!nho.has(id)) nho.set(id, o);
    for (const k of nho.keys()) if (k < idNay() - NEN_CHU_KY) nho.delete(k);
    return nho.get(id);
  }

  async function nhan(body, ip) {
    const r = docBaoCao(body);
    if (r.loi) return { ok: false, maLoi: r.loi };
    const viec = noi.then(async () => {
      const id = idNay();
      const o = await lay(id);
      if (mang.id !== id) mang = { id, dem: new Map() };
      const khoa = crypto.createHmac('sha256', muoi).update(mangCua(ip)).digest('base64');
      const da = mang.dem.get(khoa) || 0;
      if (da >= Math.max(TRAN_MANG_SAN, TRAN_MANG_TY_LE * o.nA)) return { ok: false, maLoi: 'RATE_LIMITED' };
      mang.dem.set(khoa, da + 1);
      o.nA += 1;
      for (let i = 0; i < D; i += 1) if ((r.a[i >> 3] >> (i & 7)) & 1) o.demA[i] += 1;
      if (r.m) {
        o.nB += 1;
        for (let i = 0; i < TS.soOMien; i += 1) if (C.bam(r.m.hat, i, TS.g) === r.m.y) o.demB[i] += 1;
      }
      await (await layKho()).luu(BANG, String(id), o);
      return { ok: true };
    });
    noi = viec.catch(() => {});
    return viec;
  }

  function kenh(nay, nen, nNay, nNen, xs, k) {
    if (!nNay || !nNen) return { warmupMode: true, song: [] };
    const a = C.uocLuong(nay, nNay, xs.p, xs.q);
    const b = C.uocLuong(nen, nNen, xs.p, xs.q);
    /*
     * "Sóng MỚI" = tăng so với nền, nên sai số là của HIỆU hai ước lượng. Con số 1.412 máy
     * trong đề chỉ đúng khi nền biết chắc bằng 0; nền thật cũng là một phép đo có nhiễu.
     * Chưa đủ máy để thấy mức tăng 5% thì KHÔNG báo gì, kể cả khi có ô nhô lên.
     */
    const seNen = Math.sqrt((xs.q * (1 - xs.q)) * (1 / nNay + 1 / nNen)) / (xs.p - xs.q);
    if (k * seNen > SONG_TOI_THIEU) return { warmupMode: true, song: [] };
    const chieu = C.chieuKhongAm(a.map((x) => x.f));
    const song = [];
    a.forEach((x, i) => {
      const tang = x.f - b[i].f; const se = Math.hypot(x.se, b[i].se);
      if (tang > k * se && tang > 0) song.push({ i, tang, uocLuong: chieu[i], saiSo: se });
    });
    return { warmupMode: false, song: song.sort((x, y) => y.tang - x.tang).slice(0, 5) };
  }

  /** Đọc chu kỳ ĐÃ ĐÓNG gần nhất: chu kỳ đang mở còn ít máy, đọc sớm là đọc nhiễu. */
  async function docSong() {
    const id = idNay() - 1;
    const nay = await lay(id);
    const nen = rong(-1);
    for (let j = 1; j < NEN_CHU_KY; j += 1) {
      const o = await lay(id - j);
      nen.nA += o.nA; nen.nB += o.nB;
      o.demA.forEach((v, i) => { nen.demA[i] += v; });
      o.demB.forEach((v, i) => { nen.demB[i] += v; });
    }
    const A = kenh(nay.demA, nen.demA, nay.nA, nen.nA, XS_A, K_A);
    const B = kenh(nay.demB, nen.demB, nay.nB, nen.nB, XS_B, K_B);
    const tron = (x) => Math.round(x * 1000) / 1000;
    return {
      warmupMode: A.warmupMode,
      soBaoCaoChuKyNay: (await lay(idNay())).nA,
      soBaoCaoChuKyTruoc: nay.nA,
      song: A.song.map((s) => ({ ma: TS.tinHieu[s.i], uocLuong: tron(s.uocLuong), tang: tron(s.tang), saiSo: tron(s.saiSo) })),
      mien: { warmupMode: B.warmupMode, oNong: B.song.map((s) => ({ o: s.i, tang: tron(s.tang) })) },
      eps: { motLuot: TS.epsMotLuot, vinhVien: TS.epsVinhVien, mien: TS.epsMien },
      anhHuongMuc: false,
    };
  }

  return { nhan, docSong };
}

module.exports = { taoRaDaCongDong, docBaoCao, mangCua, XS_A, XS_B, D, CHU_KY_MS, TRAN_MANG_SAN, K_A, K_B, BANG };
