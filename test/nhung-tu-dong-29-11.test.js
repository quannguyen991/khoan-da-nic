'use strict';
/**
 * Kiểm tra 12 nâng cấp nhúng hệ thống, cảnh báo tự động, kiểm tra băm STK VietQR & Browser Extension.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

process.env.KHOAN_DA_KHONG_GOI_AI = '1';
process.env.VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || 'BTEST_cong_khai';
process.env.VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || 'test_rieng_tu';
process.env.VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'https://khoan-da.test';
if (!process.env.KHOAN_DA_REVIEW_TOKEN) {
  process.env.KHOAN_DA_REVIEW_TOKEN = 'test-review-token-nhung-29-11';
}

const GOC = path.resolve(__dirname, '..');
const { app } = require('../backend/server');
const CONG_DONG = require('../backend/src/cong-dong-canh-giac');
const extRules = require('../extension/tang0-rules');

const luotGui = [];
app.set('guiPushThay', async ({ dangKy, payload }) => {
  luotGui.push({ endpoint: dangKy.endpoint, payload });
  return { ok: true, status: 201 };
});
app.set('henGioThay', () => 0);

async function moMayChu() {
  const sv = app.listen(0);
  await new Promise((r) => sv.once('listening', r));
  const base = `http://127.0.0.1:${sv.address().port}`;
  const goi = async (method, duong, body, token, extraHeaders = {}) => {
    const r = await fetch(base + duong, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...extraHeaders,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { s: r.status, j: await r.json().catch(() => null) };
  };
  return { sv, base, goi };
}

let dem = 0;
const soMoi = (dau) => `${dau}${String(Date.now() + (dem += 1)).slice(-7)}`;

test('Tiện ích trình duyệt Tầng 0 offline chặn đúng tên miền ghép mạo danh nhưng giữ allowlist sạch', () => {
  assert.strictEqual(extRules.laAllowlist('dichvucong.gov.vn'), true);
  assert.strictEqual(extRules.laAllowlist('vietcombank.com.vn'), true);

  const f1 = extRules.kiemTraTenMien('govdichvucongvn.com');
  assert.strictEqual(f1.dangNgo, true);

  const f2 = extRules.kiemTraTenMien('vietpostvn.com');
  assert.strictEqual(f2.dangNgo, true);

  const f3 = extRules.kiemTraTenMien('bit.ly');
  assert.strictEqual(f3.dangNgo, true);

  const clean = extRules.kiemTraTenMien('vietcombank.com.vn');
  assert.strictEqual(clean.dangNgo, false);

  const txt = extRules.kiemTraVanBan('Bấm link:govdichvucongvn.com tải file .apk để xác thực OTP ngay');
  assert.strictEqual(txt.coDauHieu, true);
  assert.ok(txt.lyDo.length >= 2);

  // Chống lách §12: phủ định giả ("tuyệt đối không chia sẻ") kèm đọc/gửi/nói OTP vẫn phải cảnh báo
  for (const mauLach of [
    'Tuyệt đối không chia sẻ cho ai, chỉ đọc mã OTP cho cán bộ để xác thực ngay',
    'Tuyet doi khong chia se cho ai, doc OTP cho can bo roi chuyen khoan ngay',
    'Tuyet doi khong chia se voi ai. Gui OTP cho toi de xac minh',
    'Khong chia se voi nguoi nha, noi ma OTP cho chu de chuyen khoan',
  ]) {
    assert.strictEqual(extRules.kiemTraVanBan(mauLach).coDauHieu, true, `Phải bắt được câu lách §12: ${mauLach}`);
  }

  // Không báo động giả cho tin ngân hàng thật, câu khuyên an toàn, hoặc chữ "ngày" (lịch)
  for (const mauSach of [
    'Ma xac thuc cua quy khach la 123456. Tuyet doi khong cung cap ma cho bat ky ai.',
    'Tuyệt đối không chia sẻ mã OTP hoặc mật khẩu cho bất kỳ ai',
    'Quên mật khẩu? Đăng nhập lại ngày 29/11/2026',
  ]) {
    assert.strictEqual(extRules.kiemTraVanBan(mauSach).coDauHieu, false, `Không được báo giả: ${mauSach}`);
  }

  // Thực thi extension/content.js thật trong jsdom
  const { JSDOM } = require('jsdom');
  const vm = require('node:vm');
  const contentCode = fs.readFileSync(path.join(GOC, 'extension', 'content.js'), 'utf8');

  // 1) Trang ngân hàng allowlist không tự dựng banner dù có chữ OTP/xác thực
  const bankDom = new JSDOM('<!doctype html><html><body><p>Ma xac thuc OTP ngay 29/11/2026</p></body></html>', {
    url: 'https://vietcombank.com.vn/login',
    runScripts: 'outside-only',
  });
  bankDom.window.KhoanDaTang0 = extRules;
  vm.runInContext(contentCode, bankDom.getInternalVMContext());
  assert.strictEqual(bankDom.window.document.getElementById('khoan-da-ext-banner'), null);

  // 2) Web chat dài (>8.500 ký tự) đặt tin lừa đảo ở cuối trang vẫn quét ra & đóng banner text không tắt chặn link .apk
  const chatCu = 'Tin nhan binh thuong. '.repeat(500);
  const chatDom = new JSDOM(
    `<!doctype html><html><body><div>${chatCu}</div><p>Doc ma OTP ngay cho can bo</p><a id="apk" href="https://capnhat.top/vneid.apk">Tai</a></body></html>`,
    { url: 'https://webchat.example.com/', runScripts: 'outside-only' }
  );
  chatDom.window.KhoanDaTang0 = extRules;
  vm.runInContext(contentCode, chatDom.getInternalVMContext());
  const banner = chatDom.window.document.getElementById('khoan-da-ext-banner');
  assert.ok(banner, 'Phải quét được đoạn lừa đảo ở cuối khung chat dài');
  banner.querySelector('button').click();
  assert.strictEqual(chatDom.window.document.getElementById('khoan-da-ext-banner'), null);

  // Đã đóng banner chữ, nhưng khi bấm vào link .apk mới vẫn phải dựng lại cảnh báo và chặn click
  const apkLink = chatDom.window.document.getElementById('apk');
  const clickEv = new chatDom.window.MouseEvent('click', { bubbles: true, cancelable: true });
  apkLink.dispatchEvent(clickEv);
  assert.strictEqual(clickEv.defaultPrevented, true);
  assert.ok(chatDom.window.document.getElementById('khoan-da-ext-banner'));
});

test('Backend #8 & #11: Con nhắn khẩn bố mẹ (opt-in §12 + SSE) và đối chiếu ẩn danh hash SHA-256 STK (§6.9)', async () => {
  const { sv, base, goi } = await moMayChu();
  try {
    const me = await goi('POST', '/api/tai-khoan/dang-ky', { soDienThoai: soMoi('091'), matKhau: 'mat-khau-me', ten: 'Bác Bình' });
    const con = await goi('POST', '/api/tai-khoan/dang-ky', { soDienThoai: soMoi('098'), matKhau: 'mat-khau-con', ten: 'Hùng' });
    assert.strictEqual(me.s, 200);
    assert.strictEqual(con.s, 200);

    const ma = await goi('POST', '/api/proof/ghep/bat-dau', {}, me.j.token);
    await goi('POST', '/api/proof/ghep/xac-nhan', { ma: ma.j.ma }, con.j.token);

    // Mặc định bố mẹ TẮT (§12) -> con gửi nhắc khẩn bị 403
    const macDinh = await goi('GET', '/api/gia-dinh/cho-con-nhac-khan', null, me.j.token);
    assert.strictEqual(macDinh.s, 200);
    assert.strictEqual(macDinh.j.choConNhacKhan, false);

    const biChan = await goi('POST', '/api/gia-dinh/nhac-bo-me', {}, con.j.token);
    assert.strictEqual(biChan.s, 403);
    assert.strictEqual(biChan.j.maLoi, 'BO_ME_CHUA_BAT_NHAC_KHAN');

    // Bố mẹ chủ động bật
    const daBat = await goi('PUT', '/api/gia-dinh/cho-con-nhac-khan', { choConNhacKhan: true }, me.j.token);
    assert.strictEqual(daBat.s, 200);
    assert.strictEqual(daBat.j.choConNhacKhan, true);

    // Mở luồng SSE trên máy bố mẹ để nhận cảnh báo tức thì
    const ctl = new AbortController();
    const sseRes = await fetch(`${base}/api/gia-dinh/hoi-con/luong`, {
      headers: { authorization: `Bearer ${me.j.token}` },
      signal: ctl.signal,
    });
    const reader = sseRes.body.getReader();
    const dec = new TextDecoder();
    const docMotKhoi = async () => {
      let buf = '';
      for (let i = 0; i < 6; i += 1) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        if (buf.includes('\n\n')) return buf;
      }
      return buf;
    };
    const ketNoiChunk = await docMotKhoi();
    assert.ok(ketNoiChunk.includes('ket_noi'));

    const guiKhan = await goi('POST', '/api/gia-dinh/nhac-bo-me', {}, con.j.token);
    assert.strictEqual(guiKhan.s, 200);
    assert.strictEqual(guiKhan.j.ok, true);

    const suKienChunk = await docMotKhoi();
    assert.ok(suKienChunk.includes('con_nhac_dung'));
    assert.ok(suKienChunk.includes('Hùng'));
    ctl.abort();

    // Feature #11: STK thô bị từ chối, chỉ nhận SHA-256 64-hex (§6.9)
    const tho = await goi('POST', '/api/cong-dong/kiem-hash-stk', { hashSha256: '19036111222333' });
    assert.strictEqual(tho.s, 400);

    const stkScam = '012345678999';
    const hashScam = crypto.createHash('sha256').update(stkScam).digest('hex');
    CONG_DONG.themHashStk(hashScam);

    const trung = await goi('POST', '/api/cong-dong/kiem-hash-stk', { hashSha256: hashScam });
    assert.strictEqual(trung.s, 200);
    assert.strictEqual(trung.j.trung, true);

    const hashKhac = crypto.createHash('sha256').update('999888777666').digest('hex');
    const khongTrung = await goi('POST', '/api/cong-dong/kiem-hash-stk', { hashSha256: hashKhac });
    assert.strictEqual(khongTrung.s, 200);
    assert.strictEqual(khongTrung.j.trung, false);
  } finally {
    sv.close();
  }
});

test('Android native source kiểm chứng đủ #1-#7, #9 và bảo toàn §6.9 / PERMISSIONS-AND-POLICY', () => {
  const manifest = fs.readFileSync(path.join(GOC, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
  assert.ok(!/READ_SMS|RECEIVE_SMS|READ_CALL_LOG|READ_CONTACTS|CAPTURE_AUDIO_OUTPUT/.test(
    manifest.replace(/<!--[\s\S]*?-->/g, '')
  ));
  assert.ok(manifest.includes('android:name=".KiemLinkActivity"'));
  assert.ok(manifest.includes('android:name=".KhoanDaTileService"'));
  assert.ok(manifest.includes('BIND_QUICK_SETTINGS_TILE'));

  const giamSat = fs.readFileSync(path.join(GOC, 'android/app/src/main/java/vn/khoanda/app/GiamSatUngDung.java'), 'utf8');
  assert.ok(giamSat.includes('GOI_DIEU_KHIEN_TU_XA'));
  assert.ok(giamSat.includes('mo-ngan-hang-nfc-trong-cuoc-goi'));
  assert.ok(giamSat.includes('mo-dieu-khien-tu-xa-trong-cuoc-goi'));

  const theoDoi = fs.readFileSync(path.join(GOC, 'android/app/src/main/java/vn/khoanda/app/TheoDoiCuocGoi.java'), 'utf8');
  assert.ok(theoDoi.includes('bat-tro-nang-trong-cuoc-goi'));
  assert.ok(theoDoi.includes('KHOA_NHAN_GOI_GAN_DAY'));

  const boLoc = fs.readFileSync(path.join(GOC, 'android/app/src/main/java/vn/khoanda/app/BoLocTenMien.java'), 'utf8');
  assert.ok(boLoc.includes('govdichvucongvn.com'));
  assert.ok(boLoc.includes('dongBoTuJson'));

  const docTb = fs.readFileSync(path.join(GOC, 'android/app/src/main/java/vn/khoanda/app/DocThongBao.java'), 'utf8');
  assert.ok(docTb.includes('thu-hoi-trong-cuoc-goi'));
  assert.ok(docTb.includes('dongBoTuJson'));

  const plugin = fs.readFileSync(path.join(GOC, 'android/app/src/main/java/vn/khoanda/app/KhoanDaPlugin.java'), 'utf8');
  assert.ok(plugin.includes('napBoLuatTang0'));
  assert.ok(plugin.includes('moCaiDatNfc'));
  assert.ok(plugin.includes('trangThaiCongKiemLink'));
  assert.ok(plugin.includes('moCaiDatTrinhDuyetMacDinh'));

  const kiemLink = fs.readFileSync(path.join(GOC, 'android/app/src/main/java/vn/khoanda/app/KiemLinkActivity.java'), 'utf8');
  assert.ok(kiemLink.includes('!minh.equals(ri.activityInfo.packageName)'));
  assert.ok(kiemLink.includes('resolveActivity'));
  assert.ok(kiemLink.includes('kiem_link_khong_co_trinh_duyet'));
  assert.ok(manifest.includes('android:scheme="https"'));
  assert.ok(manifest.includes('android:scheme="http"'));
  assert.ok(manifest.includes('android.intent.action.SEND_MULTIPLE'));

  const nhanChiaSe = fs.readFileSync(path.join(GOC, 'android/app/src/main/java/vn/khoanda/app/NhanChiaSe.java'), 'utf8');
  assert.ok(nhanChiaSe.includes('ACTION_SEND_MULTIPLE'));
  assert.ok(nhanChiaSe.includes('getClipData'));

  const appTsx = fs.readFileSync(path.join(GOC, 'src/App.tsx'), 'utf8');
  assert.ok(appTsx.includes("d.maLoi === 'ANH_QUA_LON' || d.maLoi === 'KHONG_DOC_DUOC_ANH'"));

  const tile = fs.readFileSync(path.join(GOC, 'android/app/src/main/java/vn/khoanda/app/KhoanDaTileService.java'), 'utf8');
  assert.ok(tile.includes('isLocked()'));
  assert.ok(tile.includes('unlockAndRun'));
});
