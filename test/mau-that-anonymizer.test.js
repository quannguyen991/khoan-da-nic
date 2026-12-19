'use strict';
/**
 * Kiểm định bộ che mẫu PII cơ bản tất định & đóng góp mẫu thật opt-in (`backend/src/mau-that-anonymizer.js`).
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const GOC = path.join(__dirname, '..');
const {
  PLACEHOLDERS,
  FEEDBACK_TYPES,
  ERROR_CODES,
  MAX_TEXT_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_MONTHLY_FILE_BYTES,
  MAX_MONTHLY_ENTRIES,
  MAX_TOTAL_PENDING_BYTES,
  MAX_PENDING_MONTH_FILES,
  DEFAULT_PENDING_DIR,
  chuanHoaNgayNhan,
  scrubPii,
  anonymizeFeedbackSample,
  submitOptInFeedbackSample,
} = require('../backend/src/mau-that-anonymizer');

test('scrubPii che SĐT, STK, CCCD/CMND, URL, OTP, Token, Email, địa chỉ và tên riêng sang placeholder chuẩn', () => {
  const raw = [
    'Bác Nguyễn Thị Lan gọi số 0912 345 678 hoặc +84 988 777 666 và số 035834733,',
    'nhập CCCD 001088012345 (CMND: 241234567), chuyển 50.000.000đ vào STK 1903 4567 8901 23',
    'hoặc tài khoản 8899001122 cho anh Hùng,',
    'đọc mã OTP 654321 tại https://vneid-capnhat.top/login?token=secretToken12345',
    'hoặc www.lua-dao.xyz, gửi email hotro@gia.vn,',
    'địa chỉ: Số nhà 12B đường Trần Phú, phường 4, quận 5, Thành phố Hồ Chí Minh,',
    'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U',
  ].join(' ');

  const res = scrubPii(raw);
  const { scrubbedText, maskedTypes, daCheMauCoBan } = res;
  assert.equal(daCheMauCoBan, true);

  for (const leaked of [
    'Nguyễn Thị Lan', '0912 345 678', '+84 988 777 666', '035834733',
    '001088012345', '241234567', '1903 4567 8901 23', '8899001122',
    'Hùng', '654321', 'vneid-capnhat.top', 'secretToken12345',
    'www.lua-dao.xyz', 'hotro@gia.vn', 'eyJhbGci',
    'Số nhà 12B', 'Trần Phú',
  ]) {
    assert.ok(!scrubbedText.includes(leaked), `còn sót PII: ${leaked}\n=> ${scrubbedText}`);
  }

  for (const ph of [
    PLACEHOLDERS.SDT,
    PLACEHOLDERS.STK,
    PLACEHOLDERS.CCCD,
    PLACEHOLDERS.LINK,
    PLACEHOLDERS.TEN,
    PLACEHOLDERS.OTP,
    PLACEHOLDERS.TOKEN,
    PLACEHOLDERS.EMAIL,
    PLACEHOLDERS.DIA_CHI,
  ]) {
    assert.ok(scrubbedText.includes(ph), `thiếu placeholder ${ph} trong:\n${scrubbedText}`);
  }

  // Giữ lại số tiền (không bị ăn nhầm thành SĐT/STK)
  assert.ok(scrubbedText.includes('50.000.000đ'), `bị mất số tiền trong:\n${scrubbedText}`);
  for (const t of ['sdt', 'stk', 'cccd', 'link', 'ten', 'otp', 'token', 'email', 'dia_chi']) {
    assert.ok(maskedTypes.includes(t), `thiếu loại đã che ${t}`);
  }
});

test('scrubPii che được STK tách khoảng trắng/gạch ngang, OTP/PIN 4-8 số, địa chỉ và tên không dấu', () => {
  const mau = [
    'Chuyen vao 1903 4567 8901 23 hoac 4221-5100-1234-5678 hoac so tai khoan 0123 4567 8901.',
    'CCCD 001 234 567 890.',
    'Ma pin la 4829, PIN: 091234, ma xac thuc 887766, mã OTP 123 456, OTP của bác vừa gửi là 482913, 1234 là mã OTP, 876543 la ma otp, nhung pin 5000mAh pin 100%.',
    'Dia chi: So nha 12B, duong Tran Phu, phuong 4, quan 5, Thanh pho Ho Chi Minh.',
    'Nha o so nha 88 ngo 12 duong Cau Giay, phuong Quan Hoa, quan Cau Giay, Ha Noi.',
    'Ở tại Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh rồi chuyển tiền ngay.',
    'Toi o 35 Le Loi, Ha Noi. Tôi ở 35 Lê Lợi, Hà Nội. Nhà tôi ở 12B/4 Hai Bà Trưng, TP.HCM. tôi đang ở tại 35 Lê Lợi, Đà Nẵng. Tôi ở 35 Lê Lợi, Nha Trang.',
    'Ho ten: Nguyen Van An. Nguoi nhan: Le Van Tam. Ong Minh, Ba Lan, Anh Tuan, Chi Hoa, Ông Hùng, Bà Mai goi.',
  ].join(' ');

  const { scrubbedText } = scrubPii(mau);

  for (const leaked of [
    '1903 4567 8901 23',
    '4221-5100-1234-5678',
    '0123 4567 8901',
    '4829',
    '091234',
    '887766',
    '123 456',
    '482913',
    '1234',
    '876543',
    '001 234 567 890',
    '890',
    'So nha 12B',
    'Cau Giay',
    'Phường Bến Nghé',
    '35 Le Loi',
    '35 Lê Lợi',
    '12B/4 Hai Bà Trưng',
    'Ha Noi',
    'Đà Nẵng',
    'Nha Trang',
    'Nguyen Van An',
    'Le Van Tam',
    'Ong Minh',
    'Ba Lan',
    'Anh Tuan',
    'Chi Hoa',
    'Ông Hùng',
    'Bà Mai',
  ]) {
    assert.ok(!scrubbedText.includes(leaked), `còn sót PII không dấu/tách khối: ${leaked}\n=> ${scrubbedText}`);
  }

  // Không ăn nhầm thông số pin hay cụm hành động theo sau địa chỉ
  assert.ok(scrubbedText.includes('pin 5000mAh pin 100%'), `mất thông số pin: ${scrubbedText}`);
  assert.ok(scrubbedText.includes('rồi chuyển tiền ngay'), `nuốt cụm hành vi sau địa chỉ: ${scrubbedText}`);

  // Kiểm tra giữ nguyên cụm cư trú và đúng dạng CCCD/OTP
  assert.equal(scrubPii('CCCD 001 234 567 890').scrubbedText, 'CCCD [CCCD]');
  assert.equal(scrubPii('Toi o 35 Le Loi, Ha Noi').scrubbedText, 'Toi o [DIA_CHI]');
  assert.equal(scrubPii('Tôi ở 35 Lê Lợi, Hà Nội').scrubbedText, 'Tôi ở [DIA_CHI]');
  assert.equal(scrubPii('Nhà tôi ở 12B/4 Hai Bà Trưng, TP.HCM').scrubbedText, 'Nhà tôi ở [DIA_CHI]');
  assert.equal(scrubPii('tôi đang ở tại 35 Lê Lợi, Đà Nẵng').scrubbedText, 'tôi đang ở tại [DIA_CHI]');
  assert.equal(scrubPii('OTP của bác vừa gửi là 482913').scrubbedText, 'OTP của bác vừa gửi là [OTP]');
  assert.equal(scrubPii('1234 là mã OTP').scrubbedText, '[OTP] là mã OTP');
});

test('scrubPii không cắt nhầm chữ tiếng Việt thường hoặc địa danh', () => {
  const cau = [
    'Tại TP. Hồ Chí Minh, Công an phường Trần Hưng Đạo thông báo bác đóng tiền điện đúng hạn.',
    'Anh đang họp với Ngân hàng Vietcombank, cô đơn quá đừng nhắn tin cho người lạ.',
    'Mẹ ơi con vừa chuyển 3.000.000 đồng từ ứng dụng VNeID rồi, bác sĩ bảo ổn.',
    'Hỏi tên bé Hồ sơ 6 số trên giấy tờ, phuong an quan trong tinh tao duong day nong.',
    'Chi Cuc Thue Ba Dinh o Ba Ria va nước Ba Lan, Ban Tổ chức thuộc Ủy ban Chứng khoán Nhà nước.',
    'chuyển 35 triệu, ngày 35 tháng 5, có 35 bạn.',
  ].join(' ');

  const { scrubbedText, maskedTypes } = scrubPii(cau);
  assert.equal(scrubbedText, cau);
  assert.deepEqual(maskedTypes, []);
});

test('scrubPii nhận cả tên có họ tên viết tắt / tên nước ngoài / nhãn họ tên', () => {
  const { scrubbedText } = scrubPii('Gọi cho ông T. hoặc phụ huynh em TLT, nick Facebook tên Huy, Mr. John Smith. Họ tên: Trần Văn Minh.');
  assert.ok(!scrubbedText.includes('ông T.'));
  assert.ok(!scrubbedText.includes('TLT'));
  assert.ok(!scrubbedText.includes('Huy'));
  assert.ok(!scrubbedText.includes('John Smith'));
  assert.ok(!scrubbedText.includes('Trần Văn Minh'));
  assert.ok(scrubbedText.includes('[TEN]'));
});

test('từ chối tuyệt đối khi userConsent !== true và không ghi tệp nào', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kd-noconsent-'));
  try {
    for (const badConsent of [undefined, null, false, 'true', 1, 'yes']) {
      const res = submitOptInFeedbackSample({
        userConsent: badConsent,
        feedbackType: 'toi_on',
        text: 'Bác Nguyễn Văn Minh nhận tin gọi 0912345678.',
      }, { outputDir: tmpDir });

      assert.equal(res.ok, false);
      assert.equal(res.saved, false);
      assert.equal(res.reason, ERROR_CODES.USER_CONSENT_REQUIRED);
      assert.equal(res.maLoi, 'USER_CONSENT_REQUIRED');
    }
    assert.deepEqual(fs.readdirSync(tmpDir), []);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('kiểm tra giới hạn 5000 ký tự (§6.10) và ghi chú 240 ký tự TRƯỚC KHI chạy scrubPii', () => {
  assert.equal(MAX_TEXT_LENGTH, 5000);
  assert.equal(MAX_NOTE_LENGTH, 240);

  const okBoundary = anonymizeFeedbackSample({
    userConsent: true,
    feedbackType: 'dong_gop_mau',
    text: 'a'.repeat(5000),
    note: 'b'.repeat(240),
  });
  assert.equal(okBoundary.ok, true);
  assert.equal(okBoundary.daCheMauCoBan, true);
  assert.equal(okBoundary.candidate.loai_phan_hoi, 'dong_gop_mau');
  assert.equal(okBoundary.candidate.da_che_mau_co_ban, true);
  assert.equal('da_khu_pii' in okBoundary.candidate, false);

  const overText = anonymizeFeedbackSample({
    userConsent: true,
    feedbackType: 'toi_on',
    text: 'a'.repeat(5001),
  });
  assert.equal(overText.ok, false);
  assert.equal(overText.reason, ERROR_CODES.TEXT_TOO_LONG);
  assert.equal(overText.maLoi, 'INPUT_TOO_LONG');

  const overNote = anonymizeFeedbackSample({
    userConsent: true,
    feedbackType: 'toi_on',
    text: 'Tin nhắn thử nghiệm hợp lệ đủ dài.',
    note: 'n'.repeat(241),
  });
  assert.equal(overNote.ok, false);
  assert.equal(overNote.reason, ERROR_CODES.NOTE_TOO_LONG);
  assert.equal(overNote.maLoi, 'INPUT_TOO_LONG');

  const badNoteType = anonymizeFeedbackSample({
    userConsent: true,
    feedbackType: 'toi_on',
    text: 'Tin nhắn thử nghiệm hợp lệ đủ dài.',
    note: { raw: 123 },
  });
  assert.equal(badNoteType.ok, false);
  assert.equal(badNoteType.reason, ERROR_CODES.INVALID_NOTE);

  // Chuỗi quá khổ lớn phải bị chặn tức thì trước khi regex scrubPii chạy
  const t0 = Date.now();
  const huge = anonymizeFeedbackSample({
    userConsent: true,
    feedbackType: 'toi_on',
    text: 'Địa chỉ: 0912345678 '.repeat(25000),
  });
  assert.equal(huge.ok, false);
  assert.equal(huge.reason, ERROR_CODES.TEXT_TOO_LONG);
  assert.ok(Date.now() - t0 < 100, 'từ chối input quá dài phải chạy trước scrubPii');
});

test('kiểm tra receivedDate là ngày dương lịch thật trong [2020-01-01 .. hôm nay + 1 ngày]', () => {
  const fixedNow = new Date('2026-12-07T01:00:00Z');
  assert.equal(chuanHoaNgayNhan('2020-01-01', fixedNow), '2020-01-01');
  assert.equal(chuanHoaNgayNhan('2024-02-29', fixedNow), '2024-02-29');
  assert.equal(chuanHoaNgayNhan('2026-12-08', fixedNow), '2026-12-08'); // hôm nay + 1 ngày

  for (const invalidDate of [
    '2019-12-31',
    '2026-12-09',
    '2099-01-01',
    '2026-02-30',
    '2025-02-29',
    '2026-13-01',
    '2026-1-1',
    '../../evil',
    null,
  ]) {
    assert.equal(chuanHoaNgayNhan(invalidDate, fixedNow), '2026-12-07', `ngày sai phải lùi về hôm nay: ${invalidDate}`);
  }
});

test('chấp nhận feedbackType toi_on, bao_nham, dong_gop_mau và từ chối mã lạ', () => {
  assert.deepEqual(FEEDBACK_TYPES, ['toi_on', 'bao_nham', 'dong_gop_mau']);

  const def = anonymizeFeedbackSample({
    userConsent: true,
    text: 'Tin nhắn đóng góp từ màn hình cài đặt hệ thống.',
  });
  assert.equal(def.ok, true);
  assert.equal(def.candidate.loai_phan_hoi, 'dong_gop_mau');

  const explicit = anonymizeFeedbackSample({
    userConsent: true,
    feedbackType: 'dong_gop_mau',
    text: 'Người lạ nhắn đường link https://gia-mao.top yêu cầu đăng nhập.',
  });
  assert.equal(explicit.ok, true);
  assert.equal(explicit.candidate.loai_phan_hoi, 'dong_gop_mau');

  const badType = anonymizeFeedbackSample({
    userConsent: true,
    feedbackType: 'invalid_feedback_type',
    text: 'Nội dung đủ dài để kiểm thử loại phản hồi.',
  });
  assert.equal(badType.ok, false);
  assert.equal(badType.reason, ERROR_CODES.INVALID_FEEDBACK_TYPE);
});

test('lưu ứng viên đã che mẫu PII khi userConsent === true cho Tôi ổn, Báo nhầm & Đóng góp mẫu', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kd-consent-'));
  try {
    const res1 = submitOptInFeedbackSample({
      userConsent: true,
      feedbackType: 'toi_on',
      text: 'Chị Nguyễn Thị Hoa ở ngân hàng gọi số 0987654321 nhắc đóng phí 250.000đ qua STK 1903456789012, link https://fake-bank.top/xacminh, CCCD 001099001122, mã OTP 123456.',
      channel: 'zalo',
      ho: 'gia_danh_ngan_hang',
      systemLabel: 'CAO',
      suggestedLabel: 'CHUA_THAY',
      maLyDo: ['ID_BANK_IMPERSONATION'],
      receivedDate: '2026-12-06',
    }, { outputDir: tmpDir });

    const res2 = submitOptInFeedbackSample({
      userConsent: true,
      feedbackType: 'bao_nham',
      text: 'Bác Trần Văn Bình nhận tin nhắn xác nhận lịch hẹn khám bệnh từ phòng khám.',
      channel: 'sms',
      systemLabel: 'NGHI_NGO',
      suggestedLabel: 'CHUA_THAY',
      receivedDate: '2026-12-06',
    }, { outputDir: tmpDir });

    const res3 = submitOptInFeedbackSample({
      userConsent: true,
      feedbackType: 'dong_gop_mau',
      text: 'Mẫu đóng góp chung từ phần cài đặt về số tài khoản 1903 4567 8901 23.',
      receivedDate: '2026-12-06',
    }, { outputDir: tmpDir });

    assert.equal(res1.ok, true);
    assert.equal(res1.saved, true);
    assert.equal(res1.daCheMauCoBan, true);
    assert.equal(res2.ok, true);
    assert.equal(res2.saved, true);
    assert.equal(res3.ok, true);
    assert.equal(res3.saved, true);

    const content = fs.readFileSync(res1.filePath, 'utf8');
    const lines = content.trim().split('\n').map((l) => JSON.parse(l));
    assert.equal(lines.length, 3);

    // Đảm bảo các mẫu PII nhận diện được KHÔNG chạm đĩa
    for (const pii of ['Nguyễn Thị Hoa', '0987654321', '1903456789012', 'fake-bank.top', '001099001122', '123456', 'Trần Văn Bình', '1903 4567 8901 23']) {
      assert.ok(!content.includes(pii), `tệp cho-duyet chứa PII rò rỉ: ${pii}`);
    }

    assert.equal(lines[0].trang_thai, 'cho_duyet');
    assert.equal(lines[0].loai_phan_hoi, 'toi_on');
    assert.equal(lines[0].dong_y, true);
    assert.equal(lines[0].nguoi_duyet, null);
    assert.equal(lines[0].nguon, 'that_cho_duyet');
    assert.equal(lines[0].da_che_mau_co_ban, true);
    assert.equal('da_khu_pii' in lines[0], false);
    assert.ok(lines[0].noi_dung.includes('[SDT]'));
    assert.ok(lines[0].noi_dung.includes('[STK]'));
    assert.ok(lines[0].noi_dung.includes('[CCCD]'));
    assert.ok(lines[0].noi_dung.includes('[LINK]'));
    assert.ok(lines[0].noi_dung.includes('[TEN]'));
    assert.ok(lines[0].noi_dung.includes('250.000đ'));

    assert.equal(lines[1].loai_phan_hoi, 'bao_nham');
    assert.equal(lines[2].loai_phan_hoi, 'dong_gop_mau');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('giới hạn kích thước/số dòng tệp tháng (2MB / 500 dòng), trần toàn thư mục (20MB / 12 tệp) và bắt lỗi ghi đĩa an toàn (KHONG_LUU_DUOC_MAU)', () => {
  assert.equal(MAX_MONTHLY_FILE_BYTES, 2 * 1024 * 1024);
  assert.equal(MAX_MONTHLY_ENTRIES, 500);
  assert.equal(MAX_TOTAL_PENDING_BYTES, 20 * 1024 * 1024);
  assert.equal(MAX_PENDING_MONTH_FILES, 12);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kd-cap-'));
  try {
    const first = submitOptInFeedbackSample({
      userConsent: true,
      feedbackType: 'dong_gop_mau',
      text: 'Tin nhắn đóng góp đầu tiên đủ dài hợp lệ.',
      receivedDate: '2026-12-06',
    }, { outputDir: tmpDir, maxEntries: 1 });
    assert.equal(first.ok, true);

    const overEntry = submitOptInFeedbackSample({
      userConsent: true,
      feedbackType: 'dong_gop_mau',
      text: 'Tin nhắn vượt giới hạn số dòng trong tháng.',
      receivedDate: '2026-12-06',
    }, { outputDir: tmpDir, maxEntries: 1 });
    assert.equal(overEntry.ok, false);
    assert.equal(overEntry.saved, false);
    assert.equal(overEntry.reason, ERROR_CODES.MONTHLY_QUOTA_EXCEEDED);
    assert.equal(overEntry.maLoi, 'KHONG_LUU_DUOC_MAU');

    const overBytes = submitOptInFeedbackSample({
      userConsent: true,
      feedbackType: 'dong_gop_mau',
      text: 'Tin nhắn vượt giới hạn dung lượng tệp tháng.',
      receivedDate: '2026-12-06',
    }, { outputDir: tmpDir, maxFileBytes: 100 });
    assert.equal(overBytes.ok, false);
    assert.equal(overBytes.saved, false);
    assert.equal(overBytes.reason, ERROR_CODES.MONTHLY_QUOTA_EXCEEDED);
    assert.equal(overBytes.maLoi, 'KHONG_LUU_DUOC_MAU');

    // Trần tổng dung lượng toàn thư mục (maxTotalBytes)
    const overTotalBytes = submitOptInFeedbackSample({
      userConsent: true,
      feedbackType: 'dong_gop_mau',
      text: 'Tin nhắn vượt trần tổng dung lượng thư mục.',
      receivedDate: '2026-11-06',
    }, { outputDir: tmpDir, maxTotalBytes: 200 });
    assert.equal(overTotalBytes.ok, false);
    assert.equal(overTotalBytes.saved, false);
    assert.equal(overTotalBytes.reason, ERROR_CODES.MONTHLY_QUOTA_EXCEEDED);
    assert.equal(overTotalBytes.maLoi, 'KHONG_LUU_DUOC_MAU');

    // Trần số lượng tệp tháng mới (maxPendingFiles): không cho tạo tệp thứ 2, nhưng vẫn cho ghi thêm vào tệp hiện có
    const overPendingFiles = submitOptInFeedbackSample({
      userConsent: true,
      feedbackType: 'dong_gop_mau',
      text: 'Tin nhắn muốn tạo tệp tháng thứ hai khi đã chạm trần tệp.',
      receivedDate: '2026-11-06',
    }, { outputDir: tmpDir, maxPendingFiles: 1 });
    assert.equal(overPendingFiles.ok, false);
    assert.equal(overPendingFiles.saved, false);
    assert.equal(overPendingFiles.reason, ERROR_CODES.MONTHLY_QUOTA_EXCEEDED);
    assert.equal(overPendingFiles.maLoi, 'KHONG_LUU_DUOC_MAU');

    const appendExistingUnderFileCap = submitOptInFeedbackSample({
      userConsent: true,
      feedbackType: 'dong_gop_mau',
      text: 'Ghi thêm vào tệp tháng đang tồn tại khi maxPendingFiles bằng 1.',
      receivedDate: '2026-12-06',
    }, { outputDir: tmpDir, maxPendingFiles: 1 });
    assert.equal(appendExistingUnderFileCap.ok, true);
    assert.equal(appendExistingUnderFileCap.saved, true);

    // Khi outputDir trỏ vào tệp thường (không phải thư mục) -> bắt lỗi fs qua try/catch
    const fileInsteadOfDir = path.join(tmpDir, 'khong-phai-thu-muc.txt');
    fs.writeFileSync(fileInsteadOfDir, 'x', 'utf8');
    const fsErr = submitOptInFeedbackSample({
      userConsent: true,
      feedbackType: 'dong_gop_mau',
      text: 'Tin nhắn gặp lỗi hệ thống tệp tin.',
      receivedDate: '2026-12-06',
    }, { outputDir: fileInsteadOfDir });
    assert.equal(fsErr.ok, false);
    assert.equal(fsErr.saved, false);
    assert.equal(fsErr.reason, 'KHONG_LUU_DUOC_MAU');
    assert.equal(fsErr.maLoi, 'KHONG_LUU_DUOC_MAU');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('mau-that-anonymizer phân giải đúng DEFAULT_PENDING_DIR (cả từ backend/src và dist/server.cjs), không đụng vault-store và từ chối ghi trực tiếp vào gốc eval/mau-that', () => {
  const vm = require('node:vm');
  assert.equal(path.resolve(DEFAULT_PENDING_DIR), path.join(GOC, 'eval', 'mau-that', 'cho-duyet'));

  const src = fs.readFileSync(path.join(GOC, 'backend', 'src', 'mau-that-anonymizer.js'), 'utf8');
  assert.ok(!/require\([^)]*vault-store/.test(src), 'mau-that-anonymizer không được import vault-store');
  assert.ok(src.includes("path.join(__dirname, '..', '..')") && src.includes("path.join(__dirname, '..')"), 'phải hỗ trợ fallback __dirname cho dist/server.cjs');

  // Giả lập chạy trong bundle dist/server.cjs (__dirname = <repo>/dist)
  const modSim = { exports: {} };
  const fn = vm.runInNewContext(
    `(function(exports, require, module, __filename, __dirname) { ${src}\n })`,
    { process, Buffer, console, URL, TextEncoder, TextDecoder },
  );
  fn(modSim.exports, require, modSim, path.join(GOC, 'dist', 'server.cjs'), path.join(GOC, 'dist'));
  assert.equal(
    path.resolve(modSim.exports.DEFAULT_PENDING_DIR),
    path.join(GOC, 'eval', 'mau-that', 'cho-duyet'),
  );

  const blocked = submitOptInFeedbackSample({
    userConsent: true,
    feedbackType: 'toi_on',
    text: 'Thử ghi trực tiếp vào gốc mau-that bị chặn.',
  }, { outputDir: path.join(GOC, 'eval', 'mau-that') });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.saved, false);
  assert.equal(blocked.reason, ERROR_CODES.INVALID_PENDING_DIR);

  // README gốc vẫn nguyên vẹn
  const readme = fs.readFileSync(path.join(GOC, 'eval', 'mau-that', 'README.md'), 'utf8');
  assert.ok(readme.includes('Mẫu thật — tin nhắn lừa đảo có người nhận thật'));

  // anonymizeFeedbackSample là thuần hàm với payload ngắn trả lỗi sạch
  assert.equal(anonymizeFeedbackSample({ userConsent: true, text: 'ngắn' }).ok, false);
});
