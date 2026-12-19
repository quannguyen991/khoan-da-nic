package vn.khoanda.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.InstallSourceInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * NGHE SỰ KIỆN CÀI ỨNG DỤNG MỚI — §PROMPT 4.
 *
 * ══════════ ĐỌC HẾT KHỐI NÀY TRƯỚC KHI SỬA ══════════
 *
 * ⚠️ VÌ SAO ĐÂY LÀ TÍN HIỆU MẠNH NHẤT TRONG TẤT CẢ:
 * một người cao tuổi gần như không bao giờ tự cài app từ ngoài cửa hàng. Việc
 * đó đòi vào Cài đặt bật "cài từ nguồn không xác định" — chuỗi thao tác mà gần
 * như chỉ có người khác đọc từng bước qua điện thoại mới làm nổi. Khi nó xảy
 * ra, xác suất đang bị dẫn dắt là rất cao.
 *
 * ⚠️ LỚP NÀY KHÔNG QUYẾT ĐỊNH MỨC RỦI RO. Nó chỉ ĐỌC SỰ KIỆN rồi đưa sang tầng
 * web. Bộ luật là `backend/src/detect/ung-dung-la.js`, và chỉ có MỘT bản
 * (§4.2). Chép logic phân loại nguồn cài xuống đây là nhân bản bộ luật — đúng
 * thứ `test/bo-luat-khong-duoc-lech.test.js` sinh ra để chặn.
 *
 * ⚠️ KHÔNG GỠ APP, KHÔNG KHOÁ MÁY (§12). Lớp này không gọi `PackageInstaller`,
 * không xin `DELETE_PACKAGES`, và đó là ràng buộc kiến trúc chứ không phải hạng
 * mục chưa làm.
 *
 * ⚠️ KHÔNG LIỆT KÊ TOÀN BỘ APP TRÊN MÁY. Không dùng `getInstalledPackages()`,
 * không khai `QUERY_ALL_PACKAGES`. Chúng ta chỉ nghe broadcast về ĐÚNG gói vừa
 * được cài — đó là dữ liệu tối thiểu cần cho việc này, và nó tránh luôn một
 * nhóm quyền bị cửa hàng hạn chế (xem `docs/kien-truc-hai-phia.md` mục 4).
 *
 * ⚠️ §6.9 — KHÔNG GHI GÌ RA LOG. Một dòng `Log.d` ở đây là rò danh sách ứng
 * dụng của bác vào logcat.
 *
 * ⚠️ CHƯA BIÊN DỊCH ĐƯỢC TRÊN MÁY DỰNG. Máy làm việc này không có JDK và
 * Android SDK, nên tệp này CHƯA TỪNG QUA javac. Phải mở bằng Android Studio và
 * sửa lỗi biên dịch nếu có trước khi tin là nó chạy. Sau khi sửa Java, nhớ xoá
 * `android/app/build/intermediates/dex` — bước dex hay kẹt "UP-TO-DATE" và cho
 * ra APK mang mã cũ mà build vẫn báo thành công.
 */
public class NhanAppMoi extends BroadcastReceiver {

    /**
     * Sức chứa CỐ Ý NHỎ. Đây là bộ đệm để tầng web lấy ngay sau khi sự kiện xảy
     * ra, KHÔNG phải nhật ký cài đặt. Giữ nhiều là dựng một kho dữ liệu về thói
     * quen dùng máy của bác mà không ai xin phép.
     */
    private static final int SUC_CHUA = 10;

    /** Một sự kiện cài đặt đã bắt được. Chỉ sống trong bộ nhớ. */
    public static class AppMoi {
        public final String goi;
        public final String tenHienThi;
        public final String installer;
        public final boolean laCapNhat;
        public final long luc;
        public final List<String> coQuyenRuiRo;
        public final List<String> quyenYeuCau;
        public final boolean docDuocQuyen;

        AppMoi(String goi, String tenHienThi, String installer, boolean laCapNhat, long luc) {
            this(goi, tenHienThi, installer, laCapNhat, luc, Collections.emptyList(), Collections.emptyList(), false);
        }

        AppMoi(String goi, String tenHienThi, String installer, boolean laCapNhat, long luc, List<String> coQuyenRuiRo) {
            this(goi, tenHienThi, installer, laCapNhat, luc, coQuyenRuiRo, Collections.emptyList(), false);
        }

        AppMoi(String goi, String tenHienThi, String installer, boolean laCapNhat, long luc,
               List<String> coQuyenRuiRo, List<String> quyenYeuCau, boolean docDuocQuyen) {
            this.goi = goi;
            this.tenHienThi = tenHienThi;
            this.installer = installer;
            this.laCapNhat = laCapNhat;
            this.luc = luc;
            this.coQuyenRuiRo = locCoAnToan(coQuyenRuiRo);
            this.quyenYeuCau = locTenQuyenAnToan(quyenYeuCau);
            this.docDuocQuyen = docDuocQuyen;
        }
    }

    static List<String> locTenQuyenAnToan(List<String> perms) {
        if (perms == null || perms.isEmpty()) return Collections.emptyList();
        Set<String> sach = new LinkedHashSet<>();
        for (String p : perms) {
            if (p != null && p.matches("^[A-Za-z0-9_.]{3,96}$")) {
                sach.add(p);
            }
        }
        return Collections.unmodifiableList(new ArrayList<>(sach));
    }

    static List<String> locCoAnToan(List<String> flags) {
        if (flags == null || flags.isEmpty()) return Collections.emptyList();
        Set<String> sach = new LinkedHashSet<>();
        for (String f : flags) {
            if (f != null && f.matches("^[A-Z0-9_]{3,64}$")) {
                sach.add(f);
            }
        }
        return Collections.unmodifiableList(new ArrayList<>(sach));
    }

    /**
     * Gắn DUY NHẤT các mã enum an toàn vào deep-link thông báo (§6.9 — tuyệt đối không mang tên gói,
     * tên hiển thị hay dữ liệu người dùng).
     */
    static String taoDichCanhBao(List<String> coRuiRo) {
        List<String> sach = locCoAnToan(coRuiRo);
        if (sach.isEmpty()) return ThongBaoCanhBao.DICH_DUNG_60S;
        StringBuilder sb = new StringBuilder(ThongBaoCanhBao.DICH_DUNG_60S).append("?riskFlags=");
        for (int i = 0; i < sach.size(); i++) {
            if (i > 0) sb.append(',');
            sb.append(sach.get(i));
        }
        return sb.toString();
    }

    private static final Deque<AppMoi> DEM = new ArrayDeque<>();

    /** Tầng web gọi qua {@link KhoanDaPlugin}. Trả bản sao, xoá đệm. */
    public static synchronized List<AppMoi> layVaXoa() {
        List<AppMoi> ra = new ArrayList<>(DEM);
        DEM.clear();
        return ra;
    }

    public static synchronized int coBaoNhieu() {
        return DEM.size();
    }

    private static synchronized void them(AppMoi m) {
        DEM.addLast(m);
        while (DEM.size() > SUC_CHUA) DEM.removeFirst();
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (intent == null || ctx == null) return;
        final String action = intent.getAction();
        if (!Intent.ACTION_PACKAGE_ADDED.equals(action)) return;

        final Uri data = intent.getData();
        if (data == null) return;
        final String goi = data.getSchemeSpecificPart();
        if (goi == null || goi.isEmpty()) return;

        // Đừng báo về chính mình khi Khoan Đã được cập nhật.
        if (goi.equals(ctx.getPackageName())) return;

        /*
         * ⚠️ `EXTRA_REPLACING` PHÂN BIỆT CÀI MỚI VỚI CẬP NHẬT, VÀ NÓ QUAN TRỌNG.
         * Android bắn ACTION_PACKAGE_ADDED cho cả hai. Báo động mỗi lần một app
         * tự cập nhật là báo động mỗi ngày — rồi bác tắt hết thông báo, và cái
         * cảnh báo THẬT cũng chìm theo.
         *
         * Tầng web vẫn nhận cờ này và tự quyết (`ung-dung-la.js`), nhưng lọc
         * sớm ở đây tiết kiệm được một lượt đánh thức WebView.
         */
        final boolean laCapNhat = intent.getBooleanExtra(Intent.EXTRA_REPLACING, false);
        if (laCapNhat) return;

        /*
         * ⚠️ CHẶN XỬ LÝ HAI LẦN — Phần 4 (23/9/2026). Từ nay có HAI đường gọi vào
         * đây: receiver khai trong manifest (hiếm khi chạy trên Android 8+) và
         * receiver đăng ký động trong `TheoDoiCuocGoi`. Cùng một gói trong 10 giây
         * là cùng một lượt cài — chỉ ghi và báo một lần.
         */
        final long bayGio = System.currentTimeMillis();
        synchronized (NhanAppMoi.class) {
            if (goi.equals(goiCuoi) && bayGio - lucCuoi < 10_000L) return;
            goiCuoi = goi;
            lucCuoi = bayGio;
        }

        final String tenHienThi = docTenHienThi(ctx, goi);
        final String nguonCai = docNguonCai(ctx, goi);
        final GiamSatUngDung.ThongTinQuyenGoi ttQuyen = GiamSatUngDung.kiemTraQuyenGoiMoi(ctx, goi, nguonCai);

        them(new AppMoi(goi, tenHienThi, nguonCai, false, bayGio,
                ttQuyen.coRuiRo, ttQuyen.quyenYeuCau, ttQuyen.docDuocQuyen));

        /*
         * ⚠️ RECEIVER KHÔNG DỰNG MÀN CẢNH BÁO, VÀ KHÔNG QUYẾT ĐỊNH MỨC.
         *
         * Việc hiện gì là của tầng web — nơi biết vòng tròn gia đình, ngôn ngữ,
         * bậc chữ bác đã chọn, và nơi có bộ luật DUY NHẤT. Ở đây chỉ dựng một
         * thông báo TRUNG TÍNH để mở app; câu chữ và nhãn do tầng web quyết.
         *
         * Chỉ truyền các mã enum rủi ro quyền an toàn qua deep-link, không kèm dữ liệu người dùng.
         *
         * ✅ KHOẢN NỢ CHUỖI MÃ CỨNG ĐÃ TRẢ (23/9/2026): hai câu nằm ở `strings.xml`
         * theo ngôn ngữ máy (values / values-en), đúng §4.1.
         */
        ThongBaoCanhBao.hien(ctx,
                ctx.getString(R.string.tb_app_moi_tieu_de),
                ctx.getString(R.string.tb_app_moi_noi_dung),
                taoDichCanhBao(ttQuyen.coRuiRo));
    }

    private static String goiCuoi = null;
    private static long lucCuoi = 0L;

    /**
     * Tên người dùng nhìn thấy. Rơi về chính tên gói khi không đọc được —
     * §4.3: "không đọc được" phải nói khác "không có", và tầng web phân biệt
     * được bằng việc tenHienThi trùng goi.
     */
    private static String docTenHienThi(Context ctx, String goi) {
        try {
            PackageManager pm = ctx.getPackageManager();
            ApplicationInfo ai = pm.getApplicationInfo(goi, 0);
            CharSequence ten = pm.getApplicationLabel(ai);
            return ten == null ? goi : ten.toString();
        } catch (Exception e) {
            return goi;
        }
    }

    /**
     * NGUỒN CÀI — tên gói của trình đã cài app này.
     *
     * ⚠️ TRẢ VỀ null KHI KHÔNG BIẾT, VÀ ĐỪNG ĐỔI THÀNH CHUỖI RỖNG HAY "unknown".
     * `null` ở đây có nghĩa RẤT CỤ THỂ với `ung-dung-la.js`: không có trình cài
     * nào đứng tên, tức là app được cài bằng tệp .apk tải tay. Đó là tín hiệu
     * MẠNH NHẤT, không phải một giá trị thiếu.
     *
     * ⚠️ `getInstallerPackageName` bị đánh dấu lỗi thời từ API 30 nhưng vẫn là
     * đường duy nhất cho máy cũ — mà máy cũ đúng là máy nhóm người dùng này
     * dùng. Giữ cả hai nhánh.
     */
    private static String docNguonCai(Context ctx, String goi) {
        try {
            PackageManager pm = ctx.getPackageManager();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                InstallSourceInfo isi = pm.getInstallSourceInfo(goi);
                return isi == null ? null : isi.getInstallingPackageName();
            }
            @SuppressWarnings("deprecation")
            String cu = pm.getInstallerPackageName(goi);
            return cu;
        } catch (Exception e) {
            return null;
        }
    }
}
