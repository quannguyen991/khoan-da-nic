package vn.khoanda.app;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Bundle;

import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * CONG KIEM LINK TUY CHON (#6) — xem xet URL truoc khi mo trinh duyet.
 *
 * - Neu ten mien thuoc allowlist chinh thuc (va khong phai .apk): chuyen thang sang trinh duyet khac.
 * - Neu ten mien thuoc BoLocTenMien.nenChan(host), hoac la link rut gon / IP thuan / punycode / .apk:
 *   mo MainActivity qua `khoanda://loi-tat/kiem-link?u=<encoded>` de bo phan tich kiem tra.
 * - Tuyet doi khong tu chuyen tiep vong lap vao chinh `vn.khoanda.app`.
 */
public class KiemLinkActivity extends Activity {

    private static final Set<String> TEN_MIEN_RUT_GON = new HashSet<>(Arrays.asList(
            "bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "cutt.ly",
            "rebrand.ly", "ow.ly", "shorturl.at", "s.net.vn", "bom.so", "by.com.vn"
    ));

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        try {
            Intent intent = getIntent();
            Uri data = intent != null ? intent.getData() : null;
            if (data == null || data.getScheme() == null) {
                finish();
                return;
            }
            String url = data.toString();
            String host = data.getHost() != null ? data.getHost().toLowerCase(Locale.ROOT) : "";
            String path = data.getPath() != null ? data.getPath().toLowerCase(Locale.ROOT) : "";

            BoLocTenMien.taiTuKho(this);

            boolean laApk = path.endsWith(".apk") || url.toLowerCase(Locale.ROOT).contains(".apk?");
            boolean laAllow = !host.isEmpty() && BoLocTenMien.laAllowlist(host) && !laApk;
            if (laAllow) {
                chuyenSangTrinhDuyetKhac(data);
                finish();
                return;
            }

            boolean laIpThuan = host.matches("^\\d{1,3}(?:\\.\\d{1,3}){3}$");
            boolean laPunycode = host.contains("xn--");
            boolean laRutGon = TEN_MIEN_RUT_GON.contains(host);
            boolean biChanTang0 = !host.isEmpty() && BoLocTenMien.nenChan(host);

            boolean canXemLai = !host.isEmpty() && BoLocTenMien.canXemLai(host);

            if (biChanTang0 || canXemLai || laApk || laIpThuan || laPunycode || laRutGon) {
                Intent moApp = new Intent(
                        Intent.ACTION_VIEW,
                        Uri.parse("khoanda://loi-tat/kiem-link?u=" + Uri.encode(url)),
                        this,
                        MainActivity.class);
                moApp.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                startActivity(moApp);
            } else {
                chuyenSangTrinhDuyetKhac(data);
            }
        } catch (Throwable ignored) {
            // Khong lam treo thao tac mo link cua nguoi dung.
        }
        finish();
    }

    private void chuyenSangTrinhDuyetKhac(Uri uri) {
        try {
            Intent base = new Intent(Intent.ACTION_VIEW, uri);
            base.addCategory(Intent.CATEGORY_BROWSABLE);
            PackageManager pm = getPackageManager();
            String minh = getPackageName();

            ResolveInfo macDinh = pm.resolveActivity(base, PackageManager.MATCH_DEFAULT_ONLY);
            if (macDinh != null && macDinh.activityInfo != null
                    && !minh.equals(macDinh.activityInfo.packageName)
                    && !"android".equals(macDinh.activityInfo.packageName)
                    && !macDinh.activityInfo.packageName.contains("resolver")) {
                Intent dich = new Intent(Intent.ACTION_VIEW, uri);
                dich.addCategory(Intent.CATEGORY_BROWSABLE);
                dich.setPackage(macDinh.activityInfo.packageName);
                dich.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(dich);
                return;
            }

            List<ResolveInfo> ds = pm.queryIntentActivities(base, PackageManager.MATCH_DEFAULT_ONLY);
            for (ResolveInfo ri : ds) {
                if (ri.activityInfo != null && !minh.equals(ri.activityInfo.packageName)) {
                    Intent dich = new Intent(Intent.ACTION_VIEW, uri);
                    dich.addCategory(Intent.CATEGORY_BROWSABLE);
                    dich.setPackage(ri.activityInfo.packageName);
                    dich.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(dich);
                    return;
                }
            }
            android.widget.Toast.makeText(
                    this,
                    R.string.kiem_link_khong_co_trinh_duyet,
                    android.widget.Toast.LENGTH_LONG).show();
        } catch (Throwable ignored) {
            android.widget.Toast.makeText(
                    this,
                    R.string.kiem_link_khong_co_trinh_duyet,
                    android.widget.Toast.LENGTH_LONG).show();
        }
    }
}
