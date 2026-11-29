import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Phone, 
  MessageSquare, 
  Sliders, 
  Sparkles, 
  BatteryMedium, 
  Wifi, 
  MapPin, 
  AlertTriangle, 
  Send,
  Smartphone,
  EyeOff,
  Info
} from 'lucide-react';
import { ViewState, NguoiThan } from '../App';
import { api } from '../api-goc';
import {
  dangNhap as dangNhapTaiKhoan, dangKy as dangKyTaiKhoan, type HoSo as HoSoTaiKhoan, docPhien, docVongGhep, nhapMaGhep, LoiTaiKhoan,
  docSuKienBaoDong, baoConDaGoi, type SuKienBaoDong,
  docCanhBaoHaiPhia, ghiHanhDongCanhBaoHaiPhia, type ChiTietCanhBaoHaiPhia,
  docCuocGoiThuKyBoMe, danhDauCuocGoiThuKyBoMe, type CuocGoiThuKyBoMe,
  conNhacBoMe,
} from '../tai-khoan';
import { batNhanCanhBao, dangNhanTrenMayNay, type MaBatNhan } from '../lib/nhan-canh-bao';
import { MA_TAI_KHOAN, THU_KY_UI } from '../catalog';
import { Lang, NHAN, CHUA_KIEM, MA_LY_DO, tra, traNhieu } from '../catalog';
import { ThuTinhHuong } from './ThuTinhHuong';
import { ThanhBenConChau } from './ThanhBenConChau';
import { HuongDanConChau } from './HuongDan';
import { EMERGENCY_NUMBERS } from '../data/so-khan-cap';

/** Hai số của bảng SOS con cháu — id trong danh sách đã duyệt, nhãn qua catalog. */
const SOS_CON_CHAU = [
  { id: 'vn-police', nhan: 'Gọi 113 · Công an' },
  { id: 'vn-spam-scam', nhan: 'Gọi 156 · Báo số lừa đảo' },
] as const;
import { KyChiaKhoa } from './KyChiaKhoa';
import { TraLoiHoiCon } from './TraLoiHoiCon';
import { TheCanhBaoCon } from './TheCanhBaoCon';
import { TrangThaiBaoVeBoMeView } from './TrangThaiBaoVeBoMe';

/*
 * PHẦN 3 (23/9/2026) — CÂU CHO NÚT BẬT NHẬN. Mã → khoá catalog.
 * Câu của thẻ "đang cần" nằm cùng thẻ ở `TheCanhBaoCon.tsx`.
 * ⚠️ §11 — không "đã thấy", "đã đọc", "an toàn"; không buộc tội ai.
 */
const CAU_BAT_NHAN: Record<string, string> = {
  KHONG_HO_TRO: 'Máy hoặc trình duyệt này không nhận được thông báo. Mở Khoan Đã bằng Chrome để bật.',
  CHI_CO_BAN_DUNG: 'Bản chạy thử trên máy tính chưa bật được. Hãy dùng bản web đã đưa lên mạng.',
  // 24/9/2026: bản APK cũng xin quyền thông báo — "cài đặt trình duyệt" sai với APK.
  BI_TU_CHOI: 'Thông báo đang bị chặn. Mở cài đặt của máy hoặc trình duyệt để cho phép.',
  CHUA_CAI_FIREBASE: 'Bản cài này chưa nhận được thông báo. Cài bản Khoan Đã mới nhất rồi bật lại.',
  MAY_CHU_CHUA_CAU_HINH: 'Máy chủ chưa bật gửi cảnh báo.',
  CHUA_DANG_NHAP: 'Anh/chị cần đăng nhập lại.',
  LOI_DANG_KY: 'Chưa bật được. Thử lại sau nhé.',
};

/**
 * Hình dạng §HĐ mà `/api/analyze` trả về. Frontend KHÔNG thêm trường nào, và
 * KHÔNG bao giờ tự đặt `nhan` — trừ `khongGoiDuocMayChu`, vốn không phải một
 * mức rủi ro mà là lời khai "chưa gửi đi kiểm được" (§4.3).
 */
type KetQuaKiem = {
  nhan?: string;
  maLyDo?: string[];
  chuaKiem?: string[];
  aiDaChay?: boolean;
  canThiep?: string;
  khongGoiDuocMayChu?: boolean;
};

type GuardianEvent = {
  id: number;
  title: string;
  detail: string;
  time: string;
  kind: 'scan' | 'warning' | 'connection';
};

// --- Guardian Intro (Role selection & Setup) ---
export function GuardianIntroView({ 
  setView, 
  setUserRole,
  t
}: { 
  setView: (v: ViewState) => void; 
  setUserRole?: (role: 'elder' | 'guardian') => void;
  /*
   * ⚠️ BẮT BUỘC, KHÔNG PHẢI TUỲ CHỌN.
   * Khi khai `t?:`, component rơi về `(k) => k` nếu thiếu — mà khoá trong dự án
   * này LÀ tiếng Việt. Nên quên truyền `t` không gây lỗi, không cảnh báo, và
   * bản tiếng Việt chạy đúng y như cũ. Đo 20/8/2026: cả màn giới thiệu vai
   * người con hiện tiếng Việt trong khi phần còn lại của app đã sang tiếng Anh.
   * Bỏ dấu `?` để trình biên dịch bắt — rẻ hơn mọi hàng rào test.
   */
  t: (key: string) => string;
}) {
  const tr = (k: string) => (t ? t(k) : k);

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      className="flex-1 flex flex-col items-center justify-center w-full px-6 py-12 max-w-4xl mx-auto text-center"
    >
      <div className="w-16 h-16 bg-gradient-to-br from-sky-500 to-blue-600 rounded-2xl flex items-center justify-center mb-5 shadow-lg shadow-sky-500/20 text-white">
        <ShieldCheck size={36} />
      </div>

      <span className="text-[14px] font-bold uppercase tracking-wider text-sky-700 bg-sky-100 border border-sky-200 px-3 py-1 rounded-full mb-3">
        {tr("Bảng điều khiển cho con cháu")}
      </span>

      <h1 className="text-3xl sm:text-4xl font-black text-slate-900 mb-3 tracking-tight">
        Khoan Đã <span className="text-sky-600">Guardian</span>
      </h1>

      <p className="text-slate-600 text-sm sm:text-base max-w-lg mb-8 leading-relaxed">
        {tr("Chỗ để con cháu theo sát bố mẹ từ xa: nhận cảnh báo lừa đảo sớm và nhắc trước khi bố mẹ bắt máy số lạ. Khoan Đã không chặn cuộc gọi.")}
      </p>

      <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-sm">
        <button
          onClick={() => {
            if (setUserRole) setUserRole('guardian');
            setView('guardian');
          }}
          className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3.5 px-6 rounded-2xl font-bold text-sm shadow-md flex items-center justify-center gap-2 active:scale-95 transition-all"
        >
          <ShieldCheck size={18} className="text-sky-400" />
          {tr("Vào Dashboard ngay")}
        </button>

        <button
          onClick={() => {
            if (setUserRole) setUserRole('elder');
            setView('home');
          }}
 className="w-full bg-white hover:bg-slate-50 text-purple-700 border-2 border-[#2e1065] shadow-[3px_3px_0_#2e1065] py-3.5 px-6 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all"
        >
          <Smartphone size={18} />
          {tr("Chuyển sang vai Bác (Người già)")}
        </button>
      </div>
    </motion.div>
  );
}

// --- Guardian Auth View ---
export function GuardianAuthView({ 
  setView, 
  onDangNhapXong,
  setUserRole,
  t
}: { 
  setView: (v: ViewState) => void; 
  /** Gọi khi máy chủ đã công nhận phiên. `null` nghĩa là chưa đăng nhập. */
  onDangNhapXong: (hs: HoSoTaiKhoan | null) => void;
  setUserRole?: (role: 'elder' | 'guardian') => void;
  t: (key: string) => string;
}) {
  const [phone, setPhone] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [ten, setTen] = useState('');
  /*
   * 27/11/2026 — màn này từng CHỈ có đăng nhập. Người con mới cài app, chọn vai
   * "Con cháu", thì không có đường nào tạo tài khoản — nên không nối được máy bố
   * mẹ, tức cả tính năng con cháu đứng im với người dùng mới.
   */
  const [dangTao, setDangTao] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const tr = (k: string) => (t ? t(k) : k);

  /**
   * ⚠️ MÀN NÀY TỪNG LÀ MỘT CÁI VỎ, GIỐNG HỆT `LoginView`.
   * `setTimeout(600ms)` rồi `setIsLoggedIn(true)` — một ô số điện thoại không
   * đi tới đâu, không mật khẩu, không lượt gọi mạng nào. Nay gọi máy chủ thật.
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoi(null);
    if (!phone.trim() || !matKhau || (dangTao && !ten.trim())) { setLoi('THIEU_THONG_TIN'); return; }
    setLoading(true);
    try {
      const hs = dangTao
        ? await dangKyTaiKhoan(phone.trim(), matKhau, ten.trim())
        : await dangNhapTaiKhoan(phone.trim(), matKhau);
      onDangNhapXong(hs);
      if (setUserRole) setUserRole('guardian');
      setView('guardian');
    } catch (err: any) {
      setLoi(err?.ma || 'KHONG_GOI_DUOC');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className="flex-1 flex flex-col items-center justify-start sm:justify-center w-full px-4 sm:px-6 py-6 sm:py-10 max-w-md mx-auto"
    >
      <div className="w-full bg-white rounded-3xl p-6 sm:p-8 shadow-[0_10px_28px_rgba(30,41,59,0.08)] border border-sky-100">
        <div className="flex justify-center mb-4">
          <div className="w-12 h-12 bg-sky-100 rounded-2xl flex items-center justify-center text-sky-600">
            <ShieldCheck size={28} />
          </div>
        </div>

        <h2 className="text-2xl font-black text-slate-900 text-center mb-1">{dangTao ? tr("Tạo tài khoản") : tr("Đăng nhập Guardian")}</h2>
        <p className="text-[14px] text-slate-500 text-center mb-6">{tr("Kết nối để quản lý và bảo vệ thiết bị của Bố/Mẹ")}</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {dangTao && (
            <div>
              <label htmlFor="g-ten" className="text-[14px] font-bold text-slate-600 mb-1.5 block">{tr("Tên của con cháu")}</label>
              <input
                id="g-ten"
                value={ten}
                onChange={(e) => setTen(e.target.value)}
                placeholder={tr("Ví dụ: Nguyễn Văn An")}
                maxLength={60}
                autoComplete="name"
                className="w-full min-h-[52px] bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-[16px] font-medium text-slate-900 outline-none focus:border-sky-500 focus:bg-white transition-colors"
              />
            </div>
          )}
          <div>
            <label className="text-[14px] font-bold text-slate-600 mb-1.5 block">{tr("Số điện thoại của bạn")}</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={tr("Ví dụ: 0988 123 456")}
              autoComplete="tel"
              className="w-full min-h-[52px] bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-[16px] font-medium text-slate-900 outline-none focus:border-sky-500 focus:bg-white transition-colors"
            />
          </div>

          {/*
            ⚠️ Ô MẬT KHẨU — TRƯỚC ĐÂY MÀN NÀY KHÔNG CÓ.
            Chỉ một ô số điện thoại, và bấm là vào thẳng. Tức bất kỳ ai cầm máy
            cũng mở được bảng điều khiển theo dõi bố mẹ bằng cách gõ một số bất kỳ.
          */}
          <div>
            <label htmlFor="g-mk" className="text-[14px] font-bold text-slate-600 mb-1.5 block">{tr("Mật khẩu")}</label>
            <input
              id="g-mk"
              type="password"
              required
              value={matKhau}
              onChange={(e) => setMatKhau(e.target.value)}
              autoComplete={dangTao ? 'new-password' : 'current-password'}
              placeholder={dangTao ? tr("Ít nhất 6 ký tự") : undefined}
              className="w-full min-h-[52px] bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-[16px] font-medium text-slate-900 outline-none focus:border-sky-500 focus:bg-white transition-colors"
            />
          </div>

          {loi && (
            <div role="alert" className="p-3 bg-amber-50 border-2 border-amber-300 rounded-2xl">
              <p className="text-[15px] font-bold text-amber-900 leading-snug">
                {tra(MA_TAI_KHOAN, loi, 'vi') ?? tra(MA_TAI_KHOAN, 'KHONG_GOI_DUOC', 'vi')}
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[52px] bg-sky-600 hover:bg-sky-700 active:scale-[0.98] text-white py-3 rounded-2xl font-bold text-[16px] shadow-md transition-transform flex items-center justify-center disabled:opacity-60"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              dangTao ? tr("Tạo tài khoản") : tr("Đăng nhập & Tiếp tục")
            )}
          </button>
          <button
            type="button"
            onClick={() => { setDangTao((x) => !x); setLoi(null); }}
            className="w-full min-h-[48px] rounded-2xl border border-sky-200 bg-sky-50 text-sky-800 font-bold text-[15px] hover:bg-sky-100 transition-colors"
          >
            {dangTao ? tr("Tôi đã có tài khoản") : tr("Chưa có tài khoản? Tạo mới")}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 text-center">
          <button
            onClick={() => {
              if (setUserRole) setUserRole('elder');
              setView('home');
            }}
            className="text-[14px] font-bold text-sky-700 hover:underline flex items-center justify-center gap-1 mx-auto"
          >
            <Smartphone size={14} /> {tr("Chuyển sang giao diện Người cao tuổi")}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// --- Streamlined Minimalist Guardian Dashboard ---
export function GuardianView({
  setView,
  t,
  lang = 'vi',
  isDesktop = true,
  isLoggedIn = true,
  onAnalyze,
  familyMembers,
  onTriggerEmergency,
  setUserRole
}: {
  setView: (v: ViewState) => void;
  t: any;
  lang?: Lang;
  isDesktop?: boolean;
  isLoggedIn?: boolean;
  onAnalyze?: (text: string, image?: string | null) => void;
  familyMembers?: NguoiThan[];
  onTriggerEmergency?: () => void;
  setUserRole?: (r: 'elder' | 'guardian') => void;
}) {
  const tr = (k: string) => (t ? t(k) : k);

  /**
   * ⚠️ ĐÂY LÀ DỮ LIỆU MẪU CỦA BẢN XEM THỬ, KHÔNG PHẢI SỐ ĐO THẬT.
   *
   * Chưa có đường nào nối máy của bố mẹ về đây: không endpoint trạng thái thiết
   * bị, không đồng bộ pin/sóng/vị trí, và §12 giữ nguyên privacy model — không
   * bật đồng bộ máy chủ mặc định. Màn hình PHẢI nói ra điều đó (§4.3): một bảng
   * "pin 88% · tại nhà · đang an toàn" trông y hệt số đo thật là đúng dạng lỗi
   * mà cả dự án này được dựng để tránh.
   *
   * Băng thông báo ngay đầu màn là chỗ nói ra. Đừng gỡ nó đi trước khi có đường
   * dữ liệu thật.
   */
  /*
   * ⚠️ RỖNG, KHÔNG PHẢI DỮ LIỆU MẪU.
   *
   * Bản trước để sẵn "Bố Nguyễn Văn An · 0912 345 678 · 4G Viettel". Màn này
   * dành cho người con đang muốn biết bố mẹ có an toàn không — và ba dòng đó
   * trả lời câu hỏi ấy bằng thông tin bịa. Hai băng cảnh báo bên dưới đã nói
   * "máy của bố mẹ chưa nối vào đây", nhưng một cái tên cụ thể nằm ngay trên
   * đầu màn thì mạnh hơn mọi lời cải chính đặt ở dưới.
   */
  const [parentData, setParentData] = useState<{ name: string; phone: string; network: string } | null>(() => {
    try {
      return localStorage.getItem('khoan_da_guardian_demo_connected') === '1'
        ? { name: 'Bác Nguyễn Thị Lan', phone: '0900 000 001', network: 'demo' }
        : null;
    } catch { return null; }
  });
  /*
   * ══════ NỐI THẬT BẰNG MÃ 6 SỐ — thêm 22/9/2026 ══════
   * Bố mẹ lấy mã ở "Cài đặt → Nối với con cháu", con cháu nhập ở đây. Nối xong
   * màn này có TÊN và SỐ thật của bố mẹ (nút Gọi điện gọi đúng người) — và CHỈ
   * có thế. Pin, sóng, vị trí vẫn là "—", vì không có đường nào gửi chúng về
   * (§12 giữ privacy model). `network: 'that'` là MÃ, không phải chữ hiển thị.
   * ⚠️ Nối thật THẮNG dữ liệu mẫu: đã có máy thật thì không vẽ máy mẫu nữa.
   */
  const [maNhap, setMaNhap] = useState('');
  const [dangNoi, setDangNoi] = useState(false);
  const [loiNoi, setLoiNoi] = useState<string | null>(null);
  const coPhien = docPhien() !== null;
  /*
   * ⚠️ "CHƯA TẢI ĐƯỢC" KHÁC "CHƯA NỐI" — sửa 23/9/2026, lỗi đo được trên trình duyệt.
   * Máy chủ trả 429 (giới hạn lượt) cho `/api/proof/ghep`; bản trước nuốt lỗi nhưng
   * trạng thái ban đầu là "không có máy", nên màn vẫn vẽ "Chưa nối máy nào" — kèm băng
   * "chế độ xem thử" và ô mời nhập mã nối lại. Người con đã nối rồi bị bảo là chưa nối:
   * đúng dạng lỗi §4.3. Giờ ba trạng thái tách bạch, và tải hỏng thì tự thử lại, giãn dần.
   */
  const [taiGhep, setTaiGhep] = useState<'dang_tai' | 'loi' | 'xong'>(coPhien ? 'dang_tai' : 'xong');
  useEffect(() => {
    if (!coPhien) {
      setTaiGhep('xong');
      /*
       * 27/11/2026 — ĐĂNG XUẤT THÌ BỎ TÊN VÀ SỐ CỦA BỐ MẸ. Bản trước giữ nguyên
       * "Đã nối · <tên> · <số>" sau khi bấm Đăng xuất: người cầm máy sau vẫn đọc
       * được, và màn khai một mối nối mà tài khoản hiện tại không có (§4.3).
       */
      setParentData((cu) => (cu?.network === 'that' ? null : cu));
      setCuocGoiThuKy([]);
      return undefined;
    }
    let huy = false;
    let hen: number | undefined;
    let lan = 0;
    const tai = () => {
      docVongGhep()
        .then((v) => {
          if (huy) return;
          const bo = v.chuTaiKhoan[0];
          if (bo) setParentData({ name: bo.ten, phone: bo.so, network: 'that' });
          setTaiGhep('xong');
        })
        .catch(() => {
          if (huy) return;
          setTaiGhep('loi');
          lan += 1;
          hen = window.setTimeout(tai, Math.min(60_000, 15_000 * lan));
        });
    };
    tai();
    return () => { huy = true; window.clearTimeout(hen); };
  }, [coPhien]);

  const noiBangMa = async (e: React.FormEvent) => {
    e.preventDefault();
    const ma = maNhap.replace(/\D/g, '');
    if (ma.length !== 6 || dangNoi) return;
    setDangNoi(true);
    setLoiNoi(null);
    try {
      await nhapMaGhep(ma);
      const v = await docVongGhep();
      const bo = v.chuTaiKhoan[v.chuTaiKhoan.length - 1];
      if (bo) {
        setParentData({ name: bo.ten, phone: bo.so, network: 'that' });
        try { localStorage.removeItem('khoan_da_guardian_demo_connected'); } catch { /* không sao */ }
      }
      setMaNhap('');
    } catch (err) {
      const maLoi = err instanceof LoiTaiKhoan ? err.ma : '';
      setLoiNoi(
        maLoi === 'MA_KHONG_TON_TAI' || maLoi === 'MA_DA_DUNG_ROI' || maLoi === 'MA_HET_HAN' || maLoi === 'MA_GHEP_SAI_DINH_DANG'
          ? 'Mã không đúng hoặc đã hết hạn. Nhờ bố mẹ lấy mã mới.'
          : maLoi === 'KHONG_GHEP_VOI_CHINH_MINH'
            ? 'Đây là mã của chính tài khoản này. Cần mã lấy trên máy bố mẹ.'
            : maLoi === 'CHUA_DANG_NHAP'
              ? 'Anh/chị cần đăng nhập lại.'
              : 'Chưa kết nối được máy chủ. Thử lại sau nhé.',
      );
    } finally {
      setDangNoi(false);
    }
  };
  const laThat = parentData?.network === 'that';

  /*
   * ══════ PHẦN 3 (23/9/2026) — NHẬN CẢNH BÁO CỦA BỐ MẸ + MÀN "ĐANG CẦN" ══════
   * Bấm thông báo đẩy ⇒ app mở `/?view=guardian&canhBao=<mã>` ⇒ thẻ đỏ ở đầu màn với
   * MỘT nút "Gọi ngay". Chỉ hiện đúng điều máy chủ biết: loại sự kiện và các hành
   * động (mã) bố mẹ đã bấm. KHÔNG có nội dung tin nhắn (§6.9), KHÔNG "đã thấy" (§11).
   */
  const [dangNhan, setDangNhan] = useState(false);
  const [maBatNhan, setMaBatNhan] = useState<MaBatNhan | 'OK' | null>(null);
  useEffect(() => { void dangNhanTrenMayNay().then(setDangNhan); }, []);
  const batNhan = async () => {
    // Tên kênh hiện trong Cài đặt → Thông báo của Android — cũng phải qua catalog (§4.1).
    const kq = await batNhanCanhBao(lang, tr('Cảnh báo từ bố mẹ'));
    setMaBatNhan(kq.ok ? 'OK' : kq.ma);
    if (kq.ok) setDangNhan(true);
  };
  const [suKienId] = useState<string | null>(() => {
    try { return new URLSearchParams(window.location.search).get('canhBao'); } catch { return null; }
  });
  const laCanhBaoHaiPhia = Boolean(suKienId && suKienId.startsWith('cb_'));
  const [suKien, setSuKien] = useState<SuKienBaoDong | null>(null);
  const [canhBaoHaiPhia, setCanhBaoHaiPhia] = useState<ChiTietCanhBaoHaiPhia | null>(null);
  const [daBaoNham, setDaBaoNham] = useState(false);
  const [loiSuKien, setLoiSuKien] = useState(false);
  const [cuocGoiThuKy, setCuocGoiThuKy] = useState<CuocGoiThuKyBoMe[]>([]);

  useEffect(() => {
    if (!suKienId || !coPhien) return;
    let huy = false;
    const tai = () => {
      if (laCanhBaoHaiPhia) {
        docCanhBaoHaiPhia(suKienId)
          .then((cb) => {
            if (!huy) {
              setCanhBaoHaiPhia(cb);
              setSuKien({
                id: cb.canhBaoId,
                loaiSuKien: cb.nhan === 'NGHI_NGO' ? 'ket_qua_nghi_ngo' : 'ket_qua_kiem',
                nhan: cb.nhan,
                hoKichBan: cb.hoKichBan,
                luc: cb.thoiDiem,
                tenBoMe: cb.tenBoMe || '',
                conDaGoi: false,
                hanhDong: cb.nguoiCaoTuoiDaLam
                  .filter((m) => m !== 'chua_thao_tac')
                  .map((m) => ({
                    ma: m === 'da_bam_goi_nguoi_than' ? 'bam_goi_nguoi_than' : m === 'da_bam_toi_on' ? 'toi_on' : m,
                    luc: cb.thoiDiem,
                  })),
              });
              if (cb.ketQua === 'bao_nham') setDaBaoNham(true);
              setLoiSuKien(false);
            }
          })
          .catch(() => { if (!huy) setLoiSuKien(true); });
      } else {
        docSuKienBaoDong(suKienId)
          .then((s) => { if (!huy) { setSuKien(s); setLoiSuKien(false); } })
          .catch(() => { if (!huy) setLoiSuKien(true); });
      }
    };
    void tai();
    // Bố mẹ bấm gì thì con thấy trong vài giây — hỏi lại mỗi 5 giây khi thẻ còn mở.
    // 27/11/2026: tab ẩn thì thôi hỏi — đỡ tốn pin và mạng của máy con cháu.
    const id = window.setInterval(() => { if (!document.hidden) void tai(); }, 5000);
    return () => { huy = true; window.clearInterval(id); };
  }, [suKienId, coPhien, laCanhBaoHaiPhia]);

  useEffect(() => {
    if (!laThat || !coPhien) return;
    let huy = false;
    const taiCuocGoi = () => {
      docCuocGoiThuKyBoMe()
        .then((d) => { if (!huy && Array.isArray(d.cuocGoi)) setCuocGoiThuKy(d.cuocGoi); })
        .catch(() => undefined);
    };
    taiCuocGoi();
    const id = window.setInterval(() => { if (!document.hidden) taiCuocGoi(); }, 15_000);
    return () => { huy = true; window.clearInterval(id); };
  }, [laThat, coPhien]);

  /** Ghi "con đã gọi" TRƯỚC khi mở trình gọi — để bậc leo thang không báo thừa cho người khác. */
  const goiNgayTuCanhBao = () => {
    if (suKienId) {
      if (laCanhBaoHaiPhia) void ghiHanhDongCanhBaoHaiPhia(suKienId, 'goi').catch(() => undefined);
      else void baoConDaGoi(suKienId).catch(() => undefined);
    }
    if (parentData?.phone) window.open(`tel:${parentData.phone.replace(/\s/g, '')}`, '_self');
  };

  const danhDauBaoNhamHaiPhia = async () => {
    if (!suKienId || !laCanhBaoHaiPhia) return;
    try {
      await ghiHanhDongCanhBaoHaiPhia(suKienId, 'ket-qua', { ketQua: 'bao_nham', boi: 'nguoi_than' });
      setDaBaoNham(true);
    } catch {
      // §6.7
    }
  };

  const [guardianEvents, setGuardianEvents] = useState<GuardianEvent[]>(() => {
    try {
      const raw = localStorage.getItem('khoan_da_guardian_events');
      return raw ? JSON.parse(raw) as GuardianEvent[] : [];
    } catch { return []; }
  });

  // Protection Toggles
  /*
   * ⚠️ MẶC ĐỊNH TẮT — 25/9/2026. Hai công tắc này CHƯA NỐI với máy bố mẹ (xem dòng
   * thừa nhận bên dưới). Để mặc định BẬT thì màu xanh nói "đang chạy" trong khi không
   * có gì chạy — §4.3: "chưa làm" trông y hệt "đang bảo vệ". Tắt thì hình khớp với thật.
   */
  const [rules, setRules] = useState({
    blockUnknown: false,
    pinNotification: false,
  });

  const [sentAlertToast, setSentAlertToast] = useState(false);
  const [moSos, setMoSos] = useState(false);
  const [messageDraft, setMessageDraft] = useState<string | null>(null);
  const [trangThaiNhacKhan, setTrangThaiNhacKhan] = useState<string | null>(null);
  const [dangGuiNhacKhan, setDangGuiNhacKhan] = useState(false);

  const guiNhacKhanChoBoMe = async () => {
    setDangGuiNhacKhan(true);
    setTrangThaiNhacKhan(null);
    try {
      await conNhacBoMe();
      setTrangThaiNhacKhan(tr('Đã gửi lời nhắc khoan chuyển tiền sang máy bố mẹ.'));
    } catch (e: any) {
      const ma = e?.ma;
      setTrangThaiNhacKhan(
        ma === 'BO_ME_CHUA_BAT_NHAC_KHAN'
          ? tr('Bố mẹ chưa bật cho phép nhận nhắc khẩn từ máy con.')
          : tr('Chưa gửi được lời nhắc sang máy bố mẹ. Con hãy gọi điện trực tiếp.')
      );
    } finally {
      setDangGuiNhacKhan(false);
    }
  };

  useEffect(() => {
    const capNhat = () => {
      try {
        const raw = localStorage.getItem('khoan_da_guardian_events');
        if (raw) setGuardianEvents(JSON.parse(raw) as GuardianEvent[]);
      } catch { /* dữ liệu hỏng thì giữ trạng thái đang có */ }
    };
    window.addEventListener('khoan-da-guardian-event', capNhat);
    window.addEventListener('storage', capNhat);
    return () => {
      window.removeEventListener('khoan-da-guardian-event', capNhat);
      window.removeEventListener('storage', capNhat);
    };
  }, []);

  const napDuLieuMau = () => {
    const parent = { name: 'Bác Nguyễn Thị Lan', phone: '0900 000 001', network: 'demo' };
    const events: GuardianEvent[] = [
      { id: Date.now(), kind: 'warning', title: 'Bố mẹ vừa nhận cảnh báo cần chú ý', detail: 'Một cuộc gọi yêu cầu chuyển tiền đã được đánh dấu mức cao.', time: 'Vừa xong' },
      { id: Date.now() - 1, kind: 'scan', title: 'Bố mẹ vừa kiểm tra một tình huống', detail: 'Kết quả đã được gửi về bảng điều khiển của con cháu.', time: '2 phút trước' },
      { id: Date.now() - 2, kind: 'connection', title: 'Máy bố mẹ đã nối với tài khoản này', detail: 'Dữ liệu mẫu dùng để kiểm tra luồng thông báo hai phía.', time: 'Hôm nay' },
    ];
    setParentData(parent);
    setGuardianEvents(events);
    try {
      localStorage.setItem('khoan_da_guardian_demo_connected', '1');
      localStorage.setItem('khoan_da_guardian_events', JSON.stringify(events));
    } catch { /* demo vẫn hoạt động trong phiên hiện tại */ }
  };

  const toggleRule = (key: keyof typeof rules) => {
    setRules(prev => ({ ...prev, [key]: !prev[key] }));
  };


  /**
   * ⚠️ §11 CẤM CÂU "đã gửi cho người thân" KHI MỚI CHỈ MỞ BẢNG CHIA SẺ.
   * Bản trước chỉ bật một toast "Đã gửi lời nhắc an toàn đến điện thoại của Bố!"
   * mà không gửi gì cả. Giờ nó mở đúng ứng dụng tin nhắn, và câu chữ chỉ nói
   * đúng chuyện đã xảy ra: cửa sổ soạn tin đã mở, người bấm Gửi là con cháu.
   */
  const sendSafetyReminderToParent = () => {
    /*
     * ⚠️ CHƯA NỐI MÁY NÀO THÌ KHÔNG NHẮN ĐI ĐÂU CẢ.
     * Trước đây chỗ này lấy số từ dữ liệu mẫu — tức bấm "Nhắc bố mẹ" sẽ mở
     * cửa sổ soạn tin gửi tới một số bịa. Người con tưởng đã nhắc được.
     */
    if (!parentData?.phone) return;
    const so = parentData.phone.replace(/\s/g, '');
    const noiDung = tr('Bố/mẹ ơi, có ai gọi hỏi tiền hay hỏi mã thì bố/mẹ cúp máy rồi gọi lại cho con nhé.');
    /*
     * ⚠️ SO BẰNG MÃ, KHÔNG BẰNG CHỮ — sửa 22/9/2026. Bản trước so với
     * chuỗi hiển thị 'Đã nối thử'; dịch chuỗi đó sang tiếng Anh là phép so sánh
     * sai im lặng và máy mẫu bị coi như máy thật (§4.1).
     */
    if (parentData.network === 'demo') {
      setMessageDraft(noiDung);
      return;
    }
    window.open(`sms:${so}?body=${encodeURIComponent(noiDung)}`, '_self');
    setSentAlertToast(true);
    setTimeout(() => setSentAlertToast(false), 4000);
  };

  return (
    /*
      29/11/2026 — MÀN RỘNG: từ xl (1280px) thêm thanh bên bên trái, nội dung giữ
      bố cục lưới 12 cột như cũ. Dưới xl, khối ngoài chỉ là một cột — y như trước.
    */
    <div className="w-full max-w-5xl xl:max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 xl:grid xl:grid-cols-[264px_minmax(0,1fr)] xl:gap-8 xl:items-start">
      <ThanhBenConChau
        tr={tr}
        tenBoMe={parentData ? tr(parentData.name) : undefined}
        soBoMe={laThat ? parentData?.phone : undefined}
        laMau={Boolean(parentData) && !laThat}
        dangTai={taiGhep === 'dang_tai'}
      />
    <div className="min-w-0 flex flex-col gap-5">
      {/* 29/11/2026 — hướng dẫn 5 bước + chế độ thử (components/HuongDan.tsx). */}
      <HuongDanConChau
        tr={tr}
        onNapMau={() => {
          napDuLieuMau();
          window.setTimeout(() => document.getElementById('kd-may-bo-me')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
        }}
      />

      {/*
        PHẦN 3 — MỞ TỪ THÔNG BÁO: thẻ đỏ "{tên} đang cần anh/chị", MỘT nút gọi.
        Đứng ĐẦU màn, trước mọi thứ khác: người con bấm thông báo vì lo, việc duy
        nhất cần làm là gọi.
      */}
      {/* PHẦN 5 — bố mẹ nhờ ký "chìa khoá thứ hai". Tự ẩn khi không có gì chờ. */}
      {/* Bố mẹ hỏi "có phải con đang gọi không?" — đứng đầu: cuộc gọi kia vẫn đang diễn ra. */}
      <TraLoiHoiCon t={tr} coPhien={coPhien} soBoMe={laThat ? parentData?.phone : undefined} />
      <KyChiaKhoa t={tr} coPhien={coPhien} soBoMe={laThat ? parentData?.phone : undefined} />
      {suKienId && (
        <div className="flex flex-col gap-2">
          <TheCanhBaoCon
            t={tr}
            lang={lang === 'en' ? 'en' : 'vi'}
            tenBoMe={suKien?.tenBoMe || parentData?.name || tr('Bố mẹ')}
            loaiSuKien={suKien?.loaiSuKien}
            hanhDong={suKien ? suKien.hanhDong : null}
            soBoMe={parentData?.phone}
            onGoiNgay={goiNgayTuCanhBao}
            loiTai={loiSuKien}
          />
          {laCanhBaoHaiPhia && canhBaoHaiPhia && (
            <div className="flex items-center justify-end">
              {daBaoNham ? (
                <span className="text-[14px] font-semibold text-slate-600 px-2">
                  {tra(THU_KY_UI, 'GD_DA_GHI_BAO_NHAM', lang)}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => { void danhDauBaoNhamHaiPhia(); }}
                  className="min-h-[52px] px-4 rounded-2xl bg-white border border-slate-300 text-slate-700 font-bold text-[14px] hover:bg-slate-50"
                >
                  {tra(THU_KY_UI, 'GD_BAO_NHAM_NUT', lang)}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Toast Notification when reminder sent */}
      <AnimatePresence>
        {sentAlertToast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-20 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 border border-slate-700 text-[14px] font-bold"
          >
            <MessageSquare size={16} className="text-sky-400" />
            {tr("Đã mở ứng dụng tin nhắn. Anh/chị bấm Gửi trong đó nhé.")}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {messageDraft && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed inset-x-4 bottom-5 z-50 mx-auto max-w-md rounded-3xl border border-sky-200 bg-white p-5 shadow-[0_18px_50px_rgba(15,23,42,0.2)]"
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <p className="text-[14px] font-black uppercase tracking-wide text-sky-700">{tr('Tin nhắn mẫu')}</p>
                <h3 className="text-[18px] font-black text-slate-900 mt-1">{tr('Nhắc bố mẹ cảnh giác')}</h3>
              </div>
              <button type="button" onClick={() => setMessageDraft(null)} className="text-slate-400 hover:text-slate-700 text-[22px] leading-none" aria-label={tr('Đóng')}>×</button>
            </div>
            <p className="rounded-2xl bg-sky-50 border border-sky-100 px-4 py-3 text-[16px] leading-relaxed text-slate-800">{messageDraft}</p>
            <p className="text-[14px] text-slate-500 mt-3">{tr('Đây là bản xem trước cho máy mẫu, chưa gửi đi thật.')}</p>
            <div className="flex gap-2 mt-4">
              <button type="button" onClick={() => setMessageDraft(null)} className="flex-1 min-h-[48px] rounded-2xl border border-slate-200 bg-white text-slate-700 font-bold">{tr('Đóng')}</button>
              <button type="button" onClick={() => {
                const so = parentData?.phone.replace(/\s/g, '') ?? '';
                if (so) window.open(`sms:${so}?body=${encodeURIComponent(messageDraft)}`, '_self');
              }} className="flex-1 min-h-[48px] rounded-2xl bg-sky-600 text-white font-bold active:scale-[0.98] transition-transform">{tr('Mở ứng dụng SMS')}</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/*
        §4.3 — BĂNG NÀY PHẢI Ở LẠI CHO TỚI KHI CÓ ĐƯỜNG DỮ LIỆU THẬT.
        Một bảng điều khiển hiện "pin 88% · tại nhà · đang an toàn" mà không có
        máy nào gửi số về là một lời trấn an không ai kiểm. Đây là màn con cháu
        nhìn để yên tâm — nó phải nói thật về việc nó biết được gì.
      */}
      {/* Tải hỏng: nói đúng là chưa tải được — KHÔNG mời nối lại, KHÔNG bật chế độ xem thử. */}
      {!laThat && taiGhep === 'loi' && (
        <p role="status" className="bg-white border-2 border-amber-600 rounded-2xl px-4 py-3 text-[15px] font-bold text-amber-900 leading-snug">
          {tr('Chưa tải được trạng thái nối với máy bố mẹ — đang thử lại.')}
        </p>
      )}
      {!laThat && taiGhep === 'xong' && (
        <form onSubmit={noiBangMa} id="kd-noi-may" tabIndex={-1} className="scroll-mt-24 outline-none bg-white rounded-[24px] p-5 border border-slate-200/80 shadow-[0_10px_28px_rgba(30,41,59,0.06)] flex flex-col gap-3">
          <h2 className="text-[17px] font-black text-slate-900">{tr('Nối với máy bố mẹ')}</h2>
          <p className="text-[14px] text-slate-600 leading-snug">
            {tr('Trên máy bố mẹ: Cài đặt → Nối với con cháu → Lấy mã. Rồi nhập 6 số đó vào đây.')}
          </p>
          {coPhien ? (
            <>
              <label htmlFor="ma-noi" className="text-[14px] font-bold text-slate-700">{tr('Mã 6 số')}</label>
              <input
                id="ma-noi"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={7}
                value={maNhap}
                onChange={(e) => setMaNhap(e.target.value)}
                className="min-h-[56px] rounded-2xl border-2 border-slate-300 focus:border-sky-600 px-4 text-[24px] font-black tracking-[0.3em] text-slate-900 tabular-nums outline-none"
              />
              {loiNoi && <p role="alert" className="text-[14px] font-bold text-rose-700">{tr(loiNoi)}</p>}
              <button
                type="submit"
                disabled={dangNoi || maNhap.replace(/\D/g, '').length !== 6}
                className="min-h-[56px] rounded-2xl bg-sky-600 text-white font-black text-[16px] disabled:opacity-50"
              >
                {dangNoi ? tr('Đang nối…') : tr('Nối máy')}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setView('login')}
              className="min-h-[56px] rounded-2xl bg-sky-600 text-white font-black text-[16px]"
            >
              {tr('Đăng nhập để nối máy')}
            </button>
          )}
        </form>
      )}

      {/*
        27/11/2026 — băng xem thử nằm DƯỚI ô nối máy và gọn lại: việc chính của người
        con là nối máy thật. Nút nạp máy mẫu chỉ hiện khi CHƯA đăng nhập — đã có tài
        khoản mà bấm nạp máy mẫu thì màn trộn số mẫu với tài khoản thật.
      */}
      {!laThat && taiGhep === 'xong' && (
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 bg-amber-50/70 border border-amber-200 rounded-2xl px-4 py-3">
        <div className="flex-1 flex items-start gap-2.5">
          <Info size={18} className="text-amber-700 shrink-0 mt-0.5" />
          <p className="text-[14px] font-semibold text-slate-700 leading-snug">
            {tr('Máy bố mẹ đang ở chế độ xem thử. Số liệu mẫu không phải trạng thái thật.')}
          </p>
        </div>

        {!coPhien && !parentData && (
        <button
          type="button"
          onClick={napDuLieuMau}
          className="shrink-0 min-h-[48px] px-4 bg-white hover:bg-sky-50 text-sky-800 border border-sky-200 rounded-xl font-bold text-[14px] flex items-center justify-center gap-2 transition-colors"
        >
          <ShieldCheck size={16} />
          {tr('Nạp tài khoản & máy mẫu')}
        </button>
        )}
      </div>
      )}

      {/* PHẦN 3 — bật nhận cảnh báo của bố mẹ trên máy này (chỉ khi đã nối thật). */}
      {laThat && (
        <section className="bg-white rounded-[24px] p-5 border border-slate-200/80 shadow-[0_10px_28px_rgba(30,41,59,0.06)] flex flex-col gap-3">
          <h2 className="text-[17px] font-black text-slate-900">{tr('Nhận cảnh báo của bố mẹ trên máy này')}</h2>
          <p className="text-[14px] text-slate-600 leading-snug">
            {tr('Khi bố mẹ gặp nguy hiểm cao và đã bật "báo cho con", máy này sẽ đổ thông báo. Chỉ có mức nguy hiểm và loại tình huống, không có nội dung tin nhắn.')}
          </p>
          {dangNhan ? (
            <p role="status" className="text-[15px] font-bold text-emerald-800">{tr('Máy này đang nhận cảnh báo.')}</p>
          ) : (
            <button
              type="button"
              onClick={() => { void batNhan(); }}
              className="min-h-[56px] rounded-2xl bg-sky-600 text-white font-black text-[16px] px-3 leading-snug"
            >
              {tr('Bật nhận cảnh báo')}
            </button>
          )}
          {maBatNhan && maBatNhan !== 'OK' && (
            <p role="alert" className="text-[14px] font-bold text-rose-700 leading-snug">{tr(CAU_BAT_NHAN[maBatNhan] ?? 'Chưa bật được. Thử lại sau nhé.')}</p>
          )}
        </section>
      )}

      {/* Main 4-Card Responsive Grid - Minimalist & Low Text */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

        {/* Card 1: LIVE PARENT STATUS & QUICK CONTACT (Cols: 7) */}
        <div id="kd-may-bo-me" tabIndex={-1} className="scroll-mt-24 outline-none lg:col-span-7 bg-white rounded-[28px] p-5 sm:p-6 border border-slate-200/80 shadow-[0_14px_35px_rgba(30,41,59,0.07)] flex flex-col justify-between">
          <div>
            {/* Header row */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
              <div className="flex items-center gap-2">
                <span className={`inline-flex rounded-full h-2.5 w-2.5 ${parentData ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                <span className="text-[14px] font-extrabold text-slate-700">
                  {tr("Máy của bố mẹ")}
                </span>
              </div>
              <span className={`text-[14px] font-bold px-2.5 py-1 rounded-full ${parentData ? 'text-emerald-700 bg-emerald-50' : 'text-slate-500 bg-slate-100'}`}>
                {laThat ? tr('Đã nối') : parentData ? tr('Đã nối thử') : taiGhep === 'xong' ? tr("Chưa nối") : taiGhep === 'loi' ? tr('Chưa tải được') : tr('Đang tải…')}
              </span>
            </div>

            {/* Parent Profile & Live Badges */}
            {/*
              29/11/2026 — dải pin/sóng/vị trí xuống dòng dưới tên từ lg trở lên: thẻ chỉ
              rộng 7/12 (cộng thanh bên ở xl), đặt cạnh nhau thì tên "Bác Nguyễn Thị Lan"
              bị bóp còn mỗi dòng một chữ. Khổ md (một cột, thẻ rộng) vẫn đặt cạnh nhau.
            */}
            <div className="flex flex-col md:flex-row md:items-center lg:flex-col lg:items-start justify-between gap-4 mb-6">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-16 h-16 rounded-2xl bg-sky-50 border border-sky-100 shrink-0 flex items-center justify-center text-sky-600">
                  <Smartphone size={28} />
                </div>
                <div className="min-w-0">
                    <h3 className="font-black text-lg sm:text-xl text-slate-900 tracking-tight">
                    {parentData ? tr(parentData.name) : taiGhep === 'xong' ? tr('Chưa nối máy nào') : taiGhep === 'loi' ? tr('Chưa tải được') : tr('Đang tải…')}
                  </h3>
                  <p className="text-[14px] font-semibold text-slate-500">
                    {parentData?.phone ?? tr('Thêm máy của bố mẹ để theo dõi')}
                  </p>
                  {/*
                    ⚠️ §4.1 CẤM TUYỆT ĐỐI nhãn "An toàn" / "Safe". Bản trước gắn
                    huy hiệu xanh "Đang an toàn" ngay dưới tên bố mẹ, trong khi
                    KHÔNG có số đo nào chống lưng cho câu đó.
                  */}
                  <div className="inline-flex items-center gap-1 text-[14px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg mt-2">
                    <EyeOff size={14} /> {laThat ? tr('Chỉ có tên và số — không đọc pin, vị trí hay tin nhắn') : parentData ? tr('Dữ liệu mẫu — chưa phải kết nối thật') : tr("Khoan Đã chưa đọc được gì từ máy này")}
                  </div>
                </div>
              </div>

              {/*
                Ví dụ hiển thị — có nhãn "ví dụ" ngay trên, xem băng ở đầu màn.
                27/11/2026: đã nối thật thì ẩn cả dải — ba dấu "—" chiếm chỗ mà không nói gì.
              */}
              {!laThat && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-slate-50 border border-slate-200 p-2.5 rounded-2xl shrink-0 self-start sm:self-auto [&_span]:whitespace-nowrap">
                <div className="flex items-center gap-1 text-[14px] font-bold text-slate-500">
                  <BatteryMedium size={16} className="text-slate-400" />
                  <span>{parentData && !laThat ? '74%' : '—'}</span>
                </div>
                <div className="hidden sm:block h-4 w-px bg-slate-200" />
                <div className="flex items-center gap-1 text-[14px] font-bold text-slate-500">
                  <Wifi size={16} className="text-slate-400" />
                  <span>{parentData && !laThat ? tr('Đã nối thử') : '—'}</span>
                </div>
                <div className="hidden sm:block h-4 w-px bg-slate-200" />
                <div className="flex items-center gap-1 text-[14px] font-bold text-slate-500">
                  <MapPin size={16} className="text-slate-400" />
                  <span>{parentData && !laThat ? tr('Vị trí mẫu') : '—'}</span>
                </div>
              </div>
              )}
            </div>
            {/* Nhịp bảo vệ (23/9/2026): chỉ khi đã nối THẬT; bố mẹ chưa bật thì nói đúng thế. */}
            {laThat && coPhien && <TrangThaiBaoVeBoMeView t={tr} />}
          </div>

          {/* Quick Action Buttons */}
          {/*
            ⚠️ XẾP DỌC, KHÔNG XẾP BA CỘT.
            Ở khổ 390px, lưới 3 cột cho mỗi ô ~110px — "Gửi nhắc an toàn" (nay là "Gửi lời nhắc") dịch ra
            "Send Safety Reminder" vỡ thành BA dòng, "SOS Alarm" hai dòng, thấy
            trong ảnh người dùng gửi 20/8/2026. Tiếng Việt dài hơn tiếng Anh ~30%
            (§4.5) nên ô hẹp là hỏng ở cả hai thứ tiếng, chỉ khác chỗ vỡ.
            Ba hàng dọc: nhãn nằm trọn một dòng, vùng chạm rộng hết bề ngang.
          */}
          <div className="flex flex-col gap-2 pt-4 border-t border-slate-100 sm:grid sm:grid-cols-3 sm:gap-2.5">
            {/*
              29/11/2026 — MÁY MẪU KHÔNG GỌI ĐƯỢC. Bản trước gắn `tel:0900000001` cho
              máy mẫu: bấm là quay một số bịa — cùng lỗi "Gửi lời nhắc" đã sửa ở trên.
            */}
            <a
              href={laThat && parentData?.phone ? `tel:${parentData.phone.replace(/\s/g, '')}` : undefined}
              aria-disabled={!(laThat && parentData?.phone)}
              title={parentData && !laThat ? tr('Dữ liệu mẫu — chưa phải kết nối thật') : undefined}
              className="aria-disabled:opacity-40 aria-disabled:pointer-events-none min-h-[48px] py-2.5 px-3 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white rounded-2xl font-bold text-[14px] flex items-center justify-center gap-1.5 transition-transform"
            >
              <Phone size={14} className="text-sky-400" />
              {tr("Gọi điện")}
            </a>

            <button
              type="button"
              onClick={sendSafetyReminderToParent}
              disabled={!parentData?.phone}
              className="disabled:opacity-40 min-h-[48px] py-2.5 px-3 bg-sky-50 hover:bg-sky-100 active:scale-95 text-sky-800 border border-sky-200 rounded-2xl font-bold text-[14px] flex items-center justify-center gap-1.5 transition-transform"
            >
              <MessageSquare size={14} />
              {/* 25/9/2026: bỏ chữ "an toàn" (§4.1/§11) — nút gửi một lời nhắc, không hứa gì. */}
              {tr("Gửi lời nhắc")}
            </button>

            {/*
              29/11/2026 — SOS CỦA CON CHÁU MỞ BẢNG GỌI NGAY, KHÔNG MỞ MÀN DỪNG 60 GIÂY.
              Bản trước gọi `onTriggerEmergency` ⇒ `setView('warning')`. Ở vai con cháu
              App.tsx không vẽ màn 'warning', nên bấm SOS KHÔNG CÓ GÌ XẢY RA (đo trên
              trình duyệt, cả máy tính lẫn điện thoại). Mà màn dừng 60 giây là của bác,
              không phải của người con. Người con cần: gọi bố mẹ, gọi 113, báo 156.
            */}
            <button
              type="button"
              onClick={() => setMoSos((v) => !v)}
              aria-expanded={moSos}
              aria-controls="kd-sos-con-chau"
              className="min-h-[48px] py-2.5 px-3 bg-red-50 hover:bg-red-100 active:scale-95 text-red-700 border border-red-200 rounded-2xl font-bold text-[14px] flex items-center justify-center gap-1.5 transition-transform"
            >
              <ShieldAlert size={14} className="text-red-600" />
              {tr("Báo động SOS")}
            </button>
          </div>
          {moSos && (
            <section id="kd-sos-con-chau" className="mt-3 rounded-2xl border-2 border-red-200 bg-red-50/60 p-4 flex flex-col gap-3">
              <p className="text-[15px] font-black text-red-800 leading-snug">
                {tr('Bố mẹ đang bị ép chuyển tiền? Gọi ngay:')}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {laThat && parentData?.phone && (
                  <a
                    href={`tel:${parentData.phone.replace(/\s/g, '')}`}
                    className="min-h-[52px] rounded-2xl bg-red-600 hover:bg-red-700 text-white font-black text-[15px] flex items-center justify-center gap-2 sm:col-span-2"
                  >
                    <Phone size={16} /> {tr('Gọi bố mẹ')} · {parentData.phone}
                  </a>
                )}
                {/* Số lấy từ danh sách đã duyệt (so-khan-cap.ts) theo id — bản 'en' của danh sách là số Mỹ, nên luôn đọc bản 'vi'; chữ qua catalog. */}
                {SOS_CON_CHAU.map(({ id, nhan }) => {
                  const so = EMERGENCY_NUMBERS.vi.find((s) => s.id === id);
                  if (!so) return null;
                  return (
                    <a
                      key={id}
                      href={`tel:${so.cleanPhone}`}
                      className="min-h-[52px] rounded-2xl bg-white hover:bg-red-50 border border-red-200 text-red-800 font-bold text-[15px] flex items-center justify-center px-3 py-2 text-center"
                    >
                      {tr(nhan)}
                    </a>
                  );
                })}
              </div>
              <p className="text-[14px] font-semibold text-slate-700 leading-snug">
                {tr('Nói với bố mẹ: cúp máy, không chuyển tiền, không đọc mã cho ai.')}
              </p>
            </section>
          )}
          {laThat && coPhien && (
            <div className="mt-3 flex flex-col gap-1.5">
              <button
                type="button"
                disabled={dangGuiNhacKhan}
                onClick={() => { void guiNhacKhanChoBoMe(); }}
                className="w-full min-h-[48px] py-2.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white rounded-xl font-extrabold text-[15px] flex items-center justify-center gap-2 transition-colors"
              >
                <AlertTriangle size={16} className="text-amber-300 shrink-0" />
                {tr("Nhắc bố mẹ khoan chuyển tiền")}
              </button>
              {trangThaiNhacKhan && (
                <p role="status" className="text-[14px] font-semibold text-slate-700 leading-snug text-center">
                  {trangThaiNhacKhan}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Card 2: REMOTE PROTECTION TOGGLES (Cols: 5) */}
        <div id="kd-cong-tac" tabIndex={-1} className="scroll-mt-24 outline-none lg:col-span-5 bg-white rounded-[28px] p-5 sm:p-6 border border-slate-200/80 shadow-[0_14px_35px_rgba(30,41,59,0.07)] flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 mb-4">
              <span className="text-[14px] font-extrabold text-slate-700 flex items-center gap-1.5">
                <Sliders size={14} className="text-sky-600" />
                {tr("Công tắc bảo vệ cốt lõi")}
              </span>
              <span className="whitespace-nowrap text-[14px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md">
                {tr("Quy tắc bảo vệ")}
              </span>
            </div>

            {/* 3 Core Toggles */}
            <div className="space-y-3.5">
              {/* Toggle 1: Block Unknown Numbers */}
              <button
                type="button"
                role="switch"
                aria-checked={rules.blockUnknown}
                onClick={() => toggleRule('blockUnknown')}
                className="w-full text-left gap-3 flex items-center justify-between p-3 rounded-2xl bg-slate-50 hover:bg-slate-100/80 transition-colors border border-slate-100"
              >
                {/*
                  ⚠️ §12 CẤM TỰ HỨA CHẶN CUỘC GỌI. Bản trước ghi "Chặn số lạ
                  ngoài danh bạ". Khoan Đã KHÔNG chặn và cố ý không chặn: kẻ lừa
                  đảo đổi SIM mỗi ngày và phần lớn dùng số giả, còn chặn nhầm thì
                  bệnh viện gọi hay con gọi từ số lạ đều không tới được. Việc app
                  làm là HIỆN THẺ NHẮC trước khi bác bắt máy.
                */}
                <div>
                  <span className="block font-bold text-slate-900 text-[15px]">{tr("Nhắc khi có số lạ gọi")}</span>
                  <span className="block text-[14px] text-slate-500">{tr("Hiện thẻ nhắc trước khi bắt máy. Khoan Đã không chặn cuộc gọi.")}</span>
                </div>
                <div className={`w-11 h-6 rounded-full transition-colors relative p-0.5 shrink-0 ${rules.blockUnknown ? 'bg-sky-600' : 'bg-slate-300'}`}>
                  <div className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${rules.blockUnknown ? 'translate-x-5' : 'translate-x-0'}`} />
                </div>
              </button>

              {/*
                ⚠️ 25/9/2026 — BỎ CÔNG TẮC "Cảnh báo chuyển khoản > 5 triệu — Nhắc dừng 60s
                trước khi xác nhận". Nó chưa nối vào đâu, mà kể cả là "dự định" nó vẫn sai
                hai chỗ: (1) quy tắc TIỀN BẠC đặt từ phía CON — đúng kiểu áp đặt làm bố mẹ
                tự ái rồi gỡ app; quy tắc tiền phải do chính bố mẹ bật (§12, `quy-tac-bao.js`);
                (2) "trước khi xác nhận" ngụ ý app đứng trước nút chuyển của ngân hàng — app
                không nằm ở đó và không chặn được giao dịch (§12).
                Tính năng THẬT cho việc này là Chìa khoá thứ hai, bố mẹ tự bật trên máy mình.
                Dòng này chỉ nói ra điều đó; nó không có công tắc vì con không có quyền bật.
              */}
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <h4 className="font-bold text-slate-900 text-[14px] sm:text-sm">{tr("Chuyển khoản lớn: bố mẹ tự bật Chìa khoá thứ hai")}</h4>
                <p className="text-[14px] text-slate-600">{tr("Trên máy bố mẹ, trong Chìa khoá thứ hai: bố mẹ tự bật, tự chọn mức tiền. Con không bật thay được.")}</p>
              </div>

              {/* Toggle 3: Pinned Lockscreen Alert */}
              <button
                type="button"
                role="switch"
                aria-checked={rules.pinNotification}
                onClick={() => toggleRule('pinNotification')}
                className="w-full text-left gap-3 flex items-center justify-between p-3 rounded-2xl bg-slate-50 hover:bg-slate-100/80 transition-colors border border-slate-100"
              >
                <div>
                  <span className="block font-bold text-slate-900 text-[15px]">{tr("Ghim nút cảnh giác trên máy bố mẹ")}</span>
                  <span className="block text-[14px] text-slate-500">{tr("Hiển thị thanh công cụ khẩn cấp liên tục")}</span>
                </div>
                <div className={`w-11 h-6 rounded-full transition-colors relative p-0.5 shrink-0 ${rules.pinNotification ? 'bg-sky-600' : 'bg-slate-300'}`}>
                  <div className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${rules.pinNotification ? 'translate-x-5' : 'translate-x-0'}`} />
                </div>
              </button>
            </div>
          </div>

          {/*
            §4.3 — BA CÔNG TẮC NÀY CHƯA NỐI VÀO ĐÂU, VÀ PHẢI NÓI RA.
            Chúng bật/tắt được nên trông y hệt công tắc thật; im lặng để vậy là
            để con cháu tin rằng bố mẹ đang được bảo vệ bởi thứ chưa tồn tại.
          */}
          <p className="text-[14px] text-slate-600 font-medium text-center mt-3 bg-slate-100 border border-slate-300 rounded-2xl px-3 py-2">
            {tr("Hai công tắc trên chưa nối được với máy của bố mẹ — chúng cho thấy dự định, không phải trạng thái đang chạy.")}
          </p>
        </div>

        {/* Card 3: RECENT SECURITY INCIDENTS (Cols: 6) */}
        <div id="kd-su-viec" tabIndex={-1} className="scroll-mt-24 outline-none lg:col-span-6 bg-white rounded-[28px] p-5 sm:p-6 border border-slate-200/80 shadow-[0_14px_35px_rgba(30,41,59,0.07)]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <span className="text-[14px] font-extrabold text-slate-700 flex items-center gap-1.5">
              <ShieldAlert size={14} className="text-amber-500" />
              {tr("Nhật ký sự vụ gần đây")}
            </span>
          </div>

          {/*
            ⚠️ BA MỤC BỊA ĐÃ GỠ — 18/8/2026.
            Bản trước viết cứng ba dòng nhật ký ("Đã chặn cuộc gọi tự xưng Công
            an" · "Đã quét link Zalo nghi ngờ" · "An toàn · Trước khi chuyển
            tiền") và trình bày như việc đã xảy ra với bố mẹ. Ba lỗi cùng lúc:
            dữ liệu bịa hiện như thật, "đã chặn" là lời hứa §12 cấm, và "An toàn"
            là nhãn §4.1 cấm tuyệt đối.

            Rỗng là một KẾT QUẢ và nó trung thực. Khi có đường dữ liệu thật thì
            đổ vào đây, đừng lấp chỗ trống bằng ví dụ.
          */}
          {guardianEvents.length === 0 && cuocGoiThuKy.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-8 px-4 bg-slate-50 border border-dashed border-slate-300 rounded-2xl">
              <EyeOff size={28} className="text-slate-400 mb-2" />
              <p className="text-[16px] font-bold text-slate-700 mb-1">{tr('Chưa có thông báo từ máy bố mẹ')}</p>
              <p className="text-[14px] text-slate-500 leading-snug max-w-xs">{tr('Nạp bộ test để xem thử luồng cảnh báo và kết nối.')}</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {cuocGoiThuKy.slice(0, 4).map((cg) => (
                <div
                  key={`tk-${cg.id}`}
                  className={`rounded-2xl px-3.5 py-3 border ${
                    cg.nhanRuiRo === 'CAO' || cg.trangThaiPhanLoai === 'khan_cap'
                      ? 'bg-red-50 border-red-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-[15px] text-slate-900 leading-snug">
                      {tra(THU_KY_UI, 'GD_TIEU_DE_CUOC_GOI', lang)} · {cg.soNguoiGoi}
                    </p>
                    <span className="text-[14px] font-semibold text-slate-500 shrink-0">
                      {new Date(cg.batDauLuc).toLocaleTimeString(lang === 'en' ? 'en-GB' : 'vi-VN', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-[14px] text-slate-700 leading-snug mt-1">{cg.summary}</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => {
                        void danhDauCuocGoiThuKyBoMe(cg.chuTaiKhoanId, cg.id, 'dang_ngo').then(() => docCuocGoiThuKyBoMe().then((d) => setCuocGoiThuKy(d.cuocGoi)));
                      }}
                      className={`min-h-[52px] px-3 rounded-xl text-[14px] font-bold border ${
                        cg.danhDau === 'dang_ngo'
                          ? 'bg-red-700 text-white border-red-700'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {tra(THU_KY_UI, 'DANH_DAU_DANG_NGO', lang)}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void danhDauCuocGoiThuKyBoMe(cg.chuTaiKhoanId, cg.id, 'hop_le').then(() => docCuocGoiThuKyBoMe().then((d) => setCuocGoiThuKy(d.cuocGoi)));
                      }}
                      className={`min-h-[52px] px-3 rounded-xl text-[14px] font-bold border ${
                        cg.danhDau === 'hop_le'
                          ? 'bg-indigo-700 text-white border-indigo-700'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {tra(THU_KY_UI, 'DA_KIEM_CHUNG', lang)}
                    </button>
                  </div>
                </div>
              ))}
              {guardianEvents.slice(0, 4).map((event) => (
                <div key={event.id} className={`rounded-2xl px-3.5 py-3 border ${event.kind === 'warning' ? 'bg-red-50 border-red-200' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-bold text-[15px] text-slate-900 leading-snug">{tr(event.title)}</p>
                    <span className="text-[14px] font-semibold text-slate-500 shrink-0">{tr(event.time)}</span>
                  </div>
                  <p className="text-[14px] text-slate-600 leading-snug mt-1">{tr(event.detail)}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Card 4: tách thành component riêng — gõ phím chỉ vẽ lại thẻ này (27/11/2026). */}
        <KiemNhanhTinhHuong tr={tr} lang={lang} />

      </div>

      {/*
        KHU THỬ TÌNH HUỐNG — lý do bản máy tính tồn tại.

        Người cao tuổi hiếm khi ngồi máy tính; con cháu thì có. Chỗ này để họ tự
        kiểm chứng app trước khi bảo bố mẹ tin nó — và để thấy cả chỗ app làm
        chưa tốt, không chỉ chỗ nó làm được.
      */}
      <div id="kd-thu-tinh-huong" tabIndex={-1} className="scroll-mt-24 outline-none">
        <ThuTinhHuong t={tr} lang={lang} />
      </div>
      </div>
    </div>
  );
}

/**
 * Thẻ "Quét nhanh tình huống" của màn con cháu.
 *
 * ⚠️ TÁCH RIÊNG ĐỂ GÕ KHÔNG GIẬT — 27/11/2026. Trước đây ô nhập nằm thẳng trong
 * `GuardianView`, nên mỗi phím gõ vẽ lại cả bảng điều khiển (thẻ bố mẹ, công tắc,
 * nhật ký, 10 tình huống thử). Đo với CPU chậm gấp 4: 33–57 ms một phím.
 */
function KiemNhanhTinhHuong({ tr, lang }: { tr: (k: string) => string; lang: Lang }) {
  const [queryInput, setQueryInput] = useState('');
  const [queryResult, setQueryResult] = useState<KetQuaKiem | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  /**
   * §4.2 — BỘ LUẬT DUY NHẤT LÀ `src/analysis/decision-engine.js`.
   *
   * ⚠️ BẢN TRƯỚC TỰ CHẤM ĐIỂM NGAY TRONG TRÌNH DUYỆT: một chuỗi `text.includes()`
   * rồi tự đặt CAO / NGHI_NGO / CHUA_THAY, kèm câu "An toàn: Chưa phát hiện dấu
   * hiệu lừa đảo phổ biến" — vừa là nhãn thứ tư bị §4.1 cấm tuyệt đối, vừa là
   * một kết luận KHÔNG ai kiểm. Và đây là màn con cháu nhìn để yên tâm về bố mẹ,
   * nên nó là chỗ tệ nhất để đặt một kết luận bịa.
   *
   * Giờ nó hỏi đúng đường mà bác dùng: `/api/analyze`, rồi hiện đúng thứ máy chủ
   * trả — kể cả `chuaKiem`.
   */
  const handleQuickAiCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryInput.trim()) return;

    setIsChecking(true);
    setQueryResult(null);
    try {
      const res = await fetch(api('/api/analyze'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vanBan: queryInput }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setQueryResult(await res.json());
    } catch {
      // §4.3 — hỏng mạng thì nói là hỏng mạng, KHÔNG đoán lấy một mức.
      setQueryResult({ khongGoiDuocMayChu: true });
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div id="kd-kiem-ho" tabIndex={-1} className="scroll-mt-24 outline-none lg:col-span-6 bg-white rounded-[28px] p-5 sm:p-6 border border-slate-200/80 shadow-[0_14px_35px_rgba(30,41,59,0.07)] flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <span className="text-[14px] font-extrabold text-slate-700 flex items-center gap-1.5">
            <Sparkles size={14} className="text-sky-600" />
            {tr("Quét nhanh tình huống / Số điện thoại")}
          </span>
          <span className="text-[14px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md">
            AI
          </span>
        </div>

        <form onSubmit={handleQuickAiCheck} className="space-y-3">
          {/*
            29/11/2026 — Ô VÀ NÚT XẾP DỌC Ở ĐIỆN THOẠI. Nút nằm đè trong ô thì ở 375px
            chỉ còn đọc được "Nhập tin nhắn, số" và chữ gõ vào chạy dưới nút.
            Từ sm trở lên nút vẫn nằm trong ô như cũ.
          */}
          <div className="relative flex flex-col gap-2 sm:block">
            <input
              type="text"
              value={queryInput}
              onChange={(e) => {
                setQueryInput(e.target.value);
                if (queryResult) setQueryResult(null);
              }}
              placeholder={tr("Nhập tin nhắn, số điện thoại hoặc tình huống bố mẹ gặp phải...")}
              className="w-full min-h-[52px] bg-slate-50 border border-slate-200 rounded-2xl pl-4 pr-4 sm:pr-32 py-3 text-[16px] font-medium text-slate-900 outline-none focus:border-sky-600 focus:bg-white transition-colors"
            />
            <button
              type="submit"
              disabled={!queryInput.trim() || isChecking}
              className="min-h-[52px] justify-center sm:min-h-0 sm:absolute sm:right-1.5 sm:top-1.5 sm:bottom-1.5 px-4 bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-white rounded-xl text-[14px] font-bold transition-all flex items-center gap-1"
            >
              {isChecking ? (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>{tr("Kiểm tra")}</span>
                  <Send size={12} />
                </>
              )}
            </button>
          </div>
        </form>

        {/*
          KẾT QUẢ TỪ MÁY CHỦ — nhãn nguyên văn từ catalog, lý do tra từ MÃ.

          §HĐ luật 3: `chuaKiem` không rỗng ⇒ BẮT BUỘC hiện, cùng cỡ chữ với
          nhãn. Đây là màn con cháu đọc rồi yên tâm — giấu phần "chưa kiểm
          được" ở đây là giấu đúng chỗ nguy hiểm nhất.
        */}
        {queryResult && (() => {
          const nhan = queryResult.nhan;
          const laCao = nhan === 'CAO';
          const laNghiNgo = nhan === 'NGHI_NGO';
          const khongGoiDuoc = queryResult.khongGoiDuocMayChu === true;

          const maChuaKiem = [...(queryResult.chuaKiem ?? [])];
          if (queryResult.aiDaChay === false && !maChuaKiem.includes('ai_khong_chay')) {
            maChuaKiem.push('ai_khong_chay');
          }
          const chuaKiem = traNhieu(CHUA_KIEM, maChuaKiem, lang);
          const lyDo = traNhieu(MA_LY_DO, queryResult.maLyDo ?? [], lang);

          return (
            <motion.div
              animate={{ y: 0 }}
              initial={{ y: 5 }}
              className={`mt-3 p-3.5 rounded-2xl border-2 text-[16px] font-medium flex flex-col gap-2 ${
                khongGoiDuoc
                  ? 'bg-slate-50 border-slate-300 text-slate-900'
                  : laCao
                    ? 'bg-red-50 border-red-400 text-red-950'
                    : laNghiNgo
                      ? 'bg-amber-50 border-amber-400 text-amber-950'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {laCao ? (
                  <ShieldAlert size={20} className="text-red-700 shrink-0 mt-0.5" />
                ) : laNghiNgo ? (
                  <AlertTriangle size={20} className="text-amber-700 shrink-0 mt-0.5" />
                ) : (
                  <Info size={20} className="text-slate-600 shrink-0 mt-0.5" />
                )}
                <p className="font-black text-[18px] leading-snug">
                  {khongGoiDuoc
                    ? tr('Chưa gửi đi kiểm được — mạng không đi.')
                    : (nhan ? tra(NHAN, nhan, lang) : tr('Chưa có kết quả'))}
                </p>
              </div>

              {lyDo.length > 0 && (
                <ul className="pl-1 flex flex-col gap-1">
                  {lyDo.slice(0, 6).map((cau) => (
                    <li key={cau} className="text-[16px] leading-snug">• {cau}</li>
                  ))}
                </ul>
              )}

              {chuaKiem.length > 0 && (
                <div className="border-t-2 border-slate-300 pt-2 mt-1">
                  <p className="text-[16px] font-black mb-1 flex items-center gap-1.5">
                    <EyeOff size={18} /> {tr('Những thứ chưa kiểm được')}
                  </p>
                  <ul className="pl-1 flex flex-col gap-1">
                    {chuaKiem.map((cau) => (
                      <li key={cau} className="text-[16px] leading-snug">• {cau}</li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div>
          );
        })()}
      </div>

      <div className="flex items-center justify-end pt-4 border-t border-slate-100 mt-4 text-[14px] text-slate-500">
        <button
          type="button"
          onClick={() => {
            setQueryInput(tr('Số lạ gọi yêu cầu chuyển tiền gấp để nộp phạt bưu kiện'));
          }}
          className="min-h-[44px] px-2 text-sky-700 font-bold hover:underline"
        >
          {tr("Thử các tình huống mẫu")}
        </button>
      </div>
    </div>
  );
}
