import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ExternalLink, ImageUp, Landmark, MessageSquare, Package, PhoneCall, Pill, Radio, SearchCheck, Share2, ShieldBan, Square, Volume2 } from 'lucide-react';
import type { ViewState } from '../App';
import type { Lang } from '../catalog';
import { TIEN_ICH, TIN_MAO, chuTienIch } from '../catalog-tien-ich';
import { DnsRieng } from './DnsRieng';
import { CHUYEN, TOC_DO_RADIO } from '../data/radio-khoan-da';
import { SO_CONG_ICH, duongGoi } from '../data/tong-dai-cong-ich';
import { kiemQuangCao, type KetQuaQuangCao } from '../lib/kiem-quang-cao';
import { docTo, dungDocTo, moBangChiaSe, ocrAnhTaiMay } from '../native';
import { DauMan } from './DauMan';
import { ChieuTuanNay } from './ChieuTuanNay';

/**
 * VIỆC HẰNG NGÀY — radio, danh bạ công ích, kiểm quảng cáo thuốc, đơn 0 đồng.
 *
 * ⚠️ Không đăng nhập, không điểm, không chuỗi ngày, không quảng cáo.
 * ⚠️ Ảnh quảng cáo đi qua bộ chọn ảnh của hệ điều hành (`<input type=file>`): app chỉ
 * nhận đúng tấm bác chọn, không xin quyền đọc kho ảnh.
 */
type Muc = 'radio' | 'danh_ba' | 'tin_mao' | 'quang_cao' | 'don_hang' | 'dns';

const KHUNG = 'kinh rounded-[26px]';
const NUT = 'w-full min-h-[56px] rounded-[28px] px-4 py-3 text-[18px] font-bold leading-snug flex items-center justify-center gap-2';
const TIM = `${NUT} nut-tim`;
const TRANG = `${NUT} nut-trang`;
const CHU = 'text-[18px] leading-relaxed text-[#1e1b4b]';
const ngayHien = (iso: string) => iso.split('-').reverse().join('/');

export function TienIchHangNgay({ setView, lang, onKiem, moSan }: {
  setView: (v: ViewState) => void; lang: Lang; onKiem: (vanBan: string) => void; moSan?: Muc;
}) {
  const [mo, setMo] = useState<Muc | null>(moSan ?? 'radio');
  const [dangDoc, setDangDoc] = useState<string | null>(null);
  const [loiRadio, setLoiRadio] = useState<string | null>(null);
  const [vanBan, setVanBan] = useState('');
  const [kq, setKq] = useState<KetQuaQuangCao | null>(null);
  const [tt, setTt] = useState<'dang' | 'khong_doc' | null>(null);
  const oTep = useRef<HTMLInputElement>(null);
  const luot = useRef(0);
  const chu = (ma: string) => chuTienIch(TIEN_ICH, ma, lang);

  useEffect(() => () => { void dungDocTo(); }, []);

  const nghe = async (ma: string, bai: string) => {
    const l = luot.current += 1;
    setLoiRadio(null);
    if (dangDoc === ma) { setDangDoc(null); await dungDocTo(); return; }
    setDangDoc(ma);
    const r = await docTo(bai, lang === 'en' ? 'en-US' : 'vi-VN', { tocDo: TOC_DO_RADIO, khiXong: () => { if (l === luot.current) setDangDoc(null); } });
    if (l !== luot.current) return;
    if (!r.ok) { setDangDoc(null); setLoiRadio(chu('RD_KHONG_GIONG')); }
  };
  const gui = async (bai: string) => {
    const r = await moBangChiaSe(bai);
    setLoiRadio(chu(r === 'da_mo' ? 'RD_DA_MO' : r === 'da_chep' ? 'RD_DA_CHEP' : 'RD_KHONG_DUOC'));
  };
  const chonAnh = async (f: File | undefined) => {
    if (!f) return;
    setTt('dang'); setKq(null);
    const url = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => ok(''); r.readAsDataURL(f); });
    const o = url ? await ocrAnhTaiMay(url) : null;
    if (o?.docDuoc && o.vanBan.trim()) { setTt(null); setVanBan(o.vanBan); setKq(kiemQuangCao(o.vanBan)); } else setTt('khong_doc');
  };

  const Khoi = ({ ma, nhan, Icon }: { ma: Muc; nhan: string; Icon: typeof Radio }) => (
    <h2>
      <button type="button" aria-expanded={mo === ma} aria-controls={`ti-${ma}`} onClick={() => setMo(mo === ma ? null : ma)} className="flex w-full items-center gap-3 px-4 py-4 text-left text-[20px] font-black leading-snug text-[#1e1b4b]">
        <Icon size={26} aria-hidden="true" className="shrink-0 text-[#6d28d9]" /><span className="flex-1">{chu(nhan)}</span>
        <ChevronDown size={24} aria-hidden="true" className={`shrink-0 ${mo === ma ? 'rotate-180' : ''}`} />
      </button>
    </h2>
  );
  const than = 'flex flex-col gap-4 px-4 pb-4';
  const gach = (ds: string[]) => <ul className="flex list-disc flex-col gap-2 pl-6">{ds.map((x) => <li key={x} className={`${CHU} font-semibold`}>{x}</li>)}</ul>;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 overflow-y-auto px-4 pb-28 pt-4 [&>*]:shrink-0" data-man="tien_ich">
      <DauMan ve={() => setView('home')} nhanVe={chu('QUAY_LAI')} veNha tieuDe={chu('TIEU_DE')} />

      <ChieuTuanNay lang={lang} dangDoc={dangDoc} nghe={(ma, bai) => { void nghe(ma, bai); }} />
      {loiRadio && mo !== 'radio' && <p role="status" className={`${CHU} font-bold`}>{loiRadio}</p>}

      <section className={KHUNG}>
        {Khoi({ ma: 'radio', nhan: 'M_RADIO', Icon: Radio })}
        {mo === 'radio' && (
          <div id="ti-radio" className={than}>
            <p className={CHU}>{chu('RD_GIOI_THIEU')}</p>
            {loiRadio && <p role="status" className={`${CHU} font-bold`}>{loiRadio}</p>}
            <div className="luoi-the">
            {CHUYEN.map((ch) => (
              <article key={ch.ma} className="the-con flex flex-col gap-3">
                <h3 className="text-[20px] font-black leading-snug text-[#1e1b4b]">{ch.ten[lang]}</h3>
                <div className="flex items-stretch gap-2">
                  <button type="button" onClick={() => { void nghe(ch.ma, `${ch.ten[lang]}. ${ch.noiDung[lang]}`); }} className={TIM}>
                    {dangDoc === ch.ma ? <Square size={22} aria-hidden="true" className="shrink-0" /> : <Volume2 size={22} aria-hidden="true" className="shrink-0" />}{chu(dangDoc === ch.ma ? 'RD_DUNG' : 'RD_NGHE')}
                  </button>
                  <button type="button" aria-label={chu('RD_GUI')} title={chu('RD_GUI')} onClick={() => { void gui(`${ch.ten[lang]}\n${ch.noiDung[lang]}`); }} className="nut-trang grid w-14 shrink-0 place-items-center rounded-[28px]"><Share2 size={22} aria-hidden="true" /></button>
                </div>
                <details><summary className="cursor-pointer text-[16px] font-bold text-[#4c1d95]">{chu('RD_XEM_CHU')}</summary><p className={CHU}>{ch.noiDung[lang]}</p></details>
              </article>
            ))}
            </div>
          </div>
        )}
      </section>

      <section className={KHUNG}>
        {Khoi({ ma: 'danh_ba', nhan: 'M_DANH_BA', Icon: PhoneCall })}
        {mo === 'danh_ba' && (
          <div id="ti-danh_ba" className={than}>
            <p className={CHU}>{chu('DB_GIOI_THIEU')}</p>
            <div className="luoi-the">
            {SO_CONG_ICH.map((s) => (
              <div key={s.ma} className="the-con flex flex-col gap-2">
                <h3 className="text-[20px] font-black leading-snug text-[#1e1b4b]">{s.ten[lang]}</h3>
                <p className={CHU}>{s.viec[lang]}</p>
                <a href={duongGoi(s)} data-vai-tro="nut-chinh" className={`${TIM} min-h-[56px]`}>{s.kieu === 'goi' ? <PhoneCall size={22} aria-hidden="true" className="shrink-0" /> : <MessageSquare size={22} aria-hidden="true" className="shrink-0" />}{chu(s.kieu === 'goi' ? 'DB_GOI' : 'DB_SOAN').replace('{so}', s.so)}</a>
                <p className="text-[16px] leading-relaxed text-slate-700">{chu('DB_NGUON').replace('{nguon}', s.nguon).replace('{ngay}', ngayHien(s.ngay))}</p>
              </div>
            ))}
            </div>
            <button type="button" onClick={() => setView('so_ngan_hang')} className={TRANG}><Landmark size={22} aria-hidden="true" className="shrink-0" />{chu('DB_NGAN_HANG')}</button>
          </div>
        )}
      </section>

      <section className={KHUNG}>
        {Khoi({ ma: 'tin_mao', nhan: 'M_TIN_MAO', Icon: MessageSquare })}
        {mo === 'tin_mao' && (
          <div id="ti-tin_mao" className={than}>
            <p className={`${CHU} font-bold`}>{chuTienIch(TIN_MAO, 'TIEU_DE', lang)}</p>
            {gach(['Y_1', 'Y_2', 'Y_3'].map((m) => chuTienIch(TIN_MAO, m, lang)))}
          </div>
        )}
      </section>

      <section className={KHUNG}>
        {Khoi({ ma: 'quang_cao', nhan: 'M_QUANG_CAO', Icon: Pill })}
        {mo === 'quang_cao' && (
          <div id="ti-quang_cao" className={than}>
            <p className={CHU}>{chu('QC_GIOI_THIEU')}</p>
            <input ref={oTep} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => { void chonAnh(e.target.files?.[0]); e.target.value = ''; }} />
            <button type="button" onClick={() => oTep.current?.click()} className={TIM}><ImageUp size={22} aria-hidden="true" className="shrink-0" />{chu('QC_CHON')}</button>
            {tt && <p role="status" className={`${CHU} font-bold`}>{chu(tt === 'dang' ? 'QC_DANG_DOC' : 'QC_KHONG_DOC')}</p>}
            <label className="flex flex-col gap-2"><span className={`${CHU} font-bold`}>{chu('QC_O_CHU')}</span>
              <textarea value={vanBan} rows={4} onChange={(e) => { setVanBan(e.target.value); setKq(null); }} className="o-nhap w-full rounded-[22px] p-3 text-[18px] leading-relaxed" />
            </label>
            <button type="button" disabled={!vanBan.trim()} onClick={() => setKq(kiemQuangCao(vanBan))} className={`${TRANG} disabled:opacity-60`}><SearchCheck size={22} aria-hidden="true" className="shrink-0" />{chu('QC_KIEM')}</button>
            {kq && (
              <div role="status" className="flex flex-col gap-4">
                <div className={`kinh rounded-[22px] p-4 ${kq.dau.length ? 'text-[#8b0000]' : ''}`}>
                  <p className="text-[20px] font-black leading-snug text-[#1e1b4b]">{chu(kq.dau.length ? 'QC_CO' : 'QC_KHONG_GAP')}</p>
                  {kq.dau.length > 0 && <div className="mt-2">{gach(kq.dau.map(chu))}</div>}
                </div>
                {/* §4.3 — cùng cỡ chữ với kết quả. */}
                <div className="rounded-[18px] border-2 border-[#5b2100] bg-[#fff8e6] p-4">
                  <p className="text-[20px] font-black leading-snug text-[#1e1b4b]">{chu('QC_CHUA_KIEM')}</p>
                  <div className="mt-2">{gach(kq.chuaKiem.map(chu))}</div>
                </div>
                <button type="button" onClick={() => onKiem(vanBan)} className={TIM}><SearchCheck size={22} aria-hidden="true" className="shrink-0" />{chu('QC_KIEM_KY')}</button>
              </div>
            )}
            <a href={duongGoi({ so: '024 3846 4489', kieu: 'goi' })} className={`${TRANG} min-h-[56px]`}><PhoneCall size={22} aria-hidden="true" className="shrink-0" />{chu('QC_GOI_Y_TE')}</a>
            {([['QC_TRA_CONG_BO', 'https://congbosanpham.vfa.gov.vn'], ['QC_TRA_Y_TE', 'https://congkhaiyte.moh.gov.vn']] as const).map(([ma, url]) => (
              <a key={ma} href={url} target="_blank" rel="noopener noreferrer" className={`${TRANG} min-h-[56px]`}><ExternalLink size={22} aria-hidden="true" className="shrink-0" />{chu(ma)}</a>
            ))}
            <p className={CHU}>{chu('QC_TRA_LUU_Y')}</p>
          </div>
        )}
      </section>

      <section className={KHUNG}>
        {Khoi({ ma: 'don_hang', nhan: 'M_DON_HANG', Icon: Package })}
        {mo === 'don_hang' && (
          <div id="ti-don_hang" className={than}>
            <p className={CHU}>{chu('DH_GIOI_THIEU')}</p>
            {gach(['DH_1', 'DH_2', 'DH_3'].map(chu))}
            <h3 className="text-[20px] font-black leading-snug text-[#1e1b4b]">{chu('LS_TIEU_DE')}</h3>
            {gach(['LS_1', 'LS_2', 'LS_3'].map(chu))}
            <p className="text-[16px] leading-relaxed text-slate-700">{chu('LS_NGUON')}</p>
            <button type="button" onClick={() => setView('family')} className={TIM}><PhoneCall size={22} aria-hidden="true" className="shrink-0" />{chu('HOI_NHA')}</button>
          </div>
        )}
      </section>

      <section className={KHUNG}>
        {Khoi({ ma: 'dns', nhan: 'M_DNS', Icon: ShieldBan })}
        {mo === 'dns' && <div id="ti-dns" className={than}><DnsRieng lang={lang} tim={TIM} trang={TRANG} chuLop={CHU} /></div>}
      </section>
    </main>
  );
}
