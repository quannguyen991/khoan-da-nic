'use strict';
/**
 * GÓI NHÁP TIẾNG THÁI — khung để người bản ngữ làm tiếp (27/12/2026).
 *
 * ⚠️ NHÁP: chưa người bản ngữ nào duyệt, chưa có bộ mẫu để đo. Không dùng để phân tích tin của ai.
 *    Sổ gói không trả gói này ra trừ khi gọi thẳng `layPackNhap`.
 * Tiếng Thái không có dấu cách giữa các từ nên mẫu không dùng \\b.
 */
module.exports = {
  locale: 'th-TH', language: 'th', localePackVersion: 'th-TH@0.1.0-draft', trangThai: 'draft',
  supportedCountryProfiles: ['TH'],
  hoSo: {
    quocGia: 'TH', duongThanhToan: ['PromptPay'], ungDungNhanTin: ['LINE', 'SMS'],
    duongDayNong: { so: '1441', ten: 'Anti Online Scam Operation Center (AOC)', nguon: 'https://www.mdes.go.th/AOC1441/En', xemNgay: '2026-12-27' },
  },
  directPatterns: {
    CRED_OTP_SHARE: [
      { pattern: '(บอก|ส่ง|แจ้ง|ขอ).{0,12}(รหัส\\s*)?otp', scope: 'khong_canh_bao' },
    ],
    FIN_SAFE_ACCOUNT: [
      { pattern: 'โอนเงิน.{0,40}(บัญชี(ปลอดภัย|กลาง)|ตรวจสอบ)', scope: 'khong_canh_bao' },
    ],
    MAN_SECRECY: [
      { pattern: 'ห้าม(บอก|เล่า).{0,20}(ใคร|ครอบครัว|ลูก)', scope: 'khong_canh_bao' },
    ],
    MAN_FEAR_THREAT: [
      { pattern: '(หมายจับ|อายัดบัญชี|คดีฟอกเงิน)', scope: 'khong_canh_bao' },
    ],
  },
  suppressors: {}, verifiedChannelSuppressed: [], verifiedRelationshipSuppressed: [],
  institutionTerms: ['ตำรวจ', 'ธนาคาร', 'สรรพากร', 'ดีเอสไอ'], paymentTerms: ['PromptPay'], credentialTerms: ['รหัส otp', 'รหัสผ่าน'], deviceTerms: [], moneyMoveTerms: ['โอนเงิน'],
};
