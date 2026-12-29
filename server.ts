import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import backendModule from "./backend/server.js";
import khoiDong from "./backend/src/khoi-dong.js";

async function startServer() {
  const app = express();
  /**
   * ⚠️ TẮT Ở CẢ HAI TẦNG. `backend/server.js` đã `app.disable('x-powered-by')` (§6.8) nhưng
   * nó chạy như ứng dụng CON được gắn vào đây — header do ứng dụng NGOÀI này đặt nên vẫn
   * lộ "X-Powered-By: Express" ở bản chạy thật (đo 29/9/2026 trên dist/server.cjs).
   */
  app.disable('x-powered-by');
  /**
   * ⚠️ ĐỌC `PORT` TỪ MÔI TRƯỜNG, ĐỪNG GHIM 3000.
   * Ghim một số cố định thì máy nào đang chạy thứ khác ở cổng đó là bản dựng
   * chết ngay lúc khởi động, kèm một dòng `EADDRINUSE` mà người không quen đọc
   * sẽ tưởng app hỏng.
   */
  const PORT = Number(process.env.PORT) || 3000;

  // Mount backend routes
  app.use(backendModule.app);

  /**
   * ⚠️ ĐƯỜNG /api/ KHÔNG CÓ THÌ TRẢ 404 JSON, ĐỪNG RƠI VÀO TRANG WEB — 29/11/2026.
   * Quét khoanda.com: `GET /api/khong-ton-tai` trả 200 + index.html (bắt-tất của SPA
   * bên dưới), còn POST thì trả trang lỗi HTML của Express. Client gọi nhầm đường
   * sẽ nhận HTML rồi vỡ ở `res.json()` với một lỗi chẳng nói gì về nguyên nhân.
   */
  app.use('/api', (req, res) => {
    res.status(404).json({ maLoi: 'KHONG_CO_DUONG' });
  });

  /**
   * Cho Android biết ứng dụng này được mở các đường /nhanh/* của trang (thẻ NFC, mã QR). Dấu vân tay là của khoá phát hành,
   * đọc từ khoan-da.apk bằng apksigner; nó công khai trong mọi APK, không phải bí mật.
   */
  app.get('/.well-known/assetlinks.json', (_req, res) => {
    res.json([{
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: 'vn.khoanda.app',
        sha256_cert_fingerprints: ['5B:02:DF:B5:2D:40:AD:12:3F:46:93:23:85:0D:F4:65:96:1F:DF:92:12:7E:D5:14:9F:BA:6D:5B:A7:20:6C:45'],
      },
    }]);
  });

  /**
   * ⚠️ ĐỊA CHỈ KHÔNG CÓ THÌ TRẢ 404 THẬT — 28/12/2026. Trước đó khoanda.com/bat-ky-gi cũng trả 200 kèm app, nên máy
   * tìm kiếm thấy vô số trang trùng nhau, còn người gõ sai địa chỉ thì không biết mình gõ sai.
   * Đường của app: `/` và `/nhanh/*` (NFC, QR, chia sẻ). Thêm đường mới cho app thì thêm vào `laDuongCuaApp`.
   */
  const { traLoi404, laDuongCuaApp } = backendModule;

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    // Vite tự phục vụ mã nguồn (có đuôi tệp hoặc bắt đầu bằng /@); chỉ chặn địa chỉ trông như một trang.
    app.use((req, res, next) => (
      req.method !== 'GET' || laDuongCuaApp(req.path) || /\.[a-z0-9]+$|^\/(?:@|src\/|node_modules\/)/i.test(req.path)
        ? next() : traLoi404(req, res)));
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (!laDuongCuaApp(req.path)) return traLoi404(req, res);
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  khoiDong.batDauNghe(app, { cong: PORT, host: "0.0.0.0" }, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    // Báo động chưa ai phản ứng từ trước lần khởi động này: hẹn lại leo thang
    // (sự kiện nằm trong kho chung, hẹn giờ thì không sống qua khởi động lại).
    void backendModule.khoiPhucLeoThang?.();
    void backendModule.khoiDongTuVung?.();
  });
}

startServer();
