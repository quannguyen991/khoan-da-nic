'use strict';
/**
 * GÓI NHÁP TIẾNG MÃ LAI — khung để người bản ngữ làm tiếp (27/12/2026).
 *
 * ⚠️ NHÁP: chưa người bản ngữ nào duyệt, chưa có bộ mẫu để đo. Không dùng để phân tích tin của ai.
 *    Sổ gói không trả gói này ra trừ khi gọi thẳng `layPackNhap`.
 * Tiếng Indonesia gần tiếng Mã Lai; gói này chỉ nhắm Malaysia.
 */
module.exports = {
  locale: 'ms-MY', language: 'ms', localePackVersion: 'ms-MY@0.1.0-draft', trangThai: 'draft',
  supportedCountryProfiles: ['MY'],
  hoSo: {
    quocGia: 'MY', duongThanhToan: ['DuitNow', 'Touch n Go eWallet'], ungDungNhanTin: ['WhatsApp', 'SMS'],
    duongDayNong: { so: '997', ten: 'National Scam Response Centre (NSRC)', nguon: 'https://www.malaysia.gov.my/en/categories/safety-and-community/cybersecurity', xemNgay: '2026-12-27' },
  },
  directPatterns: {
    CRED_OTP_SHARE: [
      { pattern: '\\b(beri|berikan|hantar|kongsi)\\b.{0,24}\\b(nombor tac|kod tac|kod otp|tac)\\b', scope: 'khong_canh_bao' },
    ],
    FIN_SAFE_ACCOUNT: [
      { pattern: '\\b(pindahkan|masukkan) wang\\b.{0,40}\\bakaun (selamat|siasatan)\\b', scope: 'khong_canh_bao' },
    ],
    MAN_SECRECY: [
      { pattern: '\\bjangan (beritahu|bagitahu)\\b.{0,24}\\b(sesiapa|keluarga|anak)\\b', scope: 'khong_canh_bao' },
    ],
    MAN_FEAR_THREAT: [
      { pattern: '\\bwaran tangkap\\b', scope: 'khong_canh_bao' },
      { pattern: '\\bakaun (anda )?(akan )?dibekukan\\b', scope: 'khong_canh_bao' },
    ],
  },
  suppressors: {}, verifiedChannelSuppressed: [], verifiedRelationshipSuppressed: [],
  institutionTerms: ['polis', 'bank negara', 'lhdn', 'mahkamah'], paymentTerms: ['DuitNow', 'Touch n Go eWallet'], credentialTerms: ['nombor tac', 'kata laluan'], deviceTerms: [], moneyMoveTerms: ['pindahkan wang'],
};
