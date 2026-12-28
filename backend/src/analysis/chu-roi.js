'use strict';
/**
 * CHỮ RỐI ĐỂ NÉ BỘ LỌC (rule 3.5.0, 28/12/2026) → `WEB_OBFUSCATED_TEXT`.
 *
 * "KhhuụyyẻếnnMmạãi lDEdl.xwzalo.me", "Thuo:n'g\"T;ag~A,n'h". Tin rác cờ bạc và link lạ ở Việt Nam bị viết rối
 * đến mức không cụm từ nào khớp được: 150/256 tin lừa thật mà bộ 3.4.0 bỏ sót là loại này. Nhưng chính việc viết
 * rối là dấu hiệu: ngân hàng, nhà mạng, con cháu không ai nhắn như vậy. Nên ở đây đọc HÌNH DẠNG chữ, không đọc nghĩa.
 *
 * Đòi hai thứ cùng lúc: chữ rối VÀ một địa chỉ web không chính thức. Mã OTP, mã đơn hàng, chuỗi xác thực của
 * Google ("FA+9qCX9VSu") cũng rối nhưng không kèm link lạ.
 */
const { laChinhThuc } = require('./link-la');

/** Địa chỉ web viết trần, hai bên có thể dính chữ hoặc dấu lạ. */
const TEN_MIEN = /[a-z0-9-]{2,}(?:\.[a-z0-9-]+){0,3}\.(?:com|net|org|me|cc|de|bid|link|online|club|vip|top|xyz|site|shop|win|bet|life|live|app|info|biz|tech|pro|fun|icu|one|io|co|vn)(?![a-z0-9])(?:\/[^\s<>"]*)?/gi;
/** Dấu câu chen GIỮA hai chữ cái. Không tính . / - _ ' & @ vì chữ thường cũng có. */
const DAU_CHEN = /\p{L}[~`!^*;:"$,|}{\]\[><=#?](?=\p{L})/gu;

/** Số lần chữ thường nhảy sang chữ hoa ở GIỮA một từ. "YouTube" 1, "PhNUiChA" 3. */
const nhayHoa = (tu) => (tu.match(/\p{Ll}(?=\p{Lu})/gu) || []).length;

/** @returns {{quote:string,start:number,end:number}|null} */
function chuRoi(raw) {
  const tho = String(raw || '').normalize('NFC');
  if (tho.length < 20 || tho.length > 480) return null;
  // Link đủ http:// thì phần đuôi hay là mã theo dõi, không phải chữ viết rối.
  const boLink = tho.replace(/https?:\/\/\S+/gi, (u) => ' '.repeat(u.length));
  const mien = [...boLink.matchAll(TEN_MIEN)].filter((m) => !laChinhThuc(m[0].split('/')[0].toLowerCase()));
  if (mien.length === 0) return null;

  let khong = boLink;
  for (const m of mien) khong = khong.slice(0, m.index) + ' '.repeat(m[0].length) + khong.slice(m.index + m[0].length);
  const chen = (khong.match(DAU_CHEN) || []).length;
  const tu = khong.split(/[^\p{L}\p{N}]+/u).filter((t) => t.length >= 6);
  const dinh = tu.filter((t) => t.length >= 9 && nhayHoa(t) >= 3).length;       // "NapDauNhanLiXi"
  const dai = tu.filter((t) => t.length >= 18 && /\p{L}{12}/u.test(t)).length;    // tiếng Việt không có từ dài 18 chữ
  const lap = tu.filter((t) => /(\p{L})\1\p{L}*(\p{L})\2/iu.test(t)).length;       // "NNgGGaAAyY"
  const diem = (chen >= 4 ? 2 : 0) + (dinh >= 1 ? 2 : 0) + (dai >= 1 ? 2 : 0) + (lap >= 3 ? 2 : 0);
  if (diem < 2) return null;
  const { index, 0: ten } = mien[0];
  return { quote: tho.slice(index, index + ten.length), start: index, end: index + ten.length };
}

module.exports = { chuRoi };
