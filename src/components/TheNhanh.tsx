import { useEffect, useRef, useState } from 'react';
import { Copy, Nfc, Printer, Smartphone } from 'lucide-react';
import type { ViewState } from '../App';
import type { Lang } from '../catalog';
import { THE_NHANH, chuTienIch } from '../catalog-tien-ich';
import { LOI_NHANH, gocTrang, type LoiNhanh } from '../lib/loi-tat-nhanh';
import { veQrRaCanvas } from '../lib/tao-ma-qr';
import { DauMan, GiaiThich } from './DauMan';

/** Địa chỉ mà phím tắt iPhone mở. Chữ đứng sau `#` nên không đi theo địa chỉ trang lên máy chủ. */
export const duongPhimTat = (goc: string) => `${goc}/#chia_se=1&autoRun=1&autoSpeak=1&text=`;

const CHU = 'text-[17px] leading-relaxed text-[color:var(--color-ink)]';
function Buoc({ ds }: { ds: string[] }) {
  return (
    <ol className="flex flex-col gap-3">
      {ds.map((x, i) => (
        <li key={x} className="flex items-start gap-3">
          <span aria-hidden="true" className="nut-tim mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[17px] font-black">{i + 1}</span>
          <span className={CHU}>{x}</span>
        </li>
      ))}
    </ol>
  );
}

function ThePhu({ ma, lang, onChep }: { ma: LoiNhanh; lang: Lang; onChep: (s: string) => void }) {
  const o = useRef<HTMLCanvasElement>(null);
  const [hong, setHong] = useState(false);
  const duong = `${gocTrang()}/nhanh/${ma}`;
  const chu = (m: string) => chuTienIch(THE_NHANH, m, lang);
  useEffect(() => { if (o.current) setHong(!veQrRaCanvas(o.current, duong, 200)); }, [duong]);
  return (
    <article className="the-con flex flex-col items-center gap-3 text-center">
      <h3 className="text-[19px] font-black leading-snug">{chu(`T_${ma}`)}</h3>
      <canvas ref={o} role="img" aria-label={chu('QR').replace('{ten}', chu(`T_${ma}`))} className={hong ? 'hidden' : 'h-auto max-w-full rounded-[14px] bg-white p-2'} />
      <p className="mt-auto text-[15px] font-semibold leading-snug [overflow-wrap:anywhere]">{duong.replace('https://', '')}</p>
      <button type="button" onClick={() => onChep(duong)} className="nut-trang khong-in flex w-full items-center justify-center gap-2 rounded-[28px] px-3 text-[16px] font-bold"><Copy size={20} aria-hidden="true" />{chu('CHEP')}</button>
    </article>
  );
}

/** Màn cho CON CHÁU: làm thẻ dán cạnh điện thoại bàn, và phím tắt cho iPhone. */
export function TheNhanh({ setView, lang }: { setView: (v: ViewState) => void; lang: Lang }) {
  const [bao, setBao] = useState<string | null>(null);
  const chu = (m: string) => chuTienIch(THE_NHANH, m, lang);
  const chep = (s: string) => { void navigator.clipboard.writeText(s).then(() => setBao(chu('DA_CHEP')), () => setBao(chu('CHEP_HONG'))); };
  const phimTat = duongPhimTat(gocTrang());
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 overflow-y-auto px-4 pb-28 pt-4 [&>*]:shrink-0" data-man="the_nhanh">
      <DauMan ve={() => setView('settings')} nhanVe={chu('QUAY_LAI')} tieuDe={chu('TIEU_DE')} phu={chu('MO_DAU')} />
      {bao && <p role="status" className={`${CHU} font-bold`}>{bao}</p>}
      <div className="luoi-the">{LOI_NHANH.map((ma) => <ThePhu key={ma} ma={ma} lang={lang} onChep={chep} />)}</div>
      {'print' in window && <button type="button" onClick={() => window.print()} className="nut-tim khong-in flex w-full items-center justify-center gap-2 rounded-[28px] px-4 text-[18px] font-bold"><Printer size={22} aria-hidden="true" />{chu('IN')}</button>}
      <section className="kinh khong-in flex flex-col gap-4 rounded-[26px] p-4">
        <h2 className="flex items-center gap-2 text-[20px] font-black leading-snug"><Nfc size={26} aria-hidden="true" className="shrink-0 text-[#6d28d9]" />{chu('NFC')}</h2>
        <Buoc ds={['N1', 'N2', 'N3', 'N4', 'N5'].map(chu)} />
        <GiaiThich nhan={chu('LUU_Y')}><p className={CHU}>{chu('N_LUU_Y')}</p></GiaiThich>
      </section>
      <section className="kinh khong-in flex flex-col gap-4 rounded-[26px] p-4">
        <h2 className="flex items-center gap-2 text-[20px] font-black leading-snug"><Smartphone size={26} aria-hidden="true" className="shrink-0 text-[#6d28d9]" />{chu('IP')}</h2>
        <p className={CHU}>{chu('IP_MO')}</p>
        <Buoc ds={['I1', 'I2', 'I3', 'I4', 'I5'].map(chu)} />
        <p className="rounded-[18px] bg-[#f5f3ff] p-3 text-[16px] font-semibold leading-snug [overflow-wrap:anywhere]">{phimTat}</p>
        <button type="button" onClick={() => chep(phimTat)} className="nut-trang flex w-full items-center justify-center gap-2 rounded-[28px] px-3 text-[17px] font-bold"><Copy size={20} aria-hidden="true" />{chu('CHEP')}</button>
        <p className={`${CHU} font-semibold`}>{chu('IP_GIOI_HAN')}</p>
      </section>
    </main>
  );
}
