# Gói Bloom cỡ lớn (v1, 28/12/2026)

Script: `scripts/dung-bloom-lon.js`. Test: `test/bloom-lon.test.js`.

- 550.000 tên miền: dưới 1 MB ở mức nhầm 0,1%, dưới 1,5 MB ở mức 0,01% (có test tính cỡ).
- Script không tự tải gì. Người dựng bản đặt tệp nguồn vào một thư mục kèm `nguon.json` khai giấy phép. Nguồn OpenPhish và URLhaus bị từ chối.
- `moGoi()` đổi tệp sang đúng dạng mà `taoBoKhopHash` (Node) và `BoLocTenMien.apDungTapHashJson` (Android) đang đọc.
- Trúng Bloom chỉ có nghĩa "cần xem lại". Gói nhỏ có hash-prefix vẫn là thứ quyết định chặn.

**Chưa có gói 550.000 tên miền thật.** Bản đang chạy vẫn là gói nhỏ đi kèm. Phishing.Database (MIT) còn cập nhật; vn-badsite-filter (CC0/MIT) ngừng cập nhật từ 3/5/2025.
