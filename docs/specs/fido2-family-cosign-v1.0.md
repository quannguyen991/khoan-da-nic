# Co-Sign v1.0 — người thân cùng ký, cho ngân hàng

Trạng thái: bản đề xuất và mã tham chiếu, 27/12/2026. **Chưa có ngân hàng nào nối, thử nghiệm hay đồng ý dùng.** `backend/server.js` không gắn route nào của lớp này.
Mã: [chia-khoa-ngan-hang.js](../../backend/src/chia-khoa-ngan-hang.js). Hợp đồng API: [co-sign-v1.0.openapi.json](co-sign-v1.0.openapi.json).

Chế độ gia đình trong app (`chia-khoa-thu-hai.js`) giữ nguyên: mặc định tắt, chỉ gửi khoảng tiền, màn "ngân hàng" là mô phỏng.

## Khoảng trống nó nhắm tới

Người cao tuổi chuyển 5 đến 10 triệu tới một người nhận mới. Theo bản tóm tắt chúng tôi đọc được của Phụ lục 01 Thông tư 50/2024/TT-NHNN, khoản tới 10 triệu, khi tổng cộng dồn chưa quá 20 triệu, thuộc loại A hoặc B, tức chưa buộc khớp sinh trắc học như loại C. Không thấy quy định nào về người thứ hai cùng duyệt cho khách hàng **cá nhân**.

Co-Sign là lớp cộng thêm, do khách tự bật. Nó **không thay** biện pháp xác thực mà ngân hàng phải làm cho từng loại giao dịch.

## Ai làm gì

1. Ngân hàng gọi `lapLenh` và nhận đề bài cho chính chủ.
2. Chính chủ ký bằng WebAuthn, hoặc W3C Secure Payment Confirmation (SPC). Với SPC, trình duyệt hiện số tiền và ký luôn số tiền đó; mã kiểm lại số tiền trong chữ ký.
3. Người thân mở app, thấy khoảng tiền, ngân hàng nhận, 4 số cuối và kết quả đối chiếu tên. Họ ký **đồng ý** hoặc **từ chối**; ý kiến nằm trong đề bài nên không ai lật lại được.
4. Đủ M chữ ký đồng ý thì ngân hàng gọi `dungLenh`, một lần duy nhất, với đúng số tiền và số tài khoản đã cam kết.

Người thân **không** dùng SPC, vì màn SPC hiện số tiền chính xác.

## txDigest

```
txDigest = SHA-256( txId || amountSpec || destBankBIN || destAccountMask || coPResult || seniorAssertionHash || expiresAt )
```

- `||` là nối **có độ dài đứng trước**: mỗi phần là 4 byte độ dài (big-endian) rồi tới UTF-8. Hai phần đầu luôn là `khoan-da/co-sign/v1.0` và nhãn `tx`. Nối trần thì `("12","3")` và `("1","23")` ra cùng một băm.
- `amountSpec` = `<mã khoảng>:<cam kết>`, cam kết = băm(muối 32 byte, số tiền, số tài khoản đầy đủ). Người thân chỉ thấy khoảng; ngân hàng vẫn chứng minh được đúng khoản. Phải có muối, vì số tiền dễ dò.
- `coPResult`: `MATCH`, `CLOSE_MATCH`, `NO_MATCH`, `UNAVAILABLE`. `UNAVAILABLE` nghĩa là **chưa đối chiếu được tên**, và phải hiện đúng như vậy.
- Kết quả mã hoá base64url, không đệm.

Véc-tơ mẫu, có test tính lại:

<!-- vec-to -->
```json
{
  "lenh": {
    "txId": "tx_vidu_0001",
    "amountSpec": "5_10:ZxnXaYCT5Je9H3zoYyOPssFJMBHMFcK6lekvqoayzoY",
    "destBankBIN": "970436",
    "destAccountMask": "****6789",
    "coPResult": "MATCH",
    "seniorAssertionHash": "ncJSDVop_pnUDQpB8c7VNqlgBlIOXY4EEmE9m3HVP8Y",
    "expiresAt": 1800000900000
  },
  "txDigest": "iaKq5V31OcWBGP47kfTw8I6dXO5mfxyETFxfTW9c_w8"
}
```

## Chống người nhà lạm dụng

| Rủi ro | Cách chặn |
|---|---|
| Con xem số dư, lịch sử chi tiêu | Không có trường nào chở chúng; đầu vào có trường lạ bị từ chối |
| Một người con giữ quyền phủ quyết | M trong N, mặc định đề xuất 1 trong 2; một lời từ chối không chặn người kia |
| Cả nhà cùng từ chối để giữ tiền | Van xả: sau 24 giờ chính chủ ký lại là đi được. Hoặc mở ngay bằng VNeID hay tại quầy |
| Con tự bật, tự đặt ngưỡng | Chính sách chỉ có hiệu lực khi `datBoi = CHINH_CHU`; ngân hàng phải kiểm điều này bằng phiên của chính chủ |

Không ai trả lời trong 15 phút thì trạng thái là `HET_HAN`: không phải đồng ý, cũng không phải từ chối.

## Quan hệ với pháp luật

Đọc ngày 27/12/2026. Phần "tóm tắt" là chưa đọc được nguyên văn. **Luật sư phải đối chiếu trước khi đem bản này tới ngân hàng.**

- **Thông tư 64/2024/TT-NHNN** (hiệu lực 1/3/2025). Khởi tạo thanh toán nằm trong nhóm Open API cơ bản (Điều 6). Bên thứ ba phải có hợp đồng với ngân hàng, và API khởi tạo thanh toán chỉ dành cho ngân hàng và tổ chức trung gian thanh toán (Điều 5 khoản 3). Vì vậy **Khoan Đã không tự khởi tạo lệnh**: ngân hàng chạy lớp này trong hệ thống của mình. Khách phải tra cứu và rút được sự đồng ý (Điều 11, 12). Chưa đọc được Phụ lục 02 về tiêu chuẩn kỹ thuật.
- **Thông tư 50/2024/TT-NHNN**: ngưỡng loại A, B, C lấy từ bản tóm tắt Phụ lục 01 và 02.
- **Thông tư 77/2025/TT-NHNN** (hiệu lực 1/3/2026) **thay Phụ lục 01, 02 và 04** của Thông tư 50. Chưa đọc được phụ lục mới, nên con số 10 và 20 triệu ở trên có thể đã đổi.

Nguồn: [Thông tư 50/2024](https://caselaw.vn/van-ban-phap-luat/413212-thong-tu-so-50-2024-tt-nhnn-ngay-31-10-2024-cua-thong-doc-ngan-hang-nha-nuoc-viet-nam-quy-dinh-ve-an-toan-bao-mat-cho-viec-cung-cap-dich-vu-truc-tuyen-trong-nganh-ngan-hang) · [Thông tư 77/2025](https://luatvietnam.vn/thong-tin/thong-tu-77-2025-tt-nhnn-sua-doi-thong-tu-50-2024-ve-an-toan-dich-vu-ngan-hang-truc-tuyen-423452-d1.html) · [Thông tư 64/2024](https://caselaw.vn/van-ban-phap-luat/413231-thong-tu-so-64-2024-tt-nhnn-ngay-31-12-2024-cua-thong-doc-ngan-hang-nha-nuoc-viet-nam-quy-dinh-ve-trien-khai-giao-dien-lap-trinh-ung-dung-mo-trong-nganh-ngan-hang)

## Giới hạn

- Chữ ký chỉ nói **ai đã ký**. Nó không nói khoản chuyển là đúng đắn: máy của người thân có thể bị chiếm, và người nhà cũng có thể là người lạm dụng.
- Kẻ gian giữ được nạn nhân qua 24 giờ thì van xả không cản được. Đó là cái giá của việc không giao quyền phủ quyết cho ai.
- Máy xác thực không hiện nội dung giao dịch; app của người thân phải tự hiện đúng.
- `doiTrongKhoa` phải nguyên tử (khoá dòng hoặc so sánh rồi đổi). Kho trong test nằm trong RAM.
- Mới kiểm bằng chữ ký ECDSA thật trên máy xác thực mô phỏng. Chưa thử với điện thoại thật, trình duyệt SPC thật hay ngân hàng nào.
