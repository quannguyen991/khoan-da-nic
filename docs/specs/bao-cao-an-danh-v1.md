# Báo cáo ẩn danh bằng thẻ RSA mù (v1, 28/12/2026)

Mã nguồn: `backend/src/blind-rsa.js`, `src/lib/blind-rsa.ts`. Test: `test/blind-rsa.test.js`.
Chuẩn: RFC 9474, biến thể `RSABSSA-SHA384-PSS-Randomized`, khoá 2048 bit. Không phải bản cài của Privacy Pass (RFC 9576/9578): kiểu thẻ 0x0002 ở đó dùng biến thể Deterministic, nên hai bên không dùng chung thẻ được.

## Các bước

1. `GET /api/bao-cao-an-danh/khoa` trả `{ ngay, kid, n, e }`. Khoá đổi mỗi ngày theo giờ Việt Nam.
2. Máy bác sinh 32 byte ngẫu nhiên, ghép nhãn giao thức và ngày, mã hoá PSS, làm mù rồi gửi `POST /api/bao-cao-an-danh/the { kid, mu: [...] }`, tối đa 3 thẻ.
3. Máy chủ ký số đã làm mù. Máy bác gỡ mù và **tự kiểm chữ ký**; sai thì bỏ. Không có bước này, máy chủ có thể gài chữ ký hỏng riêng cho từng người để nhận ra họ.
4. Khi muốn báo, ở lượt gọi khác: `POST /api/bao-cao-an-danh { ngay, kid, tienTo, chuKy, loai, giaTri }`. Mỗi thẻ dùng một lần, hết hạn sau ngày hôm sau.

Chỉ nhận hai loại: `ten_mien`, và `bam_stk` là SHA-256 của `BIN:SỐ TÀI KHOẢN`. Không nhận lời kể hay tên người.

## Đồng thuận

Cần đủ 10 thẻ, 3 ngày khác nhau, và có ngày từ 3 mạng khác nhau. Đủ thì mục đó chuyển sang `cho_nguoi_duyet`. **Không có đường nào tự đưa vào danh sách chặn.**

## Bảo vệ được gì

| Câu hỏi | Trả lời |
|---|---|
| Máy chủ nối được báo cáo với lượt xin thẻ không? | Không, về mặt mật mã |
| Kho có mã người dùng, mã máy, IP không? | Không. Mã mạng băm bằng muối chỉ có trong RAM; sang ngày chỉ còn con số |
| Một người báo nhiều lần? | Mỗi thẻ một lần; mỗi mạng tối đa 60 thẻ một ngày |

## Không bảo vệ được gì

- **Máy chủ vẫn nhìn thấy IP ở tầng kết nối** trong lúc xử lý. Mã nguồn không ghi lại, nhưng nơi đặt máy chủ có thể ghi. Muốn giấu hẳn phải có trạm chuyển tiếp độc lập (OHTTP, RFC 9458). Chưa làm.
- **Thời điểm có thể nối hai lượt với nhau** khi có rất ít người dùng, nhất là xin thẻ xong nộp ngay. App nên xin thẻ lúc mở máy.
- "3 thẻ mỗi máy" do app tự giữ. Người có nhiều mạng vẫn gom được nhiều thẻ; đồng thuận chỉ làm việc đó tốn công hơn.
- Mã băm số tài khoản dò ngược được, vì số tài khoản ngắn. Đừng gọi nó là ẩn danh.
- Khoá ký chỉ ở RAM: máy chủ khởi động lại thì thẻ chưa dùng mất hiệu lực, app xin lại.

## Chưa làm

- Chưa có màn hình nào trong app gọi giao thức này.
- Chưa chạy bộ vector kiểm tra ở phụ lục A của RFC 9474. Test hiện tại dùng OpenSSL làm bên kiểm độc lập.
- Chưa có chuyên gia mật mã nào soát.
