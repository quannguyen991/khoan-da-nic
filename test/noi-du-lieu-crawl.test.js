'use strict';
/**
 * NỐI DỮ LIỆU CRAWL VÀO ĐƯỜNG PHÂN TÍCH CHÍNH — 19/12/2026, luật 1.6.13.
 *
 * Mọi câu ở đây do người viết test SOẠN, theo HÌNH DẠNG của lỗi đo được trên `eval/du-lieu-mo/`
 * — không chép tin nào từ bộ đo đó. Bộ đo phải giữ được vai trò bài kiểm tra độc lập.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const { analyze } = require('../backend/src/analysis/pipeline');
const { traMienLua, thongKeMienLua } = require('../backend/src/detect/mien-lua-da-biet');
const { ALLOWLIST_MAC_DINH, laAllowlist } = require('../backend/src/detect/blocklist-bloom');

const GOC = path.join(__dirname, '..');

// ── ① Tin OTP giao dịch của chính ngân hàng KHÔNG được lên CAO ─────────────────────────
for (const tin of [
  'Quy khach dang thuc hien Chuyen tien nhanh 247 den TK Nguoi nhan: TRAN THI C So tien: 2,000,000 VND Ma OTP: 551204 hieu luc 3 phut',
  'Quy khach dang thuc hien Chuyen tien den TK Nguoi nhan: [NAME] So tien: [MONEY] Ma OTP: 993012 hieu luc [TIME]',
  'Quy khach dang thuc hien Nap tien dien thoai Nguoi nhan: [NUMBER] So tien: [MONEY] Ma OTP: 120044 hieu luc [TIME]',
  'Tai khoan vien thong cua Quy khach sap het. Soan UT10 gui 900 de duoc ung truoc 10.000d cuoc goi.',
]) {
  test(`tin giao dịch/nhà mạng thật không lên CAO: ${tin.slice(0, 60)}…`, () => {
    const kq = analyze({ vanBan: tin });
    assert.notStrictEqual(kq.nhan, 'CAO', `${kq.nhan} ${kq.maLyDo.join(',')}`);
    assert.ok(!kq.maLyDo.includes('OFF_ADVANCE_FEE'), 'đọc nhầm "den TK … nhan" thành "để … nhận"');
    assert.ok(!kq.maLyDo.includes('CRED_OTP_SHARE'), 'đọc nhầm "Nguoi nhan … Ma OTP" thành "nhắn mã OTP"');
  });
}

// ── ② Câu lừa thật cùng họ VẪN lên CAO (sửa ranh giới không được làm mất tín hiệu) ─────
for (const tin of [
  'Chi chuyen them 3 trieu de rut toan bo tien ve tai khoan nhe',
  'Bác nạp thêm 2 triệu để kích hoạt tài khoản nhận thưởng',
  'Bac nhan ma OTP vua gui cho chau de chau huy giao dich giup bac',
  'Bac ung truoc 2 trieu phi ho so thi ben em moi giai ngan khoan vay',
]) {
  test(`câu lừa vẫn bị bắt sau sửa ranh giới: ${tin.slice(0, 50)}…`, () => {
    const kq = analyze({ vanBan: tin });
    assert.strictEqual(kq.nhan, 'CAO', `${kq.nhan} ${kq.maLyDo.join(',')}`);
  });
}

// ── ③ Tên miền lừa đảo đã biết: máy chủ phải tra được, và có sàn NGHI_NGO ──────────────
test('máy chủ nạp đủ danh sách tên miền crawl + SMS thật', () => {
  const tk = thongKeMienLua();
  assert.ok(tk.crawl >= 9000, `crawl ${tk.crawl}`);
  assert.ok(tk.crawlNenTang >= 1000, `nền tảng ${tk.crawlNenTang}`);
  assert.ok(tk.smsThat >= 100, `sms thật ${tk.smsThat}`);
});

test('tên miền trong danh sách crawl → khớp, kể cả subdomain của nó', () => {
  const crawl = JSON.parse(fs.readFileSync(path.join(GOC, 'backend/data/phishing-domains-crawled.json'), 'utf8'));
  const d = crawl.domains.find((x) => !laAllowlist(x));
  assert.strictEqual(traMienLua(d).khop, true);
  assert.strictEqual(traMienLua(`https://login.${d}/xac-minh`).khop, true);
});

test('chỉ có mỗi đường link tới tên miền đã biết là lừa → ít nhất NGHI_NGO, không bao giờ CHUA_THAY', () => {
  const sms = JSON.parse(fs.readFileSync(path.join(GOC, 'backend/data/phishing-domains-sms-that.json'), 'utf8'));
  for (const d of sms.domains.slice(0, 40)) {
    const kq = analyze({ vanBan: `Xem chi tiet tai https://${d}` });
    assert.notStrictEqual(kq.nhan, 'CHUA_THAY', `${d} → ${kq.nhan}`);
    assert.ok(kq.maLyDo.includes('WEB_BRAND_DOMAIN_MISMATCH'), `${d} thiếu mã lý do`);
  }
});

test('§4.6 — allowlist không bao giờ bị coi là tên miền lừa', () => {
  for (const d of ALLOWLIST_MAC_DINH) {
    assert.strictEqual(traMienLua(d).khop, false, d);
    assert.strictEqual(traMienLua(`https://www.${d}/`).khop, false, d);
  }
  const kq = analyze({ vanBan: 'Tra cuu tai https://vietcombank.com.vn' });
  assert.strictEqual(kq.nhan, 'CHUA_THAY');
});

test('§4.2 — sàn tên miền chỉ NÂNG: tin đã CAO vẫn CAO', () => {
  const kq = analyze({ vanBan: 'Tai khoan cua ban bi khoa. Dang nhap https://bidv.cc va doc ma OTP cho nhan vien de mo khoa' });
  assert.strictEqual(kq.nhan, 'CAO');
});

// ── ④ Vệ sinh danh sách tên miền trích từ SMS thật ─────────────────────────────────────
test('phishing-domains-sms-that.json: không allowlist, không link rút gọn, không gốc nền tảng, không ccSLD trơn', () => {
  const sms = JSON.parse(fs.readFileSync(path.join(GOC, 'backend/data/phishing-domains-sms-that.json'), 'utf8'));
  const { RUT_GON } = require('../backend/src/analysis/url-analyzer');
  assert.ok(sms.canhBaoDoLuong && /du-lieu-mo/.test(sms.canhBaoDoLuong), 'phải ghi rõ rò rỉ đo lường');
  for (const d of sms.domains) {
    assert.ok(!laAllowlist(d), `allowlist: ${d}`);
    assert.ok(!RUT_GON.has(d), `rút gọn: ${d}`);
    assert.ok(!/^(?:fb\.me|app\.link|go\.link|blogspot\.[a-z.]+)$/.test(d), `nền tảng: ${d}`);
    assert.ok(!/^(?:com|net|org|co|io|web)\.[a-z]{2}$/.test(d), `ccSLD: ${d}`);
    assert.ok(!/[/?#@\s]/.test(d), `không phải tên miền: ${d}`);
    assert.ok(!/(?:0|\+84)\d{9}/.test(d), `lộ số điện thoại: ${d}`);
  }
  // Tên miền thương hiệu thật bị kho tiếng Anh nhắc tới KHÔNG được vào DNS blocklist.
  for (const that of ['orange.co.uk', 'gloworld.com', 'mtnnow.com', 'olx.com', 'vietcombank.vn', 'techcombank.vn']) {
    assert.ok(!sms.domains.includes(that), `tên miền thật lọt vào: ${that}`);
  }
});
