import { useState } from 'react';
import { Copy, Settings } from 'lucide-react';
import type { Lang } from '../catalog';
import { DNS_RIENG, chuTienIch } from '../catalog-tien-ich';
import { laMayCaiDongBo, moCaiDatMang } from '../native';

/** Chỉ hướng dẫn: app không đổi DNS hộ và không dùng `VpnService` ở đây. Bác tự bật, tự tắt trong Cài đặt. */
export const MAY_CHU_DNS = 'dns.quad9.net';

export function DnsRieng({ lang, tim, trang, chuLop }: { lang: Lang; tim: string; trang: string; chuLop: string }) {
  const [bao, setBao] = useState('');
  const chu = (ma: string) => chuTienIch(DNS_RIENG, ma, lang);
  const chep = async () => { try { await navigator.clipboard.writeText(MAY_CHU_DNS); setBao(chu('DA_CHEP')); } catch { setBao(chu('CHEP_HONG')); } };
  const mo = async () => { if (!(await moCaiDatMang())) setBao(chu('MO_HONG')); };
  return (
    <>
      <p className={chuLop}>{chu('GIOI_THIEU')}</p>
      <ol className="flex list-decimal flex-col gap-3 pl-7">{['B_1', 'B_2', 'B_3'].map((m) => <li key={m} className={`${chuLop} font-semibold`}>{chu(m)}</li>)}</ol>
      <p className="break-all rounded-[18px] border-2 border-[#2e1065] bg-[#f5f3ff] p-4 text-center text-[22px] font-black text-[#1e1b4b]" translate="no">{MAY_CHU_DNS}</p>
      <button type="button" onClick={() => { void chep(); }} className={tim}><Copy size={22} aria-hidden="true" className="shrink-0" />{chu('CHEP')}</button>
      {laMayCaiDongBo() && <button type="button" onClick={() => { void mo(); }} className={trang}><Settings size={22} aria-hidden="true" className="shrink-0" />{chu('MO_CAI_DAT')}</button>}
      {bao && <p role="status" className={`${chuLop} font-bold`}>{bao}</p>}
      {/* §4.3 — giới hạn đứng cùng cỡ chữ với phần hướng dẫn. */}
      <div className="rounded-[18px] border-2 border-[#5b2100] bg-[#fff8e6] p-4">
        <p className="text-[20px] font-black leading-snug text-[#1e1b4b]">{chu('GIOI_HAN')}</p>
        <ul className="mt-2 flex list-disc flex-col gap-2 pl-6">{['H_VPN', 'H_SOT', 'H_RIENG_TU', 'H_MAT_MANG'].map((m) => <li key={m} className={`${chuLop} font-semibold`}>{chu(m)}</li>)}</ul>
      </div>
      <details><summary className="cursor-pointer py-3 text-[17px] font-bold text-[#4c1d95]">{chu('NEXT_TIEU_DE')}</summary><p className={chuLop}>{chu('NEXT_Y')}</p></details>
    </>
  );
}
