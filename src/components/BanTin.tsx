/**
 * MÀN BẢN TIN LỪA ĐẢO (29/12/2026). Chuyển tiếp tiêu đề, đoạn mở đầu và đường dẫn của báo (§11: tin nào cũng có nguồn),
 * lọc theo kiểu thủ đoạn bằng lưới ô. Không lấy được thì nói ra (§4.3), không đọc danh sách rỗng thành "dạo này yên".
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Banknote, Briefcase, Eye, EyeOff, HeartCrack, House, Landmark, LayoutGrid, Newspaper, Pill, RotateCw, Search, Share2, ShieldAlert, ShoppingBag, Smartphone, Square, Volume2 } from 'lucide-react';
import { api } from '../api-goc';
import { docTo, dungDocTo, moBangChiaSe } from '../native';
import { docBanLuu, locTheoChu, tinHopLe, type TinBao } from '../lib/ban-tin-may';
import { traNhieu, CHUA_LAY_TIN, type Lang } from '../catalog';
import { BAN_TIN, NHOM_BAN_TIN, chuBanTin, type MaNhom } from '../catalog-ban-tin';
import type { ViewState } from '../App';
import { DauMan } from './DauMan';

type Tin = TinBao;
/** `cu`: đang hiện bản lưu trên máy, chưa có bản mới. */
type Phong = { tin: Tin[]; chuaLayDuoc: string[]; soNguon?: number; soNguonDoc?: number; luc?: number; cu?: boolean };
const khoaLuu = (lang: Lang) => `khoan_da_ban_tin_${lang}`;

const BIEU_TUONG: Record<MaNhom, typeof Eye> = {
  tat_ca: LayoutGrid, canh_bao: Eye, gia_danh: ShieldAlert, ngan_hang: Landmark, dau_tu: Briefcase, mua_ban: ShoppingBag,
  cong_nghe: Smartphone, nha_dat: House, suc_khoe: Pill, tinh_cam: HeartCrack, khac: Banknote,
};
const MOI_LAN = 24;
const thuoc = (x: Tin, ma: MaNhom) => ma === 'tat_ca' || (ma === 'canh_bao' ? x.canhBao === true : (x.nhom ?? 'khac') === ma);

export function BanTin({ setView, lang = 'vi' }: { setView: (v: ViewState) => void; lang?: Lang }) {
  const [phong, setPhong] = useState<Phong | null>(null);
  const [chon, setChon] = useState<MaNhom>('tat_ca');
  const [hien, setHien] = useState(MOI_LAN);

  const [chu, setChu] = useState('');
  const [lan, setLan] = useState(0);
  const [bao, setBao] = useState('');
  /** Đường dẫn những tin chưa có trong bản lưu lần trước. Lần đầu mở thì không tin nào là "mới". */
  const [moiVe, setMoiVe] = useState<Set<string>>(() => new Set());
  const [dangDoc, setDangDoc] = useState<string | null>(null);
  const luot = useRef(0);
  useEffect(() => () => { luot.current += 1; void dungDocTo(); }, []);

  // Mở là thấy ngay bản lưu lần trước, rồi mới lấy bản mới. Lấy hỏng thì giữ bản lưu VÀ nói ra (§4.3).
  useEffect(() => {
    let huy = false;
    let luu = null as ReturnType<typeof docBanLuu>;
    try { luu = docBanLuu(localStorage.getItem(khoaLuu(lang))); } catch { /* máy chặn bộ nhớ */ }
    setPhong(luu ? { ...luu, cu: true } : null);
    (async () => {
      try {
        const r = await fetch(api(`/api/tin-lua-dao?lang=${lang}`));
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const d = await r.json();
        const moi: Phong = { tin: tinHopLe(d.tin), chuaLayDuoc: d.chuaLayDuoc ?? [], soNguon: d.soNguon, soNguonDoc: d.soNguonDoc, luc: d.luc };
        if (moi.tin.length === 0 && luu) throw new Error('rong');
        if (moi.tin.length) { try { localStorage.setItem(khoaLuu(lang), JSON.stringify(moi)); } catch { /* đầy bộ nhớ thì thôi */ } }
        if (!huy) {
          const daCo = new Set((luu?.tin ?? []).map((x) => x.lienKet));
          setMoiVe(new Set(luu ? moi.tin.filter((x) => !daCo.has(x.lienKet)).map((x) => x.lienKet) : []));
          setPhong(moi);
        }
      } catch {
        if (!huy) setPhong({ ...(luu ?? { tin: [] }), cu: Boolean(luu), chuaLayDuoc: ['khong_lay_duoc_tin_moi'] });
      }
    })();
    return () => { huy = true; };
  }, [lang, lan]);

  const chiaSe = async (x: Tin) => {
    const kq = await moBangChiaSe(`${x.tieuDe}\n${x.lienKet}\n(${x.nguon})`);
    // Bảng chia sẻ mở ra thì không nói gì thêm: mở bảng chưa phải là đã gửi (§11).
    setBao(kq === 'da_chep' ? chuBanTin('DA_CHEP', lang) : kq === 'khong_duoc' ? chuBanTin('KHONG_CHIA_SE', lang) : '');
  };

  const nghe = async (x: Tin) => {
    const l = ++luot.current;
    setBao('');
    if (dangDoc === x.lienKet) { setDangDoc(null); await dungDocTo(); return; }
    setDangDoc(x.lienKet);
    const r = await docTo(`${x.tieuDe}. ${x.tomTat ?? ''} (${x.nguon})`, lang === 'en' ? 'en-US' : 'vi-VN', { khiXong: () => { if (l === luot.current) setDangDoc(null); } });
    if (!r.ok && l === luot.current) { setDangDoc(null); setBao(chuBanTin('KHONG_DOC', lang)); }
  };

  // Chỉ bày ô nào có tin, kèm số tin, để không bấm vào một ô trống.
  const o = useMemo(() => (Object.keys(NHOM_BAN_TIN) as MaNhom[])
    .map((ma) => ({ ma, so: (phong?.tin ?? []).filter((x) => thuoc(x, ma)).length }))
    .filter((x) => x.ma === 'tat_ca' || x.so > 0), [phong]);

  const ds = locTheoChu((phong?.tin ?? []).filter((x) => thuoc(x, chon)), chu);
  const hong = (phong?.chuaLayDuoc ?? []).includes('khong_lay_duoc_tin_moi');
  const chuaKiem = traNhieu(CHUA_LAY_TIN, phong?.chuaLayDuoc ?? [], lang);
  const ngay = (luc: number) => new Date(luc).toLocaleDateString(lang === 'en' ? 'en-GB' : 'vi-VN', { day: '2-digit', month: '2-digit' });

  return (
    <div className="ban-tin flex-1 overflow-y-auto p-4 pb-28">
      <DauMan ve={() => setView('home')} nhanVe={chuBanTin('QUAY_LAI', lang)} veNha tieuDe={chuBanTin('TIEU_DE', lang)} phu={chuBanTin('GIOI_THIEU', lang)} />

      {!phong && <p role="status" className="kinh rounded-[26px] p-4 text-[16px]">{chuBanTin('DANG_LAY', lang)}</p>}

      {phong?.cu && phong.luc ? (
        <p role="status" className="mb-3 text-[16px] font-bold text-[color:var(--color-ink)]">
          {BAN_TIN.TIN_CU[lang].replace('{luc}', new Date(phong.luc).toLocaleString(lang === 'en' ? 'en-GB' : 'vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))}
        </p>
      ) : null}

      {phong && phong.tin.length > 0 && (
        <label className="o-tim-tin kinh">
          <Search size={20} aria-hidden="true" />
          <input type="search" value={chu} onChange={(e) => { setChu(e.target.value); setHien(MOI_LAN); }} placeholder={chuBanTin('TIM', lang)} aria-label={chuBanTin('TIM', lang)} />
        </label>
      )}

      {phong && phong.tin.length > 0 && (
        <div className="loc-tin" role="group" aria-label={chuBanTin('LOC', lang)}>
          {o.map(({ ma, so }) => {
            const Icon = BIEU_TUONG[ma];
            return (
              <button key={ma} type="button" aria-pressed={chon === ma} onClick={() => { setChon(ma); setHien(MOI_LAN); }} className="o-loc-tin kinh">
                <span className="o-loc-tin-dau"><Icon size={22} aria-hidden="true" /><b>{so}</b></span>
                <span className="o-loc-tin-ten">{NHOM_BAN_TIN[ma][lang]}</span>
              </button>
            );
          })}
        </div>
      )}

      {phong && ds.length > 0 && (
        <div className="luoi-tin">
          {ds.slice(0, hien).map((x) => (
            <article key={x.lienKet} className="the-tin kinh flex flex-col">
              <a href={x.lienKet} target="_blank" rel="noopener noreferrer" className="the-tin-doc flex flex-col">
                {moiVe.has(x.lienKet) && <span className="the-tin-moi">{chuBanTin('MOI', lang)}</span>}
                <b>{x.tieuDe}</b>
                {x.tomTat ? <span className="the-tin-tom">{x.tomTat}</span> : null}
              </a>
              <div className="the-tin-duoi">
                <span className="the-tin-nguon"><Newspaper size={16} aria-hidden="true" />{x.nguon}{x.luc ? `, ${ngay(x.luc)}` : ''}</span>
                <button type="button" onClick={() => void nghe(x)} aria-pressed={dangDoc === x.lienKet} aria-label={`${chuBanTin(dangDoc === x.lienKet ? 'DUNG' : 'NGHE', lang)}: ${x.tieuDe}`} className="the-tin-chia nut-trang rounded-full">
                  {dangDoc === x.lienKet ? <Square size={18} aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}
                </button>
                <button type="button" onClick={() => void chiaSe(x)} aria-label={`${chuBanTin('CHIA_SE', lang)}: ${x.tieuDe}`} className="the-tin-chia nut-trang rounded-full">
                  <Share2 size={20} aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {phong && ds.length > hien && (
        <button type="button" onClick={() => setHien(hien + MOI_LAN)} className="nut-trang ban-tin-them rounded-full px-6 font-bold">
          {chuBanTin('XEM_THEM', lang)}
        </button>
      )}

      {phong && phong.tin.length > 0 && ds.length === 0 && <p role="status" className="kinh rounded-[26px] p-4 text-[16px]">{chuBanTin('KHONG_KHOP', lang)}</p>}

      <p role="status" className="ban-tin-bao">{bao}</p>

      {phong && phong.tin.length === 0 && chuaKiem.length === 0 && <p className="kinh rounded-[26px] p-4 text-[16px]">{chuBanTin('TRONG', lang)}</p>}

      {chuaKiem.length > 0 && (
        <div className="mt-3 rounded-2xl border-2 border-slate-300 bg-slate-100 p-3.5">
          <p className="mb-1 flex items-center gap-1.5 text-[16px] font-black text-slate-800"><EyeOff size={18} aria-hidden="true" />{chuBanTin('CHUA_KIEM', lang)}</p>
          <ul>{chuaKiem.map((cau) => <li key={cau} className="text-[16px] leading-snug text-slate-800">• {cau}</li>)}</ul>
        </div>
      )}

      {hong && (
        <button type="button" onClick={() => setLan(lan + 1)} className="nut-trang ban-tin-them rounded-full px-6 font-bold">
          <RotateCw size={18} aria-hidden="true" />{chuBanTin('THU_LAI', lang)}
        </button>
      )}

      {phong?.soNguon && phong.luc && !hong ? (
        <p className="mt-3 text-[14px] leading-relaxed text-[color:var(--color-ink-2)]">
          {BAN_TIN.DOC_DUOC[lang]
            .replace('{n}', String(phong.soNguonDoc)).replace('{m}', String(phong.soNguon))
            .replace('{luc}', new Date(phong.luc).toLocaleTimeString(lang === 'en' ? 'en-GB' : 'vi-VN', { hour: '2-digit', minute: '2-digit' }))}
        </p>
      ) : null}
    </div>
  );
}
