'use strict';
/**
 * §2B.2 bước 9 — MÁY CHỦ. Express, cổng 8089.
 *
 * §5.2: `POST /api/phan-tich` là ALIAS của `POST /api/analyze` — CÙNG HANDLER,
 * không nhân đôi logic.
 * §6.7: giao diện KHÔNG BAO GIỜ được trắng màn hình vì lỗi AI. Bắt buộc.
 * §6.9: KHÔNG BAO GIỜ ghi nhật ký OTP, mật khẩu, PIN, nội dung tệp đầy đủ,
 *       số tài khoản đầy đủ — cho cả log máy chủ lẫn error tracking.
 */

require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');

const express = require('express');
const { analyze, toHopDong } = require('./src/analysis/pipeline');
const { docPdfGui } = require('./src/analysis/pdf-forensics');
const { CAU_HOI } = require('./src/bo-hoi-nhanh');
const { trichTinHieu } = require('./src/analysis/llm-extractor');
const { trichCucBo } = require('./src/analysis/local-neural-extractor');
const { layCauHinh, goiChat, layCacDuong, locDuongThiGiac, tomTatDuong } = require('./src/ai/fable-client');
const { kiemModelSong } = require('./src/ai/kiem-model-song');
const { dungSafetyCard, docKetQua } = require('./src/safety-card');
const { dungTrang } = require('./src/safety-card-page');
const { dungTrangGioiThieu, docThongTinApk } = require('./src/trang-gioi-thieu');
const { layKeHoachPhucHoi } = require('./src/analysis/recovery-adapters');
const {
  taoSuKien, timHoSoCoTheGop, dungCauHoiGop, tinHieuCase, baLop, GIAI_DOAN, tinHieuMangTheo, locHoSo,
} = require('./src/journey-engine');
const { laTinHieu } = require('./src/analysis/signal-registry');
const { buocTiepTheo } = require('./src/kich-ban-di-tiep');
const { cauDangNgo } = require('./src/cau-dang-ngo');
const { tinLuaDao } = require('./src/tin-lua-dao');
const { traLoiTroLy } = require('./src/tro-ly-noi');
const TK = require('./src/tai-khoan');
const KP = require('./src/khoan-proof');
const KY = require('./src/khoan-proof-ky');
const VR = require('./src/verified-request');
const TC = require('./src/trusted-circle');
const { taoKho, traNguCanh, docMaRaDa } = require('./src/intel-radar');
const { napTuDuLieu } = require('./src/intel-store');
const CONG_DONG = require('./src/cong-dong-canh-giac');
const { taoRaDaCongDong, mangCua } = require('./src/ldp/ra-da-cong-dong');
const { taoBaoCaoAnDanh } = require('./src/blind-rsa');
const TV = require('./src/tu-vung-dong');
const crypto = require('node:crypto');
const { moKho } = require('./src/vault-store');
const { canDangNhap } = require('./src/auth');
const { ganTrangThongTin, traLoi404, laDuongCuaApp, dungMenuNho } = require('./src/trang-thong-tin');
const { thuSoLieu, thuTinhTrang, thuDang } = require('./src/thu-so-lieu');
const {
  layCauHinhVapid, layCauHinhFcm, chanDoanFcm, chuanHoaDangKy, chuanHoaDangKyNative, LOAI_DANG_KY,
} = require('./src/push');
const { guiThatFcmV1 } = require('./src/gui-fcm');
const { docToMayChu, chuanHoaYeuCau, LoiDocTo } = require('./src/doc-to-may-chu');
const { kiemTepAmThanh } = require('./src/media-validation');
const { goBangAmThanh } = require('./src/go-bang-am-thanh');
const { taoRouterThuKy } = require('./src/routes/thu-ky-routes');
const { taoRouterStringee } = require('./src/routes/stringee-routes');
const { taoQuanLyStoreThuKy } = require('./src/thu-ky-nghe-may');
const { taoRouterIntel } = require('./src/routes/intel-routes');
const { taoRouterSoiLink } = require('./src/soi-link');
const { batDauNghe } = require('./src/khoi-dong');
const { taoRouterShield } = require('./src/routes/shield-routes');
const { taoRouterB2bCognitive, taoGioiHanB2b } = require('./src/routes/b2b-cognitive-routes');
const { submitOptInFeedbackSample } = require('./src/mau-that-anonymizer');
const { guiPushHaiPhia } = require('./src/push-hai-phia');
const { bocLinkRutGonAnToan } = require('./src/link-expander');

const CONG = Number(process.env.PORT) || 8089;
const GIOI_HAN_VAN_BAN = 5000;          // §6.10
const GIOI_HAN_TEP = 5 * 1024 * 1024;   // §6.10 — 5MB
const CUA_SO_RATE = 60_000;
const SO_LUOT_TOI_DA = 30;

// Cho phép test chạy mà không gọi ra gateway thật.
const KHONG_GOI_AI = process.env.KHOAN_DA_KHONG_GOI_AI === '1';

/**
 * LỖI AI GẦN NHẤT — để chẩn đoán được bản đang chạy thật mà không cần vào log.
 *
 * ⚠️ §6.9 — CHỈ MÃ LỖI VÀ MÃ TRẠNG THÁI HTTP. Tuyệt đối không giữ nội dung
 * người dùng, không giữ khoá, không giữ thân yêu cầu. `providerMessage` của nhà
 * cung cấp có thể chứa nguyên văn lời nhắc nên KHÔNG được đưa vào đây — nó chỉ
 * đi vào log máy chủ.
 *
 * Vì sao cần: khi bản công khai trả "Lượt này AI không trả lời được", không có
 * cách nào biết vì khoá sai, hết quota, hay tên model sai — mà ba nguyên nhân đó
 * cần ba cách sửa khác nhau.
 */
let loiAiGanNhat = null;

/** Lượt AI gần nhất CHẠY ĐƯỢC: nhận mấy tín hiệu, loại mấy, vì sao. */
let chanDoanAiGanNhat = null;

const app = express();

/*
 * ⚠️ SAU PROXY CỦA RENDER, `req.ip` LÀ IP CỦA PROXY — sửa 24/9/2026.
 * Mọi giới hạn tần suất ở đây khoá theo `req.ip`. Không khai `trust proxy` thì
 * trên Render mọi người dùng chung MỘT hạn mức (vd. 30 lượt phân tích / phút cho
 * cả hệ thống): một người bấm nhiều là người khác bị 429. Chạy thử đầu-cuối
 * Guardian đếm đúng 30 lượt "proof" của hai máy cộng lại.
 * Tin ĐÚNG MỘT lớp proxy, và chỉ khi chạy sau proxy (Render tự đặt `RENDER`).
 * Chạy thẳng ở máy thì không tin — tin `X-Forwarded-For` khi không có proxy là
 * để ai cũng tự khai IP mình và lách giới hạn.
 */
if (process.env.RENDER || process.env.KHOAN_DA_SAU_PROXY === '1') app.set('trust proxy', 1);
app.disable('x-powered-by');   // §6.8 — không rò phiên bản

/**
 * §6.8 — security headers.
 *
 * ⚠️ `worker-src 'self'` khai TƯỜNG MINH vì một số trình duyệt không rơi về
 * `default-src` cho service worker. Đây là làm chặt và làm rõ, KHÔNG phải nới.
 *
 * ⚠️ NHƯNG ĐỪNG TƯỞNG DÒNG NÀY LÀ THUỐC CHỮA. Ghi lại để người sau khỏi mất
 * thời gian: khi service worker không đăng ký được kèm thông báo
 * `An unknown error occurred when fetching the script` — trong khi
 * `fetch('/sw.js')` trả 200 đúng content-type — thì CSP là nghi phạm đầu tiên,
 * và đo 16/8/2026 cho thấy nó KHÔNG phải nguyên nhân: thêm `worker-src` xong
 * vẫn hỏng, và một service worker RỖNG cũng hỏng y hệt.
 *
 * Nguyên nhân lúc đó là môi trường trình duyệt chặn đăng ký (trình duyệt trong
 * ứng dụng, chế độ ẩn danh, hoặc cờ tắt SW). Cách tách bạch nhanh: nạp một
 * service worker rỗng — rỗng mà cũng hỏng thì lỗi KHÔNG nằm ở mã của bạn.
 *
 * ⚠️ `connect-src 'self'` — §12 cấm cho model gọi mạng trực tiếp trong đường
 * phân tích rủi ro. Khai ở đây là chặn ở tầng trình duyệt, không chỉ ở tầng
 * quy ước: kể cả ai đó lỡ nhét một lượt fetch tới gateway vào mã frontend thì
 * trình duyệt cũng chặn.
 *
 * ⚠️ `img-src` KHÔNG mở cho https: bên ngoài. Ảnh từ máy chủ lạ là một lượt gọi
 * ra ngoài mỗi lần bác mở app — đủ để bên đó biết bác đang dùng Khoan Đã.
 * Giao diện hiện còn vài ảnh mẫu từ unsplash.com; chúng sẽ bị chặn, và ĐÓ LÀ
 * HÀNH VI ĐÚNG — cần thay bằng ảnh cục bộ chứ không phải nới CSP.
 *
 * ⚠️⚠️ BA HEADER NÀY TỪNG BỊ GỠ MẤT, VÀ KHỐI CHÚ THÍCH Ở TRÊN VẪN NẰM LẠI.
 * Đo 18/8/2026: cả tệp chỉ còn `x-content-type-options`, trong khi 20 dòng chú
 * thích vẫn mô tả một CSP không tồn tại. Một chú thích mồ côi như vậy còn tệ hơn
 * không có chú thích — người đọc mã tin rằng chỗ đó đã được bảo vệ.
 *
 * ⚠️ HAI CẤU HÌNH, VÌ VITE Ở CHẾ ĐỘ PHÁT TRIỂN CHÈN SCRIPT INLINE và mở
 * WebSocket cho HMR. Bản chạy thật (`NODE_ENV=production`) dùng chính sách chặt;
 * bản phát triển nới đúng hai thứ đó và KHÔNG nới `img-src` / `font-src` /
 * `connect-src` ra ngoài `'self'` — hai cái sau mới là đường rò rỉ.
 */
const LA_BAN_CHAY_THAT = process.env.NODE_ENV === 'production';

const CSP = [
  "default-src 'self'",
  LA_BAN_CHAY_THAT ? "script-src 'self'" : "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "worker-src 'self'",              // ⚠️ thiếu dòng này là service worker chết
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob:",
  /*
   * ⚠️ THIẾU DÒNG NÀY LÀ APP CÂM, IM LẶNG — thấy trên app thật 23/12/2026. Giọng đọc xin từ
   * `/api/doc-to` và lời nhắn thu sẵn của con đều phát từ `blob:`; không khai `media-src` thì
   * trình duyệt dùng `default-src 'self'` và chặn cả hai, chỉ console biết. `blob:` do chính
   * trang này tạo ra, không mở đường ra máy chủ nào.
   */
  "media-src 'self' blob:",
  LA_BAN_CHAY_THAT ? "connect-src 'self'" : "connect-src 'self' ws: wss:",
  "object-src 'none'",
  "base-uri 'none'",
  /*
   * ⚠️ `'self'` CHỨ KHÔNG PHẢI `'none'` — VÌ KHUNG ĐIỆN THOẠI LÀ MỘT <iframe>
   * CÙNG NGUỒN.
   *
   * Trên màn hình rộng, `src/khung-dien-thoai.ts` bọc app trong một iframe 390px
   * để media query của Tailwind thấy đúng bề rộng điện thoại. Với `'none'`,
   * trình duyệt chặn thẳng iframe đó — và chặn **không báo gì cho người dùng**:
   * khung vẫn vẽ ra đủ viền máy, bên trong trống trơn. Đo 20/8/2026, chỉ có
   * console nói "violates frame-ancestors 'none'".
   *
   * `'self'` vẫn chặn đúng thứ cần chặn: trang của kẻ khác **không** nhúng được
   * app này vào để lừa bác bấm nhầm (clickjacking). Chỉ chính tên miền này mới
   * nhúng được chính nó.
   *
   * ⚠️ `x-frame-options` ở dưới PHẢI ĐỔI THEO. Nó là header cũ nhưng trình
   * duyệt vẫn tôn trọng; để `DENY` thì nó chặn iframe bất kể CSP nói gì.
   */
  "frame-ancestors 'self'",
].join('; ');

app.use((req, res, next) => {
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('x-frame-options', 'SAMEORIGIN');   // đi cặp với frame-ancestors 'self' ở trên
  res.setHeader('referrer-policy', 'no-referrer');
  res.setHeader('content-security-policy', CSP);

  /*
   * ⚠️ HSTS — CHỈ KHI CHẠY THẬT, VÀ ĐÂY LÀ LÝ DO PHẢI CÓ ĐIỀU KIỆN.
   *
   * Header này bảo trình duyệt "từ nay chỉ nói chuyện với tên miền này qua
   * HTTPS" và nhớ trong một năm. Gửi nó từ máy dev chạy `http://localhost` là
   * tự khoá chính mình: trình duyệt sẽ từ chối mọi lần mở localhost sau đó,
   * kể cả của dự án khác cùng cổng, và gỡ ra phải vào tận trang cấu hình nội
   * bộ của trình duyệt.
   *
   * Với app này HSTS không phải trang trí: bản APK gọi sang máy chủ qua mạng
   * di động ở nơi công cộng, và một lần bị hạ cấp xuống http là toàn bộ nội
   * dung tin nhắn bác gửi đi kiểm nằm trần trên đường truyền.
   */
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('strict-transport-security', 'max-age=31536000; includeSubDomains');
  }

  /*
   * ⚠️ MICRO PHẢI MỞ CHO CHÍNH APP, KHÔNG ĐƯỢC ĐỂ `microphone=()`.
   * `microphone=()` tắt micro cho CẢ TRANG CHÍNH, không chỉ iframe: getUserMedia
   * ném NotAllowedError và webkitSpeechRecognition trả `not-allowed`, nên nút
   * "Bấm để nói" trên web chết lặng — đúng lỗi "không voice được trên web".
   * `(self)` chỉ cho đúng origin này dùng micro; bên ngoài vẫn không được.
   * Camera, vị trí, thanh toán, USB vẫn tắt hẳn.
   */
  res.setHeader('permissions-policy',
    'camera=(), microphone=(self), geolocation=(), payment=(), usb=(), interest-cohort=()');

  next();
});

/**
 * ─────────────────── CORS ───────────────────
 *
 * ⚠️ CẦN VÌ BẢN APK, VÀ ĐO ĐƯỢC 16/8/2026 LÀ THIẾU HẲN.
 *
 * Trong APK, Capacitor phục vụ giao diện ở origin `https://localhost`, còn máy
 * chủ nằm ở một tên miền khác. Đó là gọi KHÁC ORIGIN. Không có header CORS thì
 * WebView vẫn GỬI được yêu cầu — máy chủ trả 200 đàng hoàng — nhưng trình duyệt
 * VỨT phản hồi. Nhìn từ phía máy chủ mọi thứ đều xanh; nhìn từ phía người dùng
 * là mọi lượt kiểm đều lỗi. Kiểu hỏng này không có chỗ nào báo.
 *
 * ⚠️ DANH SÁCH ĐÓNG, KHÔNG DÙNG `*`.
 * `/api/proof/*` nhận token qua header `authorization`. Mở `*` là cho bất kỳ
 * trang web nào người dùng đang mở gọi sang đây kèm token của họ.
 *
 * ⚠️ KHÔNG bật `credentials`. Không có cookie phiên nào ở đây — danh tính đi
 * bằng Bearer token, mà token thì trang lạ không đọc được.
 */
const ORIGIN_CHO_PHEP = new Set([
  'https://localhost',        // Capacitor Android (androidScheme: https)
  'capacitor://localhost',    // Capacitor iOS
  'http://localhost:8089',    // chạy gộp một tiến trình
  'http://localhost:3000',    // Vite lúc phát triển
  ...(process.env.KHOAN_DA_ORIGIN_THEM || '').split(',').map((s) => s.trim()).filter(Boolean),
]);

app.use((req, res, next) => {
  const o = req.headers.origin;
  if (o && ORIGIN_CHO_PHEP.has(o)) {
    res.setHeader('access-control-allow-origin', o);
    res.setHeader('vary', 'Origin');
    res.setHeader('access-control-allow-headers', 'content-type, authorization, x-thu-ky-session');
    /*
     * ⚠️ PATCH PHẢI CÓ Ở ĐÂY. `app.patch('/api/tai-khoan/toi')` là đường
     * DUY NHẤT để sửa hồ sơ, và thiếu nó trong danh sách này thì trình duyệt
     * chặn ngay từ preflight — yêu cầu thật không bao giờ rời máy.
     *
     * Đo 20/8/2026: preflight PATCH từ origin `https://localhost` (bản APK) trả
     * 204 kèm `allow-methods: GET, POST, OPTIONS` ⇒ bị chặn. Người dùng báo
     * đúng triệu chứng: "ấn vào edit profile vẫn k thể edit được".
     *
     * ⚠️ LỖI NÀY IM LẶNG PHÍA MÁY CHỦ. Nhìn từ log thì không có gì sai —
     * preflight trả 204 đẹp đẽ, và yêu cầu PATCH thật không bao giờ tới nơi
     * để mà ghi log. Chỉ phía người dùng mới thấy.
     *
     * ⚠️ THÊM PHƯƠNG THỨC MỚI VÀO `server.js` THÌ THÊM VÀO ĐÂY LUÔN.
     * Hàng rào: test 'CORS cho đủ mọi phương thức máy chủ thật sự nhận'.
     * 23/9/2026: thêm PUT cho `/api/gia-dinh/quy-tac-bao` — hàng rào bắt được
     * ngay lượt đầu, trước khi bản APK kịp bị chặn im lặng.
     */
    res.setHeader('access-control-allow-methods', 'GET, POST, PUT, PATCH, OPTIONS');
    res.setHeader('access-control-max-age', '600');
  }
  // Preflight: trả sớm, đừng để nó rơi xuống handler thật.
  if (req.method === 'OPTIONS') return res.sendStatus(o && ORIGIN_CHO_PHEP.has(o) ? 204 : 403);
  return next();
});

/**
 * /healthz — ĐỂ DỊCH VỤ NGOÀI "GÕ CỬA" GIỮ MÁY CHỦ KHÔNG NGỦ (29/9/2026).
 *
 * Gói free của Render tự ngủ sau 15 phút không có yêu cầu. Đo 29/9/2026: lượt đầu
 * sau khi ngủ 16 phút mất 15,0 giây, các lượt sau 0,3–0,8 giây. Với người đang bị
 * thúc chuyển tiền, 15 giây trước cả khi AI kịp đọc là quá dài. UptimeRobot hoặc
 * cron-job.org gọi địa chỉ này mỗi 10 phút thì máy chủ không kịp ngủ.
 *
 * ⚠️ CỐ Ý KHÔNG LÀM GÌ NGOÀI TRẢ "ok": không chạm cơ sở dữ liệu, không gọi AI, không
 *    đọc biến môi trường, không trả phiên bản. Địa chỉ này mở công khai và bị gọi
 *    144 lần mỗi ngày — mỗi việc nó làm là một việc bị nhân 144. `/api/suc-khoe` thì
 *    khác: nó hỏi kho lưu trữ và đánh thức cả Neon, dùng để XEM sức khoẻ chứ không
 *    để gõ cửa.
 * ⚠️ ĐẶT TRƯỚC `express.json` và mọi giới hạn tần suất: dịch vụ gõ cửa không được bị
 *    429 (nó sẽ tưởng máy chủ hỏng và gửi thư báo), cũng không được đòi đăng nhập.
 * ⚠️ `no-store`: kẻ đứng giữa mà nhớ đệm câu trả lời thì máy chủ vẫn ngủ mà dịch vụ
 *    gõ cửa vẫn báo "sống".
 * `app.get` tự nhận cả HEAD — UptimeRobot mặc định gọi HEAD.
 */
app.get('/healthz', (req, res) => {
  res.set('cache-control', 'no-store').type('text/plain').send('ok');
});

app.use(
  '/api/mau-that/dong-gop',
  express.json({ limit: '32kb' }),
  (err, req, res, next) => {
    if (err && err.type === 'entity.too.large') {
      return res.status(413).json({ ok: false, maLoi: 'FILE_TOO_LARGE' });
    }
    if (err && (err.type === 'entity.parse.failed' || err instanceof SyntaxError)) {
      return res.status(400).json({ ok: false, maLoi: 'JSON_KHONG_HOP_LE' });
    }
    return next(err);
  },
);

// PDF tối đa 10 MB, thành base64 là ~13,4 MB. Chỉ ba đường phân tích được nới, các đường khác vẫn 8 MB.
app.use(['/api/analyze', '/api/phan-tich'], express.json({ limit: '14mb' }));
app.use(express.json({ limit: '8mb' }));

// §6.7 — JSON hỏng trả 400 có cấu trúc, KHÔNG 500 trắng trang.
app.use((err, req, res, next) => {
  if (err && (err.type === 'entity.parse.failed' || err instanceof SyntaxError)) {
    return res.status(400).json({ maLoi: 'JSON_KHONG_HOP_LE' });
  }
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ maLoi: 'FILE_TOO_LARGE' });
  }
  return next(err);
});

/**
 * §6.10 — giới hạn tần suất theo thiết bị/phiên.
 *
 * ⚠️ RATE_LIMITED KHÔNG được chặn nút gọi người thân, ngắt cuộc gọi hay luồng
 * phục hồi. Giới hạn tần suất là để kiểm soát chi phí, không phải để chặn người
 * đang gặp nguy.
 *
 * ⚠️ MỖI NHÓM ROUTE MỘT NGĂN ĐẾM RIÊNG — ĐO ĐƯỢC 15/8/2026 KHI DÙNG CHUNG.
 * Trước đây mọi route dùng CHUNG một bộ đếm. Hệ quả: một lượt ghép cặp Khoan
 * Proof (7–8 lượt gọi) ăn hết ngân sách, rồi `/api/analyze` trả 429 — đường
 * phân tích bị chặn bởi hoạt động của một tính năng phụ, đúng thứ dòng trên nói
 * KHÔNG được xảy ra. Test §5.3 bắt được, và nó bắt bằng cách trả 429 chứ không
 * phải 401 — đọc lướt thì tưởng lỗi test.
 *
 * Ngăn riêng ⇒ dù người dùng nghịch ghép cặp bao nhiêu lần, ô kiểm tin nhắn vẫn
 * còn nguyên 30 lượt.
 */
const soLuot = new Map();
const gioiHanTanSuat = (ngan, toiDa = SO_LUOT_TOI_DA) => function chan(req, res, next) {
  const khoa = `${ngan}|${req.ip || 'khong_ro'}`;
  const gio = Date.now();
  if (soLuot.size > 5000) {
    for (const [k, v] of soLuot) {
      if (gio - v.moc > CUA_SO_RATE) soLuot.delete(k);
    }
  }
  const muc = soLuot.get(khoa) || { dem: 0, moc: gio };
  if (gio - muc.moc > CUA_SO_RATE) { muc.dem = 0; muc.moc = gio; }
  muc.dem += 1;
  soLuot.set(khoa, muc);
  if (muc.dem > toiDa) return res.status(429).json({ maLoi: 'RATE_LIMITED' });
  return next();
};

const chanPhanTich = gioiHanTanSuat('phan_tich');
const chanProof = gioiHanTanSuat('proof');
const chanDoc = gioiHanTanSuat('doc');
const chanVuViec = gioiHanTanSuat('vu_viec');
const chanDongGop = gioiHanTanSuat('dong_gop', 10);
const chanB2b = taoGioiHanB2b({ max: 300, windowMs: CUA_SO_RATE });

/**
 * ⚠️ ĐỌC CỦA GIA ĐÌNH ĐẾM THEO TÀI KHOẢN, KHÔNG THEO IP — sửa 23/9/2026, đo được.
 *
 * Hai máy trong cùng một nhà đi chung MỘT IP công cộng (NAT). Ngăn `doc` 30 lượt/phút
 * theo IP thì máy con đang mở thẻ cảnh báo (hỏi mỗi 5 giây) cộng máy bố mẹ là cạn —
 * rồi `/api/proof/ghep` trả 429 và màn của con hiện "Chưa nối máy nào" dù đã nối.
 * §6.10: giới hạn tần suất KHÔNG được chặn đường báo gia đình.
 *
 * Các route dùng bộ đếm này đều đứng SAU `canPhien` (phải có phiên thật), nên đếm theo
 * tài khoản với trần rộng hơn: một token bị lạm dụng vẫn bị chặn, cả nhà thì không.
 * ⚠️ PHẢI đặt sau `canPhien` — trước đó chưa có `req.taiKhoanId`.
 */
const SO_LUOT_GIA_DINH = 120;
const gioiHanTheoTaiKhoan = (ngan, toiDa) => function chan(req, res, next) {
  const khoa = `${ngan}|tk:${req.taiKhoanId || req.ip || 'khong_ro'}`;
  const gio = Date.now();
  const muc = soLuot.get(khoa) || { dem: 0, moc: gio };
  if (gio - muc.moc > CUA_SO_RATE) { muc.dem = 0; muc.moc = gio; }
  muc.dem += 1;
  soLuot.set(khoa, muc);
  if (muc.dem > toiDa) return res.status(429).json({ maLoi: 'RATE_LIMITED' });
  return next();
};
const chanGiaDinh = gioiHanTheoTaiKhoan('gia_dinh', SO_LUOT_GIA_DINH);

/**
 * HANDLER DUY NHẤT cho cả hai route.
 * Trả về ĐÚNG bảy trường của §HĐ — không rò trường nội bộ ra ngoài.
 *
 * ⚠️ CHỈ RÚT `vanBan`, `anh` VÀ BỐN TRƯỜNG GHI ÂM. KHÔNG trải `...req.body`.
 *
 * §4.3 — bốn trường nguồn ghi âm: `ghiAm`, `ghiAmConfidence`, `ghiAmFailed`,
 * `ghiAmMaLoi`. Vẫn RÚT TỪNG TRƯỜNG. `nguonGhiAm` là một object DỰNG LẠI từ bốn
 * trường đã rút, không phải một lát cắt của `req.body` — trải nó là an toàn.
 *
 * ⚠️ Cả bốn đều do người gọi tự khai, nên cả bốn phải CHỈ TĂNG cảnh giác:
 *  · `ghiAm` chỉ thêm vào `daKiem`, mà `daKiem` không vào công thức điểm
 *  · `ghiAmFailed` / `ghiAmConfidence` thấp chỉ thêm `chuaKiem`
 *  · `ghiAmMaLoi` chỉ CHỌN mã `chuaKiem` nào, không đổi điểm
 * Hàng rào: test/ghi-am-khong-ha-muc.test.js — 445 mẫu × 8 tổ hợp, và
 * test/ghi-am-than-yeu-cau.test.js đo QUA HTTP chứ không chỉ gọi hàm (§5.2).
 *
 * §HĐ nói rõ thân yêu cầu chỉ có hai trường đó. Mọi trường khác người gọi gửi
 * kèm đều bị bỏ, đặc biệt là `verifiedChannel` / `verifiedRelationship` — hai
 * lá cờ DUY NHẤT có thể hạ mức. `/api/analyze` nằm trong `KHONG_CAN_DANG_NHAP`
 * nên không có danh tính nào biện minh cho chúng; xem chú thích dài ở
 * `analyze()` trong src/analysis/pipeline.js.
 *
 * ⚠️ Khoan Proof KHÔNG nối vào đây bằng cách đọc thêm trường từ `req.body`.
 * Nó đọc bản ghi chữ ký từ kho của máy chủ rồi truyền qua THAM SỐ THỨ HAI của
 * `analyze()`. Hàng rào: test/co-xac-minh-khong-tu-khai.test.js.
 */
const KHOA_BO_HOI_NHANH = new Set(CAU_HOI.map((c) => c.ma));

function locTraLoiBoHoiNhanh(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const sach = {};
  for (const [k, v] of Object.entries(raw)) {
    if (KHOA_BO_HOI_NHANH.has(k) && typeof v === 'boolean') {
      sach[k] = v;
    }
  }
  return Object.keys(sach).length > 0 ? sach : undefined;
}

/**
 * TRẠNG THÁI MÁY — nguồn đầu vào thứ năm, chỉ bản APK gửi.
 *
 * ⚠️ LỌC THÀNH BA TRƯỜNG, ĐÚNG KIỂU, KHÔNG GIỮ GÌ KHÁC.
 *
 * Bản APK cố tình KHÔNG gửi tên ứng dụng lên đây (xem `tomTatChoMayChu` bên
 * `src/native.ts`) — danh sách app đã cài là dấu vân tay rất mạnh của một
 * người. Bộ lọc này là hàng rào thứ hai cho đúng điều đó: kể cả khi ai đó sửa
 * frontend để gửi tên app lên, máy chủ vẫn vứt đi trước khi chạm tới bộ luật,
 * và không có đường nào để nó lọt vào nhật ký (§6.9).
 *
 * ⚠️ NGƯỜI GỌI TỰ KHAI, NÊN CHỈ ĐƯỢC LÀM TĂNG CẢNH GIÁC (§4.2).
 * `soUngDungLa: 0` KHÔNG trừ điểm, KHÔNG hạ mức, KHÔNG sinh tín hiệu "an toàn"
 * — nó chỉ khiến `daKiem` có thêm `trang_thai_may`, mà `daKiem` không nằm trong
 * công thức điểm. Hàng rào: test §4.2 "máy sạch KHÔNG hạ mức".
 *
 * Nếu có ngày ai đó muốn cho máy sạch trừ điểm cho đỡ báo động giả: đó chính là
 * câu thần chú §12 nói tới. Kẻ lừa đảo chỉ cần dặn nạn nhân gỡ app trước khi
 * kiểm, và cả hệ thống tự hạ mức giúp chúng.
 */
function locTrangThaiMay(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  if (typeof raw.docDuoc !== 'boolean') return undefined;
  const so = Number(raw.soUngDungLa);
  return {
    docDuoc: raw.docDuoc,
    soUngDungLa: Number.isFinite(so) && so > 0 ? Math.min(Math.floor(so), 50) : 0,
    coCaiTrongTuan: raw.coCaiTrongTuan === true,
  };
}

/**
 * ═════ TRẠNG THÁI NGƯỜI DÙNG TỰ KHAI — thêm 22/9/2026 ═════
 *
 * Trước hôm nay nhánh `RECOVERY` của `intervention-ladder.js` KHÔNG CHẠY TỚI
 * ĐƯỢC: nó cần `caseContext.outcome === 'money_lost'`, mà không route nào truyền
 * `caseContext` vào `analyze()`. Bác đã lỡ chuyển tiền rồi gõ "tôi lỡ chuyển 5 triệu
 * cho người lạ" vẫn có thể nhận màn "Chưa thấy dấu hiệu" — không một dòng nào về gọi
 * ngân hàng.
 *
 * Trạng thái "đã chuyển" là thứ DUY NHẤT bộ luật không tự suy ra được từ nội dung
 * tin nhắn: "đang bị thúc ép" đã là tín hiệu MAN_*, "sắp chuyển" là FIN_TRANSFER_*.
 * Nên chỉ cần hỏi đúng một câu, và bác trả lời bằng một nút.
 *
 * ⚠️ CHỈ TĂNG CẢNH GIÁC (§4.2). Đã dò mọi nơi đọc `caseContext`:
 *   · CO-06 (phí lấy lại tiền + ngữ cảnh mất tiền) có thể NỔ — tăng;
 *   · `co-dinh-cuoc-goi` coi như có cuộc gọi ⇒ thêm `chuaKiem` — tăng;
 *   · `chonMuc` chọn RECOVERY khi KHÔNG có override. Điểm và `nhan` KHÔNG đổi.
 * Override vẫn THẮNG RECOVERY — thứ tự đó có chủ ý và có ca kiểm riêng: người vừa
 * mất tiền là mục tiêu số một của kẻ hứa "lấy lại tiền", nên đang bị tấn công thì
 * gấp hơn đã mất.
 *
 * ⚠️ NHẬN ĐÚNG MỘT GIÁ TRỊ. Không nhận `caseContext` thô từ thân yêu cầu — trường
 * đó còn những khoá khác (`outcome: 'recovery'`…) mà máy chủ không cho người gọi tự đặt.
 */
function locTrangThaiNguoiDung(raw) {
  return raw === 'da_chuyen_hoac_doc_ma' ? { outcome: 'money_lost', nguon: 'nguoi_dung_tu_khai' } : undefined;
}

/**
 * App chỉ chờ 30 giây với tin chữ, 75 giây với ảnh và ghi âm (`TRAN_CHO_MS`, src/App.tsx). AI phải xong
 * trước mốc đó, không thì bác nhận kết quả sơ bộ mà máy chủ vẫn gọi tiếp và tốn lượt (đo 23/12/2026).
 */
const hanChotAi = (coTep) => (coTep
  ? Number(process.env.AI_HAN_CHOT_TEP_MS) || 70_000
  : Number(process.env.AI_HAN_CHOT_MS) || 27_000);

async function xuLyPhanTich(req, res) {
  const batDau = Date.now();
  const {
    vanBan, anh, pdf: pdfRaw, amThanh, qrChuoi: qrChuoiRaw, ghiAm, ghiAmConfidence, ghiAmFailed, ghiAmMaLoi,
    traLoiBoHoiNhanh: traLoiBoHoiNhanhRaw,
    trangThaiMay: trangThaiMayRaw,
    trangThaiNguoiDung: trangThaiNguoiDungRaw,
  } = req.body || {};
  const caseContext = locTrangThaiNguoiDung(trangThaiNguoiDungRaw);
  const qrChuoi = typeof qrChuoiRaw === 'string' ? qrChuoiRaw.slice(0, 6000).trim() : '';

  const traLoiBoHoiNhanh = locTraLoiBoHoiNhanh(traLoiBoHoiNhanhRaw);
  const trangThaiMay = locTrangThaiMay(trangThaiMayRaw);

  // §6.10 — giới hạn kích thước, báo lỗi rõ, KHÔNG âm thầm cắt.
  if (typeof anh === 'string' && anh.length > GIOI_HAN_TEP) {
    return res.status(413).json({ maLoi: 'FILE_TOO_LARGE' });
  }
  if (typeof amThanh === 'string' && amThanh.length > Math.ceil(GIOI_HAN_TEP * 1.4)) {
    return res.status(413).json({ maLoi: 'FILE_TOO_LARGE' });
  }
  if (typeof vanBan === 'string' && vanBan.length > GIOI_HAN_VAN_BAN) {
    // §6.8 — KHÔNG phản chiếu nội dung người dùng vào phản hồi.
    return res.status(400).json({ maLoi: 'INPUT_TOO_LONG', toiDa: GIOI_HAN_VAN_BAN });
  }
  // Đọc ngay trong bộ nhớ, không ghi ra đĩa, không chạy gì trong tệp (xem `pdf-forensics.js`).
  const pdf = docPdfGui(pdfRaw);
  let vanBanHieuLuc = typeof vanBan === 'string' ? vanBan : '';
  let coVanBan = vanBanHieuLuc.trim().length > 0;
  const coAmThanh = typeof amThanh === 'string' && amThanh.trim().length > 0;
  /**
   * §4.3 — GHI ÂM HỎNG CŨNG LÀ MỘT ĐẦU VÀO.
   *
   * Trả 400 "thiếu đầu vào" cho lượt chỉ có ghi âm hỏng là biến một trạng thái
   * CẦN NÓI RA thành một lỗi im lặng — bác bấm ghi, không nghe được, rồi màn
   * hình báo "thiếu đầu vào" như thể bác chưa làm gì. Đúng dạng lỗi §4.3.
   */
  const coBoHoiNhanh = Boolean(traLoiBoHoiNhanh && Object.keys(traLoiBoHoiNhanh).length > 0);
  /**
   * §4.3 — GHI ÂM HỎNG CŨNG LÀ MỘT ĐẦU VÀO.
   * §15.8 — BỘ HỎI NHANH CŨNG LÀ MỘT ĐẦU VÀO ĐẦY ĐỦ.
   *
   * Trả 400 "thiếu đầu vào" cho lượt chỉ có ghi âm hỏng hoặc chỉ có bộ hỏi nhanh
   * là biến một trạng thái CẦN NÓI RA thành một lỗi im lặng — bác bấm trả lời,
   * rồi màn hình báo "thiếu đầu vào" như thể bác chưa làm gì. Đúng dạng lỗi §4.3.
   */
  if (!coVanBan && !anh && !pdf && !qrChuoi && !ghiAm && !coAmThanh && !coBoHoiNhanh) {
    return res.status(400).json({ maLoi: 'THIEU_DAU_VAO' });
  }
  let nguonGhiAm = { ghiAm, ghiAmConfidence, ghiAmFailed, ghiAmMaLoi };
  let loiGoBangAmThanh = null;

  if (coAmThanh) {
    const ktAmThanh = kiemTepAmThanh(amThanh);
    if (!ktAmThanh.hopLe) {
      const status = ktAmThanh.maLoi === 'FILE_TOO_LARGE' ? 413 : 400;
      return res.status(status).json({ maLoi: ktAmThanh.maLoi });
    }
    if (!KHONG_GOI_AI) {
      const gb = await goBangAmThanh({ base64: ktAmThanh.base64, mimeType: ktAmThanh.loai });
      if (gb.ok && gb.vanBan) {
        vanBanHieuLuc = [vanBanHieuLuc.trim(), gb.vanBan].filter(Boolean).join('\n').slice(0, GIOI_HAN_VAN_BAN);
        coVanBan = vanBanHieuLuc.trim().length > 0;
        nguonGhiAm = { ghiAm: true, ghiAmConfidence: 0.9, ghiAmFailed: false };
      } else {
        nguonGhiAm = {
          ghiAm: true,
          ghiAmFailed: true,
          ghiAmMaLoi: gb.maLoi === 'KHONG_CO_TIENG_NOI' ? 'KHONG_CO_TIENG_NOI' : undefined,
        };
        if (gb.maLoi && gb.maLoi !== 'KHONG_CO_TIENG_NOI') {
          loiGoBangAmThanh = gb.maLoi;
        }
      }
    } else {
      nguonGhiAm = { ghiAm: true, ghiAmFailed: true };
    }
  }

  /**
   * §6.10 — BỘ LUẬT CHẠY TRƯỚC, xử lý các ca hiển nhiên mà KHÔNG cần gọi AI.
   * §6.10 (8.13): "Có direct critical signal, hoặc điểm đã ≥45 từ tín hiệu chắc
   * chắn ⇒ KHÔNG hỏi thêm trước khi cảnh báo. Can thiệp trước."
   *
   * Đây vừa là kiểm soát chi phí, vừa là chuyện an toàn: bắt người đang bị kẻ
   * lừa đảo thúc trên điện thoại ngồi chờ gateway là đánh đổi sai. 60 giây đã
   * mất thì không lấy lại được.
   */
  const soBo = analyze({ vanBan: coVanBan ? vanBanHieuLuc : '', anh, pdf, qrChuoi, traLoiBoHoiNhanh, trangThaiMay, caseContext, ...nguonGhiAm });
  if (soBo.overrides.length > 0) {
    return res.json(toHopDong(soBo));
  }

  let urlMoRong = [];
  let linkChuaMo = [];
  {
    // Tắt gọi mạng thì hàm này không hỏi ai, chỉ trả danh sách link chưa mở để khai ra (§4.3).
    const khongGoiMang = KHONG_GOI_AI && process.env.KHOAN_DA_BOC_LINK !== '1';
    const kqLink = await bocLinkRutGonAnToan([coVanBan ? vanBanHieuLuc : '', pdf?.chu, ...(pdf?.lienKet ?? []), qrChuoi].filter(Boolean).join('\n'), { khongGoiMang });
    urlMoRong = kqLink.urlMoRong || [];
    linkChuaMo = kqLink.chuaMo || [];
    if (urlMoRong.length > 0) {
      const soBoMoRong = analyze({ vanBan: coVanBan ? vanBanHieuLuc : '', anh, pdf, qrChuoi, urlMoRong, urlUnresolved: linkChuaMo, traLoiBoHoiNhanh, trangThaiMay, caseContext, ...nguonGhiAm });
      if (soBoMoRong.overrides.length > 0) {
        return res.json(toHopDong(soBoMoRong));
      }
    }
  }

  // §6.1 bước 6 — gọi lớp trích tín hiệu. Hỏng thì rơi về bộ luật, KHÔNG sập.
  let llmSignals = [];
  let aiError = loiGoBangAmThanh;
  let aiTraLoiHong = false;
  const epLoi = KHONG_GOI_AI ? req.body?._epLoiAi : null;

  /**
   * ⚠️ MÔ HÌNH KHÔNG NHÌN ĐƯỢC ẢNH THÌ PHẢI KHAI RA, KHÔNG GỬI RỒI IM.
   *
   * Mô hình chỉ-đọc-chữ nhận khối `image_url` rồi lặng lẽ bỏ qua nó. Nếu cứ gửi
   * thì `unreadableInputFloor()` thấy có trường `anh` và khai `daKiem:
   * ['anh_ocr']` — màn hình nói "đã đọc chữ trong ảnh" về một tấm ảnh chưa ai
   * nhìn. §4.3, và là loại chỉ lộ ra khi đổi mô hình chứ không lộ khi chạy test
   * bằng văn bản.
   *
   * Nên: không có thị giác ⇒ KHÔNG gửi ảnh đi, và báo `ocrFailed` để tầng sàn
   * khai `khong_doc_duoc_anh`. Bác thấy đúng một câu: "Khoan Đã chưa đọc được
   * chữ trong ảnh".
   */
  const cauHinhAi = layCauHinh();
  const chuChoAi = [coVanBan ? vanBanHieuLuc : '', pdf?.chu].filter(Boolean).join('\n').slice(0, GIOI_HAN_VAN_BAN);
  /*
   * ⚠️ HỎI CẢ CHUỖI, KHÔNG HỎI MỖI ĐƯỜNG ĐẦU.
   *
   * `layCauHinh()` chỉ tả đường chính. Đo 20/8/2026: đường chính là `glm-5.2`
   * (chỉ đọc chữ) nhưng Gemini nằm ngay sau nó trong chuỗi và nhìn được ảnh.
   * Hỏi mỗi đường đầu thì bác gửi ảnh lên và nhận "chưa đọc được ảnh"
   * trong khi máy chủ HOÀN TOÀN đọc được — chỉ là nó không chịu đi đường sau.
   *
   * `goiChatCoDuPhong` đã tự lọc chuỗi theo `canThiGiac`, nên chỉ cần biết
   * "có ít nhất một đường nhìn được" là đủ để quyết định có gửi ảnh hay không.
   */
  const moHinhDocDuocAnh = locDuongThiGiac(layCacDuong()).length > 0;
  const anhBiBoQua = Boolean(anh) && !moHinhDocDuocAnh;
  let chuTrongAnh = '';

  if (epLoi) {
    aiError = epLoi;
  } else if (!KHONG_GOI_AI && cauHinhAi.daCauHinh && (chuChoAi || (anh && moHinhDocDuocAnh))) {
    const kq = await trichTinHieu(chuChoAi, {
      anh: moHinhDocDuocAnh ? anh : undefined,
      sourceId: (anh && moHinhDocDuocAnh && !chuChoAi) ? 'anh_ocr' : 'van_ban',
      hanChot: batDau + hanChotAi(Boolean(anh || req.body?.amThanh)),
    });
    llmSignals = kq.signals;
    aiError = kq.loi;
    aiTraLoiHong = kq.traLoiHong === true;
    // Bản chép chữ trong ảnh — xem `DOI_CHEP_CHU` ở llm-extractor.
    chuTrongAnh = typeof kq.ocrText === 'string' ? kq.ocrText : '';
    if (kq.loi) {
      // §6.7 — lỗi vứt mất nguyên nhân là sự cố không chẩn đoán được.
      // Chỉ vào log, và KHÔNG kèm nội dung người dùng (§6.9).
      console.error('[ai]', kq.loi, kq.chiTiet?.providerStatus || '',
        kq.chiTiet?.providerMessage || '');
      loiAiGanNhat = {
        ma: kq.loi,
        trangThaiNhaCungCap: kq.chiTiet?.providerStatus ?? null,
        // ⚠️ 200 ký tự đầu của thông báo nhà cung cấp. Nó mô tả LỖI CẤU HÌNH
        // (khoá sai, model không tồn tại, hết quota) chứ không phải nội dung
        // người dùng — nhưng vẫn cắt ngắn để không vô tình mang gì theo.
        moTa: typeof kq.chiTiet?.providerMessage === 'string'
          ? kq.chiTiet.providerMessage.slice(0, 200) : null,
      };
    } else {
      /**
       * ⚠️ "AI CHẠY XONG" KHÔNG CÓ NGHĨA LÀ "AI TRÍCH ĐƯỢC GÌ".
       *
       * Đo 18/8/2026: sau khi vá timeout, `aiDaChay: true` nhưng `maLyDo: []`
       * cho một tin nhắn giả danh công an rõ ràng. Nhìn từ ngoài giống hệt lúc
       * AI hỏng, mà nguyên nhân hoàn toàn khác — và ba nguyên nhân khả dĩ cần
       * ba cách sửa khác nhau:
       *   · model trả rỗng            → lời nhắc hoặc mức suy luận
       *   · model trả, bị loại evidence → trích dẫn không khớp bản gốc
       *   · model trả, sai lược đồ    → mã không có trong registry
       *
       * `rejected` phân biệt được ba ca đó. §6.9 — CHỈ ĐẾM VÀ MÃ LÝ DO, không
       * bao giờ đưa `quote` ra ngoài: trích dẫn LÀ nội dung người dùng.
       */
      const boLoc = {};
      for (const r of kq.rejected || []) {
        const ly = r?.lyDo || 'khong_ro';
        boLoc[ly] = (boLoc[ly] || 0) + 1;
      }
      loiAiGanNhat = null;
      chanDoanAiGanNhat = {
        soTinHieuNhan: kq.signals?.length || 0,
        soTinHieuBiLoai: (kq.rejected || []).length,
        lyDoLoai: boLoc,
      };
    }
  } else if (!chuChoAi && !(anh && moHinhDocDuocAnh)) {
    /*
     * KHÔNG CÓ CHỮ NÀO ĐỂ ĐƯA CHO AI — 29/11/2026.
     * Ghi âm hỏng không ra chữ, hoặc chỉ có chuỗi QR. Không gọi AI thì đó KHÔNG phải
     * lỗi AI: để `llmSignals` là undefined ⇒ `aiDaChay: false` ⇒ Phiếu khai
     * `ai_khong_chay` ("không có AI đọc"), không khai `ai_khong_phan_hoi` ("AI không
     * trả lời được") — câu sau là nói sai về một AI đang sống (§6.10, §4.3).
     */
    llmSignals = undefined;
  } else {
    aiError = 'AI_NOT_CONFIGURED';
  }

  // Mô hình nhỏ chạy ngay trên máy chủ này, không gửi gì đi đâu. Chưa cài thì trả về ngay và bộ luật chạy như cũ.
  const cucBo = await trichCucBo(chuChoAi);

  const envelope = analyze({
    ...(cucBo.daChay ? { neuralSignals: cucBo.signals } : {}),
    vanBan: coVanBan ? vanBanHieuLuc : '', anh, pdf, qrChuoi, urlMoRong, urlUnresolved: linkChuaMo, llmSignals, aiError, aiTraLoiHong, traLoiBoHoiNhanh, trangThaiMay, caseContext,
    ocrText: chuTrongAnh,
    /*
     * ⚠️ §4.3 — HAI CÁCH KHÔNG ĐỌC ĐƯỢC ẢNH, CẢ HAI ĐỀU PHẢI KHAI.
     *   ① không đường nào nhìn được ảnh    ⇒ `anhBiBoQua`
     *   ② nhìn được nhưng chép ra chuỗi rỗng ⇒ `!chuTrongAnh`
     *
     * Trước 20/8/2026 chỉ có ca ①. Ca ② lọt thẳng thành `daKiem: ['anh_ocr']`
     * — màn hình nói "đã đọc chữ trong ảnh" về một tấm ảnh không ai đọc được
     * chữ nào. Đó là "không kiểm được" đội lốt "đã kiểm, không thấy gì".
     */
    ...((anhBiBoQua || (anh && !chuTrongAnh)) ? { ocrFailed: true } : {}),
    ...nguonGhiAm,
  });
  return res.json(toHopDong(envelope));
}

app.post('/api/analyze', chanPhanTich, xuLyPhanTich);
app.post('/api/phan-tich', chanPhanTich, xuLyPhanTich);   // §5.2 — alias, cùng handler

/**
 * Lưới an toàn của trợ lý (24/9/2026) — chạy BỘ LUẬT DUY NHẤT (chỉ tầng luật, không
 * AI, dưới 50ms) và trao cho trợ lý đúng một thông tin tối thiểu: có dấu hiệu hay
 * không, người ta đòi loại việc gì. KHÔNG nhãn, KHÔNG điểm — nhãn chỉ đến từ
 * /api/analyze khi bác bấm nút. Xem khối "LƯỚI AN TOÀN" trong tro-ly-noi.js.
 */
function kiemLuatChoTroLy(vanBan) {
  const kq = analyze({ vanBan });
  if (kq.nhan !== 'CAO' && kq.nhan !== 'NGHI_NGO') return null;
  const ma = kq.maLyDo || [];
  const co = (tienTo) => ma.some((m) => m.startsWith(tienTo));
  return { loai: co('FIN_') ? 'FIN' : co('CRED_') ? 'CRED' : co('DEV_') ? 'DEV' : 'KHAC' };
}

/**
 * ═════════ TRỢ LÝ NÓI — MỘT ĐƯỜNG NÓI CHUYỆN, KHÔNG PHẢI MỘT QUAN TOÀ ═════════
 *
 * Người dùng chốt 20/9/2026: người già chỉ cần nói. Đúng — mỗi ô nhập chữ là
 * một lý do nữa để không mở app.
 *
 * ⚠️ ĐƯỜNG NÀY KHÔNG TRẢ MỨC RỦI RO, VÀ ĐÓ LÀ CẢ THIẾT KẾ. Nó trả lời đáp
 * bằng chữ, cộng một trường `canKiem` — phần lời bác kể cần đưa qua bộ luật.
 * Frontend cầm `canKiem` đó gọi THẲNG `/api/analyze`, tức đi ĐÚNG ĐƯỜNG mà mọi lượt
 * kiểm khác đi.
 *
 * Vì sao không chấm luôn ở đây cho tiện: hai đường chấm là hai đường sẽ lệch nhau,
 * và đúng ngày chúng lệch thì không ai nhìn thấy — màn hình vẫn hiện một nhãn bình
 * thường. Đó là đúng dạng lỗi §4.3 gọi tên.
 *
 * Lưới an toàn (24/9/2026) KHÔNG phải đường chấm thứ hai: nó gọi đúng `analyze()`
 * của /api/analyze và chỉ dùng kết quả để quyết có nhắc "khoan" + có đưa nút kiểm
 * hay không. Không nhãn, không điểm nào ra khỏi route này.
 *
 * ⚠️ KHÔNG BẮT ĐĂNG NHẬP, giống `/api/analyze` (§5.3). Nhưng CÓ chặn tần suất:
 * đây là đường gọi model đắt nhất trong app.
 */
app.post('/api/tro-ly', chanPhanTich, async (req, res) => {
  const loiNoi = typeof req.body?.loiNoi === 'string' ? req.body.loiNoi : '';
  if (!loiNoi.trim()) return res.status(400).json({ ma: 'THIEU_NOI_DUNG' });

  const lang = req.body?.lang === 'en' ? 'en' : 'vi';
  const lichSu = Array.isArray(req.body?.lichSu) ? req.body.lichSu : [];

  const kq = await traLoiTroLy({ loiNoi, lichSu, lang, kiemLuat: kiemLuatChoTroLy });

  /*
   * `biCat` KHÔNG ra ngoài. Nó là việc nội bộ (hàng rào §11 vừa cắt một lời đáp),
   * và nói ra chỉ làm bác mất lòng tin vào câu thay thế đang đứng ngay trước mắt.
   * Nó vào log để còn hiệu chỉnh lời nhắc.
   */
  if (kq.biCat) console.warn('[tro-ly] hàng rào §11 cắt một lời đáp:', kq.biCat);

  return res.json({ loiDap: kq.loiDap, canKiem: kq.canKiem, aiDaChay: kq.aiDaChay });
});

/**
 * ─────────────────── KẾT QUẢ SƠ BỘ, TRẢ NGAY ───────────────────
 *
 * CHỈ TẦNG LUẬT. Không gọi AI. Trả về dưới 50ms.
 *
 * VÌ SAO CẦN — ĐO ĐƯỢC 15/8/2026: gateway mất 25,6–35s một lượt (5 phép đo,
 * trung vị 31,6s, 2/5 chạm trần 35s). Người đang bị kẻ lừa đảo thúc trên điện
 * thoại phải nhìn màn chờ nửa phút. §6.10 nói thẳng đó là đánh đổi sai.
 *
 * ⚠️ HẠ TRẦN TIMEOUT KHÔNG PHẢI CÁCH VÁ. Đã đo: trần 12s làm hỏng 100% lượt
 * gọi, và recall rơi từ 67,6% về mức chỉ-bộ-luật 3,8%. Chờ nhanh mà mù thì tệ
 * hơn chờ lâu mà thấy.
 *
 * ⚠️⚠️ TÍNH CHẤT AN TOÀN KHIẾN ĐƯỜNG NÀY DÙNG ĐƯỢC:
 * §4.2 nói tầng AI CHỈ BẬT CỜ, và mọi thứ thêm vào chỉ được LÀM TĂNG cảnh giác.
 * Hệ quả: mức của kết quả cuối LUÔN ≥ mức sơ bộ. Không bao giờ có chuyện hiện
 * "Nguy hiểm cao" rồi hạ xuống "Chưa thấy dấu hiệu" — chiều đó bị cấm bởi bộ
 * luật, không phải bởi ước lệ.
 * Hàng rào: test/so-bo-khong-cao-hon-ket-qua.test.js chạy 445 mẫu.
 *
 * ⚠️ NHƯNG GIAO DIỆN VẪN KHÔNG ĐƯỢC HIỆN NHÃN TRẤN AN SỚM. `aiDaChay:false` ở
 * đây là thật, và §HĐ đã buộc frontend hiện dòng "lượt này không có AI đọc"
 * cùng cỡ chữ. Frontend chỉ hiện NHÃN sớm khi nhãn sơ bộ là CAO; mức thấp hơn
 * thì hiện tín hiệu đã thấy và trạng thái "đang đọc kỹ hơn", KHÔNG hiện nhãn.
 */
app.post('/api/analyze/so-bo', chanPhanTich, (req, res) => {
  /**
   * ⚠️ BỐN TRƯỜNG GHI ÂM VÀ BỘ HỎI NHANH PHẢI CÓ Ở CẢ HAI ĐƯỜNG.
   *
   * Đường này mù với ghi âm / bộ hỏi nhanh còn `/api/analyze` thì không ⇒ sơ bộ ra "Chưa thấy
   * dấu hiệu rủi ro" trong khi kết quả cuối có `chuaKiem` hoặc mức CAO. Người dùng đọc màn
   * hình đầu tiên rồi cất điện thoại. Hàng rào: ca so-bo trong
   * test/ghi-am-than-yeu-cau.test.js và test/so-bo-khong-cao-hon-ket-qua.test.js.
   */
  const {
    vanBan, anh, pdf: pdfRaw, qrChuoi: qrChuoiRaw, ghiAm, ghiAmConfidence, ghiAmFailed, ghiAmMaLoi,
    traLoiBoHoiNhanh: traLoiBoHoiNhanhRaw,
    trangThaiMay: trangThaiMayRaw,
    trangThaiNguoiDung: trangThaiNguoiDungRaw,
  } = req.body || {};
  const caseContext = locTrangThaiNguoiDung(trangThaiNguoiDungRaw);
  const qrChuoi = typeof qrChuoiRaw === 'string' ? qrChuoiRaw.slice(0, 6000).trim() : '';

  const traLoiBoHoiNhanh = locTraLoiBoHoiNhanh(traLoiBoHoiNhanhRaw);
  /*
   * ⚠️ RÚT Ở ĐÂY NỮA, KHÔNG DÙNG CHUNG BIẾN VỚI `xuLyPhanTich` — LỖI ĐO 19/8/2026.
   *
   * Route này là handler RIÊNG, không nằm trong `xuLyPhanTich`. Khi thêm nguồn
   * đầu vào `trangThaiMay`, biến được khai bên kia nhưng dòng gọi `analyze()` ở
   * đây cũng được sửa theo — nên nó tham chiếu một tên không tồn tại và ném
   * `ReferenceError` ⇒ HTTP 500.
   *
   * Hỏng đúng chỗ tệ nhất: `/api/analyze/so-bo` LÀ đường dự phòng mà giao diện
   * gọi khi `/api/analyze` lỗi. Cả hai cùng chết thì màn kết quả rơi về
   * `khongGoiDuocMayChu` — bác thấy "chưa gửi đi kiểm được" và không có cách nào
   * biết là do một biến chưa khai.
   */
  const trangThaiMay = locTrangThaiMay(trangThaiMayRaw);

  if (typeof anh === 'string' && anh.length > GIOI_HAN_TEP) {
    return res.status(413).json({ maLoi: 'FILE_TOO_LARGE' });
  }
  if (typeof vanBan === 'string' && vanBan.length > GIOI_HAN_VAN_BAN) {
    return res.status(400).json({ maLoi: 'INPUT_TOO_LONG', toiDa: GIOI_HAN_VAN_BAN });
  }
  const coVanBan = typeof vanBan === 'string' && vanBan.trim().length > 0;
  const coBoHoiNhanh = Boolean(traLoiBoHoiNhanh && Object.keys(traLoiBoHoiNhanh).length > 0);
  const pdf = docPdfGui(pdfRaw);
  if (!coVanBan && !anh && !pdf && !qrChuoi && !ghiAm && !coBoHoiNhanh) return res.status(400).json({ maLoi: 'THIEU_DAU_VAO' });

  return res.json(toHopDong(analyze({
    vanBan: coVanBan ? vanBan : '', anh, pdf, qrChuoi, ghiAm, ghiAmConfidence, ghiAmFailed, ghiAmMaLoi, traLoiBoHoiNhanh, trangThaiMay, caseContext,
    /*
     * ⚠️ ĐƯỜNG NÀY KHÔNG BAO GIỜ ĐỌC ẢNH — PHẢI KHAI RA (§4.3).
     *
     * Đây là đường CHỈ BỘ LUẬT, không gọi AI. Mà chữ trong ảnh chỉ đọc được
     * bằng mô hình có thị giác. Nên lượt sơ bộ có ảnh là lượt KHÔNG AI ĐỌC
     * tấm ảnh đó — không có ngoại lệ nào.
     *
     * Đo 21/8/2026 trước khi vá: gửi ảnh vào đây trả về
     *   daKiem: ['anh_ocr']  — khai ĐÃ ĐỌC ẢNH
     *   aiDaChay: false      — trong khi không ai đọc gì cả
     * Hai dòng đó muốn nói ngược nhau, và dòng sai là dòng to hơn.
     *
     * ⚠️ QUAN TRỌNG HƠN VỪA NHÌN: đây là ĐƯỜNG RƠI của tầng web. Khi
     * `/api/analyze` hỏng hoặc quá hạn, app tự động gọi sang đây. Nghĩa là
     * đúng lúc mọi thứ đang trục trặc nhất thì bác nhận được một lời khai
     * "đã đọc ảnh, không thấy gì". Đó là §4.3 ở chỗ độc lập thứ năm.
     */
    ...(anh ? { ocrFailed: true } : {}),
  })));
});

/**
 * ─────────────────── KHOAN PROOF ───────────────────
 *
 * ⚠️ TẤT CẢ /api/proof/* ĐỀU CẦN ĐĂNG NHẬP — và KHÔNG được thêm vào
 * KHONG_CAN_DANG_NHAP. Ngược lại, /api/analyze TUYỆT ĐỐI KHÔNG được bắt đăng
 * nhập (§5.3, §6.9): rút mạng, chưa đăng nhập, app vẫn phải phân tích được bằng
 * tầng luật.
 *
 * ⚠️ DANH TÍNH LẤY TỪ TOKEN MÁY CHỦ CẤP, không từ header người gọi tự khai.
 * Cùng bài học với `verifiedChannel`/`verifiedRelationship`.
 */
function canPhien(req, res, next) {
  KP.docPhien(req.headers.authorization)
    .then((taiKhoanId) => {
      if (!taiKhoanId) return res.status(401).json({ maLoi: 'CHUA_DANG_NHAP' });
      req.taiKhoanId = taiKhoanId;
      return next();
    })
    .catch(() => res.status(401).json({ maLoi: 'CHUA_DANG_NHAP' }));
}

/** Bọc handler async, đổi LoiProof thành mã lỗi sạch. §6.8: không rò nội bộ. */
const proof = (fn) => async (req, res) => {
  try {
    return res.json(await fn(req));
  } catch (e) {
    if (e instanceof KP.LoiProof) {
      // Nguyên nhân gốc CHỈ vào log (§6.7 + §6.9) — không đưa ra phản hồi.
      if (e.chiTiet) console.error('[proof]', e.ma, e.chiTiet);
      return res.status(e.http).json({ maLoi: e.ma });
    }
    console.error('[proof]', e?.message);
    return res.status(500).json({ maLoi: 'LOI_MAY_CHU' });
  }
};

/**
 * ⚠️ ĐƯỜNG CẤP PHIÊN CHO DEMO. Mặc định ĐÓNG (404), chỉ mở khi
 * `KHOAN_DA_PHIEN_DEMO=1`. Đây CHƯA phải hệ đăng nhập: chưa có mật khẩu, chưa
 * có email, chưa có khôi phục tài khoản. Đừng gọi nó là đăng nhập trên slide.
 */
app.post('/api/proof/phien-demo', chanProof,
  proof((req) => KP.capPhienDemo(req.body?.taiKhoanId)));

/**
 * ══════════ TÀI KHOẢN THẬT ══════════
 *
 * ⚠️ §5.3 · §6.9 — KHÔNG ĐƯỜNG NÀO Ở ĐÂY ĐƯỢC GÁC `/api/analyze`.
 * Tài khoản chỉ mở thêm vòng tròn gia đình, cảnh báo người thân, quy tắc chung.
 * Chưa đăng nhập vẫn kiểm được tin nhắn — hàng rào ở `auth.js`.
 *
 * ⚠️ §11 — ĐĂNG NHẬP SAI TRẢ VỀ ĐÚNG MỘT MÃ, dù số có tồn tại hay không.
 * Phân biệt hai ca là dựng sẵn một máy dò xem số nào đang dùng Khoan Đã.
 */
const taiKhoan = (fn) => async (req, res) => {
  try {
    return res.json(await fn(req));
  } catch (e) {
    if (e instanceof TK.LoiTaiKhoan) {
      /*
       * 429 cho ca phải chờ, 401 cho ca sai thông tin, 400 cho ca đầu vào hỏng.
       *
       * ⚠️ `THU_LAI_SAU` PHẢI LÀ 429, KHÔNG PHẢI 400. Bốn trăm nghĩa là "bác
       * gửi sai", và giao diện sẽ hiện một câu kiểu "dữ liệu không hợp lệ" cho
       * một người vừa gõ đúng mọi thứ, chỉ hơi vội. Kèm `giay` để màn hình nói
       * được điều duy nhất có ích lúc đó: chờ bao lâu nữa.
       */
      if (e.ma === 'THU_LAI_SAU') {
        return res.status(429).json({ maLoi: e.ma, giay: e.giay ?? 5 });
      }
      const http = e.ma === 'SAI_SO_HOAC_MAT_KHAU' || e.ma === 'SAI_MAT_KHAU_CU' ? 401 : 400;
      return res.status(http).json({ maLoi: e.ma });
    }
    console.error('[tai-khoan]', e?.message);
    return res.status(500).json({ maLoi: 'LOI_MAY_CHU' });
  }
};

app.post('/api/tai-khoan/dang-ky', chanProof, taiKhoan(async (req) => {
  const kho = await KP.khoChung();
  const hs = await TK.dangKy(kho, req.body ?? {});
  return { hoSo: hs, ...(await KP.capPhien(hs.id)) };
}));

app.post('/api/tai-khoan/dang-nhap', chanProof, taiKhoan(async (req) => {
  const kho = await KP.khoChung();
  const hs = await TK.dangNhap(kho, req.body ?? {});
  return { hoSo: hs, ...(await KP.capPhien(hs.id)) };
}));

/** ⚠️ Đăng xuất phải HUỶ token ở máy chủ, không chỉ để máy khách quên nó đi. */
app.post('/api/tai-khoan/dang-xuat', chanProof, taiKhoan(async (req) => ({
  daHuy: await KP.huyPhien(req.headers.authorization),
})));

app.get('/api/tai-khoan/toi', canPhien, chanGiaDinh, taiKhoan(async (req) => {
  const kho = await KP.khoChung();
  const hs = await TK.layHoSo(kho, req.taiKhoanId);
  if (!hs) throw new TK.LoiTaiKhoan('KHONG_CO_TAI_KHOAN');
  /*
   * ⚠️ NÓI RA RẰNG ẢNH ĐẠI DIỆN KHÔNG NẰM Ở ĐÂY.
   * §6.9 giữ ảnh trên máy; giao diện phải cho bác biết điều đó chứ không để bác
   * tưởng ảnh đã được lưu ở máy chủ rồi mất khi đổi máy.
   */
  return { hoSo: hs, chiTrenMay: TK.HO_SO_TREN_MAY };
}));

app.patch('/api/tai-khoan/toi', chanProof, canPhien, taiKhoan(async (req) => {
  const kho = await KP.khoChung();
  return { hoSo: await TK.suaHoSo(kho, req.taiKhoanId, req.body ?? {}) };
}));

app.post('/api/tai-khoan/doi-mat-khau', chanProof, canPhien, taiKhoan(async (req) => {
  const kho = await KP.khoChung();
  return { xong: await TK.doiMatKhau(kho, req.taiKhoanId, req.body ?? {}) };
}));

app.post('/api/proof/dang-ky/bat-dau', chanProof, canPhien,
  proof((req) => KP.batDauDangKy(req.taiKhoanId)));

app.post('/api/proof/dang-ky/xac-nhan', chanProof, canPhien,
  proof((req) => KP.xacNhanDangKy(req.taiKhoanId, req.body?.phanHoi)));

app.post('/api/proof/ghep/bat-dau', chanProof, canPhien,
  proof((req) => KP.batDauGhep(req.taiKhoanId)));

app.post('/api/proof/ghep/xac-nhan', chanProof, canPhien,
  proof((req) => KP.xacNhanGhep(req.taiKhoanId, req.body?.ma)));

/**
 * Vòng ghép của tôi, cả hai chiều — cho màn "Nối với con cháu" và màn Guardian.
 *
 * ⚠️ CHỈ TÊN + SỐ ĐIỆN THOẠI của người ĐÃ GHÉP với mình. Hai bên đã đồng ý bằng
 * mã 6 số (bố mẹ đọc mã cho con), và số điện thoại là thứ duy nhất màn Guardian
 * cần để nút "Gọi điện" gọi đúng người. Không pin, không vị trí, không lịch sử
 * kiểm — §12 giữ nguyên privacy model, nội dung vẫn nằm trên máy bố mẹ.
 * ⚠️ Tài khoản đã xoá thì bỏ qua, không trả một dòng tên rỗng.
 */
app.get('/api/proof/ghep', canPhien, chanGiaDinh, proof(async (req) => {
  const kho = await KP.khoChung();
  const cap = await KP.capGhepCuaToi(req.taiKhoanId);
  const lamGiau = async (ds) => (await Promise.all(ds.map(async (x) => {
    const hs = await TK.layHoSo(kho, x.id);
    return hs ? { id: x.id, ten: hs.ten, so: hs.so, ghepLuc: x.ghepLuc } : null;
  }))).filter(Boolean);
  return { thanhVien: await lamGiau(cap.thanhVien), chuTaiKhoan: await lamGiau(cap.chuTaiKhoan) };
}));

const QT = require('./src/quy-tac-bao');
const NBV = require('./src/nhip-bao-ve');

/*
 * NHỊP BẢO VỆ — "máy bố mẹ còn được bảo vệ không?" (23/9/2026). Chỉ mã và bool,
 * chỉ khi chính bác đã bật; xem `src/nhip-bao-ve.js`.
 */
const nhipRoute = (fn) => async (req, res) => {
  try {
    return res.json(await fn(req));
  } catch (e) {
    if (e instanceof NBV.LoiNhip) return res.status(e.http).json({ maLoi: e.ma });
    console.error('[nhip-bao-ve]', e?.message);
    return res.status(500).json({ maLoi: 'LOI_MAY_CHU' });
  }
};
app.post('/api/gia-dinh/nhip-bao-ve', canPhien, nhipRoute(async (req) =>
  NBV.ghiNhip(await KP.khoChung(), req.taiKhoanId, req.body)));
app.get('/api/gia-dinh/nhip-bao-ve/bo-me', canPhien, chanGiaDinh, nhipRoute(async (req) =>
  NBV.docNhipBoMe(await KP.khoChung(), req.taiKhoanId, { capGhep: (id) => KP.capGhepCuaToi(id), layHoSo: TK.layHoSo })));

/**
 * QUY TẮC "BÁO CHO CON" — Phần 2 (23/9/2026). Id lấy TỪ PHIÊN, không từ thân
 * yêu cầu: không ai đặt được quy tắc của nhà người khác (§12).
 */
app.get('/api/gia-dinh/quy-tac-bao', canPhien, chanGiaDinh, async (req, res) => {
  try {
    return res.json(await QT.docQuyTac(await KP.khoChung(), req.taiKhoanId));
  } catch { return res.status(500).json({ maLoi: 'LOI_MAY_CHU' }); }
});

app.put('/api/gia-dinh/quy-tac-bao', chanProof, canPhien, async (req, res) => {
  try {
    const kho = await KP.khoChung();
    const moi = await QT.datQuyTac(kho, req.taiKhoanId, req.body);
    // Bác tắt "cho con xem máy còn được bảo vệ" ⇒ xoá luôn bản đã báo về, không giữ lại.
    if (!moi.choConXemBaoVe) await NBV.xoaNhip(kho, req.taiKhoanId);
    return res.json(moi);
  } catch (e) {
    if (e instanceof QT.LoiQuyTac) return res.status(400).json({ maLoi: e.ma });
    return res.status(500).json({ maLoi: 'LOI_MAY_CHU' });
  }
});

/**
 * GIA HẠN PHIÊN — Phần 2 (23/9/2026). Phiên sống 30 ngày; hết là mọi cảnh báo cho
 * con LẶNG LẼ ngừng (§4.3: "chưa báo được" trông y hệt "đã báo"). Máy bố mẹ gọi
 * đường này khi phiên còn dưới 7 ngày. Cấp token MỚI rồi HUỶ token cũ — hai token
 * sống song song là nhân đôi chỗ rò.
 */
app.post('/api/tai-khoan/gia-han', chanProof, canPhien, async (req, res) => {
  try {
    const moi = await KP.capPhien(req.taiKhoanId);
    await KP.huyPhien(req.headers.authorization);
    return res.json(moi);
  } catch { return res.status(500).json({ maLoi: 'LOI_MAY_CHU' }); }
});

/**
 * ══════════ BÁO ĐỘNG GIA ĐÌNH — Phần 3 (23/9/2026) ══════════
 * Xem `src/bao-dong-gia-dinh.js`. Tóm tắt ràng buộc:
 *   · §12 — chỉ gửi khi CHÍNH bố mẹ đã bật quy tắc (Phần 2).
 *   · §6.9 — chỉ MÃ; route chỉ chuyển đúng các trường khai báo.
 *   · §6.10 — KHÔNG gắn bộ giới hạn tần suất vào đường báo; chống dội bằng gộp 30 giây.
 *   · Test tiêm bộ gửi / hẹn giờ qua `app.set('guiPushThay')` / `app.set('henGioThay')`.
 */
const BDG = require('./src/bao-dong-gia-dinh');
const { guiThatWebPush } = require('./src/gui-web-push');

/*
 * Sự kiện báo động / "hỏi con" nằm trong KHO CHUNG (Postgres trên Render), không
 * trong RAM nữa — sửa 24/9/2026, xem `taoKhoSuKien` trong bao-dong-gia-dinh.js.
 */
async function lopBaoDong(req, { guiThat, henGio } = {}) {
  const kho = await KP.khoChung();
  return BDG.taoBaoDong({
    kho,
    khoSuKien: BDG.taoKhoSuKien({ kho }),
    capGhep: (id) => KP.capGhepCuaToi(id),
    layHoSo: TK.layHoSo,
    guiThat: guiThat || req?.app.get('guiPushThay') || guiThatWebPush,
    // Máy con dùng APK — FCM HTTP v1. Test tiêm bộ gửi giả qua `app.set('guiNativeThay')`.
    guiThatNative: req?.app.get('guiNativeThay') || app.get('guiNativeThay') || guiThatFcmV1,
    henGio: henGio || req?.app.get('henGioThay') || ((fn, ms) => setTimeout(fn, ms)),
  });
}

/**
 * Khởi động xong ⇒ hẹn lại leo thang cho báo động chưa ai phản ứng. Lỗi ở đây KHÔNG
 * được làm sập máy chủ — mất một lời nhắc lần hai còn hơn mất cả app.
 */
async function khoiPhucLeoThang() {
  try {
    const so = await (await lopBaoDong(null, { guiThat: app.get('guiPushThay') || guiThatWebPush })).khoiPhucHenGio();
    if (so > 0) console.log(`[bao-dong] hẹn lại ${so} lượt leo thang sau khi khởi động`);
  } catch (e) {
    console.error('[bao-dong] không khôi phục được hẹn giờ leo thang:', e?.message);
  }
}

const baoDongRoute = (fn) => async (req, res) => {
  try {
    return res.json(await fn(req));
  } catch (e) {
    if (e instanceof BDG.LoiBaoDong) return res.status(e.http).json({ maLoi: e.ma });
    console.error('[bao-dong]', e?.message);
    return res.status(500).json({ maLoi: 'LOI_MAY_CHU' });
  }
};

/** Máy CON bật nhận cảnh báo (Web Push). Lưu theo tài khoản con, tối đa 5 máy. */
app.post('/api/gia-dinh/nhan-canh-bao', chanDoc, canPhien, baoDongRoute(async (req) =>
  BDG.dangKyNhan(await KP.khoChung(), req.taiKhoanId, req.body?.dangKy, req.body?.lang)));

app.post('/api/gia-dinh/nhan-canh-bao/tat', chanDoc, canPhien, baoDongRoute(async (req) =>
  BDG.tatNhan(await KP.khoChung(), req.taiKhoanId, req.body?.endpoint)));

/** Máy BỐ MẸ: ai trong vòng đã bật nhận — để "chưa báo được" không trông như "đã báo" (§4.3). */
app.get('/api/gia-dinh/tinh-trang-bao', canPhien, chanGiaDinh, baoDongRoute(async (req) =>
  (await lopBaoDong(req)).tinhTrang(req.taiKhoanId)));

/** Máy BỐ MẸ gửi báo động. Chỉ đúng ba trường mã được chuyển tiếp. */
app.post('/api/gia-dinh/bao-dong', canPhien, baoDongRoute(async (req) => {
  const { loaiSuKien, nhan, hoKichBan } = req.body || {};
  return (await lopBaoDong(req)).baoDong(req.taiKhoanId, { loaiSuKien, nhan, hoKichBan });
}));

/** Máy BỐ MẸ báo hành động đã làm (mã) — con thấy được, và leo thang tự dừng. */
app.post('/api/gia-dinh/trang-thai', canPhien, baoDongRoute(async (req) =>
  (await lopBaoDong(req)).capNhat(req.taiKhoanId, req.body?.suKienId, req.body?.hanhDong)));

app.get('/api/gia-dinh/su-kien/:id', canPhien, chanGiaDinh, baoDongRoute(async (req) =>
  (await lopBaoDong(req)).docSuKien(req.taiKhoanId, req.params.id)));

/**
 * ══════════ CHÌA KHOÁ THỨ HAI — Phần 5 (23/9/2026) ══════════
 * Xem `src/chia-khoa-thu-hai.js`. Mọi id lấy TỪ PHIÊN; chỉ mã khoảng tiền, không số,
 * không người nhận (§6.9). Không hứa chặn giao dịch thật (§12) — "ngân hàng" dùng
 * đường này là màn MÔ PHỎNG.
 */
const CK = require('./src/chia-khoa-thu-hai');

const chiaKhoaRoute = (fn) => async (req, res) => {
  try {
    return res.json(await fn(req));
  } catch (e) {
    if (e instanceof CK.LoiChiaKhoa) return res.status(e.http).json({ maLoi: e.ma });
    if (e instanceof KP.LoiProof) return res.status(e.http).json({ maLoi: e.ma });
    console.error('[chia-khoa]', e?.message);
    return res.status(500).json({ maLoi: 'LOI_MAY_CHU' });
  }
};

app.get('/api/gia-dinh/chia-khoa', canPhien, chanGiaDinh, chiaKhoaRoute(async (req) =>
  CK.docCaiDat(await KP.khoChung(), req.taiKhoanId)));

app.put('/api/gia-dinh/chia-khoa', chanProof, canPhien, chiaKhoaRoute(async (req) =>
  CK.datCaiDat(await KP.khoChung(), req.taiKhoanId, req.body)));

/** "Ngân hàng" (mô phỏng) hỏi: khoản này có cần con xác nhận không. */
app.post('/api/chia-khoa/kiem', chanDoc, canPhien, chiaKhoaRoute(async (req) => {
  const caiDat = await CK.docCaiDat(await KP.khoChung(), req.taiKhoanId);
  return { ...caiDat, canXacNhan: CK.canXacNhan(caiDat, { khoangTien: req.body?.khoangTien, nguoiNhanMoi: req.body?.nguoiNhanMoi }) };
}));

/** Bố mẹ nhờ con xác nhận ⇒ yêu cầu Khoan Proof + thông báo tới máy con. */
app.post('/api/chia-khoa/yeu-cau', chanProof, canPhien, chiaKhoaRoute(async (req) => {
  const y = await CK.taoYeuCau(req.taiKhoanId, req.body);
  const guiToi = await (await lopBaoDong(req)).baoXinXacNhan(req.taiKhoanId, y);
  return { ...y, guiToi };
}));

/** Máy CON: yêu cầu đang chờ mình ký (không cần thông báo đẩy mới thấy được). */
app.get('/api/chia-khoa/dang-cho', canPhien, chanGiaDinh, chiaKhoaRoute(async (req) =>
  CK.dangCho(await KP.khoChung(), req.taiKhoanId, TK.layHoSo)));

/** Máy CON: đề bài để passkey ký đúng yêu cầu này. */
app.get('/api/chia-khoa/yeu-cau/:id/tuy-chon', canPhien, chanGiaDinh, chiaKhoaRoute(async (req) =>
  CK.tuyChonKy(await KP.khoChung(), req.params.id, req.taiKhoanId)));

/** Máy CON bấm "Gọi ngay" — ghi TRƯỚC khi mở trình gọi, để leo thang không báo thừa. */
app.post('/api/gia-dinh/su-kien/:id/con-da-goi', canPhien, baoDongRoute(async (req) =>
  (await lopBaoDong(req)).conDaGoi(req.taiKhoanId, req.params.id)));

/*
 * "CÓ PHẢI CON ĐANG GỌI KHÔNG?" — bố mẹ hỏi, con trả lời Có/Không (23/9/2026).
 * ⚠️ §6.10 — đường báo gia đình KHÔNG gắn bộ giới hạn lượt: bác bấm lần thứ ba
 * vì lo mà bị chặn là hỏng đúng lúc cần nhất.
 */
app.post('/api/gia-dinh/hoi-con', canPhien, baoDongRoute(async (req) =>
  (await lopBaoDong(req)).hoiCon(req.taiKhoanId)));
app.get('/api/gia-dinh/hoi-con/dang-cho', canPhien, baoDongRoute(async (req) =>
  (await lopBaoDong(req)).hoiDangCho(req.taiKhoanId)));
app.get('/api/gia-dinh/hoi-con/luong', canPhien, async (req, res) => {
  res.writeHead(200, {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache, no-transform',
    connection: 'keep-alive',
    'x-accel-buffering': 'no',
  });
  const guiSuKien = (suKien) => {
    try { res.write(`data: ${JSON.stringify(suKien)}\n\n`); } catch {}
  };
  guiSuKien({ loai: 'ket_noi', luc: Date.now() });
  const huyNghe = BDG.dangKyNgheHoi(req.taiKhoanId, guiSuKien);
  const nhipGiu = setInterval(() => {
    try { res.write(': ping\n\n'); } catch {}
  }, 20_000);
  req.on('close', () => {
    clearInterval(nhipGiu);
    huyNghe();
  });
});
app.get('/api/gia-dinh/cho-con-nhac-khan', canPhien, chanGiaDinh, baoDongRoute(async (req) =>
  (await lopBaoDong(req)).docChoConNhacKhan(req.taiKhoanId)));
app.put('/api/gia-dinh/cho-con-nhac-khan', chanProof, canPhien, baoDongRoute(async (req) =>
  (await lopBaoDong(req)).datChoConNhacKhan(req.taiKhoanId, req.body?.choConNhacKhan)));
app.post('/api/gia-dinh/nhac-bo-me', canPhien, baoDongRoute(async (req) =>
  (await lopBaoDong(req)).nhacBoMe(req.taiKhoanId, req.body?.boMeId)));

app.get('/api/gia-dinh/hoi-con/:id', canPhien, baoDongRoute(async (req) =>
  (await lopBaoDong(req)).docHoi(req.taiKhoanId, req.params.id)));
app.post('/api/gia-dinh/hoi-con/:id/xac-nhan-may', canPhien, baoDongRoute(async (req) =>
  (await lopBaoDong(req)).xacNhanMayCon(req.taiKhoanId, req.params.id)));
app.post('/api/gia-dinh/hoi-con/:id/tra-loi', canPhien, baoDongRoute(async (req) =>
  (await lopBaoDong(req)).traLoiHoi(req.taiKhoanId, req.params.id, req.body?.traLoi)));

/** §9.8 — chủ tài khoản thu hồi bất cứ lúc nào, KHÔNG cần người con đồng ý. */
app.post('/api/proof/thu-hoi', chanProof, canPhien,
  proof((req) => KP.thuHoiGhep(req.taiKhoanId, req.body?.thanhVienId)));

/**
 * ─────────────────── KÝ MỘT YÊU CẦU CỤ THỂ ───────────────────
 *
 * ⚠️ `chuTaiKhoanId` LẤY TỪ PHIÊN, KHÔNG TỪ THÂN YÊU CẦU. Cho người gọi tự khai
 * chủ tài khoản là cho họ tạo yêu cầu nhân danh nhà người khác.
 */
app.post('/api/proof/yeu-cau/tao', chanProof, canPhien, proof(async (req) => {
  const y = await KY.taoYeuCau({
    chuTaiKhoanId: req.taiKhoanId,
    caseId: req.body?.caseId,
    khoangTien: req.body?.khoangTien,   // KHOẢNG, không phải số chính xác (§6.9)
    hanhDong: req.body?.hanhDong,
    nguoiYeuCau: req.body?.nguoiYeuCau,
  });
  // Không trả `nonce` ra ngoài: nó nằm trong payload đã băm, người ký không cần.
  const { nonce, ...raNgoai } = y;
  void nonce;
  return raNgoai;
}));

/** Cả hai đầu cùng hỏi trạng thái ở đây. Không có gì bí mật trong phản hồi. */
app.get('/api/proof/yeu-cau/:yeuCauId', canPhien, chanGiaDinh,
  proof((req) => KY.docYeuCau(req.params.yeuCauId, { nguoiDoc: req.taiKhoanId })));

/**
 * Người con ký — XÁC NHẬN hoặc TỪ CHỐI, cả hai đều được ký.
 *
 * ⚠️ §11 — phản hồi chỉ nói AI ĐÃ KÝ. Không nói yêu cầu tốt hay xấu: tài khoản
 * của Minh vẫn có thể bị chiếm quyền, VÀ dạng lạm dụng tài chính người cao tuổi
 * phổ biến nhất là do người trong nhà gây ra.
 */
app.post('/api/proof/yeu-cau/:yeuCauId/ky', chanProof, canPhien,
  proof((req) => KY.xacMinhChuKy({
    yeuCauId: req.params.yeuCauId,
    taiKhoanId: req.taiKhoanId,
    quyetDinh: req.body?.quyetDinh,
    phanHoi: req.body?.phanHoi,
  })));

/**
 * VERIFIED REQUEST — CHIỀU KIỂM.
 *
 * ⚠️ "KHÔNG TÌM THẤY" LÀ TRẠNG THÁI BÌNH THƯỜNG, không phải tín hiệu lừa đảo.
 * Hầu như không ai dùng tính năng này nên nó bật cả với yêu cầu THẬT. Frontend
 * phải hiện đúng câu "Khoan Đã chưa tìm thấy yêu cầu đã xác thực từ …" — KHÔNG
 * được thành "… không hề gửi yêu cầu này", vì app không biết điều đó.
 *
 * Route này KHÔNG trả nhãn rủi ro. Nó trả trạng thái hiểu biết, và frontend gọi
 * /api/analyze riêng như mọi khi.
 */
app.get('/api/proof/chieu-kiem/:caseId', chanProof, canPhien,
  proof((req) => VR.traYeuCauDaKy({
    chuTaiKhoanId: req.taiKhoanId, caseId: req.params.caseId,
  })));

/**
 * §16.1 — KỊCH BẢN ĐI TIẾP. Dự báo các bước kế tiếp của một họ lừa đảo.
 *
 * ⚠️ KHÔNG THÊM TRƯỜNG NÀO VÀO PHẢN HỒI POST /api/analyze.
 * Frontend đã cầm sẵn `hoKichBan` từ §HĐ, nó tự gọi tiếp. Không đàm phán lại
 * hợp đồng chỉ để tiết kiệm một lượt gọi.
 *
 * ⚠️ THUẦN ĐỌC. Route này KHÔNG nhận nội dung người dùng — chỉ hai mã enum trên
 * URL. Không ghi gì, không gọi AI, không chạm decision-engine. Mã lạ ⇒ mảng
 * rỗng, không phải lỗi: người dùng gõ sai URL cũng không được thấy màn đỏ.
 *
 * ⚠️ §4.2 — hạng mục này nằm SAU decision-engine và CHỈ ĐỂ HIỂN THỊ. Nó không
 * bao giờ được đụng vào `nhan` hay điểm số. Hàng rào:
 * test/kich-ban-khong-ha-muc.test.js chạy 445 mẫu hai lượt.
 */
/**
 * CÂU ĐÁNG NGỜ TRONG TIN (23/12/2026) — xem src/cau-dang-ngo.js. Đường RIÊNG vì hợp đồng
 * `/api/analyze` không được thêm trường. Không trả nhãn, không ghi nội dung tin.
 */
app.post('/api/cau-dang-ngo', chanDoc, (req, res) => {
  const { vanBan } = req.body || {};
  if (typeof vanBan !== 'string' || !vanBan.trim()) return res.status(400).json({ maLoi: 'THIEU_NOI_DUNG' });
  if (vanBan.length > GIOI_HAN_VAN_BAN) return res.status(413).json({ maLoi: 'NOI_DUNG_QUA_DAI' });
  return res.json(cauDangNgo(vanBan));
});

app.get('/api/kich-ban/:hoKichBan', chanDoc, (req, res) => {
  const { hoKichBan } = req.params;
  // Thiếu `giaiDoan` ⇒ coi như mới bị tiếp cận: trả về từ bước sớm nhất. Đây là
  // lựa chọn AN TOÀN — thà dự báo thừa một bước đã qua còn hơn giấu bước sắp tới.
  const giaiDoan = typeof req.query.giaiDoan === 'string' && req.query.giaiDoan
    ? req.query.giaiDoan : GIAI_DOAN[0];

  return res.json({
    hoKichBan,
    giaiDoan,
    buoc: buocTiepTheo(hoKichBan, giaiDoan),
  });
});

/**
 * TIN LỪA ĐẢO TỪ BÁO THẬT.
 *
 * ⚠️ §11 — MỖI TIN MANG TÊN BÁO VÀ ĐƯỜNG DẪN GỐC. Danh sách tin cứng trước đây
 * không có nguồn nào; đó đúng là "cảnh báo không có nguồn" mà §11 cấm.
 *
 * ⚠️ §4.3 — `chuaLayDuoc` KHÔNG RỖNG THÌ FRONTEND PHẢI HIỆN.
 * Mất mạng, báo đổi địa chỉ, đường hầm chết — cả ba đều cho danh sách rỗng.
 * Trả `[]` trơn là để màn hình nói "dạo này không có vụ lừa đảo nào".
 *
 * ⚠️ KHÔNG CHẶN ĐƯỜNG PHÂN TÍCH (§6.7). Có bộ nhớ đệm 30 phút trên đĩa và hạn
 * giờ 8 giây mỗi tờ báo; không lượt `/api/analyze` nào chờ ở đây.
 */
app.get('/api/tin-lua-dao', chanDoc, async (req, res) => {
  // Ngôn ngữ lạ ⇒ tiếng Việt. Tham số này KHÔNG phải nội dung người dùng,
  // chỉ là một trong hai giá trị enum — không có gì để lọc thêm.
  const lang = req.query.lang === 'en' ? 'en' : 'vi';
  const d = await tinLuaDao({ lang });
  return res.json({
    tin: d.tin,
    soNguon: d.soNguon,
    soNguonDoc: d.soNguonDoc,
    luc: d.luc,
    chuaLayDuoc: d.chuaLayDuoc,
    tuDem: d.tuDem,
  });
});

/**
 * §6.11 — BỘ NHỚ VỤ VIỆC.
 *
 * ⚠️ §6.9 — máy chủ KHÔNG lưu nội dung thô. Sự kiện chỉ mang THỰC THỂ ĐÃ TRÍCH
 * (số điện thoại, tên miền, tổ chức bị giả danh) — đủ để ghép hồ sơ, không đủ
 * để dựng lại tin nhắn.
 *
 * ⚠️ §6.11 — route này KHÔNG TỰ GỘP. Nó trả về CÂU HỎI để người dùng quyết.
 */
/** Mã lý do do máy gửi lên (kết quả lượt /api/analyze vừa xong) — chỉ nhận mã có trong registry. */
const locMaLyDo = (ds) => (Array.isArray(ds) ? ds : [])
  .filter((m) => typeof m === 'string' && laTinHieu(m)).slice(0, 40);

app.post('/api/vu-viec/ung-vien', chanVuViec, async (req, res) => {
  const { vanBan, kenh, thoiDiem, hoSoDangMo, maLyDo } = req.body || {};
  if (typeof vanBan !== 'string' || !vanBan.trim()) {
    return res.status(400).json({ maLoi: 'THIEU_DAU_VAO' });
  }
  const moc = Number.isFinite(thoiDiem) ? thoiDiem : Date.now();
  const env = analyze({ vanBan });
  /*
   * Giai đoạn của sự kiện lấy từ kết quả ĐẦY ĐỦ vừa trả cho máy (có AI) nếu máy
   * gửi kèm — tầng luật một mình hay thấy thiếu. Chỉ HỢP thêm mã, không bớt.
   */
  const maDayDu = [...new Set([...(env.maLyDo || []), ...locMaLyDo(maLyDo)])];
  const sk = taoSuKien({ vanBan, envelope: { ...env, maLyDo: maDayDu }, kenh, thoiDiem: moc });
  const hoSoSach = (Array.isArray(hoSoDangMo) ? hoSoDangMo : []).slice(0, 20)
    .map((h) => locHoSo(h, laTinHieu)).filter(Boolean);
  const ungVien = timHoSoCoTheGop(sk, hoSoSach, moc);

  return res.json({
    // Thực thể đã trích — KHÔNG có nội dung thô ở đây.
    suKien: { kenh: sk.kenh ?? null, giaiDoan: sk.giaiDoan, thucThe: sk.thucThe, maLyDo: sk.maLyDo, thoiDiem: moc },
    cauHoiGop: dungCauHoiGop(ungVien),
    baLop: baLop(ungVien?.hoSo ?? null, env),
  });
});

/**
 * Phụ lục A.8 — tín hiệu CASE_* CHỈ được tính SAU KHI người dùng xác nhận gộp.
 * Nên đây là route RIÊNG, và nó đòi cờ xác nhận rõ ràng.
 */
app.post('/api/vu-viec/gop', chanVuViec, async (req, res) => {
  const { vanBan, kenh, thoiDiem, hoSo: hoSoTho, daXacNhanGop, maLyDo } = req.body || {};
  if (daXacNhanGop !== true) {
    return res.status(400).json({ maLoi: 'CHUA_XAC_NHAN_GOP' });
  }
  if (typeof vanBan !== 'string' || !vanBan.trim()) {
    return res.status(400).json({ maLoi: 'THIEU_DAU_VAO' });
  }
  const moc = Number.isFinite(thoiDiem) ? thoiDiem : Date.now();
  const hoSo = locHoSo(hoSoTho, laTinHieu);
  const maHienTai = locMaLyDo(maLyDo);
  const env0 = analyze({ vanBan });
  const maDayDu = [...new Set([...(env0.maLyDo || []), ...maHienTai])];
  const sk = taoSuKien({ vanBan, envelope: { ...env0, maLyDo: maDayDu }, kenh, thoiDiem: moc });
  const tinHieu = tinHieuCase(hoSo, sk, { daXacNhanGop: true });
  const mangTheo = tinHieuMangTheo(hoSo, maHienTai, { daXacNhanGop: true });

  /*
   * ⚠️ KÊNH `tinHieuVuViec`, KHÔNG PHẢI `llmSignals` — xem khối ghi chú trong
   * pipeline.js. Lượt này KHÔNG gọi AI, nên `aiDaChay` trả về false là SỰ THẬT;
   * máy giữ `aiDaChay` của lượt /api/analyze gốc khi ghép hai kết quả.
   */
  const env = analyze({ vanBan, tinHieuVuViec: [...tinHieu, ...mangTheo] });
  return res.json({
    ...toHopDong(env),
    tinHieuVuViec: tinHieu.map((t) => t.id),
    tinHieuMangTheo: mangTheo.map((t) => t.id),
    suKien: { kenh: sk.kenh ?? null, giaiDoan: sk.giaiDoan, thucThe: sk.thucThe, maLyDo: sk.maLyDo, thoiDiem: moc },
  });
});

/**
 * §2B.5 · §9.6 — KẾ HOẠCH PHỤC HỒI.
 * Không cần đăng nhập: người vừa mất tiền mà gặp màn đăng nhập thì họ đóng app.
 */
app.get('/api/ke-hoach-phuc-hoi', (req, res) => {
  res.json(layKeHoachPhucHoi(req.query.nuoc));
});

/** Ra-đa: trả NGỮ CẢNH. §4.2 — không đụng vào mức rủi ro. */
const khoIntel = taoKho();

/*
 * CẢNH BÁO CHÍNH THỨC — nạp một lần lúc khởi động, từ tệp trong mã nguồn.
 *
 * `require` chứ không đọc bằng `fs`: esbuild gói tệp JSON vào `dist/server.cjs`,
 * nên bản chạy trên Render không phụ thuộc thư mục làm việc.
 *
 * ⚠️ HỎNG THÌ KHO RỖNG, MÁY CHỦ VẪN CHẠY. Ra-đa là ngữ cảnh đi kèm; phân tích
 * lừa đảo không được chết theo một tệp dữ liệu gõ sai.
 */
let ketQuaNapRaDa = null; // đọc ở /api/suc-khoe — null = chưa nạp được
try {
  const kq = napTuDuLieu(khoIntel, require('./data/canh-bao-chinh-thuc.json'));
  ketQuaNapRaDa = { nap: kq.nap, daDuyet: kq.daDuyet, loi: kq.loi.length };
  console.log(`[ra-da] nạp ${kq.nap} cảnh báo chính thức, ${kq.daDuyet} đã duyệt, ${kq.loi.length} lỗi`);
  for (const l of kq.loi) console.error('[ra-da]', l.id, l.ma);
} catch (e) {
  console.error('[ra-da] không nạp được tệp cảnh báo chính thức:', e?.message);
}

/*
 * TÊN MIỀN LỪA ĐẢO ĐÃ BIẾT — nạp sẵn lúc khởi động (~0,4 giây cho ~11.000 tên miền), để lượt
 * phân tích đầu tiên có đường link không phải gánh thời gian nạp. Hỏng thì danh sách rỗng,
 * phân tích vẫn chạy — xem `detect/mien-lua-da-biet.js`.
 */
try {
  const tk = require('./src/detect/mien-lua-da-biet').thongKeMienLua();
  console.log(`[mien-lua] nạp ${tk.tongTenMien} tên miền (crawl ${tk.crawl}, nền tảng ${tk.crawlNenTang}, SMS thật ${tk.smsThat}), hash ${tk.phienBanHash}`);
} catch (e) {
  console.error('[mien-lua] không nạp được danh sách tên miền:', e?.message);
}

/*
 * ⚠️ NHẬN MÃ, KHÔNG NHẬN NỘI DUNG. Giao diện gửi `hoKichBan` + `maLyDo` của
 * lượt phân tích bác đang xem. Gửi kèm `vanBan` cũng bị bỏ — xem `docMaRaDa`.
 */
/*
 * RA-ĐA CỘNG ĐỒNG ε-LDP (27/12/2026) — xem docs/specs/ra-da-ldp-v1.md.
 * Báo cáo tới đây đã bị làm nhiễu trên máy bác; máy chủ cộng vào bộ đếm rồi bỏ.
 * ⚠️ Không ghi log thân yêu cầu hay IP của hai route này.
 */
const raDaLdp = taoRaDaCongDong({ layKho: () => KP.khoChung() });
app.post('/api/ra-da/bao-cao', gioiHanTanSuat('ra_da_ldp', 10), async (req, res) => {
  try {
    const kq = await raDaLdp.nhan(req.body, req.ip);
    if (kq.ok) return res.status(202).json({ ok: true });
    return res.status(kq.maLoi === 'RATE_LIMITED' ? 429 : 400).json({ maLoi: kq.maLoi });
  } catch { return res.status(500).json({ maLoi: 'LOI_MAY_CHU' }); }
});
app.get('/api/ra-da/song', chanDoc, async (req, res) => {
  try { return res.json(await raDaLdp.docSong()); } catch { return res.status(500).json({ maLoi: 'LOI_MAY_CHU' }); }
});

/*
 * BÁO CÁO ẨN DANH (28/12/2026) — RSA mù, xem docs/specs/bao-cao-an-danh-v1.md.
 * ⚠️ Không ghi log thân yêu cầu hay IP của ba route này. Đủ đồng thuận chỉ là "chờ người duyệt".
 */
const baoCaoAnDanh = taoBaoCaoAnDanh({ layKho: () => KP.khoChung(), mangCua });
const traBaoCao = (viec) => async (req, res) => {
  try {
    const kq = await viec(req);
    if (kq.ok === false) return res.status(kq.maLoi === 'RATE_LIMITED' ? 429 : kq.maLoi === 'KHOA_DA_DOI' || kq.maLoi === 'THE_DA_DUNG' ? 409 : 400).json({ maLoi: kq.maLoi });
    return res.json(kq);
  } catch { return res.status(500).json({ maLoi: 'LOI_MAY_CHU' }); }
};
app.get('/api/bao-cao-an-danh/khoa', chanDoc, traBaoCao(() => baoCaoAnDanh.congBoKhoa()));
app.post('/api/bao-cao-an-danh/the', gioiHanTanSuat('the_an_danh', 10), traBaoCao((req) => baoCaoAnDanh.capThe(req.body, req.ip)));
app.post('/api/bao-cao-an-danh', gioiHanTanSuat('bao_cao_an_danh', 20), traBaoCao((req) => baoCaoAnDanh.nhanBaoCao(req.body, req.ip)));

app.post('/api/ra-da', chanDoc, (req, res) => {
  const vao = docMaRaDa(req.body);
  if (!vao.ok) return res.status(400).json({ maLoi: vao.maLoi });
  res.json(traNguCanh(khoIntel, vao));
});

/** Cộng đồng cảnh giác — nhận lời kể ẩn danh, chỉ trả bản đã duyệt. */
app.get('/api/cong-dong/canh-giac', chanDoc, (req, res) => {
  res.json({ baiViet: CONG_DONG.layDaDuyet(), thongKe: CONG_DONG.layThongKe() });
});

app.post('/api/cong-dong/canh-giac', chanDoc, async (req, res) => {
  try {
    const ban = await CONG_DONG.taoBanChoDuyet(req.body?.noiDung);
    // Không trả nội dung gốc — kể cả cho chính máy vừa gửi.
    res.status(202).json({ ok: true, id: ban.id, trangThai: ban.trangThai, aiDaChay: ban.aiDaChay });
  } catch (e) {
    const ma = e?.message === 'NOI_DUNG_QUA_NGAN' ? e.message : 'KHONG_TAO_DUOC_BAI';
    res.status(400).json({ ok: false, maLoi: ma });
  }
});

/**
 * ══════════ TỪ VỰNG ĐỘNG — cổng quản trị (3/10/2026) ══════════
 * Luồng ứng viên → AI duyệt trước → NGƯỜI duyệt: xem `src/tu-vung-dong.js`.
 * Mọi route dưới đây đòi `x-khoan-da-review-token` đúng bằng `KHOAN_DA_REVIEW_TOKEN`;
 * chưa đặt biến đó thì cổng ĐÓNG (không có mật khẩu mặc định). Không dính tài khoản
 * người dùng và không route nào nhận nội dung tin nhắn của người dùng.
 */
// Mã chỉ hiện ở trang quản trị (không tới người dùng cuối) nên không cần câu trong catalog.
const MA_AI_TAT_QUAN_TRI = 'KHONG_GOI_AI';
function dungToken(req) {
  const that = process.env.KHOAN_DA_REVIEW_TOKEN;
  const gui = req.get('x-khoan-da-review-token');
  if (!that || typeof gui !== 'string') return false;
  const a = crypto.createHash('sha256').update(gui).digest();
  const b = crypto.createHash('sha256').update(that).digest();
  return crypto.timingSafeEqual(a, b);
}
const canTokenQuanTri = (req, res, next) => (dungToken(req) ? next() : res.status(403).json({ ok: false, maLoi: 'KHONG_GOI_DUOC' }));
const baoLoiTuVung = (res, e) => (e instanceof TV.LoiTuVung
  ? res.status(e.ma === 'KHONG_THAY_UNG_VIEN' ? 404 : 409).json({ ok: false, maLoi: e.ma, chiTiet: e.chiTiet ?? null })
  : res.status(500).json({ ok: false, maLoi: 'LOI_MAY_CHU' }));

app.get('/api/admin/tu-vung', chanDoc, canTokenQuanTri, async (req, res) => {
  try {
    const ds = await TV.liet(await KP.khoChung());
    res.json({ ok: true, tinHieuChoPhep: TV.TIN_HIEU_CHO_PHEP, ungVien: ds, soDangNap: ds.filter((u) => u.trangThai === 'da_nap').length });
  } catch (e) { baoLoiTuVung(res, e); }
});
app.post('/api/admin/tu-vung/de-xuat', chanDoc, canTokenQuanTri, async (req, res) => {
  try {
    const b = req.body || {};
    const r = await TV.deXuat(await KP.khoChung(), { cum: b.cum, tinHieu: b.tinHieu, nguon: b.nguon, trichBao: b.trichBao, tu: 'quan_tri' });
    if (r.loi) return res.status(400).json({ ok: false, maLoi: r.loi, chiTiet: r.chiTiet ?? null });
    // AI duyệt trước chạy nền; không chặn người quản trị.
    if (!r.trung && !KHONG_GOI_AI) void TV.aiDuyetTruoc(await KP.khoChung(), r.ungVien.id).catch(() => {});
    return res.json({ ok: true, ungVien: r.ungVien, trung: r.trung === true });
  } catch (e) { return baoLoiTuVung(res, e); }
});
app.post('/api/admin/tu-vung/thu-thap', chanDoc, canTokenQuanTri, async (req, res) => {
  if (KHONG_GOI_AI) return res.json({ ok: true, ketQua: { daChay: false, loi: 'KHONG_GOI_AI' } });
  try { return res.json({ ok: true, ketQua: await TV.thuThap(await KP.khoChung()) }); } catch (e) { return baoLoiTuVung(res, e); }
});
app.post('/api/admin/tu-vung/:id/ai', chanDoc, canTokenQuanTri, async (req, res) => {
  if (KHONG_GOI_AI) return res.json({ ok: false, maLoi: MA_AI_TAT_QUAN_TRI });
  try { return res.json({ ok: true, ungVien: await TV.aiDuyetTruoc(await KP.khoChung(), req.params.id) }); } catch (e) { return baoLoiTuVung(res, e); }
});
for (const [duong, ham] of [['duyet', 'duyet'], ['tu-choi', 'tuChoi'], ['go', 'go']]) {
  app.post(`/api/admin/tu-vung/:id/${duong}`, chanDoc, canTokenQuanTri, async (req, res) => {
    try { return res.json({ ok: true, ungVien: await TV[ham](await KP.khoChung(), req.params.id) }); } catch (e) { return baoLoiTuVung(res, e); }
  });
}

/** Kiểm tra chéo ẩn danh mã băm SHA-256 (64 hex) của STK — không bao giờ nhận STK thô (§6.9). */
app.post('/api/cong-dong/kiem-hash-stk', chanDoc, (req, res) => {
  const kq = CONG_DONG.kiemHashStk(req.body?.hashSha256);
  if (!kq.hopLe) return res.status(400).json({ ok: false, maLoi: 'HASH_KHONG_HOP_LE' });
  return res.json({ ok: true, trung: kq.trung, soLuongKho: kq.soLuongKho });
});

/** Cổng duyệt nội bộ — không có đường duyệt công khai. */
app.post('/api/cong-dong/canh-giac/:id/duyet', chanDoc, (req, res) => {
  const ban = CONG_DONG.duyet(req.params.id, req.get('x-khoan-da-review-token'), { hashStk: req.body?.hashSha256 });
  if (!ban) return res.status(403).json({ ok: false, maLoi: 'KHONG_GOI_DUOC' });
  return res.json({ ok: true, baiViet: ban });
});

/**
 * §9.4 — CẢNH BÁO NGƯỜI THÂN.
 * ⚠️ Trả về TRẠNG THÁI GIAO NHẬN TRUNG THỰC. Endpoint trả thành công KHÔNG
 * đồng nghĩa người thân đã thấy, và tuyệt đối không có "đã đọc và hiểu" (§11).
 */
/**
 * ⚠️ KHÔNG CÓ GIỚI HẠN TẦN SUẤT Ở ĐÂY, VÀ ĐÓ LÀ CHỦ Ý.
 *
 * §6.10 ghi thẳng: "RATE_LIMITED KHÔNG được chặn nút gọi người thân." Route
 * này TỪNG có `gioiHanTanSuat` — tức là bấm quá 30 lần trong một phút thì nút
 * báo cho con cháu ngừng hoạt động, đúng lúc người ta đang hoảng và bấm nhiều.
 * Tệ nhất có thể xảy ra khi bỏ giới hạn: người dùng làm phiền chính gia đình
 * mình. Tệ nhất khi giữ giới hạn: không ai trong nhà biết bác đang bị lừa.
 */
app.post('/api/canh-bao-nguoi-than', async (req, res) => {
  const { vongTron, vanBan, soTien, huyLanNay, thoiDiem } = req.body || {};
  if (!vongTron || typeof vongTron !== 'object') {
    return res.status(400).json({ maLoi: 'THIEU_VONG_TRON' });
  }
  const env = analyze({ vanBan: typeof vanBan === 'string' ? vanBan : '' });
  const quyet = TC.nenTuDongCanhBao(vongTron, { canThiep: env.canThiep, huyLanNay: huyLanNay === true });
  if (!quyet.gui) return res.json({ daGui: false, lyDo: quyet.lyDo });

  const payload = TC.dungPayloadCanhBao(vongTron, {
    envelope: env, soTien, thoiDiem: Number.isFinite(thoiDiem) ? thoiDiem : Date.now(),
  });
  let endpointOk = false;
  try {
    const kho = await KP.khoChung();
    const gui = await guiPushHaiPhia({
      kho,
      nguoiNhanId: quyet.nguoiNhanId,
      payloadNguoiThan: { nhan: env.nhan, canhBaoId: `nt_${Date.now()}` },
      guiThat: req.app.get('guiPushThay') || guiThatWebPush,
      guiThatNative: req.app.get('guiNativeThay') || guiThatFcmV1,
    });
    endpointOk = gui.endpointOk === true;
  } catch {
    endpointOk = false;
  }
  return res.json({
    daGui: true,
    nguoiNhanId: quyet.nguoiNhanId,
    payload,
    trangThai: TC.trangThaiGiaoNhan({ endpointOk, coSuKienMo: false }),
  });
});


/* ══════════════════════════════════════════════════════════════════════════
 * PHÁT HIỆN THỤ ĐỘNG — tin nhắn / thông báo đến, và ứng dụng lạ vừa cài.
 *
 * ⚠️ Đường này KHÔNG thuộc §HĐ. `/api/analyze` giữ nguyên bảy trường của hợp
 * đồng; `/api/detect` là luồng KHÁC (thông báo đến, không phải người dùng dán
 * nội dung) nên nó có hình dạng riêng — và vì thế nó KHÔNG được phép làm đổi
 * hình dạng của `/api/analyze`. Hai luồng, một bộ luật.
 * ══════════════════════════════════════════════════════════════════════════ */

const DETECT = require('./src/detect');
const { boLuat } = require('./src/detect/bo-luat-store');
const { taoKhoXacMinh, tinhChinhTang2 } = require('./src/detect/tang-2');
const UDL = require('./src/detect/ung-dung-la');
const CB = require('./src/canh-bao-hai-phia');
const DT = require('./src/dien-tap');
const BCT = require('./src/bao-cao-tuan');

const khoXacMinh = taoKhoXacMinh();
const khoCanhBao = CB.taoKhoCanhBao();
const khoDienTap = DT.taoKhoDienTap();

/** Số lượt đã quét — để báo cáo tuần nói được "đã quét bao nhiêu". */
let soLuotQuet = 0;

/** POST /api/detect — tầng 0 + tầng 1, ĐỒNG BỘ, chạy được khi mất AI. */
app.post('/api/detect', chanPhanTich, (req, res) => {
  const { nguon, nguoiGui, noiDung, thoiDiem, danhBa, ngonNgu, doTinCayDauVao } = req.body || {};
  if (typeof noiDung !== 'string') return res.status(400).json({ maLoi: 'THIEU_NOI_DUNG' });
  if (noiDung.length > GIOI_HAN_VAN_BAN) return res.status(413).json({ maLoi: 'NOI_DUNG_QUA_DAI' });

  soLuotQuet += 1;
  return res.json(DETECT.analyze(
    { nguon, nguoiGui, noiDung, thoiDiem },
    { danhBa, ngonNgu, doTinCayDauVao },
  ));
});

/**
 * POST /api/detect/verify — TẦNG 2.
 * ⚠️ Nhận TÊN MIỀN và BĂM số tài khoản, KHÔNG nhận nội dung tin nhắn.
 * "Không trùng" KHÔNG phải là "sạch" (§4.3) — client giữ nguyên nhãn tầng 0.
 */
app.post('/api/detect/verify', chanDoc, (req, res) => {
  const { tenMien, bamSoTaiKhoan, nhanTang0 } = req.body || {};
  const doiChieu = khoXacMinh.doiChieu({
    tenMien: Array.isArray(tenMien) ? tenMien.slice(0, 20) : [],
    bamSoTaiKhoan: Array.isArray(bamSoTaiKhoan) ? bamSoTaiKhoan.slice(0, 20) : [],
  });
  const tinhChinh = tinhChinhTang2({ nhan: nhanTang0 || 'CHUA_THAY' }, doiChieu);
  res.json({ ...doiChieu, nhanSauTang2: tinhChinh.nhan, tang2: tinhChinh.tang2 });
});

/** GET /api/detect/mien-lua-delta — gói thêm/bớt tên miền đã ký, app tự kiểm lại chữ ký trên máy. 204 khi chưa có. */
app.get('/api/detect/mien-lua-delta', chanDoc, (req, res) => {
  const chu = require('./src/detect/mien-lua-da-biet').deltaHienTai();
  if (!chu) return res.status(204).end();
  return res.type('application/json').send(chu);
});

/**
 * GET /api/detect/bo-luat — bộ luật đang hiệu lực, để client tải về và cache.
 * Chiêu lừa đổi hằng tuần; không được bắt người dùng cập nhật app mới sửa được luật.
 */
app.get('/api/detect/bo-luat', chanDoc, (req, res) => {
  const l = boLuat();
  res.json({
    phienBan: l.phienBan,
    nguon: l.nguon,
    maoDanh: { cum: l.maoDanh },
    allowlist: { hauToChinhThuc: l.allowlistHauTo, tenMien: l.allowlistTenMien },
    thuongHieu: { muc: l.thuongHieu },
    duoiMienRuiRo: { duoi: l.duoiMienRuiRo },
    rutGon: { tenMien: l.rutGon },
    khoAppChinhThuc: { tenMien: l.khoAppChinhThuc },
    cum: {
      caiApp: l.caiApp,
      apLucThoiGian: l.apLucThoiGian,
      biMat: l.biMat,
      doiMaXacThuc: { veYeuCau: l.maXacThucYeuCau, veDoiTuong: l.maXacThucDoiTuong },
      xungDanhToChuc: { cum: l.xungDanhToChuc },
      soTaiKhoan: { nguCanh: l.nguCanhSoTaiKhoan },
    },
    dongHinh: { bang: l.dongHinh },
  });
});

/**
 * POST /api/detect/ung-dung — ứng dụng lạ vừa được cài.
 * §12 — chỉ báo. KHÔNG có đường gỡ app, không có đường khoá máy.
 */
app.post('/api/detect/ung-dung', chanPhanTich, (req, res) => {
  const {
    goi, tenHienThi, installer, thoiDiem, laCapNhat,
    quyenYeuCau, requestedPermissions, docDuocQuyen,
  } = req.body || {};
  soLuotQuet += 1;
  res.json(UDL.phanTichCaiDat({
    goi, tenHienThi, installer, thoiDiem, laCapNhat,
    quyenYeuCau, requestedPermissions, docDuocQuyen,
  }));
});

/**
 * POST /api/detect/canh-bao — phát cảnh báo hai phía.
 *
 * ⚠️ KHÔNG CÓ GIỚI HẠN TẦN SUẤT, cùng lý do đã ghi ở `/api/canh-bao-nguoi-than`:
 * §6.10 — "RATE_LIMITED KHÔNG được chặn nút gọi người thân."
 */
app.post('/api/detect/canh-bao', async (req, res, next) => {
  try {
    const {
      ketQua, vongTron, tenNguoiCaoTuoi, tenNguoiThan, chiaSeNoiDung, noiDung, huyLanNay,
    } = req.body || {};
    if (!ketQua || typeof ketQua !== 'object') return res.status(400).json({ maLoi: 'THIEU_KET_QUA' });
    if (!vongTron || typeof vongTron !== 'object') return res.status(400).json({ maLoi: 'THIEU_VONG_TRON' });

    let taiKhoanXacThuc = null;
    try {
      taiKhoanXacThuc = await KP.docPhien(req.headers.authorization);
    } catch {
      taiKhoanXacThuc = null;
    }
    const kho = await KP.khoChung();
    khoCanhBao.ganKho(kho);

    const ra = await CB.phatCanhBao({
      kq: ketQua,
      vongTron,
      kho: khoCanhBao,
      guiPush: (payloadNguoiThan, nguoiNhanId) => guiPushHaiPhia({
        kho,
        nguoiNhanId,
        payloadNguoiThan,
        guiThat: req.app.get('guiPushThay') || guiThatWebPush,
        guiThatNative: req.app.get('guiNativeThay') || guiThatFcmV1,
      }),
      chuTaiKhoanId: taiKhoanXacThuc || null,
      tenNguoiCaoTuoi,
      tenNguoiThan,
      chiaSeNoiDung,
      noiDung,
      huyLanNay,
    });
    return res.json(ra);
  } catch (e) { return next(e); }
});

/**
 * Ai được đụng vào một cảnh báo hai phía: chủ tài khoản, con cháu đang trong vòng
 * ghép, hoặc người nhận khi cảnh báo không gắn tài khoản. Người lạ ⇒ coi như
 * không tồn tại (404), không lộ việc mã `cb_…` có thật.
 */
async function quyenCanhBaoHaiPhia(banGhi, taiKhoanId) {
  const laChu = Boolean(banGhi.chuTaiKhoanId && banGhi.chuTaiKhoanId === taiKhoanId);
  const dsGhep = banGhi.chuTaiKhoanId ? await KP.danhSachDaGhep(banGhi.chuTaiKhoanId) : [];
  const laConDaGhep = dsGhep.includes(taiKhoanId);
  const laNguoiNhanKhongTaiKhoan = Boolean(!banGhi.chuTaiKhoanId && banGhi.nguoiThanId === taiKhoanId);
  return { duocXem: laChu || laConDaGhep || laNguoiNhanKhongTaiKhoan, laChu };
}

/**
 * GET /api/detect/canh-bao/:id — màn Guardian đọc chi tiết tối thiểu của cảnh báo hai phía (`cb_...`).
 * §6.9 & §9.8: chỉ chủ tài khoản, người nhận cảnh báo hoặc con cháu đang trong vòng ghép mới đọc được;
 * người lạ / người đã bị thu hồi nhận 404. Khi người thân mở, tự ghi nhận `da_mo` (§9.4).
 */
app.get('/api/detect/canh-bao/:id', canPhien, chanDoc, async (req, res) => {
  const kho = await KP.khoChung();
  await khoCanhBao.taiTuKho(kho);
  const banGhi = khoCanhBao.lay(req.params.id);
  if (!banGhi) return res.status(404).json({ maLoi: 'KHONG_CO_CANH_BAO' });

  const { duocXem, laChu } = await quyenCanhBaoHaiPhia(banGhi, req.taiKhoanId);
  if (!duocXem) return res.status(404).json({ maLoi: 'KHONG_CO_CANH_BAO' });

  if (!laChu && !banGhi.nguoiThanDaMo) {
    CB.ghiNhanMo(khoCanhBao, banGhi.id, Date.now());
  }

  let tenBoMe = null;
  if (banGhi.chuTaiKhoanId) {
    const hs = await TK.layHoSo(kho, banGhi.chuTaiKhoanId).catch(() => null);
    tenBoMe = hs?.ten || null;
  }
  const capNhat = khoCanhBao.lay(banGhi.id) || banGhi;
  return res.json({
    ...CB.tinhTrangChoNguoiThan(capNhat),
    ketQua: capNhat.ketQua || 'chua_ro',
    tenBoMe,
  });
});

/**
 * Ghi hành vi trên một cảnh báo. Đây là dữ liệu hiệu chỉnh ngưỡng (§4.6).
 *
 * 27/11/2026 — hai hành động PHÍA CON CHÁU (`goi`, `ket-qua`) đòi phiên đăng nhập
 * và cùng quyền với route GET ở trên. Trước đây ai biết mã `cb_…` cũng ghi được
 * "báo nhầm" vào dữ liệu hiệu chỉnh và vào màn của bố mẹ. Ba hành động PHÍA BÁC
 * (`mo`, `toi-on`, `bac-goi`) giữ mở: máy bác có thể chưa đăng nhập (§5.3).
 * `boi` của `ket-qua` lấy từ máy chủ, không tin chữ người gọi tự khai.
 */
const HANH_DONG_PHIA_CON = new Set(['goi', 'ket-qua']);
app.post('/api/detect/canh-bao/:id/:hanhDong', chanDoc, async (req, res, next) => {
  try {
  const { id, hanhDong } = req.params;
  const banGhi = khoCanhBao.lay(id);
  if (!banGhi) return res.status(404).json({ maLoi: 'KHONG_CO_CANH_BAO' });
  let boiMayChu = null;
  if (HANH_DONG_PHIA_CON.has(hanhDong)) {
    const taiKhoanId = await KP.docPhien(req.headers.authorization).catch(() => null);
    if (!taiKhoanId) return res.status(401).json({ maLoi: 'CHUA_DANG_NHAP' });
    const { duocXem, laChu } = await quyenCanhBaoHaiPhia(banGhi, taiKhoanId);
    if (!duocXem) return res.status(404).json({ maLoi: 'KHONG_CO_CANH_BAO' });
    boiMayChu = laChu ? 'nguoi_cao_tuoi' : 'nguoi_than';
  }
  const luc = Date.now();
  switch (hanhDong) {
    case 'mo': return res.json(CB.ghiNhanMo(khoCanhBao, id, luc));
    // `goi` là NGƯỜI THÂN bấm gọi; `bac-goi` là BÁC bấm gọi trên màn cảnh báo.
    // Hai hành động hai người — gộp làm một là báo cáo tuần nói người thân đã gọi
    // trong khi người bấm là bác.
    case 'goi': return res.json(CB.ghiNhanBamGoi(khoCanhBao, id, luc));
    case 'bac-goi': return res.json(CB.ghiNhanBacGoi(khoCanhBao, id, luc));
    case 'toi-on': return res.json(CB.ghiNhanToiOn(khoCanhBao, id, luc));
    case 'ket-qua':
      try {
        return res.json(CB.danhDauKetQua(khoCanhBao, id, req.body?.ketQua, boiMayChu));
      } catch { return res.status(400).json({ maLoi: 'KET_QUA_KHONG_HOP_LE' }); }
    default: return res.status(404).json({ maLoi: 'HANH_DONG_LA' });
  }
  } catch (e) { return next(e); }
});

/** POST /api/dien-tap/phat — phiếu đồng ý là CỔNG CỨNG. */
app.post('/api/dien-tap/phat', chanProof, (req, res) => {
  const { nguoiId, phieuDongY, chuKyNgay, kichBanMa } = req.body || {};
  if (!nguoiId) return res.status(400).json({ maLoi: 'THIEU_NGUOI' });
  try {
    return res.json(DT.phatBai({
      nguoiId, phieuDongY, kho: khoDienTap, chuKyNgay, kichBanMa,
    }));
  } catch { return res.status(400).json({ maLoi: 'KICH_BAN_KHONG_HOP_LE' }); }
});

app.post('/api/dien-tap/:id/hanh-vi', chanDoc, (req, res) => {
  if (!khoDienTap.lay(req.params.id)) return res.status(404).json({ maLoi: 'KHONG_CO_LUOT' });
  try {
    return res.json(DT.ghiHanhVi(khoDienTap, req.params.id, req.body?.hanhVi));
  } catch { return res.status(400).json({ maLoi: 'HANH_VI_LA' }); }
});

/** Trang giải thích sau bài tập. KHÔNG có ô nhập liệu nào (ràng buộc đạo đức 4). */
app.get('/api/dien-tap/kich-ban/:ma/giai-thich', chanDoc, (req, res) => {
  try { return res.json(DT.manGiaiThich(req.params.ma)); } catch {
    return res.status(404).json({ maLoi: 'KICH_BAN_KHONG_TON_TAI' });
  }
});

/** GET /api/bao-cao-tuan — gửi KỂ CẢ tuần không có sự kiện gì. Cô lập theo phiên tài khoản nếu có. */
app.get('/api/bao-cao-tuan', chanDoc, async (req, res) => {
  const den = Date.now();
  const ky = BCT.kyBaoCao(req.query.tanSuat || 'tuan', den);
  if (!ky) return res.json({ gui: false, lyDo: 'nguoi_than_da_tat' });

  let chuTaiKhoanId = null;
  try {
    chuTaiKhoanId = (await KP.docPhien(req.headers.authorization)) || null;
  } catch {
    chuTaiKhoanId = null;
  }

  return res.json(BCT.dungBaoCaoTuan({
    ...ky,
    canhBao: khoCanhBao.trongKhoang(ky.tu, ky.den, chuTaiKhoanId),
    soLuotQuet,
    luotDienTap: khoDienTap.tatCa().filter((l) =>
      l.guiLuc >= ky.tu && l.guiLuc < ky.den && (chuTaiKhoanId ? l.nguoiId === chuTaiKhoanId : true)
    ),
    trangThaiHeThong: { phienBanLuat: boLuat().phienBan },
  }));
});

/**
 * §5.3 — /transparency dựng HTML ở máy chủ, KHÔNG CẦN JavaScript phía trình duyệt.
 * §11 — chưa đo thì hiện "mục tiêu — chưa đo", không điền số mục tiêu vào cho đẹp.
 */
app.get('/transparency', (req, res) => {
  /*
   * `?lang=en` — trang này là artifact chứng minh sự nghiêm túc của dự án, mà
   * người đọc nó (ban giám khảo, người rà soát) hầu hết đọc tiếng Anh. Mặc định
   * vẫn tiếng Việt vì người dùng thật của app là người Việt.
   */
  const ngonNgu = String(req.query.lang || '').toLowerCase() === 'en' ? 'en' : 'vi';
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.send(dungTrang(undefined, ngonNgu));
});
app.get('/api/safety-card', (req, res) => res.json(dungSafetyCard()));

/**
 * ⚠️ ĐƯỜNG NÀY KHÔNG PHẢI MỘT PHẦN CỦA §HĐ, VÀ CỐ Ý KHÔNG PHẢI.
 *
 * Nói cho người dùng biết AI chạy Ở ĐÂU là chuyện quan trọng, nhưng thêm một
 * trường vào phản hồi của `/api/analyze` là ĐỔI HỢP ĐỒNG — mà §HĐ ghi rõ "đổi
 * hợp đồng này = phải báo cho cả hai bên". Nên nó đi bằng một cửa riêng.
 *
 * §11 — không lộ khoá, không lộ địa chỉ máy chủ. Chỉ nói ba điều người dùng có
 * quyền biết: AI có chạy không, chạy ở đâu, và nội dung của họ có rời máy không.
 */
app.get('/api/suc-khoe', async (req, res) => {
  // Đường đang đứng đầu chuỗi, không phải đường khai trong `LLM_*` (§11: khai đúng nơi nội dung đi tới).
  const c = layCacDuong()[0] || layCauHinh();
  const chay = c.daCauHinh && !KHONG_GOI_AI;

  /*
   * ⚠️ GỌI THỬ MODEL — chỉ khi được hỏi, và có đệm một phút.
   *
   * `bienDaDat` và `aiCauHinh` chỉ trả lời "biến môi trường có giá trị không".
   * Ngày 16/9/2026 chúng vẫn báo `true` suốt sáu ngày trong khi nhà cung cấp đã
   * gỡ model và mọi lượt gọi trả HTTP 503 — bản chạy thật rơi về rule-only mà
   * không có gì kêu lên.
   *
   * Nên thêm câu hỏi còn lại: gọi thử một lượt. Mặc định TẮT để endpoint vẫn rẻ
   * và vẫn dùng được làm phép kiểm sống của nền tảng; bật bằng `?goiThu=1`.
   */
  /*
   * ⚠️ KHO ĐANG DÙNG — thêm 22/9/2026. Đo được: Render không đặt `DATABASE_URL`
   * nên bản thật chạy SQLite trên ổ TẠM của gói free. Ghi vẫn "thành công", rồi
   * mỗi lần deploy hoặc khởi động lại là mất sạch tài khoản và cặp ghép — §4.3
   * ở tầng lưu trữ: "chưa giữ được" trông y hệt "đã lưu". Nên nói thẳng ra đây.
   * `giuQuaDeploy` chỉ `true` với Postgres, hoặc SQLite KHÔNG chạy trên Render
   * (Render tự đặt biến `RENDER`; máy chạy tại chỗ thì tệp SQLite nằm yên).
   * ⚠️ Không lộ địa chỉ DB, không lộ nguyên nhân lỗi thô (có thể chứa host).
   */
  let kho;
  try {
    const k = await KP.khoChung();
    kho = {
      loai: k.loai,
      giuQuaDeploy: k.loai === 'postgres' || (k.loai === 'sqlite' && !process.env.RENDER),
      canhBao: k.canhBao ?? null,
    };
  } catch {
    kho = { loai: 'khong_mo_duoc', giuQuaDeploy: false, canhBao: 'KHONG_MO_DUOC_KHO' };
  }

  let kiemModel = null;
  if (chay && (req.query.goiThu === '1' || req.query.goiThu === 'true')) {
    kiemModel = await kiemModelSong(
      (t) => goiChat(t),
      { tenModel: c.model },
    );
  }
  res.json({
    ok: true,
    // §11 — nói thật AI có cấu hình hay không. KHÔNG lộ khoá, không lộ base URL.
    aiCauHinh: chay,
    /**
     * ⚠️ CHỈ TÊN BIẾN, TUYỆT ĐỐI KHÔNG GIÁ TRỊ — §6.9.
     *
     * Thêm 20/8/2026 sau khi mất gần một tiếng đoán mò: deploy báo thành công,
     * đúng commit, mà `aiCauHinh` vẫn false. Từ bên ngoài không có cách nào
     * phân biệt ba ca: người vận hành chưa đặt biến, đặt sai TÊN, hay đặt đúng
     * mà nền tảng chưa nạp.
     *
     * Ba ca đó cần ba cách sửa khác nhau, và §4.3 nói đúng chuyện này: không
     * đo được thì phải nói ra là không đo được, đừng để người ta đoán.
     *
     * `true` ở đây chỉ có nghĩa "biến này có giá trị khác rỗng". Không lộ giá
     * trị, không lộ độ dài, không lộ vài ký tự đầu — một khoá lộ bốn ký tự đầu
     * vẫn là một khoá đã bắt đầu rò.
     */
    bienDaDat: Object.fromEntries(
      ['LLM_API_BASE', 'LLM_API_KEY', 'RISK_LLM_MODEL',
       'LLM_API_BASE2', 'LLM_API_KEY2', 'RISK_LLM_MODEL2',
       'GEMINI_API_KEY', 'LLM_DU_PHONG_BASE', 'LLM_DU_PHONG_MODEL',
       'LLM_TIMEOUT_MS', 'NODE_ENV', 'DATABASE_URL',
       'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'VAPID_SUBJECT', 'FCM_SERVICE_ACCOUNT']
        .map((k) => [k, Boolean(process.env[k])]),
    ),
    /*
     * ⚠️ TRẦN CHỜ LÀ SỐ CẤU HÌNH, KHÔNG PHẢI BÍ MẬT — khai hẳn giá trị.
     *
     * `bienDaDat` chỉ nói "có hay không", đúng cho khoá và địa chỉ. Nhưng trần
     * chờ thì biết "có" là vô dụng: đặt 20000 hay 200000 đều ra "có", mà hai
     * con số đó là hai sản phẩm khác hẳn nhau. Đo 20/8/2026: phải suy trần chờ
     * từ phân bố thời gian đáp — chậm và không chắc chắn.
     *
     * Không có gì riêng tư ở đây: nó là số mili giây người vận hành tự đặt.
     */
    tranChoMs: Number(process.env.LLM_TIMEOUT_MS) || null,
    model: chay ? c.model : null,
    /**
     * `tren_may_nguoi_dung`      — người dùng chạy cả app lẫn mô hình trên máy
     *                              của mình; nội dung KHÔNG rời khỏi máy.
     * `tren_may_chu_tu_van_hanh` — mô hình chạy cùng máy chủ này; nội dung rời
     *                              khỏi máy người dùng nhưng KHÔNG sang bên thứ ba.
     * `gateway` / `gemini`       — nội dung được gửi tới một công ty khác.
     * `khong_chay`               — chỉ có tầng luật, và giao diện phải nói ra.
     */
    noiChay: chay ? c.noiChay : 'khong_chay',
    /** Có sang BÊN THỨ BA không. Khác với "có rời khỏi máy người dùng không". */
    noiDungSangBenThuBa: chay ? !c.laCucBo : false,
    /** Mô hình có nhìn được ảnh không — quyết định ảnh vào daKiem hay chuaKiem. */
    coThiGiac: chay ? c.coThiGiac : false,
    /**
     * TỪNG ĐƯỜNG AI, theo lượt gọi THẬT gần nhất (23/12/2026). `lyDo: 'HET_HAN_MUC'` = ví
     * cạn, phải nạp tiền. `chay: null` = chưa gọi lượt nào từ lúc khởi động, KHÔNG phải "tốt".
     * `hetDuong: true` ⇒ mọi lượt kiểm đang chạy chỉ bằng luật.
     */
    aiDuong: chay ? tomTatDuong() : null,
    /** Lỗi AI gần nhất, chỉ mã và trạng thái. `null` = lượt gần nhất chạy tốt. */
    loiAiGanNhat,
    /** Lượt chạy được gần nhất: nhận mấy tín hiệu, loại mấy, vì sao loại. */
    chanDoanAiGanNhat,
    /**
     * Kết quả GỌI THỬ model, chỉ có khi hỏi bằng `?goiThu=1`.
     *
     * `null` nghĩa là CHƯA GỌI THỬ — không phải "model hỏng" và cũng không phải
     * "model sống". Ba trạng thái khác nhau, và §4.3 nói đúng chuyện này.
     *
     * Mã trả về: `MODEL_KHONG_TON_TAI` (cần người vào sửa cấu hình) ·
     * `KHOA_KHONG_DUNG` (cần người) · `LOI_TAM_THOI` (thường tự khỏi).
     */
    kiemModel,
    kho,
    /*
     * 19/12/2026 — DỮ LIỆU CRAWL ĐÃ NẠP VÀO ĐƯỜNG PHÂN TÍCH. Chỉ số đếm và phiên bản, không có nội dung.
     * `null` = KHÔNG nạp được (khác với 0 mục): §4.3 — không kiểm được ≠ đã kiểm, không thấy gì.
     * `choDuyet` là mục Ra-đa chưa có người ký duyệt, người dùng chưa thấy.
     */
    duLieuDaNap: (() => {
      let mienLua = null;
      try { mienLua = require('./src/detect/mien-lua-da-biet').thongKeMienLua(); } catch { /* giữ null */ }
      const r = ketQuaNapRaDa;
      return {
        mienLuaDaBiet: mienLua && mienLua.tongTenMien > 0 ? mienLua : null,
        raDaChinhThuc: r ? { daNap: r.nap, daDuyet: r.daDuyet, choDuyet: r.nap - r.daDuyet, loi: r.loi } : null,
        luatVersion: require('./src/version').RULE_VERSION,
      };
    })(),
    /**
     * Phần 3 (23/9/2026) — máy chủ có gửi được cảnh báo cho con không. `false` ⇒
     * mọi báo động ra `CHUA_CAU_HINH_PUSH`, và màn bố mẹ nói đúng như vậy.
     * Chỉ có/không — không lộ khoá.
     */
    pushCauHinh: layCauHinhVapid().daCauHinh,
    /** 24/9/2026 — đường báo động tới máy con dùng APK (FCM HTTP v1). Chỉ có/không. */
    fcmCauHinh: layCauHinhFcm().daCauHinh,
    /**
     * 29/9/2026 — VÌ SAO `fcmCauHinh` còn false: chỉ có/không và độ dài, KHÔNG một ký tự nào của khoá.
     * Giá trị dán qua ô nhập của Render hay bị bọc dấu nháy hay mã hoá hai lần.
     */
    chanDoanFcm: chanDoanFcm(),
    /**
     * 23/9/2026 — máy không có giọng Việt thì nút "Đọc to" nhờ máy chủ đọc, và
     * CHỮ ĐEM ĐỌC đi sang Google. Chỉ báo có/không; `false` ⇒ máy thiếu giọng
     * Việt thì màn hình nói thật là chưa đọc được.
     */
    giongDocMayChu: require('./src/go-bang-am-thanh').layKhoaGeminiList(process.env).length > 0,
  });
});

/**
 * ─────────────────── ĐỌC TO BẰNG GIỌNG VIỆT ───────────────────
 * Xem `src/doc-to-may-chu.js`. Ngăn tần suất riêng — nghe lại một câu không được
 * ăn vào lượt kiểm tin nhắn. Không ghi log chữ (§6.9).
 */
const chanDocTo = gioiHanTanSuat('doc_to');
app.post('/api/doc-to', chanDocTo, async (req, res) => {
  try {
    const yeuCau = chuanHoaYeuCau(req.body);
    const wav = await docToMayChu(yeuCau);
    res.set('content-type', 'audio/wav');
    res.set('cache-control', 'private, max-age=86400');
    return res.send(wav);
  } catch (e) {
    const ma = e instanceof LoiDocTo ? e.ma : 'MAY_CHU_DOC_HONG';
    return res.status(e instanceof LoiDocTo ? e.status : 500).json({ ma });
  }
});

/**
 * ─────────────────── THƯ KÝ NGHE MÁY HỘ & CO-PILOT (DÙNG CHUNG STORE PHIÊN) ───────────────────
 */
const quanLyThuKy = taoQuanLyStoreThuKy();

app.use('/api/thu-ky', taoRouterThuKy({
  KP,
  TK,
  chanDoc,
  chanPhanTich,
  guiPushHaiPhia,
  guiThatFcmV1,
  quanLyThuKy,
}));

// Thư ký nhận cuộc gọi qua Stringee. Tắt sẵn: xem src/routes/stringee-routes.js.
app.use('/api/stringee', taoRouterStringee({
  KP,
  quanLyThuKy,
  guiPushHaiPhia,
  guiThatFcmV1,
  khongGoiAi: KHONG_GOI_AI,
}));

/**
 * ─────────────────── TÌNH BÁO CỘNG ĐỒNG & RDAP AN TOÀN (/api/intel/*) ───────────────────
 */
app.use('/api/intel', taoRouterIntel({
  KP,
  chanDoc,
  chanPhanTich,
  congDong: CONG_DONG,
}));

/**
 * ─────────────────── SOI ĐƯỜNG LINK NHIỀU PHÍA (/api/soi-link) ───────────────────
 * Chế độ kiểm thử không gọi AI thì cũng không gọi nguồn ngoài: từng nguồn khai "không kiểm được".
 */
app.use('/api/soi-link', taoRouterSoiLink({
  chanDoc,
  chanPhanTich,
  traCuuRdap: (h) => require('./src/rdap-domain-intel').traCuuTenMienRdap(h),
  bocLink: (link) => bocLinkRutGonAnToan(link, { khongGoiMang: KHONG_GOI_AI }),
  khongGoiMang: KHONG_GOI_AI,
  docAi: KHONG_GOI_AI || !layCauHinh().daCauHinh ? null
    : (chu, tranMs) => trichTinHieu(chu, { sourceId: 'van_ban', hanChot: Date.now() + tranMs }),
}));

/**
 * ─────────────────── LÁ CHẮN TRƯỚC SỰ KIỆN, HỢP ĐỒNG GIẤY, VIETQR & CO-PILOT (/api/shield/*) ───────────────────
 */
app.use('/api/shield', taoRouterShield({
  KP,
  TK,
  chanDoc,
  chanPhanTich,
  congDong: CONG_DONG,
  guiPushHaiPhia,
  guiThatFcmV1,
  quanLyThuKy,
}));

/**
 * ─────────────────── B2B2C COGNITIVE PAUSE API (/api/b2b/*) ───────────────────
 */
app.use('/api/b2b', taoRouterB2bCognitive({
  chanB2b,
  chanDoc,
  kiemHashCongDong: CONG_DONG.kiemHashStk,
  KP,
}));

/**
 * ─────────────────── ĐÓNG GÓP MẪU ẨN DANH OPT-IN (§6.9 · §6.10 · §12) ───────────────────
 * Mặc định TẮT ở UI; chỉ lưu khi userConsent === true, thân JSON <= 32KB, văn bản <= 5000 ký tự.
 */
app.post(
  '/api/mau-that/dong-gop',
  chanDongGop,
  (req, res) => {
    const b = req.body;
    if (!b || typeof b !== 'object' || Array.isArray(b)) {
      return res.status(400).json({ ok: false, maLoi: 'JSON_KHONG_HOP_LE' });
    }
    if (b.userConsent !== true) {
      return res.status(400).json({ ok: false, maLoi: 'USER_CONSENT_REQUIRED' });
    }
    const thoVanBan = typeof b.text === 'string'
      ? b.text
      : (typeof b.noiDung === 'string' ? b.noiDung : (typeof b.vanBan === 'string' ? b.vanBan : ''));
    if (thoVanBan.length > GIOI_HAN_VAN_BAN) {
      return res.status(400).json({ ok: false, maLoi: 'INPUT_TOO_LONG', toiDa: GIOI_HAN_VAN_BAN });
    }
    if (typeof b.note === 'string' && b.note.length > 240) {
      return res.status(400).json({ ok: false, maLoi: 'INPUT_TOO_LONG', toiDa: 240 });
    }

    const outputDir = process.env.KHOAN_DA_MAU_THAT_CHO_DUYET_DIR
      ? path.resolve(process.env.KHOAN_DA_MAU_THAT_CHO_DUYET_DIR)
      : path.join(__dirname, '..', 'eval', 'mau-that', 'cho-duyet');
    const kq = submitOptInFeedbackSample(b, { outputDir });
    if (!kq.ok) {
      const maLoi = kq.reason === 'USER_CONSENT_REQUIRED'
        ? 'USER_CONSENT_REQUIRED'
        : kq.reason === 'INVALID_PAYLOAD'
          ? 'JSON_KHONG_HOP_LE'
          : (kq.reason === 'TEXT_TOO_LONG' || kq.reason === 'NOTE_TOO_LONG')
            ? 'INPUT_TOO_LONG'
            : 'KHONG_LUU_DUOC_MAU';
      return res.status(400).json({ ok: false, maLoi, lyDo: kq.reason || 'INVALID' });
    }
    return res.status(202).json({
      ok: true,
      saved: true,
      id: kq.candidate.id,
      loaiPiiDaChe: kq.candidate.loai_pii_da_che,
      daCheMauCoBan: kq.candidate.da_che_mau_co_ban === true,
    });
  },
);

/**
 * ─────────────────── THÔNG BÁO ĐẨY ───────────────────
 *
 * ⚠️ §11 — KHÔNG BAO GIỜ NÓI "ĐÃ GỬI CHO NGƯỜI THÂN" KHI CHƯA XÁC NHẬN ĐƯỢC.
 * Web Push không cho biết thông báo đã tới máy hay chưa; nó chỉ cho biết máy
 * chủ đẩy đã NHẬN. `src/push.js` có sẵn mã `PUSH_DELIVERY_UNKNOWN` cho đúng
 * chuyện đó — đừng viết chữ nào mạnh hơn nó ở tầng trên.
 *
 * ⚠️ §12 — không bật đồng bộ mặc định. Người dùng phải CHỦ ĐỘNG bật thông báo;
 * không có đường nào ở đây tự đăng ký thay họ.
 *
 * ⚠️ §6.9 — bản ghi đăng ký KHÔNG được mang nội dung tin nhắn. `moKho()` đã bọc
 * hàng rào trường cấm, nhưng ở đây cũng chỉ lưu đúng endpoint + khoá.
 */
const BANG_PUSH = 'push_dang_ky';

app.get('/api/push/khoa-cong-khai', chanDoc, (req, res) => {
  const v = layCauHinhVapid();
  // Chưa cấu hình ⇒ nói thật là chưa, để giao diện không bảo người dùng "đã bật".
  res.json({ khoaCongKhai: v.daCauHinh ? v.congKhai : null });
});

/**
 * ⚠️ HAI LOẠI ĐĂNG KÝ. Trình duyệt gửi khuôn Web Push; bản APK (Capacitor chạy
 * trong WebView, KHÔNG có Web Push) gửi `{loai:'native', token}` của FCM.
 *
 * Rẽ nhánh phải nằm Ở ĐÂY, không chỉ trong `src/push.js` — đây mới là cửa bản
 * APK gõ vào đầu tiên. Ép token FCM qua `chuanHoaDangKy` thì route trả 400 và
 * bác không bao giờ bật được thông báo, còn log máy chủ trông vẫn bình thường.
 * Hàng rào: test/push-trong-apk.test.js
 */
app.post('/api/push/dang-ky', chanDoc, async (req, res) => {
  try {
    const tho = req.body?.dangKy;
    const laNative = tho?.loai === LOAI_DANG_KY.native;
    const dk = laNative ? chuanHoaDangKyNative(tho) : chuanHoaDangKy(tho);
    // Dùng chung một thực thể kho duy nhất `KP.khoChung()` (tránh tách hai Map khi chạy bộ nhớ tạm).
    const kho = await KP.khoChung();
    await kho.luu(BANG_PUSH, laNative ? dk.token : dk.endpoint, dk);
    return res.json({ daDangKy: true });
  } catch (e) {
    return res.status(400).json({ maLoi: e?.ma || 'DANG_KY_KHONG_HOP_LE' });
  }
});

/**
 * ─────────────────── GIAO DIỆN: KHÔNG PHỤC VỤ Ở ĐÂY ───────────────────
 *
 * Tệp này CHỈ là API. Giao diện do `server.ts` phục vụ — vite khi chạy dev,
 * thư mục `dist/` khi chạy thật — và `server.ts` mount `backend/server.js`
 * làm lớp API bên dưới nó. Một tiến trình, một origin, như cũ.
 *
 * ⚠️ ĐỪNG THÊM `express.static` VÀO ĐÂY. Chỗ này nằm SAU mọi route /api,
 * nhưng `server.ts` đã có static + SPA catch-all rồi; thêm lần nữa là hai
 * nơi cùng quyết định một đường, và khi lệch thì rất khó lần ra.
 *
 * LỊCH SỬ (2/9/2026): khối phục vụ tĩnh cũ — `DUONG_GIAO_DIEN`,
 * `TEP_DUNG_CHUNG`, `express.static`, SPA catch-all — đã bị bỏ lại khi `src/`
 * được chép sang `backend/`, chỉ còn chú thích ở lại và một hằng trỏ vào
 * `backend/public/app` (thư mục chưa từng tồn tại). Bảy test đỏ suốt hai
 * tuần vì nhắm vào nó, trong khi sản phẩm chạy đúng.
 *
 * Sàn tiếp cận §4.4 vẫn được canh, nhưng canh ở NGUỒN:
 * `test/vo-ung-dung.test.js` kiểm APP_SHELL của `public/sw.js` và kiểm
 * `express.static` đứng TRƯỚC catch-all trong `server.ts` — chính là chỗ
 * sinh ra lỗi "HTTP 200 kèm content-type text/html".
 */

/**
 * ─────────────────── TẢI APK ───────────────────
 *
 * Có tệp thì mở đường tải; không có thì KHÔNG có route (404 thật, không phải
 * một trang trắng giả vờ).
 *
 * ⚠️ ĐƯỜNG CÔNG KHAI. Từ 24/9/2026 (người dùng duyệt) tệp ở đây là bản PHÁT HÀNH
 * đã ký bằng khoá riêng (scripts/tao-khoa-phat-hanh.js), không còn là bản debug —
 * bản debug mở cổng gỡ lỗi, không được phát cho người lạ.
 *  · Chỉ dẫn tới đây từ /gioi-thieu, mục cài đặt có cảnh báo + các bước tắt lại
 *    quyền cài từ nguồn không rõ. Đừng gửi link .apk trần qua tin nhắn: chính bộ
 *    luật của app chấm tin kiểu đó là CAO.
 *  · Tắt bằng `KHOAN_DA_KHONG_PHAT_APK=1`; trang giới thiệu tự đổi sang "dùng web".
 *
 * ⚠️ `Content-Disposition: attachment` để Android tải xuống chứ không cố mở
 * trong trình duyệt. Thiếu nó thì một số máy hiện tệp nhị phân ra màn hình.
 */
const DUONG_APK = path.join(__dirname, '..', 'khoan-da.apk');
if (fs.existsSync(DUONG_APK) && process.env.KHOAN_DA_KHONG_PHAT_APK !== '1') {
  app.get('/khoan-da.apk', chanDoc, (req, res) => {
    res.setHeader('content-type', 'application/vnd.android.package-archive');
    res.setHeader('content-disposition', 'attachment; filename="khoan-da.apk"');
    res.sendFile(DUONG_APK);
  });
}

/**
 * /gioi-thieu — trang giới thiệu cho con cháu, dựng ở máy chủ, không cần JS
 * (cùng kiểu /transparency). `/` vẫn là app — đổi route chính là §12.
 */
/**
 * /man-that/* — DOM chụp từ màn THẬT của app (scripts/chup-man-that.mjs), nhúng
 * vào /gioi-thieu bằng <iframe>. Chỉ phục vụ đúng các tệp trong danh sách, và cấm
 * script bằng CSP: đây là ảnh tĩnh làm bằng HTML, không phải một bản app chạy được.
 */
/*
 * ⚠️ ĐI TỪ GỐC REPO (`__dirname/..`), KHÔNG từ `__dirname/src`. Bản chạy thật là
 * `dist/server.cjs` do esbuild gộp — ở đó `__dirname` là `dist/`, không phải
 * `backend/`. `path.join(__dirname, 'src', …)` chạy được ở máy (tsx) và 404 trên
 * Render (đo 24/9/2026). `DUONG_APK` ở trên sống sót chỉ vì `dist/..` và
 * `backend/..` tình cờ cùng là gốc repo — nên cả hai đều đi từ gốc.
 */
const GOC_REPO = path.join(__dirname, '..');
const THU_MUC_MAN_THAT = path.join(GOC_REPO, 'backend', 'src', 'man-that');
const TEP_MAN_THAT = /^(?:(?:tro-ly|quy-tac|khan-cap|phuc-hoi|trang-chu|dang-goi|may-tinh|ket-qua|cap-cuu)\.(?:vi|en)\.html|app\.css)$/;
app.get('/man-that/:ten', (req, res) => {
  const ten = String(req.params.ten || '');
  const duong = path.join(THU_MUC_MAN_THAT, ten);
  if (!TEP_MAN_THAT.test(ten) || !fs.existsSync(duong)) return res.status(404).end();
  res.setHeader('content-type', ten.endsWith('.css') ? 'text/css; charset=utf-8' : 'text/html; charset=utf-8');
  res.setHeader('content-security-policy', "script-src 'none'; object-src 'none'; base-uri 'none'");
  res.setHeader('x-robots-tag', 'noindex');
  res.setHeader('cache-control', 'public, max-age=3600');
  res.sendFile(duong);
});

app.get(['/gioi-thieu', '/gioi-thieu/'], (req, res) => {
  const ngonNgu = String(req.query.lang || '').toLowerCase() === 'vi' ? 'vi' : 'en';
  const coApk = fs.existsSync(DUONG_APK) && process.env.KHOAN_DA_KHONG_PHAT_APK !== '1';
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('content-language', ngonNgu);
  const gradle = path.join(GOC_REPO, 'android', 'app', 'build.gradle');
  // Số đo lấy từ eval/results/latest.json, cùng nguồn với /transparency. Không có tệp thì trang nói "chưa có phép đo".
  res.send(dungTrangGioiThieu(ngonNgu, { apk: coApk ? docThongTinApk(DUONG_APK, gradle) : null, soDo: docKetQua(), dang: thuDang(), menuNho: dungMenuNho(ngonNgu, '/gioi-thieu') }));
});

/** Các trang thông tin, robots.txt, sitemap.xml, security.txt (28/12/2026). Trang 404 nằm ở server.ts, sau tệp tĩnh. */
ganTrangThongTin(app, {
  laySoLieu: (l) => thuSoLieu(l, { layDoLuong: docKetQua }),
  layTinhTrang: async () => {
    const coAi = layCauHinh().daCauHinh && !KHONG_GOI_AI;
    let khoGiuDuoc = false;
    try { const k = await KP.khoChung(); khoGiuDuoc = k.loai === 'postgres' || (k.loai === 'sqlite' && !process.env.RENDER); } catch { /* trang ghi là đang nghỉ */ }
    return thuTinhTrang({ ai: coAi ? tomTatDuong() : null, khoGiuDuoc, baoDuoc: layCauHinhVapid().daCauHinh || layCauHinhFcm().daCauHinh });
  },
  layChinhSach: () => { try { return fs.readFileSync(path.join(GOC_REPO, 'public', 'chinh-sach-rieng-tu.html'), 'utf8'); } catch { return null; } },
  layApk: () => (fs.existsSync(DUONG_APK) && process.env.KHOAN_DA_KHONG_PHAT_APK !== '1'
    ? docThongTinApk(DUONG_APK, path.join(GOC_REPO, 'android', 'app', 'build.gradle')) : null),
});

// §6.7 — mọi lỗi còn lại vẫn ra JSON có cấu trúc, không bao giờ trắng trang.
app.use((err, req, res, next) => {   // eslint-disable-line no-unused-vars
  console.error('[server]', err?.name, err?.message);
  res.status(500).json({ maLoi: 'LOI_MAY_CHU' });
});

function taoServer(cong = CONG) {
  return batDauNghe(app, { cong }, () => {
    console.log(`Khoan Đã — máy chủ chạy ở cổng ${cong}`);
    void khoiPhucLeoThang();
    void khoiDongTuVung();
  });
}

/**
 * Khởi động từ vựng động: nạp lại mục ĐÃ DUYỆT từ kho vào gói, rồi hẹn quét báo mỗi ngày.
 * ⚠️ Hỏng thì bỏ qua và nói ra: phân tích lừa đảo không được chết theo tính năng phụ (§6.7).
 * Test (NODE_TEST_CONTEXT) không bao giờ quét báo thật.
 */
async function khoiDongTuVung() {
  try {
    const kho = await KP.khoChung();
    await khoCanhBao.taiTuKho(kho);
    if (typeof CONG_DONG.taiTuKho === 'function') await CONG_DONG.taiTuKho(kho);
    const n = await TV.napLai(kho);
    console.log(`[tu-vung] nạp ${n} mẫu đã duyệt`);
  } catch (e) {
    console.error('[tu-vung] không nạp được:', e?.message);
  }
  if (process.env.NODE_TEST_CONTEXT || process.env.KHOAN_DA_TU_VUNG_TU_THU_THAP === '0' || KHONG_GOI_AI) return;
  TV.henGio(() => KP.khoChung());
}

if (require.main === module) taoServer();

/*
 * ⚠️ BẢN CHẠY THẬT KHÔNG ĐI QUA `taoServer`: `server.ts` (đóng gói thành
 * dist/server.cjs, lệnh `npm start` trên Render) gắn `app` này vào một app ngoài
 * rồi mở cổng qua `batDauNghe` (src/khoi-dong.js). Nên `khoiPhucLeoThang` phải được xuất ra để nó gọi.
 */
module.exports = { app, taoServer, CONG, khoiPhucLeoThang, khoiDongTuVung, traLoi404, laDuongCuaApp };
