# Đối chiếu số tổng đài với trang chính thức (27–28/12/2026)

Máy đọc trang web để đối chiếu, chưa ai gọi thử số nào. Số ngân hàng chỉ được hiện sau khi **người** duyệt bằng `scripts/duyet-so-ngan-hang.js`.
"Đã mở" là đọc được chính trang đó. "Chỉ mục" là chỉ thấy qua đoạn trích của máy tìm kiếm, yếu hơn.

## Khác với số trong bản yêu cầu v3

| Bản yêu cầu ghi | Trang chính thức | Cách xử lý |
|---|---|---|
| Vietcombank: `VCB KT TOANBO` → 6167 | Chỉ khoá **thẻ**. Khoá ngân hàng số là `VCB KHOA DIGIBANK` → 6167 (tin 25/8/2026) | Phải nêu cả hai, ghi rõ mỗi câu khoá cái gì |
| VPBank: `VPB NHDT KHOA` → 8149 | Chỉ khoá **ngân hàng số**, không khoá thẻ | Ghi rõ |
| MB: `MB KHOATHE SOCMND` → 8136 | Cần thêm 4 số đầu và 4 số cuối của thẻ, bài viết nói về thẻ tín dụng (chỉ mục) | Không hiện cú pháp này |
| EVN 1900 1288 | Chỉ của **Hà Nội**. Số chung cả nước là **1558** từ 15/8/2026 | Dùng 1558 |
| A05 / CA Hà Nội 069.219.4053 | Không xác nhận được, các nguồn ghi đơn vị khác nhau | Không hiện. Dùng 113 và công an phường, xã |
| nghidinh15.vfa.gov.vn đóng 1/4/2025 | Hai nguồn chính thức nói khác nhau | Không dẫn người dùng tới, không khẳng định ngày đóng |

## Khớp với trang chính thức

| Nơi | Số | Mức kiểm | Nguồn |
|---|---|---|---|
| Vietcombank | 1900 545413 | đã mở, 25/8/2026 | vietcombank.com.vn, cảnh báo giả mạo tháng 8 |
| BIDV | 1900 9247 | đã mở | bidv.com.vn/vn/ca-nhan/lien-he |
| VietinBank | 1900 558 868 | đã mở, 2/7/2025 | vietinbank.vn |
| Agribank | 1900 558818 | đã mở, 26/2/2024 | agribank.com.vn/vn/lien-he |
| Techcombank | 1800 588 822 | đã mở | techcombank.com/en/contact-us |
| MB | 1900 545426 | **chỉ mục** (trang chặn máy đọc) | mbbank.com.vn |
| ACB | 1900 54 54 86 | đã mở | acb.com.vn/en/contact-us |
| VPBank | 1900 545415 | đã mở | prime.vpbank.com.vn |
| EVN cả nước | 1558 | đã mở | evn.com.vn, thông báo 15/8/2026 |
| BHXH | 1900 9068 | đã mở | baohiemxahoi.gov.vn |
| Báo cuộc gọi, tin lừa đảo | 156; nhắn `LD [số] [nội dung]` gửi 5656 | đã mở | nospam.vncert.vn |
| Công an | 113 | đã mở | congan.hanoi.gov.vn |
| Cấp cứu | 115 | đã mở; đang nhập dần vào 113, vẫn dùng được | tphcm.chinhphu.vn, 4/11/2026 |
| Cục An toàn thực phẩm | (024) 38464489 | đã mở | vfa.gov.vn/lien-he |
| Tra hồ sơ công bố sản phẩm | congbosanpham.vfa.gov.vn | đã mở | |
| Cổng công khai y tế | congkhaiyte.moh.gov.vn | **không mở được lúc kiểm** | |
