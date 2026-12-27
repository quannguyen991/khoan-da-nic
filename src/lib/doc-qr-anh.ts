/**
 * ĐỌC MÃ QR TRONG MỘT TẤM ẢNH — trong máy, không gọi mạng.
 *
 * `null` = CHƯA ĐỌC ĐƯỢC, không phải "ảnh không có mã" (§4.3). Tầng gọi phải nói ra.
 *
 * Thử hai cỡ: mã in nhỏ cần ảnh to, còn ảnh chụp bằng điện thoại nhiễu thì thu nhỏ lại đọc tốt hơn.
 */
const CO_THU = [1600, 800];

export async function docQrTuAnh(dataUrl: string): Promise<string | null> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return null;
  try {
    const giaiMa = (await import('jsqr')).default;
    const anh = new Image();
    await new Promise<void>((xong, hong) => {
      anh.onload = () => xong();
      anh.onerror = () => hong(new Error('ANH_HONG'));
      anh.src = dataUrl;
    });
    const rong = anh.naturalWidth || anh.width;
    const cao = anh.naturalHeight || anh.height;
    if (!rong || !cao) return null;
    let truoc = 0;
    for (const co of CO_THU) {
      const tiLe = Math.min(1, co / Math.max(rong, cao));
      if (tiLe === truoc) break; // ảnh nhỏ sẵn: lần hai y hệt lần một
      truoc = tiLe;
      const o = document.createElement('canvas');
      o.width = Math.max(1, Math.round(rong * tiLe));
      o.height = Math.max(1, Math.round(cao * tiLe));
      const but = o.getContext('2d');
      if (!but) return null;
      but.drawImage(anh, 0, 0, o.width, o.height);
      const ma = giaiMa(but.getImageData(0, 0, o.width, o.height).data, o.width, o.height, { inversionAttempts: 'attemptBoth' });
      if (ma?.data?.trim()) return ma.data.trim();
    }
    return null;
  } catch {
    return null;
  }
}
