'use strict';
/**
 * SOI ĐƯỜNG LINK NHIỀU PHÍA — ghép nguồn, bộ luật và lượt quét trang (29/12/2026).
 *
 * Hai bước tách hẳn nhau:
 *   ① `POST /`      hỏi các nguồn cố định về TÊN MIỀN, chạy bộ luật và AI trên chính đường link. Trả dần từng dòng NDJSON.
 *   ② `POST /chup`  chỉ khi người dùng đồng ý: Cloudflare mở trang trong máy cách ly rồi chụp lại.
 * Mức luôn đi ra từ `analyze()` (§4.2); ở đây chỉ gom sự thật đưa vào và lấy mức CAO NHẤT của các lượt (hopMuc).
 */
const express = require('express');
const { analyze } = require('../analysis/pipeline');
const { trichUrlChiTiet, docHostname, layRegistrableDomain, levenshtein, THUONG_HIEU, TEN_MIEN_CHINH_CHU, phanTichUrl } = require('../analysis/url-analyzer');
const { kiemUrl } = require('../link-shield');
const { traMienLua, nghiNgoMienLua, thongKeKhoNen } = require('../detect/mien-lua-da-biet');
const { taoBoHoiNguon, demPhiaChan, MA_NGUON, NGUON_CHAN, NGUON_TIN } = require('./nguon');
const { taoMayChup, diaChiGui, LA_MA } = require('./chup-trang');
const { docTrang } = require('./doc-trang');

const GIU_MS = 10 * 60 * 1000;
const TRAN_GIU = 300;
const HAN_AI_MS = 9000;
const THU_TU = ['CHUA_THAY', 'NGHI_NGO', 'CAO'];
const PHONG_BI = ['nhan', 'maLyDo', 'daKiem', 'chuaKiem', 'hoKichBan', 'aiDaChay', 'canThiep'];

/** Link đầu tiên đọc được trong chuỗi, dạng đủ giao thức. `null` nếu không phải địa chỉ công khai. */
function docLink(tho) {
  if (typeof tho !== 'string' || tho.length > 2000) return null;
  const dau = trichUrlChiTiet(tho.trim()).docDuoc[0];
  if (!dau) return null;
  const link = /^[a-z][a-z0-9+.-]*:\/\//i.test(dau) ? dau : `https://${dau}`;
  try {
    if (!kiemUrl(link).choPhep) return null;
    const u = new URL(link);
    return /^https?:$/.test(u.protocol) ? link : null;
  } catch { return null; }
}

/** Trang nhái ai, và địa chỉ thật của người đó. Chỉ hỏi khi bộ luật đã bật cờ mạo thương hiệu. */
function trangThatCua(host) {
  const goc = layRegistrableDomain(host);
  const th = THUONG_HIEU.find((t) => t.ten.length >= 3 && host.split(/[.-]/).includes(t.ten))
    || THUONG_HIEU.find((t) => t.ten.length >= 5 && host.includes(t.ten))
    || THUONG_HIEU.find((t) => !t.canh && t.domains.some((d) => d.length >= 8 && levenshtein(d.split('.')[0], goc.split('.')[0]) <= 2));
  return th ? th.domains[0] : null;
}

function ketLuanTuLink({ link, soPhiaChan, ai }) {
  const kq = analyze({ vanBan: link, soPhiaChan, ...(ai ? { llmSignals: ai.signals, aiError: ai.loi, aiTraLoiHong: ai.traLoiHong === true } : {}) });
  return Object.fromEntries(PHONG_BI.map((k) => [k, kq[k]]));
}

function khaiChuaKiem(kl, { daXemTrang, nguon }) {
  const bo = new Set(['noi_dung_qua_ngan']); // "tin ngắn quá" không có nghĩa với một đường link; câu đúng là dòng dưới
  const ra = kl.chuaKiem.filter((m) => !bo.has(m));
  if (!daXemTrang) ra.push('chua_xem_ben_trong_trang');
  if (nguon.some((n) => n.trangThai === 'KHONG_KIEM_DUOC')) ra.push('nguon_chua_doi_chieu');
  return { ...kl, chuaKiem: [...new Set(ra)] };
}

/** Lấy mức cao hơn; lý do và phần đã kiểm thì gộp. Không có chiều hạ. */
function gopKetLuan(a, b) {
  const cao = THU_TU.indexOf(b.nhan) > THU_TU.indexOf(a.nhan) ? b : a;
  return {
    nhan: cao.nhan,
    maLyDo: [...new Set([...a.maLyDo, ...b.maLyDo])],
    daKiem: [...new Set([...a.daKiem, ...b.daKiem])],
    chuaKiem: a.chuaKiem,
    hoKichBan: cao.hoKichBan ?? a.hoKichBan,
    aiDaChay: a.aiDaChay || b.aiDaChay,
    canThiep: cao.canThiep,
  };
}

const TAT_MANG = () => Promise.reject(new Error('tat_mang'));

function taoRouterSoiLink({
  chanDoc, chanPhanTich, docAi = null, bocLink, traCuuRdap, khongGoiMang = false,
  boHoi = taoBoHoiNguon({
    ...(khongGoiMang ? { fetchFn: TAT_MANG, quad9Fn: TAT_MANG } : {}),
    traCuuRdap: khongGoiMang ? TAT_MANG : traCuuRdap, traMienLua, nghiNgoMienLua, soMienTrongKho: thongKeKhoNen,
  }),
  mayChup = taoMayChup(khongGoiMang ? {} : { taiKhoan: process.env.CLOUDFLARE_ACCOUNT_ID, khoa: process.env.CLOUDFLARE_URL_SCANNER_TOKEN }),
  bayGio = Date.now,
}) {
  const router = express.Router();
  const giu = new Map(); // tên miền + nhóm nguồn → { luc, nguon }. Chỉ trong RAM, mười phút.

  async function layNguon(host, chi, bao = () => {}) {
    const khoa = `${chi[0]}|${host}`;
    const co = giu.get(khoa);
    if (co && bayGio() - co.luc < GIU_MS) { co.nguon.forEach(bao); return co.nguon; }
    const nguon = await boHoi.hoiTatCa({ host, goc: layRegistrableDomain(host) }, bao, chi);
    if (!nguon.some((n) => n.trangThai === 'KHONG_KIEM_DUOC' && !n.vi)) {
      const muc = { luc: bayGio(), nguon };
      giu.delete(khoa); giu.set(khoa, muc);
      // Hết hạn thì bỏ hẳn khỏi RAM, không chỉ ngừng dùng.
      setTimeout(() => { if (giu.get(khoa) === muc) giu.delete(khoa); }, GIU_MS).unref();
      if (giu.size > TRAN_GIU) giu.delete(giu.keys().next().value);
    }
    return nguon;
  }
  const hoiAi = async (chu) => {
    if (!docAi) return null;
    try { return await docAi(chu, HAN_AI_MS); } catch { return { signals: [], loi: 'AI_LOI' }; }
  };

  router.post('/', chanPhanTich, async (req, res) => {
    const goc = docLink(req.body?.link);
    if (!goc) return res.status(400).json({ ok: false, maLoi: 'LINK_KHONG_DOC_DUOC' });
    let huy = false;
    res.on('close', () => { huy = true; });
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Accel-Buffering', 'no');
    const gui = (x) => { if (!huy) res.write(`${JSON.stringify(x)}\n`); };
    try {
      const boc = await bocLink(goc).catch(() => ({ urlMoRong: [], chuaMo: [goc] }));
      const link = docLink(boc.urlMoRong?.at(-1)) || goc;
      const host = docHostname(link);
      const mien = layRegistrableDomain(host);
      const nhai = phanTichUrl(link).some((s) => s.id === 'WEB_BRAND_DOMAIN_MISMATCH');
      gui({
        loai: 'bat_dau', link, host, mien, dichRutGon: link !== goc, chuaMoRutGon: (boc.chuaMo || []).length > 0,
        chinhChu: TEN_MIEN_CHINH_CHU.includes(mien) || TEN_MIEN_CHINH_CHU.includes(host),
        trangThat: nhai ? trangThatCua(host) : null,
        nguon: MA_NGUON, chupDuoc: mayChup.sanSang, diaChiGui: diaChiGui(link),
      });

      // §6.10 — đủ căn cứ ra mức CAO thì nói ngay, không đợi nguồn chậm nhất.
      const xong = []; let daBaoSom = false;
      const baoSom = () => {
        if (daBaoSom) return;
        const kl = ketLuanTuLink({ link, soPhiaChan: demPhiaChan(xong) });
        if (kl.nhan === 'CAO') { daBaoSom = true; gui({ loai: 'ket_luan', tam: true, ...khaiChuaKiem(kl, { daXemTrang: false, nguon: [] }) }); }
      };
      baoSom();
      // Bốn nguồn chỉ-để-đọc chạy song song và có thể về sau kết luận: Internet Archive hay mất 5–8 giây.
      const tin = layNguon(host, NGUON_TIN, (n) => gui({ loai: 'nguon', ...n }));
      const [nguon, ai] = await Promise.all([
        layNguon(host, NGUON_CHAN, (n) => { xong.push(n); gui({ loai: 'nguon', ...n }); baoSom(); }),
        hoiAi(link),
      ]);
      const kl = khaiChuaKiem(ketLuanTuLink({ link, soPhiaChan: demPhiaChan(nguon), ai }), { daXemTrang: false, nguon });
      if ((boc.chuaMo || []).length > 0) kl.chuaKiem.push('khong_mo_duoc_link');
      gui({ loai: 'ket_luan', tam: false, ...kl });
      await tin;
      gui({ loai: 'het' });
    } catch (e) {
      console.error('[soi-link]', e?.message); // §6.9 — không ghi địa chỉ người dùng hỏi
      gui({ loai: 'loi' });
    }
    return res.end();
  });

  router.post('/chup', chanPhanTich, async (req, res) => {
    const link = docLink(req.body?.link);
    if (!link) return res.status(400).json({ ok: false, maLoi: 'LINK_KHONG_DOC_DUOC' });
    // Lượt quét công khai ở Cloudflare: không có lời đồng ý thì không gửi.
    if (req.body?.dongY !== true) return res.status(400).json({ ok: false, maLoi: 'CHUA_DONG_Y' });
    try { return res.json(await mayChup.batDau(link)); } catch { return res.json({ ok: false, maLoi: 'LOI_DICH_VU' }); }
  });

  router.get('/chup/:ma', chanDoc, async (req, res) => {
    if (!LA_MA.test(req.params.ma)) return res.status(400).json({ trangThai: 'HONG' });
    try {
      const k = await mayChup.ketQua(req.params.ma);
      if (k.trangThai !== 'XONG') return res.json({ trangThai: k.trangThai });
      const hoi = docLink(k.hoi);
      const cuoi = docLink(k.trang.diaChiCuoi) || hoi;
      if (!hoi) return res.json({ trangThai: 'HONG' });
      const host = docHostname(cuoi);
      const doc = docTrang(k.dom, { host, tieuDe: k.trang.tieuDe });
      const thuThap = doc.oNhap.length > 0 || doc.tepCai.length > 0;
      const [nguon, ai] = await Promise.all([layNguon(host, NGUON_CHAN), doc.chu ? hoiAi(doc.chu) : null]);
      const soPhiaChan = demPhiaChan(nguon, k.trang.cloudflareThay);
      const { chu, ...suThat } = doc;

      let kl = ketLuanTuLink({ link: hoi, soPhiaChan });
      if (cuoi !== hoi) kl = gopKetLuan(kl, ketLuanTuLink({ link: cuoi, soPhiaChan }));
      const cua = (x) => Object.fromEntries(PHONG_BI.map((m) => [m, x[m]]));
      kl = gopKetLuan(kl, cua(analyze({ vanBan: cuoi, soPhiaChan, trangWeb: suThat })));
      /*
       * Chữ trong trang chỉ góp vào MỨC khi trang có chỗ thu thông tin hoặc mời tải ứng dụng. Trang báo và trang dạy phòng
       * lừa đảo nhắc đủ thứ "OTP, công an, chuyển tiền" mà không đòi gì của ai; chấm cả những trang đó là báo oan.
       */
      const aiChay = Boolean(ai && !ai.loi);
      const aiThay = aiChay ? analyze({ vanBan: chu, llmSignals: ai.signals }) : null;
      if (thuThap && chu) kl = gopKetLuan(kl, cua(aiThay || analyze({ vanBan: chu })));
      kl.aiDaChay = aiChay;
      kl.chuaKiem = kl.chuaKiem.filter((m) => m !== 'ai_khong_chay');
      if (!aiChay) kl.chuaKiem.push('ai_khong_chay');

      return res.json({
        trangThai: 'XONG',
        trang: { ...k.trang, ...suThat, doiMien: layRegistrableDomain(host) !== layRegistrableDomain(docHostname(hoi)) ? host : null },
        aiThay: aiThay ? aiThay.maLyDo.slice(0, 6) : [],
        ketLuan: khaiChuaKiem(kl, { daXemTrang: doc.docDuoc, nguon }),
      });
    } catch (e) {
      console.error('[soi-link] chup', e?.message);
      return res.json({ trangThai: 'HONG' });
    }
  });

  router.get('/chup/:ma/anh', chanDoc, async (req, res) => {
    const b = await mayChup.anh(req.params.ma, req.query?.co).catch(() => null);
    if (!b) return res.status(404).end();
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    return res.send(b);
  });

  return router;
}

module.exports = { taoRouterSoiLink, docLink, trangThatCua, gopKetLuan };
