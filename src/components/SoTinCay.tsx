import { useEffect, useState } from 'react';
import { PhoneCall, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import type { ViewState } from '../App';
import type { Lang } from '../catalog';
import { SO_TIN_CAY, chuTienIch } from '../catalog-tien-ich';
import { useAntiTremorClick } from '../lib/cham-mot-lan';
import { VAI, TOI_DA_MUC, chuanSo, docSoTinCay, doiChieuSo, luuSoTinCay, mucHopLe, trichSo, vaiDuocXung, type LechSo, type LoaiSo, type MucTinCay, type VaiSo } from '../lib/so-tin-cay';
import { goiDienThoai } from '../native';
import { DauMan } from './DauMan';

const chuCua = (lang: Lang) => (ma: string) => chuTienIch(SO_TIN_CAY, ma, lang);
const CHU = 'text-[18px] leading-relaxed text-[color:var(--color-ink)]';

/** Màn sổ. Mọi thứ nằm trên máy này: xem đầu tệp `lib/so-tin-cay.ts`. */
export function ManSoTinCay({ setView, lang }: { setView: (v: ViewState) => void; lang: Lang }) {
  const chu = chuCua(lang);
  const cham = useAntiTremorClick();
  /** `undefined` đang mở, `null` không mở được, `[]` sổ trống. Ba chuyện khác nhau (§4.3). */
  const [ds, setDs] = useState<MucTinCay[] | null | undefined>(undefined);
  const [vai, setVai] = useState<VaiSo>('con_chau');
  const [loai, setLoai] = useState<LoaiSo>('dien_thoai');
  const [ten, setTen] = useState('');
  const [so, setSo] = useState('');
  const [bao, setBao] = useState<string | null>(null);
  const [hoiXoa, setHoiXoa] = useState<string | null>(null);
  useEffect(() => { let con = true; void docSoTinCay().then((x) => { if (con) setDs(x); }); return () => { con = false; }; }, []);

  const cat = async (moi: MucTinCay[], xong: string) => {
    if (await luuSoTinCay(moi)) { setDs(moi); setBao(chu(xong)); return true; }
    setBao(chu('LOI_LUU')); return false;
  };
  const them = async () => {
    if (!ds) return;
    if (!mucHopLe(loai, so)) { setBao(chu('LOI_SO')); return; }
    if (ds.length >= TOI_DA_MUC) { setBao(chu('DAY')); return; }
    const m: MucTinCay = { id: crypto.randomUUID(), vai, loai, ten: ten.trim().slice(0, 40) || chu(`VAI_${vai}`), so: chuanSo(so) };
    if (await cat([...ds.filter((x) => !(x.vai === vai && x.so === m.so)), m], 'DA_LUU')) { setTen(''); setSo(''); }
  };
  const chon = (dang: boolean) => `o-viec flex text-[17px] font-bold ${dang ? 'nut-tim' : 'kinh text-[#2e1065]'}`;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 overflow-y-auto px-4 pb-28 pt-4 [&>*]:shrink-0" data-man="so_tin_cay">
      <DauMan ve={() => setView('settings')} nhanVe={chu('QUAY_LAI')} tieuDe={chu('TIEU_DE')} phu={chu('MO_DAU')} />
      {ds === null && <p role="alert" className={`${CHU} font-bold`}>{chu('KHONG_MO')}</p>}
      {ds?.length === 0 && <p className={CHU}>{chu('TRONG')}</p>}
      {!!ds?.length && (
        <ul className="luoi-o list-none">
          {ds.map((m) => (
            <li key={m.id} className="kinh flex flex-col gap-1 rounded-[26px] p-4">
              <span className="text-[18px] font-black leading-snug text-[color:var(--color-ink)] [overflow-wrap:anywhere]">{m.ten}</span>
              <span className="text-[14px] font-medium leading-snug text-[color:var(--color-ink-2)]">{chu(`VAI_${m.vai}`)} · {chu(`LOAI_${m.loai}`)}</span>
              <span className="text-[18px] font-bold leading-snug [overflow-wrap:anywhere]">{m.so}</span>
              {hoiXoa === m.id ? (
                <span className="mt-2 flex flex-col gap-3">
                  <button type="button" onClick={cham(() => setHoiXoa(null))} className="nut-trang rounded-[28px] px-3 text-[16px] font-bold">{chu('GIU_LAI')}</button>
                  <button type="button" onClick={cham(() => { setHoiXoa(null); void cat(ds.filter((x) => x.id !== m.id), 'DA_XOA'); })} className="nut-do rounded-[28px] px-3 text-[16px] font-bold">{chu('XOA_THAT')}</button>
                </span>
              ) : (
                <button type="button" onClick={cham(() => setHoiXoa(m.id))} aria-label={chu('XOA_TEN').replace('{ten}', m.ten)} className="nut-trang mt-2 flex items-center justify-center gap-2 rounded-[28px] px-3 text-[16px] font-bold"><Trash2 size={20} aria-hidden="true" />{chu('XOA')}</button>
              )}
            </li>
          ))}
        </ul>
      )}
      {bao && <p role="status" className={`${CHU} font-bold`}>{bao}</p>}
      {ds && (
        <section aria-labelledby="stc-them" className="kinh flex flex-col gap-4 rounded-[26px] p-4">
          <h2 id="stc-them" className="text-[20px] font-black leading-snug text-[color:var(--color-ink)]">{chu('THEM')}</h2>
          <p className={`${CHU} font-semibold`}>{chu('DAN')}</p>
          <div role="group" aria-label={chu('CUA_AI')} className="luoi-o">
            {VAI.map((v) => <button key={v} type="button" aria-pressed={vai === v} onClick={() => setVai(v)} className={chon(vai === v)}>{chu(`VAI_${v}`)}</button>)}
          </div>
          <div role="group" aria-label={chu('LOAI')} className="luoi-o">
            {(['dien_thoai', 'tai_khoan'] as const).map((l) => <button key={l} type="button" aria-pressed={loai === l} onClick={() => setLoai(l)} className={chon(loai === l)}>{chu(`LOAI_${l}`)}</button>)}
          </div>
          <label className="flex flex-col gap-2 text-[17px] font-bold">{chu('TEN')}<input value={ten} maxLength={40} onChange={(e) => setTen(e.target.value)} placeholder={chu(`VAI_${vai}`)} className="o-nhap w-full rounded-[22px] px-4 text-[18px]" /></label>
          <label className="flex flex-col gap-2 text-[17px] font-bold">{chu(`LOAI_${loai}`)}<input value={so} inputMode={loai === 'dien_thoai' ? 'tel' : 'numeric'} autoComplete="off" onChange={(e) => setSo(e.target.value)} className="o-nhap w-full rounded-[22px] px-4 text-[18px]" /></label>
          <button type="button" data-vai-tro="nut-chinh" disabled={!so.trim()} onClick={cham(() => { void them(); })} className="nut-tim flex w-full items-center justify-center gap-2 rounded-[28px] px-4 py-3 text-[18px] font-bold"><Plus size={22} aria-hidden="true" />{chu('LUU')}</button>
        </section>
      )}
      <p className="text-[16px] leading-relaxed text-[color:var(--color-ink-2)]">{chu('O_DAU')}</p>
    </main>
  );
}

/**
 * Khung đối chiếu trên màn kết quả. Chỉ hiện khi LỆCH. Trùng, hoặc bác chưa lưu số nào, thì không hiện gì: im lặng ở
 * đây không có nghĩa là số đó đúng, nên cũng không có câu nào nói vậy.
 */
export function useLechSo({ vanBan, stkQr, nguoiThan, bat }: {
  vanBan: string; stkQr?: string | null; nguoiThan: readonly { name: string; phone: string }[]; bat: boolean;
}): { lech: LechSo[]; xong: boolean; khongMo: boolean } {
  const [kq, setKq] = useState<{ lech: LechSo[]; tin: string | null; khongMo: boolean }>({ lech: [], tin: null, khongMo: false });
  useEffect(() => {
    if (!bat) return;
    let con = true;
    void docSoTinCay().then((ds) => {
      if (!con) return;
      const tuGiaDinh: MucTinCay[] = nguoiThan.filter((n) => mucHopLe('dien_thoai', n.phone)).map((n, i) => ({ id: `gd${i}`, vai: 'con_chau', loai: 'dien_thoai', ten: n.name, so: n.phone }));
      setKq({ lech: doiChieuSo(vanBan, stkQr, [...(ds ?? []), ...tuGiaDinh]), tin: vanBan,
        // Không mở được sổ mà tin có xưng vai và có số: đó là thứ đáng lẽ phải so, nên phải khai (§4.3).
        khongMo: ds === null && vaiDuocXung(vanBan).length > 0 && trichSo(vanBan, stkQr).length > 0 });
    });
    return () => { con = false; };
  }, [vanBan, stkQr, nguoiThan, bat]);
  // Kết quả của tin trước không được hiện hay đọc cho tin sau.
  const xong = kq.tin === vanBan;
  return bat ? { lech: xong ? kq.lech : [], xong, khongMo: xong && kq.khongMo } : { lech: [], xong: true, khongMo: false };
}

/** Câu máy đọc to. Không đọc dãy số: nghe mười con số chỉ làm rối. */
export const cauDocLech = (lech: readonly LechSo[], lang: Lang): string =>
  lech.map((l) => chuTienIch(SO_TIN_CAY, l.loai === 'tai_khoan' ? 'DOC_LECH_TK' : 'DOC_LECH_DT', lang).replace('{ten}', l.tenDaLuu.join(', '))).join(' ');

export function TheDoiChieuSo({ lech, lang }: { lech: readonly LechSo[]; lang: Lang }) {
  const chu = chuCua(lang);
  const cham = useAntiTremorClick();
  if (!lech.length) return null;
  const goi = lech.find((l) => l.soGoi)?.soGoi;
  return (
    <section role="note" data-vai-tro="doi-chieu-so" className="mb-3 w-full rounded-[22px] border-4 border-[#5b2100] bg-[#ffd84d] p-4 text-left text-[#2b1000]">
      {lech.map((l) => (
        <p key={`${l.vai}${l.soLa}`} className="mb-2 flex items-start gap-2 text-[20px] font-black leading-snug">
          <ShieldAlert size={26} aria-hidden="true" className="shrink-0" />
          <span className="[overflow-wrap:anywhere]">{chu(l.loai === 'tai_khoan' ? 'LECH_TK' : 'LECH_DT').replace('{so}', l.soLa).replace('{ten}', l.tenDaLuu.join(', '))}</span>
        </p>
      ))}
      <p className="text-[18px] font-bold leading-snug">{chu('LECH_VIEC')}</p>
      {goi && <button type="button" onClick={cham(() => goiDienThoai(goi))} className="nut-trang mt-3 flex w-full items-center justify-center gap-2 rounded-[28px] px-4 py-3 text-[18px] font-bold"><PhoneCall size={22} aria-hidden="true" />{chu('GOI_DA_LUU')}</button>}
    </section>
  );
}
