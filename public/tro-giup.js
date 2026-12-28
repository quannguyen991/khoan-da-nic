/* Ô tìm của trang /tro-giup. Tệp riêng vì máy chủ thật chặn script viết thẳng trong trang. Không gửi gì đi đâu. */
(function () {
  var o = document.getElementById('tg-o'), ket = document.getElementById('tg-ket');
  if (!o || !ket) return;
  document.documentElement.classList.add('co-js');
  function gon(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0111/g, 'd').replace(/\u0110/g, 'D').toLowerCase(); }
  var muc = [].map.call(document.querySelectorAll('[data-muc]'), function (el) { return { el: el, chu: gon(el.textContent) }; });
  var nhom = document.querySelectorAll('[data-nhom]'), loiNhay = document.querySelector('.tg-nhom');
  o.addEventListener('input', function () {
    var tu = gon(o.value).split(/\s+/).filter(Boolean), n = 0;
    muc.forEach(function (m) { var co = tu.every(function (t) { return m.chu.indexOf(t) >= 0; }); m.el.hidden = !co; if (co) n += 1; });
    nhom.forEach(function (g) { g.hidden = !g.querySelector('[data-muc]:not([hidden])'); });
    if (loiNhay) loiNhay.hidden = tu.length > 0;
    ket.textContent = !tu.length ? '' : n ? ket.dataset.co.replace('{n}', n) : ket.dataset.khong;
  });
})();
