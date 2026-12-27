# Khoan Đã — Tiện ích Trình duyệt (Chrome / Edge)

Tiện ích bảo vệ Tầng 0 chạy **100% cục bộ trên máy tính** (Manifest V3, quyền `activeTab`, `declarativeNetRequest`, `offscreen`, `connect-src 'none'` cho trang tiện ích và zero lời gọi mạng ra ngoài trong content script / popup), không gửi lịch sử duyệt web, URL hay nội dung biểu mẫu ra máy chủ ngoài:

- **Đối chiếu tên miền offline bằng SHA-256 hash-prefix & Bloom filter (`tang0-rules.js`)**: nhận diện tên miền mạo danh cơ quan nhà nước / ngân hàng (`.top`, `.xyz`, tên ghép như `govdichvucongvn.com`, `vietpostvn.com`, punycode / ngoài ASCII, IP thuần, danh sách hash cục bộ) và link rút gọn, luôn giữ allowlist chính thức sạch.
- **DOM Form Guard (`content.js`)**: trên các trang ngoài allowlist (bao gồm cả iframe), tự động phát hiện biểu mẫu nhập thông tin nhạy cảm (mã OTP, CCCD/CMND, CVV/số thẻ, PIN ngân hàng; giữ im lặng với ô mật khẩu thông thường trên HTTPS trừ khi tên miền đáng ngờ hoặc trang dùng `http:`) và nút/liên kết tải `.apk`, AnyDesk, UltraViewer, RustDesk; chặn các sự kiện DOM `submit`, `click` nút gửi (gồm nút `type="button"` mang nhãn gửi/OK/Tiếp/→), và `Enter` `keydown` ở pha capture trên `window` kèm `stopImmediatePropagation()` trong **5 giây** (lưu ý: kịch bản của trang tự gọi trực tiếp `form.submit()` hoặc `fetch` không qua sự kiện DOM nằm ngoài phạm vi cô lập của content script), đi kèm nút thoát tiếp cận `>= 52px` (`Tôi ổn · Đóng` / `I'm OK · Dismiss`) — không bao giờ khóa vĩnh viễn.
- **Popup kiểm tra nhanh (`popup.js`, song ngữ VI/EN)**: dán đường link, tên miền hoặc tin nhắn để kiểm tra Tầng 0 cục bộ trên máy, kèm nút thoát `>= 52px`.
- **Dừng lại trước trang có trong danh sách (`nen.js`, `canh-bao.html`)**: trình duyệt tự so địa chỉ với 270 tên miền từng xuất hiện trong tin lừa đảo và 76 mẫu tên nhái cơ quan, ngân hàng. Trúng thì mở trang hỏi lại, luôn có nút "vẫn vào". Tiện ích không ghi lại trang nào. Sinh lại luật bằng `node scripts/dung-dnr.js`; nguồn và giấy phép ghi trong tệp đó.
- **Khung chạy mô hình trong máy (`offscreen.html`)**: mới là khung. **Chưa đóng gói mô hình nào**, nên chưa làm gì thêm cho việc phát hiện.

Vì cần chuyển hướng trang, Chrome sẽ hỏi quyền "đọc và thay đổi dữ liệu trên mọi trang web" khi cài.

## Cách cài thử (Developer Mode)
1. Mở Chrome hoặc Microsoft Edge, truy cập `chrome://extensions` (hoặc `edge://extensions`).
2. Bật **Developer mode** (Chế độ dành cho nhà phát triển).
3. Bấm **Load unpacked** (Tải tiện ích đã giải nén) và chọn thư mục `D:\KHOAN-DA-24H\extension`.

## Kiểm tra cú pháp JS
Chạy `node --check extension/tang0-rules.js` (tương tự cho `content.js` và `popup.js`) và chạy bộ test `node --test test/extension-form-guard.test.js test/nhung-tu-dong-29-11.test.js`.
