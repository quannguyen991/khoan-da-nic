import { useEffect, useState } from 'react';
import {
  BellRing, Check, HeartHandshake, Megaphone, Phone, PhoneOff,
  Keyboard, Settings2, ShieldAlert, Smartphone, Volume2, X,
} from 'lucide-react';
import type { ViewState } from '../App';
import { TRUNG_TAM_BAO_VE as CHU, tra, type Lang } from '../catalog';
import { datCuChiCuuGiu, docCauCuuGiu, trangThaiCuChiCuuGiu } from '../native';
import { CongTac, DauMan, HangMuc, NhomHang } from './DauMan';

type TrangThai = { hoTro: boolean; dangBat: boolean; latMay: boolean; lacMay: boolean; dangLangNghe: boolean };

const macDinh: TrangThai = { hoTro: false, dangBat: false, latMay: false, lacMay: false, dangLangNghe: false };

export function TrungTamBaoVe({
  setView, lang, onTriggerEmergency, initialSafeExit = false, onMoCoPilotDemo, onKiemThuMau,
}: {
  setView: (view: ViewState) => void;
  lang: Lang;
  onTriggerEmergency: () => void;
  initialSafeExit?: boolean;
  onMoCoPilotDemo?: (cheDo: 'mo_ngan_hang_nfc_trong_cuoc_goi' | 'mo_dieu_khien_tu_xa_trong_cuoc_goi' | 'bat_tro_nang_trong_cuoc_goi' | 'thu_hoi_trong_cuoc_goi') => void;
  onKiemThuMau?: (vanBan: string) => void;
}) {
  const [trangThai, setTrangThai] = useState<TrangThai>(macDinh);
  const [loi, setLoi] = useState('');
  const [manThoat, setManThoat] = useState(initialSafeExit);
  const [dangDoc, setDangDoc] = useState(false);
  const [loiDoc, setLoiDoc] = useState(false);
  const chu = (ma: string) => tra(CHU, ma, lang) ?? '';
  const phatCau = async (noiDung: string) => {
    const ok = await docCauCuuGiu(noiDung);
    setDangDoc(ok);
    setLoiDoc(!ok);
  };

  const capNhat = async () => {
    const kq = await trangThaiCuChiCuuGiu();
    if (kq) setTrangThai(kq);
  };
  useEffect(() => { void capNhat(); }, []);

  const doiCuChi = async (khoa: 'latMay' | 'lacMay', bat: boolean) => {
    setLoi('');
    const kq = await datCuChiCuuGiu({ [khoa]: bat });
    if (!kq) { setLoi(chu('GESTURE_APK_ONLY')); return; }
    setTrangThai(kq);
  };

  const khungThe = 'kinh rounded-[26px] p-4';
  const nutGoc = 'min-h-[56px] w-full rounded-[28px] px-4 py-3 text-left text-[16px] font-bold';
  const nut = `${nutGoc} nut-trang`;

  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-28 pt-4 text-[#1e1b4b]">
      <DauMan ve={() => setView('home')} nhanVe={chu('BACK')} veNha tieuDe={manThoat ? chu('SAFE_EXIT_TITLE') : chu('CENTER_TITLE')} />

      {manThoat ? (
        <div className="hai-cot">
          <div>
          <p className="mt-3 rounded-[22px] border border-amber-700 bg-amber-50 p-4 text-[20px] font-black leading-snug text-amber-950">{chu('SAFE_EXIT_LINE')}</p>
          <button type="button" onClick={() => { void phatCau(chu('SAFE_EXIT_LINE')); }} className={`${nutGoc} nut-tim mt-3 flex items-center justify-center gap-2`}>
            <Volume2 size={22} aria-hidden="true" />{dangDoc ? chu('SPEAK_AGAIN') : chu('SPEAK_FOR_ME')}
          </button>
          <p className="mt-3 text-[16px] leading-relaxed">{chu('SAFE_EXIT_LIMIT')}</p>
          </div>
          <div>
          <div className="luoi-o mt-4">
            {['SAFE_REPLY_1', 'SAFE_REPLY_2', 'SAFE_REPLY_3', 'SAFE_REPLY_4'].map((ma) => (
              <button key={ma} type="button" onClick={() => { void phatCau(chu(ma)); }} className="nut-trang o-viec flex text-[1.0625rem] font-bold"><Volume2 size={22} className="shrink-0" aria-hidden="true" /><span>{chu(ma)}</span></button>
            ))}
          </div>
          {loiDoc && <p role="status" className="mt-3 text-[15px] font-bold text-amber-900">{chu('TTS_UNAVAILABLE')}</p>}
          <div className="mt-3 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setView('family')} className={`${nutGoc} nut-xanh flex items-center justify-center gap-2`}><Phone size={20} aria-hidden="true" />{chu('CALL_TRUSTED')}</button>
            <button type="button" onClick={onTriggerEmergency} className={`${nutGoc} nut-do flex items-center justify-center gap-2`}><ShieldAlert size={20} aria-hidden="true" />SOS</button>
          </div>
          <button type="button" onClick={() => { setDangDoc(false); setManThoat(false); }} className={`${nut} mt-3 flex items-center justify-center gap-2`}><Check size={20} aria-hidden="true" />{chu('RETURN_TO_CENTER')}</button>
          </div>
        </div>
      ) : (
        <>
          {trangThai.dangLangNghe && <div role="status" className="mt-4 flex items-start gap-3 rounded-2xl border-2 border-emerald-800 bg-emerald-50 p-4 text-[15px] leading-relaxed"><Check size={22} className="mt-0.5 shrink-0" aria-hidden="true" />{chu('GESTURE_FOREGROUND')}</div>}
          {!trangThai.hoTro && <div role="status" className="mt-4 rounded-[22px] border border-amber-700 bg-amber-50 p-4 text-[15px] leading-relaxed">{chu('GESTURE_UNAVAILABLE')}</div>}

          {trangThai.hoTro && <section className={`${khungThe} mt-4`}>
            <h2 className="flex items-center gap-2 text-[19px] font-black"><Smartphone size={22} aria-hidden="true" />{chu('GESTURE_TITLE')}</h2>
            <p className="mt-1 text-[15px] leading-relaxed text-slate-700">{chu('GESTURE_HELP')}</p>
            <div className="mt-4 flex min-h-[56px] items-center justify-between gap-3 border-t border-slate-200 pt-3 text-[16px] font-bold">
              <span>{chu('GESTURE_FACE_DOWN')}</span><CongTac bat={trangThai.latMay} khoa={!trangThai.hoTro} nhan={chu('GESTURE_FACE_DOWN')} onDoi={(b) => void doiCuChi('latMay', b)} />
            </div>
            <div className="flex min-h-[56px] items-center justify-between gap-3 border-t border-slate-200 pt-3 text-[16px] font-bold">
              <span>{chu('GESTURE_SHAKE')}</span><CongTac bat={trangThai.lacMay} khoa={!trangThai.hoTro} nhan={chu('GESTURE_SHAKE')} onDoi={(b) => void doiCuChi('lacMay', b)} />
            </div>
            <p className="mt-2 text-[14px] leading-relaxed text-slate-700">{chu('GESTURE_PRIVACY')}</p>
            {loi && <p role="status" className="mt-2 text-[14px] font-bold text-amber-900">{loi}</p>}
          </section>}

          <div className="mt-4">
            <NhomHang>
              <HangMuc Icon={PhoneOff} nhan={chu('SAFE_EXIT_TITLE')} onClick={() => setManThoat(true)} />
              <HangMuc Icon={Phone} nhan={chu('THU_KY_TITLE')} onClick={() => setView('thu_ky')} />
              <HangMuc Icon={Keyboard} nhan={chu('KEYBOARD_TITLE')} onClick={() => setView('ban_phim')} />
              <HangMuc Icon={HeartHandshake} nhan={chu('MANAGE_CONTACTS')} onClick={() => setView('family')} />
              <HangMuc Icon={Settings2} nhan={chu('PERMISSION_TITLE')} onClick={() => setView('notifications')} />
              <HangMuc Icon={BellRing} nhan={chu('OPEN_SOS')} onClick={onTriggerEmergency} sac="#a11212" />
            </NhomHang>
          </div>

          <details className={`${khungThe} mt-4`}>
            <summary className="cursor-pointer text-[17px] font-bold">{chu('WEB_LAB_TITLE')}</summary>
            <p className="mt-1 text-[15px] leading-relaxed text-slate-700">{chu('WEB_LAB_HELP')}</p>
            <div className="mt-3 flex flex-col gap-2.5">
              <a href="/?trinhDien=1" className={`${nutGoc} nut-tim flex items-center justify-center gap-2`}>
                <Smartphone size={20} aria-hidden="true" />{chu('WEB_LAB_OPEN_2_PHONE')}
              </a>
              <button type="button" onClick={() => setView('phong_thu_bgk')} className={`${nut} flex items-center justify-center gap-2 `}>
                <ShieldAlert size={20} aria-hidden="true" />{chu('OPEN_WEB_LAB')}
              </button>
              {onMoCoPilotDemo && (
                <>
                  <button type="button" onClick={() => onMoCoPilotDemo('mo_ngan_hang_nfc_trong_cuoc_goi')} className={nut}>
                    {chu('WEB_LAB_COPILOT_NFC')}
                  </button>
                  <button type="button" onClick={() => onMoCoPilotDemo('bat_tro_nang_trong_cuoc_goi')} className={nut}>
                    {chu('WEB_LAB_COPILOT_REMOTE')}
                  </button>
                  <button type="button" onClick={() => onMoCoPilotDemo('thu_hoi_trong_cuoc_goi')} className={nut}>
                    {chu('WEB_LAB_COPILOT_RECALL')}
                  </button>
                </>
              )}
              {onKiemThuMau && (
                <>
                  <button
                    type="button"
                    onClick={() => onKiemThuMau('Thong bao phat nguoi khan cap: truy cap link:govdichvucongvn.com tai file.apk xac thuc VNeID va chuyen khoan phi ho so 500000 ngay')}
                    className={nut}
                  >
                    {chu('WEB_LAB_ANALYZE_DOMAIN')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onKiemThuMau('00020101021238570010A00000072701270006970422011301234567899990208QRIBFTTA5303704540750000005802VN5913TAM GIU HO SO62290825Dong phi tam giu phat nguoi6304ABCD')}
                    className={nut}
                  >
                    {chu('WEB_LAB_ANALYZE_QR')}
                  </button>
                </>
              )}
            </div>
          </details>

          <p className="mt-4 rounded-2xl bg-violet-100 p-4 text-[15px] font-bold leading-relaxed">{chu('THREE_STEPS')}</p>
        </>
      )}
    </main>
  );
}

export function ManCuuGiu({ setView, onTriggerEmergency }: { setView: (view: ViewState) => void; onTriggerEmergency: () => void }) {
  const [dangDoc, setDangDoc] = useState(false);
  const [loiDoc, setLoiDoc] = useState(false);
  const lang: Lang = (() => { try { return localStorage.getItem('lang') === 'en' ? 'en' : 'vi'; } catch { return 'vi'; } })();
  const chu = (ma: string) => tra(CHU, ma, lang) ?? '';
  const phatCau = async () => {
    const ok = await docCauCuuGiu(chu('SAFE_EXIT_LINE'));
    setDangDoc(ok);
    setLoiDoc(!ok);
  };
  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-xl flex-col justify-center px-5 pb-24 pt-8 text-[#1e1b4b]">
      <h1 className="text-[30px] font-black leading-snug">{chu('RESCUE_TITLE')}</h1>
      <p className="mt-2 text-[18px] leading-relaxed">{chu('RESCUE_HELP')}</p>
      <div className="luoi-o mt-5">
      <button type="button" onClick={() => void phatCau()} className="nut-tim o-viec flex text-[18px] font-bold"><Volume2 size={28} aria-hidden="true" /><span>{dangDoc ? chu('SPEAK_AGAIN') : chu('SPEAK_FOR_ME')}</span></button>
      <button type="button" onClick={() => { void docCauCuuGiu(chu('DETERRENCE_LINE')).then((ok) => { setDangDoc(ok); setLoiDoc(!ok); }); }} className="nut-do o-viec flex text-[17px] font-bold"><Megaphone size={28} aria-hidden="true" /><span>{chu('PLAY_DETERRENCE')}</span></button>
      <button type="button" onClick={() => setView('family')} className="nut-xanh o-viec flex text-[18px] font-bold"><Phone size={28} aria-hidden="true" /><span>{chu('CALL_TRUSTED')}</span></button>
      <button type="button" onClick={onTriggerEmergency} className="nut-do o-viec flex text-[18px] font-bold"><ShieldAlert size={28} aria-hidden="true" /><span>{chu('OPEN_SOS')}</span></button>
      </div>
      {loiDoc && <p role="status" className="mt-2 text-[15px] font-bold text-amber-900">{chu('TTS_UNAVAILABLE')}</p>}
      <button type="button" onClick={() => setView('home')} className="mt-4 flex min-h-[56px] items-center justify-center gap-2 font-bold"><X size={20} aria-hidden="true" />{chu('CANCEL_RESCUE')}</button>
    </main>
  );
}
