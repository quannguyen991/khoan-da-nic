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
- `doc-lap-28-12-b.jsonl`: 200 tin (150 lành, 50 lừa) do tác tử khác soạn. Giữ kín suốt luật 3.3.0, **mở ra khi làm 3.4.0**, nay là bộ hồi quy.

| Tin lành bị báo | Luật 3.2.0 | Luật 3.3.0 |
|---|---|---|
| Bộ kín 150 tin, đỏ / vàng | 4 / 5 | **3 / 5** |
| Tin nhắn thật 1.811 tin, đỏ / vàng | 9 / 122 | **8 / 97** |

Tin lừa của bộ kín: 32 đỏ, 8 vàng, 10 im lặng, hai bản luật như nhau.

⚠️ Trên tin lạ, báo oan gần như chưa giảm (9 → 8 trên 150). Mức giảm lớn chỉ có ở tin đã đọc. Phần còn lại là nhiều kiểu câu lẻ, mỗi kiểu một nguyên nhân.
Bộ kín đã chấm bốn lần trong lúc sửa, mỗi lần chỉ nhìn số, không sửa theo nó. Bộ này gần như không có link lành nên không đo được báo oan vì link.

## Luật 3.4.0 (bớt báo oan đợt hai, 28/12/2026)

Cách làm: chấm từng mẫu trong bộ luật (bỏ mẫu đó thì gỡ được mấy tin lành, mất mấy tin lừa) trên 12.924 tin, rồi sửa mẫu đọc nhầm ý.

- `doc-lap-28-12-c.jsonl`: 320 tin (260 lành, 60 lừa) do tác tử độc lập soạn, đã đọc khi sửa. Bộ hồi quy.
- `kin-28-12-cham.jsonl`: 380 tin (300 lành, 80 lừa) do tác tử khác soạn, **không ai sửa luật được đọc**. Chỉ đếm số và tên tín hiệu.

| Tin lành bị báo (đỏ / vàng) | Luật 3.3.0 | Luật 3.4.0 |
|---|---|---|
| Bộ kín mới, 300 tin | 3 / 7 | **2 / 7** |
| Tin nhắn thật, 1.811 tin | 8 / 97 | **7 / 54** |
| `doc-lap-28-12-c`, 260 tin (đã đọc) | 3 / 12 | **2 / 6** |

Tin lừa của bộ kín mới: 46 đỏ, 18 vàng, 16 im lặng, hai bản luật như nhau.

⚠️ Mức giảm trên tin nhắn thật chủ yếu là tin khuyến mãi nhà mạng bảo soạn tin tới đầu số ngắn. Tin nhắn thật đã được đọc khi sửa luật.
Trên tin lạ chỉ 10 → 9 trên 300, chưa đủ để nói là đã giảm. Chỗ duy nhất làm bộ kín nhích là sửa lỗi nền "gần đây" đọc thành "ấn đây".

## Luật 3.5.0 (mười hai tín hiệu mới, 28/12/2026)

- `hoc-28-12.jsonl`: 340 tin (120 lành, 220 lừa) do tác tử độc lập soạn, **đã đọc khi viết mẫu**. Bộ để học: số đẹp ở đây không chứng minh gì.
- `kin-28-12-lan-2-cham.jsonl`: 360 tin (200 lành, 160 lừa) do tác tử khác soạn, **không ai sửa luật được đọc**. Chỉ đếm số và tên tín hiệu.

| Tin lừa: im / vàng / đỏ | Luật 3.4.0 | Luật 3.5.0 |
|---|---|---|
| Bộ kín lần 2, 160 tin | 52 / 51 / 57 | **44 / 57 / 59** |
| Bộ kín lần 1 (`kin-28-12-cham`), 80 tin | 16 / 18 / 46 | **12 / 19 / 49** |
| Tin nhắn thật, 696 tin | 256 / 221 / 219 | **133 / 341 / 222** |

Tin lành: hai bộ kín giữ nguyên (193 / 6 / 1 và 291 / 7 / 2). Tin nhắn thật thêm một tin vàng, là tin mời nạp tiền bị ghi nhãn lành.
Không tin nào tụt mức.

⚠️ Tin nhắn thật đã được đọc khi viết mẫu, nên 256 → 133 là số đẹp hơn thực tế. Trên tin lạ số tin lọt giảm khoảng một phần sáu
(68 → 56 trên 240), và **vẫn còn hơn một phần năm tin lừa lạ lọt qua luật khi không có AI**.

## Luật 3.6.0 (đọc đúng tin gõ không dấu, 28/12/2026)

- `nha-mang-28-12.jsonl`: 80 tin kiểu nhà mạng, ngân hàng, giao hàng do tác tử độc lập soạn, **đã đọc**. Bộ để học.
- `kin-28-12-lan-3-cham.jsonl`: 80 tin, nửa còn lại của lần soạn đó, **không ai sửa luật được đọc**. Chỉ đếm số và tên tín hiệu.

Cùng một tin, đo hai lần: giữ nguyên và bỏ hết dấu. Chỉ luật, không AI.

| Tin đã bỏ dấu | Luật 3.5.0 | Luật 3.6.0 |
|---|---|---|
| Lành bị báo, kho đã mở, 2.109 tin | 137 | **102** |
| Lừa bị im, kho đã mở, 2.599 tin | 417 | **416** |
| Lành bị báo, các bộ kín, 823 tin | 52 | **44** |
| Lừa: im / vàng / đỏ, các bộ kín, 615 tin | 150 / 183 / 282 | **151 / 175 / 289** |

Tin giữ nguyên trên các bộ kín: lành không đổi (31 / 823 bị báo), lừa im 156 → 158, đỏ 289 → 291. Phần đổi chủ yếu là tin vốn gõ không dấu.

Kèm ba mẫu mời bấm link lạ (ai xem trang cá nhân, thanh toán bị từ chối, điền mật khẩu hay số thẻ) và sửa một lỗi chính tả
trong mẫu cũ ("danh ba người vay" thành "danh bạ người vay").

⚠️ Con số 137 → 102 đẹp hơn thực tế vì bảng đọc chữ dựng từ chính kho đã mở. Trên tin lạ mức giảm khoảng một phần sáu,
và bản này KHÔNG bắt thêm được tin lừa lạ nào đáng kể.
Tin không dấu vẫn bị báo nhầm nhiều hơn tin có dấu: 102 so với 47 trên cùng 2.109 tin.
Dựng lại bảng: `node scripts/lap-bang-doc-dau.js` (không đọc các bộ kín).
