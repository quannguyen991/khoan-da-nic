'use strict';
/**
 * NẠP CSV — cho bộ SMS tiếng Việt `trannguyenthaituan251209/vietnamese_sms_dataset` (README ghi
 * CC BY 4.0, repo không có tệp LICENSE). KHÔNG tự tải: chỉ đọc khi người dùng đã đặt tệp vào eval/data/.
 *
 * ⚠️ Nhãn 1 của bộ này gộp QUẢNG CÁO RÁC với LỪA ĐẢO. Đọc 1 thành "CAO" là bịa nhãn, nên nó vào là
 * `NGHI_NGO` với trần `CAO`, và bộ này không bao giờ được cộng vào số của bộ chính.
 */
const fs = require('node:fs');
const path = require('node:path');

/** Bộ đọc RFC 4180: ô có ngoặc kép chứa được dấu phẩy, xuống dòng và "" là một dấu ngoặc. */
function docCsv(chu) {
  const s = String(chu).replace(/^\uFEFF/, '');
  const hang = []; let o = ''; let dong = []; let trongNgoac = false;
  const hetO = () => { dong.push(o); o = ''; };
  const hetDong = () => { hetO(); if (dong.length > 1 || dong[0] !== '') hang.push(dong); dong = []; };
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (trongNgoac) { if (c === '"') { if (s[i + 1] === '"') { o += '"'; i += 1; } else trongNgoac = false; } else o += c; }
    else if (c === '"' && o === '') trongNgoac = true;
    else if (c === ',') hetO();
    else if (c === '\n') hetDong();
    else if (c !== '\r' || s[i + 1] !== '\n') o += c;
  }
  if (trongNgoac) throw new Error('CSV hỏng: ngoặc kép không đóng');
  if (o !== '' || dong.length) hetDong();
  return hang;
}

/** `{ co: false }` khi chưa có tệp: "chưa có dữ liệu" khác "đã đo, không có gì" (§4.3). */
function napSmsCsv(tep = path.join(__dirname, '../data/full_dataset.csv')) {
  if (!fs.existsSync(tep)) return { co: false, mau: [], loi: [], boTrung: 0 };
  const [dau, ...hang] = docCsv(fs.readFileSync(tep, 'utf8'));
  const cot = (t) => dau.findIndex((x) => x.trim().toLowerCase() === t);
  const iTin = cot('message'); const iNhan = cot('label');
  if (iTin < 0 || iNhan < 0) throw new Error(`CSV thiếu cột message/label: ${dau.join(',')}`);
  const thay = new Set(); const mau = []; const loi = []; let boTrung = 0;
  hang.forEach((h, i) => {
    const nd = (h[iTin] || '').trim(); const nhan = (h[iNhan] || '').trim();
    if (!nd || !['0', '1'].includes(nhan)) { loi.push(`dòng ${i + 2}: nhãn hoặc nội dung lạ`); return; }
    if (thay.has(nd)) { boTrung += 1; return; }
    thay.add(nd);
    mau.push({ id: `sms-csv-${i + 1}`, ho: nhan === '1' ? 'rac_hoac_lua' : 'lanh', kenh: 'sms', ngon_ngu: 'vi', noi_dung: nd,
      muc_do: nhan === '1' ? 'NGHI_NGO' : 'CHUA_THAY', toi_da: nhan === '1' ? 'CAO' : 'NGHI_NGO', nguon: 'du_lieu_mo', _lo: path.basename(tep) });
  });
  return { co: true, mau, loi, boTrung };
}

module.exports = { docCsv, napSmsCsv };
