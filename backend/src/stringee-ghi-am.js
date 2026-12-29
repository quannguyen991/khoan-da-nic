'use strict';
/**
 * MỘT BẢN GHI lời nhắn: tải từ Stringee → AI chép thành chữ → bộ luật Thư ký chấm → báo con.
 *
 * - AI chỉ CHÉP, không phán (§4.2). Mức do bộ luật quyết.
 * - Không tải được hay không chép được thì khai "chưa nghe được", không bao giờ là "chưa thấy" (§4.3).
 * - Âm thanh chỉ nằm trong bộ nhớ lúc xử lý; không lưu, không ghi log nội dung (§6.9).
 * - Chỉ báo con theo công tắc bố mẹ tự bật (§12).
 */
const { taoToken } = require('./stringee');
const QT = require('./quy-tac-bao');

const TRAN_BYTE = 3 * 1024 * 1024; // 30 giây WAV điện thoại chưa tới 1 MB
const HAN_TAI_MS = 15_000;

/** Token của mình đi kèm lượt tải, nên chỉ tải từ đúng kho ghi âm của Stringee. */
function laDuongBanGhi(url) {
  try {
    const u = new URL(String(url));
    return u.protocol === 'https:' && u.host === 'api.stringee.com' && !u.username
      && u.pathname.startsWith('/v1/call/recording/') && u.pathname.length > '/v1/call/recording/'.length;
  } catch {
    return false;
  }
}

/** @returns {Promise<Buffer|null>} Thử hai lần vì tệp có thể chưa sẵn ngay. */
async function taiBanGhi(url, cauHinh, { goi = fetch, choMs = 3000 } = {}) {
  if (!cauHinh || !laDuongBanGhi(url)) return null;
  for (let lan = 0; lan < 2; lan += 1) {
    if (lan) await new Promise((xong) => setTimeout(xong, choMs));
    try {
      const r = await goi(url, {
        headers: { 'X-STRINGEE-AUTH': taoToken(cauHinh) },
        redirect: 'error', // đi theo chuyển hướng là mang token sang chỗ lạ
        signal: AbortSignal.timeout(HAN_TAI_MS),
      });
      if (!r.ok || Number(r.headers.get('content-length')) > TRAN_BYTE) continue;
      const than = Buffer.from(await r.arrayBuffer());
      if (than.length && than.length <= TRAN_BYTE) return than;
    } catch { /* thử lại */ }
  }
  return null;
}

async function baoCon({ kho, chuId, phien, ngheDuoc, KP, TK, guiPushHaiPhia, guiThat, guiThatNative }) {
  if (typeof guiPushHaiPhia !== 'function') return;
  const qt = await QT.docQuyTac(kho, chuId);
  let nhan = null;
  if (!ngheDuoc) {
    if (qt.baoKhiChuaKiem) nhan = 'CHUA_KIEM';
  } else if (qt.baoKhiCao && (phien.nhanRuiRo === 'CAO' || phien.trangThaiPhanLoai === 'khan_cap')) {
    nhan = 'CAO';
  } else if (qt.baoKhiNghiNgo && phien.nhanRuiRo === 'NGHI_NGO') {
    nhan = 'NGHI_NGO';
  }
  if (!nhan) return;

  const dsCon = await KP.danhSachDaGhep(chuId);
  if (!dsCon.length) return;
  const hs = TK ? await TK.layHoSo(kho, chuId).catch(() => null) : null;
  for (const conId of dsCon) {
    await guiPushHaiPhia({
      kho,
      nguoiNhanId: conId,
      payloadNguoiThan: { nhan, canhBaoId: `tk_${phien.id}`, tenNguoiCaoTuoi: hs?.ten || null },
      guiThat,
      guiThatNative,
    });
  }
}

async function xuLyBanGhi({ url, soNguoiGoi, chuId, kho, store, cauHinh, env, tai, chep, ...bao }) {
  let loiNoi = '';
  try {
    const amThanh = await tai(url, cauHinh);
    if (amThanh) {
      const gb = await chep({ base64: amThanh.toString('base64'), mimeType: 'audio/wav' }, { env });
      if (gb.ok) loiNoi = gb.vanBan;
    }
  } catch { /* rơi xuống "chưa nghe được" — vẫn phải ghi lại và báo */ }

  const { phien, ngheDuoc } = await store.nhanLoiNhanGhiAm({ soNguoiGoi, loiNoi });
  await baoCon({ ...bao, kho, chuId, phien, ngheDuoc });
}

module.exports = { laDuongBanGhi, taiBanGhi, xuLyBanGhi };
