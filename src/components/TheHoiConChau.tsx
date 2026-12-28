import { useState } from 'react';
import { MessageSquare, Users } from 'lucide-react';
import { HOI_NGUOI_THAN, tra, type Lang } from '../catalog';
import { useAntiTremorClick } from '../lib/cham-mot-lan';
import { banTomTat } from '../lib/hoi-nguoi-than';
import { moBangChiaSe } from '../native';

/**
 * THẺ HỎI NHANH CON CHÁU (Pha 5) — bác bấm một lần là bảng chia sẻ của điện thoại mở ra với thẻ đã soạn. Zalo nằm trong bảng đó.
 *
 * ⚠️ KHÔNG TỰ GỬI. App chỉ mở bảng hoặc soạn sẵn tin; chọn người và bấm gửi là bác.
 * ⚠️ Mặc định thẻ chỉ có chữ từ catalog (mức, kiểu lừa, tối đa ba dấu hiệu), không có câu nào trong tin. Vì vậy mới bấm một lần
 *    được. Muốn kèm nội dung tin thì bác tự bật ở phần xem trước, và nội dung đó đã che số, link, email.
 */
export function TheHoiConChau({ nhan, maLyDo, hoKichBan, vanBan, nguoiThan, lang, onMo, gon = false }: {
  nhan: string | null; maLyDo: readonly string[]; hoKichBan: string | null; vanBan: string;
  nguoiThan?: { name: string; phone: string } | null; lang: Lang; onMo?: () => void;
  /** Màn khẩn cấp: chỉ một nút. Bảng chia sẻ của máy vẫn cho bác xem thẻ trước khi gửi. */
  gon?: boolean;
}) {
  const [kemTin, setKemTin] = useState(false);
  const [kq, setKq] = useState<'da_mo' | 'da_chep' | 'khong_duoc' | null>(null);
  const cham = useAntiTremorClick();
  const chu = (ma: string) => tra(HOI_NGUOI_THAN, ma, lang) ?? '';
  const ban = banTomTat({ nhan, maLyDo, hoKichBan, vanBan, kemTin, lang });
  const so = nguoiThan?.phone.replace(/[^\d+]/g, '');
  return (
    <section data-vai-tro="hoi-con-chau" className="mb-3 flex w-full flex-col gap-3">
      <button type="button" data-vai-tro="nut-chinh" onClick={cham(() => { onMo?.(); void moBangChiaSe(ban).then(setKq); })} className="nut-trang flex w-full items-center justify-center gap-2 rounded-[28px] px-4 py-3 text-[18px] font-black leading-snug">
        <Users size={24} aria-hidden="true" className="shrink-0" />{chu('NUT_MO')}
      </button>
      {kq && <p role="status" className="rounded-[18px] bg-white px-4 py-3 text-[17px] font-bold leading-snug text-[color:var(--color-ink)]">{chu(`KQ_${kq}`)}</p>}
      {!gon && <details className="kinh-toi rounded-[22px] px-4 text-white">
        <summary className="cursor-pointer text-center text-[16px] font-bold">{chu('XEM_TRUOC')}</summary>
        <div className="flex flex-col gap-3 pb-4">
          <pre className="whitespace-pre-wrap break-words rounded-2xl bg-white p-3 font-sans text-[16px] leading-relaxed text-[color:var(--color-ink)]">{ban}</pre>
          {vanBan.trim() && (
            <label className="flex min-h-[56px] items-center gap-3 text-[16px] font-semibold leading-snug">
              <input type="checkbox" checked={kemTin} onChange={(e) => { setKemTin(e.target.checked); setKq(null); }} className="h-7 w-7 shrink-0" />{chu('KEM_TIN')}
            </label>
          )}
          {kemTin && <p className="text-[16px] font-bold leading-snug">{chu('NHAC_TEN')}</p>}
          {so && (
            <a href={`sms:${so}?body=${encodeURIComponent(ban)}`} onClick={cham(onMo)} className="nut-toi flex w-full items-center justify-center gap-2 rounded-[28px] px-4 py-3 text-[17px] font-bold leading-snug">
              <MessageSquare size={22} aria-hidden="true" className="shrink-0" />{chu('SOAN_SMS').replace('{ten}', nguoiThan?.name ?? '')}
            </a>
          )}
        </div>
      </details>}
    </section>
  );
}
