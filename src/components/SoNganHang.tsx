import { useEffect, useState } from 'react';
import { MessageSquare, PhoneCall, ExternalLink } from 'lucide-react';
import { SO_NGAN_HANG, tra, type Lang } from '../catalog';
import { locDanhBa, soDeGoi, type SoNganHang } from '../lib/danh-ba-ngan-hang';
import { DauMan } from './DauMan';

/**
 * SỐ TỔNG ĐÀI NGÂN HÀNG — để sẵn trong app, bác tự bấm.
 *
 * ⚠️ KỊCH BẢN HỎNG TỆ NHẤT CỦA CẢ SẢN PHẨM: hiện một số sai, bác bấm gọi, và đầu
 * dây bên kia là kẻ lừa đảo. Nên:
 *   · Số chỉ lấy từ `public/config/support-directory.json`, qua `locDanhBa` — mục
 *     đã duyệt, có tên người duyệt, nguồn là trang của chính ngân hàng.
 *   · Mỗi ngân hàng ghi nguồn và ngày kiểm lại NGAY CẠNH số.
 *   · KHÔNG BAO GIỜ lấy số từ tin nhắn bác dán vào.
 *
 * ⚠️ Người dùng chốt 17/9/2026: không mở app ngân hàng, không tự gọi. Chỉ có nút
 * `tel:` do bác bấm.
 *
 * ⚠️ §4.3 — "chưa tải được" KHÁC "không có số nào". Hai trạng thái, hai câu.
 */

type TrangThai = { kieu: 'dang_tai' } | { kieu: 'loi' } | { kieu: 'xong'; ds: SoNganHang[] };

const thay = (mau: string, o: Record<string, string>): string =>
  Object.entries(o).reduce((s, [k, v]) => s.split(`{${k}}`).join(v), mau);

/** "2026-09-17" → "17/09/2026". Sai định dạng thì trả nguyên chuỗi — không đoán ngày. */
const ngayHien = (iso: string): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
};

/** "Ngân hàng TMCP Á Châu (ACB)" → chữ to "ACB", chữ nhỏ "Á Châu". Tên lạ khuôn thì giữ nguyên cả câu. */
export function tachTen(ten: string): { ngan: string; day: string } {
  const m = /^(.*?)\s*\(([^()]+)\)\s*$/.exec(ten);
  if (!m) return { ngan: ten, day: '' };
  return { ngan: m[2] ?? ten, day: (m[1] ?? '').replace(/^Ngân hàng\s+(TMCP\s+)?/i, '') };
}

/** Bỏ dấu để gõ "a chau" vẫn ra "Á Châu". */
const khongDau = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();

export function DanhSachSoNganHang({ lang, kieu }: { lang: Lang; kieu: 'sang' | 'toi' }) {
  const [tt, setTt] = useState<TrangThai>({ kieu: 'dang_tai' });
  const [tim, setTim] = useState('');

  useEffect(() => {
    let huy = false;
    fetch('/config/support-directory.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d) => { if (!huy) setTt({ kieu: 'xong', ds: locDanhBa(d) }); })
      .catch(() => { if (!huy) setTt({ kieu: 'loi' }); });
    return () => { huy = true; };
  }, []);

  const toi = kieu === 'toi';
  const hien = tt.kieu === 'xong' ? tt.ds.filter((nh) => khongDau(nh.ten).includes(khongDau(tim.trim()))) : [];
  const chuPhu = toi ? 'text-white/90' : 'text-slate-700';

  return (
    <div className="ds-nh flex flex-col gap-3">
      <p className={`text-[15px] font-semibold leading-relaxed ${toi ? 'text-white' : 'text-[#1e1b4b]'}`}>
        {tra(SO_NGAN_HANG, 'HUONG_DAN', lang)}
      </p>

      {tt.kieu === 'xong' && tt.ds.length > 4 && (
        <label className="block">
          <span className="sr-only">{tra(SO_NGAN_HANG, 'TIM', lang)}</span>
          <input type="search" value={tim} onChange={(e) => setTim(e.target.value)} placeholder={tra(SO_NGAN_HANG, 'TIM', lang) ?? ''} className="o-nhap min-h-[52px] w-full rounded-full px-5 text-[17px]" />
        </label>
      )}
      {tt.kieu === 'xong' && tt.ds.length > 0 && hien.length === 0 && (
        <p className={`text-[16px] font-bold leading-snug ${toi ? 'text-white' : 'text-[#1e1b4b]'}`} role="status">{tra(SO_NGAN_HANG, 'KHONG_THAY', lang)}</p>
      )}

      {tt.kieu === 'dang_tai' && (
        <p className={`text-[15px] ${chuPhu}`}>{tra(SO_NGAN_HANG, 'DANG_TAI', lang)}</p>
      )}
      {tt.kieu === 'loi' && (
        <p className={`text-[16px] font-bold leading-snug ${toi ? 'text-white' : 'text-red-800'}`} role="status">
          {tra(SO_NGAN_HANG, 'LOI', lang)}
        </p>
      )}
      {tt.kieu === 'xong' && tt.ds.length === 0 && (
        <p className={`text-[16px] font-bold leading-snug ${toi ? 'text-white' : 'text-[#1e1b4b]'}`} role="status">
          {tra(SO_NGAN_HANG, 'RONG', lang)}
        </p>
      )}

      {hien.map((nh) => (
        <div
          key={nh.id}
          className={toi
            ? 'kinh-toi rounded-[24px] p-3.5'
            : 'kinh rounded-[26px] p-3.5'}
        >
          <p className="mb-2 flex flex-wrap items-baseline gap-x-2 leading-snug">
            <b className={`text-[19px] ${toi ? 'text-white' : 'text-[#1e1b4b]'}`}>{tachTen(nh.ten).ngan}</b>
            <span className={`text-[15px] ${chuPhu}`}>{tachTen(nh.ten).day}</span>
          </p>
          <div className="so-nh">
            {nh.so.map((so) => (
              <a
                key={so}
                href={`tel:${soDeGoi(so)}`}
                className={`w-full min-h-[56px] px-4 rounded-[28px] nut-trang font-bold text-[17px] flex items-center justify-center gap-2 text-[#046245]`}
              >
                <PhoneCall size={20} className="shrink-0" aria-hidden="true" />
                <span className="sr-only">{thay(tra(SO_NGAN_HANG, 'GOI', lang) ?? '', { so })}</span><span aria-hidden="true" className="tabular-nums">{so}</span>
              </a>
            ))}
            {/* Soạn sẵn, bác tự bấm gửi. Nói rõ câu nào khoá thứ gì. */}
            {nh.tinKhoa.map((k) => (
              <a key={k.cuPhap} href={`sms:${k.guiToi}?body=${encodeURIComponent(k.cuPhap)}`} className={`w-full min-h-[56px] px-4 py-2 rounded-[28px] ${toi ? 'nut-toi' : 'nut-trang'} font-bold text-[17px] leading-snug flex items-center justify-center gap-2`}>
                <MessageSquare size={20} className="shrink-0" aria-hidden="true" />
                <span>{thay(tra(SO_NGAN_HANG, k.khoa === 'the' ? 'TIN_KHOA_THE' : 'TIN_KHOA_SO', lang) ?? '', { cuPhap: k.cuPhap, so: k.guiToi })}</span>
              </a>
            ))}
          </div>
          <a
            href={nh.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`mt-2 min-h-[52px] flex items-center gap-1.5 text-[14px] font-semibold leading-snug underline underline-offset-2 ${chuPhu}`}
          >
            <span className="[overflow-wrap:anywhere]">
              {thay(tra(SO_NGAN_HANG, 'NGUON', lang) ?? '', { tenMien: nh.tenMien, ngay: ngayHien(nh.ngayXacMinh) })}
            </span>
            <ExternalLink size={16} className="shrink-0" aria-hidden="true" />
          </a>
        </div>
      ))}
    </div>
  );
}

export function ManSoNganHang({
  setView, t, lang,
}: {
  setView: (v: any) => void;
  t: (s: string) => string;
  lang: Lang;
}) {
  return (
    <div className="p-4 pb-24 max-w-xl mx-auto">
      <DauMan ve={() => setView('family')} nhanVe={t('Quay lại')} tieuDe={tra(SO_NGAN_HANG, 'TIEU_DE', lang)} />
      <DanhSachSoNganHang lang={lang} kieu="sang" />
    </div>
  );
}
