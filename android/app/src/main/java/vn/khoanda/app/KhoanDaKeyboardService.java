package vn.khoanda.app;

import android.app.AlertDialog;
import android.content.Intent;
import android.inputmethodservice.InputMethodService;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.view.inputmethod.InputMethodManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

/**
 * Bàn phím tùy chọn của Khoan Đã. Không ghi phím, không lưu lịch sử, không gửi
 * nội dung ngầm. Bản nháp chỉ được đọc sau khi người dùng bấm nút kiểm tra và
 * xác nhận hộp thoại nói rõ nội dung sẽ được đưa vào luồng phân tích hiện có.
 *
 * 27/12/2026 — chạy ở tiến trình riêng `:ime`, và tiến trình đó bị từ chối quyền INTERNET
 * bằng `<deny-permission>` trong manifest (Android 11 trở lên). Máy cũ hơn không có cơ chế
 * này: ở đó chỉ còn lời hứa của mã nguồn, và test canh rằng tệp này không có lệnh mạng nào.
 *
 * "Nhắc khi gõ vội" MẶC ĐỊNH TẮT, bác tự bật ở nút ⚙ — xem `DongHienEpBuoc`.
 */
public class KhoanDaKeyboardService extends InputMethodService {
    private boolean so = false;
    private boolean vietHoa = false;
    private boolean truongNhayCam = false;
    private LinearLayout cot;

    private static final String KHO = "ban_phim";
    private static final String KHOA_BAT = "nhac_go_voi";
    private static final String KHOA_NEN = "nen_nhip_go";
    private static final long GIU_MS = 3_000;           // giữ phím gửi 3 giây khi đang nhắc
    private static final long YEN_MS = 10 * 60_000;     // "Tôi ổn" ⇒ im 10 phút
    private DongHienEpBuoc.Nen nen;
    private DongHienEpBuoc dongHien;
    private boolean dangNhac = false;
    private long yenToi = 0;

    @Override
    public View onCreateInputView() {
        cot = new LinearLayout(this);
        cot.setOrientation(LinearLayout.VERTICAL);
        cot.setPadding(dp(5), dp(4), dp(5), dp(5));
        cot.setBackgroundColor(0xffeee9f7);
        veBanPhim();
        return cot;
    }

    @Override
    public void onStartInputView(EditorInfo info, boolean restarting) {
        super.onStartInputView(info, restarting);
        truongNhayCam = laTruongRiengTu(info);
        dangNhac = false;
        if (cot != null) veBanPhim();
    }

    /** Rời ô nhập: chữ, nhịp gõ và ngữ cảnh trong RAM bị xoá. Chỉ ghi lại vài số trung bình của nền. */
    @Override
    public void onFinishInput() {
        super.onFinishInput();
        if (dongHien != null) {
            if (dongHien.layNenDaDoi()) kho().edit().putString(KHOA_NEN, nen.ghi()).apply();
            dongHien.xoa();
        }
        dongHien = null;
        dangNhac = false;
    }

    private android.content.SharedPreferences kho() { return getSharedPreferences(KHO, MODE_PRIVATE); }

    private boolean dangBatNhac() { return kho().getBoolean(KHOA_BAT, false); }

    /** `null` khi bác chưa bật, hoặc ô này là ô riêng tư: khi đó không đo gì cả. */
    private DongHienEpBuoc boDo() {
        if (truongNhayCam || !dangBatNhac()) return null;
        if (dongHien == null) {
            if (nen == null) nen = DongHienEpBuoc.Nen.doc(kho().getString(KHOA_NEN, ""));
            dongHien = new DongHienEpBuoc(nen);
        }
        return dongHien;
    }

    /** Ô mật khẩu / số / điện thoại, HOẶC ô mà app kia xin "đừng học từ đây" (trình duyệt ẩn danh…). */
    private boolean laTruongRiengTu(EditorInfo info) {
        return laTruongMatKhau(info)
                || (info.imeOptions & EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING) != 0;
    }

    private boolean laTruongMatKhau(EditorInfo info) {
        if (info == null) return true;
        int inputClass = info.inputType & InputType.TYPE_MASK_CLASS;
        // Ô chỉ nhập số có thể là OTP/PIN; không đọc từ loại ô này.
        if (inputClass == InputType.TYPE_CLASS_NUMBER || inputClass == InputType.TYPE_CLASS_PHONE) return true;
        int variation = info.inputType & (InputType.TYPE_MASK_CLASS | InputType.TYPE_MASK_VARIATION);
        return variation == (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD)
                || variation == (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD)
                || variation == (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD)
                || variation == (InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_VARIATION_PASSWORD);
    }

    private void veBanPhim() {
        if (cot == null) return;
        cot.removeAllViews();
        if (dangNhac) cot.addView(daiNhac());
        LinearLayout thanh = new LinearLayout(this);
        thanh.setGravity(Gravity.CENTER_VERTICAL);
        thanh.addView(nut(getString(R.string.keyboard_check), v -> kiemTraBanNhap()), new LinearLayout.LayoutParams(0, dp(46), 1.35f));
        thanh.addView(nut(getString(R.string.keyboard_reply), v -> chen(getString(R.string.keyboard_sample_reply))), new LinearLayout.LayoutParams(0, dp(46), 1f));
        thanh.addView(nut(getString(R.string.keyboard_paste), v -> dan()), new LinearLayout.LayoutParams(0, dp(46), 0.7f));
        thanh.addView(nut("⚙", v -> hoiCaiDat()), new LinearLayout.LayoutParams(dp(48), dp(46)));
        cot.addView(thanh);

        if (truongNhayCam) {
            TextView canhBao = new TextView(this);
            canhBao.setText(getString(R.string.keyboard_private_field));
            canhBao.setTextColor(0xff8b1e1e);
            canhBao.setTextSize(14);
            canhBao.setGravity(Gravity.CENTER);
            canhBao.setPadding(dp(4), dp(5), dp(4), dp(5));
            cot.addView(canhBao);
        }

        if (so) {
            hang("1234567890");
            hang("@#$%&*-+()");
            hang(".,!?/:");
        } else {
            hang("qwertyuiop");
            hang("asdfghjkl");
            hang("⇧zxcvbnm⌫");
        }

        LinearLayout cuoi = new LinearLayout(this);
        cuoi.addView(nut("?123", v -> { so = !so; veBanPhim(); }), new LinearLayout.LayoutParams(dp(56), dp(50)));
        cuoi.addView(nut("🌐", v -> ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).showInputMethodPicker()), new LinearLayout.LayoutParams(dp(52), dp(50)));
        cuoi.addView(nut("☺", v -> chen("😊")), new LinearLayout.LayoutParams(dp(48), dp(50)));
        cuoi.addView(nut(getString(R.string.keyboard_space), v -> chen(" "), true), new LinearLayout.LayoutParams(0, dp(50), 1f));
        cuoi.addView(phimGui(), new LinearLayout.LayoutParams(dp(dangNhac ? 96 : 56), dp(dangNhac ? 56 : 50)));
        cot.addView(cuoi);
    }

    private void hang(String keys) {
        LinearLayout row = new LinearLayout(this);
        row.setGravity(Gravity.CENTER);
        for (int i = 0; i < keys.length(); i++) {
            final String key = keys.substring(i, i + 1);
            Button b = nut(key, v -> bam(key));
            doNhip(b, key);
            if ("aeiouyAEIOUYdD".contains(key)) b.setOnLongClickListener(v -> { hienDau(key); return true; });
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, dp(49), 1f);
            lp.setMargins(dp(1), dp(2), dp(1), dp(2));
            row.addView(b, lp);
        }
        cot.addView(row);
    }

    private Button nut(String label, View.OnClickListener click) { return nut(label, click, false); }

    private Button nut(String label, View.OnClickListener click, boolean space) {
        Button b = new Button(this);
        b.setText(label);
        b.setTextSize(space ? 15 : 17);
        b.setAllCaps(false);
        b.setMinHeight(dp(44));
        b.setPadding(dp(2), 0, dp(2), 0);
        b.setTextColor(0xff21164a);
        b.setBackgroundTintList(android.content.res.ColorStateList.valueOf(space ? 0xffffffff : 0xfffaf9fc));
        b.setOnClickListener(click);
        return b;
    }

    /** Đo lúc chạm và lúc nhấc. Trả `false` nên việc bấm phím đi tiếp y như cũ. */
    @android.annotation.SuppressLint("ClickableViewAccessibility")
    private void doNhip(Button b, String key) {
        if ("⇧".equals(key)) return;
        b.setOnTouchListener((v, e) -> {
            if (e.getActionMasked() != android.view.MotionEvent.ACTION_UP) return false;
            DongHienEpBuoc d = boDo();
            if (d == null) return false;
            long lech = System.currentTimeMillis() - android.os.SystemClock.uptimeMillis();
            d.phim(e.getDownTime() + lech, e.getEventTime() + lech, "⌫".equals(key) ? null : key);
            // Vẽ lại SAU khi phím này xử lý xong, nếu không nút đang bấm bị gỡ và mất chữ.
            v.post(this::xetNhac);
            return false;
        });
    }

    private void xetNhac() {
        EditorInfo info = getCurrentInputEditorInfo();
        long luc = System.currentTimeMillis();
        if (dangNhac || luc < yenToi || dongHien == null || info == null) return;
        if (!dongHien.canNhac(luc, DongHienEpBuoc.laNhanTinHoacDuyetWeb(info.packageName))) return;
        dangNhac = true;
        veBanPhim();
        if (cot != null) cot.announceForAccessibility(getString(R.string.keyboard_nudge));
    }

    /** Một dải chữ to trên hàng phím. Không che màn, không chặn gõ, luôn có "Tôi ổn". */
    private View daiNhac() {
        LinearLayout dai = new LinearLayout(this);
        dai.setOrientation(LinearLayout.VERTICAL);
        dai.setPadding(dp(10), dp(8), dp(10), dp(8));
        dai.setBackgroundColor(0xfffff3c4);
        TextView chu = new TextView(this);
        chu.setText(getString(R.string.keyboard_nudge));
        chu.setTextColor(0xff3b2100);
        chu.setTextSize(20);
        chu.setTypeface(null, android.graphics.Typeface.BOLD);
        dai.addView(chu);
        TextView giai = new TextView(this);
        giai.setText(getString(R.string.keyboard_nudge_hold));
        giai.setTextColor(0xff3b2100);
        giai.setTextSize(16);
        dai.addView(giai);
        LinearLayout hang = new LinearLayout(this);
        hang.addView(nut(getString(R.string.keyboard_ask_family), v -> hoiNguoiThan()), new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1.4f));
        hang.addView(nut(getString(R.string.keyboard_im_ok), v -> toiOn()), new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));
        for (int i = 0; i < hang.getChildCount(); i++) hang.getChildAt(i).setMinimumHeight(dp(56));
        dai.addView(hang);
        return dai;
    }

    private void toiOn() {
        yenToi = System.currentTimeMillis() + YEN_MS;
        dangNhac = false;
        if (dongHien != null) dongHien.xoa();
        veBanPhim();
    }

    /** Mở Khoan Đã, KHÔNG kèm chữ đang gõ. */
    private void hoiNguoiThan() {
        startActivity(new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("khoanda://loi-tat/kiem-tra-may-con"))
                .setClassName(getPackageName(), "vn.khoanda.app.MainActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    /**
     * Phím gửi CỦA BÀN PHÍM NÀY. Đang nhắc thì phải giữ 3 giây.
     * ⚠️ Không đổi được nút gửi của Zalo hay Messenger: Android không cho, và app không hứa điều đó.
     */
    @android.annotation.SuppressLint("ClickableViewAccessibility")
    private Button phimGui() {
        if (!dangNhac) return nut("↵", v -> enter());
        Button b = nut(getString(R.string.keyboard_hold_send), v -> Toast.makeText(this, R.string.keyboard_nudge_hold, Toast.LENGTH_SHORT).show());
        b.setTextSize(15);
        Runnable gui = () -> { if (dangNhac) { toiOn(); enter(); } };
        b.setOnTouchListener((v, e) -> {
            int a = e.getActionMasked();
            if (a == android.view.MotionEvent.ACTION_DOWN) v.postDelayed(gui, GIU_MS);
            else if (a == android.view.MotionEvent.ACTION_UP || a == android.view.MotionEvent.ACTION_CANCEL) v.removeCallbacks(gui);
            return false;
        });
        return b;
    }

    /**
     * Dán, chỉ khi bác bấm. Không tự nhìn bộ nhớ tạm, không gợi ý.
     * App chép ra đã đánh dấu "nhạy cảm" (trình giữ mật khẩu, mã OTP) thì dán mà KHÔNG xét nội dung.
     */
    private void dan() {
        android.content.ClipboardManager cb = (android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
        android.content.ClipData d = cb == null ? null : cb.getPrimaryClip();
        CharSequence s = d == null || d.getItemCount() == 0 ? null : d.getItemAt(0).coerceToText(this);
        if (s == null || s.length() == 0) { Toast.makeText(this, R.string.keyboard_no_clip, Toast.LENGTH_SHORT).show(); return; }
        chen(s.toString());
        if (laNhayCam(d.getDescription())) return;
        DongHienEpBuoc b = boDo();
        if (b != null) { b.dan(s.toString(), System.currentTimeMillis()); xetNhac(); }
    }

    /** `ClipDescription.EXTRA_IS_SENSITIVE` có từ Android 13; app cũ dùng cùng chuỗi khoá này từ trước. */
    private static boolean laNhayCam(android.content.ClipDescription m) {
        String khoa = android.os.Build.VERSION.SDK_INT >= 33
                ? android.content.ClipDescription.EXTRA_IS_SENSITIVE : "android.content.extra.IS_SENSITIVE";
        return android.os.Build.VERSION.SDK_INT >= 24 && m != null
                && m.getExtras() != null && m.getExtras().getBoolean(khoa, false);
    }

    private void hoiCaiDat() {
        boolean bat = dangBatNhac();
        new AlertDialog.Builder(this)
                .setTitle(R.string.keyboard_nudge_title)
                .setMessage(R.string.keyboard_nudge_about)
                .setPositiveButton(bat ? R.string.keyboard_nudge_off : R.string.keyboard_nudge_on, (d, w) -> {
                    // Tắt là xoá luôn nền nhịp gõ, không để lại số nào.
                    if (bat) { kho().edit().clear().apply(); nen = null; dongHien = null; dangNhac = false; veBanPhim(); }
                    else kho().edit().putBoolean(KHOA_BAT, true).apply();
                })
                .setNeutralButton(R.string.keyboard_system_settings, (d, w) -> moCaiDat())
                .setNegativeButton(R.string.keyboard_cancel, (d, w) -> d.dismiss())
                .show();
    }

    private void bam(String key) {
        if ("⇧".equals(key)) { vietHoa = !vietHoa; return; }
        if ("⌫".equals(key)) {
            InputConnection ic = getCurrentInputConnection();
            if (ic != null) ic.deleteSurroundingText(1, 0);
            return;
        }
        String value = vietHoa ? key.toUpperCase() : key;
        chen(value);
        if (vietHoa) vietHoa = false;
    }

    private void chen(String value) {
        InputConnection ic = getCurrentInputConnection();
        if (ic != null) ic.commitText(value, 1);
    }

    private void enter() {
        InputConnection ic = getCurrentInputConnection();
        if (ic == null) return;
        EditorInfo info = getCurrentInputEditorInfo();
        int action = info == null ? EditorInfo.IME_ACTION_NONE : info.imeOptions & EditorInfo.IME_MASK_ACTION;
        if (action != EditorInfo.IME_ACTION_NONE && action != EditorInfo.IME_ACTION_UNSPECIFIED) ic.performEditorAction(action);
        else ic.commitText("\n", 1);
    }

    private void hienDau(String key) {
        String[] choices;
        switch (key.toLowerCase()) {
            case "a": choices = new String[]{"á","à","ả","ã","ạ","â","ấ","ầ","ẩ","ẫ","ậ","ă","ắ","ằ","ẳ","ẵ","ặ"}; break;
            case "e": choices = new String[]{"é","è","ẻ","ẽ","ẹ","ê","ế","ề","ể","ễ","ệ"}; break;
            case "i": choices = new String[]{"í","ì","ỉ","ĩ","ị"}; break;
            case "o": choices = new String[]{"ó","ò","ỏ","õ","ọ","ô","ố","ồ","ổ","ỗ","ộ","ơ","ớ","ờ","ở","ỡ","ợ"}; break;
            case "u": choices = new String[]{"ú","ù","ủ","ũ","ụ","ư","ứ","ừ","ử","ữ","ự"}; break;
            case "y": choices = new String[]{"ý","ỳ","ỷ","ỹ","ỵ"}; break;
            case "d": choices = new String[]{"đ"}; break;
            default: return;
        }
        if (Character.isUpperCase(key.charAt(0))) for (int i = 0; i < choices.length; i++) choices[i] = choices[i].toUpperCase();
        new AlertDialog.Builder(this).setTitle(R.string.keyboard_diacritics).setItems(choices, (d, which) -> chen(choices[which])).show();
    }

    private void kiemTraBanNhap() {
        if (truongNhayCam || laTruongRiengTu(getCurrentInputEditorInfo())) {
            Toast.makeText(this, R.string.keyboard_private_field, Toast.LENGTH_LONG).show();
            return;
        }
        InputConnection ic = getCurrentInputConnection();
        CharSequence before = ic == null ? null : ic.getTextBeforeCursor(500, 0);
        String draft = before == null ? "" : before.toString().trim();
        if (draft.isEmpty()) {
            Toast.makeText(this, R.string.keyboard_no_draft, Toast.LENGTH_LONG).show();
            return;
        }
        new AlertDialog.Builder(this)
                .setTitle(R.string.keyboard_confirm_title)
                .setMessage(getString(R.string.keyboard_confirm_body, draft))
                .setNegativeButton(R.string.keyboard_cancel, (d, w) -> d.dismiss())
                .setPositiveButton(R.string.keyboard_continue, (d, w) -> {
                    Intent share = new Intent(Intent.ACTION_SEND);
                    share.setType("text/plain");
                    share.putExtra(Intent.EXTRA_TEXT, draft);
                    share.setClassName(getPackageName(), "vn.khoanda.app.MainActivity");
                    share.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(share);
                }).show();
    }

    private void moCaiDat() {
        Intent i = new Intent(android.provider.Settings.ACTION_INPUT_METHOD_SETTINGS);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        startActivity(i);
    }

    private int dp(int n) { return (int) (n * getResources().getDisplayMetrics().density + 0.5f); }
}
