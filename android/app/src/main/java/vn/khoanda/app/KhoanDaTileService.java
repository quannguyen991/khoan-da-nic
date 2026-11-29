package vn.khoanda.app;

import android.annotation.TargetApi;
import android.app.PendingIntent;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.service.quicksettings.Tile;
import android.service.quicksettings.TileService;

/**
 * QUICK SETTINGS TILE (#9) — o keo nhanh tren thanh trang thai Android 7+.
 * Cham 1 lan tu bat ky app nao de mo nhanh luong chon/chup anh kiem tra trong Khoan Da
 * (giu nguyen quy tac chi nut menu bong bong noi moi goi ChupManHinhActivity).
 */
@TargetApi(Build.VERSION_CODES.N)
public class KhoanDaTileService extends TileService {

    @Override
    public void onStartListening() {
        super.onStartListening();
        Tile tile = getQsTile();
        if (tile != null) {
            tile.setLabel(getString(R.string.tile_chup_nhanh));
            tile.setState(Tile.STATE_INACTIVE);
            tile.updateTile();
        }
    }

    @Override
    public void onClick() {
        super.onClick();
        if (isLocked()) {
            try {
                unlockAndRun(this::moManQuetAnh);
            } catch (Throwable ignored) {
                moManQuetAnh();
            }
            return;
        }
        moManQuetAnh();
    }

    private void moManQuetAnh() {
        Intent mo = new Intent(
                Intent.ACTION_VIEW,
                Uri.parse("khoanda://loi-tat/quet-anh"),
                this,
                MainActivity.class);
        mo.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                PendingIntent pi = PendingIntent.getActivity(
                        this, 8401, mo,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                startActivityAndCollapse(pi);
            } else {
                startActivityAndCollapse(mo);
            }
        } catch (Throwable ignored) {
            try {
                startActivity(mo);
            } catch (Throwable ignored2) { }
        }
    }
}
