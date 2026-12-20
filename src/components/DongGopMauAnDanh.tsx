import { useMemo, useState } from 'react';
import { ShieldCheck, Send } from 'lucide-react';
import { api } from '../api-goc';
import { MA_LOI, MA_TAI_KHOAN, tra, type Lang } from '../catalog';

const CUM_KHONG_PHAI_TEN = new Set([
  'Việt Nam', 'Viet Nam', 'Công An', 'Cong An', 'Cảnh Sát', 'Canh Sat',
  'Ngân Hàng', 'Ngan Hang', 'Bảo Hiểm', 'Bao Hiem', 'Bưu Điện', 'Buu Dien',
  'Điện Lực', 'Dien Luc', 'Thuế Nhà', 'Chính Phủ', 'Nhà Nước', 'Tài Khoản',
]);

/**
 * Làm sạch PII cục bộ trên máy người dùng trước khi xem trước hoặc gửi (§6.9).
 * Đồng bộ quy tắc với `mau-that-anonymizer.js` (SĐT, STK có dấu cách/gạch ngang,
 * CCCD, OTP/PIN theo ngữ cảnh, link, email, token, địa chỉ có/không dấu, tên riêng).
 */
export function chePiiTaiMay(raw: string): string {
  let s = String(raw || '');
  const khongTien = '(?!\\s*(?:đ|đồng|dong|vnd|vnđ|k|tr|triệu|trieu|tỷ|ty|usd)\\b)';

  // 1. Link & Email & Token
  s = s
    .replace(/\b(?:https?|hxxps?|ftp):\/\/[^\s<>"'`)\]]+/gi, '[LINK]')
    .replace(/\bwww\.[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s<>"'`)\]]*)?/gi, '[LINK]')
    .replace(/\b\d{1,3}(?:\.\d{1,3}){3}(?::\d{2,5})?\/[^\s<>"'`)\]]*/g, '[LINK]')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[EMAIL]')
    .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}(?:\.[A-Za-z0-9_-]{4,})?\b/g, '[TOKEN]')
    .replace(/(\bBearer\s+)[A-Za-z0-9._~+/-]{12,}=*/gi, '$1[TOKEN]');

  // 2. CCCD / CMND (12 số ưu tiên trước 9 số, có dấu cách/chấm/gạch hoặc có nhãn)
  s = s
    .replace(
      /(?<![\p{L}])((?:cccd|cmnd|căn\s*cước(?:\s*công\s*dân)?|can\s*cuoc(?:\s*cong\s*dan)?|chứng\s*minh(?:\s*nhân\s*dân)?|chung\s*minh(?:\s*nhan\s*dan)?)(?![\p{L}])(?:\s+(?:số|so)(?![\p{L}]))?\s*[:=\-]?\s*)(?:(?:\d[\s.-]?){11}\d|(?:\d[\s.-]?){8}\d)(?![\d\p{L}])/giu,
      '$1[CCCD]',
    )
    .replace(new RegExp(`(?<![\\d.])0\\d{2}[\\s.-]?\\d{3}[\\s.-]?\\d{3}[\\s.-]?\\d{3}(?![\\d\\p{L}])${khongTien}`, 'giu'), '[CCCD]');

  // 3. Số điện thoại (có nhãn, VN 0/+84 có dấu cách/chấm/gạch, quốc tế)
  s = s
    .replace(
      /(?<![\p{L}])((?:sđt|sdt|số\s*điện\s*thoại|so\s*dien\s*thoai|điện\s*thoại|dien\s*thoai|hotline|liên\s*hệ|lien\s*he|phone|tel)(?![\p{L}])\s*[:=\-]?\s*)((?:\+?\d[\s.-]?){8,13}\d)(?![\d\p{L}])/giu,
      '$1[SDT]',
    )
    .replace(
      new RegExp(`(?<![\\d*])(?:\\(\\+?84\\)|(?:\\+|00)?84|0)(?:[\\s.-]?(?:3|5|7|8|9)(?:[\\s.-]?\\d){7,8}|[\\s.-]?2\\d(?:[\\s.-]?\\d){8})(?![\\d\\p{L}])${khongTien}`, 'giu'),
      '[SDT]',
    )
    .replace(
      new RegExp(`(?<![\\w.])(?:\\+|00)(?!84\\b)\\d{1,3}[\\s.-]?(?:\\(\\d{1,4}\\)[\\s.-]?)?\\d(?:[\\s.-]?\\d){6,12}(?![\\d\\p{L}])${khongTien}`, 'giu'),
      '[SDT]',
    );

  // 4. Mã OTP / PIN theo ngữ cảnh (4–8 chữ số)
  s = s
    .replace(
      /(?<![\p{L}])((?:mã\s*otp|ma\s*otp|otp|mã\s*xác\s*(?:thực|nhận|minh)|ma\s*xac\s*(?:thuc|nhan|minh)|mã\s*bảo\s*mật|ma\s*bao\s*mat|mã\s*kích\s*hoạt|ma\s*kich\s*hoat|verification\s*code|passcode|pin\s*code|mã\s*pin|ma\s*pin)(?![\p{L}])(?:\s+\d+\s+(?:số|so|chữ\s*số|chu\s*so))?(?:\s+(?:của|cua|quý\s+khách|quy\s+khach|ngân\s+hàng|ngan\s+hang|bạn|ban|anh|chị|chi|bác|bac|ông|ong|bà|ba|em|vừa|vua|mới|moi|đã|da|gửi|gui|nhận|nhan|được|duoc|tới|toi|cho|về|ve|là|la|is)){0,8}\s*[:=\-]?\s*)\d{4,8}(?![\d\p{L}])/giu,
      '$1[OTP]',
    )
    .replace(/(?<![\d.])\d{4,8}(?=\s+(?:(?:là|la|is)\s+)?(?:mã\s*(?:otp|xác\s*(?:thực|nhận|minh)|pin)|ma\s*(?:otp|xac\s*(?:thuc|nhan|minh)|pin)|otp)(?![\p{L}]))/giu, '[OTP]');

  // 5. Số tài khoản / số thẻ ngân hàng (cả chuỗi rời 1903 4567 8901 23 lẫn liền)
  s = s
    .replace(
      new RegExp(`(?<![\\p{L}])((?:stk|số\\s*tài\\s*khoản|so\\s*tai\\s*khoan|số\\s*tk|so\\s*tk|tk\\s*ngân\\s*hàng|tk\\s*ngan\\s*hang|tài\\s*khoản|tai\\s*khoan|số\\s*thẻ|so\\s*the|card\\s*(?:number|no\\.?)|account\\s*(?:number|no\\.?)|acct)(?![\\p{L}])\\s*[:=\\-]?\\s*)(?:\\d[\\s.-]?){6,19}\\d(?![\\d\\p{L}])${khongTien}`, 'giu'),
      '$1[STK]',
    )
    .replace(new RegExp(`(?<![\\d.])(?:\\d{4}[\\s-]){2,3}\\d{2,4}(?![\\d\\p{L}])${khongTien}`, 'giu'), '[STK]')
    .replace(new RegExp(`(?<![\\d.])(?!\\d{4}-\\d{2}-\\d{2}(?![\\d]))\\d{3,5}(?:[\\s-]\\d{3,5}){2,3}(?![\\d\\p{L}])${khongTien}`, 'giu'), (m) => (
      m.replace(/\D/g, '').length >= 8 ? '[STK]' : m
    ))
    .replace(new RegExp(`(?<![\\d.])\\d{9,19}(?![\\d\\p{L}])${khongTien}`, 'giu'), '[STK]');

  // 6. Địa chỉ (có nhãn hoặc cấu trúc Số nhà / Đường / Phường / Quận / Thành phố / Tỉnh)
  s = s
    .replace(
      /(?<![\p{L}])((?:địa\s*chỉ|dia\s*chi|chỗ\s*ở|cho\s*o|thường\s*trú|thuong\s*tru|nơi\s*ở|noi\s*o|address)(?![\p{L}])\s*[:=\-]\s*)([^\n;]{4,90})/giu,
      '$1[DIA_CHI]',
    )
    .replace(
      /(?<![\p{L}])(?:số\s*nhà|so\s*nha)\s+\d+[A-Za-z0-9/,-]*(?:\s+(?:đường|duong|phố|pho|ngõ|ngo|hẻm|hem|thôn|thon|xóm|xom|ấp|ap|tổ|to|khu\s*phố|khu\s*pho)[^\n;.]{1,65})?/giu,
      '[DIA_CHI]',
    )
    .replace(
      /(?<![\p{L}])(?:phường|phuong|xã|xa|thị\s*trấn|thi\s*tran)\s+[^\n,;.]{1,32}(?:,\s*(?:quận|quan|huyện|huyen|thị\s*xã|thi\s*xa|thành\s*phố|thanh\s*pho|tp\.?|tỉnh|tinh)\s+[^\n,;.]{1,32})+/giu,
      '[DIA_CHI]',
    )
    .replace(
      /(?<![\p{L}])((?:tôi\s+ở|toi\s+o|nhà\s+ở|nha\s+o|trú\s+tại|tru\s+tai|cư\s+trú\s+tại|cu\s+tru\s+tai|sinh\s+sống\s+tại|sinh\s+song\s+tai|ở\s+tại|o\s+tai|ở|o)\s+)(\d+[A-Za-z0-9/-]*\s+(?!năm\b|nam\b|giờ\b|gio\b|phút\b|phut\b|lần\b|lan\b|triệu\b|trieu\b|tỷ\b|ty\b|ngàn\b|ngan\b|nghìn\b|nghin\b|đồng\b|dong\b)(?:[^\n,;.]|\.(?=\S)){2,55}(?:,\s*(?:[^\n,;.]|\.(?=\S)){2,45})+)/giu,
      '$1[DIA_CHI]',
    );

  // 7. Tên riêng (có nhãn hoặc đi sau danh xưng)
  s = s
    .replace(
      /(?<![\p{L}])((?:họ\s*(?:và\s*)?tên|ho\s*(?:va\s*)?ten|tên\s*(?:thật|khách\s*hàng|người\s*(?:gửi|nhận)|chủ\s*tài\s*khoản|đầy\s*đủ)|ten\s*(?:that|khach\s*hang|nguoi\s*(?:gui|nhan)|chu\s*tai\s*khoan|day\s*du)|full\s*name|sender\s*name|recipient\s*name)(?![\p{L}])\s*[:=\-]\s*)([^\n,;()[\]]{2,45})/giu,
      (m, prefix: string, val: string) => {
        const trimmed = val.trim();
        if (!trimmed || /^\[[A-Z_]+\]$/.test(trimmed)) return m;
        return `${prefix}[TEN]`;
      },
    )
    .replace(
      /(?<![\p{L}])(ông|bà|anh|chị|chú|bác|cô|ong|ba|chi|Mr\.?|Mrs\.?|Ms\.?)\s+(\p{Lu}\p{Ll}{1,12}(?:\s+\p{Lu}\p{Ll}{1,12}){1,2})/gu,
      (m, honorific: string, cand: string) => (CUM_KHONG_PHAI_TEN.has(cand.trim()) ? m : `${honorific} [TEN]`),
    );

  return s.trim();
}

export function DongGopMauAnDanh({
  t,
  lang,
  initialText = '',
  phanLoaiPhanHoi = 'dong_gop_mau',
  onSubmitted,
}: {
  t: (s: string) => string;
  lang?: Lang;
  initialText?: string;
  phanLoaiPhanHoi?: 'toi_on' | 'bao_nham' | 'dong_gop_mau';
  onSubmitted?: (kq: { ok: boolean; cheText: string }) => void;
}) {
  // ⚠️ §12 — Công tắc chia sẻ/đóng góp MẶC ĐỊNH TẮT hoàn toàn.
  const [daDongY, setDaDongY] = useState<boolean>(false);
  const [noiDung, setNoiDung] = useState<string>(initialText);
  const [dangGui, setDangGui] = useState(false);
  const [trangThai, setTrangThai] = useState<'cho' | 'xong' | 'loi'>('cho');
  const [loiChiTiet, setLoiChiTiet] = useState<string | null>(null);

  const banDaChe = useMemo(() => chePiiTaiMay(noiDung), [noiDung]);
  const ngonNgu: Lang = lang === 'en' ? 'en' : 'vi';

  const guiMau = async () => {
    // §12: tuyệt đối không gửi khi công tắc đang TẮT hoặc nội dung quá ngắn
    if (!daDongY || banDaChe.length < 10 || dangGui) return;
    setDangGui(true);
    setTrangThai('cho');
    setLoiChiTiet(null);
    const feedbackType = phanLoaiPhanHoi === 'toi_on'
      ? 'toi_on'
      : phanLoaiPhanHoi === 'bao_nham'
        ? 'bao_nham'
        : 'dong_gop_mau';
    try {
      const res = await fetch(api('/api/mau-that/dong-gop'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userConsent: true,
          feedbackType,
          language: ngonNgu,
          channel: 'app',
          text: banDaChe.slice(0, 5000),
        }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => null) as { maLoi?: unknown } | null;
        const maLoi = typeof errBody?.maLoi === 'string' ? errBody.maLoi : '';
        const msg = (maLoi && (tra(MA_TAI_KHOAN, maLoi, ngonNgu) ?? tra(MA_LOI, maLoi, ngonNgu))) || null;
        setLoiChiTiet(msg);
        setTrangThai('loi');
        onSubmitted?.({ ok: false, cheText: banDaChe });
        return;
      }
      setTrangThai('xong');
      onSubmitted?.({ ok: true, cheText: banDaChe });
    } catch {
      setLoiChiTiet(null);
      setTrangThai('loi');
      onSubmitted?.({ ok: false, cheText: banDaChe });
    } finally {
      setDangGui(false);
    }
  };

  return (
    <section className="rounded-[22px] bg-white border-2 border-[#2e1065] shadow-[3px_3px_0_#2e1065] p-4 flex flex-col gap-3 text-[#1e1b4b]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h3 className="text-[17px] font-black text-[#1e1b4b] flex items-center gap-2 leading-snug">
            <ShieldCheck size={20} className="text-[#6d28d9] shrink-0" aria-hidden="true" />
            <span>{t('Đóng góp mẫu ẩn danh')}</span>
          </h3>
          <p className="text-[14px] text-slate-700 leading-relaxed mt-1">
            {t('Mặc định TẮT. Chỉ khi bác chủ động bật, máy mới gửi bản đã che số điện thoại, số tài khoản, CCCD và link để giúp chỉnh ngưỡng chính xác hơn.')}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={daDongY}
          aria-label={t('Đóng góp mẫu ẩn danh')}
          onClick={() => {
            setDaDongY((prev) => !prev);
            setTrangThai('cho');
            setLoiChiTiet(null);
          }}
          className={`min-h-[52px] min-w-[68px] px-3 rounded-full border-2 font-black text-[14px] transition-colors shrink-0 ${
            daDongY
              ? 'bg-[#1e1b4b] text-white border-[#1e1b4b]'
              : 'bg-slate-200 text-slate-900 border-slate-500'
          }`}
        >
          {daDongY ? t('Đang bật') : t('Đang tắt')}
        </button>
      </div>

      {daDongY && (
        <div className="flex flex-col gap-3 border-t border-slate-200 pt-3">
          <label className="block">
            <span className="block text-[14px] font-bold text-[#1e1b4b] mb-1">
              {t('Nội dung muốn gửi kèm (tự che trước khi gửi)')}
            </span>
            <textarea
              rows={3}
              value={noiDung}
              onChange={(e) => setNoiDung(e.target.value.slice(0, 5000))}
              placeholder={t('Dán lại câu vừa kiểm nếu bác muốn đóng góp ẩn danh...')}
              className="w-full rounded-2xl border-2 border-[#2e1065] bg-white p-3 text-[15px] text-[#1e1b4b]"
            />
          </label>

          {banDaChe && (
            <div className="rounded-2xl bg-[#f8f4ff] border border-[#2e1065]/40 p-3">
              <p className="text-[14px] font-black text-[#4c1d95] mb-1">
                {t('Bản xem trước sau khi che thông tin cá nhân')}
              </p>
              <p className="text-[14px] text-[#1e1b4b] break-words leading-relaxed">{banDaChe}</p>
            </div>
          )}

          <button
            type="button"
            disabled={banDaChe.length < 10 || dangGui}
            onClick={() => { void guiMau(); }}
            className="w-full min-h-[56px] rounded-[18px] bg-[#6d28d9] text-white font-black text-[16px] px-4 flex items-center justify-center gap-2 disabled:opacity-45"
          >
            <Send size={18} aria-hidden="true" />
            {dangGui ? t('Đang gửi bản ẩn danh…') : t('Xác nhận gửi mẫu ẩn danh')}
          </button>

          {trangThai === 'xong' && (
            <p role="status" className="text-[14px] font-bold text-emerald-800">
              {t('Đã gửi bản đã che thông tin cá nhân vào hàng chờ kiểm duyệt.')}
            </p>
          )}
          {trangThai === 'loi' && (
            <p role="status" className="text-[14px] font-bold text-rose-800">
              {loiChiTiet ?? t('Chưa gửi được lúc này. Bản gốc trên máy bác không bị ảnh hưởng.')}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
