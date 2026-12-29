'use strict';
/**
 * ĐO BỘ LUẬT TRÊN MỌI BỘ MẪU TIẾNG VIỆT, CHỈ LUẬT, KHÔNG GỌI AI.
 *
 *   node eval/do-bo-mau.js                          bản đang có trong cây này
 *   node eval/do-bo-mau.js --so D:/noi/khac         so với bộ luật ở cây khác (một worktree của bản cũ)
 *   node eval/do-bo-mau.js --tep a.jsonl,b.jsonl    chỉ đo các tệp này
 *   node eval/do-bo-mau.js --khong-dau              đo thêm bản đã bỏ dấu
 *   node eval/do-bo-mau.js --xem im|oan|tut         liệt kê tin sai, CHỈ ở bộ đã mở
 *
 * ⚠️ BỘ KÍN (`laBoKin`) chỉ ra CON SỐ. Không in nội dung, không in mã tin, không ghi tệp chi tiết: người sửa luật mà đọc
 * được tin nào sai thì bộ đó hết dùng làm thước. Vì vậy chốt nằm trong công cụ, không nằm ở lời dặn.
 *
 * Số ở đây không đưa vào `latest.json`: các bộ này do người và tác tử soạn, phần lớn đã được đọc khi sửa luật.
 */
const fs = require('node:fs');
const os = require('node:os');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');

const GOC = path.join(__dirname, '..');
const BAC = { CHUA_THAY: 0, NGHI_NGO: 1, CAO: 2 };
const laBoKin = (tep) => /-cham\.jsonl$|[\\/](?:g8-12-2026|g9-12-2026|g5-12-2026|kiem-mu)[\\/]/.test(String(tep));

const boDau = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').normalize('NFC');
const vanBanCua = (r) => [r.noi_dung, r.vanBan, r.text, r.van_ban, r.tin, r.input].find((x) => typeof x === 'string' && x.trim());
const nhanCua = (r) => [r.muc_do, r.nhan, r.gold, r.mucDung, r.vang, r.nhanVang, r.ky_vong, r.label, r.loai].find((x) => x != null);

/** Lành hay lừa. Không có nhãn thì bỏ, KHÔNG đoán: thiếu nhãn mà tính là lừa thì con số nói dối. */
function phe(r) {
  const v = nhanCua(r);
  if (v == null) return null;
  return /CHUA_THAY|lanh|safe|ham|NO_SIGNS/i.test(String(v)) ? 'lanh' : 'lua';
}

function docTep(tep) {
  const ra = [];
  for (const dong of fs.readFileSync(tep, 'utf8').split('\n')) {
    if (!dong.trim()) continue;
    let r; try { r = JSON.parse(dong); } catch { continue; }
    const t = vanBanCua(r); const p = phe(r);
    if (t && p) ra.push({ ma: r.id ?? r.ma ?? '', t, p });
  }
  return ra;
}

/** Tiếng Anh có thước riêng (`khoanbench.js`), trộn vào đây thì con số tiếng Việt lệch. */
const laTiengAnh = (t) => !/[ạảãàáăâđêôơưẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹ]/i.test(t) && /\b(the|you|your)\b/i.test(t);

function timTep(d = path.join(GOC, 'eval')) {
  const ra = [];
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!/^(cache|results|audio|lib|du-lieu-mo|bao-chi)$/.test(e.name)) ra.push(...timTep(p)); }
    else if (/\.jsonl$/.test(e.name) && !/nuoc-ngoai/.test(e.name)) ra.push(p);
  }
  return d === path.join(GOC, 'eval') ? [...ra, path.join(d, 'du-lieu-mo', 'sms-vn-thuc-te-2026.jsonl')] : ra;
}

/** Khoảng tin cậy Wilson 95% cho k/n, tính theo phần trăm. */
function wilson(k, n) {
  if (!n) return [0, 100];
  const z = 1.96; const p = k / n; const m = 1 + z * z / n;
  const g = (p + z * z / (2 * n)) / m; const r = (z / m) * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return [Math.max(0, g - r) * 100, Math.min(1, g + r) * 100];
}

/** Dấu kiểm định (McNemar chính xác, hai phía) cho hai bản luật chấm cùng một bộ tin. */
function mcnemar(b, c) {
  const n = b + c; if (!n) return 1;
  let p = 0; let hs = 0.5 ** n;
  for (let i = 0; i <= Math.min(b, c); i += 1) { p += hs; hs = hs * (n - i) / (i + 1); }
  return Math.min(1, 2 * p);
}

async function cham(tin, cay, soLuong = Math.max(1, Math.min(6, os.cpus().length - 2))) {
  const ra = new Array(tin.length);
  await Promise.all(Array.from({ length: soLuong }, (_, k) => new Promise((xong, hong) => {
    const w = new Worker(__filename, { workerData: { cay, k, soLuong, tin: tin.filter((_x, i) => i % soLuong === k) } });
    w.on('message', (m) => m.forEach((x, i) => { ra[i * soLuong + k] = x; }));
    w.on('error', hong); w.on('exit', (ma) => (ma ? hong(new Error(`luồng ${k} dừng mã ${ma}`)) : xong()));
  })));
  if (ra.some((x) => x === undefined)) throw new Error('có tin không được chấm');   // §4.3: thiếu thì dừng, không coi là im
  return ra;
}

/** Bản cũ đứng yên thì chấm một lần là đủ: nhớ theo mã commit và theo đúng danh sách tin. Cây còn sửa dở thì không nhớ. */
async function chamCu(tin, cay) {
  let khoa = null;
  try {
    const g = (...a) => execFileSync('git', ['-C', cay, ...a], { encoding: 'utf8' }).trim();
    if (!g('status', '--porcelain', '--untracked-files=all', '--', 'backend')) khoa = createHash('sha256').update(g('rev-parse', 'HEAD') + JSON.stringify(tin)).digest('hex').slice(0, 24);
  } catch { /* không phải cây git thì chấm lại */ }
  const tep = khoa && path.join(os.tmpdir(), `kd-do-${khoa}.json`);
  if (tep && fs.existsSync(tep)) return JSON.parse(fs.readFileSync(tep, 'utf8'));
  const ra = await cham(tin, cay);
  if (tep) fs.writeFileSync(tep, JSON.stringify(ra));
  return ra;
}

async function chinh(doi) {
  const lay = (ten) => { const i = doi.indexOf(ten); return i >= 0 ? doi[i + 1] : null; };
  const so = lay('--so'); const xem = lay('--xem'); const tepRieng = lay('--tep');
  const tep = tepRieng ? tepRieng.split(',').map((t) => path.resolve(t)) : timTep();
  const tin = []; const thay = new Set();
  // Bộ kín đọc trước: tin trùng thì tính cho bộ kín, không lẫn vào bộ đã mở.
  for (const t of [...tep].sort((a, b) => laBoKin(b) - laBoKin(a))) {
    for (const x of docTep(t)) {
      if (laTiengAnh(x.t) || thay.has(x.t)) continue;
      thay.add(x.t);
      tin.push({ ...x, bo: path.basename(path.dirname(t)) + '/' + path.basename(t), kin: laBoKin(t) });
    }
  }
  const kieu = doi.includes('--khong-dau') ? [['', (t) => t], [' (bỏ dấu)', boDau]] : [['', (t) => t]];
  const gop = {};
  for (const [duoi, f] of kieu) {
    const vb = tin.map((x) => f(x.t));
    const moi = await cham(vb, GOC); const cu = so ? await chamCu(vb, path.resolve(so)) : null;
    tin.forEach((x, i) => {
      for (const ten of [x.bo, x.kin ? 'TỔNG bộ kín' : /sms-vn-thuc-te/.test(x.bo) ? 'TỔNG tin nhắn thật' : 'TỔNG bộ đã mở']) {
        const o = gop[`${x.p === 'lua' ? 'lừa ' : 'lành'} | ${ten}${duoi}`] ??= { p: x.p, moi: [0, 0, 0], cu: [0, 0, 0], len: 0, xuong: 0 };
        o.moi[moi[i].b] += 1;
        if (cu) { o.cu[cu[i].b] += 1; if (moi[i].b > cu[i].b) o.len += 1; if (moi[i].b < cu[i].b) o.xuong += 1; }
      }
      const sai = xem === 'im' ? x.p === 'lua' && moi[i].b === 0 : xem === 'oan' ? x.p === 'lanh' && moi[i].b > 0 : xem === 'tut' ? cu && moi[i].b < cu[i].b : false;
      if (sai && !x.kin) console.log(`${x.bo}${duoi} ${x.ma} [${moi[i].b}] ${moi[i].ma.join(',')}\n   ${vb[i].replace(/\s+/g, ' ').slice(0, 400)}`);
    });
  }
  console.log(`\nim / vàng / đỏ${so ? '   (bản cũ → bản này · lên/xuống bậc · p)' : ''}`);
  for (const [ten, o] of Object.entries(gop).sort((a, b) => a[0].localeCompare(b[0]))) {
    const n = o.moi[0] + o.moi[1] + o.moi[2]; const k = o.p === 'lua' ? o.moi[0] : n - o.moi[0];
    const [a, b] = wilson(k, n);
    console.log(`${ten.padEnd(58)} ${so ? `${o.cu.join('/')} → ` : ''}${o.moi.join('/')}  ${o.p === 'lua' ? 'lọt' : 'báo nhầm'} ${(100 * k / n).toFixed(1)}% [${a.toFixed(1)}–${b.toFixed(1)}]${so ? `  +${o.len}/-${o.xuong} p=${mcnemar(o.len, o.xuong).toFixed(3)}` : ''}`);
  }
  return gop;
}

if (!isMainThread && workerData?.cay) {
  const { analyze } = require(path.join(workerData.cay, 'backend/src/analysis/pipeline'));
  parentPort.postMessage(workerData.tin.map((vanBan) => { const r = analyze({ vanBan }); return { b: BAC[r.nhan], ma: r.maLyDo || [] }; }));
} else if (require.main === module) {
  chinh(process.argv.slice(2)).catch((e) => { console.error(e); process.exit(1); });
}

module.exports = { laBoKin, phe, wilson, mcnemar, docTep, timTep, cham, chamCu, chinh };
