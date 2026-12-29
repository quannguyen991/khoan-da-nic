'use strict';
/**
 * THƯ MỤC TẠM CHO BÀI KIỂM, TỰ DỌN (29/12/2026).
 *
 * Trước đó sáu bài kiểm tạo thư mục tạm mà không xoá: ổ đĩa máy dựng tích hơn 6.500 thư mục. Mọi bài dùng chung hàm này.
 * Xoá lúc tiến trình thoát. Tệp còn bị giữ (SQLite trên Windows) thì lượt sau xoá nốt, khi nó đã quá một ngày.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const CHA = path.join(os.tmpdir(), 'khoan-da-bai-kiem');
const MOT_NGAY = 24 * 3600 * 1000;
const xoa = (d) => { try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* còn bị giữ: lượt sau */ } };

const cuaToi = [];
let daGan = false;

function thuMucTam(ten = 'kd-') {
  if (!daGan) {
    daGan = true;
    fs.mkdirSync(CHA, { recursive: true });
    for (const e of fs.readdirSync(CHA)) {
      const d = path.join(CHA, e);
      try { if (Date.now() - fs.statSync(d).mtimeMs > MOT_NGAY) xoa(d); } catch { /* bài khác vừa xoá */ }
    }
    process.on('exit', () => cuaToi.forEach(xoa));
  }
  const d = fs.mkdtempSync(path.join(CHA, ten));
  cuaToi.push(d);
  return d;
}

module.exports = { thuMucTam, CHA };
