(function () {
  'use strict';

  const rules = globalThis.KhoanDaTang0;
  if (!rules || !document || !document.body) return;

  const BANNER_ID = 'khoan-da-ext-banner';
  let daBoQua = false;

  function taoHoacCapNhatBanner(tieuDe, chiTiet) {
    if (daBoQua) return;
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
      btn.textContent = 'Tôi ổn · Đóng';
      btn.style.cssText = [
        'background:#ffffff', 'color:#111827', 'border:none', 'border-radius:10px',
        'padding:8px 14px', 'font-size:14px', 'font-weight:700', 'cursor:pointer', 'flex-shrink:0',
      ].join(';');
      btn.addEventListener('click', () => {
        daBoQua = true;
        el.remove();
      });

      el.appendChild(left);
      el.appendChild(btn);
      document.documentElement.appendChild(el);
    }
    const st = document.getElementById(BANNER_ID + '-title');
    const dp = document.getElementById(BANNER_ID + '-desc');
    if (st) st.textContent = tieuDe;
    if (dp) dp.textContent = chiTiet;
  }

  function kiemTrangHienTai() {
    const kqHost = rules.kiemTraTenMien(location.hostname);
    if (kqHost.dangNgo) {
      taoHoacCapNhatBanner(
        'Khoan Đã: Trang web này có dấu hiệu mạo danh',
        `${kqHost.lyDo}. Đừng nhập mật khẩu, mã OTP hay chuyển tiền tại đây — hãy hỏi người nhà trước.`
      );
    }
  }

  let linkTimer = null;
  document.addEventListener('mouseover', (e) => {
    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    if (linkTimer) clearTimeout(linkTimer);
    linkTimer = setTimeout(() => {
      try {
        const u = new URL(a.href, location.href);
        if (!/^https?:$/i.test(u.protocol)) return;
        const kq = rules.kiemTraTenMien(u.hostname);
        const laApk = /\.apk(\?|#|$)/i.test(u.pathname + u.search);
        if (kq.dangNgo || laApk) {
          taoHoacCapNhatBanner(
            'Khoan Đã: Đường link bạn sắp bấm có dấu hiệu đáng chú ý',
            laApk
              ? 'Liên kết trỏ tới tệp cài đặt .apk ngoài kho ứng dụng.'
              : `${u.hostname}: ${kq.lyDo}.`
          );
        }
      } catch { /* ignore invalid URL */ }
    }, 180);
  });

  kiemTrangHienTai();
})();
