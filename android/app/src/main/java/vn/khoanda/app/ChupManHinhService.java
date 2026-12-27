package vn.khoanda.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.PixelFormat;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.media.Image;
import android.media.ImageReader;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import android.util.DisplayMetrics;
import android.view.WindowManager;
import android.widget.Toast;
import java.nio.ByteBuffer;

/**
 * Hai chế độ, cùng một hộp xác nhận của Android mỗi lần bật. Xem `ChupManHinh` — các ràng buộc ở đó.
 *
 * ① MỘT LẦN (mặc định): chụp ĐÚNG MỘT KHUNG HÌNH rồi tắt hẳn, đọc chữ tại chỗ (`ChupManHinh.docTaiCho`).
 *
 * ② CANH MÀN HÌNH (`CHE_DO_LIEN_TUC`, 29/11/2026 — người dùng: "chia sẻ màn hình, quét nội dung
 *    như Gemini"). Giữ chia sẻ màn hình TỐI ĐA 5 PHÚT, cứ ~3 giây đọc chữ của khung hình mới nhất
 *    NGAY TRÊN MÁY; thấy dấu hiệu lừa đảo thì hiện `TheQuetManHinh`. Không quay video, không ghi
 *    ra đĩa, không gửi khung hình nào đi; chỉ khi có cảnh báo mới giữ ĐÚNG khung đó trong bộ nhớ
 *    cho nút "Xem kỹ". Tắt bằng: nút Dừng trên thông báo, nút trong menu bong bóng, nút dừng chia
 *    sẻ của Android, hoặc tự tắt khi hết giờ. Không quét khi chính Khoan Đã đang mở hoặc thẻ đang hiện.
 *
 * ⚠️ ANDROID 10+ ĐÒI `startForeground()` VỚI LOẠI `mediaProjection` TRƯỚC KHI LẤY `MediaProjection`;
 * Android 14 còn đòi đăng ký `Callback` trước khi tạo màn hình ảo. Thiếu một trong hai là
 * `SecurityException` / `IllegalStateException` — hỏng ngay lượt đầu, trên đúng những máy mới nhất.
 *
 * ⚠️ ĐỢI ~0,6 GIÂY RỒI MỚI LẤY ẢNH. Lúc này hộp xác nhận của hệ thống vừa biến mất; lấy sớm thì ảnh
 * là chính cái hộp đó chứ không phải tin nhắn bác đang xem.
 */
public class ChupManHinhService extends Service {

    static final String KHOA_MA = "ma";
    static final String KHOA_DU = "du";
    static final String KHOA_CHE_DO = "che_do";
    static final String CHE_DO_LIEN_TUC = "lien_tuc";
    static final String HANH_DONG_DUNG = "vn.khoanda.app.DUNG_CANH_MAN_HINH";
    static final String HANH_DONG_CHUP_NGAY = "vn.khoanda.app.CHUP_NGAY";

    private static final String KENH = "khoanda_chup_man_hinh_v1";
    private static final int MA_THONG_BAO = 3102;
    private static final long DOI_DAU_MS = 600;
    private static final long CACH_LAN_MS = 300;
    private static final int SO_LAN_TOI_DA = 12;        // ≈ 4 giây rồi bỏ cuộc
    /** Canh màn hình: trần cứng, không kéo dài được. */
    static final long HAN_LIEN_TUC_MS = 5 * 60 * 1000;
    private static final long NHIP_CANH_MS = 3000;
    /** Vừa cảnh báo xong thì nghỉ, không dội thẻ liên tục khi bác cuộn qua cùng một đoạn chat. */
    private static final long NGHI_SAU_CANH_BAO_MS = 45 * 1000;

    /** Bong bóng đọc cờ này để đổi nút "Canh màn hình" ⇄ "Dừng canh". */
    static volatile boolean dangCanh = false;

    private final Handler luong = new Handler(Looper.getMainLooper());
    private MediaProjection chieu;
    private VirtualDisplay manAo;
    private ImageReader docAnh;
    private int rong, cao;
    private int solan = 0;
    private boolean xong = true;
    private boolean lienTuc = false;
    private boolean dangOcr = false;
    // Phân biệt kết quả OCR đến muộn của phiên đã dừng với phiên mới.
    private long phienChup = 0;
    private String daBao = "";
    private long baoLuc = 0;

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) { stopSelf(); return START_NOT_STICKY; }
        String hanhDong = intent.getAction();
        if (HANH_DONG_DUNG.equals(hanhDong)) {
            boolean dangChay = !xong;
            dung();
            if (dangChay) noi(this, R.string.canh_da_tat);
            return START_NOT_STICKY;
        }
        if (HANH_DONG_CHUP_NGAY.equals(hanhDong)) {
            // Đang canh mà bác bấm "Chụp màn hình": dùng luôn phiên chia sẻ đang mở, không hỏi lại.
            if (!xong && lienTuc) { solan = 0; luong.postDelayed(chupNgay, DOI_DAU_MS); }
            else noiLoi(this);
            return START_NOT_STICKY;
        }
        if (!xong) {
            // Đã có một phiên đang chạy — không mở phiên thứ hai chồng lên.
            return START_NOT_STICKY;
        }
        xong = false;
        solan = 0;
        lienTuc = CHE_DO_LIEN_TUC.equals(intent.getStringExtra(KHOA_CHE_DO));
        try {
            taoKenh();
            Notification tb = thongBao();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(MA_THONG_BAO, tb, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION);
            } else {
                startForeground(MA_THONG_BAO, tb);
            }

            int ma = intent.getIntExtra(KHOA_MA, 0);
            Intent du = intent.getParcelableExtra(KHOA_DU);
            if (du == null) { thatBai(); return START_NOT_STICKY; }

            MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(Context.MEDIA_PROJECTION_SERVICE);
            chieu = mpm.getMediaProjection(ma, du);
            if (chieu == null) { thatBai(); return START_NOT_STICKY; }
            // Android 14: bắt buộc đăng ký trước khi tạo màn hình ảo.
            chieu.registerCallback(new MediaProjection.Callback() {
                @Override public void onStop() {
                    // Bác (hoặc hệ thống) bấm dừng chia sẻ — tắt hẳn phía mình.
                    if (!xong) dung();
                }
            }, luong);

            DisplayMetrics dm = new DisplayMetrics();
            ((WindowManager) getSystemService(Context.WINDOW_SERVICE)).getDefaultDisplay().getRealMetrics(dm);
            // Thu nhỏ ngay từ màn hình ảo: đỡ bộ nhớ, và đúng cỡ OCR cần (cạnh dài ≤ 1600).
            float he = Math.min(1f, (float) ChupManHinh.CANH_TOI_DA / Math.max(dm.widthPixels, dm.heightPixels));
            rong = Math.max(1, Math.round(dm.widthPixels * he));
            cao = Math.max(1, Math.round(dm.heightPixels * he));

            docAnh = ImageReader.newInstance(rong, cao, PixelFormat.RGBA_8888, 2);
            manAo = chieu.createVirtualDisplay("khoanda-chup", rong, cao, dm.densityDpi,
                    DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, docAnh.getSurface(), null, luong);

            if (lienTuc) {
                dangCanh = true;
                daBao = "";
                baoLuc = 0;
                luong.postDelayed(canh, DOI_DAU_MS);
                luong.postDelayed(hetGio, HAN_LIEN_TUC_MS);
            } else {
                luong.postDelayed(layAnh, DOI_DAU_MS);
            }
        } catch (Throwable t) {
            android.util.Log.e("KhoanDa", "chup man hinh hong", t);
            thatBai();
        }
        return START_NOT_STICKY;
    }

    /** Chế độ một lần: một khung hình, tắt hẳn, rồi đọc tại chỗ. */
    private final Runnable layAnh = new Runnable() {
        @Override public void run() {
            if (xong) return;
            Image anh = null;
            try {
                anh = docAnh == null ? null : docAnh.acquireLatestImage();
                if (anh != null) {
                    String uri = chuyen(anh);
                    anh.close();
                    anh = null;
                    if (uri == null) { thatBai(); return; }
                    ChupManHinh.giu(uri);
                    dung();
                    ChupManHinh.docTaiCho(ChupManHinhService.this, uri);
                    return;
                }
            } catch (Throwable t) {
                android.util.Log.e("KhoanDa", "khong doc duoc anh chup", t);
                if (anh != null) try { anh.close(); } catch (Throwable ignored) { }
                thatBai();
                return;
            }
            solan++;
            if (solan >= SO_LAN_TOI_DA) { thatBai(); return; }
            luong.postDelayed(this, CACH_LAN_MS);
        }
    };

    /** Đang canh mà bác bấm chụp: lấy một khung từ phiên đang mở, KHÔNG tắt phiên canh. */
    private final Runnable chupNgay = new Runnable() {
        @Override public void run() {
            if (xong) return;
            Image anh = null;
            try {
                anh = docAnh == null ? null : docAnh.acquireLatestImage();
                if (anh != null) {
                    String uri = chuyen(anh);
                    anh.close();
                    anh = null;
                    if (uri == null) { noiLoi(ChupManHinhService.this); return; }
                    ChupManHinh.giu(uri);
                    ChupManHinh.docTaiCho(ChupManHinhService.this, uri);
                    return;
                }
            } catch (Throwable t) {
                if (anh != null) try { anh.close(); } catch (Throwable ignored) { }
                noiLoi(ChupManHinhService.this);
                return;
            }
            solan++;
            if (solan >= SO_LAN_TOI_DA) { noiLoi(ChupManHinhService.this); return; }
            luong.postDelayed(this, CACH_LAN_MS);
        }
    };

    /** Chế độ canh: mỗi nhịp đọc khung MỚI NHẤT (nếu màn hình có đổi), chỉ trong bộ nhớ. */
    private final Runnable canh = new Runnable() {
        @Override public void run() {
            if (xong) return;
            luong.postDelayed(this, NHIP_CANH_MS);
            if (dangOcr || MainActivity.dangMo || TheQuetManHinh.dangHien()) return;
            if (SystemClock.elapsedRealtime() - baoLuc < NGHI_SAU_CANH_BAO_MS) return;
            Image anh = null;
            final Bitmap bmp;
            try {
                anh = docAnh == null ? null : docAnh.acquireLatestImage();
                if (anh == null) return;            // màn hình đứng yên — không có gì mới để đọc
                bmp = taoBitmap(anh);
                anh.close();
            } catch (Throwable t) {
                if (anh != null) try { anh.close(); } catch (Throwable ignored) { }
                return;
            }
            dangOcr = true;
            final long phienOcr = phienChup;
            OcrTaiMay.nhanDienTuBitmap(bmp, new OcrTaiMay.KetQua() {
                @Override public void xong(String vanBan, boolean dangKiem, boolean coTien) {
                    if (phienOcr == phienChup) dangOcr = false;
                    try {
                        if (phienOcr != phienChup || ChupManHinhService.this.xong || !dangKiem || MainActivity.dangMo) return;
                        String khoa = vanBan == null ? "" : vanBan.replaceAll("\\s+", " ").trim();
                        if (khoa.equals(daBao)) return;
                        daBao = khoa;
                        baoLuc = SystemClock.elapsedRealtime();
                        final String uri = ChupManHinh.thanhDataUri(bmp);
                        if (uri != null) ChupManHinh.giu(uri);
                        final Context ung = getApplicationContext();
                        TheQuetManHinh.hien(ung, TheQuetManHinh.CO_DAU_HIEU,
                                uri == null ? null : new Runnable() {
                                    @Override public void run() { ChupManHinh.moAppVoiAnh(ung); }
                                },
                                new Runnable() {
                                    @Override public void run() { ChupManHinh.layVaXoa(); }
                                });
                    } finally {
                        try { bmp.recycle(); } catch (Throwable ignored) { }
                    }
                }
                @Override public void hong(String maLoi) {
                    if (phienOcr == phienChup) dangOcr = false;
                    try { bmp.recycle(); } catch (Throwable ignored) { }
                }
            });
        }
    };

    private final Runnable hetGio = new Runnable() {
        @Override public void run() {
            if (xong) return;
            dung();
            noi(ChupManHinhService.this, R.string.canh_da_tat);
        }
    };

    /** Image (RGBA, có đệm cuối dòng) → Bitmap đúng cỡ. */
    private Bitmap taoBitmap(Image anh) {
        Image.Plane mp = anh.getPlanes()[0];
        ByteBuffer b = mp.getBuffer();
        int buocDiem = mp.getPixelStride();
        int dem = mp.getRowStride() - buocDiem * rong;
        Bitmap lon = Bitmap.createBitmap(rong + dem / buocDiem, cao, Bitmap.Config.ARGB_8888);
        lon.copyPixelsFromBuffer(b);
        Bitmap gon = Bitmap.createBitmap(lon, 0, 0, rong, cao);
        if (gon != lon) lon.recycle();
        return gon;
    }

    /** Image → data URI JPEG. */
    private String chuyen(Image anh) {
        Bitmap gon = taoBitmap(anh);
        String kq = ChupManHinh.thanhDataUri(gon);
        gon.recycle();
        return kq;
    }

    /** Tắt hẳn: nhả màn hình ảo, dừng chia sẻ, dừng service. Gọi cả lúc thành công lẫn thất bại. */
    private void dung() {
        xong = true;
        phienChup++;
        dangOcr = false;
        dangCanh = false;
        luong.removeCallbacksAndMessages(null);
        try { if (manAo != null) manAo.release(); } catch (Throwable ignored) { }
        try { if (docAnh != null) docAnh.close(); } catch (Throwable ignored) { }
        try { if (chieu != null) chieu.stop(); } catch (Throwable ignored) { }
        manAo = null; docAnh = null; chieu = null;
        try { stopForeground(true); } catch (Throwable ignored) { }
        stopSelf();
    }

    private void thatBai() {
        dung();
        noiLoi(this);
    }

    /** §4.3 — không chụp được thì NÓI, đừng mở app với ảnh rỗng. */
    static void noiLoi(final Context ctx) {
        noi(ctx, R.string.chup_loi);
    }

    private static void noi(final Context ctx, final int chuoi) {
        new Handler(Looper.getMainLooper()).post(new Runnable() {
            @Override public void run() {
                try { Toast.makeText(ctx.getApplicationContext(), chuoi, Toast.LENGTH_LONG).show(); }
                catch (Throwable ignored) { }
            }
        });
    }

    @Override
    public void onDestroy() {
        if (!xong) dung();
        dangCanh = false;
        super.onDestroy();
    }

    private void taoKenh() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm == null) return;
        NotificationChannel k = new NotificationChannel(
                KENH, getString(R.string.chup_kenh), NotificationManager.IMPORTANCE_LOW);
        k.setShowBadge(false);
        nm.createNotificationChannel(k);
    }

    @SuppressWarnings("deprecation")
    private Notification thongBao() {
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, KENH) : new Notification.Builder(this);
        b.setSmallIcon(R.drawable.loi_tat_goi).setOngoing(true);
        if (!lienTuc) {
            return b.setContentTitle(getString(R.string.chup_tieu_de))
                    .setContentText(getString(R.string.chup_noi_dung))
                    .build();
        }
        // Canh màn hình: thông báo nói rõ đang làm gì, tự tắt khi nào, và có nút Dừng ngay trên đó.
        Intent dungI = new Intent(this, ChupManHinhService.class).setAction(HANH_DONG_DUNG);
        PendingIntent pi = PendingIntent.getService(this, 1, dungI,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return b.setContentTitle(getString(R.string.canh_tieu_de))
                .setContentText(getString(R.string.canh_noi_dung))
                .setStyle(new Notification.BigTextStyle().bigText(getString(R.string.canh_noi_dung)))
                .addAction(R.drawable.loi_tat_goi, getString(R.string.canh_dung), pi)
                .build();
    }
}
