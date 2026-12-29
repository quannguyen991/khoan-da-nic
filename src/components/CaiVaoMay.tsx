/** Thẻ "Cài Khoan Đã vào máy" cho bản web. Trình duyệt không mời thì không hiện gì (lib/cai-vao-may.ts). */
import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { caiVaoMay, coTheCai, theoDoiCai } from '../lib/cai-vao-may';
import { CAI_MAY, chuTienIch } from '../catalog-tien-ich';
import type { Lang } from '../catalog';

export function TheCaiVaoMay({ lang = 'vi' }: { lang?: Lang }) {
  const [co, setCo] = useState(coTheCai);
  useEffect(() => { setCo(coTheCai()); return theoDoiCai(() => setCo(coTheCai())); }, []);
  if (!co) return null;
  return (
    <section className="the-cai kinh">
      <span className="giot" aria-hidden="true"><Download size={23} strokeWidth={2.2} /></span>
      <div>
        <b>{chuTienIch(CAI_MAY, 'TIEU_DE', lang)}</b>
        <p>{chuTienIch(CAI_MAY, 'GIAI_THICH', lang)}</p>
      </div>
      <button type="button" onClick={() => void caiVaoMay()} className="nut-tim rounded-full px-6 font-bold">
        {chuTienIch(CAI_MAY, 'NUT', lang)}
      </button>
    </section>
  );
}
