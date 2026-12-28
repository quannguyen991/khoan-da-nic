package vn.khoanda.app;

import android.Manifest;
import android.app.Activity;
import android.net.VpnService;
import android.os.Build;
import android.content.Intent;
import android.app.NotificationManager;
import android.app.NotificationChannel;
import android.app.Notification;
import android.speech.SpeechRecognizer;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.SystemClock;
import android.view.HapticFeedbackConstants;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import androidx.activity.result.ActivityResult;

import org.json.JSONException;

/**
 * CẦU NỐI GIỮA TẦNG WEB VÀ CÁC TÍNH NĂNG NATIVE.
 *
 * ⚠️ §4.2 — LỚP NÀY KHÔNG QUYẾT ĐỊNH GÌ VỀ RỦI RO.
 * Nó chỉ đưa nội dung thô lên cho tầng web, và tầng web gửi sang bộ luật. Không
 * có chỗ nào ở đây chấm điểm, xếp mức, hay quyết định có hiện cảnh báo không.
 * Thêm một dòng `if (noiDung.contains("OTP"))` vào đây là tạo đường quyết định
 * thứ hai — §12 cấm thẳng.
 *
 * ⚠️ §11 — LỚP NÀY KHÔNG SOẠN CÂU. Chữ hiện trong popup do tầng web truyền
 * xuống, đã qua catalog i18n. Không mã cứng chuỗi tiếng Việt nào ở đây.
 *
 * ⚠️ CHƯA BIÊN DỊCH ĐƯỢC TRÊN MÁY DỰNG (không có JDK/Android SDK). Mở bằng
 * Android Studio và sửa lỗi biên dịch trước khi tin là nó chạy.
 */
/**
 * ⚠️ QUYỀN MICRO XIN LÚC CHẠY, không xin lúc cài. Người dùng từ chối là chuyện
 * bình thường — nút ghi âm báo không dùng được, và ĐƯỜNG GÕ VĂN BẢN VẪN CHẠY.
 * §6.7: không tính năng phụ nào được chặn đường kiểm tin nhắn.
 */
@CapacitorPlugin(
        name = "KhoanDa",
        permissions = {
                @Permission(alias = "micro", strings = { Manifest.permission.RECORD_AUDIO }),
                /*
                 * ⚠️ THIẾU ALIAS NÀY LÀ LÝ DO THÔNG BÁO "BẬT ĐƯỢC" MÀ KHÔNG HIỆN.
                 *
                 * Từ Android 13, `POST_NOTIFICATIONS` là quyền XIN LÚC CHẠY. Chưa
                 * xin thì `NotificationManager.notify()` KHÔNG NÉM GÌ CẢ — nó chỉ
                 * lặng lẽ không hiện. Nên `ThongBaoThuongTruc.bat()` trả `true`,
                 * công tắc lật sang "bật", và trên thanh thông báo không có gì.
                 *
                 * Đó chính là dạng §4.3 tệ nhất: không phải "không làm được" mà là
                 * "báo là làm được trong khi không làm được". Bác tin rằng có một
                 * lối tắt đang chờ sẵn lúc bị gọi thúc, và lúc cần thì không có.
                 *
                 * ⚠️ CHỈ XIN TỪ API 33 TRỞ LÊN — xem `datThongBaoThuongTruc`.
                 * Máy Android 12 trở xuống không có quyền này; hỏi ở đó thì
                 * Capacitor trả DENIED vĩnh viễn và công tắc không bao giờ bật
                 * được, trên chính những máy mà nó vốn chạy tốt.
                 */
                @Permission(alias = "thongBao", strings = { "android.permission.POST_NOTIFICATIONS" }),
                /*
                 * ⚠️ CHỈ `READ_PHONE_STATE`, KHÔNG KÈM `READ_CALL_LOG`.
                 * Nó cho biết máy có đang trong cuộc gọi hay không — không nội
                 * dung, không số điện thoại, không lịch sử. Xem chú thích trong
                 * `TheoDoiCuocGoi.java` về vì sao cố ý không xin quyền kia.
                 */
                @Permission(alias = "cuocGoi", strings = { Manifest.permission.READ_PHONE_STATE }),
                /*
                 * Phần 4 (23/9/2026) — gọi thẳng một chạm cho số bác ĐÃ LƯU, chỉ khi
                 * bác bấm. Xem chú thích `CALL_PHONE` trong AndroidManifest.xml.
                 */
                @Permission(alias = "goiDien", strings = { Manifest.permission.CALL_PHONE }),
                /*
                 * 3/10/2026 — NHẮN SMS CHO CON khi thông báo đẩy không tới được. CHỈ GỬI, KHÔNG
                 * ĐỌC (READ_SMS vẫn bị từ chối). Xem chú thích `SEND_SMS` trong AndroidManifest.xml.
                 */
                @Permission(alias = "guiSms", strings = { Manifest.permission.SEND_SMS })
        }
)
public class KhoanDaPlugin extends Plugin {

    private static final String KHO_CUU_GIU = "khoanda_cu_chi_cuu_giu";
    private SensorManager quanLyCamBien;
    private SensorEventListener nguoiNgheCamBien;
    private long latMayOnDinhTu = 0L;
    private long mocLacCuoi = 0L;
    private long cuaSoLacTu = 0L;
    private long kichHoatCuoi = 0L;
    private float giaTocTruoc = SensorManager.GRAVITY_EARTH;
    private int soNhipLac = 0;
    private int huongLacCuoi = 0;

    private boolean docBat(String ma) {
        return getContext().getSharedPreferences(KHO_CUU_GIU, android.content.Context.MODE_PRIVATE)
                .getBoolean(ma, false);
    }

    private void dungCamBienCuuGiu() {
        if (quanLyCamBien != null && nguoiNgheCamBien != null) {
            try { quanLyCamBien.unregisterListener(nguoiNgheCamBien); } catch (Exception ignored) { }
        }
        nguoiNgheCamBien = null;
        quanLyCamBien = null;
        latMayOnDinhTu = 0L;
        soNhipLac = 0;
        huongLacCuoi = 0;
    }

    private void batCamBienCuuGiu() {
        dungCamBienCuuGiu();
        if ((!docBat("latMay") && !docBat("lacMay")) || getActivity() == null) return;
        quanLyCamBien = (SensorManager) getContext().getSystemService(android.content.Context.SENSOR_SERVICE);
        if (quanLyCamBien == null) return;
        Sensor giaToc = quanLyCamBien.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        if (giaToc == null) return;
        nguoiNgheCamBien = new SensorEventListener() {
            @Override public void onSensorChanged(SensorEvent suKien) {
                long bayGio = SystemClock.elapsedRealtime();
                if (bayGio - kichHoatCuoi < 20000L) return;
                float x = suKien.values[0], y = suKien.values[1], z = suKien.values[2];
                float doLon = (float) Math.sqrt(x * x + y * y + z * z);

                if (docBat("latMay")) {
                    boolean upOnDinh = z < -8.5f && Math.abs(x) < 2.8f && Math.abs(y) < 2.8f
                            && doLon > 8.7f && doLon < 11.3f;
                    if (upOnDinh) {
                        if (latMayOnDinhTu == 0L) latMayOnDinhTu = bayGio;
                        if (bayGio - latMayOnDinhTu >= 1300L) { kichHoatCuuGiu("lat_may"); return; }
                    } else latMayOnDinhTu = 0L;
                }

                if (docBat("lacMay")) {
                    float bienThien = Math.abs(doLon - giaTocTruoc);
                    giaTocTruoc = doLon;
                    float trucNgang = Math.abs(x) >= Math.abs(y) ? x : y;
                    int huong = trucNgang >= 0 ? 1 : -1;
                    boolean doiChieu = huongLacCuoi == 0 || huong != huongLacCuoi;
                    if (bienThien > 3.6f && Math.abs(trucNgang) > 4.4f && doiChieu
                            && (mocLacCuoi == 0L || (bayGio - mocLacCuoi >= 140L && bayGio - mocLacCuoi <= 1000L))) {
                        if (cuaSoLacTu == 0L || bayGio - cuaSoLacTu > 1800L) {
                            cuaSoLacTu = bayGio;
                            soNhipLac = 1;
                        } else soNhipLac++;
                        mocLacCuoi = bayGio;
                        huongLacCuoi = huong;
                        if (soNhipLac >= 3) { kichHoatCuuGiu("lac_may"); }
                    } else if (cuaSoLacTu != 0L && bayGio - cuaSoLacTu > 1800L) {
                        cuaSoLacTu = 0L; soNhipLac = 0; huongLacCuoi = 0;
                    }
                }
            }
            @Override public void onAccuracyChanged(Sensor sensor, int accuracy) { }
        };
        quanLyCamBien.registerListener(nguoiNgheCamBien, giaToc, SensorManager.SENSOR_DELAY_GAME);
    }

    private void kichHoatCuuGiu(String cuChi) {
        kichHoatCuoi = SystemClock.elapsedRealtime();
        latMayOnDinhTu = 0L;
        soNhipLac = 0;
        if (getActivity() != null) {
            getActivity().runOnUiThread(() -> {
                try { getActivity().getWindow().getDecorView().performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP); }
                catch (Exception ignored) { }
                JSObject data = new JSObject();
                data.put("cuChi", cuChi);
                notifyListeners("rescueGesture", data, true);
            });
        }
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        batCamBienCuuGiu();
    }

    @Override
    protected void handleOnPause() {
        dungCamBienCuuGiu();
        super.handleOnPause();
    }

    @PluginMethod
    public void trangThaiCuChiCuuGiu(PluginCall call) {
        SensorManager sm = (SensorManager) getContext().getSystemService(android.content.Context.SENSOR_SERVICE);
        JSObject r = new JSObject();
        r.put("hoTro", sm != null && sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) != null);
        r.put("latMay", docBat("latMay"));
        r.put("lacMay", docBat("lacMay"));
        r.put("dangBat", docBat("latMay") || docBat("lacMay"));
        r.put("dangLangNghe", nguoiNgheCamBien != null);
        call.resolve(r);
    }

    @PluginMethod
    public void datCuChiCuuGiu(PluginCall call) {
        android.content.SharedPreferences p = getContext().getSharedPreferences(KHO_CUU_GIU, android.content.Context.MODE_PRIVATE);
        android.content.SharedPreferences.Editor e = p.edit();
        if (call.getBoolean("latMay") != null) e.putBoolean("latMay", Boolean.TRUE.equals(call.getBoolean("latMay")));
        if (call.getBoolean("lacMay") != null) e.putBoolean("lacMay", Boolean.TRUE.equals(call.getBoolean("lacMay")));
        e.apply();
        batCamBienCuuGiu();
        trangThaiCuChiCuuGiu(call);
    }

    // ─────────── Đọc thông báo (§15.4) ───────────

    @PluginMethod
    public void trangThaiQuyenDocThongBao(PluginCall call) {
        JSObject r = new JSObject();
        r.put("daBat", DocThongBao.daBatQuyen(getContext()));
        call.resolve(r);
    }

    /**
     * ⚠️ 16/8/2026 — QUYỀN `POST_NOTIFICATIONS` (Android 13+).
     *
     * Khác với quyền đọc tin nhắn (`trangThaiQuyenDocThongBao` ở trên): đây là
     * quyền được app GỬI thông báo, không phải quyền đọc SMS. Thiếu nó thì mọi
     * lượt gửi đều "thành công" mà không có gì hiện ra — và người dùng tưởng
     * app đang bảo vệ trong khi thực ra câm hoàn toàn.
     *
     * `NotificationManagerCompat.areNotificationsEnabled()` kiểm tra CẢ việc
     * người dùng tắt riêng kênh lẫn việc họ từ chối quyền ở màn hệ thống.
     */
    @PluginMethod
    public void trangThaiQuyenThongBao(PluginCall call) {
        JSObject r = new JSObject();
        boolean daBat = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            daBat = getPermissionState("thongBao") == PermissionState.GRANTED;
        }
        r.put("daBat", daBat);
        call.resolve(r);
    }

    /**
     * Mở màn Cài đặt thông báo riêng của app. Android không có API tự cấp
     * quyền POST_NOTIFICATIONS — bắt buộc người dùng tự bật.
     */
    @PluginMethod
    public void moCaiDatThongBao(PluginCall call) {
        try {
            Intent i = new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getContext().getPackageName())
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            // ROM không hỗ trợ ACTION_APP_NOTIFICATION_SETTINGS — rơi về Cài đặt app.
            try {
                Intent i = new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
                        .setData(android.net.Uri.parse("package:" + getContext().getPackageName()))
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
                call.resolve();
            } catch (Exception e2) {
                call.reject("KHONG_MO_DUOC_CAI_DAT");
            }
        }
    }

    /**
     * Mở màn Cài đặt hệ thống để người dùng TỰ bật.
     * ⚠️ Không có API nào tự cấp quyền này, và không nên có.
     */
    @PluginMethod
    public void moCaiDatDocThongBao(PluginCall call) {
        getContext().startActivity(DocThongBao.manCaiDat());
        call.resolve();
    }

    @PluginMethod
    public void trangThaiBanPhimKhoanDa(PluginCall call) {
        android.view.inputmethod.InputMethodManager imm =
                (android.view.inputmethod.InputMethodManager) getContext().getSystemService(android.content.Context.INPUT_METHOD_SERVICE);
        boolean bat = false;
        if (imm != null) {
            String dichVu = getContext().getPackageName() + "/" + KhoanDaKeyboardService.class.getName();
            for (android.view.inputmethod.InputMethodInfo info : imm.getEnabledInputMethodList()) {
                if (dichVu.equals(info.getId())) { bat = true; break; }
            }
        }
        JSObject r = new JSObject();
        r.put("daBat", bat);
        call.resolve(r);
    }

    @PluginMethod
    public void moCaiDatBanPhimKhoanDa(PluginCall call) {
        try {
            Intent i = new Intent(android.provider.Settings.ACTION_INPUT_METHOD_SETTINGS)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("KHONG_MO_DUOC_CAI_DAT_BAN_PHIM");
        }
    }

    @PluginMethod
    public void chonBanPhimKhoanDa(PluginCall call) {
        android.view.inputmethod.InputMethodManager imm =
                (android.view.inputmethod.InputMethodManager) getContext().getSystemService(android.content.Context.INPUT_METHOD_SERVICE);
        if (imm == null) { call.reject("KHONG_CO_BO_CHON_BAN_PHIM"); return; }
        getActivity().runOnUiThread(imm::showInputMethodPicker);
        call.resolve();
    }

    /**
     * Lấy tin mới nhất bắt được.
     *
     * ⚠️ §4.3 — TRẢ VỀ CẢ `trangThai`, KHÔNG CHỈ NỘI DUNG.
     * "Đọc được một phần", "không có nội dung", "đã bị xoá" là BA ca khác nhau,
     * và tầng web có mã riêng cho từng ca trong `unreadableInputFloor()`. Trả về
     * chuỗi rỗng rồi để tầng trên đoán là đúng con bug §4.3 mô tả.
     */
    @PluginMethod
    public void layTinMoiNhat(PluginCall call) {
        DocThongBao.Tin t = DocThongBao.moiNhat();
        JSObject r = new JSObject();
        if (t == null) {
            r.put("co", false);
            call.resolve(r);
            return;
        }
        r.put("co", true);
        r.put("tuApp", t.tuApp);
        r.put("noiDung", t.noiDung);
        r.put("trangThai", t.trangThai);   // doc_duoc | chi_doc_duoc_mot_phan_tin | ...
        r.put("luc", t.luc);
        call.resolve(r);
    }

    /**
     * ỨNG DỤNG LẠ VỪA ĐƯỢC CÀI — lấy và XOÁ bộ đệm của {@link NhanAppMoi}.
     *
     * ⚠️ LỚP NÀY KHÔNG QUYẾT ĐỊNH MỨC RỦI RO. Nó trả dữ kiện thô; bộ luật là
     * `backend/src/detect/ung-dung-la.js`, và chỉ có MỘT bản (§4.2).
     *
     * ⚠️ `installer` là `null` khi không có trình cài nào đứng tên — nghĩa là
     * app được cài bằng tệp .apk tải tay. Đó là TÍN HIỆU MẠNH NHẤT, không phải
     * một giá trị thiếu. Đừng đổi `null` thành chuỗi rỗng hay "unknown".
     */
    @PluginMethod
    public void layAppMoi(PluginCall call) {
        JSArray ds = new JSArray();
        for (NhanAppMoi.AppMoi m : NhanAppMoi.layVaXoa()) {
            JSObject o = new JSObject();
            o.put("goi", m.goi);
            o.put("tenHienThi", m.tenHienThi);
            o.put("installer", m.installer);   // null = cai bang tep .apk tai tay
            o.put("laCapNhat", m.laCapNhat);
            o.put("thoiDiem", m.luc);
            JSArray perms = new JSArray();
            if (m.quyenYeuCau != null) {
                for (String p : m.quyenYeuCau) perms.put(p);
            }
            o.put("quyenYeuCau", perms);
            o.put("docDuocQuyen", m.docDuocQuyen);
            o.put("coQuyenRuiRo", m.coQuyenRuiRo != null && !m.coQuyenRuiRo.isEmpty());
            ds.put(o);
        }
        JSObject r = new JSObject();
        r.put("danhSach", ds);
        call.resolve(r);
    }

    /** Người dùng tắt tính năng ⇒ xoá sạch bộ đệm, không giữ lại gì (§6.9). */
    @PluginMethod
    public void xoaTinDaBat(PluginCall call) {
        DocThongBao.xoaHet();
        call.resolve();
    }

    // ─────────── Popup đè màn hình ───────────

    @PluginMethod
    public void trangThaiQuyenPopup(PluginCall call) {
        JSObject r = new JSObject();
        r.put("daBat", PopupDeManHinh.daBatQuyen(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void moCaiDatPopup(PluginCall call) {
        getContext().startActivity(PopupDeManHinh.manCaiDat(getContext()));
        call.resolve();
    }

    /**
     * Hiện dải cảnh báo.
     *
     * ⚠️ BA CHUỖI ĐỀU BẮT BUỘC, và đều do tầng web truyền xuống sau khi tra
     * catalog i18n. Thiếu một chuỗi ⇒ TỪ CHỐI, không hiện. §11: thà không hiện
     * còn hơn hiện một câu do lớp native bịa ra.
     *
     * ⚠️ `nutOn` là lối ra của §4.6. Không có nó thì không được hiện popup.
     */
    @PluginMethod
    public void hienPopup(PluginCall call) {
        String tieuDe = call.getString("tieuDe");
        String nutMo = call.getString("nutMo");
        String nutOn = call.getString("nutOn");

        if (tieuDe == null || nutMo == null || nutOn == null) {
            call.reject("THIEU_CHU_HIEN_THI");
            return;
        }
        if (!PopupDeManHinh.daBatQuyen(getContext())) {
            call.reject("CHUA_BAT_QUYEN_POPUP");
            return;
        }
        call.setKeepAlive(true);
        chayTrenUi(call, "POPUP_KHONG_HIEN_DUOC", () -> {
            // Xem chú thích ở `PopupDeManHinh.hien` — bốn mã, bốn cách sửa khác nhau.
            String ma = PopupDeManHinh.hien(getContext(), tieuDe, nutMo, nutOn);
            JSObject r = new JSObject();
            r.put("ket", ma);
            call.resolve(r);
        });
    }

    /**
     * ĐẨY APP XUỐNG NỀN — ĐỂ CÁI DẢI THẬT SỰ Ở "NGOÀI APP".
     *
     * Người dùng báo 21/8/2026: "pop up vẫn chưa hiện bên ngoài". Đo lại thì
     * `addView` KHÔNG hề lỗi — dải có hiện, nhưng bác bấm nút TỪ TRONG APP,
     * nên nó vẽ đè lên chính Khoan Đã và trông hệt như một thành phần của app.
     *
     * Không thể phân biệt "đang vẽ đè toàn hệ thống" với "là một cái div"
     * nếu thứ duy nhất dưới nó là chính app đó.
     *
     * ⚠️ ĐÂY KHÔNG PHẢI HIỆU ỨNG CHO ĐẸP. Đó là sự khác nhau giữa một
     * bằng chứng và một lời tuyên bố. Bản trước của sản phẩm này từng vẽ hẳn
     * một màn hình điện thoại giả để "cho xem popup", và người dùng đã bắt
     * đúng — xem chú thích ở `FloatingQuickAccess`. Lần này dải là thật, nên
     * cách chứng minh cũng phải thật: rời app ra rồi nhìn lại.
     *
     * `moveTaskToBack(true)` đưa app xuống nền giống như bấm nút Home — không
     * đóng, không mất trạng thái, bác mở lại là về đúng chỗ cũ.
     */
    // ───── Bong bóng nổi — KHÁC dải cảnh báo, xem `BongBongNoi` ─────

    /**
     * NHỊP BẢO VỆ (23/9/2026) — tầng web trao token khi bác ĐÃ bật "cho con xem máy
     * còn được bảo vệ", và thu hồi (`bat: false`) khi bác tắt hoặc đăng xuất. Xem
     * {@link NhipBaoVe}. Địa chỉ không phải `https://` thì từ chối và xoá luôn.
     */
    @PluginMethod
    public void datNhipBaoVe(PluginCall call) {
        JSObject r = new JSObject();
        boolean bat = Boolean.TRUE.equals(call.getBoolean("bat", false));
        String token = call.getString("token");
        String duong = call.getString("duong");
        if (!bat || token == null || token.isEmpty() || duong == null || !duong.startsWith("https://")) {
            NhipBaoVe.xoa(getContext());
            r.put("ok", !bat);
            call.resolve(r);
            return;
        }
        NhipBaoVe.luu(getContext(), token, duong);
        r.put("ok", true);
        call.resolve(r);
    }

    @PluginMethod
    public void batBongBong(PluginCall call) {
        JSObject r = new JSObject();
        r.put("ket", BongBongNoi.bat(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void tatBongBong(PluginCall call) {
        BongBongNoi.tat(getContext());
        call.resolve();
    }

    @PluginMethod
    public void trangThaiBongBong(PluginCall call) {
        JSObject r = new JSObject();
        r.put("dangChay", BongBongNoi.dangChay);
        r.put("coQuyen", PopupDeManHinh.daBatQuyen(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void dayAppXuong(PluginCall call) {
        chayTrenUi(null, "KHONG_DAY_XUONG_DUOC", () -> {
            android.app.Activity a = getActivity();
            if (a != null) a.moveTaskToBack(true);
        });
        call.resolve();
    }

    @PluginMethod
    public void anPopup(PluginCall call) {
        chayTrenUi(null, "POPUP_KHONG_AN_DUOC", () -> PopupDeManHinh.an(getContext()));
        call.resolve();
    }

    // ─────────── Nghe giọng nói — §4.3 nguồn đầu vào thứ sáu ───────────

    /*
     * ══════ LƯỚI CHO MỌI VIỆC CHẠY TRÊN LUỒNG UI ══════
     *
     * ⚠️ NGOẠI LỆ NÉM TRONG `runOnUiThread` KHÔNG ĐƯỢC CAPACITOR BẮT.
     * Nó đi thẳng lên `Thread.UncaughtExceptionHandler` của Android và GIẾT APP
     * — không hộp thoại, không thông báo, màn hình văng về desktop.
     *
     * Người dùng báo 20/8/2026: "ấn vào phần ghi âm xong cấp quyền thì bị out
     * ra ngoài, cứ ấn vào voice là bị out". Đúng triệu chứng của lỗi này.
     *
     * Hai chỗ hở đo được:
     *   ① `dungNghe`   — `dungBoNghe()` và `resolve()` nằm NGOÀI khối try. Bộ nghe
     *                    đã bị huỷ hoặc tiến trình của ROM chết thì `destroy()` ném.
     *   ② `hienPopup`  — `WindowManager.addView` ném `BadTokenException` khi quyền
     *                    vẽ đè bị thu hồi giữa chừng. Hoàn toàn không có lưới.
     *
     * ⚠️ BẮT `Throwable`, KHÔNG PHẢI `Exception`. `NoSuchMethodError` và
     * `BadTokenException` đều không phải `Exception` ở mọi nhánh — và đây là
     * biên giới ngoài cùng, dưới nó không còn ai để bắt nữa.
     *
     * ⚠️ §4.3 — HUỲ LƯỢT BẰNG MỘT LỖI CÓ TÊN, ĐỪNG NUỐT IM. Nuốt xong
     * thì giao diện đứng mãi ở "Cháu đang nghe…" — đổi một cú sập lấy một
     * cú treo thì không phải là sửa.
     */
    private void chayTrenUi(PluginCall call, String maLoi, Runnable viec) {
        final android.app.Activity hoatDong = getActivity();
        if (hoatDong == null) {
            if (call != null) call.reject(maLoi);
            return;
        }
        hoatDong.runOnUiThread(() -> {
            try {
                viec.run();
            } catch (Throwable t) {
                android.util.Log.e("KhoanDa", maLoi, t);
                PluginCall dangCho = luotNghe;
                luotNghe = null;
                if (dangCho != null) dangCho.reject(maLoi);
                if (call != null && call != dangCho) {
                    try { call.reject(maLoi); } catch (Throwable bo) { /* đã trả rồi */ }
                }
            }
        });
    }

    // ─────────── Đọc to kết quả — xem `DocVanBan` ───────────

    @PluginMethod
    public void docTo(PluginCall call) {
        final String chu = call.getString("chu", "");
        final String ngonNgu = call.getString("ngonNgu", "vi-VN");
        final String giong = call.getString("giong", null);
        final Double toc = call.getDouble("tocDo");
        final float tocDo = toc == null ? DocVanBan.TOC_DO_THUONG : toc.floatValue();
        call.setKeepAlive(true);
        chayTrenUi(call, "DOC_HONG", () -> DocVanBan.doc(getContext(), chu, ngonNgu, giong, tocDo,
                new DocVanBan.KetQua() {
                    @Override public void xong() {
                        JSObject r = new JSObject();
                        r.put("xong", true);
                        call.resolve(r);
                    }
                    @Override public void hong(String ma) { call.reject(ma); }
                }));
    }

    /** Mã nội bộ của từng giọng đúng ngôn ngữ. Android không cho biết giọng thuộc miền nào. */
    @PluginMethod
    public void dsGiongDoc(PluginCall call) {
        final String ngonNgu = call.getString("ngonNgu", "vi-VN");
        chayTrenUi(call, "DOC_HONG", () -> DocVanBan.lietKeGiong(getContext(), ngonNgu, ds -> {
            JSObject r = new JSObject();
            r.put("ds", new com.getcapacitor.JSArray(ds));
            call.resolve(r);
        }));
    }

    /**
     * RUNG THEO NHỊP THỞ: 4 giây mạnh dần, 6 giây nhẹ dần (0,1 Hz), sáu nhịp rồi tự ngừng.
     * ⚠️ Máy không chỉnh được độ mạnh thì KHÔNG rung: rung bật/tắt là rung báo động, ngược với mục đích.
     */
    @PluginMethod
    public void rungTho(PluginCall call) {
        JSObject r = new JSObject();
        boolean co = false;
        try {
            android.os.Vibrator v = (android.os.Vibrator) getContext().getSystemService(android.content.Context.VIBRATOR_SERVICE);
            if (v != null) {
                v.cancel();
                if (Build.VERSION.SDK_INT >= 26 && v.hasVibrator() && v.hasAmplitudeControl()) {
                    co = true;
                    if (Boolean.TRUE.equals(call.getBoolean("bat", false))) v.vibrate(nhipTho());
                }
            }
        } catch (Exception e) { co = false; }
        r.put("coRung", co);
        call.resolve(r);
    }

    @androidx.annotation.RequiresApi(26)
    private static android.os.VibrationEffect nhipTho() {
        final int nhip = 6, len = 8, xuong = 12, buoc = 500, manh = 90;
        long[] t = new long[nhip * (len + xuong)];
        int[] a = new int[t.length];
        for (int n = 0, i = 0; n < nhip; n++) {
            for (int k = 1; k <= len; k++, i++) { t[i] = buoc; a[i] = manh * k / len; }
            for (int k = xuong - 1; k >= 0; k--, i++) { t[i] = buoc; a[i] = manh * k / xuong; }
        }
        return android.os.VibrationEffect.createWaveform(t, a, -1);
    }

    @PluginMethod
    public void dungDocTo(PluginCall call) {
        chayTrenUi(null, "DUNG_DOC_HONG", DocVanBan::dungDoc);
        call.resolve();
    }

    private SpeechRecognizer boNghe;

    /**
     * ⚠️ TRẢ VỀ CẢ LÝ DO VÀ PHIÊN BẢN ANDROID.
     * "Không nghe được" có ba nguyên nhân khác nhau và cách xử lý khác nhau.
     * Gộp thành một chữ `false` là vứt mất thông tin cần để sửa (§4.3).
     */
    @PluginMethod
    public void trangThaiBoNghe(PluginCall call) {
        String lyDo = NgheGiongNoi.lyDoKhongNghe(getContext());
        JSObject r = new JSObject();
        r.put("daCo", "CO".equals(lyDo));
        r.put("lyDo", lyDo);
        r.put("sdk", Build.VERSION.SDK_INT);
        call.resolve(r);
    }

    /**
     * Bắt đầu nghe micro. Trả về chữ + độ tin cậy, KHÔNG trả kết luận rủi ro.
     *
     * ⚠️ §4.3 — HÌNH DẠNG TRẢ VỀ PHẢI KHỚP `unreadableInputFloor()`:
     *   { vanBan, doTinCayThapNhat, ghiAmFailed, maLoi? }
     * `doTinCayThapNhat = -1` nghĩa là MÁY KHÔNG CHẤM ĐIỂM — tầng web có mã
     * riêng cho ca đó. Đừng đổi thành 1.0 cho "gọn": thiếu số đo khác đo rồi
     * thấy tốt, và đó đúng là con bug §4.3.
     *
     * ⚠️ Xin quyền micro TRƯỚC. Từ chối quyền ⇒ reject, và tầng web KHÔNG gửi
     * `ghiAm: true` — không có đầu vào thì không có gì để khai vào sàn.
     */
    @PluginMethod
    public void batDauNghe(PluginCall call) {
        if (getPermissionState("micro") != PermissionState.GRANTED) {
            requestPermissionForAlias("micro", call, "sauKhiXinMicro");
            return;
        }
        chayNghe(call);
    }

    @PermissionCallback
    private void sauKhiXinMicro(PluginCall call) {
        if (getPermissionState("micro") != PermissionState.GRANTED) {
            call.reject("CHUA_CHO_QUYEN_MICRO");
            return;
        }
        chayNghe(call);
    }

    /**
     * Lượt nghe đang treo. `dungNghe` cần nó để kết thúc sớm.
     *
     * ⚠️ ĐẶT VỀ null NGAY TRƯỚC KHI resolve, ở MỌI nhánh. Resolve hai lần thì
     * Capacitor ném lỗi, và lỗi đó nổ trong luồng UI.
     */
    private PluginCall luotNghe;

    private void chayNghe(PluginCall call) {
        String ngonNgu = call.getString("ngonNgu", "vi-VN");
        call.setKeepAlive(true);
        luotNghe = call;

        chayTrenUi(call, "NGHE_HONG", () -> {
            /*
             * ⚠️ TOÀN BỘ RUNNABLE NÀY PHẢI CÓ LƯỚI — 16/8/2026.
             *
             * `createOnDeviceSpeechRecognizer` và `startListening` đều ném được
             * (dịch vụ nghe của ROM chết, gói ngôn ngữ bị gỡ giữa chừng). Ném ở
             * đây thì `luotNghe` đã được gán nhưng KHÔNG CÓ AI GIẢI NÓ — không
             * `onResults`, không `onError`, không gì cả. Giao diện đứng ở "Cháu
             * đang nghe…" cho tới khi hạn giờ bên tầng web cắt.
             *
             * §4.3 — hỏng thì phải NÓI RA. Nuốt ngoại lệ rồi im lặng chính là
             * biến một giới hạn thành một sự im lặng.
             */
            try {
                dungBoNghe();
                boNghe = NgheGiongNoi.batDau(getContext(), ngonNgu, new NgheGiongNoi.KetQua() {
                    @Override public void xong(String vanBan, float doTinCay) {
                        if (luotNghe == null) return;   // `dungNghe` đã kết thúc rồi
                        luotNghe = null;
                        JSObject r = new JSObject();
                        r.put("vanBan", vanBan);
                        r.put("doTinCayThapNhat", doTinCay);
                        r.put("ghiAmFailed", false);
                        call.resolve(r);
                        dungBoNghe();
                    }

                    @Override public void imLang() {
                        if (luotNghe != null) notifyListeners("ngheImLang", new JSObject());
                    }

                    @Override public void hong(String maLoi) {
                        if (luotNghe == null) return;   // `dungNghe` đã kết thúc rồi
                        luotNghe = null;
                        JSObject r = new JSObject();
                        r.put("vanBan", "");
                        r.put("doTinCayThapNhat", -1f);
                        r.put("ghiAmFailed", true);
                        // maLoi null ⇒ tầng web rơi về `khong_nghe_duoc_ghi_am`.
                        // Vẫn nói ra, không im lặng.
                        if (maLoi != null) r.put("maLoi", maLoi);
                        call.resolve(r);
                        dungBoNghe();
                    }
                });
            } catch (Throwable t) {
                PluginCall dangCho = luotNghe;
                luotNghe = null;
                if (dangCho != null) {
                    JSObject r = new JSObject();
                    r.put("vanBan", "");
                    r.put("doTinCayThapNhat", -1f);
                    r.put("ghiAmFailed", true);
                    r.put("maLoi", NgheGiongNoi.CHUA_TAI_MODEL);
                    dangCho.resolve(r);
                }
                dungBoNghe();
            }
        });
    }

    /**
     * ⚠️ "DỪNG" PHẢI KẾT THÚC LƯỢT NGHE, KHÔNG CHỈ TẮT MICRO.
     *
     * ĐO ĐƯỢC 16/8/2026 — người dùng báo: "ấn vào xong nó không dừng cũng không
     * nghe thấy gì".
     *
     * Bản cũ chỉ gọi `stopListening()`. Lượt `batDauNghe` có
     * `setKeepAlive(true)`, nên nó nằm CHỜ cho tới khi `onResults` hoặc
     * `onError` tự nổ — mà `stopListening()` KHÔNG bảo đảm điều đó xảy ra.
     * Giao diện kẹt ở "Cháu đang nghe…" cho tới khi hạn giờ 2 phút bên tầng web
     * cắt, và bác thì đã bấm Dừng từ lâu.
     *
     * Nay: dừng micro RỒI tự tay kết thúc lượt đang treo, kèm phần chữ đã nghe
     * được. §4.3 — có chữ nhưng chưa hoàn chỉnh thì báo `BI_CAT`, không im
     * lặng coi như nghe xong.
     */
    @PluginMethod
    public void dungNghe(PluginCall call) {
        chayTrenUi(call, "DUNG_NGHE_HONG", () -> {
            /*
             * ⚠️ `stopListening()` PHẢI CÓ try/catch RIÊNG — LỖI ĐÃ MẮC 16/8/2026.
             *
             * Đây là bản vá thứ BA cho cùng một triệu chứng ("ấn dừng thì chả
             * dừng được"), và lần này là lỗi ở CHÍNH BẢN VÁ TRƯỚC. `stopListening()`
             * ném `IllegalStateException` khi bộ nghe chưa vào trạng thái nghe,
             * hoặc `RuntimeException` khi tiến trình bộ nghe đã chết — cả hai đều
             * xảy ra thật trên ROM phổ thông. Ném ở dòng đầu runnable nghĩa là
             * TOÀN BỘ phần resolve bên dưới không bao giờ chạy: micro không tắt,
             * lượt gọi vẫn treo, giao diện đứng ở "Cháu đang nghe…".
             *
             * Tức là bản vá trước đã dựng đúng cơ chế rồi đặt ngay trước nó một
             * dòng có thể vô hiệu hoá cả cơ chế đó.
             *
             * Bọc riêng thì dừng-micro-hỏng không còn kéo theo kết-thúc-lượt-hỏng.
             */
            try {
                if (boNghe != null) boNghe.stopListening();
            } catch (Throwable t) {
                // Bộ nghe chưa nghe, hoặc tiến trình của nó đã chết. Không sao —
                // `dungBoNghe()` bên dưới vẫn huỷ nó, và lượt vẫn được chốt.
            }

            PluginCall dangCho = luotNghe;
            luotNghe = null;
            if (dangCho != null) {
                String phan = NgheGiongNoi.phanDaNghe();
                JSObject r = new JSObject();
                r.put("vanBan", phan == null ? "" : phan);
                r.put("doTinCayThapNhat", -1f);
                // Có chữ ⇒ nghe được MỘT PHẦN. Không có ⇒ không nghe được gì.
                r.put("ghiAmFailed", true);
                r.put("maLoi", phan == null ? "KHONG_CO_TIENG_NOI" : "BI_CAT");
                dangCho.resolve(r);
            }
            dungBoNghe();
        });
        call.resolve();
    }

    /**
     * §6.9 — thả bộ nghe ngay khi xong, đừng giữ micro mở.
     *
     * ⚠️ `destroy()` CŨNG NÉM ĐƯỢC. Hàm này được gọi ngay TRƯỚC khi mở lượt mới
     * trong `chayNghe`; một lần ném ở đây là lượt nghe mới không bao giờ bắt đầu,
     * và bác chạm nút micro mà không có gì xảy ra.
     */
    private void dungBoNghe() {
        if (boNghe == null) return;
        try {
            boNghe.destroy();
        } catch (Throwable t) {
            // Tiến trình bộ nghe đã chết trước ta. Không có gì để dọn thêm.
        }
        boNghe = null;
    }

    @Override
    protected void handleOnDestroy() {
        chayTrenUi(null, "DUNG_BO_NGHE_HONG", this::dungBoNghe);
        chayTrenUi(null, "DUNG_BO_DOC_HONG", DocVanBan::dung);
        super.handleOnDestroy();
    }

    /**
     * Mở màn Cài đặt nhập liệu bằng giọng nói của hệ điều hành.
     *
     * ⚠️ VÌ SAO CẦN — NGƯỜI DÙNG BÁO 16/8/2026 "GHI ÂM KHÔNG HOẠT ĐỘNG".
     *
     * §6.9 và §12 buộc giọng nói KHÔNG rời khỏi máy, nên lớp này chỉ dùng bộ
     * nghe chạy trên máy. Hệ quả thật: máy chưa tải gói tiếng Việt ngoại tuyến
     * thì KHÔNG nghe được — và phần lớn máy Android bán ở Việt Nam chưa có gói
     * đó sẵn.
     *
     * App KHÔNG tự tải gói được: Android không có API nào cho phép. Thứ duy
     * nhất làm được là ĐƯA BÁC TỚI ĐÚNG CHỖ để tự tải. Nói "máy bác chưa có bộ
     * nghe" rồi dừng lại là bỏ bác giữa đường — §4.3 đòi nói ra giới hạn, còn
     * §6.7 đòi luôn có lối đi tiếp.
     *
     * ⚠️ MỖI ROM MỘT ĐƯỜNG KHÁC NHAU — thử lần lượt, hỏng hết thì mở Cài đặt
     * chung. Vẫn hơn là không mở gì.
     */
    @PluginMethod
    public void moCaiDatGiongNoi(PluginCall call) {
        String[] duong = {
            "com.android.settings.action.INPUT_METHOD_SETTINGS",
            android.provider.Settings.ACTION_VOICE_INPUT_SETTINGS,
            android.provider.Settings.ACTION_SETTINGS,
        };
        for (String d : duong) {
            try {
                Intent i = new Intent(d);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
                call.resolve();
                return;
            } catch (Exception e) {
                // ROM này không có màn đó — thử đường kế tiếp.
            }
        }
        call.reject("KHONG_MO_DUOC_CAI_DAT");
    }

    // ─────────── Nhận chia sẻ và lối tắt ───────────

    /**
     * ⚠️ HÀNG ĐỢI TĨNH, VÀ ĐÂY LÀ LÝ DO.
     *
     * `MainActivity.onCreate` chạy TRƯỚC khi tầng web nạp xong. Bác bấm Chia sẻ
     * → Khoan Đã: intent tới nơi trong khi WebView còn đang khởi động, nên
     * `notifyListeners` lúc đó không có ai nghe. Nội dung rơi vào hư không và
     * app mở ra một màn trống — không lỗi, không dấu vết.
     *
     * Nên intent được GIỮ LẠI cho tới khi tầng web chủ động tới lấy.
     */
    private static NhanChiaSe.KetQua dangCho;

    static void nhanIntent(Intent intent) {
        // Không dùng ContentResolver ở đây được vì đây là hàm tĩnh — giữ Intent
        // lại, bóc nội dung lúc tầng web hỏi (khi đó đã có context).
        intentDangCho = intent;
    }

    private static Intent intentDangCho;

    /**
     * Tầng web hỏi: "có gì mới không?"
     *
     * ⚠️ LẤY MỘT LẦN RỒI XOÁ. Không xoá thì mỗi lần app quay lại tiền cảnh,
     * cùng một ảnh chụp màn hình lại được kiểm lại — bác thấy kết quả cũ hiện
     * ra và tưởng có tin nhắn mới.
     */
    @PluginMethod
    public void layNoiDungChiaSe(PluginCall call) {
        JSObject r = new JSObject();
        Intent i = intentDangCho;
        intentDangCho = null;

        NhanChiaSe.KetQua k = i == null ? dangCho
                : NhanChiaSe.boc(i, getContext().getContentResolver());
        dangCho = null;

        if (k == null) {
            r.put("co", false);
            call.resolve(r);
            return;
        }
        r.put("co", true);
        if (k.vanBan != null) r.put("vanBan", k.vanBan);
        if (k.anh != null) r.put("anh", k.anh);
        if (k.dauTep != null) { r.put("dauTep", k.dauTep); r.put("rong", k.rong); r.put("cao", k.cao); }
        if (k.loiTat != null) r.put("loiTat", k.loiTat);
        if (k.riskFlags != null && !k.riskFlags.isEmpty()) {
            JSArray rf = new JSArray();
            for (String f : k.riskFlags) rf.put(f);
            r.put("riskFlags", rf);
        }
        if (k.tuChup) r.put("tuChup", true);
        if (k.tuDoc) { r.put("tuChay", true); r.put("tuDoc", true); }
        // §4.3 — ca hỏng có mã riêng, KHÔNG im lặng.
        if (k.maLoi != null) r.put("maLoi", k.maLoi);
        call.resolve(r);
    }

    // ─────────── Nhắc trong 72 giờ sau sự cố ───────────

    /**
     * ⚠️ NẠP CHỮ VÀ HẸN TRONG CÙNG MỘT LƯỢT — xem `NhacTheoDoi72Gio`.
     *
     * Lời nhắc tới khi app đã đóng, nên chữ phải nằm sẵn trong SharedPreferences,
     * đã qua catalog i18n ở tầng web. Thiếu chữ, hoặc số câu không khớp số mốc,
     * thì TỪ CHỐI — không hẹn một lời nhắc sẽ hiện ra trống hay lệch mốc.
     */
    @PluginMethod
    public void henNhacTheoDoi72Gio(PluginCall call) {
        Double batDau = call.getDouble("batDau");
        String tieuDe = call.getString("tieuDe");
        String noiDungJson = call.getString("noiDungJson");
        if (batDau == null || batDau <= 0 || tieuDe == null || noiDungJson == null) {
            call.reject("THIEU_DU_LIEU");
            return;
        }
        try {
            if (new org.json.JSONArray(noiDungJson).length() != NhacTheoDoi72Gio.MOC_GIO.length) {
                call.reject("SAI_SO_MOC");
                return;
            }
        } catch (JSONException e) {
            call.reject("NOI_DUNG_HONG");
            return;
        }
        getContext().getSharedPreferences(NhacTheoDoi72Gio.KHO, android.content.Context.MODE_PRIVATE)
                .edit()
                .putLong(NhacTheoDoi72Gio.KHOA_BAT_DAU, batDau.longValue())
                .putString(NhacTheoDoi72Gio.KHOA_TIEU_DE, tieuDe)
                .putString(NhacTheoDoi72Gio.KHOA_NOI_DUNG, noiDungJson)
                .apply();
        JSObject r = new JSObject();
        r.put("soMocDaHen", NhacTheoDoi72Gio.henLich(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void huyNhacTheoDoi72Gio(PluginCall call) {
        NhacTheoDoi72Gio.huy(getContext());
        call.resolve();
    }

    // ─────────── Nhắc cuộc gọi dài ───────────

    /**
     * ⚠️ NẠP CHỮ XUỐNG TRƯỚC, RỒI MỚI BẬT — §11.
     *
     * Service chạy khi app đã đóng, nên lúc cần hiện lời nhắc thì không còn
     * tầng web nào để hỏi chữ. Chữ phải nằm sẵn trong SharedPreferences, đã
     * qua catalog i18n. Thiếu chữ thì `TheoDoiCuocGoi.nhac()` KHÔNG hiện gì —
     * thà im còn hơn hiện một câu lớp Java tự nghĩ ra.
     *
     * ⚠️ NẠP LẠI MỖI LẦN BẬT, VÀ MỖI LẦN ĐỔI NGÔN NGỮ. Không nạp lại thì bác
     * chuyển sang tiếng Anh mà lời nhắc vẫn ra tiếng Việt — nửa app một thứ
     * tiếng là đúng thứ §4.1 cấm.
     */
    @PluginMethod
    public void napChuCuocGoi(PluginCall call) {
        String tieuDe = call.getString("tieuDe");
        String noiDung = call.getString("noiDung");
        String nutMo = call.getString("nutMo");
        String nutOn = call.getString("nutOn");
        if (tieuDe == null || noiDung == null || nutMo == null || nutOn == null) {
            call.reject("THIEU_CHU_HIEN_THI");
            return;
        }
        int phut = call.getInt("phut", TheoDoiCuocGoi.PHUT_MAC_DINH);
        getContext().getSharedPreferences(TheoDoiCuocGoi.KHO, android.content.Context.MODE_PRIVATE)
                .edit()
                .putString(TheoDoiCuocGoi.KHOA_TIEU_DE, tieuDe)
                .putString(TheoDoiCuocGoi.KHOA_NOI_DUNG, noiDung)
                .putString(TheoDoiCuocGoi.KHOA_NUT_MO, nutMo)
                .putString(TheoDoiCuocGoi.KHOA_NUT_ON, nutOn)
                .putInt(TheoDoiCuocGoi.KHOA_PHUT, phut < 5 ? TheoDoiCuocGoi.PHUT_MAC_DINH : phut)
                .apply();
        call.resolve();
    }

    @PluginMethod
    public void trangThaiTheoDoiCuocGoi(PluginCall call) {
        JSObject r = new JSObject();
        boolean coQuyen = getPermissionState("cuocGoi") == PermissionState.GRANTED;
        boolean dangBat = getContext()
                .getSharedPreferences(TheoDoiCuocGoi.KHO, android.content.Context.MODE_PRIVATE)
                .getBoolean(TheoDoiCuocGoi.KHOA_BAT, false);
        r.put("coQuyen", coQuyen);

        /*
         * ⚠️ BẢO ĐẢM SERVICE ĐANG CHẠY, ĐỪNG CHỈ ĐỌC CỜ — LỖ HỔNG ĐO ĐƯỢC 19/8/2026.
         *
         * Cờ trong SharedPreferences nói "bác đã chọn bật". Nó KHÔNG nói service
         * có đang sống hay không, và hai thứ đó lệch nhau rất dễ:
         *   · ROM dọn nền và Android chưa kịp dựng lại theo START_STICKY;
         *   · người dùng buộc dừng app trong Cài đặt;
         *   · máy vừa khởi động lại mà broadcast bị ROM chặn.
         *
         * Bản trước chỉ đọc cờ, nên công tắc hiện XANH trong khi không có gì
         * trông chừng cuộc gọi cả — đúng dạng §4.3 tệ nhất: khai một thứ đang
         * chạy trong khi nó đã chết, và bác chỉ phát hiện lúc cần tới nó.
         *
         * `startForegroundService` là idempotent: gọi khi service đã chạy chỉ
         * kích hoạt `onStartCommand`, không dựng lại gì. Nên mỗi lần giao diện
         * hỏi trạng thái cũng là một lần dựng lại nếu nó đã chết.
         */
        if (dangBat && coQuyen) {
            try {
                TheoDoiCuocGoi.bat(getContext());
            } catch (Throwable t) {
                // ROM chặn khởi động từ nền. Giao diện vẫn nói "đang bật" theo
                // lựa chọn của bác; lần bác mở app tới nó sẽ thử lại.
            }
        }

        /*
         * ⚠️ `dangBat` PHẢI KÈM `coQuyen`. Quyền bị thu hồi trong Cài đặt thì
         * service tự dừng, mà cờ trong kho có thể còn `true` một lúc. Trả cả
         * hai để giao diện nói được "bác đã bật, nhưng máy vừa rút quyền" thay
         * vì im lặng gạt công tắc về tắt (§4.3).
         */
        r.put("dangBat", dangBat && coQuyen);
        call.resolve(r);
    }

    @PluginMethod
    public void datTheoDoiCuocGoi(PluginCall call) {
        boolean muonBat = Boolean.TRUE.equals(call.getBoolean("bat", false));
        if (!muonBat) {
            getContext().getSharedPreferences(TheoDoiCuocGoi.KHO, android.content.Context.MODE_PRIVATE)
                    .edit().putBoolean(TheoDoiCuocGoi.KHOA_BAT, false).apply();
            TheoDoiCuocGoi.tat(getContext());
            JSObject r = new JSObject();
            r.put("dangBat", false);
            call.resolve(r);
            return;
        }
        if (getPermissionState("cuocGoi") != PermissionState.GRANTED) {
            requestPermissionForAlias("cuocGoi", call, "sauKhiXinCuocGoi");
            return;
        }
        batTheoDoi(call);
    }

    // ─────────── Gọi thẳng một chạm (Phần 4, 23/9/2026) ───────────

    /**
     * Gọi số bác ĐÃ LƯU, khi bác bấm. Có quyền CALL_PHONE ⇒ đổ chuông ngay
     * (ACTION_CALL). Chưa có ⇒ mở bàn phím quay số như cũ (ACTION_DIAL) — nút
     * không bao giờ "chết" vì thiếu quyền.
     * ⚠️ Không có đường nào gọi mà không qua một cú bấm (§12).
     */
    @PluginMethod
    public void goiThang(PluginCall call) {
        String so = call.getString("so", "");
        String sach = so == null ? "" : so.replaceAll("[^0-9+]", "");
        if (sach.isEmpty()) { call.reject("THIEU_SO"); return; }
        boolean coQuyen = getPermissionState("goiDien") == PermissionState.GRANTED;
        try {
            Intent i = new Intent(coQuyen ? Intent.ACTION_CALL : Intent.ACTION_DIAL,
                    android.net.Uri.parse("tel:" + sach)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            JSObject r = new JSObject();
            r.put("cach", coQuyen ? "goi_thang" : "mo_ban_phim");
            call.resolve(r);
        } catch (Exception e) {
            call.reject("KHONG_GOI_DUOC");
        }
    }

    /** Bảng chia sẻ của Android: bác tự chọn người nhận và tự bấm gửi. App không biết kết quả. */
    @PluginMethod
    public void moBangChiaSe(PluginCall call) {
        String chu = call.getString("chu", "");
        if (chu == null || chu.trim().isEmpty()) { call.reject("THIEU_CHU"); return; }
        try {
            Intent gui = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, chu);
            getContext().startActivity(Intent.createChooser(gui, null).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            call.resolve();
        } catch (Exception e) {
            call.reject("KHONG_MO_DUOC");
        }
    }

    @PluginMethod
    public void xinQuyenGoiThang(PluginCall call) {
        if (getPermissionState("goiDien") == PermissionState.GRANTED) {
            JSObject r = new JSObject();
            r.put("daCo", true);
            call.resolve(r);
            return;
        }
        requestPermissionForAlias("goiDien", call, "sauKhiXinGoiThang");
    }

    @PermissionCallback
    private void sauKhiXinGoiThang(PluginCall call) {
        // Từ chối là kết quả hợp lệ (§4.3) — nút gọi vẫn chạy bằng bàn phím quay số.
        JSObject r = new JSObject();
        r.put("daCo", getPermissionState("goiDien") == PermissionState.GRANTED);
        call.resolve(r);
    }

    @PermissionCallback
    private void sauKhiXinCuocGoi(PluginCall call) {
        if (getPermissionState("cuocGoi") != PermissionState.GRANTED) {
            // Từ chối là kết quả hợp lệ, không phải lỗi (§4.3).
            JSObject r = new JSObject();
            r.put("dangBat", false);
            r.put("maLoi", "CHUA_CO_QUYEN_CUOC_GOI");
            call.resolve(r);
            return;
        }
        batTheoDoi(call);
    }

    private void batTheoDoi(PluginCall call) {
        JSObject r = new JSObject();
        try {
            getContext().getSharedPreferences(TheoDoiCuocGoi.KHO, android.content.Context.MODE_PRIVATE)
                    .edit().putBoolean(TheoDoiCuocGoi.KHOA_BAT, true).apply();
            TheoDoiCuocGoi.bat(getContext());
            r.put("dangBat", true);
        } catch (Throwable t) {
            /*
             * ⚠️ ROM CÓ THỂ TỪ CHỐI KHỞI ĐỘNG FOREGROUND SERVICE — nhất là khi
             * app đang ở nền, hoặc trên máy có trình quản lý pin của hãng. Nói
             * ra, đừng để công tắc sáng lên trong khi không có gì chạy.
             */
            getContext().getSharedPreferences(TheoDoiCuocGoi.KHO, android.content.Context.MODE_PRIVATE)
                    .edit().putBoolean(TheoDoiCuocGoi.KHOA_BAT, false).apply();
            r.put("dangBat", false);
            r.put("maLoi", "KHONG_KHOI_DONG_DUOC");
        }
        call.resolve(r);
    }

    // ─────────── Trạng thái máy — nguồn đầu vào thứ tư (§4.3) ───────────

    /**
     * Máy có ứng dụng nào đang xem và bấm được thay bác không.
     *
     * ⚠️ TRẢ CẢ `docDuoc`. Danh sách rỗng có hai nghĩa hoàn toàn khác nhau:
     * "đã xem, không có gì" và "không xem được". Tầng web có nhánh riêng cho ca
     * thứ hai và đẩy nó vào `chuaKiem`.
     */
    @PluginMethod
    public void trangThaiMay(PluginCall call) {
        try {
            call.resolve(JSObject.fromJSONObject(KiemTraMay.doc(getContext())));
        } catch (JSONException e) {
            /*
             * ⚠️ HỎNG THÌ TRẢ VỀ `docDuoc: false`, ĐỪNG `reject`.
             * `reject` làm tầng web rơi vào nhánh catch chung và mất mã lý do —
             * lúc đó nó không phân biệt được "máy không có gì" với "không đọc
             * được", tức là mất đúng thứ §4.3 sinh ra để giữ.
             */
            JSObject r = new JSObject();
            r.put("docDuoc", false);
            r.put("dichVuTroNang", new JSArray());
            call.resolve(r);
        }
    }

    @PluginMethod
    public void moCaiDatNguonLa(PluginCall call) {
        try {
            getContext().startActivity(KiemTraMay.manNguonLa());
            call.resolve();
        } catch (Exception e) {
            call.reject("KHONG_MO_DUOC_CAI_DAT");
        }
    }

    /** Mở Cài đặt mạng để bác tự đặt "DNS riêng tư". App không đọc, không đổi thiết lập đó. */
    @PluginMethod
    public void moCaiDatMang(PluginCall call) {
        try {
            getContext().startActivity(new Intent(android.provider.Settings.ACTION_WIRELESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            call.resolve();
        } catch (Exception e) {
            call.reject("KHONG_MO_DUOC_CAI_DAT");
        }
    }

    /** Mở màn Cài đặt trợ năng để bác tự tắt ứng dụng lạ. */
    @PluginMethod
    public void moCaiDatTroNang(PluginCall call) {
        try {
            getContext().startActivity(KiemTraMay.manCaiDat());
            call.resolve();
        } catch (Exception e) {
            call.reject("KHONG_MO_DUOC_CAI_DAT");
        }
    }

    // ─────────── Cảnh báo heads-up khi mức CAO ───────────

    /**
     * ⚠️ HAI HÀM NÀY TỪNG KHÔNG TỒN TẠI, VÀ ĐÓ LÀ MỘT LỖI §4.3 — vá 19/8/2026.
     *
     * `ThongBaoCanhBao.java` đã được viết đầy đủ (163 dòng, có cả đọc lại
     * `getActiveNotifications()` để không tin `notify()`), `native.ts` đã khai
     * `hienCanhBaoHeadsUp` trong giao diện cầu nối, và tầng web đã gọi nó khi
     * mức là CAO. Chỉ thiếu đúng cái mắt xích ở giữa: plugin không có method
     * mang tên đó.
     *
     * Hệ quả KHÔNG PHẢI một lỗi hiện ra màn hình. Capacitor reject với
     * "not implemented", `native.ts` bắt bằng `catch { return false }`, và
     * `false` ở đó có nghĩa "ROM chặn mất rồi". Tức là toàn bộ tính năng cảnh
     * báo lúc app ở nền đã KHÔNG CHẠY từ đầu, và hệ thống thì báo cáo lại đúng
     * cái nghĩa "máy bác chặn" — đổ cho thiết bị một thứ do mình thiếu.
     *
     * Đây đúng dạng lỗi §4.3 mô tả: KHÔNG LÀM ĐƯỢC bị trình bày thành ĐÃ LÀM,
     * KHÔNG THẤY GÌ. Bác tin rằng lúc bị gọi thúc mà app đang ở nền thì vẫn có
     * một tiếng chuông cảnh báo — và lúc cần thì không có.
     *
     * ⚠️ CHỮ VẪN DO TẦNG WEB TRUYỀN XUỐNG (§11). Thiếu chữ ⇒ TỪ CHỐI, không tự
     * bịa. Thà không hiện còn hơn hiện một câu lớp native tự nghĩ ra.
     */
    @PluginMethod
    public void hienCanhBaoHeadsUp(PluginCall call) {
        String tieuDe = call.getString("tieuDe");
        String noiDung = call.getString("noiDung");

        if (tieuDe == null || noiDung == null) {
            call.reject("THIEU_CHU_HIEN_THI");
            return;
        }

        /*
         * ⚠️ TRẢ VỀ `daHien` THẬT, KHÔNG PHẢI "ĐÃ GỬI XONG".
         * `ThongBaoCanhBao.hien()` đọc lại `getActiveNotifications()` sau khi
         * gửi, vì trên ROM Xiaomi/Oppo/Vivo thì `areNotificationsEnabled()` vẫn
         * báo bật trong khi tầng chặn riêng của hãng đã nuốt mất thông báo.
         * Giữ nguyên giá trị đó lên tầng web — đừng "làm gọn" thành true.
         */
        boolean daHien = ThongBaoCanhBao.hien(getContext(), tieuDe, noiDung);
        JSObject r = new JSObject();
        r.put("daHien", daHien);
        call.resolve(r);
    }

    @PluginMethod
    public void anCanhBaoHeadsUp(PluginCall call) {
        ThongBaoCanhBao.an(getContext());
        call.resolve();
    }

    // ─────────── Kênh thông báo ───────────

    /**
     * ⚠️ CẢNH BÁO LÊN ĐẦU DANH SÁCH CẦN ĐÚNG BA THỨ, THIẾU MỘT LÀ HỎNG IM LẶNG.
     *
     * ① KÊNH `IMPORTANCE_HIGH`. Android 8+ bỏ qua `setPriority` của từng thông
     *    báo; mức nằm ở KÊNH. Kênh mức thấp thì thông báo nằm im dưới đáy.
     *
     * ② KÊNH KHÔNG SỬA ĐƯỢC SAU KHI TẠO. Tạo nhầm mức thấp một lần là nhầm
     *    vĩnh viễn — đổi mã cũng vô ích, phải đổi TÊN KÊNH hoặc gỡ cài app.
     *    Vì vậy tên kênh mang hậu tố phiên bản.
     *
     * ③ `POST_NOTIFICATIONS` phải được cấp (Android 13+). Chưa cấp thì mọi lượt
     *    gửi đều "thành công" mà không có gì hiện ra.
     *
     * ⚠️ CHỈ DÙNG KÊNH NÀY CHO MỨC `CAO`. Đưa mọi kết quả lên đầu danh sách là
     * dạy người dùng vuốt bỏ chúng, rồi lần CAO thật họ cũng vuốt bỏ nốt (§4.6).
     */
    private static final String KENH_CANH_BAO = "khoanda_canh_bao_v1";

    /**
     * Bật/tắt dòng thông báo thường trực.
     *
     * ⚠️ TRẢ VỀ TRẠNG THÁI THẬT, không phải thứ vừa được yêu cầu. Chưa có
     * quyền POST_NOTIFICATIONS (Android 13+) thì gửi thất bại — công tắc phải
     * ở lại vị trí cũ và giao diện phải nói ra, không tự bật rồi im lặng.
     */
    @PluginMethod
    public void datThongBaoThuongTruc(PluginCall call) {
        boolean muonBat = Boolean.TRUE.equals(call.getBoolean("bat", false));
        if (!muonBat) {
            ThongBaoThuongTruc.tat(getContext());
            JSObject r = new JSObject();
            r.put("dangBat", false);
            call.resolve(r);
            return;
        }

        /*
         * ⚠️ XIN QUYỀN TRƯỚC, ĐỪNG GỬI RỒI MỚI ĐOÁN — 16/8/2026.
         *
         * Bản trước gọi thẳng `ThongBaoThuongTruc.bat()` rồi bắt `SecurityException`
         * để biết là thiếu quyền. Nhưng `notify()` KHÔNG ném khi thiếu
         * `POST_NOTIFICATIONS` — nó trả về bình thường và không hiện gì. Nên
         * nhánh bắt lỗi đó chưa bao giờ chạy, và công tắc luôn báo "đã bật".
         *
         * Nay: máy Android 13+ mà chưa có quyền thì HIỆN HỘP XIN QUYỀN của hệ
         * điều hành. Bác bấm Cho phép là xong ngay tại chỗ — không phải đi vào
         * Cài đặt tìm đường (§6.7 — nói ra giới hạn thì phải kèm lối đi tiếp).
         */
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && getPermissionState("thongBao") != PermissionState.GRANTED) {
            requestPermissionForAlias("thongBao", call, "sauKhiXinThongBao");
            return;
        }
        batThongBao(call);
    }

    @PermissionCallback
    private void sauKhiXinThongBao(PluginCall call) {
        /*
         * ⚠️ TỪ CHỐI QUYỀN LÀ MỘT KẾT QUẢ HỢP LỆ, KHÔNG PHẢI MỘT LỖI.
         * Trả về `dangBat: false` kèm mã, để công tắc ở lại vị trí TẮT và màn
         * Cài đặt nói ra vì sao (§4.3). Không `reject` — reject làm tầng web rơi
         * vào nhánh catch chung và mất mã lý do.
         */
        if (getPermissionState("thongBao") != PermissionState.GRANTED) {
            JSObject r = new JSObject();
            r.put("dangBat", false);
            r.put("maLoi", "CHUA_CO_QUYEN_THONG_BAO");
            call.resolve(r);
            return;
        }
        batThongBao(call);
    }

    private void batThongBao(PluginCall call) {
        boolean xong = ThongBaoThuongTruc.bat(getContext());
        JSObject r = new JSObject();
        r.put("dangBat", xong);
        if (!xong) r.put("maLoi", "CHUA_CO_QUYEN_THONG_BAO");
        call.resolve(r);
    }

    /**
     * LỐI TẮT CÓ ĐANG NẰM TRÊN THANH THẬT KHÔNG — hỏi Android, đừng hỏi localStorage.
     *
     * ⚠️ TRẢ VỀ HAI GIÁ TRỊ, VÀ KHOẢNG CÁCH GIỮA CHÚNG MỚI LÀ THỨ ĐÁNG NÓI.
     *
     *   `daChon`   — bác đã bật công tắc này (lưu ở SharedPreferences, sống qua
     *                khởi động máy và qua cập nhật app).
     *   `dangHien` — nó có THẬT SỰ nằm trên thanh thông báo lúc này không.
     *
     * Hai giá trị này lệch nhau được, và mỗi lần lệch đều có nghĩa: người dùng
     * đã tắt thông báo của app trong Cài đặt, ROM chặn ở tầng riêng của hãng,
     * hoặc kênh bị hạ mức. Gộp thành một `boolean` là vứt mất đúng thông tin
     * cần để nói thật với bác (§4.3) — và tầng web sẽ lại quay về đoán.
     *
     * ⚠️ ĐÂY LÀ THỨ CHỮA CON BUG "CÔNG TẮC XANH MÀ THANH TRỐNG". Trước đây tầng
     * web chỉ đọc localStorage, mà localStorage không biết gì về những chuyện
     * xảy ra bên ngoài WebView.
     */
    @PluginMethod
    public void trangThaiThongBaoThuongTruc(PluginCall call) {
        JSObject r = new JSObject();
        r.put("daChon", ThongBaoThuongTruc.daChonBat(getContext()));
        r.put("dangHien", ThongBaoThuongTruc.dangHien(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void dungKenhCanhBao(PluginCall call) {
        JSObject r = new JSObject();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = getContext().getSystemService(NotificationManager.class);
            NotificationChannel kenh = new NotificationChannel(
                    KENH_CANH_BAO,
                    getContext().getString(R.string.kenh_canh_bao_ten),
                    NotificationManager.IMPORTANCE_HIGH);
            kenh.setDescription(getContext().getString(R.string.kenh_canh_bao_mo_ta));
            kenh.enableVibration(true);
            // Hiện đè lên màn hình đang dùng, không chỉ nằm trong ngăn kéo.
            kenh.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(kenh);

            NotificationChannel daCo = nm.getNotificationChannel(KENH_CANH_BAO);
            /*
             * ⚠️ ĐỌC LẠI MỨC THẬT, ĐỪNG TIN LÀ ĐÃ ĐẶT XONG.
             * Người dùng có thể đã hạ mức kênh trong Cài đặt, và app KHÔNG nâng
             * lại được. Tầng web cần biết để nói thật: "cảnh báo sẽ không hiện
             * lên đầu" — chứ không im lặng rồi để bác tưởng mình được bảo vệ.
             */
            r.put("mucThat", daCo == null ? -1 : daCo.getImportance());
            r.put("dungMuc", daCo != null && daCo.getImportance() >= NotificationManager.IMPORTANCE_HIGH);
        } else {
            r.put("mucThat", -1);
            r.put("dungMuc", true);   // trước Android 8 mức nằm ở từng thông báo
        }
        r.put("kenh", KENH_CANH_BAO);
        call.resolve(r);
    }

    // ─────────── Nhắn SMS cho con (3/10/2026) ───────────

    @PluginMethod
    public void trangThaiQuyenGuiSms(PluginCall call) {
        JSObject r = new JSObject();
        r.put("daCo", getPermissionState("guiSms") == PermissionState.GRANTED);
        call.resolve(r);
    }

    @PluginMethod
    public void xinQuyenGuiSms(PluginCall call) {
        if (getPermissionState("guiSms") == PermissionState.GRANTED) {
            JSObject r = new JSObject();
            r.put("daCo", true);
            call.resolve(r);
            return;
        }
        requestPermissionForAlias("guiSms", call, "sauKhiXinGuiSms");
    }

    @PermissionCallback
    private void sauKhiXinGuiSms(PluginCall call) {
        // Từ chối là kết quả hợp lệ (§4.3): thông báo đẩy vẫn chạy, chỉ không có đường SMS dự phòng.
        JSObject r = new JSObject();
        r.put("daCo", getPermissionState("guiSms") == PermissionState.GRANTED);
        call.resolve(r);
    }

    /**
     * Gửi MỘT tin SMS tới số bác ĐÃ LƯU làm người thân. Chữ do tầng web soạn (đã qua catalog,
     * chỉ có tên và mức, KHÔNG có nội dung tin nhắn bác nhận) — lớp này không soạn câu (§11).
     *
     * ⚠️ TRẢ LỜI THẬT, KHÔNG PHẢI LỜI HỨA (§4.3, §11):
     *   da_gui         — modem báo RESULT_OK cho MỌI phần của tin. KHÔNG có nghĩa con đã đọc.
     *   loi_gui        — có phần bị từ chối (hết tiền, không SIM, chế độ máy bay…).
     *   khong_xac_nhan — hết 20 giây mà hệ điều hành chưa báo gì.
     *   khong_co_quyen — chưa cho phép SEND_SMS.
     * Một tin SMS "gửi xong" mà modem chưa xác nhận thì phải nói là chưa xác nhận.
     *
     * ⚠️ KHÔNG CÓ ĐƯỜNG NÀO TỰ GỬI NẾU TẦNG WEB KHÔNG GỌI. Tầng web chỉ gọi khi CHÍNH bác đã bật
     * "nhắn SMS cho con" (mặc định tắt, §12), và có trần số tin mỗi giờ.
     */
    @PluginMethod
    public void guiSms(final PluginCall call) {
        String so = call.getString("so", "");
        String sach = so == null ? "" : so.replaceAll("[^0-9+]", "");
        String noiDung = call.getString("noiDung", "");
        if (sach.length() < 8 || sach.length() > 16) { call.reject("SO_KHONG_HOP_LE"); return; }
        if (noiDung == null || noiDung.trim().isEmpty() || noiDung.length() > 480) { call.reject("NOI_DUNG_KHONG_HOP_LE"); return; }
        if (getPermissionState("guiSms") != PermissionState.GRANTED) {
            JSObject r = new JSObject();
            r.put("ketQua", "khong_co_quyen");
            call.resolve(r);
            return;
        }

        final android.content.Context ctx = getContext().getApplicationContext();
        final String hanhDong = ctx.getPackageName() + ".SMS_DA_GUI." + System.nanoTime();
        try {
            final android.telephony.SmsManager sms = Build.VERSION.SDK_INT >= 31
                    ? ctx.getSystemService(android.telephony.SmsManager.class)
                    : android.telephony.SmsManager.getDefault();
            final java.util.ArrayList<String> phan = sms.divideMessage(noiDung);
            final int tong = phan.size();
            final int[] daNhan = { 0 };
            final boolean[] coLoi = { false };
            final boolean[] xong = { false };
            final android.os.Handler h = new android.os.Handler(android.os.Looper.getMainLooper());
            final android.content.BroadcastReceiver[] nguoiNhan = { null };

            final java.util.concurrent.atomic.AtomicReference<Runnable> hetGio = new java.util.concurrent.atomic.AtomicReference<>();

            nguoiNhan[0] = new android.content.BroadcastReceiver() {
                @Override public void onReceive(android.content.Context c, Intent i) {
                    if (xong[0]) return;
                    daNhan[0] += 1;
                    if (getResultCode() != android.app.Activity.RESULT_OK) coLoi[0] = true;
                    if (daNhan[0] >= tong || coLoi[0]) {
                        xong[0] = true;
                        h.removeCallbacks(hetGio.get());
                        try { ctx.unregisterReceiver(nguoiNhan[0]); } catch (Exception ignored) { }
                        JSObject r = new JSObject();
                        r.put("ketQua", coLoi[0] ? "loi_gui" : "da_gui");
                        call.resolve(r);
                    }
                }
            };
            hetGio.set(new Runnable() {
                @Override public void run() {
                    if (xong[0]) return;
                    xong[0] = true;
                    try { ctx.unregisterReceiver(nguoiNhan[0]); } catch (Exception ignored) { }
                    JSObject r = new JSObject();
                    r.put("ketQua", "khong_xac_nhan");
                    call.resolve(r);
                }
            });

            android.content.IntentFilter loc = new android.content.IntentFilter(hanhDong);
            if (Build.VERSION.SDK_INT >= 33) {
                ctx.registerReceiver(nguoiNhan[0], loc, android.content.Context.RECEIVER_NOT_EXPORTED);
            } else {
                ctx.registerReceiver(nguoiNhan[0], loc);
            }

            final int co = Build.VERSION.SDK_INT >= 23 ? android.app.PendingIntent.FLAG_IMMUTABLE : 0;
            java.util.ArrayList<android.app.PendingIntent> daGui = new java.util.ArrayList<>();
            for (int i = 0; i < tong; i++) {
                daGui.add(android.app.PendingIntent.getBroadcast(ctx, i,
                        new Intent(hanhDong).setPackage(ctx.getPackageName()), co));
            }
            h.postDelayed(hetGio.get(), 20000);
            if (tong == 1) {
                sms.sendTextMessage(sach, null, noiDung, daGui.get(0), null);
            } else {
                sms.sendMultipartTextMessage(sach, null, phan, daGui, null);
            }
        } catch (Exception e) {
            JSObject r = new JSObject();
            r.put("ketQua", "loi_gui");
            call.resolve(r);
        }
    }

    // ─────────── Trạng thái app Tin nhắn mặc định (Hướng A Play Store) ───────────

    @PluginMethod
    public void trangThaiAppTinNhanMacDinh(PluginCall call) {
        String pkg = DocThongBao.appTinNhanMacDinh(getContext());
        boolean docTb = DocThongBao.daBatQuyen(getContext());
        boolean tbHeThong = DocThongBao.thongBaoHeThongDangBat(getContext());
        JSObject r = new JSObject();
        r.put("goiSmsMacDinh", pkg);
        r.put("daBatDocThongBao", docTb);
        r.put("daBatThongBaoHeThong", tbHeThong);
        r.put("hoTroSmsQuaThongBao", pkg != null && docTb && tbHeThong);
        call.resolve(r);
    }

    // ─────────── UsageStatsManager (F3 Co-Pilot) & NFC (F1) ───────────

    @PluginMethod
    public void trangThaiQuyenUsageStats(PluginCall call) {
        JSObject r = new JSObject();
        r.put("daBat", GiamSatUngDung.daBatQuyen(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void moCaiDatUsageStats(PluginCall call) {
        try {
            getContext().startActivity(GiamSatUngDung.manCaiDat());
            call.resolve();
        } catch (Exception e) {
            call.reject("KHONG_MO_DUOC_CAI_DAT");
        }
    }

    @PluginMethod
    public void kiemTraNfc(PluginCall call) {
        boolean[] kq = GiamSatUngDung.kiemTraNfc(getContext());
        JSObject r = new JSObject();
        r.put("hoTro", kq[0]);
        r.put("dangBat", kq[1]);
        call.resolve(r);
    }

    // ─────────── On-device OCR offline (ML Kit Text Recognition) ───────────

    @PluginMethod
    public void ocrAnh(final PluginCall call) {
        String anh = call.getString("anh");
        if (anh == null || anh.isEmpty()) {
            JSObject r = new JSObject();
            r.put("docDuoc", false);
            r.put("vanBan", "");
            r.put("dangKiem", false);
            r.put("coTinHieuTien", false);
            r.put("maLoi", "THIEU_ANH");
            call.resolve(r);
            return;
        }
        call.setKeepAlive(true);
        final boolean canBoCuc = Boolean.TRUE.equals(call.getBoolean("boCuc", false));
        OcrTaiMay.nhanDienTuDataUri(anh, new OcrTaiMay.KetQua() {
            private String boCuc;
            @Override public void boCuc(String json) { boCuc = json; }

            @Override
            public void xong(String vanBan, boolean dangKiem, boolean coTinHieuTien) {
                JSObject r = new JSObject();
                r.put("docDuoc", true);
                if (canBoCuc && boCuc != null) r.put("boCuc", boCuc);
                r.put("vanBan", vanBan);
                r.put("dangKiem", dangKiem);
                r.put("coTinHieuTien", coTinHieuTien);
                call.resolve(r);
            }

            @Override
            public void hong(String maLoi) {
                JSObject r = new JSObject();
                r.put("docDuoc", false);
                r.put("vanBan", "");
                r.put("dangKiem", false);
                r.put("coTinHieuTien", false);
                r.put("maLoi", maLoi);
                call.resolve(r);
            }
        });
    }

    // ─────────── Local DNS VPN (chỉ lọc truy vấn tên miền cục bộ) ───────────

    @PluginMethod
    public void trangThaiVpnDns(PluginCall call) {
        JSObject r = new JSObject();
        r.put("dangChay", VpnLocDns.dangChay.get());
        r.put("daCapQuyen", VpnLocDns.daCapQuyen(getContext()));
        r.put("soTenMienDaChan", VpnLocDns.soTenMienDaChan.get());
        call.resolve(r);
    }

    @PluginMethod
    public void batVpnDns(PluginCall call) {
        Intent xinQuyen = null;
        try {
            xinQuyen = VpnService.prepare(getContext());
        } catch (Throwable t) {
            JSObject r = new JSObject();
            r.put("dangChay", false);
            r.put("maLoi", "KHONG_HO_TRO_VPN");
            call.resolve(r);
            return;
        }
        if (xinQuyen != null) {
            call.setKeepAlive(true);
            startActivityForResult(call, xinQuyen, "sauKhiXinVpn");
            return;
        }
        VpnLocDns.bat(getContext());
        JSObject r = new JSObject();
        r.put("dangChay", true);
        call.resolve(r);
    }

    @ActivityCallback
    private void sauKhiXinVpn(PluginCall call, ActivityResult result) {
        JSObject r = new JSObject();
        if (result != null && result.getResultCode() == Activity.RESULT_OK) {
            VpnLocDns.bat(getContext());
            r.put("dangChay", true);
        } else {
            r.put("dangChay", false);
            r.put("maLoi", "CHUA_CAP_QUYEN_VPN");
        }
        call.resolve(r);
    }

    @PluginMethod
    public void tatVpnDns(PluginCall call) {
        VpnLocDns.tat(getContext());
        JSObject r = new JSObject();
        r.put("dangChay", false);
        call.resolve(r);
    }

    @PluginMethod
    public void trangThaiLocCuocGoi(PluginCall call) {
        JSObject r = new JSObject();
        boolean hoTro = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q;
        r.put("hoTro", hoTro);
        r.put("daBat", LocCuocGoiDen.daCapVaiTro(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void xinQuyenLocCuocGoi(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            JSObject r = new JSObject();
            r.put("daBat", false);
            r.put("maLoi", "CAN_ANDROID_10");
            call.resolve(r);
            return;
        }
        try {
            android.app.role.RoleManager rm =
                    (android.app.role.RoleManager) getContext().getSystemService(android.content.Context.ROLE_SERVICE);
            if (rm == null || !rm.isRoleAvailable(android.app.role.RoleManager.ROLE_CALL_SCREENING)) {
                JSObject r = new JSObject();
                r.put("daBat", false);
                r.put("maLoi", "KHONG_HO_TRO_VAI_TRO");
                call.resolve(r);
                return;
            }
            if (rm.isRoleHeld(android.app.role.RoleManager.ROLE_CALL_SCREENING)) {
                JSObject r = new JSObject();
                r.put("daBat", true);
                call.resolve(r);
                return;
            }
            Intent intent = rm.createRequestRoleIntent(android.app.role.RoleManager.ROLE_CALL_SCREENING);
            call.setKeepAlive(true);
            startActivityForResult(call, intent, "sauKhiXinLocCuocGoi");
        } catch (Throwable t) {
            JSObject r = new JSObject();
            r.put("daBat", false);
            r.put("maLoi", "KHONG_MO_DUOC_VAI_TRO");
            call.resolve(r);
        }
    }

    @ActivityCallback
    private void sauKhiXinLocCuocGoi(PluginCall call, ActivityResult result) {
        JSObject r = new JSObject();
        r.put("daBat", LocCuocGoiDen.daCapVaiTro(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void ganNhanSoDienThoai(PluginCall call) {
        String so = call.getString("so", "");
        String nhan = call.getString("nhan", "");
        KhoNhanSoDienThoai.ganNhan(getContext(), so, nhan);
        JSObject r = new JSObject();
        r.put("ok", true);
        call.resolve(r);
    }

    @PluginMethod
    public void napChuKiemTraCon(PluginCall call) {
        boolean bat = Boolean.TRUE.equals(call.getBoolean("bat", true));
        String tieuDe = call.getString("tieuDe");
        String nutKiemTra = call.getString("nutKiemTra");
        String nutOn = call.getString("nutOn");
        if (tieuDe == null || nutKiemTra == null || nutOn == null) {
            call.reject("THIEU_CHU_HIEN_THI");
            return;
        }
        getContext().getSharedPreferences(TheoDoiCuocGoi.KHO, android.content.Context.MODE_PRIVATE)
                .edit()
                .putBoolean(TheoDoiCuocGoi.KHOA_CON_BAT, bat)
                .putString(TheoDoiCuocGoi.KHOA_CON_TIEU_DE, tieuDe)
                .putString(TheoDoiCuocGoi.KHOA_CON_NUT_KIEM, nutKiemTra)
                .putString(TheoDoiCuocGoi.KHOA_CON_NUT_ON, nutOn)
                .apply();
        call.resolve();
    }

    @PluginMethod
    public void napBoLuatTang0(PluginCall call) {
        String json = call.getString("json");
        if (json == null || json.trim().isEmpty()) {
            call.reject("THIEU_JSON_BO_LUAT");
            return;
        }
        DocThongBao.dongBoTuJson(getContext(), json);
        BoLocTenMien.dongBoTuJson(getContext(), json);
        JSObject r = new JSObject();
        r.put("ok", true);
        call.resolve(r);
    }

    /** Gói thêm/bớt tên miền lừa đảo. Chữ ký kiểm ngay trên máy; gói bị từ chối thì kho giữ nguyên. */
    @PluginMethod
    public void napDeltaMienLua(PluginCall call) {
        String loi = BoLocTenMien.nhanDelta(getContext(), call.getString("goi"));
        JSObject r = new JSObject();
        r.put("ok", loi == null);
        r.put("lyDo", loi == null ? "" : loi);
        call.resolve(r);
    }

    @PluginMethod
    public void moCaiDatNfc(PluginCall call) {
        chayTrenUi(null, "KHONG_MO_DUOC_NFC", () -> {
            Intent intent = new Intent(android.provider.Settings.ACTION_NFC_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
        });
        JSObject r = new JSObject();
        r.put("daMo", true);
        call.resolve(r);
    }

    @PluginMethod
    public void traCuuSoDienThoai(PluginCall call) {
        String so = call.getString("so", "");
        KhoNhanSoDienThoai.KetQuaTraCuu kq = KhoNhanSoDienThoai.traCuu(getContext(), so);
        JSObject r = new JSObject();
        r.put("maNhan", kq.maNhan);
        r.put("nguon", kq.nguon);
        r.put("canCanhBao", kq.canCanhBao);
        call.resolve(r);
    }

    @PluginMethod
    public void trangThaiCongKiemLink(PluginCall call) {
        android.content.Context ctx = getContext();
        String minh = ctx.getPackageName();
        boolean laMacDinh = false;
        String goiMacDinh = null;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                android.app.role.RoleManager rm =
                        (android.app.role.RoleManager) ctx.getSystemService(android.content.Context.ROLE_SERVICE);
                if (rm != null && rm.isRoleHeld(android.app.role.RoleManager.ROLE_BROWSER)) {
                    laMacDinh = true;
                    goiMacDinh = minh;
                }
            }
            if (!laMacDinh) {
                Intent probe = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("https://dichvucong.gov.vn"));
                probe.addCategory(Intent.CATEGORY_BROWSABLE);
                android.content.pm.ResolveInfo ri = ctx.getPackageManager()
                        .resolveActivity(probe, android.content.pm.PackageManager.MATCH_DEFAULT_ONLY);
                if (ri != null && ri.activityInfo != null) {
                    goiMacDinh = ri.activityInfo.packageName;
                    laMacDinh = minh.equals(goiMacDinh);
                }
            }
        } catch (Throwable ignored) { }
        JSObject r = new JSObject();
        r.put("daDatMacDinh", laMacDinh);
        r.put("goiMacDinh", goiMacDinh);
        call.resolve(r);
    }

    @PluginMethod
    public void moCaiDatTrinhDuyetMacDinh(PluginCall call) {
        android.content.Context ctx = getContext();
        boolean daMo = false;
        try {
            Intent intent = new Intent(android.provider.Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(intent);
            daMo = true;
        } catch (Throwable ignored) {
            try {
                Intent chiTiet = new Intent(
                        android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                        android.net.Uri.parse("package:" + ctx.getPackageName()));
                chiTiet.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(chiTiet);
                daMo = true;
            } catch (Throwable ignored2) { }
        }
        JSObject r = new JSObject();
        r.put("daMo", daMo);
        call.resolve(r);
    }
}
