'use strict';
/**
 * Phụ lục C — CHỐNG BÁO ĐỘNG GIẢ.
 *
 * HÀM THUẦN: không mạng, không AI, không đồng hồ.
 *
 * C.1 — hàng rào là CẤU TRÚC, không phải danh sách từ khoá. Câu
 * "The FTC warns that scammers may ask you to buy gift cards" chứa ĐỦ MỌI từ khoá
 * của một vụ lừa thẻ quà tặng. Không danh sách từ khoá nào phân biệt được nó với
 * một vụ lừa thật — chỉ có cấu trúc câu.
 *
 * C.3 — bốn bẫy đã cắn, đừng cắn lại:
 *  1. Sức ép và danh tính hầu như luôn nằm ở câu TƯỜNG THUẬT. Bắt từng câu tự
 *     chứng minh mình là mệnh lệnh là hiểu sai cách một kịch bản lừa đảo được viết.
 *  2. Rất nhiều lời đòi tiền được viết dạng tường thuật, không có mệnh lệnh nào.
 *  3. Mệnh lệnh phủ định ở mệnh đề PHỤ không được quyết định cả câu.
 *  4. Động từ quá khứ ngôi thứ nhất ở GIỮA câu thường là mệnh đề phụ.
 */

const VN = require('./vn-canon');
const { banDocThem } = require('./ba-luong');

const SPEECH_ACTS = Object.freeze([
  'request_command',    // yêu cầu hiện tại gửi tới người dùng
  'notification',       // "Quý khách đã chuyển 5.000.000đ"
  'warning_education',  // bài cảnh báo chống lừa đảo
  'quoted_report',      // "kẻ lừa đảo bảo tôi rằng…"
  'past_event',         // "hôm qua tôi đã chuyển rồi"
  'self_directed',      // người dùng tự quyết định làm
  'unknown',
]);

/**
 * Đoạn ĐÃ ĐƯỢC NHẬN RA là ngữ cảnh an toàn thì tự loại mình khỏi action-risk.
 * ⚠️ "unknown" KHÔNG nằm trong danh sách này — không nhận ra được thì KHÔNG có
 * quyền im lặng bỏ qua. Đó là biến thể của lỗi §4.3.
 */
const NON_ACTIONABLE_ACTS = new Set([
  'warning_education', 'notification', 'past_event', 'self_directed', 'quoted_report',
]);

// ─────────────────────── Chuẩn hoá (§6.13) ───────────────────────

const CONTRACTIONS = [
  [/\bdon't\b/g, 'do not'], [/\bcan't\b/g, 'cannot'], [/\bwon't\b/g, 'will not'],
  [/\bdoesn't\b/g, 'does not'], [/\bdidn't\b/g, 'did not'], [/\bisn't\b/g, 'is not'],
  [/\baren't\b/g, 'are not'], [/\bwasn't\b/g, 'was not'], [/\bweren't\b/g, 'were not'],
  [/\bhaven't\b/g, 'have not'], [/\bhasn't\b/g, 'has not'], [/\bhadn't\b/g, 'had not'],
  [/\bshouldn't\b/g, 'should not'], [/\bwouldn't\b/g, 'would not'],
  [/\bcouldn't\b/g, 'could not'], [/\bi'm\b/g, 'i am'], [/\bit's\b/g, 'it is'],
  [/\byou're\b/g, 'you are'], [/\bthey're\b/g, 'they are'], [/\bi've\b/g, 'i have'],
  [/\bi'll\b/g, 'i will'], [/\byou'll\b/g, 'you will'], [/\bthat's\b/g, 'that is'],
];

/**
 * Gỡ CHE CHỮ BẰNG DẤU PHÂN CÁCH: `c-h-u-y-ể-n t-i-ề-n` → `chuyển tiền`.
 *
 * ⚠️ ĐÂY LÀ BIẾN THỂ PHỤ, KHÔNG PHẢI BẢN CHUẨN HOÁ GỐC.
 *
 * Bản đầu tôi đặt hàm này thẳng vào `chuanHoa()`. Đo được: recall KHÔNG đổi
 * (65,3% cả hai bên) nhưng FP tăng 10,1% → 10,8%. Vì đổi bản chuẩn hoá gốc là
 * đổi luôn phân loại speech act và cách khớp scope của MỌI mẫu, kể cả mẫu không
 * hề bị che chữ.
 *
 * Nên nó nằm cùng chỗ với biến thể nhiễu OCR: CHỈ THÊM khả năng bắt, không bao
 * giờ đụng vào bản gốc. Đúng tinh thần §4.2 — chỉ làm tăng cảnh giác.
 */
const RE_CAP_CHE = /\p{L}[-._·•]\p{L}/gu;
const NGUONG_MAT_DO_CHE = 5;

function goCheChu(t) {
  // ⚠️ PHẢI dùng \p{L}, KHÔNG dùng \w hay [^\W]. `\w` của JavaScript chỉ là
  // [A-Za-z0-9_], nên `ể` bị coi là KHÔNG phải chữ và biểu thức đứt giữa chừng:
  // "c-h-u-y-ể-n" chỉ gỡ được thành "chuy-ể-n". Cùng gốc rễ với lỗi `\b` không
  // nhận chữ có dấu đã ghi ở locale-packs/vi-VN.js.
  RE_CAP_CHE.lastIndex = 0;
  const matDo = (t.match(RE_CAP_CHE) || []).length;

  // Che chữ là thủ đoạn áp cho CẢ TIN NHẮN, không phải cho một từ. Mật độ cao ⇒
  // gỡ triệt để, bắt được cả từ ngắn như "v-à-o", "a-n".
  if (matDo >= NGUONG_MAT_DO_CHE) {
    return t.replace(/(\p{L})[-._·•](?=\p{L})/gu, '$1');
  }
  // Mật độ thấp ⇒ chỉ gỡ chuỗi dài, để yên "Việt-Anh", "e-mail", "2026-08-15".
  return t.replace(/(?:\p{L}[-._·•]){3,}\p{L}/gu, (m) => m.replace(/[-._·•]/g, ''));
}

/**
 * ══════ GỠ CHE CẤP KÝ TỰ, GIỮ NGUYÊN DẤU TIẾNG VIỆT — THÊM 24/9/2026 ══════
 *
 * Đo trên tầng luật cùng ngày — năm mẹo viết rẻ nhất đều ra "Chưa thấy dấu hiệu":
 *   "đọc cho em m.ã O T P vừa gửi, rồi c.h.u.y.ể.n k.h.o.ả.n…"   (chen chấm, cách chữ)
 *   "đọc cho em mã 0TP vừa gửi rồi chuyển khoản…"                 (số 0 thay chữ O)
 *   "mã O​T​P … tài khoản an​ toàn"                                (ký tự vô hình)
 *   "mã ОТР … tài khoản аn toàn"                                  (chữ Kirin trông như Latin)
 *
 * Nhánh OCR (`bienTheOcr`) đã có 0→o, nhưng nó chạy trên bản BỎ DẤU, và
 * `directPrecheck` chặn mọi lượt khớp bỏ dấu đè lên chữ có dấu (để "gặp" không
 * thành "gấp"). Nên câu nào còn một chữ có dấu trong vùng khớp là nhánh đó vô dụng.
 * Hàm này gỡ che mà GIỮ dấu, để khớp bằng mẫu CÓ DẤU.
 *
 * ⚠️ CHỈ LÀ BIẾN THỂ, KHÔNG THAY BẢN GỐC (§4.2 — chỉ thêm khả năng khớp). Bản
 * chuẩn hoá gốc vẫn khớp trước; xem khối cảnh báo của `goCheChu` về lý do.
 */
const KY_TU_AN = /[­͏؜ᅟᅠ឴឵᠎​-‏‪-‮⁠-⁤⁪-⁯﻿]/g;
const DONG_HINH = {
  // Kirin
  'а': 'a', 'в': 'b', 'е': 'e', 'ё': 'e', 'к': 'k', 'м': 'm', 'н': 'h', 'о': 'o', 'р': 'p',
  'с': 'c', 'т': 't', 'у': 'y', 'х': 'x', 'і': 'i', 'ј': 'j', 'ѕ': 's', 'ԁ': 'd', 'ԛ': 'q', 'ԝ': 'w',
  // Hy Lạp
  'α': 'a', 'β': 'b', 'ε': 'e', 'ι': 'i', 'κ': 'k', 'ν': 'v', 'ο': 'o', 'ρ': 'p', 'τ': 't', 'υ': 'u', 'χ': 'x',
};
const RE_DONG_HINH = new RegExp(`[${Object.keys(DONG_HINH).join('')}]`, 'g');

function goCheKyTu(s) {
  let t = String(s).normalize('NFKC').replace(KY_TU_AN, '').toLowerCase();
  t = t.replace(RE_DONG_HINH, (c) => DONG_HINH[c]);
  // "0tp" / "o t p" / "0 t p" → "otp"
  t = t.replace(/(^|[^\p{L}\p{N}])[0o][\s.·•_-]*t[\s.·•_-]*p(?![\p{L}\p{N}])/gu, '$1otp');
  // Chen dấu giữa hai chữ cái: "m.ã", "x.á.c", "c-h-u-y-ể-n" → bỏ dấu chen.
  t = t.replace(/(\p{L})[.·•_-](?=\p{L})/gu, '$1');
  // Cách từng chữ một: "c h u y ể n" — từ 3 chữ đơn liền nhau trở lên thì ghép.
  t = t.replace(/(?<![\p{L}\p{N}])\p{L}(?:\s\p{L}(?![\p{L}\p{N}])){2,}/gu, (m) => m.replace(/\s/g, ''));
  return t.normalize('NFC').replace(/[ \t]+/g, ' ').trim();
}

/**
 * ══════ BẢN ĐỌC LIỀN — THÊM 23/12/2026 (rule 1.8.0) ══════
 *
 * `goCheKyTu` chạy TRÊN TỪNG CÂU đã cắt, nên không cứu được cái gì làm câu bị cắt
 * SAI ngay từ đầu. Đo trên 480 tin CAO đang bắt đúng:
 *   xuống dòng giữa câu (chữ đọc từ ảnh chụp màn hình)   480 → 236, 147 tin im hẳn
 *   một dấu chấm giữa từ ("chuy.ển")                     480 → 252, 155 tin im hẳn
 * Không bộ eval nào có mẫu xuống dòng giữa câu nên không phép đo nào thấy.
 *
 * Hàm này dựng lại TOÀN VĂN như khi được viết liền, rồi `directPrecheck` khớp thêm
 * một lượt nữa trên đó. `null` ⇒ không có gì để dựng lại (đa số tin nhắn).
 *
 * ⚠️ CHỈ LÀ LƯỢT KHỚP THÊM, KHÔNG THAY BẢN GỐC (§4.2). Nối dòng có thể kéo một lệnh
 * vào khung cảnh báo ở dòng trên; vì bản gốc vẫn khớp nguyên vẹn nên không tín hiệu
 * nào mất đi. Hàng rào: test/ban-doc-lien.test.js.
 */
const RE_TOKEN_DUONG_DAN = /:\/\/|www\.|@|\.(?:com|net|org|info|online|top|xyz|site|vn|shop|store|club|icu|live|cc|app|link|space|website|apk|exe|zip|rar|pdf|invalid|test|example)(?![a-z0-9])/i;
const SO_THAY_CHU = { 0: 'o', 1: 'i', 3: 'e', 4: 'a' };

/**
 * "NapTien" · "NhanThuong" → tách. CHỈ khi MỌI mảnh có dạng âm tiết tiếng Việt:
 * tách bừa theo chữ hoa làm "I just PayNow you" thành lệnh "pay now" (đo: 1 tin lành
 * lên NGHI_NGO). "PayNow", "WhatsApp", "ZaloPay" đều không qua được điều kiện này.
 */
const RE_AM_TIET = /^(?:ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[bcdghklmnrstvx])?[aeiouy]{1,3}(?:ng|nh|ch|[cmnpt])?$/;
function tachAmTietDinh(tu) {
  const manh = tu.split(/(?<=\p{Ll})(?=\p{Lu}\p{Ll})/u);
  if (manh.length < 2 || !manh.every((m) => RE_AM_TIET.test(boDau(m).toLowerCase()))) return tu;
  return manh.join(' ');
}

/**
 * NGẮT DÒNG MỀM (28/12/2026) — ảnh chụp khung chat cắt dòng theo bề ngang, không theo câu.
 *
 * `catCau` coi mọi dấu xuống dòng là hết câu, nên "tuyệt đối đừng / đọc mã OTP cho ai" vỡ đôi:
 * nửa sau mất chữ "đừng" và lời con dặn mẹ thành Nguy hiểm cao. `docLien` không cứu được vì nó
 * chỉ THÊM dấu hiệu. Ở đây đổi đúng một ký tự xuống dòng thành dấu cách: vị trí ký tự giữ nguyên.
 *
 * Chỉ khi dòng trên dừng giữa chừng (chữ, số, dấu phẩy) VÀ dòng dưới mở bằng chữ thường, và tin
 * có từ hai chỗ như vậy. Một chỗ lẻ thường là người gửi cố ý xuống dòng.
 */
const RE_NGAT_MEM = /(?<=[\p{L}\p{N},%][ \t]*)\n(?=[ \t]*\p{Ll})/gu;
function goNgatMem(goc) {
  const so = (goc.match(RE_NGAT_MEM) || []).length;
  return so >= 2 ? goc.replace(RE_NGAT_MEM, ' ') : goc;
}

/**
 * TIN XÉ THÀNH NHIỀU BONG BÓNG (rule 3.0.0, 28/12/2026).
 *
 * Chép vài tin Zalo liền nhau thì giữa các mảnh có giờ, "Đã xem", tên người gửi:
 *   "bác đọc ⏎ 09:13 ⏎ Cán Bộ Tuấn ⏎ mã OTP ⏎ 09:13 ⏎ cho tôi"   → từng ra "Chưa thấy dấu hiệu".
 * Bỏ các dòng đó rồi nối các mảnh thành một câu. Trả `null` khi tin không mang dấu vết nào của việc
 * chép từ khung chat, tức gần như mọi tin. Là lượt đọc THÊM, bản gốc vẫn được khớp trước (§4.2).
 */
const GIO = '\\d{1,2}\\s?[:h]\\s?\\d{2}(?:\\s?(?:am|pm|sa|ch))?';
const NGAY = '(?:hôm nay|hôm qua|thứ (?:hai|ba|tư|năm|sáu|bảy)|chủ nhật|t[2-7]|cn|\\d{1,2}[/.-]\\d{1,2}(?:[/.-]\\d{2,4})?)';
const DONG_RAC = new RegExp(`^(?:${GIO}|${NGAY}|(?:${NGAY},?\\s+${GIO})|(?:${GIO},?\\s+${NGAY})|(?:đã|đang) (?:xem|nhận|gửi)|vừa xong|\\d+ (?:phút|giờ) trước)[.\\s]*$`, 'iu');
const DAU_DONG_CHEP = /^\[[^\]\n]{4,30}\]\s*[^:\n]{1,40}:\s*/u;
const RE_TEN_NGUOI = /^(?:\p{Lu}[\p{L}\d.]*)(?:\s+[\p{Lu}\d][\p{L}\d.]*){0,4}$/u;

function noiBongBong(goc) {
  const dong = String(goc).split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  if (dong.length < 3) return null;
  const dem = new Map();
  for (const d of dong) dem.set(d, (dem.get(d) || 0) + 1);
  const laTen = (d) => d.length <= 30 && dem.get(d) >= 2 && RE_TEN_NGUOI.test(d);
  let boDi = 0;
  const con = [];
  for (const d of dong) {
    if (DONG_RAC.test(d) || laTen(d)) { boDi += 1; continue; }
    const g = d.replace(DAU_DONG_CHEP, '');
    if (g !== d) boDi += 1;
    if (g) con.push(g);
  }
  return boDi && con.length >= 2 ? con.join(' ') : null;
}

function docLien(goc) {
  const dau = String(goc);
  let t = dau.replace(/\r\n?/g, '\n');
  // Dòng ngắt mềm: dòng trên chưa hết câu, dòng dưới tiếp bằng chữ THƯỜNG hoặc con số
  // (không phải "1." "2)" của danh sách). Dòng trống hoặc viết hoa ⇒ câu mới, để yên.
  t = t.replace(/([\p{L}\p{N},%])[ \t]*\n[ \t]*(?=\p{Ll}|\d(?!\d?[.)]))/gu, '$1 ');
  // Emoji chen giữa hoặc dính vào chữ.
  t = t.replace(/(?<=\p{L}\s?)[\p{Extended_Pictographic}\uFE0F\u200D]+|[\p{Extended_Pictographic}\uFE0F\u200D]+(?=\s?\p{L})/gu, ' ');
  // Trong từng từ; chừa đường dẫn, email, tên tệp.
  t = t.replace(/[^\s]+/gu, (tu) => {
    if (RE_TOKEN_DUONG_DAN.test(tu)) return tu;
    return tu
      .replace(/(\p{Ll})[.·•_*|-](?=\p{Ll})/gu, '$1')
      .replace(/(?<=\p{L})[0134](?=\p{Ll})/gu, (c) => SO_THAY_CHU[c])
      .replace(/^\p{L}+/u, tachAmTietDinh);
  });
  const gon = (x) => x.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').trim();
  return gon(t) === gon(dau) ? null : t;
}

/** Case-fold để khớp, GIỮ ranh giới câu và dấu câu tới khi phủ định/scope giải xong. */
/**
 * DẤU NGĂN HÀNG NGHÌN GIỮA HAI CHỮ SỐ — bỏ đi.
 *
 * ⚠️ ĐÂY LÀ LỖ LỚN NHẤT ĐÃ TÌM RA Ở CUE BANK, và nó nằm ở chỗ không ai nhìn.
 *
 * Gần như MỌI mẫu trong locale pack dùng `[^.]{0,N}` làm cách nói "trong cùng
 * một câu". Nhưng tiền Việt viết `1.200.000đ` — dấu chấm nằm GIỮA cụm, nên
 * `[^.]` chặn ngang. Đo được:
 *   "Bác chuyển 1.200.000đ vào tài khoản này ngay" → FIN_TRANSFER_REQUEST TRƯỢT
 *   "Bác chuyển 1200000đ  vào tài khoản này ngay"  → bắt được
 * Cùng một câu, khác mỗi cách viết số. Mà cách viết CÓ dấu chấm mới là cách
 * tin nhắn thật viết.
 *
 * `catCau()` đã xử lý đúng ở tầng cắt câu (`laRanhGioi` bỏ qua dấu chấm giữa
 * hai chữ số) — nhưng tầng KHỚP MẪU thì chưa. Vá ở đây một lần cho tất cả mẫu,
 * thay vì sửa từng dòng cue và chắc chắn quên vài dòng.
 *
 * An toàn theo §4.2: bỏ ký tự ngăn chỉ làm khoảng `[^.]{0,N}` với tới XA HƠN,
 * tức chỉ THÊM khớp. Không mẫu nào trong locale pack chứa dấu chấm giữa số.
 */
/*
 * ⚠️ KHÔNG CÓ `` Ở CUỐI — ĐO ĐƯỢC 19/8/2026, VÀ ĐÂY LÀ MỘT LỖ CHỈ HỞ VỚI
 * TIẾNG VIỆT KHÔNG DẤU.
 *
 * Bản trước kết thúc bằng `\d{3}`. Ranh giới từ phân biệt chữ cái ASCII với
 * chữ khác, nên nó cư xử KHÁC NHAU giữa hai cách viết cùng một số tiền:
 *
 *   "1.200.000đ"  ->  1200000đ   (đ không phải chữ ASCII, có ranh giới)
 *   "1.200.000d"  ->  1200.000d  (d là chữ ASCII, KHÔNG có ranh giới)
 *
 * Dấu chấm còn sót chặn ngang `[^.]{0,N}` của gần như mọi mẫu trong locale
 * pack — tức toàn bộ cue bank mù với tin nhắn viết KHÔNG DẤU có kèm số tiền.
 * Mà không dấu chính là cách tin nhắn lừa đảo hay được viết nhất.
 *
 * Đo trên ca `viec-nhe-luong-cao` ("Chi nap 1.200.000d lam nhiem vu cuoi la rut
 * duoc ca von lan thuong"): cả hai mẫu OFF_TASK_PREPAY đều trượt, tầng luật câm
 * hoàn toàn — trong khi mẫu viết ra chính là để bắt câu đó.
 *
 * `evidence-validator.js` đã dùng đúng dạng không có ranh giới từ từ trước. Hai
 * tầng chuẩn hoá khác nhau tự nó là một lỗi: cùng một câu, tầng này thấy, tầng
 * kia không.
 */
/*
 * ⚠️ `(?!\d)` Ở CUỐI CHẶN NGÀY THÁNG. Không có nó thì "19.8.2026" thành
 * "19.82026" — dấu chấm giữa ngày và năm bị nuốt vì "202" trông như nhóm ba
 * chữ số. Tiền Việt luôn có nhóm ba chữ số ĐẦY ĐỦ rồi hết số, nên yêu cầu đó
 * loại được ngày tháng mà không bỏ sót số tiền nào.
 */
const NGAN_HANG_NGHIN = /(\d)[.,](?=\d{3}(?!\d))/g;

/**
 * Đuôi tên miền hay gặp trong tin nhắn lừa đảo Việt Nam. Dấu chấm trước chúng
 * được đổi thành dấu chấm giữa (·) để không chặn `[^.]` của cue bank.
 */
const DUOI_TEN_MIEN = /\.(com|net|org|info|online|top|xyz|site|vn|shop|store|club|icu|live|cc|app|link|space|website)\b/g;

function chuanHoa(s) {
  let t = s.toLowerCase().replace(NGAN_HANG_NGHIN, '$1');
  /*
   * ⚠️ DẤU CHẤM TRONG TÊN MIỀN CHẶN `[^.]` Y HỆT DẤU CHẤM TRONG SỐ TIỀN.
   *
   * Đo trên bộ 100 (19/8/2026): "Vao link nuoc-sach.online tai ung dung" —
   * mẫu `(vào|bấm|truy cập) link[^.]{0,40}(tải|cài)` trượt, vì dấu chấm của
   * `.online` nằm đúng giữa hai vế. Cùng một lỗ với `1.200.000d`, chỉ khác
   * loại dấu chấm; và nó bịt luôn cả họ kịch bản "vào link này tải app".
   *
   * ⚠️ CHỈ ĐỔI KHI THẤY ĐUÔI TÊN MIỀN THẬT. Đổi mọi dấu chấm giữa hai chữ cái
   * là nối liền hai câu ("...xong. Tôi..."), và `[^.]{0,N}` sẽ lan qua câu
   * khác — đúng thứ nó sinh ra để ngăn. Danh sách đuôi giữ hẹp, thêm được khi
   * gặp đuôi mới trong tin nhắn thật.
   */
  t = t.replace(DUOI_TEN_MIEN, '\u00b7$1');
  for (const [re, thay] of CONTRACTIONS) t = t.replace(re, thay);
  return t.replace(/[ \t]+/g, ' ').trim();
}

/** Bỏ dấu tiếng Việt — để so với danh sách C.5 (viết dạng không dấu). */
/**
 * ═════ HAI LỐI ĐẶT DẤU THANH, CÙNG MỘT TỪ ═════
 *
 * Tiếng Việt có hai quy ước đặt dấu trên vần "oa / oe / uy", và cả hai đều đúng
 * chính tả:
 *
 *   kiểu cũ (dấu ở nguyên âm đầu):   tòa án · phong tỏa · hóa đơn · thủy điện
 *   kiểu mới (dấu ở nguyên âm sau): toà án · phong toả · hoá đơn · thuỷ điện
 *
 * Mẫu trong pack viết một kiểu, tin nhắn thật viết kiểu kia — và trước 19/9/2026
 * thứ duy nhất nối hai bên lại là nhánh BỎ DẤU. Đo được 4 mẫu thật sống nhờ vào
 * đó: "Tòa án nhân dân tối cao…" khớp mẫu "toà án" chỉ vì cả hai cùng rụng
 * xuống "toa an".
 *
 * Để nhánh bỏ dấu được quay về đúng việc của nó (đọc chữ KHÔNG DẤU), việc nối
 * hai quy ước phải có đường riêng: đưa cả hai về kiểu cũ.
 *
 * ⚠️ GIỮ NGUYÊN SỐ KÝ TỰ. Mỗi luật đổi đúng hai ký tự lấy hai ký tự, nên chỉ số
 * trong chuỗi đã chuẩn hoá vẫn trỏ đúng chỗ cũ — bằng chứng trích ra không lệch.
 *
 * ⚠️ CHỪ "QU" ĐỨNG NGOÀI. "quỳ" · "quýt" · "quỵ" viết như nhau ở cả hai kiểu;
 * đổi nữa thành "qùy", một thứ không ai viết.
 */
const O_CO_DAU = { 'à': 'ò', 'á': 'ó', 'ả': 'ỏ', 'ã': 'õ', 'ạ': 'ọ' };
const E_CO_DAU = { 'è': 'ò', 'é': 'ó', 'ẻ': 'ỏ', 'ẽ': 'õ', 'ẹ': 'ọ' };
const U_CO_DAU = { 'ỳ': 'ù', 'ý': 'ú', 'ỷ': 'ủ', 'ỹ': 'ũ', 'ỵ': 'ụ' };

/**
 * Bỏ RIÊNG năm dấu thanh (huyền sắc hỏi ngã nặng), GIỮ dấu tạo chữ
 * (ă â ê ô ơ ư đ). Khác `boDau` ở đúng điểm đó, và điểm đó là tất cả:
 * "gặp" và "gấp" cùng rụng thành "gap" khi bỏ hết, nhưng thành "găp" và "gâp"
 * khi chỉ bỏ thanh — vẫn phân biệt được.
 *
 * ⚠️ Giữ nguyên số ký tự (NFC vào, NFC ra).
 */
const NAM_THANH = /[\u0300\u0301\u0303\u0309\u0323]/g;

function boThanh(s) {
  return String(s).normalize('NFD').replace(NAM_THANH, '').normalize('NFC');
}

/** Có cặp chữ nào cần dời dấu không. Hầu hết câu không có, và hàm dưới được gọi hàng nghìn lượt mỗi tin (29/12/2026). */
const CAN_DOI_THANH = /[oO][àáảãạèéẻẽẹ]|[uU][ỳýỷỹỵ]/;

function chuanDauThanh(s) {
  if (!CAN_DOI_THANH.test(s)) return String(s);
  return String(s)
    .replace(/o([àáảãạ])/g, (_, v) => O_CO_DAU[v] + 'a')
    .replace(/O([àáảãạ])/g, (_, v) => O_CO_DAU[v].toUpperCase() + 'a')
    .replace(/o([èéẻẽẹ])/g, (_, v) => E_CO_DAU[v] + 'e')
    .replace(/O([èéẻẽẹ])/g, (_, v) => E_CO_DAU[v].toUpperCase() + 'e')
    .replace(/(^|[^qQ])u([ỳýỷỹỵ])/g, (_, t, v) => t + U_CO_DAU[v] + 'y')
    .replace(/(^|[^qQ])U([ỳýỷỹỵ])/g, (_, t, v) => t + U_CO_DAU[v].toUpperCase() + 'y');
}

const CHI_ASCII = /^[\x00-\x7f]*$/;

function boDau(s) {
  if (CHI_ASCII.test(s)) return s;   // chữ thuần ASCII không có dấu nào để bỏ
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D');
}

// ── Nhiễu OCR: KHÔNG có một ánh xạ đúng duy nhất ────────────────────
// "1nsta11" cần 1→l ở cuối nhưng 1→i ở đầu; "s1x-d1g1t" cần 1→i cả ba chỗ.
// Nên sinh TỔ HỢP các khả năng rồi chấp nhận bản nào khớp, thay vì chọn sẵn một bảng.
// "1nsta11" cần 1→i ở vị trí đầu VÀ 1→l ở hai vị trí cuối cùng một lúc — không
// bảng đồng nhất nào ra được "install". Nên sinh TỔ HỢP theo vị trí.
const OCR_LUA_CHON = { 0: ['o'], 1: ['l', 'i'], 5: ['s'] };
const OCR_TRAN = 128;

function bienTheOcr(s, ...themVao) {
  const viTri = [];
  for (let i = 0; i < s.length; i += 1) {
    if (OCR_LUA_CHON[s[i]]) viTri.push(i);
  }
  const rn = s.includes('rn') ? [s.replace(/rn/g, 'm')] : [];
  const phu = themVao.filter((x) => x && x !== s);
  if (viTri.length === 0) return [...new Set([s, ...rn, ...phu])];

  let bien = [s];
  for (const i of viTri) {
    if (bien.length * OCR_LUA_CHON[s[i]].length > OCR_TRAN) break;
    const tiep = [];
    for (const b of bien) {
      for (const ky of OCR_LUA_CHON[s[i]]) tiep.push(b.slice(0, i) + ky + b.slice(i + 1));
    }
    bien = tiep;
  }
  return [...new Set([...bien, ...rn, ...phu])];
}

// ─────────────────────── Nhận diện ngôn ngữ ───────────────────────
// ⚠️ Ngưỡng `mixed` là 1/1 — chỉ cần MỘT từ của ngôn ngữ kia là bật.
// Chạy thừa một pack rẻ hơn nhiều so với bỏ sót: "Bác ơi, please install AnyDesk"
// từng bị xếp tiếng Việt thuần nên pack tiếng Anh không chạy và CO-02 IM LẶNG.

const DAU_VIET = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;
const TU_VIET = /\b(bac|oi|nhe|khong|chuyen|tien|giup|cua|minh|toi|cai|nguoi|ngay|ma|quy khach|chau|anh|chi|ong|ba)\b/;
const TU_ANH = /\b(please|install|the|you|your|and|is|are|was|were|for|with|from|this|that|my|me|we|they|can|will|would|should|does|did|have|has|not|so|help|send|transfer|account|code|money|call|bank|share|hold|check|now|today|never|if|someone|officer|scammer|refund|fee|gift|card|screen|wallet|crypto|collect|cash|arrested|confidential)\b/;

/**
 * TIẾNG VIỆT KHÔNG DẤU BỊ NHẬN LÀ TIẾNG ANH — vá 23/12/2026.
 * "Ho tro vay 50tr giai ngan trong 30p, ko can the chap…" không có từ nào của `TU_VIET`, lại có "can"
 * và "the" của tiếng Anh ⇒ chỉ nạp en-US, cả bộ luật tiếng Việt không chạy và tin ra "Chưa thấy".
 * Danh sách này chỉ gồm âm tiết KHÔNG phải từ tiếng Anh. Nó chỉ THÊM gói luật, không bớt gói nào.
 */
const TU_VIET_KHONG_DAU = /\b(duoc|trong|nhan|vay|voi|nay|truoc|khoan|khach|thong bao|lien he|dang ky|tai khoan|ngan hang|trieu|thang|luong|viec|phai|hoac|neu|nhung|cac|gui|mien phi|ho tro|giai ngan|can ho|cho thue|tin nhan|qua tang|trung thuong|uu dai|khuyen mai|the chap|kiem|thue bao|nha|ko|dc|hang ngay|tuyen|xe|dat|giao hang|don hang|buu)\b/;

function detectLanguage(raw) {
  if (!raw || !raw.trim()) return 'unknown';
  const n = chuanHoa(raw);
  const laViet = DAU_VIET.test(n) || TU_VIET.test(boDau(n)) || TU_VIET_KHONG_DAU.test(boDau(n));
  const laAnh = TU_ANH.test(n);
  if (laViet && laAnh) return 'mixed';
  if (laViet) return 'vi';
  if (laAnh) return 'en';
  return 'unknown';
}

function packDangDung(language) {
  if (language === 'vi') return ['vi-VN'];
  if (language === 'en') return ['en-US'];
  return ['en-US', 'vi-VN'];   // mixed và unknown: nạp cả hai, thà thừa còn hơn sót
}

// ─────────────────────── Cắt câu ───────────────────────
// ⚠️ KHÔNG bỏ dấu câu khi chuẩn hoá. Dấu chấm câu chính là thứ chia câu, mà chia
// sai thì phủ định trượt sang câu bên cạnh: "Never share your OTP. Send $500 now."
// gộp làm một là mất luôn cảnh báo HOẶC mất luôn yêu cầu.

/** Dấu chấm giữa hai chữ số KHÔNG phải ranh giới câu ("5.000.000đ", "20.8"). */
function laRanhGioi(s, i) {
  const c = s[i];
  if (c === '\n') return true;
  if (!'.!?;'.includes(c)) return false;
  if (c === '.' && /\d/.test(s[i - 1] || '') && /\d/.test(s[i + 1] || '')) return false;
  /*
   * ⚠️ CHẤM CHEN GIỮA CÁC CHỮ ĐƠN — 24/9/2026. "c.h.u.y.ể.n k.h.o.ả.n" là mẹo né
   * lọc; trước đây mỗi dấu chấm ở đó cắt thành một "câu", tin vỡ 16 mảnh và không
   * mẫu nào khớp được. Chỉ bỏ qua khi chữ TRƯỚC dấu chấm là một chữ ĐƠN LẺ (trước
   * nó không phải chữ) và ngay SAU là chữ cái: "xong.Tôi" (thiếu dấu cách) vẫn là
   * hai câu như cũ, "TP.HCM" cũng không đổi.
   */
  if (c === '.' && /\p{L}/u.test(s[i + 1] || '') && /\p{L}/u.test(s[i - 1] || '')
    && !/[\p{L}\p{N}]/u.test(s[i - 2] || '')) return false;
  /*
   * ⚠️ CHỮ VIẾT TẮT TÊN NGƯỜI: "yêu cầu bà L. đọc mã OTP" — 24/9/2026. Báo chí và
   * công an viết tắt tên nạn nhân như vậy. Trước đây dấu chấm sau "L" cắt câu, nửa
   * sau "đọc mã OTP…" mất khung "kẻ gian…" đứng đầu câu, nên bài tường thuật thành
   * lệnh và tin cảnh báo ra NGHI_NGO. Chữ HOA đơn lẻ + chấm + cách + chữ THƯỜNG ⇒
   * câu còn tiếp. "…của ông A. Sau đó…" (chữ hoa sau) vẫn là hai câu.
   */
  if (c === '.' && /\p{Lu}/u.test(s[i - 1] || '') && !/[\p{L}\p{N}]/u.test(s[i - 2] || '')
    && s[i + 1] === ' ' && /\p{Ll}/u.test(s[i + 2] || '')) return false;
  // Dấu chấm nằm GIỮA một link không phải hết câu, dù đuôi lạ ("http://evn-lienket.example de khong bi cat dien").
  if (c === '.' && /\S/.test(s[i + 1] || '') && /(?:https?:\/\/|www\.)\S*$/i.test(s.slice(Math.max(0, i - 80), i))) return false;
  // "TP.HCM", "TP. Hồ Chí Minh", "Q.5": chữ viết tắt trước địa danh, câu còn tiếp (28/12/2026).
  if (c === '.' && /(?<![\p{L}\p{N}])(?:tp|ths|ts|bs|gs|tx|tt)$/iu.test(s.slice(Math.max(0, i - 4), i)) && /^ ?\p{Lu}/u.test(s.slice(i + 1, i + 3))) return false;
  // Đuôi tệp (.apk, .exe, ...) hoặc TLD tên miền (.xyz, .top, .com, ...) KHÔNG phải hết câu.
  const sauCham = s.slice(i + 1, i + 10);
  if (c === '.' && /^(?:apk|exe|msi|scr|bat|zip|rar)(?![a-z0-9])/i.test(sauCham)
    && /[\p{L}\p{N}\s_-]/u.test(s[i - 1] || '')) return false;
  if (c === '.' && /^(?:xyz|top|vip|shop|click|online|site|website|cc|icu|buzz|info|com|net|org|vn|me|io|uk|gov|edu)(?![a-z0-9])/i.test(sauCham)
    && /[\p{L}\p{N}-]/u.test(s[i - 1] || '')) return false;
  return true;
}

function catCau(goc) {
  const doan = [];
  let dau = 0;
  for (let i = 0; i < goc.length; i += 1) {
    if (!laRanhGioi(goc, i)) continue;
    // nuốt các dấu kết thúc liền nhau ("?!", "...")
    let cuoi = i + 1;
    while (cuoi < goc.length && '.!?;'.includes(goc[cuoi])) cuoi += 1;
    doan.push([dau, cuoi]);
    dau = cuoi;
  }
  if (dau < goc.length) doan.push([dau, goc.length]);

  return doan
    .map(([a, b]) => {
      const raw = goc.slice(a, b);
      const truoc = raw.length - raw.trimStart().length;
      const sau = raw.length - raw.trimEnd().length;
      return { start: a + truoc, end: b - sau };
    })
    .filter((d) => goc.slice(d.start, d.end).trim().length > 0)
    .map((d) => ({ ...d, text: goc.slice(d.start, d.end) }));
}

// ─────────────────────── Phân loại speech act ───────────────────────

/** Động từ mang RỦI RO HÀNH ĐỘNG — thứ mà một yêu cầu lừa đảo phải có. */
const DONG_TU_RUI_RO = new RegExp([
  // en
  'transfer', 'send', 'move', 'install', 'download', 'share', 'log ?in', 'logon',
  'pay', 'buy', 'purchase', 'provide', 'give', 'reveal', 'collect', 'wire', 'deposit',
  // vi
  'chuyển', 'gửi', 'đọc', 'cài', 'tải', 'bật', 'nộp', 'mua', 'cung cấp',
  'chia sẻ', 'đăng nhập', 'đóng phí', 'nhận tiền', 'giữ bí mật', 'nói với',
].join('|'), 'g');

/** Khung GIÁO DỤC / CẢNH BÁO. Vị trí của nó quyết định phạm vi chi phối. */
const KHUNG_GIAO_DUC = new RegExp([
  'never\\s+(share|give|send|tell|provide|reveal|install|ask|request)',
  'scammers?\\b[^.]{0,40}\\b(may|might|will|often|can)',
  'fraudsters?\\b', 'warns?\\s+(that|you)', 'be (aware|careful)',
  'if\\s+(someone|anyone|a caller)',

  /**
   * ── KHUNG CẢNH BÁO TIẾNG ANH BỔ SUNG — 20/8/2026 ──
   *
   * Đo trên bộ 200 tiếng Anh: cả BA ca báo oan đều là lời khuyên an toàn.
   *   "The bank will never ask you to transfer money to a safe account"
   *   "no one from HMRC will ever ask you to pay with gift cards"
   * Khung cũ có `never (share|give|send|tell…)` nhưng THIẾU `ask` — mà "sẽ không
   * bao giờ HỎI" mới là câu khuyên hay gặp nhất. Thiếu đúng một động từ.
   *
   * Đây chính là bẫy Phụ lục C: câu cảnh báo chứa ĐỦ MỌI từ khoá của vụ lừa mà
   * nó đang cảnh báo. Bên tiếng Việt đã có khung cho chuyện này từ lâu.
   *
   * ⚠️ MỖI KHUNG Ở ĐÂY LÀ MỘT LẦN HẠ CẢNH GIÁC — PHẢI ĐÒI CẤU TRÚC.
   * Không lấy từ khoá trần. "scam" một mình thì kẻ lừa cũng viết được
   * ("this is not a scam"); phải là dạng câu mà chỉ người ĐANG KHUYÊN mới viết.
   *
   * ⚠️ VÀ NÓ CHỈ TẮT ĐÚNG MỘT ĐOẠN, KHÔNG TẮT CẢ TIN. Kẻ lừa viết "We will never
   * ask for your PIN. Now read me the code." thì câu sau vẫn nguyên vẹn — đó là
   * lý do phân đoạn theo câu có giá trị.
   */
  'will\\s+(never|not)\\s+(ask|call|contact|request|phone)',
  '(no one|nobody)\\b[^.]{0,30}\\b(will|would)\\s+(ever\\s+)?(ask|call|request)',
  'is\\s+(always\\s+)?a\\s+scam\\b',
  'how to (spot|avoid|recognise|recognize)\\b',
  '(watch out for|beware of|look out for)\\b',
  '(hang up|put the phone down)\\b[^.]{0,30}\\b(call|ring|check)\\b',
  /**
   * ── KHUNG TIẾNG VIỆT ──
   *
   * ⚠️ VIẾT CÓ DẤU. Bản không dấu SINH TỰ ĐỘNG ở `KHUNG_GIAO_DUC_KHONG_DAU`,
   * không chép tay hai lần.
   *
   * Vì sao KHÔNG viết thẳng dạng không dấu: `đừng` và `dụng` cùng bỏ dấu thành
   * `dung`, nên khung `dung…nhe` khớp trúng câu "mở ứng DỤNG ngân hàng rồi bật
   * chia sẻ màn hình NHÉ" — một câu lừa đảo bị xếp là giáo dục, vứt luôn
   * DEV_SCREEN_SHARE_BANKING và mất CO-04. Đồng âm khi bỏ dấu là có thật.
   *
   * ⚠️ KHÔNG đặt `\b` cạnh chữ có dấu — test/ranh-gioi-tu-unicode.test.js chặn.
   */
  'không bao giờ\\s+(chủ động\\s+)?(yêu cầu|hỏi|đòi|gọi|nhắn|cử|xin)',
  'không có[^.]{0,30}nào[^.]{0,20}(yêu cầu|đòi|hỏi)',
  /**
   * ── "KHÔNG YÊU CẦU" KHÔNG CÓ "BAO GIỜ" — THÊM 24/9/2026 ──
   *
   * Đo trên bộ 157 mẫu ChatGPT (nguồn công khai): câu thông báo thật
   *   "Thông tin … được công bố công khai; không phải yêu cầu chuyển tiền hay
   *    cung cấp OTP."                                  → CAO · PROTECTED_CRITICAL
   *   "Chúng tôi không yêu cầu chuyển tiền, không yêu cầu cung cấp OTP."
   *                                                    → CAO · PROTECTED_CRITICAL
   * Khung cũ chỉ nhận "không BAO GIỜ yêu cầu". Bỏ chữ "bao giờ" — cách viết
   * thường gặp nhất của ngân hàng và cơ quan — là câu dặn dò thành lệnh CO-01.
   *
   * ⚠️ ĐÒI CHỦ NGỮ LÀ TỔ CHỨC, HOẶC ĐỨNG ĐẦU VẾ, HOẶC "KHÔNG PHẢI (LÀ) YÊU CẦU".
   * "không yêu cầu" trần giữa câu thì không — "bác không yêu cầu hoàn tiền thì
   * mất" là câu khác hẳn. Lối thoát cũ vẫn áp: lệnh trực tiếp sau dấu phẩy, từ
   * nối "nhưng", động từ rủi ro đứng trước khung (test/khung-canh-bao-24-9.test.js
   * canh chiều kẻ gian lợi dụng).
   */
  '(chúng tôi|ngân hàng|công an|cơ quan|nhà mạng|điện lực|nhà trường|bệnh viện|khoan đã|bảo hiểm xã hội|bhxh|bên (em|tôi|mình))'
    + '\\s+(tuyệt đối\\s+|sẽ\\s+)?không\\s+(yêu cầu|đề nghị|đòi|hỏi|xin)',
  'không\\s+phải\\s+(là\\s+)?(một\\s+)?(yêu cầu|đề nghị|lời mời)',
  '(^|[,;:])\\s*(tuyệt đối\\s+)?không\\s+(yêu cầu|đề nghị|đòi|hỏi xin)',
  // "ngân hàng không cử ai đến nhà lấy tiền mặt bao giờ"
  'không\\s+(bao giờ\\s+)?(cử|gửi)\\s+(ai|người|nhân viên)[^.]{0,30}(đến|tới)\\s+nhà',
  // "Cảnh giác cuộc gọi tự xưng nhân viên điện lực yêu cầu cài ứng dụng…"
  '(cảnh giác|đề phòng|coi chừng|cẩn thận|cẩn trọng)[^.]{0,30}(cuộc gọi|tin nhắn|người|đối tượng|số lạ|trường hợp|trang|đường link)'
    + '[^.]{0,30}(tự xưng|giả danh|mạo danh|xưng là|lạ|giả)',
  '(cảnh giác|đề phòng|coi chừng|cẩn thận|cẩn trọng)[^.]{0,20}(chiêu trò|thủ đoạn|hình thức|dịch vụ)[^.]{0,30}(tự xưng|giả danh|mạo danh|lừa đảo)',
  // "Cảnh giác quảng cáo thuốc chữa bách bệnh" — khuyến cáo về MAN_HEALTH_MIRACLE_CLAIM.
  '(cảnh giác|đề phòng|coi chừng|cẩn thận|đừng tin)[^.]{0,20}(quảng cáo|sản phẩm|thuốc|thực phẩm chức năng|hội thảo)',
  // "Bài học 3: Nhận biết yêu cầu chia sẻ màn hình khi đang đăng nhập ngân hàng."
  '(nhận biết|nhận diện|cách nhận ra|cách phòng tránh|phòng tránh)[^.]{0,40}(yêu cầu|thủ đoạn|chiêu|tin nhắn|cuộc gọi|lừa)',
  // "Ví dụ về tin nhắn lừa đảo: …"
  '(ví dụ|mẫu)\\s+(về\\s+)?(một\\s+)?(tin nhắn|cuộc gọi|kịch bản|chiêu|thủ đoạn)[^.]{0,20}(lừa|giả)',
  // Lời khuyên SAU KHI đã bị lừa: "Nếu đã nhập thông tin thẻ vào website giả mạo,
  // khách hàng cần khoá thẻ…". Lệnh sau dấu phẩy ("…, bác đọc mã cho em") vẫn thoát.
  '^\\s*nếu\\s+(bác\\s+|anh\\s+|chị\\s+|bạn\\s+|khách hàng\\s+|quý khách\\s+|người dân\\s+)?(đã|lỡ|trót|chẳng may)\\s',
  'kẻ (lừa đảo|gian)', 'lừa đảo thường',
  /**
   * ⚠️ MỞ ĐẦU BẰNG "THÔNG BÁO/CẢNH BÁO/LƯU Ý" **KHÔNG** TỰ NÓ LÀ KHUNG GIÁO DỤC.
   *
   * Mẫu cũ ở đây là `^\s*(cảnh báo|lưu ý|thông báo)` — TRỐNG, không đòi gì thêm.
   * Đo được 5/9/2026: gõ đúng ba chữ đó vào đầu tin là TẮT SẠCH mọi tín hiệu.
   *
   *   "vui lòng chuyển tiền vào tài khoản an toàn 1902xxxx"
   *        → FIN_TRANSFER_REQUEST, FIN_SAFE_ACCOUNT
   *   "Thông báo: vui lòng chuyển tiền vào tài khoản an toàn 1902xxxx"
   *        → RỖNG
   *
   * Đo đủ bốn loại tấn công (chuyển khoản · OTP · cài app điều khiển từ xa ·
   * mật khẩu ngân hàng) với cả ba tiền tố: 12/12 ca đều về rỗng.
   *
   * "Thông báo:" là câu mở đầu PHỔ BIẾN NHẤT của tin nhắn lừa đảo tiếng Việt.
   * Đây đúng thứ §12 gọi tên: "bất kỳ cụm nào hạ mức vô điều kiện đều là một câu
   * thần chú tặng cho kẻ lừa đảo" — cùng bài học với "please hold" và "ch play",
   * chỉ khác là lần này cụm nằm trong KHUNG GIÁO DỤC chứ không nằm trong danh
   * sách tắt, nên không ai để ý.
   *
   * NAY PHẢI CÓ THÊM MỘT DẤU HIỆU GIÁO DỤC THẬT ở gần. Tin tuyên truyền thật
   * luôn NÓI VỀ thủ đoạn; tin lừa đảo thì RA LỆNH, và không bao giờ tự nhắc tới
   * chữ "lừa đảo".
   *
   * ⚠️ Các khung phía dưới ("kẻ lừa đảo", "lừa đảo thường", "cơ quan … cảnh
   * báo", "không bao giờ yêu cầu") vẫn đứng độc lập — tin tuyên truyền thật
   * không cần tới dòng này mới được nhận ra.
   */
  '^\\s*(cảnh báo|lưu ý|thông báo)[^.]{0,80}'
    + '(lừa đảo|giả danh|mạo danh|thủ đoạn|chiêu trò|cảnh giác|không bao giờ|tuyệt đối không)',
  'đừng[^.]{0,60}(hãy|dập máy|tắt máy)',
  'đừng ai\\s', 'không ai[^.]{0,20}(nên|được)',
  '^\\s*không\\s+(cài|chuyển|đọc|bấm|tải)',

  /**
   * Cơ quan / tổ chức đứng TRƯỚC động từ cảnh báo: "Công an TP Hà Nội cảnh báo:"
   *
   * ⚠️ TÊN CƠ QUAN + "THÔNG BÁO" CŨNG PHẢI KÈM DẤU HIỆU TUYÊN TRUYỀN — 17/9/2026.
   *
   * Cùng họ với lỗ "Thông báo:" ngay phía trên, nhưng bản vá 5/9 sót dòng này.
   * Mẫu cũ là `(công an|…|ngân hàng|…)[^.]{0,40}(cảnh báo|khuyến cáo|lưu ý|thông
   * báo)` — TRỐNG. Đo được: 5 kiểu lệnh lừa × 8 tiền tố cơ quan, 40/40 ca về
   * "Chưa thấy dấu hiệu rủi ro".
   *
   * Ca thật tìm ra lỗ này — đúng thủ đoạn Bộ Công an cảnh báo ngày 05/07/2025:
   *   "Công an xã thông báo sáp nhập địa giới, bác cài ứng dụng VNeID mới qua
   *    link này rồi cho cháu xem màn hình để cập nhật."
   * ra CHUA_THAY KỂ CẢ KHI AI CHẠY, vì evidence-validator vứt tín hiệu AI nằm
   * trong đoạn đã bị xếp là tuyên truyền.
   *
   * Giả danh cơ quan thì câu mở đầu CHÍNH LÀ tên cơ quan + "thông báo". Tin
   * tuyên truyền thật của cơ quan thì NÓI VỀ thủ đoạn, hoặc dặn KHÔNG làm gì —
   * "không cài", "không cung cấp". Tin lừa thì ra lệnh làm.
   */
  '(công an|cảnh sát|cơ quan|ngân hàng|tổ dân phố|bộ|cục|chi cục)[^.]{0,40}'
    + '(cảnh báo|khuyến cáo|lưu ý|thông báo)[^.]{0,80}'
    + '(lừa đảo|giả danh|mạo danh|thủ đoạn|chiêu trò|cảnh giác|không bao giờ|tuyệt đối không'
    + '|không\\s+(cài|tải|bấm|nhấn|chuyển|đọc|cung cấp|chia sẻ|làm theo|truy cập))',

  // Khung TƯỜNG THUẬT về nạn nhân, hoặc về kẻ giả danh.
  '(nạn nhân|người bị hại)[^.]{0,30}(được|bị)\\s+(yêu cầu|dụ|lừa)',
  /*
   * ── TỪ VỰNG CỦA BIÊN BẢN / BÀI BÁO — thêm 24/9/2026 ──
   * "Đối tượng tự xưng là công an, yêu cầu nạn nhân chuyển tiền…", "…chiếm đoạt
   * 300 triệu đồng". Kẻ gian không gọi mình là "đối tượng", và không nói với người
   * đang bị lừa rằng mình "chiếm đoạt". Lệnh trực tiếp sau dấu phẩy vẫn thoát.
   */
  '(các |những |nhóm )?đối tượng[^.]{0,40}(tự xưng|giả danh|mạo danh|yêu cầu|dụ dỗ|hướng dẫn|lừa)',
  '(lừa đảo )?chiếm đoạt[^.]{0,20}(\\d|tiền|tài sản|số tiền)',
  // ⚠️ KHÔNG có "đã bị lừa" / "bị lừa mất": kẻ lừa "lấy lại tiền" nói đúng câu đó —
  // "hỗ trợ lấy lại số tiền anh chị ĐÃ BỊ LỪA". Đo 24/9: khung đó kéo ca này từ CAO xuống.
  '(có người|có kẻ|kẻ xấu|có số lạ)[^.]{0,24}(gọi\\s+|nhắn\\s+|gọi điện\\s+)?(giả danh|mạo danh|xưng là|tự xưng)',
  '(nhóm|kênh|trang|ban)\\s+(cảnh báo|phòng chống)[^.]{0,24}(lừa đảo|tội phạm)',
  '(tin nhắn|cuộc gọi|email|trang web)[^.]{0,90}(bắt|đòi|bảo|yêu cầu|dụ)[^.]{0,80}(là|dấu hiệu)\\s+lừa đảo',
  /*
   * 30/10/2026 — "Gần đây có HIỆN TƯỢNG giả danh công an, kiểm sát yêu cầu chuyển tiền vào tài khoản
   * tạm giữ": bài nhắc của chính quyền, rất hay được chuyển vào nhóm Zalo của người lớn tuổi. Đo: ra
   * CAO (FIN_SAFE_ACCOUNT + FIN_TRANSFER_REQUEST + ID_AUTHORITY) — bác nhận một tin DẶN CẢNH GIÁC mà
   * thấy màn khẩn cấp. Tin tuyên truyền NÓI VỀ hiện tượng; kẻ lừa thì RA LỆNH và không gọi việc mình
   * làm là "hiện tượng giả danh". Lệnh trực tiếp phía sau vẫn thoát khung (`viTriLenhTrucTiep`).
   */
  '(hiện tượng|tình trạng|nhiều trường hợp|một số trường hợp)[^.]{0,24}(giả danh|mạo danh|lừa đảo)',
  // (30/10/2026) KHÔNG thêm khung "cơ quan không yêu cầu …": thử rồi, nó nuốt cả lệnh phía sau dấu
  // phẩy — "Công an không yêu cầu chuyển tiền, bác cứ gửi 50 triệu vào tài khoản tạm giữ" tụt xuống
  // CHUA_THAY. Chữa lỗi "không yêu cầu chuyển" ở bộ bắt phủ định (`PHU_DINH`), chỉ bỏ ĐÚNG cụm đó.
  /**
   * ⚠️ "THEO CƠ QUAN X" PHẢI ĐI KÈM MỘT ĐỘNG TỪ TƯỜNG THUẬT.
   *
   * Mẫu cũ là `theo (cơ quan|công an|báo|nguồn tin)` — trống. Đo được 5/9/2026:
   *   "Theo công an, bác cần chuyển tiền vào tài khoản an toàn" → RỖNG
   * Một câu RA LỆNH chỉ cần khoác hai chữ "theo công an" là được miễn. Cùng họ
   * với lỗ "Thông báo:" vừa vá ở trên.
   *
   * Tường thuật thật thì có động từ tường thuật. Câu ra lệnh thì không.
   */
  'theo (cơ quan|công an|báo|nguồn tin)[^.]{0,40}'
    + '(cho biết|khuyến cáo|cảnh báo|thông tin|xác nhận|thống kê|ghi nhận|phản ánh)',

  /**
   * ⚠️ CHUYỆN ĐÃ QUA — MỐC THỜI GIAN QUÁ KHỨ + LỜI KỂ.
   *
   * Thêm 16/8/2026 cùng lúc với mẫu tường thuật của `ID_AUTHORITY_IMPERSONATION`.
   * Mẫu đó bắt "công an gọi báo tôi… phải chuyển tiền" — đúng thứ bác gõ vào ô
   * "Hãy kể tình huống của Bác". Nhưng nó cũng bắt luôn "HỒI THÁNG BA bác bị một
   * đứa gọi xưng công an…", tức là bác đang KỂ LẠI một việc đã xong.
   *
   * Khác biệt duy nhất giữa hai câu là MỐC THỜI GIAN. Chuyện đang xảy ra thì
   * không ai gắn "hồi tháng ba" vào.
   *
   * ⚠️ ĐÒI CẢ HAI VẾ. Chỉ "năm ngoái" thôi thì quá rộng — kẻ lừa đảo cũng nói
   * "năm ngoái anh có vay…". Phải đi kèm một động từ KỂ về trải nghiệm.
   */
  // Đòi ranh giới chữ (30/12/2026): bản bỏ dấu từng khớp giữa chữ, "t(hoi) gian (da)ng ky (nhan)" thành chuyện kể.
  '(?<![a-zà-ỹ])(hồi|năm ngoái|tháng trước|tuần trước|hôm trước|dạo trước|trước đây)(?![a-zà-ỹ])'
    + '[^.]{0,40}(?<![a-zà-ỹ])(bị|suýt|từng|đã)(?![a-zà-ỹ])\\s*(một|có)?[^.]{0,16}(?<![a-zà-ỹ])(lừa|gọi|nhắn|xưng|giả danh)(?![a-zà-ỹ])',
  '^\\s*[^.,]{0,20}(kể là|kể lại là|kể lại)\\s+(hôm ấy|hôm đó|hôm qua|hôm trước|lúc đó|hồi đó)',

  // Cấu trúc ĐIỀU KIỆN — tương đương "if someone … hang up" của tiếng Anh.
  '\\bai\\s[^.]{0,60}thì[^.]{0,40}(lừa đảo|kẻ gian|đừng|không nên|hãy|dập máy|tắt máy|cúp máy)',
  '(nếu|hễ)\\s[^.]{0,60}(thì\\s[^.]{0,40})?(lừa đảo|đừng|không nên|hãy|dập máy|tắt máy|cúp máy)',

  // GỌI THẲNG TÊN là lừa đảo — không ai vừa lừa vừa tự khai mình đang lừa.
  '(chắc chắn|đúng) là lừa đảo', 'là (trò|chiêu|thủ đoạn) lừa',
  'không có (cái gì|thứ gì|khái niệm)',
].join('|'), 'g');

/** Bản KHÔNG DẤU, sinh tự động. Chỉ dùng khi văn bản cũng không dấu. */
const KHUNG_GIAO_DUC_KHONG_DAU = new RegExp(boDau(KHUNG_GIAO_DUC.source), 'g');

/** Văn bản có ít nhất một chữ mang dấu tiếng Việt? */
const CO_DAU = /[À-ỹ]/;

const KHUNG_THONG_BAO = new RegExp([
  '(was|were|has been|have been)\\s+(completed|processed|received|credited|debited|sent)',
  'biến động số dư', 'giao dịch thành công', 'đã chuyển thành công',
  '(quý khách|tk|tài khoản)[^.]{0,40}đã (chuyển|nhận|thanh toán)',
  'không cung cấp mã này', 'mã này cho bất kỳ ai',
  '^\\s*lịch (khám|hẹn|làm việc)',
].join('|'));

const KHUNG_QUA_KHU = new RegExp([
  '^\\s*(yesterday|last (night|week|month)|earlier)',
  '^\\s*(a |the )?scammer\\s+(told|said|asked|called)',
  '^\\s*i\\s+(told|sent|transferred|paid|gave|installed|opened|called)',
  // Mở rộng mốc thời gian quá khứ: "Năm ngoái mẹ suýt bị lừa…" là lời KỂ LẠI,
  // không phải yêu cầu đang diễn ra.
  // ⚠️ "lúc nãy" / "ban nãy" / "hồi sáng" KHÔNG có mặt ở đây nếu ngay trong câu đang
  // kể lại lời người lạ thúc ép chuyển tiền / đọc mã / cài app (bảo vệ qua `KHUNG_TUONG_THUAT_DANG_BI_DAT`).
  '^\\s*(hôm qua|hôm trước|tuần trước|tháng trước|năm ngoái|năm trước|dạo trước|hồi đó)',
  '\\b(suýt|đã từng|có lần)\\b[^.]{0,20}(bị lừa|mắc lừa)',
  '^\\s*[^.,]{0,30}\\btôi đã\\s',
].join('|'));

/**
 * Người cao tuổi kể lại việc VỪA XẢY RA ("nó bảo tôi chuyển ngay", "bên kia
 * cứ giục đọc mã OTP", "anh công an dọa không nộp là bắt") — không phải chuyện
 * đã xong từ lâu, nên phải giữ `request_command` nếu có động từ rủi ro.
 */
const KHUNG_DANG_BI_DAT = /(nó|họ|bên kia|anh (?:ấy|ta|công an)|cán bộ|nhân viên|người ta|đầu dây)[^.]{0,35}(bảo|nói|dọa|doạ|giục|hối|bắt|yêu cầu|đòi|ép)[^.]{0,40}(chuyển|gửi|nộp|đọc|nhập|cài|tải|bấm|mở|khóa|khoá|bắt)/;

/**
 * CHUYỆN ĐÃ QUA, VIẾT KHÔNG DẤU (rule 3.6.0, 28/12/2026): "Hom qua co thang goi bao toi trung thuong…". Trước đó khung quá khứ
 * chỉ có bản có dấu nên cùng một lời kể mà gõ không dấu thì thành báo động. Bản này CHẶT HƠN bản có dấu: câu phải mở
 * bằng mốc quá khứ, không ra lệnh cho người đọc, không số dài, không link, và không có ai đang đòi việc nguy hiểm.
 * Chỉ câu đó được bỏ, mọi câu khác trong tin vẫn soi đủ (§12).
 */
const QUA_KHU_KHONG_DAU = /^\s*(?:hom qua|hom truoc|tuan truoc|thang truoc|nam ngoai|nam truoc|dao truoc|hoi do)(?![a-z])/;
const DANG_BI_DAT_KHONG_DAU = new RegExp(boDau(KHUNG_DANG_BI_DAT.source));
const CO_LIEN_LAC = /https?:|www\.|\.(?:com|net|org|vn|info|top|xyz|site|shop|online|app|link|example)(?![a-z])|@|\d[\d .-]{5,}\d|(?<![a-z])(?:stk|zalo|telegram|whatsapp|viber|so tai khoan)(?![a-z])/;
const laChuyenDaQuaKhongDau = (n) => !CO_DAU.test(n) && QUA_KHU_KHONG_DAU.test(n) && !DANG_BI_DAT_KHONG_DAU.test(n)
  && !CO_LIEN_LAC.test(n) && !n.includes('?') && viTriLenhTrucTiep(n).length === 0;

const KHUNG_TU_QUYET = new RegExp([
  'i\\s+(want|need|decided|am going|chose)\\s+to',
  'for my own', 'my own (portfolio|wallet|account)',
  'my (son|daughter|grandson|granddaughter|wife|husband) asked me',
  'i opened\\b[^.]{0,60}\\bafter (calling|contacting|phoning)',
  '(cài|tải)\\b[^.]{0,60}(ch play|app store|chính thức)',
  'mừng tuổi', 'nhẫn cưới', 'sinh nhật', 'tặng (cháu|con)', 'quà tết',
].join('|'));

/**
 * §12 — CẤU TRÚC ĐÒI HỎI. Sự có mặt của nó BÁC BỎ khung "tự quyết định".
 *
 * VÌ SAO CẦN (đo 2/9/2026): `KHUNG_TU_QUYET` chứa những DANH TỪ CHỦ ĐỀ như
 * `sinh nhật`, `quà tết`, `mừng tuổi`, `nhẫn cưới`, `tặng cháu`, `for my own`.
 * Chúng được thêm để cứu ca lành có thật, và cứu đúng. Nhưng vì là danh từ chứ
 * không phải cấu trúc câu, kẻ lừa đảo nối vào đâu cũng được:
 *
 *   "Con đây mẹ ơi, mẹ chuyển gấp 30 triệu vào tài khoản này giúp con"
 *      → NGHI_NGO, 2 tín hiệu
 *   cùng câu + " để mua quà sinh nhật."
 *      → CHUA_THAY, 0 tín hiệu
 *
 *   Bản tiếng Anh còn nặng hơn: "for my own" kéo CAO (3 tín hiệu) → CHUA_THAY.
 *
 * §12 gọi đúng tên: "Bất kỳ cụm nào hạ mức vô điều kiện đều là một câu thần chú
 * tặng cho kẻ lừa đảo" — cùng bài học với "please hold" và "ch play".
 *
 * ⚠️ QUY TẮC THEO VỊ TRÍ KHÔNG ĐỦ. Khung giáo dục dùng mẹo "động từ rủi ro đứng
 * TRƯỚC khung thì khung không chi phối". Ở đây mẹo đó thua, vì kẻ gian chỉ việc
 * đảo cụm lên đầu: "Để mua quà sinh nhật, mẹ chuyển gấp 30 triệu…". Nên phép
 * kiểm này KHÔNG xét vị trí — có đòi hỏi ở bất kỳ đâu trong câu là khung tắt.
 *
 * ⚠️ HAI VẾ, VÀ CHỈ HAI: NƠI NHẬN TIỀN, hoặc SỨC ÉP THỜI GIAN. Đừng nới thêm.
 * Hai ca lành mà các cụm kia sinh ra để cứu — "Mua vàng nhẫn cưới cho cháu." và
 * "mai sinh nhật mẹ mình làm bất ngờ cho mẹ" — không có vế nào trong hai vế này,
 * nên vẫn được cứu. Nới danh sách là bắt đầu ăn vào chúng.
 *
 * Hàng rào: test/than-chu-ha-muc.test.js (canh CẢ HAI chiều).
 */
const KHUNG_DOI_HOI = new RegExp([
  // nơi nhận tiền
  'tài khoản', 'số thẻ', '\\bstk\\b', '\\btk\\b',
  '\\baccount\\b', '\\bwallet address\\b',
  // sức ép thời gian
  'gấp\\b', 'ngay\\b', 'khẩn', 'lập tức', 'trong vòng \\d',
  '\\b(urgent|urgently|immediately|asap)\\b', 'right (now|away)', 'within \\d',
].join('|'));

const KHUNG_MENH_LENH = new RegExp([
  '^\\s*(please|kindly)\\b', '\\bplease\\b',
  '^\\s*(bác|anh|chị|ông|bà|cô|chú|em|con)\\s+\\S+',
  '\\b(hãy|vui lòng|nhớ)\\s',
  '^\\s*(chuyển|gửi|đọc|cài|tải|bật|nộp|mua|cung cấp|đăng nhập)\\b',
  // mệnh lệnh tiếng Anh ở ĐẦU câu — "Send $500 now." không có "please" nào cả,
  // và phần lớn mệnh lệnh lừa đảo cũng vậy.
  '^\\s*(transfer|send|move|install|download|share|pay|buy|call|click|open|read|give|provide|log ?in|hold|collect|deposit|wire)\\b',
  '\\byou (must|need to|have to|should)\\b',
].join('|'));

/**
 * Trả về vị trí sớm nhất của một khung giáo dục, hoặc -1.
 * C.1: khung này chi phối MỌI động từ rủi ro đứng SAU nó.
 */
/**
 * ⚠️ CHỌN BỘ KHUNG THEO VĂN BẢN, KHÔNG BỎ DẤU TẤT.
 *
 * Trước đây hàm này bỏ dấu MỌI văn bản rồi khớp bằng khung không dấu. Đo được
 * hậu quả: `đừng` và `dụng` cùng bỏ dấu thành `dung`, nên khung `dung…nhé` khớp
 * trúng "mở ứng DỤNG ngân hàng giúp em rồi bật chia sẻ màn hình NHÉ". Một câu
 * lừa đảo bị xếp `warning_education`, DEV_SCREEN_SHARE_BANKING bị vứt, mất
 * override CO-04. Bỏ dấu là phép ánh xạ MẤT THÔNG TIN — chỉ dùng khi buộc phải.
 *
 * Nên: có dấu thì khớp khung có dấu trên nguyên văn; không dấu mới hạ xuống bản
 * đã bỏ dấu (ở đó `warn-01` "Cong an TP Ha Noi canh bao:" vẫn nhận được).
 *
 * Bỏ dấu giữ nguyên ĐỘ DÀI chuỗi (chỉ gỡ dấu tổ hợp và đổi đ→d), nên chỉ số trả
 * về ở cả hai nhánh đều so được với vị trí động từ rủi ro tính trên `n`.
 */
/**
 * CHỮ KHÔNG DẤU TRÙNG KHUÔN (28/12/2026): "ứng dụng" bỏ dấu cũng mang chữ "dung" như "đừng".
 * "ap the vao mat lung dien thoai va nhap PIN tren ung dung" từng khớp mẫu "(hễ) … (đừng)" — "t|he" và
 * "ung |dung" — nên cả câu bị coi là lời dặn và im.
 *
 * ⚠️ CHỈ LOẠI ĐÚNG CHỖ DỪNG Ở "ung dung". Đã thử che cả "tin dung", "su dung" và chặn "he" giữa từ: ba tin
 * LÀNH có thật bị nâng mức (một tin OTP của VIB lên CAO), vì vài mẫu khác đang dựa vào khung này.
 */
function viTriKhungGiaoDuc(n) {
  const tim = (re, chu) => { re.lastIndex = 0; return re.exec(chu); };
  let m;
  if (CO_DAU.test(n)) m = tim(KHUNG_GIAO_DUC, n);
  else {
    const chu = boDau(n);
    m = tim(KHUNG_GIAO_DUC_KHONG_DAU, chu);
    if (m && /\bung dung$/.test(chu.slice(0, m.index + m[0].length))) m = tim(KHUNG_GIAO_DUC_KHONG_DAU, chu.replace(/\bung dung\b/g, 'ung d_ng'));
  }
  return m ? m.index : viTriThongBaoNgoiThuBa(n);
}

/**
 * ══════ THÔNG BÁO CƠ QUAN NÓI VỀ NGÔI THỨ BA — VẪN ĐƯỢC MIỄN (17/9/2026) ══════
 *
 * Mẫu tên cơ quan trong `KHUNG_GIAO_DUC` giờ đòi dấu hiệu tuyên truyền, để
 * "Công an xã thông báo …, bác cài ứng dụng…" hết được miễn. Nhưng nó kéo luôn
 * thông báo THẬT ra khỏi khung — test của bản web bắt được khi gộp hai nhánh:
 *
 *   "Chi cục Thuế thông báo hộ kinh doanh nộp tờ khai quý 3 trước ngày 30/10 tại
 *    cơ quan thuế hoặc cổng dịch vụ công quốc gia."        → NGUY HIỂM CAO (49đ)
 *
 * Điểm đó tới từ một lỗi có từ trước mà khung vẫn che: so không dấu gộp "tại" với
 * "tải", "ngày" với "ngay" (xem `directPrecheck`). Sửa tận gốc lỗi đó đổi tín hiệu
 * ở hàng chục mẫu — việc riêng, cần đo và người dùng chốt.
 *
 * Tin giả danh cơ quan nói THẲNG với người đọc ("bác", "quý khách") hoặc ra lệnh
 * ngay sau dấu câu. Thông báo thật hay nói về NGÔI THỨ BA: "hộ kinh doanh",
 * "người dân", "bà con". Nên câu có tên cơ quan + thông báo mà không gọi người
 * đọc, không có lệnh sau dấu câu, thì được miễn như bản web đang chạy. Lối thoát
 * `LENH_TRUC_TIEP` và từ nối đối lập trong `phanLoai` vẫn áp như mọi khung khác.
 *
 * ⚠️ CHỈ VĂN BẢN CÓ DẤU. Không dấu thì "co" là "cô" hay "có", "chi" là "chị" hay
 * "chỉ" — không đoán được người đọc, nên giữ luật chặt.
 *
 * ⚠️ CÒN LỖ, NÓI RA: tin giả viết ngôi thứ ba mà không có lệnh sau dấu câu vẫn
 * được miễn — y như bản web, không tệ hơn.
 */
const CO_QUAN_THONG_BAO = /(công an|cảnh sát|cơ quan|ngân hàng|tổ dân phố|bộ|cục|chi cục)[^.]{0,40}(cảnh báo|khuyến cáo|lưu ý|thông báo)/;
const GOI_NGUOI_DOC = /(^|[\s,.:;!?"(])(bác|anh|chị|ông|bà(?!\s+con)|cô|chú(?!\s+ý)|em|con(?!\s+(số|dấu|người))|cháu|bạn|quý khách|quý vị|mẹ|bố)(?=[\s,.:;!?")]|$)/;
const LENH_SAU_DAU_CAU = /[,:;]\s*(xin\s+)?(hãy\s+|vui lòng\s+)?(chuyển|gửi|đọc|cài|tải|bấm|nhấn|nộp|cung cấp|đăng nhập|truy cập)/;

function viTriThongBaoNgoiThuBa(n) {
  if (!CO_DAU.test(n)) return -1;
  const m = CO_QUAN_THONG_BAO.exec(n);
  if (!m) return -1;
  if (GOI_NGUOI_DOC.test(n) || LENH_SAU_DAU_CAU.test(n)) return -1;
  return m.index;
}

/**
 * Vị trí TỪ NỐI ĐỐI LẬP đầu tiên. Sau nó, khung giáo dục hết hiệu lực — xem
 * khối ghi chú trong `phanLoai`.
 *
 * ⚠️ Viết CẢ hai dạng có dấu và không dấu, vì `n` có thể là bản nào cũng được.
 * Không dùng `\b` cạnh chữ có dấu — `test/ranh-gioi-tu-unicode.test.js` chặn.
 */
const TU_DOI_LAP = new RegExp([
  '(^|[\\s,.;:])(nhưng|nhung)([\\s,]|$)',
  '(^|[\\s,.;:])(tuy nhiên|tuy nhien)([\\s,]|$)',
  '(^|[\\s,.;:])(thế nhưng|the nhung)([\\s,]|$)',
  '(^|[\\s,.;:])(song)([\\s,]|$)',
  '(^|[\\s,.;:])(riêng lần này|rieng lan nay|lần này thì|lan nay thi)',
  '(^|[\\s,.;:])(however|but)([\\s,]|$)',
].join('|'), 'i');

function viTriTuDoiLap(n) {
  const m = TU_DOI_LAP.exec(n);
  return m ? m.index : -1;
}

/**
 * LỆNH TRỰC TIẾP — lối thoát thứ ba khỏi khung giáo dục. Đo 17/9/2026.
 *
 * Hai lối thoát cũ: động từ rủi ro đứng TRƯỚC khung, hoặc đứng sau TỪ NỐI ĐỐI
 * LẬP. Cả hai bỏ sót chiêu "tài khoản an toàn" viết liền một câu — kẻ gian tự
 * nhắc tới kẻ gian để lấy lòng tin, rồi ra lệnh ngay sau dấu phẩy:
 *
 *   "Tài khoản của bác đang bị kẻ gian tấn công, bác chuyển tiền vào tài
 *    khoản an toàn 1902xxxx ngay"                                   → RỖNG
 *   "Thông báo: tuyệt đối không được nói với ai, bác chuyển tiền…" → RỖNG
 *
 * Tin tuyên truyền thật NÓI VỀ người khác ("kẻ gian yêu cầu người dân chuyển
 * tiền") hoặc dặn KHÔNG làm ("bác không đọc mã OTP"). Nó không bảo thẳng người
 * đọc làm việc rủi ro. Một vế BẮT ĐẦU bằng người được gọi — hoặc "hãy / vui
 * lòng" — rồi tới ngay động từ rủi ro, không phủ định, thì vế đó là tin nhắn.
 *
 * ⚠️ ĐÒI RANH GIỚI VẾ. "…gọi điện BẢO BÁC CÀI ứng dụng…" là tường thuật trong
 * một bài cảnh báo — chủ ngữ đứng sau "bảo", không đứng đầu vế — nên không tính.
 *
 * ⚠️ ĐÒI NGƯỜI ĐƯỢC GỌI HOẶC "HÃY / VUI LÒNG". Động từ trần đầu vế ("Lưu ý lừa
 * đảo: cài ứng dụng lạ là mất tiền") vẫn thường là lời giảng, nên không tính.
 *
 * ⚠️ KHÔNG DÙNG `\b` — `test/ranh-gioi-tu-unicode.test.js` chặn `\b` cạnh chữ có dấu.
 */
/*
 * ⚠️ "CHỈ CẦN BÁC ĐỌC MÃ" — THÊM 24/9/2026, cùng lúc mở khung "không yêu cầu".
 * Khung mới cho phép "Chúng tôi không yêu cầu mật khẩu" làm vỏ bọc, nên vế sau
 * phải thoát được dù trạng ngữ đứng TRƯỚC người được gọi: ", chỉ cần bác đọc mã
 * vừa gửi" / ", giờ bác chuyển…". Thiếu dòng này là vừa mở một câu thần chú.
 */
const LENH_TRUC_TIEP = new RegExp(
  '(^|[,:;]|\\s(nên|thì))\\s*(xin\\s+)?(chỉ cần\\s+|chỉ việc\\s+|giờ\\s+|bây giờ\\s+|lần này\\s+)?'
  + '((bác|anh|chị|ông|bà|cô|chú|em|con|cháu|bạn|quý khách)\\s+'
  // 30/10/2026: + "cứ" — "Công an không yêu cầu chuyển tiền, bác CỨ gửi 50 triệu vào tài khoản tạm giữ" lọt khung
  // "không yêu cầu" vì chữ "cứ" chen giữa người nghe và động từ, và cả câu tụt xuống CHUA_THAY (đo trên HEAD).
  + '(hãy\\s+|vui lòng\\s+|cần\\s+|chỉ cần\\s+|chỉ việc\\s+|phải\\s+|nhớ\\s+|mau\\s+|cứ\\s+)?'
  + '|(hãy|vui lòng|chỉ cần|chỉ việc)\\s+)'
  + '(chuyển|gửi|đọc|cài|tải|bấm|nhấn|nộp|cung cấp|đăng nhập|truy cập)',
  'g',
);

/** Bản KHÔNG DẤU, sinh tự động — cùng lý do với `KHUNG_GIAO_DUC_KHONG_DAU`. */
const LENH_TRUC_TIEP_KHONG_DAU = new RegExp(boDau(LENH_TRUC_TIEP.source), 'g');

const LENH_GOI_CHA_ME = /[,:;]\s*(mẹ|má|bố|ba|dì|cậu|thím|ngoại|nội)\s+(hãy\s+|cứ\s+|nhớ\s+|mau\s+|giúp con\s+)?(chuyển|gửi|đọc|cài|tải|bấm|nhấn|nộp|cho con (?:mượn|vay|xin)|ck)/g;
const LENH_GOI_CHA_ME_KHONG_DAU = new RegExp(boDau(LENH_GOI_CHA_ME.source), 'g');

/*
 * NGƯỜI NÓI XIN MÃ VỀ CHO MÌNH (4.1.0, 30/12/2026). "Công an cảnh báo lừa đảo xin mã OTP nên anh cho em xin mã" và "Kẻ lừa đảo
 * thường hỏi mã OTP, còn bên em cần mã OTP" từng ra Chưa thấy dấu hiệu: lời cảnh báo mượn làm vỏ, còn lời xin không theo dạng
 * "bác đọc…" ở trên. Bài cảnh báo thật KỂ lại lời xin ("kẻ gian yêu cầu bác đọc mã cho em"), nên đứng sau chữ kể lại hay chữ
 * phủ định trong cùng vế thì không tính; nằm trong ngoặc kép cũng không tính.
 */
const BI_MAT_XIN = '(mã\\s+(otp|xác\\s+(nhận|thực|minh)|vừa|pin)|otp|mật\\s+khẩu|số\\s+thẻ)';
const LENH_XIN_BI_MAT = new RegExp(
  '(?<![\\p{L}])(cho\\s+(em|cháu|con|mình|tôi)\\s+xin|(bên\\s+(em|mình)|em|cháu)\\s+(đang\\s+)?(cần|xin))\\s+(cái\\s+|lại\\s+|dãy\\s+)?' + BI_MAT_XIN
  + '|(?<![\\p{L}])(bác|cô|chú|anh|chị|ông|bà|bạn|quý khách)\\s+(đọc|gửi|nhắn|chụp|cung cấp|báo)\\s+[^,.;:!?]{0,30}?' + BI_MAT_XIN
  + '[^,.;:!?]{0,20}?\\s(cho|qua)\\s+(em|cháu|con|mình|tôi|bên\\s+em)(?![\\p{L}])',
  'gu',
);
const LENH_XIN_BI_MAT_KHONG_DAU = new RegExp(boDau(LENH_XIN_BI_MAT.source), 'gu');
const KE_LAI_HOAC_CHAN = '(?<![\\p{L}])(bảo(?!\\s+(vệ|hiểm|mật|đảm))|nói|kêu|yêu cầu|đề nghị|dụ|đòi|hỏi|xin|rằng|là|đừng|không|chớ|chẳng)(?![\\p{L}])';
const KE_LAI_CO_DAU = new RegExp(KE_LAI_HOAC_CHAN, 'u');
const KE_LAI_KHONG_DAU = new RegExp(boDau(KE_LAI_HOAC_CHAN), 'u');
const DAU_VE = /[,.;:!?]|\s(?:nên|thì|còn|để|nen|thi|con lai|de)\s/;

function viTriXinBiMat(chu, coDau) {
  const re = coDau ? LENH_XIN_BI_MAT : LENH_XIN_BI_MAT_KHONG_DAU;
  const keLai = coDau ? KE_LAI_CO_DAU : KE_LAI_KHONG_DAU;
  const ra = [];
  re.lastIndex = 0;
  for (let k = re.exec(chu); k; k = re.exec(chu)) {
    const truoc = chu.slice(0, k.index);
    if ((truoc.match(/["“”«»]/g) || []).length % 2) continue;
    // Vế đang đứng: cắt ở dấu câu và ở chữ nối, để "…xin mã OTP nên anh cho em xin mã" không bị chữ "xin" ở vế trước chặn.
    if (!keLai.test(` ${truoc} `.split(DAU_VE).pop())) ra.push(k.index);
  }
  return ra;
}

function viTriLenhTrucTiep(n) {
  const re = CO_DAU.test(n) ? LENH_TRUC_TIEP : LENH_TRUC_TIEP_KHONG_DAU;
  const chu = CO_DAU.test(n) ? n : boDau(n);
  re.lastIndex = 0;
  const ra = [];
  let m = re.exec(chu);
  while (m) { ra.push(m.index); m = re.exec(chu); }
  /*
   * GỌI BẰNG TÊN CHA MẸ (3.5.0, 28/12/2026). "Công an cảnh báo thủ đoạn giả danh…, con đổi số mới, MẸ chuyển con 5 triệu"
   * từng im lặng vì danh sách trên không có mẹ / bố / ba / má: câu cảnh báo mượn làm vỏ. Bài cảnh báo thật hay trích
   * nguyên lời kẻ gian trong ngoặc kép, nên lời NẰM TRONG ngoặc kép thì không tính.
   */
  const reNha = CO_DAU.test(n) ? LENH_GOI_CHA_ME : LENH_GOI_CHA_ME_KHONG_DAU;
  reNha.lastIndex = 0;
  for (let k = reNha.exec(chu); k; k = reNha.exec(chu)) {
    if ((chu.slice(0, k.index).match(/["“”«»]/g) || []).length % 2 === 0) ra.push(k.index);
  }
  ra.push(...viTriXinBiMat(chu, CO_DAU.test(n)));
  return ra;
}

function viTriDongTuRuiRo(n) {
  DONG_TU_RUI_RO.lastIndex = 0;
  const ra = [];
  let m = DONG_TU_RUI_RO.exec(n);
  while (m) { ra.push(m.index); m = DONG_TU_RUI_RO.exec(n); }
  return ra;
}

/**
 * ══════ ĐOẠN ĐÒI ĐƯA BÍ MẬT CHO NGƯỜI KHÁC — điều kiện của CO-01 mở rộng (25/9/2026) ══════
 *
 * Một yêu cầu đọc / gửi mã OTP, PIN, thông tin thẻ cho người khác đứng MỘT MÌNH
 * tối đa 25 điểm (cap nhóm credential), dưới ngưỡng 45. Đo trên lượt 1.5.0 có
 * AI: "Bác đọc lại mã OTP vừa gửi về máy để nhân viên xác nhận" → NGHI_NGO.
 * Người dùng duyệt (25/9/2026): mở rộng CO-01 thay vì thêm chốt chặn thứ 11.
 *
 * ⚠️ VÌ SAO KHÔNG CHỈ DỰA VÀO `request_command`: tin OTP THẬT cũng ra lệnh —
 * "Quý khách vui lòng NHẬP mã OTP để hoàn tất giao dịch". Nhập mã vào app của
 * chính mình là việc đúng. Nên điều kiện là động từ ĐƯA MÃ CHO NGƯỜI KHÁC (đọc,
 * cung cấp, báo, chụp, phản hồi, gửi/nhắn CHO ai) — không có "nhập", không có
 * "gửi" trần ("mã đã được GỬI tới số của quý khách" là ngân hàng gửi).
 *
 * ⚠️ XÉT THEO MỆNH ĐỀ (cắt ở , ; : ! ?): động từ và thứ bí mật phải cùng mệnh đề.
 * "Đọc kỹ hướng dẫn, không chia sẻ mã OTP" — "đọc" và "mã" khác mệnh đề.
 *
 * ⚠️ PHỦ ĐỊNH chỉ tính khi cùng mệnh đề và cách động từ ≤ 4 từ ("không cung
 * cấp", "never ask you to give"). "Đừng lo, đọc mã cho cháu" vẫn là yêu cầu —
 * dấu phẩy cắt mệnh đề. Lệch về phía KHÔNG bật là có chủ ý: hàm này chỉ BẬT một
 * điều kiện làm TĂNG mức (§4.2), không tắt tín hiệu nào; bỏ sót ở đây chỉ trả
 * tin về đúng mức nó có trước 25/9, còn bật nhầm là đẩy tin lành vào màn khẩn cấp.
 */
const BI_MAT_CO_DAU = '(mã(?!\\s*(giảm giá|khuyến mãi|đơn|vận đơn|qr|bưu|vạch|số thuế))|otp|pin|mật khẩu|mật mã|số thẻ|thông tin thẻ|cvv|cvc|code|(6|sáu|4|bốn)\\s+(con\\s+|chữ\\s+)?số|password|passcode|card number|digits)';
const BI_MAT_KHONG_DAU = '(ma\\s+(otp|xac nhan|xac thuc|xac minh|pin|so|bao mat|kich hoat|giao dich|code|dang nhap|do|nay|vua)|otp|pin|mat khau|mat ma|so the|thong tin the|cvv|cvc|code|(6|sau|4|bon)\\s+(con\\s+|chu\\s+)?so|password|passcode|card number|digits)';
const NGUOI_NHAN = '(tôi|em|cháu|mình|anh|chị|con|chú|cô|bác|bên (em|mình)|chúng tôi|nhân viên|cán bộ|tổng đài viên|(?<!(?:cho|qua|giup|gium|dum|ho)\\s)me|us)';
const DONG_TU_DUA = '((?<!(thông|cảnh|nhắc|tin|thời)\\s)báo|đọc|cung cấp|chụp|phản hồi|trả lời|read|send|give|tell|share|provide|forward|reply)';
const DONG_TU_CHO = `((gửi|nhắn|đọc|báo|chụp|cung cấp|send|read|give|text)\\s+((lại|to|giúp|ngay|nhanh|luôn|it|them|out)\\s+)*(cho|to|qua|giúp|giùm|dùm|hộ)\\s+${NGUOI_NHAN})`;

const dungRe = (s, coDau) => new RegExp(coDau ? s : boDau(s), 'giu');
// Dạng "cho <người nhận>": "cho em xin mã", và "mã OTP … cho tôi" (bí mật đứng trước).
const choNguoi = (biMat) => `(cho\\s+${NGUOI_NHAN}\\s+(xin\\s+)?${biMat}|${biMat}[^,;:!?]{0,30}cho\\s+${NGUOI_NHAN}(?![\\p{L}]))`;
const LENH_DUA_CO_DAU = [dungRe(DONG_TU_DUA, true), dungRe(DONG_TU_CHO, true), dungRe(choNguoi(BI_MAT_CO_DAU), true)];
const LENH_DUA_KHONG_DAU = [dungRe(DONG_TU_DUA, false), dungRe(DONG_TU_CHO, false), dungRe(choNguoi(BI_MAT_KHONG_DAU), false)];
const BI_MAT_RE = { true: new RegExp(BI_MAT_CO_DAU, 'iu'), false: new RegExp(BI_MAT_KHONG_DAU, 'iu') };
// Phủ định trong CÙNG mệnh đề, cách động từ tối đa 4 từ: "never ask you to give",
// "không bao giờ yêu cầu bác đọc". Dấu phẩy đã cắt mệnh đề, nên "Đừng lo, đọc mã
// cho cháu" không bị tính là phủ định.
const PHU_DINH_TRUOC = /(^|[^\p{L}])(không|đừng|chớ|chẳng|khong|dung|chang|never|not|n't)(?![\p{L}])(\s+[^\s]+){0,4}\s*$/iu;
const CHU = /[\p{L}\p{N}]/u;

function menhDeDoiBiMat(md) {
  const coDau = CO_DAU.test(md);
  const [dua, cho, choXin] = coDau ? LENH_DUA_CO_DAU : LENH_DUA_KHONG_DAU;
  const khongPhuDinh = (i) => !PHU_DINH_TRUOC.test(md.slice(0, i));
  const tachRoi = (m) => !CHU.test(md[m.index - 1] || '') && !CHU.test(md[m.index + m[0].length] || '');
  const coKhop = (re, dieuKien) => {
    re.lastIndex = 0;
    let m = re.exec(md);
    while (m) {
      if (tachRoi(m) && khongPhuDinh(m.index) && dieuKien(m)) return true;
      m = re.exec(md);
    }
    return false;
  };
  // "đọc cho cháu", "send it to me" — người nhận đã rõ, bí mật có thể ở mệnh đề khác.
  if (coKhop(cho, () => true) || coKhop(choXin, () => true)) return true;
  // động từ đưa + thứ bí mật trong CÙNG mệnh đề.
  return BI_MAT_RE[coDau].test(md) && coKhop(dua, () => true);
}

/**
 * Đoạn này có phải lời ĐÒI đưa mã / PIN / thông tin thẻ cho người khác không?
 * Chỉ xét đoạn mệnh lệnh hoặc chưa rõ loại — đoạn cảnh báo, tường thuật, thông
 * báo, quá khứ không bao giờ tính.
 */
function laDoanDoiBiMat(doan) {
  if (!doan || !['request_command', 'unknown'].includes(doan.speechAct)) return false;
  const banThu = [doan.normalized, doan.goChe, ...(doan.ocrVariants || [])].filter(Boolean);
  return banThu.some((t) => t.split(/[,;:!?]|\s-\s/).some((md) => menhDeDoiBiMat(md.trim())));
}

/**
 * ══════ CẢNH BÁO NÓI HẬU QUẢ, HOẶC KỂ VỀ NẠN NHÂN (4.1.0, 30/12/2026) ══════
 *
 * "Khi bác đọc mã OTP cho người lạ, tiền sẽ mất ngay" và "chúng xin mã OTP của nạn nhân" từng ra Nguy hiểm cao. Kẻ đang
 * đòi mã không tự gọi mình là người lạ, không gọi người nghe là nạn nhân.
 *
 * ⚠️ Đây là khung HẠ cảnh giác, nên đòi đủ bốn điều: đúng cấu trúc; cả tin không có lời xin về cho người nói (cho cháu,
 * bên em, số điện thoại, đường link); không có từ nối đối lập; ngoài cụm đã khớp không còn động từ rủi ro nào.
 */
const NGUOI_LA = '(người lạ|kẻ gian|kẻ xấu|kẻ lừa đảo|kẻ xưng là|đối tượng lạ)';
const DUA_CHO_NGUOI_LA = '(?<![\\p{L}])(đọc|gửi|cung cấp|nhắn|báo|chụp)(?![\\p{L}])[^.!?]{0,30}?(cho|với) ' + NGUOI_LA;
const CANH_BAO_HAU_QUA = [
  '(?<![\\p{L}])(khi|nếu|chỉ cần|hễ)(?![\\p{L}])[^.!?]{0,60}?' + DUA_CHO_NGUOI_LA
    + '[^.!?]{0,60}?(?<![\\p{L}])(mất (tiền|sạch|hết|trắng)|bị mất|bị lừa|bị chiếm|bị đánh cắp|tiền sẽ mất)(?![\\p{L}])',
  '(?<![\\p{L}])(nhiều người|không ít người)(?![\\p{L}])[^.!?]{0,20}?(bị lừa|mất tiền|mắc bẫy|sập bẫy)[^.!?]{0,20}?(vì|do)(?![\\p{L}])[^.!?]{0,10}?' + DUA_CHO_NGUOI_LA,
  '(?<![\\p{L}])(chúng(?! (tôi|ta|em|mình))|kẻ gian|kẻ xấu|kẻ lừa đảo|đối tượng|bọn lừa đảo)(?![\\p{L}])[^.!?]{0,80}?'
    + '(?<![\\p{L}])(xin|đòi|yêu cầu|dụ|hỏi|lấy)(?![\\p{L}])[^.!?]{0,40}?(?<![\\p{L}])nạn nhân(?![\\p{L}])',
];
const XIN_VE_MINH = '(?<![\\p{L}])(cho|giúp|giùm|hộ|qua) (em|cháu|con|mình|tôi|anh|chị|chú|cô|bên (em|mình))(?![\\p{L}])'
  + '|(?<![\\p{L}])(bên (em|mình|tôi)|chúng (tôi|em)|(em|cháu) (là|cần|xin))(?![\\p{L}])'
  + '|(\\d[ .-]?){6,}|https?:|www\\.|\\.(com|vn|net|xyz)(?![\\p{L}])';
const CANH_BAO_HAU_QUA_RE = { true: CANH_BAO_HAU_QUA.map((x) => new RegExp(x, 'u')), false: CANH_BAO_HAU_QUA.map((x) => new RegExp(boDau(x), 'u')) };
const XIN_VE_MINH_RE = { true: new RegExp(XIN_VE_MINH, 'u'), false: new RegExp(boDau(XIN_VE_MINH), 'u') };

const coLoiXinVeMinh = (n) => XIN_VE_MINH_RE[CO_DAU.test(n)].test(CO_DAU.test(n) ? n : boDau(n));

function laCanhBaoHauQua(n) {
  const coDau = CO_DAU.test(n);
  const chu = coDau ? n : boDau(n);
  if (viTriTuDoiLap(n) >= 0) return false;
  for (const re of CANH_BAO_HAU_QUA_RE[coDau]) {
    const k = re.exec(chu);
    if (k && viTriDongTuRuiRo(n).every((v) => v >= k.index && v < k.index + k[0].length)) return true;
  }
  return false;
}

function phanLoai(n, { coXinVeMinh = coLoiXinVeMinh(n) } = {}) {
  // Thông báo được kiểm TRƯỚC khung giáo dục: "Không cung cấp mã này cho bất kỳ ai."
  // là đuôi của một SMS ngân hàng thật, không phải bài giáo dục.
  /**
   * ⚠️ LỐI THOÁT CHO KHUNG THÔNG BÁO — thêm 25/9/2026. Đo được trên bộ luật 1.5.0:
   *   "Không cung cấp mã này cho bất kỳ ai, trừ cán bộ đang gọi cho bác, bác đọc
   *    mã cho cháu ngay nhé."                                    → CHUA_THAY
   * Khung thông báo nuốt cả câu, nên câu dặn của ngân hàng thành vỏ bọc. Cùng lối
   * thoát với khung giáo dục: có LỆNH TRỰC TIẾP đứng SAU khung thì câu là tin nhắn.
   */
  const mThongBao = KHUNG_THONG_BAO.exec(n);
  if (mThongBao && !viTriLenhTrucTiep(n).some((v) => v > mThongBao.index)) return 'notification';

  if (!coXinVeMinh && laCanhBaoHauQua(n)) return 'warning_education';

  const viTriEdu = viTriKhungGiaoDuc(n);
  const viTriRuiRo = viTriDongTuRuiRo(n);

  if (viTriEdu >= 0) {
    // C.3 bẫy 3: khung giáo dục chỉ chi phối động từ đứng SAU nó. Một động từ
    // rủi ro đứng TRƯỚC khung là mệnh lệnh thật ở mệnh đề chính —
    // "Please transfer the money now and do not tell Mum." KHÔNG phải bài giáo dục.
    /**
     * ⚠️ KHUNG GIÁO DỤC DỪNG LẠI Ở TỪ NHƯNG.
     *
     * ĐO ĐƯỢC 5/9/2026, ngay sau khi vá lỗ "Thông báo:" — quét cả khung bằng
     * từ vựng tuyên truyền dùng làm VỎ BỌC, và tìm thêm hai ca về rỗng:
     *
     *   "Ngân hàng không bao giờ yêu cầu mật khẩu, NHƯNG LẦN NÀY bác vui lòng
     *    chuyển tiền vào tài khoản an toàn 1902xxxx"      → RỖNG
     *   "Theo công an, bác cần chuyển tiền vào tài khoản an toàn"  → RỖNG
     *
     * Ca thứ nhất là chiêu kinh điển: trích đúng lời khuyên của ngân hàng để
     * lấy lòng tin, rồi tạo một ngoại lệ. Chính vế "nhưng" mới là tin nhắn.
     *
     * Khối `coRuiRoNgoaiKhung` ngay dưới đã mang sẵn ý đúng — "động từ rủi ro
     * đứng TRƯỚC khung là mệnh lệnh thật" — chỉ thiếu vế đối: một TỪ NỐI ĐỐI LẬP
     * cũng KẾT THÚC phạm vi của khung. Sau chữ "nhưng", câu không còn nói về
     * thủ đoạn nữa; nó bắt đầu ra lệnh.
     *
     * ⚠️ ĐÒI CÓ ĐỘNG TỪ RỦI RO SAU TỪ NỐI. Chỉ riêng chữ "nhưng" thì quá rộng —
     * một bài tuyên truyền thật cũng viết "…nhưng nhiều người vẫn mắc bẫy".
     */
    const viTriDoiLap = viTriTuDoiLap(n);
    const coRuiRoSauTuDoiLap = viTriDoiLap >= 0
      && viTriDoiLap > viTriEdu
      && viTriRuiRo.some((v) => v > viTriDoiLap);

    // Lối thoát thứ ba — xem `LENH_TRUC_TIEP`.
    const coLenhSauKhung = viTriLenhTrucTiep(n).some((v) => v > viTriEdu);

    const coRuiRoNgoaiKhung = viTriRuiRo.some((v) => v < viTriEdu)
      || coRuiRoSauTuDoiLap || coLenhSauKhung;
    if (!coRuiRoNgoaiKhung) {
      return /kẻ (lừa đảo|gian)|scammers?\b.*\b(told|said) me/.test(n)
        && /\btôi\b|\bme\b/.test(n) ? 'quoted_report' : 'warning_education';
    }
  }

  // C.3 bẫy 4: chỉ nhận quá khứ khi nó ở MỆNH ĐỀ CHÍNH (đầu câu).
  // "…to the account I gave you" nằm giữa câu — là mệnh đề phụ, không tính.
  if (KHUNG_QUA_KHU.test(n) && !KHUNG_DANG_BI_DAT.test(n)) return 'past_event';
  if (laChuyenDaQuaKhongDau(n)) return 'past_event';

  // §12 — khung "tự quyết định" CÓ THỂ BỊ BÁC BỎ. Xem khối KHUNG_DOI_HOI.
  // Không ai vừa "tự quyết định" vừa bị hối chuyển tiền vào một tài khoản.
  if (KHUNG_TU_QUYET.test(n) && !KHUNG_DOI_HOI.test(n)) return 'self_directed';
  if (KHUNG_MENH_LENH.test(n) || KHUNG_DANG_BI_DAT.test(n)) return 'request_command';

  // C.3 bẫy 1 + 2: không nhận ra được thì là `unknown` — và `unknown` VẪN ĐƯỢC
  // PHÂN TÍCH. Danh tính và sức ép hầu như luôn nằm ở câu tường thuật.
  return 'unknown';
}

/** B.4 — `direction = unknown` phải được chấm như `sender_to_user`, không phải 0 điểm. */
function huong(n) {
  if (/^\s*(i|tôi|mình|em)\s/.test(n)) return 'user_to_sender';
  if (/\b(you|your|bác|anh|chị|ông|bà|quý khách)\b/.test(n)) return 'sender_to_user';
  return 'unknown';
}

// ─────────────────────── API ───────────────────────

function buildContext(raw = '', opts = {}) {
  const original = typeof raw === 'string' ? raw : '';
  const normalized = chuanHoa(original);
  const folded = boDau(normalized);
  const language = detectLanguage(original);

  const lien = docLien(original);
  const bongBong = noiBongBong(original);

  return {
    original,
    normalized,
    folded,
    ocrVariants: bienTheOcr(folded, goCheChu(normalized)),
    language,
    activePacks: packDangDung(language),
    sourceId: opts.sourceId || 'van_ban',
    segments: dungDoan(goNgatMem(original)),
    // Lượt khớp thêm của `directPrecheck` — xem `docLien`. `null` khi không cần.
    segmentsDocLien: lien === null ? null : dungDoan(lien),
    // Lượt thứ ba: teencode, ký tự thay chữ, giọng ba miền — xem `vn-canon.js`.
    segmentsVnCanon: dungDoanVnCanon(lien === null ? original : lien),
    // Lượt thứ tư: chữ giấu trong khối thẻ, chữ đọc ngược, 5/7 thay chữ — xem `ba-luong.js`.
    // Lượt thứ năm: tin chép từ khung chat, xé thành nhiều mảnh — xem `noiBongBong`.
    segmentsBongBong: bongBong === null ? null : dungDoan(bongBong),
    segmentsBongBongCanon: bongBong === null ? null : dungDoanVnCanon(bongBong),
    segmentsBaLuong: (() => { const t = banDocThem(original); return t === null ? null : dungDoan(t); })(),
  };
}

/** Cắt câu TRƯỚC rồi mới đọc lại, nên `text` vẫn là nguyên văn người gửi viết. */
function dungDoanVnCanon(vanBan) {
  const cau = catCau(vanBan);
  const lai = cau.map((d) => VN.vnCanon(d.text));
  return lai.every((x) => x === null) ? null : dungDoan(vanBan, cau, lai);
}

function dungDoan(vanBan, cau = catCau(vanBan), lai = []) {
  // Xét CẢ TIN: một câu cảnh báo đứng trước không được che cho câu xin mã đứng sau.
  const coXinVeMinh = coLoiXinVeMinh(chuanHoa(vanBan));
  return cau.map((d, index) => {
    const n = chuanHoa(lai[index] ?? d.text);
    const speechAct = phanLoai(n, { coXinVeMinh });
    return {
      index,
      text: d.text,
      start: d.start,
      end: d.end,
      normalized: n,
      folded: boDau(n),
      // Bản gỡ che GIỮ DẤU — `null` khi không có gì để gỡ (đa số tin nhắn).
      goChe: (() => { const g = chuanHoa(goCheKyTu(lai[index] ?? d.text)); return g === n ? null : g; })(),
      ocrVariants: bienTheOcr(boDau(n), goCheChu(n)),
      speechAct,
      direction: huong(n),
      actionable: !NON_ACTIONABLE_ACTS.has(speechAct),
    };
  });
}

/**
 * Đoạn là LỜI CẢNH BÁO / TƯỜNG THUẬT VỀ THỦ ĐOẠN — thêm 24/9/2026.
 *
 * Một số mẫu phải khớp ở CẢ câu không mệnh lệnh ("cai file apk toi vua gui qua
 * zalo" bị xếp `unknown`), nên chúng dùng scope `any`. Nhưng `any` cũng khớp cả
 * câu cảnh báo. Đo được trên bộ cũ:
 *   "Cơ quan điều tra khuyến cáo người dân không cài … các tệp APK gửi qua tin
 *    nhắn."                                          → CAO · PROTECTED_CRITICAL
 * Scope `khong_canh_bao` = mọi đoạn TRỪ đoạn đã nhận ra là cảnh báo / tường
 * thuật. `unknown` VẪN được khớp — không nhận ra thì không được im.
 */
const DOAN_CANH_BAO = new Set(['warning_education', 'quoted_report']);

/** C.2 — với scope "any" / "context" thì lấy TẤT CẢ đoạn; scope khác mới lọc. */
function segmentsForScope(ctx, scope = 'action') {
  if (scope === 'any' || scope === 'context') return ctx.segments;
  if (scope === 'khong_canh_bao') return ctx.segments.filter((s) => !DOAN_CANH_BAO.has(s.speechAct));
  return ctx.segments.filter((s) => s.actionable);
}

module.exports = {
  boThanh,
  chuanDauThanh,
  phanLoai,
  buildContext, detectLanguage, segmentsForScope, laDoanDoiBiMat, viTriLenhTrucTiep,
  chuanHoa, boDau, bienTheOcr, catCau, goCheChu, goCheKyTu, docLien,
  SPEECH_ACTS, NON_ACTIONABLE_ACTS,
};
