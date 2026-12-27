# Đối chiếu luật và chuẩn kỹ thuật (27–28/12/2026)

Máy đọc và đối chiếu, chưa có luật sư xem. Trang sbv.gov.vn chặn máy đọc nên **chưa đọc được nguyên văn** Công văn 6190. Trước khi trích nguyên văn vào tài liệu nộp, phải so với bản ký.

## Luật

| Nội dung | Kết quả | Viết thế nào cho đúng |
|---|---|---|
| Công văn 6190/NHNN-TT (14/7/2026) | Có thật | Ngân hàng phải triển khai xong **trước 1/3/2027**. Chỉ giữ lệnh khi **cả hai** đúng: số tiền từ hạn mức trở lên, và trong một năm trước chưa từng chuyển mức đó cho tài khoản nhận. Mặc định 400 triệu, chờ ít nhất 24 giờ. Khách tự hạ hạn mức được. Không viết "mọi giao dịch trên 400 triệu phải chờ 24 giờ" (div.gov.vn, hatinh.gov.vn) |
| Thông tư 77/2025/TT-NHNN, từ 1/3/2026 | Đúng, chữ khác | App ngân hàng phải tự thoát khi thấy **gỡ lỗi USB (ADB)**, gỡ lỗi, máy ảo, root. Văn bản không ghi "chế độ nhà phát triển" |
| Lời cảnh báo thực phẩm chức năng | Sai văn bản | Nằm ở **Nghị định 342/2025/NĐ-CP, Điều 5**: "Thực phẩm này không phải là thuốc **và** không có tác dụng thay thế thuốc chữa bệnh", kèm cụm "Thực phẩm bảo vệ sức khỏe". Luật 75/2025/QH15 có hiệu lực 1/1/2026 |
| Luật Thương mại điện tử 122/2025/QH15 | Đúng | Hiệu lực 1/7/2026. Điều 24: nghĩa vụ người bán hàng qua phiên trực tiếp |
| Luật 91/2025/QH15, NĐ 330/2026/NĐ-CP, Luật AI 134/2025/QH15 | Đúng | Hiệu lực 1/1/2026; 19/8/2026 (xử phạt an ninh mạng và dữ liệu cá nhân); 1/3/2026 |

## Kỹ thuật

| Nội dung | Kết quả |
|---|---|
| Bộ SMS tiếng Việt | Repo đúng là `trannguyenthaituan251209/vietnamese_sms_dataset`. README ghi CC BY 4.0 nhưng không có tệp LICENSE. Nhãn `1` gộp **cả quảng cáo rác lẫn lừa đảo**, không dùng làm nhãn "lừa đảo" thuần. Có dòng trùng |
| Phishing.Database | MIT, đang cập nhật |
| vn-badsite-filter (curbengh) | CC0 + MIT, **ngừng cập nhật từ 3/5/2025** |
| OpenPhish Community | Cấm dùng thương mại và cấm phân phối lại nếu không có văn bản đồng ý. Không đưa vào app |
| URLhaus | Không phải CC0. Miễn phí cho mục đích phi lợi nhuận, thương mại có thể phải trả phí. Không đưa vào app |
| api.vietqr.io/v2/banks | 78 mục, chỉ 50 mục hỗ trợ chuyển tiền |
| QR NAPAS | Có thêm mã `QRCASH` (rút tiền ATM). Thiếu trường 38.02 thì coi là `QRPUSH`, không được coi là QR hỏng |
| RFC 9474 | Khuyên dùng `RSABSSA-SHA384-PSS-Randomized`; có vector kiểm tra cho cả bốn biến thể. RFC 9578 loại 0x0002 dùng bản **Deterministic**, đừng lẫn |
| @contentauth/c2pa-web | Sàn "> 0.7.1" chưa đủ: bản được ghi là đã sửa CVE-2026-34711 là **0.8.3** |
| declarativeNetRequest | 30.000 luật động chỉ cho luật "safe"; luật khác tối đa 5.000. Regex giới hạn 2KB **sau khi biên dịch** |
| Quad9 | `dns.quad9.net`; Private DNS không chạy khi đang bật VPN |
