import { useEffect, useState } from 'react';
import { t as dich, type Lang } from '../i18n';
import { KHOA_HD_BAC, KHOA_HD_CON } from './HuongDan';
import {
  Timer, ShieldCheck, PhoneCall, BellRing, KeyRound, Monitor, ScanText, WifiOff, ArrowRight, Users, HelpCircle,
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
 */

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

const NOI_BAT = [
  {
    Icon: Timer,
    tieuDe: 'Dừng 60 giây đúng lúc bị giục',
    moTa: 'Một chạm mở màn đỏ đếm ngược 60 giây trước khi bác chuyển tiền hay đọc mã. Lừa đảo cần bác vội, Khoan Đã cho bác thời gian.',
    mau: 'do',
  },
  {
    Icon: ScanText,
    tieuDe: 'Đọc dấu hiệu lừa, cả tin viết không dấu',
    moTa: 'Dán tin nhắn, gửi ảnh chụp màn hình hoặc đường link. AI tìm dấu hiệu như giả danh công an, đòi mã OTP, "tài khoản an toàn".',
    mau: 'tim',
  },
  {
    Icon: ShieldCheck,
    tieuDe: 'AI không được nói "an toàn"',
    moTa: 'AI chỉ chỉ ra dấu hiệu. Một bộ luật cố định mới quyết mức rủi ro, và điều gì chưa kiểm được thì nói thẳng là chưa kiểm được.',
    mau: 'xanh',
  },
] as const;

const TINH_NANG = [
  { Icon: PhoneCall, tieuDe: 'Gọi con cháu một chạm', moTa: 'Nút gọi người thân luôn ở màn chính và màn dừng 60 giây.', moi: false },
  { Icon: BellRing, tieuDe: 'Con cháu nhận báo', moTa: 'Bác bấm Khẩn cấp, máy con cháu đã nối nhận thông báo kèm nút gọi lại.', moi: false },
  { Icon: HelpCircle, tieuDe: 'Hỏi "có phải con đang gọi không?"', moTa: 'Bị gọi xưng là con cháu? Bác hỏi thẳng máy của con, con trả lời trên máy mình.', moi: false },
  { Icon: KeyRound, tieuDe: 'Chìa khoá thứ hai', moTa: 'Bác tự bật: chuyển khoản lớn thì nhờ con xác nhận trước.', moi: false },
  { Icon: Monitor, tieuDe: 'Bảng con cháu trên máy tính', moTa: 'Con cháu theo dõi, kiểm hộ tin nhắn và tự thử 10 tình huống ngay trên máy tính.', moi: true },
  { Icon: WifiOff, tieuDe: 'Mất mạng vẫn kiểm được', moTa: 'Bộ luật chạy ngay trên máy; không có AI thì Khoan Đã nói rõ là lượt này không có AI đọc.', moi: false },
] as const;

export function GioiThieuTinhNang() {
  const [lang, setLang] = useState<Lang>(() => {
    try { return (localStorage.getItem('lang') as Lang) || 'vi'; } catch { return 'vi'; }
  });
  useEffect(() => {
    try { localStorage.setItem('lang', lang); } catch { /* không sao */ }
    document.documentElement.lang = lang;
  }, [lang]);
  const t = (k: string) => dich(k, lang);

  const nutVai = (
    <div className="flex flex-col sm:flex-row gap-3 w-full">
      <button
        type="button"
        onClick={() => chonVai('elder')}
        className="flex-1 min-h-[64px] px-5 rounded-2xl bg-[#6d28d9] hover:bg-[#5b21b6] text-white text-left flex items-center gap-3 border-2 border-[#2e1065] shadow-[3px_3px_0_#2e1065] active:translate-y-[1px] transition-transform"
      >
        <Users className="w-6 h-6 shrink-0" aria-hidden="true" />
        <span className="flex-1 min-w-0">
          <span className="block text-[17px] font-black leading-tight">{t('Tôi là bác / bố mẹ')}</span>
          <span className="block text-[14px] font-semibold text-purple-100">{t('Chữ to, dễ bấm')}</span>
        </span>
        <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => chonVai('guardian')}
        className="flex-1 min-h-[64px] px-5 rounded-2xl bg-white hover:bg-sky-50 text-[#0c4a6e] text-left flex items-center gap-3 border-2 border-[#2e1065] shadow-[3px_3px_0_#2e1065] active:translate-y-[1px] transition-transform"
      >
        <Monitor className="w-6 h-6 shrink-0 text-sky-600" aria-hidden="true" />
        <span className="flex-1 min-w-0">
          <span className="block text-[17px] font-black leading-tight">{t('Tôi là con cháu')}</span>
          <span className="block text-[14px] font-semibold text-slate-600">{t('Trông chừng giúp bố mẹ')}</span>
        </span>
        <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <div className="h-[100dvh] overflow-y-auto bg-[#f8f4ff] text-[#1e1b4b]">
      <header className="sticky top-0 z-20 bg-[#f8f4ff]/95 border-b border-[#e9d5ff]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <img src="/logo.webp" alt="" className="w-9 h-9 object-contain" />
            <span className="text-[19px] font-black text-[#2e1065]">Khoan Đã</span>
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

      <main className="max-w-6xl mx-auto px-4 sm:px-8">
        {/* HERO */}
        <section className="py-8 sm:py-14 grid lg:grid-cols-[minmax(0,1fr)_420px] gap-8 lg:gap-12 items-center">
          <div className="flex flex-col gap-5">
            <p className="inline-flex self-start items-center gap-2 text-[14px] font-bold text-[#6d28d9] bg-white border border-[#e9d5ff] rounded-full px-3 py-1">
              {t('Pause. Verify. Protect.')}
            </p>
            <h1 className="text-[32px] sm:text-[46px] leading-[1.1] font-black tracking-tight text-[#2e1065]">
              {t('Khoảng dừng 60 giây giữa bác và kẻ lừa đảo')}
            </h1>
            <p className="text-[17px] sm:text-[19px] leading-relaxed text-[#4c4673] max-w-xl">
              {t('Khoan Đã đọc dấu hiệu lừa trong tin nhắn, cho bác một chạm để dừng lại, và kéo con cháu vào cuộc trước khi tiền rời tài khoản.')}
            </p>
            {nutVai}
            <p className="text-[14px] text-[#6b6790]">{t('Đổi vai lúc nào cũng được. Vào trong có hướng dẫn và chế độ thử với tin nhắn mẫu.')}</p>
          </div>

          {/* Minh hoạ màn dừng 60 giây — vẽ bằng CSS, đúng màu màn thật. */}
          <div aria-hidden="true" className="mx-auto w-full max-w-[340px] rounded-[32px] bg-[#14122b] p-2.5 shadow-[0_30px_60px_-20px_rgba(46,16,101,0.5)]">
            <div className="rounded-[24px] bg-[#b91c1c] text-white px-6 py-8 flex flex-col items-center text-center gap-4">
              <p className="text-[15px] font-bold text-red-100">{t('Khoan đã, bác ơi')}</p>
              <div className="w-36 h-36 rounded-full border-[6px] border-white/30 flex items-center justify-center kd-gt-dem">
                <span className="text-[56px] font-black tabular-nums">60</span>
              </div>
              <p className="text-[18px] font-black leading-snug">{t('Đừng chuyển tiền, đừng đọc mã cho ai')}</p>
              <div className="w-full rounded-2xl bg-white text-[#b91c1c] font-black text-[16px] py-3 flex items-center justify-center gap-2">
                <PhoneCall className="w-5 h-5" /> {t('Gọi con cháu')}
              </div>
            </div>
          </div>
        </section>

        {/* ĐIỂM KHÁC BIỆT */}
        <section className="pb-10 sm:pb-14">
          <h2 className="text-[24px] sm:text-[30px] font-black text-[#2e1065] mb-5">{t('Khác ở đâu')}</h2>
          <div className="grid md:grid-cols-3 gap-4">
            {NOI_BAT.map(({ Icon, tieuDe, moTa, mau }) => (
              <article
                key={tieuDe}
                className={`rounded-[24px] p-5 sm:p-6 border-2 border-[#2e1065] shadow-[3px_3px_0_#2e1065] flex flex-col gap-3 ${
                  mau === 'do' ? 'bg-red-50' : mau === 'tim' ? 'bg-white' : 'bg-emerald-50'
                }`}
              >
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                  mau === 'do' ? 'bg-red-600 text-white' : mau === 'tim' ? 'bg-[#6d28d9] text-white' : 'bg-emerald-700 text-white'
                }`}>
                  <Icon className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-[19px] font-black leading-snug text-[#1e1b4b]">{t(tieuDe)}</h3>
                <p className="text-[15px] leading-relaxed text-[#4c4673]">{t(moTa)}</p>
              </article>
            ))}
          </div>
        </section>

        {/* TÍNH NĂNG */}
        <section className="pb-10 sm:pb-14">
          <h2 className="text-[24px] sm:text-[30px] font-black text-[#2e1065] mb-5">{t('Bác và con cháu cùng dùng')}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {TINH_NANG.map(({ Icon, tieuDe, moTa, moi }) => (
              <article key={tieuDe} className="rounded-[20px] bg-white border border-[#e9d5ff] p-5 flex gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#f3e8ff] text-[#6d28d9] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-[16px] font-black text-[#1e1b4b] leading-snug flex flex-wrap items-center gap-2">
                    {t(tieuDe)}
                    {moi && <span className="text-[14px] font-bold text-sky-800 bg-sky-100 rounded-md px-2 py-0.5">{t('Mới')}</span>}
                  </h3>
                  <p className="text-[15px] leading-relaxed text-[#4c4673] mt-1">{t(moTa)}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* CHÂN TRANG */}
        <section className="pb-12 sm:pb-16">
          <div className="rounded-[28px] bg-[#2e1065] text-white p-6 sm:p-10 flex flex-col gap-5">
            <h2 className="text-[24px] sm:text-[30px] font-black leading-tight">{t('Bắt đầu: ai đang dùng máy này?')}</h2>
            {nutVai}
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-[14px] font-bold">
              <a href="/?trinhDien=1" className="underline underline-offset-4 text-purple-100 hover:text-white min-h-[44px] inline-flex items-center">
                {t('Xem thử màn Trình diễn 2 máy (Dành cho BGK)')}
              </a>
            </div>
          </div>
        </section>
      </main>
      <style>{`
        @keyframes kdGtDem { from { box-shadow: 0 0 0 0 rgba(255,255,255,.35); } to { box-shadow: 0 0 0 18px rgba(255,255,255,0); } }
        .kd-gt-dem { animation: kdGtDem 1.4s ease-out infinite; }
        @media (prefers-reduced-motion: reduce) { .kd-gt-dem { animation: none; } }
      `}</style>
    </div>
  );
}
