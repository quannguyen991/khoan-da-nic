'use strict';
/**
 * HỒ SƠ QUỐC GIA của gói ngôn ngữ chính thức. CHỈ DỮ LIỆU THAM KHẢO: không phải mẫu dò, không đổi điểm.
 * Đường dây nóng chỉ ghi khi có nguồn đã xem. Chưa xem thì để `null`, không đoán số.
 */
module.exports = {
  'vi-VN': { quocGia: 'VN', duongThanhToan: ['NAPAS 247', 'VietQR'], ungDungNhanTin: ['Zalo', 'Messenger', 'SMS'], duongDayNong: null },
  // en-US dùng cho nhiều nước nên không có một đường dây nóng chung.
  'en-US': { quocGia: null, duongThanhToan: ['Zelle', 'Venmo', 'Faster Payments', 'PayNow', 'Osko'], ungDungNhanTin: ['WhatsApp', 'iMessage', 'SMS'], duongDayNong: null },
};
