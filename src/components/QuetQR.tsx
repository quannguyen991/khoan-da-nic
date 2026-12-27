import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Camera, ChevronLeft, Copy, Flag, ImageUp, QrCode, SearchCheck, Settings, Users } from 'lucide-react';
import type { ViewState } from '../App';
import type { Lang } from '../catalog';
import { QUET_QR, chuTienIch } from '../catalog-tien-ich';
import { phanTichVietQR, type KetQuaVietQR } from '../lib/vietqr-inspector';
import { docQrTuAnh } from '../lib/doc-qr-anh';
import { bamTaiKhoan, coTrongSo, datDauTaiKhoan } from '../lib/so-den-tai-khoan';
import { khoangTuSo } from '../lib/chia-khoa';
import { moCaiDatNguonLa, trangThaiMay, type TrangThaiMay } from '../native';
import { ThanhTruotXacNhan } from './ThanhTruotXacNhan';

/**
 * QUÉT MÃ QR — đọc trong máy, không gọi mạng, không tự mở gì.
 *
 * ⚠️ Màn này KHÔNG xếp mức rủi ro (§4.2). Nó đọc ra những gì ghi trong mã và nói phần chưa
 * kiểm được. Muốn có kết luận thì bấm "Kiểm kỹ", đi qua đúng một bộ luật như mọi lối khác.
 * ⚠️ Loại tài khoản và tên người nhận do người làm mã TỰ GHI, nên câu "chưa kiểm được người
 * nhận" luôn hiện, cùng cỡ chữ (§4.3).
 * ⚠️ Chụp bằng app máy ảnh của điện thoại (`capture`), nên không phải mở quyền camera cho trang web.
 */
const KHUNG = 'rounded-[22px] border-2 border-[#2e1065] bg-white shadow-[3px_3px_0_#2e1065]';
const NUT = 'w-full rounded-[18px] px-4 py-3 text-[18px] font-bold leading-snug flex items-center justify-center gap-2 border-2 border-[#2e1065]';
const TIM = `${NUT} bg-[#6d28d9] text-white`;
const TRANG = `${NUT} bg-white text-[#1e1b4b]`;
const CHU = 'text-[18px] leading-relaxed text-[#1e1b4b]';
const TO = 'text-[20px] font-black leading-snug text-[#1e1b4b]';

const docTep = (tep: File) => new Promise<string>((xong, hong) => {
  const r = new FileReader();
  r.onload = () => xong(String(r.result));
  r.onerror = () => hong(r.error);
  r.readAsDataURL(tep);
});

function Dong({ ten, children }: { ten: string; children: ReactNode }) {
  return (
    <div className="border-t-2 border-[#ede9fe] pt-3">
      <dt className="text-[16px] font-bold text-slate-700">{ten}</dt>
      <dd className="text-[22px] font-black leading-snug text-[#1e1b4b] [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

export function QuetQR({ setView, lang, onKiem }: { setView: (v: ViewState) => void; lang: Lang; onKiem: (chu: string) => void }) {
  const [chuoi, setChuoi] = useState('');
  const [dan, setDan] = useState('');
  const [tt, setTt] = useState<'dang' | 'khong_doc' | null>(null);
  const [bam, setBam] = useState<string | null>(null);
  const [trongSo, setTrongSo] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [may, setMay] = useState<TrangThaiMay | null>(null);
  const oChup = useRef<HTMLInputElement>(null);
  const oChon = useRef<HTMLInputElement>(null);
  const chu = (ma: string) => chuTienIch(QUET_QR, ma, lang);
  const kq: KetQuaVietQR | null = chuoi ? phanTichVietQR(chuoi, lang) : null;

  useEffect(() => { let con = true; void trangThaiMay().then((m) => { if (con) setMay(m); }); return () => { con = false; }; }, []);
  useEffect(() => {
    let con = true;
    setBam(null); setTrongSo(false); setLoi(null);
    if (kq?.loaiQR === 'vietqr') void bamTaiKhoan(kq.maBin, kq.soTaiKhoan).then((b) => { if (con) { setBam(b); setTrongSo(coTrongSo(b)); } });
    return () => { con = false; };
  }, [chuoi]); // `kq` suy từ `chuoi`

  const nhanAnh = async (tep?: File) => {
    if (!tep) return;
    setTt('dang'); setChuoi('');
    const s = await docTep(tep).then(docQrTuAnh).catch(() => null);
    setTt(s ? null : 'khong_doc');
    if (s) setChuoi(s);
  };
  const chep = async () => {
    try { await navigator.clipboard.writeText(kq?.soTaiKhoan ?? ''); setLoi(chu('DA_CHEP')); } catch { setLoi(chu('CHEP_HONG')); }
  };
  const datDau = () => {
    if (!bam) return;
    if (datDauTaiKhoan(bam, !trongSo)) setTrongSo(!trongSo); else setLoi(chu('DAU_HONG'));
  };
  const hoiCon = () => {
    try {
      const ma = kq?.soTienVnd ? khoangTuSo(kq.soTienVnd / 1_000_000) : null;
      if (ma) sessionStorage.setItem('khoan_da_ck_prefill', ma);
    } catch { /* không điền sẵn được thì bác tự chọn */ }
    setView('chia_khoa');
  };

  const canhBao = kq ? [...(trongSo ? [chu('TRONG_SO')] : []), ...(kq.loaiQR === 'vietqr' ? kq.canhBaoNoiDung : [])] : [];
  const loai = kq?.loaiNhan ?? 'khong_ro';
  const laWeb = kq?.loaiQR === 'url';
  const laLenh = kq?.loaiQR === 'scheme_la';
  const gach = (ds: string[]) => <ul className="mt-2 flex list-disc flex-col gap-2 pl-6">{ds.map((x) => <li key={x} className="text-[20px] font-bold leading-snug text-[#1e1b4b] [overflow-wrap:anywhere]">{x}</li>)}</ul>;
  const chuaKiem = (ds: string[]) => (
    <div className="rounded-[18px] border-2 border-[#5b2100] bg-[#fff8e6] p-4"><p className={TO}>{chu('CHUA_KIEM')}</p>{gach(ds)}</div>
  );
  const kiemKy = (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={() => onKiem(kq?.url ?? chuoi)} className={TIM}><SearchCheck size={22} aria-hidden="true" className="shrink-0" />{chu('KIEM_KY')}</button>
      <p className="text-[16px] leading-relaxed text-slate-700">{chu('KIEM_KY_Y')}</p>
    </div>
  );
  const cuaMo = may && (!may.docDuoc || may.goLoiUsb || may.nhaPhatTrien);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 overflow-y-auto px-4 pb-28 pt-4 [&>*]:shrink-0" data-man="quet_qr">
      <button type="button" onClick={() => setView('home')} className="flex items-center gap-1 self-start text-[17px] font-bold text-[#4c1d95]"><ChevronLeft size={24} aria-hidden="true" />{chu('QUAY_LAI')}</button>
      <h1 className="flex items-center gap-3 text-[26px] font-black leading-tight text-[#1e1b4b]"><QrCode size={30} aria-hidden="true" className="shrink-0 text-[#6d28d9]" />{chu('TIEU_DE')}</h1>

      <input ref={oChup} type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={(e) => { void nhanAnh(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={oChon} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => { void nhanAnh(e.target.files?.[0]); e.target.value = ''; }} />

      {!kq && (
        <section className={`${KHUNG} flex flex-col gap-3 p-4`}>
          <p className={CHU}>{chu('GIOI_THIEU')}</p>
          <button type="button" onClick={() => oChup.current?.click()} data-vai-tro="nut-chinh" className={`${TIM} min-h-[64px]`}><Camera size={26} aria-hidden="true" className="shrink-0" />{chu('CHUP')}</button>
          <button type="button" onClick={() => oChon.current?.click()} className={TRANG}><ImageUp size={22} aria-hidden="true" className="shrink-0" />{chu('CHON')}</button>
          {tt && <p role="status" className={`${CHU} font-bold`}>{chu(tt === 'dang' ? 'DANG_DOC' : 'KHONG_DOC')}</p>}
          <details>
            <summary className="cursor-pointer py-3 text-[17px] font-bold text-[#4c1d95]">{chu('DAN')}</summary>
            <div className="flex flex-col gap-3">
              <textarea aria-label={chu('O_DAN')} value={dan} rows={3} onChange={(e) => setDan(e.target.value)} className="w-full rounded-[18px] border-2 border-slate-500 bg-white p-3 text-[18px] leading-relaxed text-[#1e1b4b]" />
              <button type="button" disabled={!dan.trim()} onClick={() => { setTt(null); setChuoi(dan.trim()); }} className={`${TRANG} disabled:opacity-60`}>{chu('DOC')}</button>
            </div>
          </details>
        </section>
      )}

      {kq?.loaiQR === 'vietqr' && (
        <section role="status" className={`${KHUNG} flex flex-col gap-4 p-4`}>
          <div className={`rounded-[18px] p-4 ${loai === 'don_vi' ? 'bg-[#ede9fe] text-[#2e1065]' : 'bg-[#2e1065] text-white'}`} data-loai-nhan={loai}>
            <p className="text-[22px] font-black leading-snug">{chu(`L_${loai}`)}</p>
            <p className="mt-1 text-[18px] font-semibold leading-snug">{chu(`Y_${loai}`)}{kq.loaiNhanMacDinh ? ` ${chu('MAC_DINH')}` : ''}</p>
          </div>
          {canhBao.length > 0 && <div className="rounded-[18px] border-2 border-[#8b0000] p-4"><p className={TO}>{chu('CAN_XEM')}</p>{gach(canhBao)}</div>}
          <dl className="flex flex-col gap-3">
            <Dong ten={chu('NGAN_HANG')}>{kq.nganHang ?? '—'}</Dong>
            {/* Đủ từng chữ số: cắt giữa là che mất chỗ kẻ gian đổi. */}
            <Dong ten={chu(loai === 'the' ? 'SO_THE' : 'SO_TK')}><span className="tracking-wider">{kq.soTaiKhoan ?? '—'}</span></Dong>
            {kq.tenChuTaiKhoan && <Dong ten={chu('TEN')}>{kq.tenChuTaiKhoan}</Dong>}
            <Dong ten={chu('TIEN')}>{kq.soTienVnd !== null ? `${kq.soTienVnd.toLocaleString(lang === 'en' ? 'en-US' : 'vi-VN')} đ` : chu('CHUA_DIEN')}</Dong>
            {kq.noiDungChuyen && <Dong ten={chu('NOI_DUNG')}>{kq.noiDungChuyen}</Dong>}
          </dl>
          {chuaKiem([chu('CK_NGUOI'), chu('CK_TEN'), ...(kq.chuaKiemCrc ? [chu('CK_TOAN_VEN')] : [])])}
          <button type="button" onClick={hoiCon} data-vai-tro="nut-chinh" className={`${TIM} min-h-[60px]`}><Users size={24} aria-hidden="true" className="shrink-0" />{chu('HOI_CON')}</button>
          {kq.soTaiKhoan && (canhBao.length > 0
            ? <ThanhTruotXacNhan key={chuoi} lang={lang} nhan={chu('CHEP_KEO')} onXong={() => { void chep(); }} />
            : <button type="button" onClick={() => { void chep(); }} className={TRANG}><Copy size={22} aria-hidden="true" className="shrink-0" />{chu('CHEP')}</button>)}
          {bam && (
            <div className="flex flex-col gap-2">
              <button type="button" aria-pressed={trongSo} onClick={datDau} className={TRANG}><Flag size={22} aria-hidden="true" className="shrink-0" />{chu(trongSo ? 'BO_DAU' : 'DANH_DAU')}</button>
              <p className="text-[16px] leading-relaxed text-slate-700">{chu('DAU_O_MAY')}</p>
            </div>
          )}
          {loi && <p role="status" className={`${CHU} font-bold`}>{loi}</p>}
        </section>
      )}

      {kq && kq.loaiQR !== 'vietqr' && (
        <section role="status" className={`${KHUNG} flex flex-col gap-4 p-4`}>
          <div className={`rounded-[18px] p-4 ${laWeb || laLenh ? 'bg-[#8b0000] text-white' : 'bg-[#ede9fe] text-[#2e1065]'}`}>
            <p className="text-[22px] font-black leading-snug">{chu(laWeb ? 'LINK_TIEU_DE' : laLenh ? 'LENH_TIEU_DE' : 'KHAC_TIEU_DE')}</p>
            <p className="mt-1 text-[18px] font-semibold leading-snug">{chu(laWeb ? 'LINK_Y' : laLenh ? 'LENH_Y' : 'KHAC_Y')}</p>
          </div>
          {/* Chữ thường, không phải thẻ <a>: chạm vào không mở gì. */}
          <dl><Dong ten={chu('CHU_TRONG_MA')}><span className="text-[18px] font-bold">{chuoi.slice(0, 600)}</span></Dong></dl>
          {kq.canhBaoNoiDung.length > 0 && <div className="rounded-[18px] border-2 border-[#8b0000] p-4"><p className={TO}>{chu('CAN_XEM')}</p>{gach(kq.canhBaoNoiDung)}</div>}
          {chuaKiem([chu(laWeb || laLenh ? 'CK_TRANG' : 'CK_NGUOI')])}
        </section>
      )}

      {kq && <>{kiemKy}<button type="button" onClick={() => { setChuoi(''); setDan(''); setTt(null); }} className={TRANG}><QrCode size={22} aria-hidden="true" className="shrink-0" />{chu('QUET_KHAC')}</button></>}

      {cuaMo && (
        <section className={`${KHUNG} flex flex-col gap-3 p-4`}>
          <h2 className={TO}>{chu(may.docDuoc ? 'MAY_TIEU_DE' : 'MAY_KHONG_DOC')}</h2>
          {may.goLoiUsb && <><p className={CHU}>{chu('MAY_ADB')}</p><p className={CHU}>{chu('MAY_NGAN_HANG')}</p></>}
          {may.nhaPhatTrien && <p className={CHU}>{chu('MAY_NPT')}</p>}
          <button type="button" onClick={() => { void moCaiDatNguonLa(); }} className={TRANG}><Settings size={22} aria-hidden="true" className="shrink-0" />{chu('MAY_NGUON_LA')}</button>
        </section>
      )}
    </main>
  );
}
