# Soi ảnh biên lai trên máy (Phase 4)

Trạng thái 27/12/2026: đã cài đặt và có test. Kho mẫu khung màn hình đang **rỗng**. Chưa thử trên ảnh biên lai thật.

Vào từ mục "Soi ảnh biên lai" trong Cài đặt, hoặc "Soi biên lai trên máy" trong bảng chia sẻ của Android. Lối này không gọi `/api/analyze`; ảnh không rời máy. Mục chia sẻ "Khoan Đã" thường thì vẫn gửi ảnh đi kiểm như trước.

| Tầng | Kiểm gì | Tình trạng |
|---|---|---|
| 0 | Dấu Canva, Photoshop, Figma, Chromium... trong khối mô tả của tệp; khổ ảnh | Chạy. Zalo và Messenger thường xoá khối mô tả, nên không thấy dấu không nói lên gì |
| 1 | dHash + pHash + phân bố màu, so với mẫu | Mã chạy, **chưa có mẫu**. Tạo bằng `scripts/tao-mau-man-hinh.mjs` từ ảnh thật |
| 2 | Chữ số lệch dòng hay khác cỡ; dấu chấm phẩy; số và chữ; ngày giờ; tên cá nhân nhận tiền "cơ quan"; địa chỉ không phải gov.vn | Chạy trên APK. Bản web không có bộ đọc chữ, nên khai là chưa kiểm |

Không dùng ELA. Không nói ảnh thật hay giả. Luôn nhắc xem số dư trong app ngân hàng.

**Không kiểm định dạng mã giao dịch.** Không tìm thấy ngân hàng nào công bố định dạng, và các nguồn trái ngược nhau. Màn hình khai mục này ở phần chưa kiểm.

## Số đo

- Hình chữ số, 2.100 ảnh **tự sinh** (7 phông, 5 cỡ, nén JPEG 60 đến 95, nghiêng tới 2 độ): 0/700 ảnh đều bị báo; bắt 696/700 ảnh có một số lệch 9–18% chiều cao; bắt 579/700 ảnh có một số khác cỡ 20%, 117 ảnh khai là không đo được, 4 ảnh bỏ lọt.
- Tầng 1 và phần chữ trên khung 332 × 720: p95 khoảng 3 đến 5 ms, đo trên **máy tính**. Chưa đo trên điện thoại; thời gian OCR và giải nén ảnh chưa tính, nên chưa thể nói đã đạt mục tiêu 150 ms.
