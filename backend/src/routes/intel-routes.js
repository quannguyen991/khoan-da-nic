'use strict';
/**
 * ROUTER ĐỘC LẬP CHO TẦNG TÌNH BÁO & CỘNG ĐỒNG (`/api/intel/*`).
 *
 * - Cộng đồng cảnh giác bền vững qua `vault-store` (tóm tắt ẩn danh, đồng thuận
 *   cho_duyet + cổng duyệt quản trị có token trước khi `da_duyet`, hết hạn `het_han`,
 *   bộ đếm hiệu chỉnh 'Tôi ổn'/'Báo nhầm' dùng danh sách trắng mã tín hiệu).
 * - Không tin trường định danh người báo cáo do client tự khai; suy xuất cụm người
 *   báo cáo phía máy chủ từ phiên đăng nhập / IP.
 * - Tra cứu tuổi tên miền qua RDAP & DNS an toàn (§6.8: không fetch HTML trang đích,
 *   chặn SSRF, trả ngữ cảnh trung tính + `chuaKiem`, không bao giờ tự hạ mức §4.2).
 * - Tin lừa đảo từ báo & cơ quan an toàn mạng VN/EN (§11 + §4.3).
 */

const crypto = require('node:crypto');
const express = require('express');
const congDongMacDinh = require('../cong-dong-canh-giac');
const rdapMacDinh = require('../rdap-domain-intel');
const { tinLuaDao: tinLuaDaoMacDinh } = require('../tin-lua-dao');

const passThrough = (req, res, next) => next();

const asyncIntel = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch((err) => {
    console.error('[intel]', err?.message);
    if (!res.headersSent) {
      res.status(500).json({ ok: false, maLoi: 'LOI_MAY_CHU' });
    }
  });
};

function kiemTokenQuanTri(req) {
  const that = process.env.KHOAN_DA_REVIEW_TOKEN;
  const gui = req.get('x-khoan-da-review-token');
  if (!that || typeof gui !== 'string' || !gui) return false;
  const a = crypto.createHash('sha256').update(gui).digest();
  const b = crypto.createHash('sha256').update(that).digest();
  return crypto.timingSafeEqual(a, b);
}

/**
 * Factory tạo Express Router cho `/api/intel`.
 *
 * @param {object} opts
 * @param {object} [opts.KP]            Module khoan-proof (`khoChung()`)
 * @param {Function} [opts.chanDoc]     Middleware giới hạn tần suất đọc/cộng đồng
 * @param {Function} [opts.chanPhanTich] Middleware giới hạn tần suất tra cứu RDAP
 * @param {object} [opts.congDong]      Instance cộng đồng (mặc định singleton `cong-dong-canh-giac`)
 * @param {object} [opts.rdap]          Instance tra cứu RDAP (mặc định `rdap-domain-intel`)
 * @param {Function} [opts.tinLuaDaoFn] Hàm lấy tin lừa đảo (mặc định `tinLuaDao`)
 */
function taoRouterIntel({
  KP = null,
  chanDoc = passThrough,
  chanPhanTich = chanDoc,
  congDong = congDongMacDinh,
  rdap = rdapMacDinh,
  tinLuaDaoFn = tinLuaDaoMacDinh,
} = {}) {
  const router = express.Router();

  const dongBoKho = asyncIntel(async (req, res, next) => {
    if (KP && typeof KP.khoChung === 'function' && typeof congDong.taiTuKho === 'function') {
      try {
        const kho = await KP.khoChung();
        await congDong.taiTuKho(kho);
      } catch {
        // §6.7: lỗi tầng lưu trữ không làm treo màn hình cộng đồng
      }
    }
    return next();
  });

  const suyXuatReporterKey = async (req) => {
    if (KP && typeof KP.docPhien === 'function') {
      try {
        const taiKhoanId = await KP.docPhien(req.headers.authorization);
        if (taiKhoanId) return `tk:${taiKhoanId}`;
      } catch {
        // rơi xuống dùng IP bucket
      }
    }
    const ip = String(req.ip || req.socket?.remoteAddress || 'khong_ro').trim();
    return `ip:${ip}`;
  };

  // ────────── Cộng đồng cảnh giác bền vững ──────────

  router.get('/cong-dong/canh-giac', chanDoc, dongBoKho, (req, res) => {
    res.json({
      baiViet: congDong.layDaDuyet(),
      thongKe: congDong.layThongKe(),
    });
  });

  router.post('/cong-dong/canh-giac', chanDoc, dongBoKho, asyncIntel(async (req, res) => {
    try {
      const { noiDung } = req.body || {};
      const reporterKey = await suyXuatReporterKey(req);
      const ban = await congDong.taoBanChoDuyet(noiDung, { reporterKey });
      // §6.9: không trả nội dung gốc, kể cả cho máy vừa gửi.
      return res.status(202).json({
        ok: true,
        id: ban.id,
        trangThai: ban.trangThai,
        aiDaChay: ban.aiDaChay,
      });
    } catch (e) {
      const ma = e?.message === 'NOI_DUNG_QUA_NGAN' ? e.message : 'KHONG_TAO_DUOC_BAI';
      return res.status(400).json({ ok: false, maLoi: ma });
    }
  }));

  router.post('/cong-dong/canh-giac/quet-het-han', chanDoc, dongBoKho, asyncIntel(async (req, res) => {
    if (!kiemTokenQuanTri(req)) {
      return res.status(403).json({ ok: false, maLoi: 'KHONG_GOI_DUOC' });
    }
    const kq = await congDong.quetHetHan();
    return res.json({ ok: true, ...kq });
  }));

  router.post('/cong-dong/canh-giac/:id/duyet', chanDoc, dongBoKho, (req, res) => {
    const ban = congDong.duyet(req.params.id, req.get('x-khoan-da-review-token'), {
      hashStk: req.body?.hashSha256,
      loaiHash: req.body?.loaiHash,
    });
    if (!ban) return res.status(403).json({ ok: false, maLoi: 'KHONG_GOI_DUOC' });
    return res.json({ ok: true, baiViet: ban });
  });

  router.post('/cong-dong/bao-cao-hash', chanDoc, dongBoKho, asyncIntel(async (req, res) => {
    const { hashSha256, loai, hoKichBan } = req.body || {};
    const reporterKey = await suyXuatReporterKey(req);
    const kq = await congDong.baoCaoHash({
      hashSha256,
      loai,
      reporterKey,
      hoKichBan,
    });
    if (!kq.hopLe) {
      return res.status(400).json({ ok: false, maLoi: kq.maLoi || 'HASH_KHONG_HOP_LE' });
    }
    return res.json({ ok: true, ...kq });
  }));

  router.post('/cong-dong/hash/duyet', chanDoc, dongBoKho, (req, res) => {
    const { hashSha256, loai } = req.body || {};
    if (!kiemTokenQuanTri(req)) {
      return res.status(403).json({ ok: false, maLoi: 'KHONG_GOI_DUOC' });
    }
    const muc = typeof congDong.duyetHash === 'function'
      ? congDong.duyetHash(hashSha256, req.get('x-khoan-da-review-token'), { loai })
      : null;
    if (!muc) return res.status(400).json({ ok: false, maLoi: 'HASH_KHONG_DUYET_DUOC' });
    return res.json({ ok: true, ...muc });
  });

  const xuLyKiemHash = [
    chanDoc,
    dongBoKho,
    (req, res) => {
      const kq = congDong.kiemHashStk(req.body?.hashSha256);
      if (!kq.hopLe) return res.status(400).json({ ok: false, maLoi: 'HASH_KHONG_HOP_LE' });
      return res.json({ ok: true, ...kq });
    },
  ];
  router.post('/cong-dong/kiem-hash-stk', ...xuLyKiemHash);
  router.post('/cong-dong/kiem-hash', ...xuLyKiemHash);

  // ────────── Hiệu chỉnh ẩn danh 'Tôi ổn' / 'Báo nhầm' ──────────

  router.post('/hieu-chinh/phan-hoi', chanDoc, dongBoKho, asyncIntel(async (req, res) => {
    const kq = await congDong.ghiHieuChinh(req.body || {});
    if (!kq.ok) {
      return res.status(400).json({ ok: false, maLoi: kq.maLoi || 'PHAN_HOI_KHONG_HOP_LE' });
    }
    return res.json({ ok: true, tongHop: kq.tongHop });
  }));

  router.get('/hieu-chinh/tong-hop', chanDoc, dongBoKho, (req, res) => {
    res.json({ ok: true, ...congDong.layTongHopHieuChinh() });
  });

  // ────────── Tra cứu tuổi tên miền qua RDAP & DNS an toàn (§6.8) ──────────

  const xuLyTraCuuRdap = asyncIntel(async (req, res) => {
    const raw = req.method === 'GET'
      ? (req.query?.domain || req.query?.url || req.query?.tenMien || '')
      : (req.body?.domain || req.body?.url || req.body?.tenMien || '');

    if (typeof raw !== 'string' || !raw.trim()) {
      return res.status(400).json({ ok: false, maLoi: 'THIEU_TEN_MIEN' });
    }

    const kq = await rdap.traCuuTenMienRdap(raw);
    if (kq.biChanSsrf || (!kq.domain && kq.lyDoLoi)) {
      return res.status(400).json({
        ok: false,
        maLoi: kq.lyDoLoi || 'TEN_MIEN_KHONG_HOP_LE',
        ...kq,
      });
    }
    return res.json({ ok: true, ...kq });
  });

  router.post('/rdap/tra-cuu', chanPhanTich, xuLyTraCuuRdap);
  router.get('/rdap/tra-cuu', chanPhanTich, xuLyTraCuuRdap);

  // ────────── Tin lừa đảo đa nguồn VN/EN ──────────

  router.get('/tin-lua-dao', chanDoc, asyncIntel(async (req, res) => {
    const lang = req.query?.lang === 'en' ? 'en' : 'vi';
    const d = await tinLuaDaoFn({ lang });
    return res.json({
      tin: d.tin,
      soNguon: d.soNguon,
      soNguonDoc: d.soNguonDoc,
      luc: d.luc,
      chuaLayDuoc: d.chuaLayDuoc,
      tuDem: d.tuDem,
    });
  }));

  return router;
}

module.exports = { taoRouterIntel };
