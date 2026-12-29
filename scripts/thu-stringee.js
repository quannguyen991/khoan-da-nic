// Thử xem khoá Stringee trong .env có dùng được không: node scripts/thu-stringee.js
// Chỉ ĐỌC nhật ký cuộc gọi. Không gọi, không nhắn, không tốn tiền, không in khoá.
require('dotenv').config({ quiet: true });
const { docCauHinh, kiemKetNoi } = require('../backend/src/stringee');

const CAU = {
  ket_noi_duoc: 'Nối được với Stringee. Khoá dùng được.',
  chua_cai: 'Chưa có khoá: thêm STRINGEE_API_KEY_SID và STRINGEE_API_KEY_SECRET vào file .env.',
  bi_tu_choi: 'Stringee từ chối khoá. Kiểm lại hai dòng trong .env xem đã chép đủ chưa.',
  may_chu_loi: 'Stringee trả lời lỗi. Thử lại sau.',
  khong_toi_duoc: 'Không tới được api.stringee.com. Kiểm mạng.',
};

kiemKetNoi(docCauHinh()).then((kq) => {
  console.log(CAU[kq]);
  process.exitCode = kq === 'ket_noi_duoc' ? 0 : 1;
});
