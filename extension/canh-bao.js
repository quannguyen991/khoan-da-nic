/** Trang dừng lại trước một địa chỉ có trong danh sách. Không nói "trang này lừa đảo", không khoá đường đi (§4.6, §11). */
(function () {
  'use strict';
  const en = /^en/i.test(navigator.language || '');
  const bi = (vi, e) => (en ? e : vi);
  const dat = (id, chu) => { const n = document.getElementById(id); if (n) n.textContent = chu; return n; };
  document.documentElement.lang = en ? 'en' : 'vi';

  let goc = null;
  try { const u = new URL(location.hash.slice(1)); if (/^https?:$/.test(u.protocol)) goc = u; } catch { /* mở thẳng, không có địa chỉ */ }

  dat('tieu-de', bi('Khoan đã, bác dừng lại một chút', 'Hold on a moment'));
  dat('ly-do', bi(
    'Địa chỉ này có trong danh sách trang từng xuất hiện trong tin nhắn lừa đảo, hoặc có tên nhái cơ quan, ngân hàng.',
    'This address appears in scam messages we know of, or its name imitates an office or a bank.',
  ));
  dat('dia-chi', goc ? goc.href.slice(0, 300) : bi('Không có địa chỉ nào.', 'No address given.'));
  dat('chua-kiem', bi(
    'Khoan Đã chưa mở trang này nên chưa biết bên trong có gì. Danh sách cũng có thể nhầm.',
    'Khoan Đã has not opened the page, so we do not know what is in it. The list can also be wrong.',
  ));

  const lui = dat('quay-lai', bi('Quay lại', 'Go back'));
  lui.addEventListener('click', () => { if (history.length > 1) history.back(); else window.close(); });

  const vao = dat('van-vao', bi('Bác biết trang này, vẫn vào', 'I know this page, continue'));
  // Trang khác nhúng trang này vào khung để lừa bấm thì nút không làm gì.
  if (!goc || window.top !== window) { vao.hidden = true; vao.style.display = 'none'; return; }
  vao.addEventListener('click', () => {
    chrome.runtime.sendMessage({ loai: 'van_vao', url: goc.href }, (ok) => { if (ok) location.replace(goc.href); });
  });
  lui.focus();
})();
