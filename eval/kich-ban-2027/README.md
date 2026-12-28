# Năm thủ đoạn 2026–2027 và tin xé bong bóng

50 tin tự soạn ngày 28/12/2026: 30 tin lừa, 20 tin lành hoặc tin cảnh báo nói về cùng chủ đề.

- Đo trước khi viết luật 3.0.0: 32/50 đạt. Sau: 48/50.
- Tin và luật do cùng một người soạn nên đây là **bộ hồi quy**. Số ở đây không nói lên khả năng bắt tin lạ, và không được đưa vào `latest.json`.
- `tin-moi-28-12.jsonl` (74 tin tự soạn: 43 lừa, 31 lành, vi + en), dùng cho luật 3.2.0. Soạn trước khi chạy.
  - 28 tin lừa đầu (`tm1-`): trước khi vá luật im lặng ở 6 tin. 15 tin sau (`tm2-`) soạn trước khi chạy mẫu vá: im lặng 7 tin → 3 tin,
    đó là con số gần nhất với "tin lạ". Sau đó mới sửa tiếp theo cả hai phần, nên nay cả tệp là bộ hồi quy.
  - Thêm AI (`gemini-3.5-flash-lite`, 28/12/2026, 72/74 lượt trả lời): 37/43 tin lừa lên mức cao, không tin nào im lặng, không báo nhầm thêm.
- Hai tin lành đang bị báo oan, có từ trước khối này, để nguyên và ghi ra:
  - `kb27-lanh-01`: hướng dẫn sinh trắc học của ngân hàng bị nhắc "đòi giấy tờ tuỳ thân".
  - `kb27-lanh-11`: con dặn "ai kêu cài AnyDesk thì ba đừng làm". Thêm cụm để tắt mẫu này là tặng kẻ lừa một câu thần chú (§12).

## Bộ tin cho luật 3.3.0 (bớt báo oan, 28/12/2026)

- `tin-doc-lap-28-12.jsonl`: 707 tin tổng hợp (603 lành, 104 lừa): hai tác tử độc lập, Gemini và người viết luật soạn. **Đã đọc khi sửa luật, nay là bộ hồi quy.**
- `doc-lap-28-12-cham.jsonl`: 200 tin (150 lành, 50 lừa) do tác tử khác soạn, **không ai sửa luật được đọc**. Chỉ đếm số.

| Tin lành bị báo | Luật 3.2.0 | Luật 3.3.0 |
|---|---|---|
| Bộ kín 150 tin, đỏ / vàng | 4 / 5 | **3 / 5** |
| Tin nhắn thật 1.811 tin, đỏ / vàng | 9 / 122 | **8 / 97** |

Tin lừa của bộ kín: 32 đỏ, 8 vàng, 10 im lặng, hai bản luật như nhau.

⚠️ Trên tin lạ, báo oan gần như chưa giảm (9 → 8 trên 150). Mức giảm lớn chỉ có ở tin đã đọc. Phần còn lại là nhiều kiểu câu lẻ, mỗi kiểu một nguyên nhân.
Bộ kín đã chấm bốn lần trong lúc sửa, mỗi lần chỉ nhìn số, không sửa theo nó. Bộ này gần như không có link lành nên không đo được báo oan vì link.
