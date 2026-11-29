import { Smartphone, Sliders, AlertTriangle, Search, PlayCircle, Phone, Link2 } from 'lucide-react';

/**
 * ══════ THANH BÊN CỦA BẢNG CON CHÁU TRÊN MÁY TÍNH — 29/11/2026 ══════
 *
 * Chỉ hiện từ `xl:` (1280px). Dưới mốc đó bảng con cháu giữ nguyên một cột như cũ.
 *
 * ⚠️ §4.3 — THANH NÀY KHÔNG CÓ SỐ LIỆU RIÊNG. Nó chỉ đọc lại đúng thứ thẻ "Máy của
 * bố mẹ" đã có (tên + số khi nối THẬT). Chưa nối ⇒ nói chưa nối. Không pin, không
 * vị trí, không "đang an toàn".
 *
 * ⚠️ NÚT ĐIỀU HƯỚNG LÀ `button` + scrollIntoView, KHÔNG PHẢI `href="#…"`: app
 * điều hướng bằng hash, một neo `#kd-…` sẽ bị hiểu là đổi màn.
 */
export const MUC_CON_CHAU = [
  { id: 'kd-may-bo-me', nhan: 'Máy của bố mẹ', Icon: Smartphone },
  { id: 'kd-cong-tac', nhan: 'Công tắc bảo vệ', Icon: Sliders },
  { id: 'kd-su-viec', nhan: 'Sự việc gần đây', Icon: AlertTriangle },
  { id: 'kd-kiem-ho', nhan: 'Kiểm hộ một tin nhắn', Icon: Search },
  { id: 'kd-thu-tinh-huong', nhan: 'Thử 10 tình huống', Icon: PlayCircle },
] as const;

export function ThanhBenConChau({
  tr,
  tenBoMe,
  soBoMe,
  dangTai,
  laMau = false,
}: {
  tr: (k: string) => string;
  tenBoMe?: string;
  /** Chỉ truyền khi đã nối THẬT — máy mẫu không có nút gọi. */
  soBoMe?: string;
  dangTai: boolean;
  /** Máy mẫu (nút "Nạp tài khoản & máy mẫu"): hiện tên kèm nhãn "dữ liệu mẫu". */
  laMau?: boolean;
}) {
  const toi = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // Đưa tiêu điểm theo để người dùng bàn phím không bị bỏ lại ở thanh bên.
    el.focus({ preventScroll: true });
  };

  return (
    <aside
      aria-label={tr('Mục lục bảng con cháu')}
      className="hidden xl:flex flex-col gap-4 sticky top-[84px]"
    >
      <section className="bg-white rounded-[24px] p-4 border border-slate-200/80 flex flex-col gap-3">
        <p className="text-[14px] font-bold text-slate-500">{tr('Bố mẹ')}</p>
        {dangTai ? (
          <p className="text-[15px] font-semibold text-slate-600">{tr('Đang tải…')}</p>
        ) : tenBoMe ? (
          <>
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[16px] font-black text-slate-900 truncate">{tenBoMe}</p>
                {soBoMe && <p className="text-[14px] text-slate-500 truncate">{soBoMe}</p>}
              </div>
            </div>
            {laMau && (
              <p className="text-[14px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 leading-snug">
                {tr('Dữ liệu mẫu — chưa phải kết nối thật')}
              </p>
            )}
            {soBoMe && (
              <a
                href={`tel:${soBoMe.replace(/\s/g, '')}`}
                className="min-h-[52px] rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-[15px] flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4" aria-hidden="true" /> {tr('Gọi bố mẹ')}
              </a>
            )}
          </>
        ) : (
          <>
            <p className="text-[15px] font-semibold text-slate-700">{tr('Chưa nối máy nào')}</p>
            <button
              type="button"
              onClick={() => toi('kd-noi-may')}
              className="min-h-[52px] rounded-2xl border border-slate-200 text-sky-700 font-bold text-[15px] flex items-center justify-center gap-2 hover:bg-sky-50"
            >
              <Link2 className="w-4 h-4" aria-hidden="true" /> {tr('Nối với máy bố mẹ')}
            </button>
          </>
        )}
      </section>

      <nav className="bg-white rounded-[24px] p-2 border border-slate-200/80 flex flex-col">
        {MUC_CON_CHAU.map(({ id, nhan, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => toi(id)}
            className="min-h-[52px] px-3 rounded-2xl flex items-center gap-3 text-left text-[15px] font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900"
          >
            <Icon className="w-5 h-5 text-slate-400 shrink-0" aria-hidden="true" />
            {tr(nhan)}
          </button>
        ))}
      </nav>
    </aside>
  );
}
