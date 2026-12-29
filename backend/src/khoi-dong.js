'use strict';
/** Mở cổng cho máy chủ. `server.ts` (bản chạy thật) và `taoServer` (chạy riêng backend) cùng đi qua đây. */
/*
 * Node mặc định đóng kết nối rỗi sau 5 giây. Phía trước (Render) giữ sẵn kết nối để gửi lượt sau; hễ máy chủ bận tính
 * hơn 5 giây thì bộ hẹn giờ nổ trước khi kịp đọc lượt đang chờ, và người dùng thấy 502. Render khuyên tăng hai số này.
 */
const GIU_KET_NOI_MS = 120_000;

/*
 * Bộ luật biên dịch khoảng 2.000 mẫu ở lần dùng đầu (đo: hơn 1 giây trên máy phát triển, gần 9 giây ở 0,1 CPU). Làm sẵn
 * TRƯỚC khi mở cổng: Render chỉ chuyển người dùng sang bản mới khi nó trả lời được, nên không ai phải chờ việc này.
 * Bốn câu để đi qua cả chữ thuần ASCII (V8 biên dịch riêng), chữ có dấu và chữ không dấu.
 */
const CAU_HAM_NONG = [
  'https://vi-du-ham-nong.example/dang-nhap',
  'Cháu chào bác, chiều nay cháu qua đưa bác đi khám nhé. Bác nhớ mang theo sổ.',
  'Toi la can bo cong an, ba chuyen tien vao tai khoan tam giu ngay hom nay.',
  'Công an đây, bác đọc mã OTP và chuyển tiền ngay, không được nói với ai.',
];

function hamNong() {
  try {
    const { analyze } = require('./analysis/pipeline');
    for (const vanBan of CAU_HAM_NONG) analyze({ vanBan });
  } catch (e) {
    console.error('[khoi-dong] không hâm nóng được:', e?.message); // chậm lượt đầu còn hơn không mở được cổng
  }
}

function batDauNghe(app, { cong, host }, khiXong) {
  hamNong();
  const may = app.listen(cong, host, khiXong);
  may.keepAliveTimeout = GIU_KET_NOI_MS;
  may.headersTimeout = GIU_KET_NOI_MS + 5000; // phải dài hơn thời gian giữ kết nối
  return may;
}

module.exports = { batDauNghe };
