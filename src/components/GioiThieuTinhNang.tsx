import { useEffect, useState } from 'react';
import { t as dich, type Lang } from '../i18n';
import { KHOA_HD_BAC, KHOA_HD_CON } from './HuongDan';
import {
  Timer, ShieldCheck, PhoneCall, BellRing, KeyRound, Monitor, ScanText, WifiOff, ArrowRight, HelpCircle,
  MessageSquareWarning, Languages, HeartHandshake,
} from 'lucide-react';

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

function chonVai(vai: 'elder' | 'guardian') {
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

const CON_CHAU = [
  { Icon: PhoneCall, tieuDe: 'Gọi con cháu một chạm', moTa: 'Nút gọi người thân luôn ở màn chính và màn dừng 60 giây.', moi: false },
  { Icon: BellRing, tieuDe: 'Con cháu nhận báo', moTa: 'Bác bấm Khẩn cấp, máy con cháu đã nối nhận thông báo kèm nút gọi lại.', moi: false },
  { Icon: HelpCircle, tieuDe: 'Hỏi "có phải con đang gọi không?"', moTa: 'Bị gọi xưng là con cháu? Bác hỏi thẳng máy của con, con trả lời trên máy mình.', moi: false },
  { Icon: KeyRound, tieuDe: 'Chìa khoá thứ hai', moTa: 'Bác tự bật: chuyển khoản lớn thì nhờ con xác nhận trước.', moi: false },
  { Icon: Monitor, tieuDe: 'Bảng con cháu trên máy tính', moTa: 'Con cháu theo dõi, kiểm hộ tin nhắn và tự thử 10 tình huống ngay trên máy tính.', moi: true },
] as const;

/** Hai nút chọn vai, xếp DỌC (người lớn tuổi đọc từ trên xuống, không phải dò ngang). */
function NutVai({ t, toi }: { t: (k: string) => string; toi?: boolean }) {
  return (
    <div className="flex flex-col gap-3 w-full max-w-[460px]">
      <button
        type="button"
        onClick={() => chonVai('elder')}
        className={`group w-full min-h-[76px] px-4 sm:px-5 py-3 rounded-[22px] text-left flex items-center gap-3 sm:gap-4 border-2 transition-transform active:translate-y-[2px] ${
          toi
            ? 'bg-white text-[#2e1065] border-white shadow-[0_4px_0_#c4b5fd]'
            : 'bg-[#6d28d9] hover:bg-[#5b21b6] text-white border-[#2e1065] shadow-[0_4px_0_#2e1065]'
        }`}
      >
        <span className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center shrink-0 ${toi ? 'bg-[#6d28d9] text-white' : 'bg-white/15'}`}>
          <HeartHandshake className="w-6 h-6" aria-hidden="true" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[19px] font-bold leading-snug">{t('Tôi là bác / bố mẹ')}</span>
          <span className={`block text-[15px] font-medium ${toi ? 'text-[#6d28d9]' : 'text-purple-100'}`}>{t('Chữ to, dễ bấm')}</span>
        </span>
        <ArrowRight className="w-6 h-6 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => chonVai('guardian')}
        className={`group w-full min-h-[76px] px-4 sm:px-5 py-3 rounded-[22px] text-left flex items-center gap-3 sm:gap-4 border-2 transition-transform active:translate-y-[2px] ${
          toi
            ? 'bg-transparent text-white border-white/60 hover:bg-white/10'
            : 'bg-white hover:bg-[#faf5ff] text-[#2e1065] border-[#2e1065] shadow-[0_4px_0_#2e1065]'
        }`}
      >
        <span className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center shrink-0 ${toi ? 'bg-white/15' : 'bg-[#f3e8ff] text-[#6d28d9]'}`}>
          <Monitor className="w-6 h-6" aria-hidden="true" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[19px] font-bold leading-snug">{t('Tôi là con cháu')}</span>
          <span className={`block text-[15px] font-medium ${toi ? 'text-purple-100' : 'text-[#6b6790]'}`}>{t('Trông chừng giúp bố mẹ')}</span>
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
      <div className="relative z-10 w-[90%] -rotate-2 rounded-[22px] rounded-bl-md bg-white border-2 border-[#2e1065] shadow-[4px_4px_0_#2e1065] p-4">
        <p className="text-[14px] font-bold text-[#6b6790] mb-1.5">{t('Tin nhắn bác vừa nhận')}</p>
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
  const t = (k: string) => dich(k, lang);

  return (
    <div className="h-[100dvh] overflow-y-auto bg-[#f8f4ff] text-[#1e1b4b]">
      <header className="sticky top-0 z-30 bg-[#f8f4ff]/90 backdrop-blur border-b border-[#e9d5ff]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/logo.webp" alt="" className="w-9 h-9 object-contain" />
            <span className="text-[20px] font-bold text-[#2e1065]">Khoan Đã</span>
          </div>
          <button
            type="button"
            onClick={() => setLang(lang === 'vi' ? 'en' : 'vi')}
            aria-label={t('Ngôn ngữ')}
            className="min-h-[44px] min-w-[52px] px-3 rounded-xl border-2 border-[#2e1065] bg-white font-bold text-[14px] text-[#2e1065]"
          >
            {lang === 'vi' ? 'EN' : 'VI'}
          </button>
        </div>
      </header>

      <main>
        {/* HERO */}
        <section className="relative isolate overflow-hidden">
          <div className="absolute inset-0 -z-10 nen-caro" aria-hidden="true" />
          <div className="absolute -z-10 -top-24 -right-24 w-[420px] h-[420px] rounded-full bg-[#d8b4fe] opacity-40 blur-[90px]" aria-hidden="true" />
          <div className="max-w-6xl mx-auto px-4 sm:px-8 pt-8 pb-12 sm:pt-14 sm:pb-16 grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] gap-10 lg:gap-14 items-center">
            <div className="flex flex-col gap-5">
              <p className="self-start text-[14px] font-bold text-[#6d28d9] bg-white border-2 border-[#e9d5ff] rounded-full px-3.5 py-1">
                {t('Pause. Verify. Protect.')}
              </p>
              <h1 className="text-[36px] sm:text-[48px] lg:text-[56px] leading-[1.08] font-bold tracking-tight text-[#2e1065]">
                {t('Khoảng dừng 60 giây giữa bác và kẻ lừa đảo')}
              </h1>
              <p className="text-[18px] sm:text-[20px] leading-relaxed text-[#4c4673] max-w-[34rem]">
                {t('Đọc dấu hiệu lừa trong tin nhắn, cho bác một chạm để dừng lại, và gọi con cháu vào cuộc.')}
              </p>
              <p className="text-[16px] font-bold text-[#2e1065] mt-1">{t('Ai đang dùng máy này?')}</p>
              <NutVai t={t} />
              <p className="text-[14px] text-[#6b6790]">{t('Đổi vai lúc nào cũng được. Vào trong có hướng dẫn và chế độ thử với tin nhắn mẫu.')}</p>
            </div>
            <MinhHoa t={t} />
          </div>
        </section>

        {/* BA BƯỚC */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 py-12 sm:py-16">
          <h2 className="text-[26px] sm:text-[34px] font-bold text-[#2e1065] mb-8">{t('Cách Khoan Đã giúp bác')}</h2>
          <ol className="grid md:grid-cols-3 gap-5 md:gap-6">
            {BUOC.map(({ Icon, tieuDe, moTa }, i) => (
              <li key={tieuDe} className="relative rounded-[24px] bg-white border-2 border-[#2e1065] shadow-[4px_4px_0_#2e1065] p-6 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className={`w-14 h-14 rounded-2xl flex items-center justify-center ${i === 2 ? 'bg-[#b91c1c] text-white' : 'bg-[#f3e8ff] text-[#6d28d9]'}`}>
                    <Icon className="w-7 h-7" aria-hidden="true" />
                  </span>
                  <span className="text-[44px] font-bold leading-none text-[#ddd6fe] tabular-nums" aria-hidden="true">{i + 1}</span>
                </div>
                <h3 className="text-[20px] font-bold leading-snug text-[#1e1b4b]">{t(tieuDe)}</h3>
                <p className="text-[16px] leading-relaxed text-[#4c4673]">{t(moTa)}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* GIỌNG ĐỌC — chọn được ngay từ lần đầu, trước khi vào app. */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 pb-8 flex justify-center"><ChonGiongDoc lang={lang} /></section>

        {/* NGUYÊN TẮC */}
        <section className="bg-[#2e1065] text-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-12 sm:py-14 grid md:grid-cols-3 gap-8">
            {NGUYEN_TAC.map(({ Icon, tieuDe, moTa }) => (
              <div key={tieuDe} className="flex gap-4">
                <span className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                  <Icon className="w-6 h-6 text-[#d8b4fe]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[18px] font-bold leading-snug">{t(tieuDe)}</h3>
                  <p className="text-[15px] leading-relaxed text-purple-200 mt-1">{t(moTa)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CON CHÁU */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 py-12 sm:py-16 grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-8 lg:gap-14">
          <div>
            <h2 className="text-[26px] sm:text-[34px] font-bold text-[#2e1065] leading-tight">{t('Bác và con cháu cùng dùng')}</h2>
            <p className="text-[17px] leading-relaxed text-[#4c4673] mt-3">{t('Con cháu ở xa vẫn kịp vào cuộc khi bác bị giục chuyển tiền.')}</p>
          </div>
          <ul className="divide-y-2 divide-[#ede9fe] border-y-2 border-[#ede9fe]">
            {CON_CHAU.map(({ Icon, tieuDe, moTa, moi }) => (
              <li key={tieuDe} className="py-4 flex gap-4">
                <span className="w-11 h-11 rounded-xl bg-[#f3e8ff] text-[#6d28d9] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[17px] font-bold text-[#1e1b4b] leading-snug flex flex-wrap items-center gap-2">
                    {t(tieuDe)}
                    {moi && <span className="text-[14px] font-bold text-sky-800 bg-sky-100 rounded-md px-2 py-0.5">{t('Mới')}</span>}
                  </h3>
                  <p className="text-[15px] leading-relaxed text-[#4c4673] mt-0.5">{t(moTa)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* CHÂN TRANG */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 pb-12 sm:pb-16">
          <div className="relative isolate overflow-hidden rounded-[32px] bg-[#6d28d9] text-white p-4 sm:p-10 grid lg:grid-cols-2 gap-6 items-center">
            <div className="absolute -z-10 -bottom-20 -left-20 w-72 h-72 rounded-full bg-[#2e1065] opacity-50 blur-[70px]" aria-hidden="true" />
            <div>
              <h2 className="text-[26px] sm:text-[34px] font-bold leading-tight">{t('Bắt đầu: ai đang dùng máy này?')}</h2>
              <a href="/?trinhDien=1" className="mt-3 underline underline-offset-4 text-[15px] font-bold text-purple-100 hover:text-white min-h-[44px] inline-flex items-center">
                {t('Xem thử màn Trình diễn 2 máy (Dành cho BGK)')}
              </a>
            </div>
            <div className="w-full flex lg:justify-end">
              <NutVai t={t} toi />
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
