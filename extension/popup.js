(function () {
  'use strict';
  const input = document.getElementById('o-nhap');
  const btn = document.getElementById('nut-kiem');
  const kq = document.getElementById('kq');
  const rules = globalThis.KhoanDaTang0;
  if (!input || !btn || !kq || !rules) return;

  const isEn = typeof navigator !== 'undefined' && /^en/i.test(navigator.language || '');
  const bi = (vi, en) => (isEn ? en : vi);
  const layLyDo = (res) => (isEn && res && res.lyDoEn ? res.lyDoEn : res && res.lyDo);

  if (document && document.documentElement) {
    document.documentElement.lang = isEn ? 'en' : 'vi';
  }
  const tieuDeEl = document.getElementById('tieu-de');
  const moTaEl = document.getElementById('mo-ta');
  if (tieuDeEl) tieuDeEl.textContent = bi('Khoan Đã — Tầng 0 trên trình duyệt', 'Khoan Đã — Browser Tier-0 Check');
  if (moTaEl) {
    moTaEl.textContent = bi(
      'Dán đường link hoặc đoạn tin nhắn vừa nhận. Toàn bộ kiểm tra chạy 100% cục bộ trên máy, không gửi đi đâu.',
      'Paste a link or message you received. All checks run 100% locally on your device and never leave your browser.',
    );
  }
  input.setAttribute(
    'placeholder',
    bi('Ví dụ: govdichvucongvn.com hoặc tin nhắn đòi mã OTP...', 'Example: govdichvucongvn.com or a message asking for OTP...'),
  );
  btn.textContent = bi('Kiểm tra ngay', 'Check now');

  function renderCanhBao(reasons) {
    kq.style.display = 'block';
    kq.className = 'canh-bao';
    kq.textContent = '';

    const title = document.createElement('strong');
    title.textContent = bi('Thấy dấu hiệu đáng chú ý:', 'Warning signs detected:');
    kq.appendChild(title);

    const ul = document.createElement('ul');
    ul.style.cssText = 'margin:6px 0 0;padding-left:18px;';
    for (const r of reasons) {
      const li = document.createElement('li');
      li.textContent = r;
      ul.appendChild(li);
    }
    kq.appendChild(ul);

    const note = document.createElement('p');
    note.style.cssText = 'margin:6px 0 0;';
    note.textContent = bi(
      'Khoan Đã chưa tự kết luận thay bác — hãy dừng lại hỏi người thân trước khi làm theo.',
      'Khoan Đã does not decide on your behalf — please pause and check with family before acting.',
    );
    kq.appendChild(note);

    const dismissBtn = document.createElement('button');
    dismissBtn.type = 'button';
    dismissBtn.id = 'nut-toi-on';
    dismissBtn.textContent = bi('Tôi ổn · Đóng', "I'm OK · Dismiss");
    dismissBtn.style.cssText = 'margin-top:8px;min-height:52px;width:100%;background:#ffffff;color:#111827;border:2px solid #991b1b;border-radius:12px;font-size:15px;font-weight:700;cursor:pointer;white-space:normal;';
    dismissBtn.addEventListener('click', () => {
      kq.style.display = 'none';
      kq.textContent = '';
    });
    kq.appendChild(dismissBtn);
  }

  function renderChuaThay(message) {
    kq.style.display = 'block';
    kq.className = 'binh-thuong';
    kq.textContent = message;
  }

  function kiemTraChuoi(val) {
    const reasons = [];
    const r = rules.kiemTraVanBan(val);
    if (r && r.coDauHieu) {
      const ds = (isEn && Array.isArray(r.lyDoEn) && r.lyDoEn.length > 0) ? r.lyDoEn : r.lyDo;
      if (Array.isArray(ds)) {
        for (const item of ds) reasons.push(item);
      }
    }

    const host = typeof rules.chuanHoaTenMien === 'function' ? rules.chuanHoaTenMien(val) : '';
    if (host) {
      const domRes = rules.kiemTraTenMien(host);
      const domText = layLyDo(domRes);
      if (domRes && domRes.dangNgo && domText) {
        const msg = `${host}: ${domText}`;
        if (!reasons.includes(msg)) reasons.push(msg);
      }
    }

    if (typeof rules.kiemTraLienKetTai === 'function') {
      const dl = rules.kiemTraLienKetTai(val, val, false);
      const dlText = layLyDo(dl);
      if (dl && dl.nguyHiem && dlText && !reasons.includes(dlText)) {
        reasons.push(dlText);
      }
    }

    return Array.from(new Set(reasons));
  }

  btn.addEventListener('click', () => {
    const val = input.value.trim();
    if (!val) {
      renderChuaThay(bi(
        'Bác hãy dán đường link hoặc nội dung cần kiểm tra vào ô trên.',
        'Please paste the link or text you want to check above.',
      ));
      return;
    }
    const reasons = kiemTraChuoi(val);
    if (reasons.length > 0) {
      renderCanhBao(reasons);
    } else {
      renderChuaThay(bi(
        'Chưa thấy dấu hiệu rủi ro trong danh sách Tầng 0 cục bộ. Bác vẫn hãy kiểm tra kỹ người gửi trước khi chuyển tiền hay nhập mã.',
        'No risk signals matched the local Tier-0 list. Please still double-check the sender before sending money or codes.',
      ));
    }
  });

  // Kiểm tra tên miền tab đang mở hoàn toàn cục bộ qua activeTab (không gửi URL ra ngoài).
  if (typeof chrome !== 'undefined' && chrome.tabs && typeof chrome.tabs.query === 'function') {
    try {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tab = Array.isArray(tabs) ? tabs[0] : null;
        if (!tab || !tab.url || !/^https?:/i.test(tab.url)) return;
        try {
          const host = new URL(tab.url).hostname;
          if (!host || rules.laAllowlist(host)) return;
          const domRes = rules.kiemTraTenMien(host);
          const domText = layLyDo(domRes);
          if (domRes && domRes.dangNgo && domText && !input.value.trim()) {
            renderCanhBao([`${host}: ${domText}`]);
          }
        } catch {
          // Bỏ qua URL không hợp lệ.
        }
      });
    } catch {
      // Môi trường ngoài extension context (ví dụ JSDOM test).
    }
  }
})();
