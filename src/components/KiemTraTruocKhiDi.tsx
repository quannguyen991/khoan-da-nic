import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ShieldAlert,
  FileSearch,
  Camera,
  Phone,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import type { ViewState } from '../App';
import {
  NHAN,
  MAU_NHAN,
  CHUA_KIEM,
  SHIELD_CHUA_KIEM,
  SHIELD_UI,
  MA_LY_DO,
  MA_TAI_KHOAN,
  tra,
  traNhieu,
  type Lang,
} from '../catalog';
import { api } from '../api-goc';
import { ocrAnhTaiMay } from '../native';
import { ghiKetQua } from '../lib/ket-qua-can-thiep';

type TabKiemTra = 'truoc_khi_di' | 'soi_hop_dong';
type LoaiSuKien = 'di_hoi_thao' | 'di_gap' | 'ra_ngan_hang';
type CauTraLoiBaTrangThai = boolean | null;

export const KHOA_LUU_NHAC = 'khoan_da_nhac_truoc_khi_di';
export const NHAC_THAY_DOI_EVENT = 'khoan-da-nhac-thay-doi';
const GIOI_HAN_ANH_BYTES = 5 * 1024 * 1024;

export interface NhacLuuCucBo {
  fireAt: number;
  phut: number;
  loaiSuKien: LoaiSuKien;
  coThongBao: boolean;
}

interface KetQuaKiemTraDi {
  nhan: 'CAO' | 'NGHI_NGO' | 'CHUA_THAY';
  canThiep?: string | null;
  maLyDo: string[];
  chuaKiem: string[];
  cauHoiXacMinh: string[];
  tomTat?: string;
  nhacKiemTraPhut: number | null;
}

interface DauHieuHopDong {
  ma: string;
  cumKhop?: string;
  cauHoiChoLuatSuHoacGiaDinh: string;
}

export function docNhacDaLuu(): NhacLuuCucBo | null {
  try {
    const raw = localStorage.getItem(KHOA_LUU_NHAC);
    if (!raw) return null;
    const obj = JSON.parse(raw) as Partial<NhacLuuCucBo> | null;
    if (
      !obj
      || typeof obj.fireAt !== 'number'
      || !Number.isFinite(obj.fireAt)
      || typeof obj.phut !== 'number'
      || !Number.isFinite(obj.phut)
    ) {
      return null;
    }
    return {
      fireAt: obj.fireAt,
      phut: obj.phut,
      loaiSuKien: obj.loaiSuKien === 'di_gap' || obj.loaiSuKien === 'ra_ngan_hang' ? obj.loaiSuKien : 'di_hoi_thao',
      coThongBao: obj.coThongBao === true,
    };
  } catch {
    return null;
  }
}

export function luuNhac(muc: NhacLuuCucBo | null): void {
  try {
    if (!muc) {
      localStorage.removeItem(KHOA_LUU_NHAC);
    } else {
      localStorage.setItem(KHOA_LUU_NHAC, JSON.stringify(muc));
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(NHAC_THAY_DOI_EVENT));
    }
  } catch {
    // Không sập UI nếu storage bị khóa
  }
}

function giaiThichChuaKiem(ma: string, lang: Lang): string {
  return (
    tra(CHUA_KIEM, ma, lang)
    ?? tra(SHIELD_CHUA_KIEM, ma, lang)
    ?? tra(SHIELD_CHUA_KIEM, 'co_phan_chua_kiem_duoc', lang)
    ?? ''
  );
}

export function KiemTraTruocKhiDi({
  setView,
  t,
  lang,
  onCallFamily,
}: {
  setView: (v: ViewState) => void;
  t: (s: string) => string;
  lang: Lang;
  onCallFamily?: () => void;
}) {
  const [tab, setTab] = useState<TabKiemTra>('truoc_khi_di');
  const [loaiSuKien, setLoaiSuKien] = useState<LoaiSuKien>('di_hoi_thao');
  const [giuBiMat, setGiuBiMat] = useState<CauTraLoiBaTrangThai>(null);
  const [coXeDonNoiKin, setCoXeDonNoiKin] = useState<CauTraLoiBaTrangThai>(null);
  const [mangTienGiayTo, setMangTienGiayTo] = useState<CauTraLoiBaTrangThai>(null);
  const [biThucEp, setBiThucEp] = useState<CauTraLoiBaTrangThai>(null);
  const [nhacPhut, setNhacPhut] = useState<number | null>(null);
  const [dangKiem, setDangKiem] = useState(false);
  const [kqDi, setKqDi] = useState<KetQuaKiemTraDi | null>(null);
  const [nhacTrangThai, setNhacTrangThai] = useState<NhacLuuCucBo | null>(() => docNhacDaLuu());

  // Soi hợp đồng giấy
  const [vanBanHopDong, setVanBanHopDong] = useState('');
  const [anhHopDong, setAnhHopDong] = useState<string | null>(null);
  const [loiAnh, setLoiAnh] = useState<string | null>(null);
  const [dangSoi, setDangSoi] = useState(false);
  const [ketQuaHopDong, setKetQuaHopDong] = useState<{
    dauHieu: DauHieuHopDong[];
    chuaKiem: string[];
    nhan: 'CAO' | 'NGHI_NGO' | 'CHUA_THAY';
    canThiep?: string | null;
    maLyDo: string[];
    aiDaChay: boolean;
    tuyenBoGioiHan?: string;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const dongBo = () => {
      setNhacTrangThai(docNhacDaLuu());
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === KHOA_LUU_NHAC) dongBo();
    };
    window.addEventListener(NHAC_THAY_DOI_EVENT, dongBo);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(NHAC_THAY_DOI_EVENT, dongBo);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const huyNhac = () => {
    luuNhac(null);
    setNhacTrangThai(null);
  };

  const datLichNhac = async (phut: number | null) => {
    if (!phut) {
      huyNhac();
      return;
    }
    let coThongBao = false;
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        coThongBao = true;
      } else if (Notification.permission === 'default') {
        try {
          const perm = await Notification.requestPermission();
          coThongBao = perm === 'granted';
        } catch {
          coThongBao = false;
        }
      }
    }
    const muc: NhacLuuCucBo = {
      fireAt: Date.now() + phut * 60_000,
      phut,
      loaiSuKien,
      coThongBao,
    };
    luuNhac(muc);
    setNhacTrangThai(muc);
  };

  const kiemTraTruocKhiDi = async () => {
    setDangKiem(true);
    const traLoiGui: Record<string, boolean> = {};
    if (giuBiMat !== null) traLoiGui.khong_noi_voi_gia_dinh = giuBiMat;
    if (coXeDonNoiKin !== null) traLoiGui.co_xe_don_hoac_noi_kin = coXeDonNoiKin;
    if (mangTienGiayTo !== null) traLoiGui.mang_tien_hoac_ky_giay_to = mangTienGiayTo;
    if (biThucEp !== null) traLoiGui.bi_thuc_ep_trong_ngay = biThucEp;

    const soDaTraLoi = Object.keys(traLoiGui).length;

    try {
      const res = await fetch(api('/api/shield/kiem-tra-truoc-khi-di'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loaiSuKien,
          traLoi: traLoiGui,
          ...(nhacPhut ? { henKiemTraSauPhut: nhacPhut } : {}),
          lang,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        if (d && (d.nhan === 'CAO' || d.nhan === 'NGHI_NGO' || d.nhan === 'CHUA_THAY')) {
          const dsCauHoi = Array.isArray(d.cauHoiXacMinh)
            ? d.cauHoiXacMinh
              .map((q: unknown) => (typeof q === 'string'
                ? q
                : (q && typeof q === 'object' && typeof (q as { cauHoi?: unknown }).cauHoi === 'string'
                  ? (q as { cauHoi: string }).cauHoi
                  : '')))
              .filter(Boolean)
            : [];
          const dsChuaKiem = Array.isArray(d.chuaKiem) ? [...d.chuaKiem] : [];
          if (!dsChuaKiem.includes('chua_xac_minh_don_vi_tochuc')) {
            dsChuaKiem.push('chua_xac_minh_don_vi_tochuc');
          }
          setKqDi({
            nhan: d.nhan,
            canThiep: typeof d.canThiep === 'string' ? d.canThiep : null,
            maLyDo: Array.isArray(d.maLyDo) ? d.maLyDo : [],
            chuaKiem: dsChuaKiem,
            cauHoiXacMinh: dsCauHoi,
            tomTat: typeof d.tomTat === 'string' ? d.tomTat : undefined,
            nhacKiemTraPhut: nhacPhut,
          });
          await datLichNhac(nhacPhut);
          return;
        }
      }
    } catch {
      // Mất mạng hoặc lỗi máy chủ -> sàn §4.2 & §4.3: không chấm điểm thay bộ luật
    } finally {
      setDangKiem(false);
    }

    const chuaKiemOffline = ['khong_ket_noi_may_chu', 'chua_xac_minh_don_vi_tochuc', 'ai_khong_chay'];
    if (soDaTraLoi < 4) chuaKiemOffline.push('chua_tra_loi_du_bon_cau_hoi');
    setKqDi({
      nhan: 'NGHI_NGO',
      canThiep: 'VERIFY_PATH',
      maLyDo: [],
      chuaKiem: chuaKiemOffline,
      cauHoiXacMinh: [t('Bác hãy hỏi người thân hoặc con cháu xem cùng trước khi đi.')],
      tomTat: t('Chưa kết nối được máy chủ; Khoan Đã giữ mức Nghi ngờ để bác kiểm tra lại với người thân.'),
      nhacKiemTraPhut: nhacPhut,
    });
    await datLichNhac(nhacPhut);
  };

  const chonAnhHopDong = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > GIOI_HAN_ANH_BYTES) {
      setLoiAnh(tra(MA_TAI_KHOAN, 'FILE_TOO_LARGE', lang) ?? '');
      setAnhHopDong(null);
      e.target.value = '';
      return;
    }
    setLoiAnh(null);
    const reader = new FileReader();
    reader.onloadend = () => {
      setAnhHopDong(typeof reader.result === 'string' ? reader.result : null);
    };
    reader.readAsDataURL(file);
  };

  const soiHopDong = async () => {
    setDangSoi(true);
    setLoiAnh(null);
    const text = vanBanHopDong.trim();
    const dauHieu: DauHieuHopDong[] = [];
    const chuaKiem: string[] = [];
    const maLyDoTong: string[] = [];
    let aiDaChay = false;
    let nhan: 'CAO' | 'NGHI_NGO' | 'CHUA_THAY' = 'NGHI_NGO';
    let coKetQuaHopLe = false;
    let canThiep: string | null = 'VERIFY_PATH';
    let tuyenBoGioiHan: string | undefined;

    const bac = (n: 'CAO' | 'NGHI_NGO' | 'CHUA_THAY') => (n === 'CAO' ? 2 : n === 'NGHI_NGO' ? 1 : 0);

    let ocrText = '';
    let analyzeFailed = false;
    let analyzeOcrUnreadable = false;
    let analyzeSignals: string[] = [];

    try {
      if (anhHopDong) {
        try {
          const localOcr = await ocrAnhTaiMay(anhHopDong);
          if (localOcr?.docDuoc && localOcr.vanBan?.trim()) {
            ocrText = localOcr.vanBan.trim().slice(0, 5000);
          }
        } catch {
          // Tiếp tục gọi /api/analyze trên máy chủ
        }

        try {
          const vanBanKem = [text, ocrText].filter(Boolean).join('\n').slice(0, 5000);
          const resImg = await fetch(api('/api/analyze'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              anh: anhHopDong,
              ...(vanBanKem ? { vanBan: vanBanKem } : {}),
            }),
          });
          if (!resImg.ok) {
            analyzeFailed = true;
          } else {
            const dImg = await resImg.json();
            coKetQuaHopLe = true;
            if (typeof dImg?.ocrText === 'string' && dImg.ocrText.trim() && !ocrText) {
              ocrText = dImg.ocrText.trim().slice(0, 5000);
            }
            if (dImg?.nhan === 'CAO' || dImg?.nhan === 'NGHI_NGO' || dImg?.nhan === 'CHUA_THAY') {
              nhan = dImg.nhan;
            }
            if (typeof dImg?.canThiep === 'string') {
              canThiep = dImg.canThiep;
            }
            if (dImg?.aiDaChay === true) aiDaChay = true;
            if (Array.isArray(dImg?.maLyDo)) {
              analyzeSignals = dImg.maLyDo.filter((m: unknown): m is string => typeof m === 'string');
              for (const m of analyzeSignals) {
                if (!maLyDoTong.includes(m)) maLyDoTong.push(m);
              }
            }
            if (Array.isArray(dImg?.chuaKiem)) {
              for (const c of dImg.chuaKiem) {
                if (typeof c === 'string' && !chuaKiem.includes(c)) chuaKiem.push(c);
              }
              if (dImg.chuaKiem.includes('khong_doc_duoc_anh')) {
                analyzeOcrUnreadable = true;
              }
            }
          }
        } catch {
          analyzeFailed = true;
        }
      }

      const ocrFailedForContract = Boolean(
        anhHopDong && !text && !ocrText && (analyzeFailed || analyzeOcrUnreadable),
      );

      try {
        const res = await fetch(api('/api/shield/kiem-tra-hop-dong'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            vanBan: text,
            ...(ocrText ? { ocrText } : {}),
            ...(analyzeSignals.length > 0 ? { tinHieuPhanTichAnh: analyzeSignals } : {}),
            ocrFailed: ocrFailedForContract,
            daPhanTichAnh: Boolean(anhHopDong && !analyzeFailed && !analyzeOcrUnreadable),
            loaiGiayTo: 'hop_dong',
            lang,
          }),
        });
        if (!res.ok) {
          if (!chuaKiem.includes('khong_ket_noi_may_chu')) chuaKiem.push('khong_ket_noi_may_chu');
          if (!coKetQuaHopLe || nhan === 'CHUA_THAY') nhan = 'NGHI_NGO';
        } else {
          const d = await res.json();
          if (d && typeof d === 'object') {
            if (Array.isArray(d.chuaKiem)) {
              for (const c of d.chuaKiem) {
                if (typeof c === 'string') {
                  if (c === 'ai_khong_chay' && aiDaChay) continue;
                  if (!chuaKiem.includes(c)) chuaKiem.push(c);
                }
              }
            }
            if (Array.isArray(d.maLyDo)) {
              for (const m of d.maLyDo) {
                if (typeof m === 'string' && !maLyDoTong.includes(m)) maLyDoTong.push(m);
              }
            }
            if (d.nhan === 'CAO' || d.nhan === 'NGHI_NGO' || d.nhan === 'CHUA_THAY') {
              if (!coKetQuaHopLe || bac(d.nhan) > bac(nhan)) {
                nhan = d.nhan;
              }
              coKetQuaHopLe = true;
            }
            if (typeof d.canThiep === 'string') {
              canThiep = d.canThiep;
            }
            if (Array.isArray(d.cauHoiChoGiaDinhLuatSu)) {
              for (const item of d.cauHoiChoGiaDinhLuatSu) {
                if (item && typeof item.cauHoi === 'string' && !dauHieu.some((x) => x.ma === item.ma)) {
                  const moTa = Array.isArray(d.dieuKhoanBay)
                    ? d.dieuKhoanBay.find((b: { ma?: string; moTa?: string }) => b.ma === item.ma)?.moTa
                    : null;
                  dauHieu.push({
                    ma: String(item.ma || 'CAU_HOI_PHAP_LY'),
                    ...(typeof moTa === 'string' && moTa.trim() ? { cumKhop: moTa.trim() } : {}),
                    cauHoiChoLuatSuHoacGiaDinh: item.cauHoi,
                  });
                }
              }
            }
            if (typeof d.tuyenBoGioiHan === 'string') tuyenBoGioiHan = d.tuyenBoGioiHan;
            if (d.aiDaChay === true) aiDaChay = true;
          }
        }
      } catch {
        if (!chuaKiem.includes('khong_ket_noi_may_chu')) chuaKiem.push('khong_ket_noi_may_chu');
        if (!coKetQuaHopLe || nhan === 'CHUA_THAY') nhan = 'NGHI_NGO';
      }
    } finally {
      setDangSoi(false);
    }

    if (analyzeFailed && !chuaKiem.includes('khong_ket_noi_may_chu')) {
      chuaKiem.push('khong_ket_noi_may_chu');
    }

    // Gắn nhãn đọc được từ ảnh nếu /api/analyze trả về tín hiệu mà bảng hợp đồng chưa liệt kê
    if (analyzeSignals.length > 0) {
      const tenTinHieu = traNhieu(MA_LY_DO, analyzeSignals, lang);
      for (let i = 0; i < analyzeSignals.length; i += 1) {
        const ma = analyzeSignals[i];
        if (!ma) continue;
        const moTaSignal = tra(MA_LY_DO, ma, lang);
        if (moTaSignal && !dauHieu.some((x) => x.ma === ma)) {
          dauHieu.push({
            ma,
            cauHoiChoLuatSuHoacGiaDinh: moTaSignal,
          });
        }
      }
      if (tenTinHieu.length > 0 && dauHieu.length === 0) {
        dauHieu.push({
          ma: 'TIN_HIEU_TU_ANH',
          cauHoiChoLuatSuHoacGiaDinh: tenTinHieu.join('; '),
        });
      }
    }

    if (!coKetQuaHopLe && nhan === 'CHUA_THAY') {
      nhan = 'NGHI_NGO';
    }
    if (!aiDaChay && !chuaKiem.includes('ai_khong_chay')) {
      chuaKiem.push('ai_khong_chay');
    }

    setKetQuaHopDong({
      dauHieu,
      chuaKiem,
      nhan,
      canThiep,
      maLyDo: maLyDoTong,
      aiDaChay,
      tuyenBoGioiHan,
    });
  };

  const tabBtn = (chon: boolean) =>
    `flex-1 min-h-[52px] rounded-2xl border-2 px-3 py-2 text-[15px] font-black leading-snug transition-colors ${
      chon
        ? 'bg-[#1e1b4b] text-white border-[#1e1b4b]'
        : 'bg-white text-[#1e1b4b] border-[#2e1065]'
    }`;

  const chipBtn = (chon: boolean) =>
    `min-h-[52px] rounded-2xl border-2 px-3 py-2 text-[15px] font-bold leading-snug text-left ${
      chon
        ? 'bg-[#6d28d9] text-white border-[#2e1065]'
        : 'bg-white text-[#1e1b4b] border-slate-400'
    }`;

  const mauNhan = kqDi ? (MAU_NHAN[kqDi.nhan] ?? MAU_NHAN.NGHI_NGO) : null;
  const mauHd = ketQuaHopDong ? (MAU_NHAN[ketQuaHopDong.nhan] ?? MAU_NHAN.NGHI_NGO) : null;

  return (
    <main className="p-4 pb-28 max-w-xl mx-auto text-[#1e1b4b]">
      <button
        type="button"
        onClick={() => setView('home')}
        className="min-h-[52px] min-w-[52px] flex items-center gap-1 text-[#1e1b4b] font-bold text-[15px]"
      >
        <ChevronLeft size={22} aria-hidden="true" />
        {t('Quay lại')}
      </button>

      <h1 className="text-[24px] font-black text-[#1e1b4b] mt-2 leading-snug">
        {t('Kiểm tra trước khi đi & Soi hợp đồng')}
      </h1>
      <p className="text-[15px] text-slate-700 leading-relaxed mt-1 mb-4">
        {t('Dành vài chục giây rà soát trước khi đi gặp, dự hội thảo, ra ngân hàng hoặc ký giấy tờ.')}
      </p>

      {nhacTrangThai && (
        <div role="status" className="rounded-[22px] bg-white border-2 border-[#2e1065] p-4 mb-4 text-[#1e1b4b] flex flex-col gap-2">
          <p className="text-[14px] font-bold flex items-start gap-2 leading-snug">
            <CheckCircle2 size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {`${tra(SHIELD_UI, 'NHAC_DANG_CHO', lang)} ${new Date(nhacTrangThai.fireAt).toLocaleTimeString(lang === 'en' ? 'en-US' : 'vi-VN', { hour: '2-digit', minute: '2-digit' })} (${nhacTrangThai.phut} ${t('phút')}). ${tra(SHIELD_UI, 'NHAC_MO_APP', lang)}`}
              {!nhacTrangThai.coThongBao && ` ${t('Gợi ý: đặt chuông điện thoại sau')} ${nhacTrangThai.phut} ${t('phút')} (${t('máy chưa bật thông báo nền')}).`}
            </span>
          </p>
          <button
            type="button"
            onClick={huyNhac}
            className="min-h-[52px] rounded-xl bg-white border border-slate-500 text-[#1e1b4b] font-bold text-[14px] px-3"
          >
            {t('Hủy nhắc')}
          </button>
        </div>
      )}

      <div role="tablist" aria-label={t('Chọn chế độ kiểm tra')} className="flex gap-2 mb-4">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'truoc_khi_di'}
          onClick={() => setTab('truoc_khi_di')}
          className={tabBtn(tab === 'truoc_khi_di')}
        >
          {t('Trước khi đi gặp')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'soi_hop_dong'}
          onClick={() => setTab('soi_hop_dong')}
          className={tabBtn(tab === 'soi_hop_dong')}
        >
          {t('Soi hợp đồng giấy')}
        </button>
      </div>

      {tab === 'truoc_khi_di' && (
        <div className="flex flex-col gap-3">
          <div className="rounded-[22px] bg-white border-2 border-[#2e1065] shadow-[3px_3px_0_#2e1065] p-4">
            <p className="text-[16px] font-black text-[#1e1b4b] mb-2">{t('Bác sắp đi đâu?')}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                aria-pressed={loaiSuKien === 'di_hoi_thao'}
                onClick={() => setLoaiSuKien('di_hoi_thao')}
                className={chipBtn(loaiSuKien === 'di_hoi_thao')}
              >
                {t('Hội thảo / nhận quà')}
              </button>
              <button
                type="button"
                aria-pressed={loaiSuKien === 'di_gap'}
                onClick={() => setLoaiSuKien('di_gap')}
                className={chipBtn(loaiSuKien === 'di_gap')}
              >
                {t('Gặp người mới quen')}
              </button>
              <button
                type="button"
                aria-pressed={loaiSuKien === 'ra_ngan_hang'}
                onClick={() => setLoaiSuKien('ra_ngan_hang')}
                className={chipBtn(loaiSuKien === 'ra_ngan_hang')}
              >
                {t('Ra ngân hàng')}
              </button>
            </div>
          </div>

          <div className="rounded-[22px] bg-white border-2 border-[#2e1065] shadow-[3px_3px_0_#2e1065] p-4 flex flex-col gap-3">
            <p className="text-[16px] font-black text-[#1e1b4b]">{t('Bốn câu hỏi kiểm tra nhanh')}</p>

            {[
              { id: 'q1', gt: giuBiMat, dat: setGiuBiMat, nhan: t('Có dặn giữ bí mật, không kể với con cháu?') },
              { id: 'q2', gt: coXeDonNoiKin, dat: setCoXeDonNoiKin, nhan: t('Người lạ cho xe đón hoặc hẹn hội thảo tặng quà / nơi kín?') },
              { id: 'q3', gt: mangTienGiayTo, dat: setMangTienGiayTo, nhan: t('Có bảo mang theo tiền mặt, thẻ ngân hàng hoặc CCCD gốc?') },
              { id: 'q4', gt: biThucEp, dat: setBiThucEp, nhan: t('Có thúc phải đi ngay hoặc quyết định trong ngày hôm nay?') },
            ].map((cau) => (
              <div
                key={cau.id}
                className="flex flex-col gap-2 p-3 rounded-2xl border border-slate-300"
              >
                <p className="text-[15px] font-bold text-[#1e1b4b] leading-snug">{cau.nhan}</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    aria-pressed={cau.gt === true}
                    onClick={() => cau.dat((prev) => (prev === true ? null : true))}
                    className={`flex-1 min-h-[52px] rounded-xl border-2 px-3 font-black text-[15px] ${
                      cau.gt === true
                        ? 'bg-[#6d28d9] text-white border-[#2e1065]'
                        : 'bg-white text-[#1e1b4b] border-slate-400'
                    }`}
                  >
                    {t('Có')}
                  </button>
                  <button
                    type="button"
                    aria-pressed={cau.gt === false}
                    onClick={() => cau.dat((prev) => (prev === false ? null : false))}
                    className={`flex-1 min-h-[52px] rounded-xl border-2 px-3 font-black text-[15px] ${
                      cau.gt === false
                        ? 'bg-[#1e1b4b] text-white border-[#1e1b4b]'
                        : 'bg-white text-[#1e1b4b] border-slate-400'
                    }`}
                  >
                    {t('Không')}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-[22px] bg-white border-2 border-[#2e1065] shadow-[3px_3px_0_#2e1065] p-4">
            <p className="text-[15px] font-black text-[#1e1b4b] flex items-center gap-2 mb-2">
              <Clock size={18} aria-hidden="true" />
              {t('Đặt mốc tự nhắc hỏi thăm (tuỳ chọn)')}
            </p>
            <div className="flex flex-wrap gap-2">
              {[null, 30, 60, 120].map((m) => (
                <button
                  key={String(m)}
                  type="button"
                  aria-pressed={nhacPhut === m}
                  onClick={() => setNhacPhut(m)}
                  className={chipBtn(nhacPhut === m)}
                >
                  {m === null ? t('Không đặt nhắc') : `${m} ${t('phút')}`}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            data-vai-tro="nut-chinh"
            disabled={dangKiem}
            onClick={() => { void kiemTraTruocKhiDi(); }}
            className="w-full min-h-[56px] rounded-[18px] bg-[#1e1b4b] text-white font-black text-[17px] px-4 flex items-center justify-center gap-2"
          >
            <ShieldAlert size={20} aria-hidden="true" />
            {dangKiem ? t('Đang kiểm tra…') : t('Xem mức cần lưu ý')}
          </button>

          {kqDi && mauNhan && (
            <section
              aria-live="polite"
              className="rounded-[22px] border-2 p-4 flex flex-col gap-3"
              style={{
                backgroundColor: mauNhan.nen,
                borderColor: mauNhan.vien,
                color: mauNhan.chu,
              }}
            >
              <div className="flex items-center gap-2">
                <AlertTriangle size={24} aria-hidden="true" />
                <p className="text-[22px] font-black leading-snug">
                  {tra(NHAN, kqDi.nhan, lang)}
                </p>
              </div>

              {kqDi.tomTat && (
                <p className="text-[15px] font-semibold leading-relaxed text-[#1e1b4b]">
                  {kqDi.tomTat}
                </p>
              )}

              {kqDi.chuaKiem.length > 0 && (
                <div className="rounded-2xl bg-white/95 border border-slate-400 p-3 text-[#1e1b4b]">
                  <p className="text-[18px] font-black leading-snug mb-1">
                    {t('Những thứ chưa kiểm được')}
                  </p>
                  <ul className="list-disc pl-5 text-[22px] font-bold leading-snug flex flex-col gap-1">
                    {kqDi.chuaKiem.map((c) => (
                      <li key={c}>{giaiThichChuaKiem(c, lang)}</li>
                    ))}
                  </ul>
                </div>
              )}

              {kqDi.cauHoiXacMinh.length > 0 && (
                <div className="rounded-2xl bg-white/90 border border-slate-300 p-3 text-[#1e1b4b]">
                  <p className="text-[15px] font-black mb-1">{t('Câu hỏi nên hỏi người thân trước khi đi')}</p>
                  <ul className="list-disc pl-5 text-[15px] leading-relaxed">
                    {kqDi.cauHoiXacMinh.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => (onCallFamily ? onCallFamily() : setView('family'))}
                  className="flex-1 min-h-[56px] rounded-[18px] bg-[#1e1b4b] text-white font-black text-[16px] px-3 flex items-center justify-center gap-2"
                >
                  <Phone size={18} aria-hidden="true" />
                  {t('Gọi người thân')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    ghiKetQua({
                      canThiep: kqDi.canThiep,
                      nhan: kqDi.nhan,
                      maLyDo: kqDi.maLyDo,
                      hanhDong: 'toi_on',
                    });
                    setKqDi(null);
                  }}
                  className="flex-1 min-h-[52px] rounded-[18px] bg-white border-2 border-slate-600 text-[#1e1b4b] font-bold text-[15px] px-3"
                >
                  {t('Tôi ổn, không có gì nguy hiểm')}
                </button>
              </div>
            </section>
          )}
        </div>
      )}

      {tab === 'soi_hop_dong' && (
        <div className="flex flex-col gap-3">
          <div className="rounded-[22px] bg-white border-2 border-[#2e1065] shadow-[3px_3px_0_#2e1065] p-4 flex flex-col gap-3">
            <p className="text-[15px] font-bold text-[#1e1b4b] leading-relaxed">
              {t('Chụp hoặc dán đoạn điều khoản trong hợp đồng, phiếu đặt cọc để soi dấu hiệu thường gặp. Khoan Đã chỉ hỗ trợ rà soát, không thay thế ý kiến luật sư.')}
            </p>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              aria-label={t('Chọn ảnh hợp đồng hoặc biên nhận')}
              onChange={chonAnhHopDong}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex-1 min-h-[56px] rounded-[18px] border-2 border-[#2e1065] bg-[#f8f4ff] text-[#1e1b4b] font-black text-[16px] px-4 flex items-center justify-center gap-2"
              >
                <Camera size={20} aria-hidden="true" />
                {anhHopDong ? t('Đã chọn ảnh hợp đồng (bấm để đổi)') : t('Chụp hoặc chọn ảnh hợp đồng')}
              </button>
              {anhHopDong && (
                <button
                  type="button"
                  onClick={() => {
                    setAnhHopDong(null);
                    if (fileRef.current) fileRef.current.value = '';
                  }}
                  className="min-h-[56px] rounded-[18px] border-2 border-slate-400 bg-white text-[#1e1b4b] font-bold text-[15px] px-4"
                >
                  {t('Xóa ảnh')}
                </button>
              )}
            </div>

            {loiAnh && (
              <p role="alert" className="text-[14px] font-bold text-rose-800 leading-snug">
                {loiAnh}
              </p>
            )}

            <label className="block">
              <span className="block text-[15px] font-bold text-[#1e1b4b] mb-1">
                {t('Hoặc gõ / dán đoạn chữ trong hợp đồng')}
              </span>
              <textarea
                rows={5}
                value={vanBanHopDong}
                onChange={(e) => setVanBanHopDong(e.target.value.slice(0, 4000))}
                placeholder={t('Ví dụ: cam kết mua lại bằng miệng, không được hủy ngang, giữ bí mật...')}
                className="w-full rounded-2xl border-2 border-[#2e1065] bg-white p-3 text-[16px] text-[#1e1b4b]"
              />
            </label>

            <button
              type="button"
              data-vai-tro="nut-chinh"
              disabled={dangSoi}
              onClick={() => { void soiHopDong(); }}
              className="w-full min-h-[56px] rounded-[18px] bg-[#1e1b4b] text-white font-black text-[17px] px-4 flex items-center justify-center gap-2"
            >
              <FileSearch size={20} aria-hidden="true" />
              {dangSoi ? t('Đang rà soát…') : t('Soi điều khoản cần hỏi lại')}
            </button>
          </div>

          {ketQuaHopDong && mauHd && (
            <section
              aria-live="polite"
              className="rounded-[22px] border-2 p-4 flex flex-col gap-3"
              style={{
                backgroundColor: mauHd.nen,
                borderColor: mauHd.vien,
                color: mauHd.chu,
              }}
            >
              <p className="text-[22px] font-black leading-snug">
                {tra(NHAN, ketQuaHopDong.nhan, lang)}
              </p>

              {!ketQuaHopDong.aiDaChay && (
                <p className="text-[14px] font-bold">
                  {t('Lượt này không có AI đọc, chỉ rà soát theo bảng điều khoản cố định.')}
                </p>
              )}

              {ketQuaHopDong.chuaKiem.length > 0 && (
                <div className="rounded-2xl bg-white/95 border border-slate-400 p-3 text-[#1e1b4b]">
                  <p className="text-[18px] font-black mb-1">{t('Những thứ chưa kiểm được')}</p>
                  <ul className="list-disc pl-5 text-[22px] font-bold leading-snug flex flex-col gap-1">
                    {ketQuaHopDong.chuaKiem.map((c) => (
                      <li key={c}>{giaiThichChuaKiem(c, lang)}</li>
                    ))}
                  </ul>
                </div>
              )}

              {ketQuaHopDong.dauHieu.length > 0 && (
                <div className="rounded-2xl bg-white/95 border border-slate-300 p-3 text-[#1e1b4b]">
                  <p className="text-[15px] font-black mb-2">{t('Điểm cần hỏi kỹ con cháu hoặc luật sư')}</p>
                  <ul className="flex flex-col gap-2">
                    {ketQuaHopDong.dauHieu.map((dh) => (
                      <li key={dh.ma} className="rounded-xl bg-[#f8f4ff] border border-[#2e1065]/30 p-3 text-[15px] leading-relaxed">
                        {dh.cumKhop && (
                          <span className="block font-black text-[#4c1d95]">“{dh.cumKhop}”</span>
                        )}
                        <span>{dh.cauHoiChoLuatSuHoacGiaDinh}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {ketQuaHopDong.tuyenBoGioiHan && (
                <p className="text-[14px] text-[#1e1b4b] font-semibold leading-relaxed">
                  {ketQuaHopDong.tuyenBoGioiHan}
                </p>
              )}

              <button
                type="button"
                onClick={() => {
                  ghiKetQua({
                    canThiep: ketQuaHopDong.canThiep,
                    nhan: ketQuaHopDong.nhan,
                    maLyDo: ketQuaHopDong.maLyDo,
                    hanhDong: 'toi_on',
                  });
                  setKetQuaHopDong(null);
                }}
                className="w-full min-h-[52px] rounded-[18px] bg-white border-2 border-slate-600 text-[#1e1b4b] font-bold text-[15px]"
              >
                {t('Tôi ổn, đóng lại')}
              </button>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
