# VN-Canon, phép hợp mức và chuỗi phiên (Phase 2, luật 2.3.0)

## VN-Canon (`backend/src/analysis/vn-canon.js`)

Đọc lại tin viết né: `kho@n`, `ch/uy/ển`, ngoặc chen giữa, teencode, từ địa phương Nam và Trung. Bộ luật chạy trên câu gốc trước; bản đọc lại là lượt **cộng thêm**, không bao giờ thay hay bớt tín hiệu đã có. Tên miền, email và chuỗi từ 5 chữ số trở lên được giữ nguyên.

Đo trên 14.664 tin: 1.206 tin được đọc lại, 3 tin đổi mức (cả ba khớp nhãn đúng), 0 tin bị hạ, 0 tin lành bị nâng. Trên các bộ mẫu hiện có, recall và báo oan **không đổi** so với 2.2.0. Lợi ích chỉ thấy trên các câu né do chúng tôi tự viết, chưa phải số đo trên tin né thật.

## Hợp mức (`hop-muc.js`)

`NO_SIGNS_FOUND < SUSPICIOUS < HIGH`; lấy mức cao nhất của các nguồn. AI chỉ nâng được, không hạ được. Trường giải thích nằm trong nội bộ, không thêm vào hợp đồng `/api/analyze`.

## Chuỗi phiên (`src/lib/chuoi-phien.ts`)

Nhớ các bước đã thấy trong một lần mở app: mạo danh, cô lập, cài app, chuyển tiền, lừa lần hai. Chỉ nằm trong RAM, hết hạn sau 30 phút, không đổi mức.

"Hỏi người thân" soạn bản tóm tắt có che thông tin. Mặc định không kèm nội dung tin. Nó chỉ mở bảng chia sẻ của máy, nên app không nói là đã gửi.
