import { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { GIONG_DOC, tra, type Lang } from '../catalog';
import { docChonGiong, luuChonGiong, type ChonGiong, type LoiGoi } from '../lib/giong-doc';
import { docTo, dungDocTo, dsGiongDoc } from '../native';

const NUT = 'w-full min-h-[56px] rounded-2xl border-2 px-4 py-3 text-[17px] font-bold leading-snug text-left flex items-center gap-3';
const mau = (chon: boolean) => (chon ? 'border-[#6d28d9] bg-[#6d28d9] text-white' : 'border-[#d9c6ff] bg-white text-[#2e1065]');

/** Chọn lời gọi và giọng đọc. Bấm một giọng là NGHE THỬ và chọn luôn. */
export function ChonGiongDoc({ lang }: { lang: Lang }) {
  const [chon, setChon] = useState<ChonGiong>(docChonGiong);
  const [ds, setDs] = useState<{ ma: string }[] | null>(null);
  const [hong, setHong] = useState(false);
  const chu = (ma: string) => tra(GIONG_DOC, ma, lang) ?? '';
  const ngon = lang === 'en' ? 'en-US' : 'vi-VN';
  useEffect(() => {
    let con = true;
    void dsGiongDoc(ngon).then((x) => { if (con) setDs(x); });
    return () => { con = false; void dungDocTo(); };
  }, [ngon]);

  const dat = (moi: ChonGiong) => {
    setChon(moi); luuChonGiong(moi); setHong(false);
    void docTo(`${chu(`GOI_${moi.loiGoi}`)} ${chu('CAU_THU')}`, ngon).then((k) => setHong(!k.ok));
  };
  return (
    <section aria-labelledby="chon-giong" className="w-full max-w-[360px] bg-white rounded-3xl p-6 border-2 border-[#2e1065] shadow-[3px_3px_0_#2e1065] mb-6 text-[#1e1b4b]">
      <h3 id="chon-giong" className="text-lg font-bold text-[#4c1d95] mb-2">{chu('TIEU_DE')}</h3>
      <p className="text-[16px] leading-relaxed mb-3">{chu('HUONG_DAN')}</p>
      <div role="group" aria-label={chu('NHAN_LOI_GOI')} className="flex flex-col gap-2 mb-4">
        {(['bac', 'co_chu'] as LoiGoi[]).map((g) => (
          <button key={g} type="button" aria-pressed={chon.loiGoi === g} onClick={() => dat({ ...chon, loiGoi: g })} className={`${NUT} ${mau(chon.loiGoi === g)}`}>
            <Volume2 size={22} aria-hidden="true" className="shrink-0" />{chu(`GOI_${g}`)}
          </button>
        ))}
      </div>
      {ds && ds.length > 1 && (
        <div role="group" aria-label={chu('NHAN_GIONG')} className="flex flex-col gap-2">
          {ds.map((g, i) => {
            const dang = chon.giong === g.ma || (!chon.giong && i === 0);
            return (
              <button key={g.ma} type="button" aria-pressed={dang} onClick={() => dat({ ...chon, giong: g.ma })} className={`${NUT} ${mau(dang)}`}>
                <Volume2 size={22} aria-hidden="true" className="shrink-0" />{chu('GIONG_SO').replace('{so}', String(i + 1))}
              </button>
            );
          })}
        </div>
      )}
      {ds && ds.length <= 1 && <p className="text-[16px] leading-relaxed">{chu(ds.length ? 'MOT_GIONG' : 'CHUA_CAI_GIONG')}</p>}
      {hong && <p role="alert" className="mt-2 text-[16px] font-bold leading-snug">{chu('KHONG_GIONG')}</p>}
    </section>
  );
}
