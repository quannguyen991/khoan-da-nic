import React from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * ĐẦU MÀN — một nút quay lại, một tên màn, tối đa MỘT dòng phụ. Mọi màn dùng chung.
 *
 * Trước 27/12/2026 mỗi màn tự dựng hàng này: chỗ "‹ Quay lại", chỗ mũi tên tròn, chỗ tên căn giữa.
 *
 * `veNha`: nút này chỉ đưa về trang chủ. Màn gọn đã có thanh "Quay lại" to ở đáy làm đúng việc đó,
 * nên ở màn gọn nút trên tự ẩn (CSS `[data-man-gon]`) — hai nút cùng một việc là thừa.
 * Nút lùi về bước trước hay về màn khác thì KHÔNG đặt `veNha`: thanh đáy không thay được nó.
 */
export function DauMan({ ve, nhanVe, tieuDe, phu, veNha = false, phai }: {
  ve: () => void;
  nhanVe: string;
  tieuDe?: React.ReactNode;
  phu?: React.ReactNode;
  veNha?: boolean;
  phai?: React.ReactNode;
}) {
  return (
    <header className="shrink-0">
      <div className="dau-man">
        <button type="button" onClick={ve} aria-label={nhanVe} title={nhanVe} data-ve-nha={veNha || undefined} className="nut-ve kinh-noi active:scale-95 transition-transform">
          <ChevronLeft size={28} strokeWidth={2.6} aria-hidden="true" />
        </button>
        {tieuDe && <h1>{tieuDe}</h1>}
        {phai}
      </div>
      {phu && <p className="-mt-1 mb-4 text-[16px] font-medium leading-relaxed text-[color:var(--color-ink-2)]">{phu}</p>}
    </header>
  );
}

/**
 * Một nhóm việc: LƯỚI Ô, không phải danh sách dòng. Người dùng chốt 28/12/2026: không thích màn "toàn
 * đường ngang kẻ sang". Điện thoại hai cột, máy tính ba bốn cột; số cột nằm ở `.luoi-o` (src/kinh.css).
 */
export function NhomHang({ ten, children }: { ten?: string; children: React.ReactNode }) {
  return (
    <section className="w-full">
      {ten && <h2 className="mb-2 px-4 text-[15px] font-bold text-[color:var(--color-ink-2)]">{ten}</h2>}
      <div className="luoi-o">{children}</div>
    </section>
  );
}

/** Một ô: giọt kính ở trên, tên ở dưới. `phu` chỉ dùng khi tên đứng một mình chưa đủ hiểu. */
export function HangMuc({ Icon, nhan, phu, onClick, href, ngoai, sac }: {
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  nhan: React.ReactNode;
  phu?: React.ReactNode;
  onClick?: () => void;
  href?: string;
  ngoai?: boolean;
  sac?: string;
}) {
  const ruot = (
    <>
      <span className="giot" style={sac ? { color: sac } : undefined} aria-hidden="true"><Icon size={23} strokeWidth={2.2} /></span>
      <span className="min-w-0 w-full">
        <span className="block text-[1.0625rem] font-bold text-[color:var(--color-ink)]" style={sac ? { color: sac } : undefined}>{nhan}</span>
        {phu && <span className="block text-[14px] font-medium text-[color:var(--color-ink-2)]">{phu}</span>}
      </span>
    </>
  );
  if (href) return <a href={href} className="kinh o-viec flex" {...(ngoai ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{ruot}</a>;
  return <button type="button" onClick={onClick} className="kinh o-viec flex">{ruot}</button>;
}

/** Công tắc bật tắt. Vùng chạm 56px, tay gạt vẽ bên trong; trạng thái còn có dấu tích, không chỉ có màu. */
export function CongTac({ bat, onDoi, nhan, khoa }: { bat: boolean; onDoi: (b: boolean) => void; nhan: string; khoa?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={bat} aria-label={nhan} disabled={khoa} onClick={() => onDoi(!bat)} className="grid shrink-0 place-items-center rounded-full disabled:opacity-50">
      <span className={`relative block h-9 w-16 rounded-full border transition-colors ${bat ? 'border-[#046245] bg-[#067a57]' : 'border-[#7d6a9f] bg-[#e4dcf3]'}`}>
        <span className={`absolute top-1 left-1 grid h-[calc(1.75rem-2px)] w-[calc(1.75rem-2px)] place-items-center rounded-full bg-white shadow-[0_2px_6px_rgba(30,10,70,0.35)] transition-transform duration-200 ${bat ? 'translate-x-7' : ''}`}>
          {bat && <Check size={16} strokeWidth={3.4} className="text-[#046245]" aria-hidden="true" />}
        </span>
      </span>
    </button>
  );
}

/**
 * Lời giải thích dài: màn chỉ hiện nút mở, bác cần thì bấm. ⚠️ Không giấu vào đây `chuaKiem`, câu cảnh báo,
 * hay điều người dùng phải biết TRƯỚC khi bật một thứ gửi dữ liệu đi; những câu đó phải đọc được ngay.
 */
export function GiaiThich({ nhan, children }: { nhan: string; children: React.ReactNode }) {
  return (
    <details className="giai-thich">
      <summary><span>{nhan}</span><ChevronRight size={18} strokeWidth={2.6} aria-hidden="true" /></summary>
      <div>{children}</div>
    </details>
  );
}
