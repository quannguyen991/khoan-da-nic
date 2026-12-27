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

/**
 * MƯỜI KỊCH BẢN 2025–2026. Mỗi kịch bản: chủ đề nhận ra từ chữ trong tin, và mã dấu hiệu phải có
 * kèm theo. Chỉ có chủ đề thì KHÔNG tính: "mai cắt điện sửa đường dây" cũng nhắc tới điện lực.
 * Chỉ giữ TÊN kịch bản; chữ trong tin đọc xong là bỏ.
 */
export const KICH_BAN = ['thu_hoi_tien', 'con_chau_cap_cuu', 'vneid_sap_nhap', 'bhxh_vssid', 'dien_thue', 'shipper_0_dong', 'ky_nghi', 'bac_si_ai_tpcn', 'dau_tu_tinh_cam', 'co_quan_phap_luat'] as const;
export type KichBan = (typeof KICH_BAN)[number];
const NHAN_RA: Record<KichBan, { chu: RegExp; ma: RegExp }> = {
  thu_hoi_tien: { chu: /thu hoi|lay lai|tien treo|hoan lai tien|bi lua|ke lua/, ma: /^(FIN_RECOVERY_FEE|ID_RECOVERY_SUPPORT_IMPERSONATION)$/ },
  con_chau_cap_cuu: { chu: /cap cuu|benh vien|vien phi|tai nan|mo gap|hong dien thoai|dien thoai con|me oi|ba oi|bo oi|ong oi/, ma: /^(ID_FAMILY_|ID_CONTACT_)/ },
  vneid_sap_nhap: { chu: /vneid|dinh danh|can cuoc|cccd|sap nhap/, ma: /^(ID_|DEV_|WEB_|CRED_)/ },
  bhxh_vssid: { chu: /bhxh|bhyt|vssid|bao hiem (xa hoi|y te)|an toan khu/, ma: /^(ID_|DEV_|WEB_|CRED_)/ },
  dien_thue: { chu: /evn|dien luc|tien dien|cat dien|etax|co quan thue|chi cuc thue|thue co so|ho kinh doanh/, ma: /^(ID_|DEV_|WEB_|CRED_|MAN_FEAR_THREAT)/ },
  shipper_0_dong: { chu: /shipper|giao hang|buu cuc|don (hang )?(0|khong) dong|hoi vien/, ma: /^(ID_DELIVERY_|FIN_|WEB_|OFF_ADVANCE_FEE|CRED_)/ },
  ky_nghi: { chu: /ky nghi|nghi duong|timeshare/, ma: /^(OFF_|FIN_|MAN_SCARCITY|MAN_TOO_GOOD)/ },
  bac_si_ai_tpcn: { chu: /tieu duong|huyet ap|(xuong|dau) khop|ung thu|thuoc|yen sao|thuc pham chuc nang/, ma: /^MAN_(HEALTH_MIRACLE_CLAIM|TOO_GOOD_OFFER)$/ },
  dau_tu_tinh_cam: { chu: /dau tu|san vang|chung khoan|coin|dai vang|mo khoa|rut (tien|thu)|loi nhuan|lai/, ma: /^(OFF_(INVESTMENT|ROMANCE|TASK|PRIZE|ADVANCE)|MAN_LOVE_BOMBING|FIN_CRYPTO)/ },
  co_quan_phap_luat: { chu: /cong an|vien kiem sat|toa an|tam giam|tai ngoai|rua tien|dieu tra/, ma: /^(ID_AUTHORITY_|MAN_FEAR_THREAT|FIN_SAFE_ACCOUNT|FIN_CASH_COURIER)/ },
};
const boDau = (s: string) => s.normalize('NFD').replace(/\p{Mn}/gu, '').replace(/đ/gi, 'd').toLowerCase();

/** Kịch bản khớp đầu tiên theo thứ tự trên: thứ đặc thù đứng trước, "công an" chung chung đứng cuối. */
export function kichBanCua(maLyDo: readonly string[], vanBan: string, nhan: string): KichBan | null {
  // Tin chưa thấy dấu hiệu thì không gọi tên chiêu nào, dù có một mã nhẹ ("mai cắt điện sửa đường dây").
  if (nhan === 'CHUA_THAY') return null;
  const chu = boDau(vanBan);
  return KICH_BAN.find((k) => NHAN_RA[k].chu.test(chu) && maLyDo.some((m) => NHAN_RA[k].ma.test(m))) ?? null;
}

export interface TrangThaiChuoi { buoc: Buoc[]; soTin: number; daMatTien: boolean; luc: number; kichBan?: KichBan[] }
const RONG: TrangThaiChuoi = { buoc: [], soTin: 0, daMatTien: false, luc: 0 };

export const buocCuaMa = (maLyDo: readonly string[]): Buoc[] => CAC_BUOC.filter((b) => maLyDo.some(THUOC[b]));

/** Hàm chuyển trạng thái THUẦN: thời điểm truyền vào. Bước chỉ thêm vào, không bớt, tới khi hết hạn. */
export function chuyen(cu: TrangThaiChuoi, maLyDo: readonly string[], luc: number, daMatTien = false, kichBan: KichBan | null = null): TrangThaiChuoi {
  const goc = luc - cu.luc > HET_HAN_MS || luc < cu.luc ? RONG : cu;
  const moi = buocCuaMa(maLyDo);
  if (!moi.length && !daMatTien) return goc;
  return {
    buoc: CAC_BUOC.filter((b) => goc.buoc.includes(b) || moi.includes(b)),
    soTin: goc.soTin + (moi.length ? 1 : 0),
    daMatTien: goc.daMatTien || daMatTien,
    luc,
    ...(kichBan || goc.kichBan ? { kichBan: [...new Set([...(goc.kichBan ?? []), ...(kichBan ? [kichBan] : [])])] } : {}),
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
export function ghiLuot(maLyDo: readonly string[], daMatTien = false, luc = Date.now(), tin: { vanBan: string; nhan: string } | null = null): TrangThaiChuoi {
  hienTai = chuyen(hienTai, maLyDo, luc, daMatTien, tin && kichBanCua(maLyDo, tin.vanBan, tin.nhan));
  return hienTai;
}
export function docChuoi(luc = Date.now()): TrangThaiChuoi {
  if (hienTai.soTin && luc - hienTai.luc > HET_HAN_MS) hienTai = RONG;
  return hienTai;
}
export function xoaChuoi(): void { hienTai = RONG; }
