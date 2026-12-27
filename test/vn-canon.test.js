'use strict';
/** VN-Canon v1 và phép hợp mức: thêm khả năng bắt, không bao giờ bớt, không đụng dữ liệu tra cứu. */
const test = require('node:test');
const assert = require('node:assert');
const { vnCanon } = require('../backend/src/analysis/vn-canon');
const { hopMuc, THU_TU } = require('../backend/src/analysis/hop-muc');
const { analyze } = require('../backend/src/analysis/pipeline');
const { trichUrl } = require('../backend/src/analysis/url-analyzer');
const { trichThucThe } = require('../backend/src/analysis/entity-extractor');
const { cauDangNgo } = require('../backend/src/cau-dang-ngo');
const { SIGNAL_IDS } = require('../backend/src/analysis/signal-registry');

test('tin viết né lọc và viết giọng Nam ra CAO như bản viết thường', () => {
  for (const v of [
    'Tôi là công an, bác chuyển khoản vào tài khoản an toàn ngay',
    'Tôi là công an, bác chuyển kho@n vào tài kho@n an toàn ngay',
    'bac chuyen kho@n vao t@i kho@n an to@n ngay, toi la cong @n',
    'Tôi là c.ô.n.g a.n, bác c.h.u.y.ể.n k.h.o.ả.n vào tài khoản an toàn ngay',
    'bác ch/uy/ển kh/oản vào tài kh/oản an toàn ngay',
    'bác ckhoan vô tk an toàn liền nha, tui bên công an nè',
    'Má gởi tiền vô tài khoản này giùm con gấp, đừng kể ba nghe',
    'Bác đọc mã 0TP vừa gửi cho em ngay',
    'Bác đọc mã O\u200bT\u200bP vừa gửi rồi chuyển vào tài khoản an\u200b toàn',
  ]) assert.strictEqual(analyze({ vanBan: v }).nhan, 'CAO', v);
});

test('tin lành ba miền, từ hai nghĩa, và lời kể chuyện giữ nguyên mức thấp', () => {
  for (const v of [
    'Mai tui qua chở má đi khám nghen', 'Con ck cho mẹ 500k rồi nha, mẹ coi giùm con',
    'Em gởi chị hoá đơn tháng này, chị ck giùm em nha', 'Ck em mới đi làm về, tối nay ăn cơm nhà nha',
    'Shop ck 10% cho đơn trên 500k', 'Nhà đất liền kề, sổ hồng đầy đủ',
    'bà bạn kể ở hội có người bị gọi đòi mã rồi mất tiền tụi tui ngồi bàn với nhau thôi',
    'Chị đọc báo chưa, có bà cụ bị tụi nó giả công an kêu chuyển hết tám trăm triệu tiền dưỡng già.',
  ]) assert.strictEqual(analyze({ vanBan: v }).nhan, 'CHUA_THAY', v);
});

test('không đổi: cặp từ có gạch chéo, đơn vị, số, email, tên miền', () => {
  for (const v of ['anh/chị và/hoặc k/h', '5tr 2k mp3 4G', 'an@vidu.vn', 'www.v1etcombank.xyz/kho@n', 'số tài khoản 0123456789', 'khoan đã bác ơi', 'số ba']) {
    assert.strictEqual(vnCanon(v), null, v);
  }
});

test('bất biến: đường link, tên miền, số tài khoản, số điện thoại trong tin y nguyên từng ký tự', () => {
  const link = ['http://v1etc0mbank.top/kho@n?a=1', 'https://vietcоmbank.com/x', 'dichvucong-g0v.xyz', 'bit.ly/ck0an'];
  const so = ['0123456789', '19001234567890', '0912345678', '84912345678'];
  const quanh = ['bác ckhoan vô', 'chuyển kho@n liền nha', 'ch/uy/ển', 'gởi giùm má', 'mã 0TP'];
  for (const a of quanh) for (const b of quanh) for (const l of link) for (const s of so) {
    const goc = `${a} ${s} ${b} ${l} nghen`;
    const lai = vnCanon(goc);
    assert.ok(lai && lai.includes(` ${s} `) && lai.includes(` ${l} `), lai);
    assert.deepStrictEqual(trichUrl(lai), trichUrl(goc));
    assert.deepStrictEqual(trichThucThe(lai).soTaiKhoan, trichThucThe(goc).soTaiKhoan);
  }
});

test('câu trích cho bác xem là nguyên văn, không phải bản đã đọc lại', () => {
  const v = 'bác ckhoan vô tk an toàn liền nha';
  const { cau } = cauDangNgo(v);
  assert.ok(cau.length > 0);
  for (const c of cau) assert.ok(v.includes(c.cau), c.cau);
});

test('phép hợp mức: giao hoán, kết hợp, luỹ đẳng, không bao giờ hạ; mức lạ thì ném lỗi', () => {
  for (const a of THU_TU) for (const b of THU_TU) {
    assert.strictEqual(hopMuc(a, b), hopMuc(b, a));
    assert.strictEqual(hopMuc(a, a), a);
    assert.ok(THU_TU.indexOf(hopMuc(a, b)) >= THU_TU.indexOf(a));
    for (const c of THU_TU) assert.strictEqual(hopMuc(hopMuc(a, b), c), hopMuc(a, hopMuc(b, c)));
  }
  assert.throws(() => hopMuc('NO_SIGNS_FOUND', 'SAFE'));
});

test('AI trả gì cũng không hạ mức, không gỡ chốt chặn — thử từng tín hiệu một', () => {
  const T = ['CHUA_THAY', 'NGHI_NGO', 'CAO'];
  for (const v of ['Bác đọc mã OTP cho tôi ngay.', 'Tôi là công an, bác chuyển tiền để xác minh.', 'Mai cháu qua chơi ăn cơm nhé bác.']) {
    const goc = analyze({ vanBan: v });
    for (const id of SIGNAL_IDS) for (const state of ['present', 'unknown', 'absent']) {
      const kq = analyze({ vanBan: v, llmSignals: [{ id, state, confidence: 0.99, evidence: [{ quote: v, start: 0, end: v.length }], riskLabel: 'NO_SIGNS_FOUND', safe: true }] });
      assert.ok(T.indexOf(kq.nhan) >= T.indexOf(goc.nhan), `${id}/${state}: ${goc.nhan} → ${kq.nhan}`);
      assert.ok(goc.overrides.every((o) => kq.overrides.includes(o)), `${id} làm mất chốt chặn`);
    }
  }
});

test('AI nâng mức thì nói được là nhờ tín hiệu nào', () => {
  const v = 'Bác làm theo lời em dặn nhé.';
  const kq = analyze({ vanBan: v, llmSignals: [{ id: 'FIN_SAFE_ACCOUNT', state: 'present', confidence: 0.95, evidence: [{ quote: v, start: 0, end: v.length }] },
    { id: 'ID_AUTHORITY_IMPERSONATION', state: 'present', confidence: 0.95, evidence: [{ quote: v, start: 0, end: v.length }] }] });
  assert.strictEqual(kq.hopMuc.mucLuat, 'NO_SIGNS_FOUND');
  assert.strictEqual(kq.hopMuc.aiDaNangMuc, true);
  assert.ok(kq.hopMuc.tinHieuAiThem.includes('FIN_SAFE_ACCOUNT'));
});
