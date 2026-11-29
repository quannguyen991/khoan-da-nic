(function () {
  'use strict';
  const input = document.getElementById('o-nhap');
  const btn = document.getElementById('nut-kiem');
  const kq = document.getElementById('kq');
  const rules = globalThis.KhoanDaTang0;
  if (!input || !btn || !kq || !rules) return;

  btn.addEventListener('click', () => {
    const val = input.value.trim();
    if (!val) {
      kq.style.display = 'block';
      kq.className = 'binh-thuong';
      kq.textContent = 'Bạn hãy dán đường link hoặc nội dung cần kiểm tra vào ô trên.';
      return;
    }
    const r = rules.kiemTraVanBan(val);
    kq.style.display = 'block';
    if (r.coDauHieu) {
      kq.className = 'canh-bao';
      kq.innerHTML = '<strong>Thấy dấu hiệu đáng chú ý:</strong><ul style="margin:6px 0 0;padding-left:18px">'
        + r.lyDo.map((x) => `<li>${x.replace(/[<>&]/g, '')}</li>`).join('')
        + '</ul><p style="margin:6px 0 0">Chưa có dấu hiệu kết luận thay bạn — hãy dừng lại hỏi người thân trước khi làm theo.</p>';
    } else {
      kq.className = 'binh-thuong';
      kq.textContent = 'Chưa thấy từ khóa hoặc tên miền rủi ro trong danh sách Tầng 0. Hãy vẫn kiểm tra kỹ người gửi trước khi chuyển tiền hay nhập mật khẩu.';
    }
  });
})();
