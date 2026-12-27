'use strict';
/**
 * GỌI TÊN CHIÊU + VIỆC CẦN LÀM THEO CHIÊU + "BẮT CÓC ONLINE" (rule 1.8.0, 23/12/2026).
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const { analyze, chonHoKichBan, HO_KICH_BAN_MA } = require('../backend/src/analysis/pipeline');
const { decide } = require('../backend/src/analysis/decision-engine');
const KB = require('../backend/src/kich-ban-di-tiep');
const { TEN_HO } = require('../backend/src/cong-dong-canh-giac');
const { soanCanhBao } = require('../backend/src/bao-dong-gia-dinh');

const GOC = path.join(__dirname, '..');
const RA = path.join(GOC, 'node_modules', '.goi-test-vong-tron');
function goi(rel, ten) {
  const esbuild = require(path.join(GOC, 'node_modules', 'esbuild'));
  fs.mkdirSync(RA, { recursive: true });
  const ra = path.join(RA, ten);
  esbuild.buildSync({ entryPoints: [path.join(GOC, rel)], bundle: true, format: 'cjs', platform: 'node', outfile: ra, absWorkingDir: GOC, logLevel: 'silent' });
  return require(ra);
}
const V = goi('src/lib/viec-an-toan-tiep-theo.ts', 'ten-chieu-viec.cjs');
const C = goi('src/catalog.ts', 'ten-chieu-catalog.cjs');
const { translations } = goi('src/i18n.ts', 'ten-chieu-i18n.cjs');
const tin = (...ids) => ids.map((id) => ({ id, state: 'present' }));

test('tin CAO không xưng danh ai vẫn gọi được tên chiêu', () => {
  for (const [c, ho] of [
    ['Tao có clip mày chat với gái đây. 20 triệu vào tài khoản này trước 8h tối, không tao gửi cả nhà mày xem.', 'tong_tien_hinh_anh'],
    ['Em chuyển nhầm 30 triệu vào tài khoản anh, anh vui lòng trả lại em vào số tài khoản này nhé, em gửi kèm ảnh sao kê.', 'gia_vo_chuyen_nham'],
    ['Chúc mừng tài khoản của bạn trúng thưởng iPhone. Nạp trước 1 triệu phí vận chuyển vào STK nhân viên để nhận quà ngay hôm nay.', 'trung_thuong_nhan_qua'],
  ]) {
    const e = analyze({ vanBan: c });
    assert.strictEqual(e.nhan, 'CAO', c);
    assert.strictEqual(e.hoKichBan, ho, c);
  }
});

test('họ theo DANH TÍNH vẫn đứng trước — tin cũ không đổi họ', () => {
  assert.strictEqual(chonHoKichBan(['ID_BANK_IMPERSONATION', 'CRED_OTP_SHARE'], 'HIGH'), 'gia_danh_ngan_hang');
  assert.strictEqual(chonHoKichBan(['OFF_ADVANCE_FEE', 'MAN_EXTORTION_MEDIA_THREAT'], 'HIGH'), 'tong_tien_hinh_anh', 'hẹp trước rộng');
});

test('§4.6 — "chưa thấy dấu hiệu" thì KHÔNG mang tên một thủ đoạn', () => {
  assert.strictEqual(chonHoKichBan(['OFF_PRIZE_GIFT'], 'NO_SIGNS_FOUND'), null);
  assert.strictEqual(chonHoKichBan(['OFF_PRIZE_GIFT']), null);
  assert.strictEqual(chonHoKichBan(['OFF_PRIZE_GIFT'], 'SUSPICIOUS'), 'trung_thuong_nhan_qua');
});

test('MỌI họ có tên ở cả ba nơi hiển thị (vi + en), không buộc tội ai', () => {
  for (const ho of HO_KICH_BAN_MA) {
    assert.ok(C.HO_KICH_BAN[ho]?.vi && C.HO_KICH_BAN[ho]?.en, `catalog thiếu ${ho}`);
    assert.ok(TEN_HO[ho], `TEN_HO thiếu ${ho}`);
    assert.ok(KB.KICH_BAN[ho]?.length || KB.HO_CHUA_CO_DU_LIEU.includes(ho) || KB.HO_CHUA_SOAN_BUOC.includes(ho),
      `${ho}: không có bước đi tiếp mà cũng không khai là chưa có`);
  }
  for (const ma of KB.MA_BUOC_DA_DUNG) assert.ok(C.MA_BUOC[ma]?.vi && C.MA_BUOC[ma]?.en, `catalog thiếu bước ${ma}`);
});

test('tin báo cho con cháu mang tên chiêu mới, cả hai ngôn ngữ', () => {
  const vao = { tenBoMe: 'Mẹ', loaiSuKien: 'ket_qua_kiem', hoKichBan: 'gia_vo_chuyen_nham', suKienId: 'x' };
  assert.match(soanCanhBao({ ...vao, lang: 'vi' }).noiDung, /giả vờ chuyển nhầm tiền/);
  assert.match(soanCanhBao({ ...vao, lang: 'en' }).noiDung, /fake mistaken transfer/);
});

test('việc cần làm đi theo chiêu', () => {
  for (const [ten, maLyDo, mong] of [
    ['bắt cóc online', ['ID_AUTHORITY_IMPERSONATION', 'MAN_ISOLATION', 'MAN_SECRECY'], 'goi_nguoi_nha_ngay'],
    ['tống tiền', ['MAN_EXTORTION_MEDIA_THREAT', 'FIN_TRANSFER_REQUEST'], 'khong_tra_giu_tin'],
    ['chuyển nhầm', ['FIN_MISTAKEN_TRANSFER_REDIRECT', 'ID_BANK_IMPERSONATION'], 'khong_tu_chuyen_lai'],
    ['đổi SIM', ['DEV_SIM_SWAP_ESIM', 'ID_UTILITY_IMPERSONATION'], 'ra_cua_hang_nha_mang'],
    ['thuê tài khoản', ['FIN_ACCOUNT_OPENING_FOR_OTHERS'], 'khong_cho_muon_tai_khoan'],
    ['đòi cọc', ['OFF_ADVANCE_FEE', 'FIN_TRANSFER_REQUEST'], 'khong_dong_tien_truoc'],
    ['công an đòi phí — giữ lời khuyên rộng', ['ID_AUTHORITY_IMPERSONATION', 'OFF_ADVANCE_FEE'], 'cup_may_goi_nguoi_than'],
    ['chiếm máy vẫn đứng đầu', ['DEV_REMOTE_CONTROL_APP', 'MAN_EXTORTION_MEDIA_THREAT'], 'khong_cai_gui_nguoi_than'],
  ]) assert.strictEqual(V.chonViecAnToan({ nhan: 'CAO', maLyDo }), mong, ten);
});

test('câu nói sẵn: họ có thật, có hai ngôn ngữ, không buộc tội, KHÔNG có câu cho kẻ tống tiền', () => {
  for (const [ho, cau] of Object.entries(V.CAU_NOI_THEO_HO)) {
    assert.ok(HO_KICH_BAN_MA.includes(ho), ho);
    assert.ok(translations.vi[cau] && translations.en[cau] && translations.en[cau] !== cau, `thiếu bản dịch: ${cau}`);
    assert.ok(!/lừa|an toàn|kẻ gian/i.test(cau), cau);
  }
  assert.strictEqual(V.CAU_NOI_THEO_HO.tong_tien_hinh_anh, undefined, 'đáp lại kẻ tống tiền là mở mặc cả');
});

test('"bắt cóc online" chưa đòi tiền → CAO, và cần ĐỦ vế', () => {
  assert.strictEqual(analyze({ vanBan: 'Tôi là cán bộ điều tra Bộ Công an. Căn cước của em bị dùng mở tài khoản rửa tiền 4 tỷ. Em giữ bí mật không báo bố mẹ, tự ra khách sạn thuê phòng riêng bật Zoom 24/7.' }).nhan, 'CAO');
  for (const c of [
    'Tôi là cán bộ điều tra Bộ Công an. Em giữ bí mật không báo bố mẹ, tự ra khách sạn thuê phòng riêng bật Zoom 24/7.',
    'Đây là Viện kiểm sát. Bà vào phòng khoá cửa lại, không cho con cháu biết.',
    'Công an đây, em ra nhà nghỉ thuê một phòng ở một mình, không được nói với ai.',
  ]) assert.strictEqual(analyze({ vanBan: c }).nhan, 'CAO', c);
  const co = (...ids) => decide(tin(...ids)).appliedSynergies.some((s) => s.id === 'authority+cutoff');
  assert.ok(co('ID_AUTHORITY_IMPERSONATION', 'MAN_ISOLATION'));
  assert.ok(co('ID_AUTHORITY_IMPERSONATION', 'MAN_FEAR_THREAT', 'MAN_SECRECY'));
  assert.ok(!co('ID_AUTHORITY_IMPERSONATION', 'MAN_FEAR_THREAT'), 'giấy phạt thật cũng doạ — chưa đủ');
  assert.ok(!co('MAN_ISOLATION', 'MAN_SECRECY', 'MAN_FEAR_THREAT'), 'không xưng cơ quan thì không nổ');
});

test('giấy mời thật của công an phường, tin con dặn giữ bí mật quà → CHUA_THAY', () => {
  for (const c of [
    'Công an phường mời ông mang căn cước ra trụ sở lúc 8 giờ sáng thứ Hai để làm thủ tục cấp đổi. Ông có thể đi cùng người nhà.',
    'Con ở khách sạn thuê phòng riêng hai hôm rồi về, mẹ đừng lo.',
    'Mẹ ngủ nhớ vào phòng khoá cửa cẩn thận, tối con về muộn.',
    'Công an phường mời bác ra trụ sở, bác đi một mình hay đi cùng con cũng được.',
    'Mẹ đừng nói với bố nhé, con đặt bánh sinh nhật cho bố rồi.',
  ]) assert.strictEqual(analyze({ vanBan: c }).nhan, 'CHUA_THAY', c);
});
