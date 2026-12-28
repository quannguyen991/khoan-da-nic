'use strict';
/**
 * CHỤP VÀ MỞ TRANG HỘ — Cloudflare URL Scanner v2 (29/12/2026).
 *
 * §6.8 giữ nguyên: máy chủ của Khoan Đã KHÔNG mở link lạ. Trình duyệt mở trang nằm trong máy cách ly của Cloudflare.
 *
 * ⚠️ GÓI MIỄN PHÍ CHỈ CÓ LƯỢT QUÉT CÔNG KHAI: địa chỉ gửi đi hiện ở trang tra cứu của Cloudflare. Vì vậy:
 *   · chỉ chạy khi người dùng bấm và đồng ý, sau khi thấy đúng địa chỉ sẽ gửi;
 *   · `diaChiGui()` bỏ phần sau dấu ? và #, là chỗ hay chứa mã riêng của từng người.
 */
const GOC = 'https://api.cloudflare.com/client/v4/accounts';
const LA_MA = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TRAN_ANH = 8 * 1024 * 1024;
const NGHI_GIUA_HAI_LUOT_MS = 10_000; // gói miễn phí: 1 lượt mỗi 10 giây

function diaChiGui(link) {
  const u = new URL(link);
  return `${u.protocol}//${u.host}${u.pathname}`;
}

function taoMayChup({ taiKhoan, khoa, fetchFn = fetch, bayGio = Date.now } = {}) {
  const sanSang = Boolean(taiKhoan && khoa);
  let luotCuoi = -Infinity;
  const goi = (duong, them = {}) => fetchFn(`${GOC}/${encodeURIComponent(taiKhoan)}/urlscanner/v2/${duong}`, {
    ...them, redirect: 'error', signal: AbortSignal.timeout(12_000),
    headers: { authorization: `Bearer ${khoa}`, ...(them.body ? { 'content-type': 'application/json' } : {}) },
  });

  /** Cloudflare vừa quét tên miền này thì từ chối quét lại (409): dùng luôn lượt đã có. */
  async function timLuotCu(host) {
    const r = await goi(`search?q=${encodeURIComponent(`page.domain:"${host}"`)}&size=1`);
    if (!r.ok) return null;
    const x = (await r.json())?.results?.[0];
    const ma = x?.task?.uuid || x?._id;
    return LA_MA.test(ma || '') ? ma : null;
  }

  async function batDau(link) {
    if (!sanSang) return { ok: false, maLoi: 'CHUA_BAT' };
    const cho = NGHI_GIUA_HAI_LUOT_MS - (bayGio() - luotCuoi);
    if (cho > 0) return { ok: false, maLoi: 'DANG_BAN', thuLaiSau: Math.ceil(cho / 1000) };
    luotCuoi = bayGio();
    const url = diaChiGui(link);
    const r = await goi('scan', { method: 'POST', body: JSON.stringify({ url, visibility: 'Public', screenshotsResolutions: ['desktop', 'mobile'] }) });
    if (r.ok) {
      const ma = (await r.json())?.uuid;
      return LA_MA.test(ma || '') ? { ok: true, ma } : { ok: false, maLoi: 'LOI_DICH_VU' };
    }
    if (r.status === 409) {
      const ma = await timLuotCu(new URL(url).hostname);
      return ma ? { ok: true, ma, luotCu: true } : { ok: false, maLoi: 'VUA_QUET' };
    }
    if (r.status === 429) {
      const s = Number(r.headers?.get?.('retry-after'));
      return { ok: false, maLoi: s > 3600 ? 'HET_LUOT_THANG' : 'DANG_BAN', ...(s > 0 && s <= 3600 ? { thuLaiSau: s } : {}) };
    }
    return { ok: false, maLoi: r.status === 401 || r.status === 403 ? 'KHOA_SAI' : 'LOI_DICH_VU' };
  }

  async function ketQua(ma) {
    if (!sanSang || !LA_MA.test(ma)) return { trangThai: 'HONG' };
    const r = await goi(`result/${ma}`);
    if (r.status === 404) return { trangThai: 'DANG_CHAY' };
    if (!r.ok) return { trangThai: 'HONG' };
    const k = await r.json();
    if (!k?.page?.url || k.task?.success === false) return { trangThai: 'HONG' };
    const d = await goi(`dom/${ma}`).catch(() => null);
    const so = (x) => (Number.isFinite(x) ? x : null);
    return {
      trangThai: 'XONG',
      dom: d?.ok ? await d.text() : null,
      hoi: String(k.task?.url || k.page.url),
      trang: {
        tieuDe: String(k.page.title || '').slice(0, 200),
        diaChiCuoi: String(k.page.url).slice(0, 500),
        maHttp: String(k.page.status || '') || null,
        mayChu: String(k.page.server || '').slice(0, 80) || null,
        chungChi: String(k.page.tlsIssuer || '').slice(0, 80) || null,
        chungChiTuoiNgay: so(k.page.tlsAgeDays),
        soTenMien: Array.isArray(k.lists?.domains) ? k.lists.domains.length : null,
        soNuoc: Array.isArray(k.lists?.countries) ? k.lists.countries.length : null,
        cloudflareThay: k.verdicts?.overall?.malicious === true,
      },
    };
  }

  async function anh(ma, co) {
    if (!sanSang || !LA_MA.test(ma)) return null;
    const r = await goi(`screenshots/${ma}.png?resolution=${co === 'mobile' ? 'mobile' : 'desktop'}`);
    if (!r.ok || !/^image\/png/.test(r.headers.get('content-type') || '')) return null;
    if (Number(r.headers.get('content-length')) > TRAN_ANH) return null;
    const b = Buffer.from(await r.arrayBuffer());
    return b.length <= TRAN_ANH ? b : null;
  }

  return { sanSang, batDau, ketQua, anh };
}

module.exports = { taoMayChup, diaChiGui, LA_MA };
