import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { COT_PHU, COT_PHU_TEN, docCotPhu } from '../catalog-cot-phu';
import type { Lang } from '../i18n';

/**
 * KHUNG CHỌN ẢNH — 29/12/2026. Dùng chung cho Soi ảnh biên lai và Quét QR.
 *
 * Trước đó mỗi màn chỉ có một nút mỏng, hai phần ba màn hình để trống. Giờ việc chính là một khung lớn:
 * biểu tượng, lời giải thích, các nút. Trên máy tính kéo ảnh thả vào khung cũng được.
 * Nút vẫn do màn truyền vào — khung không tự mở hộp chọn tệp khi bấm vào chỗ trống, để không bấm nhầm.
 */
export function OThaAnh({ Icon, onTep, goiY, gon, children }: {
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  onTep: (tep: File) => void;
  goiY: string;
  /** Đã có ảnh hoặc kết quả: bỏ biểu tượng và câu gợi ý để kết quả lên trên. */
  gon?: boolean;
  children: React.ReactNode;
}) {
  const [dangKeo, setDangKeo] = useState(false);
  return (
    <section
      className="o-tha kinh"
      data-keo={dangKeo || undefined}
      data-gon={gon || undefined}
      onDragOver={(e) => { e.preventDefault(); setDangKeo(true); }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDangKeo(false); }}
      onDrop={(e) => {
        e.preventDefault();
        setDangKeo(false);
        const tep = [...e.dataTransfer.files].find((f) => f.type.startsWith('image/'));
        if (tep) onTep(tep);
      }}
    >
      {!gon && <span className="o-tha-giot" aria-hidden="true"><Icon size={44} strokeWidth={1.8} /></span>}
      {children}
      {!gon && <p className="o-tha-goi-y">{goiY}</p>}
    </section>
  );
}

/**
 * "Bác nên biết" cho điện thoại: cùng ba câu với cột bên phải trên máy tính (catalog-cot-phu.ts), nên
 * hai cỡ máy nói cùng một điều. Máy tính đã có cột riêng thì khối này ẩn (CSS `.nen-biet`).
 */
export function NenBiet({ man, lang }: { man: string; lang: Lang }) {
  const ds = COT_PHU[man];
  if (!ds) return null;
  return (
    <section className="nen-biet" aria-label={docCotPhu(COT_PHU_TEN, lang)}>
      <h2>{docCotPhu(COT_PHU_TEN, lang)}</h2>
      <ul>
        {ds.map((x) => (
          <li key={x.vi}><span className="giot" aria-hidden="true"><Check size={18} strokeWidth={3} /></span><span>{docCotPhu(x, lang)}</span></li>
        ))}
      </ul>
    </section>
  );
}
