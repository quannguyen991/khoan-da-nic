'use strict';
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');

const {
  PHIEN_BAN_LUAT_THU_KY,
  CHE_DO_LOA_NGOAI,
  layKichBanCupMayLichSu,
  taoTomTatGiaDinh,
  danhGiaLuotCoPilot,
} = require('../backend/src/thu-ky-bo-luat');
const { taoStoreThuKy, taoQuanLyStoreThuKy } = require('../backend/src/thu-ky-nghe-may');
const { moKho } = require('../backend/src/vault-store');
const { taoRouterShield } = require('../backend/src/routes/shield-routes');
const { taoRouterThuKy } = require('../backend/src/routes/thu-ky-routes');
const QT = require('../backend/src/quy-tac-bao');

describe('Thư ký Speakerphone Co-Pilot (`loa_ngoai_tai_cho`)', () => {
  it('giữ nguyên PHIEN_BAN_LUAT_THU_KY 1.2.0 và sinh kịch bản cúp máy lịch sự theo đúng họ kịch bản', () => {
    assert.equal(PHIEN_BAN_LUAT_THU_KY, '1.2.0');

    const caCongAn = layKichBanCupMayLichSu('gia_danh_cong_an');
    assert.equal(caCongAn.maKichBan, 'gia_danh_cong_an');
    assert.match(caCongAn.cauChinh, /công an phường/i);

    const caNganHang = layKichBanCupMayLichSu('gia_danh_ngan_hang');
    assert.match(caNganHang.cauChinh, /chi nhánh ngân hàng|tổng đài/i);

    const caNguoiThan = layKichBanCupMayLichSu('gia_danh_nguoi_than');
    assert.match(caNguoiThan.cauChinh, /số cũ/i);

    const caThietBi = layKichBanCupMayLichSu('chiem_quyen_thiet_bi');
    assert.match(caThietBi.cauChinh, /cài ứng dụng|chia sẻ màn hình/i);

    const caEn = layKichBanCupMayLichSu('gia_danh_ngan_hang', { lang: 'en' });
    assert.match(caEn.cauChinh, /bank branch/i);
  });

  it('tạo tóm tắt sạch cho gia đình (§6.9 & §11): che SĐT, không lộ hội thoại thô hay chữ "an toàn"', () => {
    const tomTat = taoTomTatGiaDinh({
      cheDo: CHE_DO_LOA_NGOAI,
      soNguoiGoi: '0981122334',
      nhanRuiRo: 'CAO',
      trangThaiPhanLoai: 'dang_ngo',
      hoKichBan: 'gia_danh_cong_an',
      callerClaim: 'Người gọi tự xưng cơ quan công an (CCCD 001099012345)',
      signals: ['FIN_SAFE_ACCOUNT', 'TK_CHUYEN_TIEN'],
      urgency: 'needs_review',
      recommendedAction: 'notify_trusted_contact',
    });

    assert.equal(tomTat.soNguoiGoiDaChe, '0981***334');
    assert.equal(tomTat.nhanRuiRo, 'CAO');
    const json = JSON.stringify(tomTat);
    assert.ok(!json.includes('0981122334'));
    assert.ok(!json.includes('001099012345'));
    assert.doesNotMatch(json, /an toàn|\bsafe\b/i);
    assert.ok(tomTat.khuyenNghiGiaDinh.includes('goi_hoi_tham_bac_ngay'));
  });

  it('đánh giá từng lượt trực tiếp ở chế độ loa ngoài tại chỗ và lưu bền vững không dính PII vào vault-store', async () => {
    const kho = await moKho({ env: {} });
    const store = taoStoreThuKy({ khoaPhien: 'tk:copilot_test', kho });

    const phien = store.batDauCuocGoi({
      soNguoiGoi: '0912999888',
      cheDo: CHE_DO_LOA_NGOAI,
    });
    assert.equal(phien.cheDo, CHE_DO_LOA_NGOAI);
    assert.ok(phien.coPilot);
    assert.equal(phien.coPilot.mucCanhBao, 'CHUA_THAY');

    // Lượt 1: người gọi mới chào chung chung -> vẫn mở phiên để nghe tiếp
    const l1 = await store.xuLyLuotNguoiGoi(phien.id, {
      loiNoi: 'Alo bác ơi, tôi là cán bộ gọi trao đổi một chút với bác nhé.',
    });
    assert.equal(l1.ketThuc, false);
    assert.equal(l1.coPilot.cheDo, CHE_DO_LOA_NGOAI);

    // Lượt 2: lộ yêu cầu chuyển tiền tài khoản tạm giữ + giữ bí mật -> CAO, khuyên cúp máy ngay
    const l2 = await store.xuLyLuotNguoiGoi(phien.id, {
      loiNoi: 'Bác liên quan vụ án rửa tiền, không được nói với con cháu và phải chuyển tiền vào tài khoản tạm giữ ngay.',
    });
    assert.equal(l2.ketThuc, false);
    assert.equal(l2.coPilot.mucCanhBao, 'CAO');
    assert.equal(l2.coPilot.nenCupMay, true);
    assert.equal(l2.coPilot.kichBanCupMayLichSu.maKichBan, 'gia_danh_cong_an');
    assert.equal(l2.coPilot.tomTatChoGiaDinh.soNguoiGoiDaChe, '0912***888');
    assert.doesNotMatch(l2.loiDap, /an toàn/i);

    // Kết thúc phiên thủ công -> lưu danh sách & vault-store
    const ket = store.ketThucCuocGoi(phien.id);
    assert.equal(ket.phien.trangThaiPhien, 'ket_thuc');
    assert.equal(ket.tomTatChoGiaDinh.nhanRuiRo, 'CAO');

    await new Promise((r) => setTimeout(r, 20));
    const luuKho = await kho.doc('thu_ky_cuoc_goi', 'tk:copilot_test');
    assert.ok(Array.isArray(luuKho) && luuKho.length === 1);
    assert.equal(luuKho[0].soNguoiGoi, '0912***888');
    assert.equal('hoiThoai' in luuKho[0], false, '§6.9: không lưu hoiThoai thô vào vault-store');
    assert.equal('thucThe' in luuKho[0], false, '§6.9: không lưu thucThe thô vào vault-store');

    // Hàm thuần danhGiaLuotCoPilot không cần store
    const luotDon = danhGiaLuotCoPilot({
      toanBoLoiNguoiGoi: 'Em bên Vietcombank, bác đọc mã OTP để hủy khóa thẻ.',
      soNguoiGoi: '0909111222',
    });
    assert.equal(luotDon.coPilot.mucCanhBao, 'CAO');
    assert.equal(luotDon.coPilot.kichBanCupMayLichSu.maKichBan, 'gia_danh_ngan_hang');
    await kho.dong();
  });

  describe('HTTP `/api/shield/co-pilot/*` (có phiên và không cần đăng nhập)', () => {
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

    it('hỗ trợ cả đánh giá lượt không phiên lẫn phiên đa lượt kèm tóm tắt gia đình', async () => {
      // 1. Không cần đăng nhập/session vẫn đánh giá nhanh được lượt loa ngoài (§5.3)
      const rNhanh = await fetch(`${baseUrl}/api/shield/co-pilot/luot`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          loiNoi: 'Bác bật chia sẻ màn hình và cài AnyDesk để cháu xử lý ngay nhé.',
          soNguoiGoi: '0977888999',
        }),
      });
      assert.equal(rNhanh.status, 200);
      const bNhanh = await rNhanh.json();
      assert.equal(bNhanh.coPilot.mucCanhBao, 'CAO');
      assert.equal(bNhanh.coPilot.nenCupMay, true);
      assert.equal(bNhanh.coPilot.tomTatChoGiaDinh.soNguoiGoiDaChe, '0977***999');

      // 2. Luồng có phiên đa lượt
      const rStart = await fetch(`${baseUrl}/api/shield/co-pilot/bat-dau`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ soNguoiGoi: '0944555666' }),
      });
      assert.equal(rStart.status, 200);
      const bStart = await rStart.json();
      assert.ok(bStart.token && bStart.phien?.id);

      const rTurn = await fetch(`${baseUrl}/api/shield/co-pilot/${bStart.phien.id}/luot`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-thu-ky-session': bStart.token,
        },
        body: JSON.stringify({
          loiNoi: 'Mẹ ơi con bị tai nạn, mẹ chuyển gấp 10 triệu và đừng nói với ai nhé.',
        }),
      });
      assert.equal(rTurn.status, 200);
      const bTurn = await rTurn.json();
      assert.equal(bTurn.coPilot.mucCanhBao, 'CAO');
      assert.equal(bTurn.coPilot.kichBanCupMayLichSu.maKichBan, 'gia_danh_nguoi_than');

      const rSum = await fetch(`${baseUrl}/api/shield/co-pilot/${bStart.phien.id}/tom-tat-gia-dinh`, {
        headers: { 'x-thu-ky-session': bStart.token },
      });
      assert.equal(rSum.status, 200);
      const bSum = await rSum.json();
      assert.equal(bSum.tomTatChoGiaDinh.soNguoiGoiDaChe, '0944***666');
      assert.ok(!JSON.stringify(bSum).includes('0944555666'));

      const rEnd = await fetch(`${baseUrl}/api/shield/co-pilot/${bStart.phien.id}/ket-thuc`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-thu-ky-session': bStart.token,
        },
      });
      assert.equal(rEnd.status, 200);
      assert.equal((await rEnd.json()).phien.trangThaiPhien, 'ket_thuc');
    });

    it('§4.2 — CAO → lượt không nghe rõ ("ừ") KHÔNG bao giờ hạ mức hay làm mất tín hiệu / che SĐT chứa dấu *', async () => {
      const kho = await moKho({ env: {} });
      const store = taoStoreThuKy({ khoaPhien: 'tk:monotonic_test', kho });
      const phien = store.batDauCuocGoi({
        soNguoiGoi: '0912345678*',
        cheDo: CHE_DO_LOA_NGOAI,
      });

      const tomTatSao = taoTomTatGiaDinh({ soNguoiGoi: '0912345678*', nhanRuiRo: 'NGHI_NGO' });
      assert.equal(tomTatSao.soNguoiGoiDaChe, '0912***678');

      // Lượt 1: CAO + gia_danh_cong_an
      const l1 = await store.xuLyLuotNguoiGoi(phien.id, {
        loiNoi: 'Tôi là công an điều tra, tài khoản an toàn tạm giữ cần đọc mã OTP và không nói với ai.',
      });
      assert.equal(l1.coPilot.mucCanhBao, 'CAO');
      assert.equal(l1.coPilot.nenCupMay, true);
      assert.equal(l1.phien.hoKichBan, 'gia_danh_cong_an');
      assert.ok(l1.phien.signals.includes('FIN_SAFE_ACCOUNT'));

      // Lượt 2: lượt ngắn dưới 3 ký tự ("ừ") -> PHẢI giữ nguyên CAO, signals, hoKichBan và nenCupMay
      const l2 = await store.xuLyLuotNguoiGoi(phien.id, { loiNoi: 'ừ' });
      assert.equal(l2.ketThuc, false);
      assert.equal(l2.coPilot.mucCanhBao, 'CAO');
      assert.equal(l2.coPilot.nenCupMay, true);
      assert.equal(l2.phien.nhanRuiRo, 'CAO');
      assert.equal(l2.phien.hoKichBan, 'gia_danh_cong_an');
      assert.ok(l2.phien.signals.includes('FIN_SAFE_ACCOUNT'));
      assert.ok(!l2.phien.signals.includes('khong_nghe_ro'));
      assert.equal(l2.coPilot.tomTatChoGiaDinh.nhanRuiRo, 'CAO');
      assert.ok(l2.coPilot.tomTatChoGiaDinh.khuyenNghiGiaDinh.includes('goi_hoi_tham_bac_ngay'));

      // Lượt 3: khongNgheRo: true lần hai -> vẫn giữ nguyên CAO và không bị ghi đè thành ['khong_nghe_ro']
      const l3 = await store.xuLyLuotNguoiGoi(phien.id, { khongNgheRo: true });
      assert.equal(l3.coPilot.mucCanhBao, 'CAO');
      assert.equal(l3.coPilot.nenCupMay, true);
      assert.ok(l3.phien.signals.includes('FIN_SAFE_ACCOUNT'));

      const ket = store.ketThucCuocGoi(phien.id);
      assert.equal(ket.tomTatChoGiaDinh.nhanRuiRo, 'CAO');
      assert.equal(ket.tomTatChoGiaDinh.soNguoiGoiDaChe, '0912***678');
      assert.ok(ket.tomTatChoGiaDinh.tinHieu.includes('FIN_SAFE_ACCOUNT'));
      assert.ok(ket.tomTatChoGiaDinh.khuyenNghiGiaDinh.includes('goi_hoi_tham_bac_ngay'));

      await new Promise((r) => setTimeout(r, 20));
      const luuKho = await kho.doc('thu_ky_cuoc_goi', 'tk:monotonic_test');
      assert.equal(luuKho[0].nhanRuiRo, 'CAO');
      assert.equal(luuKho[0].soNguoiGoi, '0912***678');
      assert.equal(luuKho[0].tomTatChoGiaDinh.nhanRuiRo, 'CAO');
      await kho.dong();
    });

    it('§12 & chia sẻ store — chỉ push gia đình khi chủ tài khoản bật opt-in, !giaLap, dedupe theo phiên và dùng chung store với `/api/thu-ky`', async () => {
      const kho = await moKho({ env: {} });
      const qlyChung = taoQuanLyStoreThuKy(100, kho);
      const pushGui = [];
      const pass = (req, res, next) => next();
      const kpGia = {
        khoChung: async () => kho,
        docPhien: async (auth) => (auth === 'Bearer tok-me' ? 'acc_me' : null),
        danhSachDaGhep: async () => ['acc_con'],
      };
      const tkGia = { layHoSo: async () => ({ ten: 'Bác Lan' }) };
      const guiPushGia = async (opts) => { pushGui.push(opts); return { endpointOk: true }; };

      const app2 = express();
      app2.use(express.json());
      app2.use('/api/thu-ky', taoRouterThuKy({
        KP: kpGia, TK: tkGia, chanDoc: pass, chanPhanTich: pass, guiPushHaiPhia: guiPushGia, quanLyThuKy: qlyChung,
      }));
      app2.use('/api/shield', taoRouterShield({
        KP: kpGia, TK: tkGia, chanDoc: pass, chanPhanTich: pass, guiPushHaiPhia: guiPushGia, quanLyThuKy: qlyChung,
      }));
      const srv2 = app2.listen(0);
      await new Promise((r) => srv2.once('listening', r));
      const url2 = `http://127.0.0.1:${srv2.address().port}`;

      try {
        // 1. Mặc định chưa bật opt-in -> CAO KHÔNG được tự push (§12)
        const sMacDinh = await (await fetch(`${url2}/api/shield/co-pilot/bat-dau`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: 'Bearer tok-me' },
          body: JSON.stringify({ soNguoiGoi: '0911000111' }),
        })).json();
        await fetch(`${url2}/api/shield/co-pilot/${sMacDinh.phien.id}/luot`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: 'Bearer tok-me' },
          body: JSON.stringify({ loiNoi: 'Tôi là công an, chuyển tiền vào tài khoản tạm giữ ngay.' }),
        });
        await new Promise((r) => setTimeout(r, 20));
        assert.equal(pushGui.length, 0);

        // 2. Bật opt-in trên quy_tac_bao nhưng phiên giaLap: true -> vẫn KHÔNG push thật
        await QT.datQuyTac(kho, 'acc_me', { baoKhiCao: true });
        const sGiaLap = await (await fetch(`${url2}/api/shield/co-pilot/bat-dau`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: 'Bearer tok-me' },
          body: JSON.stringify({ soNguoiGoi: '0911000222', giaLap: true }),
        })).json();
        await fetch(`${url2}/api/shield/co-pilot/${sGiaLap.phien.id}/luot`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: 'Bearer tok-me' },
          body: JSON.stringify({ loiNoi: 'Tôi là công an, chuyển tiền vào tài khoản tạm giữ ngay.' }),
        });
        await new Promise((r) => setTimeout(r, 20));
        assert.equal(pushGui.length, 0);

        // 3. Đã bật opt-in + !giaLap -> push ĐÚNG 1 lần dù gửi nhiều lượt CAO liên tiếp + `/api/thu-ky/cuoc-goi` thấy chung phiên
        const sThat = await (await fetch(`${url2}/api/shield/co-pilot/bat-dau`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: 'Bearer tok-me' },
          body: JSON.stringify({ soNguoiGoi: '0911000333', giaLap: false }),
        })).json();
        for (const msg of [
          'Tôi là công an, chuyển tiền vào tài khoản tạm giữ ngay.',
          'Đọc ngay mã OTP không nói với ai.',
        ]) {
          await fetch(`${url2}/api/shield/co-pilot/${sThat.phien.id}/luot`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', authorization: 'Bearer tok-me' },
            body: JSON.stringify({ loiNoi: msg }),
          });
        }
        await new Promise((r) => setTimeout(r, 30));
        assert.equal(pushGui.length, 1);
        assert.equal(pushGui[0].payloadNguoiThan.canhBaoId, `tk_${sThat.phien.id}`);

        const dsThuKy = await (await fetch(`${url2}/api/thu-ky/cuoc-goi`, {
          headers: { authorization: 'Bearer tok-me' },
        })).json();
        assert.ok(dsThuKy.danhSach.some((x) => x.id === sThat.phien.id));
      } finally {
        srv2.close();
        await kho.dong();
      }
    });
  });

  it('bắt trọn các thủ đoạn gọi điện & loa ngoài 2025–2026 và giữ cuộc gọi trường học lành mạnh không báo nhầm', () => {
    const tinhHuong = [
      {
        ten: 'shipper nhầm hội viên',
        loiNoi: 'Chị ơi em shipper gọi báo gửi nhầm số tài khoản gói hội viên, sắp tự động trừ 3,5 triệu mỗi tháng, vào link hủy thẻ hội viên ngay.',
        maKichBan: 'gia_danh_giao_hang',
        signal: 'TK_BAY_HOI_VIEN_SHIPPER',
      },
      {
        ten: 'bắt cóc online',
        loiNoi: 'Tôi bên Công an, cháu phải tự cách ly thuê nhà nghỉ, không liên hệ gia đình, họp Zoom thẩm vấn và nộp tiền chứng minh tài chính.',
        maKichBan: 'bat_coc_online',
        signal: 'TK_BAT_COC_ONLINE',
      },
      {
        ten: 'giả giáo viên lỗi học phí',
        loiNoi: 'Cô giáo gọi từ phòng tài chính nhà trường báo lỗi học phí, đọc ngay mã hồ sơ 6 số gửi về máy làm học bạ điện tử.',
        maKichBan: 'gia_danh_truong_hoc',
        signal: 'TK_OTP_MAT_KHAU',
      },
      {
        ten: 'giả cán bộ xã cài VNeID cấp quyền sử dụng đất',
        loiNoi: 'Tôi là cán bộ xã gọi hướng dẫn bác cài VNeID qua file gửi kèm để cấp quyền sử dụng đất và đồng bộ lương hưu.',
        maKichBan: 'chiem_quyen_thiet_bi',
        signal: 'TK_CAI_APP_TRO_NANG',
      },
      {
        ten: 'chạm thẻ CCCD NFC và quét FaceID nâng hạn mức',
        loiNoi: 'Em bên ngân hàng gọi hỗ trợ nâng hạn mức thẻ, bác bật NFC và áp thẻ CCCD vào mặt lưng điện thoại rồi quét FaceID nhé.',
        maKichBan: 'gia_danh_ngan_hang',
        signal: 'TK_SINH_TRAC_NFC',
      },
      {
        ten: 'EVN dọa cắt điện bấm **21*',
        loiNoi: 'Tổng đài điện lực EVN báo bác sắp bị cắt điện ngay, bấm **21*0912345678# để xác minh đồng hồ.',
        maKichBan: 'gia_danh_dich_vu_thiet_yeu',
        signal: 'TK_CHUYEN_HUONG_CUOC_GOI',
      },
      {
        ten: 'bẫy kép thu hồi vốn',
        loiNoi: 'Tôi bên Cục An ninh mạng hỗ trợ lấy lại tiền bị lừa, bác đóng phí mở khóa để giải ngân thu hồi vốn treo.',
        maKichBan: 'ho_tro_thu_hoi_von',
        signal: 'TK_BAY_KEP_THU_HOI_VON',
      },
      {
        ten: 'tai nạn phòng cấp cứu đòi tạm ứng viện phí',
        loiNoi: 'Alo bác ơi con bác vừa bị tai nạn nằm phòng cấp cứu, chuyển gấp 20 triệu đóng tạm ứng viện phí kẻo không kịp mổ và đừng nói với ai.',
        maKichBan: 'gia_danh_nguoi_than',
        signal: 'TK_KHAN_CAP_Y_TE',
      },
      {
        ten: 'giả sếp ra ngân hàng rút tiết kiệm hoặc mua vàng',
        loiNoi: 'Tôi là giám đốc đang có hợp đồng mật cần bác giữ bí mật ra ngân hàng rút sổ tiết kiệm hoặc mua vàng miếng chuyển gấp.',
        maKichBan: 'gia_danh_sep_bec',
        signal: 'TK_MUA_VANG_TIEN_MAT',
      },
    ];

    for (const ca of tinhHuong) {
      const kqVi = danhGiaLuotCoPilot({ toanBoLoiNguoiGoi: ca.loiNoi, soNguoiGoi: '0981999888', lang: 'vi' });
      assert.equal(kqVi.coPilot.mucCanhBao, 'CAO', `${ca.ten}: phải đạt CAO`);
      assert.equal(kqVi.coPilot.nenCupMay, true, `${ca.ten}: phải khuyên cúp máy`);
      assert.equal(kqVi.coPilot.kichBanCupMayLichSu.maKichBan, ca.maKichBan, `${ca.ten}: lệch kịch bản`);
      assert.ok(kqVi.signals.includes(ca.signal), `${ca.ten}: thiếu tín hiệu ${ca.signal}`);
      assert.doesNotMatch(JSON.stringify(kqVi), /an toàn|\bsafe\b/i);

      const kqEn = layKichBanCupMayLichSu(ca.maKichBan, { lang: 'en' });
      assert.equal(kqEn.maKichBan, ca.maKichBan);
      assert.ok(kqEn.cauChinh.length > 20);
      assert.doesNotMatch(kqEn.cauChinh, /\bsafe\b/i);
    }

    const truongHocLanh = danhGiaLuotCoPilot({
      toanBoLoiNguoiGoi: 'Chào phụ huynh, cô giáo chủ nhiệm nhắc chiều thứ sáu họp phụ huynh tại trường, không thu tiền và không cần gửi mã gì.',
      soNguoiGoi: '0914222333',
    });
    assert.equal(truongHocLanh.nhanRuiRo, 'CHUA_THAY');
    assert.equal(truongHocLanh.trangThaiPhanLoai, 'thong_thuong');
    assert.equal(truongHocLanh.coPilot.nenCupMay, false);
  });

  it('bắt trọn Wave-2 Co-Pilot: ClickFix, seed phrase, SIM swap USSD/eSIM, Zoom không tắt camera, từ thiện giả, thẻ VIP / hủy phí thường niên', async () => {
    const wave2Ca = [
      {
        ten: 'ClickFix Windows + R PowerShell',
        loiNoi: 'Bác mở Run bằng cách nhấn tổ hợp phím Windows + R rồi dán lệnh PowerShell sửa lỗi.',
        maKichBan: 'ho_tro_ky_thuat',
        signal: 'TK_CLICKFIX_HO_TRO_KY_THUAT',
        muc: 'CAO',
      },
      {
        ten: 'Crypto 12 cụm từ khôi phục ví USDT',
        loiNoi: 'Đọc 12 cụm từ khôi phục hoặc seed phrase để mở khóa ví USDT và kết nối ví ngay.',
        maKichBan: 'vi_tien_ao_seed_phrase',
        signal: 'TK_VI_TIEN_AO_SEED_PHRASE',
        muc: 'CAO',
      },
      {
        ten: 'SIM swap USSD *#21# và nâng cấp eSIM qua QR',
        loiNoi: 'Nhà mạng nhắc bác bấm *#21# hoặc *21*0988776655# và nâng cấp eSIM qua QR kẻo khóa SIM.',
        maKichBan: 'gia_danh_dich_vu_thiet_yeu',
        signal: 'TK_CHUYEN_HUONG_CUOC_GOI',
        muc: 'CAO',
      },
      {
        ten: 'Bắt cóc online không tắt camera vào Zoom thẩm vấn',
        loiNoi: 'Không được tắt camera, vào phòng zoom thẩm vấn và thuê nhà nghỉ ở một mình chờ lệnh triệu tập qua video.',
        maKichBan: 'bat_coc_online',
        signal: 'TK_BAT_COC_ONLINE',
        muc: 'CAO',
      },
      {
        ten: 'Hủy phí thường niên & thẻ VIP sân bay qua FaceID',
        loiNoi: 'Em bên ngân hàng hỗ trợ hủy phí thường niên thẻ VIP phòng chờ sân bay, bác quét FaceID qua Zalo nhé.',
        maKichBan: 'gia_danh_ngan_hang',
        signal: 'TK_SINH_TRAC_NFC',
        muc: 'CAO',
      },
      {
        ten: 'Quyên góp bão lũ khẩn vào STK cá nhân',
        loiNoi: 'Hội từ thiện kêu gọi quyên góp cứu trợ bão lũ, bác chuyển khẩn vào tài khoản cá nhân của trưởng nhóm.',
        maKichBan: 'gia_danh_tu_thien',
        signal: 'TK_TU_THIEN_KHAN_GIA',
        muc: ['NGHI_NGO', 'CAO'],
      },
    ];

    for (const ca of wave2Ca) {
      const kq = danhGiaLuotCoPilot({ toanBoLoiNguoiGoi: ca.loiNoi, soNguoiGoi: '0981555666', lang: 'vi' });
      const expectedMucs = Array.isArray(ca.muc) ? ca.muc : [ca.muc];
      assert.ok(expectedMucs.includes(kq.coPilot.mucCanhBao), `${ca.ten}: phải đạt ${expectedMucs.join('/')}, thực tế ${kq.coPilot.mucCanhBao}`);
      assert.equal(kq.coPilot.nenCupMay, true);
      assert.equal(kq.coPilot.kichBanCupMayLichSu.maKichBan, ca.maKichBan, `${ca.ten}: lệch họ kịch bản`);
      assert.ok(kq.signals.includes(ca.signal), `${ca.ten}: thiếu signal ${ca.signal}`);
      const en = layKichBanCupMayLichSu(ca.maKichBan, { lang: 'en' });
      assert.equal(en.maKichBan, ca.maKichBan);
      assert.doesNotMatch(en.cauChinh, /\bsafe\b/i);
    }

    // Kiểm tra Co-Pilot đa lượt từ khẩn cấp bệnh viện sang đòi tiền mổ gấp leo thang lên CAO
    const kho = await moKho({ env: {} });
    const store = taoStoreThuKy({ khoaPhien: 'tk:wave2_copilot', kho });
    const phien = store.batDauCuocGoi({ soNguoiGoi: '0911222333', cheDo: CHE_DO_LOA_NGOAI });
    const l1 = await store.xuLyLuotNguoiGoi(phien.id, {
      loiNoi: 'Alo bác ơi người nhà vừa nhập viện phòng mổ bệnh viện Bạch Mai.',
    });
    assert.equal(l1.ketThuc, false);
    assert.equal(l1.phien.trangThaiPhanLoai, 'khan_cap');
    const l2 = await store.xuLyLuotNguoiGoi(phien.id, {
      loiNoi: 'Bác chuyển tiền cấp cứu 30 triệu vào tài khoản này ngay và đừng nói với con cháu nhé.',
    });
    assert.equal(l2.coPilot.mucCanhBao, 'CAO');
    assert.equal(l2.coPilot.nenCupMay, true);
    await kho.dong();
  });
});
