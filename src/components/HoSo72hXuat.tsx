import { useEffect, useState } from 'react';
import { ChevronLeft, Printer, Download, Copy, FileText, ShieldAlert } from 'lucide-react';
import type { ViewState } from '../App';
import {
  CHUA_KIEM,
  HO_SO_KHUNG,
  MA_LY_DO,
  MAN_HO_SO,
  NHAN,
  SHIELD_CHUA_KIEM,
  SHIELD_UI,
  SO_NGAN_HANG,
  THEO_DOI_72_GIO,
  tra,
  traNhieu,
  type Lang,
} from '../catalog';
import { dungHoSo, xuatVanBan, type KhaiBao } from '../lib/ho-so-vu-viec';
import { docTheoDoi, type TrangThaiTheoDoi } from '../lib/theo-doi-72-gio';
import { docHoSoVuViec } from '../lib/vu-viec';
import { locDanhBa, type SoNganHang } from '../lib/danh-ba-ngan-hang';
import { tinhSha256Hex } from '../lib/vietqr-inspector';

const MAX_TS_MS = 4_102_444_800_000;

function chuanHoaTaiKhoanDeBam(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const digitsOnly = trimmed.replace(/\D/g, '');
  return digitsOnly || trimmed.replace(/[\s-]+/g, '').toLowerCase();
}

function dinhDangThoiDiem(ms: number | null | undefined, lang: Lang, fallbackMs: number): string {
  const muc = typeof ms === 'number' && Number.isFinite(ms) && ms > 0
    ? Math.min(Math.trunc(ms), MAX_TS_MS)
    : Math.min(Math.trunc(fallbackMs), MAX_TS_MS);
  const d = new Date(muc);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(lang === 'en' ? 'en-US' : 'vi-VN');
}

function cheChuoi(raw: string): string {
  const s = raw.replace(/[\s-]+/g, '').trim();
  if (!s) return '';
  if (s.length <= 3) return '***';
  if (s.length <= 6) return `${s.slice(0, 1)}***${s.slice(-2)}`;
  return `${s.slice(0, 3)}***${s.slice(-3)}`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function HoSo72hXuat({
  setView,
  onBack,
  t,
  lang,
  lichSu,
}: {
  setView: (v: ViewState) => void;
  onBack?: () => void;
  t: (s: string) => string;
  lang: Lang;
  lichSu: unknown[];
}) {
  const [tt72h] = useState<TrangThaiTheoDoi | null>(() => docTheoDoi(Date.now()));
  const [vuViec] = useState(() => docHoSoVuViec(Date.now()));
  const [danhBa, setDanhBa] = useState<SoNganHang[]>([]);
  const [khai, setKhai] = useState<KhaiBao>({});
  const [taiKhoanNhanTho, setTaiKhoanNhanTho] = useState('');
  const [refChe, setRefChe] = useState<{
    maGdMasked: string | null;
    maGdSha256: string | null;
    tkNhanMasked: string | null;
    tkNhanSha256: string | null;
  }>({ maGdMasked: null, maGdSha256: null, tkNhanMasked: null, tkNhanSha256: null });
  const [daChep, setDaChep] = useState(false);

  useEffect(() => {
    let huy = false;
    fetch('/config/support-directory.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (!huy) setDanhBa(locDanhBa(d, 'VN')); })
      .catch(() => { if (!huy) setDanhBa([]); });
    return () => { huy = true; };
  }, []);

  useEffect(() => {
    let huy = false;
    const tinh = async () => {
      const maGd = (khai.maGiaoDich || '').trim();
      const maGdChuan = maGd.replace(/[\s-]+/g, '').toLowerCase();
      const tkRaw = taiKhoanNhanTho.trim();
      const tkChuan = chuanHoaTaiKhoanDeBam(tkRaw);
      const [hGd, hTk] = await Promise.all([
        maGdChuan ? tinhSha256Hex(maGdChuan) : Promise.resolve(null),
        tkChuan ? tinhSha256Hex(tkChuan) : Promise.resolve(null),
      ]);
      if (!huy) {
        setRefChe({
          maGdMasked: maGd ? cheChuoi(maGd) : null,
          maGdSha256: hGd,
          tkNhanMasked: tkChuan ? cheChuoi(tkChuan) : null,
          tkNhanSha256: hTk,
        });
      }
    };
    void tinh();
    return () => { huy = true; };
  }, [khai.maGiaoDich, taiKhoanNhanTho]);

  const bayGio = Date.now();
  const hoSo = dungHoSo(lichSu, {
    ...khai,
    maGiaoDich: refChe.maGdMasked,
  }, bayGio);

  const vanBan = xuatVanBan(hoSo, lang);
  const chuaKhai = tra(HO_SO_KHUNG, 'CHUA_KHAI', lang) ?? 'chưa khai';
  const locale = lang === 'en' ? 'en-US' : 'vi-VN';

  const taiJsonDaChe = () => {
    const packet = {
      phienBan: '72h-packet-v1',
      taoLuc: bayGio,
      taoLucIso: new Date(Math.min(bayGio, MAX_TS_MS)).toISOString(),
      zeroRawMessageContent: true,
      theoDoi72h: tt72h,
      mocKiemTra: hoSo.moc.map((m) => ({
        luc: m.luc,
        nhan: m.nhan,
        loai: m.loai,
        maLyDo: m.maLyDo,
        chuaKiem: m.chuaKiem,
      })),
      giaiDoanDaXacNhan: vuViec.flatMap((v) =>
        v.suKien
          .filter((e) => (e as { daXacNhanGop?: boolean }).daXacNhanGop === true)
          .map((e) => ({
            thoiDiem: e.thoiDiem,
            kenh: e.kenh,
            giaiDoan: e.giaiDoan,
            maLyDo: e.maLyDo,
            daXacNhanGop: true,
          })),
      ),
      khaiBao: {
        soTien: hoSo.khai.soTien,
        nganHang: hoSo.khai.nganHang,
      },
      thamChieuDaChe: {
        ghiChuBaoMat: 'Masked and digits-normalized unsalted SHA-256 reference for local cross-check only.',
        maGiaoDich: refChe.maGdMasked ? { masked: refChe.maGdMasked, sha256: refChe.maGdSha256 } : null,
        taiKhoanNhan: refChe.tkNhanMasked ? { masked: refChe.tkNhanMasked, sha256: refChe.tkNhanSha256 } : null,
      },
      nganHangXacMinh: danhBa,
    };
    try {
      const b = new Blob([JSON.stringify(packet, null, 2)], { type: 'application/json;charset=utf-8' });
      const u = URL.createObjectURL(b);
      const a = document.createElement('a');
      a.href = u;
      a.download = 'ho-so-72h-da-che.json';
      a.click();
      URL.revokeObjectURL(u);
    } catch { /* trình duyệt chặn tải thì còn nút in/chép */ }
  };

  const taiHtmlIn = () => {
    const tenTieuDe = t('Hồ sơ 72 giờ trình báo ngân hàng & công an');
    const html = `<!doctype html>
<html lang="${lang}">
<head><meta charset="utf-8"><title>${escapeHtml(tenTieuDe)}</title>
<style>body{font-family:system-ui,sans-serif;color:#141032;padding:24px;line-height:1.5;max-width:760px;margin:0 auto}pre{white-space:pre-wrap;background:#f8f4ff;padding:16px;border-radius:12px;border:1px solid #2e1065}</style>
</head>
<body>
<h1>${escapeHtml(tenTieuDe)}</h1>
<pre>${escapeHtml(vanBan)}</pre>
${refChe.tkNhanMasked ? `<p><strong>${escapeHtml(t('Tài khoản nhận (đã che)'))}:</strong> ${escapeHtml(refChe.tkNhanMasked)} · SHA-256: ${escapeHtml(refChe.tkNhanSha256 || '')}</p>` : ''}
<h2>${escapeHtml(tra(SO_NGAN_HANG, 'TIEU_DE', lang) ?? '')}</h2>
<ul>${danhBa.map((nh) => `<li><strong>${escapeHtml(nh.ten)}</strong>: ${escapeHtml(nh.so.join(' · '))} (${escapeHtml(nh.tenMien)}, ${escapeHtml(nh.ngayXacMinh)})</li>`).join('')}</ul>
</body></html>`;
    try {
      const b = new Blob([html], { type: 'text/html;charset=utf-8' });
      const u = URL.createObjectURL(b);
      const a = document.createElement('a');
      a.href = u;
      a.download = 'ho-so-72h-in.html';
      a.click();
      URL.revokeObjectURL(u);
    } catch { /* bỏ qua nếu bị chặn */ }
  };

  const chepTomTat = async () => {
    try {
      await navigator.clipboard.writeText(vanBan);
      setDaChep(true);
    } catch {
      setDaChep(false);
    }
  };

  const oNhap = 'w-full min-h-[52px] rounded-[16px] border-2 border-[#2e1065] bg-white px-4 text-[16px] text-[#1e1b4b]';

  return (
    <main className="p-4 pb-28 max-w-xl mx-auto text-[#1e1b4b]">
      <div className="print:hidden">
        <button
          type="button"
          onClick={() => (onBack ? onBack() : setView('theo_doi_72h'))}
          className="min-h-[52px] min-w-[52px] flex items-center gap-1 text-[#1e1b4b] font-bold text-[15px]"
        >
          <ChevronLeft size={22} aria-hidden="true" />
          {t('Quay lại')}
        </button>

        <h1 className="text-[24px] font-black text-[#1e1b4b] mt-2 mb-1 flex items-center gap-2 leading-snug">
          <FileText size={24} aria-hidden="true" />
          {t('Xuất hồ sơ 72 giờ (bản in & JSON)')}
        </h1>
        <p className="text-[15px] text-slate-700 leading-relaxed mb-4">
          {t('Tạo ngay trên máy, không gửi nội dung tin nhắn lên máy chủ. Chỗ nào bác bỏ trống sẽ ghi rõ là chưa khai.')}
        </p>
      </div>

      {tt72h && (
        <div className="rounded-2xl bg-rose-50 border-2 border-rose-700 p-3.5 mb-4 flex items-center gap-2.5 text-rose-950">
          <ShieldAlert size={20} className="text-rose-700 shrink-0" aria-hidden="true" />
          <p className="text-[15px] font-bold leading-snug">
            {tra(THEO_DOI_72_GIO, 'TIEU_DE', lang)} · {tt72h.conLaiGio}h
          </p>
        </div>
      )}

      <div className="print:hidden rounded-[22px] bg-white border-2 border-[#2e1065] shadow-[3px_3px_0_#2e1065] p-4 mb-4 flex flex-col gap-3">
        <label className="block">
          <span className="block text-[15px] font-bold mb-1">{tra(MAN_HO_SO, 'O_SO_TIEN', lang)}</span>
          <input
            type="tel"
            inputMode="numeric"
            value={khai.soTien != null ? String(khai.soTien) : ''}
            onChange={(e) => {
              const so = e.target.value.replace(/\D/g, '');
              setKhai({ ...khai, soTien: so ? Number(so) : null });
            }}
            className={oNhap}
          />
        </label>

        <label className="block">
          <span className="block text-[15px] font-bold mb-1">{tra(MAN_HO_SO, 'O_NGAN_HANG', lang)}</span>
          <input
            type="text"
            value={khai.nganHang ?? ''}
            onChange={(e) => setKhai({ ...khai, nganHang: e.target.value })}
            className={oNhap}
          />
        </label>

        <label className="block">
          <span className="block text-[15px] font-bold mb-1">{t('Mã giao dịch (tự che & băm trước khi xuất)')}</span>
          <input
            type="text"
            value={khai.maGiaoDich ?? ''}
            onChange={(e) => setKhai({ ...khai, maGiaoDich: e.target.value })}
            className={oNhap}
          />
        </label>

        <label className="block">
          <span className="block text-[15px] font-bold mb-1">{tra(SHIELD_UI, 'O_TAI_KHOAN_NHAN_DA_CHE', lang)}</span>
          <input
            type="text"
            value={taiKhoanNhanTho}
            onChange={(e) => setTaiKhoanNhanTho(e.target.value)}
            className={oNhap}
          />
        </label>
      </div>

      <section className="rounded-[22px] bg-white border-2 border-[#2e1065] p-4 mb-4">
        <h2 className="text-[18px] font-black mb-2">{t('Bản xem trước để in hoặc đưa ngân hàng')}</h2>
        <p className="text-[14px] text-slate-700 mb-3 leading-relaxed">
          {tra(HO_SO_KHUNG, 'KHONG_NOI_DUNG', lang)}
        </p>

        <div className="flex flex-col gap-2 text-[15px]">
          <p><strong>{tra(HO_SO_KHUNG, 'SO_TIEN', lang)}:</strong> {hoSo.khai.soTien === null ? chuaKhai : hoSo.khai.soTien.toLocaleString(locale)}</p>
          <p><strong>{tra(HO_SO_KHUNG, 'NGAN_HANG', lang)}:</strong> {hoSo.khai.nganHang ?? chuaKhai}</p>
          <p><strong>{tra(HO_SO_KHUNG, 'MA_GIAO_DICH', lang)}:</strong> {refChe.maGdMasked ?? chuaKhai}</p>
          {refChe.tkNhanMasked && (
            <p>
              <strong>{t('Tài khoản nhận (đã che)')}:</strong> {refChe.tkNhanMasked}
              {refChe.tkNhanSha256 ? ` · SHA-256: ${refChe.tkNhanSha256.slice(0, 12)}…` : ''}
            </p>
          )}
        </div>

        {hoSo.moc.length > 0 && (
          <div className="mt-3 border-t border-slate-300 pt-3">
            <p className="font-black text-[15px] mb-1">{tra(HO_SO_KHUNG, 'PHAN_MOC', lang)}</p>
            <ul className="list-disc pl-5 text-[14px] flex flex-col gap-1">
              {hoSo.moc.map((m, i) => {
                const lyDoHien = traNhieu(MA_LY_DO, m.maLyDo, lang);
                return (
                  <li key={`${m.luc}-${i}`}>
                    {dinhDangThoiDiem(m.luc, lang, bayGio)} — {tra(NHAN, m.nhan, lang) ?? m.nhan}
                    {lyDoHien.length > 0 ? ` (${lyDoHien.join('; ')})` : ''}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {(() => {
          const chuaKiemTatCa = [...new Set(hoSo.moc.flatMap((m) => m.chuaKiem))]
            .map((ma) => tra(CHUA_KIEM, ma, lang) ?? tra(SHIELD_CHUA_KIEM, ma, lang))
            .filter((x): x is string => Boolean(x));
          if (chuaKiemTatCa.length === 0) return null;
          return (
            <div className="mt-3 border-t border-slate-300 pt-3">
              <p className="font-black text-[15px] mb-1">{tra(HO_SO_KHUNG, 'PHAN_CHUA_KIEM', lang)}</p>
              <ul className="list-disc pl-5 text-[14px] flex flex-col gap-1">
                {chuaKiemTatCa.map((cau) => (
                  <li key={cau}>{cau}</li>
                ))}
              </ul>
            </div>
          );
        })()}

        <div className="mt-3 border-t border-slate-300 pt-3">
          <p className="font-black text-[15px] mb-1">{tra(SO_NGAN_HANG, 'TIEU_DE', lang)}</p>
          {danhBa.length === 0 ? (
            <p className="text-[14px] text-slate-700">{tra(SO_NGAN_HANG, 'RONG', lang)}</p>
          ) : (
            <ul className="text-[14px] flex flex-col gap-1">
              {danhBa.slice(0, 6).map((nh) => (
                <li key={nh.id}>
                  <strong>{nh.ten}:</strong> {nh.so.join(' · ')} ({nh.tenMien})
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="mt-3 text-[14px] text-slate-700 border-t border-slate-300 pt-2">
          {tra(HO_SO_KHUNG, 'GHI_CHU_CUOI', lang)}
        </p>
      </section>

      <div className="print:hidden flex flex-col gap-2">
        <button
          type="button"
          data-vai-tro="nut-chinh"
          onClick={() => window.print()}
          className="w-full min-h-[56px] rounded-[18px] bg-[#1e1b4b] text-white font-black text-[17px] px-4 flex items-center justify-center gap-2"
        >
          <Printer size={20} aria-hidden="true" />
          {t('In hồ sơ 72 giờ ngay')}
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={taiHtmlIn}
            className="min-h-[56px] rounded-[18px] border-2 border-[#2e1065] bg-white text-[#1e1b4b] font-black text-[15px] px-3 flex items-center justify-center gap-2"
          >
            <Download size={18} aria-hidden="true" />
            {t('Tải bản in (HTML)')}
          </button>
          <button
            type="button"
            onClick={taiJsonDaChe}
            className="min-h-[56px] rounded-[18px] border-2 border-[#2e1065] bg-white text-[#1e1b4b] font-black text-[15px] px-3 flex items-center justify-center gap-2"
          >
            <Download size={18} aria-hidden="true" />
            {t('Tải gói JSON đã che')}
          </button>
        </div>

        <button
          type="button"
          onClick={() => { void chepTomTat(); }}
          className="w-full min-h-[52px] rounded-[18px] border-2 border-slate-400 bg-white text-[#1e1b4b] font-bold text-[15px] px-3 flex items-center justify-center gap-2"
        >
          <Copy size={18} aria-hidden="true" />
          {tra(MAN_HO_SO, 'NUT_CHEP', lang)}
        </button>

        {daChep && (
          <p role="status" className="text-[15px] font-bold text-emerald-800">
            {tra(MAN_HO_SO, 'DA_CHEP', lang)}
          </p>
        )}
      </div>
    </main>
  );
}
