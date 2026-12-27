package vn.khoanda.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;

/**
 * Ô TIỆN ÍCH 4x2 TRÊN MÀN HÌNH CHÍNH — ba nút lớn: quét mã QR, kể chuyện, kiểm tin hoặc ảnh.
 *
 * Mỗi nút chỉ mở app tới đúng màn. Ô này không đọc gì, không gọi mạng, không tự làm mới
 * (`updatePeriodMillis = 0`), không hiện mức rủi ro: một dòng cũ nằm lại trên màn hình
 * chính dễ bị đọc thành kết luận của hôm nay (§4.3).
 */
public class TienIch4x2 extends AppWidgetProvider {

    /** Đích của từng nút. Test đối chiếu với các nhánh lối tắt trong `src/App.tsx`. */
    static final String DICH_QUET = "khoanda://loi-tat/quet-qr";
    static final String DICH_KE = "khoanda://loi-tat/ke-chuyen";
    static final String DICH_KIEM = "khoanda://loi-tat/quet-anh";

    @Override
    public void onUpdate(Context ctx, AppWidgetManager quanLy, int[] cacO) {
        for (int o : cacO) quanLy.updateAppWidget(o, dung(ctx));
    }

    static RemoteViews dung(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.tien_ich_4x2);
        v.setOnClickPendingIntent(R.id.ti_quet, mo(ctx, 8411, DICH_QUET));
        v.setOnClickPendingIntent(R.id.ti_ke, mo(ctx, 8412, DICH_KE));
        v.setOnClickPendingIntent(R.id.ti_kiem, mo(ctx, 8413, DICH_KIEM));
        return v;
    }

    private static PendingIntent mo(Context ctx, int ma, String dich) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(dich), ctx, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int co = PendingIntent.FLAG_UPDATE_CURRENT;
        if (android.os.Build.VERSION.SDK_INT >= 23) co |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(ctx, ma, i, co);
    }
}
