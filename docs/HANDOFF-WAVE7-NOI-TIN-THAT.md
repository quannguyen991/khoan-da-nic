# BÀN GIAO WAVE 7 — NỐI TIN NHẮN THẬT VÀO BỘ PHÁT HIỆN (Khoan Đã)

Bạn tiếp quản dự án `D:\KHOAN-DA-24H` (Khoan Đã — phát hiện tin nhắn lừa đảo; bộ luật quyết định, AI chỉ trích tín hiệu). Trả lời bằng tiếng Việt.

## 1. Hiện trạng (đã làm, đã kiểm)
Wave 5–6 đã xong. Chi tiết xem `C:\Users\admin\.gemini\antigravity\brain\d4881c4b-e1da-4a36-b4ee-32170b9e276b\SESSION_MEMORY.md`.
- Đã crawl SMS thật, **chỉ lưu và dùng để đo**, CHƯA nối vào bộ phát hiện:
  - `backend/data/real-sms-vn-2026.json` (2.507 tin: 696 scam + 1.811 benign)
  - `backend/data/real-sms-en-global.json` (3.806 tin: 1.806 scam + 2.000 benign)
  - `backend/data/real-news-corpus-2026-12.json`
  - `eval/du-lieu-mo/sms-vn-thuc-te-2026.jsonl` (1.396 dòng) và `sms-en-thuc-te-2026.jsonl` (1.200 dòng), `nguon="du_lieu_mo"`
  - `eval/bao-chi/bao-chi-trich-dan-va-tin-that-2026-12.jsonl`
  - Crawler: `scripts/crawl-real-corpora.js` (có cờ `--news-only`). Test: `test/real-corpora-crawl.test.js`.
- Đo `node eval/run.js --bo du-lieu-mo` (2.596 SMS thật, chỉ bộ luật): bắt 246/1.296 tin spam/scam (19%); báo đỏ oan SMS OTP ngân hàng VN thật 44/700 CAO + 56/700 NGHI_NGO; EN benign 0/600 FP.

## 2. Việc cần làm (theo thứ tự)
1. **Sửa báo đỏ oan SMS OTP ngân hàng thật.** Mẫu: `Quy khach dang thuc hien Chuyen tien nhanh 247 den TK Nguoi nhan: [NAME] So tien: [MONEY] Ma OTP: 710760 hieu luc [TIME]` hiện ra `CRED_OTP_SHARE + FIN_TRANSFER_REQUEST + OFF_ADVANCE_FEE`, 69 điểm, CAO. Sửa ở `backend/src/analysis/locale-packs/vi-VN.js` (và `en-US.js` nếu cần), theo kiểu **ngữ pháp** (có vế yêu cầu người nhận đọc/gửi mã), không thêm cụm tắt vô điều kiện (§12).
2. **Thêm luật cho nhóm phishing/cá cược/đòi nợ app vay đang lọt**:
   - `odvn-s-0017`: "tai khoan dang nhap khac vung bat thuong ... dang nhap https://i-sacombank.com" (16đ, thiếu `CRED_BANK_LOGIN`/`ID_BANK_IMPERSONATION`)
   - `odvn-s-0012`: "Tai Khoan Moi Nhan Loc ... Nap Dau Nhan Gap 2" (7đ)
   - `odvn-s-0026`: tin đòi nợ app vay "BIG DONG" (0đ)
3. **Trích tên miền phishing từ SMS thật** (vd `i-sacombank.com`, `vietinbamk.com`, `vietcombank.vn-gll.top`), lọc allowlist, rồi đồng bộ Bloom filter 3 bên cùng phiên bản mới: `backend/src/detect/blocklist-bloom.js`, `extension/tang0-rules.js`, `android/app/src/main/java/vn/khoanda/app/BoLocTenMien.java`. Hiện phiên bản `2026.12.18+5`, 7.542 prefix. Java tách `napNhomHashN` ≤ 350 phần tử/nhóm. Cập nhật các test cứng version (`test/blocklist-bloom.test.js`, `test/tin-lua-dao-crawl.test.js`).
4. Chạy lại `node eval/run.js --bo du-lieu-mo` và báo số trước/sau.

## 3. Nguyên tắc bắt buộc
- **Không chỉnh luật trực tiếp trên mẫu `eval/du-lieu-mo/`** (sẽ mất giá trị bài kiểm tra độc lập). Soạn mẫu **tự soạn** cùng thủ đoạn, đặt vào `eval/mo-rong/` hoặc `eval/thu-doan-2026/` (`nguon: "tu_soan"`), sửa luật trên đó, rồi xem `du-lieu-mo` tự tiến bộ thế nào.
- **Không bao giờ gán `nguon: "that"`** cho dữ liệu crawl (chỉ dành cho tin người nhận thật chuyển tiếp, có `nguoi_duyet`). `eval/mau-that/` vẫn 0/25, đó là sự thật.
- Mọi luật mới phải giữ: `test/detect-do-chat-luong.test.js` (precision CAO ≥ 0,98; 0/44 báo đỏ oan), `eval/run.js` lõi (recall ~98,1%, FP ~1,8%), `--bo thu-doan-2026` (0,0% FP), `--bo bao-chi` (0,0% FP). Không để tụt.
- §4.2: AI chỉ bật cờ `present|unknown`, không điểm/nhãn/ngưỡng trong prompt. §6.8: analyzer không gọi mạng (cấm chuỗi `fetch(`, `http.get`, `https.get`, `dns.`, `axios`, `net.connect` trong analyzer). §6.9/§12: không lưu PII thật. §6.10: `vi-VN.js` và `en-US.js` phải có **cùng tập khóa** `directPatterns`. Không viết `1.200` hay `\d+\.\d{3}` trong `directPatterns`.
- **7 file bất biến** (phải `git diff --quiet HEAD` ra exit 0): `CLAUDE.md`, `eval/results/latest.json`, `backend/src/analysis/decision-engine.js`, `backend/src/analysis/critical-overrides.js`, `backend/src/analysis/signal-registry.js`, `backend/src/vault-store.js`, `backend/data/canh-bao-chinh-thuc.json`.
- Không dựng server, không chạy `eval:ghi` / `--ghi`, không `git commit` / `push`. PowerShell 5.1: dùng `;`, không dùng `&&` / `||`. Không dùng `opencode`, `copilot`, `cursor`. Không sửa `D:\Claude\kenh-hub`, không chạm `C:\ChromeDebug\profile-9222`.

## 4. Kiểm chứng cuối (chạy SAU lần sửa cuối, báo đúng số)
`npm run check`, `npm run lint`, `npm test` (trước đó 1.927 pass, 0 fail), `npm run build`, `node --check extension/tang0-rules.js`, `javac -encoding UTF-8` kiểm `BoLocTenMien.java` (máy không có `android.jar`, dùng stub như trước), `node eval/run.js`, `node eval/run.js --bo thu-doan-2026`, `node eval/run.js --bo bao-chi`, `node eval/run.js --bo du-lieu-mo`, và kiểm 7 file bất biến.
Lưu ý: `npm test` chạy hơn 4 phút, chạy nền và đợi, không chạy song song với các lệnh `eval` nặng.

## 5. Cuối phiên
Cập nhật `SESSION_MEMORY.md` (đường dẫn ở mục 1) bằng số đo thật, rồi báo cáo ngắn gọn bằng tiếng Việt kèm số trước/sau. Không nói "xong" khi chưa chạy lại kiểm chứng.
