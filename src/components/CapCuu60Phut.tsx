import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronLeft, FileText, Landmark, MessagesSquare, PhoneCall, Share2, ShieldAlert, Smartphone, Timer, UserPlus } from 'lucide-react';
import type { ViewState } from '../App';
import type { Lang } from '../catalog';
import { CAP_CUU, TIEN_ICH, chuTienIch } from '../catalog-tien-ich';
import { nguoiGoiDauTien } from '../lib/vong-tron-gia-dinh';
import { goiDienThoai, moBangChiaSe } from '../native';
import { DanhSachSoNganHang } from './SoNganHang';

/**
 * CẤP CỨU KHI VỪA BỊ LỪA — một chạm từ trang chủ, mở được khi mất mạng.
 *
 * ⚠️ Chữ nằm trong gói; số ngân hàng nằm trong `support-directory.json`, có trong vỏ
 * đệm của service worker và trong APK. Màn này không gọi máy chủ.
 * ⚠️ Không hứa lấy lại tiền, không trách ai (§11). Không đồng hồ đếm ngược.
 * ⚠️ Mỗi lúc mở MỘT mục: người đang hoảng không đọc nổi năm danh sách cùng lúc.
 */
type Muc = 'ngan_hang' | 'app' | 'bang_chung' | 'noi_gi' | 'khien';

const KHUNG = 'rounded-[22px] border-2 border-[#2e1065] bg-white shadow-[3px_3px_0_#2e1065]';
const NUT = 'w-full rounded-[18px] px-4 py-3 text-[18px] font-bold leading-snug flex items-center justify-center gap-2 border-2 border-[#2e1065]';
const CHU = 'text-[18px] leading-relaxed text-[#1e1b4b]';

function Buoc({ ds }: { ds: string[] }) {
  return (
    <ol className="flex flex-col gap-3">
      {ds.map((cau, i) => (
        <li key={cau} className="flex items-start gap-3">
          <span aria-hidden="true" className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2e1065] text-[17px] font-black text-white">{i + 1}</span>
          <span className={`${CHU} font-semibold`}>{cau}</span>
        </li>
      ))}
    </ol>
  );
}

export function CapCuu60Phut({ setView, lang, familyMembers }: {
  setView: (v: ViewState) => void; lang: Lang; familyMembers?: { name?: string; phone?: string }[];
}) {
  const [mo, setMo] = useState<Muc | null>('ngan_hang');
  const [danhDau, setDanhDau] = useState<Record<string, boolean>>({});
  const [chiaSe, setChiaSe] = useState<string | null>(null);
  const chu = (ma: string) => chuTienIch(CAP_CUU, ma, lang);

  const doi = nguoiGoiDauTien();
  const coSo = familyMembers?.find((m) => m?.phone);
  const ten = doi?.ten ?? coSo?.name ?? chu('NGUOI_NHA');
  const so = doi?.dienThoai ?? coSo?.phone ?? '';

  const guiCaNha = async () => {
    const bai = [chu('M_NOI_GI'), chu('NOI_1'), chu('NOI_2'), chu('NOI_3'), chu('NOI_HOI'), chu('LAN_HAI')].join('\n');
    const kq = await moBangChiaSe(bai);
    setChiaSe(chuTienIch(TIEN_ICH, kq === 'da_mo' ? 'RD_DA_MO' : kq === 'da_chep' ? 'RD_DA_CHEP' : 'RD_KHONG_DUOC', lang));
  };

  const noiDung: Record<Muc, ReactNode> = {
    ngan_hang: (
      <>
        <p className={CHU}>{chu('DOC_CAU')}</p>
        <p className="rounded-[18px] bg-[#f5f3ff] p-4 text-[20px] font-bold leading-snug text-[#1e1b4b]">{chu('CAU_KHOA')}</p>
        <p className={`${CHU} font-semibold`}>{chu('KHOA_HAI')}</p>
        <DanhSachSoNganHang lang={lang} kieu="sang" />
      </>
    ),
    app: (<><p className={CHU}>{chu('APP_KHI_NAO')}</p><Buoc ds={[1, 2, 3, 4, 5, 6].map((n) => chu(`APP_${n}`))} /></>),
    bang_chung: (
      <>
        {['BC_TAI_KHOAN', 'BC_GIO_TIEN', 'BC_BIEN_LAI', 'BC_SO_GOI', 'BC_TIN_NHAN', 'BC_APP_LINK'].map((ma) => (
          <label key={ma} className="flex min-h-[56px] cursor-pointer items-center gap-3 border-b border-slate-200 pb-2">
            <input type="checkbox" checked={danhDau[ma] === true} onChange={(e) => setDanhDau((d) => ({ ...d, [ma]: e.target.checked }))} className="h-7 w-7 shrink-0 accent-[#6d28d9]" />
            <span className={`${CHU} font-semibold`}>{chu(ma)}</span>
          </label>
        ))}
        <p className={CHU}>{chu('BC_GHI_CHU')}</p>
        <button type="button" onClick={() => setView('ho_so_72h_xuat')} className={`${NUT} bg-white text-[#1e1b4b]`}><FileText size={22} aria-hidden="true" className="shrink-0" />{chu('LAP_HO_SO')}</button>
      </>
    ),
    noi_gi: (
      <>
        {['NOI_1', 'NOI_2', 'NOI_3'].map((ma) => <p key={ma} className="rounded-[18px] bg-[#f5f3ff] p-4 text-[20px] font-bold leading-snug text-[#1e1b4b]">{chu(ma)}</p>)}
        <p className={`${CHU} font-semibold`}>{chu('NOI_HOI')}</p>
        <p className="rounded-[18px] border-2 border-[#8b0000] p-4 text-[18px] font-bold leading-relaxed text-[#7f1d1d]">{chu('LAN_HAI')}</p>
        <button type="button" onClick={() => { void guiCaNha(); }} className={`${NUT} bg-white text-[#1e1b4b]`}><Share2 size={22} aria-hidden="true" className="shrink-0" />{chu('CHIA_SE')}</button>
        {chiaSe && <p role="status" className={`${CHU} font-semibold`}>{chiaSe}</p>}
      </>
    ),
    khien: (
      <>
        {['KH_LA_GI', 'KH_KHI_NAO', 'KH_MUC', 'KH_HA'].map((ma) => <p key={ma} className={CHU}>{chu(ma)}</p>)}
        <Buoc ds={['KH_B1', 'KH_B2', 'KH_B3'].map(chu)} />
        <p className={`${CHU} font-semibold`}>{chu('KH_HUY')}</p>
        <p className="rounded-[18px] bg-[#f5f3ff] p-4 text-[20px] font-bold leading-snug text-[#1e1b4b]">{chu('KH_CAU_HUY')}</p>
        {/* §4.3 — thứ app không biết, cùng cỡ chữ với phần hướng dẫn. */}
        <p className={`${CHU} font-bold`}>{chu('KH_CHUA_BIET')}</p>
        <p className="text-[16px] leading-relaxed text-slate-700">{chu('KH_NGUON')}</p>
      </>
    ),
  };
  const MUC: [Muc, string, typeof Landmark][] = [
    ['ngan_hang', 'M_NGAN_HANG', Landmark], ['app', 'M_APP', Smartphone], ['bang_chung', 'M_BANG_CHUNG', FileText],
    ['noi_gi', 'M_NOI_GI', MessagesSquare], ['khien', 'M_KHIEN', Timer],
  ];

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 overflow-y-auto px-4 pb-28 pt-4 [&>*]:shrink-0" data-man="cap_cuu_60">
      <button type="button" onClick={() => setView('home')} className="flex items-center gap-1 self-start text-[17px] font-bold text-[#4c1d95]"><ChevronLeft size={24} aria-hidden="true" />{chu('QUAY_LAI')}</button>
      <header className="rounded-[22px] bg-[#8b0000] p-5 text-white">
        <h1 className="flex items-start gap-2 text-[26px] font-black leading-tight"><ShieldAlert size={30} aria-hidden="true" className="mt-0.5 shrink-0" />{chu('TIEU_DE')}</h1>
        <p className="mt-2 text-[19px] font-semibold leading-snug">{chu('MO_DAU')}</p>
      </header>
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
        <button type="button" onClick={() => goiDienThoai('113')} data-vai-tro="nut-chinh" className={`${NUT} bg-[#8b0000] text-white`}><PhoneCall size={22} aria-hidden="true" className="shrink-0" />{chu('GOI_113')}</button>
        {so
          ? <button type="button" onClick={() => goiDienThoai(so)} data-vai-tro="nut-chinh" className={`${NUT} bg-[#6d28d9] text-white`}><PhoneCall size={22} aria-hidden="true" className="shrink-0" /><span className="[overflow-wrap:anywhere]">{chu('GOI_NHA').replace('{ten}', ten)}</span></button>
          : <button type="button" onClick={() => setView('family')} data-vai-tro="nut-chinh" className={`${NUT} bg-[#6d28d9] text-white`}><UserPlus size={22} aria-hidden="true" className="shrink-0" />{chu('THEM_NHA')}</button>}
      </div>
      {MUC.map(([ma, nhan, Icon]) => (
        <section key={ma} className={KHUNG}>
          <h2>
            <button type="button" aria-expanded={mo === ma} aria-controls={`cc-${ma}`} onClick={() => setMo(mo === ma ? null : ma)} className="flex w-full items-center gap-3 px-4 py-4 text-left text-[20px] font-black leading-snug text-[#1e1b4b]">
              <Icon size={26} aria-hidden="true" className="shrink-0 text-[#6d28d9]" /><span className="flex-1">{chu(nhan)}</span>
              <ChevronDown size={24} aria-hidden="true" className={`shrink-0 ${mo === ma ? 'rotate-180' : ''}`} />
            </button>
          </h2>
          {mo === ma && <div id={`cc-${ma}`} className="flex flex-col gap-4 px-4 pb-4">{noiDung[ma]}</div>}
        </section>
      ))}
      <p className={`${CHU} font-semibold`}>{chu('KHONG_HUA')}</p>
    </main>
  );
}
