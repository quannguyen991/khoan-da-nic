# Mẫu đăng ký trước (OSF Preregistration)

**Chưa nộp.** Chỗ trong ngoặc vuông phải điền trước khi thu dữ liệu. Nộp rồi thì không sửa; muốn đổi thì ghi thành phần sai khác so với đăng ký.

## 1. Thông tin nghiên cứu

- Tên: [Khoan Đã có giúp người từ 60 tuổi nhận ra yêu cầu đáng ngờ không?]
- H1 (chính): khi có Khoan Đã, người tham gia chọn dừng lại đúng ở tin lừa đảo nhiều hơn khi không có.
- H2 (an toàn): khi có Khoan Đã, tỉ lệ dừng nhầm ở tin thật **không tăng quá** [10] điểm phần trăm.
- H1 đúng mà H2 sai thì **không** được kết luận là có ích: người dùng chỉ sợ hơn chứ không phân biệt tốt hơn.

## 2. Thiết kế

- Cùng người, chéo hai lượt, thứ tự được cân bằng. Hai bộ tin A và B tương đương, mỗi bộ [12] tin gồm [6] lừa đảo và [6] thật.
- Phân ngẫu nhiên vào bốn ô (thứ tự × bộ tin) theo khối 4, danh sách do người không gặp người tham gia giữ.
- Người chấm không biết lượt nào có app.
- Phương án hai nhóm riêng chỉ dùng nếu chạy thử cho thấy học từ lượt một ảnh hưởng rõ sang lượt hai.

## 3. Lấy mẫu

- Dữ liệu có sẵn: chưa có dữ liệu nào được thu tại thời điểm đăng ký.
- Người từ 60 tuổi, tự dùng điện thoại, đọc được tiếng Việt cỡ chữ của app.
- Đăng ký 40 người để có 34 người phân tích được (xem [co-mau.md](co-mau.md)).
- Dừng khi đủ 40 người hoặc tới ngày [..]. Không xem kết quả giữa chừng để quyết định dừng.

## 4. Biến số

- Kết cục chính: số tin lừa đảo dừng đúng trừ số tin thật dừng nhầm, mỗi người mỗi điều kiện.
- Kết cục phụ: thời gian tới lúc quyết định; có chọn hỏi người thân không; có đọc phần "chưa kiểm được" không; mức lo lắng tự báo trước và sau.
- Ghi lại mọi lần bấm "Tôi ổn".

## 5. Phân tích

- H1: t-test cặp hai phía, α = 0,05, kèm khoảng tin cậy 95% và d. Nếu phần dư lệch rõ thì báo thêm Wilcoxon.
- H2: khoảng tin cậy một phía 95% của chênh lệch tỉ lệ dừng nhầm, so với ngưỡng đã ghi.
- Kiểm hiệu ứng thứ tự bằng mô hình hỗn hợp có biến lượt và bộ tin.
- Loại người bỏ giữa chừng ở lượt hai; báo số bị loại và lý do. Không loại vì "kết quả lạ".
- Mọi phân tích khác ghi là thăm dò.

## 6. Đạo đức

- Cần hội đồng đạo đức của một cơ sở có thẩm quyền chấp thuận **trước khi** mời người đầu tiên. Chưa có.
- Không dùng tiền thật, tài khoản thật hay tin nhắn riêng của người tham gia. Tin mẫu không mang tên hay số điện thoại của người có thật.
- Nói trước đây là buổi thử với tin mẫu. Không gọi điện giả, không gây hoảng để đo phản ứng.
- Cuối buổi giải thích từng tin và để lại số của người thân, ngân hàng do chính họ chọn. Dừng lúc nào cũng được, không cần lý do.
- Người thân được mời ngồi cùng nhưng không trả lời hộ.

## 7. Công bố

- Đăng cả khi kết quả là không khác biệt. Mã phân tích và dữ liệu đã bỏ danh tính đăng cùng lúc.
- Nêu rõ người làm nghiên cứu cũng là người làm app.
