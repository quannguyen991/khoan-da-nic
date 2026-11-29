(function () {
  'use strict';

  const rules = globalThis.KhoanDaTang0;
  if (!rules || !document || !document.body) return;

  const BANNER_ID = 'khoan-da-ext-banner';
  const isEn = typeof navigator !== 'undefined' && /^en/i.test(navigator.language || '');
  const bi = (vi, en) => (isEn ? en : vi);
  const boQuaTheoKhoa = new Set();
  let khoaHienTai = '';
  let noiDungHienTai = '';

  function taoHoacCapNhatBanner(khoa, tieuDe, chiTiet) {
    if (boQuaTheoKhoa.has(khoa)) return;
    khoaHienTai = khoa;
    const sig = `${tieuDe}::${chiTiet}`;
    let el = document.getElementById(BANNER_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = BANNER_ID;
      el.setAttribute('role', 'alert');
      el.style.cssText = [
        'position:fixed', 'top:0', 'left:0', 'right:0', 'z-index:2147483647',
        'background:#7f1d1d', 'color:#ffffff', 'padding:12px 16px',
        'font-family:system-ui,-apple-system,sans-serif', 'font-size:15px', 'line-height:1.4',
        'display:flex', 'align-items:center', 'justify-content:space-between', 'gap:12px',
        'border-bottom:2px solid #fcd34d', 'box-shadow:0 6px 20px rgba(0,0,0,0.35)',
      ].join(';');

      const left = document.createElement('div');
      const strong = document.createElement('strong');
      strong.id = BANNER_ID + '-title';
      strong.style.cssText = 'display:block;font-size:16px;color:#fde68a;';
      const p = document.createElement('span');
      p.id = BANNER_ID + '-desc';
      p.style.cssText = 'display:block;font-size:14px;color:#ffffff;';
      left.appendChild(strong);
      left.appendChild(p);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = bi('Tôi ổn · Đóng', "I'm OK · Dismiss");
      btn.style.cssText = [
        'background:#ffffff', 'color:#111827', 'border:none', 'border-radius:12px',
        'min-height:52px', 'padding:12px 18px', 'font-size:15px', 'font-weight:700',
        'cursor:pointer', 'flex-shrink:0',
      ].join(';');
      btn.addEventListener('click', () => {
        if (khoaHienTai) boQuaTheoKhoa.add(khoaHienTai);
        noiDungHienTai = '';
        el.remove();
      });

      el.appendChild(left);
      el.appendChild(btn);
      document.documentElement.appendChild(el);
    }
    if (noiDungHienTai === sig) return;
    noiDungHienTai = sig;
    const st = document.getElementById(BANNER_ID + '-title');
    const dp = document.getElementById(BANNER_ID + '-desc');
    if (st) st.textContent = tieuDe;
    if (dp) dp.textContent = chiTiet;
  }

  let vanBanGanNhat = '';

  function layVanBanHienThi() {
    if (!document.body) return '';
    // Tránh đọc lại nội dung chính banner cảnh báo của Khoan Đã.
    const banner = document.getElementById(BANNER_ID);
    const raw = (document.body.innerText || document.body.textContent || '').trim();
    const cleaned = banner && banner.innerText ? raw.replace(banner.innerText, '') : raw;
    if (cleaned.length <= 8500) return cleaned;
    // Web chat dài thường đặt tin nhắn mới ở cuối trang: lấy cả phần đầu và 6.000 ký tự cuối.
    return `${cleaned.slice(0, 2500)}\n${cleaned.slice(-6000)}`;
  }

  function kiemTrangHienTai() {
    const host = (location && location.hostname) || '';
    if (rules.laAllowlist(host)) return;

    const kqHost = rules.kiemTraTenMien(host);
    if (kqHost.dangNgo) {
      taoHoacCapNhatBanner(
        `host:${host}`,
        bi('Khoan Đã: Trang web này có dấu hiệu cần kiểm tra lại', 'Wait (Khoan Đã): This website shows warning signs'),
        bi(
          `${kqHost.lyDo}. Bác đừng vội nhập mật khẩu, mã OTP hay chuyển tiền — hãy hỏi người nhà trước.`,
          `${kqHost.lyDo}. Please pause before entering passwords, OTP codes, or transferring money — ask family first.`
        )
      );
      return;
    }

    const doanChu = layVanBanHienThi();
    if (!doanChu || doanChu === vanBanGanNhat) return;
    vanBanGanNhat = doanChu;
    const kqChu = rules.kiemTraVanBan(doanChu);
    if (kqChu.coDauHieu) {
      const tomTat = kqChu.lyDo.slice(0, 2).join('; ');
      taoHoacCapNhatBanner(
        `text:${tomTat}`,
        bi('Khoan Đã: Tin nhắn hoặc trang đang mở có dấu hiệu cần dừng lại kiểm tra', 'Wait (Khoan Đã): Pause and check this page or chat'),
        bi(
          `${tomTat}. Khoan làm theo ngay — hãy gọi hỏi người nhà trước. Chỉ bấm đóng nếu bác đã tự xác nhận xong.`,
          `${tomTat}. Pause before acting and verify with family first. Only dismiss once you have verified.`
        )
      );
    }
  }

  function danhGiaLienKet(a) {
    try {
      const u = new URL(a.href, location.href);
      if (!/^https?:$/i.test(u.protocol)) return null;
      const kq = rules.kiemTraTenMien(u.hostname);
      const laApk = /\.apk(\?|#|$)/i.test(u.pathname + u.search);
      if (!kq.dangNgo && !laApk) return null;
      return {
        khoa: `link:${u.hostname}${u.pathname}`,
        tieuDe: bi('Khoan Đã: Đường link bác sắp mở có dấu hiệu đáng chú ý', 'Wait (Khoan Đã): This link needs checking'),
        chiTiet: laApk
          ? bi(
              'Liên kết trỏ tới tệp cài đặt .apk ngoài kho ứng dụng chính thức. Bác hãy hỏi người nhà trước khi tải.',
              'This link points to an external .apk installer file. Check with family before downloading.'
            )
          : `${u.hostname}: ${kq.lyDo}.`,
      };
    } catch {
      return null;
    }
  }

  let linkTimer = null;
  function henKiemTraLienKet(target) {
    const a = target && target.closest ? target.closest('a[href]') : null;
    if (!a) return;
    if (linkTimer) clearTimeout(linkTimer);
    linkTimer = setTimeout(() => {
      const canhBao = danhGiaLienKet(a);
      if (canhBao) taoHoacCapNhatBanner(canhBao.khoa, canhBao.tieuDe, canhBao.chiTiet);
    }, 150);
  }

  document.addEventListener('mouseover', (e) => henKiemTraLienKet(e.target));
  document.addEventListener('focusin', (e) => henKiemTraLienKet(e.target));
  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    const canhBao = danhGiaLienKet(a);
    if (canhBao && !boQuaTheoKhoa.has(canhBao.khoa)) {
      e.preventDefault();
      taoHoacCapNhatBanner(canhBao.khoa, canhBao.tieuDe, canhBao.chiTiet);
    }
  }, true);

  let mutationTimer = null;
  if (typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver((mutations) => {
      // Bo qua bien dong ben trong banner cua chinh Khoan Da.
      const tuBanner = mutations.every((m) => m.target && m.target.closest && m.target.closest('#' + BANNER_ID));
      if (tuBanner) return;
      if (mutationTimer) clearTimeout(mutationTimer);
      mutationTimer = setTimeout(kiemTrangHienTai, 1000);
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  kiemTrangHienTai();
})();
