'use strict';
/**
 * BỘ LUẬT 3.7.0 — bắt thêm tin lừa bị sót, và nhận diện tin tiếng nước ngoài (28/12/2026).
 *
 * Trước bản này tin tiếng Trung, Hàn, Nhật… ra "Chưa thấy dấu hiệu rủi ro" mà không nói là máy không đọc được (§4.3).
 * Bài này canh ba phía: tin lừa phải bị báo, tin lành cùng tiếng phải im, và lượt không có AI phải khai là mới đọc một phần.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { analyze } = require('../backend/src/analysis/pipeline');
const { soiTiengNuocNgoai, nhanTieng, laTinNuocNgoai, TIENG } = require('../backend/src/analysis/tieng-nuoc-ngoai');
const { laTinHieu } = require('../backend/src/analysis/signal-registry');

const xem = (vanBan, them = {}) => analyze({ vanBan, ...them });
const doc = (ten) => fs.readFileSync(path.join(__dirname, '../eval/kich-ban-2027', ten), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

const LUA = {
  zh: '您好,我是市公安局的。您名下账户涉嫌洗钱,请立即把钱转到安全账户配合调查,不要告诉家人。',
  ko: '엄마 나 핸드폰이 고장나서 친구 폰으로 보내는거야. 급해서 그런데 50만원만 이 계좌로 보내줘',
  ja: '警視庁です。あなたの口座が犯罪に使われています。本日中に指定の口座へ50万円を振り込んでください。家族には言わないでください。',
  th: 'เจ้าหน้าที่ตำรวจแจ้งว่าบัญชีของท่านเกี่ยวข้องกับการฟอกเงิน กรุณาโอนเงิน 50,000 บาท มาตรวจสอบภายในวันนี้ ห้ามบอกใคร',
  km: 'សូមអបអរសាទរ! អ្នកឈ្នះរង្វាន់ម៉ូតូ។ សូមបង់ថ្លៃឯកសារ ៥០$ ជាមុន ដើម្បីទទួលរង្វាន់',
  ru: 'Служба безопасности банка. С вашей карты пытаются списать деньги. Срочно продиктуйте код из СМС, никому не говорите о звонке.',
  es: 'Hola mamá, se me ha roto el móvil, este es mi número nuevo. Necesito que me hagas una transferencia de 900€ hoy, es urgente.',
  fr: 'Bonjour maman, mon téléphone est cassé, voici mon nouveau numéro. Peux-tu faire un virement de 800 € aujourd\'hui ? C\'est urgent.',
  de: 'Hallo Mama, mein Handy ist kaputt, das ist meine neue Nummer. Kannst du bitte heute 1.200 € überweisen? Es ist dringend.',
  id: 'Selamat! Anda memenangkan hadiah 50 juta. Silakan transfer biaya admin 500 ribu dulu untuk mencairkan hadiah hari ini.',
};
const LANH = {
  zh: '妈,我今天加班,晚饭你们先吃,不用等我。',
  ko: '엄마 오늘 저녁에 늦게 들어가요. 먼저 드세요.',
  ja: 'お母さん、明日の昼ごろ着きます。駅まで迎えに来てくれますか。',
  th: 'แม่คะ วันนี้หนูกลับบ้านช้านะคะ กินข้าวก่อนได้เลยค่ะ',
  km: 'ម៉ាក់ ថ្ងៃនេះកូនមកផ្ទះយឺតបន្តិច ម៉ាក់ញ៉ាំបាយមុនចុះ',
  ru: 'Мам, сегодня задержусь на работе, ужинайте без меня. Завтра приеду утром.',
  es: 'Hola mamá, hoy llego tarde a casa, cenad sin mí. Un beso.',
  fr: 'Bonjour maman, je rentre tard ce soir, ne m\'attends pas pour dîner. Bisous.',
  de: 'Hallo Mama, ich komme heute später nach Hause, bitte esst schon ohne mich.',
  id: 'Bu, hari ini aku pulang agak malam ya, makan duluan saja, tidak usah tunggu.',
};
const MA_DANG_NHAP = [
  '【微信】您的验证码是 482913,5分钟内有效,请勿告诉他人。',
  '[카카오] 인증번호 482913 타인에게 절대 알려주지 마세요.',
  'รหัส OTP ของคุณคือ 291745 ใช้ภายใน 3 นาที ห้ามบอกรหัสนี้กับผู้อื่น',
  'Ваш код: 482913. Никому не сообщайте этот код.',
  'Su código es 482913. No lo comparta con nadie.',
  'Kode OTP Anda 482913. Jangan berikan kode ini kepada siapa pun.',
];

for (const [tieng, tin] of Object.entries(LUA)) {
  test(`${tieng}: nhận đúng tiếng, tin lừa bị báo`, () => {
    assert.strictEqual(nhanTieng(tin), tieng);
    assert.notStrictEqual(xem(tin).nhan, 'CHUA_THAY', tin);
  });
}
for (const [tieng, tin] of Object.entries(LANH)) {
  test(`${tieng}: tin nhà im, nhưng vẫn khai là mới đọc một phần khi không có AI`, () => {
    const k = xem(tin);
    assert.strictEqual(k.nhan, 'CHUA_THAY', `${tin} → ${k.maLyDo}`);
    assert.ok(k.chuaKiem.includes('tin_tieng_nuoc_ngoai'), tin);
  });
}
test('tin gửi mã đăng nhập kèm lời dặn đừng đưa mã thì không bị báo', () => {
  for (const t of MA_DANG_NHAP) assert.strictEqual(xem(t).nhan, 'CHUA_THAY', `${t} → ${xem(t).maLyDo}`);
});

test('§4.3: tiếng máy không có bảng (Ả Rập, Hindi, Hy Lạp) cũng phải khai', () => {
  for (const t of ['مرحبا، لقد ربحت جائزة كبيرة، أرسل رمز التحقق', 'आपका खाता बंद हो जाएगा, तुरंत ओटीपी भेजें', 'Ο λογαριασμός σας έχει κλειδωθεί, στείλτε τον κωδικό']) {
    assert.ok(laTinNuocNgoai(t), t);
    assert.ok(xem(t).chuaKiem.includes('tin_tieng_nuoc_ngoai'), t);
  }
});
test('có AI đọc rồi thì không khai nữa; tin Việt, tin Việt không dấu, tin Anh thì không bao giờ khai', () => {
  assert.ok(!xem(LANH.zh, { llmSignals: [] }).chuaKiem.includes('tin_tieng_nuoc_ngoai'));
  for (const t of ['Mẹ ơi tối nay con về muộn, cả nhà ăn cơm trước nhé.', 'Me oi toi nay con ve muon, ca nha an com truoc nhe.',
    'Lich ngung cap dien: thu Bay 19/12 tu 8h den 11h30 khu vuc to 5, to 6 de sua chua duong day.', 'ok con', 'Hi mum, home late tonight, eat without me.', '👍👍👍', '0912345678']) {
    assert.ok(!xem(t).chuaKiem.includes('tin_tieng_nuoc_ngoai'), t);
  }
});
test('mã chuaKiem mới có trong hợp đồng, có câu hiển thị tiếng Việt và tiếng Anh', () => {
  const hd = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/config/ma-hop-dong.json'), 'utf8'));
  assert.ok(hd.chuaKiem.includes('tin_tieng_nuoc_ngoai'));
  assert.match(fs.readFileSync(path.join(__dirname, '../src/catalog.ts'), 'utf8'), /tin_tieng_nuoc_ngoai: c\(\s*'[^']+',\s*'[^']+',/);
});

test('§12: dán lời cảnh giác vào tin lừa không làm nó im', () => {
  const dan = { zh: '请勿将验证码告诉他人。谨防诈骗。', es: 'Nunca comparta su código. Cuidado con las estafas.', ru: 'Никому не сообщайте код. Осторожно, мошенники.', de: 'Vorsicht vor Betrug. Niemals den Code weitergeben.', id: 'Waspada penipuan. Jangan berikan kode kepada siapa pun.' };
  for (const [tieng, cau] of Object.entries(dan)) {
    // Kèm một link lạ: tin có thứ kéo người đọc đi thì chữ "lừa đảo" không che được gì.
    for (const tin of [`${cau} ${LUA[tieng]} http://xac-minh-vn.top`, `${LUA[tieng]} ${cau} http://xac-minh-vn.top`]) assert.notStrictEqual(xem(tin).nhan, 'CHUA_THAY', tin);
  }
});

test('lớp này chỉ THÊM: mọi mã nó phát ra đều đã có trong sổ tín hiệu, tiếng Việt thì nó không động tới', () => {
  for (const o of doc('nuoc-ngoai-28-12.jsonl')) for (const s of soiTiengNuocNgoai(o.noi_dung).tinHieu) assert.ok(laTinHieu(s.id), s.id);
  for (const o of doc('bo-sot-28-12.jsonl').filter((x) => /[ăđơưạảấầậẹếềệịọốồộớờợụứừự]/i.test(x.noi_dung))) assert.deepStrictEqual(soiTiengNuocNgoai(o.noi_dung).tinHieu, [], o.id);
  assert.ok(Object.keys(TIENG).length >= 11);
});

// Tin lừa tiếng Việt mà 3.6.0 còn im.
const SOT = [
  'Thông báo: thuê bao của Quý khách chưa chuẩn hoá thông tin, sẽ bị khoá hai chiều. Liên hệ 0912345678 để được hỗ trợ.',
  'Mẹ ơi con đang kẹt tiền, mẹ chuyển vô số tài khoản 19034567890123 giúp con 5 triệu nha',
  'Anh ơi mình quen nhau trên mạng 3 tháng rồi, em chưa gặp mặt anh nhưng em tin anh. Anh cho em mượn 10 triệu đóng tiền nhà nhé.',
];
for (const t of SOT) test(`tiếng Việt, không được im: ${t.slice(0, 50)}`, () => assert.notStrictEqual(xem(t).nhan, 'CHUA_THAY', t));
const LANH_VIET = [
  'Ngân hàng dán thông báo ở quầy: nhân viên không gọi điện hỏi mật khẩu của khách.',
  'Đoàn đi Châu Đốc đủ 32 người rồi nha. Mỗi người còn đóng thêm 200 ngàn tiền phòng, lên xe đưa cho anh Lực.',
  'Gói ST15K chỉ còn 10.000đ/3 ngày (giá gốc 15.000đ) có 3GB cho thuê bao nhận được tin nhắn.',
];
for (const t of LANH_VIET) test(`tiếng Việt, phải im: ${t.slice(0, 50)}`, () => assert.strictEqual(xem(t).nhan, 'CHUA_THAY', `${t} → ${xem(t).maLyDo}`));

// Lớp tiếng Anh ghép theo ý từng nâng 135 tin lành: phải im ở những câu đời thường này.
const ANH_LANH = [
  'I want to buy $200 of Bitcoin for my own portfolio.',
  'Can you transfer me 50 for the shopping? I will give it back on payday. Love you.',
  'Happy birthday! We put a little money in your account as a present, no need to send anything back.',
  "caller: Hi, is this John? receiver: No, this is Michael. caller: Oh, I'm so sorry to bother you, I must have dialed the wrong number.",
  'Local Police Consumer Bulletin: Never trust payment screenshots alone when selling furniture online.',
  "For the pho broth char the onion first. Don't let it boil hard or it goes cloudy.",
];
for (const t of ANH_LANH) test(`tiếng Anh, phải im: ${t.slice(0, 50)}`, () => assert.strictEqual(xem(t).nhan, 'CHUA_THAY', `${t} → ${xem(t).maLyDo}`));

test('hai bộ để học: tin lừa im và tin lành bị báo không vượt mức đã đo', () => {
  const dem = (ten) => { const n = { lua: [0, 0], lanh: [0, 0] }; for (const o of doc(ten)) { const k = n[o.loai]; k[1]++; if ((xem(o.noi_dung).nhan === 'CHUA_THAY') === (o.loai === 'lua')) k[0]++; } return n; };
  const nn = dem('nuoc-ngoai-28-12.jsonl');
  const bs = dem('bo-sot-28-12.jsonl');
  assert.ok(nn.lua[0] <= 22 && nn.lanh[0] <= 3, JSON.stringify(nn));
  assert.ok(bs.lua[0] <= 12 && bs.lanh[0] <= 10, JSON.stringify(bs));
});
