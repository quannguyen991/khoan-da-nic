/**
 * TIN LỪA ĐẢO LẤY TỪ BÁO THẬT & CƠ QUAN AN TOÀN MẠNG.
 *
 * ══════════ BỐN LUẬT CHO TỆP NÀY ══════════
 *
 * ① §11 — KHÔNG CẢNH BÁO NÀO ĐƯỢC THIẾU NGUỒN.
 *    Mỗi tin BẮT BUỘC mang tên nguồn (`nguon`) và đường dẫn gốc (`lienKet` /
 *    `sourceUrl`). Tin nào thiếu một trong hai hoặc dùng URL không hợp lệ thì
 *    bị loại, không "tạm hiển thị".
 *
 * ② §4.3 — "KHÔNG LẤY ĐƯỢC TIN" KHÁC "KHÔNG CÓ TIN NÀO".
 *    Mất mạng, báo đổi địa chỉ, đường hầm chết — cả ba đều cho ra danh sách
 *    rỗng. Trả về `[]` trơn là để màn hình nói "hôm nay không có vụ lừa đảo
 *    nào", một câu vừa sai vừa nguy hiểm. Nên phong bì có `chuaLayDuoc` và
 *    frontend PHẢI hiện nó.
 *
 * ③ §12 — KHÔNG QUY KẾT CÁ NHÂN. Ta chỉ chuyển tiếp TIÊU ĐỀ và LIÊN KẾT của
 *    báo / cơ quan cảnh báo. Không tóm tắt lại, không rút ra kết luận, không
 *    ghép tên người vào thủ đoạn. Ai muốn biết chi tiết thì bấm sang nguồn đọc.
 *
 * ④ KHÔNG CHẶN ĐƯỜNG PHÂN TÍCH. Lấy tin chạy nền theo hẹn giờ và có bộ nhớ
 *    đệm trên đĩa. §6.7: không tính năng phụ nào được chặn đường kiểm tin nhắn.
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');

const { boDau } = require('./analysis/context-builder');
const { locBanTin } = require('./ban-tin');

/**
 * Nguồn RSS tiếng Việt — đã dò sống (HTTP 200, RSS hợp lệ).
 *
 * ⚠️ `ten` và `sourceUrl` là một phần của §11: bác phải biết tin này của
 * cơ quan / tờ báo nào. Không để nguồn chết (vd. cand.com.vn trả HTML 302/200
 * không có RSS, khonggianmang.vn lỗi kết nối).
 */
const NGUON = Object.freeze([
  { ten: 'VnExpress', rss: 'https://vnexpress.net/rss/phap-luat.rss', sourceUrl: 'https://vnexpress.net/phap-luat', loai: 'bao_chi' },
  { ten: 'VnExpress Công nghệ', rss: 'https://vnexpress.net/rss/khoa-hoc-cong-nghe.rss', sourceUrl: 'https://vnexpress.net/khoa-hoc-cong-nghe', loai: 'bao_chi' },
  { ten: 'VnExpress Kinh doanh', rss: 'https://vnexpress.net/rss/kinh-doanh.rss', sourceUrl: 'https://vnexpress.net/kinh-doanh', loai: 'bao_chi' },
  { ten: 'Tuổi Trẻ', rss: 'https://tuoitre.vn/rss/phap-luat.rss', sourceUrl: 'https://tuoitre.vn/phap-luat.htm', loai: 'bao_chi' },
  { ten: 'Tuổi Trẻ Nhịp sống số', rss: 'https://tuoitre.vn/rss/nhip-song-so.rss', sourceUrl: 'https://tuoitre.vn/nhip-song-so.htm', loai: 'bao_chi' },
  { ten: 'Tuổi Trẻ Kinh doanh', rss: 'https://tuoitre.vn/rss/kinh-doanh.rss', sourceUrl: 'https://tuoitre.vn/kinh-doanh.htm', loai: 'bao_chi' },
  { ten: 'Người Lao Động (TT)', rss: 'https://tuoitre.vn/nld/rss/phap-luat.rss', sourceUrl: 'https://nld.com.vn/phap-luat.htm', loai: 'bao_chi' },
  { ten: 'Dân Trí', rss: 'https://dantri.com.vn/rss/phap-luat.rss', sourceUrl: 'https://dantri.com.vn/phap-luat.htm', loai: 'bao_chi' },
  { ten: 'Dân Trí Công nghệ', rss: 'https://dantri.com.vn/rss/cong-nghe.rss', sourceUrl: 'https://dantri.com.vn/suc-manh-so.htm', loai: 'bao_chi' },
  { ten: 'Dân Trí Kinh doanh', rss: 'https://dantri.com.vn/rss/kinh-doanh.rss', sourceUrl: 'https://dantri.com.vn/kinh-doanh.htm', loai: 'bao_chi' },
  { ten: 'VietnamNet', rss: 'https://vietnamnet.vn/rss/phap-luat.rss', sourceUrl: 'https://vietnamnet.vn/phap-luat', loai: 'bao_chi' },
  { ten: 'VietnamNet Công nghệ', rss: 'https://vietnamnet.vn/cong-nghe.rss', sourceUrl: 'https://vietnamnet.vn/cong-nghe', loai: 'bao_chi' },
  { ten: 'VietnamNet Kinh doanh', rss: 'https://vietnamnet.vn/kinh-doanh.rss', sourceUrl: 'https://vietnamnet.vn/kinh-doanh', loai: 'bao_chi' },
  { ten: 'Thanh Niên', rss: 'https://thanhnien.vn/rss/thoi-su.rss', sourceUrl: 'https://thanhnien.vn/thoi-su.htm', loai: 'bao_chi' },
  { ten: 'Thanh Niên Công nghệ', rss: 'https://thanhnien.vn/rss/cong-nghe.rss', sourceUrl: 'https://thanhnien.vn/cong-nghe.htm', loai: 'bao_chi' },
  { ten: 'Thanh Niên Kinh tế', rss: 'https://thanhnien.vn/rss/kinh-te.rss', sourceUrl: 'https://thanhnien.vn/kinh-te.htm', loai: 'bao_chi' },
  { ten: 'Báo Chính phủ', rss: 'https://baochinhphu.vn/phap-luat.rss', sourceUrl: 'https://baochinhphu.vn/phap-luat.htm', loai: 'co_quan_nha_nuoc' },
  { ten: 'Báo Chính phủ Kinh tế', rss: 'https://baochinhphu.vn/kinh-te.rss', sourceUrl: 'https://baochinhphu.vn/kinh-te.htm', loai: 'co_quan_nha_nuoc' },
  { ten: 'Báo Tin tức (TTXVN)', rss: 'https://baotintuc.vn/rss/phap-luat.rss', sourceUrl: 'https://baotintuc.vn/phap-luat.htm', loai: 'co_quan_nha_nuoc' },
  { ten: 'Báo Tin tức Công nghệ', rss: 'https://baotintuc.vn/rss/cong-nghe.rss', sourceUrl: 'https://baotintuc.vn/cong-nghe.htm', loai: 'co_quan_nha_nuoc' },
  { ten: 'Báo Tin tức Kinh tế', rss: 'https://baotintuc.vn/rss/kinh-te.rss', sourceUrl: 'https://baotintuc.vn/kinh-te.htm', loai: 'co_quan_nha_nuoc' },
  { ten: 'Nhân Dân', rss: 'https://nhandan.vn/rss/phapluat-1287.rss', sourceUrl: 'https://nhandan.vn/phapluat/', loai: 'co_quan_nha_nuoc' },
  { ten: 'Nhân Dân Kinh tế', rss: 'https://nhandan.vn/rss/kinhte-1185.rss', sourceUrl: 'https://nhandan.vn/kinhte/', loai: 'co_quan_nha_nuoc' },
  { ten: 'Sài Gòn Giải Phóng', rss: 'https://www.sggp.org.vn/rss/phapluat-114.rss', sourceUrl: 'https://www.sggp.org.vn/phapluat/', loai: 'bao_chi' },
  { ten: 'Tiền Phong', rss: 'https://tienphong.vn/rss/phap-luat-12.rss', sourceUrl: 'https://tienphong.vn/phap-luat/', loai: 'bao_chi' },
  { ten: 'ChongLuaDao.vn', rss: 'https://chongluadao.vn/blog/feed/', sourceUrl: 'https://chongluadao.vn/blog/', loai: 'ncsc_cert' },
  { ten: 'VTV', rss: 'https://vtv.vn/rss/phap-luat.rss', sourceUrl: 'https://vtv.vn/phap-luat.htm', loai: 'co_quan_nha_nuoc' },
  { ten: 'VOV', rss: 'https://vov.vn/rss/phap-luat.rss', sourceUrl: 'https://vov.vn/phap-luat', loai: 'co_quan_nha_nuoc' },
  { ten: 'Công an Nhân dân', rss: 'https://cand.vn/rss/home.rss', sourceUrl: 'https://cand.vn', loai: 'co_quan_nha_nuoc' },
  { ten: 'An ninh Thủ đô', rss: 'https://anninhthudo.vn/rss/home.rss', sourceUrl: 'https://anninhthudo.vn', loai: 'bao_chi' },
  { ten: 'Hà Nội Mới', rss: 'https://hanoimoi.vn/rss/phap-luat', sourceUrl: 'https://hanoimoi.vn/phap-luat', loai: 'co_quan_nha_nuoc' },
  { ten: 'Báo Chính phủ Xã hội', rss: 'https://baochinhphu.vn/xa-hoi.rss', sourceUrl: 'https://baochinhphu.vn/xa-hoi.htm', loai: 'co_quan_nha_nuoc' },
  { ten: 'Thanh Niên Pháp luật', rss: 'https://thanhnien.vn/rss/thoi-su/phap-luat.rss', sourceUrl: 'https://thanhnien.vn/thoi-su/phap-luat.htm', loai: 'bao_chi' },
  { ten: 'Thanh Niên Chống tin giả', rss: 'https://thanhnien.vn/rss/thoi-su/chong-tin-gia.rss', sourceUrl: 'https://thanhnien.vn/thoi-su/chong-tin-gia.htm', loai: 'bao_chi' },
  { ten: 'Tuổi Trẻ Công nghệ', rss: 'https://tuoitre.vn/rss/cong-nghe.rss', sourceUrl: 'https://tuoitre.vn/cong-nghe.htm', loai: 'bao_chi' },
  { ten: 'Znews', rss: 'https://znews.vn/rss/phap-luat.rss', sourceUrl: 'https://znews.vn/phap-luat.html', loai: 'bao_chi' },
  { ten: 'VTC News', rss: 'https://vtcnews.vn/rss/phap-luat.rss', sourceUrl: 'https://vtcnews.vn/phap-luat-32.html', loai: 'bao_chi' },
  { ten: 'Soha', rss: 'https://soha.vn/rss/phap-luat.rss', sourceUrl: 'https://soha.vn/phap-luat.htm', loai: 'bao_chi' },
  { ten: 'Sức khoẻ & Đời sống', rss: 'https://suckhoedoisong.vn/phap-luat.rss', sourceUrl: 'https://suckhoedoisong.vn/phap-luat.htm', loai: 'bao_chi' },
  { ten: 'Người Đưa Tin', rss: 'https://www.nguoiduatin.vn/rss/phap-luat.rss', sourceUrl: 'https://www.nguoiduatin.vn/phap-luat.html', loai: 'bao_chi' },
  { ten: 'Đời sống & Pháp luật', rss: 'https://doisongphapluat.com.vn/rss/phap-luat.rss', sourceUrl: 'https://doisongphapluat.com.vn/phap-luat', loai: 'bao_chi' },
  { ten: 'Báo Xây dựng', rss: 'https://baoxaydung.vn/rss/phap-luat.rss', sourceUrl: 'https://baoxaydung.vn/phap-luat.htm', loai: 'bao_chi' },
  { ten: 'Báo Nghệ An', rss: 'https://baonghean.vn/rss/phap-luat', sourceUrl: 'https://baonghean.vn/phap-luat', loai: 'bao_chi' },
  { ten: 'Báo Hải Phòng', rss: 'https://baohaiphong.vn/rss/phap-luat', sourceUrl: 'https://baohaiphong.vn/phap-luat', loai: 'bao_chi' },
]);

/**
 * Lọc tin thật sự về lừa đảo.
 *
 * ⚠️ VIẾT KHÔNG DẤU và so trên bản đã bỏ dấu — tiêu đề báo có dấu, nhưng viết
 * luật không dấu thì một biểu thức bắt được cả hai.
 *
 * ⚠️ ĐỪNG THÊM CỤM QUÁ RỘNG như 'cong an', 'nhan qua', 'bat coc', 'nhan nham', 'bec', 'xkld'
 * đứng một mình — dễ lọt tin đời sống/kỹ thuật không phải lừa đảo.
 */
const LA_TIN_LUA_DAO = new RegExp(`\\b(${[
  'lua dao', 'lua tien', 'chiem doat', 'gia danh', 'mao danh', 'gia mao',
  'lua qua mang', 'lua qua zalo', 'lua qua telegram', 'bay lua', 'chieu tro', 'thu doan', 'sap bay',
  'otp', 'ma xac thuc', 'tai khoan ngan hang', 'chuyen khoan',
  'app gia', 'ung dung gia', 'web gia', 'link la', 'duong link gia', 'fanpage gia mao',
  'sim rac', 'cuoc goi rac', 'tin nhan rac', 'sim farm', 'phone farm',
  'deepfake', 'cuoc goi video gia',
  'viec nhe luong cao', 'tuyen cong tac vien', 'dau tu tai chinh',
  'san thuong mai gia', 'trung thuong', 'san ma giam gia', 'binh chon mau nhi',
  'vneid gia', 'cap nhat vneid', 'phat nguoi gia', 'ma doc', 'chiem quyen dieu khien',
  'sinh trac hoc', 'cap nhat sinh trac hoc', 'chuyen nham tien', 'nhan nham tien',
  'tin nhan nhan nham', 'nhan nham hoi vien', 'khoa sim', 'khoa tai khoan', 'canh bao lua dao',
  'bat coc online', 'gia ship', 'gia shipper', 'quishing', 'ma qr gia', 'qr doc',
  'cham nfc', 'doc trom nfc', 'ma doc nfc', 'trojan nfc',
  'ho tro lay lai tien', 'lay lai tien bi lua', 'thu hoi von',
  'lua tinh cam', 'bay tinh', 'tong tinh',
  'phong ve gia', 've may bay gia', 've concert gia', 'dat phong gia',
  'so huu ky nghi', 'hop dong ky nghi', 'lua dao ky nghi',
  'lua dao xkld', 'xkld gia', 'xuat khau lao dong gia',
  'lua dao bec', 'tan cong bec', 'business email compromise', 'gia mao sep', 'mao danh sep',
  'thu mua tai khoan', 'cho thue tai khoan', 'hack zalo', 'hack facebook', 'chiem doat zalo',
  'app vay tien', 'loa thanh toan', 'vay tien bang icloud', 'khoa icloud',
  'email gia mao', 'du an gia mao', 'clickfix', 'seed phrase',
].join('|')})\\b`, 'i');

/**
 * ═════ NGUỒN TIẾNG ANH — đã dò sống (cơ quan chính phủ / NCSC / CERT + báo an ninh) ═════
 *
 * ⚠️ ĐÃ DÒ VÀ LOẠI: Action Fraud UK (403), Scamwatch AU (404), CISA XML (403),
 * Which? (404), NCSC IE (404). Chỉ giữ nguồn trả 200 hợp lệ.
 */
const NGUON_EN = Object.freeze([
  { ten: 'FTC Consumer Alerts', rss: 'https://consumer.ftc.gov/blog/rss', sourceUrl: 'https://consumer.ftc.gov/consumer-alerts', loai: 'co_quan_nha_nuoc' },
  { ten: 'FTC Consumer Protection', rss: 'https://www.ftc.gov/feeds/press-release-consumer-protection.xml', sourceUrl: 'https://www.ftc.gov/news-events/news/press-releases', loai: 'co_quan_nha_nuoc' },
  { ten: 'US SEC Press Releases', rss: 'https://www.sec.gov/news/pressreleases.rss', sourceUrl: 'https://www.sec.gov/newsroom/press-releases', loai: 'co_quan_nha_nuoc' },
  { ten: 'FBI IC3', rss: 'https://www.ic3.gov/CSA/RSS', sourceUrl: 'https://www.ic3.gov', loai: 'co_quan_nha_nuoc' },
  { ten: 'FBI IC3 Public Alerts', rss: 'https://www.ic3.gov/PSA/RSS', sourceUrl: 'https://www.ic3.gov/PSA', loai: 'co_quan_nha_nuoc' },
  { ten: 'NCSC UK', rss: 'https://www.ncsc.gov.uk/api/1/services/v1/all-rss-feed.xml', sourceUrl: 'https://www.ncsc.gov.uk', loai: 'ncsc_cert' },
  { ten: 'GOV.UK Fraud Alerts', rss: 'https://www.gov.uk/search/news-and-communications.atom?keywords=fraud+scam', sourceUrl: 'https://www.gov.uk/search/news-and-communications?keywords=fraud+scam', loai: 'co_quan_nha_nuoc' },
  { ten: 'ACSC Australia', rss: 'https://www.cyber.gov.au/rss/advisories', sourceUrl: 'https://www.cyber.gov.au', loai: 'ncsc_cert' },
  { ten: 'SANS ISC', rss: 'https://isc.sans.edu/rssfeed.xml', sourceUrl: 'https://isc.sans.edu', loai: 'ncsc_cert' },
  { ten: 'BleepingComputer', rss: 'https://www.bleepingcomputer.com/feed/', sourceUrl: 'https://www.bleepingcomputer.com', loai: 'bao_chi' },
  { ten: 'Krebs on Security', rss: 'https://krebsonsecurity.com/feed/', sourceUrl: 'https://krebsonsecurity.com', loai: 'bao_chi' },
  { ten: 'The Hacker News', rss: 'https://feeds.feedburner.com/TheHackersNews', sourceUrl: 'https://thehackernews.com', loai: 'bao_chi' },
  { ten: 'Dark Reading', rss: 'https://www.darkreading.com/rss.xml', sourceUrl: 'https://www.darkreading.com', loai: 'bao_chi' },
  { ten: 'Schneier on Security', rss: 'https://www.schneier.com/feed/atom/', sourceUrl: 'https://www.schneier.com', loai: 'bao_chi' },
  { ten: 'Troy Hunt', rss: 'https://www.troyhunt.com/rss/', sourceUrl: 'https://www.troyhunt.com', loai: 'bao_chi' },
  { ten: 'KnowBe4 Blog', rss: 'https://blog.knowbe4.com/rss.xml', sourceUrl: 'https://blog.knowbe4.com', loai: 'bao_chi' },
  { ten: 'Malwarebytes Labs', rss: 'https://www.malwarebytes.com/blog/feed/index.xml', sourceUrl: 'https://www.malwarebytes.com/blog', loai: 'bao_chi' },
  { ten: 'Fraud.org', rss: 'https://fraud.org/feed/', sourceUrl: 'https://fraud.org', loai: 'bao_chi' },
  { ten: 'Graham Cluley', rss: 'https://grahamcluley.com/feed/', sourceUrl: 'https://grahamcluley.com', loai: 'bao_chi' },
  { ten: 'Help Net Security', rss: 'https://www.helpnetsecurity.com/feed/', sourceUrl: 'https://www.helpnetsecurity.com', loai: 'bao_chi' },
  { ten: 'Kaspersky Blog', rss: 'https://www.kaspersky.com/blog/feed/', sourceUrl: 'https://www.kaspersky.com/blog/', loai: 'bao_chi' },
  { ten: 'CyberScoop', rss: 'https://cyberscoop.com/feed/', sourceUrl: 'https://cyberscoop.com', loai: 'bao_chi' },
]);

/**
 * Lọc tin lừa đảo trong tiêu đề tiếng Anh.
 *
 * ⚠️ Không thêm 'police', 'bank', 'crypto' đứng một mình — kéo nhầm tin ngành.
 */
const LA_TIN_LUA_DAO_EN = new RegExp(`\\b(${[
  'scam', 'scams', 'scammer', 'scammers', 'scamming', 'scam alert', 'scam alerts',
  'fraud', 'frauds', 'fraudster', 'fraudsters', 'fraudulent',
  'phishing', 'smishing', 'vishing', 'quishing', 'spoofing', 'spoofed',
  'impersonation', 'impersonating', 'impersonator', 'impersonators', 'imposter', 'imposters',
  'deepfake', 'deepfakes', 'sextortion', 'extortion',
  'identity theft', 'gift card', 'gift cards', 'wire transfer',
  'romance scam', 'romance fraud', 'tech support', 'tech support scam', 'robocall', 'robocalls',
  'one-time passcode', 'otp', 'fake app', 'fake apps', 'malicious app', 'fake update', 'fake captcha',
  'account takeover', 'money mule', 'con artist', 'swindle', 'swindled',
  'credential harvesting', 'credential theft', 'social engineering', 'pig butchering',
  'crypto scam', 'crypto fraud', 'cryptocurrency scam', 'investment scam', 'investment fraud',
  'sim swap', 'sim-swap', 'qr code scam', 'phishing campaign',
  'malware', 'spyware', 'ransomware', 'deceptive',
  'toll scam', 'toll text', 'unpaid toll', 'tax refund', 'ezpass', 'e-zpass',
  'geek squad', 'task scam', 'job scam', 'job scams', 'charity scam', 'charity scams',
  'bank impersonation', 'brushing scam', 'business email compromise', 'ceo fraud', 'bec scam',
  'payment fraud', 'hijack bank', 'stealing cryptocurrency', 'remote access scam',
  'recovery scam', 'gift card scam', 'deepfake scam', 'check fraud', 'fake invoice',
  'offering fraud', 'ponzi', 'clickfix', 'seed phrase', 'wallet drainer',
].join('|')})\\b`, 'i');

/** Chọn bộ nguồn và bộ lọc theo ngôn ngữ. Ngôn ngữ lạ ⇒ tiếng Việt. */
function boNguon(lang) {
  return lang === 'en'
    ? { nguon: NGUON_EN, loc: LA_TIN_LUA_DAO_EN }
    : { nguon: NGUON, loc: LA_TIN_LUA_DAO };
}

const tepDem = (lang) => path.join(
  __dirname, '..', '.cache', lang === 'en' ? 'tin-lua-dao-en.json' : 'tin-lua-dao.json');
const HAN_DEM_MS = 30 * 60 * 1000;        // 30 phút
const HAN_GOI_MS = 8000;                  // mỗi nguồn tối đa 8 giây
const MAX_FEED_BYTES = 2 * 1024 * 1024;   // giới hạn 2MB mỗi feed để chống phình RAM
const SO_TIN = 90;                       // màn Bản tin xem hết; các khối nhỏ tự cắt bớt

// ═══════════ Phân tích RSS / Atom / NCSC JSON ═══════════

const DAU = {
  grave: '̀', acute: '́', circ: '̂', tilde: '̃',
  uml: '̈', ring: '̊', cedil: '̧',
};

const TEN_THUC_THE = (() => {
  const b = {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
    dstrok: 'đ', Dstrok: 'Đ', ndash: '–', mdash: '—',
    hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
  };
  for (const c of 'aeiouyAEIOUYnNcC') {
    for (const [ten, dau] of Object.entries(DAU)) {
      b[c + ten] = (c + dau).normalize('NFC');
    }
  }
  return b;
})();

/** Giải mã thực thể HTML ĐÚNG MỘT LƯỢT, không giải lặp. */
function goThucThe(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-zA-Z]+);/gi, (nguyen, ma) => {
    if (ma[0] === '#') {
      const n = ma[1] === 'x' || ma[1] === 'X'
        ? parseInt(ma.slice(2), 16)
        : parseInt(ma.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : nguyen;
    }
    return Object.prototype.hasOwnProperty.call(TEN_THUC_THE, ma) ? TEN_THUC_THE[ma] : nguyen;
  });
}

/** Lấy nội dung THÔ một thẻ: bóc CDATA, CHƯA giải thực thể. */
function layTho(khoi, the) {
  const m = khoi.match(new RegExp(`<${the}[^>]*>([\\s\\S]*?)</${the}>`, 'i'));
  if (!m) return '';
  return m[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1');
}

/** Lấy nội dung một thẻ, bóc CDATA, giải thực thể MỘT lượt. */
function lay(khoi, the) {
  return goThucThe(layTho(khoi, the)).trim();
}

/** Gỡ thẻ HTML trước, giải thực thể một lượt sau. */
function lamSachChu(x) {
  return goThucThe(String(x || '').replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function laUrlCongKhaiHopLe(raw) {
  if (typeof raw !== 'string') return false;
  let u;
  try { u = new URL(raw.trim()); } catch { return false; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
  if (u.username || u.password) return false;
  return Boolean(u.hostname && u.hostname.includes('.'));
}

function chuanHoaLinkTrungLap(raw) {
  try {
    const u = new URL(raw);
    for (const k of [...u.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid)/i.test(k)) u.searchParams.delete(k);
    }
    u.hash = '';
    return u.toString().replace(/\/$/, '').toLowerCase();
  } catch {
    return String(raw || '').trim().toLowerCase();
  }
}

function layLinkAtom(khoi) {
  const links = [...khoi.matchAll(/<link\b([^>]*)>/gi)];
  for (const l of links) {
    const attrs = l[1] || '';
    const relM = attrs.match(/\brel=["']([^"']+)["']/i);
    const hrefM = attrs.match(/\bhref=["']([^"']+)["']/i);
    if (hrefM && (!relM || relM[1].toLowerCase() === 'alternate')) {
      return goThucThe(hrefM[1]).trim();
    }
  }
  return lay(khoi, 'link');
}

function dungMucTin({ tieuDe, tomTat, lienKet, nguon, luc, loaiNguon }) {
  if (!nguon || !String(nguon).trim()) return null;
  if (!tieuDe || !laUrlCongKhaiHopLe(lienKet)) return null;
  const sachUrl = lienKet.trim();
  const ra = {
    tieuDe,
    tomTat: String(tomTat || '').slice(0, 220),
    lienKet: sachUrl,
    sourceUrl: sachUrl,
    nguon: String(nguon).trim(),
    luc: Number.isFinite(luc) ? luc : null,
  };
  if (loaiNguon) ra.loaiNguon = loaiNguon;
  return ra;
}

function bocRss(xml, tenBao, tuyChon = {}) {
  const loaiNguon = tuyChon?.loai || null;
  const ra = [];
  const text = String(xml || '');

  // Hỗ trợ cả RSS 2.0 (<item>) và Atom (<entry>) cho các nguồn NCSC/CERT.
  for (const m of text.matchAll(/<item[^>]*>([\s\S]*?)<\/item>/gi)) {
    const khoi = m[1];
    const tieuDeTho = layTho(khoi, 'title');
    const tieuDe = lamSachChu(tieuDeTho);
    const hrefTrongTieuDe = (goThucThe(tieuDeTho).match(/href="(https?:\/\/[^"]+)"/i) || [])[1];
    const lienKetTho = lay(khoi, 'link');
    const lienKet = (/%3C|%3E|%22|<a[\s>]/i.test(lienKetTho) && hrefTrongTieuDe)
      ? hrefTrongTieuDe
      : lienKetTho;
    const tom = lamSachChu(layTho(khoi, 'description')).slice(0, 220);
    const luc = Date.parse(lay(khoi, 'pubDate') || lay(khoi, 'dc:date'));
    const muc = dungMucTin({ tieuDe, tomTat: tom, lienKet, nguon: tenBao, luc, loaiNguon });
    if (muc) ra.push(muc);
  }

  if (ra.length === 0) {
    for (const m of text.matchAll(/<entry[^>]*>([\s\S]*?)<\/entry>/gi)) {
      const khoi = m[1];
      const tieuDe = lamSachChu(layTho(khoi, 'title'));
      const lienKet = layLinkAtom(khoi);
      const tom = lamSachChu(layTho(khoi, 'summary') || layTho(khoi, 'content')).slice(0, 220);
      const luc = Date.parse(lay(khoi, 'published') || lay(khoi, 'updated'));
      const muc = dungMucTin({ tieuDe, tomTat: tom, lienKet, nguon: tenBao, luc, loaiNguon });
      if (muc) ra.push(muc);
    }
  }

  return ra;
}

/** Phân tích feed JSON tương thích NCSC/CERT (hoặc XML RSS/Atom qua `bocRss`). */
function bocFeed(noiDung, tenNguon, tuyChon = {}) {
  const s = String(noiDung || '').trim();
  if (!s) return [];
  if (s.startsWith('{') || s.startsWith('[')) {
    try {
      const json = JSON.parse(s);
      const ds = Array.isArray(json) ? json : (Array.isArray(json?.items) ? json.items : (Array.isArray(json?.advisories) ? json.advisories : []));
      const ra = [];
      for (const item of ds) {
        if (!item || typeof item !== 'object') continue;
        const tieuDe = lamSachChu(item.title || item.tieuDe || item.headline || '');
        const lienKet = String(item.url || item.sourceUrl || item.link || item.lienKet || '').trim();
        const tomTat = lamSachChu(item.summary || item.description || item.tomTat || '').slice(0, 220);
        const luc = Date.parse(item.published_at || item.date_published || item.pubDate || item.updated || '');
        // §11: không tin item.source/nguon tự khai trong JSON feed để tránh giả mạo nguồn cơ quan nhà nước/báo chí
        const nguonTen = String(tenNguon || '').trim();
        const muc = dungMucTin({
          tieuDe,
          tomTat,
          lienKet,
          nguon: nguonTen,
          luc: Number.isFinite(luc) ? luc : null,
          loaiNguon: tuyChon?.loai || 'ncsc_cert',
        });
        if (muc) ra.push(muc);
      }
      return ra;
    } catch {
      return [];
    }
  }
  return bocRss(s, tenNguon, tuyChon);
}

// ═══════════ Lấy tin ═══════════

async function docFeedGioiHan(res, maxBytes = MAX_FEED_BYTES) {
  const cl = Number(res?.headers?.get?.('content-length'));
  if (Number.isFinite(cl) && cl > maxBytes) {
    if (res?.body && typeof res.body.cancel === 'function') {
      await res.body.cancel().catch(() => {});
    }
    return { ok: false, loi: 'tep_qua_lon' };
  }
  if (res?.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks = [];
    let tong = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const buf = Buffer.isBuffer(value) ? value : Buffer.from(value);
        tong += buf.byteLength;
        if (tong > maxBytes) {
          await reader.cancel().catch(() => {});
          return { ok: false, loi: 'tep_qua_lon' };
        }
        chunks.push(buf);
      }
      return { ok: true, text: Buffer.concat(chunks).toString('utf8') };
    } finally {
      if (typeof reader.releaseLock === 'function') {
        try { reader.releaseLock(); } catch { /* ignore */ }
      }
    }
  }
  const text = await res.text();
  if (Buffer.byteLength(text, 'utf8') > maxBytes) {
    return { ok: false, loi: 'tep_qua_lon' };
  }
  return { ok: true, text };
}

async function lay1Nguon(n, fetchFn = globalThis.fetch) {
  if (!n || !n.ten || !n.rss || !/^https:\/\//.test(n.rss)) {
    return { ten: n?.ten || 'khong_ro', tin: [], loi: 'nguon_khong_hop_le' };
  }
  const bo = new AbortController();
  const h = setTimeout(() => bo.abort(), HAN_GOI_MS);
  try {
    const r = await fetchFn(n.rss, {
      signal: bo.signal,
      redirect: 'error',
      headers: {
        'user-agent': 'KhoanDa/1.0 (+doc-tin-canh-bao-lua-dao)',
        accept: 'application/rss+xml, application/atom+xml, application/xml, application/json, text/xml',
      },
    });
    if (r.redirected || (r.status >= 300 && r.status < 400)) {
      return { ten: n.ten, tin: [], loi: 'chuyen_huong_khong_duoc_phep' };
    }
    if (!r.ok) return { ten: n.ten, tin: [], loi: `http_${r.status}` };
    const doc = await docFeedGioiHan(r, MAX_FEED_BYTES);
    if (!doc.ok) return { ten: n.ten, tin: [], loi: doc.loi };
    return { ten: n.ten, tin: bocFeed(doc.text, n.ten, { loai: n.loai }), loi: null };
  } catch (e) {
    return { ten: n.ten, tin: [], loi: e?.name === 'AbortError' ? 'het_gio' : 'khong_goi_duoc' };
  } finally {
    clearTimeout(h);
  }
}

function docDem(lang) {
  try {
    const d = JSON.parse(fs.readFileSync(tepDem(lang), 'utf8'));
    if (Array.isArray(d?.tin) && Number.isFinite(d?.luc)) return d;
  } catch { /* chưa có đệm, hoặc đệm hỏng */ }
  return null;
}

function ghiDem(d, lang) {
  try {
    fs.mkdirSync(path.dirname(tepDem(lang)), { recursive: true });
    fs.writeFileSync(tepDem(lang), JSON.stringify(d));
  } catch { /* đĩa chỉ đọc */ }
}

/**
 * Lấy tin từ mọi nguồn, lọc, gộp, sắp theo thời gian.
 *
 * @returns {Promise<{tin: object[], luc: number, chuaLayDuoc: string[], nguonHong: string[]}>}
 */
async function layTinMoi(lang = 'vi', tuyChon = {}) {
  const { nguon: nguonMacDinh, loc } = boNguon(lang);
  const nguon = Array.isArray(tuyChon?.nguonTuyChon)
    ? tuyChon.nguonTuyChon
    : [...nguonMacDinh, ...(Array.isArray(tuyChon?.nguonBoSung) ? tuyChon.nguonBoSung : [])];
  const fetchFn = typeof tuyChon?.fetchFn === 'function' ? tuyChon.fetchFn : globalThis.fetch;

  const ket = await Promise.all(nguon.map((n) => lay1Nguon(n, fetchFn)));
  const nguonHong = ket.filter((k) => k.loi).map((k) => k.ten);

  const gop = ket.flatMap((k) => k.tin).filter((t) => {
    const hay = boDau(`${t.tieuDe} ${t.tomTat || ''}`.toLowerCase());
    // Tiêu đề phải khớp từ khoá thủ đoạn (hoặc từ nguồn NCSC/CERT chính thức có từ khoá trong tiêu đề/tóm tắt)
    return loc.test(boDau(t.tieuDe.toLowerCase())) || (t.loaiNguon === 'ncsc_cert' && loc.test(hay));
  });

  // Trùng bài giữa các báo — bỏ theo đường dẫn chuẩn hoá hoặc tiêu đề trùng nhau.
  const thayLink = new Set();
  const thayTieuDe = new Set();
  const rieng = gop.filter((t) => {
    const linkKey = chuanHoaLinkTrungLap(t.lienKet);
    const titleKey = boDau(t.tieuDe.toLowerCase()).replace(/[^a-z0-9]+/g, ' ').trim();
    if (thayLink.has(linkKey) || (titleKey && thayTieuDe.has(titleKey))) return false;
    thayLink.add(linkKey);
    if (titleKey) thayTieuDe.add(titleKey);
    return true;
  });

  rieng.sort((a, b) => (b.luc ?? 0) - (a.luc ?? 0));

  const hongToanBo = nguon.length > 0 && nguonHong.length === nguon.length;
  return {
    tin: locBanTin(rieng, { lang }).slice(0, SO_TIN),
    soNguon: nguon.length,
    soNguonDoc: nguon.length - nguonHong.length,
    luc: Date.now(),
    /*
     * ⚠️ §4.3 — MẤT NGUỒN PHẢI NÓI RA.
     * `chuaLayDuoc` là mã, tra ra câu ở catalog frontend — §HĐ luật 2.
     */
    chuaLayDuoc: hongToanBo
      ? ['khong_lay_duoc_tin_moi']
      : (nguonHong.length ? ['khong_lay_duoc_mot_so_bao'] : []),
    nguonHong,
  };
}

/**
 * Tin để phục vụ. Dùng đệm nếu còn hạn; hết hạn thì lấy mới, lỗi thì vẫn trả
 * đệm cũ kèm lời khai.
 *
 * ⚠️ KHÔNG BAO GIỜ NÉM. Đây là tính năng phụ; §6.7 nói nó không được chặn gì.
 */
async function tinLuaDao({ epLayMoi = false, lang = 'vi', fetchFn, nguonTuyChon, docDemFn, ghiDemFn } = {}) {
  const doc = typeof docDemFn === 'function' ? docDemFn : docDem;
  const ghi = typeof ghiDemFn === 'function' ? ghiDemFn : ghiDem;
  let dem = null;
  try { dem = doc(lang); } catch { /* Bộ đệm lỗi: vẫn thử lấy tin mới. */ }
  const conHan = dem && Date.now() - dem.luc < HAN_DEM_MS;
  if (conHan && !epLayMoi) return { ...dem, tuDem: true };

  try {
    const moi = await layTinMoi(lang, { fetchFn, nguonTuyChon });
    if (moi.tin.length === 0 && dem?.tin?.length) {
      return { ...dem, chuaLayDuoc: ['khong_lay_duoc_tin_moi'], nguonHong: moi.nguonHong, tuDem: true };
    }
    // Chỉ ghi đệm khi lấy được ít nhất 1 nguồn sống; tránh đóng băng kết quả rỗng khi mất mạng hoàn toàn.
    if (moi.tin.length > 0 || moi.chuaLayDuoc.length === 0) {
      try { ghi(moi, lang); } catch { /* Không bỏ tin mới chỉ vì ghi đệm lỗi. */ }
    }
    return { ...moi, tuDem: false };
  } catch {
    if (dem) return { ...dem, chuaLayDuoc: ['khong_lay_duoc_tin_moi'], tuDem: true };
    return { tin: [], luc: Date.now(), chuaLayDuoc: ['khong_lay_duoc_tin_moi'], nguonHong: [], tuDem: false };
  }
}

module.exports = {
  tinLuaDao,
  layTinMoi,
  bocRss,
  bocFeed,
  lamSachChu,
  goThucThe,
  LA_TIN_LUA_DAO,
  LA_TIN_LUA_DAO_EN,
  NGUON,
  NGUON_EN,
};
