import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, ChevronLeft, ImageUp, PhoneCall, TriangleAlert, Info } from 'lucide-react';
import type { ViewState } from '../App';
import { SOI_ANH, tra, type Lang } from '../catalog';
import { soiAnh, type DiemAnh, type DongChu, type HopChu, type KetQuaAnh, type MauManHinh } from '../lib/kiem-anh';
import { xemNguonGoc, type NguonGoc } from '../lib/c2pa';
import khoMau from '../config/mau-man-hinh.json';
import { ocrBoCuc } from '../native';

/** Ảnh nhận qua lối "Soi biên lai" của bảng chia sẻ Android. Ảnh KHÔNG đi qua `/api/analyze`. */
export interface AnhSoi { anh: string; dauTep?: string; rong?: number; cao?: number }

const CAO_THU_NHO = 720;
const taiAnh = (src: string) => new Promise<HTMLImageElement>((ok, hong) => { const i = new Image(); i.onload = () => ok(i); i.onerror = hong; i.src = src; });
function cat(i: HTMLImageElement, x: number, y: number, w: number, h: number, W: number, H: number): DiemAnh | null {
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W)); c.height = Math.max(1, Math.round(H));
  const g = c.getContext('2d', { willReadFrequently: true }); if (!g) return null;
  g.drawImage(i, x, y, w, h, 0, 0, c.width, c.height);
  return g.getImageData(0, 0, c.width, c.height);
}

async function chay(a: AnhSoi, dauTep: Uint8Array | null): Promise<KetQuaAnh> {
  const i = await taiAnh(a.anh); const W = i.naturalWidth, H = i.naturalHeight;
  const o = await ocrBoCuc(a.anh);
  const k = o ? W / o.rong : 1;
  const dong: DongChu[] | null = o ? o.dong : null;
  const tl = Math.min(1, CAO_THU_NHO / H);
  const catO = (h: HopChu) => { const le = h.h * 0.15; return cat(i, (h.x - le) * k, (h.y - le) * k, (h.w + 2 * le) * k, (h.h + 2 * le) * k, (h.w + 2 * le) * k, (h.h + 2 * le) * k); };
  return soiAnh({ dauTep, rong: a.rong ?? W, cao: a.cao ?? H, diem: cat(i, 0, 0, W, H, W * tl, H * tl), dong, catO, mau: khoMau.mau as MauManHinh[], bayGio: new Date() });
}

export function SoiAnh({ setView, lang, san, onDaLay }: { setView: (v: ViewState) => void; lang: Lang; san: AnhSoi | null; onDaLay: () => void }) {
  const chu = (ma: string) => tra(SOI_ANH, ma, lang) ?? '';
  const [anh, setAnh] = useState<string | null>(null);
  const [kq, setKq] = useState<KetQuaAnh | null>(null);
  const [nguon, setNguon] = useState<NguonGoc>({ loai: 'khong_nhan' });
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState(false);
  const oTep = useRef<HTMLInputElement>(null);
  const luot = useRef(0);

  const soi = async (a: AnhSoi, dau: Uint8Array | null) => {
    const l = luot.current += 1;
    setAnh(a.anh); setNguon({ loai: 'khong_nhan' }); setKq(null); setLoi(false); setDang(true);
    try { const [r, n] = await Promise.all([chay(a, dau), xemNguonGoc(dau)]); if (l === luot.current) { setNguon(n); setKq(n.loai === 'chua_kiem' ? { ...r, chuaKiem: [...r.chuaKiem, 'C2PA'] } : r); } } catch { if (l === luot.current) setLoi(true); }
    if (l === luot.current) setDang(false);
  };
  useEffect(() => {
    if (!san) return;
    void soi(san, san.dauTep ? Uint8Array.from(atob(san.dauTep), (c) => c.charCodeAt(0)) : null);
    onDaLay();
  }, [san]);  // eslint-disable-line react-hooks/exhaustive-deps

  const chon = async (f: File | undefined) => {
    if (!f) return;
    const dau = new Uint8Array(await f.slice(0, 262_144).arrayBuffer());
    const url = await new Promise<string>((ok, hong) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = hong; r.readAsDataURL(f); }).catch(() => '');
    if (url) await soi({ anh: url }, dau); else setLoi(true);
  };
  const cau = (p: { ma: string; chiTiet?: string }) => chu(p.ma).replace('{x}', p.chiTiet ?? '');
  const NUT = 'w-full min-h-[56px] rounded-2xl px-4 py-3 text-[18px] font-bold leading-snug flex items-center justify-center gap-2';

  return (
    <div className="flex-1 flex flex-col gap-4 w-full max-w-[520px] mx-auto px-5 pt-5 pb-8 overflow-y-auto [&>*]:shrink-0 text-[#1e1b4b]" data-man="soi_anh">
      <button type="button" onClick={() => setView('home')} className="self-start min-h-[52px] flex items-center gap-1 text-[17px] font-bold text-[#4c1d95]"><ChevronLeft size={22} aria-hidden="true" />{chu('QUAY_LAI')}</button>
      <h2 className="text-[26px] font-black leading-tight text-[#2e1065]">{chu('TIEU_DE')}</h2>
      <p className="text-[17px] leading-relaxed">{chu('GIOI_THIEU')}</p>
      <input ref={oTep} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => { void chon(e.target.files?.[0]); e.target.value = ''; }} />
      <button type="button" onClick={() => oTep.current?.click()} className={`${NUT} bg-[#6d28d9] text-white`}><ImageUp size={24} aria-hidden="true" />{chu(anh ? 'CHON_KHAC' : 'CHON_ANH')}</button>
      {anh && <img src={anh} alt={chu('ANH_DA_CHON')} className="self-center max-h-[220px] rounded-2xl border-2 border-[#d9c6ff]" />}
      <div role="status" className="flex flex-col gap-3">
        {dang && <p className="text-[18px] font-bold">{chu('DANG_SOI')}</p>}
        {loi && <p className="text-[18px] font-bold">{chu('KHONG_MO_DUOC')}</p>}
        {kq && (
          <>
            {kq.mauThuan.length > 0 ? (
              <section className="rounded-3xl border-2 border-[#8b0000] bg-white p-4">
                <h3 className="flex items-center gap-2 text-[20px] font-black leading-snug text-[#8b0000]"><TriangleAlert size={26} aria-hidden="true" className="shrink-0" />{chu('CO_MAU_THUAN')}</h3>
                <ul className="mt-2 flex list-disc flex-col gap-2 pl-6 text-[18px] font-bold leading-snug">{kq.mauThuan.map((p) => <li key={p.ma + p.chiTiet}>{cau(p)}</li>)}</ul>
              </section>
            ) : <p className="rounded-3xl border-2 border-[#5b2100] bg-white p-4 text-[20px] font-black leading-snug">{chu(kq.daKiem.includes('CHU') ? 'KHONG_THAY' : 'CHUA_DOC_DUOC')}</p>}
            {/* Chỉ có huy hiệu khi chữ ký đúng VÀ người ký được tin cậy. Không có nhãn thì im lặng. */}
            {nguon.loai === 'huy_hieu' && (
              <section className="rounded-3xl border-2 border-[#6d28d9] bg-white p-4">
                <h3 className="flex items-center gap-2 text-[18px] font-black leading-snug"><BadgeCheck size={24} aria-hidden="true" className="shrink-0 text-[#6d28d9]" />{chu('C2PA_TIEU_DE').replace('{x}', nguon.nguoiKy)}</h3>
                <p className="mt-2 text-[17px] leading-relaxed">{chu('C2PA_Y')}</p>
              </section>
            )}
            {kq.luuY.length > 0 && (
              <section className="rounded-3xl border-2 border-[#d9c6ff] bg-white p-4">
                <h3 className="flex items-center gap-2 text-[18px] font-black"><Info size={22} aria-hidden="true" className="shrink-0" />{chu('LUU_Y')}</h3>
                <ul className="mt-2 flex list-disc flex-col gap-2 pl-6 text-[17px] leading-relaxed">{kq.luuY.map((p) => <li key={p.ma + p.chiTiet}>{cau(p)}</li>)}</ul>
              </section>
            )}
            {/* §4.3 — phần chưa kiểm được đứng cùng cỡ chữ với kết quả. */}
            <section className="rounded-3xl border-2 border-[#5b2100] bg-[#fff8e6] p-4">
              <h3 className="text-[20px] font-black leading-snug">{chu('CHUA_KIEM')}</h3>
              <ul className="mt-2 flex list-disc flex-col gap-2 pl-6 text-[20px] font-bold leading-snug">{kq.chuaKiem.map((m) => <li key={m}>{chu(`CK_${m}`)}</li>)}</ul>
            </section>
            <p className="text-[20px] font-black leading-snug text-[#8b0000]">{chu('NHAC_SO_DU')}</p>
            <button type="button" onClick={() => setView('family')} className={`${NUT} border-2 border-[#d9c6ff] bg-white text-[#2e1065]`}><PhoneCall size={22} aria-hidden="true" />{chu('HOI_NGUOI_THAN')}</button>
          </>
        )}
      </div>
    </div>
  );
}
