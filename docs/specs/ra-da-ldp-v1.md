# Ra-đa cộng đồng ε-LDP v1

Trạng thái: đã cài đặt và mô phỏng (27/12/2026). **Chưa có người dùng thật nào góp dữ liệu.** Mặc định TẮT.

## Nó trả lời câu gì

"Tuần này, dấu hiệu lừa đảo nào tăng rõ so với bốn tuần trước, tính trên những máy tự nguyện góp?"
Kết quả chỉ để hiển thị. Nó không đổi điểm, nhãn hay màn can thiệp (`anhHuongMuc: false`).

## Tham số (`backend/src/ldp/tham-so.json`)

| | Kênh A — tín hiệu | Kênh B — tên miền |
|---|---|---|
| Miền giá trị | 89 mã thủ đoạn (không có `MAN_SCAM_LIKE_WORDING`, mã đó không nói được thủ đoạn nào) | 4.096 ô băm |
| Cơ chế | L-OSUE: OUE (ε∞ = 3) rồi SUE (ε₁ = 2) | OLH, ε = 3, g = 21 |
| Kích thước | 12 byte (89 tín hiệu) | hạt giống 32 bit + y |
| Nhịp | 1 lần / 7 ngày | 1 lần / 6 chu kỳ (42 ngày) |
| Ngưỡng báo sóng | 4 sigma | 5 sigma (4.096 ô, 4 sigma cho sóng giả khoảng 1/8 lượt quét) |

Mọi xác suất là ngưỡng nguyên trên 2³², làm tròn về phía kín hơn. Test tính lại ε từ chính ngưỡng nguyên đó.

`co-che.js` có cả OUE, GRR và OLH đơn lượt. `chonCoChe()` chọn theo phương sai: với d = 73, GRR bắt đầu thắng ở ε ≈ 3,164.

## Bốn quyết định thiết kế

1. **Gửi cả khi không gặp gì.** Báo cáo rỗng (vector 0 đã làm nhiễu) trông như mọi báo cáo khác. Chỉ gửi khi gặp lừa đảo thì riêng việc có gửi đã lộ chuyện.
2. **Một tín hiệu mỗi báo cáo**, rút ngẫu nhiên từ những gì gặp trong chu kỳ. Gửi cả tập 5 tín hiệu ở ε = 3 thì ε thực là 15. Vì vậy con số ước lượng là "tỷ lệ máy rút trúng tín hiệu này", không phải "tỷ lệ máy gặp tín hiệu này".
3. **Gửi lúc mở app**, không gửi ngay sau khi kiểm tin.
4. **So với nền đo được**, không so với 0. Chưa đủ máy để thấy mức tăng 5% thì trả `warmupMode: true` và không báo gì.

## Cần bao nhiêu máy

| Cấu hình | Số máy để thấy tần suất 5% ở 4 sigma, nền biết chắc bằng 0 |
|---|---|
| OUE một lượt, ε = 3 | 1.412 |
| L-OSUE, ε∞ = 3, ε₁ = 2 (đang dùng) | khoảng 4.634 |

Ở đúng cỡ mẫu trên, xác suất vượt ngưỡng chỉ khoảng 50%. Khi nền cũng là số đo thì cần nhiều hơn: một chu kỳ 20.000 máy so với nền 40.000 cho xác suất khoảng 99,7%.

## Bảo đảm riêng tư, và chỗ nó dừng lại

- **Một báo cáo kênh A:** ε ≤ 2. **Một báo cáo kênh B:** ε ≤ 3.
- **Gửi lặp cùng một giá trị kênh A:** tổng không vượt ε∞ = 3, dù gửi bao nhiêu tuần.
- **Nhiều giá trị khác nhau:** tối đa ba giá trị được ghi nhớ mỗi 90 ngày, tức không quá 9 cho nội dung các giá trị đó.
- **Chưa bảo vệ:** thời điểm giá trị thay đổi. Người theo dõi được chuỗi báo cáo của cùng một máy có thể đoán "tuần này khác tuần trước". Đây là giới hạn chung của cách ghi nhớ kiểu RAPPOR. Chặn trên không cần giả định nào là tổng cộng dồn: 13 tuần × 2 = 26 trong 90 ngày cho kênh A, cộng 3 cho mỗi báo cáo kênh B.
- **Máy chủ thấy địa chỉ IP lúc nhận** như mọi yêu cầu web. Nó không được ghi vào kho; bộ đếm theo mạng chỉ nằm trong RAM dưới dạng băm có muối ngẫu nhiên.

## Chống đầu độc, và chỗ nó dừng lại

Có: giới hạn theo IP, mỗi mạng (/24 hoặc /48) không quá 20 báo cáo hoặc 5% tổng chu kỳ, loại báo cáo có số bit lệch quá 6 sigma, loại sai phiên bản.

Không có: cách kiểm "một máy một báo cáo". Muốn kiểm thì phải có mã máy, và có mã máy thì không còn ẩn danh. Kẻ có nhiều mạng vẫn đẩy được một tín hiệu lên. Vì ra-đa không đổi mức rủi ro nên hậu quả tối đa là một dòng ngữ cảnh sai.

## API

`POST /api/ra-da/bao-cao` nhận `{ v, a, b? }`, trả 202, 400 hoặc 429.
`GET /api/ra-da/song` đọc chu kỳ đã đóng gần nhất: `{ warmupMode, song[], mien, eps, anhHuongMuc: false }`.

## Tài liệu gốc

- Wang và cộng sự, *Locally Differentially Private Protocols for Frequency Estimation*, USENIX Security 2017.
- Arcolezi và cộng sự, [arXiv 2111.04636](https://arxiv.org/abs/2111.04636) (L-OSUE).
- Erlingsson và cộng sự, *RAPPOR*, CCS 2014.
- Kiểm toán framework DifferentialPrivacy của Apple, IEEE S&P 2026, [arXiv 2605.21378](https://arxiv.org/abs/2605.21378): lý do không dùng nhiễu số thực.
