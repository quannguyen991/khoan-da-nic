import { useState } from 'react';
import { Link2, ShieldAlert } from 'lucide-react';
import { CHUOI_PHIEN, tra, type Lang } from '../catalog';
import { docChuoi, laChuoi, laLuaLanHai, xoaChuoi } from '../lib/chuoi-phien';

const THE = 'w-full mb-2 rounded-[22px] bg-white p-4 text-left text-[color:var(--color-ink)] shadow-[0_12px_28px_-14px_rgba(20,16,50,0.6)]';
const NUT_PHU = 'nut-trang w-full min-h-[56px] rounded-[28px] text-[color:var(--color-ink)] font-bold text-[17px] px-4 py-3 leading-snug';

/** Kẻ lừa lần hai nhắm đúng người vừa mất tiền: một câu dứt khoát, đứng riêng. */
export function CanhBaoLuaLanHai({ maLyDo, daMatTien, lang }: { maLyDo: readonly string[]; daMatTien: boolean; lang: Lang }) {
  if (!laLuaLanHai(maLyDo) && !daMatTien) return null;
  return (
    <div role="note" className={THE}>
      <p className="flex items-start gap-2 text-[18px] font-black leading-snug">
        <ShieldAlert size={24} aria-hidden="true" className="shrink-0 text-red-700" />{tra(CHUOI_PHIEN, 'LAN_HAI_TIEU_DE', lang)}
      </p>
      <p className="mt-2 text-[16px] leading-relaxed">{tra(CHUOI_PHIEN, 'LAN_HAI_CHU', lang)}</p>
    </div>
  );
}

/** Các bước đã thấy qua nhiều tin trong lần mở app này. Không đổi mức — xem `lib/chuoi-phien.ts`. */
export function ChuoiPhien({ lang }: { lang: Lang }) {
  const [chuoi, setChuoi] = useState(() => docChuoi());
  if (!laChuoi(chuoi)) return null;
  return (
    <section aria-labelledby="chuoi-phien" className={THE}>
      <h3 id="chuoi-phien" className="flex items-start gap-2 text-[18px] font-black leading-snug">
        <Link2 size={24} aria-hidden="true" className="shrink-0 text-[#6d28d9]" />
        {(tra(CHUOI_PHIEN, 'TIEU_DE', lang) ?? '').replace('{so}', String(chuoi.soTin))}
      </h3>
      {chuoi.kichBan?.length ? (
        <p className="mt-2 text-[16px] font-bold leading-relaxed">
          {tra(CHUOI_PHIEN, 'GIONG_KICH_BAN', lang)} {chuoi.kichBan.map((k) => tra(CHUOI_PHIEN, `kb_${k}`, lang)).join(' · ')}
        </p>
      ) : null}
      <ol className="mt-2 list-decimal pl-6 text-[16px] leading-relaxed">
        {chuoi.buoc.map((b) => <li key={b}>{tra(CHUOI_PHIEN, b, lang)}</li>)}
      </ol>
      <p className="mt-2 text-[16px] font-bold leading-relaxed">{tra(CHUOI_PHIEN, 'LOI_KHUYEN', lang)}</p>
      <p className="mt-2 text-[14px] leading-relaxed">{tra(CHUOI_PHIEN, 'TU_XOA', lang)}</p>
      <button type="button" className={`${NUT_PHU} mt-3`} onClick={() => { xoaChuoi(); setChuoi(docChuoi()); }}>
        {tra(CHUOI_PHIEN, 'NUT_XOA', lang)}
      </button>
    </section>
  );
}
