'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const J = require('../backend/src/journey-engine');
const { trichThucThe } = require('../backend/src/analysis/entity-extractor');

const NGAY = 24 * 60 * 60 * 1000;
const T0 = 1_760_000_000_000;

describe('Journey Engine — Cửa sổ đa ngày (14 → 60 ngày) & hành trình nuôi dài ngày', () => {
  it('giữ nguyên mặc định 14 ngày cho vụ việc thông thường (15 ngày không ghép, kể cả khi hoSo gửi cuaSoNgay: 60)', () => {
    const hs = {
      id: 'hs-thuong',
      capNhatLuc: T0,
      thucThe: trichThucThe('Tôi là công an, gọi 0912345678'),
      suKien: [{ thoiDiem: T0, kenh: 'goi_dien', giaiDoan: 'tao_long_tin', maLyDo: ['ID_AUTHORITY_IMPERSONATION'] }],
      dong: false,
    };
    const sk15 = J.taoSuKien({ vanBan: 'Số 0912345678 gọi lại', thoiDiem: T0 + 15 * NGAY });
    assert.equal(J.timHoSoCoTheGop(sk15, [hs], T0 + 15 * NGAY), null);

    // Client không tin cậy truyền cuaSoNgay: 60 cho vụ việc mac_dinh -> vẫn bị khóa chặt ở 14 ngày (§6.11)
    const hsGiaMaoCuaSo = { ...hs, id: 'hs-mac-dinh-60', cuaSoNgay: 60 };
    assert.equal(J.xacDinhCuaSoGopMs({ hoSo: hsGiaMaoCuaSo }), J.CUA_SO_GOP_MS);
    assert.equal(J.timHoSoCoTheGop(sk15, [hsGiaMaoCuaSo], T0 + 15 * NGAY), null);
    assert.equal(J.locHoSo(hsGiaMaoCuaSo).cuaSoNgay, 14);
  });

  it('hỗ trợ cấu hình cuaSoNgay lên tới 60 ngày và kẹp trần tối đa 60 ngày', () => {
    const hs = {
      id: 'hs-config',
      capNhatLuc: T0,
      thucThe: trichThucThe('Liên hệ 0988111222'),
      suKien: [{ thoiDiem: T0, kenh: 'zalo', giaiDoan: 'tiep_can', maLyDo: [] }],
      dong: false,
    };
    const sk40 = J.taoSuKien({ vanBan: 'Số 0988111222 nhắn tiếp', thoiDiem: T0 + 40 * NGAY });
    assert.equal(J.timHoSoCoTheGop(sk40, [hs], T0 + 40 * NGAY), null);

    const uv45 = J.timHoSoCoTheGop(sk40, [hs], T0 + 40 * NGAY, { cuaSoNgay: 45 });
    assert.ok(uv45);
    assert.equal(uv45.cuaSoApDungNgay, 45);

    // Vượt quá 60 ngày vẫn bị kẹp trần 60 ngày dù truyền cuaSoNgay: 90
    const sk61 = J.taoSuKien({ vanBan: 'Số 0988111222 nhắn tiếp', thoiDiem: T0 + 61 * NGAY });
    assert.equal(J.timHoSoCoTheGop(sk61, [hs], T0 + 61 * NGAY, { cuaSoNgay: 90 }), null);
  });

  it('tự mở rộng cửa sổ tới 60 ngày cho hành trình romance / grooming / retirement_club / seminar', () => {
    for (const loai of ['grooming', 'romance', 'retirement_club', 'seminar']) {
      const hs = {
        id: `hs-${loai}`,
        loaiHanhTrinh: loai,
        capNhatLuc: T0,
        thucThe: trichThucThe('Kết bạn qua số 0933444555'),
        suKien: [{ thoiDiem: T0, kenh: 'zalo', giaiDoan: 'tao_long_tin', maLyDo: [] }],
        dong: false,
      };
      const sk45 = J.taoSuKien({ vanBan: 'Số 0933444555 gửi quà', thoiDiem: T0 + 45 * NGAY });
      const uv = J.timHoSoCoTheGop(sk45, [hs], T0 + 45 * NGAY);
      assert.ok(uv, `Loại ${loai} phải tìm được ứng viên ở ngày 45`);
      assert.equal(uv.loaiHanhTrinh, loai);
      assert.equal(uv.cuaSoApDungNgay, 60);

      const sk61 = J.taoSuKien({ vanBan: 'Số 0933444555 đòi tiền', thoiDiem: T0 + 61 * NGAY });
      assert.equal(J.timHoSoCoTheGop(sk61, [hs], T0 + 61 * NGAY), null, `Loại ${loai} không được vượt trần 60 ngày`);
    }

    // Suy tự động từ tín hiệu MAN_LOVE_BOMBING / OFF_HIGH_VALUE_CONTRACT
    const hsTuDong = {
      id: 'hs-auto-romance',
      capNhatLuc: T0,
      thucThe: trichThucThe('Kết bạn 0977666555'),
      suKien: [{ thoiDiem: T0, kenh: 'facebook', giaiDoan: 'tao_long_tin', maLyDo: ['MAN_LOVE_BOMBING'] }],
      dong: false,
    };
    const sk50 = J.taoSuKien({
      vanBan: 'Số 0977666555 nhờ đóng phí hải quan',
      envelope: { nhan: 'NGHI_NGO', maLyDo: ['OFF_ADVANCE_FEE'] },
      thoiDiem: T0 + 50 * NGAY,
    });
    const uvAuto = J.timHoSoCoTheGop(sk50, [hsTuDong], T0 + 50 * NGAY);
    assert.ok(uvAuto);
    assert.equal(uvAuto.loaiHanhTrinh, 'romance');
  });

  it('ánh xạ tất định các tín hiệu bẫy dài ngày & hội thảo ngoại tuyến sang 8 giai đoạn chuẩn', () => {
    assert.equal(J.GIAI_DOAN.length, 8);
    assert.equal(J.suyGiaiDoan(['MAN_LOVE_BOMBING']), 'tao_long_tin');
    assert.equal(J.suyGiaiDoan(['MAN_HEALTH_MIRACLE_CLAIM']), 'tao_long_tin');
    assert.equal(J.suyGiaiDoan(['OFF_PRIZE_GIFT']), 'tao_long_tin');
    assert.equal(J.suyGiaiDoan(['MAN_SCARCITY_PRESSURE']), 'gay_ap_luc');
    assert.equal(J.suyGiaiDoan(['OFF_ROMANCE_EMERGENCY']), 'gay_ap_luc');
    assert.equal(J.suyGiaiDoan(['MAN_KEEP_CALL_ACTIVE']), 'co_lap');
    assert.equal(J.suyGiaiDoan(['OFF_HIGH_VALUE_CONTRACT']), 'doi_hanh_dong');
    assert.equal(J.suyGiaiDoan(['OFF_ADVANCE_FEE']), 'doi_hanh_dong');
    assert.equal(J.suyGiaiDoan(['CRED_ID_BIOMETRIC_DOCS']), 'doi_hanh_dong');
    assert.equal(J.suyGiaiDoan(['DEV_SIM_SWAP_ESIM']), 'doi_hanh_dong');
    assert.equal(J.suyGiaiDoan(['OFF_CONTRACT_EXIT_UPSELL']), 'moc_them');
    assert.equal(J.suyGiaiDoan(['FIN_REPEATED_TRANSFER_PRESSURE']), 'moc_them');
    assert.equal(J.suyGiaiDoan(['FIN_TRANSFER_REQUEST'], { daThucHien: true }), 'da_thuc_hien');
    assert.equal(J.suyGiaiDoan(['OFF_CONTRACT_EXIT_UPSELL'], { daMatTien: true }), 'phuc_hoi');
  });

  it('§6.11 — hành trình 45 ngày vẫn PHẢI hỏi người dùng trước khi gộp và chỉ sinh CASE_* sau xác nhận', () => {
    const hs = {
      id: 'hs-grooming-45',
      loaiHanhTrinh: 'romance',
      capNhatLuc: T0,
      thucThe: trichThucThe('Cháu tên là An, số 0911222333'),
      suKien: [{ thoiDiem: T0, kenh: 'facebook', giaiDoan: 'tao_long_tin', maLyDo: ['MAN_LOVE_BOMBING'] }],
      dong: false,
    };
    const sk45 = J.taoSuKien({
      vanBan: 'Số 0911222333 nhắn trên Zalo kêu chuyển cọc nhận quà',
      envelope: { nhan: 'NGHI_NGO', maLyDo: ['OFF_ADVANCE_FEE', 'FIN_TRANSFER_REQUEST'] },
      kenh: 'zalo',
      thoiDiem: T0 + 45 * NGAY,
    });

    const ungVien = J.timHoSoCoTheGop(sk45, [hs], T0 + 45 * NGAY);
    assert.ok(ungVien);
    const cauHoi = J.dungCauHoiGop(ungVien);
    assert.equal(cauHoi.canHoi, true);
    assert.equal(cauHoi.hoSoUngVien, 'hs-grooming-45');
    assert.ok(cauHoi.viSao.length > 0);

    // Chưa xác nhận gộp -> không sinh CASE_* và không mang theo tín hiệu
    assert.deepEqual(J.tinHieuCase(hs, sk45, { daXacNhanGop: false }), []);
    assert.deepEqual(J.tinHieuMangTheo(hs, ['OFF_ADVANCE_FEE'], { daXacNhanGop: false }), []);

    // Sau khi người dùng xác nhận gộp -> sinh đủ CASE_MULTI_CHANNEL_ESCALATION, CASE_STAGE_ESCALATION, CASE_REPEATED_CONTACT
    const caseSignals = J.tinHieuCase(hs, sk45, { daXacNhanGop: true }).map((s) => s.id);
    assert.ok(caseSignals.includes('CASE_MULTI_CHANNEL_ESCALATION'));
    assert.ok(caseSignals.includes('CASE_STAGE_ESCALATION'));
    assert.ok(caseSignals.includes('CASE_REPEATED_CONTACT'));

    const mangTheo = J.tinHieuMangTheo(hs, ['OFF_ADVANCE_FEE'], { daXacNhanGop: true }).map((s) => s.id);
    assert.ok(mangTheo.includes('MAN_LOVE_BOMBING'));
    assert.ok(mangTheo.includes('OFF_ADVANCE_FEE'));

    // Kiểm tra locHoSo giữ đúng loaiHanhTrinh và kẹp cuaSoNgay
    const sach = J.locHoSo({ ...hs, loaiHanhTrinh: 'Hội thảo', cuaSoNgay: 120 });
    assert.equal(sach.loaiHanhTrinh, 'seminar');
    assert.equal(sach.cuaSoNgay, 60);
  });
});
