# Bộ luyện 12/2026 — 320 tin, chia đôi: nửa luyện và nửa chấm

Do máy soạn ngày 23/12/2026 (`nguon = tu_soan`), nhãn do máy gán, chưa người duyệt. **Không phải tin thật.**

| Tệp | Nội dung | Đã đọc để viết luật? |
|---|---|---|
| `ke-lai-luyen.jsonl` | 80 lời bác kể lại cuộc gọi, không dấu câu, tiếng địa phương | Có |
| `ke-lai-cham.jsonl` | 80 lời kể cùng kiểu | **Không** |
| `tin-nhan-luyen.jsonl` | 80 tin của người gửi, cách nói vòng | Có |
| `tin-nhan-cham.jsonl` | 80 tin cùng kiểu | **Không** |

Mỗi tệp: 45 CAO, 10 NGHI_NGO, 25 lành.

## Số đo, chỉ bộ luật, không AI

| CAO bắt đúng | Luật 1.8.0 | Luật 1.9.0 |
|---|---|---|
| Nửa luyện | 23/90 | 77/90 |
| **Nửa chấm** | **25/90** | **39/90** |

Ở nửa chấm, tin CAO bị im hẳn: 49 → 32. Tin lành bị nâng lên "Nghi ngờ": 1 → 2 trên 50; không tin nào lên CAO.

⚠️ **Chỉ được trích số của nửa chấm.** Khoảng cách 77 và 39 là do luật thuộc đúng chữ của nửa luyện.
⚠️ Nhóm `NGHI_NGO` gần như không bắt được (0/20 ở nửa chấm).
⚠️ Ai đọc nội dung nửa chấm để sửa luật thì nó thành bộ hồi quy, phải ghi lại ở đây.
