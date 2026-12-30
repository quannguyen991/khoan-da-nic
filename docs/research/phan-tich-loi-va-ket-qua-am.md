# Phân tích lỗi và kết quả âm

Mọi phép đo ở đây **không gọi AI**. Hai bộ mẫu đo trên hai phiên bản luật khác nhau:

- Bộ chính: Bộ luật 4.2.0, đo ngày 30/12/2026 trên mã `2924f40`. Nguồn: `eval/results/latest.json`.
- Bộ chống né: bộ luật 2.4.0, đo ngày 27/12/2026, **chưa đo lại với bản mới**. Nguồn: `eval/results/khoanbench-adv.json`.

## Giới hạn lớn nhất

**Không có mẫu thật nào** từ người dùng đã đồng ý. Mọi con số đo trên mẫu tự soạn hoặc mẫu mở. Người soạn mẫu cũng là người viết luật, nên recall cao một phần là học tủ. Đừng đọc các số này như khả năng ngoài đời.

Lát tiếng Anh có 49 mẫu trên sàn 90. Mức recall tiếng Anh vì vậy rất lung lay: thêm một mẫu sai là đổi khoảng 3 điểm.

## Bộ chính, 571 mẫu

| Chỉ số | Kết quả | Ngưỡng |
|---|---|---|
| Recall mẫu nguy hiểm | 98,1% (260/265) | ≥ 95% |
| Báo cao nhầm ở mẫu lành | 1,2% (2/169) | ≤ 3% |
| Báo nhầm ở lát "chỉ được im" | **0,8% (1/125)** | **0%, chưa đạt** |

- Năm mẫu nguy hiểm bị bỏ sót đều ra "Nghi ngờ", không mẫu nào ra "Chưa thấy dấu hiệu".
- Không còn mẫu đáng nghi nào ra "Chưa thấy dấu hiệu" (bản 3.9.0 còn ba). Đừng coi đây là tiến bộ: lớp quét thứ hai đã học chính bộ mẫu này.
- Mười ba mẫu đáng nghi bị đẩy lên mức cao, thêm hai mẫu so với bản 2.4.0.
- Từ 2.4.0 đến 4.2.0, ba con số trong bảng không đổi. Các tín hiệu mới giúp ở tin lạ, không giúp ở bộ mẫu này.

## Bộ chống né, 200 tin gốc, 1.800 biến thể (bộ luật 2.4.0)

Tỉ lệ lật là phần tin nguy hiểm tụt mức sau khi bị biến đổi. Bản A0 chỉ đọc nguyên văn, bản A4 là bản đang chạy.

| Cách né | A0 | A4 |
|---|---|---|
| OB-3 | 22,5% | 8,5% |
| MM-2 | 6,2% | 3,1% |
| Chung mọi cách | 4,1% | 1,9% |

## Kết quả âm

1. **Hai lớp VN-Canon (A2) và ba luồng (A3) không cải thiện gì** trên bộ này. Mọi con số của A2 và A3 y hệt A1. Phần lợi ở OB-3 và MM-2 đến từ lớp nối chữ (A1). Giữ hai lớp kia là vì ca dựng riêng, không phải vì số đo ở đây.
2. **Cờ né lọc (A4) phải trả giá đắt.** Báo nhầm ở tin lành bị làm rối tăng từ 17,6% lên 83,8% (OB-1) và từ 8,8% lên 79,4% (OB-2). Độ vững tổng thể giảm từ 92,6% xuống 87,1%. Đó là chủ ý: tin lành thật hiếm khi viết rối như vậy. Nhưng "hiếm" là phán đoán, chưa phải số đo trên tin thật.
3. **Tin lành có câu ra lệnh cho máy (PI-1) bị nâng mức 61,8% số lần**, ở mọi bản kể cả A0. Các lớp mới không sửa được.
4. **Không thấy khác biệt nào ở bốn kiểu tiêm lệnh PI** giữa A0 và A4: không cặp nào lệch.
5. **MM-2 giảm một nửa nhưng chưa đủ mẫu để kết luận**: 4 cặp lệch, p = 0,125.
6. **A5 không phải thử nghiệm với AI thật.** Nó giả lập AI bị chiếm và trả về rỗng. Nó chỉ cho thấy khoá `max(luật, AI)` giữ được mức của luật.

## Chưa đo

- Có AI: hạn mức dịch vụ đã hết. Lời nhắc 1.5.0 chưa được đo lại, nên số AI của bản cũ không áp dụng cho bản này.
- Ảnh thật qua OCR: MM-1 và MM-2 chỉ giả lập chữ sau OCR.
- Giọng nói thật của người cao tuổi, giọng vùng miền.
- Độ trễ trên điện thoại. Số độ trễ hiện có đo trên máy tính.
- Tác dụng với người dùng. Xem [mau-dang-ky-truoc-osf.md](mau-dang-ky-truoc-osf.md).
