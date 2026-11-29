import { useEffect, useState } from 'react';
import { ChevronLeft, Check } from 'lucide-react';
import type { ViewState } from '../App';
import {
  docPhien, dangKy, dangNhap, docQuyTacBao, datQuyTacBao,
  docChoConNhacKhan, datChoConNhacKhan, LoiTaiKhoan,
  type HoSo, type NguoiDaGhep, type QuyTacBao,
} from '../tai-khoan';
import { ManGhepConChau } from './GhepConChau';
import { GhiLoiNhan } from './GhiLoiNhan';
import { laApk, xinQuyenGoiThang, xinQuyenGuiSms } from '../native';
import { docVongTron } from '../lib/vong-tron-gia-dinh';
import { sachSo } from '../lib/sms-bao-con';
import { dongBoNhipBaoVe } from '../lib/nhip-bao-ve';

/**
 * ═════ CON CHÁU CÀI GIÚP — làm trên MÁY BỐ MẸ, con ngồi cạnh ═════
 * Phần 2 "Cầu dao gia đình", 23/9/2026.
 *
 * Người cài app cho người già thường là con cháu. Đo trước đó: màn giới thiệu 4
 * trang không bước nào xin số con, nên nút gọi khẩn cấp mặc định TRỐNG.
 *
 * Năm bước, mỗi màn một việc, bước nào (trừ tài khoản) cũng bỏ qua được:
 *   tai_khoan → noi_may → loi_nhan → quy_tac → dien_tap
 *
 * ⚠️ §12 — công tắc "báo cho con" MẶC ĐỊNH TẮT, bố mẹ tự bật.
 * ⚠️ Lời nhắn giọng chỉ nằm trên máy này (người dùng chọn 23/9).
 * ⚠️ Bước nối máy NHÚNG đúng màn ghép đã có (`ManGhepConChau nhung`) — một luồng
 *    mã duy nhất, cùng lời dặn chống lừa đứng trên mã.
 */
type Buoc = 'tai_khoan' | 'noi_may' | 'loi_nhan' | 'quy_tac' | 'dien_tap';
const THU_TU: Buoc[] = ['tai_khoan', 'noi_may', 'loi_nhan', 'quy_tac', 'dien_tap'];

const LOI_TK: Record<string, string> = {
  SO_DA_DUOC_DANG_KY: 'Số này đã có tài khoản. Bấm "Đã có tài khoản? Đăng nhập" nhé.',
  SO_DIEN_THOAI_KHONG_HOP_LE: 'Số điện thoại chưa đúng.',
  THIEU_TEN: 'Cần nhập tên gọi của bố mẹ.',
  MAT_KHAU_QUA_NGAN: 'Mật khẩu cần ít nhất 6 ký tự.',
  SAI_SO_HOAC_MAT_KHAU: 'Số hoặc mật khẩu chưa đúng.',
  THU_LAI_SAU: 'Chờ một lát rồi thử lại nhé.',
};

export function ManConCaiGiup({ t, setView, onDangNhapXong, onDanhSachGhep, onDienTap }: {
  t: (s: string) => string;
  setView: (v: ViewState) => void;
  onDangNhapXong: (hs: HoSo) => void;
  onDanhSachGhep: (ds: NguoiDaGhep[]) => void;
  onDienTap: () => void;
}) {
  const [buoc, setBuoc] = useState<Buoc>(docPhien() ? 'noi_may' : 'tai_khoan');
  const [so, setSo] = useState('');
  const [ten, setTen] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [loi, setLoi] = useState<string | null>(null);
  const [dangLam, setDangLam] = useState(false);
  const [quyTac, setQuyTac] = useState<QuyTacBao>({ baoKhiCao: false, baoQuaSms: false, baoKhiNghiNgo: false, baoKhiChuaKiem: false, baoKhiOtpTrongCuocGoi: false, choConXemBaoVe: false });
  const [daLuuQuyTac, setDaLuuQuyTac] = useState(false);
  const [choConNhacKhan, setChoConNhacKhan] = useState(false);
  /*
   * ⚠️ `laApk()` TRẢ PROMISE (phải hỏi cầu nối native). Viết `laApk() && …` thẳng
   * trong JSX là điều kiện LUÔN ĐÚNG — công tắc chỉ-APK sẽ hiện cả trên web. Hỏi
   * một lần lúc mở màn, cùng cách App.tsx làm (`dangChayApk`).
   */
  const [dangChayApk, setDangChayApk] = useState(false);
  useEffect(() => { void laApk().then(setDangChayApk).catch(() => setDangChayApk(false)); }, []);
  /** Phần 4 — quyền gọi thẳng (CALL_PHONE). `null` = chưa hỏi. Từ chối thì nút gọi vẫn mở bàn phím quay số. */
  const [quyenGoiThang, setQuyenGoiThang] = useState<boolean | null>(null);
  const xinGoiThang = async () => { setQuyenGoiThang((await xinQuyenGoiThang()) === true); };

  /*
   * 3/10/2026 — "NHẮN SMS CHO CON KHI THÔNG BÁO KHÔNG TỚI ĐƯỢC" (chỉ APK). Xin quyền SEND_SMS NGAY LÚC
   * bác bấm công tắc, không xin lúc cài. Từ chối ⇒ công tắc KHÔNG bật (không lưu "bật" mà không gửi
   * được — §4.3). Công tắc này chỉ cho phép đường SMS; có báo con hay không vẫn do công tắc của từng
   * mức quyết định, nên bật nó một mình không làm máy nhắn gì cả.
   */
  const [loiSms, setLoiSms] = useState<string | null>(null);
  const coSoCuaCon = () => {
    try {
      const ds: { phone?: string }[] = JSON.parse(localStorage.getItem('familyMembers') || '[]');
      if (Array.isArray(ds) && ds.some((m) => sachSo(m?.phone))) return true;
    } catch { /* kho hỏng: coi như chưa có */ }
    return docVongTron().nguoiThan.some((n) => sachSo(n.dienThoai));
  };
  const doiSms = async (bat: boolean) => {
    setLoiSms(null);
    if (bat) {
      if ((await xinQuyenGuiSms()) !== true) { setLoiSms(t('Chưa bật được: máy chưa cho phép gửi tin nhắn SMS.')); return; }
      if (!coSoCuaCon()) setLoiSms(t('Chưa có số của con trên máy này nên chưa nhắn SMS được.'));
    }
    await luuQuyTac({ ...quyTac, baoQuaSms: bat });
  };

  useEffect(() => {
    if (buoc !== 'quy_tac' || !docPhien()) return;
    void docQuyTacBao().then(setQuyTac).catch(() => undefined);
    void docChoConNhacKhan().then((r) => setChoConNhacKhan(r.choConNhacKhan === true)).catch(() => undefined);
  }, [buoc]);

  const tiep = () => {
    const sau = THU_TU[THU_TU.indexOf(buoc) + 1];
    setLoi(null);
    if (sau) setBuoc(sau); else setView('home');
  };

  const vaoTaiKhoan = async (moi: boolean) => {
    setDangLam(true);
    setLoi(null);
    try {
      const hs = moi ? await dangKy(so, matKhau, ten) : await dangNhap(so, matKhau);
      onDangNhapXong(hs);
      setBuoc('noi_may');
    } catch (e) {
      const ma = e instanceof LoiTaiKhoan ? e.ma : '';
      setLoi(t(LOI_TK[ma] ?? 'Chưa kết nối được máy chủ. Thử lại sau nhé.'));
    } finally {
      setDangLam(false);
    }
  };

  const luuQuyTac = async (moi: QuyTacBao) => {
    setQuyTac(moi);
    setDaLuuQuyTac(false);
    setLoi(null);
    try {
      const daLuu = await datQuyTacBao(moi);
      setQuyTac(daLuu);
      setDaLuuQuyTac(true);
      // Vừa bật/tắt "cho con xem máy còn được bảo vệ" ⇒ báo (hoặc thu hồi) ngay, không đợi lần mở sau.
      if (daLuu.choConXemBaoVe !== quyTac.choConXemBaoVe) void dongBoNhipBaoVe({ ep: true });
    } catch {
      setLoi(t('Chưa lưu được. Kiểm tra mạng rồi thử lại.'));
    }
  };

  const o = 'w-full min-h-[56px] rounded-[18px] border-2 border-slate-300 focus:border-[#6d28d9] px-4 text-[18px] text-slate-900 outline-none';
  const nutChinh = 'w-full min-h-[56px] rounded-[18px] bg-[#6d28d9] text-white font-black text-[17px] px-3 leading-snug disabled:opacity-60';
  const nutPhu = 'w-full min-h-[52px] rounded-[18px] border-2 border-slate-400 text-slate-700 font-bold text-[16px] px-3 leading-snug';
  const soBuoc = THU_TU.indexOf(buoc) + 1;

  return (
    <div className="p-4 pb-24 max-w-xl mx-auto w-full overflow-y-auto">
      <button
        type="button"
        onClick={() => setView('home')}
        className="min-h-[52px] min-w-[52px] flex items-center gap-1 text-[#2e1065] font-bold text-[15px]"
      >
        <ChevronLeft size={22} aria-hidden="true" /> {t('Quay lại')}
      </button>
      <p className="text-[15px] font-bold text-[#6d28d9] mt-1">{t('Bước {i}/5').replace('{i}', String(soBuoc))}</p>

      {buoc === 'tai_khoan' && (
        <section className="flex flex-col gap-3 mt-2">
          <h1 className="text-[24px] font-black text-[#2e1065] leading-snug">{t('Tài khoản cho bố mẹ')}</h1>
          <p className="text-[16px] text-slate-700 leading-relaxed">{t('Dùng số điện thoại của bố mẹ. Mật khẩu để con giữ giúp.')}</p>
          <label className="text-[15px] font-bold text-slate-700" htmlFor="cg-so">{t('Số điện thoại của bố mẹ')}</label>
          <input id="cg-so" inputMode="tel" autoComplete="tel" value={so} onChange={(e) => setSo(e.target.value)} className={o} />
          <label className="text-[15px] font-bold text-slate-700" htmlFor="cg-ten">{t('Tên gọi (để con cháu nhận ra)')}</label>
          <input id="cg-ten" value={ten} onChange={(e) => setTen(e.target.value)} className={o} />
          <label className="text-[15px] font-bold text-slate-700" htmlFor="cg-mk">{t('Mật khẩu')}</label>
          <input id="cg-mk" type="password" autoComplete="new-password" value={matKhau} onChange={(e) => setMatKhau(e.target.value)} className={o} />
          {loi && <p role="alert" className="text-[15px] font-bold text-rose-800 leading-snug">{loi}</p>}
          <button type="button" disabled={dangLam} onClick={() => { void vaoTaiKhoan(true); }} className={nutChinh}>{t('Tạo tài khoản')}</button>
          <button type="button" disabled={dangLam} onClick={() => { void vaoTaiKhoan(false); }} className={nutPhu}>{t('Đã có tài khoản? Đăng nhập')}</button>
        </section>
      )}

      {buoc === 'noi_may' && (
        <section className="flex flex-col gap-3 mt-2">
          <h1 className="text-[24px] font-black text-[#2e1065] leading-snug">{t('Nối với máy của con')}</h1>
          <p className="text-[16px] text-slate-700 leading-relaxed">{t('Trên máy con: mở Khoan Đã → "Con cháu" → nhập mã.')}</p>
          <ManGhepConChau t={t} setView={setView} nhung onDanhSach={onDanhSachGhep} />
          <button type="button" onClick={tiep} className={nutChinh}>{t('Tiếp tục')}</button>
        </section>
      )}

      {buoc === 'loi_nhan' && (
        <section className="flex flex-col gap-3 mt-2">
          <h1 className="text-[24px] font-black text-[#2e1065] leading-snug">{t('Lời nhắn bằng giọng của con')}</h1>
          <p className="text-[16px] text-slate-700 leading-relaxed">{t('Khi có nguy hiểm cao, máy sẽ phát lời nhắn này thay cho giọng máy đọc.')}</p>
          <GhiLoiNhan t={t} />
          <button type="button" onClick={tiep} className={nutChinh}>{t('Tiếp tục')}</button>
        </section>
      )}

      {buoc === 'quy_tac' && (
        <section className="flex flex-col gap-3 mt-2">
          <h1 className="text-[24px] font-black text-[#2e1065] leading-snug">{t('Báo cho con khi có chuyện')}</h1>
          <p className="text-[16px] text-slate-700 leading-relaxed">{t('Chỉ báo mức nguy hiểm và loại tình huống. Nội dung tin nhắn không gửi đi đâu.')}</p>
          <label className="flex items-center gap-3 min-h-[56px] rounded-[18px] border-2 border-[#2e1065] px-4 py-3">
            <input
              type="checkbox"
              className="w-6 h-6 shrink-0"
              checked={quyTac.baoKhiCao}
              onChange={(e) => { void luuQuyTac({ ...quyTac, baoKhiCao: e.target.checked }); }}
            />
            <span className="text-[16px] font-bold text-[#2e1065] leading-snug">{t('Báo cho con khi Khoan Đã thấy nguy hiểm cao')}</span>
          </label>
          {/*
            3/10/2026 — HAI MỨC NỮA, MỖI MỨC MỘT CÔNG TẮC RIÊNG, MẶC ĐỊNH TẮT (§12). Bác (hoặc con
            ngồi cạnh bác) tự bấm; không mức nào bật kéo theo mức khác, và không có nút "bật hết".
          */}
          <label className="flex items-center gap-3 min-h-[56px] rounded-[18px] border-2 border-[#2e1065] px-4 py-3">
            <input
              type="checkbox"
              className="w-6 h-6 shrink-0"
              checked={quyTac.baoKhiNghiNgo}
              onChange={(e) => { void luuQuyTac({ ...quyTac, baoKhiNghiNgo: e.target.checked }); }}
            />
            <span className="text-[16px] font-bold text-[#2e1065] leading-snug">{t('Báo cho con khi có dấu hiệu đáng ngờ (cảnh báo gấp)')}</span>
          </label>
          <label className="flex items-center gap-3 min-h-[56px] rounded-[18px] border-2 border-[#2e1065] px-4 py-3">
            <input
              type="checkbox"
              className="w-6 h-6 shrink-0"
              checked={quyTac.baoKhiChuaKiem}
              onChange={(e) => { void luuQuyTac({ ...quyTac, baoKhiChuaKiem: e.target.checked }); }}
            />
            <span className="text-[16px] font-bold text-[#2e1065] leading-snug">{t('Báo cho con khi Khoan Đã chưa kiểm được một thứ bác gửi (tin nhắn đơn giản)')}</span>
          </label>
          {dangChayApk && (
            <label className="flex items-center gap-3 min-h-[56px] rounded-[18px] border-2 border-[#2e1065] px-4 py-3">
              <input
                type="checkbox"
                className="w-6 h-6 shrink-0"
                checked={quyTac.baoQuaSms}
                onChange={(e) => { void doiSms(e.target.checked); }}
              />
              <span className="flex flex-col gap-0.5">
                <span className="text-[16px] font-bold text-[#2e1065] leading-snug">{t('Nhắn SMS cho con khi thông báo không tới được')}</span>
                <span className="text-[14px] text-slate-700 leading-snug">{t('Máy bố mẹ tự gửi, tốn tiền tin nhắn của bố mẹ. Chỉ có tên và mức, không có nội dung tin. Chỉ gửi cho mức bác đã bật ở trên.')}</span>
              </span>
            </label>
          )}
          {loiSms && <p role="status" className="text-[14px] font-semibold text-slate-700 leading-snug">{loiSms}</p>}
          {dangChayApk && (
            <label className="flex items-center gap-3 min-h-[56px] rounded-[18px] border-2 border-[#2e1065] px-4 py-3">
              <input
                type="checkbox"
                className="w-6 h-6 shrink-0"
                checked={quyTac.baoKhiOtpTrongCuocGoi}
                onChange={(e) => { void luuQuyTac({ ...quyTac, baoKhiOtpTrongCuocGoi: e.target.checked }); }}
              />
              <span className="text-[16px] font-bold text-[#2e1065] leading-snug">{t('Báo cho con khi máy nhận mã OTP trong lúc đang có cuộc gọi')}</span>
            </label>
          )}
          {/*
            CÔNG TẮC THỨ BA (23/9/2026) — "máy bố mẹ còn được bảo vệ không?". Mặc định TẮT
            (§12). Câu phụ nói đúng thứ gì được gửi — và thứ gì KHÔNG.
          */}
          <label className="flex items-center gap-3 min-h-[56px] rounded-[18px] border-2 border-[#2e1065] px-4 py-3">
            <input
              type="checkbox"
              className="w-6 h-6 shrink-0 accent-[#6d28d9]"
              checked={quyTac.choConXemBaoVe}
              onChange={(e) => { void luuQuyTac({ ...quyTac, choConXemBaoVe: e.target.checked }); }}
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-[16px] font-bold text-[#2e1065] leading-snug">{t('Cho con xem máy này còn được bảo vệ không')}</span>
              <span className="text-[14px] text-slate-700 leading-snug">{t('Chỉ gửi bật/tắt của các quyền bảo vệ. Không gửi tin nhắn, vị trí hay pin.')}</span>
            </span>
          </label>
          <label className="flex items-center gap-3 min-h-[56px] rounded-[18px] border-2 border-[#2e1065] px-4 py-3">
            <input
              type="checkbox"
              className="w-6 h-6 shrink-0 accent-[#6d28d9]"
              checked={choConNhacKhan}
              onChange={(e) => {
                const bat = e.target.checked;
                setChoConNhacKhan(bat);
                void datChoConNhacKhan(bat).then((r) => setChoConNhacKhan(r.choConNhacKhan)).catch(() => undefined);
              }}
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-[16px] font-bold text-[#2e1065] leading-snug">{t('Cho phép con nhắn khẩn trực tiếp lên màn hình của bác')}</span>
              <span className="text-[14px] text-slate-700 leading-snug">{t('Khi con cháu thấy dấu hiệu đáng ngờ, con có thể bấm nút nhắc bác khoan chuyển tiền.')}</span>
            </span>
          </label>
          {/*
            PHẦN 4 (23/9/2026) — CHỈ BẢN APK: quyền để máy tự làm được việc ở lúc cần.
            Mỗi quyền bác tự bấm cho phép; từ chối thì phần đó rơi về cách cũ.
          */}
          {dangChayApk && (
            <div className="flex flex-col gap-2 rounded-[18px] border-2 border-slate-300 p-4">
              <p className="text-[16px] font-bold text-[#2e1065] leading-snug">{t('Để máy tự giúp bố mẹ lúc đang có cuộc gọi')}</p>
              <button type="button" onClick={() => { void xinGoiThang(); }} className={nutPhu}>
                {quyenGoiThang ? t('Đã cho phép gọi thẳng') : t('Cho phép nút gọi con đổ chuông ngay')}
              </button>
              {quyenGoiThang === false && (
                <p role="status" className="text-[14px] font-semibold text-slate-700 leading-snug">{t('Chưa cho phép. Nút gọi sẽ mở bàn phím quay số như cũ.')}</p>
              )}
              <button type="button" onClick={() => setView('notifications')} className={nutPhu}>
                {t('Bật theo dõi cuộc gọi và đọc thông báo')}
              </button>
            </div>
          )}
          {daLuuQuyTac && (
            <p role="status" className="text-[15px] font-bold text-emerald-800 flex items-center gap-1">
              <Check size={18} aria-hidden="true" /> {t('Đã lưu')}
            </p>
          )}
          {loi && <p role="alert" className="text-[15px] font-bold text-rose-800 leading-snug">{loi}</p>}
          <button type="button" onClick={tiep} className={nutChinh}>{t('Tiếp tục')}</button>
        </section>
      )}

      {buoc === 'dien_tap' && (
        <section className="flex flex-col gap-3 mt-2">
          <h1 className="text-[24px] font-black text-[#2e1065] leading-snug">{t('Tập một lần cho quen')}</h1>
          <p className="text-[16px] text-slate-700 leading-relaxed">{t('Bấm "Thử" để xem màn khẩn cấp. Bố mẹ tập bấm nút gọi con. Đây chỉ là diễn tập.')}</p>
          <button type="button" onClick={onDienTap} className={nutChinh}>{t('Thử')}</button>
          <button type="button" onClick={() => setView('home')} className={nutPhu}>{t('Xong')}</button>
        </section>
      )}

      {buoc !== 'tai_khoan' && buoc !== 'dien_tap' && (
        <button type="button" onClick={tiep} className="w-full min-h-[52px] mt-2 text-[15px] font-bold text-slate-600 underline">
          {t('Bỏ qua bước này')}
        </button>
      )}
    </div>
  );
}
