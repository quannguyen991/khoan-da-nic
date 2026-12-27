# Bàn phím, nhịp thở, ba hình, giọng đọc (Phase 3)

Trạng thái 27/12/2026: đã biên dịch và có test. **Chưa thử trên điện thoại thật, chưa có người cao tuổi nào dùng thử.**

## Bàn phím

- Chạy ở tiến trình `:ime`. Manifest từ chối quyền INTERNET cho tiến trình này. Android chỉ thực thi việc đó **từ bản 11**; máy cũ hơn chỉ còn bảo đảm ở mức mã nguồn (test canh rằng không có lệnh mạng).
- `laTruongMatKhau` giữ nguyên văn. Thêm: ô có `IME_FLAG_NO_PERSONALIZED_LEARNING` cũng không đọc, không đo.
- Bộ nhớ tạm chỉ được đọc khi bác bấm "Dán". Nội dung đánh dấu nhạy cảm thì dán mà không xét.

### Nhắc khi gõ vội (mặc định TẮT)

Dải nhắc hiện khi trong cùng 60 giây có **cả hai**: nhịp gõ lệch từ 3 độ lệch chuẩn so với nền của chính người đó, và một ngữ cảnh tiền bạc (dán số tài khoản hay VietQR, gõ 6 chữ số hay cụm từ hay gặp) ở app nhắn tin hoặc trình duyệt trong danh sách cho phép.

Yêu cầu gốc muốn vừa có nền 14 ngày, vừa chỉ dùng RAM và xoá khi rời ô. Hai điều này mâu thuẫn. Cách giải: chữ, phím và ngữ cảnh chỉ ở RAM và bị xoá; máy giữ lại đúng 10 con số tổng hợp (trung bình, phương sai, số ngày), quên dần với hằng số 14 ngày. Tắt là xoá hết.

**Bàn phím không đổi được nút gửi của Zalo hay Messenger.** Nó chỉ đổi phím gửi của chính nó thành giữ 3 giây.

Mô phỏng: người gõ đều tay, 400 phiên có dán số tài khoản, nhắc nhầm tối đa 12 (ngưỡng trong test). Bản đầu nhắc nhầm 32 phiên vì mẫu 20 phím quá nhỏ cho tỷ lệ xoá. Đây là người gõ **giả lập**, chưa phải số đo trên người thật; chưa có bằng chứng nhịp gõ thay đổi thế nào khi bị thúc ép.

## Nhịp thở

4 giây vào, 6 giây ra, sáu nhịp. Máy không chỉnh được độ mạnh rung thì **không rung**, dùng vòng tròn và tiếng nhỏ. Tắt bằng một chạm, có nhớ lựa chọn. Bản web luôn dùng vòng tròn.

## Ba hình

Ba hình vẽ khác nhau (hai việc "đừng" có gạch chéo), chữ ngắn và nút nghe đọc. Hình trên nền trắng từ 7:1. Khung và nút dùng chung một bộ kiểu: `src/components/kieu-man-canh-bao.ts`. Không có hẹn giờ tự đóng. Đây là mục tiêu theo WCAG 2.2 mức AAA cho hai phần này; chưa có kiểm toán tiếp cận.

## Giọng đọc

Android và trình duyệt không cho biết giọng thuộc miền nào, nên app **không ghi "giọng Bắc / Trung / Nam"**. Bác nghe thử từng giọng máy đang có rồi chọn. Có hai lời gọi: "Bác ơi" và "Cô chú ơi".
