// Nối với Stringee (tổng đài đám mây). Hiện chỉ có phần LẬP TOKEN và KIỂM KẾT NỐI:
// chưa gọi, chưa nhắn, và chưa đường nào trong máy chủ dùng tới file này.
//
// Khoá đọc từ biến môi trường, không bao giờ ghi vào mã, log hay câu trả lời.
// Tài liệu: developer.stringee.com/docs/rest-api-reference/call-rest-api-authentication
const crypto = require('node:crypto');

const MAY_CHU = 'https://api.stringee.com';
const HAN_GIAY = 300;

function docCauHinh(env = process.env) {
  const sid = String(env.STRINGEE_API_KEY_SID || '').trim();
  const biMat = String(env.STRINGEE_API_KEY_SECRET || '').trim();
  return sid && biMat ? { sid, biMat } : null;
}

const ma = (vat) => Buffer.from(JSON.stringify(vat)).toString('base64url');

/**
 * Có `userId` thì ra token cho ứng dụng của một người dùng (không có quyền REST);
 * không có thì ra token cho máy chủ gọi REST API.
 */
function taoToken(cauHinh, { userId, bayGio = Date.now(), hanGiay = HAN_GIAY } = {}) {
  const giay = Math.floor(bayGio / 1000);
  const dau = ma({ typ: 'JWT', alg: 'HS256', cty: 'stringee-api;v=1' });
  const than = ma({
    jti: `${cauHinh.sid}_${giay}`,
    iss: cauHinh.sid,
    exp: giay + hanGiay,
    ...(userId ? { userId: String(userId) } : { rest_api: true }),
  });
  const ky = crypto.createHmac('sha256', cauHinh.biMat).update(`${dau}.${than}`).digest('base64url');
  return `${dau}.${than}.${ky}`;
}

/**
 * Đọc đúng một dòng nhật ký cuộc gọi để biết khoá có dùng được không.
 * Trả MÃ, không trả chuỗi hiển thị.
 * @returns {Promise<'ket_noi_duoc'|'chua_cai'|'bi_tu_choi'|'may_chu_loi'|'khong_toi_duoc'>}
 */
async function kiemKetNoi(cauHinh, { goi = fetch, bayGio = Date.now() } = {}) {
  if (!cauHinh) return 'chua_cai';
  let phanHoi;
  try {
    phanHoi = await goi(`${MAY_CHU}/v1/call/log?limit=1`, {
      method: 'GET',
      headers: { 'X-STRINGEE-AUTH': taoToken(cauHinh, { bayGio }) },
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return 'khong_toi_duoc';
  }
  if (phanHoi.status === 401 || phanHoi.status === 403) return 'bi_tu_choi';
  if (!phanHoi.ok) return 'may_chu_loi';
  try {
    const than = await phanHoi.json();
    return than && than.r === 0 ? 'ket_noi_duoc' : 'bi_tu_choi';
  } catch {
    return 'may_chu_loi';
  }
}

module.exports = { docCauHinh, taoToken, kiemKetNoi };
