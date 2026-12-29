import { useEffect, useState } from 'react';
import type { Lang } from '../catalog';
import { api } from '../api-goc';
import { chuBanTin } from '../catalog-ban-tin';

/** Tiêu đề phải nói thẳng chuyện lừa đảo; nguồn tin trả cả tin công an chung chung. */
const NOI_LUA_DAO = /lừa|giả danh|giả mạo|mạo danh|chiếm đoạt|scam|fraud|phish/i;
type TinBao = { tieuDe: string; lienKet: string; nguon: string; luc?: number };

/** Ba tin thật từ `/api/tin-lua-dao`. Không lấy được thì cả khối không hiện, không thay bằng tin mẫu (§11). */
export function VuaLenBao({ t, lang, onXemTat }: { t: (k: string) => string; lang: Lang; onXemTat?: () => void }) {
  const [tin, setTin] = useState<TinBao[]>([]);
  useEffect(() => {
    let con = true;
    fetch(api(`/api/tin-lua-dao?lang=${lang}`))
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const ds: TinBao[] = Array.isArray(d?.tin) ? d.tin : [];
        if (con) setTin(ds.filter((x) => /^https:\/\//.test(x?.lienKet ?? '') && NOI_LUA_DAO.test(x.tieuDe ?? '')).slice(0, 3));
      })
      .catch(() => { /* mất mạng: bỏ khối này, phần kiểm không phụ thuộc vào nó */ });
    return () => { con = false; };
  }, [lang]);
  if (tin.length === 0) return null;
  return (
    <section className="mt-kieu mt-bao" aria-labelledby="mt-bao-ten">
      <header><h2 id="mt-bao-ten">{t('Vừa lên báo')}</h2><p>{t('Tin thật, bấm để đọc bài gốc.')}</p></header>
      <div>
        {tin.map((x) => (
          <a key={x.lienKet} href={x.lienKet} target="_blank" rel="noopener noreferrer" className="kinh flex flex-col">
            <b>{x.tieuDe}</b>
            <span>{x.nguon}{x.luc ? `, ${new Date(x.luc).toLocaleDateString(lang === 'en' ? 'en-GB' : 'vi-VN')}` : ''}</span>
          </a>
        ))}
      </div>
      {onXemTat && <button type="button" onClick={onXemTat} className="nut-trang mt-3 rounded-full px-6 py-3 font-bold">{chuBanTin('XEM_TAT_CA', lang)}</button>}
    </section>
  );
}
