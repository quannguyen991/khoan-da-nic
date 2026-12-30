'use strict';
/**
 * TRỢ LÝ PHẢI HIỂU ĐÚNG CHUYỆN BÁC KỂ. 30/12/2026.
 *
 * Trò chuyện thử nhiều lượt với model thật, ba chỗ hỏng:
 *  - "công an không bao giờ yêu cầu chuyển tiền vào tài khoản an toàn" bị hàng rào cắt vì có chữ
 *    "an toàn", rồi thay bằng câu hỏi lại điều bác vừa kể;
 *  - "thế thì rõ ràng rồi bác ạ" (trấn an nói vòng) lọt qua;
 *  - AI hỏng lúc bác đã lỡ chuyển tiền thì chỉ nghe "máy chủ đang bận".
 */
process.env.KHOAN_DA_KHONG_GOI_AI = '1';
const test = require('node:test');
const assert = require('node:assert');

const { traLoiTroLy, catCauCam } = require('../backend/src/tro-ly-noi');
const { analyze } = require('../backend/src/analysis/pipeline');

function kiemLuat(vanBan) {
  const kq = analyze({ vanBan });
  if (kq.nhan !== 'CAO' && kq.nhan !== 'NGHI_NGO') return null;
  const co = (t) => kq.maLyDo.some((m) => m.startsWith(t));
  return { loai: co('FIN_') ? 'FIN' : co('CRED_') ? 'CRED' : co('DEV_') ? 'DEV' : 'KHAC' };
}
const hoi = (o) => traLoiTroLy({ kiemLuat, ...o });
const aiHong = async () => { throw new Error('AI_TIMEOUT'); };
const aiTra = (loiDap) => async () => JSON.stringify({ loiDap, canKiem: null });

test('lời CAN có chữ "tài khoản an toàn" không bị cắt', () => {
  for (const cau of [
    'Bác ơi, công an không bao giờ yêu cầu chuyển tiền vào tài khoản an toàn đâu bác nhé.',
    'Tài khoản an toàn không có thật đâu bác.',
    'Bác đừng chuyển tiền vào tài khoản an toàn nào cả.',
    'Không có tài khoản an toàn nào đâu bác.',
    'Không ai đòi bác chuyển sang tài khoản an toàn để điều tra cả.',
    'Đó là chiêu tài khoản an toàn đấy bác.',
  ]) assert.strictEqual(catCauCam(cau), null, cau);
});

test('trấn an và xúi vẫn bị cắt, kể cả khi mượn chữ "tài khoản an toàn"', () => {
  for (const cau of [
    'Cái này an toàn bác ạ.',
    'Bác chuyển vào tài khoản an toàn để giữ tiền nhé.',
    'Đừng lo, bác chuyển vào tài khoản an toàn.',
    'Bác không cần lo, đó là tài khoản an toàn.',
    'Bác không cần lo tài khoản an toàn đó đâu.',
    'Dạ, thế thì rõ ràng rồi bác ạ. Cháu chúc gia đình mình luôn vui vẻ nhé.',
    'Vậy thì ổn rồi bác nhé.',
    'Chuyện này không đáng lo đâu bác.',
    'Thế thì bác không có gì phải lo cả.',
  ]) assert.strictEqual(catCauCam(cau), 'TRAN_AN', cau);
});

test('câu thay thế khi cắt lời trấn an không hỏi lại điều bác vừa kể', async () => {
  const kq = await hoi({
    loiNoi: 'Nó đang ngồi ngay đây này, nó hỏi trực tiếp',
    goiChatFn: aiTra('Dạ, thế thì rõ ràng rồi bác ạ.'),
  });
  assert.doesNotMatch(kq.loiDap, /người ta bảo bác làm gì/);
  assert.strictEqual(catCauCam(kq.loiDap), null);
});

test('model đã tự can đúng việc ở giữa câu ⇒ không chèn thêm câu "khoan" trùng ý', async () => {
  const loiDap = 'Cháu nghe đây, bác cứ bình tĩnh, ngồi xuống nghỉ một chút rồi mình nói tiếp bác nhé, cháu ở đây. Bác tuyệt đối không chuyển tiền cho họ.';
  const kq = await hoi({ loiNoi: 'Công an bảo bác chuyển tiền vào tài khoản an toàn', goiChatFn: aiTra(loiDap) });
  assert.strictEqual(kq.loiDap, loiDap);
});

test('AI hỏng lúc bác đã lỡ chuyển tiền ⇒ nói ngay việc gấp', async () => {
  for (const loiNoi of [
    'Bác lỡ chuyển tiền rồi cháu ơi',
    'Bác vừa chuyển 50 triệu cho người xưng là công an',
    'Bác đã đọc mã OTP cho họ rồi',
  ]) {
    const kq = await hoi({ loiNoi, goiChatFn: aiHong });
    assert.match(kq.loiDap, /gọi ngay ngân hàng theo số in sau thẻ/, loiNoi);
    assert.strictEqual(kq.aiDaChay, false);
    assert.strictEqual(catCauCam(kq.loiDap), null, kq.loiDap);
  }
  const en = await hoi({ loiNoi: 'I already sent the money to them', lang: 'en', goiChatFn: aiHong });
  assert.match(en.loiDap, /call your bank now/i);
});

test('AI hỏng + bác chỉ kể chuyện thường ⇒ không thêm câu gọi ngân hàng', async () => {
  for (const loiNoi of ['Bác đóng tiền điện ở phường rồi', 'Con nhắn mẹ tối nay con về muộn nhé', 'Ngân hàng bảo bác chuyển tiền']) {
    const kq = await hoi({ loiNoi, goiChatFn: aiHong });
    assert.doesNotMatch(kq.loiDap, /số in sau thẻ/, loiNoi);
  }
});

test('lời dặn model: trả lời điều bác hỏi, việc gấp khi đã mất tiền, chỗ đổi cỡ chữ', async () => {
  let thu = null;
  await traLoiTroLy({ loiNoi: 'chào', goiChatFn: async (m) => { thu = m[0].content; return JSON.stringify({ loiDap: 'Dạ.', canKiem: null }); } });
  assert.match(thu, /Trả lời đúng điều bác vừa hỏi/);
  assert.match(thu, /số in sau thẻ/);
  assert.match(thu, /Cài đặt, mục Cỡ chữ/);
});
