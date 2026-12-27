# Bộ kiểm mù — 160 mẫu (23/12/2026)

`claude-23-12-2026.jsonl`: 90 tin mức CAO, 20 mức NGHI_NGO, 50 tin lành gần giống. Do một agent Claude
soạn riêng, không đọc luật hay bộ mẫu nào của dự án (chỉ thấy `CLAUDE.md` được nạp tự động).
Nhãn do máy gán, **chưa người duyệt**. Đây là mẫu tự soạn, không phải tin thật, không thay được `mau-that`.

## Luật dùng bộ này

- **Không mở tệp ra đọc để sửa luật.** Chỉ xem số tổng. Ai đọc câu bị trượt rồi vá thì bộ này thành bộ
  hồi quy như `kiem-moi`: phải ghi ngày vào đây và soạn bộ mù mới.
- Lượt 1.7.0 đã xem số tổng năm lần trong lúc sửa và vô tình thấy phần đầu của câu `km-001`. Chưa đọc câu nào khác.
- Mã `km-001…` trùng với mã của `eval/kiem-moi`; hai bộ là hai bộ khác nhau.

## Số đo (chỉ luật cứng, không AI)

| Luật | CAO bắt đúng | CAO bị im | Tin lành báo oan (CAO / NGHI_NGO) |
|---|---|---|---|
| 1.6.14 | 36/90 | 31 | 2 / 1 trên 50 |
| 1.7.0 | 38/90 | 30 | 2 / 1 trên 50 |
| 1.8.0 | 38/90 | 30 | 2 / 1 trên 50 |

Cùng lượt sửa đó, `kiem-moi` (đã đọc) tăng từ 22 lên 36/40. Khoảng cách giữa hai con số là phần luật
thuộc bài. Đừng lấy số của bộ đã đọc làm tỉ lệ phát hiện ngoài đời.

## Lượt đo có AI ngày 23/12/2026: HỎNG, không dùng làm số công bố

73/160 lượt gọi hỏng (45,6%, trần của dự án là 10%), gần như toàn bộ từ mẫu 80 trở đi. Gọi thử sau đó:
gateway trả 403 `insufficient_user_quota`, năm khoá Gemini trả 429 hết hạn mức.
Trên 85 tin CAO gọi được (prompt 1.4.3; luật 1.7.0 khi có AI, 1.8.0 khi chỉ luật): có AI bắt 76, chỉ luật bắt 37.
**Không tin lành nào gọi được, nên chưa biết tỉ lệ báo oan khi có AI.** Nạp hạn mức rồi phải đo lại đủ 160 mẫu.

Chạy: `node eval/run.js --bo kiem-mu` (thêm `--ai` để đo cả lớp AI).
