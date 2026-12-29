'use strict';
/**
 * THƯ KÝ NHẬN CUỘC GỌI QUA STRINGEE (`/api/stringee/<đường bí mật>/*`).
 *
 * MẶC ĐỊNH TẮT. Chỉ ghi âm khi có ĐỦ: đường bí mật (KHOAN_DA_STRINGEE_DUONG, từ 24 ký tự),
 * chủ đường dây (KHOAN_DA_STRINGEE_SO_CHU) còn bật Thư ký, khoá Stringee và khoá Gemini.
 * Thiếu một thứ thì nói "không nhận lời nhắn" — không thu giọng ai mà không dùng được.
 *
 * - Nói rõ mình là máy, có ghi âm và chép chữ TRƯỚC khi ghi, người gọi cúp được.
 * - Chỉ nhận một lời nhắn: không hỏi vặn, không nối máy, không giữ chân người gọi.
 * - Bản ghi vẫn nằm ở Stringee (họ giữ 30 ngày).
 */
const crypto = require('node:crypto');
const express = require('express');
const TKMacDinh = require('../tai-khoan');
const { docCauHinh } = require('../stringee');
const { goBangAmThanh, layKhoaGeminiList } = require('../go-bang-am-thanh');
const { laDuongBanGhi, taiBanGhi, xuLyBanGhi } = require('../stringee-ghi-am');

const GOC_MAC_DINH = 'https://khoan-da.onrender.com';
const DAI_TOI_THIEU = 24;
const TRAN_NHO = 200;

const LOI_CHAO_GHI_AM =
  'Xin chào. Đây là trợ lý tự động, không phải người thật. Cuộc gọi này được ghi âm và chép thành chữ bằng máy '
  + 'để gia đình xem lại. Sau tiếng bíp, anh chị nói tên và lý do gọi, nói xong bấm phím thăng. '
  + 'Nếu không muốn ghi âm, xin cúp máy.';
const LOI_KET = 'Trợ lý đã nhận lời nhắn. Xin cảm ơn.';
const LOI_KHONG_NHAN = 'Xin chào. Hiện trợ lý không nhận lời nhắn. Xin anh chị gọi lại sau.';

const bam = (s) => crypto.createHash('sha256').update(String(s)).digest();
const noi = (text) => ({ action: 'talk', text, voice: 'female', bargeIn: false });

function kichBanGhiLoiNhan({ urlSuKien }) {
  return [
    noi(LOI_CHAO_GHI_AM),
    { action: 'recordMessage', eventUrl: urlSuKien, format: 'wav', endOnKey: '#', timeout: '30', beepStart: 'true' },
    noi(LOI_KET),
  ];
}

/** Giữ bộ nhớ ở mức trần: bỏ mục cũ nhất. */
function nhoCoTran(tap, khoa, giaTri) {
  if (tap.size >= TRAN_NHO) tap.delete(tap.keys().next().value);
  tap.set(khoa, giaTri);
}

function taoRouterStringee({
  env = process.env,
  KP,
  TK = TKMacDinh,
  quanLyThuKy,
  guiPushHaiPhia,
  guiThatFcmV1,
  khongGoiAi = false,
  tai = taiBanGhi,
  chep = goBangAmThanh,
} = {}) {
  const router = express.Router();
  const khoa = String(env.KHOAN_DA_STRINGEE_DUONG || '').trim();
  const goc = String(env.KHOAN_DA_URL_CONG_KHAI || GOC_MAC_DINH).replace(/\/+$/, '');
  const soNguoiGoiTheoLuot = new Map();
  const daXuLy = new Map();
  const dangLam = new Set();

  // So băm để thời gian trả lời không lộ dần đường bí mật.
  const chanKhoa = (req, res, next) => {
    if (khoa.length >= DAI_TOI_THIEU && crypto.timingSafeEqual(bam(req.params.khoa), bam(khoa))) return next();
    return res.status(404).json({ maLoi: 'KHONG_CO' });
  };

  /** @returns chủ đường dây cùng kho của họ, hoặc null nếu chưa đủ điều kiện ghi âm. */
  async function sanSang() {
    const cauHinh = docCauHinh(env);
    if (khongGoiAi || !cauHinh || !layKhoaGeminiList(env).length || !KP || !quanLyThuKy) return null;
    const so = TK.chuanHoaSo(env.KHOAN_DA_STRINGEE_SO_CHU || '');
    if (!so) return null;
    const kho = await KP.khoChung();
    const chuId = (await kho.doc(TK.BANG_SO, so))?.id;
    if (!chuId) return null;
    const store = quanLyThuKy.layStore(`tk:${chuId}`);
    await store.taiTuKho(kho);
    const thuKy = store.layCauHinh();
    if (!thuKy.batTroLy || thuKy.cheDo === 'tat') return null;
    return { cauHinh, kho, chuId, store };
  }

  router.get('/:khoa/tra-loi', chanKhoa, async (req, res) => {
    try {
      if (!(await sanSang())) return res.json([noi(LOI_KHONG_NHAN)]);
    } catch {
      return res.json([noi(LOI_KHONG_NHAN)]);
    }
    const luot = crypto.randomBytes(9).toString('hex');
    nhoCoTran(soNguoiGoiTheoLuot, luot, String(req.query.from || '').replace(/[^\d+]/g, '').slice(0, 20) || 'Số lạ');
    return res.json(kichBanGhiLoiNhan({ urlSuKien: `${goc}/api/stringee/${khoa}/su-kien/${luot}` }));
  });

  router.post('/:khoa/su-kien/:luot', chanKhoa, (req, res) => {
    // Trả lời ngay: chép lời mất vài giây, bắt Stringee chờ thì họ báo lại.
    res.json({ ok: true });

    const url = req.body?.recording_url;
    if (!laDuongBanGhi(url) || daXuLy.has(url)) return;
    nhoCoTran(daXuLy, url, true);
    const soNguoiGoi = soNguoiGoiTheoLuot.get(req.params.luot) || 'Số lạ';
    const app = req.app;

    const viec = (async () => {
      const s = await sanSang();
      if (!s) return;
      await xuLyBanGhi({
        ...s,
        url,
        soNguoiGoi,
        env,
        tai,
        chep,
        KP,
        TK,
        guiPushHaiPhia,
        guiThat: app.get('guiPushThay') || undefined,
        guiThatNative: app.get('guiNativeThay') || guiThatFcmV1 || undefined,
      });
    })()
      .catch((e) => console.error('[stringee] xử lý lời nhắn hỏng:', e?.name)) // không ghi nội dung (§6.9)
      .finally(() => dangLam.delete(viec));
    dangLam.add(viec);
  });

  /** Cho bài test chờ phần xử lý nền. */
  router.xong = () => Promise.all([...dangLam]);

  return router;
}

module.exports = { taoRouterStringee, kichBanGhiLoiNhan };
