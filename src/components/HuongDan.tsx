import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen, ClipboardPaste, Eye, EyeOff, Hand, Image as ImageIcon, KeyRound, Landmark, Link2, MessageSquareText, Mic, OctagonAlert,
  PhoneCall, PlayCircle, ScanSearch, Search, SearchCheck, ShieldAlert, Timer, TriangleAlert, UserPlus, Users, X,
} from 'lucide-react';
import { MAU_NHAN, NHAN, tra, type Lang } from '../catalog';
import { BUOC_HD, CON_KHONG_THAY, CON_THAY, DAU_HIEU_LA, HD, doc, type MaBuoc } from '../catalog-huong-dan';
import { TINH_HUONG_THU } from '../data/tinh-huong-thu';

/**
 * ══════ HƯỚNG DẪN THAO TÁC + CHẾ ĐỘ THỬ — 29/11/2026 ══════
 *
 * Bật khi người dùng chọn vai ở trang giới thiệu (`khoan_da_hd_bac` /
 * `khoan_da_hd_con` = 'mo'), hoặc khi tự mở lại. Bỏ qua ⇒ 'xong', không hiện lại.
 *
 * ⚠️ NGƯỜI ĐANG DÙNG APP TỪ TRƯỚC KHÔNG BỊ BẬT LÊN. Chỉ 'mo' mới hiện — khoá
 * chưa có nghĩa là máy cũ, không phải máy mới.
 *
 * ⚠️ CHẾ ĐỘ THỬ KHÔNG ĐỤNG DỮ LIỆU THẬT. Tin mẫu đi đúng đường `/api/analyze` như
 * mọi lượt kiểm (§4.2 — không có đường chấm riêng); màn 60 giây mở bằng DIỄN TẬP
 * (`dienTap`), không báo cho ai.
 */
export const KHOA_HD_BAC = 'khoan_da_hd_bac';
export const KHOA_HD_CON = 'khoan_da_hd_con';

export function docHuongDan(khoa: string): boolean {
  try { return localStorage.getItem(khoa) === 'mo'; } catch { return false; }
}
export function ghiHuongDan(khoa: string, mo: boolean) {
  try { localStorage.setItem(khoa, mo ? 'mo' : 'xong'); } catch { /* không sao */ }
}

/** Tin mẫu cho chế độ thử: một tin lừa, một tin bình thường (từ bộ 10 tình huống). */
const TIN_LUA = TINH_HUONG_THU.find((x) => x.nhom === 'lua_dao')!;
const TIN_LANH = TINH_HUONG_THU.find((x) => x.nhom === 'lanh')!;

const HINH_BUOC: Record<MaBuoc, { Icon: typeof X; anh: string }> = {
  DUA: { Icon: MessageSquareText, anh: '/minh-hoa-3.webp' },
  DOC: { Icon: ScanSearch, anh: '/minh-hoa-2.webp' },
  DUNG: { Icon: Timer, anh: '/minh-hoa-5.webp' },
  NHA: { Icon: Users, anh: '/minh-hoa-4.webp' },
  THU: { Icon: PlayCircle, anh: '/minh-hoa-1.webp' },
};

const ICON_DIEM: Record<string, typeof X> = {
  dan: ClipboardPaste, anh: ImageIcon, noi: Mic,
  khoan: Hand, goi: PhoneCall, lo: Landmark,
  so: UserPlus, 'noi-may': Link2, 'mat-khau': KeyRound,
};

/**
 * Hướng dẫn của vai BÁC — làm lại 28/12/2026 (người dùng: hộp cũ trên máy tính "quá xấu, quá ít thông tin").
 * Điện thoại: tấm trượt từ đáy, mỗi bước một màn. Máy tính: hộp giữa màn, mục lục năm bước ở bên trái.
 * Chữ ở `catalog-huong-dan.ts`, bố cục ở `bo-cuc.css` (`.hop-phu`, `.hd-*`). Bước cuối là chế độ thử.
 *
 * ⚠️ Lớp phủ dùng `.hop-phu`, KHÔNG dùng `absolute inset-0`: trên máy tính cặp lớp đó nghĩa là "một màn",
 * bị kéo rộng hết khung và chừa mục lục ra — đúng lỗi của bản cũ. Canh bởi test/huong-dan-day-du.test.js.
 */
export function HuongDanBac({
  t,
  lang,
  onThuTin,
  onDienTap,
  onDong,
}: {
  t: (k: string) => string;
  lang: Lang;
  onThuTin: (vanBan: string) => void;
  onDienTap: () => void;
  onDong: () => void;
}) {
  const [so, setSo] = useState(0);
  const hop = useRef<HTMLDivElement>(null);
  const tieuDe = useRef<HTMLHeadingElement>(null);
  const buoc = BUOC_HD[so]!;
  const cuoi = so === BUOC_HD.length - 1;
  const xong = () => ghiHuongDan(KHOA_HD_BAC, false);
  const dong = () => { xong(); onDong(); };

  // Tiêu đề nhận focus ở mỗi bước: trình đọc màn hình đọc đúng bước, và ô dán phía sau không giữ con trỏ.
  useEffect(() => { tieuDe.current?.focus(); }, [so]);

  const khiBam = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.stopPropagation(); dong(); return; }
    if (e.key !== 'Tab') return;
    const nut = [...(hop.current?.querySelectorAll<HTMLElement>('button') ?? [])].filter((x) => x.offsetParent);
    const dau = nut[0];
    const duoi = nut[nut.length - 1];
    if (e.shiftKey && (document.activeElement === dau || document.activeElement === tieuDe.current)) { e.preventDefault(); duoi?.focus(); }
    else if (!e.shiftKey && document.activeElement === duoi) { e.preventDefault(); dau?.focus(); }
  };

  const thu = [
    { Icon: ScanSearch, ten: t('Kiểm thử một tin lừa đảo mẫu'), mo: t(TIN_LUA.ten), lam: () => onThuTin(TIN_LUA.noiDung) },
    { Icon: MessageSquareText, ten: t('Kiểm thử một tin bình thường'), mo: t(TIN_LANH.ten), lam: () => onThuTin(TIN_LANH.noiDung) },
    { Icon: Timer, ten: t('Diễn tập màn dừng 60 giây'), mo: t('Chỉ là diễn tập, không báo cho ai'), lam: onDienTap },
  ];

  return (
    <div role="dialog" aria-modal="true" aria-label={t('Hướng dẫn nhanh')} className="hop-phu" onKeyDown={khiBam}>
      <div ref={hop} className="hd-hop">
        <aside className="hd-muc">
          <p>{doc(HD.TIEU_DE, lang)}</p>
          <nav aria-label={doc(HD.MUC_LUC, lang)}>
            {BUOC_HD.map((b, i) => {
              const { Icon } = HINH_BUOC[b.ma];
              return (
                <button key={b.ma} type="button" onClick={() => setSo(i)} aria-current={i === so ? 'step' : undefined}>
                  <Icon size={21} aria-hidden="true" /><span>{doc(b.ngan, lang)}</span>
                </button>
              );
            })}
          </nav>
          <small>{t('Mở lại hướng dẫn trong Cài đặt.')}</small>
        </aside>

        <div className="hd-trang">
          <header className="hd-dau">
            <p>{doc(HD.BUOC, lang).replace('{so}', String(so + 1)).replace('{tong}', String(BUOC_HD.length))}</p>
            <button type="button" onClick={dong} aria-label={t('Bỏ qua')} title={t('Bỏ qua')} className="nut-trang rounded-full"><X size={21} aria-hidden="true" /></button>
          </header>

          <div className="hd-than" key={buoc.ma}>
            <div className="hd-ten">
              <img src={HINH_BUOC[buoc.ma].anh} alt="" draggable={false} />
              <div>
                <h2 ref={tieuDe} tabIndex={-1}>{doc(buoc.ten, lang)}</h2>
                <p>{doc(buoc.mo, lang)}</p>
              </div>
            </div>

            {buoc.ma === 'DUA' && (
              <div className="tin-mau hd-dau-hieu">
                <p>{doc(HD.DAU_HIEU, lang)}</p>
                <ul>{DAU_HIEU_LA.map((x) => <li key={x.vi}>{doc(x, lang)}</li>)}</ul>
              </div>
            )}
            {buoc.ma === 'DOC' && <TinLuaMau t={t} lang={lang} />}
            {buoc.ma === 'DUNG' && (
              <div className="hd-60">
                <span aria-hidden="true">60</span>
                <p><b>{doc(HD.CAU_CUP_MAY, lang)}</b>{doc(HD.CAU_CUP_MAY_Y, lang)}</p>
              </div>
            )}

            {buoc.ma === 'NHA' && (
              <div className="hd-thay">
                {([[Eye, HD.CON_THAY, CON_THAY], [EyeOff, HD.CON_KHONG_THAY, CON_KHONG_THAY]] as const).map(([Icon, ten, ds]) => (
                  <div key={ten.vi}>
                    <b><Icon size={21} aria-hidden="true" />{doc(ten, lang)}</b>
                    <ul>{ds.map((x) => <li key={x.vi}>{doc(x, lang)}</li>)}</ul>
                  </div>
                ))}
              </div>
            )}

            {cuoi ? (
              <div className="hd-diem">
                {thu.map(({ Icon, ten, mo, lam }) => (
                  <button key={ten} type="button" onClick={() => { xong(); lam(); }} className="nut-trang hd-thu">
                    <span className="giot" aria-hidden="true"><Icon size={22} /></span>
                    <span><b>{ten}</b><span>{mo}</span></span>
                  </button>
                ))}
              </div>
            ) : (
              <ul className="hd-diem">
                {buoc.diem.map((d) => {
                  const Icon = ICON_DIEM[d.ma];
                  return Icon ? (
                    <li key={d.ma}>
                      <span className="giot" aria-hidden="true"><Icon size={22} /></span>
                      <span><b>{doc(d.ten, lang)}</b><span>{doc(d.mo, lang)}</span></span>
                    </li>
                  ) : <OMuc key={d.ma} ma={d.ma} mo={doc(d.mo, lang)} lang={lang} />;
                })}
              </ul>
            )}

            <p className="hd-nhac">{doc(buoc.nhac ?? HD.RIENG_TU, lang)}</p>
            {cuoi && <p className="hd-nhac">{doc(HD.DU_MUC, lang)}</p>}
          </div>

          <footer className="hd-chan">
            <button type="button" onClick={() => (so > 0 ? setSo(so - 1) : dong())} className="nut-trang rounded-full">
              {so > 0 ? t('Quay lại') : t('Để sau')}
            </button>
            <button type="button" onClick={() => (cuoi ? dong() : setSo(so + 1))} data-vai-tro="nut-chinh" className="nut-tim rounded-full">
              {cuoi ? t('Xong') : t('Tiếp tục')}
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
}

/** Một mức trong ba mức (§4.1): tên và màu lấy từ catalog, không viết tay. */
export function OMuc({ ma, mo, lang }: { ma: string; mo: string; lang: Lang }) {
  const mau = MAU_NHAN[ma]!;
  const { Icon } = { CAO: { Icon: OctagonAlert }, NGHI_NGO: { Icon: TriangleAlert } }[ma] ?? { Icon: SearchCheck };
  return (
    <li className="o-muc" style={{ background: mau.nen, color: mau.chu, boxShadow: `inset 0 0 0 2px ${mau.vien}` }}>
      <Icon size={26} aria-hidden="true" />
      <span><b>{tra(NHAN, ma, lang)}</b><span>{mo}</span></span>
    </li>
  );
}

/** Một tin lừa mẫu có tô đúng chỗ đáng ngờ. Dùng ở hộp hướng dẫn và trang giới thiệu. */
export function TinLuaMau({ t, lang }: { t: (k: string) => string; lang: Lang }) {
  return (
    <figure className="tin-mau">
      <figcaption>{doc(HD.TIN_MAU, lang)}</figcaption>
      <p>
        {t('Bác ơi con đây, điện thoại con hỏng.')}{' '}
        <mark>{t('Bác chuyển gấp 20 triệu')}</mark>{' '}
        {t('vào số này giúp con nhé!')}
      </p>
      <div>
        <span>{doc(HD.THAY, lang)}</span>
        <b>{t('Giả danh người thân')}</b>
        <b>{t('Giục chuyển tiền gấp')}</b>
      </div>
    </figure>
  );
}

const BUOC_CON = [
  { Icon: Link2, tieuDe: 'Nối với máy bố mẹ', moTa: 'Trên máy bố mẹ: Cài đặt → Nối với con cháu → Lấy mã. Nhập 6 số đó ở đây.', toi: 'kd-noi-may', nut: 'Đến chỗ nối máy' },
  { Icon: PlayCircle, tieuDe: 'Thử với máy mẫu', moTa: 'Chưa nối máy? Nạp máy mẫu để xem bảng hoạt động thế nào. Dữ liệu mẫu luôn có nhãn.', hanhDong: 'mau', nut: 'Nạp máy mẫu' },
  { Icon: Search, tieuDe: 'Kiểm hộ một tin nhắn', moTa: 'Bố mẹ chuyển tiếp tin lạ cho con? Dán vào đây, kết quả dùng đúng bộ luật như máy bố mẹ.', toi: 'kd-kiem-ho', nut: 'Đến ô kiểm tin' },
  { Icon: BookOpen, tieuDe: 'Tự kiểm chứng 10 tình huống', moTa: '5 tin lừa và 5 tin bình thường. Xem app bắt đúng và báo oan bao nhiêu.', toi: 'kd-thu-tinh-huong', nut: 'Chạy thử' },
  { Icon: ShieldAlert, tieuDe: 'Khi bố mẹ đang bị ép chuyển tiền', moTa: 'Bấm "Báo động SOS": gọi bố mẹ, gọi 113, báo 156.', toi: 'kd-may-bo-me', nut: 'Xem nút SOS' },
] as const;

/**
 * Hướng dẫn của vai CON CHÁU: một thẻ đầu bảng, các bước kèm nút đưa thẳng tới chỗ làm.
 * Đã ẩn ⇒ còn một nút nhỏ "Hướng dẫn & thử nghiệm" để mở lại.
 */
export function HuongDanConChau({
  tr,
  onNapMau,
}: {
  tr: (k: string) => string;
  onNapMau: () => void;
}) {
  const [mo, setMo] = useState(() => docHuongDan(KHOA_HD_CON));
  const dat = (v: boolean) => { ghiHuongDan(KHOA_HD_CON, v); setMo(v); };
  const toi = (id: string) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    el?.focus({ preventScroll: true });
  };

  if (!mo) {
    return (
      <button type="button" onClick={() => dat(true)}
        className="nut-trang rounded-[28px] self-start min-h-[44px] px-4 font-bold text-[14px] inline-flex items-center gap-2">
        <BookOpen className="w-4 h-4 text-[#5b21b6]" aria-hidden="true" /> {tr('Hướng dẫn & thử nghiệm')}
      </button>
    );
  }

  return (
    <section aria-label={tr('Hướng dẫn & thử nghiệm')} className="kinh rounded-[28px] p-5 sm:p-6 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-black text-slate-900">{tr('Bắt đầu trong 5 bước')}</h2>
          <p className="text-[14px] text-slate-600 mt-0.5">{tr('Không cần dữ liệu thật: mọi bước đều thử được với máy mẫu và tin mẫu.')}</p>
        </div>
        <button type="button" onClick={() => dat(false)} aria-label={tr('Ẩn hướng dẫn')} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 shrink-0">
          <X className="w-5 h-5" />
        </button>
      </div>
      <ol className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {BUOC_CON.map((b, i) => (
          <li key={b.tieuDe} className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2.5">
              <span className="nut-tim w-8 h-8 rounded-lg font-black text-[14px] flex items-center justify-center shrink-0">{i + 1}</span>
              <h3 className="text-[15px] font-black text-slate-900 leading-snug">{tr(b.tieuDe)}</h3>
            </div>
            <p className="text-[14px] text-slate-600 leading-snug flex-1">{tr(b.moTa)}</p>
            <button type="button"
              onClick={() => ('hanhDong' in b ? onNapMau() : toi(b.toi))}
              className="nut-trang rounded-[28px] self-start min-h-[44px] px-3 font-bold text-[14px]">
              {tr(b.nut)} →
            </button>
          </li>
        ))}
      </ol>
      <div className="flex justify-end">
        <button type="button" onClick={() => dat(false)} className="nut-tim min-h-[44px] px-4 rounded-[28px] font-bold text-[14px]">
          {tr('Đã hiểu, ẩn đi')}
        </button>
      </div>
    </section>
  );
}
