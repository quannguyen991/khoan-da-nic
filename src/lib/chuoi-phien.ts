/**
 * CHUỖI TRONG PHIÊN (JourneyGraph v2, 27/12/2026) — nhận ra các tin bác kiểm liên tiếp ghép
 * lại thành một kịch bản: mạo danh → cô lập → cài app lạ → chuyển tiền → "hỗ trợ lấy lại tiền".
 *
 * Khác `vu-viec.ts`: bên đó nhớ 14 ngày, cần trùng số / tài khoản, và bác bấm "Đúng" mới gộp.
 * Ở đây không lưu gì ra ngoài bộ nhớ của trang: đóng app, tải lại, hay để yên 30 phút là hết.
 *
 * ⚠️ KHÔNG ĐỔI MỨC (§4.2, §6.11). Chưa hỏi bác "có phải cùng một người không" thì không được
 *    cộng điểm. Khối này chỉ kể lại các bước đã thấy, dưới dạng điều kiện "nếu cùng một người".
 * ⚠️ CHỈ GIỮ MÃ, không giữ nội dung tin.
 */
export const CAC_BUOC = ['mao_danh', 'co_lap', 'cai_app', 'chuyen_tien', 'lua_lan_hai'] as const;
export type Buoc = (typeof CAC_BUOC)[number];

export const HET_HAN_MS = 30 * 60 * 1000;

const THUOC: Record<Buoc, (ma: string) => boolean> = {
  mao_danh: (m) => /^ID_/.test(m) && m !== 'ID_RECOVERY_SUPPORT_IMPERSONATION',
  co_lap: (m) => ['MAN_SECRECY', 'MAN_ISOLATION', 'MAN_KEEP_CALL_ACTIVE'].includes(m),
  cai_app: (m) => m.startsWith('DEV_'),
  chuyen_tien: (m) => [
    'FIN_TRANSFER_REQUEST', 'FIN_SAFE_ACCOUNT', 'FIN_CASH_COURIER', 'FIN_GIFT_CARD_PAYMENT', 'FIN_CRYPTO_TRANSFER',
    'FIN_ORG_CLAIM_PERSONAL_ACCOUNT', 'FIN_REPEATED_TRANSFER_PRESSURE', 'FIN_PRECIOUS_METAL_PURCHASE',
  ].includes(m),
  lua_lan_hai: (m) => m === 'FIN_RECOVERY_FEE' || m === 'ID_RECOVERY_SUPPORT_IMPERSONATION',
};

export interface TrangThaiChuoi { buoc: Buoc[]; soTin: number; daMatTien: boolean; luc: number }
const RONG: TrangThaiChuoi = { buoc: [], soTin: 0, daMatTien: false, luc: 0 };

export const buocCuaMa = (maLyDo: readonly string[]): Buoc[] => CAC_BUOC.filter((b) => maLyDo.some(THUOC[b]));

/** Hàm chuyển trạng thái THUẦN: thời điểm truyền vào. Bước chỉ thêm vào, không bớt, tới khi hết hạn. */
export function chuyen(cu: TrangThaiChuoi, maLyDo: readonly string[], luc: number, daMatTien = false): TrangThaiChuoi {
  const goc = luc - cu.luc > HET_HAN_MS || luc < cu.luc ? RONG : cu;
  const moi = buocCuaMa(maLyDo);
  if (!moi.length && !daMatTien) return goc;
  return {
    buoc: CAC_BUOC.filter((b) => goc.buoc.includes(b) || moi.includes(b)),
    soTin: goc.soTin + (moi.length ? 1 : 0),
    daMatTien: goc.daMatTien || daMatTien,
    luc,
  };
}

/**
 * Có đáng nói không: ít nhất HAI tin, HAI bước, và một bước là mạo danh hoặc lừa lần hai.
 * "Chuyển tiền" + "giữ kín" không thôi thì hai tin của hai người nhà khác nhau cũng ra.
 */
export function laChuoi(t: TrangThaiChuoi): boolean {
  return t.soTin >= 2 && t.buoc.length >= 2 && (t.buoc.includes('mao_danh') || t.buoc.includes('lua_lan_hai'));
}

/** Tin đòi phí để lấy lại tiền: cảnh báo riêng, không cần chuỗi. */
export const laLuaLanHai = (maLyDo: readonly string[]): boolean => maLyDo.some(THUOC.lua_lan_hai);

// ── Bộ nhớ của trang. Cố ý KHÔNG có localStorage / sessionStorage ở tệp này. ──
let hienTai: TrangThaiChuoi = RONG;
export function ghiLuot(maLyDo: readonly string[], daMatTien = false, luc = Date.now()): TrangThaiChuoi {
  hienTai = chuyen(hienTai, maLyDo, luc, daMatTien);
  return hienTai;
}
export function docChuoi(luc = Date.now()): TrangThaiChuoi {
  if (hienTai.soTin && luc - hienTai.luc > HET_HAN_MS) hienTai = RONG;
  return hienTai;
}
export function xoaChuoi(): void { hienTai = RONG; }
