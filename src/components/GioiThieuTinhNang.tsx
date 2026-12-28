import { useEffect, useState } from 'react';
import { t as dich, type Lang } from '../i18n';
import { KHOA_HD_BAC, KHOA_HD_CON, OMuc, TinLuaMau } from './HuongDan';
import { BUOC_HD, GT, GT_HOI_DAP, GT_KHONG_LAM, GT_NHOM, doc } from '../catalog-huong-dan';
import {
  Timer, ShieldCheck, PhoneCall, BellRing, KeyRound, Monitor, ScanText, WifiOff, ArrowRight, HelpCircle,
  MessageSquareWarning, Languages, HeartHandshake, ScrollText, ClipboardCheck, BookOpen, PhoneIncoming, QrCode, LifeBuoy,
  Landmark, Printer, Megaphone, EyeOff, HandHeart, User } from 'lucide-react';

/**
 * ══════ TRANG GIỚI THIỆU LẦN ĐẦU VÀO LINK — 29/11/2026 ══════
 *
 * Hiện khi máy CHƯA từng chọn vai (`daXemIntro`) và chưa đăng nhập. Chạy TRƯỚC
 * khung điện thoại (main.tsx), nên trên máy tính là một trang rộng thật, trên
 * điện thoại là một cột.
 *
 * ⚠️ §11 — CHỈ NÓI ĐIỀU APP LÀM ĐƯỢC. Không "chặn", không "an toàn", không con số
 * chính xác trần trụi. Tính năng chỉ có trên bản Android ghi rõ "Android".
 *
 * Chọn vai ⇒ ghi vai + bật hướng dẫn cho vai đó (`khoan_da_hd_bac` / `_con` = 'mo')
 * rồi nạp lại "/": main.tsx tự quyết khung theo vai như mọi lần mở app.
 *
 * ══════ DỰNG LẠI GIAO DIỆN — 29/11/2026 (chiều) ══════
 * Người dùng: "phần intro bị xấu quá". Bản đầu là khuôn landing đại trà: hai nút vai bị
 * bóp chữ cạnh nhau, chín thẻ chữ dài na ná nhau, không cho thấy app làm gì. Nay: hero có
 * một tin nhắn lừa mẫu được tô dấu hiệu + màn dừng 60 giây, ba bước ngắn, ba nguyên tắc
 * trên dải tối, phần con cháu dạng danh sách. Ít chữ, chữ to, nút vai xếp dọc.
 */

import { ChonGiongDoc } from './ChonGiongDoc';
import { doiSangBan, luuXungHo, type KieuXungHo } from '../lib/xung-ho';

/** Lần đầu vào link: chưa chọn vai, chưa đăng nhập, không mở bằng lối tắt nào. */
export function laLanDauVao(): boolean {
  try {
    if (window.self !== window.top) return false;
  } catch { return false; }
  try {
    const q = new URLSearchParams(window.location.search);
    if (q.get('gioiThieu') === '1') return true;
    if ([...q.keys()].length > 0) return false;
    if (localStorage.getItem('daXemIntro') === '1') return false;
    if (localStorage.getItem('khoan_da_user_role')) return false;
    const phien = JSON.parse(localStorage.getItem('khoan_da_phien') || 'null');
    if (phien?.token) return false;
    return true;
  } catch {
    return false;
  }
}

function chonVai(vai: 'elder' | 'guardian', kieu: KieuXungHo = 'bac') {
  luuXungHo(kieu);
  try {
    localStorage.setItem('khoan_da_user_role', vai);
    localStorage.setItem('daXemIntro', '1');
    localStorage.setItem(vai === 'elder' ? KHOA_HD_BAC : KHOA_HD_CON, 'mo');
  } catch { /* bị chặn thì vẫn vào app, chỉ không nhớ */ }
  window.location.replace('/');
}

const BUOC = [
  { Icon: MessageSquareWarning, tieuDe: 'Nhận tin hay cuộc gọi lạ?', moTa: 'Dán tin, gửi ảnh, hoặc kể bằng giọng nói.' },
  { Icon: ScanText, tieuDe: 'Khoan Đã đọc dấu hiệu', moTa: 'Chỉ ra dấu hiệu lừa, nói rõ điều chưa kiểm được.' },
  { Icon: Timer, tieuDe: 'Dừng 60 giây, gọi con cháu', moTa: 'Màn đỏ đếm ngược, kèm nút gọi người thân một chạm.' },
] as const;

const NGUYEN_TAC = [
  { Icon: ShieldCheck, tieuDe: 'AI không được nói "an toàn"', moTa: 'Bộ luật cố định quyết mức rủi ro, không phải AI.' },
  { Icon: Languages, tieuDe: 'Đọc dấu hiệu lừa, cả tin viết không dấu', moTa: 'Hiểu cả tin nhắn gõ không dấu.' },
  { Icon: WifiOff, tieuDe: 'Mất mạng vẫn kiểm được', moTa: 'Bộ luật chạy ngay trên máy.' },
] as const;

const ICON_GT: Record<string, typeof Timer> = {
  'quy-tac': ScrollText, 'mat-khau': KeyRound, di: ClipboardCheck, bai: BookOpen,
  tin: ScanText, goi: PhoneIncoming, qr: QrCode, dung: Timer,
  cuu: LifeBuoy, nh: Landmark, nhac: BellRing, 'ho-so': Printer,
  'quang-cao': Megaphone, 'doc-len': EyeOff, hua: HandHeart,
};

const H2 = 'text-[1.6rem] sm:text-[2.05rem] font-bold text-[#2e1065] leading-tight text-balance';

const CON_CHAU = [
  { Icon: PhoneCall, tieuDe: 'Gọi con cháu một chạm', moTa: 'Nút gọi người thân luôn ở màn chính và màn dừng 60 giây.', moi: false },
  { Icon: BellRing, tieuDe: 'Con cháu nhận báo', moTa: 'Bác bấm Khẩn cấp, máy con cháu đã nối nhận thông báo kèm nút gọi lại.', moi: false },
  { Icon: HelpCircle, tieuDe: 'Hỏi "có phải con đang gọi không?"', moTa: 'Bị gọi xưng là con cháu? Bác hỏi thẳng máy của con, con trả lời trên máy mình.', moi: false },
  { Icon: KeyRound, tieuDe: 'Chìa khoá thứ hai', moTa: 'Bác tự bật: chuyển khoản lớn thì nhờ con xác nhận trước.', moi: false },
  { Icon: Monitor, tieuDe: 'Bảng con cháu trên máy tính', moTa: 'Con cháu theo dõi, kiểm hộ tin nhắn và tự thử 10 tình huống ngay trên máy tính.', moi: true },
] as const;

/** Hai nút chọn vai, xếp DỌC (người lớn tuổi đọc từ trên xuống, không phải dò ngang). */
function NutVai({ t }: { t: (k: string) => string }) {
  return (
    <div className="flex flex-col gap-3 w-full max-w-[460px]">
      <button
        type="button"
        onClick={() => chonVai('elder', 'ban')}
        className="nut-tim group w-full px-4 py-3.5 rounded-[30px] text-left flex items-center gap-4"
      >
        <span className="giot h-14 w-14">
          <User className="w-6 h-6" aria-hidden="true" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[1.1875rem] font-bold">{t('Tôi dùng cho mình')}</span>
          <span className="block text-[15px] font-semibold">{t('Kiểm tin nhắn, cuộc gọi, đường link lạ')}</span>
        </span>
        <ArrowRight className="w-6 h-6 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => chonVai('elder')}
        className="nut-trang group w-full px-4 py-3.5 rounded-[30px] text-left flex items-center gap-4"
      >
        <span className="giot h-14 w-14">
          <HeartHandshake className="w-6 h-6" aria-hidden="true" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[1.1875rem] font-bold">{t('Ông bà, bố mẹ')}</span>
          <span className="block text-[15px] font-semibold">{t('Chữ to, xưng bác cháu')}</span>
        </span>
        <ArrowRight className="w-6 h-6 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => chonVai('guardian')}
        className="nut-trang group w-full px-4 py-3.5 rounded-[30px] text-left flex items-center gap-4"
      >
        <span className="giot h-14 w-14">
          <Monitor className="w-6 h-6" aria-hidden="true" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[1.1875rem] font-bold">{t('Tôi lo cho bố mẹ')}</span>
          <span className="block text-[15px] font-semibold">{t('Trông chừng giúp bố mẹ')}</span>
        </span>
        <ArrowRight className="w-6 h-6 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
      </button>
    </div>
  );
}

/** Minh hoạ: một tin nhắn lừa mẫu, dấu hiệu được tô, rồi màn dừng 60 giây. Vẽ bằng CSS. */
function MinhHoa({ t }: { t: (k: string) => string }) {
  return (
    <div aria-hidden="true" className="relative w-full max-w-[400px] mx-auto pt-2 pb-4">
      <div className="relative z-10 w-[90%] -rotate-2 rounded-[22px] rounded-bl-md kinh p-4">
        <p className="text-[14px] font-bold text-[color:var(--color-ink-2)] mb-1.5">{t('Tin nhắn bác vừa nhận')}</p>
        <p className="text-[16px] leading-relaxed text-[#1e1b4b]">
          {t('Bác ơi con đây, điện thoại con hỏng.')}{' '}
          <mark className="bg-[#fde68a] text-[#1e1b4b] rounded px-1">{t('Bác chuyển gấp 20 triệu')}</mark>{' '}
          {t('vào số này giúp con nhé!')}
        </p>
        <div className="flex flex-wrap gap-2 mt-3">
          <span className="text-[14px] font-bold text-[#991b1b] bg-red-50 border border-red-200 rounded-full px-2.5 py-0.5">{t('Giả danh người thân')}</span>
          <span className="text-[14px] font-bold text-[#991b1b] bg-red-50 border border-red-200 rounded-full px-2.5 py-0.5">{t('Giục chuyển tiền gấp')}</span>
        </div>
      </div>
      <div className="relative -mt-6 ml-auto w-[78%] rotate-[3deg] rounded-[30px] bg-[#14122b] p-2 shadow-[0_30px_60px_-20px_rgba(46,16,101,0.55)]">
        <div className="rounded-[24px] bg-[#b91c1c] text-white px-5 pt-10 pb-5 flex flex-col items-center text-center gap-3">
          <p className="text-[14px] font-bold text-red-100">{t('Khoan đã, bác ơi')}</p>
          <div className="w-28 h-28 rounded-full border-[5px] border-white/30 flex items-center justify-center kd-gt-dem">
            <span className="text-[44px] font-bold tabular-nums">60</span>
          </div>
          <p className="text-[16px] font-bold leading-snug">{t('Đừng chuyển tiền, đừng đọc mã cho ai')}</p>
          <div className="w-full rounded-2xl bg-white text-[#b91c1c] font-bold text-[15px] py-2.5 flex items-center justify-center gap-2">
            <PhoneCall className="w-4 h-4" /> {t('Gọi con cháu')}
          </div>
        </div>
      </div>
    </div>
  );
}

export function GioiThieuTinhNang() {
  const [lang, setLang] = useState<Lang>(() => {
    try { return (localStorage.getItem('lang') as Lang) || 'vi'; } catch { return 'vi'; }
  });
  useEffect(() => {
    try { localStorage.setItem('lang', lang); } catch { /* không sao */ }
    document.documentElement.lang = lang;
  }, [lang]);
  // Lúc này app chưa biết ai đang đọc, nên nói với "bạn"; chọn xong ở dưới mới xưng theo người dùng.
  const t = (k: string) => (lang === 'vi' ? doiSangBan(dich(k, lang)) : dich(k, lang));

  return (
    <div className="h-[100dvh] overflow-y-auto nen-kinh text-[#1e1b4b]">
      <header className="sticky top-0 z-30 bg-[#fbf9ff] border-b border-[#7c3aed]/15">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/logo.webp" alt="" className="w-9 h-9 object-contain" />
            <span className="text-[20px] font-bold text-[#2e1065]">Khoan Đã</span>
          </div>
          <button
            type="button"
            onClick={() => setLang(lang === 'vi' ? 'en' : 'vi')}
            aria-label={t('Ngôn ngữ')}
            className="nut-trang min-w-[56px] px-3 rounded-full font-bold"
          >
            {lang === 'vi' ? 'EN' : 'VI'}
          </button>
        </div>
      </header>

      <main>
        {/* HERO */}
        <section className="relative isolate overflow-hidden">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 pt-8 pb-12 sm:pt-14 sm:pb-16 grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] gap-10 lg:gap-14 items-center">
            <div className="flex flex-col gap-5">
              <p className="self-start text-[14px] font-bold text-[#6d28d9] bg-white border-2 border-[#e9d5ff] rounded-full px-3.5 py-1">
                {t('Pause. Verify. Protect.')}
              </p>
              <h1 className="text-[36px] sm:text-[48px] lg:text-[56px] leading-[1.08] font-bold tracking-tight text-[#2e1065]">
                {t('Khoảng dừng 60 giây giữa bác và kẻ lừa đảo')}
              </h1>
              <p className="text-[18px] sm:text-[20px] leading-relaxed text-[color:var(--color-ink-2)] max-w-[34rem]">
                {t('Đọc dấu hiệu lừa trong tin nhắn, cho bác một chạm để dừng lại, và gọi con cháu vào cuộc.')}
              </p>
              <p className="text-[16px] font-bold text-[#2e1065] mt-1">{t('Ai đang dùng máy này?')}</p>
              <NutVai t={t} />
              <p className="text-[15px] font-medium text-[color:var(--color-ink-2)]">{t('Đổi lại lúc nào cũng được')}</p>
            </div>
            <MinhHoa t={t} />
          </div>
        </section>

        {/* BA BƯỚC */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 py-12 sm:py-16">
          <h2 className="text-[26px] sm:text-[34px] font-bold text-[#2e1065] mb-8">{t('Cách Khoan Đã giúp bác')}</h2>
          <ol className="grid md:grid-cols-3 gap-5 md:gap-6">
            {BUOC.map(({ Icon, tieuDe, moTa }, i) => (
              <li key={tieuDe} className="kinh rounded-[28px] p-6 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="giot h-14 w-14" style={i === 2 ? { color: '#b91c1c' } : undefined}>
                    <Icon className="w-7 h-7" aria-hidden="true" />
                  </span>
                  <span className="text-[44px] font-bold leading-none text-[#ddd6fe] tabular-nums" aria-hidden="true">{i + 1}</span>
                </div>
                <h3 className="text-[20px] font-bold leading-snug text-[#1e1b4b]">{t(tieuDe)}</h3>
                <p className="text-[16px] leading-relaxed text-[color:var(--color-ink-2)]">{t(moTa)}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* BA MỨC — nhãn và màu lấy từ catalog (§4.1). */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 pb-12 sm:pb-16 grid lg:grid-cols-2 gap-x-14 gap-y-6 items-center">
          <div className="flex flex-col gap-4">
            <h2 className={H2}>{doc(GT.BA_MUC, lang)}</h2>
            <p className="text-[1.0625rem] leading-relaxed text-[color:var(--color-ink-2)]">{doc(GT.BA_MUC_Y, lang)}</p>
          </div>
          <TinLuaMau t={t} lang={lang} />
          <ul className="lg:col-span-2 grid sm:grid-cols-3 gap-4 [&>.o-muc]:flex-col">
            {BUOC_HD.find((b) => b.ma === 'DOC')!.diem.map((d) => <OMuc key={d.ma} ma={d.ma} mo={doc(d.mo, lang)} lang={lang} />)}
            <li className="sm:col-span-3 font-bold text-[#3b1a78]">{doc(BUOC_HD.find((b) => b.ma === 'DOC')!.nhac!, lang)}</li>
          </ul>
        </section>

        {/* CÓ SẴN NHỮNG GÌ — ba cột theo lúc cần dùng. */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 pb-12 sm:pb-16">
          <h2 className={`${H2} mb-8`}>{doc(GT.CO_GI, lang)}</h2>
          <div className="grid lg:grid-cols-3 gap-5 lg:gap-6">
            {GT_NHOM.map((n) => (
              <div key={n.ma} className="kinh rounded-[30px] p-6">
                <h3 className="text-[1.25rem] font-bold text-[#2e1065] mb-4">{doc(n.ten, lang)}</h3>
                <ul className="flex flex-col gap-4">
                  {n.muc.map((x) => {
                    const Icon = ICON_GT[x.ma]!;
                    return (
                      <li key={x.ma} className="flex gap-3.5">
                        <span className="giot"><Icon className="w-5 h-5" aria-hidden="true" /></span>
                        <div className="min-w-0">
                          <h4 className="text-[1.0625rem] font-bold leading-snug">{doc(x.ten, lang)}</h4>
                          <p className="text-[1rem] leading-normal text-[color:var(--color-ink-2)]">{doc(x.mo, lang)}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* CON CHÁU — lưới ô, ô đầu là lời dẫn. Không kẻ ngang giữa các mục. */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 pb-12 sm:pb-16 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="self-center sm:pr-4">
            <h2 className={H2}>{t('Bác và con cháu cùng dùng')}</h2>
            <p className="text-[1.0625rem] leading-relaxed text-[color:var(--color-ink-2)] mt-3">{t('Con cháu ở xa vẫn kịp vào cuộc khi bác bị giục chuyển tiền.')}</p>
          </div>
          {CON_CHAU.map(({ Icon, tieuDe, moTa, moi }) => (
            <div key={tieuDe} className="kinh rounded-[28px] p-5 flex flex-col gap-3">
              <span className="giot"><Icon className="w-5 h-5" aria-hidden="true" /></span>
              <h3 className="text-[1.0625rem] font-bold leading-snug flex flex-wrap items-center gap-2">
                {t(tieuDe)}
                {moi && <span className="text-[0.875rem] font-bold text-[#4c1d95] bg-[#e9dcff] rounded-full px-2.5 py-0.5">{t('Mới')}</span>}
              </h3>
              <p className="text-[1rem] leading-normal text-[color:var(--color-ink-2)]">{t(moTa)}</p>
            </div>
          ))}
        </section>

        {/* NGUYÊN TẮC và những điều không làm */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 pb-12 sm:pb-16">
          <h2 className={`${H2} mb-8`}>{doc(GT.CACH_LAM, lang)}</h2>
          <div className="kinh rounded-[30px] p-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-7">
            {[
              ...GT_KHONG_LAM.map((x) => ({ Icon: ICON_GT[x.ma]!, ten: doc(x.ten, lang), mo: doc(x.mo, lang) })),
              ...NGUYEN_TAC.map((x) => ({ Icon: x.Icon, ten: t(x.tieuDe), mo: t(x.moTa) })),
            ].map(({ Icon, ten, mo }) => (
              <div key={ten} className="flex gap-4">
                <span className="giot"><Icon className="w-5 h-5" aria-hidden="true" /></span>
                <div className="min-w-0">
                  <h3 className="text-[1.0625rem] font-bold leading-snug">{ten}</h3>
                  <p className="text-[1rem] leading-normal text-[color:var(--color-ink-2)] mt-0.5">{mo}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* HỎI ĐÁP + GIỌNG ĐỌC (chọn được ngay từ lần đầu, trước khi vào app) */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 pb-12 sm:pb-16 grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] gap-8 items-start">
          <div>
            <h2 className={`${H2} mb-6`}>{doc(GT.HOI_DAP, lang)}</h2>
            <dl className="grid sm:grid-cols-2 gap-4">
              {GT_HOI_DAP.map((x) => (
                <div key={x.hoi.vi} className="the-con">
                  <dt className="text-[1.0625rem] font-bold leading-snug">{doc(x.hoi, lang)}</dt>
                  <dd className="text-[1rem] leading-relaxed text-[color:var(--color-ink-2)] mt-1.5">{doc(x.dap, lang)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <ChonGiongDoc lang={lang} />
        </section>

        {/* CHÂN TRANG */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 pb-12 sm:pb-16">
          <div className="kinh rounded-[32px] p-5 sm:p-10 grid lg:grid-cols-2 gap-6 items-center">
            <div>
              <h2 className="text-[26px] sm:text-[34px] font-bold leading-tight">{t('Bắt đầu: ai đang dùng máy này?')}</h2>
              <a href="/?trinhDien=1" className="mt-3 underline underline-offset-4 text-[15px] font-bold text-[#4c1d95] min-h-[44px] inline-flex items-center">
                {t('Xem thử màn Trình diễn 2 máy (Dành cho BGK)')}
              </a>
            </div>
            <div className="w-full flex lg:justify-end">
              <NutVai t={t} />
            </div>
          </div>
        </section>
      </main>
      <style>{`
        @keyframes kdGtDem { from { box-shadow: 0 0 0 0 rgba(255,255,255,.35); } to { box-shadow: 0 0 0 16px rgba(255,255,255,0); } }
        .kd-gt-dem { animation: kdGtDem 1.4s ease-out infinite; }
        @media (prefers-reduced-motion: reduce) { .kd-gt-dem { animation: none; } }
      `}</style>
    </div>
  );
}
