'use strict';
/**
 * VN-CANON v1 — ĐỌC LẠI TIN VIẾT NÉ LỌC, TEENCODE VÀ GIỌNG BA MIỀN (27/12/2026).
 *
 * Đo trước khi viết: "c.ô.n.g a.n", "0TP", ký tự vô hình, chữ Kirin đều ĐÃ bắt được
 * (`goCheKyTu`, `docLien` ở context-builder). Chỗ còn trượt là ba nhóm dưới đây:
 *   "chuyển kho@n vào tài kho@n an toàn"          → Chưa thấy dấu hiệu (17 điểm)
 *   "bác ckhoan vô tk an toàn liền nha"           → Chưa thấy dấu hiệu (0 điểm)
 *   "ch/uy/ển kh/oản vào tài kh/oản an toàn"      → Chưa thấy dấu hiệu (7 điểm)
 *
 * ⚠️ LÀ LƯỢT KHỚP THÊM, KHÔNG THAY BẢN GỐC (§4.2). Repo đã thử thay bản gốc một lần:
 *    recall không đổi mà báo oan tăng 10,1% → 10,8% (xem `goCheChu`).
 * ⚠️ KHÔNG ĐỤNG TỚI ĐƯỜNG LINK, EMAIL, SỐ. Từ nào chứa chúng thì trả nguyên từng ký tự,
 *    nên tra danh sách đen vẫn tra đúng thứ người gửi viết. Có test bất biến.
 * HÀM THUẦN: không mạng, không AI, không đồng hồ.
 */

const VN_CANON_VERSION = '1.1.0';

// Tên miền nhận theo HÌNH DẠNG (chữ không dấu.chữ không dấu), không theo danh sách đuôi: "bit.ly" từng lọt.
const RE_GIU_NGUYEN = /:\/\/|www\.|\p{L}[\p{L}\p{N}._-]*@[\p{L}\p{N}-]+\.\p{L}|[a-z0-9-]{2,}\.[a-z]{2,}(?!\p{L})|\d{5,}/iu;
const RE_AM_TIET = /^(?:ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[bcdghklmnrstvx])?[aeiouy]{1,3}(?:ng|nh|ch|[cmnpt])?$/;
const LEET = { '@': 'a', $: 's', 0: 'o', 1: 'i', 3: 'e', 4: 'a' };

/**
 * Chữ mất dấu VÌ bị thay ký tự ("kho@n" → "khoan"). Chỉ trả dấu cho từ VỪA bị gỡ, không
 * đụng từ người ta viết không dấu thật: "khoan đã" không được thành "khoản đã".
 */
const TRA_DAU = {
  khoan: 'khoản', toan: 'toàn', tai: 'tài', tien: 'tiền', chuyen: 'chuyển', ma: 'mã', mat: 'mật', khau: 'khẩu',
  ngan: 'ngân', hang: 'hàng', bao: 'báo', lua: 'lừa', dao: 'đảo', gap: 'gấp', bat: 'bắt', giam: 'giam', nap: 'nạp', xac: 'xác',
};

/** Cụm nhiều từ: thay TRƯỚC từ đơn. */
const CUM = [
  [/(?<![\p{L}\p{N}])(?:chuyen|chuyển)\s+k(?:hoan|hoản)?(?![\p{L}\p{N}])/giu, 'chuyển khoản'],
  /*
   * "ck" (28/12/2026): vẫn KHÔNG đổi khi đứng một mình vì còn là "chồng" và "chiết khấu". Chỉ đổi khi
   * ngay sau nó là số tiền hoặc tài khoản, và trước nó không phải lời nói về giá.
   */
  [/(?<!(?:giảm|giá|được|còn|trừ|hưởng)\s)(?<![\p{L}\p{N}])ck(?=\s+(?:(?:cho|qua|vào|vô|sang|về|tới)\s+)?(?:\S+\s+){0,2}?(?:\d[\d.,]*\s*(?:k|tr|triệu|củ|đ|đồng|ngàn|nghìn|tỷ|tỉ)|stk|tk|số tài khoản|tài khoản)(?![\p{L}\p{N}]))/giu, 'chuyển khoản'],
  // "đừng cho ai hay" = "đừng cho ai biết"; "ba mạ" = "bố mẹ"; "chuyển lẹ" = "chuyển nhanh".
  [/(?<![\p{L}\p{N}])((?:đừng|không|khỏi|hổng)\s+(?:nói|cho|để|kể)\s+(?:\S+\s+){0,3}?)hay(?![\p{L}\p{N}])/giu, (_, a) => `${a}biết`],
  [/(?<![\p{L}\p{N}])ba\s+mạ(?![\p{L}\p{N}])/giu, 'bố mẹ'],
  [/(?<![\p{L}\p{N}])((?:chuyển|gửi|gởi|nộp|đóng|bấm|nạp)\s+)lẹ(?![\p{L}\p{N}])/giu, (_, a) => `${a}nhanh`],
  [/(?<![\p{L}\p{N}])ck\s*(?:hoan|hoản|khoan|khoản)(?![\p{L}\p{N}])/giu, 'chuyển khoản'],
  // "ba" là số ba, chỉ là "bố" khi đứng sau lời dặn giấu.
  [/(?<![\p{L}\p{N}])(nói|kể|báo|mét)\s+(với\s+|cho\s+)?ba\s*(má|mẹ)?(?![\p{L}\p{N}])/giu, (_, a, b, c) => `${a} ${b || ''}bố${c ? ' mẹ' : ''}`],
  // "liền" = "ngay" ở cuối vế; "liền kề", "nối liền" thì không.
  [/(?<!(?:nối|đất|nhà|gắn|đi)\s)(?<![\p{L}\p{N}])liền(?=\s*(?:nha|nhé|nghe|nghen|đi|cho|giùm|dùm|[,.!?]|$))/giu, 'ngay'],
  [/(?<![\p{L}\p{N}])tui(?=\s+(?:là|bên|ở\s+bên)\s)/giu, 'tôi'],
  [/(?<![\p{L}\p{N}])(?:làm|cho)\s+lẹ(?![\p{L}\p{N}])/giu, 'làm nhanh'],
];

/**
 * Từ đơn. Bỏ mọi từ hai nghĩa hay gặp: "ck" (chồng / chiết khấu), "nh", "k", "ba".
 * ⚠️ ĐÃ THỬ VÀ BỎ "kêu → bảo", "tui → tôi" (27/12/2026): trên 14.664 tin, mỗi từ làm một
 *    tin KỂ CHUYỆN lành bị báo oan ("bị tụi nó giả công an kêu chuyển hết…"). "tui" chỉ
 *    còn được đổi khi đi kèm lời tự xưng — xem `CUM`.
 */
const TU_DON = {
  // teencode
  ckhoan: 'chuyển khoản', chkhoan: 'chuyển khoản', cktien: 'chuyển tiền', stk: 'số tài khoản', tkhoan: 'tài khoản', tk: 'tài khoản',
  mk: 'mật khẩu', mkhau: 'mật khẩu', nhang: 'ngân hàng', dc: 'được', đc: 'được', đk: 'được', vs: 'với', ng: 'người',
  hok: 'không', hông: 'không', hong: 'không', khum: 'không', hem: 'không', hổng: 'không', ibox: 'nhắn tin',
  // giọng miền Nam, miền Trung
  vô: 'vào', dô: 'vào', zô: 'vào', gởi: 'gửi', má: 'mẹ', tía: 'bố', giùm: 'giúp', dùm: 'giúp',
  nghen: 'nhé', nghe: 'nghe', mô: 'đâu', răng: 'sao', chừ: 'bây giờ', mần: 'làm', nớ: 'đó',
};
const RE_TU = /\p{L}+/gu;
const boDau = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

/** "ch/uy/ển" → ghép, chỉ khi ghép lại thành MỘT âm tiết và có mảnh tự nó không đọc được. "anh/chị", "k/h" để yên. */
function ghepManh(tu) {
  return tu.replace(/\p{L}+(?:[/\\*|~^+=]\p{L}+)+/gu, (cum) => {
    const manh = cum.split(/[/\\*|~^+=]/);
    const la = (x) => RE_AM_TIET.test(boDau(x).toLowerCase());
    return la(manh.join('')) && manh.some((x) => !la(x)) ? manh.join('') : cum;
  });
}

function goTu(tu) {
  if (RE_GIU_NGUYEN.test(tu)) return tu;
  // "[c][h][u][y]ển", "t(i)ề(n)": ngoặc ôm một–hai chữ và dính liền chữ khác.
  let t = (tu.match(/[[({][\p{L}@$]{1,2}[\])}]/gu) || []).length && /\p{L}[[({]|[\])}][\p{L}[({]/u.test(tu)
    ? tu.replace(/[[({]([\p{L}@$]{1,2})[\])}]/gu, '$1') : tu;
  t = ghepManh(t);
  // @ và $ kề chữ cái; chữ số thì phải kẹp giữa hai chữ cái ("5tr", "2k", "mp3" để yên).
  const go = t.replace(/(?<=\p{L})[@$](?!\p{N})|[@$](?=\p{L})|(?<=\p{L})[0134](?=\p{L})/gu, (c) => LEET[c]);
  if (go === t) return t;
  return go.replace(RE_TU, (x) => TRA_DAU[x.toLowerCase()] || x);
}

/**
 * @param {string} goc
 * @returns {string|null} bản đọc lại; `null` khi không có gì để đổi (đa số tin nhắn)
 */
function vnCanon(goc) {
  const dau = String(goc);
  // Giữ nguyên khoảng trắng: chỉ đổi từng từ.
  let t = dau.replace(/[^\s]+/gu, goTu);
  // Thay cụm và từ đơn, bỏ qua các từ mang link / email / số dài.
  const manh = t.split(/(\s+)/);
  let dem = '';
  const ra = [];
  const xa = () => {
    if (!dem) return;
    let x = dem;
    for (const [re, thay] of CUM) x = x.replace(re, thay);
    ra.push(x.replace(RE_TU, (w) => (Object.hasOwn(TU_DON, w.toLowerCase()) ? TU_DON[w.toLowerCase()] : w)));
    dem = '';
  };
  for (const m of manh) {
    if (RE_GIU_NGUYEN.test(m)) { xa(); ra.push(m); } else dem += m;
  }
  xa();
  t = ra.join('');
  return t === dau ? null : t;
}

module.exports = { vnCanon, VN_CANON_VERSION, TU_DON };
