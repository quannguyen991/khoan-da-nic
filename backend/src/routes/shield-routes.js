'use strict';
/**
 * ═════════ ROUTER TỔNG HỢP LÁ CHẮN BẢO VỆ (`/api/shield/*`) ═════════
 *
 * Cung cấp các endpoint cho:
 *  1. Kiểm tra trước khi đi ("Sắp đi gặp / đi hội thảo / ra ngân hàng") + payload `nhip-bao-ve`.
 *  2. Soi điều khoản bẫy trên hợp đồng giấy / phiếu thu (trả câu hỏi kiểm tra cho gia đình/luật sư).
 *  3. Kiểm tra VietQR nâng cao (tra cứu BIN NAPAS, đối chiếu merchant/memo, băm SHA-256 cộng đồng).
 *  4. Trợ lý loa ngoài tại chỗ (`loa_ngoai_tai_cho` — Speakerphone Co-Pilot).
 *
 * Ràng buộc:
 * - §5.3: không chặn tính năng kiểm tra khẩn cấp bằng màn đăng nhập bắt buộc.
 * - §6.7: bọc `asyncShield` trả JSON lỗi có cấu trúc, không bao giờ sập 500 trắng.
 * - §6.9 & §6.10: kiểm tra độ dài đầu vào, không phản chiếu hoặc lưu trữ văn bản thô / STK thô.
 */

const express = require('express');
const { analyze } = require('../analysis/pipeline');
const { laTinHieu } = require('../analysis/signal-registry');
const {
  phanTichVietQRKemCongDong,
} = require('../analysis/vietqr-analyzer');
const {
  LOAI_SU_KIEN_TRUOC,
  CAU_HOI_TRUOC_KHI_DI,
  danhGiaTruocKhiDi,
  kiemTraHopDongGiay,
} = require('../pre-event-check');
const {
  CHE_DO_LOA_NGOAI,
  danhGiaLuotCoPilot,
} = require('../thu-ky-bo-luat');
const {
  taoQuanLyStoreThuKy,
  taoTokenPhienKhach,
  xacMinhTokenPhienKhach,
} = require('../thu-ky-nghe-may');
const QT = require('../quy-tac-bao');

let congDongMacDinh = null;
try {
  congDongMacDinh = require('../cong-dong-canh-giac');
} catch {
  congDongMacDinh = null;
}

const passthrough = (req, res, next) => next();

const asyncShield = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch((err) => {
    console.error('[shield]', err?.message);
    if (!res.headersSent) {
      res.status(500).json({ maLoi: 'LOI_MAY_CHU' });
    }
  });
};

function cheStk(stk = '') {
  const s = String(stk || '').trim();
  if (!s) return null;
  if (s.length <= 6) return `${s.slice(0, 2)}***`;
  return `${s.slice(0, 4)}***${s.slice(-3)}`;
}

/**
 * Factory dựng Express Router cho `/api/shield/*`.
 * @param {object} [tuyChon]
 * @param {object} [tuyChon.KP]
 * @param {object} [tuyChon.TK]
 * @param {Function} [tuyChon.chanDoc]
 * @param {Function} [tuyChon.chanPhanTich]
 * @param {object} [tuyChon.congDong]
 * @param {Function} [tuyChon.guiPushHaiPhia]
 * @param {Function} [tuyChon.guiThatFcmV1]
 * @param {object} [tuyChon.quanLyThuKy]
 * @returns {import('express').Router}
 */
function taoRouterShield({
  KP = null,
  TK = null,
  chanDoc = passthrough,
  chanPhanTich = passthrough,
  congDong = congDongMacDinh,
  guiPushHaiPhia = null,
  guiThatFcmV1 = null,
  quanLyThuKy = taoQuanLyStoreThuKy(),
} = {}) {
  const router = express.Router();
  const phienDaGuiCanhBao = new Set();

  const xacDinhStoreCoPilot = async (req, { tuCapTokenKhach = false } = {}) => {
    let khoaPhien = '';
    let taiKhoanId = null;
    let tokenCapMoi = null;

    if (KP && typeof KP.docPhien === 'function') {
      try {
        taiKhoanId = await KP.docPhien(req.headers.authorization);
        if (taiKhoanId) khoaPhien = `tk:${taiKhoanId}`;
      } catch {
        taiKhoanId = null;
      }
    }

    if (!khoaPhien) {
      const rawSession = String(req.headers['x-thu-ky-session'] || '').trim();
      const idDaKy = xacMinhTokenPhienKhach(rawSession);
      if (idDaKy) {
        khoaPhien = `khach:${idDaKy}`;
      } else if (tuCapTokenKhach) {
        tokenCapMoi = taoTokenPhienKhach();
        const idMoi = xacMinhTokenPhienKhach(tokenCapMoi);
        khoaPhien = `khach:${idMoi}`;
      } else {
        return { error: 'THIEU_HOAC_SAI_PHIEN_THU_KY' };
      }
    }

    const store = quanLyThuKy.layStore(khoaPhien);
    if (KP && typeof KP.khoChung === 'function') {
      try {
        const kho = await KP.khoChung();
        await store.taiTuKho(kho);
      } catch {
        // §6.7: lỗi kho lưu trữ không làm sập phiên co-pilot
      }
    }
    return { store, taiKhoanId, tokenCapMoi };
  };

  // ── 1. Kiểm tra trước khi đi ("Sắp đi gặp / đi hội thảo / ra ngân hàng") ──

  router.get('/cau-hoi-truoc-khi-di', chanDoc, (req, res) => {
    const lang = req.query?.lang === 'en' ? 'en' : 'vi';
    res.json({
      loaiSuKien: [...LOAI_SU_KIEN_TRUOC],
      cauHoi: CAU_HOI_TRUOC_KHI_DI.map((c) => ({
        ma: c.ma,
        noiDung: lang === 'en' ? c.en : c.vi,
      })),
    });
  });

  router.post('/kiem-tra-truoc-khi-di', chanPhanTich, (req, res) => {
    const body = req.body || {};
    if (typeof body.ghiChu === 'string' && body.ghiChu.length > 5000) {
      return res.status(400).json({ maLoi: 'INPUT_TOO_LONG', toiDa: 5000 });
    }
    const kq = danhGiaTruocKhiDi({
      loaiSuKien: body.loaiSuKien,
      traLoi: body.traLoi,
      cauTraLoi: body.cauTraLoi,
      duocDanGiauGiaDinh: body.duocDanGiauGiaDinh,
      coXeDonHoacDiaDiemKin: body.coXeDonHoacDiaDiemKin,
      coGiaoDichTaiChinhHoacGiayTo: body.coGiaoDichTaiChinhHoacGiayTo,
      biThucEpTrongNgay: body.biThucEpTrongNgay,
      ghiChu: body.ghiChu,
      henKiemTraSauPhut: body.henKiemTraSauPhut,
      trangThaiQuyen: body.trangThaiQuyen,
      laApk: body.laApk,
      bayGio: Number.isFinite(body.bayGio) ? body.bayGio : Date.now(),
      lang: body.lang,
    });
    return res.json(kq);
  });

  // ── 2. Soi điều khoản bẫy trên hợp đồng giấy / phiếu thu ──────────────────

  router.post('/kiem-tra-hop-dong', chanPhanTich, (req, res) => {
    const body = req.body || {};
    if (
      (typeof body.vanBan === 'string' && body.vanBan.length > 5000)
      || (typeof body.ocrText === 'string' && body.ocrText.length > 5000)
    ) {
      return res.status(400).json({ maLoi: 'INPUT_TOO_LONG', toiDa: 5000 });
    }
    const rawTinHieuAnh = Array.isArray(body.tinHieuPhanTichAnh) ? body.tinHieuPhanTichAnh.slice(0, 24) : [];
    const tinHieuPhanTichAnh = rawTinHieuAnh
      .filter((s) => typeof s === 'string' && laTinHieu(s.trim()))
      .map((s) => s.trim());
    const kq = kiemTraHopDongGiay({
      vanBan: body.vanBan,
      ocrText: body.ocrText,
      ocrConfidence: body.ocrConfidence,
      ocrFailed: body.ocrFailed === true,
      tinHieuPhanTichAnh,
      daPhanTichAnh: body.daPhanTichAnh === true,
      loaiGiayTo: body.loaiGiayTo,
      lang: body.lang,
    });
    return res.json(kq);
  });

  // ── 3. Kiểm tra VietQR nâng cao (BIN NAPAS + Merchant/Memo + SHA-256) ──────

  router.post('/vietqr/kiem-tra', chanPhanTich, asyncShield(async (req, res) => {
    const body = req.body || {};
    const qrChuoi = typeof body.qrChuoi === 'string' ? body.qrChuoi.slice(0, 6000).trim() : '';
    const vanBan = typeof body.vanBan === 'string' ? body.vanBan.trim() : '';

    if (typeof body.vanBan === 'string' && body.vanBan.length > 5000) {
      return res.status(400).json({ maLoi: 'INPUT_TOO_LONG', toiDa: 5000 });
    }
    if (!qrChuoi && !vanBan) {
      return res.status(400).json({ maLoi: 'THIEU_DAU_VAO' });
    }

    const kiemHashFn = typeof congDong?.kiemHashStkAsync === 'function'
      ? (h) => congDong.kiemHashStkAsync(h)
      : (typeof congDong?.kiemHashStk === 'function' ? (h) => congDong.kiemHashStk(h) : null);

    const qrKq = await phanTichVietQRKemCongDong(qrChuoi || vanBan, {
      vanBan: qrChuoi ? vanBan : '',
      tenNganHangDuKien: body.tenNganHangDuKien,
      tenNguoiNhanDuKien: body.tenNguoiNhanDuKien,
      maBinDuKien: body.maBinDuKien,
      kiemHashCongDongAsync: kiemHashFn,
      kiemLegacySha256CongDong: true,
    });

    const vanBanChoLuat = vanBan || qrChuoi;
    const env = analyze({
      vanBan: vanBanChoLuat,
      qrChuoi: qrChuoi || vanBan,
      tinHieuVuViec: qrKq.signals,
    });

    return res.json({
      hopLe: qrKq.hopLe,
      loaiQR: qrKq.loaiQR,
      crcHopLe: qrKq.crcHopLe,
      qrKhongToanVen: qrKq.qrKhongToanVen,
      nganHang: qrKq.nganHang,
      tenDayDuNganHang: qrKq.tenDayDuNganHang,
      maBin: qrKq.maBin,
      binHopLe: qrKq.binHopLe,
      soTaiKhoanDaChe: cheStk(qrKq.soTaiKhoan),
      tenChuTaiKhoan: qrKq.tenChuTaiKhoan,
      soTienVnd: qrKq.soTienVnd,
      noiDungChuyen: qrKq.noiDungChuyen,
      canhBaoMa: qrKq.canhBaoMa,
      doiChieuCongDong: qrKq.doiChieuCongDong,
      nhan: env.nhan,
      maLyDo: env.maLyDo,
      canThiep: env.canThiep,
      daKiem: env.daKiem,
      chuaKiem: env.chuaKiem,
      aiDaChay: env.aiDaChay,
    });
  }));

  // ── 4. Speakerphone Co-Pilot (`loa_ngoai_tai_cho`) ──────────────────────────

  router.post('/co-pilot/bat-dau', chanDoc, asyncShield(async (req, res) => {
    const { soNguoiGoi, giaLap, lang } = req.body || {};
    const ctx = await xacDinhStoreCoPilot(req, { tuCapTokenKhach: true });
    if (ctx.error) return res.status(401).json({ ma: ctx.error });

    const phien = ctx.store.batDauCuocGoi({
      soNguoiGoi,
      giaLap: Boolean(giaLap),
      cheDo: CHE_DO_LOA_NGOAI,
      lang: lang === 'en' ? 'en' : 'vi',
    });

    return res.json({
      phien,
      coPilot: phien.coPilot,
      ...(ctx.tokenCapMoi ? { token: ctx.tokenCapMoi } : {}),
    });
  }));

  async function guiCanhBaoGiaDinhNeuCan(req, ctx, kq) {
    const taiKhoanId = ctx?.taiKhoanId || null;
    const phien = kq?.phien || null;
    if (
      !taiKhoanId
      || !phien
      || phien.giaLap === true
      || !KP
      || typeof guiPushHaiPhia !== 'function'
      || !(phien.nhanRuiRo === 'CAO' || phien.trangThaiPhanLoai === 'khan_cap')
    ) {
      return;
    }

    const khoaDedupe = `${taiKhoanId}:${phien.id}`;
    if (phienDaGuiCanhBao.has(khoaDedupe)) {
      return;
    }

    try {
      const kho = await KP.khoChung();
      const quyTac = await QT.docQuyTac(kho, taiKhoanId).catch(() => null);
      const cauHinhThuKy = ctx?.store?.layCauHinh?.() || null;

      // §12 — Chỉ gửi cảnh báo tự động khi chính chủ tài khoản đã chủ động bật tùy chọn này.
      const daBatTheoQuyTac = quyTac?.baoKhiCao === true;
      const daBatTheoThuKy = cauHinhThuKy?.tuDongBaoNguoiThan === true && cauHinhThuKy?.nhanLoiNhanQua !== 'bac';
      if (!daBatTheoQuyTac && !daBatTheoThuKy) {
        return;
      }

      if (phienDaGuiCanhBao.size >= 2000) {
        const dau = phienDaGuiCanhBao.values().next().value;
        if (dau) phienDaGuiCanhBao.delete(dau);
      }
      phienDaGuiCanhBao.add(khoaDedupe);

      const dsCon = await KP.danhSachDaGhep(taiKhoanId);
      if (!dsCon.length) return;
      const hs = TK ? await TK.layHoSo(kho, taiKhoanId).catch(() => null) : null;
      for (const conId of dsCon) {
        await guiPushHaiPhia({
          kho,
          nguoiNhanId: conId,
          payloadNguoiThan: {
            nhan: phien.nhanRuiRo === 'CAO' || phien.trangThaiPhanLoai === 'khan_cap' ? 'CAO' : 'NGHI_NGO',
            canhBaoId: `tk_${phien.id}`,
            tenNguoiCaoTuoi: hs?.ten || null,
          },
          guiThat: req.app?.get('guiPushThay') || undefined,
          guiThatNative: req.app?.get('guiNativeThay') || guiThatFcmV1 || undefined,
        });
      }
    } catch {
      // §6.7: không để lỗi push làm gián đoạn co-pilot
    }
  }

  router.post('/co-pilot/luot', chanPhanTich, asyncShield(async (req, res) => {
    const body = req.body || {};
    const {
      phienId,
      loiNoi,
      toanBoLoiNguoiGoi,
      khongNgheRo = false,
      ketThucCuocGoi = false,
      soNguoiGoi = 'Số lạ',
      daHoiLamRo = false,
      soLuotHoiLaiKhongRo = 0,
      tuyChon = {},
      lang,
    } = body;

    if (typeof loiNoi === 'string' && loiNoi.length > 2000) {
      return res.status(400).json({ maLoi: 'INPUT_TOO_LONG', toiDa: 2000 });
    }
    if (typeof toanBoLoiNguoiGoi === 'string' && toanBoLoiNguoiGoi.length > 5000) {
      return res.status(400).json({ maLoi: 'INPUT_TOO_LONG', toiDa: 5000 });
    }

    const ngonNgu = lang === 'en' || tuyChon?.lang === 'en' ? 'en' : 'vi';

    if (typeof phienId === 'string' && phienId.trim()) {
      const ctx = await xacDinhStoreCoPilot(req, { tuCapTokenKhach: false });
      if (ctx.error) return res.status(401).json({ ma: ctx.error });
      const tuyChonSach = {
        dungAi: tuyChon?.dungAi === true,
        giaLapLoiAi: tuyChon?.giaLapLoiAi === true,
        cheDo: CHE_DO_LOA_NGOAI,
        ketThucCuocGoi: ketThucCuocGoi === true,
        lang: ngonNgu,
      };
      const kq = await ctx.store.xuLyLuotNguoiGoi(phienId.trim(), {
        loiNoi: loiNoi || '',
        khongNgheRo: Boolean(khongNgheRo),
        tuyChon: tuyChonSach,
      });
      if (kq.error === 'NOT_FOUND') return res.status(404).json({ ma: 'KHONG_TIM_THAY_CUOC_GOI' });
      if (kq.error === 'CALL_ALREADY_ENDED') return res.status(409).json({ ma: 'CUOC_GOI_DA_KET_THUC', phien: kq.phien });
      void guiCanhBaoGiaDinhNeuCan(req, ctx, kq);
      return res.json(kq);
    }

    const vanBan = String(toanBoLoiNguoiGoi || loiNoi || '').trim();
    const kq = danhGiaLuotCoPilot({
      toanBoLoiNguoiGoi: vanBan,
      daHoiLamRo: Boolean(daHoiLamRo),
      soLuotHoiLaiKhongRo: Number.isFinite(soLuotHoiLaiKhongRo) ? soLuotHoiLaiKhongRo : 0,
      khongNgheRo: Boolean(khongNgheRo),
      soNguoiGoi,
      ketThucCuocGoi: Boolean(ketThucCuocGoi),
      lang: ngonNgu,
    });

    return res.json({
      loiDap: kq.loiDap,
      ketThuc: kq.ketThuc,
      ketThucKhuyenNghi: kq.ketThucKhuyenNghi,
      nhanRuiRo: kq.nhanRuiRo,
      trangThaiPhanLoai: kq.trangThaiPhanLoai,
      hoKichBan: kq.hoKichBan,
      signals: kq.signals,
      coPilot: kq.coPilot,
    });
  }));

  router.post('/co-pilot/:id/luot', chanPhanTich, asyncShield(async (req, res) => {
    const body = req.body || {};
    if (typeof body.loiNoi === 'string' && body.loiNoi.length > 2000) {
      return res.status(400).json({ maLoi: 'INPUT_TOO_LONG', toiDa: 2000 });
    }
    const ctx = await xacDinhStoreCoPilot(req, { tuCapTokenKhach: false });
    if (ctx.error) return res.status(401).json({ ma: ctx.error });

    const tuyChonSach = {
      dungAi: body.tuyChon?.dungAi === true,
      giaLapLoiAi: body.tuyChon?.giaLapLoiAi === true,
      cheDo: CHE_DO_LOA_NGOAI,
      ketThucCuocGoi: body.ketThucCuocGoi === true || body.tuyChon?.ketThucCuocGoi === true,
      lang: body.lang === 'en' || body.tuyChon?.lang === 'en' ? 'en' : 'vi',
    };

    const kq = await ctx.store.xuLyLuotNguoiGoi(req.params.id, {
      loiNoi: body.loiNoi || '',
      khongNgheRo: Boolean(body.khongNgheRo),
      tuyChon: tuyChonSach,
    });
    if (kq.error === 'NOT_FOUND') return res.status(404).json({ ma: 'KHONG_TIM_THAY_CUOC_GOI' });
    if (kq.error === 'CALL_ALREADY_ENDED') return res.status(409).json({ ma: 'CUOC_GOI_DA_KET_THUC', phien: kq.phien });
    void guiCanhBaoGiaDinhNeuCan(req, ctx, kq);
    return res.json(kq);
  }));

  router.post('/co-pilot/:id/ket-thuc', chanDoc, asyncShield(async (req, res) => {
    const ctx = await xacDinhStoreCoPilot(req, { tuCapTokenKhach: false });
    if (ctx.error) return res.status(401).json({ ma: ctx.error });
    const kq = ctx.store.ketThucCuocGoi(req.params.id, { lang: req.body?.lang });
    if (!kq) return res.status(404).json({ ma: 'KHONG_TIM_THAY_CUOC_GOI' });
    return res.json(kq);
  }));

  router.get('/co-pilot/:id/tom-tat-gia-dinh', chanDoc, asyncShield(async (req, res) => {
    const ctx = await xacDinhStoreCoPilot(req, { tuCapTokenKhach: false });
    if (ctx.error) return res.status(401).json({ ma: ctx.error });
    const tomTatChoGiaDinh = ctx.store.layTomTatGiaDinh(req.params.id, { lang: req.query?.lang });
    if (!tomTatChoGiaDinh) return res.status(404).json({ ma: 'KHONG_TIM_THAY_CUOC_GOI' });
    return res.json({ tomTatChoGiaDinh });
  }));

  return router;
}

module.exports = {
  taoRouterShield,
  createShieldRouter: taoRouterShield,
};
