package vn.khoanda.app;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

/** Màn này mở được từ app khác, nên số nhận vào phải lọc chặt. */
public class SauCuocGoiTest {
    @Test public void giuDungSoDienThoai() {
        assertEquals("0901234567", SauCuocGoiActivity.locSo("090 123.4567"));
        assertEquals("+84901234567", SauCuocGoiActivity.locSo("+84 901 234 567"));
        assertEquals("1900", SauCuocGoiActivity.locSo("1900"));
    }

    @Test public void khongPhaiSoThiBoTrong() {
        assertEquals("", SauCuocGoiActivity.locSo(null));
        assertEquals("", SauCuocGoiActivity.locSo("private"));
        assertEquals("", SauCuocGoiActivity.locSo("12"));
        assertEquals("", SauCuocGoiActivity.locSo("12345678901234567890"));
    }

    @Test public void chuChenThemBiBo() {
        assertEquals("0901234567", SauCuocGoiActivity.locSo("0901234567\nGỬI TIỀN NGAY"));
    }
}
