'use strict';
/** Pha 3: kho tên miền nén (Binary Fuse), gói cập nhật ký Ed25519, và ba bản đọc Node / tiện ích / Android phải khớp. */
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const F = require('../backend/src/detect/binary-fuse');
const { kyDelta, moDelta, KHOA_CONG_KHAI } = require('../backend/src/detect/goi-delta');
const B = require('../backend/src/detect/blocklist-bloom');
const { TEN_MIEN_CHINH_CHU } = require('../backend/src/analysis/url-analyzer');
const { locMien, docSach } = require('../scripts/cap-nhat-mien-lua');
const { nghiNgoMienLua } = require('../backend/src/detect/mien-lua-da-biet');

const GOC = path.join(__dirname, '..');
const JAVA = path.join(GOC, 'android/app/src/main/java/vn/khoanda/app');
const TEP = fs.readFileSync(path.join(GOC, 'backend/data/mien-lua/goc.kdff'));
const f = F.moGoi(TEP);
const CONG = ['chinhphu.gov.vn', 'www.bocongan.gov.vn', 'xa-abc.hagiang.gov.vn', 'hust.edu.vn', 'thcs-xyz.hanoi.edu.vn'];
const CHINH = [...new Set([...TEN_MIEN_CHINH_CHU, ...B.ALLOWLIST_MAC_DINH, ...CONG])];
const cap = crypto.generateKeyPairSync('ed25519');
const khoa = cap.publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('hex');
const mau = B.BO_LOC_HASH_MAC_DINH.prefixes;
const MIEN_THEM = 'moi-them-hom-nay.top';
const goi = kyDelta({ ngay: '2026-12-28', goc: f.ma, them: [F.khoaCua(MIEN_THEM), F.khoaCua('vietcombank.com.vn')], bot: [mau[7]] }, cap.privateKey);
const doi = (s, i) => s.slice(0, i) + (s[i] === 'a' ? 'b' : 'a') + s.slice(i + 1);
const MIEN_THU = Array.from({ length: 3000 }, (_, i) => `trang-${i}.vidu${i % 31}.vn`).concat('login.vneid-hotro247.com', '1z1vcbdigibank.zvietcombank.com');

test('100% trang chính thức, .gov.vn và .edu.vn trả khop:false và không nghi ngờ, kể cả khi bị nhét vào kho', () => {
  const nhiem = F.taoFuse([...CHINH.map(F.khoaCua), ...mau.slice(0, 500)]);
  for (const bo of [F.taoBoKhopFuse(f), F.taoBoKhopFuse(nhiem, { them: CHINH.map(F.khoaCua) })]) {
    for (const d of CHINH) for (const h of [d, `https://dang-nhap.${d}/a?b`]) {
      const k = bo.kiemTra(h); assert.strictEqual(k.khop, false, h); assert.strictEqual(k.nghiNgo, false, h);
    }
  }
});

test('kho đang phát hành: đủ mọi mã băm cũ trừ trang chính thức; trúng kho không bao giờ là "khớp chắc chắn"', () => {
  const cam = new Set(CHINH.map(F.khoaCua));
  assert.deepStrictEqual(mau.filter((k) => !cam.has(k) && !F.coKhoa(f, k)), []);
  const k = F.taoBoKhopFuse(f).kiemTra('https://login.vneid-hotro247.com/x');
  assert.deepStrictEqual([k.khop, k.nghiNgo, k.khopChacChan, k.loai], [false, true, false, 'fuse_nghi_ngo']);
  assert.ok(nghiNgoMienLua('login.vneid-hotro247.com'));
  for (const d of ['vietcombank.com.vn', 'khong phai dia chi', '']) assert.strictEqual(nghiNgoMienLua(d), false, d);
  assert.ok(TEP.equals(fs.readFileSync(path.join(GOC, 'android/app/src/main/assets/mien-lua-goc.kdff'))));
});

test('tiện ích mang bản nhỏ chỉ gồm tên miền của dự án: nó được nạp ở mọi trang và mọi khung con', () => {
  const b64 = /KHO_FUSE = '([^']+)'/.exec(fs.readFileSync(path.join(GOC, 'extension/kho-fuse.js'), 'utf8'))[1]; const nho = F.moGoi(Buffer.from(b64, 'base64'));
  assert.ok(b64.length < 80_000, String(b64.length));
  const cam = new Set(CHINH.map(F.khoaCua)); assert.deepStrictEqual(mau.filter((k) => !cam.has(k) && !F.coKhoa(nho, k)), []);
});

test('nguồn ngoài có liệt kê cả trang thật: bit.ly, nền dùng chung và trang phổ biến không được nằm trong kho', () => {
  assert.ok(f.soMuc > 400_000, String(f.soMuc));
  for (const d of ['bit.ly', 'telegra.ph', 'amazon.ie', 'apkpure.com', 'getpocket.com', 'bio.link', 'lynk.id', 'linklist.bio', 'bit.do', 'mercadolibre.com.uy', 'amazonlogistics.eu',
    'google.com', 'facebook.com', 'youtube.com', 'github.io', 'pages.dev', 'duckdns.org', 'webflow.io', 'vnexpress.net', 'tuoitre.vn', 'zalo.me', 'shopee.vn', 'tiki.vn', 'vtv.vn']) assert.strictEqual(nghiNgoMienLua(d), false, d);
});

test('bidv.vn là của BIDV: không bản nào được cảnh báo hay chặn nó, tên miền nhái vẫn bị bắt', () => {
  // 28/12/2026: cùng dải máy chủ 203.201.56–59 và cùng một mã xác minh DNS với bidv.com.vn. Scam-Blocklist liệt nhầm, và bản crawl chép theo.
  const { traMienLua } = require('../backend/src/detect/mien-lua-da-biet'); const { analyze, toHopDong } = require('../backend/src/analysis/pipeline'); const T = require('../extension/tang0-rules.js');
  for (const d of ['bidv.vn', 'www.bidv.vn', 'smartbanking.bidv.vn']) {
    assert.strictEqual(traMienLua(d).khop, false, d); assert.strictEqual(nghiNgoMienLua(d), false, d); assert.strictEqual(T.kiemTraTenMien(`https://${d}`).dangNgo, false, d);
    assert.deepStrictEqual(toHopDong(analyze({ vanBan: `BIDV kinh gui Quy khach. Chi tiet xem tai https://${d}` })).maLyDo, [], d);
  }
  for (const t of ['BoLocTenMien.java', 'DocThongBao.java']) assert.match(fs.readFileSync(path.join(JAVA, t), 'utf8'), /"bidv\.com\.vn", "bidv\.vn"/, t);
  assert.ok(!require('../backend/data/phishing-domains-crawled.json').domains.includes('bidv.vn'));
  for (const d of ['bidv-vn.top', 'bidv.vn.dang-nhap.top', 'xbidv.vn']) assert.ok(toHopDong(analyze({ vanBan: `https://${d}/dang-nhap` })).maLyDo.includes('WEB_BRAND_DOMAIN_MISMATCH'), d);
});

test('danh sách của dự án không còn mục OpenPhish, và không gọi dịch vụ thật là lừa đảo', () => {
  const c = require('../backend/data/phishing-domains-crawled.json'); const { traMienLua } = require('../backend/src/detect/mien-lua-da-biet');
  assert.ok(!/OpenPhish/.test(JSON.stringify([c.sources, c.entries])));
  assert.ok(!/name: '(OpenPhish|URLhaus)/.test(fs.readFileSync(path.join(GOC, 'scripts/crawl-scam-intel.js'), 'utf8')));
  assert.strictEqual(c.totalStandaloneDomains, c.domains.length); assert.strictEqual(c.totalSharedPlatformSubdomains, c.subdomainsOnSharedHosts.length);
  for (const d of ['grailed.com', 'libertyx.com', 'steamanalyst.com', 'seniormatch.com', 'getonce.com', 'garlic.com', 'whatdoesitmean.com']) { assert.strictEqual(traMienLua(d).khop, false, d); assert.strictEqual(nghiNgoMienLua(d), false, d); }
  for (const d of ['vlc.de', 'capcutapk.me.in', 'quickbooks-payroll.org', 'veronikalove.com']) assert.strictEqual(traMienLua(d).khop, true, `giữ lại: ${d}`);
});

test('giấy phép MIT của Phishing.Database đi kèm mọi nơi có kho lớn', () => {
  for (const t of ['backend/data/mien-lua/NGUON.txt', 'android/app/src/main/assets/mien-lua-NGUON.txt']) {
    const c = fs.readFileSync(path.join(GOC, t), 'utf8'); assert.match(c, /MIT License/); assert.match(c, /Mitchell Krog/); assert.match(c, /Permission is hereby granted/); assert.match(c, /CERT Polska/);
  }
});

test('100.000 tên miền: dưới 260 KB, không sót, trúng nhầm dưới 1/10.000, tra dưới 0,1 ms', () => {
  const ds = Array.from({ length: 100_000 }, (_, i) => crypto.createHash('sha256').update(`k${i}`).digest('hex').slice(0, 16));
  const tep = F.dongGoi(F.taoFuse(ds)); const g = F.moGoi(tep);
  assert.ok(tep.length < 260 * 1024, String(tep.length));
  assert.ok(ds.every((k) => F.coKhoa(g, k)));
  let nham = 0; for (let i = 0; i < 200_000; i += 1) if (F.coKhoa(g, crypto.createHash('sha256').update(`x${i}`).digest('hex').slice(0, 16))) nham += 1;
  assert.ok(nham < 20, String(nham));
  const bo = F.taoBoKhopFuse(g); const t = process.cpuUsage(); for (let i = 0; i < 5000; i += 1) bo.kiemTra(`a${i}.b.example-${i}.com`);
  const ms = (process.cpuUsage(t).user + process.cpuUsage(t).system) / 1000 / 5000;
  assert.ok(ms < 0.1, `${ms} ms`);
});

test('tệp kho hỏng một byte ở bất cứ đâu thì ném lỗi, không đọc thành kho rỗng', () => {
  for (const i of [0, 4, 9, 13, 17, 21, 25, 29, 40, 9999, TEP.length - 1]) { const b = Buffer.from(TEP); b[i] ^= 1; assert.throws(() => F.moGoi(b), /hỏng/, String(i)); }
  assert.throws(() => F.moGoi(TEP.subarray(0, 100)), /hỏng/);
});

test('gói cập nhật: đúng chữ ký thì nhận; sửa một ký tự ở BẤT KỲ chỗ nào đều bị từ chối', () => {
  const d = moDelta(goi, { goc: f.ma, khoa }); const bo = F.taoBoKhopFuse(f, d);
  assert.ok(bo.kiemTra(MIEN_THEM).nghiNgo);
  assert.strictEqual(bo.kiemTra('vietcombank.com.vn').nghiNgo, false, 'gói không được kéo trang chính thức vào kho');
  for (let i = 0; i < goi.length; i += 1) assert.throws(() => moDelta(doi(goi, i), { goc: f.ma, khoa }), undefined, `ký tự ${i}`);
});

test('gói cập nhật: chưa có khoá, khoá khác, bản gốc khác, gói cũ hơn đều bị từ chối đúng mã', () => {
  const ma = (o, c = goi) => { try { moDelta(c, { goc: f.ma, khoa, ...o }); return 'NHAN'; } catch (e) { return e.ma; } };
  assert.strictEqual(ma({}), 'NHAN');
  assert.strictEqual(ma({ khoa: '' }), 'CHUA_CO_KHOA_CONG_KHAI');
  assert.strictEqual(ma({ khoa: crypto.generateKeyPairSync('ed25519').publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('hex') }), 'CHU_KY_SAI');
  assert.strictEqual(ma({ goc: '0'.repeat(16) }), 'KHAC_BAN_GOC');
  assert.strictEqual(ma({ ngayDangDung: '2026-12-29' }), 'GOI_CU_HON');
  assert.strictEqual(ma({}, '{}'), 'GOI_SAI_DANG');
});

test('khoá công khai hai bên trùng nhau; không có khoá riêng nào trong kho mã', () => {
  const j = fs.readFileSync(path.join(JAVA, 'BoLocFuse.java'), 'utf8');
  assert.strictEqual(j.match(/KHOA_CONG_KHAI = "([^"]*)"/)[1], KHOA_CONG_KHAI);
  const r = spawnSync('git', ['grep', '-lE', '^-----BEGIN (ED25519 |ENCRYPTED )?PRIVATE KEY-----', '--', '.', ':!test'], { cwd: GOC, encoding: 'utf8' });
  assert.strictEqual(r.stdout, '');
});

test('bản trong tiện ích trình duyệt cho cùng kết quả với bản Node, và bỏ qua kho hỏng', () => {
  const T = require('../extension/tang0-rules.js'); assert.ok(T.napKhoFuse(TEP.toString('base64')));
  const bo = F.taoBoKhopFuse(f);
  for (const d of MIEN_THU) assert.strictEqual(T.traKhoFuse(d), bo.kiemTra(d).mienKhop, d);
  for (const d of CHINH) assert.strictEqual(T.traKhoFuse(d), null, d);
  assert.strictEqual(T.napKhoFuse('S0RGRg=='), false);
  assert.strictEqual(T.traKhoFuse('login.vneid-hotro247.com'), null);
});

test('bản Android: cùng kết quả trên kho thật và cùng mã từ chối gói', { skip: spawnSync('javac', ['-version']).status !== 0 && 'máy này không có javac' }, () => {
  const tm = fs.mkdtempSync(path.join(os.tmpdir(), 'kd-fuse-'));
  try {
    const g = path.join(tm, 'vn/khoanda/app'); fs.mkdirSync(g, { recursive: true });
    fs.copyFileSync(path.join(JAVA, 'BoLocFuse.java'), path.join(g, 'BoLocFuse.java'));
    fs.writeFileSync(path.join(g, 'BoLocTenMien.java'), 'package vn.khoanda.app; class BoLocTenMien { static byte[] giaiMaBase64(String s) { return java.util.Base64.getDecoder().decode(s); } }');
    fs.writeFileSync(path.join(g, 'Chay.java'), `package vn.khoanda.app; import java.nio.file.*; import java.util.*;
class Chay { public static void main(String[] a) throws Exception {
  byte[] t = Files.readAllBytes(Paths.get(a[0])); byte[] h = t.clone(); h[500] ^= 1;
  System.out.println(BoLocFuse.nap(h) + " " + BoLocFuse.nap(t) + " " + BoLocFuse.soMuc());
  StringBuilder sb = new StringBuilder(); List<String> ds = Files.readAllLines(Paths.get(a[1]));
  for (int lan = 0; lan < 2; lan++) { for (String s : ds) { byte[] b = new byte[8]; for (int i = 0; i < 8; i++) b[i] = (byte) Integer.parseInt(s.substring(i * 2, i * 2 + 2), 16); sb.append(BoLocFuse.trung(b) ? '1' : '0'); }
    if (lan == 0) { for (int i = 3; i < a.length; i++) System.out.println(BoLocFuse.napDelta(new String(Files.readAllBytes(Paths.get(a[i])), "UTF-8"), i == 3 ? "" : a[2])); sb.append('|'); } }
  System.out.println(sb); } }`);
    const khoaThu = [...MIEN_THU.map(F.khoaCua), ...mau.slice(0, 2000), F.khoaCua(MIEN_THEM)]; fs.writeFileSync(path.join(tm, 'k.txt'), khoaThu.join('\n'));
    const cu = kyDelta({ ngay: '2026-12-27', goc: f.ma, them: [], bot: [] }, cap.privateKey); const khac = kyDelta({ ngay: '2026-12-29', goc: '0'.repeat(16), them: [], bot: [] }, cap.privateKey);
    const iKy = goi.indexOf('"chuKy":"') + 9;
    const sua = [goi.replace('2026-12-28', '2026-12-29'), doi(goi, goi.indexOf('"them":["') + 12), doi(goi, iKy + 3), doi(goi, iKy + 70), doi(goi, iKy + 85), `${goi} `, khac];
    const tepGoi = [goi, ...sua, goi, cu].map((c, i) => { const p = path.join(tm, `g${i}`); fs.writeFileSync(p, c); return p; });
    const bd = spawnSync('javac', ['-encoding', 'UTF-8', '-Xlint:-options', '--release', '8', '-d', tm, ...fs.readdirSync(g).map((x) => path.join(g, x))], { encoding: 'utf8' }); assert.strictEqual(bd.status, 0, bd.stderr);
    const r = spawnSync('java', ['-cp', tm, 'vn.khoanda.app.Chay', path.join(GOC, 'backend/data/mien-lua/goc.kdff'), path.join(tm, 'k.txt'), khoa, ...tepGoi], { encoding: 'utf8' }); assert.strictEqual(r.status, 0, r.stderr);
    const dong = r.stdout.trim().split(/\r?\n/);
    assert.strictEqual(dong[0], `false true ${f.soMuc}`);
    const lyDo = dong.slice(1, -1);
    assert.strictEqual(lyDo[0], 'CHUA_CO_KHOA_CONG_KHAI');
    assert.ok(lyDo.slice(1, 7).every((x) => x === 'CHU_KY_SAI' || x === 'GOI_SAI_DANG'), lyDo.join());
    assert.deepStrictEqual(lyDo.slice(7), ['KHAC_BAN_GOC', 'null', 'GOI_CU_HON']);
    const d = moDelta(goi, { goc: f.ma, khoa }); const them = new Set(d.them); const bot = new Set(d.bot);
    const truoc = khoaThu.map((k) => (F.coKhoa(f, k) ? 1 : 0)).join(''); const sau = khoaThu.map((k) => (!bot.has(k) && (them.has(k) || F.coKhoa(f, k)) ? 1 : 0)).join('');
    assert.strictEqual(dong.at(-1), `${truoc}|${sau}`);
  } finally { fs.rmSync(tm, { recursive: true, force: true }); }
});

test('Android: kho nén chỉ mở màn kiểm link, không bao giờ dùng để chặn DNS', () => {
  const doc = (t) => fs.readFileSync(path.join(JAVA, t), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
  assert.ok(!/BoLocFuse|canXemLai/.test(doc('VpnLocDns.java')));
  const b = doc('BoLocTenMien.java'); const chan = b.slice(b.indexOf('boolean nenChan('), b.indexOf('String layNhanChinh('));
  assert.ok(chan.length > 500 && !/BoLocFuse|canXemLai/.test(chan));
  assert.ok(/canXemLai/.test(doc('KiemLinkActivity.java')));
});

test('dựng kho: bỏ trang chính thức, trang phổ biến và gốc nền dùng chung, giữ trang con; từ chối OpenPhish/URLhaus', () => {
  const sach = docSach(`1,google.com\n${'x.example\n'.repeat(10_050)}10052,wikipedia.org\n`); assert.ok(sach.has('wikipedia.org'), 'phải đọc hết danh sách, không dừng ở 10.000 dòng');
  // Trang con của một trang .vn phổ biến (pay.zing.vn) là của chính trang đó; trang con trên nền cho thuê thì giữ.
  assert.deepStrictEqual(locMien(['pay.zing.vn', 'lua.webnode.vn', 'lua-zing.vn', 'a.webflow.io'], new Set(['zing.vn', 'webflow.io'])).mien, ['a.webflow.io', 'lua-zing.vn', 'lua.webnode.vn']);
  const r = locMien(['https://lua.top/a', 'LUA.top', 'vietcombank.com.vn', 'hotro.vietcombank.com.vn', 'a.gov.vn', 'b.edu.vn', 'google.com', 'vercel.app', 'vneid-gia.vercel.app', 'shopee.vn'], sach);
  assert.deepStrictEqual(r.mien, ['lua.top', 'vneid-gia.vercel.app']);
  const { kiemNguon } = require('../scripts/dung-bloom-lon');
  assert.throws(() => kiemNguon([{ tep: 'openphish.txt', loai: 'phishing-database', giayPhep: 'MIT' }]));
});
