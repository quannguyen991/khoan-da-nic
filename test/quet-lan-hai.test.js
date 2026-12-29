'use strict';
/**
 * LỚP QUÉT THỨ HAI (rule 4.0.0). Canh bốn giới hạn chủ dự án đã đặt: chỉ thêm cảnh báo, không quá Nghi ngờ, không giả làm AI đọc,
 * hỏng thì đứng yên; và canh bộ học không bao giờ đụng tới bộ kín hay tin người dùng gửi.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { analyze } = require('../backend/src/analysis/pipeline');
const { boDau } = require('../backend/src/analysis/context-builder');
const Q = require('../backend/src/analysis/quet-lan-hai');
const { docKho } = require('../scripts/hoc-quet-lan-hai');
const { timTep, docTep, laBoKin } = require('../eval/do-bo-mau');
const BAC = { CHUA_THAY: 0, NGHI_NGO: 1, CAO: 2 };
const luat = (vanBan) => analyze({ vanBan, khongQuetLanHai: true });

const LUA = [
  'Em là trợ lý của thầy, thầy đang mở nhóm chia sẻ mã cổ phiếu mỗi sáng, anh vào nhóm em gửi đường dẫn',
  'Shop em thanh lý kho iPhone giá chỉ bằng một nửa, số lượng có hạn, anh chị nhắn tin để giữ máy',
  'Em quen anh qua mạng mà thấy hợp nhau quá, em đang kẹt ở sân bay, anh giúp em một lần này thôi',
];

test('bắt được tin lừa mà bộ luật còn im, kể cả bỏ dấu, viết hoa, chèn câu lành', () => {
  for (const t of LUA) {
    assert.strictEqual(luat(t).nhan, 'CHUA_THAY', `bộ luật đã bắt được, đổi câu khác: ${t}`);
    for (const v of [t, boDau(t), t.toUpperCase(), `Hôm nay trời mát, sáng cháu đi bộ được một vòng.\n${t}\nTối nay mẹ nấu canh chua, con về sớm nha.`]) {
      const r = analyze({ vanBan: v });
      assert.strictEqual(r.nhan, 'NGHI_NGO', v);
      // Biến thể nào bộ luật tự bắt được thì lớp quét không cần lên tiếng.
      if (luat(v).nhan !== 'CHUA_THAY') { assert.notStrictEqual(v, t); continue; }
      assert.ok(r.maLyDo.includes(Q.MA));
      assert.strictEqual(r.canThiep, 'VERIFY_PATH');
      assert.strictEqual(r.overrides.length, 0);
      const s = r.signals.find((x) => x.id === Q.MA);
      assert.strictEqual(v.slice(s.evidence[0].start, s.evidence[0].end), s.evidence[0].quote);
    }
  }
});

test('tin nhà, tin hẹn, tin ngân hàng thật vẫn im', () => {
  for (const t of [
    'Mẹ ơi con về tới nhà rồi nhé, mai con gọi lại', 'Bố chuyển cho con 2 triệu đóng học phí nhé, hạn thứ sáu này',
    'Lớp mình họp phụ huynh 8h sáng chủ nhật tại phòng 203, mong các bác đến đúng giờ',
    'Đơn hàng của bạn đang được giao, shipper sẽ gọi trong hôm nay. Tiền thu hộ 250.000đ',
    'Ma OTP cua quy khach la 482913, hieu luc 5 phut. Tuyet doi khong cung cap ma nay cho bat ky ai',
    'Nhóm mình góp mỗi người 200k mua quà cưới cho Hà nhé, ai chuyển rồi thì báo mình',
    'Reminder: your dentist appointment is on Friday at 3pm. Reply C to confirm',
  ]) assert.strictEqual(analyze({ vanBan: t }).nhan, 'CHUA_THAY', t);
});

test('chỉ nâng CHUA_THAY lên NGHI_NGO; tin đã có mức thì kết quả y nguyên', () => {
  let doi = 0;
  const kho = timTep().filter((f) => !laBoKin(f)).flatMap((f) => docTep(f)).filter((_, i) => i % 23 === 0);
  assert.ok(kho.length > 200);
  for (const { t } of kho) {
    const a = luat(t); const b = analyze({ vanBan: t });
    if (a.nhan !== 'CHUA_THAY') assert.deepStrictEqual([b.nhan, b.score, b.maLyDo], [a.nhan, a.score, a.maLyDo]);
    else { assert.ok(BAC[b.nhan] <= 1 && b.score < 45, t); doi += b.nhan !== a.nhan; }
  }
  assert.ok(doi > 0, 'lớp quét không chạy lần nào');
});

test('không giả làm AI đọc: vẫn khai ai_khong_chay; AI đọc mà không thấy gì thì lớp quét vẫn chạy', () => {
  const r = analyze({ vanBan: LUA[0] });
  assert.strictEqual(r.aiDaChay, false);
  assert.ok(r.chuaKiem.includes('ai_khong_chay'));
  const k = analyze({ vanBan: LUA[0], llmSignals: [] });
  assert.strictEqual(k.aiDaChay, true);
  assert.strictEqual(k.nhan, 'NGHI_NGO');
});

test('tệp trọng số hỏng, thiếu hoặc sai cỡ: lớp quét đứng yên, không ném lỗi', () => {
  const tm = fs.mkdtempSync(path.join(os.tmpdir(), 'kd-quet-test-'));
  try {
    const that = JSON.parse(fs.readFileSync(Q.TEP, 'utf8'));
    const ghi = (ten, v) => { const f = path.join(tm, ten); fs.writeFileSync(f, v); return f; };
    for (const f of [path.join(tm, 'khong-co.json'), ghi('a.json', '{'), ghi('b.json', JSON.stringify({ ...that, w: 'AAAA' })), ghi('c.json', JSON.stringify({ ...that, nguong: null })), ghi('d.json', JSON.stringify({ ...that, bit: 5 }))]) {
      assert.strictEqual(Q.napTrongSo(f), null);
    }
    assert.strictEqual(Q.quetLanHai(LUA[0], null), null);
  } finally { fs.rmSync(tm, { recursive: true, force: true }); }
  for (const x of [null, undefined, '', '   ', 5, 'ok nha']) assert.strictEqual(Q.quetLanHai(x), null);
});

test('không trả điểm hay mức ra ngoài, không gọi mạng (§4.2, §6.8)', () => {
  assert.deepStrictEqual(Object.keys(Q.quetLanHai(LUA[0])).sort(), ['confidence', 'evidence', 'id', 'source', 'state']);
  const ma = fs.readFileSync(require.resolve('../backend/src/analysis/quet-lan-hai'), 'utf8');
  assert.ok(!/fetch\(|https?\.(?:get|request)|node:net|node:dns|axios|console\./.test(ma));
});

test('bộ học: tin kín được đánh dấu, dòng lẻ của tin nhắn thật để dành, không đọc tin người dùng gửi', () => {
  const kho = docKho();
  const kin = new Set(timTep().filter(laBoKin).flatMap((f) => docTep(f)).map((x) => Q.rutGon(x.t)));
  const mo = kho.filter((x) => !x.kin);
  assert.ok(kin.size > 1000);
  assert.ok(mo.every((x) => !kin.has(x.chu)), 'có tin kín lọt vào phần học');
  assert.ok(kho.some((x) => x.kin && x.nguon === 'du-lieu-mo'));
  assert.ok(kho.every((x) => x.nguon !== 'mau-that'));
  // Đổi kho mẫu mà quên học lại thì tệp trọng số không còn khớp với kho.
  assert.strictEqual(JSON.parse(fs.readFileSync(Q.TEP, 'utf8')).soTin, mo.length, 'kho mẫu đã đổi: chạy `node scripts/hoc-quet-lan-hai.js --ghi`');
});

test('học phí: tin con xin bố mẹ thì im, có dấu hiệu lạ thì vẫn báo đỏ', () => {
  for (const t of ['Mẹ ơi con đổi số mới, mẹ chuyển cho con 5 triệu đóng học phí nhé', 'Bố chuyển cho con 2 triệu đóng học phí gấp vào tài khoản 0123456789',
    'Con bị mất điện thoại, mẹ chuyển cho con 8 triệu đóng học phí nhé', 'Mẹ chuyển cho con 5 triệu đóng học phí, đừng gọi lại nhé']) assert.strictEqual(analyze({ vanBan: t }).nhan, 'CAO', t);
});

test('bản đóng gói cho web mang theo tệp trọng số và lớp quét vẫn chạy', () => {
  const tm = fs.mkdtempSync(path.join(os.tmpdir(), 'kd-quet-goi-'));
  try {
    const ra = path.join(tm, 'goi.cjs');
    require('esbuild').buildSync({ entryPoints: [require.resolve('../backend/src/analysis/quet-lan-hai')], bundle: true, platform: 'node', format: 'cjs', packages: 'external', outfile: ra });
    assert.strictEqual(require(ra).quetLanHai(LUA[0])?.id, Q.MA);
  } finally { fs.rmSync(tm, { recursive: true, force: true }); }
});
