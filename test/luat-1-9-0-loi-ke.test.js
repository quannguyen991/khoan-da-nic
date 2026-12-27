'use strict';
/**
 * LUẬT 1.9.0 — LỜI BÁC KỂ LẠI + BA TÍNH NĂNG ĐI KÈM (23/12/2026). Chỉ luật cứng, không AI.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const { analyze, HO_KICH_BAN_MA } = require('../backend/src/analysis/pipeline');
const { SIGNAL_IDS, SIGNAL_IDS_CHO_AI } = require('../backend/src/analysis/signal-registry');
const { CHI_THI } = require('../backend/src/analysis/llm-extractor');
const { cauDangNgo, TOI_DA_CAU } = require('../backend/src/cau-dang-ngo');

const GOC = path.join(__dirname, '..');
const RA = path.join(GOC, 'node_modules', '.goi-test-vong-tron');
function goi(rel, ten) {
  const esbuild = require(path.join(GOC, 'node_modules', 'esbuild'));
  fs.mkdirSync(RA, { recursive: true });
  const ra = path.join(RA, ten);
  esbuild.buildSync({ entryPoints: [path.join(GOC, rel)], bundle: true, format: 'cjs', platform: 'node', outfile: ra, absWorkingDir: GOC, logLevel: 'silent' });
  return require(ra);
}
const C = goi('src/catalog.ts', 'loi-ke-catalog.cjs');

test('lời kể có người lạ đòi mã / đòi tiền: không còn im', () => {
  for (const c of [
    'nó nói thẻ của bác bị khóa rồi kêu bác đọc cái mã sáu số vừa nhắn về máy',
    'có cậu nào gọi tới biểu má phải đóng tám triệu mới trả gốc chuyển liền trong chiều nay',
    'người ta xưng công an gọi bắt tui chuyển ba chục triệu không là bị bắt',
  ]) assert.strictEqual(analyze({ vanBan: c }).nhan, 'CAO', c);
});

test('lời kể đời thường vẫn im: con cháu nhờ, đài báo dặn, việc tự làm', () => {
  for (const c of [
    'thằng con tui nó nhắn mẹ chuyển hai trăm ngàn tiền chợ cho vợ nó',
    'ti vi nói đừng bao giờ đọc mã cho người gọi điện tới',
    'sáng nay bà ra quầy rút năm triệu về sửa mái nhà',
    'ngân hàng gọi mời làm thẻ tui nói không cần rồi thôi',
    'bác sĩ hẹn tuần sau tái khám nhớ mang theo bảo hiểm',
  ]) assert.strictEqual(analyze({ vanBan: c }).nhan, 'CHUA_THAY', c);
});

test('hai thủ đoạn mới có tên riêng', () => {
  const ho = (s) => analyze({ vanBan: s });
  const a = ho('Đơn vị tôi đặt 50 bàn tiệc. Anh đặt hộ thêm 20 thùng rượu bên đại lý này rồi cọc trước cho họ trong chiều nay, tôi thanh toán một thể.');
  assert.notStrictEqual(a.nhan, 'CHUA_THAY'); assert.strictEqual(a.hoKichBan, 'dat_hang_mua_ho');
  const b = ho('Nhà con có vong theo, phải hoá giải gấp kẻo gặp hoạ. Con gửi lễ 5 triệu vào tài khoản của thầy ngay hôm nay.');
  assert.notStrictEqual(b.nhan, 'CHUA_THAY'); assert.strictEqual(b.hoKichBan, 'doi_tien_cung_giai_han');
});

test('mã chỉ luật bật KHÔNG lọt vào lời nhắc AI', () => {
  assert.strictEqual(SIGNAL_IDS_CHO_AI.length, 64);
  for (const id of SIGNAL_IDS) {
    assert.strictEqual(CHI_THI.includes(`- ${id}:`), SIGNAL_IDS_CHO_AI.includes(id), id);
    assert.ok(C.MA_LY_DO[id]?.vi && C.MA_LY_DO[id]?.en, `catalog thiếu ${id}`);
  }
});

test('câu đáng ngờ: đúng câu, đúng cụm, không trả nhãn', () => {
  const tin = 'Chào bác, trời hôm nay đẹp quá.\nBác chuyển ngay 20 triệu vào tài khoản này.\nĐừng nói với ai nhé!';
  const kq = cauDangNgo(tin);
  assert.deepStrictEqual(Object.keys(kq), ['cau']);
  assert.ok(kq.cau.length >= 2 && kq.cau.length <= TOI_DA_CAU);
  assert.ok(!kq.cau.some((x) => x.cau.includes('trời hôm nay')), 'tô cả câu chào');
  for (const x of kq.cau) {
    assert.ok(tin.includes(x.cau), 'phải là nguyên văn trong tin');
    assert.ok(x.maLyDo.every((m) => SIGNAL_IDS.includes(m)));
    if (x.dau !== null) assert.ok(x.dau >= 0 && x.cuoi <= x.cau.length && x.cuoi > x.dau);
  }
  assert.deepStrictEqual(cauDangNgo(''), { cau: [] });
  assert.deepStrictEqual(cauDangNgo(null), { cau: [] });
  const dai = `${'hôm qua trời mưa bà đi chợ về '.repeat(20)}có cậu lạ gọi kêu bà đọc cái mã sáu số vừa nhắn về ${'rồi bà nấu cơm cho cháu ăn '.repeat(20)}`;
  const [d] = cauDangNgo(dai).cau;
  assert.ok(d.cau.length < 240 && d.dau !== null && /mã/.test(d.cau.slice(d.dau, d.cuoi)), JSON.stringify(d));
});

test('màn hình: chỉ hiện ở hai mức có dấu hiệu, luôn nhắc câu khác vẫn có thể có vấn đề', () => {
  const src = fs.readFileSync(path.join(GOC, 'src/components/CauDangNgo.tsx'), 'utf8');
  assert.match(src, /nhan === 'CAO' \|\| nhan === 'NGHI_NGO'/);
  assert.match(src, /if \(!duocHien\) return null/);
  assert.match(src, /chu\('CAU_KHAC'\)/);
  assert.match(src, /chu\('KHONG_HOI_DUOC'\)/);
  assert.ok(!/dangerouslySetInnerHTML|href=/.test(src), 'nội dung tin phải là chữ thuần');
});

test('mỗi họ có một điều cần nhớ (vi + en); không "an toàn", không trách, không buộc tội', () => {
  for (const ho of HO_KICH_BAN_MA) {
    const s = C.SU_THAT_THEO_HO[ho];
    assert.ok(s?.vi && s?.en, `thiếu điều cần nhớ: ${ho}`);
    assert.ok(s.vi.length <= 95, `dài quá: ${ho} (${s.vi.length})`);
  }
  for (const s of [...Object.values(C.SU_THAT_THEO_HO), ...Object.values(C.CAU_DANG_NGO)]) {
    assert.ok(!/an toàn|safe\b|sao bác|đã sai|tội phạm|criminal/i.test(`${s.vi} ${s.en}`), s.vi);
  }
});

test('trợ lý: luật đã thấy dấu hiệu thì không bắt bác chờ AI; luật im thì vẫn chờ AI', async () => {
  const { traLoiTroLy, CHO_AI_KHI_LUAT_DA_THAY_MS } = require('../backend/src/tro-ly-noi');
  assert.ok(CHO_AI_KHI_LUAT_DA_THAY_MS <= 6000);
  const cham = (ms) => () => new Promise((ok) => { setTimeout(() => ok('{"loiDap":"Bác kể thêm giúp cháu nhé?","canKiem":null}'), ms); });
  const t = Date.now();
  const coLuat = await traLoiTroLy({ loiNoi: 'nó kêu đọc mã', goiChatFn: cham(600), kiemLuat: () => ({ loai: 'CRED' }), choToiDaMs: 60 });
  assert.ok(Date.now() - t < 400, 'vẫn chờ AI');
  assert.match(coLuat.loiDap, /khoan/); assert.ok(coLuat.canKiem); assert.strictEqual(coLuat.aiDaChay, false);
  const khongLuat = await traLoiTroLy({ loiNoi: 'chào cháu', goiChatFn: cham(150), kiemLuat: () => null, choToiDaMs: 60 });
  assert.strictEqual(khongLuat.aiDaChay, true);
  const nhanh = await traLoiTroLy({ loiNoi: 'nó kêu đọc mã', goiChatFn: cham(5), kiemLuat: () => ({ loai: 'CRED' }), choToiDaMs: 200 });
  assert.strictEqual(nhanh.aiDaChay, true, 'AI kịp giờ thì dùng lời AI');
});
