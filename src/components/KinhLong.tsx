import React, { useEffect, useId, useRef, useState } from 'react';

/**
 * KÍNH BẺ SÁNG — nền phía sau cong đi ở mép, như nhìn qua một giọt nước.
 *
 * Cách làm: `backdrop-filter: url(#…)` với bản đồ dịch chuyển. Bản đồ là một ảnh SVG hai dải màu
 * (đỏ = lệch ngang, lam = lệch dọc) phủ một lõi xám 50% nhoè — xám nghĩa là "không lệch", nên giữa
 * khối thẳng nguyên, chỉ viền bẻ cong. Bản đồ phải đúng cỡ khối, nên đo lại khi khối đổi cỡ.
 *
 * ⚠️ CHỈ CHROMIUM (gồm WebView Android) chạy được url() trong backdrop-filter; nơi khác giữ kính mờ
 * của `.kinh-noi`. ⚠️ Chỉ dùng cho vài khối NỔI cố định, không dùng trong danh sách.
 * ⚠️ Không bao giờ quyết định chữ có đọc được không: chữ dựa vào lớp nền của `.kinh-noi`.
 */
const BE_DUOC = (() => {
  try {
    const n = navigator as Navigator & { deviceMemory?: number; userAgentData?: { brands?: { brand: string }[] } };
    const chromium = n.userAgentData?.brands?.some((b) => b.brand === 'Chromium') ?? /; wv\).*Chrome\//.test(n.userAgent);
    const it = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-transparency: reduce)').matches;
    return Boolean(chromium) && !it && (n.deviceMemory ?? 4) >= 3;
  } catch { return false; }
})();

function banDo(w: number, h: number, bo: number): string {
  const r = Math.min(bo, h / 2, w / 2);
  const le = Math.min(14, h * 0.22);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">`
    + '<defs><linearGradient id="x" x1="1" x2="0"><stop stop-color="#f00"/><stop offset="1" stop-color="#000"/></linearGradient>'
    + '<linearGradient id="y" x1="0" x2="0" y1="1" y2="0"><stop stop-color="#00f"/><stop offset="1" stop-color="#000"/></linearGradient></defs>'
    + `<rect width="${w}" height="${h}" fill="#000"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#x)"/>`
    + `<rect width="${w}" height="${h}" rx="${r}" fill="url(#y)" style="mix-blend-mode:screen"/>`
    + `<rect x="${le}" y="${le}" width="${Math.max(1, w - 2 * le)}" height="${Math.max(1, h - 2 * le)}" rx="${Math.max(1, r - le)}" fill="#808080" style="filter:blur(${le * 0.55}px)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function KinhLong({ className = '', bo = 999, children, ...con }: { bo?: number } & React.HTMLAttributes<HTMLDivElement>) {
  const hop = useRef<HTMLDivElement>(null);
  const ma = `kinh-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [co, setCo] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const e = hop.current;
    if (!BE_DUOC || !e || typeof ResizeObserver !== 'function') return undefined;
    const do_ = () => { const w = Math.round(e.offsetWidth), h = Math.round(e.offsetHeight); if (w && h) setCo((c) => (c && c.w === w && c.h === h ? c : { w, h })); };
    const ro = new ResizeObserver(do_);
    ro.observe(e); do_();
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={hop} className={`kinh-noi ${className}`} style={co ? { backdropFilter: `blur(5px) url(#${ma}) saturate(1.7)` } : undefined} {...con}>
      {co && (
        <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}>
          <filter id={ma} x="0" y="0" width={co.w} height={co.h} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feImage href={banDo(co.w, co.h, bo)} x="0" y="0" width={co.w} height={co.h} result="m" preserveAspectRatio="none" />
            <feDisplacementMap in="SourceGraphic" in2="m" scale="-46" xChannelSelector="R" yChannelSelector="B" />
          </filter>
        </svg>
      )}
      {children}
    </div>
  );
}
