'use strict';
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const express = require('express');

const {
  DANH_BA_BIN_VIETQR,
  traCuuBinNganHang,
  phanTichChuoiQr,
  phanTichChiTietVietQR,
  phanTichVietQRKemCongDong,
  tinhHashVietQR,
  tinhCrc16Ccitt,
} = require('../backend/src/analysis/vietqr-analyzer');
const { analyze } = require('../backend/src/analysis/pipeline');
const { taoRouterShield } = require('../backend/src/routes/shield-routes');

function tlv(tag, val) {
  const bytes = Buffer.from(String(val), 'utf8');
  return `${tag}${String(bytes.length).padStart(2, '0')}${val}`;
}

function buildVietQr({
  bin = '970436',
  stk = '0011001234567',
  amount = '50000',
  merchant = '',
  memo = '',
  currency = '704',
  country = 'VN',
  omitCrc = false,
  badCrc = false,
} = {}) {
  const sub01 = `${tlv('00', bin)}${tlv('01', stk)}`;
  const tag38 = tlv('38', `${tlv('00', 'A000000727')}${tlv('01', sub01)}${tlv('02', 'QRIBFTTA')}`);
  const body = [
    tlv('00', '01'),
    tlv('01', '12'),
    tag38,
    currency ? tlv('53', currency) : '',
    amount ? tlv('54', amount) : '',
    country ? tlv('58', country) : '',
    merchant !== null && merchant !== '' ? tlv('59', merchant) : (merchant === '' ? '' : tlv('59', merchant)),
    memo ? tlv('62', tlv('08', memo)) : '',
  ].join('');
  if (omitCrc) return body;
  const base = `${body}6304`;
  if (badCrc) return `${base}0000`;
  return `${base}${tinhCrc16Ccitt(Buffer.from(base, 'utf8'))}`;
}

describe('VietQR Enhanced BIN Lookup, Merchant/Memo Check & SHA-256 Community Cross-Check', () => {
  it('tra cứu chính xác bảng BIN NAPAS các ngân hàng Việt Nam phổ biến', () => {
    assert.ok(Object.keys(DANH_BA_BIN_VIETQR).length >= 35);
    assert.equal(traCuuBinNganHang('970436').shortName, 'Vietcombank');
    assert.equal(traCuuBinNganHang('970422').shortName, 'MB Bank');
    assert.equal(traCuuBinNganHang('970407').shortName, 'Techcombank');
    assert.equal(traCuuBinNganHang('970440').shortName, 'SeABank');
    assert.equal(traCuuBinNganHang('546034').shortName, 'CAKE by VPBank');
    assert.equal(traCuuBinNganHang('999999'), null);
  });

  it('phân tích VietQR hợp lệ không làm tăng mức sai nhưng vẫn giữ CHUA_THAY với memo lành', () => {
    const qr = buildVietQr({ bin: '970422', stk: '0987654321', amount: '120000', merchant: 'NGUYEN VAN A', memo: 'tien com trua' });
    const kq = phanTichChiTietVietQR(qr);
    assert.equal(kq.hopLe, true);
    assert.equal(kq.crcHopLe, true);
    assert.equal(kq.qrKhongToanVen, false);
    assert.equal(kq.nganHang, 'MB Bank');
    assert.equal(kq.maBin, '970422');
    assert.deepEqual(kq.canhBaoMa, []);

    const env = analyze({ vanBan: `${qr}\nChuyển tới MB Bank`, qrChuoi: qr });
    assert.equal(env.nhan, 'CHUA_THAY');

    // Memo mua bán hàng ngày ("CHOT DON", "DAT COC PHONG") và từ ngữ phổ thông ("Truong quoc te", "50 MB") không báo động nhầm ở vietqr-analyzer
    for (const [memo, vanBan] of [
      ['CHOT DON 1234', 'Shop gửi mã QR thanh toán đơn hàng'],
      ['DAT COC PHONG', 'Shop gửi mã QR xác nhận phòng cuối tuần'],
      ['NOP HOC PHI', 'Trường quốc tế gửi mã QR nộp học phí'],
      ['THANH TOAN', 'File ảnh hóa đơn 50 MB gửi qua Zalo'],
    ]) {
      const qrThuong = buildVietQr({ bin: '970436', stk: '001100999888', amount: '250000', merchant: 'CUA HANG ABC', memo });
      const chiTietThuong = phanTichChiTietVietQR(qrThuong, { vanBan });
      assert.deepEqual(chiTietThuong.canhBaoMa, [], `${memo} / ${vanBan} không được sinh cảnh báo VietQR`);
      assert.equal(chiTietThuong.signals.some((s) => s.id === 'FIN_RECOVERY_FEE' || s.id === 'OFF_ADVANCE_FEE'), false);

      const envThuong = analyze({ vanBan, qrChuoi: qrThuong });
      assert.equal(envThuong.nhan, 'CHUA_THAY', `${memo} / ${vanBan} không được nhảy mức: [${envThuong.maLyDo}]`);
    }

    // Vẫn bắt lệch ngân hàng khi văn bản ghi rõ "Ngân hàng Quốc tế" cho QR Vietcombank
    const qrLechPrefix = buildVietQr({ bin: '970436', stk: '001100999888', merchant: 'NGUYEN VAN A', memo: 'chuyen tien' });
    const kqLechPrefix = phanTichChiTietVietQR(qrLechPrefix, { vanBan: 'Chuyển tới Ngân hàng Quốc tế' });
    assert.ok(kqLechPrefix.canhBaoMa.includes('NGAN_HANG_TRONG_TIN_LECH_BIN_QR'));
  });

  it('bắt BIN lạ / sai cấu trúc, merchant giả cơ quan hoặc lệch ngân hàng, và memo bẫy', () => {
    // 1. BIN lạ
    const qrBinLa = buildVietQr({ bin: '999999', stk: '123456789', memo: 'chuyen tien' });
    const kqBinLa = phanTichChiTietVietQR(qrBinLa);
    assert.ok(kqBinLa.canhBaoMa.includes('BIN_NGAN_HANG_CHUA_XAC_MINH'));
    assert.ok(kqBinLa.signals.some((s) => s.id === 'FIN_NEW_RECIPIENT'));

    // 2. Merchant giả danh Công an / Tài khoản tạm giữ
    const qrGiaCa = buildVietQr({ bin: '970436', stk: '0011223344', merchant: 'BO CONG AN TAM GIU', memo: 'xac minh tai san' });
    const kqGiaCa = phanTichChiTietVietQR(qrGiaCa);
    assert.ok(kqGiaCa.canhBaoMa.includes('TEN_MERCHANT_GIA_DANH_TO_CHUC'));
    assert.ok(kqGiaCa.signals.some((s) => s.id === 'ID_AUTHORITY_IMPERSONATION'));
    assert.ok(kqGiaCa.signals.some((s) => s.id === 'FIN_ORG_CLAIM_PERSONAL_ACCOUNT'));
    assert.ok(kqGiaCa.signals.some((s) => s.id === 'FIN_SAFE_ACCOUNT'));

    // 3. Lệch ngân hàng giữa chữ quanh QR / merchant với BIN thật
    const qrLechBank = buildVietQr({ bin: '970422', stk: '0912345678', merchant: 'VIETCOMBANK HO TRO' });
    const kqLech = phanTichChiTietVietQR(qrLechBank, { vanBan: 'Chuyển tới Vietcombank' });
    assert.ok(kqLech.canhBaoMa.includes('TEN_MERCHANT_LECH_NGAN_HANG_BIN'));
    assert.ok(kqLech.canhBaoMa.includes('NGAN_HANG_TRONG_TIN_LECH_BIN_QR'));
    assert.ok(kqLech.signals.some((s) => s.id === 'FIN_RECIPIENT_NAME_MISMATCH'));

    // 4. Lệch tên người nhận kỳ vọng & thiếu CRC Tag 63
    const qrThieuCrc = buildVietQr({ bin: '970415', stk: '1010101010', merchant: 'TRAN VAN B', omitCrc: true });
    const kqThieu = phanTichChiTietVietQR(qrThieuCrc, { tenNguoiNhanDuKien: 'NGUYEN THI C' });
    assert.equal(kqThieu.qrKhongToanVen, true);
    assert.ok(kqThieu.canhBaoMa.includes('THIEU_CRC_TAG63'));
    assert.ok(kqThieu.canhBaoMa.includes('TEN_NGUOI_NHAN_KHONG_KHOP'));
  });

  it('tạo mã băm HMAC-SHA256 dùng pepper và đối chiếu cộng đồng CHỈ LÀM TĂNG cảnh giác, không bao giờ hạ mức', async () => {
    const qr = buildVietQr({ bin: '970407', stk: '190333444555', merchant: 'TRAN VAN X', memo: 'thanh toan don' });
    const hashes = tinhHashVietQR({ maBin: '970407', soTaiKhoan: '190333444555', tenChuTaiKhoan: 'TRAN VAN X' });
    const unsaltedSha256 = crypto.createHash('sha256').update('190333444555', 'utf8').digest('hex');
    assert.match(hashes.hashSoTaiKhoan, /^[a-f0-9]{64}$/);
    assert.notEqual(hashes.hashSoTaiKhoan, unsaltedSha256, 'phải băm HMAC có pepper máy chủ, không dùng SHA-256 trần');
    assert.match(hashes.hashBinSoTaiKhoan, /^[a-f0-9]{64}$/);
    assert.match(hashes.hashMerchant, /^[a-f0-9]{64}$/);

    // Khớp hash cộng đồng -> tăng tín hiệu
    const kqTrung = phanTichChuoiQr(qr, { approvedHashes: [hashes.hashSoTaiKhoan] });
    assert.equal(kqTrung.chiTiet[0].doiChieuCongDong.trung, true);
    assert.ok(kqTrung.signals.some((s) => s.id === 'FIN_ORG_CLAIM_PERSONAL_ACCOUNT'));
    assert.ok(kqTrung.signals.some((s) => s.id === 'FIN_TRANSFER_REQUEST'));

    const envTrung = analyze({ vanBan: qr, qrChuoi: qr, tinHieuVuViec: kqTrung.signals });
    assert.equal(envTrung.nhan, 'CAO');

    // Không khớp hash cộng đồng vẫn KHÔNG được hạ mức một QR sai CRC + memo lừa
    const qrBay = buildVietQr({ bin: '970407', stk: '190333444555', memo: 'tam giu ho so', badCrc: true });
    const kqKhongTrung = await phanTichVietQRKemCongDong(qrBay, {
      kiemHashCongDongAsync: async () => ({ trung: false }),
    });
    assert.equal(kqKhongTrung.doiChieuCongDong.daKiem, true);
    assert.equal(kqKhongTrung.doiChieuCongDong.trung, false);
    const envBay = analyze({ vanBan: qrBay, qrChuoi: qrBay, tinHieuVuViec: kqKhongTrung.signals });
    assert.equal(envBay.nhan, 'CAO');
  });

  describe('HTTP `/api/shield/vietqr/kiem-tra` che STK và đối chiếu cộng đồng', () => {
    let server;
    let baseUrl;
    const hashesApproved = new Set();

    before(async () => {
      const app = express();
      app.use(express.json());
      app.use('/api/shield', taoRouterShield({
        congDong: {
          kiemHashStk: (h) => ({ hopLe: true, trung: hashesApproved.has(h) }),
        },
      }));
      server = app.listen(0);
      await new Promise((r) => server.once('listening', r));
      baseUrl = `http://127.0.0.1:${server.address().port}`;
    });

    after(() => server?.close());

    it('trả thông tin BIN, che STK thô và nâng mức khi khớp hash cộng đồng', async () => {
      const qr = buildVietQr({ bin: '970418', stk: '2151000999888', amount: '2500000', merchant: 'LE THI Y', memo: 'thanh toan' });
      const h = tinhHashVietQR({ maBin: '970418', soTaiKhoan: '2151000999888', tenChuTaiKhoan: 'LE THI Y' });
      hashesApproved.add(h.hashSoTaiKhoan);

      const res = await fetch(`${baseUrl}/api/shield/vietqr/kiem-tra`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ qrChuoi: qr }),
      });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.nganHang, 'BIDV');
      assert.equal(body.maBin, '970418');
      assert.equal(body.soTaiKhoanDaChe, '2151***888');
      assert.equal('hashes' in body, false, 'không trả mã băm SHA-256/HMAC ra HTTP response cạnh STK đã che');
      assert.ok(!JSON.stringify(body).includes('2151000999888'), 'không rò STK thô ra HTTP response');
      assert.ok(!JSON.stringify(body).includes(h.hashSoTaiKhoan), 'không rò hash ra HTTP response');
      assert.equal(body.doiChieuCongDong.trung, true);
      assert.equal(body.nhan, 'CAO');
    });
  });

  it('phủ đủ BIN ngân hàng số & ví điện tử (MoMo, ZaloPay, Vikki, Liobank, VBSP, KBank...) và bắt các nội dung memo bẫy mới', () => {
    for (const [bin, expected] of [
      ['971025', 'MoMo'],
      ['971101', 'ZaloPay'],
      ['963311', 'Vikki'],
      ['963369', 'Liobank'],
      ['999888', 'VBSP'],
      ['668888', 'KBank'],
      ['533948', 'Citibank'],
      ['970462', 'Kookmin HN'],
      ['970455', 'IBK HN'],
      ['801011', 'Nonghyup Bank'],
    ]) {
      assert.equal(traCuuBinNganHang(bin)?.shortName, expected, `Thiếu hoặc lệch BIN ${bin}`);
    }

    for (const [memo, expectedWarn] of [
      ['CHUYEN TIEN CHUOC BAT COC', 'MEMO_TAI_KHOAN_TAM_GIU_BAO_LANH'],
      ['DONG PHI NANG HAN MUC FACEID', 'MEMO_PHI_UNG_TRUOC_HOAC_THU_HOI_VON'],
      ['HUY GOI HOI VIEN SHIPPER', 'MEMO_PHI_UNG_TRUOC_HOAC_THU_HOI_VON'],
      ['PHI HAI QUAN NHAN QUA', 'MEMO_PHI_UNG_TRUOC_HOAC_THU_HOI_VON'],
      ['DON HANG BI TREO DAT THEM DON', 'MEMO_NHIEM_VU_ONLINE'],
      ['CHUYEN NHAM SANG TAI KHOAN KHAC', 'MEMO_CHUYEN_NHAM_SANG_TAI_KHOAN_KHAC'],
      ['COC VE CONCERT GIU SUAT GAP', 'MEMO_COC_VE_HOAC_GIU_CHO_KHAN'],
    ]) {
      const qr = buildVietQr({ bin: '971025', stk: '0901234567', amount: '500000', merchant: 'NGUYEN VAN B', memo });
      const kq = phanTichChiTietVietQR(qr);
      assert.ok(kq.canhBaoMa.includes(expectedWarn), `${memo} phải bật ${expectedWarn}, thực tế: [${kq.canhBaoMa}]`);
      const env = analyze({ vanBan: qr, qrChuoi: qr, tinHieuVuViec: kq.signals });
      assert.ok(['CAO', 'NGHI_NGO'].includes(env.nhan), `${memo} phải nâng mức cảnh báo`);
    }

    for (const [memo, expectedWarn] of [
      ['MO KHOA VI USDT SEED PHRASE', 'MEMO_MO_KHOA_VI_TIEN_AO'],
      ['TRUNG GIAN KY QUY USDT P2P', 'MEMO_KY_QUY_P2P_TIEN_AO'],
      ['BAO LANH TOA AN NOP TIEN TAI NGOAI', 'MEMO_TAI_KHOAN_TAM_GIU_BAO_LANH'],
      ['DAT COC XKLD PHI CHONG TRON', 'MEMO_PHI_UNG_TRUOC_HOAC_THU_HOI_VON'],
      ['PHI THOAT TIMESHARE KY NGHI', 'MEMO_PHI_UNG_TRUOC_HOAC_THU_HOI_VON'],
      ['HUY PHI THUONG NIEN THE VIP SAN BAY', 'MEMO_PHI_UNG_TRUOC_HOAC_THU_HOI_VON'],
      ['CHUYEN COC GAP HOMESTAY', 'MEMO_COC_VE_HOAC_GIU_CHO_KHAN'],
    ]) {
      const qr = buildVietQr({ bin: '971025', stk: '0901234567', amount: '500000', merchant: 'NGUYEN VAN B', memo });
      const kq = phanTichChiTietVietQR(qr);
      assert.ok(kq.canhBaoMa.includes(expectedWarn), `${memo} phải bật ${expectedWarn}, thực tế: [${kq.canhBaoMa}]`);
      const env = analyze({ vanBan: qr, qrChuoi: qr, tinHieuVuViec: kq.signals });
      assert.ok(['CAO', 'NGHI_NGO'].includes(env.nhan), `${memo} phải nâng mức cảnh báo`);
    }
  });
});
