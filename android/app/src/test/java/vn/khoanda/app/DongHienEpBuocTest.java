package vn.khoanda.app;

import static org.junit.Assert.*;
import java.util.Random;
import org.junit.Test;

/** Hai điều kiện phải CÙNG có; nền phải đủ; mọi thứ bị xoá khi rời ô. */
public class DongHienEpBuocTest {
    static final long NGAY = 86_400_000L;
    static final long GOC = 1_800_000_000_000L;
    long t;

    DongHienEpBuoc.Nen nenThuong(Random r) {
        DongHienEpBuoc.Nen n = new DongHienEpBuoc.Nen();
        for (int ngay = 0; ngay < 6; ngay++) {
            t = GOC + ngay * NGAY;
            go(new DongHienEpBuoc(n), r, 300, 95, 260, 0.05);
        }
        assertTrue(n.du());
        return n;
    }

    /** Gõ `n` phím nhịp thường: giữ ~`giu` ms, nghỉ ~`nghi` ms, nhiễu 15%. */
    boolean go(DongHienEpBuoc m, Random r, int n, double giu, double nghi, double tyLeXoa) {
        boolean bao = false;
        for (int i = 0; i < n; i++) {
            t += (long) Math.max(20, nghi * (1 + 0.15 * r.nextGaussian()));
            long nhan = t;
            t += (long) Math.max(20, giu * (1 + 0.15 * r.nextGaussian()));
            m.phim(nhan, t, r.nextDouble() < tyLeXoa ? null : "x");
            bao |= m.canNhac(t, true);
        }
        return bao;
    }

    @Test public void caHaiDieuKienThiNhac() {
        Random r = new Random(1);
        DongHienEpBuoc.Nen n = nenThuong(r);
        t = GOC + 7 * NGAY;
        DongHienEpBuoc m = new DongHienEpBuoc(n);
        m.dan("STK 0123 456 789 Vietcombank", t);
        assertTrue(go(m, r, 60, 190, 600, 0.25));
        assertFalse("app ngân hàng / app lạ thì không", m.canNhac(t, false));
    }

    @Test public void motTrongHaiThiIm() {
        Random r = new Random(2);
        DongHienEpBuoc.Nen n = nenThuong(r);
        t = GOC + 7 * NGAY;
        assertFalse("chỉ nhịp lạ", go(new DongHienEpBuoc(n), r, 60, 190, 600, 0.25));
        DongHienEpBuoc m = new DongHienEpBuoc(n);
        m.dan("0123456789", t);
        assertFalse("chỉ dán số tài khoản", go(m, r, 200, 95, 260, 0.05));
    }

    @Test public void haiDieuKienCachNhauHon60GiayThiIm() {
        Random r = new Random(3);
        DongHienEpBuoc.Nen n = nenThuong(r);
        t = GOC + 7 * NGAY;
        DongHienEpBuoc m = new DongHienEpBuoc(n);
        m.dan("0123456789", t);
        t += 61_000;
        assertFalse(go(m, r, 60, 190, 600, 0.25));
    }

    @Test public void nenChuaDuThiKhongBaoGiNhac() {
        Random r = new Random(4);
        t = GOC;
        DongHienEpBuoc.Nen n = new DongHienEpBuoc.Nen();
        go(new DongHienEpBuoc(n), r, 900, 95, 260, 0.05);
        assertFalse("nhiều phím nhưng mới một ngày", n.du());
        DongHienEpBuoc m = new DongHienEpBuoc(n);
        m.dan("0123456789", t);
        assertFalse(go(m, r, 60, 250, 900, 0.4));
    }

    /** Đo tỷ lệ nhắc nhầm trên người gõ MÔ PHỎNG đều tay: 400 phiên có dán số tài khoản. */
    @Test public void nhacNhamHiemKhiGoBinhThuong() {
        Random r = new Random(5);
        DongHienEpBuoc.Nen n = nenThuong(r);
        int sai = 0;
        for (int i = 0; i < 400; i++) {
            t = GOC + 7 * NGAY + i * 3_600_000L;
            DongHienEpBuoc m = new DongHienEpBuoc(DongHienEpBuoc.Nen.doc(n.ghi()));
            m.dan("0123456789", t);
            if (go(m, r, 100, 95, 260, 0.05)) sai++;
        }
        assertTrue("nhắc nhầm " + sai + "/400", sai <= 12);
    }

    @Test public void khucLaKhongDuocHocVaoNen() {
        Random r = new Random(6);
        DongHienEpBuoc.Nen n = nenThuong(r);
        double truoc = n.tb[1];
        t = GOC + 7 * NGAY;
        go(new DongHienEpBuoc(n), r, 200, 200, 900, 0.1);
        assertEquals(truoc, n.tb[1], 8);
    }

    @Test public void nguCanhNhanDungLoai() {
        assertEquals(DongHienEpBuoc.NguCanh.DAN_TAI_KHOAN, DongHienEpBuoc.loaiChuDan("chuyển vào 1903-4567-8901 nhé"));
        assertEquals(DongHienEpBuoc.NguCanh.DAN_VIETQR, DongHienEpBuoc.loaiChuDan("00020101021238570010A00000072701270006970436"));
        for (String s : new String[]{ null, "", "3 giờ chiều", "2.500", "12345678901234567890123" }) assertNull(s, DongHienEpBuoc.loaiChuDan(s));
        Random r = new Random(7);
        for (String chu : new String[]{ "Chuyển khoản", "mã OTP", "482913" }) {
            DongHienEpBuoc.Nen n = nenThuong(r);
            t = GOC + 7 * NGAY;
            DongHienEpBuoc m = new DongHienEpBuoc(n);
            for (int i = 0; i < chu.length(); i++) { t += 300; m.phim(t, t + 90, chu.substring(i, i + 1)); t += 90; }
            assertTrue(chu, go(m, r, 60, 190, 700, 0.3));
        }
    }

    @Test public void roiONhapLaXoaSach() {
        Random r = new Random(8);
        DongHienEpBuoc.Nen n = nenThuong(r);
        t = GOC + 7 * NGAY;
        DongHienEpBuoc m = new DongHienEpBuoc(n);
        m.dan("0123456789", t);
        assertTrue(go(m, r, 60, 190, 600, 0.25));
        m.xoa();
        assertTrue(m.dangTrong());
        assertFalse(m.canNhac(t, true));
    }

    @Test public void nenGhiRaChiLaCacConSo() {
        DongHienEpBuoc.Nen n = nenThuong(new Random(9));
        String s = n.ghi();
        assertTrue(s, s.matches("[0-9.;E-]+"));
        assertEquals(s, DongHienEpBuoc.Nen.doc(s).ghi());
        for (String hong : new String[]{ "", "abc", "1;NaN;1;1;1;1;1;1;1;1;1", "2;1;1;1;1;1;1;1;1;1;1" }) assertFalse(DongHienEpBuoc.Nen.doc(hong).du());
    }

    @Test public void danhSachUngDung() {
        assertTrue(DongHienEpBuoc.laNhanTinHoacDuyetWeb("com.zing.zalo"));
        for (String s : new String[]{ null, "com.VCB", "com.vnpay.bidv", "vn.khoanda.app" }) assertFalse(DongHienEpBuoc.laNhanTinHoacDuyetWeb(s));
    }
}
