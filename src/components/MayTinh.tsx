/**
 * ══════════════ GIAO DIỆN MÁY TÍNH — 28/12/2026 ══════════════
 *
 * Người dùng: "giao diện máy tính phải làm khác biệt hoàn toàn, phải ứng theo máy tính chứ đừng bê
 * nguyên từ điện thoại sang". Nên từ 1024px trở lên:
 *   · mục lục nằm bên trái và luôn ở đó, không phải thanh nổi ở đáy;
 *   · trang chủ là BÀN KIỂM TRA: ô dán lớn, kéo thả ảnh, Ctrl+V dán ảnh, Ctrl+Enter gửi;
 *   · bên phải luôn thấy số người nhà và những lượt vừa kiểm.
 * Bố cục từng màn khác nằm ở `src/may-tinh.css`.
 *
 * ⚠️ KHÔNG CÓ ĐƯỜNG CHẤM RIÊNG. "Kiểm tra ngay" gọi đúng `onAnalyze` mà bản điện thoại gọi (§4.3). Ô chỉ có một đường
 *    link thì mở màn Soi đường link; mức ở đó cũng do `analyze()` của máy chủ ra.
 * ⚠️ §4.4 — sàn 52px / 14px vẫn giữ nguyên trên máy tính: người dùng vẫn là các bác.
 */
import React, { useEffect, useRef, useState } from 'react';
import { XemTep } from './XemTep';
import { chiMotLink } from '../lib/soi-link';
import { docSoi } from '../catalog-soi-link';
import { CHAP_NHAN, docTep, laPdf, laTepNhan } from '../lib/tep-gui';
import {
  ArrowUp, BookOpen, Check, ChevronRight, ClipboardCheck, HeartHandshake, History, Home, Image as ImageIcon, Landmark,
  Mic, Newspaper, PhoneCall, QrCode, ReceiptText, ScanSearch, Settings, ShieldAlert, ShieldCheck, Timer, User, UserPlus, Users, Wrench, X,
} from 'lucide-react';
import { NHAN, SU_THAT_THEO_HO, tra } from '../catalog';
import { KIEU_LUA, O_KIEU_LUA, doc } from '../catalog-huong-dan';
import { TINH_HUONG_THU } from '../data/tinh-huong-thu';
import { COT_PHU, COT_PHU_TEN, docCotPhu } from '../catalog-cot-phu';
import type { Lang } from '../i18n';
import { CAP_CUU, chuTienIch } from '../catalog-tien-ich';
import { tTieuDe } from '../i18n';
import { VuaLenBao } from './VuaLenBao';
import { TheCaiVaoMay } from './CaiVaoMay';
import { chuBanTin } from '../catalog-ban-tin';

/** Màn nào không có mục lục: đang khẩn cấp (§4.6 — bỏ hết điều hướng) hoặc chưa vào app. */
const KHONG_MUC_LUC = new Set(['warning', 'intro', 'login']);
export const coMucLuc = (view: string): boolean => !KHONG_MUC_LUC.has(view);
/** Màn ngắn có cột "Bác nên biết" bên phải, từ 1200px. */
export const coCotPhu = (view: string): boolean => view in COT_PHU;

/** Màn con sáng mục nào ở thanh bên, để người dùng luôn biết mình đang ở đâu. */
const THUOC: Record<string, string> = {
  soi_link: 'home', voice: 'home', tro_ly: 'home', search: 'home', quet_qr: 'home', soi_anh: 'home', kiem_tra_truoc_khi_di: 'home', so_ngan_hang: 'home',
  ho_so_vu_viec: 'history', ho_so_72h_xuat: 'history', ra_da_thu_doan: 'history', theo_doi_72h: 'history',
  add_family: 'family', ghep_con_chau: 'family', mat_khau_gia_dinh: 'family', quy_tac_gia_dinh: 'family', doi_phan_ung: 'family', chia_khoa: 'family', con_cai_giup: 'family', so_tin_cay: 'family', the_nhanh: 'settings',
  cong_dong: 'learn', ban_tin: 'home', the_binh_tinh: 'tien_ich', thu_ky: 'trung_tam_bao_ve', ban_phim: 'trung_tam_bao_ve', thoat_an_toan: 'trung_tam_bao_ve',
  notifications: 'settings', privacy: 'settings', device_data: 'settings', gop_y: 'settings', account: 'profile',
};

type DiToi = (v: any) => void;

export function ThanhMucMayTinh({ view, setView, t, lang, gon, onKhanCap }: {
  view: string;
  setView: DiToi;
  t: (k: string) => string;
  lang: Lang;
  /** "Chế độ siêu đơn giản": bớt mục, giữ bốn việc hay dùng. */
  gon: boolean;
  onKhanCap: () => void;
}) {
  const dang = THUOC[view] ?? view;
  const muc = [
    { id: 'home', Icon: Home, nhan: t('Trang chủ') },
    { id: 'history', Icon: History, nhan: t('Lịch sử') },
    { id: 'family', Icon: Users, nhan: t('Gia đình') },
    ...(gon ? [] : [
      { id: 'learn', Icon: BookOpen, nhan: t('Cẩm nang') },
      { id: 'tien_ich', Icon: Wrench, nhan: t('Việc hằng ngày') },
      { id: 'trung_tam_bao_ve', Icon: ShieldCheck, nhan: t('Trung tâm bảo vệ') },
      { id: 'profile', Icon: User, nhan: t('Hồ sơ') },
    ]),
    { id: 'settings', Icon: Settings, nhan: t('Cài đặt') },
  ];
  return (
    <>
    {coCotPhu(view) && (
      <section className="mt-phu" aria-labelledby="mt-phu-ten">
        <img src="/minh-hoa-1.webp" alt="" draggable={false} />
        <div className="kinh">
          <h2 id="mt-phu-ten">{docCotPhu(COT_PHU_TEN, lang)}</h2>
          <ul>{(COT_PHU[view] ?? []).map((x) => <li key={x.vi}><Check size={20} strokeWidth={2.6} aria-hidden="true" /><span>{docCotPhu(x, lang)}</span></li>)}</ul>
        </div>
      </section>
    )}
    <aside className="mt-ben" aria-label={t('Mục lục')}>
      <button type="button" onClick={() => setView('home')} className="mt-hieu">
        <img src="/logo.webp" alt="" draggable={false} />
        <span>Khoan Đã</span>
      </button>
      <nav className="mt-muc">
        {muc.map(({ id, Icon, nhan }) => (
          <button key={id} type="button" onClick={() => setView(id)} aria-current={dang === id ? 'page' : undefined}>
            <Icon size={22} strokeWidth={2.2} aria-hidden="true" />
            <span>{nhan}</span>
          </button>
        ))}
      </nav>
      <div className="mt-gap">
        <button type="button" onClick={onKhanCap} className="nut-do rounded-[28px]">
          <Timer size={21} aria-hidden="true" /><span>{t('Dừng lại 60 giây')}</span>
        </button>
        <button type="button" onClick={() => setView('cap_cuu_60')} className="nut-trang rounded-[28px] text-[#a11212]">
          <ShieldAlert size={21} aria-hidden="true" /><span>{chuTienIch(CAP_CUU, 'NUT_VAO', lang)}</span>
        </button>
      </div>
    </aside>
    </>
  );
}

interface LuotKiem { id: number; title: string; risk: string; date: string; data?: any }

export function NhaMayTinh({ t, lang, setView, onAnalyze, isAnalyzing, familyMembers, lichSu, onMoLuot, onNoi, anhChoKiem, onDaNhanAnh, onHuongDan, onSoiLink, tren }: {
  t: (k: string) => string;
  lang: Lang;
  setView: DiToi;
  onAnalyze: (vanBan: string, anh?: string | null) => void;
  isAnalyzing: boolean;
  familyMembers: { id: any; name: string; phone?: string; relation?: string }[];
  lichSu: LuotKiem[];
  onMoLuot: (l: any) => void;
  onNoi: () => void;
  anhChoKiem?: string | null;
  onDaNhanAnh?: () => void;
  /** Mở lại hộp hướng dẫn; chỉ vai bác có hộp này. */
  onHuongDan?: () => void;
  /** Trong ô chỉ có một đường link: mở màn soi nhiều phía thay cho màn kết quả tin nhắn. */
  onSoiLink: (link: string) => void;
  /** Dải nhắc 72 giờ, tin đang chờ… — dùng lại đúng khối của bản điện thoại. */
  tren?: React.ReactNode;
}) {
  const [chu, setChu] = useState('');
  const [anh, setAnh] = useState<string | null>(null);
  const [dangKeo, setDangKeo] = useState(false);
  const [loi, setLoi] = useState(false);
  const chonTep = useRef<HTMLInputElement>(null);
  const oChu = useRef<HTMLTextAreaElement>(null);

  // Ảnh từ nút nổi: đặt vào ô xem trước, KHÔNG tự gửi đi.
  useEffect(() => {
    if (!anhChoKiem) return;
    setAnh(anhChoKiem);
    onDaNhanAnh?.();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anhChoKiem]);

  const nhanTep = (tep?: File | null) => {
    if (!laTepNhan(tep)) return false;
    docTep(tep, (s) => { setAnh(s); setLoi(false); });
    return true;
  };

  /*
   * Dán ở BẤT CỨ ĐÂU trên trang chủ, không cần bấm vào ô trước. Đang gõ ở ô khác thì để yên cho ô đó.
   * Dán chỉ điền vào ô, không tự gửi: bác phải thấy mình sắp gửi gì.
   */
  useEffect(() => {
    const khiDan = (e: ClipboardEvent) => {
      const tep = [...(e.clipboardData?.files ?? [])].find(laTepNhan);
      if (tep) { e.preventDefault(); nhanTep(tep); return; }
      const noi = e.target as HTMLElement | null;
      if (noi?.closest?.('input, textarea, [contenteditable]')) return;
      const s = e.clipboardData?.getData('text/plain');
      if (s) { e.preventDefault(); setChu(s); setLoi(false); oChu.current?.focus(); }
    };
    // Thả trượt ra ngoài ô thì trình duyệt mở luôn tấm ảnh và app biến mất; bắt ở đây, vẫn nhận ảnh.
    const khiKeo = (e: DragEvent) => e.preventDefault();
    const khiTha = (e: DragEvent) => { if (!e.defaultPrevented) { e.preventDefault(); nhanTep(e.dataTransfer?.files?.[0]); } };
    window.addEventListener('paste', khiDan);
    window.addEventListener('dragover', khiKeo);
    window.addEventListener('drop', khiTha);
    return () => {
      window.removeEventListener('paste', khiDan);
      window.removeEventListener('dragover', khiKeo);
      window.removeEventListener('drop', khiTha);
    };
  }, []);

  const kiem = () => {
    if (isAnalyzing) return;
    if (!chu.trim() && !anh) { setLoi(true); oChu.current?.focus(); return; }
    const link = anh ? null : chiMotLink(chu);
    if (link) onSoiLink(link); else onAnalyze(chu, anh);
  };

  const dienMau = (tin: string) => {
    setChu(tin);
    setAnh(null);
    setLoi(false);
    oChu.current?.focus({ preventScroll: true });
    oChu.current?.closest('.mt-nha')?.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  const congCu = [
    { id: 'soi_link', Icon: ScanSearch, nhan: docSoi('TIEU_DE', lang) },
    { id: 'quet_qr', Icon: QrCode, nhan: t('Quét mã QR') },
    { id: 'ban_tin', Icon: Newspaper, nhan: chuBanTin('TIEU_DE', lang) },
    { id: 'soi_anh', Icon: ReceiptText, nhan: t('Soi ảnh biên lai') },
    { id: 'kiem_tra_truoc_khi_di', Icon: ClipboardCheck, nhan: t('Kiểm tra trước khi đi') },
    { id: 'so_ngan_hang', Icon: Landmark, nhan: t('Số tổng đài ngân hàng') },
  ];

  return (
    <main className="mt-nha">
      {tren}
      <header className="mt-chao">
        <div>
          <h1>{t('Có gì lạ? Dán vào đây.')}</h1>
          <p>{doc(KIEU_LUA.LOI_CHAO, lang)}</p>
        </div>
        {onHuongDan && (
          <button type="button" onClick={onHuongDan} className="nut-trang rounded-full"><BookOpen size={20} aria-hidden="true" /><span>{doc(KIEU_LUA.CACH_DUNG, lang)}</span></button>
        )}
        <img src="/minh-hoa-1.webp" alt="" draggable={false} />
      </header>

      <div className="mt-ban">
        <div className="mt-trai">
          <section
            className="kinh mt-o"
            data-keo={dangKeo || undefined}
            onDragOver={(e) => { e.preventDefault(); setDangKeo(true); }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDangKeo(false); }}
            onDrop={(e) => {
              e.preventDefault();
              setDangKeo(false);
              if (nhanTep(e.dataTransfer.files?.[0])) return;
              const s = e.dataTransfer.getData('text/plain');
              if (s) { setChu(s); setLoi(false); }
            }}
          >
            <textarea
              ref={oChu}
              autoFocus
              value={chu}
              onChange={(e) => { setChu(e.target.value); setLoi(false); }}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); kiem(); } }}
              placeholder={t('Tin nhắn, đường link, số điện thoại…')}
              aria-label={t('Nội dung cần kiểm tra')}
              aria-invalid={loi || undefined}
            />
            {anh && (
              <div className="mt-anh">
                {laPdf(anh)
                  ? <><XemTep src={anh} alt={t('Tệp PDF')} className="w-14 h-14 rounded-2xl shrink-0" /><b>{t('Tệp PDF đã sẵn sàng')}</b></>
                  : <img src={anh} alt={t('Ảnh sẽ được kiểm tra')} />}
                <button type="button" onClick={() => setAnh(null)} aria-label={t('Bỏ ảnh')} title={t('Bỏ ảnh')} className="nut-trang rounded-full"><X size={20} aria-hidden="true" /></button>
              </div>
            )}
            <div className="mt-viec">
              <input ref={chonTep} type="file" hidden accept={CHAP_NHAN} onChange={(e) => { nhanTep(e.target.files?.[0]); e.target.value = ''; }} />
              <button type="button" onClick={() => chonTep.current?.click()} className="nut-trang rounded-[28px]"><ImageIcon size={21} aria-hidden="true" /><span>{t('Chọn ảnh, PDF')}</span></button>
              <button type="button" onClick={onNoi} className="nut-trang rounded-[28px]"><Mic size={21} aria-hidden="true" /><span>{t('Nói')}</span></button>
              <p role={loi ? 'alert' : undefined} data-loi={loi || undefined}>{loi ? t('Bác dán nội dung hoặc chọn ảnh trước nhé.') : t('Kéo thả vào đây cũng được')}</p>
              <button type="button" onClick={kiem} disabled={isAnalyzing} data-vai-tro="nut-chinh" title="Ctrl + Enter" className="nut-tim rounded-[28px]">
                <ShieldCheck size={22} aria-hidden="true" /><span>{isAnalyzing ? t('Đang kiểm tra...') : t('Kiểm tra ngay')}</span>
              </button>
            </div>
          </section>

          {/* Có mặt cả ở chế độ siêu đơn giản: máy tính thừa chỗ, bỏ đi thì nửa dưới trang trống trơn. */}
          <div className="mt-congcu">
            {congCu.map(({ id, Icon, nhan }) => (
              <button key={id} type="button" onClick={() => setView(id)} className="kinh">
                <span className="giot" aria-hidden="true"><Icon size={23} strokeWidth={2.2} /></span>
                <span>{nhan}</span>
              </button>
            ))}
          </div>
          <TheCaiVaoMay lang={lang} />
        </div>

        <div className="mt-phai">
          <section className="kinh mt-the">
            <h2>{t('Nhà mình')}</h2>
            {familyMembers.slice(0, 3).map((n) => (
              <a key={n.id} href={n.phone ? `tel:${n.phone}` : undefined} className="mt-nguoi">
                <span className="nut-xanh" aria-hidden="true"><PhoneCall size={20} /></span>
                {/* Máy tính thường không gọi được: số phải đọc được để bác bấm trên điện thoại. */}
                <span><b>{n.name}</b><span>{n.phone || t('Chưa có số')}</span></span>
              </a>
            ))}
            {familyMembers.length === 0 && (
              <button type="button" onClick={() => setView('add_family')} className="nut-trang rounded-[28px]"><UserPlus size={21} aria-hidden="true" /><span>{t('Thêm người thân')}</span></button>
            )}
            <button type="button" onClick={() => setView('hoi_nhanh')} className="nut-trang rounded-[28px]"><HeartHandshake size={21} aria-hidden="true" /><span>{t('Đang bị ai gọi?')}</span></button>
          </section>

          <section className="kinh mt-the">
            <h2>{t('Vừa kiểm')}</h2>
            {lichSu.length === 0 && <p>{t('Những lượt bác kiểm sẽ nằm ở đây.')}</p>}
            {lichSu.slice(0, 3).map((l) => (
              <button key={l.id} type="button" onClick={() => onMoLuot(l)} className="mt-luot">
                <span>
                  <b>{tTieuDe(l.title, lang)}</b>
                  {/* §4.1 — nhãn tra từ catalog, không viết tay. */}
                  <span data-muc={l.risk}>{tra(NHAN, l.risk, lang) ?? l.risk}</span>
                </span>
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            ))}
          </section>
        </div>
      </div>

      {/* Kiểu lừa hay gặp: đọc lướt là học được một điều, bấm vào thì điền tin mẫu — KHÔNG tự gửi. */}
      <section className="mt-kieu" aria-labelledby="mt-kieu-ten">
        <header><h2 id="mt-kieu-ten">{doc(KIEU_LUA.TIEU_DE, lang)}</h2><p>{doc(KIEU_LUA.Y, lang)}</p></header>
        <div>
          {O_KIEU_LUA.map(({ ma, ho, ten }) => {
            const tin = TINH_HUONG_THU.find((x) => x.ma === ma)!;
            return (
              <button key={ma} type="button" className="kinh" onClick={() => dienMau(tin.noiDung)}>
                <b>{doc(ten, lang)}</b>
                <q lang="vi"><span>{tin.noiDung}</span></q>
                <span>{SU_THAT_THEO_HO[ho]![lang]}</span>
                <em><ArrowUp size={18} aria-hidden="true" />{doc(KIEU_LUA.THU, lang)}</em>
              </button>
            );
          })}
        </div>
      </section>

      <VuaLenBao t={t} lang={lang} onXemTat={() => setView('ban_tin')} />

      <nav className="mt-lien-ket" aria-label={t('Các trang thông tin')}>
        {([['/gioi-thieu', 'Giới thiệu'], ['/so-lieu', 'Số liệu thật'], ['/tro-giup', 'Trợ giúp'], ['/tinh-trang', 'Tình trạng hệ thống'], ['/dieu-khoan', 'Điều khoản sử dụng'], ['/chinh-sach-rieng-tu.html', 'Quyền riêng tư'], ['/lien-he', 'Liên hệ']] as const).map(([duong, nhan]) => (
          <a key={duong} href={`${duong}?lang=${lang}`} target="_blank" rel="noopener">{t(nhan)}</a>
        ))}
      </nav>
    </main>
  );
}
