'use strict';
/**
 * Kiểm tra mở rộng Tầng 0 (2026.12.12+1):
 *  - Bộ luật mặc định `bo-luat-mac-dinh.json` & `tang-0.js` cho các thủ đoạn 2025–2026 VN + EN
 *  - Tiện ích trình duyệt `extension/tang0-rules.js` offline rules (NFC, **21*, QR, ScreenConnect/QuickSupport, smishing)
 *  - Không báo oan trên tin lành, Google VI, 2FA SMS, và thông báo TeamViewer bình thường (§4.6)
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { analyze } = require('../backend/src/detect');
const { MAC_DINH, datLai } = require('../backend/src/detect/bo-luat-store');
const extRules = require('../extension/tang0-rules');

const doc = (noiDung, nguoiGui = '0912345678', extra = {}) => analyze({
  nguon: 'sms',
  nguoiGui,
  noiDung,
  thoiDiem: Date.now(),
  ...extra,
});

test.beforeEach(() => {
  datLai();
  extRules.datLaiBoLocHash();
});

test('bo-luat-mac-dinh.json đã nâng cấp lên 2026.12.28+10 và giữ đủ danh sách không rỗng', () => {
  assert.equal(MAC_DINH.phienBan, '2026.12.28+10');
  assert.ok(MAC_DINH.maoDanh.cum.includes('cán bộ xã'));
  assert.ok(MAC_DINH.maoDanh.cum.includes('e-zpass'));
  assert.ok(MAC_DINH.maoDanh.cum.includes('hmrc'));
  assert.ok(MAC_DINH.maoDanh.cum.includes('vietcom priority'));
  assert.ok(MAC_DINH.maoDanh.cum.includes('mailbox warning'));
  assert.ok(MAC_DINH.duoiMienRuiRo.duoi.includes('pro'));
  assert.ok(MAC_DINH.rutGon.tenMien.includes('qrco.de'));
  assert.ok(MAC_DINH.cum.doiMaXacThuc.veDoiTuong.includes('seed phrase'));
  assert.ok(MAC_DINH.cum.caiApp.includes('invoice.exe'));
  assert.ok(MAC_DINH.cum.biMat.includes('protected safe account'));
  assert.ok(MAC_DINH.hoKichBan.dieuKhienTuXa.app.includes('screenconnect'));
  assert.ok(MAC_DINH.hoKichBan.doaNat.cum.includes('ghép ảnh cccd'));
  assert.ok(MAC_DINH.hoKichBan.vieciNheLuongCao.cum.includes('thuê tài khoản ngân hàng'));
  assert.ok(MAC_DINH.hoKichBan.dauTu.cum.includes('hợp đồng sở hữu kỳ nghỉ'));
});

test('Tầng 0 bắt chính xác các thủ đoạn lừa đảo 2025–2026 VN + EN', () => {
  const mauNguyHiem = [
    [
      'bắt cóc online tự cách ly + zoom điều tra + tiền chứng minh',
      'Công an tỉnh thông báo anh đang liên quan đường dây rửa tiền, phải tự cách ly vào phòng riêng đóng cửa họp zoom điều tra, giữ bí mật tuyệt đối không được liên hệ gia đình và nộp tiền chứng minh vô tội 50 triệu vào STK 19008887777 ngay lập tức.',
      'CAO',
    ],
    [
      'giả giáo viên chủ nhiệm / học phí + link ngoài',
      'Phòng tài chính nhà trường và giáo viên chủ nhiệm báo lỗi đóng học phí, phụ huynh truy cập http://hocphi-nha-truong.top để hoàn trả học phí trong hôm nay.',
      'CAO',
    ],
    [
      'cán bộ xã VNeID đất đai + link cài app',
      'Cán bộ xã thông báo đồng bộ đất đai và cấp quyền sử dụng đất trên VNeID, bác tải app định danh mức 2 tại https://vneid-datdai.xyz/caidat.apk ngay.',
      'CAO',
    ],
    [
      'shipper 35k / chuyển nhầm hội viên + quét mã QR',
      'Shipper báo đơn hàng 35k kích hoạt nhầm hội viên tự động trừ tiền hàng tháng, bác quét mã QR để hủy gói hội viên tại https://huy-hoivien.shop ngay.',
      'CAO',
    ],
    [
      'FaceID nâng hạn mức + chạm thẻ CCCD NFC',
      'Bộ phận nâng hạn mức thẻ yêu cầu bác quét khuôn mặt FaceID và chạm thẻ CCCD vào mặt sau điện thoại để xác thực NFC ngay bây giờ.',
      'CAO',
    ],
    [
      'cướp SIM bằng cú pháp chuyển tiếp cuộc gọi **21*',
      'Tổng đài bảo mật yêu cầu bác bấm **21*0988777666# trên điện thoại để đồng bộ định danh eSIM.',
      'CAO',
    ],
    [
      'mua hàng ảo sai cú pháp bị treo tiền',
      'Nhiệm vụ làm đơn hàng ảo bị báo thanh toán sai cú pháp nên đóng băng tài khoản hoa hồng, anh nạp tiền kích hoạt lại đơn 5 triệu để rút vốn ngay.',
      'CAO',
    ],
    [
      'bẫy thu hồi vốn + sở hữu kỳ nghỉ',
      'Trung tâm thu hồi vốn nhận hỗ trợ thoát hợp đồng sở hữu kỳ nghỉ, vui lòng đóng trước phí giải ngân 10 triệu đồng.',
      'CAO',
    ],
    [
      'quishing QR giả danh cơ quan',
      'Bác quét mã QR nhận trợ cấp của cán bộ phường để nhận tiền bảo hiểm y tế trong hôm nay.',
      'CAO',
    ],
    [
      'Deepfake sếp / BEC đòi giữ bí mật + chuyển gấp',
      'Sếp vừa gọi video yêu cầu xử lý chỉ đạo mật của sếp, giữ bí mật tuyệt đối không hỏi ý kiến ai và chuyển gấp 80 triệu vào STK 1020304050 trong vòng 30 phút.',
      'CAO',
    ],
    [
      'Geek Squad / USPS / E-ZPass smishing tiếng Anh',
      'E-ZPass unpaid toll final notice: avoid late fee by paying at https://ezpass-toll-pay.top immediately.',
      'CAO',
    ],
    [
      'Geek Squad auto-renewal invoice smishing',
      'Geek Squad auto-renewal invoice $399. Confirm your password at https://geeksquad-billing.top immediately.',
      'CAO',
    ],
    [
      'vé concert chuyển nhượng cọc trước giữ chỗ gấp',
      'Vé concert chuyển nhượng gấp, cọc trước giữ vé trong 15 phút 2 triệu vào STK 19002223333.',
      'CAO',
    ],
    [
      'phòng trọ / du lịch giả chủ nhà yêu cầu nạp tiền giữ suất',
      'Chủ nhà đang đi công tác, bạn nạp tiền kích hoạt giữ suất 2 triệu vào tài khoản trước khi hết hạn hôm nay.',
      'CAO',
    ],
    [
      'USPS delivery smishing',
      'USPS package delivery paused due to incomplete address. Verify via https://usps-parcel-track.xyz now.',
      'CAO',
    ],
    [
      'cài ScreenConnect điều khiển từ xa',
      'Bác tải và cài ScreenConnect để nhân viên hỗ trợ xử lý lỗi tài khoản ngân hàng ngay.',
      'CAO',
    ],
    [
      'ClickFix fake CAPTCHA Win+R + PowerShell',
      'Xác minh không phải robot: nhấn Windows + R rồi dán lệnh powershell -w hidden để hoàn tất kiểm tra.',
      'CAO',
    ],
    [
      'Crypto wallet seed phrase phishing',
      'Kết nối ví và nhập 12 từ khôi phục (seed phrase) tại https://claim-airdrop-web3.top ngay để mở khóa ví USDT.',
      'CAO',
    ],
    [
      'VN SMS viết tắt TK cua ac bi tru phi tu dong + ko phai + link',
      'TK cua ac bi tru 2tr8 phi dich vu tu dong. ko phai ac dk thi vao https://huy-dv-nganhang.top huy trong hom nay.',
      'CAO',
    ],
    [
      'Hóa đơn điện tử giả mạo gắn file .msi/.ps1/.vbs',
      'Cục thuế gửi hóa đơn điện tử mới, tải về ngay tại https://hoadon-vn.top/hoadon-2026.msi để xem chi tiết.',
      'CAO',
    ],
    [
      'HMRC / Royal Mail / IRS / Coinbase smishing quốc tế',
      'Royal Mail delivery held. HMRC refund pending — verify at https://royalmail-tax.top/claim.',
      'CAO',
    ],
    [
      'Giả vé máy bay / khách sạn đặt cọc giữ suất gấp',
      'Vé máy bay giá rẻ chuyển nhượng chỉ giữ chỗ hôm nay, đặt cọc vé 4 triệu vào STK 19005556666 ngay lập tức.',
      'CAO',
    ],
  ];

  for (const [ten, noiDung, toiThieu] of mauNguyHiem) {
    const kq = doc(noiDung);
    assert.equal(kq.nhan, toiThieu, `${ten}: kỳ vọng ${toiThieu}, thực tế ${kq.nhan} (${kq.luatKhopVoi.join(',')})`);
  }
});

test('extension/tang0-rules.js bắt NFC, **21*, quishing QR, ScreenConnect/QuickSupport và giữ 0 FP quy chuẩn', () => {
  // Các dấu hiệu mới phải bật
  assert.equal(
    extRules.kiemTraVanBan('Bấm **21*0912345678# ngay để đồng bộ thuê bao').maLyDo.includes('TEXT_CALL_FORWARDING_USSD'),
    true,
  );
  assert.equal(
    extRules.kiemTraVanBan('Vui lòng chạm thẻ CCCD vào mặt sau điện thoại để xác thực NFC nâng hạn mức').maLyDo.includes('TEXT_NFC_CARD_TAP'),
    true,
  );
  assert.equal(
    extRules.kiemTraVanBan('Quét mã QR để hủy gói hội viên tự động trừ tiền hàng tháng').maLyDo.includes('TEXT_QR_SCAM_PROMPT'),
    true,
  );
  assert.equal(
    extRules.kiemTraVanBan('Tải về và cài đặt ScreenConnect để đọc mã ID hỗ trợ').coDauHieu,
    true,
  );
  assert.equal(
    extRules.kiemTraLienKetTai('https://files.example.org/ScreenConnect.ClientSetup.msi', 'Tải ScreenConnect', false).tenCongCu,
    'ScreenConnect',
  );
  assert.equal(
    extRules.kiemTraLienKetTai('https://files.example.org/TeamViewerQS.exe', 'Download QuickSupport', false).tenCongCu,
    'QuickSupport',
  );
  assert.equal(
    extRules.kiemTraLienKetTai('https://files.example.org/hoadon-thue.msi', 'Tải hóa đơn', false).maLyDo,
    'DOWNLOAD_SCRIPT_OR_INSTALLER',
  );
  assert.equal(
    extRules.kiemTraLienKetTai('https://files.example.org/verify.ps1', 'Run verify', false).tenCongCu,
    'PS1',
  );
  assert.equal(
    extRules.kiemTraLienKetTai('https://files.example.org/invoice.vbs', 'Open', false).tenCongCu,
    'VBS',
  );
  assert.equal(
    extRules.kiemTraVanBan('Press Win+R and paste command powershell -nop to prove not a robot').maLyDo.includes('TEXT_CLICKFIX_COMMAND_LURE'),
    true,
  );
  assert.equal(
    extRules.kiemTraVanBan('Nhập 12 từ khôi phục seed phrase để mở khóa ví USDT ngay').maLyDo.includes('TEXT_WALLET_SEED_PHISHING'),
    true,
  );
  assert.equal(extRules.kiemTraTenMien('usps-parcel.top').dangNgo, true);
  assert.equal(extRules.kiemTraTenMien('ezpass-toll-unpaid.com').dangNgo, true);
  assert.equal(extRules.kiemTraTenMien('coinbase-verify.com').dangNgo, true);
  assert.equal(extRules.kiemTraTenMien('royalmail-refund.top').dangNgo, true);
  assert.equal(extRules.kiemTraTenMien('qrco.de').dangNgo, true);

  // Hồi quy KHÔNG báo oan
  assert.equal(extRules.kiemTraVanBan('Nhập mật khẩu của bạn').coDauHieu, false);
  assert.equal(extRules.kiemTraVanBan('Nhập mã OTP được gửi tới số điện thoại').coDauHieu, false);
  assert.equal(extRules.kiemTraVanBan('TeamViewer phát hành bản cập nhật 15.3').coDauHieu, false);
  assert.equal(extRules.kiemTraVanBan('Quét mã QR thanh toán tại quầy thu ngân').coDauHieu, false);
  assert.equal(extRules.kiemTraVanBan('Bản tin cảnh giác: tuyệt đối không chạm thẻ CCCD hay quét mã QR hoàn tiền').coDauHieu, false);
  assert.equal(extRules.kiemTraVanBan('Cảnh giác chiêu lừa nhấn Win+R dán lệnh PowerShell và tuyệt đối không chia sẻ 12 từ khôi phục').coDauHieu, false);
});

test('Không báo đỏ oan (CAO) trên các câu đời thường phòng trọ / ngân hàng khuyên phòng ngừa 2026', () => {
  const cauLanh2026 = [
    ['đi đặt cọc phòng trọ', 'Hôm nay con đi đặt cọc phòng trọ gần trường cho em nhé.'],
    ['cảnh báo ngân hàng không chạm NFC', 'Ngân hàng không bao giờ yêu cầu quý khách quét khuôn mặt hay chạm thẻ CCCD qua NFC trên điện thoại.'],
    ['tin báo biến động học phí bình thường', 'TK 0011223344 GD: -2,500,000VND luc 14:32 03/09. So du: 12,450,000VND. Noi dung: CHUYEN TIEN HOC PHI.'],
  ];
  for (const [ten, noiDung] of cauLanh2026) {
    const kq = doc(noiDung, 'Vietcombank');
    assert.notStrictEqual(kq.nhan, 'CAO', `Báo đỏ oan câu "${ten}": ${kq.luatKhopVoi.join(',')}`);
  }
});
