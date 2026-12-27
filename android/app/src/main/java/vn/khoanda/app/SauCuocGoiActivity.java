package vn.khoanda.app;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/**
 * "VỪA NGHE CUỘC GỌI LẠ?" — hệ thống mở màn này sau cuộc gọi với số ngoài danh bạ
 * (`TelecomManager.ACTION_POST_CALL`, chỉ khi app giữ vai trò lọc cuộc gọi).
 *
 * ⚠️ KHÔNG TỰ GỌI, KHÔNG TỰ GỬI TIN. `ACTION_DIAL` và `ACTION_SENDTO` chỉ mở app gọi / nhắn tin
 * với nội dung điền sẵn; bác tự bấm nút cuối cùng.
 * ⚠️ MÀN NÀY MỞ ĐƯỢC TỪ APP KHÁC (bắt buộc với ACTION_POST_CALL), nên số nhận vào chỉ giữ chữ số.
 * ⚠️ Không lưu số, không gửi số lên máy chủ (§6.9). Không kết luận gì về người gọi (§4.2, §11).
 */
public class SauCuocGoiActivity extends Activity {

    /** Chỉ giữ dấu + ở đầu và tối đa 15 chữ số (E.164). Rỗng khi người gọi giấu số. */
    static String locSo(String tho) {
        if (tho == null) return "";
        String so = tho.replaceAll("[^0-9]", "");
        if (so.length() < 3 || so.length() > 15) return "";
        return tho.trim().startsWith("+") ? "+" + so : so;
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        ThongBaoCanhBao.anNhacSoLa(this);
        // Hằng TelecomManager.EXTRA_HANDLE có từ API 30; dùng chuỗi để dựng được với minSdk 22.
        Object h = getIntent() == null || getIntent().getExtras() == null
                ? null : getIntent().getExtras().get("android.telecom.extra.HANDLE");
        final String so = h instanceof Uri ? locSo(((Uri) h).getSchemeSpecificPart()) : "";

        LinearLayout cot = new LinearLayout(this);
        cot.setOrientation(LinearLayout.VERTICAL);
        cot.setPadding(dp(20), dp(28), dp(20), dp(28));
        cot.setBackgroundColor(Color.WHITE);

        cot.addView(chu(R.string.sau_goi_tieu_de, 26, true));
        if (!so.isEmpty()) {
            TextView s = chu(0, 22, true);
            s.setText(so);
            cot.addView(s);
        }
        cot.addView(chu(R.string.sau_goi_hoi, 20, false));

        cot.addView(nut(R.string.sau_goi_ke, true, v -> moApp("khoanda://loi-tat/ke-chuyen")));
        cot.addView(nut(R.string.sau_goi_lo, false, v -> moApp("khoanda://loi-tat/cap-cuu")));
        if (!so.isEmpty()) {
            cot.addView(nut(R.string.sau_goi_5656, false, v -> mo(new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:5656"))
                    .putExtra("sms_body", getString(R.string.sau_goi_tin_mau, so)))));
        }
        cot.addView(nut(R.string.sau_goi_156, false, v -> mo(new Intent(Intent.ACTION_DIAL, Uri.parse("tel:156")))));
        cot.addView(chu(R.string.sau_goi_luu_y, 16, false));
        cot.addView(chu(R.string.sau_goi_bts, 18, false));
        cot.addView(nut(R.string.sau_goi_on, false, v -> finish()));

        ScrollView cuon = new ScrollView(this);
        cuon.setBackgroundColor(Color.WHITE);
        cuon.addView(cot);
        setContentView(cuon);
    }

    private void moApp(String dich) {
        mo(new Intent(Intent.ACTION_VIEW, Uri.parse(dich), this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    private void mo(Intent y) {
        try { startActivity(y); finish(); } catch (Exception e) { /* Máy không có app gọi hoặc nhắn tin: giữ nguyên màn. */ }
    }

    private TextView chu(int ma, int co, boolean dam) {
        TextView t = new TextView(this);
        if (ma != 0) t.setText(ma);
        t.setTextSize(co);
        t.setTextColor(0xff1e1b4b);
        t.setLineSpacing(0, 1.25f);
        if (dam) t.setTypeface(t.getTypeface(), android.graphics.Typeface.BOLD);
        t.setPadding(0, 0, 0, dp(14));
        return t;
    }

    private Button nut(int ma, boolean chinh, View.OnClickListener viec) {
        Button n = new Button(this);
        n.setText(ma);
        n.setAllCaps(false);
        n.setTextSize(19);
        n.setTypeface(n.getTypeface(), android.graphics.Typeface.BOLD);
        n.setGravity(Gravity.CENTER);
        n.setTextColor(chinh ? Color.WHITE : 0xff1e1b4b);
        GradientDrawable nen = new GradientDrawable();
        nen.setColor(chinh ? 0xff6d28d9 : Color.WHITE);
        nen.setStroke(dp(2), 0xff2e1065);
        nen.setCornerRadius(dp(18));
        n.setBackground(nen);
        n.setMinHeight(dp(60));
        n.setPadding(dp(14), dp(12), dp(14), dp(12));
        LinearLayout.LayoutParams o = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        o.setMargins(0, 0, 0, dp(12));
        n.setLayoutParams(o);
        n.setOnClickListener(viec);
        return n;
    }

    private int dp(int x) { return Math.round(x * getResources().getDisplayMetrics().density); }
}
