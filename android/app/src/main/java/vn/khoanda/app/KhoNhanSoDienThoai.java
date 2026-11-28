package vn.khoanda.app;

import android.content.Context;
import android.content.SharedPreferences;

import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * KHO GẮN NHÃN SỐ ĐIỆN THOẠI & NHẬN DIỆN ĐẦU SỐ RỦI RO CỤC BỘ (100% OFFLINE).
 *
 * ══════════ RÀNG BUỘC RIÊNG TƯ & §6.9 ══════════
 * - Chỉ lưu nhãn người dùng tự gán trên thiết bị (`SharedPreferences MODE_PRIVATE`).
 * - KHÔNG gửi danh bạ hay lịch sử cuộc gọi ra khỏi thiết bị.
 * - KHÔNG ghi log số điện thoại thô ra logcat.
 */
public final class KhoNhanSoDienThoai {

    private static final String PREF = "khoan_da_nhan_sdt";

    public static final String NHAN_QUOC_TE_RUI_RO = "QUOC_TE_RUI_RO";
    public static final String NHAN_QUOC_TE_LA = "QUOC_TE_LA";
    public static final String NHAN_TONG_DAI_AO = "DAU_SO_TONG_DAI_AO";
    public static final String NHAN_1900 = "DAU_SO_1900";
    public static final String NHAN_NGUOI_QUEN = "NGUOI_QUEN";
    public static final String NHAN_KHONG_RO = "CHUA_CO_NHAN";

    private static final List<String> DAU_SO_QUOC_TE_RUI_RO = Arrays.asList(
            "+224", "+232", "+252", "+375", "+371", "+381", "+563", "+255",
            "+881", "+882", "+883", "+231", "+247", "+257", "+216", "+229",
            "+234", "+674", "+676"
    );

    private static final List<String> DAU_SO_TONG_DAI_AO_VN = Arrays.asList(
            "024999", "028999", "024888", "028888", "024777", "028777",
            "024666", "028666", "059", "099"
    );

    public static final class KetQuaTraCuu {
        public final String maNhan;
        public final String nguon; // "tu_gan" | "dau_so_tu_dong" | "chua_co"
        public final boolean canCanhBao;

        public KetQuaTraCuu(String maNhan, String nguon, boolean canCanhBao) {
            this.maNhan = maNhan;
            this.nguon = nguon;
            this.canCanhBao = canCanhBao;
        }
    }

    private KhoNhanSoDienThoai() { }

    /** Chuẩn hóa số điện thoại giữ lại dấu `+` ở đầu (nếu có) và chữ số. */
    public static String chuanHoa(String raw) {
        if (raw == null) return "";
        String s = raw.trim();
        boolean coCong = s.startsWith("+");
        String chiSo = s.replaceAll("[^0-9]", "");
        if (chiSo.isEmpty()) return "";
        if (coCong) {
            if (chiSo.startsWith("84") && chiSo.length() >= 10) {
                return "0" + chiSo.substring(2);
            }
            return "+" + chiSo;
        }
        if (chiSo.startsWith("00")) {
            String sau = chiSo.substring(2);
            if (sau.startsWith("84") && sau.length() >= 10) {
                return "0" + sau.substring(2);
            }
            return "+" + sau;
        }
        if (chiSo.startsWith("84") && chiSo.length() >= 10) {
            return "0" + chiSo.substring(2);
        }
        return chiSo;
    }

    public static void ganNhan(Context ctx, String soRaw, String maNhan) {
        String so = chuanHoa(soRaw);
        if (ctx == null || so.isEmpty()) return;
        SharedPreferences sp = ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE);
        if (maNhan == null || maNhan.trim().isEmpty()) {
            sp.edit().remove(so).apply();
        } else {
            sp.edit().putString(so, maNhan.trim()).apply();
        }
    }

    public static Map<String, String> tatCaNhanTuGan(Context ctx) {
        Map<String, String> ra = new HashMap<>();
        if (ctx == null) return ra;
        SharedPreferences sp = ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE);
        for (Map.Entry<String, ?> e : sp.getAll().entrySet()) {
            if (e.getValue() instanceof String) {
                ra.put(e.getKey(), (String) e.getValue());
            }
        }
        return ra;
    }

    public static KetQuaTraCuu traCuu(Context ctx, String soRaw) {
        String so = chuanHoa(soRaw);
        if (so.isEmpty()) {
            return new KetQuaTraCuu(NHAN_KHONG_RO, "chua_co", false);
        }
        if (ctx != null) {
            SharedPreferences sp = ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE);
            String daGan = sp.getString(so, null);
            if (daGan != null && !daGan.isEmpty()) {
                boolean canhBao = !NHAN_NGUOI_QUEN.equals(daGan);
                return new KetQuaTraCuu(daGan, "tu_gan", canhBao);
            }
        }
        if (so.startsWith("+")) {
            for (String p : DAU_SO_QUOC_TE_RUI_RO) {
                if (so.startsWith(p)) {
                    return new KetQuaTraCuu(NHAN_QUOC_TE_RUI_RO, "dau_so_tu_dong", true);
                }
            }
            return new KetQuaTraCuu(NHAN_QUOC_TE_LA, "dau_so_tu_dong", true);
        }
        if (so.startsWith("1900")) {
            return new KetQuaTraCuu(NHAN_1900, "dau_so_tu_dong", true);
        }
        for (String p : DAU_SO_TONG_DAI_AO_VN) {
            if (so.startsWith(p)) {
                return new KetQuaTraCuu(NHAN_TONG_DAI_AO, "dau_so_tu_dong", true);
            }
        }
        return new KetQuaTraCuu(NHAN_KHONG_RO, "chua_co", false);
    }
}
