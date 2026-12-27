import { useState } from 'react';
import { ChevronLeft, Copy, Database, Download, Trash2 } from 'lucide-react';

/**
 * ═════ QUYỀN RIÊNG TƯ + DỮ LIỆU TRÊN THIẾT BỊ — LÀM THẬT (23/12/2026) ═════
 *
 * Trước đó hai màn này là hình vẽ: "24.5 MB" viết cứng, còn "Xuất dữ liệu", "Xóa vĩnh viễn"
 * và "Xóa bộ nhớ đệm" không gắn với gì. Bác bấm xoá rồi tin là đã xoá — đúng dạng lỗi §4.3.
 *
 * Mọi con số ở đây đọc thẳng từ máy. Chỉ đụng tới dữ liệu TRÊN MÁY NÀY; tài khoản ở máy chủ
 * chưa có đường xoá, nên màn hình nói rõ điều đó thay vì hứa.
 */

type T = (khoa: string) => string;

/** Những gì bác đã kiểm. Người thân, mật khẩu gia đình, cài đặt, phiên đăng nhập KHÔNG nằm ở đây. */
export const KHOA_DA_KIEM = [
  'khoan_da_history',
  'khoan_da_vu_viec',
  'khoan_da_theo_doi_72h',
  'khoan_da_nhat_ky_sms_bao_con',
  'khoan_da_do_thoi_gian',
  'khoan_da_ket_qua_can_thiep',
  'khoan_da_guardian_events',
  'khoan_da_canh_bao_cao',
  'khoan_da_ra_da_cho',
] as const;

function doc(khoa: string): string {
  try { return localStorage.getItem(khoa) ?? ''; } catch { return ''; }
}

function dem(khoa: string): number {
  try {
    const v = JSON.parse(doc(khoa) || 'null');
    if (Array.isArray(v)) return v.length;
    return v && typeof v === 'object' ? Object.keys(v).length : 0;
  } catch { return 0; }
}

/** Đo thật: localStorage lưu mỗi ký tự hai byte. */
function soByte(khoa: readonly string[]): number {
  return khoa.reduce((t, k) => { const v = doc(k); return v ? t + (k.length + v.length) * 2 : t; }, 0);
}

function tatCaKhoa(): string[] {
  try { return Object.keys(localStorage); } catch { return []; }
}

function hienCo(byte: number): string {
  if (byte < 1024) return `${byte} B`;
  if (byte < 1024 * 1024) return `${(byte / 1024).toFixed(1)} KB`;
  return `${(byte / 1024 / 1024).toFixed(1)} MB`;
}

export function goiXuat(): string {
  const ra: Record<string, unknown> = { xuatLuc: new Date().toISOString() };
  for (const k of KHOA_DA_KIEM) {
    const v = doc(k);
    if (!v) continue;
    try { ra[k] = JSON.parse(v); } catch { ra[k] = v; }
  }
  return JSON.stringify(ra, null, 2);
}

export function xoaDaKiem(): boolean {
  try {
    for (const k of KHOA_DA_KIEM) localStorage.removeItem(k);
    return KHOA_DA_KIEM.every((k) => localStorage.getItem(k) === null);
  } catch { return false; }
}

const THE = 'w-full max-w-[420px] bg-white rounded-[20px] p-5 border-2 border-[#2e1065] shadow-[3px_3px_0_#2e1065]';
const NUT = 'w-full min-h-[56px] px-4 py-3 rounded-2xl font-bold text-[16px] border-2 border-[#2e1065] flex items-center justify-center gap-2 active:scale-95 transition-transform';

function Khung({ t, tieuDe, quayLai, children }: { t: T; tieuDe: string; quayLai: () => void; children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-50 bg-[#f8f4ff] flex flex-col items-center gap-4 overflow-y-auto px-5 pt-6 pb-28">
      <div className="w-full max-w-[420px]">
        <button type="button" aria-label={t('Quay lại')} onClick={quayLai}
          className="min-w-[52px] min-h-[52px] flex items-center justify-center bg-white rounded-full border-2 border-[#2e1065] text-[#4c1d95]">
          <ChevronLeft size={24} aria-hidden="true" />
        </button>
      </div>
      <h2 className="text-[26px] leading-snug font-black text-[#3b1d7d] text-center">{tieuDe}</h2>
      {children}
    </div>
  );
}

export function ManQuyenRiengTu({ t, quayLai, xoaLichSu }: { t: T; quayLai: () => void; xoaLichSu: () => void }) {
  const [hoiLai, setHoiLai] = useState(false);
  const [bao, setBao] = useState<string | null>(null);
  const [daXuat, setDaXuat] = useState(false);

  const xuat = () => {
    try {
      const u = URL.createObjectURL(new Blob([goiXuat()], { type: 'application/json;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = u;
      a.download = 'khoan-da-lich-su.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 5000);
      setBao(t('Máy đang lưu tệp khoan-da-lich-su.json. Nếu không thấy tệp, bác bấm Chép nội dung.'));
    } catch {
      setBao(t('Máy này không lưu được tệp. Bác bấm Chép nội dung.'));
    }
    setDaXuat(true);
  };

  const chep = async () => {
    try {
      await navigator.clipboard.writeText(goiXuat());
      setBao(t('Đã chép. Bác dán vào nơi muốn giữ.'));
    } catch { setBao(t('Máy không cho chép. Bác nhờ con cháu xem giúp.')); }
  };

  const xoa = () => {
    const xong = xoaDaKiem();
    if (xong) xoaLichSu();
    setHoiLai(false);
    setDaXuat(false);
    setBao(xong ? t('Đã xóa những gì bác đã kiểm trên máy này.') : t('Chưa xóa được. Bác thử lại sau.'));
  };

  return (
    <Khung t={t} tieuDe={t('Quyền riêng tư')} quayLai={quayLai}>
      <section className={THE}>
        <h3 className="font-bold text-[#1e1b4b] text-[17px] mb-1">{t('Xuất dữ liệu')}</h3>
        <p className="text-[15px] leading-relaxed text-[#475569] mb-3">
          {t('Lưu lại những tin bác đã kiểm. Tệp có nguyên văn tin nhắn, bác chỉ đưa cho người bác tin.')}
        </p>
        <button type="button" onClick={xuat} className={`${NUT} bg-[#f3e8ff] text-[#4c1d95]`}>
          <Download size={20} aria-hidden="true" /> {t('Lưu ra tệp')}
        </button>
        {daXuat && (
          <button type="button" onClick={chep} className={`${NUT} bg-white text-[#4c1d95] mt-3`}>
            <Copy size={20} aria-hidden="true" /> {t('Chép nội dung')}
          </button>
        )}
      </section>

      <section className={THE}>
        <h3 className="font-bold text-[#1e1b4b] text-[17px] mb-1">{t('Xóa dữ liệu trên máy này')}</h3>
        <p className="text-[15px] leading-relaxed text-[#475569] mb-3">
          {t('Xóa lịch sử kiểm tra và hồ sơ vụ việc. Người thân, mật khẩu gia đình và cài đặt vẫn giữ. Tài khoản ở máy chủ không bị xóa.')}
        </p>
        {!hoiLai ? (
          <button type="button" onClick={() => { setBao(null); setHoiLai(true); }} className={`${NUT} bg-white text-[#b91c1c]`}>
            <Trash2 size={20} aria-hidden="true" /> {t('Xóa dữ liệu')}
          </button>
        ) : (
          <div role="group" aria-label={t('Xóa rồi thì không lấy lại được. Bác có chắc không?')}>
            <p className="text-[16px] font-bold text-[#7f1d1d] mb-3">{t('Xóa rồi thì không lấy lại được. Bác có chắc không?')}</p>
            <button type="button" onClick={() => setHoiLai(false)} className={`${NUT} bg-[#f3e8ff] text-[#4c1d95]`}>{t('Không xóa')}</button>
            <button type="button" onClick={xoa} className={`${NUT} bg-[#b91c1c] text-white mt-3`}>{t('Xóa hết')}</button>
          </div>
        )}
      </section>
      <p role="status" className="w-full max-w-[420px] text-[16px] font-bold text-[#3b1d7d] text-center">{bao}</p>
    </Khung>
  );
}

export function ManDuLieuThietBi({ t, quayLai, moQuyenRiengTu }: { t: T; quayLai: () => void; moQuyenRiengTu: () => void }) {
  const daKiem = soByte(KHOA_DA_KIEM);
  const tong = soByte(tatCaKhoa());
  const dong: Array<[string, string]> = [
    [t('Lượt đã kiểm'), String(dem('khoan_da_history'))],
    [t('Hồ sơ vụ việc'), String(dem('khoan_da_vu_viec'))],
    [t('Lịch sử và vụ việc'), hienCo(daKiem)],
    [t('Cài đặt, người thân và phần còn lại'), hienCo(Math.max(0, tong - daKiem))],
  ];
  return (
    <Khung t={t} tieuDe={t('Dữ liệu trên thiết bị')} quayLai={quayLai}>
      <section className={THE}>
        <div className="flex flex-col items-center mb-5">
          <Database size={40} className="text-[#7c3aed] mb-2" aria-hidden="true" />
          <span className="font-black text-[#1e1b4b] text-[24px]">{hienCo(tong)}</span>
          <span className="text-[#475569] text-[15px]">{t('Dung lượng đã sử dụng')}</span>
        </div>
        <dl className="flex flex-col gap-3">
          {dong.map(([ten, so]) => (
            <div key={ten} className="flex justify-between items-baseline gap-4 text-[15px]">
              <dt className="text-[#475569]">{ten}</dt>
              <dd className="shrink-0 font-bold text-[#1e1b4b]">{so}</dd>
            </div>
          ))}
        </dl>
        <p className="text-[15px] leading-relaxed text-[#475569] mt-5">
          {t('Chưa tính phần app lưu để chạy khi mất mạng và lời nhắn thu âm.')}
        </p>
      </section>
      <button type="button" onClick={moQuyenRiengTu} className={`${NUT} max-w-[420px] bg-white text-[#4c1d95]`}>
        {t('Lưu ra tệp hoặc xóa')}
      </button>
    </Khung>
  );
}
