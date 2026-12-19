package vn.khoanda.app;

import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.nfc.NfcAdapter;
import android.os.Build;
import android.os.Process;
import android.provider.Settings;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * TRỢ LÝ NGÂN HÀNG TRONG CUỘC GỌI (F3) & KIỂM TRA NFC (F1) — dùng `UsageStatsManager`, KHÔNG dùng `AccessibilityService`.
 *
 * ══════════ RÀNG BUỘC RIÊNG TƯ & CHÍNH SÁCH ══════════
 * - KHÔNG dùng `AccessibilityService` để đọc màn hình app khác.
 * - KHÔNG gửi tên gói hay danh sách app ra khỏi thiết bị (§6.9).
 * - Chỉ kiểm tra xem người dùng có vừa mở app ngân hàng / Cài đặt / Trình cài gói:
 *   1) trong lúc đang có cuộc gọi (hoặc vừa gác máy ≤ 2 phút), hoặc
 *   2) ngay sau khi nhận thông báo chat/SMS có tín hiệu chuyển tiền / STK / link ngoài (≤ 90 giây).
 * - Nếu người dùng chưa cấp quyền Usage Access (`PACKAGE_USAGE_STATS`), mọi hàm trả về `false`/`khong_ro`, không tự bật.
 */
public final class GiamSatUngDung {

    static final long CUA_SO_CHAT_SANG_NGAN_HANG_MS = 90_000L;

    private static final List<String> GOI_CAI_DAT = Arrays.asList(
            "com.android.settings",
            "com.samsung.android.settings",
            "com.miui.securitycenter",
            "com.coloros.safecenter"
    );

    private static final List<String> GOI_TRINH_CAI = Arrays.asList(
            "com.android.packageinstaller",
            "com.google.android.packageinstaller",
            "com.miui.packageinstaller",
            "com.samsung.android.packageinstaller",
            "com.oplus.packageinstaller"
    );

    /**
     * Cac ung dung dieu khien man hinh tu xa pho bien — thuong bi ke xau du cai de nhin
     * thao tac ngan hang hoac chiem quyen dieu khien may trong luc goi.
     */
    private static final List<String> GOI_DIEU_KHIEN_TU_XA = Arrays.asList(
            "com.anydesk.anydeskandroid",
            "com.teamviewer.quicksupport.market",
            "com.teamviewer.host.market",
            "com.teamviewer.teamviewer.market",
            "com.carriez.flutter_hbb",
            "com.sand.airdroid",
            "com.sand.airmirror",
            "com.rsupport.mvagent",
            "com.awesun.control.service"
    );

    private static final List<String> KHO_CHINH_THUC = Arrays.asList(
            "com.android.vending",
            "com.huawei.appmarket",
            "com.sec.android.app.samsungapps",
            "com.samsung.android.app.galaxystore",
            "com.amazon.venezia",
            "com.xiaomi.mipicks",
            "com.xiaomi.market",
            "com.heytap.market",
            "com.oppo.market",
            "com.bbk.appstore",
            "com.vivo.appstore"
    );

    public static final String FLAG_CAI_NGOAI_KHO = "CAI_NGOAI_KHO_CHINH_THUC";
    public static final String FLAG_KHONG_DOC_DUOC_QUYEN = "KHONG_DOC_DUOC_QUYEN";
    public static final String FLAG_QUYEN_TRO_NANG = "QUYEN_TRO_NANG";
    public static final String FLAG_QUYEN_NFC = "QUYEN_NFC";
    public static final String FLAG_QUYEN_NFC_HCE = "QUYEN_NFC_HCE";
    public static final String FLAG_QUYEN_DOC_SMS = "QUYEN_DOC_SMS";
    public static final String FLAG_QUYEN_VE_DE_MAN_HINH = "QUYEN_VE_DE_MAN_HINH";
    public static final String FLAG_QUYEN_CAI_GOI_NGOAI = "QUYEN_CAI_GOI_NGOAI";
    public static final String FLAG_QUYEN_GHI_AM_MICRO = "QUYEN_GHI_AM_MICRO";

    private static final String PERM_TRO_NANG = "android.permission.BIND_ACCESSIBILITY_SERVICE";
    private static final String PERM_NFC = "android.permission.NFC";
    private static final String PERM_NFC_HCE = "android.permission.BIND_NFC_SERVICE";
    private static final String PERM_DOC_SMS = "android.permission.READ_SMS";
    private static final String PERM_VE_DE = "android.permission.SYSTEM_ALERT_WINDOW";
    private static final String PERM_CAI_GOI = "android.permission.REQUEST_INSTALL_PACKAGES";
    private static final String PERM_GHI_AM = "android.permission.RECORD_AUDIO";

    /** Dữ kiện quyền thô đọc từ PackageManager cho một gói mới cài (KHÔNG đánh giá combo ở Java — §4.2). */
    public static final class ThongTinQuyenGoi {
        public final boolean docDuocQuyen;
        public final List<String> quyenYeuCau;
        public final List<String> coRuiRo;

        public ThongTinQuyenGoi(boolean docDuocQuyen, List<String> quyenYeuCau, List<String> coRuiRo) {
            this.docDuocQuyen = docDuocQuyen;
            this.quyenYeuCau = quyenYeuCau == null ? Collections.emptyList() : quyenYeuCau;
            this.coRuiRo = coRuiRo == null ? Collections.emptyList() : coRuiRo;
        }
    }

    private GiamSatUngDung() { }

    /** Xác định nguồn cài có nằm ngoài kho ứng dụng chính thức hay không (trình cài hệ thống vẫn tính là ngoài kho). */
    public static boolean laNguonNgoaiKho(String installer) {
        if (installer == null) return true;
        String clean = installer.trim();
        if (clean.isEmpty()) return true;
        if (GOI_TRINH_CAI.contains(clean)) return true;
        return !KHO_CHINH_THUC.contains(clean);
    }

    private static String chuanHoaQuyenNhayCam(String raw) {
        if (raw == null) return null;
        String clean = raw.trim();
        if (clean.isEmpty()) return null;
        if (PERM_TRO_NANG.equals(clean) || "BIND_ACCESSIBILITY_SERVICE".equals(clean)) return PERM_TRO_NANG;
        if (PERM_NFC.equals(clean) || "NFC".equals(clean)) return PERM_NFC;
        if (PERM_NFC_HCE.equals(clean) || "BIND_NFC_SERVICE".equals(clean)) return PERM_NFC_HCE;
        if (PERM_DOC_SMS.equals(clean) || "READ_SMS".equals(clean)) return PERM_DOC_SMS;
        if (PERM_VE_DE.equals(clean) || "SYSTEM_ALERT_WINDOW".equals(clean)) return PERM_VE_DE;
        if (PERM_CAI_GOI.equals(clean) || "REQUEST_INSTALL_PACKAGES".equals(clean)) return PERM_CAI_GOI;
        if (PERM_GHI_AM.equals(clean) || "RECORD_AUDIO".equals(clean)) return PERM_GHI_AM;
        return null;
    }

    /** Trích xuất danh sách quyền nhạy cảm từ cả `requestedPermissions` lẫn `services[].permission`. */
    static List<String> trichQuyenNhayCam(String[] requestedPermissions, ServiceInfo[] services) {
        Set<String> ketQua = new java.util.LinkedHashSet<>();
        if (requestedPermissions != null) {
            for (String p : requestedPermissions) {
                String matched = chuanHoaQuyenNhayCam(p);
                if (matched != null) ketQua.add(matched);
            }
        }
        if (services != null) {
            for (ServiceInfo svc : services) {
                if (svc != null && svc.permission != null) {
                    String matched = chuanHoaQuyenNhayCam(svc.permission);
                    if (matched != null) ketQua.add(matched);
                }
            }
        }
        return Collections.unmodifiableList(new ArrayList<>(ketQua));
    }

    /**
     * Chỉ ánh xạ các dữ kiện thô thành mã enum an toàn (KHÔNG quyết định mức rủi ro hay tổ hợp — §4.2,
     * KHÔNG trả tên gói hoặc dữ liệu người dùng — §6.9).
     */
    static List<String> phanLoaiCoQuyen(List<String> quyenNhayCam, boolean docDuocQuyen, boolean ngoaiKho) {
        List<String> flags = new ArrayList<>();
        if (ngoaiKho) {
            flags.add(FLAG_CAI_NGOAI_KHO);
        }
        if (!docDuocQuyen) {
            flags.add(FLAG_KHONG_DOC_DUOC_QUYEN);
        }
        if (quyenNhayCam != null) {
            for (String p : quyenNhayCam) {
                if (PERM_TRO_NANG.equals(p)) flags.add(FLAG_QUYEN_TRO_NANG);
                else if (PERM_VE_DE.equals(p)) flags.add(FLAG_QUYEN_VE_DE_MAN_HINH);
                else if (PERM_DOC_SMS.equals(p)) flags.add(FLAG_QUYEN_DOC_SMS);
                else if (PERM_NFC.equals(p)) flags.add(FLAG_QUYEN_NFC);
                else if (PERM_NFC_HCE.equals(p)) flags.add(FLAG_QUYEN_NFC_HCE);
                else if (PERM_CAI_GOI.equals(p)) flags.add(FLAG_QUYEN_CAI_GOI_NGOAI);
                else if (PERM_GHI_AM.equals(p)) flags.add(FLAG_QUYEN_GHI_AM_MICRO);
            }
        }
        return Collections.unmodifiableList(flags);
    }

    /**
     * Đọc `PackageManager.requestedPermissions` và `services[].permission` chỉ cho MỘT gói mới cài
     * (tuyệt đối không gọi `getInstalledPackages()` hay dùng `QUERY_ALL_PACKAGES`).
     */
    public static ThongTinQuyenGoi kiemTraQuyenGoiMoi(Context ctx, String pkg, String installer) {
        boolean ngoaiKho = laNguonNgoaiKho(installer);
        if (ctx == null || pkg == null || pkg.trim().isEmpty()) {
            return new ThongTinQuyenGoi(false, Collections.emptyList(),
                    phanLoaiCoQuyen(Collections.emptyList(), false, ngoaiKho));
        }
        try {
            PackageManager pm = ctx.getPackageManager();
            if (pm == null) {
                return new ThongTinQuyenGoi(false, Collections.emptyList(),
                        phanLoaiCoQuyen(Collections.emptyList(), false, ngoaiKho));
            }
            PackageInfo pi;
            long pmFlags = (long) PackageManager.GET_PERMISSIONS | PackageManager.GET_SERVICES;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pi = pm.getPackageInfo(pkg, PackageManager.PackageInfoFlags.of(pmFlags));
            } else {
                @SuppressWarnings("deprecation")
                PackageInfo cu = pm.getPackageInfo(pkg, PackageManager.GET_PERMISSIONS | PackageManager.GET_SERVICES);
                pi = cu;
            }
            if (pi == null) {
                return new ThongTinQuyenGoi(false, Collections.emptyList(),
                        phanLoaiCoQuyen(Collections.emptyList(), false, ngoaiKho));
            }
            List<String> quyen = trichQuyenNhayCam(pi.requestedPermissions, pi.services);
            List<String> flags = phanLoaiCoQuyen(quyen, true, ngoaiKho);
            return new ThongTinQuyenGoi(true, quyen, flags);
        } catch (Throwable t) {
            return new ThongTinQuyenGoi(false, Collections.emptyList(),
                    phanLoaiCoQuyen(Collections.emptyList(), false, ngoaiKho));
        }
    }

    /** Kiểm tra quyền Usage Access (`PACKAGE_USAGE_STATS`). Người dùng phải tự bật trong Cài đặt. */
    public static boolean daBatQuyen(Context ctx) {
        try {
            AppOpsManager aom = (AppOpsManager) ctx.getSystemService(Context.APP_OPS_SERVICE);
            if (aom == null) return false;
            int mode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                    ? aom.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), ctx.getPackageName())
                    : aom.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), ctx.getPackageName());
            return mode == AppOpsManager.MODE_ALLOWED;
        } catch (Throwable t) {
            return false;
        }
    }

    /** Mở màn Cài đặt Usage Access của hệ thống. */
    public static Intent manCaiDat() {
        return new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    }

    /** F1 — Kiểm tra trạng thái NFC của thiết bị (không cần quyền nhạy cảm). */
    public static boolean[] kiemTraNfc(Context ctx) {
        try {
            NfcAdapter nfc = NfcAdapter.getDefaultAdapter(ctx);
            if (nfc == null) return new boolean[] { false, false };
            return new boolean[] { true, nfc.isEnabled() };
        } catch (Throwable t) {
            return new boolean[] { false, false };
        }
    }

    /** Phân loại gói thuần cục bộ. */
    static String phanLoaiGoi(String pkg) {
        if (pkg == null || pkg.isEmpty()) return "khac";
        if (DocThongBao.GOI_NGAN_HANG.contains(pkg)) return "ngan_hang";
        if (GOI_DIEU_KHIEN_TU_XA.contains(pkg)) return "dieu_khien_tu_xa";
        if (GOI_CAI_DAT.contains(pkg)) return "cai_dat";
        if (GOI_TRINH_CAI.contains(pkg)) return "trinh_cai_goi";
        return "khac";
    }

    /** Đọc tên gói ứng dụng đang ở tiền cảnh trong 10 giây gần nhất (cần `PACKAGE_USAGE_STATS`). */
    public static String docGoiDangMo(Context ctx) {
        if (!daBatQuyen(ctx)) return null;
        try {
            UsageStatsManager usm = (UsageStatsManager) ctx.getSystemService(Context.USAGE_STATS_SERVICE);
            if (usm == null) return null;
            long now = System.currentTimeMillis();
            UsageEvents events = usm.queryEvents(now - 60_000L, now);
            if (events == null) return null;

            String lastPkg = null;
            long lastTs = 0L;
            UsageEvents.Event ev = new UsageEvents.Event();
            while (events.hasNextEvent()) {
                events.getNextEvent(ev);
                int type = ev.getEventType();
                boolean laMo = (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && type == UsageEvents.Event.ACTIVITY_RESUMED)
                        || type == UsageEvents.Event.MOVE_TO_FOREGROUND;
                if (laMo && ev.getTimeStamp() >= lastTs) {
                    lastTs = ev.getTimeStamp();
                    lastPkg = ev.getPackageName();
                }
            }
            return lastPkg;
        } catch (Throwable t) {
            return null;
        }
    }

    /**
     * Nhịp kiểm tra cục bộ (được gọi từ `TheoDoiCuocGoi` khi service đang chạy).
     * Chỉ bật màn nhắc nhở điều kiện khi có tổ hợp rủi ro — không lưu, không gửi dữ liệu ra ngoài.
     */
    public static void kiemTraNhip(Context ctx) {
        if (!daBatQuyen(ctx)) return;
        String pkg = docGoiDangMo(ctx);
        if (pkg == null || ctx.getPackageName().equals(pkg)) return;

        String loai = phanLoaiGoi(pkg);
        long now = System.currentTimeMillis();
        boolean dangGoi = CuocGoi.dangHoacVuaGoi(ctx, now);

        if ("ngan_hang".equals(loai) && dangGoi) {
            // F1 + F3: kiem tra trang thai NFC cuc bo (tranh bi du quet CCCD qua NFC trong luc goi)
            boolean[] nfc = kiemTraNfc(ctx);
            if (nfc != null && nfc.length > 1 && nfc[1]) {
                CuocGoi.batManCanhBao(ctx, "mo-ngan-hang-nfc-trong-cuoc-goi",
                        R.string.tb_ngan_hang_nfc_cuoc_goi_tieu_de, R.string.tb_ngan_hang_nfc_cuoc_goi_noi_dung);
            } else {
                CuocGoi.batManCanhBao(ctx, "mo-ngan-hang-trong-cuoc-goi",
                        R.string.tb_ngan_hang_cuoc_goi_tieu_de, R.string.tb_ngan_hang_cuoc_goi_noi_dung);
            }
            return;
        }

        if ("dieu_khien_tu_xa".equals(loai) && dangGoi) {
            CuocGoi.batManCanhBao(ctx, "mo-dieu-khien-tu-xa-trong-cuoc-goi",
                    R.string.tb_dieu_khien_tu_xa_cuoc_goi_tieu_de, R.string.tb_dieu_khien_tu_xa_cuoc_goi_noi_dung);
            return;
        }

        if (("cai_dat".equals(loai) || "trinh_cai_goi".equals(loai)) && dangGoi) {
            CuocGoi.batManCanhBao(ctx, "mo-cai-dat-trong-cuoc-goi",
                    R.string.tb_cai_dat_cuoc_goi_tieu_de, R.string.tb_cai_dat_cuoc_goi_noi_dung);
            return;
        }

        if ("ngan_hang".equals(loai)
                && DocThongBao.tinNhanTienStkGanDayLuc > 0L
                && (now - DocThongBao.tinNhanTienStkGanDayLuc) < CUA_SO_CHAT_SANG_NGAN_HANG_MS) {
            CuocGoi.batManCanhBao(ctx, "chuyen-tu-chat-sang-ngan-hang",
                    R.string.tb_chat_sang_ngan_hang_tieu_de, R.string.tb_chat_sang_ngan_hang_noi_dung);
        }
    }
}
