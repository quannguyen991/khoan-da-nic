'use strict';
/**
 * ĐƯỜNG TỚI TỆP DỮ LIỆU TRONG REPO, đúng cho cả hai cách chạy.
 *
 * Chạy từ nguồn thì `__dirname` là `backend/src`; bản thật (`npm start`) là `dist/server.cjs` do esbuild gộp nên `__dirname` là
 * `dist/`. Đếm "lùi hai cấp" chỉ đúng một trong hai. 28/12/2026 phát hiện ba kho dữ liệu không mở được ở bản thật mà mọi bài
 * kiểm vẫn xanh. Ở đây đi ngược lên tới thư mục chứa `backend/data`.
 */
const fs = require('node:fs');
const path = require('node:path');

let goc;
function gocDuAn() {
  if (goc) return goc;
  let d = __dirname;
  for (let i = 0; i < 6; i += 1) {
    if (fs.existsSync(path.join(d, 'backend', 'data'))) { goc = d; return d; }
    d = path.dirname(d);
  }
  goc = path.join(__dirname, '..');
  return goc;
}
const duongDuAn = (...phan) => path.join(gocDuAn(), ...phan);

module.exports = { duongDuAn };
