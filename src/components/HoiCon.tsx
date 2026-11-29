import { useEffect, useRef, useState } from 'react';
import { UserCheck, Phone, Smartphone } from 'lucide-react';
import { docPhien, hoiConDangGoi, docHoiCon, moLuongHoiCon, type KetQuaHoiCon } from '../tai-khoan';
import { goiDienThoai } from '../native';

/**
 * ═════ "KIỂM TRA MÁY CỦA CON" — nút của BỐ MẸ (chống giả giọng, giả video) ═════
 *
 * Có người gọi xưng là con, cháu (kể cả trong danh bạ hay số lạ, giọng/video có thể
 * giả bằng AI). Bác bấm một nút "Kiểm tra máy của con", Khoan Đã gửi tín hiệu thẳng
 * qua kênh độc lập tới ứng dụng trên máy của con:
 *   · Trong ~1–2 giây, máy con phản hồi đang hoạt động hoặc con bấm "Không phải con".
 *   · Con bấm "Con đang gọi" nếu đúng chính con vừa gọi bố mẹ.
 *
 * ⚠️ §4.3 — chưa ai trả lời / hết hạn / chưa gửi tới được ⇒ nói đúng thế, và đưa
 *    việc thực tế nhất: cúp máy, gọi lại số của con đã lưu.
 * ⚠️ §11 — chỉ thuật lại việc máy con phản hồi / con bấm. Không gán nhãn từ cấm.
 */
const TOI_DUOC = ['DA_DAY_DI', 'PUSH_DELIVERY_UNKNOWN'];

export interface ApiHoiCon {
  hoi: () => Promise<{ hoiId: string; hetHan: number; guiToi: { ten: string; trangThai: string }[] }>;
  doc: (id: string) => Promise<KetQuaHoiCon>;
  goi: (so: string) => void;
}
const API_THAT: ApiHoiCon = { hoi: hoiConDangGoi, doc: docHoiCon, goi: goiDienThoai };

export function HoiCon({ t, familyMembers, api, nhipMs = 1000, autoStart = false }: {
  t: (s: string) => string;
  familyMembers?: { name: string; phone: string }[];
  api?: ApiHoiCon;
  nhipMs?: number;
  autoStart?: boolean;
}) {
  const a = api ?? API_THAT;
  const [hoiId, setHoiId] = useState<string | null>(null);
  const [hetHan, setHetHan] = useState(0);
  const [khongToiAi, setKhongToiAi] = useState(false);
  const [kq, setKq] = useState<KetQuaHoiCon | null>(null);
  const [dangGui, setDangGui] = useState(false);
  const [loi, setLoi] = useState(false);
  const [bayGio, setBayGio] = useState(Date.now());
  const daTuGui = useRef(false);
  const con = familyMembers?.find((n) => n.phone);

  const hoi = async () => {
    setDangGui(true); setLoi(false);
    try {
      const r = await a.hoi();
      setHoiId(r.hoiId); setHetHan(r.hetHan); setBayGio(Date.now());
      setKhongToiAi(!r.guiToi.some((g) => TOI_DUOC.includes(g.trangThai)));
    } catch { setLoi(true); } finally { setDangGui(false); }
  };

  useEffect(() => {
    if (!autoStart || daTuGui.current || hoiId) return;
    if (!api && docPhien() === null) return;
    daTuGui.current = true;
    void hoi();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);

  useEffect(() => {
    if (!hoiId) return;
    let huy = false;
    const tai = () => a.doc(hoiId).then((r) => { if (!huy) setKq(r); }).catch(() => undefined);
    void tai();
    const dungLuong = !api ? moLuongHoiCon((ev) => {
      if (huy || ev.hoiId !== hoiId) return;
      if (ev.loai === 'may_con' || ev.loai === 'tra_loi') void tai();
    }) : () => {};
    const id = window.setInterval(() => { setBayGio(Date.now()); void tai(); }, nhipMs);
    return () => { huy = true; dungLuong(); window.clearInterval(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hoiId]);

  // Màn trình diễn không có phiên đăng nhập — bản giả lập thay chỗ máy chủ.
  if (!api && docPhien() === null) return null;

  const nutGoiLai = con && (
    <button type="button" onClick={() => a.goi(con.phone)}
      className="w-full min-h-[56px] rounded-full border-2 border-[#e4d7ff] bg-white text-[color:var(--color-ink)] font-black text-[17px] px-4 leading-snug flex items-center justify-center gap-2 shadow-[0_6px_14px_-8px_rgba(90,30,160,0.35)]">
      <Phone size={20} aria-hidden="true" /> {t('Gọi số của {ten} đã lưu').replace('{ten}', con.name)}
    </button>
  );

  if (!hoiId) {
    return (
      <div className="flex flex-col gap-2 mb-5">
        <button type="button" onClick={() => { void hoi(); }} disabled={dangGui} data-vai-tro="nut-chinh"
          className="w-full min-h-[64px] rounded-full bg-[#6d28d9] text-white font-black text-[18px] px-5 leading-snug flex items-center justify-center gap-3 shadow-[0_12px_24px_-12px_rgba(109,40,217,0.7)] disabled:opacity-60">
          <UserCheck size={26} aria-hidden="true" className="shrink-0" /> {t('Kiểm tra máy của con')}
        </button>
        <p className="text-[14px] font-semibold text-center text-[#5b21b6] leading-snug px-2">
          {t('Họ xưng là con? Hỏi con ngay')}
        </p>
        {loi && <p role="alert" className="text-[15px] font-bold text-[#92400e] leading-snug">{t('Chưa hỏi được. Bác cúp máy, gọi lại số của con đã lưu.')}</p>}
        {loi && nutGoiLai}
      </div>
    );
  }

  const khong = kq?.traLoi.filter((x) => x.traLoi === 'KHONG') ?? [];
  const co = kq?.traLoi.filter((x) => x.traLoi === 'CO') ?? [];
  const mayCon = kq?.mayConHoatDong ?? [];
  const conLai = Math.max(0, Math.round((hetHan - bayGio) / 1000));
  const hetGio = kq ? !kq.conHan : conLai === 0;

  if (khong.length > 0) {
    return (
      <div role="alert" className="rounded-[28px] bg-red-700 text-white p-5 mb-5 flex flex-col gap-3 shadow-[0_14px_28px_-14px_rgba(185,28,28,0.7)]">
        <p className="text-[22px] font-black leading-snug">{t('Người đang gọi không phải con của bác.')}</p>
        {khong.map((x) => (
          <p key={x.ten} className="text-[18px] font-bold leading-snug">{t('{ten} bấm: không phải {ten} gọi.').split('{ten}').join(x.ten)}</p>
        ))}
        <p className="text-[24px] font-black leading-snug">{t('Bác cúp máy đi.')}</p>
        {nutGoiLai}
      </div>
    );
  }
  if (co.length > 0) {
    return (
      <div role="status" className="rounded-[28px] bg-white text-[color:var(--color-ink)] border-2 border-[#e4d7ff] p-5 mb-5 flex flex-col gap-2 shadow-[0_10px_24px_-14px_rgba(90,30,160,0.35)]">
        {co.map((x) => (
          <p key={x.ten} className="text-[20px] font-black leading-snug">{t('{ten} bấm: đúng {ten} đang gọi.').split('{ten}').join(x.ten)}</p>
        ))}
        <p className="text-[15px] font-bold text-[#5b21b6] leading-snug">{t('Dù vậy, bác chưa chuyển tiền hay đọc mã nhé.')}</p>
      </div>
    );
  }
  if (khongToiAi || hetGio) {
    return (
      <div role="alert" className="rounded-[28px] bg-amber-300 text-amber-950 p-5 mb-5 flex flex-col gap-3">
        <p className="text-[19px] font-black leading-snug">
          {khongToiAi ? t('Máy con chưa nhận được câu hỏi.') : t('Con chưa trả lời.')}
        </p>
        <p className="text-[17px] font-bold leading-snug">{t('Bác cúp máy, gọi lại số của con đã lưu.')}</p>
        {nutGoiLai}
      </div>
    );
  }
  const phut = Math.floor(conLai / 60);
  const giay = String(conLai % 60).padStart(2, '0');
  return (
    <div role="status" aria-live="polite" className="rounded-[28px] bg-white text-[color:var(--color-ink)] border-2 border-[#e4d7ff] p-5 mb-5 flex flex-col gap-2 shadow-[0_10px_24px_-14px_rgba(90,30,160,0.35)]">
      <p className="text-[19px] font-black leading-snug">{t('Đang hỏi con…')}</p>
      {mayCon.length > 0 && (
        <div role="alert" className="rounded-2xl bg-red-700 text-white p-3.5 flex flex-col gap-1">
          {mayCon.map((m) => (
            <p key={m.ten} className="text-[16px] font-black leading-snug flex items-center gap-2">
              <Smartphone size={18} aria-hidden="true" className="shrink-0" />
              {t('Máy của {ten} vừa phản hồi đang hoạt động bình thường.').split('{ten}').join(m.ten)}
            </p>
          ))}
          <p className="text-[14px] font-bold leading-snug">
            {t('Nếu người gọi bảo con đang gặp nạn hoặc mất máy, người đang gọi không phải con của bác.')}
          </p>
        </div>
      )}
      <p className="text-[15px] font-bold text-[#5b21b6] tabular-nums">{t('Còn {t}').replace('{t}', `${phut}:${giay}`)}</p>
    </div>
  );
}
