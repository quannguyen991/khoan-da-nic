package vn.khoanda.app;

import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * KHO TÊN MIỀN LỪA ĐẢO NÉN (Binary Fuse 16-bit) + GÓI CẬP NHẬT CÓ CHỮ KÝ Ed25519 — chạy 100% trên máy.
 *
 * Bản Java của `backend/src/detect/binary-fuse.js` và `goi-delta.js`; định dạng tệp ghi ở hai tệp đó.
 * `test/kho-ten-mien-pha-3.test.js` biên dịch tệp này rồi so từng kết quả với bản Node, nên KHÔNG dùng lớp Android ở đây.
 *
 * ⚠️ Trúng kho chỉ nghĩa là "nên mở màn kiểm link". Cứ khoảng 65.000 tên miền lành có một cái trúng nhầm, nên
 *    `VpnLocDns` và `BoLocTenMien.nenChan` KHÔNG được dùng lớp này để chặn.
 */
public final class BoLocFuse {

    /** 32 byte khoá công khai, hex. Phải trùng `KHOA_CONG_KHAI` trong `goi-delta.js`. Để trống ⇒ từ chối mọi gói. */
    static final String KHOA_CONG_KHAI = "";

    private static final int DAU = 32;
    private static final int TRAN_O = 1 << 21;
    private static final int TOI_DA_MUC = 50_000;

    private static volatile Kho kho = null;
    private static volatile Delta delta = null;

    private BoLocFuse() { }

    static final class Kho {
        String ma;
        int seed, daiDoan, soODau, soMuc;
        char[] bang;
    }

    static final class Delta {
        String ngay, goc;
        Set<String> them, bot;
    }

    /** Tệp hỏng ⇒ `false`, giữ nguyên kho đang dùng. */
    static boolean nap(byte[] tep) {
        Kho k = moGoi(tep);
        if (k == null) return false;
        kho = k;
        if (delta != null && !delta.goc.equals(k.ma)) delta = null;
        return true;
    }

    static boolean daNap() { return kho != null; }

    static int soMuc() { return kho == null ? 0 : kho.soMuc; }

    /** @return `null` khi đã nhận gói; ngược lại là mã lý do từ chối (trùng mã bên Node). */
    static String napDelta(String chu) { return napDelta(chu, KHOA_CONG_KHAI); }

    static String napDelta(String chu, String khoaHex) {
        Kho k = kho;
        if (!khoaHex.matches("[0-9a-fA-F]{64}")) return "CHUA_CO_KHOA_CONG_KHAI";
        if (k == null || chu == null || chu.length() > 4_000_000) return "GOI_SAI_DANG";
        Matcher m = Pattern.compile("\\{\"v\":1,\"ngay\":\"(\\d{4}-\\d{2}-\\d{2})\",\"goc\":\"([0-9a-f]{16})\",\"them\":\\[([0-9a-f\",]*)\\],\"bot\":\\[([0-9a-f\",]*)\\],\"chuKy\":\"([A-Za-z0-9+/]{85}[AQgw]==)\"\\}\\n").matcher(chu);
        if (!m.matches()) return "GOI_SAI_DANG";
        String[] them = tachKhoa(m.group(3));
        String[] bot = tachKhoa(m.group(4));
        if (them == null || bot == null) return "GOI_SAI_DANG";
        byte[] duocKy = ("KDDELTA1\n" + m.group(1) + "\n" + m.group(2) + "\n+" + noi(them) + "\n-" + noi(bot)).getBytes(StandardCharsets.UTF_8);
        byte[] ky = BoLocTenMien.giaiMaBase64(m.group(5));
        if (ky == null || !kiemEd25519(tuHex(khoaHex), duocKy, ky)) return "CHU_KY_SAI";
        if (!m.group(2).equals(k.ma)) return "KHAC_BAN_GOC";
        Delta cu = delta;
        if (cu != null && m.group(1).compareTo(cu.ngay) < 0) return "GOI_CU_HON";
        Delta d = new Delta();
        d.ngay = m.group(1);
        d.goc = m.group(2);
        d.them = Collections.unmodifiableSet(new HashSet<>(Arrays.asList(them)));
        d.bot = Collections.unmodifiableSet(new HashSet<>(Arrays.asList(bot)));
        delta = d;
        return null;
    }

    private static String[] tachKhoa(String s) {
        if (s.isEmpty()) return new String[0];
        String[] ds = s.split(",", -1);
        if (ds.length > TOI_DA_MUC) return null;
        for (int i = 0; i < ds.length; i++) {
            String x = ds[i];
            if (x.length() != 18 || x.charAt(0) != '"' || x.charAt(17) != '"') return null;
            ds[i] = x.substring(1, 17);
            if (ds[i].indexOf('"') >= 0 || (i > 0 && ds[i - 1].compareTo(ds[i]) >= 0)) return null;
        }
        return ds;
    }

    private static String noi(String[] ds) {
        StringBuilder sb = new StringBuilder(ds.length * 17);
        for (int i = 0; i < ds.length; i++) {
            if (i > 0) sb.append(',');
            sb.append(ds[i]);
        }
        return sb.toString();
    }

    /** `hash` là SHA-256 của tên miền; chỉ dùng 8 byte đầu. Người gọi phải soát danh sách trang chính thức TRƯỚC. */
    static boolean trung(byte[] hash) {
        Kho k = kho;
        if (k == null || hash == null || hash.length < 8) return false;
        Delta d = delta;
        if (d != null) {
            String hex = hex(hash, 0, 8);
            if (d.bot.contains(hex)) return false;
            if (d.them.contains(hex)) return true;
        }
        return coKhoa(k, int32(hash, 0), int32(hash, 4));
    }

    private static boolean coKhoa(Kho k, int cao, int thap) {
        int a = (cao ^ k.seed) * 0x9e3779b1; a ^= a >>> 15;
        a = (a ^ thap) * 0x85ebca77; a ^= a >>> 13; a *= 0xc2b2ae3d; a ^= a >>> 16;
        int b = (thap ^ ((k.seed << 16) | (k.seed >>> 16))) * 0xc2b2ae3d; b ^= b >>> 15;
        b = (b ^ a) * 0x27d4eb2f; b ^= b >>> 13; b *= 0x165667b1; b ^= b >>> 16;
        int f = (a ^ ((b << 13) | (b >>> 19))) * 0x9e3779b1; f ^= f >>> 16;
        int p = (int) (((a & 0xffffffffL) * k.soODau) >>> 32);
        int mat = k.daiDoan - 1;
        int v = k.bang[p] ^ k.bang[(p + k.daiDoan) ^ (b & mat)] ^ k.bang[(p + 2 * k.daiDoan) ^ ((b >>> 16) & mat)];
        return v == (f & 0xffff);
    }

    static Kho moGoi(byte[] b) {
        if (b == null || b.length < DAU + 8 || b[0] != 'K' || b[1] != 'D' || b[2] != 'F' || b[3] != 'F' || b[4] != 1 || b[5] != 16) return null;
        int than = b.length - 8;
        byte[] h = bam("SHA-256", Arrays.copyOf(b, than));
        if (h == null) return null;
        for (int i = 0; i < 8; i++) if (h[i] != b[than + i]) return null;
        Kho k = new Kho();
        k.seed = int32(b, 8);
        k.daiDoan = int32(b, 12);
        k.soODau = int32(b, 16);
        int soO = int32(b, 20);
        k.soMuc = int32(b, 24);
        if (k.daiDoan <= 0 || (k.daiDoan & (k.daiDoan - 1)) != 0 || k.soODau <= 0 || soO <= 0 || soO > TRAN_O
                || soO != k.soODau + 2L * k.daiDoan || than != DAU + soO * 2) return null;
        k.bang = new char[soO];
        for (int i = 0; i < soO; i++) k.bang[i] = (char) (((b[DAU + i * 2] & 0xff) << 8) | (b[DAU + i * 2 + 1] & 0xff));
        k.ma = hex(b, than, 8);
        return k;
    }

    private static int int32(byte[] b, int i) {
        return ((b[i] & 0xff) << 24) | ((b[i + 1] & 0xff) << 16) | ((b[i + 2] & 0xff) << 8) | (b[i + 3] & 0xff);
    }

    private static String hex(byte[] b, int tu, int dai) {
        StringBuilder sb = new StringBuilder(dai * 2);
        for (int i = tu; i < tu + dai; i++) sb.append(Character.forDigit((b[i] >> 4) & 15, 16)).append(Character.forDigit(b[i] & 15, 16));
        return sb.toString();
    }

    private static byte[] tuHex(String s) {
        byte[] r = new byte[s.length() / 2];
        for (int i = 0; i < r.length; i++) r[i] = (byte) Integer.parseInt(s.substring(i * 2, i * 2 + 2), 16);
        return r;
    }

    private static byte[] bam(String kieu, byte[]... phan) {
        try {
            MessageDigest md = MessageDigest.getInstance(kieu);
            for (byte[] p : phan) md.update(p);
            return md.digest();
        } catch (Exception e) {
            return null;
        }
    }

    // ── Kiểm chữ ký Ed25519 (RFC 8032). Máy Android dưới 13 không có sẵn, nên viết tay.
    //    Chỉ KIỂM bằng khoá công khai: không có bí mật nào ở đây, nên không cần chạy đều thời gian.
    private static final BigInteger P = BigInteger.ONE.shiftLeft(255).subtract(BigInteger.valueOf(19));
    private static final BigInteger L = BigInteger.ONE.shiftLeft(252).add(new BigInteger("27742317777372353535851937790883648493"));
    private static final BigInteger D = BigInteger.valueOf(-121665).multiply(BigInteger.valueOf(121666).modInverse(P)).mod(P);
    private static final BigInteger CAN_AM_1 = BigInteger.valueOf(2).modPow(P.subtract(BigInteger.ONE).shiftRight(2), P);

    static boolean kiemEd25519(byte[] khoa, byte[] tin, byte[] ky) {
        if (khoa == null || khoa.length != 32 || ky == null || ky.length != 64) return false;
        byte[] rB = Arrays.copyOf(ky, 32);
        BigInteger s = docLe(Arrays.copyOfRange(ky, 32, 64));
        if (s.compareTo(L) >= 0) return false;
        BigInteger[] a = giaiDiem(khoa);
        BigInteger[] r = giaiDiem(rB);
        byte[] by = new byte[32];
        Arrays.fill(by, (byte) 0x66);
        by[0] = 0x58;
        BigInteger[] g = giaiDiem(by);
        byte[] h = bam("SHA-512", rB, khoa, tin);
        if (a == null || r == null || g == null || h == null) return false;
        BigInteger[] trai = nhan(g, s);
        BigInteger[] phai = cong(r, nhan(a, docLe(h).mod(L)));
        return trai[0].multiply(phai[2]).subtract(phai[0].multiply(trai[2])).mod(P).signum() == 0
                && trai[1].multiply(phai[2]).subtract(phai[1].multiply(trai[2])).mod(P).signum() == 0;
    }

    private static BigInteger docLe(byte[] b) {
        byte[] r = new byte[b.length];
        for (int i = 0; i < b.length; i++) r[i] = b[b.length - 1 - i];
        return new BigInteger(1, r);
    }

    private static BigInteger[] giaiDiem(byte[] b) {
        BigInteger v = docLe(b);
        boolean le = v.testBit(255);
        BigInteger y = v.clearBit(255);
        if (y.compareTo(P) >= 0) return null;
        BigInteger y2 = y.multiply(y).mod(P);
        BigInteger x2 = y2.subtract(BigInteger.ONE).multiply(D.multiply(y2).add(BigInteger.ONE).modInverse(P)).mod(P);
        BigInteger x = x2.modPow(P.add(BigInteger.valueOf(3)).shiftRight(3), P);
        if (x.multiply(x).subtract(x2).mod(P).signum() != 0) x = x.multiply(CAN_AM_1).mod(P);
        if (x.multiply(x).subtract(x2).mod(P).signum() != 0 || (x.signum() == 0 && le)) return null;
        if (x.testBit(0) != le) x = P.subtract(x);
        return new BigInteger[] {x, y, BigInteger.ONE, x.multiply(y).mod(P)};
    }

    private static BigInteger[] cong(BigInteger[] p, BigInteger[] q) {
        BigInteger a = p[1].subtract(p[0]).multiply(q[1].subtract(q[0])).mod(P);
        BigInteger b = p[1].add(p[0]).multiply(q[1].add(q[0])).mod(P);
        BigInteger c = p[3].multiply(q[3]).mod(P).multiply(D).shiftLeft(1).mod(P);
        BigInteger d = p[2].multiply(q[2]).shiftLeft(1).mod(P);
        BigInteger e = b.subtract(a);
        BigInteger f = d.subtract(c);
        BigInteger g = d.add(c);
        BigInteger h = b.add(a);
        return new BigInteger[] {e.multiply(f).mod(P), g.multiply(h).mod(P), f.multiply(g).mod(P), e.multiply(h).mod(P)};
    }

    private static BigInteger[] nhan(BigInteger[] p, BigInteger k) {
        BigInteger[] r = {BigInteger.ZERO, BigInteger.ONE, BigInteger.ONE, BigInteger.ZERO};
        for (int i = k.bitLength() - 1; i >= 0; i--) {
            r = cong(r, r);
            if (k.testBit(i)) r = cong(r, p);
        }
        return r;
    }
}
