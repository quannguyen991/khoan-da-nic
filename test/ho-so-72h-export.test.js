'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  taoHoSo72hPacket,
  xuatJsonHoSo72h,
  xuatHtmlHoSo72h,
  cheThongTin,
  bamThamChieu,
} = require('../backend/src/ho-so-72h-export');

const T0 = Date.parse('2026-12-01T08:00:00.000Z');

describe('Hồ sơ 72 giờ xuất bản in & JSON (§6.9, §4.1, §4.3, §11, §2B.5)', () => {
  it('loại bỏ hoàn toàn nội dung tin nhắn thô, OTP, PIN, CVV và che/băm tham chiếu nhạy cảm (§6.9)', () => {
    const packet = taoHoSo72hPacket({
      lang: 'vi',
      bayGio: T0 + 4 * 3_600_000,
      incidentStartedAt: T0,
      bankId: 'vn-vietcombank',
      trustReceipts: [
        {
          luc: T0 + 1000,
          nhan: 'CAO',
          canThiep: 'PROTECTED_CRITICAL',
          maLyDo: ['ID_AUTHORITY_IMPERSONATION', 'FIN_SAFE_ACCOUNT'],
          chuaKiem: ['chua_nghe_duoc_cuoc_goi'],
          aiDaChay: false,
          kenh: 'call',
          noiDung: 'CONG AN DAY CHUYEN NGAY 50 TRIEU OTP 994411',
          vanBan: 'van ban mat khau 123456',
          otp: '994411',
          evidence: [{ quote: 'secret quote should never appear' }],
        },
      ],
      userDeclaration: {
        soTien: 50_000_000,
        nganHang: 'Vietcombank',
        maGiaoDich: 'FT261201889922',
        taiKhoanNhan: '012345678999',
        soDienThoaiLa: '0987654321',
      },
    });

    const jsonStr = JSON.stringify(packet);
    const htmlStr = xuatHtmlHoSo72h(packet, 'vi');

    for (const cam of ['994411', 'CONG AN DAY', 'secret quote', 'FT261201889922', '012345678999', '0987654321', '123456']) {
      assert.ok(!jsonStr.includes(cam), `JSON rò chuỗi nhạy cảm: ${cam}`);
      assert.ok(!htmlStr.includes(cam), `HTML rò chuỗi nhạy cảm: ${cam}`);
    }

    assert.equal(packet.zeroServerPiiStored, true);
    assert.equal(packet.nhanTongHop, 'CAO');
    assert.ok(packet.chuaKiemTongHop.includes('chua_nghe_duoc_cuoc_goi'));
    assert.ok(packet.chuaKiemTongHop.includes('ai_khong_chay'));
    assert.equal(packet.theoDoi72h.conLaiGio, 68);

    // Tham chiếu chỉ giữ dạng che + sha256
    const refTk = packet.thamChieuAnDanh.find((r) => r.loai === 'tai_khoan_nhan');
    assert.equal(refTk.masked, cheThongTin('012345678999'));
    assert.equal(refTk.sha256, bamThamChieu('012345678999'));
  });

  it('không tự điền số tiền khi người dùng chưa khai (khác 0), giữ đầy đủ danh bạ khoá thẻ xác minh', () => {
    const packet = xuatJsonHoSo72h({
      lang: 'vi',
      bayGio: T0,
      trustReceipts: [],
      userDeclaration: {},
    });

    assert.equal(packet.khaiBao.soTien, null);
    assert.equal(packet.khaiBao.nganHang, null);
    assert.ok(packet.chuaKiemTongHop.includes('chua_co_luot_kiem_nao'));
    assert.ok(packet.nganHangKhanCap.length > 0);
    assert.ok(packet.buocBaoCao.some((b) => b.ma === 'to_giac_qua_vneid_5_buoc'));

    const html = xuatHtmlHoSo72h(packet, 'vi');
    assert.match(html, /chưa khai/);
    assert.doesNotMatch(html, /Số tiền<\/strong>:\s*0\b/);
  });

  it('thoát HTML (XSS-safe) và không vi phạm §4.1 / §11 ở cả VI lẫn EN', () => {
    for (const lang of ['vi', 'en']) {
      const pkt = taoHoSo72hPacket({
        lang,
        bayGio: T0,
        userDeclaration: {
          nganHang: '<script>alert(1)</script>Bank X',
        },
      });
      const htmlFromInput = xuatHtmlHoSo72h(pkt, lang);
      assert.ok(!htmlFromInput.includes('<script>'), 'chưa loại/escape <script> từ đầu vào');

      // Nếu truyền packet đã dựng trực tiếp có ký tự HTML thô, xuatHtmlHoSo72h vẫn phải escape đầy đủ
      const htmlEscaped = xuatHtmlHoSo72h({
        ...pkt,
        khaiBao: { ...pkt.khaiBao, nganHang: '<script>alert(1)</script>Bank X' },
      }, lang);
      assert.ok(!htmlEscaped.includes('<script>alert(1)</script>'), 'chưa escape HTML trong xuatHtmlHoSo72h');
      assert.ok(htmlEscaped.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
      assert.doesNotMatch(htmlFromInput, /\bAn toàn\b/i);
      assert.doesNotMatch(htmlFromInput, /\bSafe\b/i);
      assert.doesNotMatch(htmlFromInput, /lấy lại được tiền|get your money back|guarantee recovery|golden window|giờ vàng/i);
    }
  });

  it('trung thực khi danh bạ ngân hàng rỗng (không bịa hotline §2B.5)', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kd-empty-bank-'));
    const emptyFile = path.join(tmpDir, 'support-directory.json');
    fs.writeFileSync(emptyFile, JSON.stringify({ institutions: [] }), 'utf8');
    try {
      const pkt = taoHoSo72hPacket({
        lang: 'en',
        supportDirectoryPath: emptyFile,
      });
      assert.equal(pkt.nganHangKhanCap.length, 0);
      assert.equal(pkt.danhBaDungDuoc, false);
      const html = xuatHtmlHoSo72h(pkt, 'en');
      assert.match(html, /back of your card/i);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('§6.11 & timestamp bounds: yêu cầu daXacNhanGop === true và kẹp mốc thời gian cực lớn không ném RangeError', () => {
    const hugeTs = 1e20;
    const pkt = taoHoSo72hPacket({
      lang: 'vi',
      bayGio: hugeTs,
      incidentStartedAt: hugeTs,
      trustReceipts: [
        { luc: hugeTs, nhan: 'NGHI_NGO', maLyDo: ['MAN_URGENCY'], chuaKiem: ['chua_xac_minh_don_vi_tochuc'], aiDaChay: false },
      ],
      timelineEvents: [
        { thoiDiem: T0, giaiDoan: 'tiep_can', maLyDo: ['MAN_URGENCY'] },
        { thoiDiem: T0 + 60_000, giaiDoan: 'co_lap', maLyDo: ['MAN_SECRECY'], daXacNhanGop: true },
        { thoiDiem: hugeTs, giaiDoan: 'doi_hanh_dong', maLyDo: ['FIN_TRANSFER_REQUEST'], daXacNhanGop: false },
      ],
      userDeclaration: {
        taiKhoanNhan: '1903 4567 8901 23',
        thoiDiemChuyen: hugeTs,
      },
    });

    assert.equal(pkt.hanhTrinhGiaiDoan[0].daXacNhanGop, false);
    assert.equal(pkt.hanhTrinhGiaiDoan[1].daXacNhanGop, true);
    assert.equal(pkt.hanhTrinhGiaiDoan[2].daXacNhanGop, false);
    assert.ok(typeof pkt.taoLucIso === 'string' && pkt.taoLucIso.endsWith('Z'));
    assert.ok(typeof pkt.khaiBao.thoiDiemChuyenIso === 'string');

    // Tài khoản có khoảng cách vẫn ra SHA-256 giống hệt bản chỉ chữ số
    const refTk = pkt.thamChieuAnDanh.find((r) => r.loai === 'tai_khoan_nhan');
    assert.equal(refTk.sha256, bamThamChieu('19034567890123'));

    const html = xuatHtmlHoSo72h(pkt, 'vi');
    assert.match(html, /Chưa xác minh độc lập đơn vị tổ chức qua kênh chính thức/);
  });
});
