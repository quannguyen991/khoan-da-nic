# Hồ sơ nghiên cứu và tái lập

Ngày lập: 27/12/2026. **Chưa có nghiên cứu nào với người dùng được chạy.** Đây là khung chuẩn bị, chưa phải kết quả.

| Tài liệu | Nội dung |
|---|---|
| [co-mau.md](co-mau.md) | Cỡ mẫu, tính lại được bằng `node scripts/tinh-co-mau.js` |
| [mau-dang-ky-truoc-osf.md](mau-dang-ky-truoc-osf.md) | Mẫu đăng ký trước trên OSF, chưa nộp |
| [chuoi-cung-ung.md](chuoi-cung-ung.md) | SBOM CycloneDX 1.6 và danh mục SLSA Build L2 |
| [phan-tich-loi-va-ket-qua-am.md](phan-tich-loi-va-ket-qua-am.md) | Chỗ sai, chỗ không cải thiện, chỗ chưa đo |

## Chạy lại các con số

| Lệnh | Ra gì | Thời gian trên máy dựng |
|---|---|---|
| `node eval/run.js --offline` | Bộ chính 571 mẫu, chỉ bộ luật | khoảng 12 giây |
| `node eval/khoanbench-adv.js` | 200 mẫu, 9 kiểu né, tắt từng lớp A0–A5 | khoảng 80 giây |
| `node scripts/tinh-co-mau.js` | Cỡ mẫu | dưới 1 giây |
| `node scripts/tao-sbom.js` | SBOM | dưới 1 giây |

Ba lệnh sau không gọi mạng và cho cùng kết quả khi chạy lại. Lệnh đầu cũng vậy khi có `--offline`. Mỗi tệp kết quả ghi kèm phiên bản luật, phiên bản dữ liệu, commit và việc cây mã có thay đổi chưa commit hay không.
