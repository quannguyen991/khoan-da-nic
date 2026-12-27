package vn.khoanda.app;

import android.app.role.RoleManager;
import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.telecom.Call;
import android.telecom.CallScreeningService;

/**
 * GẮN NHÃN CẢNH BÁO TỰ ĐỘNG KHI CÓ CUỘC GỌI ĐẾN (`CallScreeningService` — Android 10+).
 *
 * ══════════ RÀNG BUỘC CHÍNH SÁCH & §12 ══════════
 * - KHÔNG tự chặn hay từ chối cuộc gọi (`setDisallowCall(false)`, `setRejectCall(false)`).
 * - Chỉ tra cứu đầu số rủi ro và nhãn gia đình tự gán 100% cục bộ (`KhoNhanSoDienThoai`).
 * - KHÔNG gửi số điện thoại gọi đến ra máy chủ và KHÔNG ghi log số điện thoại (§6.9).
 */
public class LocCuocGoiDen extends CallScreeningService {

    public static boolean daCapVaiTro(Context ctx) {
        if (ctx == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return false;
        try {
            RoleManager rm = (RoleManager) ctx.getSystemService(Context.ROLE_SERVICE);
            return rm != null && rm.isRoleHeld(RoleManager.ROLE_CALL_SCREENING);
        } catch (Throwable t) {
            return false;
        }
    }

    /**
     * ⚠️ TRẢ LỜI HỆ THỐNG TRƯỚC, TRA SỐ SAU. Android chờ tối đa 5 giây rồi mới đổ chuông; để việc
     * tra số và vẽ thông báo đứng trước là mỗi mili giây ở đây cộng thẳng vào lúc người nhà chờ máy.
     *
     * Android chỉ gọi hàm này với số KHÔNG có trong danh bạ (app không xin READ_CONTACTS). Cuộc gọi
     * Zalo, Messenger không đi qua đây. Lời nhắc trên màn hình nói thẳng giới hạn đó.
     */
    @Override
    public void onScreenCall(Call.Details callDetails) {
        respondToCall(callDetails, new CallResponse.Builder()
                .setDisallowCall(false)
                .setRejectCall(false)
                .setSkipCallLog(false)
                .setSkipNotification(false)
                .build());
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && callDetails != null
                    && callDetails.getCallDirection() == Call.Details.DIRECTION_OUTGOING) return;
            if (callDetails != null && callDetails.getHandle() != null) {
                Uri handle = callDetails.getHandle();
                String so = handle.getSchemeSpecificPart();
                KhoNhanSoDienThoai.KetQuaTraCuu kq = KhoNhanSoDienThoai.traCuu(this, so);
                if (kq.canCanhBao) {
                    luuNhanCuocGoiCucBo(kq);
                    hienCanhBaoNhan(kq);
                } else if (KhoNhanSoDienThoai.NHAN_KHONG_RO.equals(kq.maNhan)) {
                    ThongBaoCanhBao.nhacSoLa(this);
                }
            }
        } catch (Throwable ignored) {
            // Không làm gián đoạn cuộc gọi đến.
        }
    }

    private void hienCanhBaoNhan(KhoNhanSoDienThoai.KetQuaTraCuu kq) {
        int tieuDe;
        int noiDung;
        if (KhoNhanSoDienThoai.NHAN_QUOC_TE_RUI_RO.equals(kq.maNhan)
                || KhoNhanSoDienThoai.NHAN_QUOC_TE_LA.equals(kq.maNhan)) {
            tieuDe = R.string.tb_nhan_sdt_quoc_te_tieu_de;
            noiDung = R.string.tb_nhan_sdt_quoc_te_noi_dung;
        } else if (KhoNhanSoDienThoai.NHAN_TONG_DAI_AO.equals(kq.maNhan)
                || KhoNhanSoDienThoai.NHAN_1900.equals(kq.maNhan)) {
            tieuDe = R.string.tb_nhan_sdt_tong_dai_tieu_de;
            noiDung = R.string.tb_nhan_sdt_tong_dai_noi_dung;
        } else {
            tieuDe = R.string.tb_nhan_sdt_da_gan_tieu_de;
            noiDung = R.string.tb_nhan_sdt_da_gan_noi_dung;
        }
        try {
            ThongBaoCanhBao.hien(this, getString(tieuDe), getString(noiDung), ThongBaoCanhBao.DICH_KIEM_TIN);
        } catch (Throwable ignored) {
            // Bỏ qua nếu thiết bị chặn thông báo.
        }
    }

    /**
     * Chi luu ma nhan phi dinh danh (khong luu so dien thoai) de hien huy hieu tren
     * dai kiem tra may con khi cuoc goi bat dau (§6.9).
     */
    private void luuNhanCuocGoiCucBo(KhoNhanSoDienThoai.KetQuaTraCuu kq) {
        if (kq == null || kq.maNhan == null) return;
        try {
            getSharedPreferences(TheoDoiCuocGoi.KHO, MODE_PRIVATE)
                    .edit()
                    .putString(TheoDoiCuocGoi.KHOA_NHAN_GOI_GAN_DAY, kq.maNhan)
                    .putLong(TheoDoiCuocGoi.KHOA_NHAN_GOI_LUC, System.currentTimeMillis())
                    .apply();
        } catch (Throwable ignored) {
            // Bo qua neu khong ghi duoc SharedPreferences.
        }
    }
}
