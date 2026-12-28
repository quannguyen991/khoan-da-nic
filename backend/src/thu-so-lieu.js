'use strict';
/**
 * THU SỐ LIỆU THẬT cho /so-lieu và /tinh-trang: đọc từ kho đang nạp trong máy chủ, không giữ bản chép nào.
 *
 * ⚠️ Mỗi nguồn hỏng riêng một ô. Không đọc được ⇒ bỏ trống để trang ghi "chưa đọc được" (§4.3).
 * ⚠️ Trang không được đứng chờ báo chí: quá HAN_CHO_TIN_MS thì hiện trang trước, lượt lấy tin vẫn chạy nền rồi vào đệm.
 */
const { tinLuaDao } = require('./tin-lua-dao');
const { boDau } = require('./analysis/context-builder');
const { RULE_VERSION } = require('./version');

const HAN_CHO_TIN_MS = 1500;
const SO_TIN = 6;

/**
 * Bộ lọc của `tin-lua-dao.js` rộng ("chiem doat", "tai khoan ngan hang") nên có cả tin tham nhũng, tin nghệ sĩ.
 * Trang công khai chỉ lấy tin mà chính TIÊU ĐỀ nói về lừa đảo.
 */
const TIEU_DE_LUA_DAO = /\b(lua dao|lua ban|lua tien|bi lua|chieu lua|bay lua|sap bay|gia danh|mao danh|gia mao|ma doc|deepfake|bat coc online|chiem quyen|scams?|scammers?|phishing|fraud|fake|impersonat\w*|malware)\b/i;

const an = (viec, thay) => { try { return viec(); } catch { return thay; } };

async function layTin(lang, { layTinFn = tinLuaDao, hanMs = HAN_CHO_TIN_MS } = {}) {
  let hen;
  const cho = new Promise((r) => { hen = setTimeout(() => r(null), hanMs); hen.unref?.(); });
  const d = await Promise.race([Promise.resolve().then(() => layTinFn({ lang })).catch(() => null), cho]);
  clearTimeout(hen);
  if (!d || !Array.isArray(d.tin)) return null;
  const muc = d.tin
    .filter((t) => t && t.nguon && /^https?:\/\//.test(t.lienKet || '') && TIEU_DE_LUA_DAO.test(boDau(String(t.tieuDe || '')).toLowerCase()))
    .slice(0, SO_TIN)
    .map((t) => ({
      tieuDe: t.tieuDe, lienKet: t.lienKet, nguon: t.nguon,
      ngay: Number.isFinite(t.luc) ? new Date(t.luc + 7 * 3600e3).toISOString().slice(0, 10) : '',
    }));
  return muc.length ? { muc, luc: d.luc, thieu: Array.isArray(d.chuaLayDuoc) && d.chuaLayDuoc.length > 0 } : null;
}

const thongKeMien = () => an(() => require('./detect/mien-lua-da-biet').thongKeMienLua(), null);

/** Chỉ cảnh báo đã có người duyệt, mới nhất trước. */
const layCanhBao = () => an(() => require('../data/canh-bao-chinh-thuc.json').canhBao
  .filter((c) => c.duyet?.boi && /^https:\/\//.test(c.sourceUrl))
  .map((c) => ({ coQuan: c.coQuan, ngay: c.ngayCongBo, tomTat: c.tomTat, tomTatEn: c.tomTatEn, sourceUrl: c.sourceUrl }))
  .sort((a, b) => b.ngay.localeCompare(a.ngay)), []);

/** Những gì đang nạp trong máy chủ. Số nào không đọc được thì là null. */
function thuDang() {
  const mien = thongKeMien();
  return {
    luat: RULE_VERSION,
    khoNen: mien?.khoNen ?? null,
    tenMien: mien?.tongTenMien ?? null,
    dauHieu: an(() => require('./analysis/signal-registry').SIGNAL_IDS.length, null),
    nganHang: an(() => require('./analysis/verified-institution-registry').layDanhBa().length, null),
    kieu: an(() => Object.keys(require('./trang-thong-tin').SU_THAT).length, null),
  };
}

async function thuSoLieu(lang, { layDoLuong = () => null, ...tuyChon } = {}) {
  const nham = an(() => layDoLuong()?.chiSo, null);
  const n = nham?.confusion;
  return {
    tin: await layTin(lang, tuyChon),
    canhBao: layCanhBao(),
    dang: thuDang(),
    doLuong: n ? { dung: n['CAO->CAO'], tong: nham.soNguyHiem, nham: n['CHUA_THAY->CAO'], lanh: nham.soLanh } : null,
  };
}

/** `ai`: tomTatDuong() hoặc null khi chưa cấu hình. Một đường còn trả lời là chạy; hỏng hết mới là nghỉ. */
function trangThaiAi(ai) {
  if (!ai || !ai.duong?.length || ai.hetDuong) return 'nghi';
  return ai.duong.some((d) => d.chay === true) ? 'chay' : 'chuaRo';
}

function thuTinhTrang({ ai = null, khoGiuDuoc = false, baoDuoc = false, bayGio = Date.now() } = {}) {
  const mien = thongKeMien();
  const soMien = (mien?.tongTenMien || 0) + (mien?.khoNen || 0);
  return {
    luc: bayGio,
    luat: RULE_VERSION,
    soMien,
    phan: {
      web: 'chay',
      luat: RULE_VERSION ? 'chay' : 'chuaRo',
      ai: trangThaiAi(ai),
      kho: khoGiuDuoc ? 'chay' : 'nghi',
      bao: baoDuoc ? 'chay' : 'nghi',
      danhSach: soMien > 0 ? 'chay' : 'nghi',
    },
  };
}

module.exports = { thuSoLieu, thuDang, thuTinhTrang, trangThaiAi, layTin, TIEU_DE_LUA_DAO, HAN_CHO_TIN_MS };
