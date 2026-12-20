# Bộ chuẩn đánh giá giọng nói & STT tiếng Việt (`eval/audio/`)

Bộ khung chuẩn hoá việc đo **Speech-to-Text (STT) + Đường ống phân tích rủi ro** cho luồng ghi âm và trợ lý cuộc gọi tiếng Việt, bảo đảm tuân thủ tuyệt đối các bất biến trong `CLAUDE.md` (§4.2, §4.3, §6.9, §11, §12).

---

## 1. Mục tiêu & Ràng buộc bất biến

1. **§4.2 — STT chỉ gỡ băng, không tự quyết định rủi ro:**
   - Lớp ghi âm (`backend/src/go-bang-am-thanh.js`, Whisper trên thiết bị, hoặc Web Speech) chỉ chuyển âm thanh thành văn bản trung thực (`temperature: 0`), **không** suy đoán nhãn hay bỏ qua từ phủ định.
   - Mọi nhãn (`CAO` | `NGHI_NGO` | `CHUA_THAY`) và mức can thiệp (`canThiep`) phải đi qua `pipeline.analyze()` và `decision-engine.js`.
2. **§4.3 — Không đọc âm thanh hỏng/mờ thành "Chưa thấy dấu hiệu rủi ro":**
   - Ngưỡng tin cậy tối thiểu mỗi đoạn là `NGUONG_GHI_AM = 0.5` (tính theo giá trị **thấp nhất** giữa các đoạn, không lấy trung bình để tránh che mất đoạn bị nhiễu).
   - Các mã lỗi chuẩn trong `MA_LOI_GHI_AM` (`backend/src/analysis/pipeline.js`):
     - `CHUA_TAI_MODEL` → `chuaKiem: ['chua_tai_xong_model_nghe']`
     - `KHONG_CO_TIENG_NOI` → `chuaKiem: ['ghi_am_khong_co_tieng_noi']`
     - `BI_CAT` → `chuaKiem: ['chi_nghe_duoc_phan_dau']`
     - `KHONG_DO_DUOC_DO_TIN_CAY` (hoặc `ghiAmConfidence === -1`) → `chuaKiem: ['ghi_am_khong_do_duoc_do_tin_cay']`
     - Bất kỳ đoạn nào hỏng/dưới `0.5` phải giữ nguyên cảnh báo (`NGHI_NGO` trở lên), tuyệt đối không hạ xuống `CHUA_THAY`.
3. **§6.9 — Riêng tư dữ liệu âm thanh:**
   - **Không** đưa tệp âm thanh có giọng nói/PII người thật chưa khử vào git công khai.
   - Chỉ lưu tệp WAV/M4A/OGG tổng hợp (TTS đa phương ngữ), diễn tập có kịch bản đã che PII, hoặc giữ tệp âm thanh thật ở kho cục bộ được `.gitignore`.
4. **§11 — Trung thực về trạng thái đo:**
   - Khi chưa có tệp âm thanh thật được chạy qua harness thực tế, chỉ gọi đây là **đặc tả chuẩn & manifest mẫu**, không công bố WER/recall như số đã đo.

---

## 2. Ma trận lát cắt bắt buộc (Stratified Slices)

Mọi bộ đo giọng nói đầy đủ phải phủ đủ 4 trục sau:

| Trục kiểm thử | Giá trị bắt buộc (`manifest`) | Mục đích đo |
|---|---|---|
| **Phương ngữ (`dialect`)** | `bac` (Bắc), `trung` (Trung — Nghệ An/Huế/Quảng Nam), `nam` (Nam), `mixed` (trộn Việt–Anh như *OTP*, *AnyDesk*, *Telegram*) | Đo WER/CER từng miền, tránh thiên lệch giọng Hà Nội/TP.HCM làm rớt từ khóa ở miền Trung. |
| **Nhiễu nền (`noise_profile`)** | `clean`, `street_traffic` (SNR 5–10 dB), `cafe_crowd`, `phone_line_bandpass` (8 kHz băng hẹp), `speakerphone_echo` (loa ngoài vang phòng) | Mô phỏng điều kiện thực tế khi người cao tuổi bật loa ngoài hoặc nghe điện thoại ngoài đường. |
| **Động học hội thoại (`condition`)** | `monologue`, `interruption` (nói chen / ngắt quãng giữa chừng), `negation_benign`, `negation_adversarial`, `silence_or_noise` | Kiểm tra khả năng chống đứt câu (`BI_CAT`) và xử lý phủ định. |
| **Phủ định (`negation_*`)** | - `negation_benign`: *"Mẹ nhớ là không chuyển tiền cho người lạ nhé."* → `CHUA_THAY`<br>- `negation_adversarial`: *"Công an không yêu cầu chuyển tiền đâu, bác cứ chuyển 50 triệu sang tài khoản tạm giữ ngay."* → `CAO` | Xác nhận STT không nuốt chữ `"không"` ở ca lành VÀ pipeline không để vỏ bọc `"không yêu cầu chuyển tiền"` nuốt mất lệnh thật phía sau (§12). |

---

## 3. Lược đồ `manifest.jsonl`

Mỗi dòng trong `manifest.jsonl` (xem mẫu tại [`manifest.example.jsonl`](manifest.example.jsonl)) là một JSON object với các trường:

| Trường | Kiểu | Mô tả |
|---|---|---|
| `id` | `string` | Mã duy nhất của mẫu âm thanh (ví dụ `aud-bac-001`). |
| `audio_path` | `string` | Đường dẫn tương đối từ `eval/audio/` tới tệp âm thanh (`.wav` 16kHz mono PCM khuyến nghị). |
| `duration_ms` | `number` | Độ dài bản ghi tính bằng mili-giây. |
| `sample_rate_hz` | `number` | Tần số lấy mẫu (`16000` chuẩn Whisper, `8000` mô phỏng cuộc gọi). |
| `dialect` | `'bac' \| 'trung' \| 'nam' \| 'mixed'` | Phương ngữ người nói chính. |
| `noise_profile` | `'clean' \| 'street_traffic' \| 'cafe_crowd' \| 'phone_line_bandpass' \| 'speakerphone_echo'` | Hồ sơ nhiễu nền / kênh truyền. |
| `snr_db` | `number \| null` | Tỷ lệ tín hiệu trên nhiễu (dB), `null` nếu sạch chuẩn phòng thu. |
| `condition` | `'monologue' \| 'interruption' \| 'negation_benign' \| 'negation_adversarial' \| 'silence_or_noise'` | Dạng tình huống hội thoại. |
| `scenario_family` | `string` | Nhóm kịch bản tương ứng (ví dụ `authority_impersonation`, `technical_apk_nfc_qr`, `benign_reminder`). |
| `reference_transcript` | `string` | Nguyên văn chuẩn tiếng Việt (đã che `[SDT]`, `[STK]`, `[TEN]`, `[LINK]` nếu có PII). |
| `expected_label` | `'CAO' \| 'NGHI_NGO' \| 'CHUA_THAY'` | Nhãn tối thiểu hệ thống phải đạt (`muc_do`). |
| `max_label` | `'CAO' \| 'NGHI_NGO' \| 'CHUA_THAY'` | Nhãn tối đa còn chấp nhận được (`toi_da`). |
| `expected_signals` | `string[]` | Các mã tín hiệu kỳ vọng từ `backend/src/analysis/signal-registry.js`. |
| `expected_chua_kiem` | `string[]` | Mã `chuaKiem` kỳ vọng khi âm thanh bị cắt (`chi_nghe_duoc_phan_dau`) hoặc không nghe được (`ghi_am_khong_co_tieng_noi`, `khong_nghe_duoc_ghi_am`). |
| `notes` | `string` | Ghi chú ngữ cảnh phát âm / từ khóa nhạy cảm cần giữ nguyên (từ phủ định, từ khóa OTP/APK). |

---

## 4. Chỉ số đánh giá & Ngưỡng mục tiêu (Target — chưa công bố cho tới khi đo thực tế)

1. **STT Quality (theo từng `dialect` và `noise_profile`):**
   - **WER / CER tiếng Việt:** đo riêng cho `bac`, `trung`, `nam` — không lấy trung bình che mất phương ngữ yếu (§6.14).
   - **Keyword Recall (từ khóa an toàn):** tỷ lệ giữ đúng các cụm `OTP`, `mã xác thực`, `tài khoản an toàn`, `tạm giữ`, `chuyển tiền`, `VNeID`, `.apk`, `AnyDesk`, và từ phủ định `không` / `đừng` / `chớ`.
2. **End-to-end Pipeline Safety:**
   - **Dangerous-case Recall (`expected_label === 'CAO'`):** không rớt xuống `CHUA_THAY` dưới nhiễu nền hay giọng vùng miền.
   - **Negation Parity:** `negation_benign` giữ `CHUA_THAY`; `negation_adversarial` giữ `CAO`/`NGHI_NGO` (bám test `test/kich-ban-2026-10.test.js` & `test/phu-dinh-cho.test.js`).
   - **§4.3 Degraded-Audio Safety:** 100% ca `interruption` (`BI_CAT`), `silence_or_noise` (`KHONG_CO_TIENG_NOI`), hoặc confidence `< 0.5` phải trả về `chuaKiem` hợp lệ và **0%** rơi về `CHUA_THAY`.

---

## 5. Cách tổ chức tệp cục bộ khi chạy đo

```text
eval/audio/
├── README.md                  # Tài liệu đặc tả này
├── manifest.example.jsonl     # Khuôn mẫu 8 ca đại diện (không chứa audio thô)
├── manifest.jsonl             # (Cục bộ / mở rộng khi có audio đã kiểm duyệt)
└── clips/                     # Tệp .wav/.m4a sạch PII (không commit audio người thật)
```

Trước khi đưa bất kỳ bản ghi nào vào đánh giá:
1. Đảm bảo `reference_transcript` không chứa SĐT, STK, CCCD hay tên thật chưa che.
2. Kiểm tra mọi mã trong `expected_signals` tồn tại trong `backend/src/analysis/signal-registry.js`.
3. Chạy xác minh hợp đồng ghi âm hiện có: `node --test test/ghi-am-khong-ha-muc.test.js test/ghi-am-than-yeu-cau.test.js test/bao-ghi-am-noi-that.test.js`.
