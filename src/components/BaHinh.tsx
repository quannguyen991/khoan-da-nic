import { useEffect, useRef, useState } from 'react';
import { BanknoteX, PhoneCall, PhoneOff, Volume2, Vibrate, VibrateOff } from 'lucide-react';
import { BA_HINH, GIONG_DOC, tra, type Lang } from '../catalog';
import { docChonGiong } from '../lib/giong-doc';
import { docTo, rungTho } from '../native';
import { KHUNG_TOI, NUT_PHU_TOI } from './kieu-man-canh-bao';
import { docXungHo } from '../lib/xung-ho';

/**
 * BA HÌNH + NHỊP THỞ cho màn CAO / NGHI_NGO (27/12/2026).
 *
 * Người đọc chữ khó phải hiểu được bằng hình: mỗi việc có MÀU + HÌNH VẼ KHÁC NHAU + CHỮ NGẮN + GIỌNG ĐỌC,
 * không dựa riêng vào màu (SC 1.4.1): hai việc "đừng" có gạch chéo, việc "nên" thì không. Hình trên nền trắng
 * từ 7:1 — có test tính lại từ mã màu ở đây.
 * Ba vòng tròn cùng cỡ, cùng nền: đây là HÌNH CHỈ DẪN, không phải nút, nên không có viền kiểu nút.
 * ⚠️ KHÔNG CÓ ĐỒNG HỒ TỰ ĐÓNG (SC 2.2.3). Nhịp thở tự ngừng rung sau một phút, màn vẫn ở nguyên.
 * ⚠️ Đây là mục tiêu thiết kế theo WCAG 2.2, chưa được kiểm toán tiếp cận (§11).
 */
export const MAU_HINH = { dung: '#8b0000', nen: '#0b4a20' } as const;

const HINH = [
  { ma: 'CUP_MAY', Icon: PhoneOff, mau: MAU_HINH.dung },
  { ma: 'GIU_TIEN', Icon: BanknoteX, mau: MAU_HINH.dung },
  { ma: 'GOI_NGUOI_THAN', Icon: PhoneCall, mau: MAU_HINH.nen },
] as const;

export function BaHinh({ lang }: { lang: Lang }) {
  const [hong, setHong] = useState(false);
  const chu = (ma: string) => tra(BA_HINH, ma, lang) ?? '';
  const doc = () => {
    const goi = tra(GIONG_DOC, `GOI_${docXungHo() === 'ban' ? 'ban' : docChonGiong().loiGoi}`, lang) ?? '';
    void docTo([goi, ...HINH.map((h) => `${chu(h.ma)}.`)].join(' '), lang === 'en' ? 'en-US' : 'vi-VN').then((k) => setHong(!k.ok));
  };
  return (
    <section aria-label={chu('TIEU_DE')} className={KHUNG_TOI}>
      <ol className="grid grid-cols-3 gap-2">
        {HINH.map(({ ma, Icon, mau }) => (
          <li key={ma} className="flex flex-col items-center gap-2 text-center">
            <span aria-hidden="true" className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-white" style={{ color: mau }}>
              <Icon size={34} strokeWidth={2.4} />
            </span>
            <span className="text-[17px] font-bold leading-snug">{chu(ma)}</span>
          </li>
        ))}
      </ol>
      <button type="button" onClick={doc} className={`${NUT_PHU_TOI} mt-4`}><Volume2 size={22} aria-hidden="true" />{chu('NGHE')}</button>
      {hong && <p role="alert" className="mt-2 text-[16px] font-bold leading-snug">{tra(GIONG_DOC, 'KHONG_GIONG', lang)}</p>}
    </section>
  );
}

const KHOA_RUNG = 'khoan_da_rung_tho';
const HIT_MS = 4000;
const THO_MS = 6000;

/** Tiếng nền rất nhỏ, lên xuống theo nhịp thở. Trả về hàm tắt. */
function batTieng(): () => void {
  try {
    const A = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!A) return () => {};
    const ctx = new A(); const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = 196; g.gain.value = 0;
    for (let i = 0, t = ctx.currentTime; i < 6; i += 1, t += 10) {
      g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.08, t + 4); g.gain.linearRampToValueAtTime(0.001, t + 10);
    }
    o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 60);
    return () => { void ctx.close().catch(() => {}); };
  } catch { return () => {}; }
}

export function NhipTho({ lang }: { lang: Lang }) {
  const [hit, setHit] = useState(true);
  const [bat, setBat] = useState(() => { try { return localStorage.getItem(KHOA_RUNG) !== 'tat'; } catch { return true; } });
  /** `null` = chưa biết; `false` = máy không chỉnh được độ mạnh rung ⇒ dùng hình và tiếng, KHÔNG rung giật. */
  const [rungDuoc, setRungDuoc] = useState<boolean | null>(null);
  const [tieng, setTieng] = useState(false);
  const tatTieng = useRef<() => void>(() => {});
  const chu = (ma: string) => tra(BA_HINH, ma, lang) ?? '';

  useEffect(() => {
    const h = window.setTimeout(() => setHit((x) => !x), hit ? HIT_MS : THO_MS);
    return () => window.clearTimeout(h);
  }, [hit]);
  useEffect(() => {
    let con = true;
    void rungTho(bat).then((k) => { if (con) setRungDuoc(k); });
    return () => { con = false; void rungTho(false); };
  }, [bat]);
  useEffect(() => () => tatTieng.current(), []);

  const doiRung = () => {
    const moi = !bat;
    setBat(moi);
    try { localStorage.setItem(KHOA_RUNG, moi ? 'bat' : 'tat'); } catch { /* chỉ không nhớ cho lần sau */ }
  };
  const doiTieng = () => { tatTieng.current(); tatTieng.current = tieng ? () => {} : batTieng(); setTieng(!tieng); };
  return (
    <section aria-label={chu('NHIP_THO')} className={KHUNG_TOI}>
      <div className="flex items-center justify-center gap-4">
        <span aria-hidden="true" className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full border-2 border-white/30">
          <span
            className="block h-[48px] w-[48px] rounded-full bg-white motion-reduce:!transform-none motion-reduce:!transition-none"
            style={{ transform: hit ? 'scale(1)' : 'scale(0.4)', transition: `transform ${hit ? HIT_MS : THO_MS}ms ease-in-out` }}
          />
        </span>
        {/* Không `aria-live`: đọc lại mỗi 4 giây là tra tấn người dùng trình đọc màn hình.
            Bề ngang cố định để đổi câu không làm vòng tròn nhảy chỗ. */}
        <p className="w-[190px] text-[19px] font-bold leading-snug">{chu(hit ? 'HIT' : 'THO')}</p>
      </div>
      {rungDuoc === false && bat ? (
        <button type="button" aria-pressed={tieng} onClick={doiTieng} className={`${NUT_PHU_TOI} mt-4`}><Volume2 size={22} aria-hidden="true" />{chu(tieng ? 'TAT_TIENG' : 'BAT_TIENG')}</button>
      ) : (
        <button type="button" aria-pressed={bat} onClick={doiRung} className={`${NUT_PHU_TOI} mt-4`}>
          {bat ? <VibrateOff size={22} aria-hidden="true" /> : <Vibrate size={22} aria-hidden="true" />}{chu(bat ? 'TAT_RUNG' : 'BAT_RUNG')}
        </button>
      )}
    </section>
  );
}
