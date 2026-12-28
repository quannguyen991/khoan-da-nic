import { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { GIONG_DOC, tra, type Lang } from '../catalog';
import { docChonGiong, luuChonGiong, type ChonGiong, type LoiGoi } from '../lib/giong-doc';
import { docTo, dungDocTo, dsGiongDoc } from '../native';
import { DOC_TO, chuTienIch } from '../catalog-tien-ich';
import { docXungHo } from '../lib/xung-ho';
import { docTuDocHet, luuTuDocHet } from '../lib/tu-doc';
import { CongTac } from './DauMan';

const NUT = 'o-viec flex text-[17px] font-bold';
const mau = (chon: boolean) => (chon ? 'nut-tim' : 'kinh text-[#2e1065]');

/** Chọn lời gọi và giọng đọc. Bấm một giọng là NGHE THỬ và chọn luôn. */
export function ChonGiongDoc({ lang }: { lang: Lang }) {
  const [chon, setChon] = useState<ChonGiong>(docChonGiong);
  const [ds, setDs] = useState<{ ma: string }[] | null>(null);
  const [hong, setHong] = useState(false);
  const [tuDoc, setTuDoc] = useState(docTuDocHet);
  const chu = (ma: string) => tra(GIONG_DOC, ma, lang) ?? '';
  const ngon = lang === 'en' ? 'en-US' : 'vi-VN';
  useEffect(() => {
    let con = true;
    void dsGiongDoc(ngon).then((x) => { if (con) setDs(x); });
    return () => { con = false; void dungDocTo(); };
  }, [ngon]);

  const dat = (moi: ChonGiong) => {
    setChon(moi); luuChonGiong(moi); setHong(false);
    void docTo(`${chu(`GOI_${docXungHo() === 'ban' ? 'ban' : moi.loiGoi}`)} ${chu('CAU_THU')}`, ngon).then((k) => setHong(!k.ok));
  };
  return (
    <section aria-labelledby="chon-giong" className="kinh w-full rounded-[26px] p-4">
      <h3 id="chon-giong" className="text-[1.0625rem] font-bold text-[color:var(--color-ink)] mb-1">{chu('TIEU_DE')}</h3>
      <div className="mb-4 flex items-center justify-between gap-3 rounded-[22px] bg-white/60 p-3">
        <span className="text-[17px] font-bold leading-snug text-[color:var(--color-ink)]">
          {chuTienIch(DOC_TO, 'CONG_TAC', lang)}
          <span className="block text-[15px] font-medium">{chuTienIch(DOC_TO, 'CONG_TAC_Y', lang)}</span>
        </span>
        <CongTac bat={tuDoc} nhan={chuTienIch(DOC_TO, 'CONG_TAC', lang)} onDoi={(b) => { setTuDoc(b); luuTuDocHet(b); }} />
      </div>
      <p className="text-[16px] leading-relaxed mb-3">{chu('HUONG_DAN')}</p>
      {/* Đã chọn xưng "bạn" thì lời gọi theo luôn, không hỏi lại "bác" hay "cô chú". */}
      {docXungHo() === 'bac' && <div role="group" aria-label={chu('NHAN_LOI_GOI')} className="luoi-o mb-4">
        {(['bac', 'co_chu'] as LoiGoi[]).map((g) => (
          <button key={g} type="button" aria-pressed={chon.loiGoi === g} onClick={() => dat({ ...chon, loiGoi: g })} className={`${NUT} ${mau(chon.loiGoi === g)}`}>
            <Volume2 size={22} aria-hidden="true" className="shrink-0" />{chu(`GOI_${g}`)}
          </button>
        ))}
      </div>}
      {ds && ds.length > 1 && (
        <div role="group" aria-label={chu('NHAN_GIONG')} className="luoi-o">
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
