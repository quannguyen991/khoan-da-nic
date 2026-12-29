#!/usr/bin/env node
'use strict';
/**
 * CHẠY TOÀN BỘ BÀI KIỂM, hai nhánh song song, rồi tới nhóm đo thời gian chạy riêng.
 *   npm run kiem              cả bộ
 *   npm run kiem -- luat link chỉ các tệp có chữ này trong tên
 *
 * Nhóm đo thời gian phải đứng một mình: chạy chung với bài khác thì máy bận làm nó đỏ oan.
 * Trả mã khác 0 khi có bài đỏ, VÀ khi có nhánh không chạy hết: thiếu kết quả không được đọc thành "đạt" (§4.3).
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const GOC = path.join(__dirname, '..');
const DO_GIO = /^(?:ai-tran-cho|ai-duong-nhanh|tai-khoan|detect-hieu-nang)\.test\.js$/;
/** Tệp lâu nhất đứng đầu nhánh, không thì cuối lượt phải ngồi chờ một mình nó. */
const NANG = ['nang-cap-kien-truc-he-thong', 'kich-ban-khong-ha-muc', 'bien-dich-khong-loi', 'so-bo-khong-cao-hon-ket-qua', 'luat-2-2-0-bao-oan'];
const TRONG_TOI_THIEU_MB = 700;

function timBaiKiem(d = path.join(GOC, 'test')) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? timBaiKiem(path.join(d, e.name))
    : /\.test\.(?:js|mjs)$/.test(e.name) ? [path.join(d, e.name)] : []));
}

function chiaNhanh(tep, soNhanh = 2) {
  const hang = (t) => { const i = NANG.findIndex((n) => path.basename(t).startsWith(`${n}.`)); return i < 0 ? NANG.length : i; };
  const xep = [...tep].sort((a, b) => hang(a) - hang(b) || a.localeCompare(b));
  const doGio = xep.filter((t) => DO_GIO.test(path.basename(t)));
  const thuong = xep.filter((t) => !doGio.includes(t));
  return { nhanh: Array.from({ length: soNhanh }, (_, k) => thuong.filter((_t, i) => i % soNhanh === k)), doGio };
}

/** Đọc bảng tổng cuối của `node --test`. Không có bảng tổng tức là nhánh đó chưa chạy hết. */
function docTong(chu) {
  const so = (ten) => { const m = [...chu.matchAll(new RegExp(`^(?:ℹ|#) ${ten} (\\d+)`, 'gm'))].pop(); return m ? Number(m[1]) : null; };
  const [tests, pass, fail, skipped] = ['tests', 'pass', 'fail', 'skipped'].map(so);
  return tests === null ? null : { tests, pass, fail, skipped };
}

function chay(tep, songSong) {
  return new Promise((xong) => {
    if (!tep.length) return xong({ ma: 0, chu: '', tong: { tests: 0, pass: 0, fail: 0, skipped: 0 } });
    let chu = '';
    const c = spawn(process.execPath, ['--test', '--test-reporter=spec', `--test-concurrency=${songSong}`, ...tep.map((t) => path.relative(GOC, t))], { cwd: GOC });
    c.stdout.on('data', (d) => { chu += d; }); c.stderr.on('data', (d) => { chu += d; });
    c.on('close', (ma) => xong({ ma, chu, tong: docTong(chu) }));
  });
}

async function chinh(loc) {
  const o = fs.statfsSync(os.tmpdir()); const trong = Math.round(o.bavail * o.bsize / 1048576);
  if (trong < TRONG_TOI_THIEU_MB) { console.error(`Ổ chứa thư mục tạm chỉ còn ${trong} MB, cần ít nhất ${TRONG_TOI_THIEU_MB} MB. Dọn ổ rồi chạy lại.`); return 2; }
  const tep = timBaiKiem().filter((t) => !loc.length || loc.some((l) => path.basename(t).includes(l)));
  if (!tep.length) { console.error('Không có bài kiểm nào khớp.'); return 2; }
  const { nhanh, doGio } = chiaNhanh(tep);
  const luong = Math.max(1, Math.min(7, Math.floor((os.cpus().length - 1) / 2)));
  const t0 = Date.now();
  const kq = await Promise.all(nhanh.map((n) => chay(n, luong)));
  kq.push(await chay(doGio, 1));
  const tong = { tests: 0, pass: 0, fail: 0, skipped: 0 }; let hong = false;
  for (const k of kq) {
    if (k.tong) for (const x of Object.keys(tong)) tong[x] += k.tong[x] || 0;
    if (k.ma !== 0 || !k.tong) { hong = true; const i = k.chu.indexOf('failing tests'); console.log(i >= 0 ? k.chu.slice(i, i + 12000) : `Một nhánh dừng giữa chừng (mã ${k.ma}):\n${k.chu.slice(-3000)}`); }
  }
  console.log(`${hong ? 'CÓ BÀI ĐỎ' : 'ĐẠT'}: ${tong.pass}/${tong.tests} bài đạt, ${tong.fail} đỏ, ${tong.skipped} bỏ qua, ${tep.length} tệp, ${Math.round((Date.now() - t0) / 1000)} giây.`);
  return hong ? 1 : 0;
}

if (require.main === module) chinh(process.argv.slice(2)).then((ma) => { process.exitCode = ma; });
module.exports = { timBaiKiem, chiaNhanh, docTong };
