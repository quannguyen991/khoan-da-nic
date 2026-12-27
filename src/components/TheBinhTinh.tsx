import { useState } from 'react';
import { ChevronLeft, PhoneCall, RefreshCw, Volume2, Video, UserPlus, Timer } from 'lucide-react';
import type { ViewState } from '../App';
import { THE_BINH_TINH_UI, tra, type Lang } from '../catalog';
import { rutThe, loiKhuyen, type QuanSat } from '../lib/the-binh-tinh';
import { docMatKhauGiaDinh } from './MatKhauGiaDinh';
import { useDocToMotLan } from '../lib/doc-to-mot-lan';
import { nguoiGoiDauTien } from '../lib/vong-tron-gia-dinh';
import { docTo, dungDocTo, goiDienThoai } from '../native';
import { ghiKetQua } from '../lib/ket-qua-can-thiep';

/**
 * THẺ "THỬ BÌNH TĨNH 5 GIÂY" — bác đang gọi video với người trông giống con cháu.
 *
 * ⚠️ BỐN LUẬT CỦA MÀN NÀY:
 *  1. Không câu nào nói "đây là người thật". Xem `lib/the-binh-tinh.ts`.
 *  2. Không đồng hồ đếm ngược, không tự chuyển bước (WCAG 2.2.3). "3 giây" là việc
 *     của người bên kia, không phải hạn chót của bác.
 *  3. Loa đang mở vì là cuộc gọi video: thứ gì đọc to thì NGƯỜI BÊN KIA NGHE THẤY.
 *     Nên câu gợi nhớ mật khẩu gia đình chỉ HIỆN, không bao giờ được đọc.
 *  4. App không ngắt cuộc gọi hộ. Bác tự bấm cúp, rồi nút lớn gọi lại số đã lưu.
 */

type Buoc = 'dong_tac' | 'mat_khau' | 'ket_qua';

function DocBuoc({ cau, lang }: { cau: string; lang: Lang }) {
  useDocToMotLan(cau, true, lang === 'en' ? 'en-US' : 'vi-VN');
  return null;
}

export function TheBinhTinh({ setView, lang = 'vi', familyMembers }: {
  setView: (v: ViewState) => void;
  lang?: Lang;
  familyMembers?: { name?: string; phone?: string }[];
}) {
  const [the, setThe] = useState(() => rutThe());
  const [buoc, setBuoc] = useState<Buoc>('dong_tac');
  const [duPhong, setDuPhong] = useState(false);
  const [quanSat, setQuanSat] = useState<QuanSat | null>(null);
  /** Mốc bác hỏi xong và số giây họ trả lời. Chỉ để bác biết, không vào `loiKhuyen` (chậm hay nhanh đều không chứng minh gì). */
  const [hoiLuc, setHoiLuc] = useState<number | null>(null);
  const [treGiay, setTreGiay] = useState<number | null>(null);
  const [matKhau] = useState(() => docMatKhauGiaDinh());
  const chu = (ma: string) => tra(THE_BINH_TINH_UI, ma, lang) ?? '';

  const doi = nguoiGoiDauTien();
  const coSo = familyMembers?.find((m) => m?.phone);
  const ten = doi?.ten ?? coSo?.name ?? '';
  const so = doi?.dienThoai ?? coSo?.phone ?? '';

  const cauDongTac = duPhong
    ? chu('DU_PHONG')
    : chu(`DONG_TAC_${the.dongTac}`).replace('{huong}', chu(`HUONG_${the.huong}`));
  const cauNgon = chu('GIO_NGON').replace('{so}', String(the.soNgon));
  const cauDoc = buoc === 'dong_tac'
    ? cauDongTac
    : buoc === 'mat_khau'
      ? `${chu('HOI_MAT_KHAU')} ${cauNgon}`
      : `${chu(loiKhuyen(quanSat ?? 'khong_ro').ma)} ${chu('CUP_MAY_TRUOC')}`;

  const roi = (v: ViewState) => { void dungDocTo(); setView(v); };
  const chot = (q: QuanSat) => { setQuanSat(q); setBuoc('ket_qua'); };
  const goiLai = () => {
    void dungDocTo();
    ghiKetQua({ hanhDong: 'bam_goi_nguoi_than' });
    goiDienThoai(so);
  };

  const nutPhu = 'w-full min-h-[56px] rounded-full border-2 border-[#d9c8ff] bg-white px-5 py-3.5 text-[1.0625rem] font-bold text-[color:var(--color-ink)] flex items-center justify-center gap-2 active:scale-[0.98] motion-reduce:transition-none';

  return (
    <div className="flex-1 flex flex-col w-full relative z-10 px-5 pt-5 pb-8 overflow-y-auto [&>*]:shrink-0" data-man="the_binh_tinh">
      <DocBuoc key={`${buoc}-${duPhong}-${the.huong}-${the.dongTac}-${the.soNgon}`} cau={cauDoc} lang={lang} />

      <div className="flex items-center justify-between mb-4">
        <button type="button" onClick={() => roi('hoi_nhanh')} aria-label={chu('QUAY_LAI')} className="w-14 h-14 rounded-full bg-white border border-[#e9dcff] flex items-center justify-center text-[#5b21b6]">
          <ChevronLeft size={24} />
        </button>
        <button type="button" onClick={() => void docTo(cauDoc, lang === 'en' ? 'en-US' : 'vi-VN')} className="rounded-full bg-white border border-[#e9dcff] px-4 py-3 text-[16px] font-bold text-[#5b21b6] flex items-center gap-2">
          <Volume2 size={20} aria-hidden="true" /><span>{chu('DOC_LAI')}</span>
        </button>
      </div>

      <h1 className="text-[25px] font-black text-[color:var(--color-ink)] mb-2 flex items-center gap-2">
        <Video size={26} aria-hidden="true" className="shrink-0 text-[#5b21b6]" /><span>{chu('TIEU_DE')}</span>
      </h1>

      {buoc !== 'ket_qua' && (
        <>
          <p className="text-[16px] text-[color:var(--color-ink-2)] mb-4">{chu(buoc === 'dong_tac' ? 'BUOC_1' : 'BUOC_2')}</p>
          <div className="rounded-[28px] border-2 border-[#5b21b6] bg-white p-6 mb-4">
            {buoc === 'dong_tac' ? (
              <p className="text-[24px] font-black leading-snug text-[color:var(--color-ink)]">{cauDongTac}</p>
            ) : (
              <>
                <p className="text-[24px] font-black leading-snug text-[color:var(--color-ink)]">{chu('HOI_MAT_KHAU')}</p>
                <p className="mt-3 text-[20px] font-bold leading-snug text-[color:var(--color-ink)]">{cauNgon}</p>
                {/* Chỉ HIỆN. Không đưa vào `cauDoc`: loa đang mở, người bên kia nghe được. */}
                <p className="mt-4 text-[16px] leading-relaxed text-[color:var(--color-ink-2)]">
                  {matKhau?.goiY ? `${chu('GOI_NHO')} ${matKhau.goiY}` : chu(matKhau ? 'NHO_TRONG_DAU' : 'CHUA_CO_MAT_KHAU')}
                </p>
              </>
            )}
          </div>
          {buoc === 'mat_khau' && (
            <div className="mb-4">
              {treGiay !== null
                ? <p role="status" className="text-[18px] font-bold leading-relaxed text-[color:var(--color-ink)]">{chu('TRE_KQ').replace('{n}', String(treGiay))}</p>
                : <button type="button" onClick={() => { if (hoiLuc === null) setHoiLuc(Date.now()); else setTreGiay(Math.max(0, Math.round((Date.now() - hoiLuc) / 1000))); }} className={nutPhu}><Timer size={20} aria-hidden="true" className="shrink-0" /><span>{chu(hoiLuc === null ? 'TRE_HOI' : 'TRE_DAP')}</span></button>}
            </div>
          )}
          <p className="rounded-2xl border border-amber-300 bg-amber-50 p-4 mb-5 text-[17px] font-semibold leading-relaxed text-amber-950">{chu('DAU_HIEU_NE')}</p>
          <div className="flex flex-col gap-3">
            <button type="button" onClick={() => chot('ne_tranh')} data-vai-tro="nut-chinh" className="w-full min-h-[56px] rounded-full bg-[#b91c1c] px-5 py-4 text-[1.0625rem] font-bold text-white active:scale-[0.98] motion-reduce:transition-none">{chu('NUT_NE')}</button>
            <button type="button" onClick={() => (buoc === 'dong_tac' ? setBuoc('mat_khau') : chot('lam_duoc'))} className={nutPhu}>{chu('NUT_LAM_DUOC')}</button>
            <button type="button" onClick={() => chot('khong_ro')} className={nutPhu}>{chu('NUT_KHONG_RO')}</button>
            {buoc === 'dong_tac' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button type="button" onClick={() => { setDuPhong(false); setThe(rutThe(the)); }} className={nutPhu}><RefreshCw size={18} aria-hidden="true" className="shrink-0" /><span>{chu('DOI_THE')}</span></button>
                {!duPhong && <button type="button" onClick={() => setDuPhong(true)} className={nutPhu}>{chu('NUT_DU_PHONG')}</button>}
              </div>
            )}
          </div>
        </>
      )}

      {buoc === 'ket_qua' && (
        <div className="rounded-[28px] border-2 border-[#5b21b6] bg-white p-6 mb-5" role="status">
          <p className="text-[22px] font-black leading-snug text-[color:var(--color-ink)]">{chu(loiKhuyen(quanSat ?? 'khong_ro').ma)}</p>
          {/* §4.3 — thứ app KHÔNG kiểm được, cùng cỡ chữ với câu trên. */}
          <p className="mt-4 text-[22px] font-black leading-snug text-[color:var(--color-ink)]">{chu('KHONG_XEM_DUOC')}</p>
        </div>
      )}

      {/* Hành động duy nhất, có mặt ở MỌI bước: bác không phải làm xong thẻ mới được cúp máy. */}
      <div className="mt-5">
        <p className="mb-2 text-[17px] font-bold text-[color:var(--color-ink)]">{chu('CUP_MAY_TRUOC')}</p>
        {so ? (
          <button type="button" onClick={goiLai} data-vai-tro="nut-chinh" className="w-full min-h-[56px] rounded-full bg-[#5b21b6] px-5 py-4 text-[1.0625rem] font-bold text-white flex items-center justify-center gap-2 active:scale-[0.98] motion-reduce:transition-none">
            <PhoneCall size={22} aria-hidden="true" className="shrink-0" />
            <span>{chu('GOI_LAI').replace('{ten}', ten || chu('NGUOI_THAN'))}</span>
          </button>
        ) : (
          <button type="button" onClick={() => roi('family')} data-vai-tro="nut-chinh" className="w-full min-h-[56px] rounded-full bg-[#5b21b6] px-5 py-4 text-[1.0625rem] font-bold text-white flex items-center justify-center gap-2">
            <UserPlus size={22} aria-hidden="true" className="shrink-0" /><span>{chu('CHUA_CO_SO')}</span>
          </button>
        )}
      </div>

      {/* §4.6 — luôn có lối ra. */}
      <button type="button" onClick={() => { ghiKetQua({ hanhDong: 'toi_on' }); roi('home'); }} className="w-full mt-5 px-4 py-3.5 text-[16px] font-bold text-[color:var(--color-ink-2)] underline underline-offset-4">
        {chu('TOI_ON')}
      </button>
    </div>
  );
}
