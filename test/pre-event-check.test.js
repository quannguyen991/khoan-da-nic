'use strict';
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');

const {
  danhGiaTruocKhiDi,
  kiemTraHopDongGiay,
  taoPayloadCheckInTruocKhiDi,
  CAU_HOI_TRUOC_KHI_DI,
} = require('../backend/src/pre-event-check');
const NBV = require('../backend/src/nhip-bao-ve');
const { taoRouterShield } = require('../backend/src/routes/shield-routes');

describe('Pre-event Safety Check & Paper Contract Trap Detector', () => {
  it('đánh giá đủ 4 câu hỏi trước khi đi và tạo payload tương thích 100% với nhip-bao-ve', () => {
    assert.equal(CAU_HOI_TRUOC_KHI_DI.length, 4);

    // 1. Trả lời Không hết cả 4 câu -> CHUA_THAY, KHÔNG bao giờ nói "an toàn"
    const sach = danhGiaTruocKhiDi({
      loaiSuKien: 'di_gap',
      traLoi: {
        khong_noi_voi_gia_dinh: false,
        co_xe_don_hoac_noi_kin: false,
        mang_tien_hoac_ky_giay_to: false,
        bi_thuc_ep_trong_ngay: false,
      },
      trangThaiQuyen: { docThongBao: true, theoDoiCuocGoi: true, hienTrenApp: false },
      laApk: true,
      bayGio: 1_760_000_000_000,
    });
    assert.equal(sach.nhan, 'CHUA_THAY');
    assert.equal(sach.soCauDaTraLoi, 4);
    assert.ok(sach.daKiem.includes('bo_hoi_truoc_khi_di'));
    assert.doesNotMatch(sach.tomTat, /an toàn|safe/i);
    assert.equal(sach.checkIn.lichHen.chiaSeVoiGiaDinhMacDinh, false);
    assert.equal(sach.checkIn.lichHen.henKiemTraLuc, 1_760_000_000_000 + 90 * 60_000);

    // Xác minh payload checkIn.nhipBaoVe đi qua được NBV.chuanHoa() không lỗi
    const chuan = NBV.chuanHoa(sach.checkIn.nhipBaoVe);
    assert.deepEqual(chuan, {
      nguon: 'mo_app',
      laApk: true,
      quyen: { docThongBao: true, theoDoiCuocGoi: true, hienTrenApp: false },
    });

    // 2. Tình huống đi hội thảo nhiều dấu hiệu bẫy -> CAO + PAUSE_60S
    const hoiThao = danhGiaTruocKhiDi({
      loaiSuKien: 'di_hoi_thao',
      duocDanGiauGiaDinh: true,
      coXeDonHoacDiaDiemKin: true,
      coGiaoDichTaiChinhHoacGiayTo: true,
      biThucEpTrongNgay: true,
    });
    assert.equal(hoiThao.nhan, 'CAO');
    assert.equal(hoiThao.canThiep, 'PAUSE_60S');
    assert.ok(hoiThao.maLyDo.includes('MAN_SECRECY'));
    assert.ok(hoiThao.maLyDo.includes('MAN_ISOLATION'));
    assert.ok(hoiThao.maLyDo.includes('FIN_TRANSFER_REQUEST'));
    assert.equal(hoiThao.cauHoiXacMinh.length, 4);
    assert.ok(hoiThao.hanhDongKhuyenNghi.includes('tam_hoan_di_mot_minh'));

    // 3. §4.3 — không trả lời câu nào & chỉ trả lời dở (<4 câu) -> đều không được trả CHUA_THAY
    const rong = danhGiaTruocKhiDi({ loaiSuKien: 'ra_ngan_hang' });
    assert.equal(rong.nhan, 'NGHI_NGO');
    assert.equal(rong.canThiep, 'VERIFY_PATH');
    assert.ok(rong.chuaKiem.includes('chua_tra_loi_du_bon_cau_hoi'));
    assert.match(rong.tomTat, /0\/4/);
    assert.doesNotThrow(() => NBV.chuanHoa(taoPayloadCheckInTruocKhiDi().nhipBaoVe));

    const motCau = danhGiaTruocKhiDi({
      loaiSuKien: 'di_gap',
      traLoi: { khong_noi_voi_gia_dinh: false },
    });
    assert.equal(motCau.soCauDaTraLoi, 1);
    assert.equal(motCau.nhan, 'NGHI_NGO');
    assert.equal(motCau.canThiep, 'VERIFY_PATH');
    assert.ok(motCau.chuaKiem.includes('chua_tra_loi_du_bon_cau_hoi'));
    assert.match(motCau.tomTat, /1\/4/);
    assert.doesNotMatch(motCau.tomTat, /trong 4 câu trả lời vừa chọn/i);
  });

  it('bắt điều khoản bẫy trên hợp đồng giấy / phiếu thu và chỉ trả câu hỏi trung lập cho gia đình/luật sư', () => {
    const kq = kiemTraHopDongGiay({
      vanBan: 'Hợp đồng sở hữu kỳ nghỉ 20 năm. Bên bán cam kết mua lại bằng miệng sau 2 tháng. '
        + 'Bên mua không được hủy ngang, không hoàn cọc. Ký ngay tại chỗ hôm nay, giữ bí mật với con cháu '
        + 'và chuyển tiền vào tài khoản cá nhân theo phiếu thu viết tay.',
    });

    assert.ok(['CAO', 'NGHI_NGO'].includes(kq.nhan));
    const maBay = kq.dieuKhoanBay.map((d) => d.ma);
    assert.ok(maBay.includes('HOP_DONG_SO_HUU_KY_NGHI'));
    assert.ok(maBay.includes('CAM_KET_MUA_LAI_BANG_MIENG'));
    assert.ok(maBay.includes('KHONG_DUOC_HUY_NGANG'));
    assert.ok(maBay.includes('GIU_BI_MAT_VOI_CON_CHAU'));
    assert.ok(maBay.includes('EP_KY_NGAY_TAI_CHO'));
    assert.ok(maBay.includes('PHIEU_THU_KHONG_RO_PHAP_NHAN'));
    assert.ok(kq.cauHoiChoGiaDinhLuatSu.length >= 6);

    const chu = JSON.stringify(kq);
    assert.doesNotMatch(chu, /an toàn|\bsafe\b/i);
    assert.doesNotMatch(chu, /hợp đồng vô hiệu|trái pháp luật|kết luận pháp lý là/i);
    assert.match(kq.tuyenBoGioiHan, /không phải kết luận hay tư vấn pháp lý/i);

    // §4.3 — ảnh hợp đồng mờ / OCR lỗi không được trả CHUA_THAY
    const loiOcr = kiemTraHopDongGiay({ ocrText: 'mờ', ocrFailed: true });
    assert.equal(loiOcr.nhan, 'NGHI_NGO');
    assert.equal(loiOcr.daKiem.length, 0);
    assert.ok(loiOcr.chuaKiem.includes('khong_doc_duoc_hop_dong_hoac_anh'));

    // Ảnh hợp đồng trên web đã qua /api/analyze (chưa tách được từng dòng OCR) -> KHÔNG báo nhầm là hỏng OCR
    const anhWeb = kiemTraHopDongGiay({
      vanBan: '',
      ocrFailed: false,
      daPhanTichAnh: true,
      tinHieuPhanTichAnh: ['OFF_HIGH_VALUE_CONTRACT', 'MA_KHONG_HOP_LE'],
    });
    assert.equal(anhWeb.nhan, 'NGHI_NGO');
    assert.equal(anhWeb.canThiep, 'VERIFY_PATH');
    assert.ok(anhWeb.daKiem.includes('anh_hop_dong'));
    assert.ok(anhWeb.chuaKiem.includes('khong_co_van_ban_chi_tiet_tu_anh'));
    assert.ok(anhWeb.chuaKiem.includes('chua_kiem_toan_bo_trang_hop_dong'));
    assert.equal(anhWeb.chuaKiem.includes('khong_doc_duoc_hop_dong_hoac_anh'), false);
    assert.equal(anhWeb.maLyDo.includes('MA_KHONG_HOP_LE'), false);
    assert.ok(anhWeb.cauHoiChoGiaDinhLuatSu.length >= 1);

    const anhWebCao = kiemTraHopDongGiay({
      vanBan: '',
      daPhanTichAnh: true,
      tinHieuPhanTichAnh: ['FIN_SAFE_ACCOUNT', 'ID_AUTHORITY_IMPERSONATION'],
    });
    assert.equal(anhWebCao.nhan, 'CAO');
    assert.equal(anhWebCao.canThiep, 'PROTECTED_CRITICAL');

    // Bản tiếng Anh không chứa "safe" hay phán quyết pháp lý
    const enKq = kiemTraHopDongGiay({
      vanBan: 'Hợp đồng sở hữu kỳ nghỉ 20 năm, không được hủy ngang.',
      lang: 'en',
    });
    assert.doesNotMatch(JSON.stringify(enKq), /\bsafe\b/i);
    assert.match(enKq.tuyenBoGioiHan, /does not issue legal rulings/i);
  });

  describe('HTTP endpoints `/api/shield/*` cho Pre-event Check & Contract Inspection', () => {
    let server;
    let baseUrl;

    before(async () => {
      const app = express();
      app.use(express.json());
      app.use('/api/shield', taoRouterShield());
      server = app.listen(0);
      await new Promise((r) => server.once('listening', r));
      baseUrl = `http://127.0.0.1:${server.address().port}`;
    });

    after(() => server?.close());

    it('trả 4 câu hỏi, đánh giá trước khi đi (không phản chiếu ghiChu thô) và kiểm tra hợp đồng qua HTTP', async () => {
      const rQ = await fetch(`${baseUrl}/api/shield/cau-hoi-truoc-khi-di`);
      assert.equal(rQ.status, 200);
      const bQ = await rQ.json();
      assert.equal(bQ.cauHoi.length, 4);

      const rPre = await fetch(`${baseUrl}/api/shield/kiem-tra-truoc-khi-di`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          loaiSuKien: 'ra_ngan_hang',
          traLoi: { khong_noi_voi_gia_dinh: true, mang_tien_hoac_ky_giay_to: true, co_xe_don_hoac_noi_kin: false, bi_thuc_ep_trong_ngay: true },
          ghiChu: 'Bí mật rút 300 triệu đi ra ngân hàng với chú Hùng',
        }),
      });
      assert.equal(rPre.status, 200);
      const bPre = await rPre.json();
      assert.ok(['CAO', 'NGHI_NGO'].includes(bPre.nhan));
      assert.ok(!JSON.stringify(bPre).includes('chú Hùng'), 'không phản chiếu ghiChu thô ra response');
      assert.doesNotThrow(() => NBV.chuanHoa(bPre.checkIn.nhipBaoVe));

      const rHd = await fetch(`${baseUrl}/api/shield/kiem-tra-hop-dong`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          vanBan: 'Hợp đồng sở hữu kỳ nghỉ không được hủy ngang và cam kết mua lại bằng miệng.',
        }),
      });
      assert.equal(rHd.status, 200);
      const bHd = await rHd.json();
      assert.ok(bHd.dieuKhoanBay.some((x) => x.ma === 'HOP_DONG_SO_HUU_KY_NGHI'));
      assert.ok(bHd.dieuKhoanBay.some((x) => x.ma === 'KHONG_DUOC_HUY_NGANG'));

      // HTTP /kiem-tra-hop-dong cho ảnh trên web có daPhanTichAnh + tinHieuPhanTichAnh
      const rHdAnh = await fetch(`${baseUrl}/api/shield/kiem-tra-hop-dong`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          vanBan: '',
          ocrFailed: false,
          daPhanTichAnh: true,
          tinHieuPhanTichAnh: ['OFF_HIGH_VALUE_CONTRACT', 'MA_RAC'],
        }),
      });
      assert.equal(rHdAnh.status, 200);
      const bHdAnh = await rHdAnh.json();
      assert.equal(bHdAnh.nhan, 'NGHI_NGO');
      assert.ok(bHdAnh.daKiem.includes('anh_hop_dong'));
      assert.ok(bHdAnh.chuaKiem.includes('khong_co_van_ban_chi_tiet_tu_anh'));
      assert.equal(bHdAnh.chuaKiem.includes('khong_doc_duoc_hop_dong_hoac_anh'), false);
      assert.equal(bHdAnh.maLyDo.includes('MA_RAC'), false);

      // Vượt giới hạn 5000 ký tự -> 400 INPUT_TOO_LONG
      const rDai = await fetch(`${baseUrl}/api/shield/kiem-tra-truoc-khi-di`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ghiChu: 'a'.repeat(5001) }),
      });
      assert.equal(rDai.status, 400);
      assert.equal((await rDai.json()).maLoi, 'INPUT_TOO_LONG');
    });
  });

  it('bắt thêm 4 nhóm bẫy hợp đồng hội thảo / việc làm XKLĐ / khóa học AI / giấy nhận nợ TPCN / gói VIP vay trả góp (VI & EN)', () => {
    const xkld = kiemTraHopDongGiay({
      vanBan: 'Hợp đồng xuất khẩu lao động đơn hàng Nhật Bản thu phí đặt cọc chống trốn, sát ngày bay yêu cầu đóng thêm 1000 USD.',
    });
    assert.ok(['CAO', 'NGHI_NGO'].includes(xkld.nhan));
    assert.ok(xkld.dieuKhoanBay.some((d) => d.ma === 'COC_VIEC_LAM_XKLD'));

    const khoaAi = kiemTraHopDongGiay({
      vanBan: 'Khóa học AI làm giàu cam kết thu nhập sau khóa học, đóng phí giữ chỗ ưu đãi chỉ áp dụng hôm nay.',
      lang: 'en',
    });
    assert.ok(['CAO', 'NGHI_NGO'].includes(khoaAi.nhan));
    assert.ok(khoaAi.dieuKhoanBay.some((d) => d.ma === 'KHOA_HOC_AI_LAM_GIAU_GIU_CHO'));
    assert.doesNotMatch(JSON.stringify(khoaAi), /\bsafe\b/i);

    const tpcn = kiemTraHopDongGiay({
      vanBan: 'Hội thảo tặng quà miễn phí xong mời ký giấy nhận nợ mua gói thực phẩm chức năng chữa bách bệnh, bỏ thuốc bệnh viện.',
    });
    assert.ok(['CAO', 'NGHI_NGO'].includes(tpcn.nhan));
    assert.ok(tpcn.dieuKhoanBay.some((d) => d.ma === 'GIAY_NHAN_NO_THUC_PHAM_CHUC_NANG'));

    const vipVay = kiemTraHopDongGiay({
      vanBan: 'Gói dịch vụ VIP thẩm mỹ viện ép ký hợp đồng vay trả góp qua công ty tài chính không được hủy ngang.',
    });
    assert.ok(['CAO', 'NGHI_NGO'].includes(vipVay.nhan));
    assert.ok(vipVay.dieuKhoanBay.some((d) => d.ma === 'GOI_VIP_THAM_MY_EP_VAY_TRA_GOP'));
    assert.ok(vipVay.dieuKhoanBay.some((d) => d.ma === 'KHONG_DUOC_HUY_NGANG'));

    const binhThuong = kiemTraHopDongGiay({
      vanBan: 'Hợp đồng mua bán gạo xuất khẩu giao tại kho, thanh toán chuyển khoản theo hóa đơn giá trị gia tăng.',
    });
    assert.deepEqual(binhThuong.dieuKhoanBay, []);
  });

  it('bắt đủ 7 nhóm bẫy Wave-2 ngoại tuyến / đầu tư (tổng >= 18 điều khoản trong DIEU_KHOAN_BAY_HOP_DONG)', () => {
    const { DIEU_KHOAN_BAY_HOP_DONG } = require('../backend/src/pre-event-check');
    assert.ok(DIEU_KHOAN_BAY_HOP_DONG.length >= 18, `cần >=18 điều khoản, hiện có ${DIEU_KHOAN_BAY_HOP_DONG.length}`);

    const cases = [
      ['UY_THAC_GIAO_DICH_CRYPTO_VANG_FOREX', 'Hợp đồng ủy thác đầu tư giao dịch crypto USDT cam kết chia lợi nhuận cố định hằng tháng.'],
      ['VAY_TRA_GOP_THIET_BI_Y_TE_DUOC_LIEU', 'Hợp đồng trả góp ghế massage thiết bị y tế không cần chứng minh thu nhập kèm phiếu bảo hành vay trả góp.'],
      ['PHI_HO_SO_NANG_KHIEU_NGHE_MAU', 'Công ty giải trí tuyển mẫu nhi yêu cầu đóng phí hồ sơ đào tạo và gói chụp ảnh portfolio casting trước khi nhận show.'],
      ['PHI_CHUYEN_NHUONG_THOAT_TIMESHARE', 'Dịch vụ báo đã có khách mua lại kỳ nghỉ timeshare và yêu cầu đóng phí môi giới chuyển nhượng trước.'],
      ['HOP_TAC_NANG_LUONG_NHUONG_QUYEN_LOI_NHUAN_CO_DINH', 'Hợp đồng hợp tác đầu tư trạm sạc xe điện cam kết chia cổ tức cố định hằng tháng và đặt cọc lắp đặt hoàn vốn.'],
      ['HOP_DONG_DUONG_LAO_DAT_COC_MAI_TANG', 'Hợp đồng dưỡng lão trọn đời và trái phiếu mai táng đặt cọc phần mộ trả trước không hoàn lại.'],
      ['THUE_MAY_DAO_CLOUD_MINING_AI_NODE', 'Hợp đồng thuê máy đào cloud mining node AI hứa trả lãi hằng ngày bằng USDT.'],
    ];

    for (const [expectedCode, vanBan] of cases) {
      const kq = kiemTraHopDongGiay({ vanBan });
      assert.ok(['CAO', 'NGHI_NGO'].includes(kq.nhan), `${expectedCode}: nhãn phải là CAO/NGHI_NGO`);
      assert.ok(kq.dieuKhoanBay.some((d) => d.ma === expectedCode), `thiếu mã bẫy ${expectedCode}`);
      const en = kiemTraHopDongGiay({ vanBan, lang: 'en' });
      assert.doesNotMatch(JSON.stringify(en), /\bsafe\b/i);
    }
  });
});
