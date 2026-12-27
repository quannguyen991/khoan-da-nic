import { useEffect, useState } from 'react';
import { Lightbulb, Quote } from 'lucide-react';
import { CAU_DANG_NGO, MA_LY_DO, SU_THAT_THEO_HO, tra, traNhieu, type Lang } from '../catalog';
import { api } from '../api-goc';

/**
 * CÂU ĐÁNG NGỜ + MỘT ĐIỀU CẦN NHỚ — 23/12/2026.
 *
 * Thẻ dấu hiệu nói máy thấy GÌ. Khối này chỉ ra Ở CÂU NÀO trong tin, và kèm một sự thật
 * ngắn về đúng kiểu lừa đó để bác nhớ cho lần sau.
 *
 * ⚠️ CHỈ HIỆN Ở `CAO` VÀ `NGHI_NGO` (§4.6): tô một câu dưới dòng "Chưa thấy dấu hiệu" là tự
 * tạo ra một cảnh báo mà bộ luật không đưa ra.
 * ⚠️ KHÔNG ĐỔI MỨC, KHÔNG THÊM DẤU HIỆU (§4.2).
 * ⚠️ LUÔN CÓ DÒNG "câu khác vẫn có thể có vấn đề" (§4.3): chỉ tô được câu mà mẫu cố định chỉ
 * ra được, còn dấu hiệu do AI đọc ra thì không có mặt ở đây.
 * ⚠️ Nội dung tin hiện ra dạng CHỮ THUẦN: đường dẫn trong tin không bao giờ bấm được.
 */

type Cau = { cau: string; dau: number | null; cuoi: number | null; maLyDo: string[] };

const TOI_DA_LY_DO = 2;

function locCau(tho: unknown): Cau[] {
  if (!Array.isArray(tho)) return [];
  return tho.flatMap((x) => {
    const m = x as Partial<Cau> | null;
    if (!m || typeof m.cau !== 'string' || !m.cau.trim()) return [];
    const dung = typeof m.dau === 'number' && typeof m.cuoi === 'number'
      && m.dau >= 0 && m.cuoi > m.dau && m.cuoi <= m.cau.length;
    return [{
      cau: m.cau,
      dau: dung ? m.dau! : null,
      cuoi: dung ? m.cuoi! : null,
      maLyDo: Array.isArray(m.maLyDo) ? m.maLyDo.filter((k): k is string => typeof k === 'string') : [],
    }];
  });
}

export function CauDangNgo({
  nhan, vanBan, hoKichBan, lang,
}: {
  nhan: string | null;
  vanBan: string;
  hoKichBan: string | null;
  lang: Lang;
}) {
  const duocHien = nhan === 'CAO' || nhan === 'NGHI_NGO';
  const coChu = vanBan.trim().length > 0;
  const [mo, setMo] = useState(false);
  // `null` = chưa hỏi xong; `'loi'` = không hỏi được, phải nói ra chứ không im lặng (§4.3).
  const [ds, setDs] = useState<Cau[] | 'loi' | null>(null);

  // Chỉ hỏi máy chủ khi bác MỞ ô này: đa số lượt kiểm không cần tới.
  useEffect(() => {
    setDs(null);
    if (!mo || !duocHien || !coChu) return;
    let huy = false;
    fetch(api('/api/cau-dang-ngo'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vanBan }),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('loi'))))
      .then((d) => { if (!huy) setDs(locCau(d?.cau)); })
      .catch(() => { if (!huy) setDs('loi'); });
    return () => { huy = true; };
  }, [mo, duocHien, coChu, vanBan]);

  if (!duocHien) return null;
  const suThat = hoKichBan ? tra(SU_THAT_THEO_HO, hoKichBan, lang) : null;
  if (!coChu && !suThat) return null;
  const chu = (ma: string) => tra(CAU_DANG_NGO, ma, lang);

  return (
    <>
      {suThat && (
        <section data-vai-tro="mot-dieu-can-nho" className="w-full mb-2 bg-white rounded-[20px] px-4 py-3 text-left">
          <p className="flex items-center gap-2 text-[15px] font-bold text-[#6d28d9] leading-snug">
            <Lightbulb size={18} className="shrink-0" aria-hidden="true" />
            {chu('DIEU_CAN_NHO')}
          </p>
          <p className="mt-1 text-[18px] font-bold text-[color:var(--color-ink)] leading-snug">{suThat}</p>
        </section>
      )}
      {coChu && (
        <details
          data-vai-tro="cau-dang-ngo"
          className="w-full mb-2 bg-white rounded-[20px] text-left overflow-hidden"
          onToggle={(e) => setMo(e.currentTarget.open)}
        >
          <summary className="min-h-[52px] px-4 py-2 flex items-center gap-2 cursor-pointer list-none text-[17px] font-black text-[color:var(--color-ink)] leading-snug">
            <Quote size={18} className="shrink-0 text-[#6d28d9]" aria-hidden="true" />
            {chu('TIEU_DE')}
          </summary>
          <div className="px-4 pb-4" aria-live="polite">
            {ds === null && <p className="text-[16px] text-slate-800 leading-snug">{chu('DANG_TIM')}</p>}
            {ds === 'loi' && <p className="text-[16px] text-slate-800 leading-snug">{chu('KHONG_HOI_DUOC')}</p>}
            {Array.isArray(ds) && ds.length === 0 && (
              <p className="text-[16px] text-slate-800 leading-snug">{chu('CHUA_CHI_DUOC')}</p>
            )}
            {Array.isArray(ds) && ds.length > 0 && (
              <>
                <ul className="flex flex-col">
                  {ds.map((c, i) => (
                    <li key={i} className={`py-3 ${i > 0 ? 'border-t border-slate-200' : 'pt-1'}`}>
                      <p className="text-[17px] text-[color:var(--color-ink)] leading-relaxed [overflow-wrap:anywhere]">
                        {c.dau === null || c.cuoi === null ? c.cau : (
                          <>
                            {c.cau.slice(0, c.dau)}
                            <mark className="bg-amber-200 text-[color:var(--color-ink)] font-bold rounded px-0.5">{c.cau.slice(c.dau, c.cuoi)}</mark>
                            {c.cau.slice(c.cuoi)}
                          </>
                        )}
                      </p>
                      {traNhieu(MA_LY_DO, c.maLyDo, lang).slice(0, TOI_DA_LY_DO).map((l) => (
                        <p key={l} className="mt-1 text-[15px] font-bold text-red-800 leading-snug">{l}</p>
                      ))}
                    </li>
                  ))}
                </ul>
                <p className="pt-2 border-t border-slate-200 text-[15px] text-slate-800 leading-snug">{chu('CAU_KHAC')}</p>
              </>
            )}
          </div>
        </details>
      )}
    </>
  );
}
