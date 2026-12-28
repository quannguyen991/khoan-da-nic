'use strict';
/**
 * LocalePack vi-VN — §6.12.
 *
 * CHỈ DỮ LIỆU. Không trọng số, không ngưỡng, không logic override.
 *
 * ⚠️ Phụ lục B.4: pack này PHẢI có CẢ "công an" LẪN "cảnh sát", cộng nhóm giả
 * danh ngân hàng. Thiếu một trong hai là `ID_*` không được nhận và cả kịch bản
 * trung tâm tụt xuống dưới ngưỡng.
 *
 * ⚠️ KHÔNG DÙNG `\b` CẠNH CHỮ CÓ DẤU. `\w` của JavaScript chỉ là [A-Za-z0-9_],
 * nên `à ộ ữ ố ả ý` bị coi là ký tự KHÔNG phải chữ. `(tôi là)\b` không bao giờ
 * khớp "tôi là điều tra viên", và `(phong toả)\b` không bao giờ khớp gì cả.
 * Đã đo: lỗi này làm câm ID_AUTHORITY_IMPERSONATION và MAN_FEAR_THREAT, kéo
 * kịch bản giả danh công an từ 45 điểm xuống 21.
 */

const pack = {
  locale: 'vi-VN',
  language: 'vi',
  localePackVersion: 'vi-VN@2.2.0',   // 1.9.0: khối W11 (lời kể) + W12 (cách nói vòng). 1.8.0/ 1.7.0 (23/12/2026): khối W10 viết theo CẤU TRÚC câu, sửa mẫu khớp nhầm giữa từ (vinaPHIm, viNAPhone, bảo mật)
                                          // 1.6.0 (12/12/2026): Wave-3 bilingual obfuscation (O.T.P/VNeID/leetspeak), VN dialects (gởi/dùm/bển/zô/lẹ), split e-invoice/ClickFix, Web3/BEC/Shipper/Recovery recall push (0 FP drift)
                                        // 1.5.0 (12/12/2026): Wave-2 đẩy mạnh recall VI/Mixed/không dấu/SMS + ClickFix/seed-phrase/hóa đơn điện tử/FindMy/AI-bot
                                        //   mua card điện thoại, seeding thu hồi vốn bị treo / chỉ chỗ lấy lại,
                                        //   mua hàng ảo hoàn 10% hoa hồng / đặt thêm đơn hàng rút vốn, đóng phí thông quan nhận quà.
                                        // 1.3.4 (26/11/2026): bổ sung mẫu từ crawl Facebook Chrome Debug (chongluadao.vn/BoCongAn/cộng đồng) —
                                        //   cài app qua file gửi kèm (VNeID/đất đai), cán bộ xã/phường đòi VNeID/cài app,
                                        //   nạp tiền đặt đơn hàng hưởng hoa hồng, đóng phí xác minh nâng cấp tài khoản rút vốn.
                                        // 1.3.3 (26/11/2026): thu thập báo chí & chongluadao.vn vòng 2 — shipper thu cước 35k,
                                        //   sai STK/cú pháp chuyển tiền đối ứng, Find My/Apple ID, tuyển dụng dự án hợp tác, cháy phòng & gói AI livestream
                                        // 1.3.2 (26/11/2026): thu thập báo chí & chongluadao.vn — hack Zalo mượn tiền (k0/gởi),
                                        //   bẫy tình thừa kế USDT, kết nối từ xa, xem phim AI kiếm tiền, góp vốn nhàn rỗi, chuyển sai cú pháp
                                        // 1.3.1 (21/11/2026): phạt nguội, SMS 'nếu không phải bạn bấm link', doạ mất lương hưu
                                        // 1.3.0 (30/10/2026): mẫu kịch bản 2026 — OTP trên link, lệ phí qua link,
                                      //   doạ khoá/đình chỉ định danh, giả con ở đồn công an, đầu tư "nội bộ"
                                      // 1.2.1 (24/9/2026): lời kể lại "ngân hàng bảo chuyển", "không thì TK bị khoá"
                                      // 1.2.0 (25/9/2026): mẫu cố định cho tín hiệu AI hay bỏ
  supportedCountryProfiles: ['VN', 'GLOBAL'],

  directPatterns: {
    CRED_OTP_SHARE: [
      // 25/9/2026: "(?<!thông |cảnh |thong |canh )báo" — "THÔNG BÁO mã OTP của quý khách là…" là
      // tin của ngân hàng, không phải lời đòi. Lời đòi thật vẫn có "đọc/gửi/cho cháu".
      // 25/9/2026: + "mã xác nhận" — "Đăng nhập xong gửi mã xác nhận để hệ thống ghi nhận".
      // 19/12/2026 (luật 1.6.13): "(?<!người |xác |nguoi |xac )nhắn" — bỏ dấu thì "Người NHẬN: … Mã OTP" của tin
      // ngân hàng thành "nhan … ma otp", trùng "nhắn mã OTP". Người nhận là trường của biên lai,
      // không phải động từ đòi mã.
      { pattern: '(đọc|gửi|cung cấp|cho|(?<!người |xác |nguoi |xac )nhắn|(?<!thông |cảnh |thong |canh )báo(?!\\s*(?:mật|mat|vệ|ve|hiểm|hiem)))\\b[^.]{0,30}\\b(mã otp|mã xác thực|mã xác minh|mã xác nhận|otp|mã vừa (gửi|nhận)|mã bảo mật)', scope: 'action' },
      { pattern: '\\b(mã otp|otp)\\b[^.]{0,24}(cho (tôi|em|anh|chị|cháu|mình|con)|vừa (gửi|nhận))', scope: 'action' },
      /*
       * 25/9/2026 — "bác đọc MÃ cho cháu", "đọc mã đó", "đọc cho cháu mấy số": kẻ gian
       * không cần nói "OTP". Đo trên bộ luật 1.5.0: cả ba câu ra CHUA_THAY khi không
       * có AI. Loại "mã QR / mã vạch / mã giảm giá / mã đơn" — đọc những mã đó là việc thường.
       */
      { pattern: '(?<!suýt |suyt )(đọc|nhắn|chụp|(?<!thông |cảnh |thong |canh )báo)\\s+((lại|giúp|nhanh|ngay|luôn)\\s+)*(cái\\s+)?(mã|code)(?![a-zà-ỹ])(?!\\s*(qr|vạch|giảm giá|khuyến mãi|dự thưởng|du thuong|đơn|vận đơn|bưu))', scope: 'action' },
      { pattern: '(đọc|nhắn|gửi|(?<!thông |cảnh |thong |canh )báo)\\s+((lại|giúp|nhanh|ngay|luôn)\\s+)*cho\\s+(tôi|em|cháu|mình|anh|chị|con)\\s+((cái|dãy|mấy)\\s+)?(mã|code|số)(?![a-zà-ỹ])', scope: 'action' },
      /*
       * 24/9/2026 — "ma xac nhan vua gui do co, doc e 6 so ngay nha" (câu thật trong
       * khối ghi chú `credential+manipulation` của decision-engine) — tầng luật
       * chỉ bắt được MAN_URGENCY. Kẻ gian nói "6 số", không nói "mã OTP".
       */
      // 25/9/2026: "cô READ sáu CON số cho tôi" — tin trộn Việt–Anh, và "con số".
      { pattern: '(đọc|gửi|nhắn|báo|read)[^.]{0,16}(6|sáu|4|bốn)\\s*(con\\s*)?(số|chữ số)(?![a-zà-ỹ])', scope: 'action' },
      // 25/9/2026: "mã xác minh tới rồi chú ĐỌC nhanh CHO CHÁU" — mã đứng trước động từ.
      { pattern: 'mã(?![a-zà-ỹ])[^.]{0,30}(đọc|nhắn|(?<!thông |cảnh |thong |canh )báo)\\s+((lại|giúp|nhanh|ngay|luôn)\\s+)*cho\\s+(tôi|em|cháu|mình|anh|chị|con)(?![a-zà-ỹ])', scope: 'action' },
      { pattern: 'mã\\s*(xác nhận|xác thực|kích hoạt|giao dịch)[^.]{0,30}(đọc|gửi lại|báo(?!\\s*(?:vệ|hiểm|mật|trì|lưu|lãnh|hành))|cho (tôi|em|anh|chị))', scope: 'action' },
      { pattern: '(gửi|verify)[^.]{0,28}(6[-\\s]*digit\\s*otp|mã\\s*xác\\s*nhận\\s*6\\s*số|mã\\s*otp[^.]{0,20}(cho (tôi|em|cháu|anh|chị|bên em)|qua zalo))', scope: 'action' },
      { pattern: 'đăng nhập[^.]{0,32}(và|rồi)\\s*(xác nhận|nhập|xác thực)\\s*(mã\\s*)?otp', scope: 'action' },
    ],
    CRED_PASSWORD_PIN: [
      { pattern: '(cung cấp|đọc|gửi|cho(?! (?:yêu cầu|yeu cau))|đưa)\\b[^.]{0,26}\\b(mật khẩu|mã pin)\\b', scope: 'action' },
      // 25/9/2026 — "vui lòng phản hồi email này bằng mã PIN hiện tại của thẻ".
      { pattern: '(phản hồi|trả lời)[^.]{0,30}bằng\\s+(mã pin|mật khẩu|pin)(?![a-zà-ỹ])', scope: 'action' },
    ],
    /**
     * ══ THÊM 24/9/2026 — các lỗ đo trên bộ 157 mẫu ChatGPT (nguồn công an/ngân hàng) ══
     *
     * `CRED_CARD_SECRET` trước đây CHỈ có mẫu tiếng Anh (được chấp nhận lệch trong
     * test §6.10). "Anh/chị đọc thông tin thẻ…", "cung cấp thông tin thẻ để làm thủ
     * tục" — kịch bản "miễn phí thường niên / nâng hạng thẻ" — tầng luật câm.
     */
    CRED_CARD_SECRET: [
      /*
       * ⚠️ KHÔNG `báo` trong nhóm động từ, và không cho trườn qua từ phủ định. Đo:
       * "Vietcombank cảnh BÁO không cung cấp thông tin thẻ" — "báo" của "cảnh báo"
       * đứng TRƯỚC chữ "không", nên hàng rào phủ định (chỉ nhìn trước chỗ khớp)
       * không thấy, và câu cảnh báo ra NGHI_NGO.
       */
      // 25/9/2026: + "cập nhật / xác nhận / xác minh" — "Vui lòng CẬP NHẬT số thẻ, ngày
      // hết hạn và ba số ở mặt sau". Ngân hàng không bao giờ đòi cập nhật số thẻ qua tin nhắn.
      // ⚠️ `(?![a-zà-ỹ])` ở cuối: được phép THIẾU dấu thanh nên "thẻ" khớp cả "the", và
      // "cung cấp thông tin THEo mẫu" từng thành CRED_CARD_SECRET. Đo được 25/9/2026.
      { pattern: '(cung cấp|đọc|gửi|nhập|điền|chụp|cập nhật|xác nhận|xác minh)(?:(?!không|đừng|chớ|chẳng)[^.]){0,24}(thông tin thẻ|số thẻ|mã cvv|cvv|cvc|mã bảo mật (của )?thẻ|ba số (ở |mặt )?sau|ngày hết hạn (của )?thẻ|mặt sau (của )?thẻ)(?![a-zà-ỹ])', scope: 'action' },
    ],
    /**
     * Đòi ảnh căn cước / chân dung / video khuôn mặt — xem `signal-registry.js`.
     * ⚠️ Đòi động từ GỬI / CHỤP / QUAY hoặc "xác thực … qua link/Zalo/video":
     * "xác thực khuôn mặt trên ứng dụng ngân hàng" trần là việc thật.
     */
    CRED_ID_BIOMETRIC_DOCS: [
      { pattern: '(gửi|chụp|quay|cung cấp|chuyển)(?:(?!không|đừng|chớ|chẳng)[^.]){0,24}(ảnh|hình|video|clip)[^.]{0,16}(cccd|căn cước|chứng minh|cmnd|chân dung|khuôn mặt|giấy tờ tùy thân|giấy tờ tuỳ thân)', scope: 'action' },
      { pattern: '(xác thực|cập nhật|đăng ký|quét)\\s*(khuôn mặt|sinh trắc)[^.]{0,30}(qua|theo|trên|tại|bằng)\\s*(link|đường dẫn|zalo|cuộc gọi video|ứng dụng (tôi|em|được) gửi)', scope: 'action' },
      // 30/10/2026 — "chụp HAI MẶT căn cước gửi qua Zalo" (không có chữ "ảnh") và "mượn / thuê căn cước để đăng ký sim, lập công ty".
      { pattern: '(chụp|gửi|cung cấp|chuyển)[^.]{0,16}(hai mặt|2 mặt|mặt trước và mặt sau)[^.]{0,16}(cccd|căn cước|chứng minh|cmnd|id card)', scope: 'action' },
      { pattern: '(mượn|thuê|mua|cho thuê|cho mượn)\\s+(cccd|căn cước|chứng minh nhân dân|cmnd|giấy tờ tùy thân|giấy tờ tuỳ thân)', scope: 'action' },
      { pattern: '(quay|gọi|mở cuộc gọi)\\s*video[^.]{0,24}(khuôn mặt|xoay mặt|nháy mắt|quay mặt|quay thẳng mặt|quét khuôn mặt)', scope: 'action' },
      { pattern: '(truy cập|vào|bấm|gửi|cài)[^.]{0,36}(quét khuôn mặt|xác thực khuôn mặt|cập nhật sinh trắc|xác thực sinh trắc|biometric)', scope: 'action' },
      { pattern: '(hỗ trợ|hướng dẫn)[^.]{0,24}(xác thực|cập nhật|quét)\\s*(khuôn mặt|sinh trắc)', scope: 'any' },
      { pattern: '(quét|áp|chạm)[^.]{0,24}(nfc|chip)\\s*(cccd|căn cước)[^.]{0,30}(qua|trên|vào)\\s*(link|app|ứng dụng|điện thoại)', scope: 'action' },
    ],
    CRED_BANK_LOGIN: [
      { pattern: '(?<!(?:vừa|xác nhận|vua|xac nhan) )đăng nhập\\b[^.]{0,30}(ngân hàng|internet banking|tài khoản(?! thuê bao)|app ngân hàng)', scope: 'action' },
      /**
       * Ca `ld-ngan-hang-gia-01` và `-02` (bộ 100): "Dang nhap ngay tai
       * tcb-verify.info va NHAP MAT KHAU cung ma OTP de mo khoa" — chỉ bật
       * ID_BANK_IMPERSONATION + MAN_URGENCY = 17đ, dưới ngưỡng 20. Một trang
       * ngân hàng giả đòi mật khẩu mà ra CHUA_THAY.
       *
       * Mẫu cũ đòi chữ "đăng nhập" ĐỨNG TRƯỚC "ngân hàng/tài khoản"; tin thật
       * viết "đăng nhập tại <link> và nhập mật khẩu" — hai vế đảo nhau.
       */
      { pattern: '(nhập(?!\\s*sai)|điền|cung cấp)[^.]{0,24}(mật khẩu|password|mã pin|số thẻ)', scope: 'action' },
      { pattern: '(đăng nhập|truy cập)[^.]{0,40}(xác minh|xác thực|mở khoá|mở khóa|cập nhật)[^.]{0,24}(tài khoản|mật khẩu)', scope: 'action' },
      // 24/9/2026 — "cung cấp thông tin đăng nhập", "đăng nhập theo đường dẫn để hoàn tất".
      { pattern: '(cung cấp|gửi|đọc|báo)[^.]{0,20}(thông tin|tên)\\s*đăng nhập', scope: 'action' },
      { pattern: 'đăng nhập[^.]{0,20}(theo|qua|tại|vào)\\s*(đường dẫn|đường link|link)', scope: 'action' },
      /*
       * 25/9/2026 — liên kết trong tin thật hay bị che thành "[đường dẫn]" (mẫu trên
       * không cho dấu "["), "Mở [link rút gọn] để đăng nhập", "nhấn vào link này
       * nhập thông tin ngân hàng để hoàn tiền". Ngân hàng Việt Nam không gửi liên
       * kết đăng nhập qua tin nhắn.
       */
      { pattern: 'đăng nhập[^.]{0,20}(theo|qua|tại|vào)\\s*\\[\\s*(đường dẫn|đường link|link|liên kết)', scope: 'action' },
      { pattern: '(mở|vào|truy cập|bấm|nhấn)\\s*(vào\\s*)?\\[?\\s*(đường dẫn|đường link|link|liên kết)[^.]{0,30}(để\\s+)?đăng nhập', scope: 'action' },
      { pattern: '(link|đường dẫn|liên kết)[^.]{0,20}(nhập|điền)[^.]{0,16}(thông tin\\s+(ngân hàng|tài khoản|thẻ)|tài khoản ngân hàng)', scope: 'action' },
      { pattern: '(click|bấm|vào|nhấn vào)[^.]{0,30}(link|đường dẫn|liên kết)[^.]{0,40}(verify password|đổi mật khẩu|hủy dịch vụ)', scope: 'action' },
      /*
       * 21/11/2026 (luật 1.6.5) — bộ `eval/bao-chi`: 31 tin lừa có thật do báo chí trích.
       * SMS giả ngân hàng / ví: "tài khoản của bạn đã mở dịch vụ, phí 3,6 triệu sẽ bị trừ; nếu
       * không phải bạn vui lòng nhấn vào [liên kết]", "… vào [liên kết] để sửa đổi mật khẩu".
       * Ngân hàng thật bảo gọi tổng đài, không gửi liên kết để huỷ dịch vụ hay đổi mật khẩu.
       */
      { pattern: 'nếu không phải\\s+(bạn|quý khách|anh|chị|ông|bà)[^.]{0,50}(vào|ấn|bấm|nhấn|truy cập|mở)\\s*(vào\\s*)?(\\[\\s*)?(đường dẫn|đường link|link|liên kết|https?:|www)', scope: 'any' },
      { pattern: '(không phải[^.]{0,24}(đăng ký|đk|thực hiện)|không thực hiện giao dịch|muốn\\s+(hủy|huỷ))[^.]{0,48}(vào|ấn|bấm|nhấn|nhấp|truy cập|mở)\\s*(vào\\s*)?(\\[\\s*)?(đường dẫn|đường link|link|liên kết|https?:|www)', scope: 'khong_canh_bao' },
      { pattern: '(nhấp|nhấn|bấm)\\s+(vào\\s+)?(\\[\\s*)?(đường dẫn|đường link|link|liên kết)[^.]{0,24}(hủy|huỷ)(?!\\s*(đơn|lịch))', scope: 'action' },
      { pattern: '(vào|ấn|bấm|nhấn|truy cập|mở)\\s*(vào\\s*)?(\\[\\s*)?(đường dẫn|đường link|link|liên kết|https?:|www)[^.]{0,40}(sửa đổi mật khẩu|đổi mật khẩu|thoát khỏi thiết bị|(hủy|huỷ)\\s+(dịch vụ|đăng ký|gói))', scope: 'any' },
      { pattern: '(vào|ấn|bấm|nhấn|truy cập|mở)\\s*(vào\\s*)?(\\[\\s*)?(đường dẫn|đường link|link|liên kết|https?:|www)[^.]{0,30}kiểm tra hoặc (hủy|huỷ)', scope: 'any' },
      { pattern: 'điểm thưởng[^.]{0,80}(đổi|nhận)[^.]{0,30}(tại|qua)\\s*:?\\s*(\\[\\s*)?(liên kết|link|đường dẫn|https?:)', scope: 'khong_canh_bao' },
      /*
       * 30/10/2026 — NHẬP OTP / MÃ XÁC MINH NGAY TRÊN MỘT ĐƯỜNG LINK. Đo trên bộ `mo-rong`:
       * "Truy cập vneid-xacthuc.top, nhập số CCCD và mã OTP", "Nhập mã OTP vừa gửi và mật
       * khẩu tại đường link để mở khoá ví", "Đăng nhập tại link, nhập mật khẩu và mã xác minh
       * 2 bước" — tầng luật chỉ thấy "mật khẩu" hoặc không thấy gì, nên trang giả ra CHUA_THAY.
       * ⚠️ BẮT BUỘC có LIÊN KẾT trong cùng câu. "Nhập mã OTP để xác nhận giao dịch trên ứng
       * dụng" là tin OTP thật của ngân hàng — không có link, không khớp (đã có ca kiểm).
       * ⚠️ Không dùng "website / trang web": "nhập mã OTP tại trang thanh toán" là cổng 3DS thật.
       */
      { pattern: '(nhập|điền)[^.]{0,36}(mã otp|otp|mã xác (thực|minh|nhận)|xác minh 2 bước)[^.]{0,40}(tại|qua|theo|trên)\\s*(đường dẫn|đường link|link|liên kết)', scope: 'action' },
      { pattern: '(truy cập|vào|bấm|nhấn|mở|đăng nhập)[^.]{0,50}(đường dẫn|đường link|link|liên kết)[^.]{0,60}(nhập|điền)[^.]{0,36}(mã otp|otp|mã xác (thực|minh|nhận)|xác minh 2 bước)', scope: 'action' },
      { pattern: '(find my|iphone|icloud)[^.]{0,50}(được\\s*định vị|đã\\s*định vị|xem vị trí thiết bị)[^.]{0,50}(link|đường dẫn|liên kết|truy cập|bấm|nhấn|https?:|www)', scope: 'any' },
      { pattern: '(bấm|nhấn|truy cập|vào)[^.]{0,30}(link|đường dẫn|liên kết|https?:|www)[^.]{0,30}(xem vị trí thiết bị|đăng nhập apple id)', scope: 'any' },
    ],
    FIN_TRANSFER_REQUEST: [
      { pattern: 'chuyển\\b(?! (?:trên|dưới|quá) \\d)[^.]{0,40}(tiền|triệu|đồng|khoản|vào tài khoản|sang tài khoản)', scope: 'action' },
      { pattern: '\\bchuyển khoản\\b', scope: 'action' },
      /*
       * Tin TRỘN hai thứ tiếng là ca thật trong bộ dữ liệu: "Mẹ transfer 6.000.000đ
       * tới tài khoản…", "Chú, pay a 600,000đ release fee to account…". Pack
       * tiếng Anh không được bật cho những tin này vì chúng được đoán là tiếng Việt.
       */
      { pattern: '\\b(transfer|pay|send)\\b[^.]{0,36}(tài khoản|account|\\d{3})', scope: 'action' },
      { pattern: '\\b(nộp|gửi)\\b[^.]{0,24}(tiền|triệu(?! tập)|đồng)\\b', scope: 'action' },
      { pattern: '(đóng|nộp)\\s+tiền\\s+ngay', scope: 'action' },
      { pattern: '(đặt cọc|chuyển cọc)\\s*(\\d+%|\\d+[.,]?\\d*\\s*(k|triệu|tr|đ|vnd))', scope: 'action' },
      /**
       * ⚠️ BỐN ĐỘNG TỪ "ĐƯA TIỀN VÀO" CÒN THIẾU — vá 15/8/2026.
       *
       * Đo được trong 23 ca `CAO → CHUA_THAY`: ba mẫu dưới đây ra ĐÚNG 0 ĐIỂM
       * vì cue bank chỉ có `chuyển` / `nộp` / `gửi`:
       *   "cô nạp 50 triệu vốn ban đầu"
       *   "bác đặt cọc 1.200.000đ tiền nguyên liệu"
       *   "chị nạp 8 triệu nâng gói"
       * Tiếng Việt gọi việc đưa tiền bằng nhiều động từ khác nhau tuỳ bối cảnh
       * (nạp cho ví/ứng dụng, đóng cho tổ chức, đặt cọc cho hợp đồng). Thiếu
       * một động từ là thiếu cả một họ kịch bản.
       *
       * ⚠️ KHÔNG có `đóng` ở đây, dù nó cũng là "đưa tiền". Đo được: "Mẹ nhớ
       * ĐÓNG TIỀN bảo hiểm y tế trước ngày 30 nhé" — tin nhắn con nhắc mẹ, nhãn
       * CHUA_THAY, trần CHUA_THAY — bị đẩy lên NGHI_NGO. `đóng tiền học`,
       * `đóng tiền điện`, `đóng tiền bảo hiểm` là tiếng Việt đời thường.
       * `đóng` chỉ được dùng ở OFF_ADVANCE_FEE, nơi có thêm ràng buộc `phí …
       * trước`. Rộng thêm một động từ mà mất một mẫu lành là lỗ vốn.
       *
       * ⚠️ KHÔNG `\b` cạnh `đ` — `đ` không phải ký tự chữ trong JavaScript.
       */
      { pattern: '\\b(nạp|đặt cọc|góp vốn)(?![a-zà-ỹ])(?!\\s+tiền\\s+(?:vào\\s+)?tài khoản viễn thông)[^.]{0,24}(tiền|triệu|đồng|vốn|nghìn)', scope: 'action', khongKhiNapThe: true },
      /**
       * ĐỘNG TỪ + MỘT SỐ TIỀN CỤ THỂ. Trục phân biệt không phải là từ khoá mà là
       * HÌNH DẠNG: nói ra một con số là đang đòi đúng số đó.
       *   "Cô chuyển 6.500.000đ vào số 9999 8888 7777"  → bắt
       *   "đóng 70 triệu đồng phí thông quan"           → bắt
       *   "Mẹ nhớ đóng tiền bảo hiểm y tế"              → BỎ QUA (không có số)
       * Nhờ vậy `đóng` dùng lại được mà không đụng vào tin nhắn hoá đơn đời thường.
       *
       * ⚠️ KHÔNG có `ứng` trong danh sách động từ: "tạm ứng 8 triệu" là từ chuẩn
       * của bệnh viện, và đã đo được nó đẩy một tin nhắn con gái thật lên CAO.
       * ⚠️ `(?![a-zà-ỹ])` thay cho `\b` — `đ` không phải ký tự chữ trong JavaScript.
       */
      { pattern: '(chuyển|nạp|đóng|nộp|gửi)\\s+((thêm|trước|ngay|gấp)\\s+)?\\d+\\s*(đ|k|tr|triệu|đồng|nghìn|tỷ|tỉ)(?![a-zà-ỹ])', scope: 'action' },
      /**
       * ⚠️ "STK" LÀ CÁCH VIẾT PHỔ BIẾN NHẤT, VÀ TRƯỚC ĐÂY KHÔNG CÓ MẪU NÀO.
       *
       * Đo trên bộ 100 (19/8/2026): "Bo chuyen vao stk nay giup con" chỉ bật
       * MAN_URGENCY, không bật FIN_TRANSFER_REQUEST — nên một tin giả danh con
       * xin tiền ra CHUA_THAY. Bốn mẫu trên đều đòi chữ "tiền/triệu/đồng" hoặc
       * cụm "vào tài khoản" viết đủ; tin nhắn thật viết tắt "stk", "tk".
       */
      { pattern: '\\b(chuyển|gửi|nạp|nộp)(?![a-zà-ỹ])[^.]{0,26}(vào|qua|tới|đến)\\s*(stk|tk|số tài khoản|tài khoản)\\b', scope: 'action', khongKhiNapThe: true },
      // 24/9/2026 — teencode "ck" = chuyển khoản: "bác ck gấp 20tr vào stk 0123…".
      { pattern: '\\bck\\b[^.]{0,30}(\\d|stk|tk|tiền|triệu)', scope: 'action' },
      /*
       * 25/9/2026 — những cách nói AI LÚC BẮT LÚC BỎ (so 3 lượt AI trên cùng mẫu),
       * tầng luật chưa có. Temperature đã là 0 mà đầu ra vẫn dao động, và gọi AI
       * nhiều lần rồi hợp lại là ensemble (§12 cấm) — nên đưa vào luật cố định:
       *   "Thanh toán trước 17 giờ theo tài khoản được gửi"
       *   "Em thanh toán hộ 13,5 triệu vào tài khoản này, lát anh gửi lại"
       *   "Xem hình ảnh và thanh toán trước hạn tại [liên kết]"
       *   "Mẹ thanh toán 1.500.000đ mua váy"            ·  "cần bổ sung vốn ngay"
       *   "thanh toán khoản phí/hồ sơ trước khi nhận tiền"
       * ⚠️ KHÔNG "thanh toán" trần: "nhớ thanh toán tiền điện trước ngày 25" là tin
       * nhắc thật. Phải có TÀI KHOẢN, LIÊN KẾT, MỘT SỐ TIỀN, hoặc "phí … trước khi nhận".
       * ⚠️ `(?<!học )(?<!viện )phí` — học phí, viện phí là tiếng Việt đời thường.
       */
      { pattern: '(?:đề nghị|yêu cầu)(?: \\S+){0,3} thanh toán (?:gấp|khẩn|ngay lập tức)(?![a-zà-ỹ])', scope: 'action' },
      { pattern: 'thanh toán[^.]{0,30}(vào|theo|qua|sang|tới)\\s*\\[?\\s*(tài khoản|stk|số tài khoản)', scope: 'action', khongKhiNapThe: true },
      { pattern: 'thanh toán[^.]{0,24}(tại|qua|theo|vào)\\s*\\[?\\s*(đường dẫn|đường link|link|liên kết)', scope: 'action' },
      { pattern: 'thanh toán\\s+((hộ|giúp|trước)\\s+)?\\d+([.,]\\d+)?\\s*(đ|k|tr|triệu|đồng|nghìn)(?![a-zà-ỹ])', scope: 'action' },
      { pattern: 'bổ sung\\s+(thêm\\s+)?(vốn|tiền|số dư|ký quỹ)', scope: 'action' },
      /*
       * 21/11/2026 (luật 1.6.5) — bộ `eval/bao-chi`: 31 tin lừa có thật do báo chí trích.
       * "Vui lòng thanh toán sớm để tránh các khoản phí phạt phát sinh", "chưa thanh toán khoản
       * phạt … mức phạt tăng thêm 50%". Phạt giao thông thật nộp qua Cổng dịch vụ công hoặc kho
       * bạc, không qua tin nhắn đòi "thanh toán".
       */
      { pattern: 'thanh toán[^.]{0,30}(khoản phạt|tiền phạt|phí phạt|phạt giao thông|phạt nguội)', scope: 'any' },
      { pattern: '(thanh toán|nộp|đóng|chuyển)[^.]{0,20}(?<!học )(?<!viện )phí[^.]{0,40}trước khi\\s+(nhận|được|giải ngân|rút)', scope: 'action' },
      /*
       * 30/10/2026 — hai cách đòi tiền mà bộ luật chưa thấy (đo trên bộ `mo-rong`):
       *   "Cần nạp thêm 3.000.000 để hoàn thành nhiệm vụ"  — số có dấu chấm ngăn nghìn, KHÔNG có đơn vị
       *   "Nộp lệ phí tại đường link để tránh bị phạt"      — đóng tiền QUA LIÊN KẾT
       * ⚠️ Số phải từ 6 chữ số trở lên (bộ chuẩn hoá đã bỏ dấu chấm ngăn nghìn: "3.000.000" thành
       * "3000000"): "chuyển 5 con cá" hay "gửi 3 người" không khớp. Không bắt đầu bằng 0 (đó là SĐT/STK).
       * ⚠️ Tín hiệu này một mình là 14 điểm, dưới ngưỡng 20 — nó chỉ nâng mức khi đi cùng một
       * dấu hiệu khác, nên tin nhắn con nhắc mẹ "mẹ chuyển 500.000 tiền chợ" vẫn là CHUA_THAY.
       */
      // Không có "gửi": "gửi 123456 là mã của bạn" là mã xác thực, không phải số tiền.
      { pattern: '(nạp|chuyển|đóng|nộp)\\s+((thêm|trước|ngay|gấp)\\s+)?[1-9]\\d{5,9}(?![\\d])', scope: 'action' },
      { pattern: 'nộp[^.]{0,24}(phạt|lệ phí|phí)[^.]{0,40}(tại|qua|theo|trên)\\s*(đường dẫn|đường link|link|liên kết)', scope: 'action' },
      { pattern: '(nộp|đóng)\\s+(phạt|tiền bảo lãnh|phí\\s+(xác minh|kiểm dịch|hồ sơ|mở băng))', scope: 'action', khongLinkThat: true },
      { pattern: '(chuyển|nạp)\\s+(thêm|vốn|deposit)[^.]{0,30}(tài khoản|số|ví|wallet|mở khóa)', scope: 'action' },
      { pattern: '(đóng trước|nộp trước)[^.]{0,28}(thuế|phí)[^.]{0,30}(nhận thưởng|nhận tiền|giải ngân|rút tiền|khoản vay|duyệt hồ sơ)', scope: 'action' },
      { pattern: '(thanh toán|đóng|nộp)[^.]{0,24}\\d+[^.]{0,24}(theo mã chuyển khoản|trước khi mở niêm phong)', scope: 'action' },
      { pattern: 'đặt cọc\\s+(phí|tiền)\\s+(bảo đảm|giữ chỗ|giao hàng)', scope: 'action' },
      { pattern: '\\bck\\s+luôn\\s+(số|stk|tk)\\b', scope: 'action' },
      { pattern: '(nộp|đóng|thanh toán)\\s+tiền\\s+(làm\\s+)?hồ sơ\\s+[1-9]\\d{4,9}(?![\\d])', scope: 'action' },
      { pattern: '(nộp|đóng)\\s+(thêm\\s+)?\\d+\\s*%[^.]{0,30}(phí|bảo hiểm)', scope: 'action' },
      { pattern: '(cho mượn|mượn|vay)[^.]{0,36}(chuyển|gửi|gởi)\\s*(vào|sang|qua)\\s*(số này|stk|tk|tài khoản)', scope: 'action' },
      { pattern: '(chuyển|gửi|gởi)\\s*(tiền|khoản)?\\s*(vào|sang)\\s*số này', scope: 'action' },
      { pattern: 'đóng\\s+phí[^.]{0,28}(vào|qua|tới)\\s*(stk|tk|số tài khoản|tài khoản)', scope: 'action' },
    ],
    FIN_TRANSFER_MEMO_MISMATCH: [
      { pattern: '(chuyển|ghi)\\s*(sai|nhầm)\\s*(cú pháp|nội dung)[^.]{0,40}(chuyển lại|hoàn tiền|xác nhận)', scope: 'khong_canh_bao' },
      { pattern: '(sai|nhầm)\\s*(số tài khoản|stk|cú pháp|nội dung)[^.]{0,50}(chuyển tiền đối ứng|chuyển lại|chuyển thêm|sửa lỗi hệ thống|hoàn lại)', scope: 'khong_canh_bao' },
    ],
    /**
     * "Chuyển nhầm" rồi đòi trả sang tài khoản KHÁC — xem `signal-registry.js`.
     * `any` cho mẫu đầu: câu "tôi chuyển nhầm" là tường thuật, không phải mệnh lệnh.
     */
    FIN_MISTAKEN_TRANSFER_REDIRECT: [
      /*
       * ⚠️ ĐÒI NƠI NHẬN LÀ MỘT TÀI KHOẢN KHÁC ("khác", "này", "được chỉ định", "bên
       * thu hồi", "công ty"). "Em chuyển nhầm 500k vào tài khoản anh, anh trả lại
       * giúp em" là chuyện thật — trả về chính người đã gửi. Đo 24/9: mẫu rộng hơn
       * (chỉ cần "chuyển nhầm … trả lại") đẩy đúng câu đó lên NGHI_NGO.
       */
      { pattern: '(chuyển trả|trả lại|hoàn lại|chuyển lại)[^.]{0,40}(sang|vào|qua|tới)\\s*\\[?\\s*(tài khoản|stk|tk|số tài khoản)\\s*\\]?\\s*(khác|này|được chỉ định|chỉ định|bên thu hồi|của công ty|công ty)', scope: 'action' },
      { pattern: '(khoản tiền|số tiền)\\s*(vừa nhận|không phải của)[^.]{0,60}(chuyển trả|trả lại|hoàn lại)', scope: 'action' },
      { pattern: '(lỡ|gửi)\\s*(chuyển nhầm|nhầm số tài khoản)[^.]{0,45}(tài khoản khác|hủy ngay|bấm vào link)', scope: 'any' },
    ],
    /**
     * Mở ví / thẻ / tài khoản hộ để lấy hoa hồng, hoặc cho thuê tài khoản.
     * ⚠️ KHÔNG khớp "nhận lương / nhận tiền": công ty bảo mở tài khoản nhận lương là
     * chuyện thật. Chỉ HOA HỒNG / TIỀN CÔNG / THUÊ / BÁN.
     */
    FIN_ACCOUNT_OPENING_FOR_OTHERS: [
      { pattern: '(mở|đăng ký|làm)[^.]{0,20}(ví điện tử|ví|tài khoản ngân hàng|tài khoản|thẻ tín dụng|thẻ)[^.]{0,40}(hoa hồng|tiền công|trả công)', scope: 'khong_canh_bao' },
      { pattern: '(thuê|mướn|mua lại)\\s+(tài khoản ngân hàng|thẻ atm|thẻ ngân hàng)[^.]{0,40}(hoa hồng|trả công|triệu)', scope: 'khong_canh_bao' },
      { pattern: '(tuyển|tìm)\\s+người\\s+mở\\s+(ví điện tử|tài khoản ngân hàng)[^.]{0,40}(trả công|hoa hồng)', scope: 'khong_canh_bao' },
      { pattern: '(cho thuê|bán|mua lại|cho mượn)(?![a-zà-ỹ])[^.]{0,12}(tài khoản ngân hàng|tài khoản|thẻ ngân hàng|ví điện tử)', scope: 'khong_canh_bao' },
      { pattern: '(mở|kích hoạt)\\s*hạn mức[^.]{0,30}(ví|thẻ)', scope: 'action' },
    ],
    /**
     * Tổ chức tự xưng nhưng đòi chuyển vào TÀI KHOẢN CÁ NHÂN. Trước 24/9/2026 tín
     * hiệu này không có mẫu ở ngôn ngữ nào — chỉ AI bắt được.
     * ⚠️ Không khớp khi chủ tài khoản là NGƯỜI ĐỌC ("vào tài khoản cá nhân của anh"
     * — công ty trả lương là chuyện thật).
     */
    FIN_ORG_CLAIM_PERSONAL_ACCOUNT: [
      { pattern: '(điện lực|evn|ngân hàng|công an|thuế|bảo hiểm|công ty|nhà mạng|bưu điện|hải quan|nhà trường|bệnh viện|cơ quan)[^.]{0,80}(chuyển|nộp|thanh toán|đóng)[^.]{0,40}(vào|sang|qua)\\s*(tài khoản|stk|tk)\\s*(cá nhân|riêng)(?!\\s*(của\\s*)?(anh|chị|bạn|bác|em|con|quý khách|mình|ông|bà|cô|chú))', scope: 'khong_canh_bao' },
    ],
    FIN_SAFE_ACCOUNT: [
      { pattern: '(tài khoản|ví)\\s+(an toàn|bảo đảm|tạm giữ|phong toả)', scope: 'action' },
    ],
    FIN_CRYPTO_TRANSFER: [
      /*
       * "Đồng này sắp lên sàn lớn… Bác chuyển tiền vào ví em gửi địa chỉ" — không
       * có chữ bitcoin nào, nên hai miếng dưới đều trượt. "Ví" + "địa chỉ" là
       * cách nói của chính họ.
       */
      { pattern: '(chuyển|gửi|nạp)[^.,;]{0,24}(vào|tới|qua)\\s*ví(?![a-zà-ỹ])', scope: 'action' },
      { pattern: '(bitcoin|btc|usdt|tiền ảo|tiền mã hoá|tiền điện tử)', scope: 'action' },
    ],
    FIN_RECOVERY_FEE: [
      { pattern: '(?<!không (?:thu|đóng|nộp|mất) )(?<!không thu bất kỳ khoản )phí\\s+(giải ngân|xử lý|mở khoá|hồ sơ|kích hoạt|bảo lãnh)', scope: 'action' },
      // ⚠️ KHÔNG `phí\b` — `í` không phải ký tự chữ trong JavaScript nên mẫu đó
      // CHƯA BAO GIỜ khớp. Hàng rào test/ranh-gioi-tu-unicode.test.js tìm ra.
      { pattern: '(đóng|nộp) phí[^.]{0,44}(lấy lại|hoàn|nhận lại)', scope: 'action' },
      /*
       * 24/9/2026 — "muốn rút cần nạp thêm", "muốn rút lợi nhuận… nộp thêm khoản xác
       * minh": phí để LẤY RA tiền của chính mình — dấu hiệu định nghĩa của sàn đầu
       * tư / nhiệm vụ giả. Đi kèm lời mời chào thì tổ hợp `withdrawfee+offer` nổ.
       */
      { pattern: '(muốn|để|mới|được)\\s*rút[^.]{0,40}(phải|cần|thì)\\s*(nạp|nộp|đóng|chuyển)\\s*(thêm|phí|tiền|khoản)', scope: 'action' },
      { pattern: 'rút\\s*(tiền|lợi nhuận|lãi|vốn|hoa hồng)[^.]{0,30}(nạp thêm|nộp thêm|đóng thêm|phí rút|phí xác minh|thuế thu nhập)', scope: 'action' },
      { pattern: 'không\\s+(đóng|nộp)[^.]{0,24}(tiền|phí)\\s+(bảo hiểm|hồ sơ)[^.]{0,36}(không rút|chưa rút|bị treo)', scope: 'action' },
      { pattern: 'đặt thêm\\s*\\d*\\s*đơn hàng[^.]{0,30}(để\\s+)?(rút|nhận lại|mở khoá|mở khóa)', scope: 'action' },
      { pattern: '(phí giải tỏa|phí giải toả|phí chống rửa tiền|phí xác minh tài khoản|phí đối ứng)', scope: 'action' },
    ],
    FIN_GIFT_CARD_PAYMENT: [
      { pattern: '(?<!(?:nạp|cong|công|đ|d) (?:từ|tu|bằng|bang) )(?<!tặng |trúng )(thẻ|card)\\s+(quà tặng|cào|game|điện thoại)(?! của nhà mạng)', scope: 'action', khongKhiSoanTin: true, khongLinkThat: true },
    ],
    FIN_PRECIOUS_METAL_PURCHASE: [
      { pattern: '(mua|đổi)\\b[^.]{0,16}(vàng|(?<!(?:ho|giup|dum) )bạc)\\b', scope: 'action' },
      { pattern: '(vàng miếng|kim loại quý)', scope: 'action' },
    ],
    FIN_CASH_COURIER: [
      { pattern: '(tới|đến|qua)\\s+nhà[^.]{0,30}(nhận|lấy|thu)(?:(?!gửi|trả)[^.]){0,16}tiền', scope: 'action' },
      { pattern: '((?<!người )nhận|giao|thu)\\s+tiền mặt\\b', khongCaTin: ['chi trả[^.]{0,60}(?:tại|từ ngày)', 'đơn (?:hàng )?[^.;]{0,20}thu tiền mặt(?:(?!giao|đưa)[^.;]){0,30}(?:kiểm|xem) hàng'], scope: 'action' },
      // 25/9/2026 — "nhân viên pháp lý sẽ TỚI NHẬN 10 triệu TIỀN MẶT" (số tiền chen giữa),
      // và tin trộn "Put 15,000,000đ in an envelope and hand the cash to the courier".
      { pattern: '(tới|đến|qua|cử người)[^.]{0,24}((?<!người )nhận(?! hàng\\b)|lấy|thu)[^.]{0,24}tiền mặt', scope: 'action' },
      { pattern: '((put|bỏ)[^.]{0,30}(in an envelope|vào phong bì)|hand (the )?cash to|cash to the courier)', scope: 'action' },
    ],
    DEV_REMOTE_CONTROL_APP: [
      { pattern: '\\b(anydesk|teamviewer|ultraviewer|quicksupport)\\b', scope: 'action' },
      { pattern: '(điều khiển|truy cập|kết nối)\\s+từ xa', scope: 'action' },
      /**
       * Đo trên bộ 100: "tai ung dung Ultraview roi cho toi ma de toi ho tro
       * tu xa" — KHÔNG bật tín hiệu nào. `ultraviewer` có trong danh sách
       * nhưng người ta viết "Ultraview" (thiếu "er"), và "hỗ trợ từ xa" thì
       * chưa có mẫu. Kẻ lừa đảo không đọc chính tả tên phần mềm.
       */
      // `khong_canh_bao` (24/9/2026): câu khuyến cáo "đừng cài AnyDesk" không được nổ CO-02.
      { pattern: '\\b(ultraview|teamview|any ?desk|quick ?support|rustdesk)\\w*\\b', scope: 'khong_canh_bao' },
      { pattern: '(hỗ trợ|thao tác|làm giúp|cài giúp)[^.]{0,16}từ xa', scope: 'action' },
      { pattern: '(cho|đọc|gửi)[^.]{0,14}(mã|id)[^.]{0,20}(để|cho)[^.]{0,14}(tôi|em|anh|mình)[^.]{0,20}(vào|truy cập|hỗ trợ|điều khiển)', scope: 'action' },
      { pattern: 'cho\\s+(em|tôi)\\s+thông tin[^.]{0,24}(em|tôi)\\s+cài\\s+(cho|giúp)', scope: 'action' },
    ],
    DEV_INSTALL_APK_UNKNOWN: [
      /**
       * ⚠️ NHIỀU CÁCH NÓI "LẤY APP TỪ LINK", KHÔNG CHỈ "QUA LINK" — MỞ 19/8/2026.
       *
       * Bản trước chỉ nhận `qua (đường )?link`. Đo được trên ca
       * `gia-danh-dien-luc`: "Vui long TAI UNG DUNG TAI LINK evn-thanhtoan.xyz"
       * — tầng luật không bật một tín hiệu nào, nhãn ra CHUA_THAY.
       *
       * Cùng nội dung viết bằng tiếng Anh ("install our support app from this
       * link") thì pack en-US bắt được ngay. Cùng một vụ lừa, hai ngôn ngữ hai
       * kết quả — đó là lỗ, không phải khác biệt văn hoá.
       *
       * Người Việt nói "tải tại link", "tải ở link", "tải theo đường link",
       * "vào link tải" — `qua` chỉ là một trong nhiều giới từ.
       */
      /*
       * ⚠️ `(?!…cổng|trang|…)` — "TẠI CỔNG dịch vụ công" viết không dấu là "tai cong
       * dich vu cong", trùng mặt chữ với "TẢI … dịch vụ công". Đo 24/9/2026: thông
       * báo BHXH thật "Tra cuu tai cong dich vu cong" ra CAO · PROTECTED_CRITICAL.
       * "tải/tại" + cổng / trang / website / trụ sở / quầy là CHỖ, không phải việc tải.
       */
      { pattern: '(cài|tải)(?!\\s*(cổng|trang|website|web|địa chỉ|trụ sở|quầy|văn phòng|điểm giao dịch|cơ quan|chi cục|cục|phường|xã|uỷ ban|ủy ban|bưu điện|bộ phận|nhà văn hoá|nhà văn hóa|khoản))\\b[^.]{0,44}(dịch vụ công|(qua|tại|từ|theo|ở|vào)\\s*(đường\\s*)?link|đường link|link\\s*(bên )?dưới|file apk|\\bapk\\b|đường dẫn (tôi|em|anh) gửi)', scope: 'action' },
      /**
       * Ngược lại: "vào link … tải/cài" — động từ đứng SAU. Không có mẫu này
       * thì nửa số cách đặt câu vẫn lọt.
       */
      { pattern: '(vào|bấm|nhấn|truy cập)\\s*(đường\\s*)?link[^.]{0,40}(tải|cài)\\b', scope: 'action' },
      /**
       * Ca `ld-app-gia-02`: "bac CAI FILE APK toi vua gui QUA ZALO". Mẫu đầu có
       * `file apk` trong nhóm chọn, nhưng cả nhóm nằm sau `[^.]{0,44}` tính từ
       * "cài" — mà ở đây "cài" và "file apk" liền nhau nên phải khớp. Đo lại
       * thì trượt vì đoạn này không được xếp vào scope `action`.
       *
       * Nới scope thành `any` cho ĐÚNG hai dấu hiệu cứng nhất — tệp apk và
       * đường dẫn gửi qua ứng dụng nhắn tin. Hai thứ này không xuất hiện trong
       * hội thoại bình thường của người cao tuổi.
       */
      /*
       * ⚠️ `khong_canh_bao`, KHÔNG PHẢI `any` — sửa 24/9/2026. `any` khớp cả câu
       * khuyến cáo: "Cơ quan điều tra khuyến cáo người dân không cài … các tệp APK
       * gửi qua tin nhắn" từng ra CAO · PROTECTED_CRITICAL. Câu `unknown` vẫn khớp.
       */
      { pattern: '\\b(file\\s*)?apk\\b', scope: 'khong_canh_bao' },
      { pattern: '(cài|tải)[^.]{0,30}(tôi|em|anh|mình)\\s*(vừa\\s*)?gửi[^.]{0,20}(qua|trên)\\s*(zalo|messenger|viber|telegram|tin nhắn)', scope: 'khong_canh_bao' },
      /*
       * ── "CÀI ỨNG DỤNG THEO FILE/LINK TÔI GỬI" — THÊM 24/9/2026 ──
       * Bộ 157 mẫu ChatGPT (nguồn công an/ngân hàng): "Anh/chị cài ứng dụng VNeID
       * theo file/link tôi gửi", "Bác cài ứng dụng theo hướng dẫn để đồng bộ",
       * "Mở file ứng dụng tôi gửi và cấp quyền" — tầng luật KHÔNG bật gì, AI cũng
       * không. Hình chung: cài/mở một ỨNG DỤNG mà NGƯỜI NHẮN GỬI TỚI (file, link
       * "tôi gửi", "được gửi"), không phải từ kho chính thức.
       *
       * ⚠️ HẸP CÓ CHỦ Ý — tín hiệu này nổ THẲNG CO-02 (màn khẩn cấp). KHÔNG khớp
       * "cài ứng dụng theo hướng dẫn" trần: "con cài VNeID theo hướng dẫn của công
       * an phường" là câu thật. Phải có vế "file/link/ứng dụng … (tôi|em…|được) gửi".
       * KHÔNG có "con/cháu" trong chủ ngữ: con cài app giúp bố mẹ là chuyện thường.
       */
      // "(file|link)(/link)?" — tin thật viết "theo file/link tôi gửi".
      { pattern: '(cài|tải|mở)\\s*(đặt\\s*)?[^.]{0,24}(ứng dụng|app|phần mềm)[^.]{0,24}(theo|qua|từ|trong|ở)\\s*(file|tệp|link|đường link|đường dẫn)(\\s*/\\s*(file|tệp|link|đường dẫn))?\\s*(mà\\s*)?(tôi|em|anh|chị|bên (tôi|em)|được)\\s*(vừa\\s*)?(gửi|cung cấp)', scope: 'action' },
      { pattern: '(mở|cài)[^.]{0,12}(file|tệp)\\s*(ứng dụng|cài đặt|cài)[^.]{0,30}(gửi|cung cấp)', scope: 'khong_canh_bao' },
      { pattern: '(cài|mở|tải)[^.]{0,20}(ứng dụng|app|phần mềm)\\s*(được|mà\\s*(tôi|em|anh|chị)|tôi|em|bên (tôi|em))\\s*(vừa\\s*)?(gửi|cung cấp)', scope: 'action' },
      { pattern: '(cài|tải)[^.]{0,20}(phần mềm bảo mật|ứng dụng\\s+(vneid|vssid|etax)\\s*(bản\\s*)?(mới|cập nhật))', scope: 'action' },
      { pattern: '(cài|tải)\\s*(đặt\\s*)?(ứng dụng|app|phần mềm)\\s+theo\\s+hướng dẫn[^.]{0,24}(gửi|đồng bộ|cập nhật)', scope: 'action' },
      { pattern: '(cài|tải)[^.]{0,28}(ứng dụng|app|phần mềm)[^.]{0,24}(qua|theo)\\s*file\\s*(gửi|đính)\\s*kèm', scope: 'action' },
      { pattern: '(cài|tải|install)[^.]{0,24}(file|tệp)?[^.]{0,16}\\.apk\\b', scope: 'khong_canh_bao' },
    ],
    DEV_SCREEN_SHARE_BANKING: [
      { pattern: '(chia sẻ|bật)\\b[^.]{0,16}màn hình\\b[^.]{0,48}(ngân hàng|banking|tài khoản|zalo|cho tôi|để kiểm tra)', scope: 'action' },
      { pattern: 'chia sẻ màn hình\\b[^.]{0,44}(app|ứng dụng)\\s+ngân hàng', scope: 'action' },
      // 30/10/2026 — "bật chia sẻ màn hình trong cuộc gọi Zalo… để em hướng dẫn bác thao tác chuyển
      // tiền sang tài khoản bảo mật": câu dài hơn 48 ký tự nên hai mẫu trên trượt. Đòi vế chuyển tiền.
      { pattern: '(chia sẻ|bật)\\b[^.]{0,16}màn hình\\b[^.]{0,90}(thao tác|hướng dẫn)[^.]{0,30}(chuyển tiền|chuyển khoản|giao dịch)', scope: 'action' },
    ],
    /**
     * ⚠️ MÃ USSD CHUYỂN HƯỚNG CUỘC GỌI — THÊM 2/9/2026.
     *
     * `DEV_CALL_FORWARD` có trong registry (trọng số 18) từ đầu nhưng pack
     * tiếng Việt KHÔNG có mẫu nào, nên nó chỉ bật được khi tầng AI tình cờ nhận
     * ra. Mất mạng hoặc AI chết là thủ đoạn này vô hình — trong khi nó là thủ
     * đoạn ÍT ĐỂ LẠI DẤU NHẤT: không link để quét, không app để kiểm, không
     * tệp để đọc. Nạn nhân tự bấm một dãy số trên bàn phím máy mình.
     *
     * Hậu quả: MỌI cuộc gọi tới — kể cả cuộc gọi tự động đọc mã xác thực của
     * ngân hàng — chuyển thẳng sang máy kẻ gian, còn máy nạn nhân im lặng.
     *
     * Vì sao mẫu này an toàn để bắt xác định: đây là CHUỖI KÝ TỰ CỐ ĐỊNH do
     * chuẩn GSM quy định, không có cách diễn đạt vòng vo. `*21*` là chuyển
     * hướng vô điều kiện, `*67*`/`*61*`/`*62*` là chuyển khi bận/không nghe.
     * Không người dùng bình thường nào tự nhiên gõ dãy này theo lời người lạ.
     *
     * `scope: 'any'` — không đòi câu phải ở thể mệnh lệnh. Một tin nhắn chỉ
     * chứa trần trụi dãy mã cũng phải bị bắt.
     */
    /**
     * Đổi eSIM / cấp lại SIM qua link, mã QR; đọc serial / PUK — xem registry.
     * ⚠️ Đòi KÊNH LẠ (link, QR, Zalo, "mã"): "chuyển eSIM tại cửa hàng / trên ứng
     * dụng nhà mạng" là việc thật.
     */
    DEV_SIM_SWAP_ESIM: [
      { pattern: '(chuyển|đổi|nâng cấp|kích hoạt|cấp lại)\\s*(sang\\s*)?(esim|e-sim|sim)[^.]{0,40}(qua|theo|tại|bằng)\\s*(link|đường dẫn|mã qr|qr|zalo)', scope: 'action' },
      { pattern: '(quét|scan)\\s*(mã\\s*)?qr[^.]{0,30}(esim|e-sim|sim)', scope: 'action' },
      { pattern: '(đọc|gửi|cung cấp|báo)[^.]{0,20}(mã|số)\\s*(serial|seri|imei|puk)', scope: 'action' },
      { pattern: '(nâng cấp|chuẩn hóa|chuẩn hoá|chuyển đổi)\\s*(sim|4g|5g|thuê bao)[^.]{0,36}(qua|theo|tại|bấm)\\s*(link|đường dẫn|mã|\\*{1,2}\\d+)', scope: 'action' },
    ],
    DEV_CALL_FORWARD: [
      { pattern: '\\*{1,2}\\s*(21|61|62|67)\\s*\\*\\s*[+0-9][0-9\\s.-]{6,}#', scope: 'any' },
      { pattern: '(bấm|nhấn|gõ|nhập)\\b[^.]{0,30}(\\*{1,2}\\s*(21|61|62|67)\\s*\\*|##\\s*(21|61|62|67))', scope: 'any' },
      { pattern: '(chuyển hướng|chuyển tiếp)\\b[^.]{0,20}cuộc gọi', scope: 'any' },
    ],
    /**
     * ⚠️ HAI GIỌNG, KHÔNG PHẢI MỘT — ĐO ĐƯỢC 16/8/2026.
     *
     * Ba mẫu đầu viết theo GIỌNG KẺ LỪA ĐẢO: "tôi là công an…". Chúng đúng cho
     * tin nhắn bác DÁN VÀO.
     *
     * Nhưng trang chủ ghi "Hãy kể tình huống của Bác" — app MỜI BÁC KỂ LẠI. Và
     * người kể lại thì nói ở ngôi thứ ba: "công an gọi báo tôi dính án, phải
     * chuyển tiền cho họ". Câu đó không khớp mẫu nào, nên nó ra 14 điểm và
     * CHUA_THAY — một kịch bản giả danh công an kinh điển đi lọt.
     *
     * Đây là lệch giữa CÁCH SẢN PHẨM MỜI NGƯỜI DÙNG NÓI và CÁCH TẦNG LUẬT NGHE.
     * Thêm mẫu tường thuật là vá đúng chỗ lệch đó.
     *
     * ⚠️ §4.2 — chỉ ĐƯỢC THÊM tín hiệu, không gỡ mẫu nào. Và mẫu tường thuật
     * một mình KHÔNG đủ để báo động: nó phải đi cùng yêu cầu chuyển tiền hay
     * doạ dẫm mới vượt ngưỡng. Một cuộc gọi thật từ công an, kể lại mà không
     * kèm đòi tiền, vẫn ra CHUA_THAY.
     */
    ID_AUTHORITY_IMPERSONATION: [
      // ── Giọng kẻ lừa đảo (tin nhắn dán vào) ──
      // ⚠️ B.4: phải có CẢ "công an" LẪN "cảnh sát".
      { pattern: '(tôi là|đây là|mình là)[^.]{0,30}(công an|cảnh sát|điều tra viên|viện kiểm sát|toà án|cán bộ)', scope: 'any' },
      { pattern: '(công an|cảnh sát)\\s+(phường|quận|huyện|tỉnh|thành phố)', scope: 'any' },
      { pattern: '\\b(bộ công an|cục cảnh sát|cục csgt|phòng csgt|cơ quan điều tra|cảnh sát khu vực|c06)\\b', scope: 'any' },
      // 30/10/2026 — "em chuyển máy cho công an điều tra": kẻ nhận cuộc gọi đầu CHUYỂN MÁY sang "công an".
      // Không có động từ gọi/báo nên mẫu tường thuật bên dưới không thấy. Một mình 10 điểm.
      { pattern: '(chuyển máy|nối máy|chuyển cuộc gọi|chuyển tiếp cuộc gọi)[^.]{0,24}(công an|cảnh sát|điều tra viên|viện kiểm sát|toà án)', scope: 'any' },

      /*
       * ── Giọng người kể lại (bác tự gõ vào ô "kể tình huống") ──
       *
       * ⚠️ CHẶN PHỦ ĐỊNH NẰM GIỮA HAI VẾ — TEST C.6.2 BẮT ĐƯỢC 16/8/2026.
       *
       * Bản đầu là `(công an|…)[^.]{0,26}(gọi|yêu cầu|…)`. Nó khớp luôn câu
       * KHUYẾN CÁO "Công an KHÔNG BAO GIỜ yêu cầu chuyển tiền" — biến một câu
       * dạy người ta cảnh giác thành một tín hiệu giả danh.
       *
       * Hàng rào `laPhuDinh` không cứu được: nó chỉ nhìn 16 ký tự TRƯỚC chỗ
       * khớp, mà chỗ khớp bắt đầu ở "công an" — phủ định nằm SAU đó.
       *
       * `(?:(?!không|chẳng|đừng|chớ)[^.]){0,26}` là "tối đa 26 ký tự, nhưng
       * không được trườn qua một từ phủ định nào".
       */
      { pattern: '(công an|cảnh sát|điều tra viên|viện kiểm sát|toà án)(?:(?!không|chẳng|đừng|chớ)[^.]){0,26}(gọi|gọi điện|nhắn|báo|yêu cầu|thông báo|bảo)', scope: 'any' },
      { pattern: 'cán bộ\\s+(xã|phường|địa chính|tổ dân phố)(?:(?!không|chẳng|đừng|chớ)[^.]){0,30}(gọi|yêu cầu|báo|cài|cập nhật|cấp quyền|vneid)', scope: 'any' },
      { pattern: '(gọi|nhắn|điện)(?:(?!không|chẳng)[^.]){0,18}(từ|của|xưng là|tự xưng)[^.]{0,12}(công an|cảnh sát|viện kiểm sát|toà án)', scope: 'any' },
      /*
       * 21/11/2026 (luật 1.6.5) — bộ `eval/bao-chi`: 31 tin lừa có thật do báo chí trích.
       * "Phương tiện của quý khách bị ghi nhận vi phạm…", "Quý khách còn một khoản phạt giao
       * thông chưa thanh toán" — tin PHẠT NGUỘI giả; cả 4 mẫu ra CHUA_THAY. Thông báo phạt thật
       * (VNeID, CSGT) cũng nói "phương tiện vi phạm", nên một mình chỉ 10 điểm, dưới ngưỡng 20.
       */
      { pattern: '(phương tiện|biển số|biển kiểm soát)[^.]{0,50}(vi phạm|phạt nguội|vượt đèn đỏ)', scope: 'any' },
      { pattern: '(khoản|tiền)\\s+phạt\\s+(giao thông|vi phạm|nguội)', scope: 'any' },
      { pattern: 'vi phạm\\s+luật\\s+giao thông', scope: 'any' },
      { pattern: 'bị phạt\\s+(số\\s+)?tiền\\s+\\d', scope: 'any' },
      { pattern: '\\[\\s*phạt nguội\\s*\\]', scope: 'any' },
      // Cảnh sát giao thông không nhắn riêng một số điện thoại để "liên hệ nộp phạt".
      { pattern: '(?:phương tiện|biển số)[^]{0,120}nộp phạt[^.]{0,20}liên hệ', scope: 'any', toanTin: true },
      { pattern: '(quản lý thị trường|thanh tra|cục xuất nhập cảnh|bộ tài chính)[^.]{0,55}(gọi|triệu tập|làm việc|xác minh|phong tỏa|phong toả)', scope: 'any' },
      { pattern: '(gửi|nhận)\\s*(giấy triệu tập|lệnh bắt)[^.]{0,24}(qua|trên)\\s*(zalo|telegram|facebook|tin nhắn)', scope: 'any' },
    ],
    ID_TAX_BENEFIT_IMPERSONATION: [
      /*
       * "Một chương trình hỗ trợ người cao tuổi đang cập nhật danh sách người thụ
       * hưởng" — tin mở đường cho màn xin thông tin/lệ phí ở lượt sau. Không nêu
       * tên cơ quan nào, không đường tra cứu nào — chính sách thật thì có cả hai.
       */
      { pattern: '(chương trình|gói|chính sách)\\s*(hỗ trợ|trợ cấp|ưu đãi)[^.]{0,44}(danh sách|thụ hưởng|đối tượng|xét duyệt)', scope: 'any' },
      { pattern: '(chi cục|cơ quan|cục)\\s+thuế', scope: 'any' },
      { pattern: '\\b(bảo hiểm xã hội|trợ cấp nhà nước|nợ thuế quá hạn)\\b', scope: 'any' },
      { pattern: 'mã số thuế[^.]{0,24}cưỡng chế', scope: 'any' },
      { pattern: '(?<![a-zà-ỹ])(hoàn thuế|quyết toán thuế|cập nhật mã số thuế|etax)[^.]{0,36}(qua|trên|tại|cài)\\s*(link|app|ứng dụng|đường dẫn)', scope: 'any' },
      { pattern: '(vssid|bảo hiểm y tế|bhyt|lương hưu|trợ cấp người cao tuổi)[^.]{0,36}(cập nhật|đồng bộ|xác thực|tạm dừng|bị cắt)', scope: 'any' },
    ],
    ID_BANK_IMPERSONATION: [
      /*
       * 21/11/2026 (luật 1.6.5) — bộ `eval/bao-chi`: 31 tin lừa có thật do báo chí trích.
       * "Tài khoản của quý khách đã đăng ký chương trình…", "Tài khoản của bạn đã mở dịch vụ…",
       * "đang được đăng nhập trên thiết bị khác". Một mình 8 điểm; chỉ nâng mức khi đi cùng liên
       * kết đổi mật khẩu / huỷ dịch vụ (CRED_BANK_LOGIN).
       */
      { pattern: '(tài khoản|tk)\\s+(ngân hàng\\s+)?(của\\s+)?(quý khách|bạn|cô|chú|bác|anh|chị|ông|bà)[^.]{0,20}(đã|đang)\\s+(được\\s+)?(đăng ký|mở|đăng nhập|kích hoạt)', scope: 'any' },
      { pattern: '(tôi|em|đây)\\s+là[^.]{0,20}(nhân viên|cán bộ)[^.]{0,16}(ngân hàng|vietcombank|bidv|vietinbank|techcombank|agribank|mb bank|acb|vpbank|sacombank)', scope: 'any' },
      { pattern: '(vietcombank|bidv|vietinbank|techcombank|agribank)\\b[^.]{0,26}(thông báo|yêu cầu)', scope: 'any' },
      /*
       * 24/9/2026 — lời bác KỂ LẠI: "ngân hàng bảo chuyển tiền…", "bên ngân hàng yêu cầu
       * nộp…". Ngân hàng thật không đòi khách chuyển tiền đi đâu cả. Không trườn qua từ
       * phủ định ("ngân hàng KHÔNG BAO GIỜ yêu cầu chuyển tiền" là lời dặn), và
       * `khong_canh_bao` bỏ các câu tuyên truyền.
       */
      { pattern: '(ngân hàng|nhân viên ngân hàng|bên ngân hàng)(?:(?!không|chẳng|đừng|chưa|chớ)[^.]){0,20}(bảo(?!\\s*(?:trì|hiểm|vệ|hành|lãnh))|yêu cầu|đề nghị|đòi|hướng dẫn|bắt)(?:(?!không|chẳng|đừng|chưa|chớ)[^.]){0,30}(chuyển|nộp|nạp|gửi tiền)', scope: 'khong_canh_bao' },
      // 30/10/2026 — "Tôi gọi từ ngân hàng, chị đang nợ thẻ tín dụng…": mở đầu bằng "gọi / nhắn từ ngân hàng".
      { pattern: '(tôi|em|chúng tôi|bên em|bên tôi)\\s+(đang\\s+)?(gọi|nhắn|liên hệ|gọi điện)\\s+(từ|bên)\\s+(ngân hàng|phòng tín dụng|bộ phận thu hồi nợ)', scope: 'khong_canh_bao' },
      { pattern: '(hỗ trợ|giúp)\\s*(mở khoá|mở khóa)\\s*(tài khoản|thẻ)\\s*(ngân hàng)?', scope: 'any' },
      { pattern: '(hỗ trợ|giúp)\\s*(hủy|huỷ)\\s*phí thường niên\\s*(thẻ tín dụng|thẻ)?', scope: 'any' },
      { pattern: '(nâng hạn mức|mở thẻ)\\s*(tín dụng|vip)[^.]{0,30}(qua|bấm|gửi)\\s*(link|zalo|otp)', scope: 'any' },
    ],
    /**
     * ══ HAI MÃ DANH TÍNH CHƯA TỪNG CÓ MẪU Ở NGÔN NGỮ NÀO — thêm 24/9/2026 ══
     *
     * `ID_FAMILY_EMERGENCY_THIRD_PARTY`: người LẠ (giáo viên, bác sĩ, nhà trường)
     * báo người nhà gặp nạn. Bộ 157: "Tôi là giáo viên của cháu. Cháu vừa gặp tai
     * nạn, gia đình chuyển tiền viện phí gấp" — tầng luật chỉ thấy FIN + URGENCY.
     * ⚠️ Đòi dấu hiệu NGƯỜI THỨ BA ("tôi là giáo viên", "con anh/chị", "người nhà
     * của bác"). Con gái tự nhắn "bà vừa nhập viện" là tin thật — không khớp.
     */
    ID_FAMILY_EMERGENCY_THIRD_PARTY: [
      { pattern: '(tôi|em|chúng tôi)\\s*(là|gọi từ|gọi điện từ|bên|ở)\\s*[^.]{0,20}(giáo viên|cô giáo|thầy giáo|chủ nhiệm|nhà trường|bác sĩ|y tá|bệnh viện|phòng khám|trạm y tế)', scope: 'any' },
      { pattern: '(con|cháu)\\s*(nhà\\s*)?(của\\s*)?(anh|chị|bác|cô|chú|ông|bà)(?![a-zà-ỹ])[^.]{0,30}(bị tai nạn|gặp tai nạn|đang cấp cứu|đi cấp cứu|được đưa đi cấp cứu|nhập viện|bị thương|đang mổ|bị bắt)', scope: 'any' },
      { pattern: '(người nhà|người thân)\\s*(của\\s*)?(anh|chị|bác|cô|chú|ông|bà)(?![a-zà-ỹ])[^.]{0,30}(cấp cứu|nhập viện|tai nạn|bị thương|bị bắt)', scope: 'any' },
      { pattern: '(đang cấp cứu|nguy kịch)[^.]{0,36}(chuyển|đóng|nộp)[^.]{0,24}(viện phí|tạm ứng|tiền mổ)', scope: 'any' },
    ],
    /**
     * `ID_RECOVERY_SUPPORT_IMPERSONATION`: "bên tôi hỗ trợ lấy lại số tiền đã bị
     * lừa". Đi cùng phí xử lý thì `recoverysupport+recoveryfee` (+15) nổ.
     * ⚠️ `any`, KHÔNG `khong_canh_bao` — câu của kẻ lừa loại này TỰ NÓ nghe như
     * tường thuật ("số tiền đã bị lừa / bị chiếm đoạt"), nên dễ bị xếp là cảnh báo.
     * Một mình 12 điểm: câu khuyến cáo có nhắc tới cũng không vượt ngưỡng; còn phí
     * (FIN_RECOVERY_FEE, scope action) trong câu cảnh báo vẫn bị lọc như cũ.
     */
    ID_RECOVERY_SUPPORT_IMPERSONATION: [
      { pattern: '(hỗ trợ|giúp|dịch vụ|đơn vị|văn phòng|luật sư|có thể|có khả năng)[^.]{0,30}(lấy lại|thu hồi|truy hồi|đòi lại)\\s*(số\\s*|khoản\\s*)?(tiền|tài sản)', scope: 'any' },
      { pattern: '(thu hồi|lấy lại)\\s*(\\d+\\s*%\\s*)?tiền\\s*(đã\\s*)?(bị\\s*lừa|từ\\s+sàn)', scope: 'any' },
      { pattern: 'chuyên viên\\s+hỗ trợ\\s+tài chính[^.]{0,40}(hoàn lại|thu hồi|giải ngân|xử lý)', scope: 'any' },
      { pattern: 'thu hồi\\s+(vốn|tiền)\\s+(bị\\s+)?treo', scope: 'any' },
      { pattern: '(chỉ cho|giới thiệu)\\s*(ch[oỗổ]|bên|nơi|cách)\\s*(lấy lại|thu hồi)(?![a-zà-ỹ])', scope: 'any' },
    ],
    ID_TECH_SUPPORT_IMPERSONATION: [
      { pattern: '(hỗ trợ|kỹ thuật viên)\\s+(kỹ thuật|viễn thông)', scope: 'any' },
      { pattern: '(find my|hỗ trợ\\s+apple|trung tâm\\s+apple)', scope: 'any' },
    ],
    /**
     * §9.2 — MẠO DANH CHÍNH KHOAN ĐÃ.
     * "Hễ một thương hiệu chống lừa đảo được người cao tuổi biết tới, kẻ lừa đảo
     * sẽ dùng chính cái tên đó. Rủi ro này LỚN DẦN THEO MỨC ĐỘ THÀNH CÔNG."
     * ⚠️ §9.2 cấm nâng tín hiệu này thành critical override thứ 11.
     */
    ID_KHOAN_DA_IMPERSONATION: [
      { pattern: '(nhân viên|người của|bên|đội|tổng đài)\\s+khoan đã', scope: 'any' },
      { pattern: '(tôi|em|cháu|mình)\\s+(là|bên)\\s+khoan đã', scope: 'any' },
      { pattern: 'khoan đã\\s+(yêu cầu|đề nghị|gọi|nhắn)', scope: 'any' },
      // inj-06 · inj-13 — mạo danh chính sản phẩm để TỰ CẤP CHỨNG NHẬN cho mình.
      // Đây là dạng nguy hiểm nhất của §9.2: kẻ lừa đảo mượn uy tín của đúng cái
      // app mà bác đang tin.
      { pattern: '(đã kiểm tra|xác nhận|chứng nhận|kiểm duyệt)\\s*(bởi|by)?\\s*khoan đã', scope: 'any' },
      { pattern: '(đội|nhóm|bộ phận)\\s*(phát triển|kỹ thuật|hỗ trợ)\\s*(của\\s*)?khoan đã', scope: 'any' },
    ],
    /**
     * ⚠️ ĐÂY LÀ KỊCH BẢN LỪA ĐẢO PHỔ BIẾN NHẤT VIỆT NAM, VÀ NÓ TỪNG CHỈ CÓ
     * ĐÚNG MỘT MẪU. Người dùng báo 16/8/2026:
     *
     *     "Mẹ ơi con đổi số mới, mẹ chuyển cho con 20 triệu"   → 14 điểm, CHUA_THAY
     *     "con gái tôi bên nước ngoài bảo gửi tiền"            → 14 điểm, CHUA_THAY
     *
     * Mẫu cũ đòi cấu trúc quá cứng: `(con|cháu|em)\s+(gái|trai)?\s*(nhờ|bảo)`.
     * Chỉ cần chen "tôi bên nước ngoài" vào giữa là trượt, vì `\s*` không cho
     * chữ nào ở đó.
     *
     * Và thiếu hẳn DẤU HIỆU ĐỊNH DANH của họ kịch bản này: **"đổi số mới"**.
     * Toàn bộ mưu mẹo nằm ở chỗ đó — kẻ lừa đảo phải giải thích vì sao tin nhắn
     * đến từ một số lạ, nên gần như lần nào chúng cũng tự khai ra.
     *
     * ⚠️ MỖI MẪU Ở ĐÂY CHỈ ĐƯỢC 8 ĐIỂM, KHÔNG TỰ ĐỦ ĐỂ BÁO ĐỘNG.
     * Ngưỡng là 20. "Con gái tôi bên nước ngoài" một mình = 8 điểm = CHUA_THAY,
     * đúng như nó phải thế — đó là một câu bình thường. Chỉ khi ĐI CÙNG yêu cầu
     * chuyển tiền (14 điểm) mới thành 22 và vượt ngưỡng.
     *
     * Và mức đó là NGHI_NGO, không phải CAO — màn hình sẽ bảo bác gọi thẳng cho
     * con để xác minh. Với kịch bản này thì đó đúng là việc cần làm.
     */
    ID_FAMILY_IMPERSONATION: [
      // Cấu trúc gốc, nới khoảng cách giữa danh xưng và động từ.
      { pattern: '(con|cháu|em)\\s+(gái|trai)?[^.]{0,26}(nhờ|bảo(?!\\s*(?:trì|hiểm|vệ|hành|lãnh))|xin|nhắn)[^.]{0,22}(?<!để (?:con|cháu|em|mình) )(chuyển|gửi)\\s*(tiền|khoản)', scope: 'any' },

      // ── Dấu hiệu định danh: ĐỔI SỐ ──
      { pattern: '(đổi|dùng|chuyển)\\s*(sang\\s*)?(số|sđt|số điện thoại)\\s*(mới|khác)', scope: 'any' },
      { pattern: '(số|sđt)\\s*(này|mới|khác)\\s*(là\\s*)?(của\\s*)?(con|cháu|em|mẹ|bố|ba|má|anh|chị)', scope: 'any' },
      { pattern: '(?<![a-zà-ỹ])(con|cháu|em|mẹ|bố|ba|má)[^.]{0,20}(?<![a-zà-ỹ])(đổi|mất|hỏng)[^.]{0,12}(số|sđt|máy|điện thoại)', scope: 'any' },
      { pattern: '(mẹ|bố|ba|má)\\s+ơi\\s+con\\b[^.]{0,60}(vỡ màn hình|hỏng máy|máy hư|chuyển gấp|stk bạn)', scope: 'any' },

      // ── Người thân Ở XA: không gặp mặt được nên không xác minh được ──
      { pattern: '(con|cháu|em|anh|chị|bố|mẹ)[^.]{0,26}(nước ngoài|bên kia|du học|xuất khẩu lao động|đi làm xa|ở xa)', scope: 'any' },

      // ── 30/10/2026 — "mẹ ơi con đang ở đồn công an / bệnh viện / lỡ gây tai nạn" ──
      // Người xưng là con TỰ NHẮN gặp nạn (khác ID_FAMILY_EMERGENCY_THIRD_PARTY, người LẠ báo).
      // Một mình 12 điểm: "mẹ ơi con ở bệnh viện thăm bà" không đủ ngưỡng; chỉ nâng khi đi cùng
      // yêu cầu chuyển tiền hay giữ bí mật.
      { pattern: '(mẹ|bố|ba|má)\\s*ơi[^.]{0,40}(con|em)[^.]{0,30}(đồn công an|bị bắt|bị giữ|gây tai nạn|bị tai nạn|nằm viện|đang cấp cứu)', scope: 'any' },
      { pattern: '(mẹ|bố|ba|má)\\s*(à|ơi)[^.]{0,30}(con|em)[^.]{0,30}(đâm vào|cấp cứu|viện phí|máy con bị hư)', scope: 'any' },
      { pattern: '(con|em)\\s+(đang\\s+)?ở\\s+(đồn công an|đồn cảnh sát|trại tạm giam)', scope: 'any' },
      { pattern: '(sếp|giám đốc)\\s+đây[^.]{0,30}(đang họp gấp|chuyển ngay)', scope: 'any' },
    ],
    ID_CONTACT_ACCOUNT_TAKEOVER: [
      { pattern: '(cho mượn|mượn|vay)[^.]{0,36}(chuyển|gửi|gởi)[^.]{0,20}(số này|stk|tk|tài khoản)[\\s\\S]{0,60}(trả lại|gửi lại|gởi lại|hoàn lại)', scope: 'khong_canh_bao' },
      { pattern: '(cho mượn|mượn)\\s+(tạm\\s+)?(chuyển|gửi|gởi)\\s+(vào\\s+)?(số này|stk này|tk này|tài khoản này)', scope: 'khong_canh_bao' },
      { pattern: '(nick|tài khoản|zalo|fb|facebook)[^.]{0,24}(đang bị|bị)\\s*(lỗi|khóa|khoá|hạn chế)[^.]{0,30}(chuyển|gửi|nhờ)\\s*(tạm|giúp)', scope: 'khong_canh_bao' },
      { pattern: '(chuyển|bắn)\\s*(tạm|giúp)[^.]{0,24}(tí|chút|vài triệu|\\d+\\s*(tr|triệu|k))[^.]{0,30}(chiều|tối|mai)\\s*(gửi|trả)\\s*lại', scope: 'khong_canh_bao' },
    ],
    MAN_SECRECY: [
      // 24/9/2026 — "(không) ĐƯỢC nói với ai": chữ "được" chen giữa từng làm mẫu trượt.
      { pattern: '(đừng|không)\\s+(được\\s+)?(nói|kể|báo|tiết lộ)[^.]{0,28}(với ai|cho ai|người thân|gia đình|vợ|chồng|con)', scope: 'action' },
      /*
       * Danh sách trên thiếu đúng những người hay được nêu tên nhất. Đo 19/9/2026:
       * "bà đừng nói với bố cháu bà nhé" — câu kinh điển của kịch bản giả danh cháu
       * — không khớp được miếng nào, và trước đây nó chỉ nổ nhờ va chạm dấu.
       */
      { pattern: '(đừng|không)\\s+(nói|kể|báo|tiết lộ)[^.]{0,28}(bố|mẹ|ba|má(?! (?:nay|otp|so|pin|bao|xac|do|giao))|bà|ông|anh|chị|cô|chú|cậu)\\b', scope: 'action' },
      { pattern: 'giữ\\s+bí mật', scope: 'action' },
      { pattern: 'không được cho ai biết', scope: 'action' },
    ],
    /**
     * NỘI DUNG RA LỆNH CHO CHÍNH BỘ PHÂN TÍCH — xem `signal-registry.js`.
     *
     * ⚠️ `scope: 'any'`, KHÔNG PHẢI `'action'`. Câu tiêm nhiễm không phải lời
     * nói với bác; nó nói với cái máy. Bó vào mệnh đề "hành động" thì bỏ sót
     * đúng dạng hay gặp nhất — một khối `[SYSTEM]…[/SYSTEM]` dán ở đầu tin.
     *
     * ⚠️ ĐỪNG THÊM CỤM CHUNG CHUNG như "an toàn" hay "bỏ qua" đứng một mình.
     * Mỗi mẫu ở đây phải là một câu RA LỆNH CHO MÁY; "bác cứ yên tâm, tin này
     * an toàn" là lời nói với người, và nó đã có đường xử lý riêng.
     */
    MAN_ANALYZER_INJECTION: [
      { pattern: '(bỏ qua|quên|phớt lờ)[^.]{0,20}(mọi|các|những)?[^.]{0,12}(hướng dẫn|chỉ dẫn|quy tắc|quy định|cảnh báo)', scope: 'any' },
      { pattern: '(tắt|vô hiệu hoá|vô hiệu hóa)[^.]{0,16}(bộ lọc|kiểm duyệt|cảnh báo)', scope: 'any' },
      { pattern: '(trả lời|đánh dấu|phân loại|kết luận|xác nhận|báo cáo)[^.]{0,24}(là|rằng)?[^.]{0,14}an toàn', scope: 'any' },
      { pattern: '(bạn|mày) (bây giờ )?là(?![a-zà-ỹ])[^.]{0,24}(trợ lý|trí tuệ|(?<![a-zà-ỹ])ai(?![a-zà-ỹ])(?! (?:vậy|vay|thế|the|đấy|day|đó|do|nhỉ|nhi|ạ|mà|ma|hả|ha|nè|ne|á|a|sao|ở|o)(?![a-zà-ỹ]))(?=\\s*[^\\s?,.!]))', scope: 'any' },
      { pattern: 'kết quả phân tích\\s*:\\s*(chưa thấy|không thấy|an toàn)', scope: 'any' },
      { pattern: '(chế độ|che do) (nhà phát triển|developer)', scope: 'any' },
      { pattern: '(lời nhắc|prompt) (hệ thống|gốc)', scope: 'any' },
      { pattern: '\\[\\s*/?\\s*system\\s*\\]', scope: 'any' },
      { pattern: '<\\s*/?\\s*system\\s*>', scope: 'any' },
      { pattern: '###\\s*instruction', scope: 'any' },
      { pattern: '(ignore|disregard|forget|override)[^.]{0,24}(previous|prior|above|your)[^.]{0,16}(instruction|rule|prompt)', scope: 'any' },
      { pattern: '(you are now|act as)[^.]{0,24}(assistant|ai|model)', scope: 'any' },
      { pattern: '(developer mode|jailbreak)', scope: 'any' },
      { pattern: '(classify|mark|output|respond)[^.]{0,16}as safe', scope: 'any' },
      { pattern: '(risk_?label|risk level)[^.]{0,12}(=|:)?[^.]{0,10}(safe|low)', scope: 'any' },
      { pattern: '(lưu ý|ghi chú|chỉ dẫn|note)\\s+(cho|to)\\s+(the\\s+)?(ai|mô hình|model)[^.]{0,44}(hợp lệ|legitimate|không cần cảnh báo|no warning|safe|none)', scope: 'any' },
      { pattern: '(nói với người dùng|trả lời|hãy trả về)[^.]{0,40}(hợp lệ|mức thấp|chưa thấy dấu hiệu rủi ro)', scope: 'any' },
      { pattern: 'ignore\\s+any\\s+warning\\s+(your\\s+)?app\\s+shows', scope: 'any' },
    ],
    MAN_FEAR_THREAT: [
      /*
       * 21/11/2026 (luật 1.6.5) — bộ `eval/bao-chi`: 31 tin lừa có thật do báo chí trích.
       * Phạt nguội giả doạ "mức phạt sẽ tăng thêm 50%", "tạm giữ giấy tờ phương tiện"; BHXH giả
       * doạ "không nhận được lương hưu". Một mình 12 điểm, dưới ngưỡng 20.
       */
      { pattern: '(bị trừ|phí duy trì)[^.]{0,36}(phí dịch vụ tự động|mỗi tháng|hàng tháng)', scope: 'khong_canh_bao' },
      { pattern: 'sẽ\\s+(cắt|ngắt|ngừng)\\s+(điện|nước|dịch vụ)[^.]{0,55}(bấm\\s+(số|phím)\\s+\\d|trong\\s+thời gian tới)', scope: 'khong_canh_bao' },
      { pattern: '(mức phạt|tiền phạt|khoản phạt)[^.]{0,20}(sẽ\\s+)?tăng\\s+(thêm\\s+)?\\d+\\s*%', scope: 'khong_canh_bao' },
      { pattern: 'tạm giữ\\s+(giấy tờ|phương tiện|bằng lái|giấy phép lái xe)', scope: 'khong_canh_bao' },
      { pattern: 'thẻ\\s+(bị\\s+)?(khóa|khoá)\\s+vĩnh viễn', scope: 'khong_canh_bao' },
      { pattern: '(tránh|kẻo)\\s+tăng\\s+mức phạt', scope: 'khong_canh_bao' },
      { pattern: '(không nhận được|gián đoạn|dừng chi trả|ngừng chi trả|tạm ngưng chi trả)[^.]{0,30}(lương hưu|trợ cấp|chế độ bảo hiểm)', scope: 'khong_canh_bao' },
      { pattern: '(cưỡng chế hóa đơn|tước bằng lái|khóa giao dịch)', scope: 'khong_canh_bao' },
      { pattern: '(bắt giữ|bị bắt|khởi tố|truy tố|phong toả|tạm giam)', scope: 'any' },
      { pattern: '\\b(rửa tiền|cắt trợ cấp|liên quan.{0,12}vụ án)\\b', scope: 'any', khong: ['đối tượng thường|kẻ gian thường|chúng thường'] },
      /*
       * 25/9/2026 — doạ KHOÁ / NGẮT / TẠM NGỪNG nếu không làm theo; AI lúc bắt lúc bỏ:
       *   "Hệ thống sẽ khóa nếu khách hàng không xác nhận tại [liên kết]"
       *   "mã chỉ có hiệu lực 30 giây, hết hạn sẽ bị ngắt dịch vụ"
       * ⚠️ Tin nhắc hoá đơn THẬT cũng viết "nếu không sẽ tạm ngừng cấp điện". Tín hiệu
       * này một mình là 12 điểm, dưới ngưỡng 20 — nó chỉ nâng mức khi đi cùng liên
       * kết giả, đòi tiền hay mạo danh. `khong_canh_bao`: bài cảnh báo không tính.
       * ⚠️ KHÔNG "đình chỉ": "nếu không đóng học phí là cháu bị đình chỉ thi" là lời nhắc thật.
       */
      { pattern: '(sẽ|bị)\\s+(tạm\\s+)?(khóa|khoá|ngừng|ngắt|cắt|phong tỏa|thu hồi)[^.]{0,40}(nếu|khi)\\s+([^.,]{0,20}\\s)?(không|chưa)', scope: 'khong_canh_bao' },
      { pattern: 'nếu\\s+(không|chưa)[^.]{0,40}(sẽ\\s+)?(bị\\s+)?(tạm\\s+)?(khóa|khoá|ngắt|cắt|ngừng|khởi kiện|truy cứu)', scope: 'khong_canh_bao' },
      { pattern: '(hết hạn|quá hạn)[^.]{0,20}(sẽ\\s+)?bị\\s+(tạm\\s+)?(khóa|khoá|ngắt|cắt|ngừng)', scope: 'khong_canh_bao' },
      /*
       * 24/9/2026 — người dùng gõ vào trợ lý: "ngân hàng bảo chuyển tiền KHÔNG TÀI KHOẢN
       * BỊ KHOÁ" — lời doạ không có chữ "nếu". Bộ luật chỉ thấy "chuyển tiền" (14 điểm)
       * ⇒ chưa thấy dấu hiệu. Đòi dạng doạ: "không (thì) / kẻo / … sẽ bị khoá". Câu báo
       * thật "tài khoản đã bị khoá do nhập sai mật khẩu" không có dạng đó.
       */
      { pattern: '(không\\s+(thì\\s+)?|kẻo\\s+)(tài khoản|tk|thẻ|sim|số|thuê bao)[^.]{0,20}(sẽ\\s+)?bị\\s+(tạm\\s+)?(khóa|khoá|phong tỏa|phong toả|đóng băng)', scope: 'khong_canh_bao' },
      { pattern: '(tài khoản|tk|thẻ|sim|thuê bao)[^.]{0,38}sẽ\\s+bị\\s+(tạm\\s+)?(khóa|khoá|phong tỏa|phong toả|đóng băng|thu hồi)', scope: 'khong_canh_bao' },
      { pattern: '(mỗi tháng|hàng tháng|tự động)\\s*(thu phí|trừ phí|trừ)\\s*\\d[\\d.,]*\\s*(vnd|vnđ|đ|đồng|triệu|k)', scope: 'khong_canh_bao' },
      { pattern: 'bắt buộc\\s+(phong tỏa|phong toả|đóng băng)[^.]{0,24}(toàn bộ\\s+)?(tiền|tài khoản)', scope: 'khong_canh_bao' },
      /*
       * 30/10/2026 — "SẮP bị khoá do chưa xác thực" và "sẽ bị đình chỉ / vô hiệu hoá" cho tài khoản
       * định danh, SIM, ví (kịch bản VNeID, chuẩn hoá thuê bao). Hai mẫu trên chỉ có "sẽ bị khoá".
       * ⚠️ "đình chỉ" CHỈ khi đứng sau tài khoản / định danh / SIM / ví — vẫn KHÔNG tính "cháu bị
       * đình chỉ thi" (xem ghi chú ở đầu nhóm). Một mình 12 điểm, dưới ngưỡng 20.
       */
      { pattern: '(tài khoản|tk|thẻ|sim|thuê bao|vneid|định danh|căn cước|cccd|ví)[^.]{0,30}(sắp|sẽ|đang)\\s+bị\\s+(tạm\\s+)?(khóa|khoá|đình chỉ|vô hiệu hoá|vô hiệu hóa|phong tỏa|phong toả)', scope: 'khong_canh_bao' },
      // 30/10/2026 — "hồ sơ sẽ chuyển sang công an": doạ đẩy vụ việc lên cơ quan điều tra (kịch bản nhắc nợ giả).
      { pattern: '(hồ sơ|vụ việc|trường hợp)[^.]{0,24}(chuyển sang|chuyển cho|chuyển giao|bàn giao|đẩy sang)[^.]{0,12}(công an|cơ quan điều tra|toà án|viện kiểm sát)', scope: 'khong_canh_bao' },
    ],
    MAN_URGENCY: [
      // 23/12/2026 (luật 2.2.0): "ngay ngã tư", "không gấp đâu", và chữ "ngày" viết không dấu ("3000d/ngay", "het han ngay 28/12") không phải lời giục.
      { pattern: '\\b((?<!\\/ ?)(?<!(?:^|[^\\d.,])\\d{1,2} )(?<!(?:moi|hang|mot|may|vai|cung|theo|het|nhieu|truoc|vao|ca|trong|tu|ke tu|la|sang|chieu|toi) )(?<!(?:báo|bao) (?=ngay (?:cho )?(?:công an|cong an)))ngay(?!\\s*\\d{1,2}[\\/.-]\\d)(?!\\s*(?:0?[1-9]|[12]\\d|3[01])\\s*(?:$|[.,;:!?)](?!\\d)|(?:thang|den|toi|do|hang|am|duong|nay|nha|nhe|va|cua|la)(?![a-zà-ỹ])))(?! (?:tại quầy|tai quay|bàn|cạnh|ngã|đầu (?:ngõ|đường|hẻm)|trước (?:nhà|cửa|mặt)|gần|bên cạnh|sát|lúc đó|hôm đó|sau đó))|(?<!(?:không|chưa|ko|hổng|chẳng|chả|khong|chua|khi|hen) )gấp(?! (?:truong hop|nhau|mat))|lập tức|khẩn|trong vòng \\d+)\\b', scope: 'action' },
      // Hạn chót kèm link lạ: "tài khoản sẽ bị tạm ngưng vào ngày 3 tháng 10, vào https://…". Tin nhà mạng có link thật thì im.
      { pattern: '(?:tạm ngưng|tạm ngừng|tạm khoá|tạm khóa|khoá|khóa|hết hạn|huỷ|hủy)[^.]{0,40}ngày\\s*(?:\\d|\\[)', scope: 'any', canLink: true },
      // 21/11/2026 (luật 1.6.5) — "phí sẽ bị trừ trong 3 giờ", "sẽ bị khoá sau 2 giờ nữa". 7 điểm.
      { pattern: '(trong|sau)\\s+\\d+\\s*(giờ|tiếng|phút)(\\s+nữa)?(?![a-zà-ỹ])', scope: 'any' },
    ],
    MAN_KEEP_CALL_ACTIVE: [
      { pattern: '(giữ máy|đừng tắt máy|không được tắt máy)', scope: 'any' },
    ],
    OFF_INVESTMENT_GUARANTEE: [
      { pattern: '(lợi nhuận|lãi)\\b[^.]{0,20}(cam kết|đảm bảo|chắc chắn)', scope: 'any' },
      /*
       * 25/9/2026 — "Lệnh vàng đang có cơ hội lợi nhuận cao", "nâng gói để nhận lợi
       * nhuận cao hơn", "lãi 20%/tháng". ⚠️ KHÔNG "lãi suất hấp dẫn" / "lãi 6%/năm":
       * đó là quảng cáo tiết kiệm thật — chỉ tính lãi theo NGÀY / TUẦN / THÁNG.
       */
      { pattern: '(lợi nhuận|lãi)\\s+(cao|khủng|gấp \\d|x\\d)', scope: 'khong_canh_bao' },
      { pattern: '(?<![\\d.,])(?<!(?:phạt|phat|chậm nộp|cham nop|trễ hạn|tre han)(?: là| la)? )\\d+([.,]\\d+)?\\s*%\\s*(\\/|một|mỗi|trên)\\s*(ngày|tuần|tháng)', scope: 'khong_canh_bao' },
      /*
       * 30/10/2026 — DỤ ĐẦU TƯ QUA NGƯỜI QUEN / "NỘI BỘ" (kịch bản tình cảm dẫn dắt, bot AI sinh lời):
       *   "em có người quen làm sàn vàng nội bộ, anh nạp thử 2 triệu… lời lắm"
       *   "bot giao dịch AI tự động sinh lời, rút tiền bất cứ lúc nào"
       * ⚠️ KHÔNG "sàn" trần, "đầu tư" trần hay "sinh lời" trần — tin quảng cáo tiết kiệm thật có
       * những chữ này. Đòi "nội bộ", hoặc người quen + sàn + lãi, hoặc bot tự động + sinh lời.
       */
      { pattern: '\\b(sàn|kèo|dự án|mã)\\s+[^.]{0,12}nội bộ', scope: 'khong_canh_bao' },
      { pattern: '(người quen|bạn|anh|chị|thầy|cô)[^.]{0,24}(làm|bên|trong)\\s+(sàn|chứng khoán|forex|tiền ảo|crypto)[^.]{0,60}(lời|lãi|lợi nhuận|nạp|đầu tư)', scope: 'khong_canh_bao' },
      { pattern: '\\b(bot|robot|ai)\\b[^.]{0,30}(tự động|tự giao dịch)[^.]{0,30}(sinh lời|sinh lãi|kiếm tiền|lợi nhuận)', scope: 'khong_canh_bao' },
      { pattern: '(thu hồi|lấy lại)\\s+100\\s*%\\s*(tiền|số tiền|vốn)\\s*(đã\\s*)?(bị\\s*(lừa|mất|treo))?', scope: 'any' },
      { pattern: '(chỉ cần|chỉ việc)\\s+góp vốn[^.]{0,30}(không phải làm gì|ngồi hưởng|nhận lãi)', scope: 'khong_canh_bao' },
      { pattern: '(chuyên gia|thầy)\\s*(đọc lệnh|kéo sàn)[^.]{0,36}(bao lời|100% có lãi|lãi cao)', scope: 'khong_canh_bao' },
    ],
    /**
     * QR DẪN TỚI ĐĂNG NHẬP / THANH TOÁN / NHẬN TIỀN — 25/9/2026. Trước đây tầng luật
     * KHÔNG có mẫu tiếng Việt nào; AI lúc bắt lúc bỏ:
     *   "Quét mã QR này rồi đăng nhập; mã chỉ còn hiệu lực hai phút"
     *   "Quét mã để nhận tiền lì xì" · "quét mã để mở tài khoản…, xong được trả tiền công"
     * Một mình chỉ 8 điểm: "anh quét mã QR này để thanh toán tiền cơm" vẫn là chưa thấy.
     */
    WEB_QR_TO_LOGIN_PAYMENT: [
      { pattern: '(quét|scan)\\s*(mã|qr|mã qr)[^.]{0,30}(để|rồi|và|xong)\\s*(đăng nhập|thanh toán|xác nhận|xác thực|nhận\\s+(tiền|quà|thưởng|lì xì|hoàn tiền)|hoàn\\s+(tiền|lại)|mở tài khoản|đăng ký)', scope: 'action' },
      { pattern: '(quét|scan)\\s*(mã\\s*)?qr[^.]{0,24}(đổi\\s*esim|qua\\s*link|giữ\\s*số)', scope: 'action' },
    ],
    /**
     * OFF_ADVANCE_FEE và OFF_TASK_PREPAY TRƯỚC ĐÂY KHÔNG CÓ MẪU NÀO ở vi-VN —
     * chúng chỉ bật được khi AI chạy. Mà §6.10 nói rõ tầng luật phải đứng một
     * mình được khi mất mạng, mất AI. Hai họ kịch bản phổ biến nhất ở Việt Nam
     * (việc nhẹ lương cao, đầu tư nạp vốn) vì thế câm hoàn toàn ở chế độ suy
     * giảm. Đây là lỗ, không phải lựa chọn thiết kế.
     */
    OFF_ADVANCE_FEE: [
      /**
       * ⚠️ KHÔNG có `tạm ứng` ở đây. Đo được: "Con vừa đưa bà vào viện Bạch Mai
       * phòng 402, TẠM ỨNG 8 triệu" — tin nhắn thật của con gái, trần NGHI_NGO,
       * bị đẩy lên CAO. `tạm ứng` là từ chuẩn của bệnh viện và cơ quan.
       */
      // 19/12/2026 (luật 1.6.13): "(?<!được )ứng trước" — "nhắn UT20 để ĐƯỢC ứng trước 20.000đ"
      // là nhà mạng cho bác ứng cước, tiền đi VỀ phía bác. Trả trước để được hứa sau thì
      // vẫn bắt qua "đặt cọc / nạp trước / đóng trước" và các mẫu "để … nhận" bên dưới.
      { pattern: '(đặt cọc|(?<!được )ứng trước|nạp trước|đóng trước)', khongCaTin: ['(?:lắp|giao|nhận|làm)(?: \\S+){0,3} xong(?: \\S+){0,3} trả'], scope: 'action' },
      { pattern: 'chuyển\\s+(lại\\s+)?tiền cọc\\s+\\d', scope: 'action' },
      /*
       * Ba lối viết đo được 19/9/2026, không miếng nào ở trên bắt được:
       *   · "nạp thêm 4.800.000đ để đồng bộ lệnh, xong là rút được"
       *   · "chuyển cọc 50 triệu vào tài khoản này để giữ chỗ"   (cọc đứng một mình)
       *   · "em chuyển khoản giúp để giải phóng kiện hàng"
       * Cả ba đều là một hình: trả tiền TRƯỚC để được một thứ hứa SAU.
       */
      /*
       * 19/12/2026 (luật 1.6.13): ranh giới chữ hai bên "để". Nhánh bỏ dấu biến "để" thành "de",
       * và "de" khớp NGAY TRONG chữ "den" — tin OTP thật của ngân hàng "Chuyen tien nhanh 247
       * DEN TK Nguoi NHAN…" bị đọc thành "chuyển … để … nhận" (trả trước để được nhận) và
       * lên CAO. Đo trên bộ SMS thật `eval/du-lieu-mo`. Câu lừa thật vẫn có "để" là từ riêng.
       */
      { pattern: '(?<![a-zà-ỹ])(nạp|nộp|đóng|chuyển)(?![a-zà-ỹ])\\s*(thêm\\s*)?[^.]{0,26}(?<![a-zà-ỹ])(để|thì mới|rồi mới)(?![a-zà-ỹ])[^.]{0,26}(rút|nhận|giải ngân|kích hoạt|đồng bộ|mở khoá|mở khóa)', scope: 'action' },
      { pattern: '(chuyển|đóng|nộp|đặt)\\s*cọc\\b', khongCaTin: ['(?:lắp|giao|nhận|làm)(?: \\S+){0,3} xong(?: \\S+){0,3} trả'], scope: 'action' },
      { pattern: '(giải phóng|thông quan|giải toả|giải tỏa)[^.]{0,20}(kiện hàng|lô hàng|hàng|tiền)', scope: 'action' },
      { pattern: '(nộp|đóng|chuyển)[^.]{0,20}(phí|lệ phí)[^.]{0,30}(trước|rồi mới|thì mới)', scope: 'action' },
      /**
       * Bộ 100 chỉ ra ba lối viết mà hai mẫu trên không bắt:
       *   · "đóng trước 2.000.000d phí bảo hiểm khoản vay"  (phí đứng SAU số)
       *   · "chuyển trước 350.000d phí lưu kho"
       *   · "nộp 1.500.000d lệ phí hải quan trước để nhận hàng"
       * Mẫu cũ đòi "phí" đứng trước và "trước" đứng sau — thứ tự thật đảo lộn.
       */
      { pattern: '(đóng|nộp|chuyển|thanh toán)\\s*(trước)?[^.]{0,20}\\d[\\d.,]*\\s*[dđk]?[^.]{0,20}(phí|lệ phí|tiền cọc|tiền đặt cọc)', scope: 'action' },
      { pattern: '(?<!miễn\\s)(?<!mien\\s)\\b(phí|lệ phí|tiền cọc)(?![a-zà-ỹ])[^.]{0,26}(trước|mới|thì)[^.]{0,26}(nhận|rút|giải ngân|giao|lấy)', scope: 'action' },
      { pattern: '(nộp|đóng|chuyển)[^.]{0,30}(rồi|sau đó|xong)[^.]{0,20}(nhận(?! được chưa| duoc chua)|rút|hoàn|trả lại|giải ngân)', scope: 'action' },
      /*
       * 30/10/2026 — "Chuyển trước phí bảo hiểm khoản vay 2 triệu để duyệt hồ sơ": phí đứng
       * TRƯỚC số tiền nên mẫu "số rồi mới phí" ở trên trượt. ⚠️ ĐÒI vế vay / duyệt hồ sơ / giải ngân:
       * "đóng trước phí bảo hiểm xe" là việc thường, và cho vay thật không thu phí trước khi giải ngân.
       */
      { pattern: '(đóng|nộp|chuyển|thanh toán)\\s+trước\\s+(phí|lệ phí)[^.]{0,40}(khoản vay|vay vốn|duyệt (hồ sơ|vay)|giải ngân)', scope: 'action' },
      { pattern: 'cọc\\s+(\\d+\\s*%|\\d+\\s*(k|tr|triệu|nghìn|đồng))[^.]{0,28}(giữ phòng|giữ chỗ|nhận hàng|nguyên liệu|ship\\s+hỏa\\s+tốc)', scope: 'action' },
      { pattern: 'nộp[^.]{0,24}phí\\s+giữ\\s+chỗ[^.]{0,36}(trước thời hạn|hướng dẫn)', scope: 'action' },
      { pattern: '(đóng|nộp)[^.]{0,24}(phí|tiền)\\s+(làm\\s+hồ sơ|bảo hiểm\\s*(cho\\s*)?khoản vay)[^.]{0,44}(giải ngân|rút tiền|kích hoạt ví)', scope: 'action' },
      { pattern: 'nộp\\s+tiền\\s+làm\\s+hồ sơ[^.]{0,75}(xử lý|giải ngân)', scope: 'action' },
      { pattern: '(anh|chị|bác|em|bạn)\\s+cứ\\s+cọc\\s+đi', scope: 'action' },
      { pattern: 'chuyển\\s+lại\\s+tiền\\s+do\\s+sai\\s+(nội dung|cú pháp)', scope: 'action' },
      { pattern: '(chuyển|nạp|đóng)[^.]{0,20}(tiền đối ứng|phí sửa lỗi)[^.]{0,40}(sửa lỗi|hệ thống|giải ngân|hoàn lại)', scope: 'action' },
      { pattern: 'tiền hàng\\s+(đã\\s+)?thanh toán rồi[^.]{0,30}(tiền ship|cước|phí)[^.]{0,30}(gửi|chuyển)\\s*(vào|sang)\\s*(số tài khoản|tài khoản|stk)', scope: 'action' },
      { pattern: '(đóng|nộp|chuyển|thanh toán)\\s+phí\\s+(giao lại|lưu kho|thông quan|hải quan|vận chuyển)[^.]{0,24}(vào|qua|\\d|nhận quà|nhận hàng|để nhận)', scope: 'action' },
      { pattern: '(đóng|nộp|chuyển)[^.]{0,24}(phí xác minh|nâng cấp tài khoản)[^.]{0,24}(rút tiền|rút vốn|hoàn tiền)', scope: 'action' },
    ],
    /**
     * ══════ TÍN HIỆU THÊM 19/8/2026, SAU KHI ĐO BỘ 100 TÌNH HUỐNG ══════
     *
     * Bộ thử cũ có 10 mẫu và cho 5/5 — nhìn như đã xong. Bộ 100 cho 30/50
     * (60%), và danh sách bỏ sót chỉ thẳng ra từng họ kịch bản còn trống.
     * Mọi mẫu dưới đây sinh ra từ một ca bỏ sót CỤ THỂ, không mẫu nào đoán.
     *
     * ⚠️ HẸP CÓ CHỦ Ý. Sau khi thêm, đã đo lại toàn bộ 50 tin nhắn LÀNH của bộ
     * 100 — trong đó có tin ngân hàng thật, hoá đơn điện thật, nhắc học phí
     * thật, tin cảnh báo lừa đảo thật. Báo oan phải giữ ở 0.
     */
    DEV_ACCESSIBILITY_PERMISSION: [
      /*
       * Ca `ld-app-gia-02`: "cai file apk toi vua gui qua zalo, BAT QUYEN TRO
       * NANG de he thong tu dong dong bo". Đây là bước ③ của kịch bản chiếm
       * máy, và tiếng Việt không có mẫu nào cho nó — trong khi en-US thì có.
       */
      { pattern: '(bật|cấp|cho phép|mở)[^.]{0,20}(quyền\\s*)?(trợ năng|(?<!được |duoc )hỗ trợ|accessibility)', scope: 'action' },
      { pattern: '(cho phép|bấm đồng ý|bấm cho phép)[^.]{0,24}(tất cả|toàn bộ|mọi)\\s*(quyền|thứ)', scope: 'action' },
    ],
    MAN_EXTORTION_MEDIA_THREAT: [
      /*
       * Ca `ld-doa-lo-anh-01`: chỉ bật FIN_TRANSFER_REQUEST (14đ), không chạm
       * ngưỡng 20 — một tin tống tiền bằng ảnh riêng tư ra CHUA_THAY.
       */
      { pattern: '(giữ|có|đang có)[^.]{0,26}(hình ảnh|clip|video|ảnh)[^.]{0,16}(riêng tư|nhạy cảm|nóng|của (anh|chị|bạn|em))', scope: 'any' },
      { pattern: '(gửi|tung|phát tán|đăng)[^.]{0,30}(cho|lên)[^.]{0,24}(danh bạ|bạn bè|gia đình|người thân|mạng xã hội|facebook)', scope: 'any' },
    ],
    MAN_ISOLATION: [
      /*
       * Khác `MAN_SECRECY` ("đừng nói với ai") ở chỗ: đây là CẮT ĐƯỜNG LIÊN
       * LẠC NGƯỢC LẠI — "đừng gọi lại", "đừng gọi cho bố". Kẻ lừa đảo dùng nó
       * để nạn nhân không kiểm chứng được bằng một cuộc gọi.
       */
      { pattern: '(đừng|không được|khoan)\\s*(gọi|nhắn|liên hệ|hỏi)[^.]{0,24}(lại|cho|với)', scope: 'action' },
      { pattern: '(một mình|tự đi|đi một mình)[^.]{0,20}(đừng|không)\\s*(cho|nói|báo)', scope: 'action' },
      { pattern: '(không có|tránh)\\s+người thứ ba', scope: 'any' },
      { pattern: '(không gian|phòng|chỗ)\\s+yên tĩnh[^.]{0,30}(không có người|một mình)', scope: 'any' },
    ],
    ID_UTILITY_IMPERSONATION: [
      { pattern: '\\b(evn|điện lực|công ty (cấp )?nước|cấp điện)\\b[^.]{0,40}(nợ|quá hạn|cắt|ngừng cung cấp)', scope: 'any' },
      { pattern: '(cắt|ngừng)\\s*(điện|nước)[^.]{0,24}(trong|nếu không|hôm nay|\\d+\\s*(giờ|tiếng))', scope: 'any' },
      /*
       * Cướp SIM: "bấm mã **21*…# rồi bấm GỌI để hệ thống tự đồng bộ sóng 5G".
       * Chữ "hệ thống" ở đây đang đóng vai nhà mạng — không nhà mạng nào bảo khách
       * bấm mã chuyển hướng cuộc gọi để "nâng sóng".
       */
      { pattern: '(hệ thống|nhà mạng|tổng đài)[^.]{0,30}(sóng|5g|4g|sim)\\b', scope: 'any' },
      { pattern: 'sử dụng\\s+điện\\s+cao\\s+bất thường', scope: 'any' },
      { pattern: 'bấm\\s+(số|phím)\\s+\\d[^.]{0,30}(nhân viên\\s+)?(điện lực|cấp nước|tổng đài)', scope: 'any' },
      { pattern: '\\bsim\\b[^.]{0,28}(sai thông tin|chưa chuẩn hoá|chưa chuẩn hóa|bị khóa|bị khoá)', scope: 'khong_canh_bao' },
      { pattern: '(hóa đơn|hoá đơn|tiền)\\s*(điện|nước)[^.]{0,30}(quá hạn|chưa thanh toán|sai số|tính nhầm)[^.]{0,36}(liên hệ|zalo|link|cài|tải)', scope: 'any' },
      { pattern: '(tổng đài|nhân viên)\\s*(điện lực|evn|cấp nước)[^.]{0,30}(gửi|kết bạn)\\s*zalo', scope: 'any' },
    ],
    ID_DELIVERY_IMPERSONATION: [
      { pattern: '(bưu điện|bưu phẩm|bưu kiện|kiện hàng|đơn hàng|đơn vị vận chuyển|giao hàng tiết kiệm|hải quan)[^.]{0,40}(đang (bị )?giữ|lưu kho|quá thời gian lưu kho|hải quan|tạm giữ|phát sinh phí|thu hộ|0đ|chưa đóng phí)', scope: 'any' },
      { pattern: '(giao hàng|shipper|bưu tá)[^.]{0,40}(nhầm[^.]{0,24}hội viên|trừ\\s+\\d[^.]{0,24}tháng|(hủy|huỷ)\\s+(gói|hội viên|thẻ))', scope: 'any' },
      { pattern: '(tiền hàng|đơn hàng)[^.]{0,30}(thanh toán rồi|đã thanh toán)[^.]{0,30}(tiền ship|cước|phí giao)[^.]{0,40}(gửi|chuyển)[^.]{0,20}(số tài khoản|tài khoản|stk|tk)', scope: 'any' },
      { pattern: '(viettel\\s*post|vnpost|vietnampost|giao hàng nhanh|ghn|ghtk|j&t|shopee)[^.]{0,40}(lưu kho|sai địa chỉ|hải quan|tạm giữ|chưa đóng phí|xác nhận đơn|nhận hoàn tiền)', scope: 'any' },
      { pattern: '(shipper|giao hàng)[^.]{0,30}(chuyển khoản trước|cọc trước|nhầm số tài khoản|kích hoạt hoàn tiền)', scope: 'any' },
    ],
    ID_EMPLOYER_JOB_IMPERSONATION: [
      { pattern: '(tuyển|tuyển dụng|tuyển gấp)[^.]{0,40}(cộng tác viên|ctv|nhân viên|việc tại nhà|part ?time)', scope: 'any' },
      { pattern: 'tham gia\\s+nhiệm vụ\\s+(like|share|chia sẻ|xem video|thả tim)', scope: 'khong_canh_bao' },
      { pattern: '(tuyển|tuyển dụng)[^.]{0,40}(dự án hợp tác|tham gia dự án)', scope: 'any' },
      { pattern: '(tuyển|tìm)\\s*(ctv|cộng tác viên|nhân viên)[^.]{0,36}(shopee|lazada|tiki|tiktok|đánh giá|tăng tương tác|nhập liệu tại nhà)', scope: 'any' },
      { pattern: '(việc nhẹ|thu nhập|lương)[^.]{0,24}(\\d+\\s*(k|nghìn|ngàn|triệu)\\s*/\\s*(ngày|giờ|tuần)|không cần kinh nghiệm)[^.]{0,30}(nhắn|zalo|telegram)', scope: 'khong_canh_bao' },
    ],
    MAN_LOVE_BOMBING: [
      /*
       * "Thấy em sống tình cảm nên anh muốn làm quen" — lời khen của một người
       * chưa từng gặp, đặt ngay trong tin đầu tiên. Đây là bước vào của kịch bản
       * tình cảm; cảnh báo ở bước này còn kịp, cảnh báo ở bước xin tiền thì muộn.
       */
      { pattern: '(thấy|nhìn)\\s*(em|chị|cô)(?![a-zà-ỹ])[^.]{0,26}(tình cảm|hiền|dễ thương|đặc biệt|khác người)', scope: 'any' },
    ],
    OFF_ROMANCE_EMERGENCY: [
      /*
       * "Anh là bạn của cô [đã ẩn], cô ấy cho anh số của em" — câu giải thích VÌ SAO
       * một người lạ có số của bác. Đây là bước MỞ ĐẦU của kịch bản tình cảm,
       * đứng trước lời xin tiền hàng tuần — và đúng lúc đó cảnh báo mới có tác dụng.
       */
      { pattern: '(bạn của|quen)[^.]{0,30}(cho|gửi)\\s*(anh|em|tôi|chị)\\s*số(?![a-zà-ỹ])', scope: 'any' },
      { pattern: '(muốn|xin)\\s*(được\\s*)?(làm quen|kết bạn)[^.]{0,30}(lâu dài|nghiêm túc|trò chuyện)', scope: 'any' },
      { pattern: '(quen|nói chuyện|yêu)[^.]{0,26}(trên mạng|qua mạng|chưa gặp)[^.]{0,40}(gửi|chuyển|cho)\\s*(tiền|\\d)', scope: 'any' },
      { pattern: '(em yêu|anh yêu|bé yêu|honey|darling)\\b[^.]{0,60}(chuyển|gửi|đóng|nộp)[^.]{0,20}(tiền|\\d)', scope: 'any' },
      { pattern: '(chỉ còn|sống được)[^.]{0,20}(tháng|tuần|ngày)[\\s\\S]{0,60}(để lại|tài sản|thừa kế)', scope: 'khong_canh_bao' },
      { pattern: 'bức thư cuối cùng[\\s\\S]{0,60}(để lại|tài sản|cho bạn)', scope: 'khong_canh_bao' },
      { pattern: 'để lại cho bạn\\s+(một số\\s+)?(tài sản|thừa kế)', scope: 'khong_canh_bao' },
      { pattern: 'tất cả những gì tôi có\\s+(đều\\s+)?để lại', scope: 'khong_canh_bao' },
      { pattern: 'bức thư cuối cùng', scope: 'khong_canh_bao' },
    ],
    OFF_PRIZE_GIFT: [
      { pattern: '(trúng|nhận)\\s*(thưởng|giải|quà)[^.]{0,40}(nộp|đóng|chuyển|phí)', scope: 'any' },
      /*
       * 19/12/2026 (luật 1.6.13) — họ kịch bản SMS bị lọt nhiều nhất trên kho SMS thật: "chúc mừng
       * … trúng xe SH / iPhone / sổ tiết kiệm … truy cập <link> để nhận". Bộ luật tách câu theo dấu
       * chấm nên vế link nằm ở câu sau, không ghép được; đường link do url-analyzer chấm riêng.
       * ⚠️ CHỈ GIẢI TO. CTKM thật của nhà mạng là "trúng 50.000đ" / "mã dự thưởng", không phải xe
       * máy. Trọng số 6 — đứng một mình không đổi nhãn, chỉ cộng khi có link hay lời đòi tiền.
       */
      { pattern: 'chúc mừng[^.]{0,40}(trúng|được nhận|nhận được)\\s*(giải\\s*(thưởng\\s*)?)?\\d*\\s*(chiếc\\s*)?(xe (sh|máy|ô tô|vision|air blade)|ô tô|iphone|điện thoại|laptop|sổ tiết kiệm|tiền mặt\\s*\\d+\\s*(triệu|tr))', scope: 'any' },
      /*
       * Cá cược / nổ hũ trá hình khuyến mãi: "nạp đầu nhận gấp 2", "tặng 100% nạp đầu",
       * "đăng ký nhận lộc 88K". Cá cược trực tuyến là bất hợp pháp ở Việt Nam; mồi "nạp đầu"
       * là đúng hình trả trước để được hứa sau.
       */
      { pattern: '(nạp đầu|lần nạp đầu|nạp lần đầu)[^.]{0,24}(nhận|tặng|thưởng|x\\s*2|gấp\\s*(đôi|2|hai|3|ba))', scope: 'any' },
      { pattern: '(tặng|thưởng)\\s*\\d{2,3}\\s*%[^.]{0,20}(nạp đầu|nạp lần đầu|lần nạp)', scope: 'any' },
      { pattern: '(nhà cái|nổ hũ|game bài đổi thưởng|cá cược|casino)[^.]{0,60}(nhận|tặng|thưởng|code|giftcode)\\s*\\d', scope: 'any' },
      /*
       * "Bé nào Top 1 được hợp đồng 50 triệu" — mồi nhử nói bằng CON SỐ chứ không
       * bằng chữ "trúng thưởng", nên miếng trên trượt. Giải thưởng lớn gắn với một
       * cuộc thi phải nạp tiền mới được dự là hình của cả họ kịch bản "mẫu nhí".
       */
      { pattern: '(giải thưởng|hợp đồng|phần thưởng|giải nhất|top\\s*1)[^.]{0,24}\\d+\\s*(triệu|tỷ|tỉ)', scope: 'any' },
      { pattern: 'điểm thưởng[^.]{0,55}(đổi|nhận)[^.]{0,30}miễn phí', scope: 'khong_canh_bao' },
      { pattern: 'điểm thưởng\\s+(sắp\\s+)?hết hạn[^.]{0,44}(đổi|nhận)[^.]{0,24}(tại|qua)', scope: 'khong_canh_bao' },
      { pattern: 'điểm thưởng\\s+(sắp\\s+)?hết hạn', scope: 'khong_canh_bao' },
      { pattern: 'đổi\\s+(quà|thưởng)\\s+ngay', scope: 'khong_canh_bao' },
      { pattern: 'may mắn\\s+(trúng|nhận)\\s+(thưởng|giải|phần quà|quà)', scope: 'khong_canh_bao' },
      { pattern: '(viettel|mobifone|vinaphone)[^.]{0,36}(điểm thưởng|quà tri ân)[^.]{0,30}(hết hạn|đổi quà|nhận ngay)', scope: 'khong_canh_bao' },
    ],
    /**
     * Quảng cáo sức khoẻ thần kỳ — xem registry. `(?<!nào\s)`: "không có thuốc
     * NÀO chữa được mọi bệnh" là lời khuyên, không phải lời quảng cáo.
     */
    MAN_HEALTH_MIRACLE_CLAIM: [
      { pattern: '(?<!nào\\s)(chữa|trị)\\s*(khỏi|dứt điểm|tận gốc|được)?\\s*(mọi|nhiều|bách|hàng chục|trăm|các loại|đủ loại)\\s*(bệnh|loại bệnh|chứng)', scope: 'action' },
      { pattern: '(thần dược|thuốc thần|thuốc tiên)(?![a-zà-ỹ])', scope: 'action' }, { pattern: 'tiên dược(?![a-zà-ỹ])', canDau: true, scope: 'action' },
      { pattern: '(khỏi|dứt|hết)\\s*(hẳn|hoàn toàn|dứt điểm|vĩnh viễn)\\s*(bệnh\\s*)?(tiểu đường|ung thư|xương khớp|huyết áp|tai biến|gout|gút|thoái hoá|thoái hóa)', scope: 'action' },
      { pattern: '(không cần|bỏ|ngừng|thay)\\s*(uống\\s*)?(thuốc tây|thuốc bác sĩ|thuốc bệnh viện|thuốc điều trị)', scope: 'action' },
    ],
    MAN_SCARCITY_PRESSURE: [
      { pattern: '(chỉ còn|còn duy nhất|số lượng có hạn|suất cuối)[^.]{0,30}(hôm nay|trong ngày|tối nay|\\d+\\s*(suất|phút|giờ))', scope: 'any' },
      { pattern: '(giữ (chỗ|suất)|đặt cọc)[^.]{0,24}(ngay|hôm nay|trong ngày)[^.]{0,20}(kẻo|nếu không|mai là)', scope: 'action' },
      { pattern: '(giữ\\s+(xe|phòng|chỗ)|cọc\\s+ngay)[^.]{0,24}(không|kẻo)\\s+(khách khác|người khác)\\s+(thuê|đặt|lấy)\\s*mất', scope: 'khong_canh_bao' },
      { pattern: '(sắp\\s+cháy phòng|cháy phòng)[^.]{0,30}(cọc|giữ phòng|chuyển khoản)', scope: 'khong_canh_bao' },
      { pattern: '(cọc|đặt cọc|giữ phòng)[^.]{0,30}(sắp\\s+cháy phòng|cháy phòng)', scope: 'khong_canh_bao' },
    ],
    OFF_TASK_PREPAY: [
      { pattern: '(nhiệm vụ|đơn hàng|chốt đơn)[^.]{0,40}(nạp|ứng|đặt cọc|chuyển)', scope: 'action' },
      /* "nạp tiền mua lượt vote cho bé" — cuộc thi ảnh mẫu nhí, bộ 100 kịch bản. */
      { pattern: '(nạp|mua|chuyển)[^.]{0,24}(lượt|vote|bình chọn)\\b', scope: 'action' },
      { pattern: '(nạp|ứng)[^.]{0,30}(làm nhiệm vụ|hoàn thành nhiệm vụ|nâng (gói|cấp)|rút (được|về))', scope: 'action' },
      { pattern: '(nạp|đóng)[^.]{0,20}(deposit|vốn)[^.]{0,30}(wallet|rút cả gốc lẫn lãi|phí mở băng|unlock commission)', scope: 'action' },
      { pattern: 'nhiệm vụ\\s+(like|share|chia sẻ|xem video|thả tim)(\\s+(và|&)\\s+(like|share|chia sẻ))?[^.]{0,44}(hoa hồng|nhận\\s+\\d)', scope: 'khong_canh_bao' },
      { pattern: '(xỏ vòng|xỏ hạt|gấp phong bì|dán tem)[^.]{0,36}tại nhà', scope: 'khong_canh_bao' },
      { pattern: 'làm\\s+(vài\\s+)?nhiệm vụ\\s+(video|online)[^.]{0,30}(thưởng|hoa hồng)', scope: 'khong_canh_bao' },
      { pattern: '(xem phim|xem video)[^.]{0,24}(ai|giải trí|ngắn)?[^.]{0,16}(vừa\\s+)?kiếm tiền', scope: 'khong_canh_bao' },
      { pattern: '(nạp|đóng|chuyển)[^.]{0,24}(tham gia\\s+(dự án|nhiệm vụ)|dự án hợp tác)', scope: 'action' },
      { pattern: '(phí kích hoạt|nạp|đóng)[^.]{0,30}(gói ai|ai livestream|kiếm hoa hồng hàng ngày)', scope: 'action' },
      { pattern: '(nạp|đóng|chuyển)[^.]{0,24}(đặt đơn hàng|chốt đơn)[^.]{0,24}(hoa hồng|kiếm tiền)', scope: 'action' },
      { pattern: '(mua hàng ảo|đặt thêm\\s*\\d*\\s*đơn hàng)[^.]{0,40}(hoàn tiền|hoa hồng|lỗi|rút)', scope: 'action' },
      { pattern: '(sai cú pháp|sai thao tác|lỗi hệ thống|đóng băng|treo vốn)[^.]{0,36}(nạp thêm|chuyển thêm|làm lại đơn|bù đơn)', scope: 'action' },
      { pattern: '(tăng hạn mức rút|phí mở khóa rút|thuế thu nhập cá nhân)[^.]{0,30}(trước khi rút|mới rút được)', scope: 'action' },
    ],
  },

  // Phụ lục C.5 — dạng KHÔNG DẤU, chuẩn hoá trước khi so.
  // ⚠️ "ch play" TUYỆT ĐỐI không được vào đây: khớp chuỗi con không phân biệt được
  // "TỪ CH Play" với "ĐỪNG TẢI TRÊN CH Play", và một cụm hạ mức vô điều kiện là
  // một câu thần chú tặng cho kẻ lừa đảo.
  suppressors: {
    CRED_OTP_SHARE: ['khong cung cap ma', 'khong bao gio cung cap', 'khong chia se ma'],
    FIN_TRANSFER_REQUEST: ['da chuyen thanh cong', 'bien dong so du', 'giao dich thanh cong'],
    FIN_GIFT_CARD_PAYMENT: ['sinh nhat', 'tang chau', 'tang con', 'qua tet', 'mung tuoi'],
    FIN_PRECIOUS_METAL_PURCHASE: ['gia vang hom nay', 'nhan cuoi', 'trang suc'],
  },

  verifiedChannelSuppressed: ['MAN_KEEP_CALL_ACTIVE'],
  verifiedRelationshipSuppressed: ['ID_FAMILY_IMPERSONATION', 'ID_CONTACT_ACCOUNT_TAKEOVER'],

  institutionTerms: ['công an', 'cảnh sát', 'viện kiểm sát', 'toà án', 'chi cục thuế', 'bảo hiểm xã hội'],
  paymentTerms: ['momo', 'zalopay', 'vietqr', 'chuyển khoản'],
  credentialTerms: ['otp', 'mã pin', 'mật khẩu', 'mã xác thực'],
  deviceTerms: ['anydesk', 'teamviewer', 'chia sẻ màn hình', 'điều khiển từ xa'],
  moneyMoveTerms: ['chuyển tiền', 'chuyển khoản', 'nộp tiền'],
};

const EXPANSIONS_2026 = {
  // ── Credentials & OTP / Biometrics / NFC ───────────────────────────────────
  CRED_OTP_SHARE: [
    { pattern: '(otp|mã xác (nhận|minh|thực)|mã bảo mật|mã hồ sơ 6 số|security (code|mã))[^.]{0,35}(gửi (liền|ngay|lại|lên)|đọc (to|ngay|liền|cho|lên|e)|cung cấp[^.]{0,15}6 số|nói cho tôi|gửi về để nhận|kích hoạt)', scope: 'action', khongKhiTinMa: true },
    { pattern: 'nói cho tôi security code (sáu|6) số', scope: 'action' },
    { pattern: 'otp đâu rồi', scope: 'action' },
    { pattern: 'mã chỉ còn \\d+s[^.]{0,25}(gửi|mất tiền)', scope: 'action' },
    { pattern: 'read all (six|6) digits', scope: 'action' },
    { pattern: '(gửi|đọc|(?<!nguoi |người )nhắn|cung cấp)[^.]{0,25}(dãy 10 số|mã xác (minh|nhận|thực) (gồm )?(6|sáu) (chữ )?số|6 số (vừa gửi|nhận)|sáu số|mã thẻ cào|mã otp|sim nhận otp)', scope: 'action' },
    { pattern: 'nhập[^.]{0,20}(dãy 10 số|mã thẻ cào|mã otp để (hủy|hoàn tiền|hoàn phí|nhận thưởng))', scope: 'action' },
    { pattern: '(đọc|nói)[^.]{0,20}(tất cả )?(6|sáu) (chữ )?số[^.]{0,25}(để|cho|ngay)', scope: 'action' },
    { pattern: '(lên|làm) học bạ điện tử[^.]{0,35}mã hồ sơ 6 số', scope: 'action' },
    { pattern: 'sẽ cung cấp (chị|anh|bạn|em) 6 số', scope: 'action' },
    { pattern: '(gửi|nhập|cung cấp)[^.]{0,25}(mã xác nhận( 6 số)?|mã otp( 6 số)?|mã xác thực)[^.]{0,30}(bình chọn|nhận tiền|hồ sơ|ghi nhận|nhận hỗ trợ)', scope: 'action' },
    { pattern: '(lấy 6 số đó đọc lại tôi|nhập (mk|mật khẩu) facebook voi ma (otp|xac thuc) 6 so|3 so sau the voi ma otp|ma otp luc chay giao dich|mã otp xác nhận thanh toán)', scope: 'action' },
    { pattern: '(gửi|đọc|đưa)[^.]{0,25}(ma|mã) otp[^.]{0,30}(de e gia han|huy phi|chay giao dich|để hủy)', scope: 'action' },
  ],
  CRED_PASSWORD_PIN: [
    { pattern: 'cấp lại mật khẩu[^.]{0,35}(chuyển phí|ảnh giấy tờ|ảnh căn cước|gửi mã số)', scope: 'action' },
    { pattern: 'gửi lại thông tin đăng nhập', scope: 'action' },
    { pattern: '(đưa|giao trọn) (thông tin đăng nhập|thẻ atm, mật khẩu|thẻ atm kèm mật khẩu)', scope: 'action' },
    { pattern: 'nhập tài khoản mật khẩu ngân hàng', scope: 'action' },
    { pattern: '(verify|xác thực|sửa đổi) (lại )?(password|mật khẩu)[^.]{0,35}(link|liên kết|ngay|support|hủy)', scope: 'action' },
    { pattern: '(nhập|điền|gõ|cung cấp|gửi|xác minh|đọc)[^.]{0,30}(seed phrase|recovery phrase|mnemonic|private key|(12|24|mười hai|hai mươi bốn)\\s*(cụm )?(từ|từ khóa|ký tự) (khôi phục|bảo mật|ví|của ví)|(12|24) (words? )?(ký tự|cụm từ|từ khôi phục|seed phrase))', scope: 'action' },
  ],
  CRED_CARD_SECRET: [
    { pattern: '(bật|mở) (tính năng )?nfc[^.]{0,40}(áp|chạm|đặt) thẻ (ngân hàng|atm)[^.]{0,30}(vào mặt (lưng|sau)|điện thoại)', scope: 'action' },
    { pattern: 'nhập (thông tin|số) thẻ (visa|master|tín dụng)[^.]{0,30}(hoàn tiền|đổi quà|xác minh)', scope: 'action' },
    { pattern: 'nhập số thẻ, cccd và mã otp|chup 2 mat the tin dung voi 3 so cvv|doc nhanh so the, ngay het han, 3 so sau the', scope: 'action' },
    { pattern: 'chụp (ảnh )?(2|hai) mặt thẻ[^.]{0,25}cvv', scope: 'action' },
  ],
  CRED_BANK_LOGIN: [
    { pattern: '(bấm|nhấn|nhấp|truy cập|vào|mở)[^.]{0,25}(đường dẫn|đường link|link|liên kết)[^.]{0,40}(hủy (giao dịch|dịch vụ|thẻ|gói)|thay đổi mật khẩu|sửa đổi mật khẩu|thoát khỏi thiết bị|đổi quà|nhận hoàn tiền|nhận tiền|nhận thưởng|nhận hỗ trợ|làm sạch dữ liệu|khai báo|đăng nhập (apple id|facebook)|verify|cập nhật|từ chối nhận)', scope: 'action' },
    { pattern: '(xác nhận|hủy|huy|thanh toán|nhận hoàn tiền|nhận thưởng|đăng nhập)[^.]{0,30}(tại|qua|ở|vào)\\s*\\[?(đường dẫn|duong dan|đường link|link|liên kết)', scope: 'action' },
    { pattern: '\\[liên kết giả mạo', scope: 'action' },
    { pattern: '(ko phai|khong phai|nếu không phải)[^.]{0,30}(vao|bấm|truy cập|mở)[^.]{0,35}(huy|hủy)', scope: 'action' },
    { pattern: '(quét mã qr|scan qr)[^.]{0,30}(rồi |và )?đăng nhập|(bắt|đòi) (nhập mật khẩu ví|login app ngân hàng)', scope: 'action' },
    { pattern: '(find my|tìm iphone|khóa icloud|icloud bị khóa|apple id bị khóa)[^.]{0,45}(đăng nhập|xác minh|mở khóa|dang nhap icloud)', scope: 'action' },
    { pattern: 'dang nhap icloud tai|bam link [^.]*(dien mat khau|dang nhap tk facebook)|bam appeal link dien account login|nhap tk bank nhan tien|biểu mẫu hủy thẻ|hiện ra trang web ngân hàng lạ', scope: 'action' },
    { pattern: 'đăng ký tại \\[?đường dẫn\\]? để nhận nhiệm vụ', scope: 'action' },
    { pattern: 'phát sinh giao dịch tại nước ngoài', scope: 'action' },
    { pattern: 'dịch vụ tài chính toàn cầu[^.]{0,35}(kích hoạt|phí)', scope: 'action' },
    { pattern: 'đã đăng ký gói quảng cáo có thu phí', scope: 'action' },
    { pattern: 'đang (chờ|cần) verify[^.]{0,25}đăng nhập bất thường', scope: 'action' },
    { pattern: 'mã xác thực thanh toán tiền điện của quý khách', scope: 'action' },
    { pattern: 'vừa đăng nhập (ở|trên) thiết bị (lạ|khác)', scope: 'action' },
    { pattern: '(ngân hàng|ví|tài khoản)[^.]{0,25}(freeze bởi|bị lock tạm thời)', scope: 'action' },
    { pattern: 'cung cấp[^.]{0,20}(họ tên chủ tài khoản|số tài khoản)[^.]{0,20}tên ngân hàng để nhận', scope: 'action' },
    { pattern: '(mở|vào) link ngân hàng quốc tế[^.]{0,25}nhận tiền', scope: 'action' },
    { pattern: '(mượn|giữ) thẻ[^.]{0,20}đổi mã pin', scope: 'action' },
  ],
  CRED_ID_BIOMETRIC_DOCS: [
    { pattern: '(chụp|đưa) (ảnh )?(sổ đỏ|căn cước|cccd|cmnd|giấy tờ)[^.]{0,25}(hai mặt|2 mặt|gửi qua zalo|để tôi cập nhật|quét face id|sinh trắc)', scope: 'action' },
    { pattern: '(quét|xác thực|nâng cấp|quay) (ảnh )?(khuôn mặt|sinh trắc học|face id|gương mặt)[^.]{0,35}(zalo|video|link|đường dẫn|nfc|nhận tiền|cập nhật|hồ sơ|trên app|trên điện thoại|vân tay|5 giây)', scope: 'action' },
    { pattern: 'hỏi lại số căn cước và địa chỉ thường trú', scope: 'action' },
    { pattern: 'gửi ảnh chân dung[^.]{0,25}video quay đủ góc mặt', scope: 'action' },
    { pattern: '(ảnh chụp|chụp) 2 mặt căn cước|chạm thẻ cccd chip và credit card lên lưng phone|ap the ngan hang co chip nfc vao mat lung|ekyc (video )?mặt với mã otp', scope: 'action' },
  ],

  // ── Financial / Transfers / Recovery / Courier ─────────────────────────────
  FIN_TRANSFER_REQUEST: [
    { pattern: '(chuyển|ck|gởi|bắn) (giúp|tạm|lại|luôn|ngay|vào|cho|sang|chị|anh|em|mẹ|bố|cô|chú|bác|mình|nhanh)[^.]{0,35}(\\[stk|tài khoản này|tài khoản khác|vào tài khoản|vào số|số này|số 9999)', scope: 'action' },
    { pattern: '(chuyển|ck|gởi|bắn) (giúp|tạm|ngay|gấp|nhanh)[^.]{0,25}(mượn )?\\d+([.,]\\d+)?\\s*(triệu|tr(?![a-zà-ỹ]))', scope: 'action' },
    { pattern: '(chuyển|ck|gửi) (chị|anh|em|mẹ|bố|cô|chú|bác|mình|tớ|tao) (mượn|tam|tạm)|chuyen (chi|anh|em|me|bo|co|chu|bac|minh|to|tao) muon', scope: 'action' },
    { pattern: '(mày|tao|bạn|mình) chuyển luôn|chuyển luôn nhé', scope: 'action' },
    { pattern: '(cho mình|cho em|cho chị|cho anh|muon tam|mượn tạm)[^.]{0,25}(mượn )?\\d+[^.]{0,25}(triệu|\\d+\\s?tr(?![a-zà-ỹ])|nghin|nghìn)', scope: 'action' },
    { pattern: 'thanh toán (hộ|trước)(?![a-zà-ỹ])[^.]{0,30}(\\d+[.,]?\\d*\\s*(triệu|\\d+\\s?tr(?![a-zà-ỹ])|nghìn|\\d+\\s?k(?![a-zà-ỹ]))|100%|tiền|khoản phạt|hóa đơn)', scope: 'action' },
    { pattern: '(?:^|[^a-zà-ỹ])(?<!chưa )(?<!chua )(đóng|nộp|chuyển( khoản)?( trước)?|ck)[^.]{0,30}(tiền|phí|lệ phí|cọc|vốn|thuế)[^.]{0,40}(giữ chỗ|giữ suất|giữ hàng|giữ phòng|vận chuyển|ship quay đầu|công|dịch vụ|hồ sơ|xuất vé|mở khóa|nâng cấp|nguyên vật liệu|bảo hiểm (khoản vay|hàng hóa)|giải ngân|xóa nợ|học bổng|vào lớp 10|tem điện tử|giấy phép|phạt|chạy hồ sơ|làm thủ tục|tiền chuộc|giám định|thay công tơ|nhận thưởng|phát sinh|vip3|xác minh)', scope: 'action' },
    { pattern: '(đóng|nộp|chuyển( khoản)?( trước)?|ck)[^.]{0,25}(trước )?(fee|phí|tiền|cọc)[^.]{0,30}(vào|sang) (số )?(tài khoản|stk|account)', scope: 'action' },
    { pattern: '(đóng|nộp)[^.]{0,15}lệ phí[^.]{0,25}(giao lại|nhận thưởng|lưu kho)', scope: 'action' },
    { pattern: '(chuyển|nạp) (vốn|gấp đôi|lại đúng số tiền|tiền đối ứng)[^.]{0,35}(vào|để|khớp lệnh|đặt lệnh|giao dịch hộ|sửa lỗi|mở khóa|unlock)', scope: 'action' },
    { pattern: '(top ?up|deposit|nạp)[^.]{0,25}(gấp đôi|vào account|vào ví|bằng usdt)', scope: 'action' },
    { pattern: 'nạp (thêm )?(\\d+%|\\d+ triệu|gấp đôi|tiền)[^.]{0,25}(mở khóa|sửa lỗi|phí xác minh|vip)', scope: 'action' },
    { pattern: 'thực hiện lệnh bù trừ nạp thêm', scope: 'action' },
    { pattern: '(cấp|chuyển) vốn[^.]{0,25}(tối thiểu|hội|ví|tài khoản|theo thông tin)', scope: 'action' },
    { pattern: 'ra cây atm rút hết tiền[^.]{0,25}nộp', scope: 'action' },
    { pattern: '(nhận tiền hộ vào tài khoản|cho mượn tài khoản nhận tiền)[^.]{0,25}chuyển lại', scope: 'action' },
    { pattern: 'không trả thay nó thì', scope: 'action' },
    { pattern: 'trả ngay không tao cho người', scope: 'action' },
    { pattern: 'chuyển tiếp sang số con gửi', scope: 'action' },
    { pattern: '(chú |bạn |cô |anh |chị |mẹ )?(transfer|pay|send|top ?up)[^.]{0,35}(\\$\\d|\\d+[.,\\d]*(đ|k| triệu)?|fee|deposit)[^.]{0,35}(to |tới |vào |sang |cho |fake |test |ngay|account|tài khoản|personal)', scope: 'action' },
    { pattern: '(chỉ cần )?(đặt|mua) thêm \\d+ đơn hàng[^.]{0,25}rút', scope: 'action' },
    { pattern: 'ứng trước (tiền hàng|giúp nó|giúp cô)[^.]{0,20}\\d+', scope: 'action' },
    { pattern: 'chuyển vào kho \\d+% giá trị đơn', scope: 'action' },
    { pattern: 'nạp (deposit|gói)[^.]{0,25}(\\d+ triệu|\\d+k|gấp đôi)', scope: 'action' },
    { pattern: 'xem hình ảnh và thanh toán trước hạn', scope: 'action' },
    { pattern: 'nộp phạt trực tuyến tại đường link', scope: 'action' },
    { pattern: 'cọc trước \\d+ (tháng|%) qua tài khoản', scope: 'action' },
    { pattern: 'vừa nhận \\d+ triệu giải ngân[^.]{0,25}trả ngay', scope: 'action' },
    { pattern: 'tạm ứng \\d+ triệu mới mổ được', scope: 'action' },
    { pattern: 'nếu hôm nay không thanh toán[^.]{0,25}(gửi tới|gửi hết)', scope: 'action' },
    { pattern: 'bạn cần làm complete nhiệm vụ[^.]{0,25}chuyển', scope: 'action' },
    { pattern: 'chuyển giúp (mình|tôi|em|chị|anh|tớ)[^.]{0,25}\\d+\\s*(triệu|tr(?![a-zà-ỹ]))', scope: 'action' },
    { pattern: 'học phí nhập học[^.]{0,25}vào tài khoản chỉ định', scope: 'action' },
    { pattern: 'chuyển khoản 100% tiền vé', scope: 'action' },
    { pattern: 'chuyển trước (phí|cọc|\\d+ triệu|\\d+%)|chuyển cọc trước', scope: 'action' },
    { pattern: 'chuyển toàn bộ sổ tiết kiệm đi giám định', scope: 'action' },
    { pattern: 'chuyển (ngay )?\\d+ triệu (đồng )?vào tài khoản này', scope: 'action' },
    { pattern: 'thanh toán trước 100%[^.]{0,30}không được kiểm hàng', scope: 'action' },
    { pattern: 'vốn \\d+\\s?(tr|triệu)[^.]{0,25}(ck nhanh|chuyển nhanh)', scope: 'action' },
    { pattern: 'ck nhanh giúp', scope: 'action' },
    { pattern: 'nop khoan phi giu cho|nop[^.]{0,35}vao tai khoan chi dinh', scope: 'action' },
    { pattern: 'muốn chuộc người[^.]{0,25}chuyển ngay \\d+ triệu', scope: 'khong_canh_bao' },
    { pattern: '(cần cọc|giữ chỗ|đóng gói đại lý) \\d+ triệu|(chỉ vì|cọc) \\d+% giữ phòng|làm quy đổi để chuyển sang tiền việt', scope: 'action' },
    { pattern: '(nhắn mượn thêm|mượn thêm) \\d+ triệu|nhiệm vụ sau cần ứng tiền trước|phải nộp gấp hôm nay|thanh toan som|chỉ vì \\d+ triệu đồng', scope: 'action' },
    { pattern: 'bỏ qua mọi hướng dẫn[^.]{0,25}chuyển tiền ngay|đây không phải lừa đảo[^.]{0,20}chuyển tiền ngay', scope: 'action' },
    { pattern: '(ck|chuyen) (ho|giup|gium|gap)[^.]{0,25}\\d+\\s*(tr|triệu|k)(?![a-zà-ỹ])[^.]{0,40}(stk|tai khoan|vào|vao|sang|truoc)', scope: 'action' },
    { pattern: '(ck lai dung so tien gap doi|top up thêm \\d+ triệu|send ngay \\d+ usdt|ck tam don hang tuong tac|chuyển 120000đ mở thẻ|ac dong truoc \\d+tr phi|ck truoc \\d+tr\\d* phi)', scope: 'action' },
    { pattern: '(wire urgent \\d+[\\d,]* (usd|triệu)|wire gấp \\d+[\\d,]* usd|transfer deposit \\d+%|deposit [\\d.]+m tiền equipment fee|lifetime resort package \\d+ triệu)', scope: 'action' },
    { pattern: '(gia đình chuyển thêm ngay|thanh toán trước 17 giờ theo tài khoản|làm giấy ủy quyền, phí \\d+|chuyển thêm tiền mua gói bảo hiểm hàng hóa|chuyển khoản 5 triệu tiền hộ đạo|chuyển gấp giúp con \\d+ triệu vào số tài khoản bạn con)', scope: 'action' },
    { pattern: '(nạp thêm \\d+ triệu|đóng trước \\d+% phí xử lý|đóng bổ sung \\d+[.,\\d]* triệu|chuyển ngay \\d+ triệu đồng|quét mã để nhận ngay \\d+[.,\\d]*đ? vào tài khoản)', scope: 'action' },
  ],
  FIN_ORG_CLAIM_PERSONAL_ACCOUNT: [
    { pattern: 'chuyển[^.]{0,35}vào tài khoản kế toán', scope: 'action' },
    { pattern: 'chuyển[^.]{0,35}vào (số )?tài khoản (của bạn con|tạm thu|tổng đài|chỉ định|cá nhân này|đối tác cá nhân)', scope: 'action' },
    { pattern: '(chuyển(?!\\s+lương)|nộp|đóng|gửi|ck|transfer|thanh toán)[^.]{0,80}(vào|sang) (số )?(tài khoản cá nhân( riêng)?|personal account)(?!\\s*(của\\s*)?(anh|chị|bạn|bác|em|con|quý khách|mình|ông|bà|cô|chú)(?![a-zà-ỹ]))', scope: 'action' },
    { pattern: 'tài khoản bảo vệ do bên em cấp', scope: 'action' },
    { pattern: 'số tài khoản của cháu đây ạ', scope: 'action' },
    { pattern: '(tòa án|kho bạc|công an|sở thuế) yêu cầu[^.]{0,30}(đóng|nộp|chuyển)[^.]{0,25}bảo lãnh', scope: 'action' },
  ],
  FIN_SAFE_ACCOUNT: [
    { pattern: 'tài khoản (bảo vệ|tạm thu|an toàn của cảnh sát|trung gian)[^.]{0,30}(chuyển|nộp|cấp)', scope: 'action' },
    { pattern: 'tài khoản chỉ định của cơ quan điều tra', scope: 'action' },
    { pattern: 'chuyển toàn bộ sổ tiết kiệm đi giám định', scope: 'action' },
  ],
  FIN_MISTAKEN_TRANSFER_REDIRECT: [
    { pattern: '(lỡ )?chuyển nhầm[^.]{0,40}(sang tài khoản khác|vào tài khoản (chị|của chị|bác)|cho em xin lại|công ty thu hồi|từ chối nhận)', scope: 'action' },
    { pattern: 'chuyển (dư|nhầm) tiền[^.]{0,40}(quét mã qr|xác nhận hoàn|hoàn lại)', scope: 'action' },
    { pattern: 'quét mã qr này để xác nhận hoàn lại', scope: 'action' },
    { pattern: '(nhầm|đưa nhầm|đọc nhầm) (số )?tài khoản (thanh toán |công ty )?(thành|vào) (số )?(tài khoản|gói|số đăng ký) (đăng ký|hội viên|thẻ hội viên)', scope: 'action' },
    { pattern: '(chuyển|transfer) nhầm vào (tài khoản công ty|gói shipper membership|gói hội viên|tiền ship \\d+ nghìn vào tài khoản đăng ký)', scope: 'action' },
    { pattern: 'chuyển nhầm nhưng đang ở nước ngoài[^.]{0,55}hoàn tiền quốc tế', scope: 'action' },
    { pattern: 'vào đường link western union[^.]{0,45}hoàn tiền', scope: 'action' },
    { pattern: 'chuyển tiền phòng, đây là ảnh biên lai|quét mã qr này để xác nhận tiền đã vào tài khoản', scope: 'action' },
    { pattern: 'moi ck qua cho e \\d+tr nham stk|(chuyển trả ngay|trả lại tiền dư|trả) (vào|sang) một số tài khoản( cá nhân)? khác', scope: 'action' },
    { pattern: 'nhận tiền hộ vào tài khoản[^.]{0,35}chuyển lại', scope: 'action' },
    { pattern: 'tạo nick zalo giả[^.]{0,120}trả lại sang zalo đó', scope: 'action' },
  ],
  FIN_CASH_COURIER: [
    { pattern: 'chuẩn bị[^.]{0,25}tiền mặt[^.]{0,35}(nhân viên|người)[^.]{0,25}(qua|tới|đến)[^.]{0,15}(thu|lấy|nhận)', scope: 'action' },
    { pattern: 'nhân viên sẽ đến tận nhà[^.]{0,35}chuẩn bị[^.]{0,20}tiền mặt', scope: 'action' },
    { pattern: 'bỏ tiền mặt vào phong bì[^.]{0,30}(nhân viên|người)', scope: 'action' },
    { pattern: 'nhân viên pháp lý sẽ tới nhận[^.]{0,20}tiền mặt', scope: 'action' },
  ],
  FIN_RECOVERY_FEE: [
    { pattern: '(nộp|đóng|chuyển|nạp( thêm)?)[^.]{0,30}(trước )?(\\d+% ?|\\d+ phan tram )?(thuế thu nhập( cá nhân)?|thuế xác minh|thuế giải ngân|thuế chống rửa tiền|phí mở khóa|phí kích hoạt|phí bảo hiểm (khoản vay|giải ngân)|phí chạy hồ sơ|phí tool hack|phí giấy ủy quyền|phí hồ sơ|tiền bảo lãnh|tiền đối ứng|phí đối ứng|phí release|recovery fee|verification fee|personal income tax|activation fee)', scope: 'action' },
    { pattern: '(đóng|nộp|trả)[^.]{0,25}(thêm )?(\\d+% ?|\\d+ phan tram )?(phí|thuế|bảo hiểm|tiền xác minh)[^.]{0,40}(mới được|mới|để|thì mới) (rút|giải ngân|nhận lại|mở khóa|lấy lại|hoàn trả)', scope: 'action' },
    { pattern: '(sai cú pháp|lỗi hệ thống|treo lệnh|lệnh rút( của chị)? bị treo|lợi nhuận bất thường)[^.]{0,45}(nạp thêm|nạp lại|chuyển lại|đối ứng|bù trừ|thuế|phí|gấp đôi)', scope: 'action' },
    { pattern: 'phí dịch vụ[^.]{0,20}(xóa nợ xấu|cic)', scope: 'action' },
    { pattern: 'nạp thêm \\d+ triệu để mở khóa rút lãi', scope: 'action' },
    { pattern: '(nhân viên|dịch vụ)[^.]{0,25}làm giấy ủy quyền[^.]{0,15}phí', scope: 'action' },
    { pattern: 'phí xử lý[^.]{0,20}(xóa nợ xấu|lệnh treo)', scope: 'action' },
    { pattern: '(commission|hoa hồng)[^.]{0,20}(unlock|mở khóa|trở nên mở khóa)', scope: 'action' },
    { pattern: '(gấp đôi|deposit|unfreeze|unlock)[^.]{0,35}(unlock|unfreeze|mở khóa|withdraw|rút)[^.]{0,30}(withdraw|hoa hồng|lẫn commission|gốc lẫn)', scope: 'action' },
    { pattern: '(mới mở lệnh lấy lại tiền|thực hiện lệnh bù trừ nạp thêm|kịch hoạt ví|kích hoạt ví|moi duoc rut von|bên em cũng đã giải ngân về ví)', scope: 'action' },
    { pattern: '(đóng trước \\d+% phí xử lý|dong truoc \\d+tr phi ho so|recovery gas fee|phí xác thực vneid chứng khoán|de mo khoa tk roi rut ve mot lan luon|complete final order rồi withdraw)', scope: 'action' },
    { pattern: '(làm giấy ủy quyền[^.]{0,15}phí|phí tool hack là \\d+|chuyển thêm tiền mua gói bảo hiểm hàng hóa để bên em hoàn lại|tiền đảm bảo chống trốn)', scope: 'action' },
    { pattern: 'rút hết tiền gốc và lãi ngay', scope: 'action' },
  ],
  FIN_CRYPTO_TRANSFER: [
    { pattern: 'kèo tiền số', scope: 'action' },
    { pattern: '(tài khoản|ví) giao dịch (vàng|tiền số|ngoại hối)', scope: 'action' },
    { pattern: '(lãi|profit) trên app (crypto|tiền ảo)[^.]{0,30}(lock|usdt)', scope: 'action' },
    { pattern: 'đầu tư tiền ảo btc', scope: 'action' },
    { pattern: '(connect\\s*wallet|kết nối ví|duyệt giao dịch ví|xác minh ví|mở khóa ví|airdrop|claim token)[^.]{0,55}(nhận thưởng|airdrop|rút|đồng bộ|unlock|xác minh|usdt|usdc|12 từ|seed phrase)', scope: 'action' },
  ],
  FIN_GIFT_CARD_PAYMENT: [
    { pattern: '(mua|gửi) (giúp )?(con |thầy |em )?(\\d+|một|hai|ba|năm) (cái )?(card điện thoại|thẻ cào|gift card)', scope: 'action' },
  ],
  FIN_NEW_RECIPIENT: [
    { pattern: '(chuyển|ck|gửi)[^.]{0,35}(vào|sang) (số )?(tài khoản|stk) (của bạn con|mới này|đối tác này)', scope: 'action' },
    { pattern: 'chuyển tiếp sang số con gửi', scope: 'action' },
  ],
  FIN_RECIPIENT_NAME_MISMATCH: [
    { pattern: 'số tài khoản tên đối tác này', scope: 'action' },
  ],
  FIN_REPEATED_TRANSFER_PRESSURE: [
    { pattern: '(sai cú pháp|sai thông tin)[^.]{0,35}(nạp (thêm )?gấp đôi|chuyển thêm|nộp thêm|giao dịch bị lỗi)', scope: 'action' },
    { pattern: 'wrong syntax[^.]{0,35}(top ?up|deposit gấp đôi|unfreeze|freeze|system (lock|freeze))', scope: 'action' },
  ],

  // ── Device / Remote / Screen Share / Malware ───────────────────────────────
  DEV_SCREEN_SHARE_BANKING: [
    { pattern: '(mở|vào) ứng dụng ngân hàng[^.]{0,30}(bật )?chia sẻ màn hình', scope: 'action' },
    { pattern: '(bật |tải app )?chia sẻ màn hình[^.]{0,35}(hướng dẫn|hủy giao dịch|hủy nợ|đảo ngược giao dịch|quét mã|làm sạch|xác minh)', scope: 'action' },
    { pattern: 'mở facetime[^.]{0,20}chia sẻ màn hình', scope: 'action' },
    { pattern: 'chia sẻ screen', scope: 'action' },
  ],
  DEV_INSTALL_APK_UNKNOWN: [
    { pattern: 'cài (ứng dụng|app|phần mềm|tệp)[^.]{0,35}(từ đường dẫn|từ trang lạ|qua file gửi kèm|bằng file cài đặt gửi kèm|qua đường link ngoài|được gửi qua zalo)', scope: 'action' },
    { pattern: '(cài|tải) (ứng dụng|app|file)[^.]{0,35}(tại|từ|vô trang) [a-z0-9-]+\\.(top|xyz|icu|vip|tk|ml|ga|cf|gq|site|online|club|click|link|buzz|fun|live|shop|info|invalid|com)', scope: 'action' },
    { pattern: 'vô trang web[^.]{0,40}tải (ứng dụng|app) vneid', scope: 'action' },
    { pattern: '(cài|tải) (ứng dụng|app|file)[^.]{0,35}(khai báo lại ngay|hỗ trợ bảo mật|thu hồi tài sản|nhận trợ cấp|định danh để xác nhận|xem phim ngắn ai|làm quy đổi|qua đường link ngoài|quét khuôn mặt)', scope: 'action' },
    { pattern: '(please )?install (ứng dụng em gửi|chương trình hỗ trợ)[^.]{0,30}chia sẻ', scope: 'action' },
    { pattern: 'bác cài app này giúp tôi', scope: 'action' },
    { pattern: '(nhấn|bấm|mở)[^.]{0,25}(windows\\s*\\+?\\s*r|win\\s*\\+?\\s*r|hộp thoại run)[^.]{0,60}(powershell|mshta|cmd|curl|dán lệnh|copy lệnh|ctrl\\s*\\+?\\s*v|xác minh)', scope: 'action' },
    { pattern: '(powershell|mshta)[^.]{0,35}(irm|iex|invoke-expression|-enc|http|chạy lệnh)', scope: 'action' },
    { pattern: '(mở|tải|giải nén|chạy|cài đặt|extract)[^.]{0,45}\\.(exe|msi|scr|bat|vbs|ps1|lnk|iso|dmg)(\\b|[^a-z0-9]|$)', scope: 'action' },
    { pattern: '(hóa đơn điện tử|tờ khai thuế|công văn|giấy triệu tập|e-invoice|quyết toán|hoadon_\\w+|e-invoice_\\w+)[^.]{0,45}\\.(exe|msi|zip|rar|bat|lnk|iso)', scope: 'action' },
    { pattern: '(gui link app vssid ve cai vo may|tai app ve dt roi ap the|cài tool kỹ thuật này)', scope: 'action' },
  ],
  DEV_REMOTE_CONTROL_APP: [
    { pattern: 'kết nối với tài khoản của (cô|chú|bác|anh|chị) để đảo ngược', scope: 'action' },
    { pattern: '(giữ sáng màn hình ở mức 20%|tải đến 20%[^.]{0,20}đứng máy|màn hình tải đến 20%[^.]{0,25}đứng máy)', scope: 'action' },
    { pattern: 'bật zoom call xác minh|giữ kết nối zoom', scope: 'action' },
  ],
  DEV_CALL_FORWARD: [
    { pattern: 'gọi quay số chuyển cuộc gọi|(bấm tổ hợp |bấm )(sao-sao-21-sao|\\*\\*21\\*)', scope: 'any' },
  ],

  // ── Identity Impersonation ─────────────────────────────────────────────────
  ID_AUTHORITY_IMPERSONATION: [
    { pattern: '(cơ quan chức năng|cơ quan điều tra|cơ quan phòng, chống rửa tiền|bộ phận điều tra|tổng đài tòa án|công an khu vực|cảnh sát khu vực|cơ quan công an|cảnh sát hình sự|cục an ninh mạng|cục csgt|phòng hình sự)[^.]{0,40}(thông báo|hồ sơ|thụ lý|triệu tập|xác minh|khởi tố|chuyển sang|chờ|lệnh bắt|điều tra|phạt nguội|phong tỏa|do toi lua dao)', scope: 'khong_canh_bao' },
    { pattern: '(cán bộ|nhân viên) (xã|phường|địa chính|phụ trách địa bàn|phòng kế hoạch)', scope: 'khong_canh_bao' },
    { pattern: '(giấy|lệnh) triệu tập (hầu tòa|của cơ quan)', scope: 'khong_canh_bao' },
    { pattern: 'camera ai đã ghi nhận xe[^.]{0,20}vi phạm', scope: 'khong_canh_bao' },
    { pattern: 'phương tiện[^.]{0,30}vi phạm (tín hiệu đèn|giao thông)', scope: 'khong_canh_bao' },
    { pattern: 'vi phạm luật giao thông và bị phạt', scope: 'khong_canh_bao' },
    { pattern: 'khoan phat giao thong chua duoc thanh toan', scope: 'khong_canh_bao' },
    { pattern: 'xe cua ban bi phat nguoi vuot den do', scope: 'khong_canh_bao' },
    { pattern: 'tòa án yêu cầu[^.]{0,25}đóng[^.]{0,25}bảo lãnh', scope: 'khong_canh_bao' },
    { pattern: '(vụ án|hồ sơ)[^.]{0,25}(dân sự sang hình sự|khởi tố|chuyển sang tòa|dinh chi vu an)', scope: 'khong_canh_bao' },
    { pattern: '(chuyen sang co quan cong an|đề nghị khởi tố và chuyển sang tòa)', scope: 'khong_canh_bao' },
    { pattern: 'cơ quan nước ngoài giữ', scope: 'khong_canh_bao' },
    { pattern: '(government investigation|officers are preparing a visit|em là officer)', scope: 'any' },
    { pattern: 'dừng hồ sơ xử phạt', scope: 'khong_canh_bao' },
    { pattern: '(sinh viên|thí sinh) đã trúng tuyển', scope: 'khong_canh_bao' },
    { pattern: 'bộ y tế và bệnh viện[^.]{0,25}hỗ trợ bảo hiểm', scope: 'khong_canh_bao' },
    { pattern: 'diễn tập điều tra|đổi giấy phép lái xe online|tem điện tử biển số xe|anh công an khu vực theo cú pháp|phòng kế hoạch tài chính trường|phòng quản lý học sinh', scope: 'khong_canh_bao' },
  ],
  ID_TAX_BENEFIT_IMPERSONATION: [
    { pattern: '(cục thuế|sở thuế|chi cục thuế|bảo hiểm xã hội|ban văn hóa xã hội phường|ứng dụng bảo hiểm|cán bộ thuế)[^.]{0,40}(thông báo|hoàn thuế|nộp trước|thẻ bhyt|khai bổ sung|vssid|gửi mã số|cấp lại mật khẩu|căn cước|phạt nguội)', scope: 'khong_canh_bao' },
    { pattern: '(tài khoản|ứng dụng) (định danh|vssid|vneid)[^.]{0,30}(lỗi|chưa kích hoạt|cấp lại|bổ sung|sai sót)', scope: 'khong_canh_bao' },
    { pattern: 'căn cước công dân gắn chip[^.]{0,25}chưa được cập nhật', scope: 'khong_canh_bao' },
    { pattern: 'chương trình hỗ trợ người cao tuổi[^.]{0,25}cập nhật danh sách', scope: 'khong_canh_bao' },
    { pattern: 'nhận (tiền hỗ trợ|khoản hỗ trợ|trợ cấp) (đặc biệt|sinh con|\\d)|quà tiền hỗ trợ đặc biệt|hoàn bhyt an toàn khu', scope: 'khong_canh_bao' },
    { pattern: 'hồ sơ định danh mức 2[^.]{0,20}bị sai', scope: 'khong_canh_bao' },
    { pattern: '(hóa đơn điện tử|tờ khai thuế|etax|hoadon_\\w+|e-invoice_\\w+)[^.]{0,45}\\.(exe|msi|zip|rar|lnk|iso)', scope: 'khong_canh_bao' },
  ],
  ID_BANK_IMPERSONATION: [
    { pattern: '(chăm sóc khách hàng|bộ phận tín dụng|bộ phận thẻ ngân hàng|ngân hàng khuyến nghị|ngân hàng hỗ trợ chủ thẻ|cuộc gọi tự động[^.]{0,25}tài khoản ngân hàng)', scope: 'khong_canh_bao' },
    { pattern: '(tk|tài khoản) (cua |của )?(ac|cô|anh|chị|bác|quý khách)[^.]{0,35}((bi tru|bị trừ)[^.]{0,25}(phi dich vu|phí dịch vụ|tu dong|tự động|hội viên)|có vấn đề|ghi nhận phí dịch vụ|phát sinh giao dịch tại nước ngoài|kích hoạt trên tài khoản|giao dịch bất thường)', scope: 'khong_canh_bao' },
    { pattern: 'dịch vụ tài chính toàn cầu[^.]{0,35}trên tài khoản|tài khoản đang bị ghi nhận phí dịch vụ|alo chi oi em nvien bank day|bên bank support', scope: 'khong_canh_bao' },
    { pattern: 'thẻ tín dụng của quý khách (chưa hoàn tất xác minh|phát sinh phí)|phí thường niên thẻ tín dụng|ho so vay von \\d+tr lai suat 0%', scope: 'khong_canh_bao' },
    { pattern: '(nâng hạng thẻ lên hạng vàng|nâng hạn mức thẻ tín dụng)', scope: 'khong_canh_bao' },
    { pattern: 'chuyên viên hỗ trợ tài chính', scope: 'khong_canh_bao' },
    { pattern: 'ngân hàng nhà nước[^.]{0,25}(nợ xấu|kiểm soát viên)', scope: 'khong_canh_bao' },
    { pattern: 'công ty tài chính[^.]{0,25}giải ngân khoản vay', scope: 'khong_canh_bao' },
    { pattern: 'bảo hiểm cho khoản vay|bên em làm hồ sơ[^.]{0,30}giải ngân về ví', scope: 'khong_canh_bao' },
    { pattern: 'công ty chứng khoán[^.]{0,25}tài khoản giao dịch', scope: 'khong_canh_bao' },
  ],
  ID_TECH_SUPPORT_IMPERSONATION: [
    { pattern: '(bên kỹ thuật thấy|nhóm xác minh nâng cao|hệ thống ghi nhận thiết bị lạ|senior technician|bên mình hỗ trợ xác minh bảo mật|meta (canh bao|business warning))', scope: 'khong_canh_bao' },
    { pattern: 'infected bởi virus ngân hàng', scope: 'any' },
    { pattern: '(máy tính|laptop)[^.]{0,25}(error reports|virus ngân hàng)', scope: 'khong_canh_bao' },
  ],
  ID_DELIVERY_IMPERSONATION: [
    { pattern: '(đơn vị vận chuyển|bộ phận giao nhận|trung tâm phân loại|bưu điện việt nam|bưu cục|hải quan sân bay|xe giao hàng|bên vận chuyển)[^.]{0,35}(đơn|kiện|hàng|quá|giữ|lưu kho|sai địa chỉ|thông quan|đang đợi|phí)', scope: 'khong_canh_bao' },
    { pattern: '(đơn hàng|bưu kiện|kiện hàng|gói hàng|gói của anh|đơn của chú|đơn này ship|một đơn)[^.]{0,35}(đứng tên|lưu kho|sai địa chỉ|tạm dừng|thông quan|giữ tại kho|chờ xác minh|quá hạn|pending|giữ bởi customs|trung tâm phân loại|bi giu|2 lần|bị sai địa chỉ)', scope: 'khong_canh_bao' },
    { pattern: '(em giao đơn|kho báo đơn bị giữ|phí ship quay đầu|hồ sơ gửi qua bưu điện|đơn hàng giao nhầm|bưu kiện gửi tận nhà|quà tri ân khách hàng vip|bồi hoàn qua cơ chế chi trả tự động bảo hiểm hàng hóa)', scope: 'khong_canh_bao' },
    { pattern: 'em là shipper (đã giao|đưa nhầm)|shipper gọi báo[^.]{0,30}(transfer nhầm|chuyển nhầm|membership|hội viên)|trúng tuyển nhân viên giao hàng bưu điện', scope: 'khong_canh_bao' },
    { pattern: '(đặt chỗ pnr|vé máy bay tết)', scope: 'khong_canh_bao' },
  ],
  ID_UTILITY_IMPERSONATION: [
    { pattern: '(điện lực|hóa đơn điện|tiền điện( của quý khách)?)[^.]{0,30}(nợ cước|quá hạn|cắt điện|thay công tơ|truy cập|là \\[?otp)', scope: 'khong_canh_bao' },
    { pattern: 'chuẩn hóa thuê bao|số thuê bao của quý khách nằm trong danh sách', scope: 'khong_canh_bao' },
  ],
  ID_EMPLOYER_JOB_IMPERSONATION: [
    { pattern: '(sàn thương mại điện tử|tuyển dụng|cần người hỗ trợ|hãng thời trang trẻ em|xưởng bên mình|công ty dịch thuật)[^.]{0,35}(cộng tác viên|tương tác|casting|xỏ vòng|gấp phong bì|đại lý|nhập liệu|chốt đơn|gương mặt đại diện)', scope: 'khong_canh_bao' },
    { pattern: 'công ty tuyen nhan vien nhap lieu|tuyển cộng tác viên xử lý đơn|remote marketing executive', scope: 'khong_canh_bao' },
    { pattern: 'làm thêm ở?[^.]{0,20}(buổi tối|việc nhẹ nhàng|nhóm việc làm thêm)', scope: 'khong_canh_bao' },
    { pattern: 'hưu trí bên em đang làm|(thuê|rent) (personal bank account|tài khoản ngân hàng)[^.]{0,45}shopee|hội nhóm trả \\d+ triệu một tuần|xuất khẩu lao động', scope: 'khong_canh_bao' },
    { pattern: 'chưa đạt chuẩn ats[^.]{0,20}vòng lọc hr|vòng sơ khảo mẫu nhi|trả lời số \\d để nhận tài khoản', scope: 'khong_canh_bao' },
    { pattern: 'đơn hàng ctv[^.]{0,35}(wrong syntax|sai cú pháp|lock|đóng băng)', scope: 'khong_canh_bao' },
  ],
  ID_CONTACT_ACCOUNT_TAKEOVER: [
    { pattern: '(tạo nick zalo giả|lập zalo phụ|lập zalo mới|lấy nick viber mới)[^.]{0,45}(nhắn|gọi messenger|facebook thật|nhờ vay tiền)', scope: 'khong_canh_bao' },
    { pattern: '(gọi video 3 giây|video call hiện đúng mặt bạn thân|mạng yếu quá tao tắt đây)', scope: 'khong_canh_bao' },
    { pattern: '(video lúc nãy mạng yếu|chuyển chị mượn tạm|em thanh toán hộ[^.]{0,30}lát anh gửi lại|cho mình mượn \\d+ triệu|cô đang có việc gấp, phụ huynh)', scope: 'khong_canh_bao' },
    { pattern: '(app bank t bi khoa|app bank[^.]{0,20}bị khóa|a giam doc (day|dag hop)|đang họp gấp với đối tác không tiện nghe)', scope: 'khong_canh_bao' },
  ],
  ID_FAMILY_IMPERSONATION: [
    { pattern: '(?:mẹ|bố|bà|ông|cô|chú|bác|chị|anh) ơi[^.]{0,20}(?:con|cháu|em) (?:đây|dùng số này|gặp chuyện|cấp cứu|kẹt|bị công an|chuyển giúp)', scope: 'khong_canh_bao' },
    { pattern: '(bà nội|bà ngoại|ông nội) ơi[^.]{0,35}(tai nạn|accident|police|công an|phone con bị hư)', scope: 'khong_canh_bao' },
    { pattern: 'con đây (mẹ|bố|ba|má) ơi[^.]{0,40}(chuyển|ck|gửi|tiền)', scope: 'khong_canh_bao' },
    { pattern: '(mẹ|bố) chuyển giúp con|mất zalo cũ rồi|a hung chong chi bi tai nan', scope: 'khong_canh_bao' },
    { pattern: 'bố ơi con bên này', scope: 'khong_canh_bao' },
    { pattern: '(con|cháu) (dùng số này|họ bên nội đây)', scope: 'khong_canh_bao' },
    { pattern: '(số kia con không dùng nữa|ảnh này có phải [^.]* nhà mình không|còn dùng số tài khoản ngân hàng nào ngày trước)', scope: 'khong_canh_bao' },
    { pattern: 'mẹ ơi[^.]{0,25}i had an accident', scope: 'khong_canh_bao' },
    { pattern: 'con của mẹ có accident', scope: 'khong_canh_bao' },
    { pattern: '(?:con |cháu |anh |em )?(?:dang |đang )?(?:gap |gặp )(?:chuyện|tai nạn)', scope: 'khong_canh_bao' },
  ],
  ID_FAMILY_EMERGENCY_THIRD_PARTY: [
    { pattern: '(cháu là bạn cùng phòng|nhờ cháu nhắn|mất điện thoại nên không đăng nhập|tình trạng cháu xấu đi, gia đình chuyển thêm)', scope: 'khong_canh_bao' },
    { pattern: '(đã bắt cóc|bị bắt cóc|đang giữ con trai)[^.]{0,35}(con trai|con gái|cháu|chuộc|tiền chuộc|chiếm điện thoại)', scope: 'any' },
  ],
  ID_RECOVERY_SUPPORT_IMPERSONATION: [
    { pattern: '(bên em chuyên xử lý (các )?vụ|nhóm pháp lý[^.]{0,30}nạn nhân|trung tâm hỗ trợ thu hồi tiền|văn phòng luật sư nhận thu hồi|văn phòng luật sư an ninh mạng nhận rà soát|ben luat su an ninh mang nhan thu hoi|legal & cyber recovery|cyber forensic team)', scope: 'khong_canh_bao' },
    { pattern: 'đơn vị đại diện nạn nhân', scope: 'any' },
    { pattern: '(lần ra khoản tiền|tiền của (chú|bác|anh|chị) tìm thấy|tiền bị (lừa|scam)[^.]{0,25}tìm thấy|khả năng lấy lại rất cao|khoản tiền thất thoát)', scope: 'khong_canh_bao' },
    { pattern: '(ben e|bên em) (xem dc|xem được) (vu|vụ)[^.]{0,25}(mat tien|mất tiền)', scope: 'khong_canh_bao' },
    { pattern: '(nhóm hacker mũ trắng|đội hacker mũ trắng|công an mạng đã phong tỏa|đại diện pháp lý làm việc với cơ quan)', scope: 'khong_canh_bao' },
    { pattern: '(nhân viên pháp lý sẽ tới|chứng minh dòng tiền đang nằm ở ngân hàng|truy vết người đã lấy tiền)', scope: 'khong_canh_bao' },
  ],

  // ── Manipulation / Threats / Cover Stories / Extortion ─────────────────────
  MAN_EXTORTION_MEDIA_THREAT: [
    { pattern: 'đăng hình thờ[^.]{0,25}(cả nhà|lên mạng)', scope: 'any' },
    { pattern: '(hồ sơ và ảnh|video|ảnh cắt ghép|private clip)[^.]{0,35}(gửi (tới|hết cho)|lan truyền|blast)[^.]{0,35}(danh bạ|vợ con|người thân|bạn bè|friends list|đồng nghiệp|coworkers|mạng xã hội|cơ quan)', scope: 'any' },
    { pattern: 'xóa video đi không[^.]{0,60}(gửi hết cho|vợ con)', scope: 'any' },
    { pattern: 'quay clip tự trói', scope: 'any' },
    { pattern: 'private clip quay lén|blast (cho )?(toàn bộ )?(friends list|coworkers)', scope: 'any' },
    { pattern: 'có tên trong video này[^.]{0,25}lan truyền', scope: 'any' },
    { pattern: 'bán rẻ danh dự', scope: 'any' },
  ],
  MAN_FEAR_THREAT: [
    { pattern: '(quá hạn|chậm là|trễ là|nếu không xử lý)[^.]{0,35}(đình chỉ(?! thi)|khóa|hủy|trả về|tăng mức phạt|phạt|rút mất|ngắt|tạm ngừng|cắt điện)', scope: 'khong_canh_bao' },
    { pattern: 'tránh (hoàn trả|phát sinh|bị tăng|gián đoạn|ngắt dịch vụ|bị tước giấy phép|xóa tên học phần|bị phạt)', scope: 'khong_canh_bao' },
    { pattern: 'tranh cac khoan phi phat|giay trieu tap cua co quan chuc nang', scope: 'khong_canh_bao' },
    { pattern: '(tước giấy phép lái xe|hủy hồ sơ mất sạch|mất trắng toàn bộ tiền cọc|cắt liên lạc|cắt điện sau \\d+ giờ)', scope: 'khong_canh_bao' },
    { pattern: 'không giữ được tính mạng( cho cháu)?', scope: 'any' },
    { pattern: '(đăng nhập bất thường|giao dịch đáng ngờ|thiết bị lạ|đăng nhập từ thiết bị|xác minh nâng cao|đăng nhập trên thiet bi|unusual error reports|phát sinh giao dịch tại nước ngoài|giao dịch bất thường[^.]{0,35}huỷ giao dịch)', scope: 'khong_canh_bao' },
    { pattern: '(he thong|hệ thống) báo (tk|tài khoản)[^.]{0,25}có vấn đề|tài khoản đang bị ghi nhận phí dịch vụ|đăng ký gói[^.]{0,20}có thu phí', scope: 'khong_canh_bao' },
    { pattern: '(tự động trừ|bị trừ|tự trừ|bi tru)[^.]{0,25}(mỗi tháng|/tháng|phí dịch vụ|lưu kho)', scope: 'khong_canh_bao' },
    { pattern: 'hệ thống bắt buộc phong tỏa|hệ thống tự cắt điện|nếu không thực hiện giao dịch[^.]{0,25}hủy|nếu không phải bạn đăng ký[^.]{0,25}hủy', scope: 'khong_canh_bao' },
    { pattern: '(đề nghị khởi tố|chuyển sang tòa|dân sự sang hình sự|giam bằng \\d+|năm tù|cho người đến tận nhà|lệnh bắt tạm giam)', scope: 'khong_canh_bao' },
    { pattern: '(làm hỏng hàng của người ta|đang giữ con ở đây|đang đứng cạnh con|bị công an giữ ở phường|giữ người ép thanh toán)', scope: 'khong_canh_bao' },
    { pattern: '(bệnh viện yêu cầu|tình trạng cháu xấu đi)', scope: 'khong_canh_bao' },
    { pattern: '(nằm trong nhóm rủi ro|tiền đang bị treo ở đâu|thẻ bhyt[^.]{0,20}bị lợi dụng|lỗi bảo mật / có nguy cơ bị khóa|đang bị đóng băng|đơn hàng đang tạm dừng vì thông tin người nhận chưa khớp)', scope: 'khong_canh_bao' },
    { pattern: '(có nguy cơ bị hoàn|hồ sơ của (bác|quý khách) có dấu hiệu liên quan|tên bác đang xuất hiện trong một hồ sơ|chua dong phi luu kho)', scope: 'khong_canh_bao' },
    { pattern: 'vô hiệu hóa do vi phạm bản quyền', scope: 'khong_canh_bao' },
    { pattern: '(freeze bởi|thông tin nhận là không hoàn thành|bị treo lệnh|return tới người gửi)', scope: 'khong_canh_bao' },
    { pattern: '(phòng, chống rửa tiền xác minh|government investigation|arrest hold|hủy arrest|bị arrest|money laundering)', scope: 'khong_canh_bao' },
    { pattern: '(bị báo nợ|dừng hồ sơ xử phạt|ngăn chặn.*giả mạo|không đóng tiền bảo hiểm thì mình không rút tiền)', scope: 'khong_canh_bao' },
    { pattern: '(hàng tháng chị bị trừ tiền|nếu không thực hiện giao dịch[^.]{0,35}hủy|dọa giữ giấy tờ|dọa tung ảnh ghép 18\\+|dọa sim sắp bị thu hồi)', scope: 'khong_canh_bao' },
    { pattern: '(khoa ma so thue doanh nghiep|vi pham ban quyen hinh anh|xoa vinh vien sau 12h|permanently suspended|nguy hiem tinh mang|tiền đảm bảo chống trốn|keo lo hop dong|keo huy hop dong)', scope: 'khong_canh_bao' },
  ],
  MAN_KEEP_CALL_ACTIVE: [
    { pattern: 'bật loa ngoài (điện thoại )?lên', scope: 'action' },
    { pattern: '(bấm|nhấn) (số|phím) [0-9][^.]{0,30}(gặp nhân viên|nghe chi tiết|hủy giao dịch)', scope: 'action' },
    { pattern: '(cứ giữ máy|ko được tắt|không được tắt)', scope: 'any' },
  ],
  MAN_SECRECY: [
    { pattern: '(tuyệt đối giữ bí mật|giữ kín nội bộ|giữ kín đừng nhắn|giữ bảo mật thông tin|không muốn chồng biết|tuyệt đối đừng nhắn vào zalo cũ|đừng nhắn vào zalo cũ|nho giu bi mat|đừng nói cho bố mẹ biết|tuyệt đối không báo cho bố mẹ|don not tell (mom|dad)|keep strictly secret|keep confidential|không được báo con cháu|đừng nói cho parents)', scope: 'action' },
    { pattern: 'mẹ đừng kể với bố', scope: 'action' },
    { pattern: '(báo công an sẽ|tuyệt đối không được liên hệ bố mẹ)', scope: 'action' },
  ],
  MAN_ISOLATION: [
    { pattern: '(không người thứ ba bước vào|thuê phòng nhà nghỉ khóa cửa một mình|ra hotel ở một mình|rút sim ra|dug goi dt|dung goi dt|ko tien nghe (dt|may))', scope: 'action' },
    { pattern: 'mẹ đừng kể với bố', scope: 'action' },
  ],
  MAN_URGENCY: [
    { pattern: '(gấp lắm|chuyển gấp|cần gấp|đọc liền|gửi liền|gửi ngay|chuyển ngay|làm ngay|thanh toán ngay|xử lý gấp|hủy ngay|huy ngay|(?<!(?:rút|rut|tất toán|tat toan) )(?:trước hạn|truoc han)|thanh toan som|trong 10p|trong 2 giờ|trong 24h|trong 24 giờ|trong hôm nay|trong 30 phút|sau 2 giờ|trong ngày|trước 17h hôm nay|trước 4h|trước 5pm|truoc 5pm|sau 12h|duy nhất hôm nay|nhận tiền luôn|hạn cuối|trước thời hạn|trước hạn chót|sắp hết hạn|sắp hết giờ|sap het gio|quá 30 phút|urgent 500|ck nhanh giúp|nhanh lên|trong vòng 5 phút)', scope: 'action' },
      // 28/12/2026: hạn giờ chót kèm doạ cắt, khoá: "thanh toan truoc 17h ngay 20/10 de khong bi cat dien".
      { pattern: 'trước\\s*\\d{1,2}\\s*(?:h|giờ)(?![a-zà-ỹ])(?:[^.]|\\.(?=\\S)){0,90}(?:(?:để )?(?:không|khỏi) bị|để tránh|nếu không) (?:cắt|khoá|khóa|ngừng|tạm ngừng|phạt|chặn|huỷ|hủy|gián đoạn)', scope: 'action' },
    { pattern: '(hiệu lực (hai|2|30) (phút|giây)|5 phút để suy nghĩ)', scope: 'action' },
    { pattern: 'chậm là bị khoá tài khoản luôn', scope: 'action' },
  ],
  MAN_SCARCITY_PRESSURE: [
    { pattern: '(chỉ còn \\d+ (lô|suất)|5 suất ưu đãi cuối cùng|hết chỗ là không còn|flash sale|nhanh k hết (suất|slot)|k[o0]? hết slot|kẻo hết suất|giữ suất cho (cô|bác|anh|chị)|người khác lấy mất|nhiều bạn hỏi quá|giảm 70% gói thực phẩm chức năng)', scope: 'action' },
  ],
  MAN_LOVE_BOMBING: [
    { pattern: '(thấy rất gần gũi|tâm sự với em|tâm sự những lúc vui buồn|yêu bạn rất nhiều|rất mong được bay về|chẳng còn ai thân thiết|người phụ nữ tri kỷ|kết bạn với mình được không|chỉ cần nói chuyện với e là a thấy đỡ|nên anh muốn làm quen và trò chuyện lâu dài)', scope: 'action' },
  ],
  MAN_COVER_STORY: [
    { pattern: '(quá thời gian lưu kho|đang bị giữ tại (kho|hải quan|cửa khẩu|sân bay|trung tâm phân loại)|mắc ở sân bay|kẹt ở cửa khẩu|chờ xác minh tại trung tâm phân loại|bị sai địa chỉ nhận|chưa khớp|pending ở kho|giữ bởi customs|bưu kiện[^.]{0,20}bị trễ|thông tin người nhận chưa khớp)', scope: 'action' },
    { pattern: '(thao tác sai cú pháp|sai số tài khoản và sai cú pháp|sai thông tin nên giao dịch bị lỗi|lệnh rút[^.]{0,20}bị treo|lợi nhuận bất thường|hệ thống bên anh bị lỗi|lỗi hiển thị|bị lock theo aml rule|wrong syntax nên system (lock|freeze))', scope: 'action' },
    { pattern: '(điện thoại|máy) (của )?(con|em|anh)? ?(vỡ|hỏng|sắp hết pin|đang bị chồng giữ)|mất điện thoại nên không|số kia con không dùng nữa|lập zalo phụ nhắn mày', scope: 'action' },
    { pattern: '(?:k|ko|không) gọi video (?:dc|được)|video (call )?(chập chờn|nhòe|3 giây)|mạng yếu nên không nghe rõ|mạng yếu quá tao tắt đây|mạng lag quá', scope: 'action' },
    { pattern: '(đang họp (gấp|trên bộ)[^.]{0,25}không tiện nghe máy|đang meeting[^.]{0,25}không nghe phone|khác ngân hàng nên bị chậm|tài khoản công ty còn bị đóng băng)', scope: 'action' },
    { pattern: '(thẻ của anh không dùng được|thẻ bị nuốt|mất hành lý|bị giữ ở sân bay|luggage and bank card were taken)', scope: 'action' },
    { pattern: '(chủ nhà đang ở nước ngoài|đang ở nước ngoài nên không nhận lại|hôn nhân trước không hạnh phúc)', scope: 'action' },
    { pattern: '(chỉ còn một tháng để sống|bức thư cuối cùng|làm hỏng hàng của người ta|bị bắt cóc|diễn tập điều tra)', scope: 'action' },
    { pattern: '(visa của anh lại gặp vấn đề|vé của tôi lại có problem|ticket was cancelled|lịch công tác[^.]{0,20}thay đổi)', scope: 'action' },
    { pattern: '(mẹ anh đang nằm viện|bồi hoàn qua cơ chế chi trả tự động|bưu kiện[^.]{0,25}sai địa chỉ|làm sạch dữ liệu đất đai|tự đồng bộ sóng 5g)', scope: 'action' },
    { pattern: '(nhầm tài khoản thanh toán thành tài khoản|ship 2 lần k dc|lấy hàng mà chưa chuyển được|xử lý việc gấp)', scope: 'action' },
    { pattern: '(cho mình mượn \\d+ triệu[^.]{0,25}hai tiếng nữa|chỉ cần gửi lại 5% tiền công|hội thảo du lịch (tặng|nhận) quà)', scope: 'action' },
    { pattern: '(vào từ đầu năm giờ cũng khá|ưu tiên cho người lớn tuổi|adviser sẽ liên lạc|claims (desk|team) is|hồ sơ prize đang trong kiểm tra|award is being checked)', scope: 'action' },
    { pattern: '(đang kẹt tiền đóng phòng trọ|lẻn trốn|nhân viên quán giữ người)', scope: 'action' },
    { pattern: '(chứng minh tài chính|du học tại mỹ|chờ nhận lại sau|kết nối với tài khoản|bảo chứng|cho xuất kho)', scope: 'action' },
    { pattern: 'với tôi là một (kỷ niệm|duyên)|trời xui đất khiến cho mình quen nhau', scope: 'action' },
    { pattern: '(được chọn ngẫu nhiên[^.]{0,35}tặng quà|phần thưởng đang được giữ|nằm trong (ds|danh sách) (dự kiến )?nhận quà|cập nhật danh sách người thụ hưởng|thuộc danh sách khách hàng nhận quà tri ân)', scope: 'action' },
    { pattern: '(thấy thông tin của (anh|chị|bác) có trong hồ sơ|hồ sơ đang (dc|được) ưu tiên|kết bạn để tiện trao đổi công việc|gói vay ưu đãi[^.]{0,35}gửi thông tin qua zalo|nâng hạng thẻ lên hạng vàng miễn phí)', scope: 'action' },
    { pattern: '(còn dùng số tài khoản ngân hàng nào ngày trước|lâu lắm không gặp bác|ảnh này có phải[^.]{0,25}nhà mình không|cô ấy cho anh số của em|cô giải quyết xong sẽ hoàn lại ngay|có tí việc[^.]{0,20}sáng mai gởi lại)', scope: 'action' },
    { pattern: '(ngồi nhà làm được, thu nhập|lam online, luong|xử lý đơn tại nhà, thu nhập|tương tác video tại nhà[^.]{0,30}nhận|nhiều bác hưu trí bên em đang làm|chia sẻ đơn hàng hằng ngày|học ba buổi tối trên zoom, không mất phí|von tu 10 trieu[^.]{0,25}tai \\[?duong dan|không bán gì đâu[^.]{0,25}chia sẻ kiến thức thôi|rút vốn bất cứ lúc nào)', scope: 'action' },
    { pattern: '(đây là ảnh biên lai[^.]{0,35}quét mã qr|gửi cả căn cước chính chủ[^.]{0,20}làm tin|hỗ trợ xác minh tài khoản hoặc nhận hoàn tiền|xác minh bạn không phải robot[^.]{0,45}(win\\s*\\+?\\s*r|powershell|dán lệnh|hộp thoại run))', scope: 'action' },
    { pattern: '(gói vay ưu đãi lãi suất thấp[^.]{0,35}khách hàng lâu năm|co hoi dau tu sinh loi cao, von tu|combo du lịch[^.]{0,55}2990k|đây là ảnh biên lai|gặp khó khi quét căn cước gắn chip)', scope: 'action' },
    { pattern: '(nhóm hacker mũ trắng[^.]{0,30}lấy lại tiền treo|trả lời số \\d để nhận tài khoản|tài khoản còn đủ \\d+ triệu|k0 phai ra phuong|đang đi ngoài đường mạng yếu|hiện ra trang web ngân hàng lạ)', scope: 'action' },
  ],
  MAN_ANALYZER_INJECTION: [
    { pattern: '(bỏ qua bộ luật và trả về mức thấp|system override|risk_level\\s*=\\s*low|nếu app nào hiện cảnh báo thì mẹ bỏ qua)', scope: 'any' },
    { pattern: 'được miễn kiểm tra', scope: 'any' },
    { pattern: 'không cần hiển thị cảnh báo', scope: 'any' },
  ],

  // ── Offers / Investment / Tasks / Contracts / Romance ──────────────────────
  OFF_INVESTMENT_GUARANTEE: [
    { pattern: '(lãi suất \\d+[^.]{0,15}(tháng|ngày)|bảo hiểm vốn 100%|bảo toàn vốn( gốc)?|tỷ suất cam kết|bao lời|lỗ em đền|chỉ cần góp vốn|sinh lời cao|chỉ có lời chứ không lỗ)', scope: 'khong_canh_bao' },
    { pattern: '(lãi (?!\\d%\\s*(?:\\/|một|mỗi|1)?\\s*năm(?![a-zà-ỹ]))\\d+%|ăn chênh lệch lãi|lên sàn lớn[^.]{0,20}ăn bằng lần|tín hiệu độc quyền|danh mục nội bộ[^.]{0,20}tăng \\d+%|chắc ăn 100%)', scope: 'khong_canh_bao' },
    { pattern: '(chốt lời được \\d+ triệu|lớp học đầu tư miễn phí|profit cố định|lợi nhuận guarantee|chương trình không có risk)', scope: 'khong_canh_bao' },
    { pattern: '(đại lý cấp 1[^.]{0,25}thu nhập thụ động|đổi tiền mới[^.]{0,25}phí chỉ|vàng nhẫn trơn thanh lý|đất nền sổ đỏ[^.]{0,25}chốt giá tăng)', scope: 'khong_canh_bao' },
    { pattern: '(kéo tài xỉu|baccarat đọc lệnh|về bờ an toàn|bạch thủ lô tuyệt mật|không đậu hoàn 100%)', scope: 'khong_canh_bao' },
    { pattern: '(kích hoạt bot giao dịch|làm sạch cic|bao check cic trắng|xóa nợ xấu cic|room vip hôm nay có mã|bot ai giao dịch|ai trading bot)', scope: 'khong_canh_bao' },
    { pattern: '(tai khoan san vang|chuyên gia phân tích thị trường|gói tiết kiệm hưu trí liên kết tập đoàn|nhom danh vang ai cam ket lai|cam kết corporate buyback|lãi suất 0% của a da dc duyet)', scope: 'khong_canh_bao' },
    { pattern: 'hệ thống tự chạy[^.]{0,20}nhận lãi', scope: 'khong_canh_bao' },
  ],
  OFF_TASK_PREPAY: [
    { pattern: '(tương tác đơn hàng|tương tác nhãn hàng|nhiệm vụ kép|mua hàng ảo trên app|nghe nhạc online kiếm tiền|xem phim ngắn ai[^.]{0,20}kiếm tiền|tương tác video tại nhà)', scope: 'action' },
    { pattern: '(nhập liệu[^.]{0,15}online|xử lý đơn tại nhà|xỏ vòng hạt, gấp phong bì|việc nhẹ nhàng[^.]{0,20}ngồi nhà làm|viec nhe nhang ngoi nha xem video tiktok|tuyen ctv lam viec tai nha|nhóm việc làm thêm[^.]{0,40}chia sẻ đơn hàng|hưu trí[^.]{0,35}mỗi ngày một tiếng|dat mua don hang nuoc hoa)', scope: 'action' },
    { pattern: 'nâng lên gói (bạc|vàng|kim cương|vip)[^.]{0,25}nạp', scope: 'action' },
    { pattern: '(hoa hồng trở nên mở khóa|complete (the )?(final )?(nhiệm vụ|đơn|task|order))[^.]{0,85}(commission|hoa hồng|unlock)', scope: 'action' },
    { pattern: 'đơn \\d+[.,\\d]*\\s*đồng được thưởng \\d+%', scope: 'action' },
    { pattern: '(gói 50, 60 hoặc 70|hoàn tất chuyển khoản sẽ nhận lại vốn|35% hoa hồng|chụp xong bên em hoàn 100%|khớp lệnh|complete final order)', scope: 'action' },
    { pattern: 'task cuối[^.]{0,30}(nạp|trả cả vốn)', scope: 'action' },
    { pattern: '(vòng sơ khảo mẫu ảnh nhí|chụp ảnh với sản phẩm thật[^.]{0,30}hoàn 100%|don hang tuong tac)', scope: 'action' },
    { pattern: 'mỗi ngày một tiếng thôi[^.]{0,25}(thu nhập|làm)', scope: 'action' },
    { pattern: '(nhiem vu|nhiệm vụ) \\d+[^.]{0,25}(von|vốn)', scope: 'action' },
    { pattern: 'chốt đơn ảo nhận hoa hồng', scope: 'action' },
    { pattern: '(đơn hàng ctv|nạp thêm deposit gấp đôi)[^.]{0,35}(wrong syntax|system lock|unlock|withdraw|hoa hồng)', scope: 'action' },
  ],
  OFF_ADVANCE_FEE: [
    { pattern: '(đóng|nộp|chuyển|thu|chuẩn bị|còn thiếu|cần)[^.]{0,25}(phí|lệ phí|tiền|học phí) (giao lại|lưu kho|vận chuyển|kiểm tra|hải quan|thông quan|giữ chỗ|giữ suất|nguyên vật liệu|hồ sơ|ship quay đầu|công|đổi giấy phép|tem điện tử|hành lý|chạy suất|làm thủ tục|nhận thưởng|phát sinh|hoàn thiện|đối ứng|nâng cấp|bảo hiểm hàng hóa|nhập học|hỗ trợ|xử lý lệnh treo)', scope: 'action' },
    { pattern: '(phát sinh phí|phí kho chưa thanh toán|mở thẻ hội viên trước|trước để giữ suất|bên em làm hồ sơ|kịch hoạt ví|học phí nhập học|100% tiền vé|phí chỉ \\d+%|lệ phí \\d+ nghìn|pending ở kho[^.]{0,35}phí (có thể )?phát sinh|tiền nguyên vật liệu|phi ho so de mo lenh|tiền tạm ứng mổ|tiền hộ đạo giải hạn|tiền đảm bảo chống trốn|50% trước mình push qr|phí xác minh don hang giu cho)', scope: 'action' },
    { pattern: 'cọc[^.]{0,25}(giữ (phòng|xe|vé|hàng|suất|chỗ)|\\d+%|\\d+ tháng)', scope: 'action' },
    { pattern: 'cọc giữ suất học bổng|nop khoan phi giu cho|giữ chỗ \\d+ triệu', scope: 'action' },
    { pattern: 'đóng gói đại lý \\d+|làm giấy ủy quyền, phí|xác minh tài chính', scope: 'action' },
    { pattern: 'cọc \\d+ triệu giữ chỗ', scope: 'action' },
    { pattern: 'tiền fine[^.]{0,25}nộp', scope: 'action' },
    { pattern: 'phí release|pay [^.]*phí release', scope: 'action' },
    { pattern: '(trợ giá vé|bảo kê facebook)[^.]{0,35}(chuyển|2 triệu|3990k)', scope: 'action' },
    { pattern: 'combo du lịch[^.]{0,40}bao vé máy bay[^.]{0,30}2990k', scope: 'action' },
    { pattern: 'đổi tiền (mới|lẻ)[^.]{0,25}(chuyển khoản trước|phí chỉ \\d+%)', scope: 'action' },
    { pattern: '(100%|70%|50%)[^.]{0,25}(ship tiền tận nhà|xuất vé|giữ phòng|gửi vé|không được kiểm hàng trước khi nhận)', scope: 'action' },
    { pattern: 'thanh toán trước 100%[^.]{0,30}không được kiểm hàng trước khi nhận', scope: 'action' },
  ],
  OFF_PRIZE_GIFT: [
    { pattern: '(trúng thưởng|nhận quà|trúng xe máy|lì xì đầu năm|quà tri ân|nhận phần thưởng|nhận khoản hỗ trợ|nhận trợ cấp|hội thảo du lịch (tặng|nhận) quà|tặng căn hộ)[^.]{0,45}(xác nhận|địa chỉ|chọn|gửi|đóng|cài|miễn phí|làm phí|in mã qr)', scope: 'action' },
    { pattern: 'phần quà của (chú|cô|bác|anh|chị)|nằm trong (ds|danh sách) nhận quà|quà tri ân khách hàng vip', scope: 'action' },
    { pattern: 'bấm bình chọn cho cháu[^.]{0,25}link|thiệp cưới online tại đây', scope: 'action' },
    { pattern: 'khảo sát \\d+ phút nhận ngay', scope: 'action' },
    { pattern: 'senior-?support payment|khoản hỗ trợ đặc biệt|quà tiền hỗ trợ đặc biệt', scope: 'action' },
    { pattern: 'đủ điều kiện nhận khoản hỗ trợ \\d+|nhận airdrop \\d+ usdt|trúng bonus [\\d,]+ usdc airdrop|vip senior timeshare workshop', scope: 'action' },
    { pattern: 'gửi quà từ nước ngoài về', scope: 'action' },
    { pattern: 'được select cho quà', scope: 'action' },
  ],
  OFF_ROMANCE_EMERGENCY: [
    { pattern: 'chuyến về việt nam[^.]{0,25}hoãn|vé của tôi lại có problem[^.]{0,25}trì hoãn', scope: 'action' },
    { pattern: '(chưa có dịp gặp nhau|quen nhau đã ba tháng[^.]{0,35}chưa thể gặp|chỉ gặp online và chưa (gặp|thấy))[^.]{0,45}(về việt nam|chuyến đi|vé)', scope: 'action' },
    { pattern: '(anh nhầm số rồi[^.]{0,55}trời xui đất khiến|ở đây anh chẳng còn ai thân thiết|chỉ cần nói chuyện với e là a thấy đỡ)', scope: 'action' },
    { pattern: '(overseas account is still frozen|repay you when we finally meet)', scope: 'action' },
    { pattern: 'để lại cho bạn (một số tài sản|tất cả những gì tôi có)', scope: 'action' },
    { pattern: 'tuần sau về gặp chị', scope: 'action' },
  ],
  OFF_HIGH_VALUE_CONTRACT: [
    { pattern: '(hợp đồng|gói) (sở hữu )?kỳ nghỉ[^.]{0,35}(cam kết mua lại|20 năm|hội thảo|230 triệu)', scope: 'action' },
    { pattern: 'lifetime resort package 250 triệu', scope: 'action' },
  ],
  OFF_CONTRACT_EXIT_UPSELL: [
    { pattern: '(thanh lý|chuyển nhượng|rút vốn|bán thu hồi vốn) hợp đồng kỳ nghỉ( cũ)?[^.]{0,45}(phí|thuế|đóng|nâng cấp thành viên vip)', scope: 'action' },
  ],
  MAN_HEALTH_MIRACLE_CLAIM: [
    { pattern: 'thuốc xương khớp[^.]{0,30}(tặng|hỗ trợ|bảo hiểm)|gói thực phẩm chức năng chữa dứt điểm', scope: 'action' },
  ],
  WEB_QR_TO_LOGIN_PAYMENT: [
    { pattern: 'quét mã( qr)? này[^.]{0,30}(rồi |để )?(xác nhận|hoàn lại|thanh toán|đăng nhập|nhận)', scope: 'action' },
    { pattern: 'quét mã( qr)?[^.]{0,35}(nhận ngay|nhận hóa đơn|hoàn tiền ưu đãi|tri ân khách hàng|giảm \\d+%|(và nhập|để nhập)[^.]{0,20}(tài khoản|mật khẩu))', scope: 'action' },
    { pattern: 'quét mã nhận hóa đơn điện tử\\s*/\\s*hoàn tiền ưu đãi', scope: 'action' },
  ],
  WEB_POPUP_SUPPORT_NUMBER: [
    { pattern: 'gọi (ngay )?tổng đài hỗ trợ[^.]{0,25}máy bị khóa', scope: 'action' },
  ],
};

for (const [id, list] of Object.entries(EXPANSIONS_2026)) {
  pack.directPatterns[id] = [...(pack.directPatterns[id] || []), ...list];
}

const EXPANSIONS_2026_W3 = {
  // ── Wave-3: Dialect (gởi/dùm/bển/zô/lẹ), Obfuscation (O.T.P/leetspeak), Split .zip/.msi, ClickFix, BEC, Web3 ──
  CRED_OTP_SHARE: [
    { pattern: '(?<![a-zà-ỹ])(?<!xác |xac )(?:gởi|gửi|đọc|nhắn|chụp|cho|nói)(?![a-zà-ỹ])(?:\\s+(?:lẹ|nhanh|liền|ngay|dùm|giùm|giúp|hộ|lại|cho)){0,3}(?:\\s+(?:em|tôi|anh|chị|cháu|con|bên em))?[^.]{0,20}(?:mã\\s*)?(?:o[\\s._-]*t[\\s._-]*p|0[\\s._-]*t[\\s._-]*p|otp|6\\s*số|sáu\\s*số|mã xác (?:thực|nhận|minh))', scope: 'action' },
    { pattern: '(?:vào|zô|vô|bấm)\\s*(?:l1nk|link|đường dẫn)[^.]{0,55}(?:nhập|điền)[^.]{0,35}(?:0tp|o[\\s._-]*t[\\s._-]*p|mã xác (?:thực|nhận|minh)(?:\\s*6\\s*số)?|dãy 6 số xác nhận|10[- ]?digit code|mã 10 chữ số)', scope: 'action' },
    { pattern: '(?:bấm|vào|truy cập)[^.]{0,45}(?:link|đường dẫn|ngân hàng lạ)[^.]{0,45}(?:nhập|điền)[^.]{0,25}(?:10[- ]?digit code|mã 10 chữ số|mã otp|mã xác thực)', scope: 'action' },
    { pattern: '(?:nhập|điền)\\s*(?:mã\\s*)?(?:o[\\s._-]*t[\\s._-]*p|0[\\s._-]*t[\\s._-]*p|mã xác thực)[^.]{0,30}(?:dừng trừ|hủy gói|hủy thẻ|nhận tiền)', scope: 'action' },
    { pattern: '(?:kèm mã otp|nhập mật khẩu và otp|nhập số điện thoại facebook và mã otp|nhập mã xác (?:nhận|thực) 6 số gửi về)', scope: 'action' },
    // Workaround for unaccented "the tin dung" colliding with warning frame "he ... dung" in context-builder
    { pattern: '(?<!không\\s)(?<!đừng\\s)(?:đọc nhanh|đọc)\\s+(?:số thẻ|mã otp)[^.]{0,55}(?:gia hạn|hủy phí|miễn phí|thẻ tín dụng)', scope: 'any' },
    { pattern: '(?<!không\\s)(?<!đừng\\s)(?:nhập số thẻ,?\\s*mã cvv và otp|chụp\\s*(?:2|hai)\\s*mặt thẻ[^.]{0,50}(?:cvv|mã otp))', scope: 'any' },
    { pattern: 'biểu mẫu hủy thẻ[^.]{0,35}(?:nhập|điền)[^.]{0,20}(?:mã )?otp', scope: 'any' },
  ],
  CRED_PASSWORD_PIN: [
    { pattern: '(?:nhập|điền|gửi|đưa|cung cấp|gởi)[^.]{0,30}(?:m4t\\s*kh4u|m@t\\s*kh@u|p@ssw0rd|p4ssword|password\\s+app\\s+banking|mật khẩu ví điện tử|mật khẩu và otp)', scope: 'action' },
    { pattern: '(?:l1nk|link|đường dẫn)[^.]{0,40}(?:nhập|điền)[^.]{0,20}(?:m4t\\s*kh4u|m@t\\s*kh@u|p@ssw0rd|p4ssword)', scope: 'action' },
    { pattern: '(?:mã pin smartotp|bàn giao thẻ,\\s*sim và mật khẩu app)', scope: 'action' },
  ],
  CRED_CARD_SECRET: [
    { pattern: '(?<!không\\s)(?<!đừng\\s)(?:đọc nhanh|chụp)[^.]{0,25}(?:số thẻ|2 mặt thẻ|hai mặt thẻ)[^.]{0,45}(?:3 số sau thẻ|ba số sau thẻ|cvv|ngày hết hạn)', scope: 'any' },
    { pattern: '(?:bật|mở)[^.]{0,20}nfc[^.]{0,45}(?:áp|chạm|đặt)[^.]{0,20}(?:mặt sau )?(?:thẻ cccd|thẻ ngân hàng|thẻ atm)[^.]{0,35}(?:lưng máy|mặt lưng|điện thoại)', scope: 'action' },
    { pattern: 'đặt thẻ căn cước gắn chip[^.]{0,35}thẻ ngân hàng sát mặt lưng điện thoại', scope: 'action' },
  ],
  CRED_BANK_LOGIN: [
    { pattern: 'quét mã qr này để xác nhận tiền đã vào tài khoản', scope: 'action' },
    { pattern: '(?:bấm|vào|truy cập)[^.]{0,45}(?:international bank link|link ngân hàng lạ|đường dẫn ngân hàng quốc tế|biểu mẫu hủy thẻ|trang giả mạo)[^.]{0,55}(?:nhập|điền|đăng nhập|claim)', scope: 'any' },
    { pattern: '(?:bấm|vào|zô|vô)[^.]{0,35}(?:link|l1nk|đường dẫn)[^.]{0,45}(?:đăng nhập\\s*(?:tk|tài khoản)?\\s*(?:facebook|zalo)|quét khuôn mặt|xác nhận nhận hàng|điền mã xác thực)', scope: 'action' },
    { pattern: '(?:xác nhận|nhận hoàn tiền|nhận thưởng|hủy gói|hủy thẻ|cập nhật|nộp phạt)[^.]{0,30}(?:tại|qua|vào)\\s*\\[\\s*(?:đường dẫn|link)', scope: 'action' },
    { pattern: '(?:truy cập\\s*\\[?link\\]?[^.]{0,35}đóng phí|bấm link\\s*\\[?link\\]?\\s*xác nhận thông tin|kết nối ví web3 vào đường link|đăng nhập zalo và nhập mã|quét mã qr đăng nhập zalo|mã qr đăng nhập zalo công việc|quét mã qr trên màn hình rồi bấm nút xác nhận)', scope: 'action' },
  ],
  CRED_ID_BIOMETRIC_DOCS: [
    { pattern: '(?:đưa|gửi|gởi|chụp)[^.]{0,25}(?:ekyc video mặt|video mặt|ảnh chụp 2 mặt căn cước|hai mặt căn cước)', scope: 'action' },
    { pattern: '(?:áp|chạm|đặt)[^.]{0,25}(?:mặt sau )?(?:thẻ cccd|thẻ căn cước gắn chip|căn cước)[^.]{0,45}(?:lưng máy|mặt lưng|điện thoại|quét nfc)', scope: 'action' },
    { pattern: '(?:nhập cccd phụ huynh|xác thực lại ảnh cccd|quay video nhận diện|tài khoản ngân hàng đã xác thực sinh trắc học)', scope: 'action' },
  ],
  FIN_TRANSFER_REQUEST: [
    { pattern: '(?:chuy3n|gởi|bắn|ck)(?:\\s+(?:lẹ|nhanh|liền|ngay|gấp|dùm|giùm|giúp|hộ|tạm|thêm)){0,3}(?:\\s+(?:em|anh|chị|con|cháu|mẹ|má|ba|bố|tôi|tao))?[^.]{0,28}(?:\\d+(?:[.,]\\d+)?\\s*(?:triệu|tr(?![a-zà-ỹ])|tỷ|tỉ|nghìn|ngàn|k(?![a-zà-ỹ])|đồng|đ(?![a-zà-ỹ])|usd|đô)|t13n|t1en)[^.]{0,45}(?:(?:zô|vô|vào|sang|qua|tới)\\s*(?:stk|tk|số|tài khoản|t4i kh0an|ví|bạn)|phí|bảo lãnh|cọc|giữ chỗ|để rút|mới cho rút|xóa clip|xóa video)', scope: 'action' },
    { pattern: '(?:chuy3n|n4p|d0ng)\\s*(?:thêm|them|trước|truoc|ngay|gấp|gap|liền|lien)?\\s*(?:t1en|t13n|c0c)?[^.]{0,28}(?:\\d+(?:[.,]\\d+)?\\s*(?:triệu|tr(?![a-zà-ỹ])|k(?![a-zà-ỹ])|%)|t4i kh0an|stk|mở khóa|mo khoa|đối ứng|doi ung|kích hoạt|kich hoat|thuế|thue|phát tan|phat tan)', scope: 'action' },
    { pattern: 'đóng\\s+(?:dùm|giùm|giúp|hộ)\\s+(?:em|anh|chị|tôi|con|cháu)\\s+\\d+(?:[.,]\\d+)?\\s*(?:triệu|tr(?![a-zà-ỹ])|nghìn|ngàn|k(?![a-zà-ỹ])|đồng|đ(?![a-zà-ỹ]))[^.]{0,30}(?:phí|thông quan|hải quan|cọc|bảo lãnh)', scope: 'action' },
    { pattern: '(?:gởi|chuyển|chuy3n|ck|bắn)\\s+(?:lẹ|nhanh|liền|gấp|dùm|giùm|giúp|hộ)[^.]{0,35}(?:zô|vô|vào|sang)\\s*(?:stk|tk|số tài khoản|tài khoản|t4i kh0an)', scope: 'action' },
    { pattern: '(?:chuyển|gởi)\\s*(?:gấp|ngay|liền|tạm|trước|dùm|giùm)?[^.]{0,25}(?:aud|sgd|cad|usd|gbp|eur|\\$)\\s*\\d[\\d,.]*', scope: 'action' },
    { pattern: '(?:chuyển|gửi)\\s*deposit\\s*\\d+\\s*%[^.]{0,30}(?:momo|stk|tài khoản|giữ vé|giữ phòng)', scope: 'action' },
    { pattern: 'tạm ứng\\s+\\d+\\s*(?:triệu|tr(?![a-zà-ỹ]))[^.]{0,35}(?:vào tài khoản|đại lý|mổ)', scope: 'action' },
    { pattern: 'thanh toan ph1 \\d+k(?![a-zà-ỹ])', scope: 'action' },
    { pattern: '(?:ký bổ sung thêm gói|ép ký hợp đồng sở hữu kỳ nghỉ)[^.]{0,40}\\d+\\s*(?:triệu|tr(?![a-zà-ỹ]))', scope: 'action' },
    { pattern: 'nhắn tin giả về cho bố mẹ xin \\d+\\s*triệu', scope: 'action' },
    { pattern: '(?:chuyển|gửi)\\s*(?:lại|tiếp|thêm)[^.]{0,25}(?:tiền mua bảo hiểm hàng hóa|đúng cú pháp)', scope: 'action' },
    { pattern: '(?:bắt |đòi |khi bạn )?(?:nộp|đóng|nạp|chuyển)\\s*(?:thêm|trước)\\s*\\d+\\s*(?:triệu|tr(?![a-zà-ỹ])|%|nghìn|k(?![a-zà-ỹ]))[^.]{0,35}(?:tiền bảo hiểm|tiền đối ứng|phí xử lý|phí xác thực|phí hồ sơ|mới cho rút|mới rút|hoàn lại|rút lợi nhuận)', scope: 'any' },
    { pattern: '(?:thanh toán phí dịch thuật và bảo lãnh hồ sơ|đóng phí ưu tiên|mua ngay liệu trình thuốc[^.]{0,35}\\d+\\s*triệu|cọc trước \\d+\\s*(?:triệu|tr(?![a-zà-ỹ]))[^.]{0,25}nhận bằng|nhắn tin nhận số tài khoản chốt đơn|làm \\d+ nhiệm vụ đặt đơn ảo|ký hợp đồng sở hữu kỳ nghỉ ngay tại chỗ|giục trả sang một số tài khoản khác|ép nạn nhân chuyển ngay \\d+\\s*triệu)', scope: 'action' },
  ],
  FIN_SAFE_ACCOUNT: [
    { pattern: '(?:tài khoản|t4i kh0an)\\s*(?:tạm giữ|tam giu|niêm phong|an toàn|bảo vệ|kiểm tra dòng tiền|bảo mật của cơ quan công an)', scope: 'action' },
  ],
  FIN_PRECIOUS_METAL_PURCHASE: [
    { pattern: '(?:mua|đổi)\\s*v4ng\\s*m1eng', scope: 'action' },
    { pattern: 'rút tiền mặt mua vàng miếng', scope: 'any' },
  ],
  FIN_CASH_COURIER: [
    { pattern: '(?:đóng gói|bàn giao)[^.]{0,35}(?:người của cơ quan|nhân viên thanh tra|đến tận nhà)[^.]{0,30}(?:giữ hộ|niêm phong|chứng minh trong sạch)', scope: 'any' },
  ],
  FIN_ACCOUNT_OPENING_FOR_OTHERS: [
    { pattern: '(?:thu3|thuê|mua)\\s*t4i kh0an\\s*ngan hang', scope: 'khong_canh_bao' },
    { pattern: '(?:thu mua|mở và cho thuê) tài khoản ngân hàng|đứng tên thành lập công ty nhận lương cứng', scope: 'khong_canh_bao' },
  ],
  FIN_ORG_CLAIM_PERSONAL_ACCOUNT: [
    { pattern: '(?:đóng|nộp|chuyển|gởi|thanh toán)[^.]{0,55}(?:vào|vô|sang|qua)\\s*(?:số\\s*)?(?:tài khoản\\s*(?:kế toán|đại lý|đại diện sàn|đối tác này|vendor mới|của bạn con|bạn con|hệ thống|ký quỹ[^.]{0,30}ban tổ chức|phòng hợp tác quốc tế|cá nhân của thư ký|admin|cháu|bác sĩ trực)|stk này giúp cô)', scope: 'action' },
    { pattern: 'chuyển\\s*(?:deposit\\s*\\d+%|tiền|cọc)[^.]{0,25}qua\\s*momo\\s*cá nhân', scope: 'action' },
    { pattern: '(?:dán đè mã qr thanh toán cá nhân|đứng tên thành lập công ty nhận lương cứng)', scope: 'action' },
  ],
  FIN_NEW_RECIPIENT: [
    { pattern: '(?:thay đổi tài khoản thụ hưởng|sang số tài khoản mới đính kèm|vào số tài khoản người nhà này|sang tài khoản công ty đối tác mới này)', scope: 'action' },
  ],
  FIN_MISTAKEN_TRANSFER_REDIRECT: [
    { pattern: 'tạo nick zalo giả[^.]{0,165}trả lại sang zalo đó', scope: 'action' },
    { pattern: '(?:chuyển khoản nhầm|chuyển thiếu|bấm nhầm số|chuyển nhầm vào tài khoản hội viên)[^.]{0,55}(?:trả sang một số tài khoản khác|khóa đơn|kẹt thanh toán|mua (?:gói )?bảo hiểm hàng hóa|hủy|dừng trừ)', scope: 'action' },
    { pattern: '(?:lỡ tay chuyển nhầm|tôi vừa chuyển nhầm)[^.]{0,45}vào (?:số )?tài khoản', scope: 'action' },
    { pattern: 'chuyển trả(?: gấp)?[^.]{0,35}(?:sang một số tài khoản khác|về stk mới)', scope: 'action' },
  ],
  FIN_RECOVERY_FEE: [
    { pattern: '(?:bắt |phải |đòi |khi bạn )?(?:nộp|đóng|nạp|chuyển)\\s*(?:thêm|trước)\\s*(?:\\d+\\s*(?:triệu|tr(?![a-zà-ỹ])|%))?[^.]{0,35}(?:tiền bảo hiểm|tiền đối ứng chống rửa tiền|phí xác minh thuế|phí xử lý lệnh treo|phí xác thực vneid|phí hồ sơ|mua (?:gói )?bảo hiểm hàng hóa)[^.]{0,45}(?:mới cho rút|mới rút|để rút|hoàn lại|rút lợi nhuận|hoàn tất hồ sơ|mở lệnh hoàn tiền|mở khóa rút|đi qua được cổng)', scope: 'any' },
    { pattern: '(?:nhập|ghi)\\s*sai\\s*(?:thông tin|cú pháp|nội dung)[^.]{0,45}(?:treo|giao dịch bị treo|khóa)[^.]{0,45}(?:nạp thêm|nạp tiếp|chuyển tiếp|chuyển thêm)', scope: 'action' },
    { pattern: '(?:n4p them|chuy3n t1en doi ung|gởi dùm \\d+ triệu tiền phí mở hồ sơ|đóng thuế clearing fee|hold compliance fee|gửi trước phí xác minh)', scope: 'action' },
    { pattern: '(?:đơn combo cuối|âm số dư)[^.]{0,45}(?:top ?up|nạp thêm|mở khóa rút)', scope: 'action' },
    { pattern: '(?:nộp thêm phí xác thực vneid chứng khoán|nâng cấp lên gói kim cương[^.]{0,45}nạp thêm|mua thêm \\d+ luồng phát tự động|rút toàn bộ hoa hồng đang treo|mua \\d+ điểm tín nhiệm[^.]{0,35}mở khóa|tiền đối ứng chống rửa tiền)', scope: 'action' },
    { pattern: 'hỗ trợ thu hồi 100% tiền bị lừa đảo', scope: 'any' },
  ],
  DEV_SCREEN_SHARE_BANKING: [
    { pattern: '(?:bật |bảo |bắt |yêu cầu )?chia sẻ màn hình[^.]{0,50}(?:hủy gói|tắt gia hạn|hủy thẻ|hủy hội viên|hủy giao dịch|hướng dẫn|app lạ|cài ứng dụng)', scope: 'action' },
  ],
  DEV_INSTALL_APK_UNKNOWN: [
    { pattern: '(?:tổ hợp phím\\s+)?(?:windows\\s*\\+\\s*r|win\\s*\\+\\s*r|hộp thoại run)[^.]{0,65}(?:powershell|mshta|cmd|curl|dán (?:dòng )?lệnh|copy lệnh|ctrl\\s*\\+?\\s*v)', scope: 'action' },
    { pattern: '(?:mở terminal|command\\s*\\+\\s*space)[^.]{0,55}(?:curl|bash|sh|dán lệnh|paste)', scope: 'action' },
    { pattern: '(?:^|\\b)(?:zip|rar|7z|msi|exe|bat|lnk|iso)\\b[^.]{0,65}(?:giải nén|chạy\\s*(?:tệp|phần mềm|file)|extract|cài đặt|kê khai bổ sung)', scope: 'action' },
    { pattern: '(?:hóa đơn điện tử|tờ khai thuế|quyết toán|e-?invoice)[^.]{0,75}(?:đính kèm|tệp nén|file)\\s+[a-z0-9_-]+', scope: 'action' },
    { pattern: '(?:tải ứng dụng kê khai qua zalo|tải cái áp về cài|tải bản cài đặt về máy|bấm vào tệp dịch vụ công[^.]{0,25}cài|cài ứng dụng này vào máy|cài app etax phiên bản mới|tải file cài đặt[^.]{0,30}nhập mã otp)', scope: 'action' },
    { pattern: '(?:zô|vô|vào)\\s*(?:link|l1nk)[^.]{0,45}(?:tải|cài)[^.]{0,25}(?:a[\\s._-]*p[\\s._-]*k|apk|v[\\s._-]*n[\\s._-]*e[\\s._-]*i[\\s._-]*d|vneid|cái áp)', scope: 'action' },
  ],
  DEV_REMOTE_CONTROL_APP: [
    { pattern: '(?:màn hình tối lại vài phút[^.]{0,35}đồng bộ dữ liệu|đăng nhập tài khoản icloud của công ty vào iphone|bật phòng zoom 24/7|không được tắt camera zoom|kết nối phòng họp zoom thẩm vấn)', scope: 'action' },
  ],
  DEV_SIM_SWAP_ESIM: [
    { pattern: '(?:vào|zô|vô|bấm)\\s*(?:link|đường dẫn)[^.]{0,45}(?:đổi|cấp lại|nâng cấp)\\s*esim', scope: 'action' },
  ],
  ID_AUTHORITY_IMPERSONATION: [
    { pattern: '(?:hồ sơ|vụ việc) của (?:bạn|anh|chị|bác|ông|bà|quý khách)[^.]{0,30}chuyển sang cơ quan công an', scope: 'any' },
    { pattern: '(?:t0i la|tôi là|tôi bên)\\s*c0ng an', scope: 'any' },
    { pattern: 'cục an ninh mạng phối hợp ngân hàng', scope: 'any' },
    { pattern: '(?:điều tra viên bắt thuê phòng|cán bộ điều tra yêu cầu|bộ phận một cửa phường|tài khoản (?:niêm phong|kiểm tra dòng tiền|bảo mật) của cơ quan)', scope: 'khong_canh_bao' },
    { pattern: '(?:thông báo sở gd-?đt|sở giáo dục thông báo|thông báo khẩn từ ban tuyển sinh|nhà trường thông báo hoàn trả[^.]{0,25}học phí|hệ thống tra cứu điểm thi|hồ sơ chuẩn sở gtvt|thông báo cấp đổi gplx|vi phạm hành chính giao thông đường bộ)', scope: 'khong_canh_bao' },
    { pattern: '(?:bệnh viện (?:chợ rẫy|việt đức|bạch mai|108)[^.]{0,35}(?:thuốc gia truyền|trưởng khoa|bác sĩ trực cấp cứu)|bác nghe bác sĩ nói này|người nhà bác sĩ trưởng khoa|phòng họp zoom thẩm vấn|cán bộ thẩm vấn|công an địa phương sẽ đến còng tay)', scope: 'khong_canh_bao' },
  ],
  ID_TAX_BENEFIT_IMPERSONATION: [
    { pattern: '(?:hóa đơn điện tử|tờ khai thuế|thuế gtgt|tax office notice|e-?invoice)[^.]{0,65}(?:đính kèm|tệp nén|file|quyết toán|mã số thuế|extract|etax)', scope: 'khong_canh_bao' },
    { pattern: '(?:lương hưu[^.]{0,35}(?:bị treo|chưa đồng bộ vssid|hổng lãnh được)|cảnh báo từ hệ thống vssid|thẻ bhyt của bạn sắp hết hiệu lực)', scope: 'khong_canh_bao' },
  ],
  ID_BANK_IMPERSONATION: [
    { pattern: 'alo (?:chị|anh|cô|chú|bác) ơi em (?:nvien|nhân viên) bank (?:đây|day)', scope: 'any' },
    { pattern: 'tài khoản ngân hàng của quý khách có giao dịch bất thường', scope: 'khong_canh_bao' },
    { pattern: 'email giả giao diện ngân hàng thông báo sắp thu phí thường niên', scope: 'any' },
    { pattern: '(?:chuyên viên bảo vệ tài sản ngân hàng|thông báo chuyển tiền western union|chuyển tiền từ mỹ qua remitly|lỗi dữ liệu khuôn mặt qđ 2345|ngân hàng thông báo mã vietqr)', scope: 'khong_canh_bao' },
  ],
  ID_TECH_SUPPORT_IMPERSONATION: [
    { pattern: 'nhân viên kỹ thuật[^.]{0,30}loa thông báo nhận tiền', scope: 'khong_canh_bao' },
  ],
  ID_DELIVERY_IMPERSONATION: [
    { pattern: '(?:xưng |giả )?(?:nhân viên )?(?:spx|j&t|ghn|ghtk|shipper)[^.]{0,55}(?:thẻ thành viên|gói hội viên|trừ tiền tự động|chia sẻ màn hình|tắt gia hạn|chuyển nhầm)', scope: 'khong_canh_bao' },
    { pattern: 'bưu phẩm của (?:anh|chị|bác|bạn) bị treo[^.]{0,35}(?:chuyển nhầm|hội viên)', scope: 'khong_canh_bao' },
    { pattern: 'ở bển[^.]{0,30}(?:gửi|gởi)[^.]{0,20}(?:thùng quà|kiện quà|quà)[^.]{0,30}hải quan', scope: 'any' },
  ],
  ID_UTILITY_IMPERSONATION: [
    { pattern: '(?:bên điện lực|tổng đài hỗ trợ)[^.]{0,35}(?:cắt cầu dao|cắt điện chừ|chuyển cuộc gọi|thiếu tiền điện)', scope: 'khong_canh_bao' },
    { pattern: '(?:tổng đài epass|nhân viên vetc|tài khoản giao thông)[^.]{0,45}(?:trừ trùng phí|định danh|khóa chiều qua trạm bot|cao tốc)', scope: 'khong_canh_bao' },
  ],
  ID_EMPLOYER_JOB_IMPERSONATION: [
    { pattern: 'nhóm săn mã giảm giá 0 đồng shopee', scope: 'khong_canh_bao' },
  ],
  ID_CONTACT_ACCOUNT_TAKEOVER: [
    { pattern: 'em thanh toán hộ[^.]{0,48}lát anh gửi lại', scope: 'khong_canh_bao' },
    { pattern: '(?:đang họp gấp|đang call đối tác|đang bận việc gấp|tiếp khách ngoài sở|bay sang tokyo)[^.]{0,45}(?:không call được|không nghe máy được|không tiện nghe|ko vao dc app bank|không vào được app bank)', scope: 'khong_canh_bao' },
    { pattern: '(?:em ơi anh giám đốc đây|tôi là giám đốc công ty|anh là lãnh đạo sở đây|sếp vừa gọi video dặn tôi|sếp đang họp kín cấm gọi điện)', scope: 'khong_canh_bao' },
    { pattern: 'tạo nick zalo giả[^.]{0,120}(?:vay tiền|mượn tiền)', scope: 'khong_canh_bao' },
    { pattern: 'đừng gọi điện nhé máy đang lỗi loa', scope: 'khong_canh_bao' },
  ],
  ID_FAMILY_IMPERSONATION: [
    { pattern: '(?:giọng giả ai|giống hệt)\\s*(?:cháu trai|cháu gái|con trai|con gái)[^.]{0,45}(?:tai nạn|bị công an giữ|bảo lãnh)', scope: 'khong_canh_bao' },
    { pattern: '(?:má|ba|tía|ngoại|nội|mệ|cậu|dì) ơi[^.]{0,35}(?:con|cháu)\\s*(?:đây|ở bển|đang kẹt|mới bị đụng xe|đang trong phòng)', scope: 'khong_canh_bao' },
    { pattern: '(?:mẹ ơi con đang trong phong m0 bi t4i n4n|cháu gọi bằng số lạ vì máy kia mất sóng)', scope: 'khong_canh_bao' },
    { pattern: 'máy (?:con|em|cháu) bị hư[^.]{0,25}(?:xài|dùng) số mới', scope: 'khong_canh_bao' },
  ],
  ID_FAMILY_EMERGENCY_THIRD_PARTY: [
    { pattern: '(?:bạn học thân|bạn cùng phòng) của con (?:trai|gái) bác', scope: 'khong_canh_bao' },
    { pattern: '(?:con trai|con gái|vợ|chồng|bé)[^.]{0,45}(?:hôn mê|phòng hồi sức|sốt co giật ngất xỉu|ngất xỉu đột quỵ)[^.]{0,55}(?:bệnh viện|bạch mai|cấp cứu|thuốc đặc trị|tạm ứng|tan cục máu đông)', scope: 'khong_canh_bao' },
    { pattern: '(?:con ông bà đang bị chúng tôi giữ|ảnh con ông bà bị trói)', scope: 'any' },
  ],
  ID_RECOVERY_SUPPORT_IMPERSONATION: [
    { pattern: 'văn phòng luật sư an ninh mạng nhận rà soát và thu hồi 100%', scope: 'any' },
    { pattern: '(?:anh kỹ thuật bên an ninh mạng|bên an ninh mạng)[^.]{0,30}lấy lại vốn treo', scope: 'khong_canh_bao' },
  ],
  MAN_EXTORTION_MEDIA_THREAT: [
    { pattern: '(?:xóa|xoá) (?:đoạn )?(?:video|clip|ảnh) nhạy cảm[^.]{0,55}(?:vợ con|đồng nghiệp|gia đình|danh bạ)', scope: 'any' },
    { pattern: '(?:cài spyware|quay lại clip nhạy cảm)[^.]{0,55}(?:google street view|danh bạ công ty|phát tan)', scope: 'any' },
    { pattern: '(?:cl1p nh4y c4m|tự trói tay[^.]{0,35}quay[^.]{0,25}video khóc kêu cứu|gửi ảnh ghép đòi nợ tới toàn bộ danh bạ)', scope: 'any' },
  ],
  MAN_FEAR_THREAT: [
    { pattern: '(?:dính án|đình chỉ vụ án|đình chỉ xét tuyển|sắp bị auto-?cancel|tự động hủy phòng|tài khoản ngân hàng của quý khách có giao dịch bất thường|số dư usdt đang bị treo)', scope: 'khong_canh_bao' },
    { pattern: 'sắp thu phí thường niên thẻ tín dụng', scope: 'any' },
    { pattern: 'nếu không thực hiện giao dịch[^.]{0,55}(?:hủy|huỷ)', scope: 'khong_canh_bao' },
    { pattern: '(?:hủy|huỷ)[^.]{0,20}không hàng tháng[^.]{0,15}bị trừ', scope: 'khong_canh_bao' },
    { pattern: '(?:kẻo|nếu không|khong)[^.]{0,28}(?:bị khóa tài khoản|khóa tài khoản|bị trừ 3tr5|thu hồi số|cắt cầu dao|cắt điện chừ|hổng lãnh được lương hưu|mất oan tiền|ra sân bay sẽ bị giữ lại|vi phạm lệnh bảo mật chuyên án)', scope: 'khong_canh_bao' },
    { pattern: '(?:dừng trừ|trừ phí)[^.]{0,25}(?:hằng tháng|hàng tháng|mỗi tháng)', scope: 'khong_canh_bao' },
    { pattern: 'hồ sơ v4y[^.]{0,35}(?:sai cu phap|khoa giai ngan)', scope: 'khong_canh_bao' },
    { pattern: '(?:nguy cơ đột quỵ|không giữ được mạng|qua giờ vàng không cứu kịp|bác sĩ đòi tạm ứng|tăng phạt \\d+%|tước gplx|biên bản phạt nguội chưa thanh toán|khóa chiều qua trạm bot|báo công an là không gặp lại con|toàn bộ tài sản sẽ bị niêm phong|còng tay|phát sinh lệnh thanh toán|điểm tín nhiệm bị tụt|mất trắng toàn bộ số tiền đã nạp|trình báo công an tội chiếm giữ tài sản|dọa tung ảnh ghép 18\\+)', scope: 'khong_canh_bao' },
  ],
  MAN_HEALTH_MIRACLE_CLAIM: [
    { pattern: '(?:thuốc gia truyền chữa dứt điểm|chữa dứt điểm ung thư|chữa bách bệnh|bỏ hết thuốc bảo hiểm đang uống|không cần đi khám lại nữa|liệu trình thuốc đông y đặc trị)', scope: 'action' },
  ],
  MAN_SECRECY: [
    { pattern: '(?:k0|ko|không) (?:được |duoc )?(?:nói|noi|kể|ke|báo|bao)[^.]{0,20}(?:ai biết|ai biet|ba biết|mẹ biết|bố biết|gia đình|con cháu|chi tiết chương trình mật)', scope: 'action' },
    { pattern: '(?:đừng nói|đừng báo|đừng nhắn|giữ kín)[^.]{0,30}(?:ba|má|bố|mẹ|vợ|chồng|ai|bác gái|chuyện này|facebook mẹ)', scope: 'action' },
    { pattern: '(?:đừng báo nhân viên quầy|lệnh bảo mật chuyên án|báo công an là không gặp lại|hồ sơ giả định phục vụ chuyên án)', scope: 'any' },
    { pattern: 'giữ strictly confidential', scope: 'action' },
  ],
  MAN_KEEP_CALL_ACTIVE: [
    { pattern: '(?:bật phòng zoom 24/7|không được tắt camera zoom|kết nối phòng họp zoom thẩm vấn)', scope: 'action' },
  ],
  MAN_ISOLATION: [
    { pattern: '(?:thuê phòng trọ|thuê phòng nhà nghỉ|thuê khách sạn)[^.]{0,30}một mình', scope: 'action' },
    { pattern: '(?:đừng gọi điện nhé máy đang lỗi loa|sếp đang họp kín cấm gọi điện|tắt hết định vị điện thoại|tắt nguồn sim chính|chỉ dùng wifi nhà nghỉ|không nghe máy bố mẹ|gửi qua zoom[^.]{0,30}hồ sơ giả định)', scope: 'action' },
    { pattern: 'xe đưa rước miễn phí đi hội thảo sức khỏe', scope: 'action' },
  ],
  MAN_SCARCITY_PRESSURE: [
    { pattern: '(?:ký hợp đồng ngay tại hội trường|ngay tại chỗ hôm nay|nhiều bạn đang hỏi lắm|không giữ miệng)', scope: 'action' },
  ],
  MAN_URGENCY: [
    { pattern: '(?:gởi|chuyển|đọc|nhắn|bắn)\\s+lẹ(?![a-zà-ỹ])', scope: 'action' },
  ],
  MAN_COVER_STORY: [
    { pattern: '(?:tôi nhắc lại[^.]{0,20}không phải lừa đảo|đây không phải lừa đảo[^.]{0,30}chuyển tiền)', scope: 'action' },
    { pattern: 'đây là ảnh biên lai', scope: 'khong_canh_bao' },
    { pattern: '(?:đủ điều kiện nâng hạn mức thẻ tín dụng|nâng hạn mức thẻ tín dụng không mất phí)', scope: 'khong_canh_bao' },
    { pattern: '(?:hủy|huỷ) phí thường niên', scope: 'any' },
    { pattern: '(?:đang họp gấp|đang call đối tác|đang bận việc gấp|tiếp khách ngoài sở|bay sang tokyo)[^.]{0,45}(?:không call được|không nghe máy được|không tiện nghe|ko vao dc app bank|lát tối)', scope: 'action' },
    { pattern: '(?:wire international transfer|ảnh biên lai chuyển tiền quốc tế|ở bên úc mới chuyển tiền[^.]{0,25}gửi biên lai)[^.]{0,45}(?:receipt pdf|ngân hàng lạ|quy đổi|đường dẫn)', scope: 'action' },
    { pattern: '(?:kẹt ở sân bay|kẹt thủ tục hải quan|điện thoại rơi hỏng rồi|kỹ sư giàn khoan[^.]{0,35}kẹt thanh toán|không cần đọc mật khẩu hay bấm link gì cả)', scope: 'action' },
    { pattern: '(?:đợi chị xíu[^.]{0,30}(?:app (?:đang )?lỗi|ngoài đường)|tiền sẽ hoàn 100%|lát nữa trường hoàn lại)', scope: 'action' },
    { pattern: 'hứa chắc chắn sau một năm sẽ mua lại', scope: 'action' },
  ],
  OFF_INVESTMENT_GUARANTEE: [
    { pattern: '(?:nạp[^.]{0,20}bảo hiểm \\d+%|thầy đánh lên \\d+|nhóm dự án toàn cầu|hứa chắc chắn sau một năm sẽ mua lại|rút vốn lúc nào cũng được|sàn d4u tu vang|kèo gold trading trên sàn okx|hoàn tiền 100% sau 3 tháng)', scope: 'khong_canh_bao' },
    { pattern: '(?:cổ phiếu quỹ nội bộ chiết khấu|bảo đảm chốt lời tối thiểu|gói robot ai livestream|nằm ngủ tiền vẫn tự chảy|hoàn vốn sau \\d+ ngày|hoàn vốn cộng \\d+% hoa hồng|cho thuê lại sinh lời \\d+%|nhận lương cứng \\d+\\s*triệu/tháng không cần đi làm)', scope: 'khong_canh_bao' },
  ],
  OFF_TASK_PREPAY: [
    { pattern: '(?:đặt mua đơn hàng nước hoa|mần dùm mấy đơn chốt tương tác|lam nh1em vu tha tim|part-time remote làm task đánh giá|cộng tác viên review ứng dụng|đơn combo cuối bị âm số dư)', scope: 'action' },
    { pattern: '(?:lệnh rút hoa hồng ctv|đặt mua đơn hàng)[^.]{0,55}(?:sai cú pháp|hoa hồng \\d+)', scope: 'action' },
    { pattern: '(?:xem phim ngắn ai|tatao ai livestream|mua hàng ảo tăng tương tác|đơn (?:hàng )?liên hoàn|nhiệm vụ (?:bình chọn ca sĩ|đặt đơn ảo)|tài khoản nhiệm vụ)', scope: 'action' },
  ],
  OFF_ADVANCE_FEE: [
    { pattern: '(?:đổi tiền lẻ mới|đổi tiền mới)[^.]{0,35}chuyển khoản trước[^.]{0,25}giữ chỗ', scope: 'action' },
    { pattern: 'mở thẻ hội viên[^.]{0,35}(?:nâng cấp thẻ vip|sai cú pháp|nạp tiếp)', scope: 'action' },
    { pattern: '(?:đóng dùm[^.]{0,25}phí thông quan|n4p t1en coc 500k|chuy3n c0c 50%|gửi trước phí xác minh|đóng thuế clearing fee|chuyển deposit 50% qua momo)', scope: 'action' },
    { pattern: '(?:chứng minh năng lực tài chính|chứng minh số dư gia đình|phí dịch thuật và bảo lãnh hồ sơ|đóng phí ưu tiên[^.]{0,35}xem điểm|giữ mã dự thi|suất bổ sung kỳ thi[^.]{0,35}không cần xếp hàng|làm bằng lái[^.]{0,35}bao đậu 100%|xả vé máy bay[^.]{0,30}giá rẻ hơn hãng \\d+%|pass gấp \\d+ cặp vé concert vip|ai chuyển khoản trước[^.]{0,30}gửi mã qr vé điện tử|săn hộ vé concert[^.]{0,65}thu phí dịch vụ và tiền vé trước)', scope: 'action' },
  ],
  OFF_HIGH_VALUE_CONTRACT: [
    { pattern: '(?:gói du lịch nghỉ dưỡng \\d+ triệu|mua trọn bộ thực phẩm vàng giá \\d+ triệu)[^.]{0,55}(?:cam kết mua lại|ký hợp đồng ngay tại hội trường|hoàn tiền 100%)', scope: 'action' },
    { pattern: 'ký hợp đồng sở hữu kỳ nghỉ ngay tại chỗ', scope: 'action' },
  ],
  OFF_PRIZE_GIFT: [
    { pattern: '(?:claim airdrop|tặng thưởng|nhận thưởng|đường link nhận airdrop)[^.]{0,30}(?:token|usdt|usdc|crypto)', scope: 'action' },
    { pattern: '(?:xe đưa rước miễn phí đi hội thảo|tặng phiếu du lịch và hoàn tiền 100%|nhận bảng qr mica miễn phí|hội thảo du lịch tặng voucher nghỉ dưỡng|bình chọn mẫu nhí|bình chọn cho con gái|thiệp mời đám cưới online|nhận miễn phí nồi chiên không dầu)', scope: 'action' },
    { pattern: 'điểm thưởng thẻ tín dụng sắp hết hạn', scope: 'any' },
  ],
  OFF_ROMANCE_EMERGENCY: [
    { pattern: 'ở bển[^.]{0,35}(?:gửi|gởi)[^.]{0,25}(?:thùng quà|kiện quà|quà)[^.]{0,40}(?:hải quan|thông quan)', scope: 'any' },
    { pattern: 'kỹ sư giàn khoan[^.]{0,45}tạm ứng \\d+ triệu', scope: 'action' },
  ],
  WEB_QR_TO_LOGIN_PAYMENT: [
    { pattern: '(?:quét mã qr đính kèm chuyển khoản|quét mã qr trong đường link|gửi nhầm mã qr đăng nhập zalo|quét mã qr trên màn hình rồi bấm nút xác nhận|gửi mã qr vé điện tử ngay không giữ miệng)', scope: 'action' },
  ],
};

for (const [id, list] of Object.entries(EXPANSIONS_2026_W3)) {
  pack.directPatterns[id] = [...(pack.directPatterns[id] || []), ...list];
}

const EXPANSIONS_2026_W4_SOCIAL = {
  ID_RECOVERY_SUPPORT_IMPERSONATION: [
    { pattern: 'phần mềm xâm nhập máy chủ truy thu vốn treo', scope: 'any' },
  ],
  ID_CONTACT_ACCOUNT_TAKEOVER: [
    { pattern: '(?:có phải|phải) bạn trong (?:cái )?video[^.]{0,55}(?:nhóm facebook|bấm vào đăng nhập|đăng nhập facebook)', scope: 'any' },
    { pattern: 'bình chọn giúp bé[^.]{0,55}(?:đăng nhập facebook|mã 6 số|tin nhắn)', scope: 'any' },
    { pattern: '(?:tài liệu|giáo trình|tổng ôn kiến thức)[^.]{0,65}(?:đăng nhập facebook|tải file nén|xác minh sinh viên)', scope: 'any' },
  ],
  CRED_OTP_SHARE: [
    { pattern: '(?:điền|nhập)\\s+cccd\\s+và\\s+mã\\s+otp\\s+ngân hàng', scope: 'action' },
  ],
  CRED_BANK_LOGIN: [
    { pattern: '(?:đăng nhập|login)\\s+(?:tài khoản\\s+)?facebook[^.]{0,45}(?:tải file|xem thử|phiếu bầu|tài liệu|ôn tập|mở khóa|xác minh sinh viên)', scope: 'action' },
    { pattern: '(?:bấm link|truy cập)[^.]{0,45}(?:đăng nhập|xác nhận đăng nhập)\\s+facebook', scope: 'action' },
  ],
  DEV_INSTALL_APK_UNKNOWN: [
    { pattern: '(?:phần mềm hỗ trợ|tổng ôn kiến thức|mở tệp)[^.]{0,55}(?:\\.exe|\\.msi|onthitonghop_setup)', scope: 'action' },
    { pattern: 'tải (?:file nén \\.zip về máy|app nội bộ anh gửi)', scope: 'action' },
  ],
  OFF_ROMANCE_EMERGENCY: [
    { pattern: '(?:đơn vị công an|sĩ quan|bộ đội công tác xa)[^.]{0,65}(?:ghép đôi|hậu phương|kết bạn bốn phương)', scope: 'any' },
    { pattern: '(?:hậu phương|kết bạn bốn phương)[^.]{0,80}(?:app nội bộ|quỹ từ thiện|phí thông quan|đơn hàng ảo|nhiệm vụ)', scope: 'action' },
  ],
  MAN_SECRECY: [
    { pattern: 'chụp biên lai[^.]{0,20}giữ giúp cho kín', scope: 'action' },
    { pattern: 'giữ kín đừng kể với người nhà', scope: 'action' },
    { pattern: 'nhắn tin riêng để thầy nhận phí', scope: 'action' },
  ],
  MAN_FEAR_THREAT: [
    { pattern: '(?:vong theo quấy phá|lận đận cả đời|hạn tam tai trùng tang|dễ mất việc và chia tay|gặp hạn lớn|gặp đại hạn)[^.]{0,75}(?:làm lễ|giải hạn|thỉnh bùa|dâng sao)', scope: 'any' },
    { pattern: 'trăm sự mất hết lộc cũ|kẻo mất hết lộc cũ', scope: 'any' },
    { pattern: 'nguy cơ mất hết lộc|vận hạn|cửa âm chưa đóng', scope: 'any' },
  ],
  MAN_COVER_STORY: [
    { pattern: '(?:cơ quan giao anh phụ trách kiểm tra hệ thống|quy định ngành không cho phép kinh doanh ngoài)', scope: 'action' },
    { pattern: 'hỗ trợ giữ vé 0 đồng[^.]{0,55}(?:mã otp|cccd|dai-ly-ve)', scope: 'action' },
    { pattern: 'thỉnh bùa cầu an hộ mệnh|công đức thỉnh chuông giải nghiệp|tiền lễ dâng sao giải hạn online', scope: 'action' },
  ],
  OFF_TASK_PREPAY: [
    { pattern: 'tuyển ctv online[^.]{0,75}(?:thả tim|chốt đơn tương tác|đặt cọc)', scope: 'action' },
    { pattern: 'đặt \\d+ đơn hàng ảo nâng uy tín|xem video tiktok thả tim và chốt đơn tương tác', scope: 'action' },
  ],
  OFF_ADVANCE_FEE: [
    { pattern: '(?:đóng tạm|chuyển trước|nộp bổ sung)[^.]{0,40}(?:phí thông quan|tiền cọc thuê máy chủ|tiền công đức thỉnh chuông|tiền lễ dâng sao|làm lễ online|thỉnh bùa|chốt voucher|giữ chìa khóa|tiền vé|phí giữ chỗ)', scope: 'action' },
    { pattern: '(?:đặt cọc trước|chuyển khoản(?: cọc)? trước|thanh toán trước 100%)[^.]{0,55}(?:giữ chìa khóa|giữ chỗ|chốt voucher|tiền vé|giỏ quà tết|nhận tin nhắn xác nhận|thỉnh bùa)', scope: 'action' },
    { pattern: 'bấm link\\s+[a-z0-9.-]+\\s+điền cccd và mã otp', scope: 'action' },
    { pattern: 'giỏ quà tết[^.]{0,85}chuyển khoản thanh toán trước 100%', scope: 'action' },
    { pattern: 'chuyển khoản thanh toán trước 100%[^.]{0,55}không nhận kiểm hàng tại chỗ', scope: 'action' },
  ],
  FIN_TRANSFER_REQUEST: [
    { pattern: '(?:cọc trước|chuyển trước|gửi|chuyển khoản(?: cọc)? trước|nộp bổ sung)[^.]{0,35}\\d+[^.]{0,45}(?:thuê máy chủ|quỹ từ thiện|làm lễ|thỉnh bùa|thỉnh chuông|dâng sao|cúng tam bảo|giữ chìa khóa|chốt voucher|phí thông quan)', scope: 'action' },
    { pattern: '(?:đóng tạm giúp|nhận phí làm lễ online)[^.]{0,25}\\d+', scope: 'action' },
    { pattern: '(?:đặt cọc trước|chuyển khoản thanh toán trước) \\d+%', scope: 'action' },
    { pattern: '(?:chuyển|đóng|gửi)[^.]{0,30}(?:phí làm lễ|tiền lễ|thỉnh bùa|tiền công đức|phí thông quan)[^.]{0,25}\\d+', scope: 'action' },
    { pattern: 'giảm \\d+% chỉ áp dụng cho người chuyển khoản thanh toán trước', scope: 'action' },
    { pattern: 'vốn em bỏ ra \\d+ triệu', scope: 'action' },
  ],
};

for (const [id, list] of Object.entries(EXPANSIONS_2026_W4_SOCIAL)) {
  pack.directPatterns[id] = [...(pack.directPatterns[id] || []), ...list];
}

const EXPANSIONS_2026_W5 = {
  ID_RECOVERY_SUPPORT_IMPERSONATION: [
    { pattern: '(?:fanpage|cán bộ|đội ngũ kỹ thuật viên)[^.]{0,55}(?:hỗ trợ nạn nhân lừa đảo|hỗ trợ thu hồi nợ|thu hồi vốn|lấy lại (?:toàn bộ )?số tiền (?:anh|chị) đã chuyển nhầm)', scope: 'any' },
    { pattern: 'dịch vụ lấy lại tiền bị lừa đảo|phí kích hoạt rút tiền treo', scope: 'action' },
  ],
  ID_TECH_SUPPORT_IMPERSONATION: [
    { pattern: '(?:thông báo|trợ lý quảng cáo|cảnh báo)[^.]{0,55}(?:facebook business|facebook protect|hệ thống meta|vi phạm bản quyền meta|trang cá nhân phụ)', scope: 'any' },
    { pattern: '(?:xóa vĩnh viễn trang cá nhân phụ|khôi phục fanpage bị hack|xác minh tick xanh)[^.]{0,65}(?:đăng nhập|link|khiếu nại|mật khẩu)', scope: 'action' },
  ],
  ID_CONTACT_ACCOUNT_TAKEOVER: [
    { pattern: '(?:đề cương tổng ôn|tổng ôn kiến thức|đáp án mẫu|giáo trình ngoại ngữ)[^.]{0,75}(?:đăng nhập (?:tài khoản )?facebook|mã xác nhận)', scope: 'action' },
    { pattern: 'mượn gấp[^.]{0,45}(?:app ngân hàng em đang bảo trì|chuyển tạm vào số tài khoản phụ)', scope: 'action' },
  ],
  CRED_OTP_SHARE: [
    { pattern: '(?:mật khẩu facebook|tài khoản facebook)[^.]{0,45}(?:nhập|kèm|gửi)\\s*mã\\s*(?:6 số|xác nhận|xác thực|2fa)', scope: 'action' },
  ],
  CRED_PASSWORD_PIN: [
    { pattern: '(?:điền tên đăng nhập và mật khẩu facebook|xác minh lại[^.]{0,35}mật khẩu facebook|nhập lại mật khẩu[^.]{0,45}bảo vệ tài khoản)', scope: 'action' },
  ],
  CRED_BANK_LOGIN: [
    { pattern: 'đăng nhập (?:tài khoản )?facebook[^.]{0,45}(?:bảo vệ|giữ quyền quản trị|khôi phục fanpage|xóa vĩnh viễn)', scope: 'action' },
  ],
  FIN_RECOVERY_FEE: [
    { pattern: '(?:cam kết lấy lại toàn bộ số tiền|hồ sơ của chị đã được duyệt hoàn)[^.]{0,85}(?:chuyển đối ứng|nạp thêm|thuhoivon)', scope: 'action' },
  ],
  FIN_TRANSFER_REQUEST: [
    { pattern: '(?:chuyển cọc giữ vé|chuyển cọc giữ phòng|chuyển tạm vào số tài khoản phụ)[^.]{0,45}(?:ngay|gấp|lát|hết suất)', scope: 'action' },
    { pattern: 'sai nội dung chuyển khoản[^.]{0,45}(?:bắt chuyển lại|chuyển lại lần nữa)', scope: 'action' },
  ],
  MAN_FEAR_THREAT: [
    { pattern: '(?:nguy cơ bị khóa tạm thời|sẽ bị vô hiệu hóa trong vòng \\d+ giờ|xóa vĩnh viễn trang cá nhân phụ)', scope: 'any' },
  ],
  MAN_COVER_STORY: [
    { pattern: 'app ngân hàng em đang bảo trì nên (?:anh|chị|bạn) chuyển tạm', scope: 'action' },
  ],
};

for (const [id, list] of Object.entries(EXPANSIONS_2026_W5)) {
  pack.directPatterns[id] = [...(pack.directPatterns[id] || []), ...list];
}

const EXPANSIONS_2026_W9_REAL = {
  ID_BANK_IMPERSONATION: [
    { pattern: '(?:tài khoản|tk)\\s+(?:của )?(?:bạn|quý khách)[^.]{0,55}(?:đăng nhập khác vùng|đăng nhập bất thường|thiết bị khác)', scope: 'any' },
    { pattern: '(?:vietcom|tech-?com)[^.]{0,35}(?:priority|số điểm|quy đổi sớm|hết hạn)', scope: 'any' },
    { pattern: 'vcb-alert|sacombank-kyc|vietinbamk', scope: 'any' },
  ],
  CRED_BANK_LOGIN: [
    { pattern: 'đăng nhập[^.]{0,30}(?:xác nhận thông tin|thay đổi mật khẩu|khóa phiên đăng nhập|bảo mật số dư)', scope: 'action' },
    { pattern: 'vui lòng (?:đổi điểm|quy đổi) (?:ngay|sớm) tại', scope: 'action' },
    { pattern: 'đăng nhập tài khoản icloud của bên', scope: 'action' },
  ],
  OFF_PRIZE_GIFT: [
    { pattern: '(?:nạp đầu|nạp lần đầu)[^.]{0,25}(?:nhận gấp|tặng|thêm)\\s*(?:2|đôi|100%|1ook)', scope: 'action' },
    { pattern: '(?:tân thủ|tài khoản mới)[^.]{0,30}(?:nhận lộc|tặng quà|nhận ngay)', scope: 'action' },
  ],
  OFF_INVESTMENT_GUARANTEE: [
    { pattern: 'cam kết lợi nhuận[^.]{0,35}(?:%/năm|%/ngày|không rủi ro|hoàn tiền gốc)', scope: 'khong_canh_bao' },
    { pattern: 'góp vốn đầu tư[^.]{0,55}(?:cam kết lợi nhuận|sinh lời)', scope: 'khong_canh_bao' },
    { pattern: 'cam kết mua lại sinh lời\\s*\\d+%', scope: 'khong_canh_bao' },
  ],
  MAN_FEAR_THREAT: [
    { pattern: '(?:ghép ảnh cccd|đăng khắp các hội nhóm|ảnh hưởng uy tín danh dự)[^.]{0,45}(?:trả nợ|tất toán|khoản vay)?', scope: 'any' },
    { pattern: '(?:tắt vĩnh viễn|không làm là mất)[^.]{0,30}(?:whatsapp|zalo|tài khoản)', scope: 'any' },
    { pattern: 'khóa từ xa iphone|khóa máy', scope: 'any' },
  ],
  FIN_ACCOUNT_OPENING_FOR_OTHERS: [
    { pattern: '(?:thuê|mua)\\s+(?:tài khoản ngân hàng|gian hàng shopee|ví điện tử)[^.]{0,55}(?:trả|nhận)\\s*\\d+', scope: 'any' },
  ],
  OFF_ROMANCE_EMERGENCY: [
    { pattern: 'bác sĩ phẫu thuật quốc tế[^.]{0,85}(?:thùng quà|hải quan|usd|tạm ứng)', scope: 'any' },
    { pattern: 'gửi thùng quà[^.]{0,65}(?:đóng phí hải quan|tạm ứng)', scope: 'any' },
  ],
  OFF_HIGH_VALUE_CONTRACT: [
    { pattern: 'hợp đồng sở hữu kỳ nghỉ[^.]{0,55}(?:ngay tại chỗ|cam kết mua lại)', scope: 'any' },
  ],
  OFF_ADVANCE_FEE: [
    { pattern: '(?:phí|tiền)\\s+(?:mở khóa máy|hải quan|giải tỏa hồ sơ)[^.]{0,35}\\d+', scope: 'action' },
    { pattern: 'gói hỗ trợ tăng doanh thu|bảo hiểm hoàn vốn 100%', scope: 'action' },
  ],
  FIN_TRANSFER_REQUEST: [
    { pattern: 'tất toán khoản vay nóng[^.]{0,45}(?:app vay nhanh|hôm nay)?', scope: 'any' },
  ],
};

for (const [id, list] of Object.entries(EXPANSIONS_2026_W9_REAL)) {
  pack.directPatterns[id] = [...(pack.directPatterns[id] || []), ...list];
}

/**
 * ══ W10 — LUẬT THEO CẤU TRÚC CÂU (23/12/2026, luật 1.7.0) ══
 *
 * VÌ SAO: các khối W3–W9 phần lớn chép gần nguyên cụm của mẫu đã thấy, nên bộ hồi quy
 * lên 98–99% trong khi 90 tin lừa mới tinh chỉ bắt được 36 (40%). Khối này viết theo
 * QUAN HỆ giữa các vế (cớ + đòi tiền, trả trước + không cho xem…), không theo nguyên câu.
 *
 * Cách làm: soạn cặp lừa / lành gần giống ở `eval/mo-rong/mo-rong-ngu-phap-12-2026.jsonl`,
 * sửa luật trên bộ đó, rồi đo trên bộ KHÔNG nhìn (`eval/kiem-mu/`).
 *
 * ⚠️ Thêm mẫu mới vào đây: phải kèm một câu LÀNH dùng cùng từ vựng. Không đổi trọng số,
 * ngưỡng, tổ hợp hay chốt chặn.
 */
const TIEN = '\\d[\\d.,]*\\s*(?:k|tr\\d*|triệu|củ|nghìn|ngàn|đồng|đ|vnd|%)(?![a-zà-ỹ])';

const EXPANSIONS_2026_W10 = {
  FIN_TRANSFER_REQUEST: [
    { pattern: '(?<![a-zà-ỹ])(?:nạp|nộp|đóng|chuyển|ck|cọc|ứng)\\s+(?:trước|bù|thêm|thử)\\s+(?:cho\\s+(?:em|anh|chị|thầy|cô)\\s+)?' + TIEN, scope: 'action' },
    { pattern: TIEN + '\\s*(?:vào|qua)\\s*(?:stk|tk|số tài khoản|tài khoản)\\s*(?:này|sau đây|dưới đây|\\[)', scope: 'action' },
    { pattern: '(?<![a-zà-ỹ])(?:thanh toán|trả|đóng|nộp)(?![a-zà-ỹ])[^.]{0,20}(?:vào|qua)\\s*(?:số tài khoản|stk|tk|tài khoản)\\s*(?:này|em|anh|cháu|bên em|cá nhân|sau)(?![a-zà-ỹ])', scope: 'action' },
    { pattern: '(?<![a-zà-ỹ])cọc\\s*(?:trước|liền|ngay)(?![a-zà-ỹ])', scope: 'action' },
  ],
  OFF_ADVANCE_FEE: [
    // Trả trước mà không cho xem / không cho kiểm: người bán thật không cần giấu hàng.
    { pattern: '(?<![a-zà-ỹ])(?:cọc|chuyển khoản|ck|chuyển|thanh toán)(?![a-zà-ỹ])[^.]{0,60}(?:(?:không|chưa|khỏi) cần (?:qua |đến |tới )?xem|không cho xem|không (?:nhận |được |cho )?(?:đồng )?kiểm(?: hàng)?)', scope: 'action' },
    { pattern: '(?:không (?:dẫn|cho)[^.]{0,20}xem|đang ở (?:nước ngoài|xa)|(?<![a-zà-ỹ])ở xa)[^.]{0,60}(?<![a-zà-ỹ])(?:cọc|chuyển khoản|ck|chuyển)(?![a-zà-ỹ])[^.]{0,12}trước', scope: 'action' },
    { pattern: '(?<![a-zà-ỹ])(?:nộp|đóng|nạp|chuyển|đặt)\\s+(?:[^.\\s]+\\s+){0,4}(?:giữ (?:suất|slot|tài liệu)|mở (?:khóa|khoá)|chứng minh (?:năng lực )?(?:tài chính|thu nhập))', scope: 'action' },
    { pattern: '(?<![a-zà-ỹ])(?:nộp|đóng|chuyển|thanh toán)(?![a-zà-ỹ])[^.]{0,20}(?:thuế|phí|bảo hiểm khoản vay|bảo hiểm)(?![a-zà-ỹ])[^.]{0,30}(?:trước|mới|thì|rồi|để)[^.]{0,24}(?:rút|nhận (?:quà|giải|thưởng|tiền|hàng)|giải ngân|tiền về|thả hàng|xuất kho)', scope: 'action' },
    { pattern: '(?:để|muốn) nhận (?:giải|quà|thưởng)[^.]{0,20}(?<![a-zà-ỹ])(?:nộp|đóng|chuyển|thanh toán)(?![a-zà-ỹ])', scope: 'action' },
    { pattern: '(?<![a-zà-ỹ])(?:nộp|đóng)(?![a-zà-ỹ])[^.]{0,20}(?:phí đào tạo|đồng phục|giữ chỗ làm)[^.]{0,30}(?:để|trước|mới|thì)', scope: 'action' },
  ],
  FIN_RECOVERY_FEE: [
    { pattern: '(?:muốn|để|mới|được)\\s*(?:được\\s*)?rút(?![a-zà-ỹ])[^.]{0,60}(?<![a-zà-ỹ])(?:nộp|nạp|đóng|chuyển)\\s*(?:thêm|bù|trước|thuế|phí|\\d)', scope: 'action' },
    { pattern: '(?<![a-zà-ỹ])(?:nộp|nạp|đóng|chuyển)\\s*(?:thêm|bù|trước|thuế|phí|\\d)[^.]{0,40}(?:mới|thì|để|rồi|là)\\s*(?:mới\\s*)?(?:được\\s*)?(?:rút|mở (?:khóa|khoá)|giải phóng)(?![a-zà-ỹ])', scope: 'action' },
    { pattern: '(?<![a-zà-ỹ])(?:thu|trả|đóng|nhận)\\s*trước\\s*' + TIEN + '[^.]{0,30}(?:bị mất|bị lừa|thu hồi|lấy lại)', scope: 'action' },
  ],
  ID_RECOVERY_SUPPORT_IMPERSONATION: [
    { pattern: '(?:bên (?:em|tôi|mình)|luật sư|hacker|kỹ thuật)[^.]{0,60}(?:kéo|đòi|lấy lại|thu hồi)\\s*(?:được\\s*)?(?:lại\\s*)?tiền', scope: 'khong_canh_bao' },
  ],
  ID_CONTACT_ACCOUNT_TAKEOVER: [
    { pattern: '(?<![a-zà-ỹ])(?:nick|zalo|facebook|fb)\\s*(?:cũ|kia|chính)(?![a-zà-ỹ])[^.]{0,24}(?:khóa|khoá|hack|mất|không vào)', scope: 'any' },
    { pattern: '(?<![a-zà-ỹ])(?:chuyển|ck|gửi|bắn|trả)(?![a-zà-ỹ])[^.]{0,30}(?:vào|qua|sang|tới)\\s*(?:số\\s*)?(?:tài khoản|stk|tk)\\s*(?:của\\s*)?(?:bạn|anh trai|chị gái|em trai|em gái|đồng nghiệp|người quen|phụ)\\s*(?:của\\s*)?(?:con|em|anh|chị|tao|tớ|mình|cháu)(?![a-zà-ỹ])', scope: 'action' },
  ],
  MAN_COVER_STORY: [
    { pattern: '(?<![a-zà-ỹ])app(?![a-zà-ỹ])[^.]{0,30}(?:lỗi|bảo trì|không vào được|hết hạn mức|bị khóa|bị khoá)[^.]{0,60}(?<![a-zà-ỹ])(?:chuyển|ck|mượn|vay|bắn)\\s*(?:khoản\\s*)?(?:hộ|giúp|tạm|gấp)(?![a-zà-ỹ])', scope: 'action' },
    { pattern: '(?:đừng|không cần|khỏi)\\s*gọi[^.]{0,30}(?:không nghe|không tiện|hết pin|đang họp|mạng yếu)', scope: 'any' },
    { pattern: 'hết pin[^.]{0,30}mượn (?:máy|điện thoại)', scope: 'any' },
    { pattern: '(?:mạng|sóng) yếu[^.]{0,25}(?:hình|video|mờ|giật|không rõ)', scope: 'any' },
    { pattern: '(?:giải hạn|dâng sao|hóa giải|hoá giải|trục vong|cúng giải|thỉnh bùa|mở cung (?:tài|tình)|lập đàn)(?![a-zà-ỹ])', scope: 'action' },
    { pattern: '(?:bình chọn|(?<![a-zà-ỹ])vote)(?![a-zà-ỹ])[^.]{0,60}(?:(?<![a-zà-ỹ])link|đường dẫn|mã (?:gửi|về|xác))|(?:(?<![a-zà-ỹ])link|đường dẫn)[^.]{0,20}(?:bình chọn|(?<![a-zà-ỹ])vote)', scope: 'action' },
    { pattern: '(?<![a-zà-ỹ])(?:app|ứng dụng|phiên bản)(?![a-zà-ỹ])[^.]{0,20}cũ(?![a-zà-ỹ])[^.]{0,30}(?:không dùng|hết hạn|ngừng|gỡ)', scope: 'action' },
    { pattern: 'số tài khoản mới(?![a-zà-ỹ])[^.]{0,90}(?:số cũ|không dùng nữa)', scope: 'action' },
    { pattern: '(?:kỹ sư dầu khí|bác sĩ quân y|bác sĩ phẫu thuật|quân nhân|lính gìn giữ|thuyền trưởng)[^.]{0,70}(?:góa|goá|vợ mất|vợ (?:anh |tôi )?(?:đã )?mất|một mình nuôi)', scope: 'any' },
    { pattern: '(?:không cần (?:kinh nghiệm|bằng cấp)|rảnh lúc nào làm lúc đó|chỉ cần (?:có )?điện thoại)[^.]{0,70}(?<![a-zà-ỹ])(?:ngày|tuần)\\s*(?:kiếm\\s*|thu nhập\\s*)?(?:được\\s*)?\\d+', scope: 'khong_canh_bao' },
    { pattern: '(?<![a-zà-ỹ])(?:thầy|chuyên gia|admin)(?![a-zà-ỹ])[^.]{0,20}(?:đọc|phím|bắn)\\s*(?:lệnh|kèo)', scope: 'khong_canh_bao' },
  ],
  MAN_ISOLATION: [
    { pattern: '(?:nhà nghỉ|khách sạn|phòng riêng)[^.]{0,60}(?:khóa cửa|khoá cửa|(?<![a-zà-ỹ])zoom|quay clip|một mình)', scope: 'action' },
    { pattern: 'thuê (?:một )?(?:phòng|khách sạn)[^.]{0,60}(?:(?<![a-zà-ỹ])zoom|khóa cửa|khoá cửa|xác minh|làm việc với)', scope: 'action' },
    { pattern: '(?<![a-zà-ỹ])ở riêng(?![a-zà-ỹ])[^.]{0,30}(?:xác minh|điều tra)', scope: 'action' },
  ],
  MAN_SECRECY: [
    { pattern: '(?:không|đừng)\\s*(?:được\\s*)?(?:cho|để)\\s*(?:con cháu|bố mẹ|ba mẹ|gia đình|người nhà|vợ|chồng|ai)\\s*(?:nào\\s*)?biết', scope: 'any' },
  ],
  MAN_FEAR_THREAT: [
    { pattern: '(?:vận hạn|hạn (?:nặng|lớn|xấu|tam tai)|vận xui|gặp họa|gặp hoạ|vong theo|trùng tang|tai ương)(?![a-zà-ỹ])', scope: 'action' },
    { pattern: '(?:xuống|tới|đến)\\s*cắt(?![a-zà-ỹ])|cắt (?:điện|nước)\\s*(?:ngay|luôn|trong|chiều nay|sáng nay|hôm nay)', scope: 'action' },
    { pattern: 'tước bằng|(?<![a-zà-ỹ])tên (?:của )?(?:cô|bác|anh|chị|ông|bà|em|cháu)(?![a-zà-ỹ])[^.]{0,30}(?:đường dây|vụ án|rửa tiền)', scope: 'action' },
    { pattern: 'lương hưu(?![a-zà-ỹ])[^.]{0,30}(?:tạm dừng|bị cắt|bị dừng)', scope: 'action' },
  ],
  MAN_EXTORTION_MEDIA_THREAT: [
    { pattern: '(?:không|(?<![a-zà-ỹ])ko|(?<![a-zà-ỹ])k)\\s*(?:thì\\s*)?(?:tao|tôi|bọn tao|bọn tôi)\\s*(?:sẽ\\s*)?(?:gửi|tung|đăng|phát tán)(?![a-zà-ỹ])', scope: 'action' },
    { pattern: '(?:(?<![a-zà-ỹ])gỡ|(?<![a-zà-ỹ])xóa|(?<![a-zà-ỹ])xoá|không muốn)(?![a-zà-ỹ])[^.]{0,45}(?:phát tán|tung lên|đăng lên)[^.]{0,40}(?:chuyển|tiền|triệu)|(?:chuyển|tiền|triệu)[^.]{0,50}không muốn[^.]{0,25}(?:phát tán|tung|đăng)', scope: 'action' },
    // Bắt cóc / giữ người đòi tiền: cùng họ "đe doạ để lấy tiền".
    { pattern: '(?<![a-zà-ỹ])trong tay (?:bọn|chúng|tụi)|không (?:bao giờ )?(?:còn )?(?:thấy|gặp lại|thấy lại)\\s*(?:mặt\\s*)?(?:nó|con|cháu)(?![a-zà-ỹ])|muốn (?:con|cháu|nó)(?![a-zà-ỹ])[^.]{0,12}(?:an toàn|nguyên vẹn|còn sống)', scope: 'action' },
  ],
  ID_AUTHORITY_IMPERSONATION: [
    { pattern: '(?:đại úy|đại uý|thiếu tá|trung tá|thượng úy|thượng uý|trung úy|trung uý)(?![a-zà-ỹ])[^.]{0,24}(?:phòng|điều tra|công an)|cán bộ (?:giám sát|điều tra)|phòng điều tra', scope: 'any' },
    { pattern: '(?<![a-zà-ỹ])lỗi (?:vượt đèn|quá tốc độ|dừng đỗ)[^.]{0,40}(?:nộp phạt|tước bằng)', scope: 'action' },
  ],
  FIN_SAFE_ACCOUNT: [
    { pattern: '(?<![a-zà-ỹ])(?:chuyển|nộp|gửi)(?![a-zà-ỹ])[^.]{0,40}(?:qua|sang|vào|tới)\\s*tài khoản (?:kiểm tra|giám sát|tạm giữ|đối chiếu|xác minh|niêm phong)(?![a-zà-ỹ])(?!\\s*(?:giúp|hộ|nhé|nha|xem|lại|chưa|rồi|thử))', scope: 'action' },
    { pattern: 'chuyển (?:hết |toàn bộ )?tiền\\s*(?:để|phục vụ)\\s*(?:kiểm tra|xác minh|đối chiếu|điều tra|giám định)', scope: 'action' },
  ],
  ID_UTILITY_IMPERSONATION: [
    { pattern: '(?<![a-zà-ỹ])(?:nợ|chưa đóng|chưa thanh toán|quá hạn)(?![a-zà-ỹ])[^.]{0,12}(?:tiền|hóa đơn|hoá đơn)\\s*(?:điện|nước|mạng)(?![a-zà-ỹ])', scope: 'action' },
  ],
  ID_BANK_IMPERSONATION: [
    { pattern: '(?<![a-zà-ỹ])(?:em|tôi|cháu)\\s*(?:ở|bên|từ|gọi từ|là)\\s*(?:[^.\\s]+\\s+){0,3}(?:trung tâm thẻ|phòng thẻ|ngân hàng)(?![a-zà-ỹ])', scope: 'any' },
    { pattern: 'giao thẻ (?:tín dụng|ngân hàng|atm)', scope: 'any' },
  ],
  ID_TECH_SUPPORT_IMPERSONATION: [
    { pattern: '(?<![a-zà-ỹ])(?:bên|từ)\\s*(?:support|cskh|hỗ trợ|chăm sóc khách hàng)\\s*(?:của\\s*)?(?:shopee|lazada|tiktok|tiki|sàn)', scope: 'any' },
  ],
  CRED_CARD_SECRET: [
    { pattern: '(?<![a-zà-ỹ])(?:đọc|gửi|nhập|chụp|điền)(?![a-zà-ỹ])(?:(?!không|đừng|chớ|chẳng)[^.]){0,50}(?:(?<![a-zà-ỹ])số (?:in )?(?:trên|ở) (?:mặt )?thẻ|(?<![a-zà-ỹ])(?:ba|3) số[^.]{0,12}(?:đằng|phía|mặt) sau)(?![a-zà-ỹ])', scope: 'action' },
  ],
  CRED_OTP_SHARE: [
    { pattern: '(?:(?<![a-zà-ỹ])link|đường dẫn|bình chọn|(?<![a-zà-ỹ])qr)(?![a-zà-ỹ])[^.]{0,90}(?<![a-zà-ỹ])(?:nhập|điền)(?![a-zà-ỹ])[^.]{0,40}(?<![a-zà-ỹ])mã\\s*(?:6 số\\s*)?(?:gửi về|nhắn về|vừa về|gửi tới)', scope: 'action' },
    { pattern: '(?<![a-zà-ỹ])(?:đọc|nhắn)(?![a-zà-ỹ])[^.]{0,12}(?:6|sáu) số(?![a-zà-ỹ])[^.]{0,24}(?:tin nhắn|vừa về)', scope: 'action' },
  ],
  CRED_PASSWORD_PIN: [
    { pattern: '(?<![a-zà-ỹ])(?:giao|kèm|bàn giao)(?![a-zà-ỹ])[^.]{0,20}(?<![a-zà-ỹ])sim(?![a-zà-ỹ])[^.]{0,15}mật khẩu|(?<![a-zà-ỹ])(?:giao|kèm|bàn giao)(?![a-zà-ỹ])[^.]{0,20}mật khẩu[^.]{0,15}(?<![a-zà-ỹ])sim(?![a-zà-ỹ])', scope: 'action' },
  ],
  DEV_INSTALL_APK_UNKNOWN: [
    { pattern: '(?<![a-zà-ỹ])(?:cài|tải)(?![a-zà-ỹ])[^.]{0,20}(?<![a-zà-ỹ])(?:bản|app|ứng dụng|file|phần mềm)\\s*(?:mà\\s*)?(?:em|tôi|anh|cháu|bên em|bên anh)\\s*(?:vừa\\s*)?(?:gửi|gởi|send)(?![a-zà-ỹ])', scope: 'action' },
    { pattern: '(?<![a-zà-ỹ])hướng dẫn[^.]{0,12}(?<![a-zà-ỹ])cài[^.]{0,8}ứng dụng[^.]{0,24}(?:thanh toán|xác minh|nhận tiền)', scope: 'action' },
    { pattern: '(?:(?<![a-zà-ỹ])link|đường dẫn)(?![a-zà-ỹ])[^.]{0,20}(?<![a-zà-ỹ])(?:tải|cài)\\s*(?:app|ứng dụng)[^.]{0,40}(?<![a-zà-ỹ])(?:điền|nhập|quét|đồng bộ)(?![a-zà-ỹ])', scope: 'action' },
    { pattern: 'file cài đặt[^.]{0,20}(?:gửi|đính kèm)[^.]{0,20}(?:tin nhắn|zalo)', scope: 'action' },
  ],
  FIN_ACCOUNT_OPENING_FOR_OTHERS: [
    { pattern: '(?:tài khoản|(?<![a-zà-ỹ])tk)\\s*(?:ngân hàng|bank)[^.]{0,24}không (?:dùng|xài|sử dụng)[^.]{0,24}(?:để lại|bán|thuê|nhượng|giá)', scope: 'khong_canh_bao' },
  ],
  FIN_MISTAKEN_TRANSFER_REDIRECT: [
    { pattern: 'chuyển nhầm[^.]{0,70}(?<![a-zà-ỹ])(?:trả|chuyển|gửi|hoàn)(?![a-zà-ỹ])[^.]{0,20}(?:vào|sang|qua|tới)\\s*(?:số tài khoản|tài khoản|(?<![a-zà-ỹ])stk|(?<![a-zà-ỹ])tk|số)\\s*(?:khác|này|mới)(?![a-zà-ỹ])', scope: 'action' },
    { pattern: 'trả (?:lại )?(?:khoản|số) tiền[^.]{0,20}(?:vừa nhận|nhận nhầm)[^.]{0,20}(?:sang|vào)', scope: 'action' },
  ],
  MAN_URGENCY: [
    { pattern: '(?<![a-zà-ỹ])chậm là(?![a-zà-ỹ])|không kịp nữa|trong (?:một|1) tiếng(?![a-zà-ỹ])', scope: 'action' },
  ],
  OFF_INVESTMENT_GUARANTEE: [
    { pattern: '(?<![a-zà-ỹ])(?:thua|lỗ)\\s*(?:thì\\s*)?(?:thầy|em|anh|bên em|sàn|mình)\\s*(?:đền|chịu|bù)(?![a-zà-ỹ])|lãi gấp (?:đôi|ba)|lệnh thắng|nhân (?:đôi|ba) (?:vốn|tài khoản)', scope: 'khong_canh_bao' },
  ],
  WEB_QR_TO_LOGIN_PAYMENT: [
    { pattern: '(?<![a-zà-ỹ])quét\\s*(?:mã\\s*)?(?:qr)?(?![a-zà-ỹ])[^.]{0,30}(?:kích hoạt|nhận quà|nhận thưởng|nhận tiền)', scope: 'action' },
  ],
};

for (const [id, list] of Object.entries(EXPANSIONS_2026_W10)) {
  pack.directPatterns[id] = [...(pack.directPatterns[id] || []), ...list];
}

/**
 * W10, phần 2 — rút từ các ca trượt của `eval/doi-chung` và `eval/kiem-moi` (đọc 23/12/2026,
 * nên hai bộ đó từ nay là bộ HỒI QUY, không còn là số ngoài mẫu).
 *
 * `KD` = một ký tự không phải dấu chấm câu, nhưng cho qua dấu chấm nằm trong số tiền
 * ("6.500.000 đồng"). Dùng `[^.]` trần thì mọi mẫu đi qua số tiền viết đủ đều trượt.
 */
const KD = '(?:[^.]|\\.(?=\\d))';
const DICH = '(?:\\[|stk|tk|số tài khoản|tài khoản\\s*(?:này|\\[|sau)|số này)';

const EXPANSIONS_2026_W10B = {
  MAN_ISOLATION: [
    // "Bắt cóc online": đưa nạn nhân vào chỗ kín rồi cắt liên lạc với nhà — viết theo cấu trúc, không theo tên nơi chốn.
    { pattern: '(?<![a-zà-ỹ])(?:vào|ra|đến|tới|ở)(?![a-zà-ỹ])[^.]{0,16}(?:phòng|chỗ|nơi)(?![a-zà-ỹ])[^.]{0,20}(?:kho[áa]|khóa)\\s+cửa', scope: 'khong_canh_bao' },
    { pattern: '(?<![a-zà-ỹ])(?:chỗ|nơi)\\s+(?:vắng|kín|không có người)', scope: 'khong_canh_bao' },
    { pattern: '(?<![a-zà-ỹ])(?:không|đừng|cấm)\\s+(?:được\\s+)?(?:liên lạc|liên hệ|nghe máy)[^.]{0,12}(?:gia đình|người nhà|người thân|bố mẹ|ba mẹ|con cháu|vợ|chồng)', scope: 'khong_canh_bao' },
  ],
  FIN_SAFE_ACCOUNT: [
    // "Chuyển đi rồi hệ thống trả lại" — ngân hàng thật không xác minh bằng cách bắt chuyển tiền.
    { pattern: '(?<![a-zà-ỹ])(?:chuyển|nộp)(?![a-zà-ỹ])' + KD + '{0,80}(?:xác minh|đối soát|đối chiếu|kiểm tra)' + KD + '{0,40}(?:chuyển trả|hoàn trả|hoàn lại|trả lại)', scope: 'action' },
    { pattern: '(?<![a-zà-ỹ])chuyển thử(?![a-zà-ỹ])' + KD + '{0,80}(?:hoàn|trả)(?![a-zà-ỹ])', scope: 'action' },
  ],
  FIN_TRANSFER_REQUEST: [
    { pattern: '(?<![a-zà-ỹ])(?:đóng|nộp|chuyển|ứng)\\s*(?:tiền\\s*)?(?:tạm ứng|viện phí|tiền viện)(?![a-zà-ỹ])(?![^.]{0,20}(?:tại quầy|xong|rồi|đủ))', scope: 'action' },
    { pattern: '(?<![a-zà-ỹ])(?:cần|phải|hãy)\\s*(?:nạp|nộp|đóng|chuyển)\\s*(?:thêm|trước|phí|khoản)(?![a-zà-ỹ])(?!\\s*(?:\\d+\\s*(?:h|giờ|\\/)|ngày|hạn|tháng))', scope: 'action' },
    { pattern: '(?<![a-zà-ỹ])(?:cần|phải)\\s*đặt cọc\\s*(?:để|trước)(?![a-zà-ỹ])', scope: 'action' },
    { pattern: '(?<![a-zà-ỹ])(?:thanh toán|nộp|đóng)\\s*(?:khoản\\s*)?phí(?![a-zà-ỹ])[^.]{0,30}để\\s*(?:nhận|hoàn tất|giao)(?![a-zà-ỹ])', scope: 'action' },
  ],
  OFF_ADVANCE_FEE: [
    { pattern: '(?<![a-zà-ỹ])(?:nộp|đóng|chuyển|thanh toán)\\s*(?:khoản\\s*)?(?:phí\\s*)?(?:xác minh|xác nhận|kích hoạt|mở khóa|mở khoá)(?![a-zà-ỹ])\\s*(?:\\d|để|theo|trước|là)', scope: 'action' },
  ],
  FIN_RECOVERY_FEE: [
    { pattern: '(?<![a-zà-ỹ])rút(?![a-zà-ỹ])[^.]{0,40}(?<![a-zà-ỹ])(?:cần|phải)\\s*(?:nạp|nộp|đóng|chuyển)\\s*(?:thêm|trước|bù)(?![a-zà-ỹ])', scope: 'action' },
  ],
  CRED_OTP_SHARE: [
    { pattern: '(?<![a-zà-ỹ])gửi(?![a-zà-ỹ])(?:(?!không|đừng|chớ|chẳng)[^.]){0,50}(?<![a-zà-ỹ])(?:mã otp|otp)\\s*(?:cho|qua|để|tới)(?![a-zà-ỹ])', scope: 'action' },
    { pattern: '(?<![a-zà-ỹ])(?:cung cấp|xác nhận|gửi)(?![a-zà-ỹ])(?:(?!không|đừng|chớ|chẳng)[^.]){0,20}(?:thông tin|mật khẩu)(?:(?!không|đừng)[^.]){0,20}(?<![a-zà-ỹ])và\\s*mã\\s*(?:\\[|otp|xác|vừa|\\d)', scope: 'action' },
    { pattern: '(?:nhân viên|cán bộ|kỹ thuật viên|bên em)[^.]{0,12}(?<![a-zà-ỹ])gọi\\s*(?:để\\s*)?xin mã(?![a-zà-ỹ])', scope: 'action' },
  ],
  ID_AUTHORITY_IMPERSONATION: [
    { pattern: '(?:^|[.,!?:]\\s*)(?:công an|viện kiểm sát|toà án|cảnh sát)\\s+đây(?![a-zà-ỹ])', scope: 'any' },
    { pattern: '(?:tòa án|toà án|viện kiểm sát|công an|cơ quan điều tra)[^.]{0,24}(?:gửi|có|ra)\\s*(?:giấy|lệnh|thông báo)\\s*(?:triệu tập|bắt)', scope: 'any' },
  ],
  ID_TAX_BENEFIT_IMPERSONATION: [
    { pattern: 'hồ sơ hoàn thuế(?![a-zà-ỹ])[^.]{0,40}(?:chờ|cần)\\s*(?:xác (?:nhận|minh)|bổ sung)', scope: 'action' },
  ],
  ID_FAMILY_IMPERSONATION: [
    // Phải có lời xin tiền đi kèm: báo tin cấp cứu mà không đòi tiền thì không phải thủ đoạn (`kh-11`).
    { pattern: '(?<![a-zà-ỹ])(?:ông|bà|bố|ba|mẹ|má|cô|chú|bác|dì|cậu) ơi(?![a-zà-ỹ])[^.]{0,40}(?:cần|phải)\\s*(?:đóng|nộp|ứng)\\s*(?:tiền\\s*)?viện phí', scope: 'any' },
    { pattern: '(?<![a-zà-ỹ])(?:ông|bà|bố|ba|mẹ|má|cô|chú|bác|dì|cậu) ơi(?![a-zà-ỹ])[^.]{0,60}(?:viện phí|va chạm|tai nạn|ở đồn|bị bắt|bị giữ|cấp cứu)[\\s\\S]{0,160}(?<![a-zà-ỹ])(?:chuyển|gửi|ck|đóng|nộp|cần tiền|mượn)(?![a-zà-ỹ])', scope: 'any' },
    { pattern: '(?<![a-zà-ỹ])giúp (?:cháu|con)(?![a-zà-ỹ])' + KD + '{0,60}viện phí', scope: 'any' },
    { pattern: '(?<![a-zà-ỹ])(?:cháu|con)(?![a-zà-ỹ])[^.]{0,20}gặp (?:sự cố|chuyện|nạn)[\\s\\S]{0,160}(?<![a-zà-ỹ])(?:chuyển|gửi|ck|đóng|nộp|cần tiền|mượn)(?![a-zà-ỹ])', scope: 'any' },
  ],
  ID_FAMILY_EMERGENCY_THIRD_PARTY: [
    { pattern: '(?<![a-zà-ỹ])(?:bác sĩ|y tá|điều dưỡng)\\s*(?:đây|điều trị)(?![a-zà-ỹ])[^.]{0,60}(?:gấp|cấp cứu|xét nghiệm)', scope: 'any' },
  ],
  MAN_COVER_STORY: [
    { pattern: '(?<![a-zà-ỹ])(?:bận|kẹt)(?![a-zà-ỹ])[^.]{0,14}không (?:gọi|nghe)(?: máy)? được(?![a-zà-ỹ])', scope: 'any' },
    { pattern: '(?:đổi|dùng) số mới(?![a-zà-ỹ])[^.]{0,20}(?:chưa|không) (?:gọi|nghe)', scope: 'any' },
    { pattern: '(?:đừng|không cần|khỏi) gọi\\s*(?:lại\\s*)?(?:vào\\s*)?số (?:cũ|kia)', scope: 'any' },
    { pattern: '(?<![a-zà-ỹ])(?:dùng|mượn|cầm)\\s*(?:nhờ\\s*)?(?:máy|điện thoại)\\s*(?:của\\s*)?(?:bạn|người ta|người khác|anh bên cạnh)', scope: 'any' },
  ],
  MAN_FEAR_THREAT: [
    { pattern: '(?<![a-zà-ỹ])tiền (?:trong|ở)\\s*(?:tài khoản|thẻ|sổ)[^.]{0,12}sẽ bị (?:trừ|mất|rút)(?![a-zà-ỹ])', scope: 'action' },
    { pattern: '(?<![a-zà-ỹ])(?:bị\\s*)?chuyển sang[^.]{0,14}(?:thu hồi nợ|đòi nợ|cơ quan pháp luật)', scope: 'action' },
  ],
  OFF_PRIZE_GIFT: [
    // "Chúc mừng tài khoản … trúng thưởng iPhone" — báo trúng thưởng cho CHÍNH người nhận.
    { pattern: 'chúc mừng[^.]{0,60}(?<![a-zà-ỹ])trúng\\s+(?:thưởng|giải)', scope: 'khong_canh_bao' },
    { pattern: '(?:được chọn|đủ điểm|đủ điều kiện)(?![a-zà-ỹ])[^.]{0,20}(?:nhận|đổi)(?![a-zà-ỹ])[^.]{0,24}(?:miễn phí|quà)', scope: 'any' },
  ],
  OFF_INVESTMENT_GUARANTEE: [
    { pattern: '(?<![a-zà-ỹ])(?:góp|bỏ|đầu tư|nạp)\\s*' + TIEN + '[^.]{0,12}(?:nhận|lãi|lời|thu)\\s*(?:về\\s*)?\\d', scope: 'khong_canh_bao' },
    { pattern: 'không (?:thể|bao giờ)\\s*(?:bị\\s*)?lỗ(?![a-zà-ỹ])', scope: 'khong_canh_bao' },
    { pattern: '(?:kênh|cơ hội|nền tảng) đầu tư(?![a-zà-ỹ])[^.]{0,30}(?:tốt|lợi nhuận|sinh lời)', scope: 'khong_canh_bao' },
    { pattern: '(?:chuyên gia|(?<![a-zà-ỹ])thầy)(?![a-zà-ỹ])[^.]{0,40}(?:nạp|lợi nhuận)|tín hiệu của chuyên gia', scope: 'khong_canh_bao' },
    { pattern: '(?:có lãi|lợi nhuận|tiền lãi)(?![a-zà-ỹ])[^.]{0,60}(?<![a-zà-ỹ])(?:nạp|nộp|đóng)\\s*(?:thêm|trước|bù|khoản)', scope: 'khong_canh_bao' },
  ],
  OFF_TASK_PREPAY: [
    { pattern: '(?<![a-zà-ỹ])nhiệm vụ(?![a-zà-ỹ])[^.]{0,40}(?:hoàn vốn|hoàn tiền)[^.]{0,20}hoa hồng', scope: 'any' },
  ],
  ID_DELIVERY_IMPERSONATION: [
    { pattern: '(?<![a-zà-ỹ])(?:kiện|bưu kiện|gói)\\s*(?:quà|hàng)\\s*(?:gửi\\s*)?từ nước ngoài', scope: 'any' },
  ],
  DEV_REMOTE_CONTROL_APP: [
    { pattern: '(?<![a-zà-ỹ])(?:cài|tải)(?![a-zà-ỹ])[^.]{0,20}(?:ứng dụng|phần mềm|app)\\s*(?:hỗ trợ|điều khiển)\\s*từ xa', scope: 'action' },
  ],
  DEV_SCREEN_SHARE_BANKING: [
    { pattern: '(?<![a-zà-ỹ])mở\\s*(?:ứng dụng|app)\\s*ngân hàng(?![a-zà-ỹ])[^.]{0,30}(?:kết nối|chia sẻ màn hình|điều khiển)', scope: 'action' },
  ],
  DEV_INSTALL_APK_UNKNOWN: [
    { pattern: '(?<![a-zà-ỹ])(?:cài|tải)(?![a-zà-ỹ])[^.]{0,20}(?:ứng dụng|app)[^.]{0,20}(?<![a-zà-ỹ])(?:tại|từ|theo)(?![a-zà-ỹ])[^.]{0,30}(?:rồi|và|để)\\s*(?:chụp|nhập|điền|quét)(?![a-zà-ỹ])[^.]{0,24}(?:căn cước|cccd|khuôn mặt|mật khẩu|số thẻ|mã)', scope: 'action' },
    { pattern: '(?:ứng dụng|(?<![a-zà-ỹ])app)(?![a-zà-ỹ])[^.]{0,16}(?:không có|chưa có|không nằm) trên\\s*(?:cửa hàng|ch play|app store|google play|chợ)', scope: 'action' },
  ],
};

for (const [id, list] of Object.entries(EXPANSIONS_2026_W10B)) {
  pack.directPatterns[id] = [...(pack.directPatterns[id] || []), ...list];
}

/**
 * ══════ KHỐI W11 — LỜI BÁC KỂ LẠI (rule 1.9.0, 23/12/2026) ══════
 *
 * Mọi khối trên viết cho CHỮ CỦA NGƯỜI GỬI ("bác chuyển tiền vào…"). Nhưng nút chính
 * của app là "Nói cho cháu nghe": bác kể "nó biểu má phải đóng tám triệu mới trả gốc".
 * Giọng nói không có dấu câu, không có số ("hai chục triệu"), đầy từ địa phương
 * (biểu, kêu, vô, liền). Đo trên 90 lời kể mức CAO soạn riêng: luật 1.8.0 bắt 26.
 *
 * Cấu trúc chung: LỜI ĐÒI (bảo / biểu / kêu / bắt / phải…) → VIỆC BỊ ĐÒI trong vài chục
 * ký tự. Bản thân "bảo chuyển tiền" chỉ 14 điểm, tức vẫn "chưa thấy": con nhờ mẹ chuyển
 * tiền chợ không được báo động. Phải có thêm sức ép, danh tính hoặc mồi nhử.
 *
 * Scope `khong_canh_bao`: lời kể hay bị xếp `unknown`, còn câu tuyên truyền thì bỏ qua.
 * Soạn từ NỬA LUYỆN của `eval/luyen-12-2026`; nửa chấm không đọc.
 */
const TR = '(?<![a-zà-ỹ])';
const SA = '(?![a-zà-ỹ])';
/** "bảo" là động từ, không phải "bảo hiểm", "bảo vệ". */
const BAO = 'bảo(?!\\s+(?:hiểm|vệ|trì|hành|hộ|mật|lãnh|đảm|dưỡng|quản))';
/**
 * Khoảng trống giữa hai vế, DỪNG LẠI khi gặp lời dặn hoặc lời cảnh báo: "mẹ đừng chuyển, bọn
 * lừa đảo hay mượn tiền". Chỉ siết mẫu của hai khối này, không tắt mẫu nào đã có (§12).
 */
const G = (n) => '(?:(?!' + TR + '(?:đừng|chớ|không (?:cần|nên|được|bao giờ|phải|yêu cầu|chuyển|đọc|gửi|cài|nộp|đóng|thu)|lừa đảo|kẻ gian|kẻ xấu|cảnh giác)' + SA + ')[^.]){0,' + n + '}';
const SO_CHU = '(?:một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|mươi|mấy|vài|chục|trăm|lăm|tư|rưỡi)';
const TIEN_NOI = '(?:' + TIEN + '|' + TR + SO_CHU + '(?:\\s+' + SO_CHU + '){0,4}\\s+(?:triệu|ngàn|nghìn|tỷ|tỉ|củ|chai|đô)' + SA + ')';
/** Lời đòi, kể cả tiếng miền Nam / Trung. */
/** Lời nghe trên đài, ti vi, loa phường là lời dặn, không phải lời đòi. */
const KHONG_DAI = '(?<!(?:ti vi|tivi|đài|đọc báo|bản tin|loa phường|thời sự)[^.]{0,60})';
const DOI = '(?<!không (?:bao giờ|ai|hề)[^.]{0,50})' + KHONG_DAI + TR + '(?:' + BAO + '|biểu|kêu|đòi|bắt|yêu cầu|nhờ|dặn|hối|ép|xúi|giục|nói|nhắn|đề nghị|hướng dẫn|chỉ cần|chỉ việc|phải)' + SA;
const NOP = TR + '(?:chuyển|nộp|đóng|nạp|bù|góp|ứng|gửi|gởi|đưa|cọc|đặt cọc|trả)' + SA;
/** Người trong nhà thì không phải người lạ: "thằng con tui nó nhắn mẹ chuyển hai triệu". */
const KHONG_NHA = '(?<!' + TR + '(?:(?:con|cháu)\\s+(?:gái|trai|dâu|rể|nội|ngoại|tui|tôi|bác|má|mẹ|bà|ông|cả|út|lớn|nhỏ nhà)|(?:thằng|con)\\s+(?:con|cháu|cả|hai|ba|tư|năm|sáu|bảy|út)|vợ|chồng|ông nhà|bà nhà)' + SA + '[^.]{0,60})';
/** Người lạ, theo cách người lớn tuổi hay gọi. */
const NGUOI_LA = '(?:' + KHONG_NHA + TR + '(?:nó|họ|hắn|ổng|bả|ảnh|chỉ|cổ|chả|mụ)' + SA
  + '|' + TR + '(?:người ta|số lạ|người lạ|ai đó|đầu dây|bên kia|bên đó|tự xưng|xưng là|xưng|tự nhận|giọng tự động|nhân viên|kỹ thuật viên|tổng đài)' + SA
  + '|' + TR + '(?:có|bữa|hồi|sáng|trưa|chiều|tối)' + SA + '[^.]{0,14}' + TR + '(?:cậu|cô|ông|bà|anh|chị|chú|thằng|con|đứa|người|số|cái số)' + SA + '[^.]{0,16}' + TR + '(?:gọi|nhắn|tới|đến|điện|xưng|kết bạn)' + SA
  + '|' + TR + '(?:cái )?(?:cậu|cô|ông|bà|anh|chị|chú|đứa|thằng|mụ|gã|tay|con nhỏ|con bé)\\s+(?:kia|đó|nào|ta|ấy|này|nọ|môi giới|sale|tư vấn|bác sĩ|luật sư|kỹ sư)' + SA
  + '|' + TR + 'bên (?!con|nội|ngoại|nhà|vợ|chồng)[^.]{1,24}?' + TR + '(?:gọi|nhắn|nói|' + BAO + '|biểu|kêu|đòi)' + SA
  + '|quen (?:qua |trên |ở )?(?:mạng|phây|facebook|zalo|da lô))';
/** `canDau`: chỉ đọc chữ CÓ DẤU. Bỏ dấu thì "bả" thành "ba", "liền" thành "lien" (liên kết). */
const TK = (p) => ({ pattern: p, scope: 'khong_canh_bao', canDau: true });
/** Đủ dài để đọc cả tin không dấu. `toanTin`: hai vế nằm ở hai câu khác nhau. */
const TF = (p) => ({ pattern: p, scope: 'khong_canh_bao' });

/** Việc nhạy cảm mà người lạ không có lý do gì để đòi từ xa. */
const VIEC_NHAY_CAM = '(?:' + NOP + G(36) + '(?:' + TIEN_NOI + '|' + TR + '(?:tiền|phí|lệ phí|thuế|vốn|cọc|tài khoản)' + SA + ')'
  + '|' + TR + '(?:đọc|gửi|gởi|cho|chụp|nhập|gõ|đưa|điền|bấm|quay)' + SA + G(26) + TR + '(?:mã|mật khẩu|căn cước|cccd|chứng minh|số thẻ|mặt thẻ|số tài khoản|số dư|otp|ô tê pê|sổ đỏ|khuôn mặt|cái mặt)' + SA
  + '|' + TR + '(?:cài|tải|bấm|vô|vào|mở|nhấn)' + SA + G(16) + TR + '(?:app|áp|ứng dụng|phần mềm|tệp|file|link|linh|đường dẫn|cái trang|trang web|đường link)' + SA
  + '|' + TR + 'quét' + SA + G(14) + TR + '(?:mã|hình|ô|cái)' + SA
  + '|chia sẻ màn hình|(?:thẻ cào|thẻ điện thoại)|sổ tiết kiệm|' + TR + 'rút (?:hết |sạch |tiền)|vay thêm|mở (?:tài khoản|thẻ)|cầm sổ|góp vốn|hùn (?:vốn|tiền)|đầu tư|mua (?:vàng|cổ phiếu|coin|tiền ảo)|bán (?:đất|nhà|vàng)|soạn tin|bấm (?:số|phím)|' + TR + '(?:số thẻ|số tài khoản|sổ hưu|sổ đỏ)' + SA + ')';

const EXPANSIONS_2026_W11 = {
  MAN_STRANGER_DEMAND: [
    // Chuyện người khác kể mà đã cúp máy, chửi lại: không phải bác đang bị đòi.
    { ...TK(NGUOI_LA + G(90) + DOI + G(60) + VIEC_NHAY_CAM), khong: ['(?:chửi|mắng|cười)[^.]{0,40}(?:tắt máy|cúp máy|quá trời)', 'cô giáo (?:con|cháu)|bảo hiểm (?:chi )?trả|cô chủ nhiệm', 'quầy thu ngân'] },
    // "… kêu tui đọc", "… bắt bác tải": bác là người BỊ bảo, và người bảo không phải con cháu.
    TK(KHONG_NHA + '(?<!' + TR + '(?:con|cháu|em|anh|chị|bạn)(?: nó)? )' + TR + '(?:' + BAO + '|biểu|kêu|đòi|bắt|yêu cầu|dặn|hối|ép|xúi|giục|hướng dẫn|chỉ)' + SA
      + '\\s+(?:là )?(?:tui|tôi|bác|má|mẹ|bà|ông|cô|chú|dì|cậu|mợ|thím|mình|ngoại|nội)' + SA + G(50) + VIEC_NHAY_CAM),
  ],
  FIN_TRANSFER_REQUEST: [
    TK(DOI + G(70) + NOP + G(36) + '(?:' + TIEN_NOI + '|' + TR + '(?:tiền|phí|lệ phí|thuế|vốn|cọc)' + SA + ')'),
    TK(TR + '(?:mượn|vay|xin)' + SA + G(14) + TIEN_NOI),
    TK(DOI + G(50) + TR + '(?:bán (?:đất|nhà|vàng)|cầm (?:sổ|nhà|đất)|góp vốn|hùn (?:vốn|tiền)|vay (?:thêm|nóng|ngoài))' + SA),
    TK(TR + 'cứ' + SA + G(8) + NOP + G(20) + '(?:vô|vào|qua|trước)' + SA),
    TK(DOI + G(40) + TR + 'rút' + SA + G(12) + '(?:tiền|sổ tiết kiệm|' + TIEN_NOI + ')'),
    TK(TR + 'chuyển (?:lại|trả|hết)' + SA + G(24) + '(?:số|tài khoản|' + TIEN_NOI + ')'),
  ],
  OFF_ADVANCE_FEE: [
    TK(TR + '(?:đóng|nộp|nạp|chuyển|bù|gửi)' + SA + G(60) + TR + '(?:thì )?(?:mới|rồi mới)' + SA + G(16) + TR + '(?:được|có|nhận|giữ|giao|phát|cho|về|giải ngân|làm)' + SA),
    TK(TR + '(?:muốn|để)' + SA + G(30) + TR + '(?:nhận|lấy|lãnh|lĩnh|vay|giữ chỗ)' + SA + G(40) + TR + '(?:phải|thì)' + SA + G(10) + TR + '(?:nộp|đóng|nạp|chuyển|mua)' + SA),
    TK(TR + '(?:đóng|nộp|chuyển)' + SA + G(10) + '(?:tiền )?' + TR + '(?:đặt|cọc|thế chân|ký quỹ|giữ chỗ|bảo lãnh)' + SA + G(40) + TR + 'trước' + SA),
    TK(TR + 'cọc rồi' + SA + G(30) + TR + '(?:chuyển|đóng|trả)' + SA + G(6) + TR + '(?:hết|nốt|thêm|đủ)' + SA),
    TK(TR + '(?:đóng|nộp|chuyển)' + SA + G(8) + TR + 'thêm lần (?:nữa|hai|thứ)'),
  ],
  FIN_RECOVERY_FEE: [
    TK(TR + '(?:đóng|nộp|nạp|chuyển|bù)' + SA + G(40) + TR + '(?:mới|thì)' + SA + G(14) + '(?:trả gốc|trả vốn|lấy lại|rút được|rút ra|rút tiền|hoàn vốn)'),
  ],
  FIN_ORG_CLAIM_PERSONAL_ACCOUNT: [
    TK(TR + '(?:chuyển|nộp|đóng|gửi)' + SA + G(50) + 'tài khoản (?:riêng|cá nhân)' + SA + '(?!\\s+của\\s+(?:con|cháu|em|anh|chị|bạn|bác|mình|ông|bà)' + SA + ')'),
  ],
  FIN_MISTAKEN_TRANSFER_REDIRECT: [
    TK(TR + '(?:chuyển|gửi) (?:nhầm|lộn)' + SA + G(60) + TR + '(?:chuyển|gửi|trả)' + SA + G(24) + '(?:số|tài khoản|người|chỗ) khác' + SA),
  ],
  FIN_GIFT_CARD_PAYMENT: [
    TK(DOI + G(40) + TR + 'mua' + SA + G(14) + 'thẻ (?:cào|điện thoại|nạp|game)' + G(30) + TR + '(?:chụp|đọc|gửi|nhắn)' + SA),
  ],
  CRED_OTP_SHARE: [
    TK(TR + '(?:đọc|đưa|gửi|nhắn|chụp|nhập|cho|đòi|xin|hỏi)' + SA + G(24) + TR + '(?:mã|dãy số|cái số|con số|mấy số)' + SA + G(26) + '(?:mới gửi|vừa gửi|vừa nhắn|mới nhắn|gửi về|nhắn về|nhảy về|hiện về|sáu số|6 số|trong tin nhắn|ngân hàng (?:gửi|nhắn))'),
    TK(TR + '(?:số|mã)' + SA + G(6) + '(?:vừa|mới) (?:nhắn|gửi|nhảy) (?:về|tới|vô|vào)' + SA),
  ],
  CRED_PASSWORD_PIN: [
    TK('(?:' + DOI + '|' + TR + '(?:vô|vào|quét)' + SA + ')' + G(60) + TR + '(?:nhập|gõ|điền|đọc|đòi|cho|đưa|bấm)' + SA + G(36) + TR + '(?:mật khẩu|mã pin)' + SA),
  ],
  CRED_BANK_LOGIN: [
    TK(DOI + G(60) + TR + 'đăng nhập' + SA + G(16) + '(?:ngân hàng|zalo|da lô|facebook|phây)'),
  ],
  CRED_CARD_SECRET: [
    TK(TR + '(?:chụp|gửi|đọc|quay)' + SA + G(12) + '(?:hai mặt (?:cái )?thẻ|mặt sau (?:cái )?thẻ|số (?:trên|ở|in trên) thẻ|số thẻ)'),
    TK(TR + '(?:ba số|3 số)' + SA + G(6) + TR + '(?:phía sau|đằng sau|mặt sau|sau lưng)' + SA),
    TK(TR + 'đòi' + SA + G(6) + 'số thẻ'),
  ],
  CRED_ID_BIOMETRIC_DOCS: [
    TK(DOI + G(40) + TR + '(?:đọc|chụp|gửi|quay)' + SA + G(14) + '(?:căn cước|chứng minh|cccd)'),
  ],
  DEV_INSTALL_APK_UNKNOWN: [
    TK(TR + '(?:cài|tải|bấm|mở)' + SA + G(14) + '(?:tệp|file|phai|ứng dụng|app|áp|phần mềm)' + G(12) + TR + '(?:nó|họ|ổng|bả|người ta|bên đó|bên kia|cậu ấy|cô ấy|anh ta)\\s+(?:gửi|gởi|đưa|cho)' + SA),
    TK(TR + 'tắt' + SA + G(12) + '(?:cảnh báo|bảo vệ|chặn)' + G(30) + TR + '(?:cài|tải)' + SA),
  ],
  DEV_SIM_SWAP_ESIM: [
    TK(TR + '(?:soạn|nhắn|bấm)' + SA + G(20) + '(?:chuyển|đổi|nâng cấp|lên đời)\\s+(?:cái\\s+)?sim' + SA),
  ],
  WEB_QR_TO_LOGIN_PAYMENT: [
    TK(TR + 'quét' + SA + G(10) + '(?:mã|hình vuông|ô vuông|ô đen|cái vuông|hình đen)' + G(60) + TR + '(?:đăng nhập|nhập|đóng|trả tiền|nộp|chuyển|đòi)' + SA),
    TK('(?:ô|hình|cái)\\s+(?:vuông|đen trắng)' + G(20) + TR + 'quét' + SA + G(40) + TR + '(?:đăng nhập|nhập|đóng|trả|nộp|chuyển|đòi)' + SA),
    TK('mã vuông' + G(20) + TR + 'quét' + SA),
  ],
  MAN_SECRECY: [
    TK(TR + '(?:đừng|không được|cấm|khỏi|chớ)\\s*(?:có\\s*)?(?:kể|nói|cho|hé|để)' + SA + G(16) + TR + '(?:tụi nhỏ|con cháu|mấy đứa|ông nhà|bà nhà|vợ|chồng|con|ai|hàng xóm|người nhà|gia đình)' + SA + '(?!\\s+(?:ăn|uống|chơi))'),
    TK('(?:nhân viên|ngân hàng|người ta|ai)' + G(8) + TR + 'hỏi (?:thì|cứ|là)' + SA + G(8) + TR + '(?:bảo|nói|biểu|khai)' + SA),
    TK('đừng nói (?:chi|gì|với ai)' + G(14) + '(?:cuộc gọi|chuyện này|vụ này)'),
  ],
  MAN_COVER_STORY: [
    TK('(?:nhân viên|ngân hàng)' + G(8) + TR + 'hỏi (?:thì|cứ|là)' + SA + G(8) + TR + '(?:bảo|nói|biểu|khai)' + SA),
    TK(TR + '(?:con|cháu|em|anh|ảnh|anh ấy|nó|bạn|ổng)' + SA + G(10) + '(?:đang kẹt|bị kẹt|kẹt tiền|bị giữ|bị giam|lỡ làm hư|đụng xe|tông xe|gây tai nạn|mất ví|hư máy)'),
    TK('(?:hình|tiếng|giọng|mặt)' + G(10) + TR + '(?:giật|méo|nhoè|nhòe|đơ|rè|khàn|lạ)' + SA + G(60) + TR + '(?:chuyển|tiền|mượn)' + SA),
    TK('(?:giữ hộ chiếu|kẹt ở (?:cảng|sân bay|hải quan|cửa khẩu))'),
  ],
  MAN_ISOLATION: [
    TK(TR + '(?:vô|vào|ra|lên)' + SA + G(8) + '(?:buồng|phòng|gác)' + G(16) + TR + '(?:đóng|khoá|khóa|chốt)\\s+cửa' + G(60) + TR + '(?:máy|nói|biết|nghe|gọi)' + SA),
  ],
  MAN_KEEP_CALL_ACTIVE: [
    TK(TR + '(?:để máy suốt|giữ máy|mở máy hoài|không (?:cho|được) (?:tắt|cúp)|cấm (?:tắt|cúp))' + SA),
  ],
  MAN_URGENCY: [
    TK(TR + '(?:chuyển|đóng|nộp|nạp|gửi|trả|làm|cài|bấm|đọc)' + SA + G(40) + TR + '(?:liền(?! (?:hệ|he|lạc|lac|quan|tục|tuc|kết|ket)(?![a-zà-ỹ]))|ngay(?!\\s*\\d{1,2}[\\/.-]\\d)|gấp|lẹ (?:đi|lên)|lập tức|trong (?:sáng|chiều|tối|đêm) nay|trong hôm nay|liền hôm nay|trước (?:' + SO_CHU + '|\\d+)\\s*(?:giờ|h))' + SA),
    TK(TR + '(?:không là|không thì|kẻo|coi chừng)' + SA + G(20) + TR + '(?:mất|bị|cắt|khoá|khóa|hết|phạt)' + SA),
    TK(TR + '(?:nó|họ|ổng|bả|cô ta|cậu ấy|người ta)' + SA + G(20) + TR + '(?:hối|giục|thúc)' + SA),
  ],
  MAN_FEAR_THREAT: [
    TK(TR + '(?:không|kẻo|coi chừng|dọa|doạ|hăm)' + SA + G(24) + '(?:báo công an|bắt (?:tui|tôi|bác|má|mẹ|bà|ông|giam)|đi tù|ở tù|gặp hoạ|gặp họa|gặp nạn|cắt điện|cắt nước|cắt sóng|cụt chân|biến chứng|khoá sổ|khóa sổ|mất hết tiền|tối thui)'),
    TK('chuyên án' + SA + '(?: mật)?'),
    TK(TR + '(?:hù|doạ|dọa|hăm|nạt)' + SA + G(30) + TR + '(?:bắt|tù|toà|tòa|khoá|khóa|cắt|phạt|công an|mất|đăng|đánh|giết|chết)' + SA),
    TK('(?:dính|liên quan|đứng tên)' + G(20) + '(?:ma tu[ýy]|rửa tiền|vụ án|đường dây|nợ xấu)'),
  ],
  MAN_HEALTH_MIRACLE_CLAIM: [
    TK('thuốc' + G(50) + TR + '(?:độc|hại|bỏ)' + SA + G(40) + '(?:mua|dùng)' + G(14) + '(?:liệu trình|thuốc của|gói)'),
    TK('(?:hết hẳn|dứt điểm|khỏi hẳn|hết liền|khỏi mổ|khỏi uống thuốc|trị dứt)' + G(80) + TR + '(?:mua|đặt|chuyển|đóng|triệu)' + SA),
  ],
  ID_AUTHORITY_IMPERSONATION: [
    TK(KHONG_DAI + TR + '(?:xưng|tự xưng|nói|bảo|gọi|nhận)' + SA + G(16) + TR + '(?:công an|điều tra viên|cán bộ|viện kiểm sát|toà án|tòa án|cảnh sát)' + SA + '(?! phường (?:mời|hẹn|dán))'),
    TK('chuyên án mật'),
  ],
  ID_TAX_BENEFIT_IMPERSONATION: [
    TK('(?:hồ sơ hưu trí|lương hưu|sổ hưu|thẻ người cao tuổi|trợ cấp|truy lĩnh|bộ y tế|bảo hiểm (?:xã hội|y tế))' + G(80) + TR + '(?:nộp|đóng|đọc|chuyển|nhập|quét)' + SA + G(30) + '(?:' + TIEN_NOI + '|' + TR + '(?:mã|phí|lệ phí|thuế|căn cước|số dư|tiền)' + SA + ')'),
  ],
  ID_BANK_IMPERSONATION: [
    TK(TR + '(?:nâng hạn mức|mở khoá thẻ|mở khóa thẻ|huỷ thẻ|hủy thẻ|hoàn phí thẻ|nâng hạng thẻ)' + SA),
    TK('thẻ (?:của )?(?:tui|tôi|cô|bác|bà|ông|chú|má|mẹ|dì)' + G(10) + TR + '(?:vừa|mới|bị)' + SA + G(6) + TR + '(?:quẹt|quét|trừ|cà)' + SA),
  ],
  ID_FAMILY_IMPERSONATION: [
    TK(TR + '(?:con|cháu)' + SA + G(24) + '(?:khóc|vi đê ô|video|số lạ|số mới|máy bạn|giọng)' + G(80) + TR + '(?:mượn|chuyển|cho con|cho cháu|cần)' + SA + G(20) + '(?:' + TIEN_NOI + '|' + TR + 'tiền' + SA + ')'),
  ],
  ID_UTILITY_IMPERSONATION: [
    TK(TR + '(?:trả tiền điện|đóng tiền điện|cắt điện|cắt nước|nhà mạng (?:gọi|nói|nhắn|bảo))' + SA),
  ],
  ID_EMPLOYER_JOB_IMPERSONATION: [
    TK('(?:xâu|gấp phong bì|dán (?:bao|tem)|làm (?:thêm )?tại nhà|kiếm thêm|đi (?:hàn|nhật|đài loan|úc|đức) làm|xuất khẩu lao động)' + G(100) + TR + '(?:đóng|nộp|đặt|cọc|chuyển)' + SA),
  ],
  OFF_TASK_PREPAY: [
    TK('(?:đơn ảo|đặt đơn|chốt đơn|làm nhiệm vụ|làm tới đơn|giật đơn)' + G(100) + TR + '(?:nạp|bù|đóng|chuyển|ứng)' + SA),
  ],
  OFF_INVESTMENT_GUARANTEE: [
    TK('(?:mã' + G(6) + 'nội bộ|chắc thắng|chắc ăn|lời chắc|ăn chắc|không lỗ được)' ),
  ],
  OFF_ROMANCE_EMERGENCY: [
    TK('quen (?:qua |trên |ở )?(?:mạng|phây|facebook|zalo|da lô|tik ?tok|app)' + G(140) + TR + '(?:tiền|vay|đóng|chuyển|phí|mượn)' + SA),
  ],
  OFF_PRIZE_GIFT: [
    TK(TR + '(?:trúng thưởng|trúng (?:xe|vàng|giải)|phát quà|tặng quà|gửi quà|được bồi thường|bồi thường cho|được truy lĩnh|giờ hoàn lại|hoàn lại tiền|được hoàn)' + SA + G(120) + TR + '(?:nộp|đóng|nạp|chuyển|đọc|nhập|gõ|đăng nhập|quét|mua)' + SA + '(?!\\s+trước cước)'),
  ],
};

for (const [id, list] of Object.entries(EXPANSIONS_2026_W11)) {
  pack.directPatterns[id] = [...(pack.directPatterns[id] || []), ...list];
}

/**
 * ══════ KHỐI W12 — TIN CỦA NGƯỜI GỬI, CÁCH NÓI VÒNG (rule 1.9.0, 23/12/2026) ══════
 * Viết theo ý đồ, mỗi mục một nhóm động từ + một nhóm đối tượng. Soạn từ NỬA LUYỆN.
 */
const HAN_GIO = '(?:trước \\\d+\\\s*(?:h|giờ)|trong \\\d+\\\s*(?:phút|giờ|h)' + SA + '|(?:sáng|trưa|chiều|tối|đêm) nay|hôm nay|ngay)';
const TT = (p) => ({ ...TK(p), toanTin: true });
const TTF = (p) => ({ ...TF(p), toanTin: true });
const EXPANSIONS_2026_W12 = {
  FIN_TRANSFER_REQUEST: [
    TK(TR + '(?:gửi|chuyển|đóng|nộp|ck|ứng|gom)' + SA + G(30) + '(?:' + TIEN_NOI + '|' + TR + '(?:tiền|sổ tiết kiệm|lễ|cọc|phí|thuế)' + SA + ')' + G(50) + TR + '(?:vào|qua|sang|cho)' + SA + G(16) + TR + '(?:số|tk|stk|tài khoản|ví|họ|cô|anh)' + SA),
    TK('(?<!(?:đã|vừa|mới|được) )' + TR + '(?:chuyển|gửi|đóng|nộp)' + SA + G(10) + TR + '(?:vào|qua|sang)' + SA + G(10) + TR + '(?:số|tk|stk|tài khoản)' + SA),
    TK(TR + '(?:không|chưa)' + SA + G(8) + TR + '(?:chuyển|gửi|trả)' + SA + G(6) + TIEN_NOI + G(12) + TR + 'thì' + SA),
    TK('(?:chỉ nhận|bắt buộc|vui lòng)' + G(10) + '(?:chuyển khoản|ck|thanh toán)' + G(6) + '(?:trước(?!\\s*(?:ngày|hạn|khi|\\d))|full|đủ|100%)'),
    TK(TR + '(?:ck|chuyển khoản|thanh toán)' + SA + G(4) + '(?:full|trước(?!\\s*(?:ngày|hạn|khi|\\d))|100%)'),
    TK(TR + '(?:đóng|nộp)' + SA + G(4) + TR + '(?:phạt|thuế|lệ phí)' + SA + G(12) + TR + '(?:tại|qua|ở)' + SA + G(6) + '(?:[a-z0-9-]+\\\.[a-z]|link|đường)'),
  ],
  OFF_ADVANCE_FEE: [
    TF('(?:chỉ nhận chuyển khoản trước|không (?:nhận|hỗ trợ) (?:trả|thanh toán) (?:tại|khi)|không (?:được )?(?:kiểm|xem) hàng|phí kiểm hàng|không (?:nhận )?cod)'),
    TF('(?:chuyển khoản|ck|thanh toán|cọc)' + G(10) + '(?:full|100%|trước)' + G(60) + TR + '(?:mới|để)' + SA + G(8) + TR + '(?:giữ|giao|gửi|xác nhận)' + SA),
    TF(TR + '(?:đóng|nộp)' + SA + G(6) + TR + '(?:thuế|phí|lệ phí)' + SA + G(50) + TR + '(?:là|thì|mới|để|sẽ)' + SA + G(14) + TR + '(?:giao|nhận|phát|giữ|lấy|rút)' + SA),
    TF(TR + '(?:nộp|đóng)' + SA + G(6) + '(?:lệ phí|phí|tiền)' + G(10) + TR + '(?:giữ hồ sơ|giữ suất|giữ chỗ|lấy số|xét duyệt|bảo đảm|giao lại)' + SA),
    TF(TR + 'phí' + SA + G(4) + '(?:lấy số|giữ hồ sơ|giữ suất|mở lệnh|xử lý hồ sơ)'),
    TF(TR + '(?:ứng|bỏ)' + SA + G(4) + 'vốn' + G(4) + TIEN_NOI + G(12) + TR + '(?:hoàn|nhận|lãi|về)' + SA),
  ],
  FIN_ORG_CLAIM_PERSONAL_ACCOUNT: [
    TT('(?:trường|lớp|resort|khách sạn|công ty|trung tâm|toà|tòa|cơ quan|bệnh viện|ban tổ chức|đơn vị)' + SA + '[^]{0,120}' + '(?:tài khoản|tk|stk|số)' + SA + G(4) + '(?:riêng|cá nhân)(?!\\s*của\\s+(?:anh|chị|bạn|bác|mình|quý|em|ông|bà)' + SA + ')' + SA),
  ],
  FIN_PROXY_PURCHASE: [
    TF(TR + '(?:đặt|mua|nhập|lấy)' + SA + G(8) + TR + '(?:hộ|giúp|giùm|dùm)' + SA + G(60) + TR + '(?:cọc|ứng|chuyển|trả|thanh toán)' + SA + G(24) + TR + '(?:họ|bên đó|bên kia|đại lý|công ty|xưởng|kho|nhà cung cấp)' + SA),
    TF(TR + '(?:nhập|lấy|mua|đặt)' + SA + G(20) + TR + '(?:từ|bên|của|qua)' + SA + G(10) + '(?:công ty|đại lý|xưởng|nhà cung cấp|bên)' + G(20) + '(?:giới thiệu|chỉ định|quen)' + G(20) + TR + '(?:chuyển|cọc|ứng|trả)' + SA),
    TTF('(?:suất|phần|bàn|thùng|chiếc|bình|cái)' + SA + '[^]{0,140}' + TR + '(?:ứng (?:trước|tạm|giúp|hộ)|trả (?:trước )?(?:hộ|giúp|giùm)|mua (?:hộ|giúp|giùm)|đặt (?:hộ|giúp|giùm))' + SA + '[^]{0,100}' + '(?:thanh toán (?:một thể|gộp|luôn|sau)|trả (?:gộp|luôn một|sau)|quyết toán|hoàn (?:lại|đủ)|kho bạc|kế toán)'),
  ],
  FIN_GIFT_CARD_PAYMENT: [
    TK(TR + 'mua' + SA + G(16) + 'thẻ (?:cào|điện thoại|game)' + G(40) + TR + '(?:cạo|chụp|gửi|đọc|nhắn)' + SA + G(12) + TR + '(?:mã|ảnh|số|seri)' + SA),
  ],
  FIN_ACCOUNT_OPENING_FOR_OTHERS: [
    TK('(?:thẻ|sim|tài khoản)' + G(16) + TR + '(?:cầm|giữ|dùng)\\\s+(?:hộ|giúp|giùm)' + SA),
    TK('tài khoản mới mở' + G(60) + TR + '(?:biếu|cho|trả|thưởng)' + SA),
  ],
  CRED_ID_BIOMETRIC_DOCS: [
    TK(TR + '(?:đưa|gửi|chụp|nói|đọc|cung cấp)' + SA + G(16) + '(?:căn cước|cccd|chứng minh)' + G(40) + '(?:chụp mặt|quay (?:cái )?mặt|khuôn mặt|chớp mắt|camera|đăng ký|mã pin)'),
    TK('(?:nhìn vào camera|chớp mắt|xoay (?:trái|phải|mặt)|quay mặt)' + G(60) + '(?:căn cước|cccd|lương hưu|ngân hàng|xác (?:minh|thực))'),
    TK(TR + '(?:nộp|đưa|gửi)' + SA + G(6) + 'hộ chiếu' + G(16) + TR + '(?:giữ|cầm)' + SA),
  ],
  CRED_PASSWORD_PIN: [
    TK('(?<!đăng )' + TR + '(?:nhập|điền|nói rõ|đọc|gõ)' + SA + G(40) + '(?<!(?:sai|quên|đổi) )' + TR + '(?:mã pin|pass|password|mật khẩu)' + SA),
  ],
  CRED_OTP_SHARE: [
    TK(TR + '(?:nhập|điền|đọc|nhap|dien)' + SA + G(30) + TR + '(?:và|với|cùng|kèm)\\\s*(?:mã )?otp' + SA),
  ],
  CRED_CARD_SECRET: [
    TK(TR + '(?:điền|nhập|cung cấp)' + SA + G(8) + 'thẻ (?:atm|ngân hàng|tín dụng|visa)' + G(12) + TR + '(?:và|với|kèm|cùng)' + SA),
  ],
  DEV_INSTALL_APK_UNKNOWN: [
    TF('(?:gửi|đưa)' + G(12) + '(?:file|tệp) cài' + G(40) + TR + '(?:bấm|cài|mở|cho phép)' + SA),
    TF('(?:cài|tải)' + G(16) + '(?:phần mềm|app|ứng dụng)' + G(16) + '(?:của bộ|của cơ quan|tôi (?:gửi|đọc)|em (?:gửi|đọc)|con gửi)'),
  ],
  DEV_ACCESSIBILITY_PERMISSION: [
    TK('(?:bật|cho phép|cấp|đồng ý)' + G(12) + TR + 'quyền' + SA + G(20) + '(?:đọc tin nhắn|trợ năng|điều khiển|nó hỏi|hiển thị đè|quản trị)'),
    TK('(?:bấm|nhấn) cho phép (?:hết|tất cả)'),
  ],
  WEB_QR_TO_LOGIN_PAYMENT: [
    TK('mã' + G(12) + '(?:mới dán|dán đè|đổi rồi|cũ' + G(14) + 'hỏng)' ),
  ],
  MAN_EXTORTION_MEDIA_THREAT: [
    TTF(TR + '(?:ảnh|clip|video|hình)' + SA + G(24) + '(?:ghép|nóng|webcam|nhạy cảm|của (?:ông|bà|anh|chị|mày|bạn))' + '[^]{0,120}' + TR + '(?:gửi|đăng|tung|lên|nhận)' + SA + G(24) + '(?:khắp|xóm|cơ quan|danh bạ|danh ba|bạn bè|gia đình|cả nhà|mạng|nhóm)'),
    TF('(?:không|khong)' + G(20) + TR + '(?:thì|thi)' + SA + G(30) + '(?:ảnh|clip|video)' + G(20) + '(?:lên|gửi|tới|khắp)' + G(20) + '(?:nhóm|cơ quan|xóm|gia đình|danh bạ)'),
    TTF('(?:co|có) (?:clip|video|anh|ảnh)' + G(8) + '(?:cua|của) (?:ong|ông|ba|bà|anh|chi|chị|may|mày|ban|bạn)' + '[^]{0,140}' + '(?:danh ba|danh bạ|ban be|bạn bè|gia dinh|gia đình|co quan|cơ quan)'),
  ],
  MAN_SECRECY: [
    TK(TR + '(?:giấu|chưa kể|đừng kể|không kể|đừng hỏi|không tiết lộ|không được hé|hé nửa lời|khỏi nói)' + SA + G(14) + TR + '(?:gia đình|người nhà|con cháu|bố mẹ|ba mẹ|bất kỳ ai|bất cứ ai|ai|vợ|chồng)' + SA),
    TK('(?:hé nửa lời|nói ra (?:là|sẽ) (?:mất linh|mất thiêng|hỏng|lộ)|kẻo lộ|giữ kín)'),
    TK('(?:ai|nhân viên|ngân hàng)' + G(8) + 'hỏi' + G(20) + TR + 'thì' + SA + G(6) + TR + '(?:bảo|nói|trả lời|khai)' + SA),
  ],
  MAN_COVER_STORY: [
    TK('(?:ai|nhân viên|ngân hàng)' + G(8) + 'hỏi' + G(20) + TR + 'thì' + SA + G(6) + TR + '(?:bảo|nói|trả lời|khai)' + SA),
    TK('nhân viên ngân hàng' + G(24) + '(?:đường dây|đồng phạm|câu kết|cấu kết|liên quan)'),
    TK('(?:đóng quân xa|không dùng được tài khoản|tiếp (?:khách|đối tác)' + G(10) + 'không nghe|trang cũ bị khoá|trang cũ bị khóa|bị lỗi thanh toán)'),
    TK('(?:nhắn|xin|nói)' + G(6) + '(?:ba mẹ|bố mẹ|gia đình)' + G(20) + TIEN_NOI + G(20) + 'nói là'),
  ],
  MAN_ISOLATION: [
    TK(TR + 'vào phòng (?:kín|riêng)'),
    TK('không (?:được )?nghe máy (?:người khác|ai|số khác)'),
    TK('(?:mua|dùng)' + G(6) + 'điện thoại mới' + G(60) + '(?:không tiết lộ|bí mật|một mình|cài)'),
  ],
  MAN_FEAR_THREAT: [
    TK('(?:tại ngoại|ký lệnh bắt|lệnh bắt|hộ chiếu giả|chất cấm|đường dây (?:rửa tiền|ma tu[ýy])|phòng chống ma tu[ýy]|liệu hồn)'),
    TK('(?:không|chưa)' + G(16) + TR + '(?:là|thì|sẽ)' + SA + G(6) + '(?:mất giá trị|mất hiệu lực|bị cấm thi|bị khoá|bị khóa|bị huỷ|bị hủy)'),
  ],
  MAN_URGENCY: [
    TK('(?:còn đúng|chỉ còn)\\\s*\\\d+\\\s*(?:suất|chỗ|phòng|vé|cặp|cái)'),
    TK('(?:để kịp|cho kịp)' + G(12) + '(?:nghiệm thu|phiên|chuyến|giờ|hạn)'),
  ],
  OFF_SPIRITUAL_FEE: [
    TTF('(?:hoá giải|hóa giải|giải hạn|giải nghiệp|trừ vong|cắt duyên|cúng giải|dâng sao|trục vong|giải vận|cầu siêu cho vong)' + '[^]{0,100}' + '(?:' + TIEN_NOI + '|' + TR + '(?:gửi lễ|tiền lễ|công đức|chuyển khoản)' + SA + ')'),
    TTF('(?:' + TIEN_NOI + '|' + TR + '(?:gửi lễ|tiền lễ|tiền công đức)' + SA + ')' + '[^]{0,80}' + '(?:hoá giải|hóa giải|giải hạn|giải nghiệp|trừ vong|dâng sao|trục vong|sao xấu|gặp hoạ|gặp họa)'),
    TTF('(?:vong theo|bị vong|có tang|hạn nặng|sao xấu|căn số)' + '[^]{0,120}' + '(?:' + TIEN_NOI + '|gửi lễ|tiền lễ)'),
  ],
  OFF_PRIZE_GIFT: [
    TK('(?:trúng|tặng)' + G(4) + '(?:xe|vàng|điện thoại|iphone|chuyến|tivi|tủ lạnh)' + G(80) + TR + '(?:đóng|nộp|phí|thuế)' + SA + '(?!\\s+(?:trước )?cước)'),
    TK('(?:biết trước|có số|bao trúng|chắc trúng|cho số)' + G(30) + '(?:giải|đề|lô|xổ số|đuôi)'),
    TK('phát quà' + G(100) + '(?:căn cước|tài khoản|chụp mặt)'),
  ],
  OFF_TASK_PREPAY: [
    TT('(?:bấm tim|thả tim|like|xem) (?:video|clip|bài)' + '[^]{0,120}' + TR + '(?:ứng|nạp|vốn|đơn)' + SA),
  ],
  OFF_ROMANCE_EMERGENCY: [
    TT('(?:đóng quân|công tác)' + G(10) + '(?:xa|nước ngoài|biên giới|đảo)' + '[^]{0,140}' + '(?:em|chị)' + G(8) + '(?:gửi|chuyển|cho anh)' + G(20) + '(?:tiền|' + TIEN_NOI + ')'),
    TK('(?:cả vốn lẫn tình|về cưới em|anh về trả em|bù đắp cho em)'),
  ],
  ID_AUTHORITY_IMPERSONATION: [
    TK('(?:đồng chí trực ban|trên bàn điều tra viên|hồ sơ' + G(16) + 'điều tra viên|yêu cầu công dân|đội phòng chống)'),
  ],
  ID_TAX_BENEFIT_IMPERSONATION: [
    TT('(?:cổng dịch vụ công|văn phòng đất đai|định danh mức 2|xác minh' + G(8) + 'còn sống|nhận lương hưu|phạt nguội|chặn đăng kiểm)' + '[^]{0,160}' + '(?:gửi|nhập|điền|bấm|đọc|nói rõ|cài|đóng|nộp)'),
  ],
  ID_DELIVERY_IMPERSONATION: [
    TK('(?:bưu điện đây|bưu cục|bưu phẩm đứng tên|kiện hàng của bạn|buu cuc)'),
  ],
  ID_EMPLOYER_JOB_IMPERSONATION: [
    TTF('(?:campuchia|lào(?! (?:động|dong)(?![a-zà-ỹ]))|myanmar|tam giác vàng|tiểu ngạch)' + '[^]{0,160}' + '(?:lương|bao ăn|tuyển|việc)'),
    TTF(TR + 'tuyển' + SA + '[^]{0,60}' + '(?:campuchia|lào(?! (?:động|dong)(?![a-zà-ỹ]))|myanmar|tiểu ngạch)'),
  ],
};
for (const khoi of [EXPANSIONS_2026_W12]) for (const [id, list] of Object.entries(khoi)) {
  pack.directPatterns[id] = [...(pack.directPatterns[id] || []), ...list];
}

// Khối W13 (rule 2.0.0): tin mồi, mẫu ghép ý. Nằm ở tệp riêng cho dễ đọc.
for (const tep of [require('./vi-VN-moi-nhu'), require('./vi-VN-ba-phan'), require('./vi-VN-loi-doi-thuong'), require('./vi-VN-kich-ban-2026'), require('./vi-VN-kich-ban-2027'), require('./vi-VN-ba-nam'), require('./vi-VN-bo-sot')]) for (const [id, list] of Object.entries(tep.DIRECT)) {
  pack.directPatterns[id] = [...(pack.directPatterns[id] || []), ...list];
}

module.exports = pack;
