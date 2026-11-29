package vn.khoanda.app;

import android.content.Context;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * ══════════ THẺ KẾT QUẢ QUÉT MÀN HÌNH, HIỆN NGAY TRÊN APP ĐANG DÙNG — 29/11/2026 ══════════
 *
 * Người dùng: "chụp màn hình xong để quét luôn… quét nội dung như Gemini". Trước đây chụp xong là
 * nhảy sang Khoan Đã; bác đang ở Zalo/Messenger phải rời đi mới biết kết quả. Nay đọc chữ NGAY
 * TRÊN MÁY (`OcrTaiMay`, sàng lọc Tầng 0) rồi hiện thẻ này đè ở mép trên, bác vẫn ở nguyên chỗ.
 *
 * ⚠️ Cùng ba giới hạn của `PopupDeManHinh`: không phủ toàn màn hình, không nuốt chạm ngoài thẻ,
 * luôn có nút Đóng (§4.6).
 * ⚠️ §4.1 — "Chưa thấy dấu hiệu" KHÔNG phải "an toàn": đây là đọc nhanh bằng luật trên máy, chưa
 * phải phân tích đầy đủ, nên luôn có nút "Xem kỹ" mở Khoan Đã với đúng ảnh đó.
 * ⚠️ §11 — chữ lấy từ strings.xml (có bản tiếng Anh), không mã cứng câu nào ở đây.
 */
final class TheQuetManHinh {

    static final int DANG_DOC = 0;
    static final int CO_DAU_HIEU = 1;
    static final int CO_TIEN = 2;
    static final int CHUA_THAY = 3;
    static final int KHONG_CO_CHU = 4;

    private static View dangHien;

    private TheQuetManHinh() { }

    static synchronized boolean dangHien() { return dangHien != null; }

    /**
     * Gọi trên luồng chính.
     * @param xemKy   mở Khoan Đã xem kỹ ảnh vừa đọc; null thì không có nút này
     * @param khiDong chạy khi bác bấm Đóng (vd. xoá ảnh đang giữ)
     * @return false nếu không vẽ được (chưa có quyền / ROM chặn) — bên gọi phải tự rơi về đường khác
     */
    static synchronized boolean hien(Context ctx, int loai, final Runnable xemKy, final Runnable khiDong) {
        final Context ung = ctx.getApplicationContext();
        if (!PopupDeManHinh.daBatQuyen(ung)) return false;
        an(ung);

        float dp = ung.getResources().getDisplayMetrics().density;
        int mau = loai == CO_DAU_HIEU ? 0xFF7F1D1D : loai == CO_TIEN ? 0xFF7C2D12 : 0xFF311068;
        String tieuDe;
        String noiDung = null;
        switch (loai) {
            case CO_DAU_HIEU:
                tieuDe = ung.getString(R.string.quet_co_dau_hieu_tieu_de);
                noiDung = ung.getString(R.string.quet_co_dau_hieu_noi_dung);
                break;
            case CO_TIEN:
                tieuDe = ung.getString(R.string.quet_co_tien_tieu_de);
                noiDung = ung.getString(R.string.quet_co_tien_noi_dung);
                break;
            case CHUA_THAY:
                tieuDe = ung.getString(R.string.quet_chua_thay_tieu_de);
                noiDung = ung.getString(R.string.quet_chua_thay_noi_dung);
                break;
            case KHONG_CO_CHU:
                tieuDe = ung.getString(R.string.quet_khong_co_chu);
                break;
            default:
                tieuDe = ung.getString(R.string.quet_dang_doc);
        }

        LinearLayout khung = new LinearLayout(ung);
        khung.setOrientation(LinearLayout.VERTICAL);
        GradientDrawable nen = new GradientDrawable();
        nen.setCornerRadius(20 * dp);
        nen.setColor(mau);
        khung.setBackground(nen);
        int p = (int) (16 * dp);
        khung.setPadding(p, p, p, p);

        TextView chu = new TextView(ung);
        chu.setText(tieuDe);
        chu.setTextColor(0xFFFFFFFF);
        chu.setTextSize(19);
        chu.setTypeface(chu.getTypeface(), android.graphics.Typeface.BOLD);
        chu.setLineSpacing(0f, 1.3f);           // §4.5 — dấu tiếng Việt
        khung.addView(chu);

        if (noiDung != null) {
            TextView phu = new TextView(ung);
            phu.setText(noiDung);
            phu.setTextColor(0xFFFFFFFF);
            phu.setTextSize(16);
            phu.setLineSpacing(0f, 1.3f);
            phu.setPadding(0, (int) (6 * dp), 0, 0);
            khung.addView(phu);
        }

        LinearLayout hang = new LinearLayout(ung);
        hang.setOrientation(LinearLayout.HORIZONTAL);
        hang.setPadding(0, p / 2, 0, 0);
        LinearLayout.LayoutParams nua = new LinearLayout.LayoutParams(0,
                LinearLayout.LayoutParams.WRAP_CONTENT, 1f);

        if (xemKy != null && loai != DANG_DOC) {
            Button xem = nut(ung, ung.getString(R.string.quet_xem_ky), dp);
            xem.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) { an(ung); xemKy.run(); }
            });
            hang.addView(xem, nua);
        }
        // §4.6 — lối ra luôn có, không nhỏ hơn nút chính.
        Button dong = nut(ung, ung.getString(R.string.bb_dong), dp);
        dong.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                an(ung);
                if (khiDong != null) khiDong.run();
            }
        });
        hang.addView(dong, nua);
        khung.addView(hang);

        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.WRAP_CONTENT,
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                        ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                        : WindowManager.LayoutParams.TYPE_PHONE,
                // Nhận chạm trên thẻ, chạm ngoài đi thẳng xuống app bên dưới; không lấy bàn phím.
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                        | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
                PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP;
        lp.x = 0;
        lp.y = (int) (36 * dp);
        lp.horizontalMargin = 0.03f;

        try {
            WindowManager wm = (WindowManager) ung.getSystemService(Context.WINDOW_SERVICE);
            wm.addView(khung, lp);
            dangHien = khung;
            return true;
        } catch (Throwable t) {
            android.util.Log.e("KhoanDa", "khong hien duoc the quet man hinh", t);
            dangHien = null;
            return false;
        }
    }

    static synchronized void an(Context ctx) {
        if (dangHien == null) return;
        try {
            WindowManager wm = (WindowManager) ctx.getApplicationContext().getSystemService(Context.WINDOW_SERVICE);
            wm.removeView(dangHien);
        } catch (Throwable ignored) { }
        dangHien = null;
    }

    private static Button nut(Context ung, String chu, float dp) {
        Button b = new Button(ung);
        b.setText(chu);
        b.setTextSize(17);
        b.setAllCaps(false);
        b.setMinHeight((int) (52 * dp));   // §4.4
        return b;
    }
}
