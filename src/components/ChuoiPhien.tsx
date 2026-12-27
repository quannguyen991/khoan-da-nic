import { useState } from 'react';
import { Link2, ShieldAlert, Users } from 'lucide-react';
import { CHUOI_PHIEN, HOI_NGUOI_THAN, tra, type Lang } from '../catalog';
import { docChuoi, laChuoi, laLuaLanHai, xoaChuoi } from '../lib/chuoi-phien';
import { banTomTat } from '../lib/hoi-nguoi-than';
import { moBangChiaSe } from '../native';

const THE = 'w-full mb-2 rounded-[22px] bg-white p-4 text-left text-[color:var(--color-ink)] shadow-[0_12px_28px_-14px_rgba(20,16,50,0.6)]';
const NUT_PHU = 'w-full min-h-[56px] rounded-[18px] border-2 border-[#d9c6ff] bg-white text-[color:var(--color-ink)] font-bold text-[17px] px-4 py-3 leading-snug';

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

type KetQua = 'da_mo' | 'da_chep' | 'khong_duoc' | null;

/** Bác bấm → xem trước → bấm lần nữa mới mở bảng chia sẻ. */
export function HoiNguoiThan({ nhan, maLyDo, vanBan, lang }: {
  nhan: string | null; maLyDo: readonly string[]; vanBan: string; lang: Lang;
}) {
  const [mo, setMo] = useState(false);
  const [kemTin, setKemTin] = useState(false);
  const [kq, setKq] = useState<KetQua>(null);
  const chu = (ma: string) => tra(HOI_NGUOI_THAN, ma, lang);
  if (!mo) {
    return (
      <button type="button" className={`${NUT_PHU} mb-3 flex items-center justify-center gap-2`} onClick={() => setMo(true)}>
        <Users size={22} aria-hidden="true" className="shrink-0" />{chu('NUT_MO')}
      </button>
    );
  }
  const ban = banTomTat({ nhan, maLyDo, vanBan, kemTin, lang });
  return (
    <section aria-labelledby="hoi-nguoi-than" className={THE}>
      <h3 id="hoi-nguoi-than" className="text-[18px] font-black leading-snug">{chu('TIEU_DE')}</h3>
      <pre className="mt-2 whitespace-pre-wrap break-words rounded-2xl bg-[#f6f1ff] p-3 font-sans text-[16px] leading-relaxed">{ban}</pre>
      {vanBan.trim() && (
        <label className="mt-2 flex min-h-[52px] items-center gap-3 text-[16px] leading-snug">
          <input type="checkbox" checked={kemTin} onChange={(e) => { setKemTin(e.target.checked); setKq(null); }} className="h-7 w-7 shrink-0" />
          {chu('KEM_TIN')}
        </label>
      )}
      {kemTin && <p className="text-[15px] font-bold leading-snug">{chu('NHAC_TEN')}</p>}
      <button
        type="button"
        data-vai-tro="nut-chinh"
        className="mt-3 w-full min-h-[56px] rounded-[18px] bg-[#6d28d9] px-4 py-3 text-[17px] font-bold leading-snug text-white"
        onClick={() => { void moBangChiaSe(ban).then(setKq); }}
      >
        {chu('NUT_GUI')}
      </button>
      {kq && <p role="status" className="mt-2 text-[16px] font-bold leading-snug">{chu(`KQ_${kq}`)}</p>}
    </section>
  );
}
