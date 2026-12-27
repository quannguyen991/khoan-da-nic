'use strict';
/**
 * SINH LUẬT declarativeNetRequest CHO TIỆN ÍCH TRÌNH DUYỆT.
 *
 *   node scripts/dung-dnr.js          # ghi extension/rules/tinh.json và extension/dnr-du-lieu.js
 *   node scripts/dung-dnr.js --kiem   # chỉ so với tệp đang có, lệch thì thoát mã 1
 *
 * ⚠️ TỆP NÀY PHÁT TÊN MIỀN DẠNG CHỮ RÕ, nên chỉ lấy từ nguồn cho phép chia lại:
 *   · phishing-domains-sms-that.json, mục tiếng Việt — trannguyenthaituan/vietnamese_sms_dataset, CC BY 4.0
 *   · recovery-scam-domains-2026.json — ocodata/crypto-recovery-scams-2026-11, CC BY 4.0
 * Các nguồn thu từ feed công khai (OpenPhish, PhishStats…) KHÔNG đưa vào đây vì chưa rõ quyền chia
 * lại; chúng vẫn được đối chiếu bằng mã băm trong `tang0-rules.js`.
 *
 * HAI TẦNG:
 *   · TĨNH — chặn khung nhúng và mã của các tên miền đó khi nằm TRONG trang khác. Không có gì để thoát ra.
 *   · ĐỘNG — khi chính bác mở trang đó thì chuyển sang `canh-bao.html`, nơi luôn có nút "Vẫn vào" (§4.6).
 *     Phải là luật động vì cần địa chỉ tiện ích (`runtime.getURL`) để mang theo trang gốc.
 */
const fs = require('node:fs');
const path = require('node:path');

const GOC = path.join(__dirname, '..');
const doc = (p) => JSON.parse(fs.readFileSync(path.join(GOC, 'backend', 'data', p), 'utf8'));
const { laAllowlist } = require('../extension/tang0-rules.js');

/** Tên cơ quan, ngân hàng hay bị nhái, ghép với đuôi miền rẻ. Không tên .vn thật nào khớp vì `.vn` không nằm trong DUOI. */
const TEN = ['dichvucong', 'vneid', 'etaxmobile', 'chinhphu', 'bocongan', 'baohiemxahoi', 'vietcombank', 'vietinbank', 'agribank', 'techcombank', 'bidv', 'sacombank', 'vpbank', 'tpbank', 'mbbank', 'evnhanoi', 'evnhcmc', 'csgt', 'phatnguoi'];
const DUOI = ['top', 'xyz', 'vip', 'icu', 'cyou', 'sbs', 'cfd', 'click', 'shop', 'online', 'site', 'club', 'life', 'cc', 'tk', 'ml', 'ga', 'cf', 'gq'];
/**
 * RE2 giới hạn 2 KB SAU KHI BIÊN DỊCH, đo trên Chromium thật 27/12/2026: bản đầu ghép cả 19 đuôi thì
 * cả 19 luật bị từ chối. Nên chia đuôi thành nhóm nhỏ. Trình duyệt luôn viết địa chỉ có "/" sau tên miền.
 */
const NHOM_DUOI = 5;
const nhomDuoi = Array.from({ length: Math.ceil(DUOI.length / NHOM_DUOI) }, (_, i) => DUOI.slice(i * NHOM_DUOI, (i + 1) * NHOM_DUOI));
const bieuThuc = TEN.flatMap((t) => nhomDuoi.map((d) => `^https?://[^/]*${t}[^/]*\\.(?:${d.join('|')})[/:].*`));

function mienSach(ds) {
  return [...new Set(ds.map((d) => String(d).toLowerCase().trim()))]
    .filter((d) => /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(d) && !laAllowlist(d))
    .sort();
}

function dung() {
  const mien = mienSach([
    ...doc('phishing-domains-sms-that.json').entries.filter((e) => e.ngonNgu?.includes('vi')).map((e) => e.mien),
    ...doc('recovery-scam-domains-2026.json').domains,
  ]);
  const tinh = [{
    id: 1, priority: 1, action: { type: 'block' },
    condition: { requestDomains: mien, resourceTypes: ['sub_frame', 'script', 'xmlhttprequest', 'image', 'websocket', 'other'] },
  }];
  const dong = `/* TỆP SINH TỰ ĐỘNG bởi scripts/dung-dnr.js — đừng sửa tay. Nguồn và giấy phép ghi ở đó. */\n`
    + `globalThis.KD_DNR = ${JSON.stringify({ mien, bieuThuc }, null, 1)};\n`;
  return { mien, bieuThuc, tinh: `${JSON.stringify(tinh, null, 1)}\n`, dong };
}

module.exports = { dung, TEN, DUOI };

if (require.main === module) {
  const g = dung();
  const dich = { 'extension/rules/tinh.json': g.tinh, 'extension/dnr-du-lieu.js': g.dong };
  let lech = 0;
  for (const [p, nd] of Object.entries(dich)) {
    const t = path.join(GOC, p);
    const cu = fs.existsSync(t) ? fs.readFileSync(t, 'utf8').replace(/\r\n/g, '\n') : null;
    if (process.argv.includes('--kiem')) { if (cu !== nd) { lech += 1; console.log('LỆCH', p); } }
    else { fs.mkdirSync(path.dirname(t), { recursive: true }); fs.writeFileSync(t, nd); }
  }
  console.log(`${g.mien.length} tên miền · ${g.bieuThuc.length} biểu thức`);
  process.exitCode = lech ? 1 : 0;
}
