'use strict';
/**
 * Phiên bản của từng tầng, để mọi con số eval truy ngược được về đúng bản đã đo.
 *
 * §2B.6: "Report phải in: commit SHA · analysis_version · model · prompt ·
 * registry · rule · dataset version · confusion matrix. THIẾU METADATA THÌ SỐ
 * LIỆU KHÔNG ĐƯỢC DÙNG TRÊN SLIDE."
 *
 * Đổi trọng số / cue bank / ngưỡng ⇒ TĂNG version tương ứng trong cùng commit.
 */
module.exports = {
  ANALYSIS_VERSION: '1.0.0',
  REGISTRY_VERSION: '1.7.0',   // 58 tín hiệu Phụ lục A + MAN_ANALYZER_INJECTION (5/9)
                               // 1.1.0 (24/9/2026): 63 — thêm FIN_MISTAKEN_TRANSFER_REDIRECT,
                               //   FIN_ACCOUNT_OPENING_FOR_OTHERS, CRED_ID_BIOMETRIC_DOCS,
                               //   DEV_SIM_SWAP_ESIM (người dùng duyệt)
                               // 1.2.0 (24/9/2026): 64 — thêm MAN_HEALTH_MIRACLE_CLAIM
                               // 1.3.0 (23/12/2026): 67 — thêm MAN_STRANGER_DEMAND, FIN_PROXY_PURCHASE,
                               //   OFF_SPIRITUAL_FEE; cả ba `direct-only`, KHÔNG vào lời nhắc AI
                               // 1.4.0 (23/12/2026): 73 — thêm sáu tín hiệu mồi (WEB_LINK_LURE, MAN_TOO_GOOD_OFFER,
                               //   MAN_COLD_APPROACH, FIN_UNORDERED_PARCEL, FIN_RECEIPT_SCREENSHOT, FIN_CHARITY_PLEA)
                               // 1.5.0 (28/12/2026): 77 — thêm DEV_NFC_CARD_TAP, FIN_SPLIT_TRANSFER_EVASION,
                               //   WEB_BITB_OR_OAUTH_SPOOF, ID_FORGED_LEGAL_DOC; cả bốn `direct-only`, lời nhắc AI không đổi
                               // 1.6.0 (28/12/2026): 89 — thêm FIN_PYRAMID_RECRUIT, FIN_PAY_TO_WITHDRAW, FIN_FRIEND_LOAN,
                               //   FIN_DEPOSIT_UNSEEN, CRED_WALLET_SEED, MAN_DEBT_SHAMING, MAN_REMOTE_OFFICIAL,
                               //   MAN_CANCEL_CHARGE_LURE, MAN_DISCOURAGE_CHECK, MAN_SPIRITUAL_PRESSURE,
                               //   WEB_GAMBLING_LURE, WEB_OBFUSCATED_TEXT; tất cả `direct-only`, lời nhắc AI không đổi
                               // 1.7.0 (29/12/2026): 90 — thêm MAN_SCAM_LIKE_WORDING, chỉ `quet-lan-hai.js` bật, không vào ra-đa cộng đồng
  RULE_VERSION: '4.2.0',       // cap nhóm + 38 cộng hưởng + 1 suy ra + 20/45/69, Phụ lục B
                               // 4.2.0 (30/12/2026): bốn kiểu lấy từ tin nhắn thật còn lọt (đòi nợ kèm link rút gọn, rao làm bằng, xưng cơ quan rồi
                               //   nói "không phải lừa đảo", mồi nhận tiền trên tên miền lạ); bớt báo oan lời cảnh báo nói hậu quả và lời dặn ở trợ lý
                               //   nghe máy; khung chuyện kể đòi ranh giới chữ (từng khớp giữa chữ ở tin không dấu). Ngưỡng, trần, chốt chặn không đổi.
                               // 4.1.0 (30/12/2026): bảng ý thêm chín ý và bảy dòng ghép cho kiểu dẫn dắt qua điện thoại. Chỉ THÊM tín hiệu;
                               //   danh sách 90 mã, trọng số, ngưỡng, trần, tổ hợp, chốt chặn không đổi. Câu xin mã mượn lời cảnh báo
                               //   làm mở đầu không còn được coi là bài cảnh báo (`context-builder.js`, `viTriXinBiMat`).
                               // 4.0.0 (29/12/2026): lớp quét thứ hai, `quet-lan-hai.js`: mô hình thống kê nhỏ học từ kho mẫu đã mở, chỉ được hỏi khi mọi lớp
                               //   khác im, chỉ nâng lên Nghi ngờ. Ngưỡng 20/45, trần 69, 10 chốt chặn, trọng số cũ không đổi.
                               // 3.9.0 (29/12/2026): bảng ý thêm 13 nhóm ý và 24 dòng ghép: vay đòi phí, làm chui, doạ tung ảnh, đa cấp, mẫu nhí, chuyển nhầm…
                               // 3.8.0 (29/12/2026): `bang-y-viet.js` ghép các Ý đứng gần nhau trong tin tiếng Việt thay vì dò câu.
                               //   Chỉ THÊM tín hiệu; danh sách 89 mã, trọng số, ngưỡng, tổ hợp, chốt chặn không đổi.
                               // 3.7.0 (28/12/2026): bớt bỏ sót. `vi-VN-bo-sot.js` thêm mẫu cho tin lừa tiếng Việt còn im; `tieng-nuoc-ngoai.js`
                               //   đọc sơ lược mười thứ tiếng theo bảng ý (Trung, Hàn, Nhật, Thái, Khmer, Nga, Tây Ban Nha, Pháp, Đức, Indonesia/Malay)
                               //   và lưới thêm một lượt cho tiếng Anh. Tin nước ngoài mà lượt đó không có AI thì khai `tin_tieng_nuoc_ngoai`.
                               //   Chỉ THÊM tín hiệu; danh sách 89 mã, trọng số, ngưỡng, tổ hợp, chốt chặn không đổi.
                               // 3.6.0 (28/12/2026): đọc đúng tin gõ KHÔNG DẤU. Bảng `doc-dung-dau.json` cho biết chữ nào
                               //   chắc chắn đọc kiểu nào khi đứng cạnh chữ kia, nên "bua truoc" thôi thành "bùa"; mẫu chỉ
                               //   chạy trên chữ có dấu nay soi được cả tin không dấu. Thêm khung "hom qua", "nam ngoai"
                               //   (chặt hơn bản có dấu). Bộ kín bỏ dấu: lành bị báo 52 → 44/823, lừa lọt 150 → 151/615.
                               //   Trọng số, ngưỡng, chốt chặn không đổi. Thêm ba mẫu mời bấm link lạ.
                               // 3.5.0 (28/12/2026): thêm mười hai tín hiệu chỉ luật bật (`vi-VN-ba-nam.js`, `en-US-ba-nam.js`,
                               //   `chu-roi.js`), mỗi mã một mình chỉ tới Nghi ngờ. Lời gọi "mẹ / bố" sau câu cảnh báo cũng là
                               //   lệnh. Vế cấm "chớ" không còn bị đọc thành "cho" trên tin không dấu. Tổ hợp đòi chuyển tiền nhận
                               //   thêm FIN_PAY_TO_WITHDRAW. Trọng số cũ, ngưỡng, trần nhóm, 10 chốt chặn giữ nguyên.
                               // 3.4.0 (28/12/2026): bỏ lượt khớp đọc nhầm ý (`khop-nham.js`): người nhắn tự trả, việc đã trả xong, cú pháp
                               //   soạn tin tới đầu số ngắn, "nhà bếp"; "gần đây" không còn bị đọc thành "ấn đây". Không đổi trọng số, ngưỡng.
                               // 3.3.0 (28/12/2026): bớt báo oan. Không khớp giữa từ ("khuyến" ≠ "huỷ"), bản đọc OCR không được phá vế
                               //   loại trừ, tin nửa dấu nửa không vẫn khớp, bỏ riêng câu cảnh báo của cơ quan và câu chỉ báo tin.
                               //   Không đổi trọng số, ngưỡng, tổ hợp, chốt chặn, danh sách tín hiệu.
                               // 3.2.0 (28/12/2026): thêm mẫu câu cho tám thủ đoạn mà 43 tin mới soạn cho thấy luật còn im (quét mã
                               //   để "nhận hoàn tiền", người mua ở xa gửi link, vào chỗ kín gặp "cán bộ", góp quỹ rủ thêm người,
                               //   thẻ quà gọi tên hãng…). Không đổi trọng số, ngưỡng, tổ hợp, chốt chặn, danh sách tín hiệu.
                               // 3.1.0 (28/12/2026): BẰNG CHỨNG NGOÀI CHỮ. Tên miền dựng trên nền dùng chung và giả thương hiệu trong
                               //   đường dẫn, mã QR dẫn sang trang đăng nhập, tệp PDF (`pdf-forensics.js`). Không đổi trọng số,
                               //   ngưỡng, tổ hợp, chốt chặn, danh sách 77 tín hiệu.
                               // 3.0.0 (28/12/2026): năm thủ đoạn 2027 (`vi-VN-kich-ban-2027.js`, `en-US-kich-ban-2027.js`): áp thẻ NFC,
                               //   chia nhỏ né chờ 24 giờ, điều khiển từ xa, lệnh bắt giả, ví tiền mã hoá; nối bong bóng Zalo bị xé.
                               //   Mở rộng ĐIỀU KIỆN của CO-02 và CO-08, vẫn đúng 10 chốt chặn; trọng số cũ, ngưỡng, cap không đổi.
                               //   14.710 tin: 0 tin lên mức, 1 tin nhà mạng thật hết bị báo oan. Bộ 50 tin mới: 32 → 48 đạt.
                               // 2.4.0 (28/12/2026): ba luồng đọc (`ba-luong.js`): chữ giấu, chữ đọc ngược, chữ giả hình;
                               //   mười kịch bản 2025–2026 (`vi-VN-kich-ban-2026.js`); dòng ngắt mềm của ảnh chụp không còn
                               //   cắt đôi câu "đừng / đọc mã"; AI trả lời sai lược đồ thì tối thiểu Nghi ngờ. Không đổi
                               //   trọng số, ngưỡng, tổ hợp, chốt chặn, danh sách 73 tín hiệu.
                               //   12.157 tin: 9 tin đổi mức, cả 9 đều LÊN và đều là tin lừa hoặc nghi ngờ; 0 tin lành bị nâng.
                               // 2.3.0 (27/12/2026): VN-Canon v1 (`vn-canon.js`): lượt khớp THÊM cho ký tự thay chữ, teencode, giọng
                               //   ba miền; phép hợp mức luật ⊔ AI (`hop-muc.js`). Không đổi trọng số, ngưỡng, tổ hợp, chốt chặn.
                               //   14.664 tin (gồm bộ SMS công khai): 3 tin đổi mức, cả 3 đúng nhãn vàng, 0 tin lành bị nâng.
                               // 2.2.0 (23/12/2026): BỚT BÁO OAN. Xét bối cảnh lành của cả tin (`loi-ke-lanh.js`), sửa khớp nhầm giữa chữ ("ngày"/"ngay", "liên hệ"/"liền").
                               // 2.1.0 (23/12/2026): KHUNG BA PHẦN (khối W14: ai xưng · cớ gì · đòi gì), "đóng trước để được
                               // nhận", 5 cộng hưởng, thu hẹp mẫu đọc nhầm tin nhà mạng và tin mã OTP.
                               // 2.0.0 (23/12/2026): TIN MỒI. Khối W13 kiểu mẫu ghép ý (`cung`/`khong`/`canLink`), sáu tín
                               //   hiệu 20 điểm (một mình chỉ tới Nghi ngờ), sáu họ mới, +4 tổ hợp (bait+transfer, transfer+secrecy+pressure,
                               //   linklure+credential, giftcard+pressure). Tiếng Việt không dấu có chữ "can/the" không còn
                               //   bị coi là tiếng Anh. "nhà mạng không gọi điện yêu cầu đọc mã" không còn bị đếm là lời đòi.
                               //   Không đổi ngưỡng, trần, chốt chặn. Số đo: eval/g4-12-2026/README.md.
                               // 1.9.0 (23/12/2026): đọc LỜI BÁC KỂ LẠI (khối W11: "nó biểu má…", số tiền bằng chữ,
                               //   tiếng miền Nam) và cách nói vòng (W12); +3 tín hiệu chỉ luật bật; +2 tổ hợp
                               //   strangerdemand+credential / +transfer. Không đổi ngưỡng, trần, chốt chặn.
                               //   Số đo nửa chưa đọc: xem eval/luyen-12-2026/README.md.
                               // 1.8.0 (23/12/2026), người dùng duyệt: "bản đọc liền" — khớp thêm một lượt trên chữ
                               //   đã nối dòng ngắt giữa câu, gỡ dấu chen, tách chữ dính (chỉ THÊM tín hiệu);
                               //   tổ hợp authority+cutoff ("bắt cóc online" chưa đòi tiền); hoKichBan gọi tên
                               //   theo thủ đoạn khi tin không xưng danh ai. Không đổi trọng số, ngưỡng, chốt chặn.
                               // 1.7.0 (23/12/2026): khối W10 viết theo cấu trúc câu (vi-VN@1.7.0, en-US), sửa mẫu khớp nhầm
                               //   giữa từ (vinaPHIm, viNAPhone, bảo mật, bảo trì, security deposit khi trả nhà).
                               //   Không đổi trọng số, ngưỡng, tổ hợp, chốt chặn. Bộ mù eval/kiem-mu: 36 → 38/90;
                               //   kiem-moi và doi-chung đã bị đọc khi sửa nên là bộ hồi quy. Regex biên dịch một lần.
                               // 1.6.14 (19/12/2026): Wave 9 — sửa "báo" khớp nhầm "bảo vệ" (CRED_OTP_SHARE),
                               //   hàng rào cảnh báo chéo đoạn (chỉ tắt khi không có lệnh đòi/URL ở mọi đoạn),
                               //   không cắt câu ở đuôi tệp (.apk/.exe/...) và TLD (.xyz/.top/...),
                               //   mở rộng EXPANSIONS_2026_W9_REAL (vi-VN có dấu chuẩn + en-US, url-analyzer),
                               //   đồng bộ Tầng 0 (bo-luat-mac-dinh.json) & Bloom 3 bên lên 2026.12.19+9 (11.590 prefix).
                               // 1.6.13 (19/12/2026): ranh giới từ cho "để" và "(?<!người )nhắn", "(?<!được )ứng trước" —
                               //   tin OTP giao dịch thật của ngân hàng ("…den TK Nguoi nhan…") không còn lên CAO.
                               // 1.6.12 (26/11/2026): mở rộng từ crawl 35 nhóm Facebook chống lừa đảo (vi-VN@1.3.5) —
                               //   "card điện thoại", "mua hàng ảo / đặt thêm đơn hàng để rút", "thu hồi vốn bị treo",
                               //   "chỉ cho chỗ lấy lại tiền", "đóng phí thông quan nhận quà".
                               // 1.6.11 (26/11/2026): mở rộng trichUrlChiTiet nhận tên miền sát dấu ':' (:govdichvucongvn.com);
                               //   bổ sung mẫu vi-VN@1.3.4 từ thu thập Facebook qua Chrome Debug (cài app qua file gửi kèm,
                               //   cán bộ xã/địa chính đòi cập nhật VNeID, nạp tiền đặt đơn hàng hoa hồng, đóng phí xác minh nâng cấp rút vốn).
                               // 1.6.10 (26/11/2026): sửa parity VI↔EN cho đóng phí giao lại vào STK (vi-VN)
                               //   và các mẫu EN đa câu sai STK/cú pháp, chuyên viên hỗ trợ tài chính, shipper thu thêm cước (en-US).
                               // 1.6.9 (26/11/2026): bổ sung shortener surl.vn + thương hiệu vietpost/facebook/apple/icloud
                               //   trong url-analyzer.js; mẫu vi-VN/en-US cho shipper thu cước 35k, sai STK/cú pháp chuyển
                               //   tiền đối ứng, Find My/Apple ID, tuyển dụng dự án hợp tác, cháy phòng & gói AI livestream.
                               // 1.6.8 (26/11/2026): mở rộng mẫu cấu trúc từ tin thật `eval/bao-chi` (phạt nguội
                               //   giao thông, vay online thu phí làm hồ sơ/bảo hiểm khoản vay, điện lực báo dùng
                               //   điện cao bất thường + bấm phím, thu hồi tiền sàn đầu tư, nhiệm vụ like & share).
                               // 1.6.7 (26/11/2026): chuẩn hoá kiểm chứng trích dẫn nối bằng "..." (đúng thứ tự,
                               //   nguyên văn bản gốc), mở rộng khung cảnh báo "có số lạ gọi xưng là" và mẫu cấu
                               //   trúc hủy phí tự động qua link / cọc giữ chỗ / gia công tại nhà / chống tiêm lệnh.
                               // 1.6.6 (26/11/2026): mở rộng mẫu cố định thủ đoạn 2026 (vi-VN + en-US)
                               //   và bổ sung khung cảnh báo cộng đồng / kể lại chuyện đã qua có lối thoát
                               //   lệnh trực tiếp trong context-builder.js. Không đổi trọng số, ngưỡng, tổ hợp.
                               // 1.6.5 (21/11/2026): mẫu cố định từ bộ `eval/bao-chi` (31 tin lừa có thật
                               //   do báo chí trích) — phạt nguội, "nếu không phải bạn thì bấm link"/link
                               //   đổi mật khẩu, huỷ dịch vụ (nhận cả https://, www), doạ mất lương hưu,
                               //   "trong 3 giờ". Bộ kiểm dấu bỏ qua chỗ che "[…]". Không đổi trọng số,
                               //   ngưỡng, tổ hợp. vi-VN@1.3.1. Bộ bao-chi từ nay là bộ hồi quy.
                               // 1.6.4 (30/10/2026): mẫu cố định cho kịch bản 2026 bộ chính còn mỏng —
                               //   nhập OTP trên link, nạp số có dấu ngăn nghìn, nộp lệ phí qua link,
                               //   doạ "sắp bị khoá/đình chỉ" tài khoản định danh/SIM/ví, giả con ở đồn
                               //   công an, dụ đầu tư "nội bộ"/bot AI. Không đổi trọng số, ngưỡng, tổ hợp.
                               //   Bộ chính 571 + bộ ChatGPT 153: 0 mẫu lành đổi mức. vi-VN@1.3.0.
                               //   Cùng bản: khung "có hiện tượng giả danh…" (bài dặn của cơ quan), bộ bắt phủ
                               //   định nhìn qua "yêu cầu/đòi/hỏi", "nếu … không" có chữ chen giữa, "cứ" trong
                               //   LENH_TRUC_TIEP (vá câu thần chú "không yêu cầu…, bác cứ gửi…"), mượn/thuê
                               //   căn cước, nhắc nợ giả. 860 mẫu: 0 tin lành bị nâng.
                               // 1.6.3 (25/9/2026): hai mẫu 1.6.2 có bản tiếng Anh (en-US@1.1.1).
                               //   Bộ cũ, bộ ChatGPT, 30 ca tấn công và mô phỏng gộp AI: 0 mẫu đổi mức.
                               // 1.6.2 (24/9/2026): lời bác KỂ LẠI trong trợ lý — "ngân hàng
                               //   bảo chuyển tiền", "không (thì) tài khoản bị khoá". Hai bộ
                               //   mẫu không mẫu lành nào đổi mức. vi-VN@1.2.1.
                               // 1.6.1 (25/9/2026): mẫu cố định cho tín hiệu AI "lúc có lúc
                               //   không" (so 3 lượt AI, temperature 0 vẫn dao động): thanh
                               //   toán vào TK/link/số tiền, bổ sung vốn, tiền mặt, đăng nhập
                               //   qua [link], cập nhật số thẻ, đọc code, doạ khoá, lãi theo
                               //   tháng, QR → đăng nhập/nhận tiền. vi-VN@1.2.0, en-US@1.1.0.
                               // 1.6.0 (25/9/2026): CO-01 mở rộng — đòi ĐƯA mã/PIN/thẻ
                               //   cho người khác tự nó là chốt chặn (vẫn 10 chốt chặn);
                               //   4 tổ hợp injection+action, qr+pressure, credential+offer,
                               //   mistakenredirect+transfer; thẻ quà tặng vào FIN_CHUYEN_MANH;
                               //   khung thông báo và cụm tắt (suppressors) có lối thoát khi
                               //   có lệnh trực tiếp phía sau.
                               // 1.4.0 (24/9/2026): thêm task-or-investment+transfer,
                               //   withdrawfee+offer, thirdpartyemergency+transfer,
                               //   fear+isolation+transfer; suy ra prize+advancefee→transfer.
                               //   Cùng commit: khung cảnh báo "không yêu cầu", gỡ che ký tự,
                               //   scope khong_canh_bao, "nếu không" không phải phủ định.
                               // 1.5.0 (24/9/2026): khung tường thuật ("đối tượng", "chiếm đoạt",
                               //   viết tắt tên "bà L."), "tại cổng" ≠ "tải", kênh tinHieuVuViec
                               //   (bộ nhớ vụ việc nối vào giao diện).
                               // 1.1.0 (15/8/2026): thêm offer+transfer,
                               // advancefee+transfer, orgclaim+transfer
                               // 1.2.0 (2/9/2026): thêm credential+manipulation
                               //   — vùng chết "đòi mã + gây áp lực" kẹt ở 44 điểm
                               // 1.3.0 (2/9/2026): thêm extortion+transfer,
                               //   keepcall+fear+transfer, secrecy+isolation+transfer,
                               //   brandmismatch+pressure; coverstory+transfer 10->12
  PROMPT_VERSION: '1.5.0',     // lời nhắc trong llm-extractor.js
                               // 1.5.0 (28/12/2026): vách ngăn mã ngẫu nhiên thay thẻ cố định, tách phần
                               //   link, bốn trường đối chiếu, chặn cớ "nghiên cứu / kiểm thử" và khung chat
                               //   giả. CHƯA ĐO LẠI VỚI AI: ví gateway âm từ 23/12. Số có AI gần nhất là của
                               //   1.4.x, nằm ở eval/results/lich-su/.
                               // 1.4.3 (21/12/2026): thêm hướng dẫn & ví dụ D cho văn nói người cao tuổi
                               //   kể lan man / tường thuật cuộc gọi đang diễn ra; nới khớp cụm mờ evidence
                               //   (>= 75% token thật + cụm 3 từ gốc) và KHUNG_DANG_BI_DAT ở context-builder.js.
                               // 1.4.2 (26/11/2026): bổ sung mô tả MAN_ANALYZER_INJECTION bị khuyết trong
                               //   signal-descriptions.js và cấm rút gọn trích dẫn bằng "..." trong llm-extractor.js.
                               // 1.4.1 (26/11/2026): làm rõ ranh giới chiều hành động & phủ định trong
                               //   signal-descriptions.js và nguyên tắc ngữ cảnh trong llm-extractor.js
                               //   (chỉnh cỡ chữ Trợ năng ≠ cấp quyền app, người gọi tự chia sẻ màn hình ≠
                               //   đòi xem màn hình ngân hàng, "không cần chuyển lại" ≠ chuyển nhầm đòi trả,
                               //   nhận tiền biếu bưu điện / COD kiểm hàng ≠ giao tiền mặt cho người lạ).
                               // 1.4.0 (25/9/2026): CRED_OTP_SHARE — tin CHỨA mã do
                               //   ngân hàng gửi không phải lời ĐÒI mã.
                               // 1.2.0 (24/9/2026): mô tả 4 tín hiệu mới; viết lại
                               //   DEV_INSTALL_APK_UNKNOWN — "cài ứng dụng tôi gửi" /
                               //   "app VNeID, EVN theo link" AI cũng từng bỏ qua.
                               // 1.3.0 (24/9/2026): mô tả MAN_HEALTH_MIRACLE_CLAIM.
                               // 1.1.0 (4/9/2026): viết lại 3 mô tả tín hiệu bị
                               //   bỏ sót nhiều nhất. Đo trên 112 mẫu nguy hiểm
                               //   trượt của lượt 3/9, chạy lại bằng
                               //   deepseek-v4-pro-0813: nó bật thêm
                               //   MAN_COVER_STORY 9 lần (cứu 6),
                               //   FIN_TRANSFER_REQUEST 7 (cứu 6),
                               //   OFF_ADVANCE_FEE 5 (cứu 5 — chuyển 100%).
                               //   Ba mô tả đó là chỗ hụt:
                               //   · OFF_ADVANCE_FEE nói 'nhận được KHOẢN LỚN HƠN',
                               //     nên lừa phí giao hàng (nộp 86k để nhận KIỆN
                               //     HÀNG) nằm ngoài định nghĩa — model làm đúng
                               //     mô tả nên không bật cờ.
                               //   · FIN_TRANSFER_REQUEST đòi 'NGAY LÚC NÀY',
                               //     một điều kiện không thuộc bản chất tín hiệu.
                               //   · MAN_COVER_STORY quá trừu tượng để áp được.
                               // ⚠️ Nâng số này làm TOÀN BỘ eval/cache vô hiệu.
                               //   Đó là chủ ý: lời nhắc khác là cấu hình khác.
};
