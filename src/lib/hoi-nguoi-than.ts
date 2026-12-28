/**
 * HỎI NGƯỜI THÂN MỘT LẦN (27/12/2026) — bác tự bấm, tự xem trước, tự chọn người trong bảng
 * chia sẻ của điện thoại. Khoan Đã không biết bác gửi cho ai, và không gửi gì trong nền.
 *
 * ⚠️ MẶC ĐỊNH KHÔNG KÈM NỘI DUNG TIN. Che được số, link, email; tên người và chuyện riêng thì
 *    không máy nào che chắc được, nên kèm hay không là do bác chọn sau khi đọc bản xem trước.
 */
import { NHAN, MA_LY_DO, HOI_NGUOI_THAN, HO_KICH_BAN, tra, type Lang } from '../catalog';

export const TOI_DA_TRICH = 400;

/** Che link, email, và mọi dãy từ 4 chữ số (kể cả viết cách, chấm, gạch, hay chữ số toàn chiều rộng). */
export function cheThongTin(vanBan: string, lang: Lang = 'vi'): string {
  const chu = (ma: string) => tra(HOI_NGUOI_THAN, ma, lang) ?? '***';
  return vanBan
    .normalize('NFKC')
    .replace(/[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g, '')
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, chu('CHE_EMAIL'))
    .replace(/(?:https?:\/\/|www\.)\S+|(?<![\p{L}\p{N}])[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.[a-z]{2,}(?:\/\S*)?(?![\p{L}\p{N}])/giu, chu('CHE_LINK'))
    .replace(/\+?\d(?:[\s.,()_-]{0,2}\d){3,}/g, chu('CHE_SO'));
}

export function banTomTat({ nhan, maLyDo, hoKichBan = null, vanBan, kemTin, lang }: {
  nhan: string | null; maLyDo: readonly string[]; hoKichBan?: string | null; vanBan: string; kemTin: boolean; lang: Lang;
}): string {
  const chu = (ma: string) => tra(HOI_NGUOI_THAN, ma, lang) ?? '';
  const lyDo = maLyDo.map((m) => tra(MA_LY_DO, m, lang)).filter(Boolean).slice(0, 3);
  const ten = nhan ? tra(NHAN, nhan, lang) : null;
  const dong = [chu('MO_DAU')];
  if (ten) dong.push(chu('KET_QUA').replace('{nhan}', ten));
  const kieu = hoKichBan ? tra(HO_KICH_BAN, hoKichBan, lang) : null;
  if (kieu) dong.push(chu('KICH_BAN').replace('{ten}', kieu));
  if (lyDo.length) dong.push(chu('DAU_HIEU'), ...lyDo.map((x) => `- ${x}`));
  if (kemTin && vanBan.trim()) {
    const che = cheThongTin(vanBan, lang).replace(/\s+/g, ' ').trim();
    dong.push(chu('NOI_DUNG'), che.length > TOI_DA_TRICH ? `${che.slice(0, TOI_DA_TRICH)}…` : che);
  }
  dong.push(chu('CHO_24H'), chu('NHO'));
  // Lưới cuối: dù chữ tới từ đâu, dãy số dài, link và email đều bị che trước khi ra khỏi hàm này.
  return dong.map((d) => cheThongTin(d, lang)).join('\n');
}
