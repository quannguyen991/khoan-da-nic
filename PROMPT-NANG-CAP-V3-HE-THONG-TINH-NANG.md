# MASTER PROMPT v4 — NÂNG CẤP KHOAN ĐÃ (v2.4.0 → v3.0)
## Trọng tâm: Hệ thống · Bộ luật · Bộ nhận diện lừa đảo · Kho trang web lừa đảo · Tính năng hỗ trợ người cao tuổi

> **Bối cảnh:** Repo `D:\KHOAN-DA-24H` (backend Node/Express + Extension MV3 + Android Capacitor) và `D:\trợ-lý-ảo-khoan-đã (1)` (frontend React/Vite) hiện đang ở **v2.4.0** (`RULE_VERSION 2.4.0`, `REGISTRY_VERSION 1.4.0` với 73 tín hiệu, `PROMPT_VERSION 1.5.0`, đạt `96,99%` trên 531 mẫu synthetic, `98,11%` dangerous recall, `0` ca lọt `CAO → CHUA_THAY`, p50 `26,51 ms`).
>
> **Mục tiêu:** Triển khai trọn bộ 5 pha nâng cấp kỹ thuật & tính năng người dùng dưới đây mà **không làm trùng** các tính năng đã có (`vn-canon.js`, `ba-luong.js`, `hop-muc.js`, `vietqr-analyzer.js`, `blind-rsa.js`, `ldp/`, `BaHinh`, `CapCuu60Phut`, `ThanhTruotXacNhan`, `TheBinhTinh`, `TienIchHangNgay`, `ChonGiongDoc`, `MatKhauGiaDinh`, `GhepConChau`).

---

## 0. RÀNG BUỘC BẤT BIẾN (ĐỌC `CLAUDE.md` VÀ `BAN-GIAO.md` TRƯỚC KHI SỬA BẤT KỲ DÒNG MÃ NÀO)

1. **§HĐ (Hợp đồng 7 trường)**: `POST /api/analyze` trả về đúng 7 trường `{ nhan, maLyDo, daKiem, chuaKiem, hoKichBan, aiDaChay, canThiep }`. Không tự ý thêm/đổi tên/đổi kiểu trường. `nhan` là ENUM (`CAO | NGHI_NGO | CHUA_THAY`), backend không trả chuỗi hiển thị tiếng Việt. `chuaKiem` không rỗng ⇒ frontend bắt buộc hiển thị **cùng cỡ chữ với `nhan`**.
2. **§4.1 (Cấm tuyệt đối nhãn "An toàn" / "Safe")**: Chỉ dùng 3 chuỗi nguyên văn trong `risk-labels.js` / `catalog.ts`. Không quy kết cá nhân (§11), không trách móc người dùng.
3. **§4.2 (AI chỉ bật cờ, Luật cứng quyết định)**: AI/Neural chỉ trả tín hiệu `present | unknown` (không có `absent`, cấm `riskScore`, `riskLabel`, `critical`, `safe`). `decision-engine.js` là bộ luật duy nhất ra mức. **Mọi thứ thêm vào chỉ được LÀM TĂNG cảnh giác, không bao giờ làm giảm.**
4. **§4.3 ("Không kiểm được" ≠ "Đã kiểm, không thấy gì")**: Mọi nguồn đầu vào/bộ kiểm tra mới thêm vào (PDF, QR, RDAP, Danh bạ tin cậy, Neural cục bộ) đều phải khai báo rõ ca lỗi/mù vào `chuaKiem` + có unit test.
5. **§6.3 & §12 (Giữ nguyên đúng 10 Critical Overrides)**: Giữ `CO-01…CO-10` đúng 10 chốt chặn. Chỉ mở rộng điều kiện hợp lý trong các CO sẵn có (như cách đã mở rộng `CO-01`), không tự ý thêm `CO-11`.
6. **§6.8 (Không bao giờ tự mở/fetch trang đích của link lạ)**: Mọi kiểm tra URL/RDAP/DNS chỉ đọc chuỗi hoặc hỏi DNS/RDAP chính thức có chống SSRF + IP pinning.
7. **Quyền riêng tư & đạo đức sản phẩm**: Tuyệt đối KHÔNG dùng `AccessibilityService`, `READ_SMS`, `READ_CALL_LOG`, `READ_MEDIA_IMAGES`, `QUERY_ALL_PACKAGES`; KHÔNG giám sát ngầm người cao tuổi; KHÔNG gamification (điểm số, streak, bảng xếp hạng); KHÔNG AI scam-baiting.

---

## PHA 1 — NÂNG CẤP BỘ LUẬT, TÍN HIỆU MỚI & TIỀN XỬ LÝ VĂN BẢN

### 1.1. Bổ sung 4 mã tín hiệu `direct-only` vào `backend/src/analysis/signal-registry.js`
Giữ thuộc tính `detector: 'direct-only'` và `legacyKey: null` để không làm lệch `PROMPT_VERSION 1.5.0`:
- Nhóm `device`: `['DEV_NFC_CARD_TAP', 26, 'direct-only', null]` — bắt chiêu NFC Relay / "Ghost Tap" (dụ áp thẻ ngân hàng/CCCD vào mặt lưng điện thoại + bật NFC + nhập PIN hoặc tải APK lạ).
- Nhóm `money`: `['FIN_SPLIT_TRANSFER_EVASION', 20, 'direct-only', null]` — bắt chiêu né cơ chế chờ 24h (`6190/NHNN-TT`): dụ chia nhỏ giao dịch dưới 400 triệu, tách nhiều lần cho khỏi bị treo 24 tiếng, hoặc xúi rút tiền mặt/mua vàng để né ngân hàng.
- Nhóm `web`: `['WEB_BITB_OR_OAUTH_SPOOF', 18, 'direct-only', null]` — bắt popup đăng nhập giả Browser-in-the-Browser (VNeID/ngân hàng/Zalo) hoặc đường dẫn OAuth giả mạo có `redirect_uri` trỏ ra tên miền không chính chủ.
- Nhóm `identity`: `['ID_FORGED_LEGAL_DOC', 12, 'direct-only', null]` — bắt lệnh bắt / giấy triệu tập / quyết định phong tỏa gửi qua Zalo/PDF sai thể thức tố tụng (ví dụ: gửi lệnh bắt qua mạng xã hội kèm yêu cầu chuyển tiền bảo lãnh/niêm phong).

Cập nhật đầy đủ mô tả tương ứng trong `backend/src/analysis/signal-descriptions.js` và `frontend/src/catalog.ts` (đủ cả VI và EN).

### 1.2. Mở rộng có kiểm soát trong 10 Critical Overrides (`backend/src/analysis/critical-overrides.js`)
Giữ nguyên đúng **10** chốt chặn (`CO-01…CO-10`):
- **`CO-02`**: Mở rộng thành `s.has('DEV_INSTALL_APK_UNKNOWN') || s.has('DEV_REMOTE_CONTROL_APP') || s.has('DEV_NFC_CARD_TAP')`.
- **`CO-08`**: Mở rộng thành `(s.has('FIN_CASH_COURIER') && (coMot(s, HO_CO_QUAN) || coMot(s, HO_HO_TRO_KY_THUAT) || s.has('OFF_INVESTMENT_GUARANTEE') || s.has('FIN_PRECIOUS_METAL_PURCHASE'))) || (s.has('FIN_PRECIOUS_METAL_PURCHASE') && (coMot(s, HO_CO_QUAN) || s.has('MAN_FEAR_THREAT')))`.

### 1.3. Viết luật nhận diện tiếng Việt chống báo oan (`backend/src/analysis/locale-packs/vi-VN-kich-ban-2027.js`)
- Dùng cùng cấu trúc `Y(pattern, cung, khong)` như `vi-VN-kich-ban-2026.js`, luôn có hàng rào phủ định `DA_BIET_LUA` (tránh bắt nhầm bài báo cảnh báo lừa đảo hoặc tin nhắn dặn dò của con cháu).
- Bao phủ:
  1. **NFC Relay / Ghost Tap**: `áp thẻ|chạm thẻ|đặt thẻ` + `mặt lưng|sau lưng|nfc|đồng bộ chip` + (`pin|mã pin|apk|ứng dụng|bảo vệ thẻ`), loại trừ hướng dẫn eKYC chính thức tại quầy/app ngân hàng thật.
  2. **Né chờ 24h (`6190/NHNN-TT`)**: `chia nhỏ|tách giao dịch|tách làm nhiều lần|dưới 400|khỏi bị giữ 24|né 24 tiếng` + (`chuyển|ck|rút tiền mặt|mua vàng|usdt`).
  3. **RMM hợp pháp & Chia sẻ màn hình Zalo/Zoom**: bổ sung từ khóa mới `RustDesk`, `AirDroid`, `QuickSupport`, `mã kết nối 9 số`, `bật chia sẻ màn hình Zalo` đi kèm ngữ cảnh công an/ngân hàng/OTP/quét khuôn mặt.
  4. **Lệnh bắt / Giấy triệu tập giả**: `lệnh bắt tạm giam|quyết định khởi tố|lệnh phong tỏa` + (`gửi qua zalo|chụp gửi|giữ bí mật|không được báo ai|chuyển tiền niêm phong`).
  5. **P2P USDT / Ví điện tử**: bổ sung regex địa chỉ ví Tron TRC20 (`\bT[A-Za-z1-9]{33}\b`) và ERC20/BEP20 (`\b0x[a-fA-F0-9]{40}\b`) khi đồng xuất hiện với ngôn ngữ hối thúc/bí mật/cơ quan/đầu tư.

### 1.4. Nâng cấp tiền xử lý & chống né luật (`context-builder.js`, `ba-luong.js`, `vn-canon.js`)
- **Gộp chuỗi tin nhắn Zalo rời rạc**: Trong `context-builder.js`, thêm bước dọn rác chụp màn hình/copy nhiều tin Zalo (bỏ các dòng chỉ chứa giờ `HH:MM`, `Đã xem`, `Đã nhận`, `Hôm nay`, `Hôm qua`, tên người gửi lặp lại) rồi ghép câu liền mạch để các luật `cung` không bị đứt mạch khi kẻ gian xé tin nhắn thành 4–5 bong bóng ngắn.
- **Chống tách chữ & teencode lách từ khóa**: Trong `ba-luong.js` / `vn-canon.js`, bổ sung luồng chuẩn hóa các từ bị chèn dấu chấm/gạch ngang giữa ký tự (`c.h.u.y.ể.n`, `c-ô-n-g a-n`, `v.n.e.i.d`), số thay chữ (`0TP`, `c0ng an`, `t1ền`), viết tắt phổ biến (`ck` → `chuyển khoản`, `stk` → `số tài khoản`), và từ vựng vùng miền Trung/Nam người cao tuổi thường dùng.

**Tiêu chí nghiệm thu Pha 1:**
- Thêm tối thiểu **40 mẫu test mới** (25 mẫu lừa đảo + 15 mẫu đời thường dễ nhầm/tin cảnh báo báo chí) vào `eval/` và `test/`.
- Chạy `npm test`, `node eval/run.js`, `node eval/khoanbench-adv.js`: **0** ca lọt `CAO → CHUA_THAY`, **FP trên lát chặt ≤ 0,8%**, không làm tụt tỷ lệ đạt hiện tại (`96,99%`).

---

## PHA 2 — NÂNG CẤP BỘ NHẬN DIỆN ĐA PHƯƠNG THỨC (URL, VIETQR, ẢNH, PDF, CHROME MV3)

### 2.1. Mở rộng `backend/src/analysis/url-analyzer.js`
- **Mở rộng `THUONG_HIEU` từ 41 lên ~75+ thương hiệu Việt Nam**: thêm `zalo` (`zalo.me`, `id.zalo.me`), `vnpt` (`vnpt.com.vn`), `viettel` (`viettel.vn`), `mobifone` (`mobifone.vn`), `eximbank`, `namabank`, `baca-bank`, `pvcombank`, `cake`, `timo`, `grab`, `be`, `xanhsm`, `tiktokshop`, `lazada`, `cpc` (`cpc.vn` - Điện lực miền Trung), `sawaco`, `hawacom`, `baoviet`, `bic`, `prudential`, `manulife`.
- **Mở rộng `PAAS_SHARED_ROOTS`**: thêm `ladipage.vn`, `ldp.page`, `trycloudflare.com`, `ngrok-free.app`, `ngrok.io`, `github.io`, `sites.google.com`, `notion.site`, `my.canva.site`, `forms.gle`, `replit.app`, `onrender.com`, `up.railway.app`.
- **Mở rộng `RUT_GON`**: thêm `zalo.me/s/`, `rutgon.com.vn`, `s.shopee.vn`, `vn.shp.ee`, `linktr.ee`, `beacons.ai`, `forms.gle`.
- **Phát hiện thương hiệu trong đường dẫn (Path Impersonation) & IDN Homograph**:
  - Bắt URL dạng `tenmienla.xyz/vietcombank/login`, `abc.ladipage.vn/vneid-xac-thuc` (thương hiệu xuất hiện trong path/query trên tên miền không chính chủ kèm từ khóa đăng nhập/xác minh → `WEB_BRAND_DOMAIN_MISMATCH`).
  - Cải thiện kiểm tra ký tự Cyrillic/Greek trộn Latin (homograph) ngay cả trên tên miền trần không có `http://`.

### 2.2. Nâng cấp `backend/src/analysis/vietqr-analyzer.js` & `SoiAnh.tsx`
- **Bắt "Quishing" trong `vietqr-analyzer.js`**: Phân biệt rõ chuỗi QR không phải EMVCo VietQR (ví dụ chứa `http://`/`https://` lạ ẩn dưới ngữ cảnh "quét mã nhận tiền/thanh toán tiền điện") → chuyển thẳng qua `url-analyzer.js` + gắn tín hiệu `WEB_QR_TO_LOGIN_PAYMENT`.
- **Phát hiện lệch ngữ cảnh QR**: Nếu QR giải mã ra tài khoản cá nhân nhưng văn bản OCR xung quanh ghi tên cơ quan nhà nước/điện lực/công an/thuế → kích hoạt `FIN_ORG_CLAIM_PERSONAL_ACCOUNT`. Cảnh báo rõ khi QR động cài sẵn số tiền lớn (≥5 triệu VND hoặc ≥400 triệu VND nhắc quy định chờ 24h).
- **Soi dấu hiệu biên lai chuyển khoản giả (`SoiAnh.tsx`)**: Bổ sung bộ kiểm tra cục bộ (không gửi ảnh ra ngoài) các bất thường OCR/bố cục hay gặp ở fake bill (khác cỡ/độ cao dòng bất thường ở vùng số tiền & số tài khoản, thiếu mã giao dịch chuẩn, metadata ảnh từ phần mềm chỉnh sửa) và **luôn ghi vào `chuaKiem`** rằng kiểm tra hình ảnh không thể khẳng định 100% biên lai thật nếu chưa đối chiếu trực tiếp trong app ngân hàng.

### 2.3. Thêm mô-đun soi file PDF cục bộ (`backend/src/analysis/pdf-forensics.js`)
- Chỉ đọc buffer nhị phân/cấu trúc text thuần của file PDF (tuyệt đối không chạy JavaScript nhúng trong PDF, giới hạn kích thước ≤10 MB).
- Trích xuất: (1) `Producer`/`Creator` (cảnh báo ngữ cảnh nếu lệnh công an/tòa án được tạo bằng Canva, WPS, Word, Chrome Headless), (2) kiểm tra sự tồn tại của trường chữ ký số `/Sig` & `/ByteRange`, (3) trích văn bản đưa qua `pipeline.js` để bắt `ID_FORGED_LEGAL_DOC` và các tín hiệu tống tiền/chuyển tiền.
- Nếu PDF là ảnh scan không trích được chữ → ghi rõ mã lỗi vào `chuaKiem` theo §4.3.

### 2.4. Phát hiện Browser-in-the-Browser (BitB) trên Chrome MV3 (`extension/content.js`)
- Thêm `MutationObserver` (có debounce nhẹ, không làm chậm trình duyệt) phát hiện các phần tử `<div>` có `position: fixed|absolute` và `z-index` cao chứa:
  1. Chuỗi văn bản dạng URL (`https://...`) chứa tên miền nhạy cảm (`vneid.gov.vn`, `dichvucong.gov.vn`, `id.zalo.me`, `accounts.google.com`, hoặc tên miền ngân hàng VN) **khác với `window.location.hostname` thật**, VÀ
  2. Có `<input type="password">` hoặc ô nhập OTP/CCCD bên trong container đó.
- Khi khớp: bật thanh cảnh báo nổi của Extension (tín hiệu `WEB_BITB_OR_OAUTH_SPOOF`) và chặn tương tác vô tình cho tới khi người dùng chủ động xác nhận.

**Tiêu chí nghiệm thu Pha 2:**
- Unit test đầy đủ cho từng nhánh mới của `url-analyzer.js`, `vietqr-analyzer.js`, `pdf-forensics.js` (kèm ca PDF hỏng/mã hóa/scan trả `chuaKiem`), và test DOM giả lập BitB cho `extension/content.js`.

---

## PHA 3 — NÂNG CẤP KHO DỮ LIỆU TRANG WEB LỪA ĐẢO & RDAP

### 3.1. Vá và mở rộng `backend/src/rdap-domain-intel.js`
- Bổ sung ngay khóa `vn: 'https://rdap.vnnic.vn/domain/'` vào `RDAP_BY_TLD` (hiện `rdap.vnnic.vn` đã có trong `RDAP_VERIFIED_HOSTS` nhưng bị thiếu trong bảng map `RDAP_BY_TLD`).
- Bổ sung các TLD rủi ro cao vào `RDAP_BY_TLD` (hoặc kiểm tra qua `rdap.org` với whitelist host chặt chẽ): `click`, `icu`, `vip`, `cc`, `buzz`, `sbs`, `cfd`, `loan`, `cyou`, `rest`.
- Bổ sung kiểm tra **DNS thụ động an toàn** (chỉ gọi `dns.resolveMx` / `dns.resolveTxt` công khai — không bao giờ kết nối HTTP tới tên miền đích §6.8): đánh dấu ngữ cảnh nếu tên miền giả mạo ngân hàng/cơ quan nhưng mới đăng ký `<30` ngày hoặc thiếu bản ghi SPF/DMARC hợp lệ. Giữ nguyên `anhHuongMuc: false` hoặc chỉ dùng để tăng cảnh giác theo §4.2, và nếu lỗi mạng/timeout → đưa vào `chuaKiem` theo §4.3.

### 3.2. Pipeline gom nguồn & nén Binary Fuse Filter (100.000+ tên miền offline)
- Viết script `scripts/cap-nhat-mien-lua.js` gom và chuẩn hóa tên miền từ nhiều nguồn mở công khai (Chống Lừa Đảo, URLhaus, OpenPhish, Phishing.Database, CERT.pl), loại bỏ hoàn toàn các tên miền nằm trong **Allowlist cứng** (Top 10.000 domain sạch + toàn bộ `.gov.vn`, `.edu.vn`, ngân hàng/ví điện tử/sàn TMĐT chính thức tại Việt Nam) để đảm bảo **0% chặn nhầm trang thật (§4.6)**.
- Cài đặt cấu trúc nén **Binary Fuse Filter (8-bit hoặc 16-bit XOR Filter)** dùng chung định dạng nhị phân gọn nhẹ giữa `backend/src/detect/blocklist-bloom.js`, `extension/tang0-rules.js`, và `android/.../BoLocTenMien.java` (~115–200 KB cho 100.000 tên miền, tra cứu O(1) ngoại tuyến).
- Thiết kế định dạng gói cập nhật vi sai **`delta-YYYY-MM-DD.json`** (chỉ chứa phần thêm/bớt mới trong ngày, kèm chữ ký số **Ed25519** kiểm chứng bằng khóa công khai nhúng cứng trong app/extension) để cập nhật ngầm khi có Wi-Fi mà không phải tải lại toàn bộ kho.

**Tiêu chí nghiệm thu Pha 3:**
- Test chứng minh: 100% domain trong `TEN_MIEN_CHINH_CHU` và `.gov.vn` trả về `khop: false` (allowlist luôn chạy trước).
- Benchmark kích thước file nén & tốc độ tra cứu Binary Fuse Filter trên Node.js (<0,1 ms/lượt) và test xác minh chữ ký Ed25519 (từ chối gói delta bị sửa 1 byte).

---

## PHA 4 — LỚP AI CỤC BỘ ONNX & PIPELINE EVAL 0 ĐỒNG

### 4.1. Gỡ tắc Eval `PROMPT_VERSION 1.5.0` với chi phí 0 đồng (`eval/`)
- Nâng cấp runner đánh giá trong `eval/` hỗ trợ thêm 2 provider miễn phí qua biến môi trường:
  1. **`ollama`** (cục bộ 100% miễn phí, không giới hạn lượt, mặc định `qwen3:1.7b` hoặc `qwen3:4b`) để test hồi quy schema JSON và prompt injection.
  2. **`gemini_free`** (Google AI Studio Free Tier, tích hợp sẵn bộ giãn nhịp `5–15 RPM` và tự lưu checkpoint sau mỗi mẫu để chạy tiếp nếu chạm giới hạn).
- **Ràng buộc an toàn bắt buộc**: Runner `gemini_free` chỉ được phép chạy trên tập **synthetic** (kiểm tra cờ metadata `source === 'synthetic'` trước khi gọi API, từ chối chạy nếu phát hiện dữ liệu người dùng thật).

### 4.2. Kiến trúc cắm cho tầng Neural cục bộ ONNX (`backend/src/analysis/local-neural-extractor.js`)
- Thiết kế module `local-neural-extractor.js` chạy `onnxruntime-node` (và bản tương thích `onnxruntime-web` WASM cho Chrome MV3 Offscreen) nạp mô hình lượng tử hóa **INT8 `PhoBERT-base-v2`** (~128 MB) với đầu ra multi-label 73 nút sigmoid.
- Ánh xạ nghiêm ngặt theo §4.2: mỗi nút `i` có xác suất `> τ_i` thì xuất `{ id, status: 'present', source: 'local_onnx' }`, ngược lại là `'unknown'` (tuyệt đối không xuất `'absent'`, không trả `riskScore` hay `safe`).
- Cơ chế fail-closed theo §4.3: nếu file `.onnx` chưa được tải về máy hoặc máy thiếu RAM, hệ thống bỏ qua êm ái, chạy tiếp bộ luật cứng và ghi rõ trạng thái chưa có AI vào `aiDaChay: false` / `chuaKiem`.

**Tiêu chí nghiệm thu Pha 4:**
- Chạy thành công eval `PROMPT_VERSION 1.5.0` bằng `ollama` (hoặc `gemini_free` trên tập synthetic) và ghi kết quả đo đầy đủ vào `eval/results/lich-su/` kèm cập nhật ghi chú trong `version.js`.
- Unit test đầy đủ cho `local-neural-extractor.js` (bao gồm mock tensor đầu ra và ca thiếu file model/OOM không làm sập pipeline).

---

## PHA 5 — 6 TÍNH NĂNG HỖ TRỢ & TÍCH HỢP CHUYÊN SÂU CHO NGƯỜI CAO TUỔI

Triển khai trong `D:\trợ-lý-ảo-khoan-đã (1)\src\` và `D:\KHOAN-DA-24H\android\`:

1. **Luồng "1 Chạm Chia sẻ từ Zalo → Tự OCR & Tự đọc kết quả"**:
   - Nâng cấp `NhanChiaSe.java` (Android Share Intent `ACTION_SEND` nhận cả `text/plain` và `image/*`) chuyển thẳng vào màn hình phân tích với cờ `autoRun=1&autoSpeak=1`.
   - Frontend tự chạy OCR (nếu là ảnh) → gọi `/api/analyze` → tự động phát giọng đọc vùng miền (`ChonGiongDoc.tsx`) tóm tắt mức rủi ro và 1 việc cần làm ngay trong 3 giây mà cụ không cần bấm thêm nút.
   - Viết hướng dẫn 5 bước dễ hiểu (dành cho con cháu) cài **iOS Shortcuts + Back Tap** ("Chạm 2 lần mặt lưng iPhone → Chụp màn hình → Mở Khoan Đã PWA") cho các cụ dùng iPhone.
2. **Sổ "Danh bạ Tin cậy gia đình" cục bộ (`SoTinCay.tsx`)**:
   - Lưu 100% cục bộ trên máy (IndexedDB / LocalStorage mã hóa nhẹ, không gửi lên server): SĐT con cháu, STK người thân, tổng đài Điện lực / Cấp nước / Công an phường thật.
   - Khi kết quả phân tích chứa SĐT hoặc STK (trích từ `entity-extractor.js` hoặc `vietqr-analyzer.js`) và ngữ cảnh xưng là con cháu/điện lực/công an nhưng **không khớp** với số đã lưu trong Sổ Tin cậy → hiển thị khung đối chiếu màu nổi: *"Số này KHÔNG trùng với số [Con trai / Điện lực] bác đã lưu trong sổ tin cậy"*.
3. **Nút 1 chạm "Gửi thẻ hỏi nhanh Con/Cháu" sạch PII (`TheHoiConChau.tsx`)**:
   - Đặt ngay trên màn hình kết quả `NGHI_NGO` và `CAO`.
   - Khi cụ chủ động bấm (tuyệt đối không tự gửi ngầm): tạo 1 thẻ tóm tắt sạch PII (tên kịch bản nghi ngờ, tối đa 3 dấu hiệu chính, lời nhắc chờ 24h; tự động che mờ mọi chuỗi giống STK/OTP/CCCD/SĐT cá nhân) rồi gọi `navigator.share()` hoặc mở trực tiếp Zalo/SMS cho người thân cụ chọn.
4. **Cầu nối Deep Link cho "Thẻ Khoan Đã NFC + QR"**:
   - Hỗ trợ các đường dẫn ngắn mở thẳng không qua trang chủ: `/nhanh/noi` (mở ngay `TroLyNoi` thu âm kể chuyện), `/nhanh/cap-cuu` (mở ngay `CapCuu60Phut`), `/nhanh/hoi-con` (mở ngay danh sách gọi/nhắn người thân tin cậy).
   - Kèm màn hình hướng dẫn ngắn cho con cháu ghi thẻ **NTAG213 chống từ** (bản ghi NDEF HTTPS Universal Link đầu tiên + khóa `read-only` + in kèm QR dự phòng).
5. **Trợ năng chống run tay & Chế độ "Chỉ nghe, không cần đọc"**:
   - Chuẩn hóa CSS/Tailwind cho toàn bộ nút hành động chính & khẩn cấp: vùng chạm tối thiểu `56×56 px` (`min-h-[56px] min-w-[56px]`), khoảng cách giữa 2 nút tối thiểu `12 px` (`gap-3`).
   - Thêm hook `useAntiTremorClick` (`debounce/lock 600 ms`) chống chạm đúp do run tay trên các nút xác nhận quan trọng.
   - Thêm công tắc nổi **"Tự động đọc to mọi cảnh báo"** (mặc định dễ bật trong `ChonGiongDoc` / màn hình chính) để khi vào `PAUSE_60S` hoặc `PROTECTED_CRITICAL`, app tự đọc to chậm rãi từng bước trấn an (kèm nút "Tôi ổn" theo đúng quy định).
6. **Góc "Nghe 1 chiêu lừa mới tuần này (30 giây)" trong `TienIchHangNgay.tsx`**:
   - Hiển thị 1 thẻ tình huống ngắn xoay vòng hàng tuần (dữ liệu offline thuần, không điểm số, không streak, không xếp hạng): đọc to kịch bản 30 giây (giả công an kêu bán vàng, giả điện lực cắt điện, giả ship đơn 0 đồng, giả con cháu gọi cấp cứu AI) → 1 câu hỏi phản xạ với 2 nút trả lời lớn → giọng đọc giải thích ấm áp.

**Tiêu chí nghiệm thu Pha 5:**
- Build frontend thành công (`npm run build` ghi sạch vào `D:\KHOAN-DA-24H\public\app\`), không lỗi TypeScript.
- Kiểm tra thủ công/E2E: tất cả chuỗi mới đều đi qua `catalog.ts` (không hardcode tiếng Việt ngoài catalog), `chuaKiem` luôn hiện cùng cỡ chữ với `nhan`, không có từ `"An toàn"` / `"Safe"` xuất hiện ở bất kỳ component nào.

---

## QUY TRÌNH THỰC THI BẮT BUỘC

1. Đọc `CLAUDE.md` và `BAN-GIAO.md` trước khi bắt đầu.
2. Triển khai **tuần tự từng Pha (Pha 1 → Pha 2 → Pha 3 → Pha 4 → Pha 5)**. Không gộp dồn tất cả vào 1 commit lớn.
3. Sau **mỗi pha**, chạy toàn bộ bộ kiểm thử liên quan (`npm test`, `node eval/run.js`, `node eval/khoanbench-adv.js`, `npm run build` cho frontend) và chỉ chuyển sang pha kế tiếp khi tất cả test xanh và **0 ca lọt `CAO → CHUA_THAY`**.
4. Cuối mỗi pha, tóm tắt ngắn gọn: (a) các tệp đã thêm/sửa, (b) bảng số đo trước vs. sau (`tyLeDat`, `dangerousRecall`, `highRiskFP`, `fpTrenLatChat`, `p50/p95`), và (c) danh sách `chuaKiem` mới đã được phủ test.
