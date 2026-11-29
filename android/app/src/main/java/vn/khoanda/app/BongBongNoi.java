package vn.khoanda.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.IBinder;
import android.provider.Settings;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.ImageView;

/**
 * ══════════ BONG BÓNG NỔI — NÚT TẮT LUÔN NẰM TRÊN MÀN HÌNH ══════════
 *
 * Giống AssistiveTouch của iPhone, hoặc chat head của Messenger: một nút tròn mờ
 * nằm ở mép màn hình, kéo được, chạm vào là mở Khoan Đã.
 *
 * ⚠️ ĐÂY KHÔNG PHẢI `PopupDeManHinh`. Hai thứ khác hẳn nhau và đã bị nhầm lẫn:
 *   · `PopupDeManHinh`  — dải ĐỎ, chỉ hiện khi bộ luật ra mức CAO, tự tắt.
 *   · `BongBongNoi`     — nút mờ, LUÔN có, không mang cảnh báo gì cả.
 * Gộp hai thứ vào một chữ "popup" là cách chúng bị nhầm.
 *
 * ⚠️ VÌ SAO PHẢI LÀ SERVICE, KHÔNG PHẢI MỘT CÁI DIV. Tầng web đã có
 * `FloatingQuickAccess` vẽ một quả bóng trong trang, và màn hình còn ghi "Khoan
 * Đã sẽ luôn hiện nổi sẵn sàng ở mép màn hình chính". Nhưng nó chết ngay khi bác
 * rời app — tức là nó KHÔNG BAO GIỜ có mặt vào đúng lúc nó hứa sẽ có mặt.
 * §11: khai một việc chưa xảy ra. Bong bóng thật phải sống bằng tiến trình, nên
 * nó là foreground service.
 *
 * ⚠️ PHẢI CÓ THÔNG BÁO THƯỜNG TRỰC — VÀ ĐÓ LÀ ĐIỀU TỐT. Android bắt foreground
 * service phải hiện một thông báo. Nghe như phiền, nhưng nó đúng: một thứ vẽ đè
 * lên mọi ứng dụng khác thì người dùng phải luôn thấy được nó đang chạy, và tắt
 * được ngay từ đó. Đây là quyền mà phần mềm độc hại dùng để vẽ đè lên màn hình
 * ngân hàng — app dùng nó thì phải để bác nhìn thấy mình.
 *
 * ⚠️ BONG BÓNG KHÔNG BAO GIỜ CHE KÍN, KHÔNG BAO GIỜ NUỐT CHẠM. Nó nhỏ, ở mép,
 * và mọi cú chạm ngoài nó đi thẳng xuống app bên dưới (`FLAG_NOT_FOCUSABLE` +
 * `FLAG_NOT_TOUCH_MODAL`). Bác đang dùng app khác thì không bị nó cản.
 */
public class BongBongNoi extends Service {

    private static final String KENH = "khoanda_bong_bong_v1";
    private static final int MA_THUONG_TRUC = 3101;

    /** Bật/tắt từ tầng web đọc lại được trạng thái thật, không đoán. */
    static boolean dangChay = false;

    private WindowManager wm;
    private View bong;
    private WindowManager.LayoutParams lp;

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public void onCreate() {
        super.onCreate();
        try {
            taoKenh();
            startForeground(MA_THUONG_TRUC, thongBao());
            veBongBong();
            dangChay = true;
        } catch (Throwable t) {
            /*
             * §4.3 — không dựng được thì DỪNG HẲN, đừng để service sống mà không
             * có bong bóng nào. Một service chạy không làm gì là thứ tệ nhất:
             * công tắc trong app hiện "đang bật", màn hình trống trơn.
             */
            android.util.Log.e("KhoanDa", "khong dung duoc bong bong", t);
            dangChay = false;
            stopSelf();
        }
    }

    @Override
    public void onDestroy() {
        dongMenu();
        try { if (wm != null && bong != null) wm.removeView(bong); } catch (Throwable ignored) { }
        bong = null;
        dangChay = false;
        super.onDestroy();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        // Bị hệ thống giết vì thiếu bộ nhớ thì dựng lại — bác đã bật thì nó phải có.
        return START_STICKY;
    }

    // ─────────────────────── Bong bóng ───────────────────────

    private void veBongBong() {
        wm = (WindowManager) getSystemService(Context.WINDOW_SERVICE);

        ImageView nut = new ImageView(this);
        nut.setImageResource(R.mipmap.ic_launcher_round);
        int co = (int) (56 * getResources().getDisplayMetrics().density);   // §4.4 — 56px
        int dem = (int) (10 * getResources().getDisplayMetrics().density);
        nut.setPadding(dem, dem, dem, dem);

        GradientDrawable nen = new GradientDrawable();
        nen.setShape(GradientDrawable.OVAL);
        nen.setColor(0xCC2E1065);          // tím đậm, hơi trong
        nen.setStroke((int) (2 * getResources().getDisplayMetrics().density), 0x66FFFFFF);
        nut.setBackground(nen);
        /*
         * ⚠️ MỜ VỪA PHẢI, KHÔNG MỜ HẲN. Người cao tuổi mắt kém; một quả bóng
         * alpha 0.3 là một vệt không ai nhìn ra. 0.85 đủ để không che khuất nội
         * dung bên dưới mà vẫn thấy rõ.
         */
        nut.setAlpha(0.85f);

        int loai = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                : WindowManager.LayoutParams.TYPE_PHONE;

        lp = new WindowManager.LayoutParams(co, co, loai,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                        | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
                PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.START;
        lp.x = 0;
        lp.y = getResources().getDisplayMetrics().heightPixels / 3;

        nut.setOnTouchListener(new View.OnTouchListener() {
            private int x0, y0;
            private float mx, my;
            private boolean daKeo;

            @Override
            public boolean onTouch(View v, MotionEvent e) {
                switch (e.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        x0 = lp.x; y0 = lp.y;
                        mx = e.getRawX(); my = e.getRawY();
                        daKeo = false;
                        return true;
                    case MotionEvent.ACTION_MOVE: {
                        int dx = (int) (e.getRawX() - mx);
                        int dy = (int) (e.getRawY() - my);
                        // Nhích vài pixel là run tay, không phải kéo. Ngưỡng để cú
                        // chạm của người tay run vẫn được tính là chạm.
                        if (Math.abs(dx) > 16 || Math.abs(dy) > 16) daKeo = true;
                        lp.x = x0 + dx;
                        lp.y = y0 + dy;
                        try { wm.updateViewLayout(bong, lp); } catch (Throwable ignored) { }
                        return true;
                    }
                    case MotionEvent.ACTION_UP:
                        if (!daKeo) moMenu();
                        else hutVeMep();
                        return true;
                    default:
                        return false;
                }
            }
        });

        bong = nut;
        wm.addView(bong, lp);
    }

    /** Thả tay là nó tự nép về mép gần nhất — không nằm chắn giữa màn hình. */
    private void hutVeMep() {
        try {
            int rong = getResources().getDisplayMetrics().widthPixels;
            lp.x = (lp.x + bong.getWidth() / 2 < rong / 2) ? 0 : rong - bong.getWidth();
            wm.updateViewLayout(bong, lp);
        } catch (Throwable ignored) { }
    }

    /*
     * ═════ CHẠM VÀO BONG BÓNG ⇒ MỞ MỘT MENU BA VIỆC ═════
     *
     * Bản đầu chỉ mở app. Nhưng mở app xong bác vẫn phải đi tìm việc cần làm —
     * tức bong bóng tiết kiệm được đúng một thao tác, còn ba thao tác sau vẫn
     * nguyên. Với người đang bị thúc chuyển tiền thì không đủ.
     *
     * Ba việc, không hơn. Đây là menu khẩn cấp, không phải màn hình chính:
     *   ① Kiểm tin nhắn vừa đến
     *   ② Gửi ảnh màn hình đi kiểm
     *   ③ Dừng 60 giây
     *
     * ⚠️ CHỤP MÀN HÌNH — ĐÃ ĐẢO CHIỀU 30/10/2026 THEO YÊU CẦU CỦA NGƯỜI DÙNG SẢN PHẨM. Trước đó
     * nút ② chỉ mở chỗ chọn ảnh, vì `MediaProjection` là quyền đọc được MỌI THỨ trên màn hình,
     * kể cả màn hình ngân hàng. Nay nút ② chụp một lần — nhưng chỉ khi bác chạm, có hộp xác
     * nhận của Android mỗi lần, một khung hình rồi tắt, không ghi ra đĩa. Xem `ChupManHinh`.
     * Máy không mở được thì nút rơi về chỗ chọn ảnh như cũ.
     *
     * ⚠️ LUÔN CÓ NÚT ĐÓNG (§4.6). Menu vẽ đè lên app khác; không đóng được là
     * biến một lối tắt thành một vật cản.
     */
    private View menu;

    /*
     * ═════ GIAO DIỆN MENU — VẼ LẠI 29/11/2026 ═════
     * Người dùng: "ấn vào pop up ra giao diện mấy chức năng hơi xấu và không đẹp". Bản cũ là
     * năm nút Android mặc định (xám, chữ in) chồng trên nền tím. Nay: một thẻ trắng bo tròn,
     * đầu thẻ có tên + nút X, mỗi việc là một hàng có biểu tượng tròn màu, tên việc và một dòng
     * phụ ngắn. "Dừng 60 giây" tô đỏ vì là việc khẩn. Chạm ra ngoài thẻ cũng đóng (§4.6).
     */
    private void moMenu() {
        if (menu != null) { dongMenu(); return; }
        try {
            final float dp = getResources().getDisplayMetrics().density;
            android.widget.LinearLayout khung = new android.widget.LinearLayout(this);
            khung.setOrientation(android.widget.LinearLayout.VERTICAL);
            GradientDrawable nen = new GradientDrawable();
            nen.setCornerRadius(28 * dp);
            nen.setColor(0xFFFFFFFF);
            nen.setStroke((int) (2 * dp), 0xFF2E1065);
            khung.setBackground(nen);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) khung.setElevation(18 * dp);
            int d = (int) (14 * dp);
            khung.setPadding(d, (int) (10 * dp), d, d);

            // Đầu thẻ: tên app + câu hỏi, nút X bên phải.
            android.widget.LinearLayout dau = new android.widget.LinearLayout(this);
            dau.setOrientation(android.widget.LinearLayout.HORIZONTAL);
            dau.setGravity(Gravity.CENTER_VERTICAL);
            dau.setPadding((int) (6 * dp), 0, 0, (int) (6 * dp));
            android.widget.LinearLayout chuDau = new android.widget.LinearLayout(this);
            chuDau.setOrientation(android.widget.LinearLayout.VERTICAL);
            android.widget.TextView ten = new android.widget.TextView(this);
            ten.setText(getString(R.string.app_name));
            ten.setTextSize(14);
            ten.setTextColor(0xFF6D28D9);
            ten.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
            chuDau.addView(ten);
            android.widget.TextView hoi = new android.widget.TextView(this);
            hoi.setText(getString(R.string.bb_menu_tieu_de));
            hoi.setTextSize(20);
            hoi.setTextColor(0xFF1E1B4B);
            hoi.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
            chuDau.addView(hoi);
            dau.addView(chuDau, new android.widget.LinearLayout.LayoutParams(0,
                    android.widget.LinearLayout.LayoutParams.WRAP_CONTENT, 1f));
            ImageView x = new ImageView(this);
            x.setImageResource(R.drawable.ic_bb_dong);
            x.setContentDescription(getString(R.string.bb_dong));
            int px = (int) (12 * dp);
            x.setPadding(px, px, px, px);
            GradientDrawable nenX = new GradientDrawable();
            nenX.setShape(GradientDrawable.OVAL);
            nenX.setColor(0xFFF3E8FF);
            x.setBackground(nenX);
            x.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) { dongMenu(); }
            });
            dau.addView(x, new android.widget.LinearLayout.LayoutParams((int) (48 * dp), (int) (48 * dp)));
            khung.addView(dau);

            khung.addView(hang(R.drawable.ic_bb_tin, 0xFF6D28D9, 0xFFF5F3FF,
                    getString(R.string.bb_kiem_tin), getString(R.string.bb_kiem_tin_phu),
                    moTheoDich("khoanda://loi-tat/kiem-tin-nhan")));
            khung.addView(hang(R.drawable.ic_bb_con, 0xFF0369A1, 0xFFF0F9FF,
                    getString(R.string.bb_kiem_tra_con), getString(R.string.bb_kiem_tra_con_phu),
                    moTheoDich("khoanda://loi-tat/kiem-tra-may-con")));
            khung.addView(nutChup(getString(R.string.bb_chup_man_hinh)));
            khung.addView(nutCanh());
            khung.addView(hang(R.drawable.ic_bb_dung, 0xFFB91C1C, 0xFFFEF2F2,
                    getString(R.string.bb_dung_60s), getString(R.string.bb_dung_60s_phu),
                    moTheoDich("khoanda://loi-tat/dung-lai-60s")));

            WindowManager.LayoutParams m = new WindowManager.LayoutParams(
                    (int) (Math.min(340 * dp, getResources().getDisplayMetrics().widthPixels * 0.9f)),
                    WindowManager.LayoutParams.WRAP_CONTENT,
                    Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                            ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                            : WindowManager.LayoutParams.TYPE_PHONE,
                    // Menu CẦN nhận chạm, nhưng vẫn không được nuốt chạm ngoài nó — chạm ngoài thì đóng.
                    WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
                            | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH,
                    PixelFormat.TRANSLUCENT);
            m.gravity = Gravity.CENTER;
            khung.setOnTouchListener(new View.OnTouchListener() {
                @Override public boolean onTouch(View v, MotionEvent e) {
                    if (e.getAction() == MotionEvent.ACTION_OUTSIDE) { dongMenu(); return true; }
                    return false;
                }
            });

            menu = khung;
            wm.addView(menu, m);
        } catch (Throwable t) {
            android.util.Log.e("KhoanDa", "khong mo duoc menu bong bong", t);
            menu = null;
            moApp();   // hỏng menu thì ít nhất vẫn vào được app
        }
    }

    private Runnable moTheoDich(final String dich) {
        return new Runnable() { @Override public void run() { dongMenu(); moSau(dich); } };
    }

    /** Một hàng của menu: biểu tượng tròn màu, tên việc, dòng phụ, mũi tên. Vùng chạm ≥ 64dp (§4.4). */
    private View hang(int bieuTuong, int mau, int nenNhat, String chu, String phu, final Runnable khiBam) {
        float dp = getResources().getDisplayMetrics().density;
        android.widget.LinearLayout h = new android.widget.LinearLayout(this);
        h.setOrientation(android.widget.LinearLayout.HORIZONTAL);
        h.setGravity(Gravity.CENTER_VERTICAL);
        h.setMinimumHeight((int) (64 * dp));
        int p = (int) (10 * dp);
        h.setPadding(p, p, p, p);
        GradientDrawable nen = new GradientDrawable();
        nen.setCornerRadius(18 * dp);
        nen.setColor(nenNhat);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            h.setBackground(new android.graphics.drawable.RippleDrawable(
                    android.content.res.ColorStateList.valueOf(0x22000000 | (mau & 0x00FFFFFF)), nen, null));
        } else {
            h.setBackground(nen);
        }
        android.widget.LinearLayout.LayoutParams lpH = new android.widget.LinearLayout.LayoutParams(
                android.widget.LinearLayout.LayoutParams.MATCH_PARENT,
                android.widget.LinearLayout.LayoutParams.WRAP_CONTENT);
        lpH.topMargin = (int) (8 * dp);
        h.setLayoutParams(lpH);

        ImageView icon = new ImageView(this);
        icon.setImageResource(bieuTuong);
        icon.setColorFilter(0xFFFFFFFF);
        int pi = (int) (10 * dp);
        icon.setPadding(pi, pi, pi, pi);
        GradientDrawable tron = new GradientDrawable();
        tron.setShape(GradientDrawable.OVAL);
        tron.setColor(mau);
        icon.setBackground(tron);
        h.addView(icon, new android.widget.LinearLayout.LayoutParams((int) (44 * dp), (int) (44 * dp)));

        android.widget.LinearLayout chu2 = new android.widget.LinearLayout(this);
        chu2.setOrientation(android.widget.LinearLayout.VERTICAL);
        chu2.setPadding((int) (12 * dp), 0, (int) (6 * dp), 0);
        android.widget.TextView tieuDe = new android.widget.TextView(this);
        tieuDe.setText(chu);
        tieuDe.setTextSize(17);                 // §4.5 — chữ tiếng Việt cần chỗ
        tieuDe.setTextColor(0xFF1E1B4B);
        tieuDe.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        tieuDe.setLineSpacing(0f, 1.15f);
        chu2.addView(tieuDe);
        if (phu != null) {
            android.widget.TextView dongPhu = new android.widget.TextView(this);
            dongPhu.setText(phu);
            dongPhu.setTextSize(14);
            dongPhu.setTextColor(0xFF6B6790);
            dongPhu.setLineSpacing(0f, 1.15f);
            chu2.addView(dongPhu);
        }
        h.addView(chu2, new android.widget.LinearLayout.LayoutParams(0,
                android.widget.LinearLayout.LayoutParams.WRAP_CONTENT, 1f));

        ImageView toi = new ImageView(this);
        toi.setImageResource(R.drawable.ic_bb_toi);
        toi.setColorFilter(mau);
        h.addView(toi, new android.widget.LinearLayout.LayoutParams((int) (22 * dp), (int) (22 * dp)));

        h.setClickable(true);
        h.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { khiBam.run(); }
        });
        return h;
    }

    /**
     * ② CHỤP MÀN HÌNH ĐANG XEM — 30/10/2026. Đóng menu và ẩn chính bong bóng TRƯỚC khi chụp, để
     * ảnh là tin nhắn bác đang xem chứ không phải cái nút. Hộp xác nhận của Android hiện ra ngay
     * sau đó (`ChupManHinhActivity`). Máy không mở được thì rơi về chỗ chọn ảnh như trước.
     */
    private View nutChup(String chu) {
        return hang(R.drawable.ic_bb_chup, 0xFF7C3AED, 0xFFF5F3FF, chu, getString(R.string.bb_chup_phu),
                new Runnable() {
            @Override public void run() {
                dongMenu();
                final View goc = bong;
                if (goc == null || !ChupManHinh.duocHoTro()) { moSau("khoanda://loi-tat/quet-anh"); return; }
                if (ChupManHinhService.dangCanh) {
                    // Đang canh màn hình: lấy khung hình từ phiên đang mở, không hỏi xác nhận lần nữa.
                    goiDichVuCanh(ChupManHinhService.HANH_DONG_CHUP_NGAY);
                    return;
                }
                goc.setVisibility(View.INVISIBLE);
                goc.postDelayed(new Runnable() {
                    @Override public void run() {
                        try {
                            Intent i = new Intent(BongBongNoi.this, ChupManHinhActivity.class);
                            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(i);
                        } catch (Throwable t) {
                            android.util.Log.e("KhoanDa", "khong mo duoc chup man hinh", t);
                            moSau("khoanda://loi-tat/quet-anh");
                        }
                    }
                }, 250);
                // Hiện lại sau khi chụp xong — bong bóng không được biến mất vĩnh viễn.
                goc.postDelayed(new Runnable() {
                    @Override public void run() { goc.setVisibility(View.VISIBLE); }
                }, 5000);
            }
        });
    }

    /**
     * ③ CANH MÀN HÌNH 5 PHÚT — 29/11/2026, kiểu "chia sẻ màn hình" của Gemini. Vẫn qua hộp xác nhận
     * của Android mỗi lần bật; đang canh thì nút đổi thành "Dừng canh màn hình". Xem
     * `ChupManHinhService` cho trần thời gian và cách tắt.
     */
    private View nutCanh() {
        final boolean dangCanh = ChupManHinhService.dangCanh;
        return hang(R.drawable.ic_bb_canh, dangCanh ? 0xFF047857 : 0xFF4338CA, dangCanh ? 0xFFECFDF5 : 0xFFEEF2FF,
                getString(dangCanh ? R.string.bb_dung_canh : R.string.bb_canh_man_hinh),
                getString(dangCanh ? R.string.bb_dung_canh_phu : R.string.bb_canh_phu),
                new Runnable() {
            @Override public void run() {
                dongMenu();
                if (dangCanh) { goiDichVuCanh(ChupManHinhService.HANH_DONG_DUNG); return; }
                if (!ChupManHinh.duocHoTro()) { moSau("khoanda://loi-tat/quet-anh"); return; }
                try {
                    Intent i = new Intent(BongBongNoi.this, ChupManHinhActivity.class);
                    i.putExtra(ChupManHinhService.KHOA_CHE_DO, ChupManHinhService.CHE_DO_LIEN_TUC);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(i);
                } catch (Throwable t) {
                    android.util.Log.e("KhoanDa", "khong mo duoc canh man hinh", t);
                    ChupManHinhService.noiLoi(BongBongNoi.this);
                }
            }
        });
    }

    private void goiDichVuCanh(String hanhDong) {
        try {
            startService(new Intent(this, ChupManHinhService.class).setAction(hanhDong));
        } catch (Throwable t) {
            android.util.Log.e("KhoanDa", "khong goi duoc dich vu canh man hinh", t);
        }
    }

    private void dongMenu() {
        try { if (menu != null) wm.removeView(menu); } catch (Throwable ignored) { }
        menu = null;
    }

    private void moSau(String dich) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(dich),
                    this, MainActivity.class);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            startActivity(i);
        } catch (Throwable ignored) { }
    }

    private void moApp() {
        try {
            Intent i = getPackageManager().getLaunchIntentForPackage(getPackageName());
            if (i == null) return;
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            startActivity(i);
        } catch (Throwable ignored) { }
    }

    // ─────────────────────── Thông báo bắt buộc ───────────────────────

    private void taoKenh() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm == null) return;
        NotificationChannel k = new NotificationChannel(
                KENH, getString(R.string.bong_bong_kenh), NotificationManager.IMPORTANCE_MIN);
        k.setShowBadge(false);
        nm.createNotificationChannel(k);
    }

    private Notification thongBao() {
        Intent mo = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent pi = mo == null ? null : PendingIntent.getActivity(
                this, 0, mo.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, KENH) : new Notification.Builder(this);
        return b.setSmallIcon(R.drawable.loi_tat_goi)
                .setContentTitle(getString(R.string.bong_bong_tieu_de))
                .setContentText(getString(R.string.bong_bong_noi_dung))
                .setContentIntent(pi)
                .setOngoing(true)
                .build();
    }

    // ─────────────────────── Bật / tắt ───────────────────────

    /**
     * @return mã cho tầng web. Xem `PopupDeManHinh.hien` — cùng lý do: gộp mọi
     *         thất bại về `false` là vứt đúng thông tin cần để sửa.
     */
    static String bat(Context ctx) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(ctx)) {
            return "chua_co_quyen";
        }
        try {
            Intent i = new Intent(ctx, BongBongNoi.class);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) ctx.startForegroundService(i);
            else ctx.startService(i);
            return "bat";
        } catch (Throwable t) {
            android.util.Log.e("KhoanDa", "khong bat duoc bong bong", t);
            return "rom_chan";
        }
    }

    static void tat(Context ctx) {
        try { ctx.stopService(new Intent(ctx, BongBongNoi.class)); } catch (Throwable ignored) { }
        dangChay = false;
    }
}
