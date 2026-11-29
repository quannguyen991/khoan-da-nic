import { useState } from 'react';
import { MessageSquareText, ScanSearch, Timer, PhoneCall, Link2, PlayCircle, Search, ShieldAlert, X, BookOpen } from 'lucide-react';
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

const BUOC_BAC = [
  { Icon: MessageSquareText, tieuDe: 'Nhận tin hay cuộc gọi lạ?', moTa: 'Bấm "Nói cho cháu nghe" rồi kể, hoặc dán tin nhắn, gửi ảnh chụp màn hình.' },
  { Icon: ScanSearch, tieuDe: 'Khoan Đã đọc dấu hiệu', moTa: 'Bác thấy mức rủi ro, lý do, và cả những điều chưa kiểm được.' },
  { Icon: Timer, tieuDe: 'Bị giục chuyển tiền? Bấm Khẩn cấp', moTa: 'Màn đỏ đếm ngược 60 giây. Trong lúc đó đừng chuyển tiền, đừng đọc mã.' },
  { Icon: PhoneCall, tieuDe: 'Gọi con cháu một chạm', moTa: 'Nút gọi người thân có sẵn ở màn chính và màn đỏ.' },
] as const;

/**
 * Hướng dẫn của vai BÁC: một thẻ phủ màn hình, mỗi bước một ý, chữ to.
 * Bước cuối là chế độ thử: kiểm tin mẫu, hoặc diễn tập màn 60 giây.
 */
export function HuongDanBac({
  t,
  onThuTin,
  onDienTap,
  onDong,
}: {
  t: (k: string) => string;
  onThuTin: (vanBan: string) => void;
  onDienTap: () => void;
  onDong: () => void;
}) {
  const [buoc, setBuoc] = useState(0);
  const cuoi = buoc === BUOC_BAC.length;
  const dong = () => { ghiHuongDan(KHOA_HD_BAC, false); onDong(); };

  return (
    <div role="dialog" aria-modal="true" aria-label={t('Hướng dẫn nhanh')} className="absolute inset-0 z-[70] bg-[#1e1b4b]/60 flex items-end sm:items-center justify-center p-3">
      <div className="w-full max-w-md bg-white rounded-[28px] border-2 border-[#2e1065] shadow-[3px_3px_0_#2e1065] p-5 flex flex-col gap-4 max-h-[92%] overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[14px] font-bold text-[#6d28d9]">
            {cuoi ? t('Thử ngay, không cần dữ liệu thật') : `${t('Hướng dẫn nhanh')} · ${buoc + 1}/${BUOC_BAC.length}`}
          </p>
          <button type="button" onClick={dong} aria-label={t('Bỏ qua')} className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {!cuoi ? (() => {
          const { Icon, tieuDe, moTa } = BUOC_BAC[buoc]!;
          return (
            <div className="flex flex-col items-center text-center gap-3 py-2">
              <div className="w-20 h-20 rounded-3xl bg-[#f3e8ff] text-[#6d28d9] flex items-center justify-center">
                <Icon className="w-10 h-10" aria-hidden="true" />
              </div>
              <h2 className="text-[22px] font-black leading-snug text-[#1e1b4b]">{t(tieuDe)}</h2>
              <p className="text-[17px] leading-relaxed text-[#4c4673]">{t(moTa)}</p>
            </div>
          );
        })() : (
          <div className="flex flex-col gap-3">
            <button type="button" onClick={() => { ghiHuongDan(KHOA_HD_BAC, false); onThuTin(TIN_LUA.noiDung); }}
              className="min-h-[64px] rounded-2xl bg-[#6d28d9] hover:bg-[#5b21b6] text-white text-left px-4 py-3 flex items-center gap-3">
              <ScanSearch className="w-6 h-6 shrink-0" aria-hidden="true" />
              <span><span className="block text-[17px] font-black">{t('Kiểm thử một tin lừa đảo mẫu')}</span>
                <span className="block text-[14px] text-purple-100">{t(TIN_LUA.ten)}</span></span>
            </button>
            <button type="button" onClick={() => { ghiHuongDan(KHOA_HD_BAC, false); onThuTin(TIN_LANH.noiDung); }}
              className="min-h-[64px] rounded-2xl bg-white hover:bg-purple-50 border-2 border-[#e9d5ff] text-left px-4 py-3 flex items-center gap-3 text-[#1e1b4b]">
              <MessageSquareText className="w-6 h-6 shrink-0 text-[#6d28d9]" aria-hidden="true" />
              <span><span className="block text-[17px] font-black">{t('Kiểm thử một tin bình thường')}</span>
                <span className="block text-[14px] text-slate-600">{t(TIN_LANH.ten)}</span></span>
            </button>
            <button type="button" onClick={() => { ghiHuongDan(KHOA_HD_BAC, false); onDienTap(); }}
              className="min-h-[64px] rounded-2xl bg-red-50 hover:bg-red-100 border-2 border-red-200 text-left px-4 py-3 flex items-center gap-3 text-red-900">
              <Timer className="w-6 h-6 shrink-0 text-red-600" aria-hidden="true" />
              <span><span className="block text-[17px] font-black">{t('Diễn tập màn dừng 60 giây')}</span>
                <span className="block text-[14px] text-red-800">{t('Chỉ là diễn tập, không báo cho ai')}</span></span>
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-1">
          {buoc > 0 ? (
            <button type="button" onClick={() => setBuoc(buoc - 1)} className="min-h-[52px] px-4 rounded-2xl font-bold text-[16px] text-[#6d28d9] hover:bg-purple-50">
              {t('Quay lại')}
            </button>
          ) : (
            <button type="button" onClick={dong} className="min-h-[52px] px-4 rounded-2xl font-bold text-[16px] text-slate-600 hover:bg-slate-100">
              {t('Để sau')}
            </button>
          )}
          {!cuoi ? (
            <button type="button" onClick={() => setBuoc(buoc + 1)} className="min-h-[52px] px-6 rounded-2xl bg-[#2e1065] text-white font-black text-[16px]">
              {t('Tiếp tục')}
            </button>
          ) : (
            <button type="button" onClick={dong} className="min-h-[52px] px-6 rounded-2xl bg-[#2e1065] text-white font-black text-[16px]">
              {t('Xong')}
            </button>
          )}
        </div>
        <p className="text-[14px] text-slate-500 text-center">{t('Mở lại hướng dẫn trong Cài đặt.')}</p>
      </div>
    </div>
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
        className="self-start min-h-[44px] px-4 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-[14px] hover:bg-slate-50 inline-flex items-center gap-2">
        <BookOpen className="w-4 h-4 text-sky-600" aria-hidden="true" /> {tr('Hướng dẫn & thử nghiệm')}
      </button>
    );
  }

  return (
    <section aria-label={tr('Hướng dẫn & thử nghiệm')} className="bg-white rounded-[28px] p-5 sm:p-6 border border-sky-200 shadow-[0_14px_35px_rgba(30,41,59,0.07)] flex flex-col gap-4">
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
              <span className="w-8 h-8 rounded-lg bg-sky-600 text-white font-black text-[14px] flex items-center justify-center shrink-0">{i + 1}</span>
              <h3 className="text-[15px] font-black text-slate-900 leading-snug">{tr(b.tieuDe)}</h3>
            </div>
            <p className="text-[14px] text-slate-600 leading-snug flex-1">{tr(b.moTa)}</p>
            <button type="button"
              onClick={() => ('hanhDong' in b ? onNapMau() : toi(b.toi))}
              className="self-start min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-sky-700 font-bold text-[14px] hover:bg-sky-50">
              {tr(b.nut)} →
            </button>
          </li>
        ))}
      </ol>
      <div className="flex justify-end">
        <button type="button" onClick={() => dat(false)} className="min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-[14px]">
          {tr('Đã hiểu, ẩn đi')}
        </button>
      </div>
    </section>
  );
}
