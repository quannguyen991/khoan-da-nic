import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { ChevronsRight, HandCoins, PhoneCall, PhoneIncoming, TriangleAlert } from 'lucide-react';
import type { Lang } from '../catalog';
import { TRUOT, chuTienIch } from '../catalog-tien-ich';

/**
 * THANH TRƯỢT XÁC NHẬN — thay nút OK trước một việc nhạy cảm (27/12/2026).
 *
 * Nút OK bấm theo thói quen; kéo hết một quãng thì phải chủ ý. Hình dáng cố ý không
 * giống thông báo hay hộp thoại thường ngày.
 *
 * ⚠️ BA ĐIỀU KHÔNG ĐƯỢC BỎ:
 *  1. CHỈ DÙNG CHO VIỆC NHẠY CẢM ("vẫn chuyển", "vẫn chép số tài khoản"). Lối ra của bác
 *     ("Tôi ổn", "Quay lại", "Thôi") luôn là nút MỘT CHẠM (§4.6).
 *  2. Có cách làm KHÔNG CẦN KÉO: phím mũi tên và nút "từng nấc" (WCAG 2.2, SC 2.5.7).
 *     Tay run kéo không nổi thì vẫn làm được việc của mình.
 *  3. Không đồng hồ, không tự trượt về trong lúc bác đang kéo.
 */
const TAY = 56;

export function ThanhTruotXacNhan({ lang, nhan, onXong }: { lang: Lang; nhan?: string; onXong: () => void }) {
  const [muc, setMuc] = useState(0);
  const [xong, setXong] = useState(false);
  const [nac, setNac] = useState(0);
  const o = useRef<HTMLDivElement>(null);
  const lech = useRef<number | null>(null);
  const daGoi = useRef(false);
  const chu = (ma: string) => chuTienIch(TRUOT, ma, lang);
  const cau = nhan ?? chu('KEO');

  const chot = () => {
    if (daGoi.current) return;
    daGoi.current = true;
    setMuc(100); setXong(true);
    onXong();
  };
  const doQuang = () => Math.max(1, (o.current?.clientWidth ?? TAY + 1) - TAY - 8);

  const nam = (e: PointerEvent<HTMLSpanElement>) => {
    if (xong) return;
    lech.current = e.clientX - (muc / 100) * doQuang();
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const keo = (e: PointerEvent<HTMLSpanElement>) => {
    if (lech.current === null || xong) return;
    setMuc(Math.min(100, Math.max(0, ((e.clientX - lech.current) / doQuang()) * 100)));
  };
  const tha = () => {
    if (lech.current === null) return;
    lech.current = null;
    if (muc >= 95) chot(); else setMuc(0);
  };
  const phim = (e: KeyboardEvent) => {
    if (xong) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); const m = Math.min(100, muc + 10); setMuc(m); if (m >= 100) chot(); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setMuc(Math.max(0, muc - 10)); }
    if (e.key === 'Home' || e.key === 'Escape') { e.preventDefault(); setMuc(0); }
  };
  const bamNac = () => { const n = nac + 1; setNac(n); setMuc(n * 25); if (n >= 4) chot(); };

  return (
    <div data-thanh-truot="xac-nhan">
      <div ref={o} className="relative w-full overflow-hidden rounded-[18px] border-2 border-[#2e1065] bg-white p-1 select-none">
        <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-[#ede9fe]" style={{ width: `calc(${muc}% * 0.8 + ${muc > 0 ? TAY / 2 : 0}px)` }} />
        <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center pl-[64px] pr-3 text-center text-[18px] font-bold leading-snug text-[#1e1b4b]">{xong ? chu('XONG') : cau}</span>
        <span
          role="slider" tabIndex={0} aria-label={cau} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(muc)}
          aria-valuetext={xong ? chu('XONG') : `${Math.round(muc)}%`} aria-disabled={xong}
          onPointerDown={nam} onPointerMove={keo} onPointerUp={tha} onPointerCancel={tha} onKeyDown={phim}
          className="relative z-10 flex cursor-grab items-center justify-center rounded-[14px] bg-[#6d28d9] text-white"
          style={{ width: TAY, height: TAY, touchAction: 'none', transform: `translateX(${(muc / 100) * doQuang()}px)` }}
        ><ChevronsRight size={30} aria-hidden="true" /></span>
      </div>
      {!xong && (
        <button type="button" onClick={bamNac} className="mt-2 w-full rounded-[18px] px-4 py-3 text-[17px] font-bold leading-snug text-[#1e1b4b] underline underline-offset-4">
          {nac > 0 ? chu('NAC').replace('{n}', String(nac)) : chu('TUNG_NAC')}
        </button>
      )}
    </div>
  );
}

/** Ba ô hình đi theo thứ tự. Chữ đi kèm hình, không dựa riêng vào màu. */
export function BaOHinh({ lang }: { lang: Lang }) {
  const o = [['NGUOI_LA', PhoneIncoming], ['KHOAN_CHUYEN', HandCoins], ['GOI_CON', PhoneCall]] as const;
  return (
    <ol className="grid grid-cols-3 gap-2">
      {o.map(([ma, Icon]) => (
        <li key={ma} className="flex flex-col items-center gap-2 text-center">
          <span aria-hidden="true" className="flex h-[64px] w-[64px] items-center justify-center rounded-full bg-[#ede9fe] text-[#2e1065]"><Icon size={32} strokeWidth={2.4} /></span>
          <span className="text-[18px] font-bold leading-snug text-[#1e1b4b]">{chuTienIch(TRUOT, ma, lang)}</span>
        </li>
      ))}
    </ol>
  );
}

/**
 * BA BƯỚC THẲNG HÀNG trước việc nhạy cảm: xem chỗ chưa khớp → nghĩ xem ai bảo → tự quyết.
 * Mỗi bước một màn nhỏ, không quay vòng, bước nào cũng có nút thôi.
 */
export function BaBuocXacNhan({ lang, mauThuan, giuaBuoc, nhanTruot, onLam, onThoi }: {
  lang: Lang; mauThuan: ReactNode; giuaBuoc?: ReactNode; nhanTruot?: string; onLam: () => void; onThoi: () => void;
}) {
  const [b, setB] = useState<1 | 2 | 3>(1);
  const chu = (ma: string) => chuTienIch(TRUOT, ma, lang);
  return (
    <section aria-label={chu(`B${b}`)} data-ba-buoc={b} className="flex flex-col gap-4 rounded-[22px] border-[3px] border-double border-[#2e1065] bg-white p-4">
      <p className="text-[18px] font-bold text-[#4c1d95]">{chu('BUOC').replace('{n}', String(b))}</p>
      <h2 className="flex items-start gap-2 text-[22px] font-black leading-snug text-[#1e1b4b]"><TriangleAlert size={26} aria-hidden="true" className="mt-0.5 shrink-0 text-[#8b0000]" />{chu(`B${b}`)}</h2>
      {b === 1 && <div role="alert" className="rounded-[18px] bg-[#fff1f2] p-4 text-[20px] font-bold leading-snug text-[#7f1d1d]">{mauThuan}</div>}
      {b === 2 && <><BaOHinh lang={lang} />{giuaBuoc}</>}
      {b === 3 && <ThanhTruotXacNhan lang={lang} nhan={nhanTruot} onXong={onLam} />}
      <button type="button" onClick={onThoi} data-vai-tro="nut-chinh" className="w-full rounded-[18px] bg-[#6d28d9] px-4 py-3 text-[18px] font-bold leading-snug text-white">{chu('KHONG_LAM')}</button>
      {b < 3 && <button type="button" onClick={() => setB((b + 1) as 2 | 3)} className="w-full rounded-[18px] border-2 border-[#2e1065] bg-white px-4 py-3 text-[18px] font-bold leading-snug text-[#1e1b4b]">{chu('XEM_KY')}</button>}
    </section>
  );
}
