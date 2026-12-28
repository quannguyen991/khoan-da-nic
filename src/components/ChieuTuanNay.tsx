import { useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { CHIEU, chuTienIch } from '../catalog-tien-ich';
import type { Lang } from '../catalog';
import { chieuCuaTuan } from '../data/chieu-tuan-nay';
import { useAntiTremorClick } from '../lib/cham-mot-lan';

/** Một chuyện mỗi tuần: nghe, một câu hỏi, rồi lời giải thích. Không chấm đúng sai, không lưu câu trả lời. */
export function ChieuTuanNay({ lang, dangDoc, nghe }: { lang: Lang; dangDoc: string | null; nghe: (ma: string, bai: string) => void }) {
  const [ch] = useState(() => chieuCuaTuan());
  const [daChon, setDaChon] = useState(false);
  const cham = useAntiTremorClick();
  const chu = (m: string) => chuTienIch(CHIEU, m, lang);
  const maKe = `tuan_${ch.ma}`;
  const dang = dangDoc === maKe;
  const chon = () => { setDaChon(true); nghe(`${maKe}_giai`, ch.giai[lang]); };
  const NUT = 'flex w-full items-center justify-center gap-2 rounded-[28px] px-4 py-3 text-[19px] font-black leading-snug';
  return (
    <section aria-labelledby="chieu-tuan" className="kinh flex flex-col gap-4 rounded-[26px] p-4">
      <div>
        <p className="text-[16px] font-bold leading-snug text-[color:var(--color-ink-2)]">{chu('TIEU_DE')}</p>
        <h2 id="chieu-tuan" className="text-[23px] font-black leading-snug text-[color:var(--color-ink)]">{ch.ten[lang]}</h2>
      </div>
      <button type="button" data-vai-tro="nut-chinh" onClick={cham(() => nghe(maKe, `${ch.ke[lang]} ${ch.hoi[lang]}`))} className={`nut-tim ${NUT}`}>
        {dang ? <Square size={24} aria-hidden="true" /> : <Volume2 size={24} aria-hidden="true" />}{chu(dang ? 'DUNG' : 'NGHE')}
      </button>
      <details><summary className="cursor-pointer text-[16px] font-bold text-[#4c1d95]">{chu('XEM_CHU')}</summary><p className="text-[18px] leading-relaxed">{ch.ke[lang]}</p></details>
      <p className="text-[20px] font-black leading-snug text-[color:var(--color-ink)]">{ch.hoi[lang]}</p>
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
        {(ch.ma.length % 2 ? [ch.a, ch.b] : [ch.b, ch.a]).map((x) => <button key={x.vi} type="button" onClick={cham(chon)} className={`nut-trang min-h-[72px] ${NUT}`}>{x[lang]}</button>)}
      </div>
      {daChon && <p role="status" className="rounded-[20px] bg-[#f5f3ff] p-4 text-[19px] font-semibold leading-relaxed text-[color:var(--color-ink)]">{ch.giai[lang]}</p>}
      <p className="text-[15px] leading-relaxed text-[color:var(--color-ink-2)]">{chu('TU_VIET')}</p>
    </section>
  );
}
