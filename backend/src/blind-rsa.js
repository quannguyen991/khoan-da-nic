'use strict';
/**
 * THẺ BÁO CÁO ẨN DANH — RSA mù, RFC 9474, biến thể RSABSSA-SHA384-PSS-Randomized (28/12/2026).
 * Giao thức và những gì nó KHÔNG bảo vệ: docs/specs/bao-cao-an-danh-v1.md.
 *
 * Máy bác xin thẻ (máy chủ ký mà không thấy nội dung), rồi nộp thẻ kèm báo cáo ở lượt khác. Máy chủ
 * biết thẻ là thật và chưa dùng, nhưng không nối được nó với lượt xin.
 *
 * Mọi phép mật mã nhạy cảm giao cho OpenSSL: phép luỹ thừa riêng tư (`RSA_NO_PADDING`) và kiểm PSS.
 */
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const { chuanHoaTenMien, laAllowlist } = require('./detect/blocklist-bloom');
const { layRegistrableDomain } = require('./analysis/url-analyzer');

const SO_BIT = 2048;
const SO_BYTE = SO_BIT / 8;
const NHAN_THE = 'khoan-da/the-bao-cao/v1';
const K_MOI_LUOT = 3;             // số thẻ một máy xin mỗi ngày (app tự giữ nhịp)
const TRAN_MANG = 60;             // cả một mạng /24: nhà đông người, mạng di động dùng chung IP
const DONG_THUAN = Object.freeze({ the: 10, ngay: 3, mang: 3 });
const TRAN_THE_NGAY = 50_000;     // chặn trên cho sổ thẻ đã dùng
const BANG = 'bao_cao_an_danh';

const ngayVn = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10);
const b64 = (b) => Buffer.from(b).toString('base64url');
const docB64 = (s, n) => {
  if (typeof s !== 'string' || !/^[A-Za-z0-9_-]+$/.test(s)) return null;
  const b = Buffer.from(s, 'base64url');
  return b.length === n && b.toString('base64url') === s ? b : null;
};
/** Thông điệp được ký: 32 byte ngẫu nhiên || nhãn || ngày. Ngày nằm trong chữ ký nên thẻ hôm nay không dùng được cho ngày khác. */
const thongDiep = (tienTo, ngay) => Buffer.concat([tienTo, Buffer.from(`${NHAN_THE}|${ngay}`, 'utf8')]);

function kyMu(khoa, mu) {
  const nBuf = Buffer.from(khoa.n, 'base64url');
  if (mu.length !== SO_BYTE || Buffer.compare(mu, nBuf) >= 0) throw new Error('THE_SAI_DANG');
  const pad = crypto.constants.RSA_NO_PADDING;
  const s = crypto.privateDecrypt({ key: khoa.rieng, padding: pad }, mu);
  // RFC 9474 §4.3: kiểm lại trước khi trả, một phép ký lỗi có thể làm lộ khoá riêng.
  if (!crypto.publicEncrypt({ key: khoa.cong, padding: pad }, s).equals(mu)) throw new Error('KY_LOI');
  return s;
}

const kiemThe = (khoa, ngay, tienTo, chuKy) => crypto.verify('sha384', thongDiep(tienTo, ngay),
  { key: khoa.cong, padding: crypto.constants.RSA_PKCS1_PSS_PADDING, saltLength: 48 }, chuKy);

async function sinhKhoa() {
  const { publicKey, privateKey } = await promisify(crypto.generateKeyPair)('rsa', { modulusLength: SO_BIT, publicExponent: 0x10001 });
  const { n, e } = publicKey.export({ format: 'jwk' });
  return { rieng: privateKey, cong: publicKey, n, e, kid: crypto.createHash('sha256').update(publicKey.export({ type: 'spki', format: 'der' })).digest('hex').slice(0, 16) };
}

/** Chỉ hai thứ báo cáo được: tên miền, hoặc MÃ BĂM của "BIN:SỐ TÀI KHOẢN". Không lời kể, không tên người. */
function docMucTieu(loai, giaTri) {
  if (loai === 'ten_mien') {
    const d = chuanHoaTenMien(giaTri);
    const goc = d && layRegistrableDomain(d);
    if (!goc || laAllowlist(goc)) return null;
    return goc;
  }
  if (loai === 'bam_stk') return typeof giaTri === 'string' && /^[0-9a-f]{64}$/.test(giaTri) ? giaTri : null;
  return null;
}

function taoBaoCaoAnDanh({ layKho, mangCua, gio = Date.now, taoKhoa = sinhKhoa } = {}) {
  const muoi = crypto.randomBytes(32);
  const khoaNgay = new Map();                 // ngày → Promise<khoá>. Chỉ trong RAM: khởi động lại là khoá mới.
  let cap = { ngay: null, dem: new Map() };
  let noi = Promise.resolve();
  const bamMang = (ip, ngay) => crypto.createHmac('sha256', muoi).update(`${ngay}|${mangCua(ip)}`).digest('base64url').slice(0, 16);

  function layKhoa(ngay) {
    if (!khoaNgay.has(ngay)) {
      const p = taoKhoa();
      p.catch(() => khoaNgay.delete(ngay));
      khoaNgay.set(ngay, p);
      for (const k of khoaNgay.keys()) if (k < ngayVn(gio() - 86400e3)) khoaNgay.delete(k);
    }
    return khoaNgay.get(ngay);
  }

  async function congBoKhoa() {
    const ngay = ngayVn(gio());
    const k = await layKhoa(ngay);
    return { ngay, kid: k.kid, n: k.n, e: k.e, bienThe: 'RSABSSA-SHA384-PSS-Randomized', soTheMoiNgay: K_MOI_LUOT };
  }

  /** Cấp thẻ. Máy chủ chỉ thấy số đã làm mù; không ghi gì ngoài bộ đếm theo mạng trong RAM. */
  async function capThe(body, ip) {
    const ngay = ngayVn(gio());
    const ds = Array.isArray(body?.mu) ? body.mu : [];
    if (ds.length < 1 || ds.length > K_MOI_LUOT) return { ok: false, maLoi: 'THE_SAI_DANG' };
    const mu = ds.map((s) => docB64(s, SO_BYTE));
    if (mu.some((x) => !x)) return { ok: false, maLoi: 'THE_SAI_DANG' };
    const khoa = await layKhoa(ngay);
    if (body.kid !== khoa.kid) return { ok: false, maLoi: 'KHOA_DA_DOI' };
    if (cap.ngay !== ngay) cap = { ngay, dem: new Map() };
    const m = bamMang(ip, ngay);
    const da = cap.dem.get(m) || 0;
    if (da + mu.length > TRAN_MANG) return { ok: false, maLoi: 'RATE_LIMITED' };
    let ky;
    try { ky = mu.map((x) => b64(kyMu(khoa, x))); } catch { return { ok: false, maLoi: 'THE_SAI_DANG' }; }
    cap.dem.set(m, da + mu.length);
    return { ok: true, ky };
  }

  async function nhanBaoCao(body, ip) {
    const { ngay, kid, tienTo, chuKy, loai, giaTri } = body || {};
    const homNay = ngayVn(gio());
    if (ngay !== homNay && ngay !== ngayVn(gio() - 86400e3)) return { ok: false, maLoi: 'THE_HET_HAN' };
    const tt = docB64(tienTo, 32); const ck = docB64(chuKy, SO_BYTE);
    if (!tt || !ck) return { ok: false, maLoi: 'THE_SAI_DANG' };
    const muc = docMucTieu(loai, giaTri);
    if (!muc) return { ok: false, maLoi: 'KHONG_NHAN_MUC_NAY' };
    const cho = khoaNgay.get(ngay);
    const khoa = cho && await cho.catch(() => null);
    if (!khoa || khoa.kid !== kid) return { ok: false, maLoi: 'KHOA_DA_DOI' };
    if (!kiemThe(khoa, ngay, tt, ck)) return { ok: false, maLoi: 'THE_KHONG_THAT' };

    const viec = noi.then(async () => {
      const kho = await layKho();
      // Mã thẻ là băm của phần ngẫu nhiên: đủ để biết "đã dùng", không nối được với lượt xin.
      const maThe = crypto.createHash('sha256').update(tt).digest('base64url').slice(0, 22);
      const so = (await kho.doc(BANG, `the:${ngay}`)) || { id: `the:${ngay}`, daDung: [] };
      if (so.daDung.includes(maThe)) return { ok: false, maLoi: 'THE_DA_DUNG' };
      if (so.daDung.length >= TRAN_THE_NGAY) return { ok: false, maLoi: 'RATE_LIMITED' };
      const id = `muc:${crypto.createHash('sha256').update(`${loai}|${muc}`).digest('hex').slice(0, 32)}`;
      const o = (await kho.doc(BANG, id)) || { id, loai, giaTri: muc, soThe: 0, ngay: {}, trangThai: 'dang_gom' };
      const n = o.ngay[homNay] || { the: 0, mang: [] };
      const mg = bamMang(ip, homNay);
      // Muối chỉ sống trong RAM nên mã mạng này không tra ngược ra IP; sang ngày thì chỉ còn SỐ ĐẾM.
      if (typeof n.mang !== 'number' && !n.mang.includes(mg) && n.mang.length < 50) n.mang.push(mg);
      n.the += 1; o.soThe += 1; o.ngay[homNay] = n;
      for (const [d, v] of Object.entries(o.ngay)) if (d !== homNay && Array.isArray(v.mang)) v.mang = v.mang.length;
      const mangNhieuNhat = Math.max(...Object.values(o.ngay).map((v) => (Array.isArray(v.mang) ? v.mang.length : v.mang)));
      /*
       * ĐỦ ĐỒNG THUẬN CHỈ LÀ ĐƯỢC NGƯỜI XEM. Không có đường nào từ đây tự vào danh sách chặn:
       * một nhóm đủ kiên nhẫn sẽ chặn được cửa hàng của đối thủ.
       */
      if (o.trangThai === 'dang_gom' && o.soThe >= DONG_THUAN.the && Object.keys(o.ngay).length >= DONG_THUAN.ngay && mangNhieuNhat >= DONG_THUAN.mang) o.trangThai = 'cho_nguoi_duyet';
      // Ghi sổ thẻ TRƯỚC: hỏng giữa chừng thì mất một báo cáo, không phải nhân đôi một báo cáo.
      so.daDung.push(maThe);
      await kho.luu(BANG, so.id, so);
      await kho.luu(BANG, id, o);
      return { ok: true };                    // không trả số đếm: đừng cho kẻ gian đo xem còn thiếu bao nhiêu
    });
    noi = viec.catch(() => {});
    return viec;
  }

  return { congBoKhoa, capThe, nhanBaoCao };
}

module.exports = { taoBaoCaoAnDanh, kyMu, kiemThe, sinhKhoa, thongDiep, docMucTieu, ngayVn, DONG_THUAN, K_MOI_LUOT, TRAN_MANG, SO_BYTE, BANG };
