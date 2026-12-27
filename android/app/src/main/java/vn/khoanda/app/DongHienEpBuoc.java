package vn.khoanda.app;

import java.text.Normalizer;
import java.util.ArrayDeque;
import java.util.Locale;

/**
 * NHẬN RA LÚC ĐANG BỊ THÚC ÉP (27/12/2026) — chạy trong RAM của tiến trình bàn phím.
 *
 * Báo khi CẢ HAI điều xảy ra trong cùng 60 giây:
 *   (a) nhịp gõ khác hẳn nhịp thường ngày của chính người này, và
 *   (b) có một ngữ cảnh tiền bạc: dán số tài khoản hoặc VietQR, gõ sáu chữ số hoặc cụm từ
 *       hay gặp trong tin lừa, ở một ứng dụng nhắn tin hoặc trình duyệt.
 * Một mình (a) là run tay hay ngồi trên xe; một mình (b) là chuyển tiền bình thường.
 *
 * ⚠️ KHÔNG PHỤ THUỘC ANDROID, không ghi log, không ghi tệp, không mạng. Cửa sổ 60 giây và
 *    chữ vừa gõ chỉ nằm ở đây và bị `xoa()` khi rời ô nhập.
 * ⚠️ NỀN 14 NGÀY (`Nen`) là vài con số trung bình, không phải phím nào đã bấm.
 * ⚠️ KHÔNG PHẢI NHÃN RỦI RO. Chỉ quyết có hiện dải nhắc hay không.
 */
final class DongHienEpBuoc {
    static final long CUA_SO_MS = 60_000;
    static final int KHUC = 20;                 // số phím mỗi khúc đo nhịp
    static final long NGHI_MS = 2_000;          // nghỉ lâu hơn thế là đang nghĩ, không phải nhịp gõ
    static final double NGUONG_Z = 3.0;
    static final int CHUOI_XOA = 6;
    static final int CHU_TOI_DA = 160;

    enum NguCanh { DAN_TAI_KHOAN, DAN_VIETQR, CUM_TU, SAU_CHU_SO }

    /**
     * Trung bình và phương sai có quên dần: số đo cũ 14 ngày chỉ còn nặng 1/e.
     * Ba đại lượng mỗi khúc 20 phím: giữ phím (ms), khoảng nghỉ giữa hai phím (ms), tỷ lệ xoá.
     */
    static final class Nen {
        static final long QUEN_MS = 14L * 24 * 3600 * 1000;
        static final double DU_KHUC = 30;       // chừng 600 phím
        static final int DU_NGAY = 3;
        /*
         * Sàn độ lệch chuẩn: nền quá đều không được thành quá nhạy. Tỷ lệ xoá để 0,07 vì 20 phím là mẫu
         * nhỏ và lệch: với sàn 0,03, bốn lần xoá đã thành "lạ" và 32/400 phiên gõ đều tay bị nhắc nhầm.
         */
        private static final double[] SAN = { 12, 25, 0.07 };

        double w = 0;
        final double[] tb = new double[3];
        final double[] ps = new double[3];
        long luc = 0;
        int soNgay = 0;
        long ngayCuoi = -1;

        boolean du() { return w >= DU_KHUC && soNgay >= DU_NGAY; }

        void hoc(double[] x, long bayGio) {
            if (luc > 0 && bayGio > luc) w *= Math.exp(-(double) (bayGio - luc) / QUEN_MS);
            luc = Math.max(luc, bayGio);
            long ngay = bayGio / 86_400_000L;
            if (ngay != ngayCuoi) { soNgay = Math.min(soNgay + 1, 1000); ngayCuoi = ngay; }
            w += 1;
            for (int i = 0; i < 3; i++) {
                double d = x[i] - tb[i];
                tb[i] += d / w;
                ps[i] += (d * (x[i] - tb[i]) - ps[i]) / w;
            }
        }

        /** Độ lệch lớn nhất, theo đơn vị độ lệch chuẩn. Tỷ lệ xoá chỉ tính khi TĂNG. */
        double lech(double[] x) {
            double max = 0;
            for (int i = 0; i < 3; i++) {
                double sd = Math.max(Math.sqrt(Math.max(ps[i], 0)), Math.max(SAN[i], i < 2 ? tb[i] * 0.12 : 0));
                double z = (x[i] - tb[i]) / sd;
                max = Math.max(max, i == 2 ? z : Math.abs(z));
            }
            return max;
        }

        String ghi() {
            StringBuilder s = new StringBuilder("1");
            for (double v : new double[]{ w, tb[0], tb[1], tb[2], ps[0], ps[1], ps[2] }) s.append(';').append(v);
            return s.append(';').append(luc).append(';').append(soNgay).append(';').append(ngayCuoi).toString();
        }

        static Nen doc(String chuoi) {
            Nen n = new Nen();
            try {
                String[] p = chuoi.split(";");
                if (p.length != 11 || !"1".equals(p[0])) return new Nen();
                n.w = so(p[1]);
                for (int i = 0; i < 3; i++) { n.tb[i] = so(p[2 + i]); n.ps[i] = so(p[5 + i]); }
                n.luc = Long.parseLong(p[8]); n.soNgay = Integer.parseInt(p[9]); n.ngayCuoi = Long.parseLong(p[10]);
                return n;
            } catch (RuntimeException e) { return new Nen(); }   // hỏng thì học lại từ đầu
        }

        private static double so(String s) {
            double d = Double.parseDouble(s);
            if (Double.isNaN(d) || Double.isInfinite(d) || d < 0) throw new NumberFormatException();
            return d;
        }
    }

    private static final String[] CUM = {
        "tai khoan an toan", "tai khoan tam giu", "chuyen khoan", "chuyen tien", "ma otp", "ma xac nhan",
        "xac minh tai khoan", "phong toa", "rua tien", "dung noi voi", "giu bi mat", "safe account", "gift card",
    };

    private final Nen nen;
    private final ArrayDeque<long[]> phim = new ArrayDeque<>();      // {lúc nhấc, giữ, nghỉ (−1 nếu không có), xoá}
    private final long[] lucNguCanh = new long[NguCanh.values().length];
    private final StringBuilder chu = new StringBuilder();
    private long nhacTruoc = -1;
    private long lucNhipLa = -1;
    private int xoaLien = 0;
    private int tuKhucTruoc = 0;
    private boolean nenDaDoi = false;

    DongHienEpBuoc(Nen nen) { this.nen = nen; xoa(); }

    /** Một lần bấm. `chuPhim` null khi là phím xoá. */
    void phim(long nhan, long nhac, String chuPhim) {
        long giu = Math.max(0, Math.min(nhac - nhan, NGHI_MS));
        long nghi = nhacTruoc < 0 ? -1 : Math.max(0, nhan - nhacTruoc);
        nhacTruoc = nhac;
        boolean laXoa = chuPhim == null;
        phim.addLast(new long[]{ nhac, giu, nghi > NGHI_MS ? -1 : nghi, laXoa ? 1 : 0 });
        while (!phim.isEmpty() && nhac - phim.peekFirst()[0] > CUA_SO_MS) phim.removeFirst();
        xoaLien = laXoa ? xoaLien + 1 : 0;

        if (laXoa) { if (chu.length() > 0) chu.setLength(chu.length() - 1); } else {
            chu.append(chuPhim);
            if (chu.length() > CHU_TOI_DA) chu.delete(0, chu.length() - CHU_TOI_DA);
            xetChu(nhac);
        }

        if (nen.du() && xoaLien >= CHUOI_XOA && nen.tb[2] < 0.25) lucNhipLa = nhac;
        if (++tuKhucTruoc < KHUC || phim.size() < KHUC) return;
        tuKhucTruoc = 0;
        double[] x = doKhuc();
        if (x == null) return;
        if (nen.du() && nen.lech(x) >= NGUONG_Z) { lucNhipLa = nhac; return; }  // khúc lạ KHÔNG được học vào nền
        if (!coNguCanh(nhac)) { nen.hoc(x, nhac); nenDaDoi = true; }
    }

    private double[] doKhuc() {
        double giu = 0, nghi = 0, xoa = 0; int n = 0, m = 0;
        int bo = phim.size() - KHUC;
        for (long[] p : phim) {
            if (bo-- > 0) continue;
            giu += p[1]; xoa += p[3]; n++;
            if (p[2] >= 0) { nghi += p[2]; m++; }
        }
        return m < KHUC / 2 ? null : new double[]{ giu / n, nghi / m, xoa / n };
    }

    private void xetChu(long luc) {
        String s = boDau(chu.toString());
        for (String c : CUM) if (s.endsWith(c)) nguCanh(NguCanh.CUM_TU, luc);
        int i = s.length(), so = 0;
        while (i > 0 && Character.isDigit(s.charAt(i - 1))) { i--; so++; }
        if (so == 6) nguCanh(NguCanh.SAU_CHU_SO, luc);
        else if (so > 6) lucNguCanh[NguCanh.SAU_CHU_SO.ordinal()] = -1;      // số dài hơn thì không phải mã
    }

    /** Chữ do bác tự bấm "Dán". Không giữ lại nội dung, chỉ giữ loại và lúc dán. */
    void dan(String noiDung, long luc) {
        NguCanh k = loaiChuDan(noiDung);
        if (k != null) nguCanh(k, luc);
    }

    static NguCanh loaiChuDan(String s) {
        if (s == null || s.length() > 4000) return null;
        String gon = s.replaceAll("[\\s.-]", "");
        if (gon.startsWith("000201") && gon.contains("A000000727")) return NguCanh.DAN_VIETQR;
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("(?<!\\d)\\d(?:[ .-]?\\d){7,18}(?!\\d)").matcher(s);
        return m.find() ? NguCanh.DAN_TAI_KHOAN : null;
    }

    private void nguCanh(NguCanh k, long luc) { lucNguCanh[k.ordinal()] = luc; }

    private boolean coNguCanh(long luc) {
        for (long t : lucNguCanh) if (t >= 0 && luc - t <= CUA_SO_MS) return true;
        return false;
    }

    /** `ungDungHopLe`: ô nhập thuộc app nhắn tin hoặc trình duyệt. Nền chưa đủ thì KHÔNG báo gì. */
    boolean canNhac(long luc, boolean ungDungHopLe) {
        return ungDungHopLe && nen.du() && lucNhipLa >= 0 && luc - lucNhipLa <= CUA_SO_MS && coNguCanh(luc);
    }

    /** Nền có học thêm từ lần hỏi trước không (để chỉ ghi khi cần). */
    boolean layNenDaDoi() { boolean x = nenDaDoi; nenDaDoi = false; return x; }

    void xoa() {
        phim.clear();
        java.util.Arrays.fill(lucNguCanh, -1);
        for (int i = 0; i < chu.length(); i++) chu.setCharAt(i, '\0');
        chu.setLength(0);
        nhacTruoc = -1; lucNhipLa = -1; xoaLien = 0; tuKhucTruoc = 0;
    }

    boolean dangTrong() { return phim.isEmpty() && chu.length() == 0 && !coNguCanh(0); }

    static String boDau(String s) {
        return Normalizer.normalize(s.toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "").replace('đ', 'd');
    }

    private static final java.util.Set<String> NHAN_TIN_VA_DUYET_WEB = new java.util.HashSet<>(java.util.Arrays.asList(
        "com.zing.zalo", "com.facebook.orca", "com.facebook.katana", "com.whatsapp", "com.viber.voip", "org.telegram.messenger",
        "jp.naver.line.android", "com.google.android.apps.messaging", "com.samsung.android.messaging", "com.android.mms",
        "com.android.chrome", "com.sec.android.app.sbrowser", "org.mozilla.firefox", "com.microsoft.emmx", "com.opera.browser", "com.coccoc.trinhduyet"));

    /** Danh sách CHO PHÉP: app ngân hàng và mọi app lạ đều nằm ngoài. */
    static boolean laNhanTinHoacDuyetWeb(String goi) { return goi != null && NHAN_TIN_VA_DUYET_WEB.contains(goi); }
}
