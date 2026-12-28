'use strict';
/**
 * GÓI CẬP NHẬT `delta-YYYY-MM-DD.json`: phần thêm và bớt SO VỚI BẢN GỐC, kèm chữ ký Ed25519 (PHA 3 · 28/12/2026).
 *
 * `goc` là 8 byte cuối của tệp .kdff, nên máy khách tự biết gói có đúng bản mình đang giữ hay không.
 * Gói cộng dồn từ bản gốc chứ không nối tiếp nhau: máy tắt ba ngày thì vẫn chỉ cần gói mới nhất.
 * ⚠️ `bot` gỡ một tên miền khỏi kho, tức là BỚT cảnh giác. Vì vậy sai chữ ký, sai bản gốc, gói cũ hơn gói đang dùng, hay
 *    khác một byte so với lúc ký đều bị từ chối cả gói; máy giữ nguyên kho đang có.
 * ⚠️ KHOÁ RIÊNG KHÔNG BAO GIỜ NẰM TRONG KHO MÃ. Chủ dự án tạo bằng `node scripts/cap-nhat-mien-lua.js --tao-khoa <chỗ ngoài dự án>`
 *    rồi dán khoá công khai vào `KHOA_CONG_KHAI`. Để trống thì mọi gói đều bị từ chối.
 */
const crypto = require('node:crypto');

/** 32 byte khoá công khai Ed25519, hex. Bản Android đọc cùng giá trị ở `BoLocFuse.KHOA_CONG_KHAI`. */
const KHOA_CONG_KHAI = '';
const DAU_SPKI = Buffer.from('302a300506032b6570032100', 'hex');
const TOI_DA_MUC = 50_000;
const tuChoi = (ma) => Object.assign(new Error(ma), { ma });

/** Chuỗi được ký. Ghép thẳng, không qua JSON, để Java dựng lại được y hệt. */
const chuKy = (g) => Buffer.from(['KDDELTA1', g.ngay, g.goc, `+${g.them.join(',')}`, `-${g.bot.join(',')}`].join('\n'), 'utf8');
const dangChuan = (g) => `${JSON.stringify({ v: 1, ngay: g.ngay, goc: g.goc, them: g.them, bot: g.bot, chuKy: g.chuKy })}\n`;
function dungDang(g) {
  const ds = (x) => Array.isArray(x) && x.length <= TOI_DA_MUC && x.every((k, i) => /^[0-9a-f]{16}$/.test(k) && (!i || x[i - 1] < k));
  return Boolean(g) && g.v === 1 && /^\d{4}-\d{2}-\d{2}$/.test(g.ngay) && /^[0-9a-f]{16}$/.test(g.goc) && ds(g.them) && ds(g.bot);
}

function kyDelta({ ngay, goc, them, bot }, khoaRieng) {
  const g = { v: 1, ngay, goc, them: [...new Set(them)].sort(), bot: [...new Set(bot)].sort() };
  if (!dungDang(g)) throw tuChoi('GOI_SAI_DANG');
  g.chuKy = crypto.sign(null, chuKy(g), khoaRieng).toString('base64');
  return dangChuan(g);
}

/** @param {{goc: string, ngayDangDung?: string, khoa?: string}} o @returns {{ngay, goc, them, bot}} hoặc ném lỗi có `.ma` */
function moDelta(chu, { goc, ngayDangDung = '', khoa = KHOA_CONG_KHAI }) {
  if (!/^[0-9a-f]{64}$/i.test(khoa)) throw tuChoi('CHUA_CO_KHOA_CONG_KHAI');
  let g; try { g = JSON.parse(String(chu)); } catch { throw tuChoi('GOI_SAI_DANG'); }
  // Base64 còn 4 bit thừa ở chữ cuối: không chặn thì đổi một chữ mà chữ ký vẫn "đúng".
  const chuanB64 = typeof g?.chuKy === 'string' && Buffer.from(g.chuKy, 'base64').toString('base64') === g.chuKy;
  if (!chuanB64 || !dungDang(g) || dangChuan(g) !== String(chu)) throw tuChoi('GOI_SAI_DANG');
  const pub = crypto.createPublicKey({ key: Buffer.concat([DAU_SPKI, Buffer.from(khoa, 'hex')]), format: 'der', type: 'spki' });
  if (!crypto.verify(null, chuKy(g), pub, Buffer.from(String(g.chuKy), 'base64'))) throw tuChoi('CHU_KY_SAI');
  if (g.goc !== goc) throw tuChoi('KHAC_BAN_GOC');
  if (g.ngay < ngayDangDung) throw tuChoi('GOI_CU_HON');
  return { ngay: g.ngay, goc: g.goc, them: g.them, bot: g.bot };
}

module.exports = { KHOA_CONG_KHAI, kyDelta, moDelta, chuKy };
