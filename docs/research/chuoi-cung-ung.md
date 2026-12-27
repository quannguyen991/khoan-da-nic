# Chuỗi cung ứng phần mềm

## SBOM

```powershell
node scripts/tao-sbom.js
```

Ra `dist/sbom.cdx.json`, định dạng CycloneDX 1.6, sinh từ `package-lock.json` và `build.gradle`, không gọi mạng. Mã băm lấy từ tệp khoá. Cùng tệp khoá thì ra cùng một SBOM, kể cả số sê-ri, nên so hai bản dựng được.

**Chưa đủ:** chưa có phụ thuộc bắc cầu của Gradle, thư viện hệ thống Android và mô hình AI chạy ở nhà cung cấp. Tệp tự khai `aggregate: incomplete`. Tệp cũng chưa được đối chiếu với lược đồ chính thức của CycloneDX, vì lược đồ đó chưa có trong dự án. Bản 1.7 chỉ nên chuyển khi công cụ đọc SBOM phía nhận đã hỗ trợ.

## Danh mục SLSA Build L2

**Hiện trạng: chưa đạt L1.** Bản APK dựng trên máy cá nhân, không có chứng thực nguồn gốc nào đi kèm.

| Yêu cầu | Mức | Hiện nay |
|---|---|---|
| Có tệp chứng thực nói bản dựng ra từ mã nào, bằng lệnh nào | L1 | Chưa |
| Người tải lấy được chứng thực đó | L1 | Chưa |
| Dựng trên nền tảng dựng riêng, không phải máy cá nhân | L2 | Chưa. Web dựng trên Render nhưng Render không cấp chứng thực cho dự án này; APK dựng tay |
| Chứng thực do chính nền tảng dựng tạo và ký | L2 | Chưa |
| Người tải kiểm được chữ ký của chứng thực | L2 | Chưa |

Việc đã có mà L2 không đòi: khoá phiên bản npm kèm mã băm; khoá ký APK không nằm trong kho mã; thông tin phiên bản luật và dữ liệu đi kèm mỗi lần đo.

### Đường ngắn nhất tới L2

1. Dựng APK và web bằng GitHub Actions chạy trên máy của GitHub, `npm ci`, ghim action theo mã commit.
2. Sinh SBOM trong cùng lượt dựng.
3. Tạo chứng thực bằng `actions/attest-build-provenance`, đính kèm bản phát hành.
4. Ghi vào trang tải lệnh `gh attestation verify <tệp> --repo <kho>`.
5. Quyết định khoá ký APK nằm ở đâu. Đưa khoá lên nơi dựng là đánh đổi thật: mất khoá là mất quyền cập nhật app. Có thể dựng ở đó, ký ở máy riêng, rồi ghi rõ hai bước.

Chưa tạo workflow nào trong kho: tệp đó sẽ chạy ngay khi đẩy mã lên, nên cần chủ dự án quyết định.
