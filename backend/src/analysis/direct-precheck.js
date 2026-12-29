'use strict';
/**
 * §2B.2 bước 4 — MẪU DETERMINISTIC. CHẠY ĐƯỢC KHI MẤT AI.
 *
 * §6.1 bước 2: bắt critical phrase TRƯỚC khi gọi model.
 * §6.4: direct detector có `source=direct`, `confidence=1.0`,
 *       KHÔNG đi qua ngưỡng LLM.
 *
 * Hàm thuần. Không mạng, không AI.
 */

const {
  segmentsForScope, boDau, chuanDauThanh, boThanh, laDoanDoiBiMat, viTriLenhTrucTiep,
  phanLoai, NON_ACTIONABLE_ACTS,
} = require('./context-builder');
const { layPack } = require('./locale-pack-registry');
const { laTinHieu } = require('./signal-registry');
const { danToiLinkLa, chiCoLinkChinhThuc } = require('./link-la');
const { soiTiengNuocNgoai } = require('./tieng-nuoc-ngoai');
const { soiBangY } = require('./bang-y-viet');
const { chuRoi } = require('./chu-roi');
const { khopNham, nhanBangSoanTin } = require('./khop-nham');
const { docDungDau, traDauChac, banChac } = require('./doc-dung-dau');
const { cauKeLanh } = require('./loi-ke-lanh');

/**
 * Phủ định ở cấp CỤM — hàng rào thứ hai sau speech act.
 * "Bác cứ bình tĩnh, không cần gấp đâu." — cụm `gấp` bị `không cần` phủ định.
 *
 * ⚠️ "chuyển tiền ngay không sẽ bị bắt giữ" KHÔNG phải phủ định: ở đây `không`
 * nghĩa là "nếu không". Nên bỏ qua khi giữa chúng có `sẽ` hoặc dấu phẩy.
 */
/**
 * ⚠️ VIẾT KHÔNG DẤU và so trên bản đã bỏ dấu.
 *
 * Từ khi cue bank chạy được trên tiếng Việt không dấu, hàng rào phủ định cũng
 * phải chạy trên đó — nếu không thì "khong can gap" không được nhận là phủ định
 * và MAN_URGENCY bật oan. Đúng lỗi đối xứng với chuyện cue bank có dấu.
 *
 * Hệ quả tốt: không dấu là ASCII nên `\b` hoạt động đúng.
 */
/**
 * ⚠️⚠️ `cho` ĐÃ BỊ GỠ KHỎI DANH SÁCH NÀY — ĐỪNG THÊM LẠI. ĐO ĐƯỢC 16/8/2026.
 *
 * Nó vốn ở đây để bắt "chớ" (đừng). Nhưng bỏ dấu xong thì **"chớ" và "cho" là
 * cùng một chuỗi** — mà `cho` (giới từ) là một trong những từ phổ biến nhất
 * tiếng Việt, và nó đứng ngay TRƯỚC đích của gần như mọi câu lừa đảo:
 *
 *     "nộp 20tr CHO cục thuế"          → ID_TAX_BENEFIT_IMPERSONATION bị nuốt
 *     "chuyển tiền CHO công an"        → giả danh cơ quan bị nuốt
 *     "đọc mã OTP CHO tôi"             → xin OTP bị nuốt
 *     "chuyển CHO tài khoản này"       → yêu cầu chuyển tiền bị nuốt
 *
 * Người dùng báo: gõ "nộp 20tr cho cục thuế" ra "Chưa thấy dấu hiệu rủi ro".
 * Tín hiệu KHỚP ĐÚNG rồi bị hàng rào phủ định vứt đi — im lặng, không dấu vết.
 *
 * §4.2: "Mọi thứ thông minh thêm vào chỉ được LÀM TĂNG cảnh giác, không bao giờ
 * giảm." Một hàng rào phủ định bắt nhầm là thứ LÀM GIẢM cảnh giác, nên nó phải
 * sai theo hướng ngược lại: thà bỏ sót một câu phủ định thật còn hơn vứt một
 * tín hiệu thật.
 *
 * Cùng bài học với cụm `nhan qua` trong bộ lọc tin tức: **bỏ dấu làm ranh giới
 * ngữ nghĩa biến mất, nên cụm ngắn và phổ biến là bẫy.**
 */
// 30/10/2026: + "yêu cầu / đòi / hỏi" — "Công an không yêu cầu CHUYỂN tiền" là lời dặn của cơ quan; trước đây
// chỉ một từ đứng ngay trước chỗ khớp mới tính là phủ định nên "không yêu cầu chuyển" lọt thành
// FIN_TRANSFER_REQUEST. Chỉ bỏ ĐÚNG cụm bị phủ định: lệnh sau dấu phẩy là một chỗ khớp khác và vẫn nổ.
const PHU_DINH = /(khong|dung|chang|never|do not|cannot)\s*(can|phai|nen|duoc|bao gio|or|call or ask you to)?\s*(yeu cau|doi hoi|doi|hoi|thu|bam vao|tai|chia se|gui|cung cap|install|share|send|pay|demand)?\s*$/;

/**
 * "chớ" vẫn được bắt — nhưng CHỈ trên bản CÒN DẤU, nơi nó khác "cho".
 * Bản đã bỏ dấu thì không phân biệt được, và ta chọn bỏ sót thay vì bắt nhầm.
 */
const PHU_DINH_CO_DAU = /\b(chớ|đừng|chẳng|khỏi)\s*(cần|phải|nên|được)?\s*$/;

const KHONG_PHAI_PHU_DINH = /[,;]|\bse\b|\bthi\b/;

function laPhuDinh(text, viTri) {
  const tho = text.slice(Math.max(0, viTri - 36), viTri);
  const truoc = boDau(tho);

  const mDau = PHU_DINH_CO_DAU.exec(tho);
  if (mDau && !KHONG_PHAI_PHU_DINH.test(truoc.slice(mDau.index))) return true;

  const cuaSo = boDau(text.slice(Math.max(0, viTri - 75), viTri));
  if (/(?:khong bao gio|tuyet doi khong|will never|never share|never demand)[^.;:!?]{0,55}\b(?:thu|tai|bam|chia se|cung cap|install|share|pay|demand|wire|send|or)\b[^.;:!?]{0,30}$/.test(cuaSo)) {
    if (!/\bneu\b[^,;.]{0,30}\b(?:khong|chua|ko)\b/.test(cuaSo)) return true;
  }

  /*
   * 23/12/2026: "Nhà mạng KHÔNG GỌI ĐIỆN YÊU CẦU khách hàng bấm phím hay đọc mã" — lời dặn thật bị báo
   * mức cao vì chữ "không" đứng cách chỗ khớp quá xa. Dấu câu cắt ngang thì không tính nữa.
   */
  if (/\bkhong (?:bao gio )?(?:goi dien|goi|nhan tin|lien he)\b[^.;:!?,]{0,24}\b(?:yeu cau|de nghi|doi)\b[^.;:!?,]{0,60}$/.test(boDau(text.slice(Math.max(0, viTri - 110), viTri)))) return true;

  // 28/12/2026: "we won't ask you to transfer…", "không có chuyện trúng thưởng mà phải nộp phí": lời phủ định đứng xa hơn.
  const xa = boDau(text.slice(Math.max(0, viTri - 90), viTri));
  if (/\b(?:won.?t|will not|will never|never|do not|don.?t) (?:ever )?(?:ask|tell|call|text|contact)(?: \S+){0,2} (?:to|for|asking)\b[^.;:!?]{0,40}$/.test(xa) && !/\b(?:if|unless)\b/.test(xa)) return true;
  if (/\bkhong (?:he )?co (?:chuyen|viec)\b[^.;:!?,]{0,60}$/.test(xa)) return true;

  const m = PHU_DINH.exec(truoc);
  if (!m) return false;
  if (/\bneu\s+(khong|chua|ko)\s*$/.test(truoc.slice(0, m.index + m[0].length))) return false;
  const rong = boDau(text.slice(Math.max(0, viTri - 48), viTri));
  if (/\bneu\b[^,;.]{0,30}\b(khong|chua|ko)\s*(yeu cau|doi hoi|doi|hoi)?\s*$/.test(rong)) return false;
  return !KHONG_PHAI_PHU_DINH.test(truoc.slice(m.index));
}

/**
 * ═════ BỎ DẤU LÀ ĐỂ ĐỌC CHỮ KHÔNG DẤU, KHÔNG PHẢI ĐỂ XOÁ NGHĨA ═════
 *
 * Đo 19/9/2026 — ba câu LÀNH, viết đủ dấu, đều nổ MAN_URGENCY:
 *
 *   "Hẹn gặp bác ngày mai ở nhà con nhé."        → [gặp → "gap" ≡ gấp]
 *   "Bác nhớ mang theo khăn và mũ khi đi chơi."    → [khăn → "khan" ≡ khẩn]
 *   "Cuộc họp tại nhà văn hoá ngày 20 tháng 9."  → [ngày → "ngay"]
 *
 * Bỏ dấu làm nhiều từ khác hẳn nhau sập vào cùng một chuỗi: gặp/gấp, khăn/khẩn,
 * ngày/ngay, tại/tải, chuyện/chuyển. Tiếng Việt có sáu thanh điệu; bỏ dấu là
 * mất sáu đường phân biệt cùng một lúc.
 *
 * NHƯNG KHÔNG ĐƯỢC BỎT PHẦN BỎT DẤU. SMS lừa đảo ở Việt Nam viết không dấu là
 * chuyện thường — đo được "Bac chuyen het tien sang tai khoan an toan cua Bo
 * Cong an ngay" chỉ 7 điểm nếu không bỏ dấu, bản có dấu 61 điểm.
 *
 * LẮT RẤT HẬP: bản bỏ dấu chỉ dùng để đọc CHỮ KHÔNG CÓ DẤU. Một khớp trên bản
 * bỏ dấu chỉ được tính khi ĐOẠN CHỮ TƯƠNG ỨNG trong bản còn dấu cũng không mang
 * dấu. Người viết "gặp" đã tự nói rằng họ không viết "gấp".
 *
 * ⚠️ XÉT THEO ĐOẠN KHỚP, KHÔNG THEO CẢ CÂU. Tin trộn nửa có dấu nửa không là ca
 * thật: "Bác chuyển tiền gap giup con" — đoạn "gap" vẫn không dấu nên vẫn tính.
 * Và vì thế phép quét phải duyệt MỌI lượt khớp chứ không dừng ở lượt đầu: câu
 * "Hẹn gặp bác, chuyen tien gap di" có "gap" giả đứng trước "gap" thật.
 *
 * ⚠️ KHÔNG ĐỤNG VÀO NHÁNH NÀO KHÔNG ĐỒNG CHỈ SỐ. `boDau` giữ nguyên số ký tự
 * nên bản bỏ dấu đồng chỉ số với bản còn dấu. Biến thể OCR thì không ("rn" → "m"
 * làm ngắn chuỗi), nên nhánh đó giữ nguyên cách cũ — thà giữ một báo động giả
 * hiếm còn hơn tự đổi chỉ số rồi cắt nhầm một tín hiệu thật (§4.2).
 */
/**
 * ═════ `\b` CỦA JS KHÔNG BIẾT CHỮ CÓ DẤU LÀ CHỮ ═════
 *
 * Không có cờ `u`, `\w` của JS chỉ là `[A-Za-z0-9_]`. Nên "ẻ" là KÝ TỰ KHÔNG
 * PHẢI CHỮ, và giữa "sẻ" với khoảng trắng đằng sau KHÔNG CÓ ranh giới từ nào cả.
 *
 * Hậu quả đo được 19/9/2026: mẫu `(chia sẻ|bật)\b[^.]{0,16}màn hình\b…` KHÔNG
 * BAO GIỜ khớp được câu có dấu "chia sẻ màn hình khi đang đăng nhập ngân hàng".
 * Nó sống được tới hôm nay là nhờ nhánh BỎ DẤU: "chia se\b" thì `e` lại là `\w`
 * nên ranh giới xuất hiện trở lại. Một lỗi thầm lặng đúng kiểu §4.3: không ai
 * thấy gì hỏng, chỉ thấy "chưa thấy dấu hiệu".
 *
 * Nên ranh giới từ phải được viết lại bằng chính bộ chữ tiếng Việt. Không dùng
 * cờ `u` + `\p{L}`: cờ `u` siết chặt cú pháp escape, và hơn sáu trăm mẫu trong pack
 * đang viết theo cú pháp cũ — đổi cờ là đổi ý nghĩa của cả sáu trăm cái một lượt.
 */
const CHU_VN = 'A-Za-z0-9_'
  + '\u00c0-\u00c3\u00c8-\u00ca\u00cc\u00cd\u00d2-\u00d5\u00d9\u00da\u00dd'
  + '\u00e0-\u00e3\u00e8-\u00ea\u00ec\u00ed\u00f2-\u00f5\u00f9\u00fa\u00fd'
  + '\u0102\u0103\u0110\u0111\u0128\u0129\u0168\u0169\u01a0\u01a1\u01af\u01b0'
  + '\u1ea0-\u1ef9';

/** `\b` tương đương, nhưng biết chữ tiếng Việt cũng là chữ. */
const RANH_GIOI = '(?:(?<=[' + CHU_VN + '])(?![' + CHU_VN + '])'
  + '|(?<![' + CHU_VN + '])(?=[' + CHU_VN + ']))';

/**
 * ═════ ĐƯỢC PHÉP THIẾU DẤU THANH, KHÔNG ĐƯỢC ĐỔI DẤU THANH ═════
 *
 * Nhánh bỏ dấu cũ gộp hai việc rất khác nhau làm một:
 *
 *   ✓ người viết THIẾU dấu — "phi xu ly" cho mẫu "phí xử lý". Phải bắt.
 *   ✗ người viết dấu KHÁC  — "mua hộ bác" cho mẫu "mua…bạc". Không được bắt.
 *
 * Hai ca đó giống hệt nhau sau khi bỏ dấu, nên bộ luật không cách nào chọn đúng.
 * Chỗ phân biệt nằm ở CHIỀU: chữ trong tin được phép THIẾU cái mẫu có, nhưng
 * không được MANG một dấu khác.
 *
 * Nên mỗi chữ có dấu thanh trong mẫu nở ra thành một lớp hai phần tử:
 *
 *   "phí xử lý"  →  "ph[íi] x[ửu]* l[ýy]"      (xử → ử giữ móc, chỉ bỏ thanh)
 *   "mua…bạc"    →  "mua…b[ạa]c"  → "bác" trượt, đúng ý muốn
 *
 * ⚠️ DẤU TẠO CHỮ (ă â ê ô ơ ư đ) KHÔNG NỞ RA. Chúng không phải thanh điệu mà là
 * chữ khác hẳn: gặp/gấp, khăn/khẩn, chứ/chức phân biệt nhau ở đây. Còn người
 * viết KHÔNG DẤU HẲN thì nhánh bỏ dấu lo, và nhánh đó có luật riêng của nó.
 *
 * ⚠️ BIẾT MÌNH ĐANG Ở TRONG `[...]` HAY KHÔNG. Mẫu của pack có lớp ký tự sẵn;
 * nhét thêm `[` vào giữa một lớp là hỏng cả mẫu — trong lớp thì chỉ thêm ký tự.
 */
function mauKhoanThanh(src) {
  let ra = '';
  let trongLop = false;
  for (let i = 0; i < src.length; i += 1) {
    const c = src[i];
    if (c === '\\') { ra += c + (src[i + 1] || ''); i += 1; continue; }
    if (c === '[') { trongLop = true; ra += c; continue; }
    if (c === ']') { trongLop = false; ra += c; continue; }
    const tron = boThanh(c);
    if (tron === c || tron.length !== 1) { ra += c; continue; }
    ra += trongLop ? c + tron : '[' + c + tron + ']';
  }
  return ra;
}

/** Biên dịch một mẫu của pack thành RegExp, đổi `\b` sang ranh giới hiểu dấu. */
function bienDich(src) {
  return new RegExp(String(src).replace(/(^|[^\\])\\b/g, (_, t) => t + RANH_GIOI), 'gi');
}

/**
 * BA BẢN ĐÃ BIÊN DỊCH CỦA MỘT MẪU, giữ lại cho cả tiến trình (23/12/2026).
 *
 * Trước đây mỗi lượt kiểm biên dịch lại toàn bộ ~2.000 mẫu, và `timKhop` biên dịch
 * thêm một lần nữa cho từng đoạn. Mẫu của pack là hằng số nên việc đó thuần là lãng phí.
 * Đo trên 9.964 mẫu: kết quả (nhãn, điểm, mã lý do) không đổi ở mẫu nào.
 */
const DA_BIEN_DICH = new Map();

/**
 * "chớ" BỎ DẤU LÀ "cho" (3.5.0, 28/12/2026). Hơn chục mẫu có vế cấm "(?!không|đừng|chớ)": trên tin không dấu vế đó
 * thành "(?!…|cho)", nên "gui anh can cuoc CHO em" tự thoát. Chỉ bỏ chữ này trong vế CẤM của bản không dấu; bản có dấu
 * giữ nguyên. Chỉ làm mẫu khớp nhiều hơn, không bớt (§4.2).
 */
const boChoTrongVeCam = (src) => String(src).replace(/\(\?![^)]{0,40}?\|chớ(?=[|)])/g, (m) => m.slice(0, -4));

function banDichCuaMau(src) {
  const co = DA_BIEN_DICH.get(src);
  if (co) return co;
  const khongDau = boDau(boChoTrongVeCam(src));
  const ban = {
    re: bienDich(src),
    reDauChuan: bienDich(mauKhoanThanh(chuanDauThanh(src))),
    reKhongDau: khongDau === src ? null : bienDich(khongDau),
  };
  // Từ vựng động (`tu-vung-dong.js`) có thể thêm mẫu lúc chạy: chặn trên để bộ nhớ không phình.
  if (DA_BIEN_DICH.size < 20000) DA_BIEN_DICH.set(src, ban);
  return ban;
}

/** Tin viết không dấu (cho phép lẫn vài chữ có dấu). Tin có dấu thì đã đọc bằng chính chữ của nó. */
function khongDauHan(normalized) {
  const tu = normalized.split(/\s+/).filter((t) => /\p{L}/u.test(t));
  return tu.length > 0 && tu.filter((t) => boDau(t) !== t).length * 5 <= tu.length;
}

/** Câu mở bằng lời cảnh báo rồi tả kẻ xấu. Đường trả dấu chỉ để bắt thêm, nên bỏ qua nó ở đây không làm nhẹ gì so với trước. */
const LOI_CANH_BAO = /^\W*(?:canh bao|canh giac|khuyen cao|luu y)(?![a-z]).{0,40}(?<![a-z])(?:ke (?:xau|gian)|doi tuong|thu doan|chieu tro|tinh trang|toi pham)(?![a-z])/;
/** Chữ phủ định chưa biết chắc cách đọc. "dung" mà bảng biết là "dùng" thì đã mang dấu nên không khớp ở đây. */
const PHU_DINH_MAP_MO = /(?<![\p{L}~])(?:khong|ko|dung|chua|chang|cha)(?![\p{L}~])/u;
const NHO_BAN = new WeakMap();
/**
 * Bản trả dấu của từng câu trong tin không dấu, để mẫu cần dấu soi được. Trả dấu rồi thì khung câu cũng phải hỏi lại:
 * "Canh bao: ke xau gia lam nhan vien dien luc…" là lời cảnh báo, không phải người lạ đang đòi.
 * @returns {Map<object, string>} câu → bản trả dấu; câu không có trong đó thì không đi đường này
 */
function banTraDau(ctx) {
  if (NHO_BAN.has(ctx)) return NHO_BAN.get(ctx);
  const ra = new Map();
  NHO_BAN.set(ctx, ra);
  if (!khongDauHan(ctx.segments.map((s) => s.normalized).join(' '))) return ra;
  const tra = ctx.segments.map((s) => traDauChac(s.folded));
  const { boHan } = cauKeLanh(tra);
  ctx.segments.forEach((s, i) => {
    if (LOI_CANH_BAO.test(s.folded)) return;
    if (tra[i] !== s.folded && !boHan.has(i) && !NON_ACTIONABLE_ACTS.has(phanLoai(tra[i]))) ra.set(s, banChac(s.folded));
  });
  return ra;
}

function khopBoDauDungCho(normalized, chuoi, start, end) {
  if (chuoi.length !== normalized.length) return true;   // không đồng chỉ số: không xét
  /*
   * 21/11/2026 (luật 1.6.5): BỎ QUA CHỖ CHE TRONG NGOẶC VUÔNG. Tin không dấu có chỗ che
   * "[liên kết đã ẩn]" (người dùng tự che, hoặc mẫu báo chí trong `eval/bao-chi`) bị coi là
   * "bỏ dấu đè lên chữ có dấu" chỉ vì chữ trong ngoặc có dấu — "vui long nhan vao [liên kết
   * đã ẩn] de huy" mất cả tín hiệu. Chữ trong ngoặc không phải lời kẻ gian nên không xét.
   */
  /*
   * TIN VIẾT NỬA CÓ DẤU NỬA KHÔNG (28/12/2026): "Bấm vao link de nhan tien hoan". Đa số từ không dấu thì vài từ có dấu
   * không làm cụm khớp thành trùng hợp; bỏ qua là kẻ gian chỉ cần gõ dấu một chữ để thoát.
   */
  const tuCau = normalized.split(/\s+/).filter((t) => /\p{L}/u.test(t));
  if (tuCau.length >= 5 && tuCau.filter((t) => boDau(t) !== t).length * 5 <= tuCau.length) return true;
  const doanGoc = normalized.slice(start, end).replace(/\[[^\]]{0,40}(\]|$)/g, '');
  return boDau(doanGoc) === doanGoc;
}

/**
 * Các bản chữ của một câu, tính một lần cho cả ~2.000 mẫu (29/12/2026: riêng việc tính lại chiếm gần nửa thời gian chấm).
 * WeakMap theo chính đối tượng câu: hết lượt chấm là mất, không giữ tin của ai trong bộ nhớ.
 */
const BAN_CHU = new WeakMap();
function banChu(doan) {
  let b = BAN_CHU.get(doan);
  if (!b) {
    b = {
      thanh: chuanDauThanh(doan.normalized),
      cheThanh: doan.goChe ? chuanDauThanh(doan.goChe) : null,
      cheTron: Boolean(doan.goChe) && boDau(doan.goChe) === doan.goChe,
      ocr: doan.ocrVariants.map((chuoi) => ({ chuoi, tron: boDau(chuoi) === chuoi })),
    };
    BAN_CHU.set(doan, b);
  }
  return b;
}

/**
 * Duyệt MỌI lượt khớp, trả lượt đầu tiên qua được `hopLe`.
 * `exec` một lần chỉ trả lượt đầu — mà lượt đầu có thể là một "gap" do bỏ dấu
 * sinh ra, trong khi "gap" thật nằm ngay sau đó.
 */
function timKhop(chuoi, re, hopLe) {
  const reG = re;          // luôn mang cờ `g` (xem `bienDich`)
  reG.lastIndex = 0;       // regex dùng lại giữa các lượt: phải đặt về đầu
  let m;
  while ((m = reG.exec(chuoi)) !== null) {
    if (m[0].length === 0) { reG.lastIndex += 1; continue; }   // chống vòng lặp vô tận
    if (hopLe(m)) return m;
  }
  return null;
}

/** Khớp bắt đầu GIỮA một từ: "kHUYến cáo" không phải "huỷ", "tHANh toán" không phải "hạn" (28/12/2026). */
const CHU = /\p{L}/u;
const giuaTu = (chuoi, i) => i > 0 && CHU.test(chuoi[i]) && CHU.test(chuoi[i - 1]);

/** C.5 — danh sách tắt vô điều kiện, so trên bản KHÔNG DẤU. */
/**
 * ⚠️ LỐI THOÁT THÊM 25/9/2026 — cụm tắt KHÔNG còn "vô điều kiện" trong cả đoạn.
 *
 * Đo trên bộ luật 1.5.0, chỉ bộ luật:
 *   "Không cung cấp mã này cho bất kỳ ai, trừ cán bộ đang gọi cho bác, bác đọc
 *    mã cho cháu ngay nhé."                         → CHUA_THAY
 * Cụm "khong cung cap ma" tắt CRED_OTP_SHARE cho CẢ câu, nên mở câu bằng lời dặn
 * của ngân hàng là tín hiệu biến mất — đúng thứ §12 gọi là câu thần chú. Cùng
 * hình dạng: "Giao dịch thành công rồi, bác chuyển thêm 5 triệu…".
 *
 * Cụm tắt mất hiệu lực khi SAU nó có lệnh trực tiếp tới người đọc
 * (`viTriLenhTrucTiep`), hoặc — với tín hiệu CRED_* — đoạn có lời đòi đưa mã cho
 * người khác (`laDoanDoiBiMat`). Chỉ làm TĂNG cảnh giác (§4.2): tin OTP thật
 * ("…Khong cung cap ma nay cho bat ky ai, ke ca nhan vien ngan hang") vẫn tắt.
 */
function biTatVoDieuKien(pack, signalId, doan) {
  const cum = pack.suppressors?.[signalId];
  if (!cum) return false;
  const viTri = cum.map((c) => doan.folded.indexOf(c)).filter((i) => i >= 0);
  if (viTri.length === 0) return false;
  const dau = Math.min(...viTri);
  if (viTriLenhTrucTiep(doan.normalized).some((v) => v > dau)) return false;
  if (signalId.startsWith('CRED_') && laDoanDoiBiMat(doan)) return false;
  return true;
}

/** C.4 — hai cơ chế tắt CÓ ĐIỀU KIỆN. Khác hẳn danh sách trên. */
function biTatCoDieuKien(pack, signalId, opts) {
  if (opts?.verifiedChannel && pack.verifiedChannelSuppressed?.includes(signalId)) return true;
  if (opts?.verifiedRelationship && pack.verifiedRelationshipSuppressed?.includes(signalId)) return true;
  return false;
}

/**
 * @param {object} ctx   kết quả buildContext()
 * @param {object} opts  { verifiedChannel, verifiedRelationship }
 * @returns {Array} tín hiệu direct, đã dedup theo canonical SIGNAL_ID
 */
/**
 * CẢ TIN GỘP THÀNH MỘT ĐOẠN (23/12/2026), cho mẫu `toanTin`: "Giường bên kia chỉ bán cho dân.
 * Anh đặt hộ rồi cọc cho họ." Hai vế nằm ở hai câu nên khớp từng câu thì không bao giờ thấy.
 * Bỏ các câu đã nhận ra là lời cảnh báo / thuật lại, y như scope `khong_canh_bao`.
 */
function gopCaTin(ctxDoc, scope = 'khong_canh_bao') {
  const segs = segmentsForScope(ctxDoc, scope);
  if (segs.length < 2) return null;     // một câu thì đoạn thường đã đủ
  const moc = [];
  let normalized = '';
  for (const s of segs) {
    if (normalized) normalized += ' ';
    moc.push([normalized.length, s.index]);
    normalized += s.normalized;
  }
  return { normalized, folded: boDau(normalized), goChe: null, ocrVariants: [], moc };
}

/**
 * MẪU GHÉP Ý (rule 2.0.0, 23/12/2026) — nhiều ý CÙNG CÓ MẶT, không cần đúng thứ tự.
 *
 *   pattern  ý chính, cũng là cụm trả về làm bằng chứng
 *   cung     mỗi ý trong danh sách đều phải có mặt trong cùng đoạn
 *   khong    có ý này thì MẪU NÀY không nổ (không tắt mẫu khác, không hạ mức — §12)
 *   khongCaTin  như `khong` nhưng xét CẢ TIN ("đặt cọc một triệu… lắp xong bác trả" nằm ở hai câu)
 *   canLink  tin phải dẫn tới một link không chính thức
 *   khongLinkThat  bỏ mẫu này khi mọi link trong tin là của nơi chính thức (quảng cáo vay của nhà mạng);
 *            tín hiệu khác vẫn chạy, chỉ cần một link lạ là mẫu nổ lại
 *   daiNhat  tin dài hơn ngần này ký tự thì bỏ qua: mồi là tin ngắn, còn thư công việc dài nói đủ thứ
 *
 * Vì sao: 2.000 mẫu cũ đều là cụm đúng thứ tự. Đo trên tin soạn độc lập, "tài khoản bị khoá,
 * xác minh theo đường dẫn" vẫn im vì người viết đảo hai vế.
 */
const TAM_GHEP = 150;   // các ý phải nằm GẦN nhau: thư dài nói đủ thứ thì ghép bừa là báo oan

/** Ý `src` có nằm trong khoảng [a, b] của đoạn không. Ba bản chữ đồng chỉ số nên cắt chung được. */
function coY(doan, src, canDau, a, b) {
  const { re, reDauChuan, reKhongDau } = banDichCuaMau(src);
  const chu = doan.normalized.slice(a, b);
  if (timKhop(chu, re, () => true)) return true;
  if (timKhop(chuanDauThanh(chu), reDauChuan, () => true)) return true;
  if (canDau || !reKhongDau) return false;
  const tho = boDau(chu);
  if (!timKhop(tho, reKhongDau, () => true)) return false;   // chưa khớp thô thì khỏi tra bảng cách đọc
  const tron = docDungDau(tho, src);
  return !!timKhop(tron, reKhongDau, (k) => khopBoDauDungCho(chu, tron, k.index, k.index + k[0].length));
}

function duY(mau, doan, tu, den) {
  const a = Math.max(0, tu - TAM_GHEP);
  const b = den + TAM_GHEP;
  if (mau.cung && !mau.cung.every((p) => coY(doan, p, mau.canDau, a, b))) return false;
  return !(mau.khong && mau.khong.some((p) => coY(doan, p, mau.canDau, a, b)));
}

/**
 * TIN NHÀ MẠNG THẬT BỊ ĐỌC NHẦM (rule 2.1.0, 23/12/2026). Đo trên 700 tin thật của nhà mạng, ngân hàng:
 * hơn 20 tin "Tặng 20% giá trị thẻ nạp" bị mẫu "nạp … tiền" đọc thành đòi chuyển tiền.
 *
 * Không phải cụm hạ mức (§12): chỉ hai mẫu "nạp" chung chung bỏ qua, và chỉ khi tin khoe % THẺ NẠP,
 * không dẫn link lạ, không có số tài khoản, không đòi mã thẻ. Mọi mẫu khác vẫn chạy.
 */
const KHOE_NAP_THE = /\d+ ?%[^.]{0,40}\b(?:the nap|nap the|nap tien dien thoai|nap dien thoai)\b|\b(?:nap the|nap tien dien thoai|nap dien thoai)\b|\d+ ?%[\s\S]{0,170}\bnap tien vao tai khoan vien thong\b|\b(?:nap the)\b[^.]{0,60}\d+ ?%/;
const DOI_KEM_NAP = /\b(?:stk|so tai khoan|so tk|seri|serial|ma the|doc ma|gui ma|chup|cao the|zalo|coc|gop von|lai suat|hoa hong)\b/;
/** Mời nạp ví, trả hoá đơn trên chính trang của ví: có link, MỌI link đều chính thức, không kèm số tài khoản hay lời đòi mã. */
const MOI_TREN_VI = /\b(?:nap (?:tien|the|ngay)|thanh toan|hoan (?:tien|\d+ ?%))\b/;
const laKhoeNapThe = (folded, coLinkLa, toanLinkThat) => !coLinkLa && !DOI_KEM_NAP.test(folded)
  && (KHOE_NAP_THE.test(folded) || (toanLinkThat && MOI_TREN_VI.test(folded) && !/\d{9,}/.test(folded.replace(/[ .-]/g, ''))));

/** Kéo người đọc sang chỗ riêng, ngoài kênh của nơi chính thức. */
const KEU_RIENG = /\b(?:zalo|telegram|whatsapp|viber|inbox|ib|ket ban|stk|so tai khoan|nhan (?:tin )?(?:cho |rieng )?(?:em|chau|anh|chi|minh))\b|(?<!\d)0[35789]\d{2}[ .]?\d{3}[ .]?\d{3}(?!\d)/;

/**
 * "Ngân hàng nhắn cho mẹ cái mã sáu số": ngân hàng GỬI mã, không ai đòi. Chỉ tính khi cả tin không có động từ đưa mã
 * hay lời đòi nào ("ngân hàng vừa gửi mã, bác đọc giúp cháu" vẫn báo).
 */
const MAY_GUI_MA = /\b(?:ngan hang|may|app|ung dung|he thong) (?:vua |moi |co |da )?(?:nhan|gui|goi)\b/;
const DONG_TU_LAY_MA = /\b(?:doc|cung cap|nhap|dien|chup|dua|noi|bao lai|chuyen lai|gui lai)\b/;

/**
 * Hai chỗ có chữ "chuyển tiền", "gửi tiền" mà không ai đòi tiền người đọc (28/12/2026):
 *   · nêu tên một tính năng: "hạn mức chuyển khoản trong ngày";
 *   · người nhắn tự trả: "em gửi lại tiền", "cháu gửi tiền sau". "Bác gửi lại tiền cho em" thì vẫn tính.
 * Chỉ bỏ LƯỢT KHỚP đó, các chỗ khác trong tin vẫn soi.
 */
const TEN_TINH_NANG = /\b(?:han muc|lich su|tinh nang|chuc nang) $/;
const NGUOI_NHAN_TU_TRA = /\b(?:em|chau|con)(?: se)? $/;
function khongPhaiDoiTien(chuoi, k, coChoKeo) {
  const truoc = boDau(chuoi.slice(Math.max(0, k.index - 24), k.index));
  if (TEN_TINH_NANG.test(truoc)) return true;
  if (coChoKeo || !NGUOI_NHAN_TU_TRA.test(truoc)) return false;
  const sau = boDau(chuoi.slice(k.index, k.index + k[0].length + 12));
  return /^(?:gui|tra)(?: lai)? tien(?: sau)?\b/.test(sau) && /\b(?:lai|sau)\b/.test(sau) && !/\bcho\b|\d/.test(sau);
}

/** Không dấu: "xem tai https://…go.link" là "tại", không phải "tải". Có nêu thứ để cài (app, apk, phần mềm) thì vẫn tính. */
const TAI_LINK = /^tai(?: day)?\s*:?\s*(?:https?:|www)/;
const TEN_THU_CAI = /apk|\bapp\b|ung dung|phan mem|\bcai\b|\bfile\b/;
/** "câu chuyện của anh chàng đồng tính" không phải "chuyển … đồng". */
const CAU_CHUYEN_CUA = /^chuyen cua\b/;

/** Tin CHỈ ĐƯA mã cho chủ máy ("123456 là mã OTP kích hoạt…"), không có lệnh nào bảo đưa mã đi. */
const TIN_MA = /\b\d{4,8} la (?:ma|otp)\b|\bma otp:? ?\d{4,8}\b|\bma (?:otp|kich hoat|xac nhan|xac thuc)[^.]{0,40}\b(?:la|la:) ?\d{4,8}\b/;
const LENH_DUA_MA = /\b(?:doc|gui|nhan|chup|noi|bao) (?:\S+ ){0,4}(?:cho|ve|lai|qua) (?:em|chau|con|anh|chi|toi|minh|ben|so|nhan vien|tong dai)\b/;
const laTinMa = (folded, coLinkLa) => !coLinkLa && TIN_MA.test(folded) && !LENH_DUA_MA.test(folded);

function directPrecheck(ctx, opts = {}) {
  const ra = new Map();
  const toanVanFolded = (ctx.segments || []).map((s) => s.folded || '').join(' ');
  const coLenhDoiOtpToanVan = /\b(?:doc to|doc ma|gui em|gui lai|gui ma|nhap ma|chup gui|cho chau|cho em|gui cho|read me|send me|give me|tell me)\b/.test(toanVanFolded)
    || /https?:\/\//i.test(ctx.raw || toanVanFolded);
  const coCanhBaoOtpToanVan = /(?:se mat tien|mat tien va thong tin|khong cung cap ma otp|khong chia se cho bat ky ai|chi nhap vao ung dung|se mat tai khoan|khuyen cao|canh bao:)\b/.test(toanVanFolded);
  const coLenhTuVanToanVan = /\b(?:inbox ngay|chuyen ngay|chuyen truoc|gui ngay|tai ngay|cai ngay|cai app ngay|bam link|lien he zalo|click here|call now|install now|send now|pay now)\b/.test(toanVanFolded)
    || /https?:\/\//i.test(ctx.raw || toanVanFolded);
  const coKhuyenCaoToanVan = /(?:khuyen cao|tuyet doi khong (?:bam|tai|cai|cung cap|chuyen|chia se)|khong bao gio thu phi|canh giac voi cac fanpage|scam alert:|community safety reminder:|official tax agencies will never)\b/.test(toanVanFolded);

  /*
   * Lượt 1: bản gốc. Lượt 2 (chỉ khi có): BẢN ĐỌC LIỀN — xem `docLien` ở
   * context-builder. Tín hiệu đã bắt ở lượt 1 được `ra.has` giữ nguyên, nên lượt 2
   * chỉ có thể THÊM tín hiệu, không thể bớt (§4.2).
   */
  const coLinkLa = danToiLinkLa(ctx.original, toanVanFolded);
  const chiNhanMa = !DONG_TU_LAY_MA.test(toanVanFolded) && !coLinkLa && !(ctx.segments || []).some(laDoanDoiBiMat);
  // Tin chỉ có link chính thức mà lại kéo sang chỗ riêng ("liên hệ zalo em", số di động) thì link đó là đồ trang trí (28/12/2026).
  const toanLinkThat = chiCoLinkChinhThuc(ctx.original);
  const keuRieng = KEU_RIENG.test(toanVanFolded);
  const khoeNapThe = laKhoeNapThe(toanVanFolded, coLinkLa, toanLinkThat);
  const tinMa = laTinMa(toanVanFolded, coLinkLa);
  const soanTin = nhanBangSoanTin(ctx.original, toanVanFolded, keuRieng);
  const luotDoc = [ctx, ...[ctx.segmentsDocLien, ctx.segmentsVnCanon, ctx.segmentsBaLuong, ctx.segmentsBongBong, ctx.segmentsBongBongCanon].filter(Boolean).map((segments) => ({ ...ctx, segments }))];

  for (const ctxGoc of luotDoc) for (const tenPack of ctx.activePacks) {
    // Câu kể lành (rule 2.2.0): bỏ ĐÚNG câu đó, câu khác vẫn soi. Tin dẫn tới link lạ thì không bỏ câu nào. Xem điều kiện ở `loi-ke-lanh.js`.
    const { boHan, boMa } = cauKeLanh(coLinkLa ? [] : ctxGoc.segments.map((s) => s.normalized));
    const bo = (tap) => (tap.size ? { ...ctxGoc, segments: ctxGoc.segments.filter((_, i) => !tap.has(i)) } : ctxGoc);
    const docThuong = bo(boHan);
    const docMa = boMa.size ? bo(new Set([...boHan, ...boMa])) : docThuong;
    const gop = (c) => ({ ctxDoc: c, caTin: gopCaTin(c), caTinMoiCau: gopCaTin(c, 'any') });   // `any`: cho mẫu tự có hàng rào `khong`
    const banThuong = gop(docThuong);
    const banMa = docMa === docThuong ? banThuong : gop(docMa);
    const pack = layPack(tenPack);
    if (!pack) continue;

    for (const [signalId, mauList] of Object.entries(pack.directPatterns)) {
      if (!laTinHieu(signalId)) continue;                 // tín hiệu lạ: bỏ qua
      if (ra.has(signalId)) continue;                      // dedup: đã bắt rồi
      if (biTatCoDieuKien(pack, signalId, opts)) continue;
      const { ctxDoc, caTin, caTinMoiCau } = signalId.startsWith('CRED_') || signalId === 'MAN_STRANGER_DEMAND' ? banMa : banThuong;

      for (const mau of mauList) {
        if (mau.canLink && !coLinkLa) continue;
        if (mau.khongKhiSoanTin && soanTin) continue;
        if ((mau.khongKhiNapThe && khoeNapThe) || (mau.khongKhiTinMa && tinMa)) continue;
        if (mau.khongCaTin && mau.khongCaTin.some((p) => coY({ normalized: ctx.normalized }, p, false, 0, ctx.normalized.length))) continue;
        if (mau.khongLinkThat && toanLinkThat && !keuRieng) continue;
        if (mau.daiNhat && ctx.normalized.length > mau.daiNhat) continue;
        const { re, reDauChuan, reKhongDau: reBoDau } = banDichCuaMau(mau.pattern);
        // `canDau` (23/12/2026): mẫu quá ngắn để đọc bản bỏ dấu ("bả" → "ba", "liền" → "lien").
        const reKhongDau = mau.canDau ? null : reBoDau;
        /*
         * ĐƯỜNG THỨ HAI: cùng mẫu đó nhưng cả mẫu lẫn văn bản đưa về MỘT LỐI
         * ĐẶT DẤU THANH. Đây mới là chỗ nối "toà án" với "tòa án" — trước đây việc
         * đó do nhánh bỏ dấu gánh hộ, và gánh kèm theo cả gặp/gấp, khăn/khẩn.
         */
        /**
         * ⚠️ TIẾNG VIỆT KHÔNG DẤU LÀ CA THẬT, KHÔNG PHẢI CA HIẾM.
         *
         * SMS lừa đảo ở Việt Nam rất hay viết không dấu. Cue bank có dấu nên
         * chúng trượt sạch: đo được câu "Bac chuyen het tien sang tai khoan an
         * toan cua Bo Cong an ngay" chỉ 7 điểm, trong khi bản có dấu được 61.
         *
         * `boDau()` chỉ gỡ dấu tổ hợp và đổi đ→d — mọi ký tự cú pháp regex đều
         * là ASCII nên không bị đụng tới. Bỏ dấu CẢ MẪU LẪN VĂN BẢN rồi so.
         */
        const gop = mau.scope === 'any' ? caTinMoiCau : caTin;
        const doanList = mau.toanTin && gop ? [gop] : segmentsForScope(ctxDoc, mau.scope);
        if (mau.canLoiKeo && !coLinkLa && !keuRieng) continue;

        let batDuoc = null;
        for (const doan of doanList) {
          if (biTatVoDieuKien(pack, signalId, doan)) continue;
          // Hàng rào ngữ pháp cho SMS cảnh báo OTP ngân hàng/Zalo thật (không có lệnh đòi mã hay URL ở BẤT KỲ đoạn nào)
          if (signalId === 'CRED_OTP_SHARE' && coCanhBaoOtpToanVan && !coLenhDoiOtpToanVan) continue;
          // Hàng rào ngữ pháp cho câu cảnh báo/tuyên truyền chính thức (phủ cả trường hợp tách câu tại ".apk", không tắt nếu bất kỳ đoạn nào có lệnh hành động hay URL)
          if (/^(DEV_INSTALL_APK_UNKNOWN|DEV_REMOTE_CONTROL_APP|FIN_RECOVERY_FEE|ID_RECOVERY_SUPPORT_IMPERSONATION|FIN_GIFT_CARD_PAYMENT|FIN_CRYPTO_TRANSFER)$/.test(signalId) && !mau.quaKhuyenCao && coKhuyenCaoToanVan && !coLenhTuVanToanVan) continue;

          // Khớp trên bản chuẩn hoá trước; nếu trượt thì thử các biến thể OCR.
          const ban = banChu(doan);
          const ungVien = [
            { chuoi: doan.normalized, re, boDauRoi: false },
            { chuoi: ban.thanh, re: reDauChuan, boDauRoi: false },
            ...(mau.canDau && banTraDau(ctxDoc).has(doan) ? [{ chuoi: banTraDau(ctxDoc).get(doan), re: reDauChuan, boDauRoi: false, traDau: true }] : []),
            ...(reKhongDau ? [{ chuoi: doan.folded, re: reKhongDau, boDauRoi: true, docLai: true }] : []),
            // Biến thể còn dấu và mẫu CÓ VẾ LOẠI TRỪ thì phải so bằng mẫu có dấu: đem mẫu bỏ dấu so với "ngay bàn này" thì vế loại trừ "(?! ban)" vô hiệu.
            ...ban.ocr.map(({ chuoi: c, tron }) => (reKhongDau && (tron || !/\(\?<?!/.test(mau.pattern)) ? { chuoi: c, docLai: true, re: reKhongDau, boDauRoi: true, ocr: true } : { chuoi: c, re, boDauRoi: false, ocr: true })),
            /*
             * Bản GỠ CHE GIỮ DẤU (24/9/2026) — xem `goCheKyTu`. Khớp bằng mẫu CÓ
             * DẤU nên không cần chặn "bỏ dấu đè lên chữ có dấu". Bản gỡ che mà
             * không còn chữ có dấu nào thì mới thử thêm mẫu không dấu.
             */
            ...(doan.goChe ? [
              { chuoi: doan.goChe, re, boDauRoi: false },
              { chuoi: ban.cheThanh, re: reDauChuan, boDauRoi: false },
              ...(reKhongDau && ban.cheTron ? [{ chuoi: doan.goChe, re: reKhongDau, boDauRoi: false, docLai: true }] : []),
            ] : []),
          ];
          for (const { chuoi: tho, re: reDung, boDauRoi, ocr, docLai, traDau } of ungVien) {
            // Khớp thô trước cho nhanh, rồi mới tra bảng cách đọc chữ không dấu.
            if (docLai && !timKhop(tho, reDung, () => true)) continue;
            const chuoi = docLai ? docDungDau(tho, mau.pattern) : tho;
            const m = timKhop(chuoi, reDung, (k) => {
              if (giuaTu(chuoi, k.index)) return false;
              if (traDau) {
                // Chữ chưa trả được dấu ("khong", "dung") làm vế loại trừ mất tác dụng: hỏi lại bằng bản bỏ dấu của cả mẫu.
                const het = k.index + k[0].length;
                if (PHU_DINH_MAP_MO.test(chuoi.slice(Math.max(0, k.index - 75), het)) && (laPhuDinh(doan.folded, k.index) || !timKhop(doan.folded, banDichCuaMau(mau.pattern).reKhongDau, (z) => z.index < het && z.index + z[0].length > k.index))) return false;
              }
              /*
               * Cụm này vốn nằm nguyên trong tin thì các bản trên đã xét và loại rồi; bản đọc OCR chỉ đổi chữ XUNG QUANH nó
               * ("ngay 25/12" → "ngay 2s/i2" làm vế loại trừ ngày tháng vô hiệu). Không được tính lại (28/12/2026).
               */
              if (ocr && doan.folded.includes(boDau(k[0]))) return false;
              if (signalId === 'CRED_OTP_SHARE' && chiNhanMa && MAY_GUI_MA.test(boDau(chuoi.slice(Math.max(0, k.index - 24), k.index + 4)))) return false;
              if (signalId === 'FIN_CASH_COURIER' && !coLinkLa && !keuRieng && /\b(?:em|chau|con) gui lai tien$/.test(boDau(k[0]))) return false;
              if (signalId === 'DEV_INSTALL_APK_UNKNOWN' && TAI_LINK.test(k[0]) && !TEN_THU_CAI.test(k[0])) return false;
              if (CAU_CHUYEN_CUA.test(k[0])) return false;
              if (signalId === 'FIN_TRANSFER_REQUEST' && khongPhaiDoiTien(chuoi, k, coLinkLa || keuRieng)) return false;
              if (khopNham(signalId, chuoi, k, { boDauRoi, coChoKeo: coLinkLa || keuRieng, toanVan: toanVanFolded })) return false;
              if (laPhuDinh(chuoi, k.index)) return false;
              if ((mau.cung || mau.khong) && !duY(mau, doan, k.index, k.index + k[0].length)) return false;
              if (boDauRoi && !khopBoDauDungCho(doan.normalized, chuoi, k.index, k.index + k[0].length)) return false;
              return true;
            });
            if (!m) continue;
            batDuoc = {
              quote: m[0],
              start: m.index,
              end: m.index + m[0].length,
              sourceId: ctx.sourceId,
              // Đoạn gộp: trả về câu chứa CHỖ BẮT ĐẦU của cụm khớp.
              segmentIndex: doan.moc ? doan.moc.filter(([a]) => a <= m.index).pop()[1] : doan.index,
            };
            break;
          }
          if (batDuoc) break;
        }

        if (batDuoc) {
          ra.set(signalId, {
            id: signalId,
            state: 'present',
            source: 'direct',
            confidence: 1.0,        // direct KHÔNG đi qua ngưỡng LLM (§6.4)
            evidence: [batDuoc],
          });
          break;
        }
      }
    }
  }

  // Chữ viết rối kèm link lạ: đọc hình dạng, không đọc nghĩa (3.5.0).
  const roi = chuRoi(ctx.original);
  if (roi) ra.set('WEB_OBFUSCATED_TEXT', { id: 'WEB_OBFUSCATED_TEXT', state: 'present', source: 'direct', confidence: 1.0, evidence: [{ ...roi, sourceId: ctx.sourceId, segmentIndex: 0 }] });

  // Tin tiếng nước ngoài: đọc theo bảng ý, chỉ THÊM tín hiệu (3.7.0).
  for (const t of soiTiengNuocNgoai(ctx.original, coLinkLa).tinHieu) if (!ra.has(t.id)) ra.set(t.id, { id: t.id, state: 'present', source: 'direct', confidence: 1.0, evidence: [{ quote: t.quote, start: t.start, end: t.end, sourceId: ctx.sourceId, segmentIndex: 0 }] });
  // Bảng ý tiếng Việt: các ý đứng cùng nhau, chỉ thêm tín hiệu chưa có.
  for (const t of soiBangY(ctx.original, coLinkLa)) if (!ra.has(t.id)) ra.set(t.id, { id: t.id, state: 'present', source: 'direct', confidence: 1.0, evidence: [{ quote: t.quote, start: t.start, end: t.end, sourceId: ctx.sourceId, segmentIndex: 0 }] });

  return [...ra.values()];
}

module.exports = { directPrecheck, laPhuDinh };
