'use strict';
/**
 * CO-SIGN v1.0 — LỚP CHO NGÂN HÀNG (đề xuất mở, 27/12/2026).
 * Đặc tả: docs/specs/fido2-family-cosign-v1.0.md
 *
 * ⚠️ CHƯA NỐI NGÂN HÀNG NÀO, và `server.js` KHÔNG gắn route nào của tệp này. Đây là mã tham chiếu để
 *    ngân hàng chạy TRONG hệ thống của họ. Chế độ gia đình vẫn là `chia-khoa-thu-hai.js`, không đổi.
 * ⚠️ KHÔNG THAY biện pháp xác thực mà pháp luật buộc ngân hàng làm; đây là lớp cộng thêm do khách tự bật.
 *
 * Ba điều giữ người cao tuổi khỏi bị chính người nhà khống chế:
 *   1. Người thân chỉ thấy khoảng tiền, ngân hàng nhận, 4 số cuối. Không số dư, không lịch sử: đầu vào có
 *      trường lạ là bị từ chối, không lặng lẽ bỏ qua.
 *   2. Cần M trong N người, không ai một mình giữ quyền phủ quyết.
 *   3. Van xả: hết 24 giờ thì CHÍNH CHỦ ký lại là đi được, kể cả khi mọi người thân từ chối. Hoặc mở ngay
 *      bằng VNeID / tại quầy.
 */
const crypto = require('node:crypto');
const { KHOANG_TIEN, khoangTuSo } = require('./chia-khoa-thu-hai');

const PHIEN_BAN = 'khoan-da/co-sign/v1.0';
const GIO = 3_600_000;
const HAN_NGUOI_THAN_MS = 15 * 60_000;
const VAN_XA_MS = 24 * GIO;
const HAN_VAN_MS = 72 * GIO;                    // quá mốc này thì lập lệnh mới
const COP = Object.freeze(['MATCH', 'CLOSE_MATCH', 'NO_MATCH', 'UNAVAILABLE']);
const CACH_MO = Object.freeze(['VNEID', 'QUAY']);
const TRANG_THAI = Object.freeze({
  CHO: 'CHO_NGUOI_THAN', DU: 'DU_CHU_KY', KHONG_DU: 'KHONG_DU_CHU_KY', MO: 'MO_BOI_CHINH_CHU', HET_HAN: 'HET_HAN', DA_DUNG: 'DA_DUNG',
});

class LoiCoSign extends Error { constructor(ma, http = 400) { super(ma); this.name = 'LoiCoSign'; this.ma = ma; this.http = http; } }
const bat = (dung, ma, http) => { if (!dung) throw new LoiCoSign(ma, http); };

/**
 * `a || b` trong đặc tả là nối CÓ ĐỘ DÀI ĐỨNG TRƯỚC. Nối trần thì ("12","3") và ("1","23") ra cùng một
 * bản băm, tức là một chữ ký dùng được cho hai giao dịch khác nhau.
 */
function bam(nhan, ...phan) {
  const h = crypto.createHash('sha256');
  for (const p of [PHIEN_BAN, nhan, ...phan]) {
    const b = Buffer.isBuffer(p) ? p : Buffer.from(String(p), 'utf8');
    const n = Buffer.alloc(4); n.writeUInt32BE(b.length); h.update(n).update(b);
  }
  return h.digest('base64url');
}

/** Khoảng tiền + cam kết có muối: người thân thấy khoảng; ngân hàng về sau vẫn chứng minh được đúng số tiền, đúng STK. */
function camKet({ soTien, soTaiKhoan }, muoi) { return bam('cam-ket', muoi, soTien, soTaiKhoan); }

const deBaiChinhChu = (l) => bam('chinh-chu', l.txId, l.amountSpec, l.destBankBIN, l.destAccountMask, l.coPResult);
const tinhTxDigest = (l) => bam('tx', l.txId, l.amountSpec, l.destBankBIN, l.destAccountMask, l.coPResult, l.seniorAssertionHash, l.expiresAt);

function docChinhSach(c) {
  const ds = c?.nguoiThan;
  bat(c?.bat === true && c?.datBoi === 'CHINH_CHU', 'CHUA_BAT');
  bat(Array.isArray(ds) && ds.length >= 1 && ds.length <= 5 && new Set(ds).size === ds.length && ds.every((x) => typeof x === 'string' && x), 'DANH_SACH_KHONG_HOP_LE');
  bat(Number.isInteger(c.canM) && c.canM >= 1 && c.canM <= ds.length, 'M_KHONG_HOP_LE');
  bat(Number.isInteger(c.nguongVnd) && c.nguongVnd >= 1_000_000, 'NGUONG_KHONG_HOP_LE');
  return c;
}

/** Hàm thuần: có mời người thân không. Chỉ khoản tới người nhận MỚI, từ ngưỡng chính chủ đặt trở lên. */
function canCoSign(chinhSach, { soTien, nguoiNhanMoi }) {
  if (chinhSach?.bat !== true) return false;
  docChinhSach(chinhSach);
  bat(Number.isInteger(soTien) && soTien > 0, 'SO_TIEN_KHONG_HOP_LE');
  return nguoiNhanMoi === true && soTien >= chinhSach.nguongVnd;
}

const TRUONG_LENH = ['txId', 'soTien', 'soTaiKhoan', 'destBankBIN', 'coPResult'];

/** Bước 1 (ngân hàng): dựng lệnh. `loiChinhChu` là đề bài chính chủ ký, bằng WebAuthn hoặc SPC. */
function lapLenh(vao, muoi = crypto.randomBytes(32)) {
  const la = Object.keys(vao || {}).filter((k) => !TRUONG_LENH.includes(k));
  bat(la.length === 0, 'TRUONG_KHONG_DUOC_PHEP');
  bat(typeof vao.txId === 'string' && /^[\w-]{8,64}$/.test(vao.txId), 'TX_KHONG_HOP_LE');
  bat(Number.isInteger(vao.soTien) && vao.soTien > 0, 'SO_TIEN_KHONG_HOP_LE');
  bat(/^\d{6,19}$/.test(vao.soTaiKhoan || ''), 'STK_KHONG_HOP_LE');
  bat(/^\d{6}$/.test(vao.destBankBIN || ''), 'BIN_KHONG_HOP_LE');
  bat(COP.includes(vao.coPResult), 'COP_KHONG_HOP_LE');
  const khoang = khoangTuSo(vao.soTien / 1e6);
  const l = {
    txId: vao.txId, amountSpec: `${khoang}:${camKet(vao, muoi)}`, destBankBIN: vao.destBankBIN,
    destAccountMask: `****${vao.soTaiKhoan.slice(-4)}`, coPResult: vao.coPResult,
  };
  return { lenh: l, loiChinhChu: deBaiChinhChu(l), biMat: { muoi: muoi.toString('base64url'), soTien: vao.soTien, soTaiKhoan: vao.soTaiKhoan } };
}

/** Băm đúng ba phần mà chữ ký WebAuthn phủ hoặc tạo ra. */
const bamChuKy = (r) => bam('assertion', ...['authenticatorData', 'clientDataJSON', 'signature'].map((k) => Buffer.from(r.response[k], 'base64url')));

/**
 * SPC (W3C Secure Payment Confirmation): trình duyệt hiện số tiền và ký luôn thứ đã hiện. Chỉ dùng cho
 * CHÍNH CHỦ: màn SPC hiện số tiền chính xác, còn người thân chỉ được thấy khoảng.
 */
function kiemSpc(phanHoi, { soTien }) {
  const c = JSON.parse(Buffer.from(phanHoi.response.clientDataJSON, 'base64url').toString('utf8'));
  if (c.type !== 'payment.get') return false;
  const t = c.payment?.total;
  bat(t?.currency === 'VND' && Number(t?.value) === soTien, 'SPC_SAI_SO_TIEN');
  return true;
}

/**
 * @param kho      { doc(bang,id), taoMoi(bang,id,ban) → boolean, doiTrongKhoa(bang,id,fn) }. `doiTrongKhoa` phải
 *                 nguyên tử: hai chữ ký tới cùng lúc không được đè nhau.
 * @param xacMinh  async ({ nguoi, phanHoi, challenge, loai }) → boolean. Kiểm chữ ký với khoá đã đăng ký của `nguoi`.
 */
function taoCoSign({ kho, xacMinh, dongHo = Date.now }) {
  const BANG = 'co_sign';

  async function moYeuCau({ chuId, chinhSach, soan, phanHoiChinhChu }) {
    const cs = docChinhSach(chinhSach);
    bat(!cs.nguoiThan.includes(chuId), 'DANH_SACH_KHONG_HOP_LE');
    bat(canCoSign(cs, { soTien: soan.biMat.soTien, nguoiNhanMoi: true }), 'DUOI_NGUONG');
    bat(camKet(soan.biMat, Buffer.from(soan.biMat.muoi, 'base64url')) === soan.lenh.amountSpec.split(':')[1], 'CAM_KET_SAI');
    const spc = kiemSpc(phanHoiChinhChu, soan.biMat);
    bat(await xacMinh({ nguoi: chuId, phanHoi: phanHoiChinhChu, challenge: deBaiChinhChu(soan.lenh), loai: spc ? 'payment.get' : 'webauthn.get' }), 'CHU_KY_CHINH_CHU_SAI', 403);
    const luc = dongHo();
    const l = { ...soan.lenh, seniorAssertionHash: bamChuKy(phanHoiChinhChu), expiresAt: luc + HAN_NGUOI_THAN_MS };
    const ban = {
      chuId, lenh: l, txDigest: tinhTxDigest(l), nguoiThan: [...cs.nguoiThan], canM: cs.canM, tao: luc, y: {},
      trangThai: TRANG_THAI.CHO, deVan: null, daDungLuc: null,
    };
    bat(await kho.taoMoi(BANG, l.txId, ban), 'TX_DA_CO', 409);
    return { txId: l.txId, txDigest: ban.txDigest, expiresAt: l.expiresAt, vanXaLuc: luc + VAN_XA_MS };
  }

  const lay = async (txId) => { const b = await kho.doc(BANG, txId); bat(b, 'KHONG_CO_LENH', 404); return b; };

  /** Đúng những gì máy người thân được thấy. Danh sách này là hợp đồng riêng tư, có test khoá lại. */
  async function manNguoiThan(txId, nguoi) {
    const b = await lay(txId); bat(b.nguoiThan.includes(nguoi), 'KHONG_TRONG_DANH_SACH', 403);
    return {
      khoangTien: b.lenh.amountSpec.split(':')[0], destBankBIN: b.lenh.destBankBIN, destAccountMask: b.lenh.destAccountMask,
      coPResult: b.lenh.coPResult, chuaKiemTenNguoiNhan: b.lenh.coPResult === 'UNAVAILABLE',
      expiresAt: b.lenh.expiresAt, txDigest: b.txDigest,
    };
  }

  /** Người thân đồng ý hoặc từ chối; cả hai đều phải ký. */
  async function nguoiThanKy(txId, nguoi, { dongY, phanHoi }) {
    const b = await lay(txId);
    bat(typeof dongY === 'boolean', 'THIEU_Y_KIEN');
    bat(b.nguoiThan.includes(nguoi), 'KHONG_TRONG_DANH_SACH', 403);
    // Ý kiến nằm TRONG đề bài: máy chủ hay kẻ đứng giữa không lật "từ chối" thành "đồng ý" được.
    bat(await xacMinh({ nguoi, phanHoi, challenge: deBaiNguoiThan(b.txDigest, dongY), loai: 'webauthn.get' }), 'CHU_KY_SAI', 403);
    return kho.doiTrongKhoa(BANG, txId, (x) => {
      bat(x.trangThai === TRANG_THAI.CHO, 'KHONG_CON_CHO', 409);
      bat(dongHo() <= x.lenh.expiresAt, 'HET_HAN', 409);
      bat(!Object.hasOwn(x.y, nguoi), 'DA_CHO_Y_KIEN', 409);
      const y = { ...x.y, [nguoi]: dongY };
      const co = Object.values(y).filter(Boolean).length; const con = x.nguoiThan.length - Object.keys(y).length;
      const trangThai = co >= x.canM ? TRANG_THAI.DU : co + con < x.canM ? TRANG_THAI.KHONG_DU : TRANG_THAI.CHO;
      return { ...x, y, trangThai };
    }).then((x) => ({ trangThai: x.trangThai }));
  }

  /** Van xả, bước 1: sau 24 giờ, chính chủ xin một đề bài MỚI. Không người thân nào chặn được bước này. */
  async function xinVanXa(txId, chuId) {
    return kho.doiTrongKhoa(BANG, txId, (x) => {
      bat(x.chuId === chuId, 'KHONG_PHAI_CHINH_CHU', 403);
      bat([TRANG_THAI.CHO, TRANG_THAI.KHONG_DU].includes(x.trangThai), 'KHONG_CON_CHO', 409);
      const tuoi = dongHo() - x.tao;
      bat(tuoi >= VAN_XA_MS, 'CHUA_DU_24_GIO', 409); bat(tuoi <= HAN_VAN_MS, 'HET_HAN', 409);
      return { ...x, deVan: bam('van-xa', x.txDigest, crypto.randomBytes(32)) };
    }).then((x) => ({ challenge: x.deVan }));
  }

  async function moVanXa(txId, chuId, phanHoi) {
    const b = await lay(txId); bat(b.chuId === chuId, 'KHONG_PHAI_CHINH_CHU', 403); bat(b.deVan, 'CHUA_XIN_VAN', 409);
    bat(await xacMinh({ nguoi: chuId, phanHoi, challenge: b.deVan, loai: 'webauthn.get' }), 'CHU_KY_CHINH_CHU_SAI', 403);
    return moBoiChu(txId, b.deVan, 'SAU_24_GIO');
  }

  /** Mở ngay: ngân hàng đã nhận ra chính chủ qua VNeID hoặc tại quầy. Việc nhận ra đó là của ngân hàng. */
  async function moTrucTiep(txId, { cach, maDoiChieu }) {
    bat(CACH_MO.includes(cach) && typeof maDoiChieu === 'string' && maDoiChieu.length >= 8, 'CACH_MO_KHONG_HOP_LE');
    return moBoiChu(txId, null, cach);
  }

  const moBoiChu = (txId, deVan, cach) => kho.doiTrongKhoa(BANG, txId, (x) => {
    bat([TRANG_THAI.CHO, TRANG_THAI.KHONG_DU].includes(x.trangThai) && (deVan === null || x.deVan === deVan), 'KHONG_CON_CHO', 409);
    bat(dongHo() - x.tao <= HAN_VAN_MS, 'HET_HAN', 409);
    return { ...x, trangThai: TRANG_THAI.MO, moBang: cach, deVan: null };
  }).then((x) => ({ trangThai: x.trangThai, moBang: x.moBang }));

  /** Bước cuối (ngân hàng): dùng lệnh MỘT lần, và đúng số tiền, đúng tài khoản đã cam kết. */
  async function dungLenh(txId, biMat) {
    return kho.doiTrongKhoa(BANG, txId, (x) => {
      bat([TRANG_THAI.DU, TRANG_THAI.MO].includes(x.trangThai), x.trangThai === TRANG_THAI.DA_DUNG ? 'DA_DUNG' : 'CHUA_DU_CHU_KY', 409);
      bat(dongHo() - x.tao <= HAN_VAN_MS, 'HET_HAN', 409);
      bat(tinhTxDigest(x.lenh) === x.txDigest, 'LENH_BI_DOI', 409);
      bat(camKet(biMat, Buffer.from(biMat.muoi, 'base64url')) === x.lenh.amountSpec.split(':')[1], 'CAM_KET_SAI', 409);
      return { ...x, trangThai: TRANG_THAI.DA_DUNG, daDungLuc: dongHo() };
    }).then((x) => ({ trangThai: x.trangThai }));
  }

  /** §4.3 — hết giờ mà không ai trả lời là HET_HAN, không phải đồng ý và cũng không phải từ chối. */
  async function trangThai(txId, chuId) {
    const b = await lay(txId); bat(b.chuId === chuId, 'KHONG_PHAI_CHINH_CHU', 403);
    const het = b.trangThai === TRANG_THAI.CHO && dongHo() > b.lenh.expiresAt;
    return { trangThai: het ? TRANG_THAI.HET_HAN : b.trangThai, vanXaLuc: b.tao + VAN_XA_MS };
  }

  return { moYeuCau, manNguoiThan, nguoiThanKy, xinVanXa, moVanXa, moTrucTiep, dungLenh, trangThai };
}

const deBaiNguoiThan = (txDigest, dongY) => bam('nguoi-than', txDigest, dongY ? 'DONG_Y' : 'TU_CHOI');

module.exports = {
  PHIEN_BAN, COP, CACH_MO, TRANG_THAI, KHOANG_TIEN, HAN_NGUOI_THAN_MS, VAN_XA_MS, HAN_VAN_MS, TRUONG_LENH, LoiCoSign,
  bam, camKet, lapLenh, tinhTxDigest, deBaiNguoiThan, bamChuKy, canCoSign, taoCoSign,
};
