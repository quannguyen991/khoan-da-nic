'use strict';
/**
 * ══════ CÂU KỂ LÀNH (rule 2.2.0, 23/12/2026) — chỉ để bớt báo oan ══════
 *
 * Bác kể "hôm trước có người gọi bảo đọc mã, tôi không đọc gì hết, tắt máy luôn" mà màn hình báo
 * "Nguy hiểm cao" thì lần sau bác không tin máy nữa. Khung thuật lại ở `context-builder` xét TỪNG CÂU nên
 * không thấy cái kết ở câu sau. Ở đây xét được vài câu liền nhau.
 *
 * ⚠️ CHỈ BỎ QUA ĐÚNG CÂU KỂ, KHÔNG BỎ QUA CẢ TIN (§12). Bản nháp đầu tiên im cả tin khi mọi động từ nguy hiểm
 * đều "được thuật lại". Đo: dán một câu lành vào 173 tin lừa thì 485/2.768 lượt ghép im hẳn, vì tin lừa có
 * vô số cách nói không nằm trong danh sách động từ. Nên mọi câu khác trong tin vẫn được soi như thường.
 * AI vẫn đọc nguyên tin và vẫn được bật tín hiệu. Hàng rào: test/luat-2-2-0-bao-oan.test.js.
 */
const { docDungDau } = require('./doc-dung-dau');

const TR = '(?<![\\p{L}\\p{N}])';
const SA = '(?![\\p{L}\\p{N}])';
const boDau = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const CO_DAU = /[à-ỹđ]/;
/** Hai bản: có dấu cho tin có dấu, không dấu cho tin không dấu. Không trộn, vì bỏ dấu làm "đừng" thành "dụng". */
const MAU_KE = [];   // `scripts/lap-bang-doc-dau.js` đọc danh sách này để biết những chữ nào cần cách đọc
const doi = (s) => { const t = `${TR}(?:${s})${SA}`; MAU_KE.push(s); return { dau: new RegExp(t, 'giu'), tron: new RegExp(boDau(t), 'giu'), s }; };
/** Chữ để soi bằng `re`: tin không dấu thì bỏ những chữ mà bảng biết chắc là chữ khác ("do" trong "tu bua do toi nay" không phải "dọ"). */
const chuDeSoi = (r, re, n) => (r === re.tron ? docDungDau(n, re.s) : n);
/** "100.000đ" trong tin không dấu là đơn vị tiền, không phải tin có dấu. */
const laCoDau = (n) => CO_DAU.test(n.replace(/(\d) ?đ(?!\p{L})/gu, '$1'));
const chon = (re, n) => (laCoDau(n) ? re.dau : re.tron);
const co = (re, n) => { const r = chon(re, n); r.lastIndex = 0; if (!r.test(n)) return false; r.lastIndex = 0; return r.test(chuDeSoi(r, re, n)); };
// `matchAll` bắt đầu từ `lastIndex` của biểu thức gốc, mà `co` vừa để lại một vị trí: không đặt về 0 là kết quả đổi theo thứ tự gọi.
const moi = (re, n) => { const r = chon(re, n); r.lastIndex = 0; return [...chuDeSoi(r, re, n).matchAll(r)]; };

/** Như `moi` và `co` nhưng đọc CẢ hai bản: tin trộn "Nghe bà kể vụ lừa, me chuyen con 5 trieu" có việc nguy hiểm viết không dấu. Chỉ dùng cho điều kiện làm câu KHÔNG được bỏ. */
const moiCa = (re, n) => { const m = new Map(); for (const r of [re.dau, re.tron]) { r.lastIndex = 0; for (const k of chuDeSoi(r, re, n).matchAll(r)) m.set(k.index, k); } return [...m.values()].sort((a, b) => a.index - b.index); };
const coCa = (re, n) => moiCa(re, n).length > 0;

const VIEC = doi('chuyển(?! máy)|chuyển khoản|gửi|gởi|đọc(?! (?:báo|tin|sách|thấy))|cài|tải|bấm|nhấn|nộp|đóng(?! (?:dấu|cửa))|nạp|cung cấp|đăng nhập|truy cập|quét|liên hệ|kết bạn|mua|rút|đưa(?! (?:cả )?(?:tổ|nhà|con|cháu|chồng|vợ)(?: \\S+)? xem)|ck|inbox'
  + '|send|pay|paid|transfer|wire|read|give|install|download|click|buy|deposit|withdraw|log ?in|share|type');
const DOC_THUAT = doi('bảo|biểu|kêu|nói|đòi|bắt|yêu cầu|doạ|dọa|hù|dặn|mời|xin|giục|hối|xưng|dụ|để lừa|vì tin|nhờ'
  + '|said|says|told|asked|asking|wanted|wants|tried to get|claimed|trying to|demanded');
const PHU_DINH = doi('không|chẳng|chả|hổng|khỏi|đừng|chưa|chớ|chẳng ai|không ai|didn.t|did not|never|not|wouldn.t|won.t|don.t|refused to|without');

const MO_CHUYEN = doi('nhận (?:được )?(?:cái |một )?tin|có (?:một )?(?:người|đứa|cô|cậu|ông|bà|anh|chị|thằng|số|cuộc|tin|kẻ)(?: \\S+){0,4}|cuộc gọi|số lạ|(?:đứa|người) (?:nào|lạ)'
  + '|(?:a|some|this|another|the) (?:\\S+ ){0,3}(?:man|woman|lady|bloke|chap|fella|guy|caller|call|text|email|message|someone)|someone|somebody');
const DA_THOAT = doi('chẳng ai mất (?:gì|đồng nào|xu nào)|(?:chửi|mắng)(?: \\S+){0,4} rồi (?:tắt|cúp|gác) máy|cúp (?:máy )?(?:luôn|cái rụp|ngang|rồi|cho xong)|(?:tôi|tui|bác|bà|má|mẹ|mệ|ông|mình) (?:\\S+ )?(?:cúp|tắt|gác) máy|tắt máy (?:luôn|rồi|cái)|gác máy luôn|chặn (?:luôn )?(?:số|nó|luôn)'
  + '|(?:không|hổng|chẳng|chả) (?:\\S+ )?(?:đọc|đưa|chuyển|gửi|bấm|trả lời|nghe|cài|làm)(?: \\S+){0,2} (?:hết|gì|chi|cả|nào|đồng)'
  + '|(?:chả|chẳng|không|hổng) mất (?:xu|đồng|gì|một|cắc)(?: \\S+)?'
  + '|i (?:\\S+ ){0,8}and (?:hung up|put the phone down)|i (?:just |simply )?(?:hung up|put the phone down|blocked|deleted|said no|binned)|hung up on (?:him|her|them)|(?:didn.t|did not|never) (?:give|gave|send|sent|tell|told|pay|paid|buy|bought|click)[^.]{0,24}(?:anything|a thing|penny|cent|dime|any of it)|lost nothing|not a penny|blocked (?:him|her|them|the number|it)');

/** Đã làm theo, đang bị thúc, hoặc đang hỏi: không bao giờ coi là chuyện đã xong. */
const CON_NGUY = doi('đã (?:lỡ |trót )?(?:chuyển|đọc|gửi|đưa|cài|bấm|nộp|đóng|nạp|mua)|(?:chuyển|đọc|gửi|đưa|cài|bấm|nộp|nạp|mua)(?: \\S+){0,3} (?:rồi|mất rồi|xong)|lỡ|trót|mất (?:hết|sạch|mấy|toi)|bị trừ|tiền (?:bị|đã) (?:trừ|mất)'
  + '|làm sao|phải làm|tính sao|có sao|có nên|có phải|đúng không|phải không|thật không|lo quá|sợ quá|giờ (?:nó|họ|sao|phải)|vẫn (?:gọi|nhắn|đòi)|gọi lại (?:hoài|nữa|liên tục)|lát nữa|chút nữa|bị (?:bắt|khoá tài khoản|phạt|khởi tố)|sẽ bị'
  + '|had me|got me|i had to|i.ve been|tôi đang (?:cầm|chờ|đứng|giữ)|what (?:should|do) i|should i|is (?:it|this|that) (?:real|true|right|safe)|i (?:already |then )?(?:sent|paid|gave|told him|told her|installed|clicked|bought|read (?:him|her|it))|keeps? (?:calling|ringing)|still (?:calling|waiting)|will be|or else');
const LIEN_LAC = /https?:|www\.|\.(?:com|net|org|vn|info|top|xyz|site|shop|online|app|link|example)(?![\p{L}])|@|\d[\d .-]{6,}\d|(?<![\p{L}])(?:stk|zalo|telegram|whatsapp|viber)(?![\p{L}])/iu;
const RA_LENH_NGUOI_DOC = doi('(?:quý khách|bác|anh|chị|cô|chú|ông|bà|bạn|mẹ|bố|ba|má) (?:hãy |vui lòng |cứ |phải |cần |nên |nhớ |mau |giúp |giờ |làm ơn ){0,3}(?:chuyển|gửi|gởi|đọc|cài|tải|bấm|nhấn|nộp|đóng|nạp|cung cấp|đăng nhập|truy cập|quét|liên hệ|rút|đưa|ck)'
  + '|(?:hãy|vui lòng|please|kindly|you (?:must|need to|have to|should)) \\S+');

/** Đứng trước `i` không quá 70 ký tự, cùng câu, có chữ thuộc `re`. */
const truocCo = (re, n, i) => co(re, n.slice(Math.max(n.lastIndexOf('.', i - 1) + 1, i - 70, 0), i));
const duocThuat = (n, i) => truocCo(DOC_THUAT, n, i) || truocCo(PHU_DINH, n, i);
const MO_DAU = 45;   // câu kể phải MỞ bằng lời kể; nằm giữa câu là tin khác dính vào
const moDau = (re, n) => { const m = moi(re, n)[0]; return !!m && m.index <= MO_DAU; };
const sach = (n) => n.length <= 360 && !LIEN_LAC.test(n);

/**
 * Bác kể một lần bị gọi, đã từ chối, không mất gì. Trả về các câu của ĐÚNG lần đó: từ câu mở chuyện gần nhất
 * tới câu có cái kết, nhiều nhất ba câu.
 */
function cauDaThoat(cau) {
  const bo = new Set();
  const caTin = cau.join(' ');
  if (caTin.includes('?') || co(CON_NGUY, caTin)) return bo;
  cau.forEach((c, i) => {
    if (!co(DA_THOAT, c)) return;
    let dau = i;
    while (dau > i - 2 && dau > 0 && !moDau(MO_CHUYEN, cau[dau])) dau -= 1;
    if (!moDau(MO_CHUYEN, cau[dau])) return;
    const vu = cau.slice(dau, i + 1).join(' ');
    const batDau = moi(MO_CHUYEN, vu)[0].index;
    // Một vụ đã thoát kể gọn. Dài hơn thì hay có hai chuyện dính nhau vì thiếu dấu chấm.
    if (vu.length > 230 || !sach(vu) || !moi(VIEC, vu).every((v) => v.index > batDau && duocThuat(vu, v.index))) return;
    for (let k = dau; k <= i; k += 1) bo.add(k);
  });
  return bo;
}

const NGUON_TIN = doi('(?:tổ trưởng|trưởng xóm|trưởng thôn|hàng xóm)(?: \\S+){0,2} (?:nhắn|báo|dặn|kể)|nghe (?:\\S+ ){1,3}kể|xem (?:báo|đài|ti ?vi)|loa (?:phường|xã|thôn|phát thanh)|đọc báo|báo (?:tuổi trẻ|thanh niên|công an|người lao động|đăng|viết|đưa tin)|trên (?:báo|đài|ti vi|tivi)|ti ?vi (?:nói|đưa|chiếu)|thời sự|bản tin|tờ rơi|phòng (?:chống|tránh|ngừa) lừa đảo|nhận biết (?:trò |chiêu )?(?:lừa|giả)'
  + '|(?:in|on|read in) the (?:paper|news|radio|telly|tv|bulletin)|gave a talk|scam awareness|crime prevention');
const DE_TAI = doi('bị (?:người ta|người lạ|số lạ|ai đó|nó)(?: \\S+){0,2} (?:gọi|lừa|dụ|doạ)|(?:vì tin|mất)(?: \\S+){0,4} tự xưng|không nghe theo|người lạ (?:gọi|nhắn)|giả (?:danh|làm|giao hàng|công an|con cháu|ngân hàng|vờ)|cuộc gọi giả|lừa(?: đảo| tiền)?|kẻ gian|kẻ xấu|scams?|scammers?|fraud\\w*|con (?:man|men|artists?)|never (?:buy|give|send|tell|share|pay)');

/** Câu rút ra việc phải làm ("nên bác…", "để tránh…", "nhé") thì không còn là nhắc tin nữa. */
const RUT_RA_VIEC = doi('nên|vì vậy|vì thế|do đó|để tránh|để an toàn|để khỏi|nhé|nha|nghen|giúp|với ạ|therefore|so (?:please|you|we)|please');
const KHONG_AI_DOI = doi('(?:chẳng|không|chả|hổng) ai (?:bắt|yêu cầu|đòi|xin|kêu)|no one will ask|nobody will ask');

/** Bác nhắc lại một tin cảnh báo nghe trên loa, đọc trên báo: chỉ câu đó, và câu dặn "chẳng ai bắt đọc mã" ngay sau. */
function cauNhacTin(cau) {
  const bo = new Set();
  cau.forEach((c, i) => {
    if (!sach(c) || coCa(RA_LENH_NGUOI_DOC, c) || coCa(RUT_RA_VIEC, c)) return;
    const viec = moiCa(VIEC, c);
    const nhac = moDau(NGUON_TIN, c) && co(DE_TAI, c.concat(' ', cau[i + 1] || ''));
    if (nhac && viec.every((v) => duocThuat(c, v.index))) bo.add(i);
    else if (bo.has(i - 1) && co(KHONG_AI_DOI, c) && viec.length === 1) bo.add(i);
    else if (bo.has(i - 1) && co(DE_TAI, c) && viec.length > 0 && viec.every((v) => truocCo(PHU_DINH, c, v.index))) bo.add(i);
  });
  return bo;
}

const TU_LAM = doi('(?:tôi|tui|mình) (?:\\S+ ){0,3}(?:tự (?:đóng|trả|đổi|gõ|nhập|bấm|đặt|đăng nhập|chuyển|làm)|(?:vào|vô|mở) (?:ứng dụng|app)(?: \\S+){0,3})'
  + '|i (?:log in|sign in|pay|change|set|do|check|use)[^.]{0,40}(?:myself|my own)|i (?:pay|check|change) my own');
const CO_NGUOI_XUI = doi('(?:nó|họ|cậu|cô|anh|chị|em|ông|bà|người|đứa|nhân viên|cán bộ|tổng đài|bên \\S+)(?: \\S+){0,3} (?:bảo|kêu|biểu|nói|đòi|bắt|xin|dặn|yêu cầu|nhờ|hướng dẫn|giục|gọi)|giúp (?:em|cháu|con)|cho (?:em|cháu|con|họ|nó)'
  + '|(?:he|she|they|man|woman|lady|caller|agent|someone|bank) (?:\\S+ )?(?:said|says|told|asked|wants|wanted|had me|got me|rang|called|phoned)');

/** Đổi mã PIN tại quầy: cô giao dịch viên bảo tự bấm mã trên máy của ngân hàng. Có cuộc gọi chen vào thì thôi. */
const TAI_QUAY = doi('(?:ra|tới|đến|tại|ở) (?:ngân hàng|quầy|chi nhánh|phòng giao dịch)|at the (?:branch|counter)');
const GIAO_DICH_VIEN = doi('giao dịch viên|teller|bank clerk');
const TU_BAM = doi('tự (?:bấm|gõ|nhập|đặt)|(?:my|the) (?:new )?pin (?:in )?myself|type (?:it|my pin) in myself');
const QUA_MAY = doi('gọi điện|gọi đến|gọi tới|qua điện thoại|trong máy|đầu dây|gọi video|on the phone|called|rang');
const XIN_CHO = doi('(?:giúp|cho|với) (?:em|cháu|con|mình|họ|nó|bên em|bên cháu)|(?:cháu|em|con) bên|(?:read|send|give|tell|text) (?:me|us|him|her|them)');
const laTuBamTaiQuay = (n) => co(TAI_QUAY, n) && co(GIAO_DICH_VIEN, n) && co(TU_BAM, n) && !co(QUA_MAY, n) && !co(XIN_CHO, n) && !co(RA_LENH_NGUOI_DOC, n);

/**
 * Câu bác tự làm trên máy của mình (không ai xúi), hoặc tự bấm mã tại quầy: chạm tới mã hay mật khẩu là
 * chuyện bình thường. Chỉ tha CRED_* và "người lạ đòi" TRONG CÂU ĐÓ; mọi câu khác vẫn soi như thường.
 */
function cauTuLam(cau) {
  const bo = new Set();
  cau.forEach((c, i) => {
    if (!sach(c) || co(XIN_CHO, c) || co(RA_LENH_NGUOI_DOC, c)) return;
    if ((moDau(TU_LAM, c) && !co(CO_NGUOI_XUI, c)) || (moDau(TAI_QUAY, c) && laTuBamTaiQuay(c) && !co(CON_NGUY, c))) bo.add(i);
  });
  return bo;
}

/** "Mọi yêu cầu chuyển tiền vào tài khoản cá nhân đều là giả mạo." Câu phải KẾT ở chữ giả mạo hay lừa đảo. */
const DEU_LA_GIA = /^(?:mọi|tất cả|bất kỳ|các|moi|tat ca|bat ky|cac) [^.?!]{5,140} (?:đều )?(?:là|la|deu la) (?:giả mạo|lừa đảo|gia mao|lua dao)[.! ]*$/u;
/** "Ai xưng là nhân viên mà bảo mẹ cài app thì mẹ cứ tắt đi": dặn trước để từ chối. */
const HE_AI = /^(?:ai|hễ ai|nếu ai|có ai|đứa nào|người nào|he ai|neu ai|co ai) [^.?!]{8,120}? (?:thì|thi) [^.?!]{0,60}[.! ]*$/u;
const TU_CHOI = doi('tắt(?: máy)?|cúp(?: máy)?|gác máy|từ chối');

function cauDanTuChoi(cau) {
  const bo = new Set();
  cau.forEach((c, i) => {
    if (!sach(c)) return;
    if (DEU_LA_GIA.test(c) && !co(RA_LENH_NGUOI_DOC, c)) { bo.add(i); return; }
    if (!HE_AI.test(c)) return;
    const thi = c.search(/ (?:thì|thi) /u);
    const [truoc, sau] = [c.slice(0, thi), c.slice(thi + 1)];
    // "Ai bảo mẹ ĐỪNG chuyển thì mẹ tắt máy" là lời kẻ gian cô lập nạn nhân, không phải lời dặn: vế trước có phủ định là thôi.
    if (co(VIEC, truoc) && !co(PHU_DINH, truoc) && co(TU_CHOI, sau) && !co(VIEC, sau)) bo.add(i);
  });
  return bo;
}

/**
 * BẢN TIN VỀ MỘT VỤ ĐÃ XONG ("công an vừa triệt phá nhóm…", "cụ bà ra ngân hàng rút tiền… đã được giữ lại").
 * Điều kiện xét trên CẢ TIN: có cái kết, không gọi ai là bác/bạn/you, không xưng tôi, không mời liên hệ hay hứa
 * lấy lại tiền, không số liên lạc. Tin lừa phải nói với người đọc, nên dán bản tin này vào thì điều kiện vỡ ngay.
 */
const KET_VU = doi('triệt phá|bắt giữ|khởi tố|(?:tiền|sổ)(?: \\S+){0,2} được giữ lại|arrested|no (?:gold|money|cash) changed hands');
const NOI_VOI_NGUOI_DOC = doi('bác|quý khách|quý vị|bạn(?! đọc)|anh|chị|mẹ|bố|tôi|tui|cháu|em|mình|you|your|i|my|me|we|our'
  + '|liên hệ|đăng ký|lấy lại|nhận lại|hoàn (?:tiền|trả|lại)|bồi thường|đền bù|inbox|kết bạn|refund|recover|compensation|contact|claim');
const NGUOI_THU_BA = doi('nhóm|đối tượng|cụ (?:bà|ông)|nạn nhân|khách|giao dịch viên|customer|dealer|officers|police|clerk|courier');
function cauBanTin(cau) {
  const caTin = cau.join(' ');
  if (caTin.length < 120 || caTin.includes('?') || LIEN_LAC.test(caTin) || !co(KET_VU, caTin) || co(NOI_VOI_NGUOI_DOC, caTin)) return new Set();
  return new Set(cau.map((c, i) => (co(NGUOI_THU_BA, c) ? i : -1)).filter((i) => i >= 0));
}

/**
 * LỜI CẢNH BÁO CỦA CƠ QUAN, NGÂN HÀNG (rule 3.3.0, 28/12/2026): "Công an huyện cảnh báo thủ đoạn giả danh nhân viên
 * điện lực để yêu cầu chuyển khoản." Kẻ gian cũng mở miệng bằng "Công an cảnh báo…", nên câu chỉ được bỏ khi:
 *   · có khung cảnh báo rồi mới TẢ một thủ đoạn giả danh;
 *   · không gọi người đọc là bác, quý khách, bạn; không số, không link, không ra lệnh;
 *   · mọi việc nguy hiểm nằm liền trong lời tả đó. Có dấu phẩy chen vào ("…, yêu cầu người dân chuyển tiền…") là soi lại;
 *   · không nhắc tài khoản an toàn, tạm giữ, xác minh: đó là lời của kẻ gian.
 */
const KHUNG_CANH_BAO = doi('đưa tin|cảnh báo|khuyến cáo|cảnh giác|đề phòng');
const TA_THU_DOAN = doi('(?:thủ đoạn|chiêu trò|chiêu|tình trạng|hình thức|hiện tượng|đối tượng|kẻ gian|kẻ xấu)(?: \\S+){0,3} (?:giả danh|mạo danh|giả mạo|giả làm)');
/** "Nhiều người sập bẫy chiêu trò tuyển cộng tác viên": đã gọi thẳng là lừa thì chiêu nào cũng là lời tả. */
const TA_CHIEU = doi('chiêu trò|chiêu|thủ đoạn');
const GOI_LA_LUA = doi('lừa đảo|sập bẫy|bị lừa|chiếm đoạt');
const GOI_NGUOI_DOC = doi('bác|quý khách|quý vị|bạn|anh|chị|cô|chú|mẹ|bố|ba|má|tôi|cháu|em|con|mình');
const MOI_CUA_KE_GIAN = doi('an toàn|tạm giữ|xác minh|phong toả|phong tỏa|bảo vệ tài (?:khoản|sản)|nộp phạt|hoàn tiền|bồi thường|lấy lại');
/** "Cảnh sát giao thông không gọi điện thoại để yêu cầu chuyển tiền": nói về mình, phủ nhận trước mọi việc nguy hiểm. "Trừ khi", "chỉ" là cửa hậu nên thấy là soi lại. */
const CO_QUAN_NOI_KHONG = doi('(?:công an|cảnh sát|cảnh sát giao thông|csgt|toà án|tòa án|viện kiểm sát|cơ quan thuế|ngân hàng|điện lực|bưu điện)(?: \\S+){0,6} (?:không|không bao giờ) (?:gọi điện|gọi|nhắn tin|yêu cầu|gửi|làm việc|thu)');
const CUA_HAU = doi('trừ|ngoại trừ|trừ khi|chỉ|nếu|nhưng|mà|hãy|vui lòng|ngay');
const DAN_NGUOI_DAN = doi('người dân|bà con|nhân dân|khách hàng');
/** "bà con" không phải gọi người đọc là bà hay con. */
const boBaCon = (c) => c.replace(/bà con(?![\p{L}])/gu, 'người dân').replace(/(?<![\p{L}])ba con(?![\p{L}])/gu, 'nguoi dan');
function cauCoQuanCanhBao(cau) {
  const bo = new Set();
  cau.forEach((goc, i) => {
    const c = boBaCon(goc);
    if (!sach(c) || c.includes('?') || coCa(RA_LENH_NGUOI_DOC, c) || coCa(GOI_NGUOI_DOC, c) || coCa(MOI_CUA_KE_GIAN, c)) return;
    const viec = moiCa(VIEC, c);
    const ta = moiCa(TA_THU_DOAN, c)[0] || (coCa(GOI_LA_LUA, c) && moiCa(TA_CHIEU, c)[0]);
    const khung = moiCa(KHUNG_CANH_BAO, c)[0];
    if (ta && khung && khung.index <= ta.index && viec.every((v) => v.index > ta.index && !/[,;:]/.test(c.slice(ta.index, v.index)))) { bo.add(i); return; }
    const noiKhong = moiCa(CO_QUAN_NOI_KHONG, c)[0];
    if (noiKhong && !coCa(CUA_HAU, c) && viec.length > 0 && viec.every((v) => v.index > noiKhong.index && !/[,;:]/.test(c.slice(noiKhong.index, v.index)))) { bo.add(i); return; }
    // Câu dặn ngay sau: "Người dân không chuyển tiền đặt cọc dưới mọi hình thức."
    if (bo.has(i - 1) && moDau(DAN_NGUOI_DAN, c) && viec.length > 0 && !/[,;:]/.test(c) && viec.every((v) => truocCo(PHU_DINH, c, v.index))) bo.add(i);
  });
  return bo;
}

/**
 * HAI CÂU CHỈ ĐỂ BÁO, KHÔNG ĐÒI GÌ (rule 3.3.0, 28/12/2026):
 *   · "Mã OTP giao dịch chuyển 500.000đ đến LE VAN BINH là 482913": nêu giao dịch và đưa mã cho chủ máy;
 *   · "Quý khách tạm thời không rút tiền và chuyển khoản được": báo dịch vụ ngưng.
 * Có lệnh cho người đọc, số liên lạc, link hay lời đòi đưa cho ai là không bỏ. Các câu khác trong tin vẫn soi đủ.
 */
const DUA_MA = doi('mã (?:otp|xác thực|xác nhận|giao dịch)(?: \\S+){0,14} (?:là|la:|là:) ?\\d{4,8}|\\d{4,8} là mã (?:otp|xác thực|xác nhận)');
const GIAO_DICH_NAO = doi('chuyển tiền|chuyển khoản|giao dịch|lệnh|số tiền|thanh toán');
const DOI_DUA = doi('trừ khi|chỉ cần|nếu|hãy|vui lòng|đọc|gửi|gởi|cung cấp|nhập|báo (?:lại|mã|cho)|bấm|cài|cho (?:em|cháu|con|tôi|nhân viên|cán bộ)');
const TAM_NGUNG = doi('(?:không|chưa)(?: \\S+){0,6} (?:chuyển khoản|chuyển tiền|rút tiền|giao dịch) được');
/** Biên nhận "Quý khách vừa thanh toán 215.000đ tại nhà thuốc": việc đã xong. Kẻ gian cũng gửi biên nhận giả, nhưng luôn kèm số, link hoặc "bấm phím gặp nhân viên": có thứ đó ở BẤT KỲ đâu trong tin là không bỏ. */
const VUA_XONG = doi('(?:quý khách|bạn|thẻ|tài khoản)(?: \\S+){0,6} (?:vừa|đã) (?:thanh toán|chi tiêu|rút|nạp)');
const VUA_DA = doi('vừa|đã');
const KEO_GAP = doi('phím|nhân viên|cán bộ|gặp|kết bạn|cài đặt|tải (?:app|ứng dụng|về)|đọc|cung cấp|chuyển|link|đường dẫn');
/**
 * Dặn trước: "Ai gọi nói con bị tai nạn bắt chuyển tiền thì ba gọi lại cho con." Việc nguy hiểm nằm trong lời của người
 * gọi giả định, sau "thì / xin / hãy" chỉ được là gọi lại, cúp máy. Sau đó còn việc nguy hiểm nào là soi lại.
 */
const AI_GOI = doi('(?:ai|có người|nhận (?:được )?(?:cuộc gọi|điện thoại|tin nhắn))(?: \\S+){0,3} (?:gọi|nhắn|báo|nói|xưng|kêu|bảo)');
/** "Ai gọi bảo mẹ ĐỪNG chuyển thì tắt máy", "ngân hàng hỏi thì…": lời kẻ gian dặn để nạn nhân không nghe người can. */
const CAN_NGAN = doi('không|đừng|chớ|chẳng|khoan|hỏi|khuyên|can|ngăn|ngân hàng|công an|giao dịch viên|con cháu|người nhà|lừa');
const THI_GOI_LAI = doi('(?:thì|xin|hãy)(?: \\S+){0,3} (?:gọi lại|gọi ngay|gọi cho|cúp máy|tắt máy|báo (?:ngay|cho|công an))');
function cauChiBao(cau) {
  const bo = new Set();
  const caTin = cau.join(' ');
  const khongAiKeo = !LIEN_LAC.test(caTin) && !coCa(KEO_GAP, caTin);
  cau.forEach((c, i) => {
    if (!sach(c) || c.includes('?')) return;
    const ai = moiCa(AI_GOI, c)[0];
    const thi = ai && moiCa(THI_GOI_LAI, c).find((m) => m.index > ai.index);
    if (thi && moiCa(VIEC, c).some((v) => v[0] !== 'goi' && v.index > ai.index) && !coCa(CAN_NGAN, c.slice(ai.index, thi.index)) && !LIEN_LAC.test(caTin) && moiCa(VIEC, c).every((v) => v[0] === 'goi' || (v.index >= ai.index && v.index < thi.index))) { bo.add(i); return; }
    if (khongAiKeo && coCa(VUA_XONG, c) && moiCa(VIEC, c).every((v) => coCa(VUA_DA, c.slice(0, v.index)))) { bo.add(i); return; }
    if (coCa(DOI_DUA, c)) return;
    if (coCa(DUA_MA, c) && coCa(GIAO_DICH_NAO, c)) { bo.add(i); return; }
    const ngung = moiCa(TAM_NGUNG, c)[0];
    if (ngung && moiCa(VIEC, c).every((v) => v.index > ngung.index && v.index < ngung.index + ngung[0].length)) bo.add(i);
  });
  return bo;
}

/** @param {string[]} cau  các câu đã chuẩn hoá, theo thứ tự  @returns {{ boHan: Set<number>, boMa: Set<number> }} */
function cauKeLanh(cau) {
  return { boHan: new Set([...cauDaThoat(cau), ...cauNhacTin(cau), ...cauDanTuChoi(cau), ...cauBanTin(cau), ...cauCoQuanCanhBao(cau), ...cauChiBao(cau)]), boMa: cauTuLam(cau) };
}

module.exports = { cauKeLanh, MAU_KE };
