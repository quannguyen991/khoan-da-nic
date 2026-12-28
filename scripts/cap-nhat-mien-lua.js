'use strict';
/**
 * DỰNG KHO TÊN MIỀN LỪA ĐẢO (.kdff) VÀ GÓI CẬP NHẬT CÓ CHỮ KÝ — chạy ở máy dựng bản (PHA 3 · 28/12/2026).
 *
 *   node scripts/cap-nhat-mien-lua.js [--nguon <thư mục>] [--sach <tệp>]          dựng lại bản gốc
 *   node scripts/cap-nhat-mien-lua.js [--nguon …] --delta --khoa-rieng <tệp.pem>  tạo delta-YYYY-MM-DD.json so với bản gốc
 *   node scripts/cap-nhat-mien-lua.js --tao-khoa <tệp.pem ngoài dự án>            tạo cặp khoá, in khoá công khai
 *
 * Script KHÔNG tự tải gì. `--nguon` cùng dạng với `scripts/dung-bloom-lon.js` (có `nguon.json` khai giấy phép).
 * OpenPhish và URLhaus bị từ chối: điều khoản miễn phí không cho phân phối lại.
 * `--sach`: danh sách trang phổ biến (mỗi dòng một tên miền, hoặc "hạng,tên miền"), lấy 10.000 dòng đầu làm danh sách loại trừ.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const B = require('../backend/src/detect/blocklist-bloom');
const F = require('../backend/src/detect/binary-fuse');
const { kyDelta } = require('../backend/src/detect/goi-delta');
const { kiemNguon, docNguon } = require('./dung-bloom-lon');
const { TEN_MIEN_CHINH_CHU, PAAS_SHARED_ROOTS } = require('../backend/src/analysis/url-analyzer');

const GOC = path.join(__dirname, '..');
const RA = path.join(GOC, 'backend', 'data', 'mien-lua');
const TEP_EXT = path.join(GOC, 'extension', 'kho-fuse.js');
const ASSET = path.join(GOC, 'android', 'app', 'src', 'main', 'assets');

function docSach(chu) {
  return new Set(chu.split(/\r?\n/).slice(0, 10_000).map((d) => B.chuanHoaTenMien(d.replace(/^\d+,/, ''))).filter(Boolean));
}

/** Bỏ trang chính thức, trang phổ biến và GỐC của nền dùng chung. Trang con trên nền dùng chung thì vẫn giữ. */
function locMien(tap, sach = new Set()) {
  const nen = new Set(PAAS_SHARED_ROOTS || []); const ra = new Set(); let bo = 0;
  for (const raw of tap) {
    const d = B.chuanHoaTenMien(raw);
    if (!d || F.laMienSachCung(d) || sach.has(d) || nen.has(d)) { bo += 1; continue; }
    ra.add(d);
  }
  return { mien: [...ra].sort(), bo };
}

function mienTrongDuAn() {
  const doc = (t) => JSON.parse(fs.readFileSync(path.join(GOC, 'backend', 'data', t), 'utf8'));
  const c = doc('phishing-domains-crawled.json'); const s = doc('phishing-domains-sms-that.json');
  return [...(c.domains || []), ...(c.subdomainsOnSharedHosts || []), ...(s.domains || [])];
}

/** Dựng tệp rồi tra lại: đủ mọi tên miền, và không trang chính thức nào trúng nhầm. Sai thì không ghi. */
function dungGoc(mien, khoaThem = []) {
  const khoa = [...new Set([...mien.map(F.khoaCua), ...khoaThem])].sort(); const tep = F.dongGoi(F.taoFuse(khoa)); const f = F.moGoi(tep);
  if (!khoa.every((k) => F.coKhoa(f, k))) throw new Error('bộ lọc sót tên miền');
  const nham = [...TEN_MIEN_CHINH_CHU, ...B.ALLOWLIST_MAC_DINH].filter((d) => F.coKhoa(f, F.khoaCua(d)));
  if (nham.length) throw new Error(`trang chính thức trúng nhầm: ${nham.join(', ')}`);
  return { tep, khoa };
}

async function chinh() {
  const co = (t) => { const i = process.argv.indexOf(t); return i > 0 ? process.argv[i + 1] : null; };
  if (co('--tao-khoa')) {
    const noi = path.resolve(co('--tao-khoa'));
    if (!path.relative(GOC, noi).startsWith('..') && !path.isAbsolute(path.relative(GOC, noi))) throw new Error('khoá riêng phải nằm NGOÀI thư mục dự án');
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
    fs.writeFileSync(noi, privateKey.export({ type: 'pkcs8', format: 'pem' }), { flag: 'wx', mode: 0o600 });
    console.log(`Khoá công khai (dán vào goi-delta.js và BoLocFuse.java):\n${publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('hex')}`);
    return;
  }
  const tap = new Set(mienTrongDuAn()); let nguon = [{ loai: 'noi-bo', tep: 'backend/data', them: tap.size }];
  if (co('--nguon')) {
    const ds = JSON.parse(fs.readFileSync(path.join(co('--nguon'), 'nguon.json'), 'utf8')); kiemNguon(ds);
    const r = await docNguon(co('--nguon'), ds); for (const d of r.tap) tap.add(d); nguon = nguon.concat(r.thongKe);
  }
  const { mien, bo } = locMien(tap, co('--sach') ? docSach(fs.readFileSync(co('--sach'), 'utf8')) : new Set());
  const tepGoc = path.join(RA, 'goc.kdff'); const tepKhoa = path.join(RA, 'goc.khoa'); const ngay = new Date().toISOString().slice(0, 10);
  fs.mkdirSync(RA, { recursive: true });
  if (process.argv.includes('--delta')) {
    const cu = new Set((fs.readFileSync(tepKhoa).toString('hex').match(/.{16}/g))); const moi = new Set([...mien.map(F.khoaCua), ...B.BO_LOC_HASH_MAC_DINH.prefixes]);
    const goi = kyDelta({ ngay, goc: F.moGoi(fs.readFileSync(tepGoc)).ma, them: [...moi].filter((k) => !cu.has(k)), bot: [...cu].filter((k) => !moi.has(k)) }, fs.readFileSync(co('--khoa-rieng'), 'utf8'));
    fs.writeFileSync(path.join(RA, `delta-${ngay}.json`), goi); console.log(`delta-${ngay}.json · ${goi.length} byte`);
    return;
  }
  // Hash cũ không còn tên miền rõ vẫn giữ lại, trừ hash của trang chính thức.
  const cam = new Set([...TEN_MIEN_CHINH_CHU, ...B.ALLOWLIST_MAC_DINH].map(F.khoaCua));
  const { tep, khoa } = dungGoc(mien, B.BO_LOC_HASH_MAC_DINH.prefixes.filter((k) => !cam.has(k)));
  fs.writeFileSync(tepGoc, tep); fs.writeFileSync(tepKhoa, Buffer.from(khoa.join(''), 'hex'));
  fs.writeFileSync(path.join(RA, 'goc.json'), `${JSON.stringify({ ma: tep.toString('hex', tep.length - 8), dungNgay: ngay, soTenMien: khoa.length, byte: tep.length, daLoaiTrangSach: bo, nguon }, null, 2)}\n`);
  fs.mkdirSync(ASSET, { recursive: true });
  fs.copyFileSync(tepGoc, path.join(ASSET, 'mien-lua-goc.kdff'));
  fs.writeFileSync(TEP_EXT, `/* TỆP SINH TỰ ĐỘNG bởi scripts/cap-nhat-mien-lua.js. Tra ở tang0-rules.js, không ra mạng. */\nglobalThis.KHOAN_DA_KHO_FUSE = '${tep.toString('base64')}';\n`);
  console.log(`${khoa.length} tên miền · ${(tep.length / 1024).toFixed(0)} KB · loại ${bo} trang sạch`);
}

if (require.main === module) chinh().catch((e) => { console.error(`✖ ${e.message}`); process.exit(1); });
module.exports = { docSach, locMien, dungGoc };
