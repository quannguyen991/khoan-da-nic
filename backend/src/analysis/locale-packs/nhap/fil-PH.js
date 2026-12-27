'use strict';
/**
 * GÓI NHÁP TIẾNG PHILIPPINES — khung để người bản ngữ làm tiếp (27/12/2026).
 *
 * ⚠️ NHÁP: chưa người bản ngữ nào duyệt, chưa có bộ mẫu để đo. Không dùng để phân tích tin của ai.
 *    Sổ gói không trả gói này ra trừ khi gọi thẳng `layPackNhap`.
 * Tin ở đây hay trộn tiếng Anh; phần thuần tiếng Anh để gói en-US lo.
 */
module.exports = {
  locale: 'fil-PH', language: 'fil', localePackVersion: 'fil-PH@0.1.0-draft', trangThai: 'draft',
  supportedCountryProfiles: ['PH'],
  hoSo: {
    quocGia: 'PH', duongThanhToan: ['QR Ph', 'GCash', 'Maya'], ungDungNhanTin: ['SMS', 'Viber', 'Messenger'],
    duongDayNong: { so: '1326', ten: 'CICC Inter-Agency Response Center', nguon: 'https://www.gsma.com/solutions-and-impact/technologies/security/scams/wp-content/uploads/2026/11/APAC-reporting-bodies-1.pdf', xemNgay: '2026-12-27' },
  },
  directPatterns: {
    CRED_OTP_SHARE: [
      { pattern: '\\b(ibigay|ipadala|i-?send|sabihin)\\b.{0,20}\\b(ang|yung|iyong)\\b.{0,12}\\b(otp|mpin|code)\\b', scope: 'khong_canh_bao' },
    ],
    FIN_SAFE_ACCOUNT: [
      { pattern: '\\b(ilipat|ipadala)\\b.{0,16}\\bpera\\b.{0,40}\\bligtas na account\\b', scope: 'khong_canh_bao' },
    ],
    MAN_SECRECY: [
      { pattern: '\\bhuwag (mong )?(sabihin|ipaalam)\\b.{0,24}\\b(kahit kanino|pamilya|anak)\\b', scope: 'khong_canh_bao' },
    ],
    MAN_FEAR_THREAT: [
      { pattern: '\\bwarrant of arrest\\b.{0,30}\\b(laban sa|ikaw|mo)\\b', scope: 'khong_canh_bao' },
      { pattern: '\\bkakasuhan ka\\b', scope: 'khong_canh_bao' },
    ],
  },
  suppressors: {}, verifiedChannelSuppressed: [], verifiedRelationshipSuppressed: [],
  institutionTerms: ['pulis', 'nbi', 'bangko'], paymentTerms: ['QR Ph', 'GCash', 'Maya'], credentialTerms: ['otp', 'mpin'], deviceTerms: [], moneyMoveTerms: ['magpadala ng pera'],
};
