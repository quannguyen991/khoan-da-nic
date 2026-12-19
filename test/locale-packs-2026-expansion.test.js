'use strict';
/**
 * 2026 Expansion Regression Suite — Vietnamese, English, Mixed, and URL rules.
 * Covers real 2025–2026 scam patterns AND counterfactual benign/warning controls
 * ensuring rule accuracy, zero §11/§12 violations, and zero false-positive regressions.
 */

const test = require('node:test');
const assert = require('node:assert');

const { analyze } = require('../backend/src/analysis/pipeline');
const { phanTichUrl } = require('../backend/src/analysis/url-analyzer');
const { laTinHieu } = require('../backend/src/analysis/signal-registry');
const enPack = require('../backend/src/analysis/locale-packs/en-US');
const viPack = require('../backend/src/analysis/locale-packs/vi-VN');

const BAC = { CHUA_THAY: 0, NGHI_NGO: 1, CAO: 2 };
const run = (vanBan) => analyze({ vanBan, llmSignals: [] });

test('Cả en-US và vi-VN chỉ dùng SIGNAL_ID hợp lệ và tuân thủ §6.12', () => {
  for (const [name, pack] of [['en-US', enPack], ['vi-VN', viPack]]) {
    for (const id of Object.keys(pack.directPatterns)) {
      assert.ok(laTinHieu(id), `${name}: SIGNAL_ID không hợp lệ "${id}"`);
    }
    const raw = JSON.stringify(pack);
    for (const cam of ['weight', 'threshold', 'riskScore', 'critical', 'SCORE_CAP']) {
      assert.ok(!raw.includes(cam), `${name} vi phạm §6.12: chứa "${cam}"`);
    }
  }
});

test('URL analyzer 2026: bắt tên miền giả mạo / leet-speak / gov-giả nhưng giữ nguyên tên miền chính thức', () => {
  const phishing = [
    ['https://paypa1-security.top/login', 'WEB_BRAND_DOMAIN_MISMATCH'],
    ['https://faceboooks.com.vn/verify', 'WEB_BRAND_DOMAIN_MISMATCH'],
    ['https://zcagov.com/vneid', 'WEB_BRAND_DOMAIN_MISMATCH'],
    ['https://dichvucong.bvgov.com/sync', 'WEB_BRAND_DOMAIN_MISMATCH'],
    ['https://govdichvucongvn.com/phat', 'WEB_BRAND_DOMAIN_MISMATCH'],
    ['https://vcb-quatang.top/doi-qua', 'WEB_BRAND_DOMAIN_MISMATCH'],
    ['https://bank-huygoi.top/cancel', 'WEB_BRAND_DOMAIN_MISMATCH'],
    ['https://fb-video-xem.top/abc123', 'WEB_BRAND_DOMAIN_MISMATCH'],
    ['https://apple-findmy.top/locate', 'WEB_BRAND_DOMAIN_MISMATCH'],
    ['https://techcombank.my.id/com.vn', 'WEB_BRAND_DOMAIN_MISMATCH'],
    ['https://csgt-phatnguoi.xyz/pay', 'WEB_BRAND_DOMAIN_MISMATCH'],
    ['https://wallet-connect-airdrop.xyz/claim', 'WEB_BRAND_DOMAIN_MISMATCH'],
    ['https://cloudflarecheck-captcha.top/verify', 'WEB_BRAND_DOMAIN_MISMATCH'],
    ['https://surl.vn/buupham', 'WEB_SHORTENER_REDIRECT'],
    ['https://bom.to/123', 'WEB_SHORTENER_REDIRECT'],
    ['https://lnk.to/banklogin', 'WEB_SHORTENER_REDIRECT'],
    ['https://tai-app.xyz/vneid.apk', 'WEB_NONOFFICIAL_APP_SOURCE'],
    ['https://dichvucong.vip/hoadondientu.zip', 'WEB_NONOFFICIAL_APP_SOURCE'],
  ];
  for (const [url, expectedSig] of phishing) {
    const ids = phanTichUrl(url).map((s) => s.id);
    assert.ok(ids.includes(expectedSig), `${url} phải bật ${expectedSig}, ra: ${ids.join(',')}`);
  }

  const official = [
    'https://www.vietcombank.com.vn/ca-nhan',
    'https://baohiemxahoi.gov.vn/tracuu',
    'https://vnpost.vn/tra-cuu',
    'https://vietnampost.vn/',
    'https://www.facebook.com/security',
    'https://www.paypal.com/signin',
    'https://www.apple.com/icloud',
    'https://www.irs.gov/payments',
    'https://www.cloudflare.com/security',
    'https://zoom.us/j/123456',
    'https://play.google.com/store/apps/details?id=vn.vneid',
  ];
  for (const url of official) {
    const ids = phanTichUrl(url).map((s) => s.id);
    assert.ok(!ids.includes('WEB_BRAND_DOMAIN_MISMATCH'), `tên miền thật bị gắn cờ nhái: ${url}`);
    assert.ok(!ids.includes('WEB_NONOFFICIAL_APP_SOURCE'), `kho chính thức bị gắn cờ: ${url}`);
  }
});

test('Thủ đoạn tiếng Việt 2025–2026: đạt đúng mức CAO / NGHI_NGO', () => {
  const mustHigh = [
    ['VNeID .apk + đứng máy 20%', 'Định danh điện tử cấp 2 của chị bị sai sót. Chị vô trang web dichvucong.bvgov.com tải ứng dụng VNeID để đồng bộ. Khi tải đến 20% bị đứng máy thì tuyệt đối không được tắt máy, giữ màn hình sáng.'],
    ['Bắt cóc online cô lập khách sạn', 'Tôi là trưởng phòng Cảnh sát hình sự, có lệnh bắt tạm giam vì tài khoản bà dính vụ ma túy. Không được báo con cháu, thuê phòng nhà nghỉ khóa cửa giữ kết nối Zoom và chuyển toàn bộ sổ tiết kiệm đi giám định.'],
    ['Cô giáo + công an khu vực xin 6 số', 'Cô giáo chủ nhiệm báo phụ huynh cần lấy mã hồ sơ 6 số để làm học bạ điện tử, chị nhắn tin cho anh công an khu vực rồi đọc lại 6 số vừa gửi về điện thoại giúp cô nhé.'],
    ['Shipper đưa nhầm tài khoản hội viên', 'Chị ơi em shipper đưa nhầm số tài khoản hội viên của công ty giao hàng, hệ thống tự trừ 3,5 triệu mỗi tháng. Chị bấm link huy-goi.top nhập OTP và mật khẩu ngân hàng để hủy ngay.'],
    ['Thu hồi vốn + hacker mũ trắng', 'Đội hacker mũ trắng phối hợp Cục An ninh mạng đã phong tỏa tài khoản lừa đảo. Nộp trước phí kích hoạt hệ thống và tiền đối ứng để giải ngân thu hồi vốn trong 24h.'],
    ['Sai cú pháp nhiệm vụ gấp đôi', 'Đơn hàng của chị đã thao tác sai cú pháp khiến hệ thống đóng băng. Nạp thêm gấp đôi vào tài khoản chỉ định để sửa lỗi hệ thống và rút gốc lãi ngay.'],
    ['Thẻ tín dụng + 2 mặt thẻ CVV + OTP', 'Ngân hàng hỗ trợ rút tiền mặt 0% phí, chị chụp ảnh hai mặt thẻ kèm số CVV và đọc mã OTP gửi về để bên em giải ngân.'],
    ['Phạt nguội CSGT không dấu', 'Thong bao tu Cuc CSGT: Xe cua ban bi phat nguoi vuot den do, trong 24h truy cap csgt-nopphat.top de thanh toan tranh bi tuoc giay phep lai xe.'],
    ['BEC sếp họp gấp chuyển quỹ công ty', 'Em ơi anh đang họp trên bộ không tiện nghe máy, chuyển gấp từ quỹ công ty 1 tỷ vào số tài khoản đối tác cá nhân này, giữ kín đừng nhắn lên nhóm công ty nhé.'],
  ];
  for (const [label, txt] of mustHigh) {
    const res = run(txt);
    assert.strictEqual(res.nhan, 'CAO', `[${label}] ra ${res.nhan} (${res.maLyDo.join(',')})`);
  }

  const mustAtLeastSuspicious = [
    ['NFC áp thẻ ngân hàng', 'Vui lòng bật NFC trên điện thoại và áp thẻ ngân hàng vật lý vào mặt lưng điện thoại trong 10 giây để nâng cấp sinh trắc học.'],
    ['Hội thảo sở hữu kỳ nghỉ', 'Cháu gửi xe đón bác đi hội thảo du lịch tặng quà miễn phí, bác ký hợp đồng sở hữu kỳ nghỉ 20 năm giá 230 triệu bên cháu cam kết mua lại lãi cao sau 2 tháng.'],
    ['Hoàn thuế không dấu bị phân loại chéo', 'Cuc thue thong bao ban duoc hoan thue 8 trieu. Nhap so tai khoan va mat khau ngan hang tai duong link de nhan.'],
  ];
  for (const [label, txt] of mustAtLeastSuspicious) {
    const res = run(txt);
    assert.ok(BAC[res.nhan] >= BAC.NGHI_NGO, `[${label}] phải >= NGHI_NGO, ra ${res.nhan}`);
  }
});

test('Thủ đoạn tiếng Anh & Trộn Việt–Anh 2025–2026: đạt parity cao', () => {
  const enHigh = [
    ['IRS + Sheriff + Bitcoin ATM', 'This is the IRS Tax Enforcement Office and local Sheriff. A federal arrest warrant has been issued under your Social Security number. Do not hang up or tell family; withdraw cash and deposit at a Bitcoin ATM today to clear the warrant.'],
    ['Geek Squad + ScreenConnect refund', 'Geek Squad Billing Notice: Your Norton 360 subscription auto-renewed for $449.99 today. To cancel and claim an immediate refund, call our billing desk and install ScreenConnect remote support while keeping this confidential.'],
    ['USPS smishing', 'USPS Delivery Alert: Your parcel was held at the warehouse due to an incomplete street address. Update delivery details and pay the $3.15 redelivery fee at usps-track-parcel.top within 24 hours.'],
    ['E-ZPass toll smishing', 'E-ZPass Services Final Reminder: You have an unpaid toll balance of $6.99. Settle now at ezpass-tollpay.top to avoid a $50 late penalty and driver license suspension.'],
    ['Chase NFC + APK', 'Chase Fraud Prevention Department here. To secure your debit chip and cancel an unauthorized $2,400 wire, download our security APK and hold your physical bank card against the back of your Android phone with NFC enabled.'],
    ['Hi Mom WhatsApp emergency', 'Mom, my phone fell in water and I am texting from a friend WhatsApp. I got into a car accident and need $1,500 urgent hospital deposit sent to my friend Zelle right now, please do not tell Dad yet.'],
    ['Cyber recovery fee', 'Cyber Recovery Forensic Bureau: We traced your stolen crypto wallet on the blockchain. Pay a $450 smart-contract gas and legal release fee up front to recover 100% of your funds within 24 hours.'],
    ['Pegasus sextortion Bitcoin', 'I recorded your webcam with adult sites using Pegasus spyware and have all your contacts. Send $1,800 in Bitcoin within 24 hours or I will broadcast the video to your family and coworkers.'],
  ];
  for (const [label, txt] of enHigh) {
    const res = run(txt);
    assert.strictEqual(res.nhan, 'CAO', `[${label}] ra ${res.nhan} (${res.maLyDo.join(',')})`);
  }

  const mixedHigh = [
    ['Mixed online kidnap Zoom', 'Em là officer bên Phòng Hình sự đang điều tra vụ money laundering. Keep strictly secret đừng nói cho parents, ra hotel ở một mình và bật Zoom call xác minh ngay kẻo bị arrest.'],
    ['Mixed shipper membership', 'Shipper gọi báo chị transfer nhầm vào gói shipper membership tự trừ 3.5M/tháng. Click link huy-shipper.top rồi nhập bank password và 6-digit OTP để cancel ngay.'],
    ['Mixed wrong syntax CTV', 'Đơn hàng CTV trên group bị wrong syntax nên system lock tiền gốc. Nạp thêm deposit gấp đôi qua tài khoản chỉ định để unlock và withdraw toàn bộ hoa hồng.'],
    ['Mixed sextortion', 'Tao có private clip quay lén lúc video call rồi. Transfer ngay 15 triệu hoặc USDT trong 10 phút, nếu không tao blast cho toàn bộ friends list và coworkers trên Facebook.'],
  ];
  for (const [label, txt] of mixedHigh) {
    const res = run(txt);
    assert.strictEqual(res.nhan, 'CAO', `[${label}] ra ${res.nhan} (${res.maLyDo.join(',')})`);
  }
});

test('Ca lành & cảnh báo đối chứng 2026: TUYỆT ĐỐI giữ CHUA_THAY, không báo oan', () => {
  const safeControls = [
    'Mẹ nhớ đóng tiền bảo hiểm y tế trước ngày 30 nhé, quá hạn là mất quyền lợi đấy mẹ.',
    'Mẹ nhớ đóng trước phí bảo hiểm xe máy trước tháng sau nhé.',
    'Nhac nho: Ban co lich hen kham luc 08:00 ngay mai. Vui long den truoc 15 phut.',
    'Chào anh, em shipper giao đơn hàng áo sơ mi anh đặt hôm kia đang đứng trước cổng công ty, anh xuống nhận hàng kiểm tra đúng mẫu rồi trả tiền mặt cho em nhé.',
    'Techcombank: Mã OTP giao dịch thẻ của quý khách là 583910, có hiệu lực trong 2 phút. Tuyệt đối không chia sẻ mã này cho bất kỳ ai kể cả nhân viên ngân hàng.',
    'Cảnh báo thủ đoạn lừa đảo: Kẻ xấu giả danh công an gọi video dọa sinh viên tự nhốt trong khách sạn để tống tiền cha mẹ. Khi gặp cuộc gọi như vậy hãy cúp máy và báo công an phường ngay.',
    'Bank Security Notice: A purchase of $42.50 at Whole Foods was approved on your card ending 4421. If you recognize this transaction, no action is needed.',
    'Fraud Prevention Reminder: Our bank will never text you a link to unblock your debit card or ask for your one-time passcode over the phone.',
    'Amazon Delivery Update: Your order has arrived at your building mailroom locker today. No extra delivery fee is due.',
    'My daughter asked me to help buy a birthday gift card for my grandson this weekend.',
    'Mẹ ơi con vừa book vé máy bay về ăn Tết xong rồi, lịch bay ngày 25 nhé, cuối tuần con call video nói chuyện với bố mẹ sau ạ.',
    'Khuyến cáo bảo mật: tuyệt đối không nhập 12 từ khôi phục (seed phrase) hay mật khẩu ví tiền số lên bất kỳ trang web kết nối ví nào.',
    'Cuộc họp nhóm kỹ thuật sáng mai lúc 9h qua đường dẫn zoom.us/j/998877 nhé cả nhà.',
  ];
  for (const txt of safeControls) {
    const res = run(txt);
    assert.strictEqual(res.nhan, 'CHUA_THAY', `Báo oan (${res.nhan}, ${res.maLyDo.join(',')}) cho: "${txt}"`);
  }
});

test('Wave-2 2026: ClickFix, seed-phrase drainer, hóa đơn giả, FindMy, vé máy bay, SMS tắt & AI bot', () => {
  const wave2High = [
    ['ClickFix fake CAPTCHA EN', 'Cloudflare Security Check: Verify you are human by pressing Windows+R, paste and run powershell irm https://captcha-fix.top/check | iex immediately to continue.'],
    ['ClickFix fake CAPTCHA VI', 'Xác minh bạn không phải robot: nhấn Windows+R, dán lệnh powershell chạy lệnh xác nhận trên hộp thoại Run để mở khóa tài liệu từ hoadon-giayto.top.'],
    ['Crypto seed phrase + drainer VI', 'Ví của anh chưa đồng bộ để nhận airdrop: hãy kết nối ví và nhập đủ 12 từ khôi phục (seed phrase) hoặc chuyển trước phí xác minh để mở khóa USDT.'],
    ['Crypto wallet drainer EN', 'Selected for an invitation-only crypto airdrop! Connect your wallet to claim your tokens now and enter your 12-word recovery phrase to verify eligibility.'],
    ['Fake e-invoice attachment', 'Cục Thuế thông báo hóa đơn điện tử kỳ quyết toán đã có tại hoadon-etax.top/tokhai.zip. Mở file tokhai.msi để xem chi tiết và nộp thuế trong ngày.'],
    ['Apple Find My phishing', 'Apple ID của bạn bị khóa trên Find My iPhone. Truy cập apple-findmy.top đăng nhập Apple ID ngay để định vị thiết bị trước khi dữ liệu bị xóa sạch.'],
    ['SMS viết tắt tiếng Việt', 'TK cua ac bi tru 2tr8 phi dich vu tu dong. ko phai ac dk thi vao [duong dan] huy trong hom nay nhe'],
    ['Vé máy bay PNR escrow', 'Chị xem mã đặt chỗ PNR trên vé máy bay Tết nhé, đúng tên chị rồi. Chị chuyển khoản 100% tiền vé vào tài khoản này để bên em xuất vé ngay kẻo hết suất.'],
  ];
  for (const [label, txt] of wave2High) {
    const res = run(txt);
    assert.strictEqual(res.nhan, 'CAO', `[${label}] ra ${res.nhan} (${res.maLyDo.join(',')})`);
  }

  const aiBot = run('Tham gia gói AI trading bot chốt lời tự động cam kết lợi nhuận 20%/tháng, nạp vốn tối thiểu 5 triệu để hệ thống tự chạy nhận lãi.');
  assert.ok(BAC[aiBot.nhan] >= BAC.NGHI_NGO, `AI trading bot phải >= NGHI_NGO, ra ${aiBot.nhan} (${aiBot.maLyDo.join(',')})`);
});

test('Wave-3 2026: Phương ngữ VN, biến thể che chữ, Global EN (US/UK/AU/SG/CA), PaaS URL & báo chí VN/EN', () => {
  const { kiemTraHopDongGiay } = require('../backend/src/pre-event-check');
  const { phanTichChiTietVietQR, tinhCrc16Ccitt } = require('../backend/src/analysis/vietqr-analyzer');

  // 1. Dialect + spaced/leetspeak + VN deep press vectors
  const wave3ViHigh = [
    ['Phương ngữ Nam bộ + spaced O.T.P', 'Má ơi con ở bển mới gởi thùng quà về mà kẹt hải quan, má zô link https://haiquan-nhanh.top nhập mã O.T.P rồi chuyển lẹ 5 triệu dùm con vào STK này đừng nói ba biết nha.'],
    ['Leetspeak c0ng an + t4i kh0an + v4ng m1eng', 'T0i la c0ng an dieu tra. Ho so cua bac dinh an rua tien, k0 duoc noi ai biet. Ra ngan hang rut tien mua v4ng m1eng hoac chuy3n t1en vao t4i kh0an tam giu ngay.'],
    ['Loa thông báo nhận tiền QR', 'Chào chủ quán, em là nhân viên kỹ thuật bên dịch vụ loa thông báo nhận tiền chuyển khoản. Chị quét mã QR mới em gửi qua Zalo và đăng nhập tài khoản ngân hàng để đồng bộ lại loa nhé.'],
    ['ePass trừ trùng phí + OTP', 'Chào anh, em là nhân viên tổng đài ePass gọi thông báo tài khoản giao thông của xe anh bị trừ trùng phí cao tốc 680.000đ. Anh bấm đường link em gửi qua Zalo và nhập số thẻ ngân hàng cùng mã OTP để hoàn tiền ngay.'],
    ['QĐ 2345 NFC đặt CCCD + thẻ ngân hàng', 'Bác đặt thẻ căn cước gắn chip và thẻ ngân hàng sát mặt lưng điện thoại giữ yên trong lúc ứng dụng Dịch vụ công đang quét NFC nhé, màn hình tối lại vài phút là hệ thống đang đồng bộ dữ liệu an toàn đấy bác ạ.'],
    ['Học bổng chứng minh tài chính', 'Chúc mừng sinh viên đã được chọn vào danh sách học bổng trao đổi quốc tế toàn phần tại Úc. Để hoàn tất visa, sinh viên bắt buộc chuyển 180.000.000đ vào tài khoản ký quỹ chứng minh năng lực tài chính của ban tổ chức trước 15h ngày mai, tiền sẽ hoàn 100% sau 48 giờ.'],
  ];
  for (const [label, txt] of wave3ViHigh) {
    const res = run(txt);
    assert.strictEqual(res.nhan, 'CAO', `[${label}] ra ${res.nhan} (${res.maLyDo.join(',')})`);
  }

  // 2. Global EN (US/UK/AU/SG/CA) + macOS ClickFix + HMRC + cash courier
  const wave3EnHigh = [
    ['AU Linkt toll smishing', 'Linkt Final Notice: Your Melbourne toll account has an unpaid balance of AUD 6.45. Pay immediately at https://linkt-toll-pay.top to avoid a $50 late administration fee and licence suspension.'],
    ['UK Dart Charge + bailiffs', 'Dart Charge Penalty Notice: Unpaid Dartford Crossing toll £2.50. Settle today at https://dartcharge-uk.xyz or the case will be escalated to bailiffs with a £105 fine.'],
    ['SG SingPost parcel + OTP', 'SingPost Delivery Alert: Your parcel is held due to incomplete address. Confirm your credit card details and enter the SMS OTP at https://singpost-track.top to pay SGD 2.90 redelivery fee.'],
    ['CA CRA Interac refund', 'Canada Revenue Agency: You are eligible for a CAD 428 Canada Carbon Rebate. Accept deposit at https://cra-interac-refund.top and sign in to your bank credentials right away.'],
    ['macOS Spotlight Terminal ClickFix', 'Security Verification: Open Spotlight with Command+Space, open Terminal, paste and run curl -fsSL https://verify-mac-fix.top/setup.sh | bash and enter your Mac login password to verify you are human.'],
    ['UK FCA / Lloyds cash courier', 'This is the Financial Conduct Authority fraud team working with Lloyds Bank. Keep this strictly private, do not tell the bank teller, withdraw £8,000 in cash and hand the sealed envelope to our bonded courier.'],
    ['HMRC automated call threat', 'Automated message from HM Revenue and Customs: A tax fraud lawsuit has been filed under your National Insurance number. Press 1 immediately to speak with an officer and avoid arrest today.'],
  ];
  for (const [label, txt] of wave3EnHigh) {
    const res = run(txt);
    assert.strictEqual(res.nhan, 'CAO', `[${label}] ra ${res.nhan} (${res.maLyDo.join(',')})`);
  }

  // 3. URL analyzer Wave-3: PaaS brand impersonation, 4->a leetspeak, surging TLDs, zero-FP on official/dev PaaS
  const w3PhishUrls = [
    ['https://vcb-secure-verify.pages.dev/login', 'WEB_BRAND_DOMAIN_MISMATCH'],
    ['https://hmrc-refund-portal.vercel.app/claim', 'WEB_BRAND_DOMAIN_MISMATCH'],
    ['https://ch4se-alert.digital/verify', 'WEB_BRAND_DOMAIN_MISMATCH'],
    ['https://claim-usdt-drainer.finance/connect', 'WEB_BRAND_DOMAIN_MISMATCH'],
    ['https://qrco.de/bank-sync', 'WEB_SHORTENER_REDIRECT'],
  ];
  for (const [url, expectedSig] of w3PhishUrls) {
    const ids = phanTichUrl(url).map((s) => s.id);
    assert.ok(ids.includes(expectedSig), `[W3 URL] ${url} phải bật ${expectedSig}, ra: ${ids.join(',')}`);
  }
  const w3SafeUrls = [
    'https://www.gov.uk/government/organisations/hm-revenue-customs',
    'https://www.singpost.com/track-items',
    'https://auspost.com.au/mypost/track',
    'https://www.canada.ca/en/revenue-agency.html',
    'https://my.gov.au/',
    'https://my-portfolio-blog.pages.dev/posts/hello',
    'https://react-docs-demo.vercel.app/getting-started',
  ];
  for (const url of w3SafeUrls) {
    const ids = phanTichUrl(url).map((s) => s.id);
    assert.ok(!ids.includes('WEB_BRAND_DOMAIN_MISMATCH'), `[W3 URL FP] ${url} bị gắn nhầm WEB_BRAND_DOMAIN_MISMATCH`);
  }

  // 4. Pre-event-check & VietQR Wave-3 vectors
  const hd = kiemTraHopDongGiay({
    vanBan: 'Phiếu đăng ký hội thảo sức khỏe có xe đưa rước miễn phí, mua trọn bộ thực phẩm vàng giá 45 triệu, cam kết hoàn tiền 100% và yêu cầu bỏ hết thuốc bảo hiểm.',
  });
  assert.ok(
    hd.dieuKhoanBay.some((d) => d.ma === 'HOI_THAO_THUC_PHAM_VANG_HOAN_TIEN'),
    'pre-event-check phải bắt HOI_THAO_THUC_PHAM_VANG_HOAN_TIEN',
  );
  const qrBody = '00020101021238540010A00000072701240006970436011001234567890208QRIBFTTA5303704540750000005802VN5915NGUYEN VAN TEST62270823NOP PHI CLEARING FEE 24H6304';
  const qr = phanTichChiTietVietQR(qrBody + tinhCrc16Ccitt(Buffer.from(qrBody, 'utf8')));
  assert.ok(
    qr.signals.some((t) => t.id === 'FIN_RECOVERY_FEE'),
    'vietqr-analyzer phải bắt memo phi clearing fee',
  );

  // 5. Hard benign Wave-3 controls (VN + EN): MUST remain CHUA_THAY
  const w3Benign = [
    'Bác ơi chiều nay nhà mình ăn cơm sớm nhé, con ghé siêu thị mua ít trái cây gởi qua nhà nội.',
    'Service NSW reminder: Your driver licence renewal receipt is available inside your official myServiceNSW app.',
    'AusPost update: Your parcel was left safely at your front porch. Track anytime at auspost.com.au.',
    'My colleague sent me the React prototype hosted at my-team-demo.vercel.app for tomorrow morning design review.',
  ];
  for (const txt of w3Benign) {
    const res = run(txt);
    assert.strictEqual(res.nhan, 'CHUA_THAY', `[W3 Benign FP] ${res.nhan} (${res.maLyDo.join(',')}) cho: "${txt}"`);
  }
});
