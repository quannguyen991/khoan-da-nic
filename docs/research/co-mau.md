# Cỡ mẫu

Mọi con số dưới đây do [tinh-co-mau.js](../../scripts/tinh-co-mau.js) tính, có test canh. α = 0,05 hai phía, lực kiểm định 80%.

## Nghiên cứu với người từ 60 tuổi

| Thiết kế | Hiệu ứng giả định | Cần phân tích | Đăng ký (bù 15% bỏ cuộc) |
|---|---|---|---|
| Cùng người, có và không có Khoan Đã | d = 0,5 | 34 | 40 |
| Hai nhóm riêng | d = 0,5 | 128 (64 mỗi nhóm) | 152 (76 mỗi nhóm) |

**d = 0,5 là giả định, không phải số đo.** Chúng tôi chưa có dữ liệu người dùng nào để ước lượng nó. Nếu hiệu ứng thật là 0,3 thì hai cỡ mẫu này không đủ. Nên chạy thử với 8 đến 10 người trước, chỉ để kiểm quy trình, không để ước lượng hiệu ứng.

## So hai phiên bản trên cùng một bộ mẫu (McNemar)

Cỡ mẫu phụ thuộc hai thứ: bao nhiêu phần trăm mẫu mà hai bản cho kết quả khác nhau, và chênh lệch ròng.

| Cặp khác nhau | Chênh ròng | Số mẫu cần |
|---|---|---|
| 10% | 5 điểm | 312 |
| 10% | 4 điểm | 489 |
| 8% | 4 điểm | 391 |
| 5% | 3 điểm | 434 |
| 5% | 2 điểm | 979 |
| 3% | 1 điểm | 2.353 |

Mức **400 đến 500 mẫu** chỉ đủ để thấy chênh lệch từ khoảng 3 đến 4 điểm. Muốn thấy chênh 1 điểm cần hơn 2.300 mẫu. Bộ 571 mẫu hiện tại vì vậy **không** kết luận được về những thay đổi nhỏ.

Hai lưu ý khi dùng:

- Số cần là số mẫu **thuộc đúng lát cắt đang so**. So recall thì chỉ đếm mẫu nguy hiểm; bộ hiện có 265.
- Nhiều biến thể của cùng một tin không phải mẫu độc lập. `khoanbench-adv` lấy lại mẫu theo tin gốc khi tính khoảng tin cậy.
