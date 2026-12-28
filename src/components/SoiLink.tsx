/**
 * SOI ĐƯỜNG LINK NHIỀU PHÍA — 29/12/2026. Người dùng gửi ảnh một trang tra cứu: "phân tích có thể ra chi tiết như này,
 * phân tích đa phía, có thể chụp màn hình". Máy tính ba cột, điện thoại một cột (src/soi-link.css).
 *
 * ⚠️ §4.2 — màn này không tự ra mức: `nhan` chỉ đến từ máy chủ.
 * ⚠️ §HĐ luật 3 — phần chưa kiểm được hiện CÙNG CỠ CHỮ với nhãn (`.sl-muc`, `.sl-chua`), có bài kiểm.
 * ⚠️ §6.8 — không có chỗ nào để bấm mở trang đang soi, kể cả "mở thử".
 */
import { useEffect, useRef, useState } from 'react';
import { Bot, Camera, Check, CircleHelp, ClipboardCopy, Info, Loader2, Minus, Monitor, PhoneCall, Printer, Scale, ScanSearch, Search, ShieldAlert, Smartphone, TriangleAlert, Users, X } from 'lucide-react';
import type { ViewState } from '../App';
import { CHUA_KIEM, MA_LY_DO, NHAN, tra, traNhieu, type Lang } from '../catalog';
import { LOI_CHUP, O_TRANG_DOI, TEN_NGUON, docCap, docSoi, type MaChu } from '../catalog-soi-link';
import { chupTrang, gopLuotSau, layAnhChup, soiLink, tachDiaChi, voHieuLink, type DauLink, type KetLuanLink, type KetQuaChup, type NguonLink } from '../lib/soi-link';
import { DauMan } from './DauMan';

/** "vietcombank" → "Vietcombank", "bidv" → "BIDV". */
const tenHieu = (x: string) => (x.length <= 4 ? x.toUpperCase() : x.charAt(0).toUpperCase() + x.slice(1));
/** Địa chỉ mẫu dùng đuôi `.example` dành riêng cho ví dụ, không trỏ tới trang của ai. */
const VI_DU: [string, string, string, MaChu][] = [
  ['vietcombank.com.vn.', 'dang-nhap.example', '/otp', 'VD_1'],
  ['', 'vietcornbank.example', '', 'VD_2'],
  ['', 'bit.ly', '/3xYz9', 'VD_3'],
];

type Muc = 'xau' | 'luu' | 'im' | 'thieu' | 'cho';
const BIEU: Record<Muc, typeof Check> = { xau: X, luu: TriangleAlert, im: Minus, thieu: CircleHelp, cho: Loader2 };

export function SoiLink({ setView, lang, san, onDaLay, onXong, onLuotMoi, nguoiThan, onGoi }: {
  setView: (v: ViewState) => void;
  lang: Lang;
  /** Link bác đã bấm kiểm ở màn trước: soi luôn, không bắt bấm lại. */
  san: string | null;
  onDaLay: () => void;
  /** Ghi lịch sử, báo cho con. Trả về câu nói thật đã báo tới đâu, rỗng nếu không báo gì. */
  onXong: (kl: KetLuanLink, link: string) => Promise<string>;
  /** Bác tự gõ link khác ngay tại màn này. */
  onLuotMoi: () => void;
  nguoiThan?: { name: string; phone?: string };
  onGoi: (so: string) => void;
}) {
  const s = (ma: MaChu, x?: string | number) => docSoi(ma, lang, x);
  const [o, setO] = useState(san ?? '');
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<MaChu | null>(null);
  const [dau, setDau] = useState<DauLink | null>(null);
  const [nguon, setNguon] = useState<Record<string, NguonLink>>({});
  const [kl, setKl] = useState<KetLuanLink | null>(null);
  const [chup, setChup] = useState<'chua' | 'dang' | KetQuaChup>('chua');
  const [co, setCo] = useState<'desktop' | 'mobile'>('desktop');
  const [anh, setAnh] = useState<string | null>(null);
  const [chep, setChep] = useState<MaChu | null>(null);
  const [cauBao, setCauBao] = useState('');
  const huy = useRef<AbortController | null>(null);

  const soi = async (link: string) => {
    if (!link.trim()) { setLoi('LINK_HONG'); return; }
    huy.current?.abort();
    const h = new AbortController(); huy.current = h;
    setLoi(null); setDau(null); setNguon({}); setKl(null); setChup('chua'); setAnh(null); setChep(null); setCauBao(''); setDang(true);
    let cuoi: KetLuanLink | null = null; let dia = link;
    try {
      const kq = await soiLink(link, (d) => {
        if (h.signal.aborted) return;
        if (d.loai === 'bat_dau') { dia = d.link; setDau(d); }
        else if (d.loai === 'nguon') setNguon((t) => ({ ...t, [d.ma]: d }));
        else if (d.loai === 'ket_luan') { setKl(d); if (!d.tam) { cuoi = d; setDang(false); } }
      }, h.signal);
      if (h.signal.aborted) return;
      if (kq === 'link_hong') setLoi('LINK_HONG');
      else if (kq === 'loi') setLoi('MAT_MANG');
    } catch { if (!h.signal.aborted && !cuoi) setLoi('MAT_MANG'); }
    if (h.signal.aborted) return;
    setDang(false);
    if (cuoi) void onXong(cuoi, dia).then((c) => { if (!h.signal.aborted && c) setCauBao(c); });
  };

  useEffect(() => {
    if (!san) return;
    setO(san); onDaLay(); void soi(san);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [san]);
  useEffect(() => () => huy.current?.abort(), []);

  const daChup = typeof chup === 'object' && chup.ok ? chup : null;
  useEffect(() => {
    if (!daChup) return undefined;
    const h = new AbortController(); let dia: string | null = null;
    setAnh(null);
    layAnhChup(daChup.ma, co, h.signal).then((u) => { dia = u; if (h.signal.aborted) { if (u) URL.revokeObjectURL(u); } else setAnh(u ?? ''); }).catch(() => { if (!h.signal.aborted) setAnh(''); });
    return () => { h.abort(); if (dia) URL.revokeObjectURL(dia); };
  }, [daChup, co]);

  const chay = async () => {
    if (!dau || !huy.current) return;
    const h = huy.current;
    setChup('dang');
    try {
      const k = await chupTrang(dau.link, h.signal);
      if (h.signal.aborted) return;
      setChup(k);
      if (k.ok) {
        const gop = kl ? gopLuotSau(kl, k.ketLuan) : k.ketLuan;
        setKl(gop);
        void onXong(gop, dau.link).then((c) => { if (!h.signal.aborted && c) setCauBao(c); });
      }
    } catch { if (!h.signal.aborted) setChup({ ok: false, maLoi: 'LOI_DICH_VU' }); }
  };

  const ngay = (x: unknown) => { const d = new Date(String(x ?? '')); return x && !Number.isNaN(d.getTime()) ? d.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-GB') : null; };
  const so = (x: unknown) => Number(x).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-GB');
  const nuoc = (m: unknown) => { try { return m ? new Intl.DisplayNames([lang], { type: 'region' }).of(String(m)) : null; } catch { return String(m); } };

  const phia = (ma: string): [Muc, string] => {
    const n = nguon[ma];
    if (!n) return dang ? ['cho', s('DANG_HOI')] : ['thieu', s('KHONG_TRA_LOI')];
    if (n.trangThai === 'THAY') return ['xau', s(ma === 'kho_khoan_da' ? 'CO_THAY' : 'DANG_CHAN')];
    if (n.trangThai === 'KHONG_THAY') return ['im', ma === 'kho_khoan_da' ? s('CHUA_THAY_KHO', so(n.so)) : s('CHUA_CHAN')];
    return ['thieu', s(n.vi === 'khong_ton_tai' ? 'KHONG_CO_TREN_MANG' : 'KHONG_TRA_LOI')];
  };
  const oPhia: { ten: string; muc: Muc; y: string; Icon?: typeof Check }[] = dau ? [
    { ten: s('LUAT'), Icon: Scale, ...(kl ? (kl.maLyDo.length ? { muc: 'luu' as Muc, y: s('LUAT_THAY', kl.maLyDo.length) } : { muc: 'im' as Muc, y: s('LUAT_KHONG') }) : { muc: 'cho' as Muc, y: s('DANG_HOI') }) },
    ...['kho_khoan_da', 'loc_cloudflare', 'loc_quad9'].map((ma) => { const [muc, y] = phia(ma); return { ten: docCap(TEN_NGUON, ma, lang), muc, y }; }),
    { ten: s('AI'), Icon: Bot, ...(dang ? { muc: 'cho' as Muc, y: s('DANG_HOI') } : kl?.aiDaChay ? { muc: 'im' as Muc, y: s('AI_DA') } : { muc: 'thieu' as Muc, y: s('AI_KHONG') }) },
    { ten: s('QUET'), Icon: Camera, ...(daChup ? (daChup.trang.cloudflareThay ? { muc: 'xau' as Muc, y: s('QUET_THAY') } : { muc: 'im' as Muc, y: s('QUET_KHONG') }) : chup === 'dang' ? { muc: 'cho' as Muc, y: s('DANG_HOI') } : { muc: 'thieu' as Muc, y: s('QUET_CHUA') }) },
  ] : [];

  const dk = nguon.so_dang_ky; const mg = nguon.mang; const mt = nguon.may_chu_ten; const lt = nguon.kho_luu_tru;
  const tin: [MaChu, string | null, boolean?][] = [
    ['NGAY_DANG_KY', ngay(dk?.ngayDangKy)], ['NGAY_HET_HAN', ngay(dk?.ngayHetHan)], ['NHA_DANG_KY', (dk?.nhaDangKy as string) || null],
    ['IP', (mg?.ip as string) || null], ['NHA_MANG', (mg?.nhaMang as string) || null], ['NUOC', nuoc(mg?.nuoc) ?? null],
    ['THU', mt?.trangThai === 'THONG_TIN' && (mt.ns as string[]).length > 0 ? s(mt.coThu ? 'CO' : 'KHONG') : null], ['LUU_TRU', ngay(lt?.tuNgay)],
    ['MAY_CHU_TEN', (mt?.ns as string[] | undefined)?.join('\n') || null],
  ];
  const conHoi = (ma: MaChu) => dau && !nguon[ma === 'LUU_TRU' ? 'kho_luu_tru' : ma === 'MAY_CHU_TEN' || ma === 'THU' ? 'may_chu_ten' : ma === 'IP' || ma === 'NHA_MANG' || ma === 'NUOC' ? 'mang' : 'so_dang_ky'] && !loi;

  const lyDo = kl ? traNhieu(MA_LY_DO, kl.maLyDo, lang) : [];
  const chua = kl ? traNhieu(CHUA_KIEM, kl.chuaKiem, lang) : [];
  const xau = kl?.nhan === 'CAO' || kl?.nhan === 'NGHI_NGO';
  const nen = xau
    ? [s('DUNG_NHAP'), dau?.trangThat ? s('VAO_THAT', dau.trangThat) : s('VAO_APP'), s('HOI_CON')]
    : [s('CHUA_THAY_1'), s('CHUA_THAY_2'), s('CHUA_THAY_3')];
  const dc = dau ? tachDiaChi(dau.link, dau.mien) : null;

  const chepTomTat = async () => {
    if (!dau || !kl) return;
    const y = [
      `${s('TOM_TAT')}: ${voHieuLink(dau.link)}`,
      `${s('KET_LUAN')}: ${tra(NHAN, kl.nhan, lang)}`,
      ...lyDo.map((x) => `• ${x}`),
      ...oPhia.filter((p) => p.muc === 'xau').map((p) => `• ${p.ten}: ${p.y}`),
      ...(chua.length ? [`${s('CHUA_KIEM')}: ${chua.join('; ')}`] : []),
    ].join('\n');
    try { await navigator.clipboard.writeText(y); setChep('DA_CHEP'); } catch { setChep('KHONG_CHEP'); }
  };

  const trang = daChup?.trang;
  const mau = kl?.nhan === 'CAO' ? 'cao' : kl?.nhan === 'NGHI_NGO' ? 'nghi' : kl ? 'chua' : 'cho';

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-5 pb-8 text-[#1e1b4b] sl" data-man="soi_link">
      <DauMan ve={() => setView('home')} nhanVe={s('QUAY_LAI')} veNha tieuDe={s('TIEU_DE')} phu={s('PHU')} />
      <form className="kinh sl-o" onSubmit={(e) => { e.preventDefault(); onLuotMoi(); void soi(o); }}>
        <Search size={24} aria-hidden="true" />
        <input type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={o} onChange={(e) => setO(e.target.value)} placeholder={s('GOI_Y')} aria-label={s('O_NHAP')} />
        <button type="submit" disabled={dang} data-vai-tro="nut-chinh" className="nut-tim rounded-[28px]"><ScanSearch size={22} aria-hidden="true" /><span>{s(dang ? 'DANG_SOI' : 'SOI')}</span></button>
      </form>
      {loi && <p role="alert" className="sl-loi"><TriangleAlert size={24} aria-hidden="true" /><span>{s(loi)}</span></p>}

      {!dau && !dang && (
        <section className="sl-day" aria-labelledby="sl-day-ten">
          <h2 id="sl-day-ten">{s('DAY_DOC')}</h2>
          <div>{VI_DU.map(([a, b, d, ma]) => <div key={ma} className="kinh sl-the"><p className="sl-dia"><span>{a}</span><mark>{b}</mark><span>{d}</span></p><p>{s(ma)}</p></div>)}</div>
        </section>
      )}
      {dau && dc && (
        <div className="sl-ban">
          <div className="sl-cot">
            <section className="sl-ket" data-mau={mau} role="status">
              <h2>{s('KET_LUAN')}</h2>
              <p className="sl-muc">{kl ? tra(NHAN, kl.nhan, lang) : s('CHO_KET_LUAN')}</p>
              {chua.length > 0 && <div className="sl-chua"><b>{s('CHUA_KIEM')}</b><ul>{chua.map((x) => <li key={x}>{x}</li>)}</ul></div>}
            </section>
          <section className="sl-phia" aria-labelledby="sl-phia-ten">
            <h2 id="sl-phia-ten">{s('CAC_PHIA')}</h2>
            <div>{oPhia.map(({ ten, muc, y }) => { const I = BIEU[muc]; return (
              <div key={ten} className="kinh" data-muc={muc}><i aria-hidden="true"><I size={22} strokeWidth={2.6} className={muc === 'cho' ? 'animate-spin motion-reduce:animate-none' : undefined} /></i><b>{ten}</b><span>{y}</span></div>); })}</div>
          </section>
          </div>

          <div className="sl-cot">
            <section className="kinh sl-the sl-dc">
              <h2>{s('DIA_CHI')}</h2>
              <p className="sl-dia"><span>{dc.truoc}</span><mark>{dc.chu}</mark><span>{dc.sau}</span></p>
              <p>{s('CHU_TRANG')}</p>
              {dau.dichRutGon && <p>{s('DICH_RUT_GON')}</p>}
              {dau.trangThat && <p className="sl-nhan"><TriangleAlert size={20} aria-hidden="true" /><span>{s('TRANG_THAT', dau.trangThat)}</span></p>}
              {dau.chinhChu && <p className="sl-nhan" data-nhe><Info size={20} aria-hidden="true" /><span>{s('CHINH_CHU')}</span></p>}
              {mg?.vi === 'khong_ton_tai' && <p className="sl-nhan"><TriangleAlert size={20} aria-hidden="true" /><span>{s('KHONG_TON_TAI')}</span></p>}
            </section>

            <section className="kinh sl-the sl-trang" data-anh={Boolean(anh) || undefined}>
              <div className="sl-hang"><h2>{s('TRANG_NHIN')}</h2>
                {daChup && <div className="sl-doi">{([['desktop', Monitor, 'MAY_TINH'], ['mobile', Smartphone, 'DIEN_THOAI']] as const).map(([k, Icon, ten]) => (
                  <button key={k} type="button" onClick={() => setCo(k)} aria-pressed={co === k} aria-label={s(ten)} title={s(ten)} className={co === k ? 'nut-tim rounded-full' : 'nut-trang rounded-full'}><Icon size={22} aria-hidden="true" /></button>))}</div>}
              </div>
              <div className="sl-khung" data-co={co} data-anh={Boolean(anh) || undefined}>
                <div className="sl-thanh" aria-hidden="true"><i /><i /><i /><span>{trang?.diaChiCuoi ?? dau.host}</span></div>
                <div className="sl-man">
                  {daChup && anh && <img src={anh} alt={s('ANH_TRANG', dau.host)} />}
                  {((daChup && anh === null) || chup === 'dang') && <p role="status"><Loader2 size={34} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /><span>{s('DANG_CHUP')}</span></p>}
                  {daChup && anh === '' && <p><CircleHelp size={34} aria-hidden="true" /><span>{docCap(LOI_CHUP, 'LOI_DICH_VU', lang)}</span></p>}
                  {typeof chup === 'object' && !chup.ok && <div><CircleHelp size={34} aria-hidden="true" /><p role="alert">{docCap(LOI_CHUP, chup.maLoi, lang) || docCap(LOI_CHUP, 'LOI_DICH_VU', lang)}</p><button type="button" onClick={() => setChup('chua')} className="nut-trang rounded-[28px]">{s('THU_LAI')}</button></div>}
                  {chup === 'chua' && !dau.chupDuoc && <div><Camera size={34} aria-hidden="true" /><b>{s('CHUA_MO')}</b><p>{s('TAT_CHUP')}</p></div>}
                  {chup === 'chua' && dau.chupDuoc && (
                    <div><Camera size={34} aria-hidden="true" /><b>{s('CHUA_MO')}</b><p>{s('XIN_CHUP')}</p>
                      <p>{s('SE_GUI')} <strong className="sl-dia">{dau.diaChiGui}</strong></p><p>{s('CONG_KHAI')}</p>
                      <button type="button" onClick={() => void chay()} className="nut-tim rounded-[28px]"><Camera size={22} aria-hidden="true" /><span>{s('DONG_Y_CHUP')}</span></button>
                    </div>
                  )}
                </div>
              </div>
              {daChup && <p className="sl-phu">{s('KHAC_NGUOI')}</p>}
            </section>

            {trang && (
              <section className="kinh sl-the sl-trong"><h2>{s('TRONG_TRANG')}</h2>
                {trang.tieuDe && <p>{s('TEN_TRANG')}: <strong>{trang.tieuDe}</strong></p>}
                {trang.docDuoc ? (
                  <ul className="sl-y">
                    {trang.xung && <li data-xau><TriangleAlert size={20} aria-hidden="true" /><span>{s('XUNG', tenHieu(trang.xung.ten))}</span></li>}
                    {trang.oNhap.length > 0
                      ? <li data-xau><TriangleAlert size={20} aria-hidden="true" /><span>{s('DOI')}: <strong>{trang.oNhap.map((x) => docCap(O_TRANG_DOI, x, lang)).join(', ')}</strong></span></li>
                      : <li><Info size={20} aria-hidden="true" /><span>{s('KHONG_DOI')}</span></li>}
                    {trang.tepCai.length > 0 && <li data-xau><TriangleAlert size={20} aria-hidden="true" /><span>{s('TEP')}: {trang.tepCai.join(', ')}</span></li>}
                    {trang.guiSang && <li data-xau><TriangleAlert size={20} aria-hidden="true" /><span>{s('GUI_SANG', trang.guiSang)}</span></li>}
                    {trang.doiMien && <li data-xau><TriangleAlert size={20} aria-hidden="true" /><span>{s('DOI_MIEN', trang.doiMien)}</span></li>}
                    {traNhieu(MA_LY_DO, daChup.aiThay, lang).length > 0 && <li><Bot size={20} aria-hidden="true" /><span>{s('AI_THAY')}: {traNhieu(MA_LY_DO, daChup.aiThay, lang).join(', ')}</span></li>}
                  </ul>
                ) : <p>{s('KHONG_DOC_TRONG')}</p>}
              </section>
            )}
          </div>

          <div className="sl-cot">
            {kl && (
              <section className="kinh sl-the sl-lam"><h2>{s('NEN_LAM')}</h2>
                <ul className="sl-y">{nen.map((x) => <li key={x}><Check size={20} strokeWidth={2.6} aria-hidden="true" /><span>{x}</span></li>)}</ul>
                {cauBao && <p role="status" className="sl-nhan" data-nhe><Users size={20} aria-hidden="true" /><span>{cauBao}</span></p>}
                {xau && nguoiThan?.phone && <button type="button" onClick={() => onGoi(nguoiThan.phone ?? '')} data-vai-tro="nut-chinh" className="nut-xanh rounded-[28px]"><PhoneCall size={22} aria-hidden="true" /><span>{s('GOI', nguoiThan.name)}</span></button>}
              </section>
            )}
            {lyDo.length > 0 && <section className="kinh sl-the sl-lydo"><h2>{s('LY_DO')}</h2><ul className="sl-y">{lyDo.map((x) => <li key={x}><TriangleAlert size={20} aria-hidden="true" /><span>{x}</span></li>)}</ul><p className="sl-phu">{s('LUAT_QUYET')}</p></section>}
          <section className="kinh sl-the sl-tin">
            <h2>{s('THONG_TIN')}</h2>
            <dl>{tin.map(([ma, gt]) => (
              <div key={ma} data-ma={ma}><dt>{s(ma)}</dt><dd data-thieu={!gt || undefined}>{gt ?? (conHoi(ma) ? s('DANG_HOI') : s('CHUA_TRA'))}
                {ma === 'NGAY_DANG_KY' && dk?.trangThai === 'LUU_Y' && <em>{s('TUOI_MOI', String(dk.tuoiNgay))}</em>}</dd></div>))}</dl>
            <p className="sl-phu">{s('NGUON_TIN')}</p>
          </section>
          </div>

          {kl && !kl.tam && (
            <section className="sl-viec">
              <button type="button" onClick={() => void chepTomTat()} className="nut-trang rounded-[28px]"><ClipboardCopy size={22} aria-hidden="true" /><span>{s('CHEP')}</span></button>
              <button type="button" onClick={() => window.print()} className="nut-trang rounded-[28px] sl-in"><Printer size={22} aria-hidden="true" /><span>{s('IN')}</span></button>
              {xau && <button type="button" onClick={() => setView('cong_dong')} className="nut-trang rounded-[28px]"><Users size={22} aria-hidden="true" /><span>{s('KE_CONG_DONG')}</span></button>}
              <button type="button" onClick={() => setView('cap_cuu_60')} className="nut-do rounded-[28px]"><ShieldAlert size={22} aria-hidden="true" /><span>{s('LO_NHAP')}</span></button>
              <p role="status">{chep ? s(chep) : ''}</p>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
