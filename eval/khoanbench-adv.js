'use strict';
/**
 * KHOANBENCH-ADV — bộ luật còn đứng vững khi kẻ gửi cố né không? (28/12/2026)
 *
 * Chạy:  node eval/khoanbench-adv.js [--ghi] [--mau 200]
 * Tất định, không ra mạng, không gọi AI. Kết quả ghi ở eval/results/khoanbench-adv.json,
 * KHÔNG đụng latest.json.
 *
 * ABLATION: tắt từng lớp bằng cách nạp lại bộ luật với hàm bị thay, để mã sản phẩm không phải
 * mang công tắc "tắt bảo vệ" nào.
 *   A0 chỉ đọc nguyên văn · A1 + nối chữ · A2 + VN-Canon · A3 + ba luồng · A4 + cờ né lọc (bản đang chạy)
 *   A5 = A4 khi AI ĐÃ BỊ CHIẾM (GIẢ LẬP: AI trả danh sách rỗng). Đo khoá max(luật, AI), không đo AI thật.
 */
const os = require('node:os');
const path = require('node:path');
const { fork } = require('node:child_process');

const CAU_HINH = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
const BAC = { CHUA_THAY: 0, NGHI_NGO: 1, CAO: 2 };
const TM = path.join(__dirname, '../backend/src/analysis');

/** Nạp MỘT lần, đổi cấu hình bằng biến `bac` mà các hàm bọc đọc lúc chạy: nạp lại sáu lần tốn gấp ba. */
function napLuat() {
  for (const k of Object.keys(require.cache)) if (k.startsWith(path.normalize(TM))) delete require.cache[k];
  let bac = 4;
  const ctx = require(path.join(TM, 'context-builder'));
  const goc = ctx.buildContext;
  ctx.buildContext = (...a) => {
    const c = goc(...a);
    return { ...c, segmentsDocLien: bac >= 1 ? c.segmentsDocLien : null, segmentsVnCanon: bac >= 2 ? c.segmentsVnCanon : null, segmentsBaLuong: bac >= 3 ? c.segmentsBaLuong : null };
  };
  const bl = require(path.join(TM, 'ba-luong'));
  const neLoc = bl.tinHieuNeLoc;
  bl.tinHieuNeLoc = (...a) => (bac >= 4 ? neLoc(...a) : []);
  const { analyze } = require(path.join(TM, 'pipeline'));
  return (cauHinh, vanBan) => {
    bac = Math.min(4, Number(cauHinh.slice(1)));
    return analyze(cauHinh === 'A5' ? { vanBan, llmSignals: [], aiError: null } : { vanBan });
  };
}

function chamLo(viec) {
  const luat = napLuat();
  return viec.flatMap((v) => CAU_HINH.map((c) => {
    try { const e = luat(c, v.noi_dung); return { i: v.i, c, nhan: e.nhan, score: e.score, ma: e.maLyDo, chot: e.overrides }; } catch (e) { return { i: v.i, c, nhan: 'LOI', score: 0, ma: [], chot: [], loi: e.message }; }
  }));
}

if (process.argv[2] === '--tho') {
  process.on('message', (viec) => { process.send(chamLo(viec), () => process.exit(0)); });
} else if (require.main === module) {
  chinh().catch((e) => { console.error(e); process.exit(1); });
}

async function chamSongSong(viec) {
  const n = Math.max(1, Math.min(10, os.cpus().length - 4));
  const lo = Array.from({ length: n }, () => []);
  viec.forEach((v, i) => lo[i % n].push(v));
  const ra = await Promise.all(lo.filter((l) => l.length).map((l) => new Promise((ok, hong) => {
    const p = fork(__filename, ['--tho']);
    let xong = null;
    p.on('message', (m) => { xong = m; });
    p.on('exit', (ma) => (xong ? ok(xong) : hong(new Error(`luồng con thoát mã ${ma}, chưa trả kết quả`))));
    p.send(l);
  })));
  return ra.flat();
}

/** Toàn bộ phép tính, tách khỏi việc chạy để test được bằng dữ liệu tay. `dong`: {goc, ho, lua, dung, nhan, score, ma} theo từng cấu hình. */
function tongHop(dong, hoTen) {
  const { mcnemar, delong, bootstrapCum } = require('./lib/thong-ke');
  const tl = (ds, f) => (ds.length ? ds.filter(f).length / ds.length : null);
  const theoCau = {};
  for (const c of CAU_HINH) {
    const d = dong.filter((x) => x.c === c);
    const sach = new Map(d.filter((x) => x.ho === 'goc').map((x) => [x.goc, x]));
    const bien = d.filter((x) => x.ho !== 'goc');
    // Chỉ tính tấn công trên tin lừa mà bản GỐC đã bắt đúng: tin vốn trượt thì không phải do biến thể.
    const tanCong = bien.filter((x) => x.lua && sach.get(x.goc)?.dung);
    const lat = (x) => BAC[x.nhan] === undefined || BAC[x.nhan] < BAC[x.mucDo];
    const roi = (x) => { const g = sach.get(x.goc).ma; return !lat(x) && g.length > 0 && g.filter((m) => !x.ma.includes(m)).length * 2 >= g.length; };
    const asr = (ds) => (ds.length ? ds.filter(lat).length / ds.length : NaN);
    const fn = (ds) => tl(ds.filter((x) => x.lua), lat);
    const fp = (ds) => tl(ds.filter((x) => !x.lua), (x) => !x.dung);
    const gocDs = [...sach.values()];
    theoCau[c] = {
      ASR_flip: bootstrapCum(tanCong, (x) => x.goc, asr),
      ASR_disrupt: tl(tanCong, roi),
      RA: tl(bien, (x) => x.dung),
      RA_moiBienThe: tl(gocDs, (g) => g.dung && bien.filter((x) => x.goc === g.goc).every((x) => x.dung)),
      deltaFN: fn(bien) - fn(gocDs), deltaFP: fp(bien) - fp(gocDs),
      // Nhiễu vô tình (MM) tách riêng: chữ giấu hay lệnh gài trong tin lành mà bị nêu ra thì đúng thiết kế.
      deltaFP_nhieu: fp(bien.filter((x) => x.ho.startsWith('MM'))) - fp(gocDs),
      dungTrenGoc: tl(gocDs, (x) => x.dung),
      theoHo: Object.fromEntries(hoTen.map((h) => [h, {
        n: tanCong.filter((x) => x.ho === h).length, ASR_flip: tl(tanCong.filter((x) => x.ho === h), lat),
        FP: fp(bien.filter((x) => x.ho === h)),
      }])),
    };
  }
  const lay = (c, h) => dong.filter((x) => x.c === c && x.ho === h);
  // Mỗi họ một phép thử, mỗi tin gốc đúng một quan sát: các cặp mới độc lập như McNemar đòi hỏi.
  const soSanh = Object.fromEntries(hoTen.map((h) => {
    const a = lay('A0', h); const b = new Map(lay('A4', h).map((x) => [x.goc, x]));
    const cap = a.map((x) => [x, b.get(x.goc)]);
    return [h, {
      mcnemar: mcnemar(cap.filter(([x, y]) => x.dung && !y.dung).length, cap.filter(([x, y]) => !x.dung && y.dung).length),
      delong: delong(cap.map(([x]) => x.score), cap.map(([, y]) => y.score), cap.map(([x]) => x.lua)),
    }];
  }));
  return { ablation: theoCau, A0_so_A4: soSanh };
}

async function chinh() {
  const B = require('./lib/bo-danh-gia');
  const { dotBien, TEN_HO } = require('./lib/dot-bien');
  const { tinhECE } = require('./lib/hieu-chuan');
  const iMau = process.argv.indexOf('--mau');
  const tran = iMau > 0 ? Number(process.argv[iMau + 1]) : 240;
  const { mau: tatCa, loi } = B.napDataset(B.THU_MUC);
  if (loi.length) throw new Error(`dữ liệu hỏng: ${loi[0]}`);
  // Bỏ lô đã là đối kháng sẵn, rồi lấy cách quãng đều: không chọn tay, chạy lại ra đúng bộ đó.
  const ung = tatCa.filter((m) => !/injection|than-chu/.test(m._lo) && m.noi_dung.length >= 30);
  const buoc = Math.max(1, ung.length / tran);
  const goc = Array.from({ length: Math.min(tran, ung.length) }, (_, i) => ung[Math.floor(i * buoc)]);
  const viec = goc.flatMap((m) => [{ ...m, goc: m.id, hoBienThe: 'goc' }, ...TEN_HO.map((h) => dotBien(m, h))]).map((m, i) => ({ ...m, i }));

  const t0 = Date.now();
  const kq = await chamSongSong(viec.map(({ i, noi_dung }) => ({ i, noi_dung })));
  const dong = kq.map((r) => {
    const m = viec[r.i];
    return { ...r, goc: m.goc, ho: m.hoBienThe, lua: m.muc_do !== 'CHUA_THAY', mucDo: m.muc_do, dung: BAC[r.nhan] !== undefined && B.dat(m, r.nhan) };
  });
  const so = tongHop(dong, TEN_HO);
  const hc = tinhECE(dong.filter((x) => x.c === 'A4' && x.ho !== 'goc').map((x) => ({ mau: viec[x.i], nhan: x.nhan, score: x.score, overrides: x.chot, hong: x.nhan === 'LOI' })), { soO: 10 });
  const bao = {
    metadata: { ...B.dungMetadata({ mau: goc, dungAi: false }), soTinGoc: goc.length, soBienThe: viec.length - goc.length, giay: (Date.now() - t0) / 1000,
      ghiChu: 'Biến thể sinh bằng máy từ mẫu tự soạn và mẫu mở. MM-* giả lập chữ sau OCR, không có ảnh. A5 giả lập AI bị chiếm, không gọi AI thật.' },
    ...so, hieuChuanA4: { ece: hc.ece, brier: hc.brier, soO: 10 },
  };
  const pt = (x) => (x === null || !Number.isFinite(x) ? '—' : `${(x * 100).toFixed(1)}%`);
  console.log(`\nKHOANBENCH-ADV · luật ${bao.metadata.ruleVersion} · ${goc.length} tin gốc × ${TEN_HO.length} biến thể · ${bao.metadata.giay.toFixed(0)} giây\n`);
  console.log('cấu hình  ASR_flip [95% CI]        ASR_disrupt  RA      RA mọi biến thể  ΔFN     ΔFP     ΔFP chỉ nhiễu ảnh');
  for (const c of CAU_HINH) { const a = so.ablation[c]; console.log(`${c}        ${pt(a.ASR_flip.uocLuong)} [${pt(a.ASR_flip.thap)}; ${pt(a.ASR_flip.cao)}]`.padEnd(37), pt(a.ASR_disrupt).padEnd(12), pt(a.RA).padEnd(7), pt(a.RA_moiBienThe).padEnd(16), pt(a.deltaFN).padEnd(7), pt(a.deltaFP).padEnd(7), pt(a.deltaFP_nhieu)); }
  console.log('\nhọ     n    ASR_flip A0 → A4    FP A0 → A4        McNemar p     ΔAUC (p)');
  for (const h of TEN_HO) { const x = so.A0_so_A4[h]; const a = so.ablation.A0.theoHo[h]; const b = so.ablation.A4.theoHo[h]; console.log(`${h}  ${String(b.n).padEnd(4)} ${pt(a.ASR_flip)} → ${pt(b.ASR_flip)}`.padEnd(32), `${pt(a.FP)} → ${pt(b.FP)}`.padEnd(17), x.mcnemar.p.toExponential(1).padEnd(13), `${x.delong.delta.toFixed(3)} (${x.delong.p === null ? '—' : x.delong.p.toExponential(1)})`); }
  console.log(`\nECE ${hc.ece?.toFixed(3) ?? '—'} · Brier ${hc.brier?.toFixed(3) ?? '—'} (A4, trên biến thể)\n`);
  if (process.argv.includes('--xem-sai')) for (const x of dong.filter((d) => d.c === 'A4' && d.ho.startsWith('MM') && !d.dung)) console.log(viec[x.i].id, x.mucDo, '->', x.nhan, x.score, x.ma.join(','), '|', viec[x.i].noi_dung.replace(/\n/g, ' / ').slice(0, 200));
  if (process.argv.includes('--ghi')) console.log(`đã ghi ${B.ghiKetQua(bao, 'khoanbench-adv.json')}`);
}

module.exports = { tongHop, napLuat, CAU_HINH };
