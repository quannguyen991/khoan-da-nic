/**
 * CÁCH XƯNG HÔ: "bác – cháu" (mặc định, §4.5) hoặc "bạn – Khoan Đã".
 *
 * Khoan Đã dùng cho mọi lứa tuổi, mà người hai mươi tuổi bị gọi là "bác" thì thấy app không
 * dành cho mình. Chữ gốc trong catalog vẫn viết "bác – cháu"; ở đây chỉ đổi lúc HIỂN THỊ.
 *
 * Ba điều phải giữ:
 * 1. Chỉ đổi chữ của app. KHÔNG đưa nội dung người dùng dán vào qua hàm này: tin gốc phải
 *    hiện đúng từng chữ.
 * 2. Chữ trong ngoặc kép “…” là lời người khác nói (câu kẻ gian, câu đọc cho tổng đài) nên để nguyên.
 * 3. Không so sánh logic bằng chuỗi đã đổi. Khoá tra cứu luôn là chuỗi gốc.
 */
export type KieuXungHo = 'bac' | 'ban';

const KHOA = 'khoandaXungHo';

export function docXungHo(): KieuXungHo {
  try {
    return localStorage.getItem(KHOA) === 'ban' ? 'ban' : 'bac';
  } catch {
    return 'bac';
  }
}

/** Bảng chữ ở catalog dựng một lần lúc nạp trang, nên đổi xong phải nạp lại trang. */
export function luuXungHo(kieu: KieuXungHo): void {
  try {
    localStorage.setItem(KHOA, kieu);
  } catch {
    /* máy chặn lưu trữ: giữ mặc định "bác" */
  }
}

/** Ranh giới chữ tiếng Việt: \b của JS chỉ hiểu chữ không dấu nên không dùng được ở đây. */
const T = '(?<![\\p{L}\\p{M}])';
const S = '(?![\\p{L}\\p{M}])';
const re = (s: string) => new RegExp(`${T}(?:${s})${S}`, 'gu');

/** "con" là cách gọi người con. Không đụng "con số", "con chó", "con của bạn", "con đây"… */
const SAU_CON = '(?! (?:số|trỏ|chó|vật|cái|trai|gái|dấu|đây|ơi|bảo|tôi|của|bị|cấp|đổi|ở đây|đang gọi|đang gặp|hỏng))';
/** Câu nói với người con, hoặc lời của bố mẹ, con cái: chữ "con" ở đó là xưng hô thật. */
const CO_BO_ME = /[Bb]ố\/?\s?mẹ|[Mm]ẹ ơi|giúp con|[Cc]on đây|là con(?![\p{L}])|[Kk]hông phải con|gọi lại cho con|[Cc]on ơi|vợ chồng/u;

const BANG: [RegExp, string][] = [
  [/ giúp cháu nhé/gu, ' nhé'],
  [re('con cháu'), 'người nhà'],
  [re('Con [Cc]háu'), 'Người nhà'],
  [re('CON CHÁU'), 'NGƯỜI NHÀ'],
  // "Bác Lan" trong bài học là tên một nhân vật, không phải người đang dùng app.
  [re('bác(?! (?:sĩ|sỹ|\\p{Lu}\\p{Ll}))'), 'bạn'],
  [re('Bác(?! (?:sĩ|sỹ|\\p{Lu}\\p{Ll}))'), 'Bạn'],
  [re('BÁC(?! S[ĨỸ])'), 'BẠN'],
  [re('[Cc]háu|CHÁU'), 'Khoan Đã'],
  [/ ạ(?![\p{L}])/gu, ''],
  [/, Bạn(?![\p{L}])/gu, ', bạn'],
];

/** "báo cho con", "máy của con": người trẻ chưa chắc có con, nên thành "người nhà". */
const BANG_CON: [RegExp, string][] = [
  [re(`con${SAU_CON}`), 'người nhà'],
  [re(`Con${SAU_CON}`), 'Người nhà'],
];

/** Lời kẻ gian hoặc lời nhân vật viết không có ngoặc kép: đổi là thành câu vô nghĩa. */
const GIU_NGUYEN = new Set([
  'Bác ơi con đây, điện thoại con hỏng.',
  'Bác chuyển gấp 20 triệu',
  'Cháu nhờ bà mua đồ, sẽ gửi tiền lại',
  // Nhãn quan hệ, và nhãn của chính nút chọn cách xưng hô.
  'Cháu',
  'Con nhắn mẹ về muộn',
  'Bác – cháu',
  'Chữ to, xưng bác cháu',
]);

export function doiSangBan(chuoi: string): string {
  if (GIU_NGUYEN.has(chuoi) || !/bác|cháu|con|ạ/iu.test(chuoi)) return chuoi;
  const bang = CO_BO_ME.test(chuoi) ? BANG : [...BANG, ...BANG_CON];
  return chuoi
    .split(/(“[^”]*”)/u)
    .map((doan) => (doan.startsWith('“') ? doan : bang.reduce((s, [mau, thay]) => s.replace(mau, thay), doan)))
    .join('');
}

const DANG_CHON = docXungHo();

/** Đổi một câu CỦA APP theo cách xưng hô đang chọn. */
export const xungHo = (chuoi: string): string => (DANG_CHON === 'ban' ? doiSangBan(chuoi) : chuoi);
