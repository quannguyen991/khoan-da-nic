'use strict';
/**
 * ĐO LUẬT CỘNG AI trên các bộ mẫu TỔNG HỢP. Đây là con số gần với bản đang chạy trên web hơn `do-bo-mau.js`.
 *
 *   node --env-file=<.env> eval/do-kem-ai.js --tep a.jsonl,b.jsonl [--phe lua|lanh] [--toi-da 160] [--xem]
 *   node eval/do-kem-ai.js --tep … --chi-nho          chỉ dùng câu trả lời đã nhớ, không gọi mạng (đo lại sau khi sửa luật)
 *
 * · Chỉ gửi đi dòng có `nguon: "synthetic"`. Dòng khác bị bỏ và được đếm: tin thật của người dùng không rời khỏi máy.
 * · Câu trả lời của AI được nhớ theo tin, mô hình và phiên bản lời nhắc, nên sửa luật xong đo lại không tốn lượt gọi.
 * · Đi chậm (mặc định 1 lượt/giây cho mọi khoá cộng lại) vì web thật dùng chung hạn mức. Bốn lỗi hạn mức liền là dừng.
 * · Lượt AI không trả lời tách riêng, không trộn vào tỉ lệ (§4.3). Bộ kín chỉ ra con số.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { laBoKin, wilson, phe } = require('./do-bo-mau');
const { analyze } = require('../backend/src/analysis/pipeline');
const { trichTinHieu } = require('../backend/src/analysis/llm-extractor');
const { layCacDuong } = require('../backend/src/ai/fable-client');
const V = require('../backend/src/version');

const MO_HINH = 'gemini-3.5-flash-lite';
const NHO = path.join(os.tmpdir(), 'kd-do-ai');
const BAC = { CHUA_THAY: 0, NGHI_NGO: 1, CAO: 2 };
const nghi = (ms) => new Promise((x) => setTimeout(x, ms));

/** Chỉ tin tổng hợp mới được gửi ra ngoài. */
const duocGui = (r) => r?.nguon === 'synthetic';

async function chinh(doi) {
  const lay = (t, m = null) => { const i = doi.indexOf(t); return i >= 0 ? doi[i + 1] : m; };
  const chiNho = doi.includes('--chi-nho'); const loc = lay('--phe'); const toiDa = Number(lay('--toi-da', '100000'));
  fs.mkdirSync(NHO, { recursive: true });
  const duong = chiNho ? [] : layCacDuong().filter((d) => d.noiChay === 'gemini').map((d) => ({ ...d, model: MO_HINH }));
  if (!chiNho && !duong.length) throw new Error('chưa có khoá Gemini trong môi trường');
  let gui = 0; let hanMuc = 0; let boQua = 0;
  const hoi = async (t) => {
    const tep = path.join(NHO, `${createHash('sha256').update(`${MO_HINH}|${V.PROMPT_VERSION}|${t}`).digest('hex').slice(0, 32)}.json`);
    if (fs.existsSync(tep)) return JSON.parse(fs.readFileSync(tep, 'utf8'));
    if (chiNho || hanMuc >= 4) return null;
    for (let lan = 0; lan < 4; lan += 1) {
      const r = await trichTinHieu(t, { duong: { ...duong[(gui += 1) % duong.length], timeout: 25000 } });
      if (!r.loi) { hanMuc = 0; const o = { signals: r.signals }; fs.writeFileSync(tep, JSON.stringify(o)); return o; }
      if (r.chiTiet?.providerStatus === 429) hanMuc += 1;
      if (hanMuc >= 4) { console.error('Dừng gọi AI: hết hạn mức.'); return null; }
      await nghi(1500 * (lan + 1));
    }
    return null;
  };
  for (const tep of lay('--tep').split(',')) {
    const kin = laBoKin(tep);
    const tin = fs.readFileSync(tep, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
      .filter((r) => { if (duocGui(r)) return true; boQua += 1; return false; }).filter((r) => !loc || phe(r) === loc).slice(0, toiDa);
    const dem = {}; const cho = []; const nhip = Number(lay('--nhip', '1100'));
    for (const r of tin) {
      const viec = hoi(r.noi_dung).then((ai) => {
        const o = dem[phe(r)] ??= { luat: [0, 0, 0], ca: [0, 0, 0], khongTraLoi: 0 };
        if (!ai) { o.khongTraLoi += 1; return; }
        const l = BAC[analyze({ vanBan: r.noi_dung }).nhan]; const c = BAC[analyze({ vanBan: r.noi_dung, llmSignals: ai.signals }).nhan];
        o.luat[l] += 1; o.ca[c] += 1;
        if (doi.includes('--xem') && !kin && (phe(r) === 'lua' ? c === 0 : c > 0)) console.log(`${phe(r)} ${r.id} [${l}→${c}] ${ai.signals.map((s) => s.id).join(',')}\n   ${r.noi_dung.slice(0, 300)}`);
      });
      cho.push(viec);
      if (!chiNho) { const truoc = gui; await Promise.race([viec, nghi(nhip)]); if (gui !== truoc) await nghi(nhip); }
    }
    await Promise.all(cho);
    for (const [p, o] of Object.entries(dem)) for (const [ten, d] of [['chỉ luật', o.luat], ['luật và AI', o.ca]]) {
      const n = d[0] + d[1] + d[2]; const k = p === 'lua' ? d[0] : n - d[0]; const [a, b] = wilson(k, n);
      console.log(`${path.basename(tep)} ${p} ${ten.padEnd(11)} ${d.join('/')}  ${p === 'lua' ? 'lọt' : 'báo nhầm'} ${(100 * k / n || 0).toFixed(1)}% [${a.toFixed(1)}–${b.toFixed(1)}]  AI không trả lời ${o.khongTraLoi}`);
    }
  }
  console.log(`Đã gọi ${gui} lượt. Bỏ ${boQua} dòng không phải tin tổng hợp.`);
}

if (require.main === module) chinh(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exit(1); });
module.exports = { duocGui };
