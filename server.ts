import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import backendModule from "./backend/server.js";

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

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    // Báo động chưa ai phản ứng từ trước lần khởi động này: hẹn lại leo thang
    // (sự kiện nằm trong kho chung, hẹn giờ thì không sống qua khởi động lại).
    void backendModule.khoiPhucLeoThang?.();
    void backendModule.khoiDongTuVung?.();
  });
}

startServer();
