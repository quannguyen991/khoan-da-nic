import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, Smartphone, QrCode, PhoneCall, Globe,
  AlertTriangle, Play, Square, Download, Eye, Layers, Sparkles, Wifi,
} from 'lucide-react';
import type { KetQuaPhanTich, ViewState } from '../App';
import type { Lang } from '../catalog';
import { api } from '../api-goc';
import { sangLocTinDenTaiMay, type KetQuaSangLocTaiMay } from '../lib/tang-0-cuc-bo';
import { phanTichVietQR, tinhCrc16Ccitt, tinhSha256Hex } from '../lib/vietqr-inspector';
import { veQrRaCanvas } from '../lib/tao-ma-qr';
import { ghiSuKien, docHoSoVuViec, xoaHoSoVuViec } from '../lib/vu-viec';
import { kiemHashStkCongDong } from '../tai-khoan';

type TabBgk = 'phan_tich' | 'hai_may' | 'vietqr' | 'cuoc_goi' | 'extension_vu_viec';

function taoVietQrHopLe(): string {
  const sub01 = '0006970422' + '0112012345678999';
  const tag38 = '0010A000000727' + `01${String(sub01.length).padStart(2, '0')}${sub01}` + '0208QRIBFTTA';
  const tag62 = '0825Dong phi tam giu ho so ';
  const body = `00020101021238${String(tag38.length).padStart(2, '0')}${tag38}5303704540750000005802VN5913PHAT NGUOI VN62${String(tag62.length).padStart(2, '0')}${tag62}6304`;
  const crc = tinhCrc16Ccitt(new TextEncoder().encode(body));
  return `${body}${crc}`;
}

export function PhongThuNghiemBgk({
  setView,
  t,
  lang,
  onAnalyze,
  onOpenWarningResult,
}: {
  setView: (v: ViewState) => void;
  t: (k: any) => string;
  lang: Lang;
  onAnalyze: (text: string, image?: string | null) => Promise<void> | void;
  onOpenWarningResult: (r: KetQuaPhanTich) => void;
}) {
  const bi = (vi: string, en: string) => (lang === 'en' ? en : vi);
  const [tab, setTab] = useState<TabBgk>('phan_tich');

  // ───────── TAB 1: Tầng 0 vs AI + Privacy Inspector ─────────
  const [vanBanThu, setVanBanThu] = useState(
    'Cong an goi dien thong bao phat nguoi: truy cap link:govdichvucongvn.com tai file.apk dong phi 500000 vao STK 012345678999 va giu bi mat.'
  );
  const [tang0Ms, setTang0Ms] = useState<number | null>(null);
  const [kqTang0, setKqTang0] = useState<KetQuaSangLocTaiMay | null>(null);
  const [kqServer, setKqServer] = useState<any>(null);
  const [shaStk, setShaStk] = useState<string | null>(null);
  const [trungHash, setTrungHash] = useState<boolean | null>(null);
  const [trungHashLoi, setTrungHashLoi] = useState(false);
  const [dangChaySoSanh, setDangChaySoSanh] = useState(false);

  const chaySoSanh2Lop = async () => {
    setDangChaySoSanh(true);
    const t0 = performance.now();
    const local = sangLocTinDenTaiMay(vanBanThu);
    const t1 = performance.now();
    setTang0Ms(Math.max(0.1, Number((t1 - t0).toFixed(2))));
    setKqTang0(local);

    const stkMatch = vanBanThu.match(/(?:stk|s[oố]\s*t[aà]i\s*kho[aả]n|t[aà]i\s*kho[aả]n|\btk\b)\D{0,10}(\d{9,16})\b/i)?.[1] ?? null;
    if (stkMatch) {
      const h = await tinhSha256Hex(stkMatch);
      setShaStk(h);
      if (h) {
        const resHash = await kiemHashStkCongDong(h).catch(() => ({ ok: false, trung: false }));
        if (resHash.ok) {
          setTrungHash(resHash.trung);
          setTrungHashLoi(false);
        } else {
          setTrungHash(null);
          setTrungHashLoi(true);
        }
      } else {
        setTrungHash(null);
        setTrungHashLoi(true);
      }
    } else {
      setShaStk(null);
      setTrungHash(null);
      setTrungHashLoi(false);
    }

    try {
      const res = await fetch(api('/api/analyze'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vanBan: vanBanThu }),
      });
      const data = await res.json();
      setKqServer(data);
    } catch {
      setKqServer({ loi: bi('Chưa gọi được máy chủ', 'Could not reach server') });
    } finally {
      setDangChaySoSanh(false);
    }
  };

  // ───────── TAB 2: 2 Máy Bố Mẹ ↔ Con Cháu chạy Server thật (SSE <2s) ─────────
  const [dangKhoiTaoHaiMay, setDangKhoiTaoHaiMay] = useState(false);
  const [phienMe, setPhienMe] = useState<{ id: string; ten: string; token: string } | null>(null);
  const [phienCon, setPhienCon] = useState<{ id: string; ten: string; token: string } | null>(null);
  const [hoiHienTai, setHoiHienTai] = useState<string | null>(null);
  const [mayConAlive, setMayConAlive] = useState<{ ten: string; luc: number; treMs?: number } | null>(null);
  const [traLoiCon, setTraLoiCon] = useState<{ ten: string; traLoi: 'CO' | 'KHONG' } | null>(null);
  const [hoiChoCon, setHoiChoCon] = useState<{ hoiId: string; tenBoMe: string } | null>(null);
  const [nhacKhanTrenMe, setNhacKhanTrenMe] = useState<{ tenCon: string; luc: number } | null>(null);
  const [nhatKyHaiMay, setNhatKyHaiMay] = useState<string[]>([]);
  const hoiLucRef = useRef<number>(0);
  const sseCleanRef = useRef<(() => void)[]>([]);

  const ghiLog = (msg: string) => {
    const gio = new Date().toLocaleTimeString('vi-VN');
    setNhatKyHaiMay((prev) => [`[${gio}] ${msg}`, ...prev].slice(0, 14));
  };

  useEffect(() => () => {
    sseCleanRef.current.forEach((fn) => fn());
    sseCleanRef.current = [];
  }, []);

  const moSseToken = (token: string, onEvent: (ev: any) => void) => {
    const ctl = new AbortController();
    const run = async () => {
      try {
        const res = await fetch(api('/api/gia-dinh/hoi-con/luong'), {
          headers: { Authorization: `Bearer ${token}` },
          signal: ctl.signal,
        });
        if (!res.ok || !res.body) return;
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = '';
        while (!ctl.signal.aborted) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let idx = buf.indexOf('\n\n');
          while (idx !== -1) {
            const block = buf.slice(0, idx);
            buf = buf.slice(idx + 2);
            for (const line of block.split('\n')) {
              if (!line.startsWith('data:')) continue;
              try { onEvent(JSON.parse(line.slice(5).trim())); } catch { /* ignore */ }
            }
            idx = buf.indexOf('\n\n');
          }
        }
      } catch { /* closed */ }
    };
    void run();
    return () => ctl.abort();
  };

  const khoiTaoHaiMayThat = async () => {
    setDangKhoiTaoHaiMay(true);
    sseCleanRef.current.forEach((fn) => fn());
    sseCleanRef.current = [];
    setMayConAlive(null);
    setTraLoiCon(null);
    setHoiHienTai(null);
    setHoiChoCon(null);
    setNhacKhanTrenMe(null);
    setNhatKyHaiMay([]);

    const goiJson = async (url: string, method: string, token?: string, body?: unknown) => {
      const r = await fetch(api(url), {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      return { ok: r.ok, status: r.status, json: await r.json().catch(() => null) };
    };

    try {
      const rand = String(Date.now()).slice(-6);
      const me = await goiJson('/api/tai-khoan/dang-ky', 'POST', undefined, {
        soDienThoai: `0919${rand}`, matKhau: 'bgk-demo-1234', ten: 'Bác Lan (BGK)',
      });
      const con = await goiJson('/api/tai-khoan/dang-ky', 'POST', undefined, {
        soDienThoai: `0988${rand}`, matKhau: 'bgk-demo-1234', ten: 'Minh (Con - BGK)',
      });
      if (!me.ok || !con.ok) {
        ghiLog(bi('Không tạo được tài khoản thử trên server.', 'Could not register ephemeral accounts.'));
        setDangKhoiTaoHaiMay(false);
        return;
      }

      const maGhep = await goiJson('/api/proof/ghep/bat-dau', 'POST', me.json.token, {});
      await goiJson('/api/proof/ghep/xac-nhan', 'POST', con.json.token, { ma: maGhep.json?.ma });
      await goiJson('/api/gia-dinh/cho-con-nhac-khan', 'PUT', me.json.token, { choConNhacKhan: true });

      setPhienMe({ id: me.json.hoSo.id, ten: me.json.hoSo.ten, token: me.json.token });
      setPhienCon({ id: con.json.hoSo.id, ten: con.json.hoSo.ten, token: con.json.token });

      const stopMe = moSseToken(me.json.token, (ev) => {
        if (ev.loai === 'may_con') {
          const tre = hoiLucRef.current ? Math.max(1, Date.now() - hoiLucRef.current) : undefined;
          setMayConAlive({ ten: ev.ten || 'Minh (Con - BGK)', luc: ev.luc, treMs: tre });
          ghiLog(`SSE Bố mẹ ← may_con (${ev.ten || 'Minh'}${tre ? `, ${tre}ms` : ''})`);
        } else if (ev.loai === 'tra_loi') {
          setTraLoiCon({ ten: ev.ten || 'Minh (Con - BGK)', traLoi: ev.traLoi });
          ghiLog(`SSE Bố mẹ ← tra_loi: ${ev.traLoi}`);
        } else if (ev.loai === 'con_nhac_dung') {
          setNhacKhanTrenMe({ tenCon: ev.tenCon || 'Minh (Con - BGK)', luc: ev.luc || Date.now() });
          ghiLog(`SSE Bố mẹ ← CON NHẮN KHẨN từ ${ev.tenCon}`);
        }
      });

      const stopCon = moSseToken(con.json.token, (ev) => {
        if (ev.loai === 'hoi_moi') {
          setHoiChoCon({ hoiId: ev.hoiId, tenBoMe: ev.tenBoMe || 'Bác Lan' });
          ghiLog(`SSE Con ← nhận câu hỏi kiểm tra (${ev.hoiId.slice(0, 8)}…)`);
          // Máy con tự xác nhận hoạt động tức thì (<2s)
          void goiJson(`/api/gia-dinh/hoi-con/${encodeURIComponent(ev.hoiId)}/xac-nhan-may`, 'POST', con.json.token, {});
        }
      });

      sseCleanRef.current = [stopMe, stopCon];
      ghiLog(bi('Đã tạo 2 tài khoản thật, ghép vòng & nối luồng SSE <2s!', '2 live accounts created, paired & SSE connected!'));
    } catch {
      ghiLog(bi('Lỗi mạng khi nối máy chủ.', 'Network error while connecting to server.'));
    } finally {
      setDangKhoiTaoHaiMay(false);
    }
  };

  const meBamHoiConThat = async () => {
    if (!phienMe) return;
    setMayConAlive(null);
    setTraLoiCon(null);
    hoiLucRef.current = Date.now();
    const r = await fetch(api('/api/gia-dinh/hoi-con'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${phienMe.token}` },
      body: '{}',
    });
    const d = await r.json().catch(() => null);
    if (d?.hoiId) {
      setHoiHienTai(d.hoiId);
      ghiLog(`Bố mẹ POST /api/gia-dinh/hoi-con → ${d.hoiId.slice(0, 8)}…`);
    }
  };

  const conTraLoiThat = async (traLoi: 'CO' | 'KHONG') => {
    if (!phienCon || !hoiChoCon) return;
    await fetch(api(`/api/gia-dinh/hoi-con/${encodeURIComponent(hoiChoCon.hoiId)}/tra-loi`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${phienCon.token}` },
      body: JSON.stringify({ traLoi }),
    });
    ghiLog(`Con POST tra-loi: ${traLoi}`);
  };

  const conGuiNhacBoMeThat = async () => {
    if (!phienCon) return;
    await fetch(api('/api/gia-dinh/nhac-bo-me'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${phienCon.token}` },
      body: '{}',
    });
    ghiLog('Con POST /api/gia-dinh/nhac-bo-me (nhắc khẩn ngược)');
  };

  // ───────── TAB 3: Sinh & Quét Ảnh VietQR Bẫy Thật ─────────
  const qrSamples = useMemo(() => {
    const hopLeCrc = taoVietQrHopLe();
    return [
      {
        id: 'vietqr_bay',
        nhan: bi('VietQR bẫy "tạm giữ phạt nguội" (CRC chuẩn)', 'Trap VietQR "bail / fine" (valid CRC)'),
        chuoi: hopLeCrc,
      },
      {
        id: 'vietqr_sua_crc',
        nhan: bi('VietQR bị chỉnh sửa (sai CRC Tag 63)', 'Tampered VietQR (bad Tag 63 CRC)'),
        chuoi: hopLeCrc.slice(0, -4) + '0000',
      },
      {
        id: 'qr_apk',
        nhan: bi('QR chứa link giả mạo + tải .apk', 'QR pointing to impersonated .apk URL'),
        chuoi: 'https://govdichvucongvn.com/vneid.apk',
      },
      {
        id: 'qr_thieu_crc',
        nhan: bi('QR thiếu Tag 63 toàn vẹn', 'QR missing Tag 63 integrity'),
        chuoi: hopLeCrc.slice(0, -8),
      },
    ];
  }, [lang]);

  const [mauQrId, setMauQrId] = useState('vietqr_bay');
  const mauQrHienTai = qrSamples.find((m) => m.id === mauQrId) ?? qrSamples[0]!;
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [qrPngUrl, setQrPngUrl] = useState<string | null>(null);
  const [qrSha256, setQrSha256] = useState<string | null>(null);
  const qrDecoded = useMemo(() => phanTichVietQR(mauQrHienTai.chuoi, lang), [mauQrHienTai.chuoi, lang]);

  useEffect(() => {
    if (tab !== 'vietqr') return;
    if (qrCanvasRef.current) {
      const url = veQrRaCanvas(qrCanvasRef.current, mauQrHienTai.chuoi, 240);
      setQrPngUrl(url);
    }
    if (qrDecoded.soTaiKhoan) {
      void tinhSha256Hex(qrDecoded.soTaiKhoan).then(setQrSha256);
    } else {
      setQrSha256(null);
    }
  }, [tab, mauQrHienTai.chuoi, qrDecoded.soTaiKhoan]);

  // ───────── TAB 4: Giả lập Cuộc Gọi Có Giọng Nói + Co-Pilot ─────────
  const CALL_SCRIPTS = useMemo(() => [
    {
      id: 'nfc',
      tieuDe: bi('Giả danh cán bộ dụ bật NFC áp CCCD', 'Fake clerk pushing NFC ID card scan'),
      phuDe: [
        bi('“Bác ơi, tôi ở bên Bảo hiểm xã hội, hồ sơ của bác bị thiếu định danh NFC.”', '“Hello, I am from Social Insurance, your ID record needs an NFC update.”'),
        bi('“Bác bật NFC lên, mở app ngân hàng và áp CCCD vào mặt sau máy ngay giúp tôi!”', '“Turn on NFC, open your bank app, and hold your ID card to the back now!”'),
      ],
      coPilot: 'mo_ngan_hang_nfc_trong_cuoc_goi' as const,
      nhanNut: bi('Mở cảnh báo NFC + Ngân hàng thật', 'Open real NFC Co-Pilot alert'),
    },
    {
      id: 'anydesk',
      tieuDe: bi('Giả danh công an dụ cài AnyDesk / Trợ năng', 'Fake police pushing AnyDesk / Accessibility'),
      phuDe: [
        bi('“Tài khoản của bác đang liên quan vụ án. Không được nói với con cái!”', '“Your bank account is under investigation. Do not tell your family!”'),
        bi('“Bác tải app dịch vụ công từ link vừa gửi rồi bật Trợ năng để kiểm tra tài khoản.”', '“Install our portal app and enable Accessibility permission so we can inspect.”'),
      ],
      coPilot: 'bat_tro_nang_trong_cuoc_goi' as const,
      nhanNut: bi('Mở cảnh báo Trợ năng / Điều khiển từ xa', 'Open Accessibility alert screen'),
    },
    {
      id: 'gia_con',
      tieuDe: bi('Giả giọng con cháu đổi số gọi xin tiền gấp', 'Voice-cloned caller claiming to be your child'),
      phuDe: [
        bi('“Mẹ ơi con đây, con bị va quệt xe, điện thoại hỏng nên gọi bằng số lạ!”', '“Mom, it is me, I had an accident and I am calling from a new number!”'),
        bi('“Mẹ chuyển gấp giúp con 15 triệu ngay kẻo người ta không cho đi!”', '“Please transfer 15 million VND right now!”'),
      ],
      coPilot: null,
      nhanNut: bi('Mở "Kiểm tra máy của con" (<2s)', 'Open "Check child\'s phone" (<2s)'),
    },
  ], [lang]);

  const [goiMauId, setGoiMauId] = useState('nfc');
  const [buocThoai, setBuocThoai] = useState(0); // 0: idle, 1: line1, 2: line2 + copilot trigger
  const [dangPhatCall, setDangPhatCall] = useState(false);
  const callTimersRef = useRef<number[]>([]);

  const dungCuocGoiAudio = () => {
    callTimersRef.current.forEach((id) => window.clearTimeout(id));
    callTimersRef.current = [];
    setDangPhatCall(false);
    try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
  };

  useEffect(() => () => dungCuocGoiAudio(), []);

  const phatCuocGoiMau = (scriptId: string) => {
    dungCuocGoiAudio();
    const sc = CALL_SCRIPTS.find((x) => x.id === scriptId) ?? CALL_SCRIPTS[0]!;
    setGoiMauId(sc.id);
    setDangPhatCall(true);
    setBuocThoai(1);

    try {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (AC) {
        const ctx = new AC();
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.frequency.value = 520;
        g.gain.value = 0.08;
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
      }
    } catch { /* audio optional */ }

    const docCau = (text: string) => {
      try {
        if ('speechSynthesis' in window) {
          const u = new SpeechSynthesisUtterance(text.replace(/[“”]/g, ''));
          u.lang = lang === 'en' ? 'en-US' : 'vi-VN';
          u.rate = 0.95;
          window.speechSynthesis.speak(u);
        }
      } catch { /* fallback to synced captions */ }
    };

    docCau(sc.phuDe[0] ?? '');
    const t2 = window.setTimeout(() => {
      setBuocThoai(2);
      docCau(sc.phuDe[1] ?? '');
    }, 3200);
    const t3 = window.setTimeout(() => setDangPhatCall(false), 7500);
    callTimersRef.current = [t2, t3];
  };

  // ───────── TAB 5: Browser Extension & Vụ việc đa ngày ─────────
  const [extInput, setExtInput] = useState('https://govdichvucongvn.com/cap-nhat');
  const [extBoQua, setExtBoQua] = useState(false);
  const kqExt = useMemo(() => sangLocTinDenTaiMay(extInput), [extInput]);
  const [daGhiBuoc1, setDaGhiBuoc1] = useState(false);

  const khungThe = 'rounded-[22px] border-2 border-[#2e1065] bg-white p-4 shadow-[3px_3px_0_#2e1065]';
  const nutTab = (id: TabBgk, label: string) => (
    <button
      key={id}
      type="button"
      onClick={() => setTab(id)}
      className={`min-h-[52px] px-3.5 py-2 rounded-2xl border-2 border-[#2e1065] font-extrabold text-[14px] transition-colors ${
        tab === id ? 'bg-[#311068] text-white' : 'bg-white text-[#1e1b4b]'
      }`}
    >
      {label}
    </button>
  );

  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-28 pt-4 text-[#1e1b4b]">
      <div className="flex items-center justify-between gap-2 mb-3">
        <button type="button" onClick={() => setView('home')} className="min-h-[52px] flex items-center gap-2 font-black text-[16px]">
          <ArrowLeft size={20} aria-hidden="true" /> {t('Quay lại')}
        </button>
        <a href="/?trinhDien=1" className="min-h-[52px] px-4 py-2 rounded-full border-2 border-[#2e1065] bg-amber-200 text-[#2e1065] font-black text-[14px] inline-flex items-center gap-1.5">
          <Smartphone size={16} aria-hidden="true" /> {bi('Trình diễn 2 máy', '2-Phone Sim')}
        </a>
      </div>

      <h1 className="text-[24px] font-black leading-snug flex items-center gap-2">
        <Sparkles size={24} className="text-[#6d28d9] shrink-0" aria-hidden="true" />
        {bi('Phòng Thử Nghiệm Trực Tiếp Trên Web (BGK)', 'Live Web Interactive Lab (For Judges)')}
      </h1>
      <p className="mt-1 text-[15px] text-slate-700 leading-relaxed">
        {bi(
          'Mọi công cụ dưới đây chạy trên trình duyệt với API thật, SSE thật và bộ luật thật — không cần cài APK hay 2 điện thoại.',
          'Test every capability live in your browser with real server APIs, SSE streams, and the rule engine — no APK required.'
        )}
      </p>

      {/* Tabs */}
      <div className="mt-4 flex flex-wrap gap-2">
        {nutTab('phan_tich', bi('1. Tầng 0 vs AI + Riêng tư', '1. Layer 0 vs AI'))}
        {nutTab('hai_may', bi('2. 2 Máy Server Thật (SSE)', '2. Live 2-Phone SSE'))}
        {nutTab('vietqr', bi('3. Sinh & Quét QR + Hash', '3. QR Gen & SHA-256'))}
        {nutTab('cuoc_goi', bi('4. Gọi Giọng Nói + Co-Pilot', '4. Voice Call Sim'))}
        {nutTab('extension_vu_viec', bi('5. Extension & Vụ Đa Ngày', '5. Ext & Multi-Day'))}
      </div>

      {/* TAB 1 */}
      {tab === 'phan_tich' && (
        <section className={`${khungThe} mt-4 flex flex-col gap-3`}>
          <h2 className="text-[18px] font-black flex items-center gap-2">
            <Layers size={20} aria-hidden="true" />
            {bi('So sánh tốc độ Tầng 0 offline & Máy chủ AI + Kiểm chứng §6.9', 'Offline Layer 0 vs Server AI + Privacy Check')}
          </h2>
          <textarea
            value={vanBanThu}
            onChange={(e) => setVanBanThu(e.target.value)}
            rows={3}
            className="w-full rounded-2xl border-2 border-[#2e1065] p-3 text-[15px] text-slate-900"
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setVanBanThu('Thong bao phat nguoi xem tai:govdichvucongvn.com tai file.apk ngay')} className="min-h-[52px] px-3.5 rounded-xl border border-slate-400 bg-slate-50 text-[14px] font-bold">
              {bi('Mẫu: Link ghép + .apk', 'Sample: Fake domain + .apk')}
            </button>
            <button type="button" onClick={() => setVanBanThu('Toi o Benh vien, doc ma OTP 482913 ngay va dung noi voi con cai')} className="min-h-[52px] px-3.5 rounded-xl border border-slate-400 bg-slate-50 text-[14px] font-bold">
              {bi('Mẫu: Xin OTP + Giữ bí mật', 'Sample: OTP + Keep secret')}
            </button>
            <button type="button" onClick={() => { void chaySoSanh2Lop(); }} disabled={dangChaySoSanh} className="min-h-[52px] px-5 rounded-xl bg-[#311068] text-white font-black text-[15px] ml-auto">
              {dangChaySoSanh ? bi('Đang chạy…', 'Running…') : bi('Chạy so sánh 2 lớp', 'Run 2-Layer Compare')}
            </button>
          </div>

          {(kqTang0 || kqServer) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-1">
              <div className="rounded-2xl border-2 border-emerald-700 bg-emerald-50 p-3.5">
                <p className="text-[16px] font-black text-emerald-950">
                  {bi('Tầng 0 offline (trình duyệt)', 'Offline Layer 0 (Browser)')} · {tang0Ms ?? 0} ms
                </p>
                <p className="text-[14px] mt-1 font-bold">{bi('Dữ liệu rời máy:', 'Data sent:')} 0 bytes (§6.9)</p>
                <p className="text-[14px] mt-1">{bi('Đề xuất:', 'Suggestion:')} <strong>{kqTang0?.nhanDeXuat}</strong></p>
                <p className="text-[14px] mt-1">{bi('Luật khớp:', 'Matched rules:')} {kqTang0?.luatKhopVoi.join(', ') || bi('không có', 'none')}</p>
              </div>
              <div className="rounded-2xl border-2 border-indigo-700 bg-indigo-50 p-3.5">
                <p className="text-[16px] font-black text-indigo-950">{bi('Server AI + Bộ luật (/api/analyze)', 'Server AI + Rules')}</p>
                <p className="text-[14px] mt-1">{bi('Nhãn:', 'Label:')} <strong>{kqServer?.nhan ?? '—'}</strong> · {kqServer?.canThiep ?? ''}</p>
                <p className="text-[14px] mt-1">{bi('AI đã chạy:', 'AI ran:')} {String(Boolean(kqServer?.aiDaChay))}</p>
                <p className="text-[14px] mt-1">{bi('Mã lý do:', 'Signals:')} {Array.isArray(kqServer?.maLyDo) ? kqServer.maLyDo.join(', ') : '—'}</p>
                <p className="text-[14px] mt-1">{bi('Chưa kiểm được:', 'Unchecked:')}{' '}{Array.isArray(kqServer?.chuaKiem) && kqServer.chuaKiem.length > 0 ? kqServer.chuaKiem.join(', ') : bi('không có', 'none')}</p>
              </div>
            </div>
          )}

          {shaStk && (
            <div className="rounded-2xl bg-slate-900 text-slate-100 p-3.5 text-[14px] font-mono break-all">
              <p className="font-sans font-black text-amber-300 mb-1 flex items-center gap-1.5">
                <Eye size={16} aria-hidden="true" /> {bi('Kiểm chứng gói tin §6.9 (API đối chiếu kho cộng đồng chỉ nhận SHA-256; /api/analyze đọc văn bản bạn bấm kiểm tra và không lưu)', '§6.9 Packet Inspector (Community hash endpoint receives SHA-256 only; /api/analyze reads submitted text transiently without storing)')}
              </p>
              <p>
                POST /api/cong-dong/kiem-hash-stk → {JSON.stringify({ hashSha256: shaStk })} →{' '}
                {trungHashLoi
                  ? JSON.stringify({ ok: false, chuaKiem: true })
                  : JSON.stringify({ ok: true, trung: trungHash })}
              </p>
            </div>
          )}

          {kqServer?.nhan && (
            <button
              type="button"
              onClick={() => onOpenWarningResult({ ...kqServer, queryText: vanBanThu })}
              className="min-h-[52px] w-full rounded-2xl border-2 border-[#2e1065] bg-amber-100 font-black text-[15px] text-[#2e1065]"
            >
              {bi('Mở kết quả này trên màn Cảnh báo thật của App →', 'Open on real Warning screen →')}
            </button>
          )}
        </section>
      )}

      {/* TAB 2 */}
      {tab === 'hai_may' && (
        <section className={`${khungThe} mt-4 flex flex-col gap-3`}>
          <h2 className="text-[18px] font-black">{bi('2 Máy Bố Mẹ ↔ Con Cháu chạy Server Thật (HTTP + SSE <2s)', 'Real Server Dual-Device Loop (HTTP + SSE <2s)')}</h2>
          <p className="text-[14px] text-slate-700 leading-snug">
            {bi(
              'Bấm 1 chạm để tạo 2 tài khoản thật, tự ghép vòng gia đình và mở 2 luồng SSE song song ngay tại đây.',
              '1 click registers 2 ephemeral accounts, pairs them, and opens 2 live SSE streams right here.'
            )}
          </p>
          <button
            type="button"
            disabled={dangKhoiTaoHaiMay}
            onClick={() => { void khoiTaoHaiMayThat(); }}
            className="min-h-[52px] rounded-2xl bg-[#311068] text-white font-black text-[16px] px-4"
          >
            {dangKhoiTaoHaiMay ? bi('Đang khởi tạo trên Server…', 'Creating on Server…') : bi('Khởi tạo 2 phiên thật & nối SSE ngay', 'Create 2 Live Sessions & Connect SSE')}
          </button>

          {phienMe && phienCon && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border-2 border-[#2e1065] bg-purple-50 p-4 flex flex-col gap-2.5">
                <p className="text-[17px] font-black text-[#2e1065]">{bi('MÁY BỐ MẸ:', 'PARENT PHONE:')} {phienMe.ten}</p>
                {nhacKhanTrenMe && (
                  <div role="alert" className="rounded-xl bg-[#7f1d1d] text-white p-3">
                    <p className="text-[15px] font-black text-amber-200">{bi('Lời nhắc khẩn từ', 'Urgent alert from')} {nhacKhanTrenMe.tenCon}</p>
                    <p className="text-[14px] font-bold">{bi('Khoan chuyển tiền, gọi lại cho con ngay!', 'Pause any transfer, call back now!')}</p>
                  </div>
                )}
                <button type="button" onClick={() => { void meBamHoiConThat(); }} className="min-h-[52px] rounded-xl bg-[#311068] text-white font-black text-[15px] px-3">
                  {t('Kiểm tra máy của con')}
                </button>
                {hoiHienTai && (
                  <p className="text-[14px] font-semibold text-slate-800">
                    {mayConAlive
                      ? `✔ ${mayConAlive.ten}: ${bi('App đang mở bình thường', 'Device active')} (${mayConAlive.treMs ?? '< 2s'}ms)`
                      : bi('Đang ping máy con qua SSE…', 'Pinging child phone via SSE…')}
                  </p>
                )}
                {traLoiCon && (
                  <p className={`text-[15px] font-black p-2.5 rounded-xl ${traLoiCon.traLoi === 'KHONG' ? 'bg-red-700 text-white' : 'bg-amber-200 text-slate-900'}`}>
                    {traLoiCon.traLoi === 'KHONG'
                      ? bi('Đỏ: Người đang gọi KHÔNG PHẢI con của bác!', 'RED: Caller is NOT your child!')
                      : bi('Con xác nhận: ĐÚNG, con đang gọi.', 'Child replied: YES, I am calling.')}
                  </p>
                )}
              </div>

              <div className="rounded-2xl border-2 border-sky-800 bg-sky-50 p-4 flex flex-col gap-2.5">
                <p className="text-[17px] font-black text-sky-950">{bi('MÁY CON:', 'CHILD PHONE:')} {phienCon.ten}</p>
                {hoiChoCon ? (
                  <div className="rounded-xl bg-white border-2 border-sky-700 p-3 flex flex-col gap-2">
                    <p className="text-[15px] font-black">{hoiChoCon.tenBoMe} {bi('hỏi: Có phải con đang gọi không?', 'asks: Are you calling right now?')}</p>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => { void conTraLoiThat('CO'); }} className="flex-1 min-h-[52px] rounded-xl bg-emerald-700 text-white font-bold text-[14px]">
                        {bi('Đúng, con gọi', 'Yes, me')}
                      </button>
                      <button type="button" onClick={() => { void conTraLoiThat('KHONG'); }} className="flex-1 min-h-[52px] rounded-xl bg-red-700 text-white font-black text-[14px]">
                        {bi('Không phải con!', 'Not me!')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-[14px] text-slate-700">{bi('Đang lắng nghe SSE từ máy bố mẹ…', 'Listening for parent SSE events…')}</p>
                )}
                <button type="button" onClick={() => { void conGuiNhacBoMeThat(); }} className="min-h-[52px] rounded-xl bg-[#7f1d1d] text-white font-black text-[15px] px-3 mt-auto">
                  {t('Nhắc bố mẹ khoan chuyển tiền')}
                </button>
              </div>
            </div>
          )}

          {nhatKyHaiMay.length > 0 && (
            <div className="rounded-xl bg-slate-900 text-emerald-300 p-3 text-[14px] font-mono space-y-1 max-h-44 overflow-y-auto">
              {nhatKyHaiMay.map((line, idx) => <div key={idx}>{line}</div>)}
            </div>
          )}
        </section>
      )}

      {/* TAB 3 */}
      {tab === 'vietqr' && (
        <section className={`${khungThe} mt-4 flex flex-col gap-3`}>
          <h2 className="text-[18px] font-black flex items-center gap-2">
            <QrCode size={20} aria-hidden="true" />
            {bi('Sinh ảnh VietQR bẫy thật trên Canvas & Giải mã + Băm SHA-256', 'Generate Scannable Trap QR & Decode + SHA-256 Check')}
          </h2>
          <div className="flex flex-wrap gap-2">
            {qrSamples.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMauQrId(m.id)}
                className={`min-h-[52px] px-3.5 py-2 rounded-xl border-2 text-[14px] font-bold ${
                  mauQrId === m.id ? 'border-[#311068] bg-purple-100 text-[#311068]' : 'border-slate-300 bg-white'
                }`}
              >
                {m.nhan}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-slate-200 p-4 bg-slate-50">
              <canvas ref={qrCanvasRef} className="rounded-xl border border-slate-300 bg-white" />
              {qrPngUrl ? (
                <a href={qrPngUrl} download="khoanda-trap-qr.png" className="min-h-[52px] px-4 rounded-xl border-2 border-[#2e1065] bg-white font-bold text-[14px] inline-flex items-center gap-1.5">
                  <Download size={16} aria-hidden="true" /> {bi('Tải ảnh PNG để thử quét', 'Download QR PNG')}
                </a>
              ) : (
                <p className="text-[14px] font-semibold text-amber-800 text-center">
                  {bi('Nội dung vượt quá 192 byte của bộ vẽ QR cục bộ nên chưa tạo được ảnh.', 'Payload exceeds 192-byte local QR limit; cannot render image.')}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-[15px] font-black">{qrDecoded.tomTatChoBac}</p>
              {qrDecoded.canhBaoNoiDung.map((cb, idx) => (
                <p key={idx} className="text-[14px] font-bold text-red-800 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  • {cb}
                </p>
              ))}
              {qrSha256 && (
                <p className="text-[14px] font-mono bg-slate-100 rounded-xl p-2 break-all">
                  SHA-256 STK: {qrSha256}
                </p>
              )}
              <button
                type="button"
                onClick={() => { if (qrPngUrl) void onAnalyze('', qrPngUrl); }}
                disabled={!qrPngUrl}
                className="min-h-[52px] rounded-2xl bg-[#311068] text-white font-black text-[15px] px-4 mt-1"
              >
                {bi('Quét chính ảnh QR này bằng App thật →', 'Scan this PNG with live Analyzer →')}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* TAB 4 */}
      {tab === 'cuoc_goi' && (
        <section className={`${khungThe} mt-4 flex flex-col gap-3`}>
          <h2 className="text-[18px] font-black flex items-center gap-2">
            <PhoneCall size={20} aria-hidden="true" />
            {bi('Giả lập cuộc gọi có giọng nói & Co-Pilot trực tiếp trên Web', 'Scripted Voice Call & Real-Time Co-Pilot on Web')}
          </h2>
          <div className="flex flex-wrap gap-2">
            {CALL_SCRIPTS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => phatCuocGoiMau(sc.id)}
                className={`min-h-[52px] px-3.5 py-2 rounded-xl border-2 text-[14px] font-bold flex items-center gap-1.5 ${
                  goiMauId === sc.id ? 'border-[#311068] bg-purple-100 text-[#311068]' : 'border-slate-300 bg-white'
                }`}
              >
                <Play size={16} aria-hidden="true" /> {sc.tieuDe}
              </button>
            ))}
            {dangPhatCall && (
              <button type="button" onClick={dungCuocGoiAudio} className="min-h-[52px] px-3.5 py-2 rounded-xl bg-red-700 text-white font-bold text-[14px] inline-flex items-center gap-1.5">
                <Square size={16} aria-hidden="true" /> {t('Dừng ghi âm')}
              </button>
            )}
          </div>

          {(() => {
            const sc = CALL_SCRIPTS.find((x) => x.id === goiMauId) ?? CALL_SCRIPTS[0]!;
            return (
              <div className="rounded-2xl bg-[#0b1020] text-white p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-black text-amber-300 flex items-center gap-1.5">
                    <Wifi size={16} aria-hidden="true" /> {sc.tieuDe}
                  </span>
                  <span className="text-[14px] text-white/80">{buocThoai === 0 ? bi('Bấm kịch bản để phát', 'Tap a script to play') : buocThoai === 1 ? '00:04' : '00:09'}</span>
                </div>
                {buocThoai >= 1 && <p className="rounded-xl bg-white/10 p-3 text-[15px] leading-snug">{sc.phuDe[0]}</p>}
                {buocThoai >= 2 && <p className="rounded-xl bg-white/15 border border-amber-300/60 p-3 text-[15px] font-bold leading-snug">{sc.phuDe[1]}</p>}
                {buocThoai >= 2 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (sc.coPilot) {
                        onOpenWarningResult({
                          canThiep: 'PAUSE_60S',
                          tuBamDung: true,
                          maLyDo: [],
                          daKiem: [],
                          chuaKiem: [],
                          canhBaoCoPilot: sc.coPilot,
                        });
                      } else {
                        setView('hoi_nhanh');
                      }
                    }}
                    className="min-h-[52px] rounded-xl bg-amber-300 text-amber-950 font-black text-[15px] px-4"
                  >
                    {sc.nhanNut} →
                  </button>
                )}
              </div>
            );
          })()}
        </section>
      )}

      {/* TAB 5 */}
      {tab === 'extension_vu_viec' && (
        <section className={`${khungThe} mt-4 flex flex-col gap-4`}>
          <div>
            <h2 className="text-[18px] font-black flex items-center gap-2">
              <Globe size={20} aria-hidden="true" />
              {bi('A. Mô phỏng Tiện ích Trình duyệt Tầng 0 (Chrome / Edge)', 'A. Browser Extension Layer 0 Preview')}
            </h2>
            <p className="text-[14px] text-slate-700 mt-0.5">
              {bi('Dùng chung bộ quy tắc cục bộ như thư mục extension/ để bắt tên miền giả mạo & APK ngay trên web.', 'Uses the exact local rule set from extension/ to catch fake domains & APKs directly on pages.')}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {[
                'https://govdichvucongvn.com/cap-nhat',
                'http://vietpostvn.com/don-hang',
                'https://capnhat-vneid.top/vneid.apk',
                'https://vietcombank.com.vn',
              ].map((u) => (
                <button key={u} type="button" onClick={() => { setExtBoQua(false); setExtInput(u); }} className="min-h-[52px] px-3.5 rounded-xl border border-slate-300 bg-slate-50 text-[14px] font-semibold">
                  {u}
                </button>
              ))}
            </div>
            <input
              value={extInput}
              onChange={(e) => { setExtBoQua(false); setExtInput(e.target.value); }}
              className="mt-2.5 w-full min-h-[52px] rounded-xl border-2 border-[#2e1065] px-3 text-[15px] font-mono"
            />
            {kqExt.coDauHieu && !extBoQua ? (
              <div role="alert" className="mt-2.5 rounded-2xl bg-[#7f1d1d] text-white p-3.5 border-b-2 border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-[15px] font-black text-amber-200">{bi('Khoan Đã Extension: Trang / Link có dấu hiệu mạo danh', 'Khoan Đã Extension: Suspicious domain / APK')}</p>
                  <p className="text-[14px]">{bi('Luật Tầng 0:', 'Layer 0 rules:')} {kqExt.luatKhopVoi.join(', ')}</p>
                </div>
                <button type="button" onClick={() => setExtBoQua(true)} className="min-h-[52px] px-4 rounded-xl bg-white text-slate-900 font-black text-[14px] shrink-0">
                  {t('Tôi ổn')}
                </button>
              </div>
            ) : (
              <p className="mt-2.5 rounded-xl bg-emerald-50 border border-emerald-300 px-3 py-2 text-[14px] font-bold text-emerald-900">
                {extBoQua ? bi('Đã đóng dải cảnh báo.', 'Banner dismissed.') : bi('Tên miền chính thức / chưa có tín hiệu Tầng 0.', 'Official allowlist / no Layer 0 triggers.')}
              </p>
            )}
          </div>

          <div className="border-t border-slate-200 pt-4">
            <h2 className="text-[18px] font-black flex items-center gap-2">
              <AlertTriangle size={20} aria-hidden="true" />
              {bi('B. Kiểm chứng Kịch bản Đa bước Nhiều Ngày (VuViec)', 'B. Multi-Day Scam Sequence Demo (VuViec)')}
            </h2>
            <p className="text-[14px] text-slate-700 mt-0.5">
              {bi(
                'Thử tình huống tin hôm nay chỉ hỏi ngắn nhưng dùng lại đúng SĐT/tên miền của vụ hôm qua:',
                'Simulates a short follow-up message reusing a phone number/domain from an earlier case:'
              )}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  ghiSuKien({
                    thoiDiem: Date.now() - 86_400_000,
                    kenh: 'sms',
                    giaiDoan: 'tiep_can',
                    maLyDo: ['CO_GIA_DANH_CO_QUAN'],
                    thucThe: { dienThoai: ['0249998888'], tenMien: ['vietpostvn.com'] },
                  }, null);
                  setDaGhiBuoc1(true);
                }}
                className="min-h-[52px] px-4 rounded-xl border-2 border-[#2e1065] bg-purple-50 font-bold text-[14px]"
              >
                {bi('Bước 1: Lưu sự kiện ngày 1 (0249998888 · vietpostvn.com)', 'Step 1: Save Day-1 case (0249998888)')}
              </button>
              <button
                type="button"
                onClick={() => void onAnalyze('Chuyen 2000000 cho so 0249998888 de nhan buu kien nhe')}
                className="min-h-[52px] px-4 rounded-xl bg-[#311068] text-white font-black text-[14px]"
              >
                {bi('Bước 2: Kiểm tin ngắn hôm nay dùng lại 0249998888 →', 'Step 2: Analyze Day-2 follow-up reusing 0249998888 →')}
              </button>
              <button
                type="button"
                onClick={() => { xoaHoSoVuViec(); setDaGhiBuoc1(false); }}
                className="min-h-[52px] px-3.5 rounded-xl border border-slate-300 text-[14px] font-bold"
              >
                {bi('Xóa dữ liệu mẫu', 'Reset')}
              </button>
            </div>
            {(daGhiBuoc1 || docHoSoVuViec().length > 0) && (
              <p className="mt-2 text-[14px] font-semibold text-emerald-800">
                {bi('Đã có hồ sơ cục bộ trong máy:', 'Local cases stored:')} {docHoSoVuViec().length}
              </p>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
