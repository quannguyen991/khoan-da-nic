# Gói ngôn ngữ ASEAN (Phase 5.2)

Ba gói **nháp**: `th-TH`, `ms-MY`, `fil-PH`, ở `backend/src/analysis/locale-packs/nhap/`. Chưa người bản ngữ nào duyệt, chưa có bộ mẫu để đo, và **không chạy trong phân tích**: sổ gói để chúng ngoài `PACKS`.

| Gói | Thanh toán | Nhắn tin | Đường dây nóng |
|---|---|---|---|
| th-TH | PromptPay | LINE, SMS | 1441 ([AOC](https://www.mdes.go.th/AOC1441/En)) |
| ms-MY | DuitNow | WhatsApp, SMS | 997 ([NSRC](https://www.malaysia.gov.my/en/categories/safety-and-community/cybersecurity)) |
| fil-PH | QR Ph, GCash, Maya | SMS, Viber, Messenger | 1326 (CICC, theo [danh sách của GSMA](https://www.gsma.com/solutions-and-impact/technologies/security/scams/wp-content/uploads/2026/11/APAC-reporting-bodies-1.pdf); chưa đối chiếu với trang của CICC) |

Khuôn chung do `kiemPack()` canh: chỉ dùng mã tín hiệu đã có, cấm trọng số và ngưỡng, đường dây nóng phải có nguồn.

Đưa một gói vào dùng cần: người bản ngữ duyệt từng mẫu, bộ mẫu lừa đảo và tin lành riêng, đo recall và báo oan, rồi mới chuyển sang `PACKS`.
