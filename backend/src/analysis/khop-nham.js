'use strict';
/**
 * MỘT LƯỢT KHỚP ĐỌC NHẦM Ý (rule 3.4.0, 28/12/2026).
 *
 * Chấm từng mẫu trong bộ luật trên 12.924 tin: phần lớn báo nhầm không do thiếu từ, mà do mẫu đọc sai
 * AI LÀM GÌ. Ở đây chỉ bỏ ĐÚNG lượt khớp sai; chỗ khác trong tin, mẫu khác, tín hiệu khác vẫn soi như thường.
 * Không có cụm nào ở đây tắt được cả tin (§12).
 */
const { boDau } = require('./context-builder');
const { trichUrl, docHostname } = require('./url-analyzer');
const { laChinhThuc } = require('./link-la');

/** "tới nhà bếp", "đến nhà hàng": từ ghép, không phải nhà của người đọc. "nhà hàng xóm" thì vẫn là nhà. */
const NHA_GHEP = /\b(?:toi|den|qua|tan) nha (?:bep|hang(?! xom)|tho\b(?! toi)|thuoc|truong|ga\b|tre\b|nghi\b|kho\b|van hoa|sach\b|ve sinh|may\b|chua\b|duong lao|cong dong|tang le|thi dau)/;

/** Người nhắn kể việc CHÍNH MÌNH đã trả cho người nhà. "Tôi vừa chuyển cho họ" (nạn nhân kể) không nằm ở đây. */
const TU_TOI_DA = /\b(?:em|con|chau|minh|toi|tui|shop) (?:da|vua|moi|vua moi) $/;
const CHO_NGUOI_NHA = /^(?:chuyen|gui|nap|dong|nop|tra|thanh toan)\b[^.,;]{0,24}\bcho (?:me|bo|ba|ma|ong|bac|co|chu|di|cau|mo|noi|ngoai|anh|chi)\b/;
/** "con lên phường nộp phạt": người nhắn tự đi nộp. */
const TU_TOI_DI = /\b(?:em|con|chau|minh|toi|tui) (?:len|ra|di|qua) [^.,;]{0,40}$/;
const TU_NOP = /^(?:nop|dong) (?!cho\b|vao\b|ho\b|giup\b)/;
/** "cho con xin số tài khoản để con gửi tiền": người nhắn trả, không ai đòi người đọc. */
const TU_TOI_GUI = /\bde (?:em|con|chau|minh|toi|tui) $/;
/** Trả tận nơi, tận tay, có quầy có người. "Ra quầy nộp vào tài khoản" thì vẫn tính. */
const TAI_QUAY = /^[^.;!?]{0,40}\b(?:at (?:the |our |your )?(?:counter|till|desk|reception|checkout|pharmacy|shop|store|door)|in person|in store|(?:tai|o|ra) (?:quay|le tan|phong kham|nha hang))\b/;
/** "bác chuyển đủ tiền cọc rồi ạ": báo đã nhận đủ. */
const DA_DU = /^(?:chuyen|gui|nop|dong|thanh toan) (?:du|xong)\b[^.,;]{0,30}\broi(?: a| nha| nhe)?\s*(?:[,.;!?]|$)/;
/** Gửi một thứ không phải tiền. Chữ dễ trùng khi bỏ dấu (thư/thử, ảnh/anh, quà/qua) chỉ xét ở bản có dấu. */
const GUI_VAT = /^gửi (?:thư|tin|ảnh|hình|quà|giấy|email|lời|thông báo|clip|video|hoá đơn|hóa đơn|biên lai|báo giá)(?![a-zà-ỹ])/;
const GUI_VAT_KD = /^gui (?:tin nhan|giay|email|thong bao|clip|video|hoa don|bien lai)\b/;
/** "Soạn V gửi 888": cú pháp nhắn tin tới đầu số ngắn. */
const SOAN_TRUOC = /\bsoan [^.;]{1,24}$/;
const DAU_SO_NGAN = /^gui (?:(?:toi|den) )?(?:\d{3,5}(?!\d)|\[number\])/;

/**
 * KỂ LẠI MỘT KHOẢN ĐÃ TRẢ XONG. "Đòi chuyển tiền" cần có người ĐÒI. Trên bộ kín, một nửa số ca báo nhầm là máy thấy
 * nhắc tới trả tiền là coi như có người đòi. Chỉ bỏ khi vế câu nói việc đã xong VÀ cả tin không có lời đòi, lời nhờ,
 * lời giục, người thứ ba bảo làm, số tài khoản, link hay món lời nào. Còn một thứ trong đó thì vẫn tính.
 */
const DA_XONG_TRUOC = /\b(?:da|vua|moi|vua moi|hom qua|hom kia|hom truoc|hom no|sang nay|chieu qua|toi qua|hoi nay|hoi sang|thang truoc|tuan truoc|nam ngoai)\b[^,.;!?]{0,40}$/;
// "rồi" phải KẾT vế câu. "chuyển 95 triệu rồi mai lên nhận lại" là "sau đó", tức vẫn đang bảo chuyển.
const DA_XONG_SAU = /^[^,.;!?]{0,30}\b(?:roi|xong)(?: (?:a|nha|nhe|do|day|ne|em|con|chau|me|bo|ba|bac|ong|co|chu))*\s*(?:[,.;!?]|$)/;
const CO_NGUOI_DOI = /\b(?:bao(?! hiem| nhieu| lau| gio| cao)|keu|biet dieu|yeu cau|doi|bat(?! dau| tien)|ep|de nghi|xin(?! chao| loi| cam on)|nho(?! hon| nhat)|giuc|huong dan|ho|no|nguoi la|nguoi ta|ben kia|chuyen lai|hoan|gui lai|tra lai|nham|gap(?! nhau| lai| mat)|lap tuc|phai|de (?:duoc )?(?:nhan|rut|mo|giai|lay|giu|xac)|giup|dum|gium|can bo|cong an|toa an|vien kiem|vui long|bam|link|stk|so tai khoan|dau tu|loi nhuan|lai suat|lai cao|app|ung dung|san|nhom|telegram|zalo|trung|thuong|qua|vay|coc truoc|them \d|them tien|chua|neu|thieu|online|mang|(?:gui|giao|xuat|nhan) (?:hang|do|xe)|bien lai|tien se ve|moi)\b/;
const keXong = (truoc, sau, toanVan) => (DA_XONG_TRUOC.test(truoc) || DA_XONG_SAU.test(sau)) && !CO_NGUOI_DOI.test(toanVan);

/**
 * "Bố chuyển cho con 2 triệu đóng học phí nhé" (29/12/2026): học phí là khoản nhà nào cũng có, không phải phí đòi trước để nhận
 * một món lời. Chỉ bỏ khi người nhắn xin cho CHÍNH MÌNH trong nhà, và tin không có lời giục, người thứ ba, số tài khoản, link,
 * số mới hay chuyện cấp cứu. Lời xin chuyển tiền vẫn được tính như thường.
 */
const HOC_PHI_NHA = /\bcho (?:con|em|chau)\b[^.,;!?]{0,30}\b(?:dong|nop) (?:tien )?hoc(?: phi)?$/;
const HOC_PHI_LA = /\d{6}|https?:|www\.|\.(?:com|vn|net|top|xyz)\b|\bso (?:moi|nay|dien thoai)|doi so|mat (?:may|dien thoai)|hong may|tai khoan|\bstk\b|\bqr\b|ma quet|benh vien|cap cuu|tai nan|ngay\b(?! mai)|lien\b|khan|dung (?:noi|goi|bao)|dung goi|bi mat|nha truong|phong dao tao|hoc bong/;

function khopNham(signalId, chuoi, k, { boDauRoi = false, coChoKeo = false, toanVan = '' } = {}) {
  const cum = boDau(k[0]);
  const cuoi = k.index + k[0].length;
  const tiep = boDau(chuoi.slice(k.index, cuoi + 24));
  const truoc = boDau(chuoi.slice(Math.max(0, k.index - 60), k.index));

  if (/\b(?:toi|den|qua|tan) nha\b/.test(cum) && NHA_GHEP.test(tiep)) return true;

  if (signalId === 'FIN_TRANSFER_REQUEST') {
    if ((GUI_VAT.test(chuoi.slice(k.index, cuoi)) || GUI_VAT_KD.test(cum)) && !/\b(?:coc|chuyen|nop|dong|tra|nap|ck)\b/.test(cum)) return true;
    if (SOAN_TRUOC.test(truoc) && DAU_SO_NGAN.test(tiep)) return true;
    if (/^chuyen khoan\b/.test(cum) && /\bkhong (?:nhan|thu|can) $/.test(truoc)) return true;
    // Không dấu: "bam goi ngay" là GỌI điện, không phải GỞI tiền.
    if (boDauRoi && /^goi /.test(cum) && !/trieu|nghin|tien|vao tai khoan/.test(cum) && /\b(?:cuoc goi|lien lac|tong dai|goi lai)\b/.test(boDau(chuoi))) return true;
    if (coChoKeo) return false;
    if ((TU_TOI_GUI.test(truoc) && /^(?:gui|chuyen|tra|ck)(?: khoan| lai| tra)? (?:tien|coc|\d)/.test(tiep)) || TAI_QUAY.test(tiep) && !/tai khoan|\bstk\b/.test(tiep)) return true;
    return keXong(truoc, boDau(chuoi.slice(cuoi, cuoi + 40)), toanVan) || (TU_TOI_DA.test(truoc) && CHO_NGUOI_NHA.test(tiep))
      || (TU_TOI_DI.test(truoc) && TU_NOP.test(tiep) && !/\bho\b|tai khoan|stk/.test(tiep))
      || DA_DU.test(tiep);
  }
  if (signalId === 'MAN_URGENCY') return (/^today$/.test(cum) && /\b(?:open|close|closing|closed|here)\b[^.!?]{0,24}$/.test(truoc)) || /\b(?:khong|chua|chang|ko) (?:can )?(?:gap|voi)$/.test(cum);
  if (signalId === 'OFF_ADVANCE_FEE') return !coChoKeo && (/\bda nhan\b/.test(cum) || (HOC_PHI_NHA.test(cum) && !HOC_PHI_LA.test(toanVan) && !CO_NGUOI_DOI.test(toanVan)) || keXong(truoc, boDau(chuoi.slice(cuoi, cuoi + 40)), toanVan));
  if (signalId === 'MAN_COVER_STORY') return boDauRoi && cum === 'hoa giai' && !/\b(?:han|nghiep|bua|cung|van xui|ta ma|thay|vong|le)\b/.test(boDau(chuoi));
  return false;
}

/**
 * KHUYẾN MÃI NHẬN BẰNG CÁCH SOẠN TIN TỚI ĐẦU SỐ NGẮN.
 *
 * Mồi "trúng thưởng kèm link" cần người đọc MỞ LINK. Tin nhà mạng thì bảo soạn tin, link chỉ để đọc thêm.
 * Chỉ một mẫu bỏ qua, và phải đủ cả: có cú pháp soạn tin; mọi link là tên miền .vn hoặc nơi chính thức; không bảo
 * bấm vào link nào ngoài nơi chính thức; không kéo sang chỗ riêng; không nhắc tới chuyển tiền, mã, giấy tờ, phí.
 */
const CU_PHAP = /\bsoan\b[^.;]{1,30}\bgui (?:(?:toi|den) )?(?:\d{3,5}(?!\d)|\[number\])/;
const BAO_MO = /\b(?:truy cap|bam|click|dang nhap|quet|mo link|vao)\s+(?:\S+\s+){0,3}?((?:https?:\/\/|www\.)\S+|[a-z0-9-]+(?:[.·][a-z0-9-]+)+\S*)/g;
const DOI_THU_KHAC = /\b(?:chuyen khoan|chuyen tien|stk|so tai khoan|otp|ma xac (?:nhan|thuc)|can cuoc|cccd|cmnd|mat khau|so the|the ngan hang|dat coc|dong phi|le phi|phi (?:nhan|van chuyen|giao|ship)|nop|apk|cai dat)\b/;
const tenMien = (u) => { try { return String(docHostname(u) || '').toLowerCase(); } catch { return ''; } };

function nhanBangSoanTin(raw, folded, keuRieng) {
  if (keuRieng || !CU_PHAP.test(folded) || DOI_THU_KHAC.test(folded)) return false;
  const hosts = trichUrl(String(raw || '')).map(tenMien).filter((h) => h && !/^[\dx.]+$/.test(h));
  if (!hosts.length || !hosts.every((h) => h.endsWith('.vn') || laChinhThuc(h))) return false;
  // Bản gập dấu đổi dấu chấm trong link thành "·".
  return [...folded.matchAll(BAO_MO)].map((m) => m[1].replace(/·/g, '.')).every((u) => laChinhThuc(tenMien(u) || tenMien(`http://${u}`)));
}

module.exports = { khopNham, nhanBangSoanTin };
