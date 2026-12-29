import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {dungKhungDienThoai} from './khung-dien-thoai.ts';
import {ManTrinhDien, MayTrinhDien} from './components/TrinhDien.tsx';
import {GioiThieuTinhNang, laLanDauVao} from './components/GioiThieuTinhNang.tsx';
import {langNgheThongBaoApk} from './lib/nhan-canh-bao.ts';
import {ngheLoiMoiCai} from './lib/cai-vao-may.ts';
import './index.css';

/**
 * KHUNG ĐIỆN THOẠI PHẢI QUYẾT ĐỊNH TRƯỚC KHI GẮN REACT.
 *
 * Trên màn hình rộng, trang ngoài chỉ là cái vỏ máy chứa một <iframe>; app
 * thật chạy bên trong iframe đó với viewport 390px. Gắn React vào cả hai chỗ
 * nghĩa là chạy hai bản app cùng lúc: hai service worker, hai bộ localStorage
 * ghi đè nhau, hai lần gọi `/api/analyze` cho một tin nhắn.
 *
 * `dungKhungDienThoai()` trả `true` khi nó đã thay nội dung trang bằng cái vỏ —
 * lúc đó `#root` không còn tồn tại nữa, nên đây không phải "tối ưu", mà là
 * điều kiện để dòng dưới không ném lỗi.
 */
/*
 * MÀN TRÌNH DIỄN (`?trinhDien=1`, 23/9/2026) — quyết TRƯỚC khung điện thoại.
 * Trang ngoài là bảng điều khiển rộng cả màn hình máy tính, KHÔNG bọc khung; nó tự
 * chứa hai <iframe> `?trinhDien=bac` / `?trinhDien=con`, mỗi cái dựng đúng một "máy".
 * Không có tham số này thì app chạy y như cũ.
 */
const vaiTrinhDien = new URLSearchParams(window.location.search).get('trinhDien');
/*
 * TRANG GIỚI THIỆU LẦN ĐẦU (29/11/2026) — cũng quyết TRƯỚC khung điện thoại, để
 * trên máy tính nó là trang rộng thật. Chọn vai xong trang tự nạp lại "/".
 */
if (!vaiTrinhDien && laLanDauVao()) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <GioiThieuTinhNang />
    </StrictMode>,
  );
} else if (vaiTrinhDien === '1') {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ManTrinhDien />
    </StrictMode>,
  );
} else if (vaiTrinhDien === 'bac' || vaiTrinhDien === 'con') {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <MayTrinhDien vai={vaiTrinhDien} />
    </StrictMode>,
  );
} else if (!dungKhungDienThoai()) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  // Trình duyệt mời cài rất sớm, nên nghe ngay từ lúc khởi động (lib/cai-vao-may.ts).
  ngheLoiMoiCai(window);
  /*
   * APK (24/9/2026): bấm thông báo báo động của bố mẹ ⇒ mở thẳng thẻ báo động.
   * Đăng ký ngay lúc khởi động — app đang tắt mà được mở TỪ thông báo thì sự kiện
   * bấm tới rất sớm. Trên web hàm này không làm gì (service worker lo phần đó).
   */
  langNgheThongBaoApk();
}

/**
 * SERVICE WORKER — vỏ ứng dụng để app còn mở được khi mất mạng.
 *
 * ⚠️ §4.4 — `vung-cham-san.css` nằm trong `APP_SHELL` của `public/sw.js`:
 * "sàn tiếp cận không được phụ thuộc vào việc có mạng". Mất mạng mà vùng chạm
 * tụt dưới 52px là bác bấm trượt đúng lúc cần bấm nhất.
 *
 * ⚠️ §4.3 — service worker KHÔNG đệm `/api/*`. Một kết quả cũ hiện lại cho một
 * tin nhắn mới là lời trấn an bịa.
 *
 * ⚠️ ĐĂNG KÝ HỎNG THÌ GHI LOG, ĐỪNG NUỐT IM LẶNG. Đo 16/8/2026 ở dự án gốc:
 * `An unknown error occurred when fetching the script` xuất hiện trong khi
 * `fetch('/sw.js')` vẫn trả 200 — nguyên nhân là môi trường trình duyệt chặn
 * đăng ký (trình duyệt trong ứng dụng, ẩn danh, hoặc cờ tắt SW), KHÔNG phải CSP.
 * Cách tách bạch nhanh: nạp một service worker rỗng — rỗng mà cũng hỏng thì lỗi
 * không nằm ở mã của bạn.
 */
/*
 * ⚠️⚠️ KHÔNG ĐĂNG KÝ Ở BẢN DEV — SỬA 20/9/2026, SAU MỘT LẦN MẤT CÔNG THẬT.
 *
 * `public/sw.js` đệm tài nguyên tĩnh theo lối "đệm trước, nền tự làm mới". Trên
 * bản dựng thật điều đó đúng. Trên máy chủ dev thì MÃ NGUỒN cũng là tài nguyên
 * tĩnh cùng gốc: `/src/App.tsx`, `/src/i18n.ts`, từng mô-đun một. Chúng bị đệm
 * y như ảnh và CSS.
 *
 * Hậu quả đo được hôm nay: máy chủ dev trả về đúng mã mới — kiểm bằng
 * `fetch('/src/App.tsx')` thấy chuỗi mới — mà trình duyệt vẫn hiện giao diện
 * của hôm trước. Người dùng nhìn màn hình cũ và kết luận "đã sửa gì đâu", còn
 * người sửa thì nhìn máy mình thấy bản mới. Cả hai đều đúng, và không ai gỡ ra
 * được cho tới khi nhìn vào tầng đệm.
 *
 * Cùng họ lỗi §4.3: thứ hỏng trông y hệt thứ đang chạy.
 *
 * Bản dev KHÔNG cần chạy ngoại tuyến. Nên ở dev, không những không đăng ký mà
 * còn GỠ BỎ bản đã cài và xoá kho đệm — máy nào từng mở bản dev trước hôm nay
 * sẽ tự sạch ngay lần nạp đầu tiên sau khi có đoạn này.
 */
if ((import.meta as any).env?.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations()
    .then((ds) => Promise.all(ds.filter((d) => {
      const sw = d.active || d.waiting || d.installing;
      return sw?.scriptURL === new URL('/sw.js', location.origin).href;
    }).map((d) => d.unregister())))
    .then(() => (typeof caches !== 'undefined' ? caches.keys() : []))
    .then((ten) => Promise.all([...ten].filter((k) => k.startsWith('vo-khoan-da-')).map((k) => caches.delete(k))))
    .catch(() => { /* trình duyệt chặn — ở dev thì kệ */ });
}

if ((import.meta as any).env?.PROD && 'serviceWorker' in navigator && document.getElementById('root')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((e) => {
      console.warn('[sw] không đăng ký được:', e?.message);
    });
  });
}
