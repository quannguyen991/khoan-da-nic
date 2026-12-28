(function () {
  'use strict';

  const rules = globalThis.KhoanDaTang0;
  if (!rules || !document || !document.body) return;

  const BANNER_ID = 'khoan-da-ext-banner';
  const TAM_HOAN_GUI_MS = 5000;
  const MUTATION_DEBOUNCE_MS = 350;
  const MUTATION_MAX_WAIT_MS = 1200;
  const isEn = typeof navigator !== 'undefined' && /^en/i.test(navigator.language || '');
  const bi = (vi, en) => (isEn ? en : vi);
  const layLyDoStr = (res) => (isEn && res && res.lyDoEn ? res.lyDoEn : (res && res.lyDo) || '');
  const layLyDoArr = (res) => (isEn && res && Array.isArray(res.lyDoEn) && res.lyDoEn.length > 0 ? res.lyDoEn : (res && res.lyDo) || []);

  const boQuaTheoKhoa = new Set();
  const trangThaiFormMap = new WeakMap();
  const trangThaiNutMap = new WeakMap();
  let demForm = 0;
  let khoaHienTai = '';
  let noiDungHienTai = '';
  let trangThaiDangHien = null;

  function coHoldDangHoatDong() {
    const el = document.getElementById(BANNER_ID);
    if (!el) return false;
    const ms = Number(el.getAttribute('data-khoan-da-hold-ms')) || 0;
    return ms > 0 && Boolean(trangThaiDangHien && !trangThaiDangHien.daBoQua && !trangThaiDangHien.daHetTamHoan);
  }

  function taoHoacCapNhatBanner(khoa, tieuDe, chiTiet, tuyChon) {
    const opts = tuyChon || {};
    if (boQuaTheoKhoa.has(khoa) && !opts.epHien) return;
    if (!opts.epHien && coHoldDangHoatDong()) return;

    khoaHienTai = khoa;
    trangThaiDangHien = opts.trangThai || null;
    const holdMs = Number(opts.holdMs) || 0;
    const sig = `${khoa}::${tieuDe}::${chiTiet}::${holdMs}`;
    let el = document.getElementById(BANNER_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = BANNER_ID;
      el.setAttribute('role', 'alert');
      el.setAttribute('aria-live', 'assertive');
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
      btn.id = BANNER_ID + '-dismiss';
      btn.textContent = bi('Tôi ổn · Đóng', "I'm OK · Dismiss");
      btn.style.cssText = [
        'background:#ffffff', 'color:#111827', 'border:none', 'border-radius:12px',
        'min-height:52px', 'min-width:52px', 'padding:12px 18px', 'font-size:15px', 'line-height:1.4',
        'font-weight:700', 'white-space:normal', 'cursor:pointer', 'flex-shrink:0',
      ].join(';');
      btn.addEventListener('click', () => {
        if (khoaHienTai) boQuaTheoKhoa.add(khoaHienTai);
        if (trangThaiDangHien && trangThaiDangHien.khoa === khoaHienTai) {
          if (trangThaiDangHien.henGio) {
            clearTimeout(trangThaiDangHien.henGio);
            trangThaiDangHien.henGio = null;
          }
          trangThaiDangHien.daBoQua = true;
          trangThaiDangHien.tamHoanDen = 0;
        }
        moKhoaCuaSoGia(khoaHienTai);
        noiDungHienTai = '';
        khoaHienTai = '';
        trangThaiDangHien = null;
        el.remove();
      });

      el.appendChild(left);
      el.appendChild(btn);
      document.documentElement.appendChild(el);
    }
    el.setAttribute('data-khoan-da-hold-ms', String(holdMs));
    el.setAttribute('data-khoan-da-key', khoa);
    if (opts.ma) el.setAttribute('data-khoan-da-ma', opts.ma); else el.removeAttribute('data-khoan-da-ma');
    if (noiDungHienTai === sig) return;
    noiDungHienTai = sig;
    const stEl = document.getElementById(BANNER_ID + '-title');
    const dpEl = document.getElementById(BANNER_ID + '-desc');
    if (stEl) stEl.textContent = tieuDe;
    if (dpEl) dpEl.textContent = chiTiet;
  }

  /* ─────────────── CỬA SỔ TRÌNH DUYỆT VẼ GIẢ (28/12/2026) ───────────────
   * Trang lừa vẽ một "cửa sổ đăng nhập" bằng thẻ div, có cả thanh địa chỉ ghi vneid.gov.vn. Nhận ra nhờ: lớp nổi,
   * trong đó có ô mật khẩu (hoặc OTP, căn cước, khung nhúng) và một mẩu chữ là địa chỉ của nơi khác.
   * Khoá bằng `inert` để giữ được cả khung nhúng; bác bấm "Tôi ổn" là mở lại ngay (§4.6).
   */
  const cuaSoGia = new Map();
  const O_NHAY_CAM = /\b(otp|ma xac (thuc|nhan|minh)|cccd|cmnd|can cuoc|passcode|verification code|pin)\b/;
  const khongDau = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[-_]+/g, ' ');

  function moKhoaCuaSoGia(khoa) {
    for (const [el, k] of cuaSoGia) if (k === khoa) { el.removeAttribute('inert'); cuaSoGia.delete(el); }
  }

  function lopNoiChua(el) {
    let ra = null;
    for (let p = el, i = 0; p && p !== document.body && i < 40; p = p.parentElement, i += 1) {
      const cs = getComputedStyle(p);
      if (cs.display === 'none' || cs.visibility === 'hidden') return null;
      if ((cs.position === 'fixed' || cs.position === 'absolute') && Number(cs.zIndex) >= 10) ra = p;
    }
    return ra;
  }

  function kiemCuaSoGia() {
    const host = (typeof location !== 'undefined' && location.hostname) || '';
    if (typeof rules.kiemTraCuaSoGia !== 'function' || rules.laAllowlist(host)) return false;
    for (const lop of [...cuaSoGia.keys()]) if (!lop.isConnected) cuaSoGia.delete(lop);   // trang tự gỡ cửa sổ đi
    const daXet = new Set();
    const o = [...document.querySelectorAll('input, iframe')].filter((x) => x.tagName === 'IFRAME' || x.type === 'password'
      || O_NHAY_CAM.test(khongDau([x.name, x.id, x.placeholder, x.getAttribute('autocomplete'), x.getAttribute('aria-label'), layNhanField(x)].join(' '))));
    for (const x of o.slice(0, 40)) {
      const lop = lopNoiChua(x);
      if (!lop || daXet.has(lop) || cuaSoGia.has(lop) || (lop.closest && lop.closest('#' + BANNER_ID))) continue;
      daXet.add(lop);
      const chuoi = [];
      for (const n of [lop, ...lop.querySelectorAll('*')].slice(0, 600)) {
        if (n.tagName === 'INPUT') { if (n.type !== 'password' && n.value) chuoi.push(n.value); } else if ((n.textContent || '').length < 400) chuoi.push(n.textContent);
        // Chữ nằm trực tiếp trong một thẻ còn có thẻ con khác ("🔒 https://…" cạnh nút đóng).
        for (const c of n.childNodes) if (c.nodeType === 3 && c.nodeValue.trim()) chuoi.push(c.nodeValue);
      }
      const kq = rules.kiemTraCuaSoGia(chuoi, host);
      const khoa = kq && `bitb:${kq.tenMien}`;
      if (!kq || boQuaTheoKhoa.has(khoa)) continue;
      cuaSoGia.set(lop, khoa);
      lop.setAttribute('inert', '');
      baoCuaSoGia(kq, khoa);
      return true;
    }
    return false;
  }

  function baoCuaSoGia(kq, khoa) {
    taoHoacCapNhatBanner(khoa, bi('Khoan Đã: Cửa sổ đăng nhập này là hình vẽ', 'Wait (Khoan Đã): This sign-in window is only a drawing'),
      bi(`${kq.lyDo}. Cháu đang tạm khoá nó. Bác đừng nhập mật khẩu hay mã OTP vào đây.`, `${kq.lyDoEn}. It is locked for now. Do not type a password or OTP here.`),
      { epHien: true, ma: kq.maLyDo });
  }

  /** Lưới thứ hai cho trình duyệt cũ chưa hiểu `inert`. Phím thoát và phím Tab không bị giữ. */
  function chanTrongCuaSoGia(e) {
    if (cuaSoGia.size === 0 || (e.type === 'keydown' && (e.key === 'Escape' || e.key === 'Tab'))) return;
    for (const lop of cuaSoGia.keys()) if (lop.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  }

  let vanBanGanNhat = '';

  function layVanBanHienThi() {
    if (!document.body) return '';
    // Đọc text node không gây reflow như innerText, bỏ qua script/style và chính banner Khoan Đã.
    let raw = '';
    if (typeof document.createTreeWalker === 'function' && typeof NodeFilter !== 'undefined') {
      const chunks = [];
      let total = 0;
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;
          const tag = parent.tagName;
          if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEMPLATE') {
            return NodeFilter.FILTER_REJECT;
          }
          if (parent.closest && parent.closest('#' + BANNER_ID)) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      });
      let n;
      while ((n = walker.nextNode())) {
        const t = n.nodeValue;
        if (t && t.trim()) {
          chunks.push(t);
          total += t.length;
          if (total > 40000) break;
        }
      }
      raw = chunks.join(' ').trim();
    } else {
      raw = (document.body.textContent || '').trim();
    }
    if (raw.length <= 8500) return raw;
    // Web chat dài thường đặt tin nhắn mới ở cuối trang: lấy cả phần đầu và 6.000 ký tự cuối.
    return `${raw.slice(0, 2500)}\n${raw.slice(-6000)}`;
  }

  function layNhanField(el) {
    const labels = [];
    if (el.id && document.querySelectorAll) {
      try {
        const escapedId = (typeof CSS !== 'undefined' && typeof CSS.escape === 'function')
          ? CSS.escape(el.id)
          : String(el.id).replace(/"/g, '\\"');
        const forLabels = document.querySelectorAll(`label[for="${escapedId}"]`);
        for (const lb of forLabels) {
          if (lb.textContent) labels.push(lb.textContent.trim());
        }
      } catch {
        // Bỏ qua selector lỗi nếu ID đặc biệt.
      }
    }
    const parentLabel = el.closest ? el.closest('label') : null;
    if (parentLabel && parentLabel.textContent) {
      labels.push(parentLabel.textContent.trim());
    }
    return labels.join(' ').trim();
  }

  function trichMoTaFields(inputs) {
    const fields = [];
    for (const el of inputs) {
      if (el.closest && el.closest('#' + BANNER_ID)) continue;
      fields.push({
        type: el.getAttribute('type') || el.type || '',
        name: el.getAttribute('name') || '',
        id: el.getAttribute('id') || '',
        autocomplete: el.getAttribute('autocomplete') || '',
        placeholder: el.getAttribute('placeholder') || '',
        ariaLabel: el.getAttribute('aria-label') || '',
        labelText: layNhanField(el),
      });
    }
    return fields;
  }

  function trichMoTaForm(containerEl) {
    if (!containerEl || !containerEl.querySelectorAll) {
      return { fields: [], submitText: '', action: '', protocol: '', hostname: '' };
    }
    const inputs = containerEl.querySelectorAll('input, select, textarea');
    const fields = trichMoTaFields(inputs);
    const submitBtn = containerEl.querySelector('button[type="submit"], input[type="submit"], button:not([type])');
    const submitText = submitBtn ? (submitBtn.textContent || submitBtn.value || '').trim() : '';
    return {
      fields,
      submitText,
      action: containerEl.getAttribute ? (containerEl.getAttribute('action') || '') : '',
      protocol: (typeof location !== 'undefined' && location.protocol) || '',
      hostname: (typeof location !== 'undefined' && location.hostname) || '',
    };
  }

  function layTrangThaiForm(formEl, nhom, khoaOverride) {
    let st = trangThaiFormMap.get(formEl);
    if (!st) {
      demForm += 1;
      st = {
        khoa: khoaOverride || `form:${demForm}:${nhom.join('+')}`,
        tamHoanDen: 0,
        daBoQua: false,
        daHetTamHoan: false,
        henGio: null,
      };
      trangThaiFormMap.set(formEl, st);
    }
    return st;
  }

  function coNenTamHoan(st) {
    if (!st || st.daBoQua || st.daHetTamHoan || boQuaTheoKhoa.has(st.khoa)) return false;
    const now = Date.now();
    return !st.tamHoanDen || now < st.tamHoanDen;
  }

  function henKetThucTamHoan(st, taoNoiDungHetHan) {
    if (st.henGio) {
      clearTimeout(st.henGio);
      st.henGio = null;
    }
    st.tamHoanDen = Date.now() + TAM_HOAN_GUI_MS;
    st.henGio = setTimeout(() => {
      st.henGio = null;
      st.daHetTamHoan = true;
      if (!st.daBoQua && document.getElementById(BANNER_ID) && khoaHienTai === st.khoa) {
        taoNoiDungHetHan();
      }
    }, TAM_HOAN_GUI_MS);
    if (st.henGio && typeof st.henGio.unref === 'function') {
      st.henGio.unref();
    }
  }

  function quetFormNhayCam(chiStandalone = false) {
    if (typeof rules.kiemTraMoTaForm !== 'function') return null;
    if (!chiStandalone) {
      const forms = document.querySelectorAll('form');
      for (const formEl of forms) {
        if (formEl.closest && formEl.closest('#' + BANNER_ID)) continue;
        const meta = trichMoTaForm(formEl);
        const kq = rules.kiemTraMoTaForm(meta);
        if (!kq.nhayCam) continue;
        const st = layTrangThaiForm(formEl, kq.nhom);
        if (!st.daBoQua && !boQuaTheoKhoa.has(st.khoa)) {
          return { formEl, st, kq };
        }
      }
    }

    // Hỗ trợ khối nhập nhạy cảm không bọc trong thẻ <form> (SPA div).
    const orphanInputs = Array.from(document.querySelectorAll('input, select, textarea')).filter(
      (el) => !(el.closest && (el.closest('form') || el.closest('#' + BANNER_ID))),
    );
    if (orphanInputs.length > 0) {
      const kq = rules.kiemTraMoTaForm({
        fields: trichMoTaFields(orphanInputs),
        submitText: '',
        action: '',
        protocol: (typeof location !== 'undefined' && location.protocol) || '',
        hostname: (typeof location !== 'undefined' && location.hostname) || '',
      });
      if (kq.nhayCam) {
        const khoa = `form:standalone:${kq.nhom.join('+')}`;
        const st = layTrangThaiForm(document.body, kq.nhom, khoa);
        if (!st.daBoQua && !boQuaTheoKhoa.has(st.khoa)) {
          return { formEl: document.body, st, kq, khoaOverride: khoa };
        }
      }
    }
    return null;
  }

  function quetTriggerTaiTrenTrang() {
    if (typeof rules.kiemTraLienKetTai !== 'function') return null;
    const elems = document.querySelectorAll('a[href], button, [role="button"], [download]');
    for (const el of elems) {
      if (el.closest && el.closest('#' + BANNER_ID)) continue;
      const href = el.getAttribute('href') || el.getAttribute('data-download') || el.getAttribute('data-href') || '';
      const label = (el.textContent || el.getAttribute('aria-label') || '').trim();
      const hasDownload = el.hasAttribute('download') ? (el.getAttribute('download') || true) : false;
      const kq = rules.kiemTraLienKetTai(href, label, hasDownload);
      if (kq.nguyHiem) {
        const khoa = `download-notice:${kq.loai}:${kq.tenCongCu || 'file'}`;
        if (!boQuaTheoKhoa.has(khoa)) return { kq, khoa };
      }
    }
    return null;
  }

  function kichHoatTamHoanGuiForm(formEl, st, kqForm) {
    const tomTatLyDo = layLyDoArr(kqForm).join('; ');
    if (!st.tamHoanDen) {
      henKetThucTamHoan(st, () => {
        taoHoacCapNhatBanner(
          st.khoa,
          bi('Khoan Đã: Đã hết 5 giây tạm dừng — bác chỉ gửi nếu đã xác minh kỹ', 'Wait (Khoan Đã): 5-second pause finished — submit only after verifying'),
          bi(
            `${tomTatLyDo}. Nếu đây là trang lạ hoặc có người gọi điện thúc giục, đừng gửi thông tin.`,
            `${tomTatLyDo}. If unfamiliar or rushed by a caller, do not submit.`,
          ),
          { trangThai: st, holdMs: 0, epHien: true },
        );
      });
    }
    taoHoacCapNhatBanner(
      st.khoa,
      bi('Khoan Đã: Tạm giữ gửi biểu mẫu 5 giây để bác kiểm tra lại', 'Wait (Khoan Đã): Form submit paused for 5 seconds so you can verify'),
      bi(
        `${tomTatLyDo}. Trang này không thuộc danh sách chính thức — đừng vội nhập OTP, mật khẩu ngân hàng, CCCD hay số thẻ.`,
        `${tomTatLyDo}. This page is not on the official list — pause before sending OTP, banking PIN, ID, or card codes.`,
      ),
      { trangThai: st, holdMs: TAM_HOAN_GUI_MS, epHien: true },
    );
  }

  function kiemTrangHienTai() {
    if (document.visibilityState === 'hidden') return;
    if (kiemCuaSoGia() || cuaSoGia.size > 0) return;
    if (coHoldDangHoatDong()) return;

    const host = (typeof location !== 'undefined' && location.hostname) || '';
    if (rules.laAllowlist(host)) return;

    const kqHost = rules.kiemTraTenMien(host);
    if (kqHost.dangNgo) {
      const lyDoHost = layLyDoStr(kqHost);
      taoHoacCapNhatBanner(
        `host:${host}`,
        bi('Khoan Đã: Trang web này có dấu hiệu cần kiểm tra lại', 'Wait (Khoan Đã): This website shows warning signs'),
        bi(
          `${lyDoHost}. Bác đừng vội nhập mật khẩu, mã OTP hay chuyển tiền — hãy hỏi người nhà trước.`,
          `${lyDoHost}. Please pause before entering passwords, OTP codes, or transferring money — ask family first.`,
        ),
      );
      return;
    }

    const doanChu = layVanBanHienThi();
    if (doanChu && doanChu !== vanBanGanNhat) {
      vanBanGanNhat = doanChu;
      const kqChu = rules.kiemTraVanBan(doanChu);
      if (kqChu.coDauHieu) {
        const tomTat = layLyDoArr(kqChu).slice(0, 2).join('; ');
        taoHoacCapNhatBanner(
          `text:${tomTat}`,
          bi('Khoan Đã: Tin nhắn hoặc trang đang mở có dấu hiệu cần dừng lại kiểm tra', 'Wait (Khoan Đã): Pause and check this page or chat'),
          bi(
            `${tomTat}. Khoan làm theo ngay — hãy gọi hỏi người nhà trước. Chỉ bấm đóng nếu bác đã tự xác nhận xong.`,
            `${tomTat}. Pause before acting and verify with family first. Only dismiss once you have verified.`,
          ),
        );
        return;
      }
    }

    const formNguy = quetFormNhayCam(false);
    if (formNguy) {
      const tomTat = layLyDoArr(formNguy.kq).join('; ');
      taoHoacCapNhatBanner(
        formNguy.st.khoa,
        bi('Khoan Đã: Phát hiện biểu mẫu nhập thông tin nhạy cảm trên trang lạ', 'Wait (Khoan Đã): Sensitive form detected on a non-official page'),
        bi(
          `${tomTat}. Hãy kiểm tra kỹ địa chỉ trang web và hỏi người thân trước khi gửi.`,
          `${tomTat}. Check the website address and verify with family before submitting.`,
        ),
        { trangThai: formNguy.st },
      );
      return;
    }

    const dlNotice = quetTriggerTaiTrenTrang();
    if (dlNotice) {
      const lyDoDl = layLyDoStr(dlNotice.kq);
      taoHoacCapNhatBanner(
        dlNotice.khoa,
        bi('Khoan Đã: Trang này có nút hoặc đường dẫn tải tệp rủi ro', 'Wait (Khoan Đã): Download trigger for risky app/file detected'),
        bi(
          `${lyDoDl}. Tuyệt đối khoan cài theo lời người lạ gọi điện — hãy hỏi người nhà trước.`,
          `${lyDoDl}. Pause before installing anything from a call or unfamiliar page — check with family first.`,
        ),
      );
    }
  }

  function danhGiaLienKet(a) {
    try {
      const u = new URL(a.href, location.href);
      if (!/^https?:$/i.test(u.protocol)) return null;
      const label = (a.textContent || a.getAttribute('aria-label') || '').trim();
      const hasDownload = a.hasAttribute('download') ? (a.getAttribute('download') || true) : false;
      const dl = typeof rules.kiemTraLienKetTai === 'function'
        ? rules.kiemTraLienKetTai(u.href, label, hasDownload)
        : { nguyHiem: /\.apk(\?|#|$)/i.test(u.pathname + u.search) };
      const kq = rules.kiemTraTenMien(u.hostname);
      if (!kq.dangNgo && !dl.nguyHiem) return null;
      const dlText = layLyDoStr(dl);
      const domText = layLyDoStr(kq);
      return {
        khoa: `link:${u.hostname}${u.pathname}`,
        tieuDe: bi('Khoan Đã: Đường link bác sắp mở có dấu hiệu đáng chú ý', 'Wait (Khoan Đã): This link needs checking'),
        chiTiet: dl.nguyHiem
          ? bi(
              `${dlText || 'Liên kết tải tệp .apk ngoài kho ứng dụng chính thức'}. Bác hãy hỏi người nhà trước khi tải.`,
              `${dlText || 'This link points to an external .apk installer or remote-control app'}. Check with family before downloading.`,
            )
          : `${u.hostname}: ${domText}.`,
        holdMs: dl.nguyHiem ? TAM_HOAN_GUI_MS : 0,
      };
    } catch {
      return null;
    }
  }

  function danhGiaNutTai(btn) {
    if (!btn || typeof rules.kiemTraLienKetTai !== 'function') return null;
    const href = btn.getAttribute('data-download') || btn.getAttribute('data-href') || '';
    const label = (btn.textContent || btn.getAttribute('aria-label') || '').trim();
    const hasDownload = btn.hasAttribute('download') ? (btn.getAttribute('download') || true) : false;
    const dl = rules.kiemTraLienKetTai(href, label, hasDownload);
    if (!dl.nguyHiem) return null;
    const dlText = layLyDoStr(dl);
    return {
      khoa: `btn-download:${dl.loai}:${dl.tenCongCu || label.slice(0, 32)}`,
      tieuDe: bi('Khoan Đã: Nút tải phần mềm hoặc tệp cài đặt cần kiểm tra', 'Wait (Khoan Đã): App/file download trigger needs verification'),
      chiTiet: bi(
        `${dlText}. Hãy tạm dừng 5 giây và hỏi người nhà trước khi tải về máy.`,
        `${dlText}. Pause for 5 seconds and check with family before downloading.`,
      ),
      holdMs: TAM_HOAN_GUI_MS,
    };
  }

  function laNutGuiText(btn) {
    const nhanNut = ((btn.textContent || btn.value || btn.getAttribute('aria-label') || '') + '').trim();
    if (!nhanNut) return false;
    const kd = nhanNut.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
    if (/\b(huy|cancel|dong|close|thoat|quay lai|back|reset|xoa|clear|hien mat khau|an mat khau|show password|hide password|toggle password)\b/i.test(kd)) {
      return false;
    }
    if (/^(→|➜|➔|>>)$/.test(nhanNut)) return true;
    return /\b(gui|xac nhan|dang nhap|tiep tuc|tiep|xac thuc|thanh toan|hoan tat|submit|continue|verify|login|sign in|confirm|next|send|ok)\b/i.test(kd);
  }

  function chanSuKienTamHoan(e) {
    e.preventDefault();
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === 'function') {
      e.stopImmediatePropagation();
    }
  }

  function xuLyGuiFormNeuNhayCam(e, formEl) {
    if (!formEl || (formEl.closest && formEl.closest('#' + BANNER_ID))) return false;
    if (typeof rules.kiemTraMoTaForm !== 'function') return false;
    const kq = rules.kiemTraMoTaForm(trichMoTaForm(formEl));
    if (!kq.nhayCam) return false;
    const st = layTrangThaiForm(formEl, kq.nhom);
    if (coNenTamHoan(st)) {
      chanSuKienTamHoan(e);
      kichHoatTamHoanGuiForm(formEl, st, kq);
      return true;
    }
    return false;
  }

  let linkTimer = null;
  function henKiemTraLienKet(target) {
    const host = (typeof location !== 'undefined' && location.hostname) || '';
    if (rules.laAllowlist(host)) return;
    if (coHoldDangHoatDong()) return;
    const a = target && target.closest ? target.closest('a[href]') : null;
    if (!a) return;
    if (linkTimer) clearTimeout(linkTimer);
    linkTimer = setTimeout(() => {
      const canhBao = danhGiaLienKet(a);
      if (canhBao) taoHoacCapNhatBanner(canhBao.khoa, canhBao.tieuDe, canhBao.chiTiet, { holdMs: canhBao.holdMs });
    }, 150);
    if (linkTimer && typeof linkTimer.unref === 'function') linkTimer.unref();
  }

  document.addEventListener('mouseover', (e) => henKiemTraLienKet(e.target));
  document.addEventListener('focusin', (e) => henKiemTraLienKet(e.target));

  const captureRoot = (typeof window !== 'undefined' && typeof window.addEventListener === 'function') ? window : document;

  for (const loai of ['click', 'keydown', 'submit', 'paste']) captureRoot.addEventListener(loai, chanTrongCuaSoGia, true);

  captureRoot.addEventListener('submit', (e) => {
    const host = (typeof location !== 'undefined' && location.hostname) || '';
    if (rules.laAllowlist(host)) return;
    const target = e.target;
    const formEl = target && target.closest ? target.closest('form') : null;
    xuLyGuiFormNeuNhayCam(e, formEl);
  }, true);

  captureRoot.addEventListener('click', (e) => {
    const host = (typeof location !== 'undefined' && location.hostname) || '';
    if (rules.laAllowlist(host)) return;
    const target = e.target;
    if (target && target.closest && target.closest('#' + BANNER_ID)) return;

    const a = target && target.closest ? target.closest('a[href]') : null;
    if (a) {
      const canhBao = danhGiaLienKet(a);
      if (canhBao && !boQuaTheoKhoa.has(canhBao.khoa)) {
        chanSuKienTamHoan(e);
        taoHoacCapNhatBanner(canhBao.khoa, canhBao.tieuDe, canhBao.chiTiet, {
          holdMs: canhBao.holdMs,
          epHien: true,
        });
      }
      return;
    }

    const btn = target && target.closest
      ? target.closest('button, [role="button"], input[type="button"], input[type="submit"]')
      : null;
    if (!btn || (btn.closest && btn.closest('#' + BANNER_ID))) return;

    const cbNut = danhGiaNutTai(btn);
    if (cbNut && !boQuaTheoKhoa.has(cbNut.khoa)) {
      let st = trangThaiNutMap.get(btn);
      if (!st) {
        st = { khoa: cbNut.khoa, tamHoanDen: 0, daBoQua: false, daHetTamHoan: false, henGio: null };
        trangThaiNutMap.set(btn, st);
      }
      if (coNenTamHoan(st)) {
        if (!st.tamHoanDen) {
          henKetThucTamHoan(st, () => {
            taoHoacCapNhatBanner(cbNut.khoa, cbNut.tieuDe, cbNut.chiTiet, {
              trangThai: st,
              holdMs: 0,
              epHien: true,
            });
          });
        }
        chanSuKienTamHoan(e);
        taoHoacCapNhatBanner(cbNut.khoa, cbNut.tieuDe, cbNut.chiTiet, {
          trangThai: st,
          holdMs: TAM_HOAN_GUI_MS,
          epHien: true,
        });
      }
      return;
    }

    const formCha = btn.closest ? btn.closest('form') : null;
    if (formCha) {
      const btnType = (btn.getAttribute('type') || '').trim().toLowerCase();
      const laNutBoQua = btnType === 'reset' || (btnType === 'button' && !laNutGuiText(btn));
      const laSubmitBtn = !laNutBoQua && (
        btnType === 'submit'
        || (btn.tagName === 'BUTTON' && !btnType)
        || laNutGuiText(btn)
      );
      if (laSubmitBtn) {
        xuLyGuiFormNeuNhayCam(e, formCha);
      }
      return;
    }

    // Nút gửi giả nằm ngoài thẻ <form> gần các ô nhập nhạy cảm
    if (typeof rules.kiemTraMoTaForm === 'function' && laNutGuiText(btn)) {
      const formNguy = quetFormNhayCam(true);
      if (formNguy && formNguy.khoaOverride && coNenTamHoan(formNguy.st)) {
        chanSuKienTamHoan(e);
        kichHoatTamHoanGuiForm(formNguy.formEl, formNguy.st, formNguy.kq);
      }
    }
  }, true);

  captureRoot.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing) return;
    const host = (typeof location !== 'undefined' && location.hostname) || '';
    if (rules.laAllowlist(host)) return;
    const target = e.target;
    if (!target || (target.closest && target.closest('#' + BANNER_ID))) return;
    const inp = target.closest ? target.closest('input, select') : null;
    if (!inp) return;

    const formCha = inp.closest ? inp.closest('form') : null;
    if (formCha) {
      xuLyGuiFormNeuNhayCam(e, formCha);
      return;
    }

    const formNguy = quetFormNhayCam(true);
    if (formNguy && formNguy.khoaOverride && coNenTamHoan(formNguy.st)) {
      chanSuKienTamHoan(e);
      kichHoatTamHoanGuiForm(formNguy.formEl, formNguy.st, formNguy.kq);
    }
  }, true);

  let mutationTimer = null;
  let maxWaitTimer = null;
  function chayQuetSauBienDong() {
    if (mutationTimer) {
      clearTimeout(mutationTimer);
      mutationTimer = null;
    }
    if (maxWaitTimer) {
      clearTimeout(maxWaitTimer);
      maxWaitTimer = null;
    }
    if (document.visibilityState !== 'hidden') {
      kiemTrangHienTai();
    }
  }

  if (typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') kiemTrangHienTai();
    });
  }

  if (typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver((mutations) => {
      if (document.visibilityState === 'hidden') return;
      // Bỏ qua biến động bên trong banner của chính Khoan Đã.
      const tuBanner = mutations.every((m) => m.target && m.target.closest && m.target.closest('#' + BANNER_ID));
      if (tuBanner) return;
      if (mutationTimer) clearTimeout(mutationTimer);
      mutationTimer = setTimeout(chayQuetSauBienDong, MUTATION_DEBOUNCE_MS);
      if (mutationTimer && typeof mutationTimer.unref === 'function') mutationTimer.unref();
      if (!maxWaitTimer) {
        maxWaitTimer = setTimeout(chayQuetSauBienDong, MUTATION_MAX_WAIT_MS);
        if (maxWaitTimer && typeof maxWaitTimer.unref === 'function') maxWaitTimer.unref();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    // Cửa sổ giả thường có sẵn trong trang ở dạng ẩn, bấm nút mới hiện. Đổi kiểu dáng thì chỉ chạy phép soi nhẹ này.
    let henSoi = null;
    new MutationObserver(() => {
      if (henSoi || document.visibilityState === 'hidden') return;
      henSoi = setTimeout(() => { henSoi = null; kiemCuaSoGia(); }, MUTATION_DEBOUNCE_MS);
      if (henSoi && typeof henSoi.unref === 'function') henSoi.unref();
    }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['style', 'class', 'hidden', 'open'] });
  }

  kiemTrangHienTai();
})();
