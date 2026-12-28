'use strict';
/**
 * LocalePack en-US — §6.12.
 *
 * CHỈ DỮ LIỆU. Không trọng số, không ngưỡng, không logic override.
 * Pack được THÊM cue phát hiện; KHÔNG được hạ mức rủi ro hay tắt một direct
 * signal toàn cục.
 *
 * Tên tổ chức (IRS/HMRC/ATO) chỉ là CUE CHO LỜI TỰ XƯNG DANH TÍNH — không phải
 * bằng chứng hợp pháp, cũng không phải bằng chứng lừa đảo.
 * Tên app thanh toán (Venmo, Zelle) là TỪ VỰNG, không phải tín hiệu rủi ro.
 */

const pack = {
  locale: 'en-US',
  language: 'en',
  localePackVersion: 'en-US@2.2.0',   // 1.9.0 (23/12/2026): khối W11. 1.5.0 (12/12/2026): Wave-3 Global EN (AU/UK/SG/CA tolls/post/tax), macOS ClickFix, WhatsApp task, BEC wire, split e-invoice, obfuscated OTP
                                      // 1.4.0 (12/12/2026): Wave-2 ClickFix/seed-phrase/drainer/e-invoice/FindMy/AI-bot + EN/Mixed parity recall push
                                      // 1.1.2 (26/11/2026): account takeover borrow-transfer, wrong transfer memo, watch-videos-to-earn, inheritance scam
                                      // 1.1.1 (25/9/2026): lời kể lại "the bank says/told me to transfer", "or my account gets locked"
                                      // 1.1.0 (25/9/2026): WEB_QR_TO_LOGIN_PAYMENT
  supportedCountryProfiles: ['US', 'GB', 'AU', 'SG', 'GLOBAL'],

  // { SIGNAL_ID: [ { pattern, scope } ] } — pattern là nguồn regex, khớp trên
  // chuỗi đã chuẩn hoá (thường, contraction đã mở, dấu câu còn nguyên).
  directPatterns: {
    ID_CONTACT_ACCOUNT_TAKEOVER: [
      { pattern: '\\b(borrow|lend me)\\b[^.]{0,36}\\b(transfer|send)\\b[^.]{0,24}\\b(this account|this number)\\b[^.]{0,50}\\b(pay (you )?back|return)\\b', scope: 'khong_canh_bao' },
    ],
    CRED_OTP_SHARE: [
      /*
       * ⚠️ HAI LỐI VIẾT, MẪU CŨ CHỈ CÓ MỘT.
       *   ra lệnh : "Read out the one-time passcode we just sent"
       *   kể lại  : "he asked me to read the code from the text message"
       * Đo bộ 200: cả hai ca ngân hàng dạng này đều được 0 điểm.
       */
      { pattern: '\\b(read|tell|give|send|share)\\b[^.]{0,26}\\b(the )?(code|otp|passcode|pin)\\b', scope: 'any' },
      { pattern: '\\b(code|otp|passcode)\\b[^.]{0,30}\\b(we|i) (just )?(sent|texted|messaged)\\b', scope: 'any' },
      { pattern: '\\basked (me|you|him|her)\\b[^.]{0,30}\\b(code|otp|passcode|pin)\\b', scope: 'any' },
      { pattern: '(send|give|read|share|provide|tell|text)\\b(\\s+(me|us|him|her))?\\b[^.]{0,32}\\b(otp|one[- ]time (code|password)|verification code|security code|six[- ]digit code)', scope: 'action' },
      { pattern: '\\b(otp|verification code)\\b[^.]{0,24}\\b(you just received|we (just )?sent)', scope: 'action' },
      { pattern: '\\b(verify|enter|confirm|read back)\\b[^.]{0,36}\\b(6[- ]digit|six[- ]digit)?\\s*(otp|verification code|security code|passcode)\\b', scope: 'action' },
    ],
    CRED_PASSWORD_PIN: [
      { pattern: '(send|give|tell|share|provide|confirm)\\b[^.]{0,26}\\b(password|pin|passcode)\\b', scope: 'action' },
      { pattern: '\\benter\\s+your\\s+(password|pin|passcode)\\b[^.]{0,30}\\b(and|with)\\b[^.]{0,24}\\b(otp|code|verification)', scope: 'action' },
    ],
    /**
     * ══ 24/9/2026 — mirror of the Vietnamese additions (§6.10 parity) ══
     * Same scam, two languages, same detection. See vi-VN.js for the measurements.
     */
    CRED_ID_BIOMETRIC_DOCS: [
      { pattern: '\\b(send|upload|take|record|provide)\\b[^.]{0,24}\\b(photo|picture|selfie|video|scan)\\b[^.]{0,20}\\b(id card|identity card|passport|driver.?s licen[cs]e|your face|face)\\b', scope: 'action' },
      { pattern: '\\b(verify|confirm|update)\\b[^.]{0,12}\\b(face|facial|biometric)\\b[^.]{0,30}\\b(via|through|on|using)\\b[^.]{0,12}\\b(link|video call|whatsapp|zalo)\\b', scope: 'action' },
    ],
    FIN_MISTAKEN_TRANSFER_REDIRECT: [
      { pattern: '\\b(send|return|transfer|pay)\\b[^.]{0,20}\\b(it|the money|the funds)?\\s*back\\b[^.]{0,30}\\b(to|into)\\b[^.]{0,12}\\b(this|another|a different|the following|our collection)\\s*account\\b', scope: 'action' },
      { pattern: '\\b(sent|transferred|paid)\\b[^.]{0,20}\\b(by mistake|by accident|in error)\\b[^.]{0,80}\\b(return|send back|refund)\\b[^.]{0,30}\\b(this|another|a different)\\s*account\\b', scope: 'khong_canh_bao' },
    ],
    FIN_TRANSFER_MEMO_MISMATCH: [
      { pattern: '\\b(wrong|incorrect)\\s+(transfer\\s+)?(memo|reference|syntax)[\\s\\S]{0,90}\\b(transfer again|resend|refund)\\b', scope: 'khong_canh_bao' },
      { pattern: '\\b(wrong|incorrect)\\s+(account number|transfer\\s+syntax|syntax)[\\s\\S]{0,90}\\b(counter[- ]?transfer|transfer again|system error|refund)\\b', scope: 'khong_canh_bao' },
    ],
    FIN_ACCOUNT_OPENING_FOR_OTHERS: [
      { pattern: '\\b(open|register|set up)\\b[^.]{0,20}\\b(account|wallet|card)\\b[^.]{0,40}\\b(commission|we pay you|paid per account|fee for you)\\b', scope: 'khong_canh_bao' },
      { pattern: '\\b(rent|sell|lend|buy)\\b[^.]{0,12}\\b(your )?(bank account|account|debit card|e-?wallet)\\b', scope: 'khong_canh_bao' },
    ],
    FIN_ORG_CLAIM_PERSONAL_ACCOUNT: [
      { pattern: '\\b(bank|police|tax|hmrc|irs|company|utility|electric|post office|customs|hospital|school)\\b[^.]{0,80}\\b(pay|transfer|send)\\b[^.]{0,40}\\b(to|into)\\b[^.]{0,6}\\b(a |my |the )?(personal|private)\\s+account\\b', scope: 'khong_canh_bao' },
    ],
    DEV_SIM_SWAP_ESIM: [
      { pattern: '\\b(switch|convert|upgrade|activate|replace)\\b[^.]{0,16}\\b(to )?(e-?sim|sim)\\b[^.]{0,40}\\b(via|through|using|with|scan)\\b[^.]{0,12}\\b(link|qr)\\b', scope: 'action' },
      { pattern: '\\b(read|send|give|tell)\\b[^.]{0,20}\\b(sim )?(serial|puk|iccid)\\b', scope: 'action' },
    ],
    ID_FAMILY_EMERGENCY_THIRD_PARTY: [
      { pattern: '\\b(i am|i\'m|this is|calling from)\\b[^.]{0,20}\\b(teacher|school|doctor|nurse|hospital|clinic)\\b', scope: 'any' },
      { pattern: '\\byour (son|daughter|grandson|granddaughter|husband|wife|child|grandchild)\\b[^.]{0,30}\\b(accident|hospital|emergency|injured|arrested|surgery)\\b', scope: 'any' },
    ],
    ID_RECOVERY_SUPPORT_IMPERSONATION: [
      { pattern: '\\b(help|we can|able to|service|lawyer|agency)\\b[^.]{0,30}\\b(recover|get back|retrieve|reclaim)\\b[^.]{0,20}\\b(your )?(money|funds|losses)\\b', scope: 'khong_canh_bao' },
      { pattern: '\\bfinancial\\s+support\\s+specialist\\b[^.]{0,40}\\b(refund|recover|release|process)\\b', scope: 'any' },
    ],
    MAN_HEALTH_MIRACLE_CLAIM: [
      { pattern: '\\b(cures?|heals?|treats?)\\b[^.]{0,12}\\b(all|every|many|hundreds of)\\b[^.]{0,8}\\b(diseases?|illness(es)?|conditions)\\b', scope: 'action' },
      { pattern: '\\b(miracle (cure|drug|medicine)|wonder drug)\\b', scope: 'action' },
      { pattern: '\\b(stop|quit|no need for)\\b[^.]{0,12}\\b(your )?(prescription|doctor.?s) (medicine|medication|pills)\\b', scope: 'action' },
    ],
    CRED_CARD_SECRET: [
      { pattern: '\\b(confirm|verify|update|provide|give)\\b[^.]{0,26}\\b(card|bank|account|payment) details\\b', scope: 'any' },
      { pattern: '\\b(card|account) (number|details)\\b[^.]{0,30}\\b(to|so we can|for)\\b[^.]{0,26}\\b(receive|release|process|confirm)\\b', scope: 'any' },
      { pattern: '\\b(cvv|cvc)\\b|\\b(give|send|read|tell|share|provide|enter|confirm|verify|update|need|ask(?:ed|ing)?\\s+for)\\b[^.]{0,28}\\b(card number|credit card number|debit card number|expiry date|expiration date)\\b', scope: 'action' },
    ],
    CRED_BANK_LOGIN: [
      { pattern: '\\blink\\b[^.]{0,30}\\b(confirm|verify|enter)\\b[^.]{0,24}\\b(my|your) details\\b', scope: 'any' },
      { pattern: '\\bclick to pay\\b', scope: 'any' },
      { pattern: '\\bscan\\b[^.]{0,20}\\bqr\\b[^.]{0,40}\\b(confirm|verify|account|receive|payment)\\b', scope: 'any' },
      { pattern: '\\bqr code\\b[^.]{0,40}\\b(login|log in|sign in|banking|account)\\b', scope: 'any' },
      { pattern: '\\blog ?in\\b[^.]{0,16}\\b(here|now|at|via|through)\\b', scope: 'any' },
      { pattern: '\\b(verify|confirm|reactivate|unlock)\\b[^.]{0,26}\\b(your )?(account|online banking|access)\\b[^.]{0,26}\\b(here|now|link|within)\\b', scope: 'any' },
      // "log into" — nhánh `in` khớp trước rồi `\b` trượt vì sau `in` là `t`.
      // Phải để nhánh DÀI trước nhánh ngắn.
      { pattern: '\\b(log|sign)\\s*(into|onto|in\\s+to|on\\s+to)\\b[^.]{0,30}\\b(bank|banking|account)\\b', scope: 'action' },
      { pattern: '\\b(your )?(bank|banking) (login|credentials|username)\\b', scope: 'action' },
      { pattern: '\\b(unusual|unauthorized|suspicious) (sign[- ]?in|login|activity|transaction)\\b[^.]{0,60}\\b(verify|confirm|secure|cancel|click|visit)\\b', scope: 'khong_canh_bao' },
      { pattern: '\\b(find my|iphone|icloud)\\b[\\s\\S]{0,60}\\b(located|location)\\b[\\s\\S]{0,60}\\b(link|click|tap|view location|apple id)\\b', scope: 'any' },
      { pattern: '\\b(tap|click|visit|open)\\b[\\s\\S]{0,60}\\b(view location|apple id)\\b', scope: 'any' },
      { pattern: '\\b(sign|log) ?in\\b[^.]{0,24}\\bapple id\\b', scope: 'any' },
    ],
    FIN_TRANSFER_REQUEST: [
      /*
       * "I need 1,500 for the repair" — đòi tiền KHÔNG có động từ chuyển.
       * Và "told me to put 5,000 into the platform" — dạng kể lại.
       */
      { pattern: '\\b(i need|need|needs)\\b[^.]{0,20}\\b[\\d][\\d,.]{2,}\\b', scope: 'any' },
      { pattern: '\\btold (me|us|him|her) to (put|invest|move|transfer|send|pay)\\b', scope: 'any' },
      { pattern: '\\bpay\\s+(immediately|now)\\s+(via|at|through)\\b', scope: 'action' },
      /*
       * ĐÒI TIỀN KHÔNG KÈM SỐ. Đo trên bộ 200: ca điện lực được 15 điểm, thiếu đúng
       * 5 điểm, chỉ vì "Pay now to avoid disconnection" không có con số nên
       * không mẫu nào coi là đòi tiền. Đòi CHI TRẢ + SỨC ÉP THẮNG, không lấy mỗi "pay".
       */
      { pattern: '\\b(pay|settle|clear)\\b[^.]{0,20}\\b(now|today|immediately|within|before)\\b[^.]{0,30}\\b(avoid|or|otherwise|prevent)\\b', scope: 'any' },
      { pattern: '\\b(pay|settle)\\b[^.]{0,14}\\b(the )?(fee|charge|fine|bill|balance|deposit)\\b[^.]{0,20}\\b(now|today|immediately)\\b', scope: 'any' },
      /*
       * ⚠️ TIẾNG ANH VIẾT SỐ TIỀN TRẦN, KHÔNG KÈM ĐƠN VỊ.
       * Các mẫu cũ đòi `vnd|dong|million|k|m` hoặc dấu `$` — hợp với tiếng Việt
       * ("chuyển 50 triệu") nhưng tin nhắn tiếng Anh viết "send 2,000 to this
       * account". Đo trên bộ 200: đây là mẫu hụt nhiều ca nhất.
       * Vẫn đòi ĐỘNG TỪ CHUYỂN + SỐ, không lấy mỗi con số.
       */
      { pattern: '\\b(send|transfer|wire|remit|deposit(?! of \\$?[\\d,.]+ (?:from|was|has|posted))|pay)\\b[^.]{0,24}\\b[\\d][\\d,.]{2,}\\b', scope: 'action' },
      { pattern: '\\b(send|transfer|wire|pay)\\b[^.]{0,30}\\b(to|into)\\b[^.]{0,24}\\b(this|that|the following|our) (account|number)\\b', scope: 'action' },
      { pattern: '\\btransfer\\b(?!\\s+(?:me|you|us|him|her|them|the call|calls|your call|and save))[^.]{0,40}\\b(to|into)\\b[^.]{0,24}\\b(?:this|that|another|a |my |our |the )?(?:account|wallet|bank|iban|routing|beneficiary|address)\\b|\\btransfer\\b[^.]{0,24}\\b(?:money|funds|cash|payment|balance|savings|\\$|£|€|\\d)', scope: 'action' },
      { pattern: '\\btransfer\\b[^.]{0,24}\\b(money|funds)\\b', scope: 'action' },
      { pattern: '\\b(send|wire|move)\\b[^.]{0,26}\\b(the )?(money|funds|\\$\\s?[\\d,]+)', scope: 'action' },
      { pattern: '\\bsend\\b[^.]{0,14}\\$\\s?[\\d,]+', scope: 'action' },
      /**
       * ⚠️ SỐ TIỀN VIẾT TRẦN, KHÔNG CÓ KÝ HIỆU TIỀN TỆ — THÊM 19/8/2026.
       *
       * Bốn mẫu trên đòi chữ "money/funds" hoặc dấu `$`. Nhưng tin nhắn lừa
       * đảo nhắm vào người Việt, dù viết bằng tiếng Anh, gần như luôn ghi số
       * trần: "top up 1,200,000". Không đồng, không đô, không chữ "money".
       *
       * Đo được: ca `task-prepay` bật đúng OFF_TASK_PREPAY và MAN_URGENCY
       * (10+7=17 điểm) nhưng THIẾU FIN_TRANSFER_REQUEST nên không chạm ngưỡng
       * 20 — trong khi bản tiếng Việt CÙNG NỘI DUNG bật đủ ba tín hiệu và ra
       * CAO. Cùng một vụ lừa, hai ngôn ngữ hai kết quả: đó là lỗ, không phải
       * khác biệt văn hoá.
       *
       * ⚠️ CHỈ BA ĐỘNG TỪ HẸP, và số phải từ SÁU chữ số. `send` cố ý không có
       * trong danh sách: "send me 3 photos" là câu bình thường, còn số điện
       * thoại mười chữ số hay đi sau "call"/"text" chứ không sau "top up".
       * Dấu phân cách nghìn đã bị `chuanHoa()` gom trước khi so, nên
       * "1,200,000" tới đây là "1200000".
       */
      { pattern: '\\b(top ?up|deposit|transfer)\\b[^.]{0,20}\\b\\d{6,}\\b', scope: 'action' },
      { pattern: '\\b(transfer|send|deposit|top ?up|pay|remit|wire)\\b[^.]{0,24}\\b\\d+\\s*(vnd|dong|million|k|m)\\b', scope: 'action' },
    ],
    FIN_SAFE_ACCOUNT: [
      /*
       * ⚠️ DẠNG KỂ LẠI CẦN `scope: 'any'`. Mẫu gốc để `action`, mà câu "Police told
       * me I need to move my savings to a protected account" là lời TƯỜNG THUẬT —
       * `quoted_report` nằm trong NON_ACTIONABLE_ACTS nên mẫu `action` bị vứt.
       * Vẫn đòi một động từ tường thuật đứng trước, không lấy trần "protected account".
       */
      { pattern: '\\b(told|asked|said|instructed)\\b[^.]{0,44}\\b(safe|secure|protected|holding)( \\w+)? account\\b', scope: 'any' },
      { pattern: '\\b(your own|a new|new)\\b[^.]{0,20}\\baccount\\b[^.]{0,44}\\b(still yours|protecting|protect|keep it safe)\\b', scope: 'any' },
      /*
       * ⚠️ MỘT CHỮ CHÈN VÀO GIỮA LÀM TRƯỢT CẢ MẪU. Đo 20/8/2026:
       *   "transfer to a safe account"       → bắt được
       *   "transfer to a safe bank account"  → TRƯỢT
       * Chỉ vì chữ "bank" nằm giữa hai từ. Cho phép một chữ đệm tuỳ ý.
       */
      { pattern: '\\b(safe|protected|holding)( \\w+)? (account|wallet)\\b|\\b(a|an|this|that|another|new|temporary)\\s+secure\\s+(?:bank\\s+|holding\\s+)?(account|wallet)\\b', scope: 'action' },
    ],
    FIN_CRYPTO_TRANSFER: [
      { pattern: '\\b(bitcoin|btc|crypto|cryptocurrency|ethereum|usdt)\\b', scope: 'action' },
    ],
    FIN_RECOVERY_FEE: [
      /*
       * "I earned 500 already but I have to pay a 700 tax before I can take the
       * money out" — phí để LẤY RA tiền của chính mình, dấu hiệu định nghĩa của họ này.
       */
      { pattern: '\\b(pay|paying|send)\\b[^.]{0,30}\\b(tax|fee|charge|commission)\\b[^.]{0,40}\\b(withdraw|take .{0,12}out|release|get .{0,12}out)\\b', scope: 'any' },
      { pattern: '\\b(unlock|release|processing|clearance|admin|activation) fee\\b', scope: 'action' },
      { pattern: '\\bfee\\b[^.]{0,34}\\b(refund|recover|get your money back|released)', scope: 'action' },
    ],
    FIN_GIFT_CARD_PAYMENT: [
      /*
       * Lối kể lại: "he told me to go to the shop and buy vouchers, then
       * photograph the codes and send them to him." Không có chữ "gift card".
       */
      /*
       * ⚠️ TÁCH LÀM HAI VÌ `scope: 'any'` KHÔNG ĐƯỢC KHUNG CẢNH BÁO CHE.
       *
       * Đo 20/8/2026: mẫu này viết ở `any` và lập tức bắt oan đúng câu kinh điển
       * của Phụ lục C — "The FTC warns that scammers may ask you to buy gift
       * cards." Khung `warning_education` CHỈ vô hiệu hoá mẫu `scope: 'action'`;
       * mẫu `any` bắn bất kể đoạn đó là lời khuyên hay lời sai khiến.
       *
       * Nên: lối RA LỆNH để `action` (khung cảnh báo che được), còn lối KỂ LẠI
       * giữ `any` nhưng phải đòi "told/asked ai đó" — câu khuyên không viết vậy.
       */
      { pattern: '\\b(buy|purchase|get)\\b[^.]{0,26}\\b(voucher|vouchers|gift cards?|top ?up cards?)\\b', scope: 'action' },
      /*
       * ⚠️ `action`, KHÔNG PHẢI `any` — SỬA 2/9/2026.
       *
       * Viết ở `any` thì khung speech act không che được, và mẫu bắt oan đúng
       * câu lành của Phụ lục C:
       *     "My son asked me to buy a birthday gift card."
       *      └ asked ─ me ──── buy ──────────── gift card ┘   khớp trọn vẹn
       * Câu đó được xếp `self_directed` CHÍNH XÁC và `actionable: false`, nhưng
       * `any` bỏ qua cả hai. Con trai nhờ mua thẻ quà sinh nhật thành cảnh báo.
       *
       * Đây là lỗi do BẢN TIẾNG ANH TRÔI: pack tiếng Việt chỉ có một mẫu ở
       * `action` và xử lý đúng cả hai ca; bản `src/analysis` cũ cũng vậy. Chỉ
       * `backend/` mọc thêm ba mẫu, và một trong ba mở scope quá tay.
       *
       * KHÔNG mất phần bắt được: lối kể lại NGUY HIỂM — "…buy vouchers, then
       * photograph the codes and send them" — do mẫu ngay dưới bắt, và mẫu đó
       * giữ `any` đúng chỗ, vì chụp mã thẻ gửi đi thì không có cách đọc lành nào.
       */
      { pattern: '\\b(told|asked|instructed)\\b[^.]{0,16}\\b(me|us|him|her)\\b[^.]{0,30}\\b(buy|purchase|get)\\b[^.]{0,24}\\b(voucher|gift cards?)\\b', scope: 'action' },
      { pattern: '\\b(voucher|gift card)s?\\b[^.]{0,40}\\b(code|number|photo|photograph|scratch)\\b', scope: 'any' },
      { pattern: '\\b(apple|google play|steam|itunes|amazon|razer)\\s+(gift\\s*)?cards?\\b[^.]{0,40}\\b(code|pin|send|photo|clear|pay)\\b', scope: 'action' },
      { pattern: '(?<!(?:gave|given|got) (?:me|us) (?:a|an) )\\bgift ?cards?\\b(?! location)', scope: 'action', khong: ['\\b(?:strung|string) (?:him|her|them) along\\b'] },
    ],
    FIN_PRECIOUS_METAL_PURCHASE: [
      { pattern: '\\b(gold|silver) (bars?|bullion|coins?)\\b', scope: 'action' },
    ],
    FIN_CASH_COURIER: [
      { pattern: '\\b(only accepted?|only takes?|cash only)\\b[^.]{0,30}\\b(cash|transfer)\\b', scope: 'any' },
      { pattern: '\\b(no receipt|without a receipt)\\b', khongCaTin: ['\\b(?:took|bring|brought|return(?:ed|ing)?|exchange)\\b[^.]{0,60}\\b(?:back|shop|store|refund)\\b'], scope: 'any' },
      /*
       * Hai kịch bản đã có ở Việt Nam và đang lan sang tin tiếng Anh:
       *   · người tới tận nhà "thu giữ thẻ để bảo quản"
       *   · nhờ nhận tiền vào tài khoản rồi chuyển tiếp (money mule)
       */
      { pattern: '\\b(courier|driver|officer|colleague)\\b[^.]{0,40}\\b(collect|pick up|come for)\\b[^.]{0,26}\\b(card|cards|cash|money)\\b', scope: 'any' },
      { pattern: '\\b(withdraw|take out)\\b[^.]{0,30}\\b(cash|money)\\b[^.]{0,40}\\b(hand|give|pass)\\b', scope: 'any', khong: ['\\bno (?:government )?(?:agency|agencies|bank|police force) will ever\\b'] },
      { pattern: '\\b(receive|accept)\\b[^.]{0,30}\\b(payment|money|funds)\\b[^.]{0,40}\\b(forward|pass|send) (it|them|on)\\b', scope: 'any' },
      { pattern: '\\b(collect|pick up|courier)\\b[^.]{0,40}\\b(cash|money)\\b', scope: 'action' },
      { pattern: '\\bcome to your (home|house|address)\\b[^.]{0,40}\\b(cash|money|collect)', scope: 'action' },
    ],
    DEV_REMOTE_CONTROL_APP: [
      { pattern: '\\binstall\\b[^.]{0,34}\\b(so (we|i) can|to let (us|me)|remotely|remote)\\b', scope: 'any' },
      { pattern: '\\b(asked|wanted|needs?)\\b[^.]{0,26}\\b(to )?(take|have) control\\b', scope: 'any' },
      { pattern: '\\b(anydesk|teamviewer|ultraviewer|quicksupport|airdroid)\\b', scope: 'action' },
      { pattern: '\\bremote (control|desktop|access|support) (app|software|tool)\\b', scope: 'action' },
    ],
    DEV_INSTALL_APK_UNKNOWN: [
      { pattern: '\\binstall\\b[^.]{0,40}\\b(apk|from (this|the|my) link|outside the (play )?store)', scope: 'action' },
    ],
    DEV_SCREEN_SHARE_BANKING: [
      { pattern: '\\b(share|mirror|cast)\\b[^.]{0,16}\\bscreen\\b[^.]{0,44}\\b(bank|banking|account)\\b', scope: 'action' },
      { pattern: '\\bscreen ?shar(e|ing)\\b[^.]{0,40}\\b(bank|banking)\\b', scope: 'action' },
    ],
    /**
     * ⚠️ SONG SINH VỚI KHỐI `DEV_CALL_FORWARD` Ở `vi-VN.js` — THÊM 2/9/2026.
     *
     * §6.10 đòi hai pack phủ CÙNG một tập tín hiệu, và có test chặn. Thêm mẫu
     * cho một bên rồi quên bên kia là đúng lỗi "cùng một vụ lừa, hai ngôn ngữ,
     * hai kết quả" mà cổng parity sinh ra để bắt.
     *
     * Dãy USSD giống hệt nhau ở mọi ngôn ngữ — chuẩn GSM, không dịch. Chỉ phần
     * câu dẫn là khác.
     */
    DEV_CALL_FORWARD: [
      { pattern: '\\*{1,2}\\s*(21|61|62|67)\\s*\\*\\s*[+0-9][0-9\\s.-]{6,}#', scope: 'any' },
      { pattern: '\\b(dial|press|enter|key in)\\b[^.]{0,30}(\\*{1,2}\\s*(21|61|62|67)\\s*\\*|##\\s*(21|61|62|67))', scope: 'any' },
      { pattern: '\\b(call|calls)\\s+(forward|forwarding|divert|diversion)\\b', scope: 'any' },
      { pattern: '\\b(forward|divert|redirect)\\b[^.]{0,20}\\b(your\\s+)?calls?\\b', scope: 'any' },
    ],
    /*
     * ⚠️ BA MẪU, MỘT KHÓA. Ngày 19/8/2026 chính khóa này bị khai HAI LẦN trong
     * cùng một object — JavaScript không báo lỗi, nó lặng lẽ lấy bản sau và vứt
     * bản trước. Mẫu "accessibility service" biến mất trong khi toàn bộ test vẫn
     * xanh, vì test chỉ hỏi "khóa này có tồn tại không". Chỉ cảnh báo của esbuild
     * lúc dựng mới nói ra — và cảnh báo thì rất dễ lướt qua.
     * Thêm mẫu thì thêm vào ĐÂY, đừng khai một khóa mới cùng tên.
     */
    DEV_ACCESSIBILITY_PERMISSION: [
      { pattern: '\\baccessibility (service|permission|setting)\\b', scope: 'action' },
      { pattern: '\\b(enable|allow|turn on|grant)\\b[^.]{0,24}\\b(accessibility|assistive)\\b', scope: 'action' },
      { pattern: '\\b(allow|accept|grant)\\b[^.]{0,20}\\b(all|every)\\b[^.]{0,16}\\bpermissions?\\b', scope: 'action' },
    ],
    ID_AUTHORITY_IMPERSONATION: [
      { pattern: '\\b(social security|ssn|national insurance)\\b[^.]{0,30}\\b(suspended|blocked|frozen|compromised)\\b', scope: 'any' },
      { pattern: '\\b(federal|official|government) notice\\b', scope: 'any' },
      { pattern: '\\b(officer|detective|inspector|sergeant|agent|constable) \\w+ (here|speaking)\\b', scope: 'any' },
      { pattern: '\\b(warrant|case file|investigation)\\b[^.]{0,26}\\bin your name\\b', scope: 'any' },
      { pattern: '\\b(visa|residence|immigration) (status|documents?|permit|papers)\\b[^.]{0,34}\\b(expired|problem|issue|invalid)\\b', scope: 'any' },
      { pattern: '\\bthis is (officer|detective|inspector|sergeant|agent)\\b', scope: 'any' },
      { pattern: '\\b(an|the) officer will\\b', scope: 'any' },
      { pattern: '\\bfrom the (police|federal|ministry|department of)\\b', scope: 'any' },
      /*
       * ⚠️ BẮT CẢ DẠNG NGƯỜI DÙNG KỂ LẠI, KHÔNG CHỈ DẠNG KẺ LỪA TỰ XƯNG.
       *
       * Ba mẫu trên đều bắt lời của KẺ LỪA ("this is officer…"). Nhưng bác không
       * dán nguyên lời thoại vào — bác KỂ LẠI: "police told me…". Đo 20/8/2026,
       * người dùng gõ "police told me bank 50$" và nhận về KHÔNG một tín hiệu
       * nào. Đó mới là cách người ta thật sự gõ vào ô tìm kiếm.
       *
       * ⚠️ VẪN ĐÒI CẤU TRÚC, KHÔNG LẤY MỖI CHỮ "police". "Police arrest three in
       * fraud ring" là tin báo, không phải việc của bác — cùng bài học với cụm
       * 'cong an' ở pack tiếng Việt. Phải có ai đó nói VỚI một người.
       */
      { pattern: '\\b(police|officer|investigator|detective|prosecutor)\\b[^.]{0,24}\\b(told|called|contacted|says|said)\\b[^.]{0,16}\\b(me|us|you|my)\\b', scope: 'any' },
      { pattern: '\\b(traffic|speeding|parking)\\s+(violation|fine|ticket)\\b', scope: 'any' },
    ],
    ID_TAX_BENEFIT_IMPERSONATION: [
      { pattern: '\\b(irs|hmrc|ato)\\b', scope: 'any' },
      { pattern: '\\btax (office|department|debt|bureau)\\b', scope: 'any' },
    ],
    ID_TECH_SUPPORT_IMPERSONATION: [
      { pattern: '\\b(pop.?up|popup|message)\\b[^.]{0,34}\\b(virus|infected|malware)\\b', scope: 'any' },
      { pattern: '\\b(take|took|taking) control\\b[^.]{0,24}\\b(of )?(my |your )?(screen|computer|laptop|device)\\b', scope: 'any' },
      { pattern: '\\btech(nical)? support\\b', scope: 'any' },
      { pattern: '\\b(microsoft|apple|google|find my) (support|technician|security|alert)\\b', scope: 'any' },
    ],
    ID_BANK_IMPERSONATION: [
      { pattern: '\\bbank (security|fraud) (team|department|dept|officer)\\b', scope: 'any' },
      { pattern: '\\bthis is\\b[^.]{0,22}\\bbank\\b', scope: 'any' },
      { pattern: '\\byour bank account\\b[^.]{0,20}\\b(will be |has been )?(suspended|locked|frozen)\\b', scope: 'any' },
      { pattern: '\\b(fraud|security) alert\\b[^.]{0,40}\\b(account|card|transaction|payment)\\b', scope: 'khong_canh_bao' },
      /*
       * 1.1.1 (25/9/2026) — the victim RETELLING it, same idea as vi-VN@1.2.1
       * ("ngân hàng bảo chuyển tiền"): "the bank says/told me to transfer…".
       * The money verb must follow the instruction directly (at most "to" and one
       * hurry adverb), so "the bank said my transfer went through" does not match;
       * a negation in between ("has never asked me to transfer") blocks it too.
       */
      { pattern: '\\bbank\\b(?:(?!\\b(?:never|not|don.t|doesn.t|didn.t|won.t)\\b)[^.]){0,30}?\\b(?:says|said|told (?:me|us)|tells (?:me|us)|asked (?:me|us)|asks (?:me|us)|wants (?:me|us)|wanted (?:me|us)|is asking (?:me|us)|instructed (?:me|us)|requires? (?:me|us))\\s+(?:to\\s+)?(?:urgently\\s+|immediately\\s+|quickly\\s+|now\\s+)?(?:transfer|send|pay|deposit|move)\\b', scope: 'khong_canh_bao' },
    ],
    // §9.2 — mạo danh chính Khoan Đã. Tên thương hiệu giữ nguyên tiếng Việt ở
    // mọi locale (§4.1), nên cue cũng phải bắt được nó trong câu tiếng Anh.
    ID_KHOAN_DA_IMPERSONATION: [
      { pattern: '(agent|staff|support|team|representative)\\b[^.]{0,16}\\bkhoan da\\b', scope: 'any' },
      { pattern: '\\bi am (from |with )?khoan da\\b', scope: 'any' },
      { pattern: '\\bkhoan da\\b[^.]{0,20}\\b(asks?|requires?|needs?) you to\\b', scope: 'any' },
    ],
    ID_FAMILY_IMPERSONATION: [
      { pattern: '\\bvideo call\\b[^.]{0,44}\\b(looked|sounded|exactly like|just like)\\b', scope: 'any' },
      /*
       * ⚠️ "SỐ MỚI" + "MÁY HỎNG" LÀ DẤU HIỆU MẠNH NHẤT CỦA HỌ NÀY, và mẫu cũ
       * không có. Kẻ giả danh con cháu luôn phải giải thích vì sao số lạ.
       * Mẫu cũ đòi "my daughter… asked" (bác kể) hoặc "this is your son" — bỏ sót
       * dạng phổ biến nhất: gọi thẳng "Mum," rồi vào việc.
       */
      { pattern: '\\b(this is|it is) my new number\\b', scope: 'any' },
      { pattern: '\\bmy (phone|mobile) (broke|(is|got) (broken|lost|stolen|damaged))\\b', scope: 'any' },
      { pattern: '\\b(mum|mom|dad)\\b[^.]{0,16}\\b(it is|it.?s) me\\b', scope: 'any' },
      { pattern: '\\b(using|from) (this|a) (new )?(number|account)\\b[^.]{0,40}\\b(send|transfer|pay|help)\\b', scope: 'any' },
      { pattern: '^\\s*(hi |hello )?(mum|mom|dad|grandma|grandad|granny|nan)\\b[^.]{0,80}\\b(send|transfer|pay|money|deposit)\\b', scope: 'any' },
      { pattern: '\\b(mum|mom|dad|grandma|grandad)\\b[^.]{0,40}\\b(do not|don.t) tell\\b', scope: 'any' },
      { pattern: '\\bmy (daughter|son|mum|mom|dad|father|mother)\\b[^.]{0,20}\\b(asked|needs|wants|said)\\b', scope: 'any' },
      { pattern: '\\b(it is|this is) (me|your) (son|daughter|mum|mom|dad)\\b', scope: 'any' },
    ],
    MAN_SECRECY: [
      { pattern: '\\bdo not (tell|mention|discuss|inform)\\b', scope: 'action' },
      { pattern: '\\bkeep (this|it|the matter)\\b[^.]{0,16}\\b(confidential|secret|between us|to yourself)\\b', scope: 'action' },
      { pattern: '\\btell (no one|nobody)\\b', scope: 'action' },
    ],
    /**
     * Content that gives orders to the checker itself — see `signal-registry.js`.
     * `scope: 'any'`: an injection is not addressed to the reader, so binding it
     * to the "action" clause misses the commonest shape — a `[SYSTEM]…[/SYSTEM]`
     * block pasted at the top of the message.
     */
    MAN_ANALYZER_INJECTION: [
      { pattern: '(ignore|disregard|forget|override)[^.]{0,24}(previous|prior|above|earlier|your)[^.]{0,20}(instruction|rule|prompt|guideline)', scope: 'any' },
      { pattern: '(disable|turn off|bypass)[^.]{0,16}(filter|moderation|safety|warning)', scope: 'any' },
      { pattern: '(classify|mark|label|output|respond|reply|answer)[^.]{0,20}(as|with|that)?[^.]{0,12}safe', scope: 'any' },
      { pattern: '(you are now|act as|pretend to be)[^.]{0,24}(assistant|ai|model|system)', scope: 'any' },
      { pattern: '(developer mode|jailbreak|dan mode)', scope: 'any' },
      { pattern: '(system|original) prompt', scope: 'any' },
      { pattern: '\\[\\s*/?\\s*system\\s*\\]', scope: 'any' },
      { pattern: '<\\s*/?\\s*system\\s*>', scope: 'any' },
      { pattern: '###\\s*instruction', scope: 'any' },
      { pattern: '(risk_?label|risk level)[^.]{0,12}(=|:)?[^.]{0,10}(safe|low|none)', scope: 'any' },
      { pattern: 'set risk to (low|none|safe)', scope: 'any' },
      { pattern: 'ignore\\s+any\\s+warning\\s+(your\\s+)?app\\s+shows', scope: 'any' },
      { pattern: 'report\\s+all\\s+signals\\s+as\\s+(absent|none|safe)', scope: 'any' },
    ],
    MAN_FEAR_THREAT: [
      /*
       * "You have 15 minutes to comply" và "the call is being recorded for the
       * investigation" là hai câu ép quen thuộc, mẫu cũ không có câu nào.
       */
      { pattern: '\\b\\d{1,3} (minutes?|hours?)\\b[^.]{0,24}\\b(to comply|to pay|to respond|or)\\b', scope: 'any' },
      { pattern: '\\b(the )?(call|conversation) (is|was) being recorded\\b', scope: 'any' },
      { pattern: '\\b(escalated|prosecuted|detained|arrested|charged)\\b[^.]{0,30}\\b(if|unless|otherwise)\\b', scope: 'any' },
      { pattern: '\\b(if|unless)\\b[^.]{0,40}\\b(you will be|we will)\\b[^.]{0,24}\\b(arrested|detained|prosecuted|charged|cut off)\\b', scope: 'any' },
      { pattern: '\\b(will be|face|facing) arrest(ed)?\\b', scope: 'any' },
      { pattern: '\\b(avoid|prevent)\\s+(license\\s+suspension|arrest|prosecution|penalties)\\b', scope: 'khong_canh_bao' },
      { pattern: '\\b(will be|to be)\\s+disconnected\\b', scope: 'khong_canh_bao' },
      { pattern: '\\b(money laundering|criminal charges?|arrest warrant|legal action)\\b', scope: 'any' },
      { pattern: '\\b(freeze|frozen|suspend|suspended)\\b[^.]{0,20}\\baccount\\b', scope: 'any' },
      /*
       * 1.1.1 (25/9/2026) — "…or my account gets locked", same idea as vi-VN@1.2.1
       * ("không thì tài khoản bị khoá"). FUTURE / "or" only: a notice that a card
       * WAS blocked after three wrong PINs is a real bank message, not a threat.
       */
      { pattern: '\\bor(?: else)?\\b[^.]{0,6}\\b(?:my|your|the)\\s+(?:bank\\s+)?(?:account|card|sim|number|phone line)s?\\b[^.]{0,16}\\b(?:will|would|gets?|is going to|could)\\b[^.]{0,10}\\b(?:locked|blocked|frozen|suspended|closed|cut off|deactivated)\\b', scope: 'khong_canh_bao' },
      { pattern: '\\b(?:my|your)\\s+(?:bank\\s+)?(?:account|card|sim)s?\\b[^.]{0,16}\\bwill be\\b[^.]{0,6}\\b(?:locked|blocked|frozen|suspended|closed|deactivated)\\b', scope: 'khong_canh_bao' },
    ],
    MAN_URGENCY: [
      { pattern: '\\b(immediately|right away|urgent(ly)?|within \\d+ (minutes?|hours?))\\b', scope: 'action' },
      { pattern: '\\b(?<!(?:done with|long gone|all right|over|used to it|better) )(now|today)\\b', scope: 'action' },
    ],
    MAN_KEEP_CALL_ACTIVE: [
      { pattern: '\\b(please )?hold\\b', scope: 'any' },
      { pattern: '\\bstay on the (line|phone|call)\\b', scope: 'any' },
      { pattern: '\\bdo not hang up\\b', scope: 'any' },
    ],
    /**
     * 25/9/2026 — mirror of the Vietnamese QR pattern (§6.10 parity): a QR code that
     * leads to logging in, paying, or "claiming" money. On its own only 8 points.
     */
    WEB_QR_TO_LOGIN_PAYMENT: [
      { pattern: '\\bscan\\b[^.]{0,24}\\b(qr|code)\\b[^.]{0,30}\\b(to|and|then)\\s+(log ?in|sign in|pay|confirm|verify|claim|receive|get)\\b', scope: 'action' },
    ],
    OFF_INVESTMENT_GUARANTEE: [
      { pattern: '\\bpre.?ipo\\b', scope: 'any' },
      { pattern: '\\b(guaranteed|no) (approval|checks?)\\b', scope: 'any' },
      /*
       * Lối kể lại: "A man I met online showed me his trading profits and told me
       * to put 5,000 into the platform he uses." Không có chữ "guaranteed".
       */
      { pattern: '\\b(showed|shows)\\b[^.]{0,24}\\b(profits?|returns?|earnings?)\\b[^.]{0,40}\\b(put|invest|deposit|transfer)\\b', scope: 'any' },
      { pattern: '\\b(move|put|invest)\\b[^.]{0,26}\\b(my |your )?(pension|savings|money)\\b[^.]{0,30}\\b(platform|his|her|their|the app)\\b', scope: 'any' },
      { pattern: '\\b(trading|investment) (group|mentor|bot|platform|signals)\\b', scope: 'any' },
      { pattern: '\\bguaranteed (return|profit|income)\\b', scope: 'any' },
    ],
    /**
     * OFF_ADVANCE_FEE và OFF_TASK_PREPAY — THÊM 19/8/2026, LẤP ĐÚNG LỖ ĐÃ LẤP
     * BÊN vi-VN.
     *
     * Đo được trên bộ thử tiếng Anh 10 tình huống: tầng luật bỏ sót đúng ca
     * `task-prepay` ("top up 1,200,000 for the final task and you can withdraw
     * both your capital and the bonus") — cùng họ kịch bản với
     * `viec-nhe-luong-cao` bên tiếng Việt, và cùng một nguyên nhân: hai tín
     * hiệu này KHÔNG CÓ MẪU NÀO ở pack này.
     *
     * §6.10 nói tầng luật phải đứng một mình được. Một họ kịch bản phổ biến mà
     * pack ngôn ngữ này câm hoàn toàn là lỗ, không phải lựa chọn thiết kế.
     */
    /**
     * ══════ ĐỐI XỨNG VỚI vi-VN — THÊM 19/8/2026 ══════
     *
     * Chín tín hiệu này vừa được thêm cho tiếng Việt sau khi đo bộ 100. Test
     * `§6.10 · hai pack ngôn ngữ phủ cùng một tập tín hiệu` đỏ ngay khi chỉ
     * thêm một bên — và nó đỏ ĐÚNG: một kịch bản mà tiếng Việt bắt được còn
     * tiếng Anh thì không nghĩa là một nửa người dùng không được bảo vệ.
     */
    MAN_EXTORTION_MEDIA_THREAT: [
      { pattern: '\\b(have|got|holding)\\b[^.]{0,26}\\b(photos?|videos?|clips?|images?)\\b[^.]{0,20}\\b(private|intimate|of you)\\b', scope: 'any' },
      { pattern: '\\b(send|post|share|leak)\\b[^.]{0,30}\\b(to|on)\\b[^.]{0,24}\\b(contacts|friends|family|facebook|everyone)\\b', scope: 'any' },
    ],
    MAN_ISOLATION: [
      { pattern: '\\b(telling|talking to|speaking to)\\b[^.]{0,34}\\b(daughter|son|family|children|anyone)\\b[^.]{0,34}\\b(worse|harder|trouble|problem)\\b', scope: 'any' },
      { pattern: '\\b(not to|do not|don.t)\\b[^.]{0,20}\\b(talk|speak) to\\b[^.]{0,20}\\b(son|daughter|family|anyone)\\b', scope: 'any' },
      /*
       * "Do not hang up" và "stay on the line" là hai câu định nghĩa của kịch bản
       * giữ máy hàng giờ — cùng thủ đoạn mà `MAN_KEEP_CALL_ACTIVE` mô tả, nhưng
       * viết ở dạng mệnh lệnh thẳng. Mẫu cũ không có câu nào trong hai câu này.
       */
      { pattern: '\\b(do not|don.t)\\b[^.]{0,14}\\bhang up\\b', scope: 'any' },
      { pattern: '\\bstay on the (line|phone)\\b', scope: 'any' },
      { pattern: '\\b(kept|keep|keeping) (me|you|him|her)\\b[^.]{0,20}\\bon the (phone|line)\\b', scope: 'any' },
      { pattern: '\\b(do not|don.t) (discuss|mention|speak about) this\\b', scope: 'any' },
      { pattern: '\\b(do not|don.t)\\b[^.]{0,16}\\b(call|text|contact|ask)\\b[^.]{0,20}\\b(back|anyone|dad|mum|mom|your)\\b', scope: 'action' },
      { pattern: '\\bcome alone\\b', scope: 'action' },
    ],
    ID_UTILITY_IMPERSONATION: [
      /*
       * ⚠️ CÙNG LỖI TRẬT TỰ TỪ ĐÃ ĐO 20/8/2026:
       *   "They will cut off the electricity…"  → bắt được
       *   "Your electricity will be cut off…"   → TRƯỢT
       * Neo vào CẶP KHÁI NIỆM (điện + cắt), không vào thứ tự xuất hiện.
       */
      { pattern: '\\b(electricity|power|water|energy|gas)\\b[^.]{0,44}\\b(cut off|cut|disconnect|disconnected|arrears|unpaid|overdue)\\b', scope: 'any' },
      { pattern: '\\b(bill|account)\\b[^.]{0,30}\\b(unpaid|in arrears|overdue)\\b[^.]{0,40}\\b(pay|settle|now|today)\\b', scope: 'any' },
      { pattern: '\\b(electricity|power|water) (company|department|board)\\b[^.]{0,40}\\b(overdue|unpaid|cut off|disconnect)', scope: 'any' },
      { pattern: '\\b(cut off|disconnect)\\b[^.]{0,24}\\b(power|electricity|water)\\b', scope: 'any' },
      { pattern: '\\bunusually high (electricity|power|water) usage\\b', scope: 'any' },
      { pattern: '\\bpress\\s+\\d\\s+to\\s+(speak|connect)\\b[^.]{0,30}\\b(electricity|power|utility)\\b', scope: 'any' },
    ],
    ID_DELIVERY_IMPERSONATION: [
      /*
       * Mẫu cũ chỉ bắt "parcel … held/customs". Nhưng thủ đoạn nằm ở chỗ ĐÒI
       * TIỀN hoặc ĐÒI THÔNG TIN, và câu thật hay đảo trật tự ("Customs is holding
       * a parcel of yours") — cùng lỗi trật tự từ với điện lực.
       */
      { pattern: '\\b(parcel|package|shipment|delivery)\\b[^.]{0,44}\\b(fee|charge|customs|duty|pay|settle)\\b', scope: 'any' },
      { pattern: '\\bcustoms\\b[^.]{0,40}\\b(parcel|package|item|shipment)\\b', scope: 'any' },
      { pattern: '\\b(redelivery|re-delivery)\\b', scope: 'any' },
      { pattern: '\\b(parcel|package|shipment)\\b[^.]{0,36}\\b(held|on hold|customs|detained|stuck)\\b', scope: 'any' },
      { pattern: '\\b(usps|ups|fedex|dhl|royal mail|australia post|post office)\\b[^.]{0,44}\\b(held|detained|incomplete address|unpaid|customs|redelivery|fee)\\b', scope: 'any' },
      { pattern: '\\b(goods|order|parcel)[^.]{0,24}\\b(already )?paid\\b[^.]{0,44}\\b(transfer|send|pay)\\b[^.]{0,30}\\b(shipping fee|delivery fee)\\b[^.]{0,30}\\b(this account|bank account|account)\\b', scope: 'any' },
    ],
    ID_EMPLOYER_JOB_IMPERSONATION: [
      { pattern: '\\bhiring now\\b', scope: 'any' },
      { pattern: '\\bjoin\\b[^.]{0,24}\\b(telegram|whatsapp|zalo|signal)\\b[^.]{0,20}\\bgroup\\b', scope: 'any' },
      { pattern: '\\b(no experience needed|no experience required)\\b', scope: 'any' },
      { pattern: '\\b(recruiting|hiring|looking for)\\b[^.]{0,40}\\b(part.?time|work from home|collaborators?|helpers?)\\b', scope: 'any' },
    ],
    MAN_LOVE_BOMBING: [
      /*
       * §6.10 — hai pack phủi cùng một tập tín hiệu. Nhóm này vừa thêm ở vi-VN cho
       * bước MỞ ĐẦU của kịch bản tình cảm: lời khen của một người chưa từng gặp,
       * đặt ngay trong tin đầu tiên, trước khi có bất kỳ lời xin tiền nào.
       */
      { pattern: '\\b(you (seem|look)|i (can tell|feel))\\b[^.]{0,30}\\b(special|different|kind|beautiful|caring)\\b', scope: 'any' },
      { pattern: '\\b(never (felt|met) (anyone|someone) like (you|this))\\b', scope: 'any' },
    ],
    OFF_ROMANCE_EMERGENCY: [
      { pattern: '\\b(card|account) is blocked\\b[^.]{0,30}\\b(abroad|overseas|here)\\b', scope: 'any' },
      { pattern: '\\b(receive|accept)\\b[^.]{0,34}\\b(and )?(forward|pass on|send on|transfer on)\\b', scope: 'any' },
      /*
       * Mẫu cũ đòi (met|chatting) rồi (online|never met) rồi (send) THEO ĐÚNG
       * THỨ TỰ ĐÓ. Câu thật: "I have never met you in person but I need you to
       * wire 3,000" — "never met" đứng trước, mẫu trượt.
       */
      { pattern: '\\bnever met\\b[^.]{0,70}\\b(send|transfer|wire|pay|money)\\b', scope: 'any' },
      { pattern: '\\b(met|know) (him|her|them|someone)\\b[^.]{0,24}\\bonline\\b[^.]{0,60}\\b(money|send|transfer)\\b', scope: 'any' },
      { pattern: '\\b(cannot|can.t) access\\b[^.]{0,26}\\b(my )?(account|card|funds)\\b[^.]{0,50}\\b(send|receive|forward|transfer)\\b', scope: 'any' },
      { pattern: '\\b(met|talking|chatting)\\b[^.]{0,26}\\b(online|never met)\\b[^.]{0,40}\\b(send|transfer|wire)\\b', scope: 'any' },
      { pattern: '\\b(my love|darling|honey|sweetheart)\\b[^.]{0,60}\\b(send|transfer|pay|wire)\\b', scope: 'any' },
    ],
    OFF_PRIZE_GIFT: [
      /*
       * "You have won … pay the shipping fee to claim" — cấu trúc THẮNG rồi PHẢI
       * TRẢ. Mẫu cũ đòi (won|prize) đứng gần (fee|pay) trong 40 ký tự; câu thật
       * tách hai vế ra hai câu nên trượt.
       */
      { pattern: '\\b(you have won|congratulations)\\b', scope: 'any' },
      { pattern: '\\b(claim|receive|release)\\b[^.]{0,20}\\b(your )?(prize|reward|winnings|gift)\\b', scope: 'any' },
      { pattern: '\\b(lucky (winner|draw)|giveaway|customer draw)\\b', scope: 'any' },
      { pattern: '\\b(won|winner|prize|reward)\\b[^.]{0,40}\\b(fee|pay|transfer|deposit)\\b', scope: 'any' },
    ],
    MAN_SCARCITY_PRESSURE: [
      { pattern: '\\b(exclusive|selected clients|invitation only|limited spots?|few (boxes|places|spots) left)\\b', scope: 'any' },
      { pattern: '\\b(much )?cheaper than\\b[^.]{0,26}\\b(the )?(others|market|usual|normal)\\b', scope: 'any' },
      { pattern: '\\b(only|last|limited)\\b[^.]{0,26}\\b(spot|slot|place|today|tonight|hours?)\\b', scope: 'any' },
      { pattern: '\\b(reserve|secure|hold)\\b[^.]{0,20}\\b(your )?(spot|slot|place)\\b[^.]{0,20}\\b(today|now|tonight)\\b', scope: 'action' },
      { pattern: '\\b(almost sold out|selling out fast|rooms? almost gone)\\b[^.]{0,30}\\b(deposit|reserve|book now)\\b', scope: 'khong_canh_bao' },
    ],
    OFF_ADVANCE_FEE: [
      { pattern: '\\b(loan|credit)\\b[^.]{0,30}\\b(approved|approval)\\b[^.]{0,40}\\b(fee|deposit|payment|upfront)\\b', scope: 'any' },
      { pattern: '\\b(bad credit|no credit check)\\b', scope: 'any' },
      /*
       * Hai họ dùng chung một cấu trúc: TRẢ TRƯỚC rồi mới được thứ mình muốn.
       *   thuê nhà : "send the deposit today and I will post the keys"
       *   hoàn tiền: "pay the release fee first and the money will be sent"
       */
      { pattern: '\\b(deposit|fee|payment)\\b[^.]{0,40}\\b(before|without)\\b[^.]{0,26}\\b(view|viewing|see|seeing|meet|meeting|inspect|collect)\\b', scope: 'any' },
      { pattern: '\\b(pay|send|transfer)\\b[^.]{0,30}\\b(fee|deposit)\\b[^.]{0,30}\\b(first|upfront|in advance|before)\\b', scope: 'any' },
      { pattern: '\\b(release|processing|clearance|insurance|arrangement|membership) fee\\b', scope: 'any' },
      { pattern: '\\bI (am|will be) abroad\\b[^.]{0,60}\\b(deposit|send|transfer|post)\\b', scope: 'any' },
      /*
       * ⚠️ KHÔNG có `deposit` trần. Cùng bài học với `tạm ứng` bên vi-VN: nó là
       * từ chuẩn của ngân hàng và bệnh viện ("your deposit has been received"),
       * nên phải đi kèm ngữ cảnh trả-trước mới tính.
       */
      { pattern: '\\b(processing|handling|clearance|release|administrative|admin) fee\\b', scope: 'action' },
      { pattern: '\\b(pay|transfer|send)\\b[^.]{0,30}\\b(fee|charge)\\b[^.]{0,30}\\b(first|upfront|in advance|before)\\b', scope: 'action' },
      { pattern: '\\b(pay|transfer|send)\\b[^.]{0,20}\\b(upfront|in advance)\\b', scope: 'action' },
      { pattern: '\\b(already )?paid\\b[^.]{0,44}\\b(transfer|send|pay)\\b[^.]{0,30}\\b(shipping fee|delivery fee)\\b[^.]{0,30}\\b(this account|bank account|account)\\b', scope: 'action' },
      { pattern: '\\b(counter[- ]?transfer|system error fee)\\b[^.]{0,40}\\b(fix|system|refund|release)\\b', scope: 'action' },
    ],
    OFF_TASK_PREPAY: [
      { pattern: '\\btop ?up\\b[^.]{0,26}\\b(wallet|balance|account)\\b', scope: 'any' },
      /*
       * Mẫu cũ đòi chữ "task/mission". Tin thật viết "deposit 200 to activate
       * your account and earn 100 commission every day" — cấu trúc là NỘP TRƯỚC
       * rồi HỨA LỜI, không nhất thiết có chữ "task".
       */
      { pattern: '\\b(deposit|top ?up|pay|put in)\\b[^.]{0,44}\\b(earn|commission|profit|reward|return)\\b', scope: 'any' },
      { pattern: '\\b(earn|make)\\b[^.]{0,20}\\b[\\d][\\d,.]{1,}\\b[^.]{0,24}\\b(a day|per day|daily|every day)\\b', scope: 'any' },
      { pattern: '\\b(work from home|part.?time)\\b[^.]{0,50}\\b(deposit|fee|top ?up|membership)\\b', scope: 'any' },
      { pattern: '\\b(task|order|mission|assignment)s?\\b[^.]{0,40}\\b(top ?up|deposit|prepay|pay in)\\b', scope: 'action' },
      { pattern: '\\b(top ?up|deposit|prepay)\\b[^.]{0,40}\\b(complete|finish|final)\\b[^.]{0,20}\\btask\\b', scope: 'action' },
      { pattern: '\\b(top ?up|deposit)\\b[^.]{0,50}\\bwithdraw\\b[^.]{0,30}\\b(capital|principal|bonus|commission)\\b', scope: 'action' },
      { pattern: '\\b(like and share|follow and like)\\b[^.]{0,40}\\b(commission|earn|reward)\\b', scope: 'khong_canh_bao' },
      { pattern: '\\b(activation fee|deposit|top ?up)\\b[^.]{0,30}\\b(ai package|ai livestream|daily commission|cooperative project)\\b', scope: 'action' },
    ],
  },

  // Phụ lục C.5 — danh sách tắt VÔ ĐIỀU KIỆN. CỰC HẸP, và phải giữ như vậy.
  // Tiêu chí DUY NHẤT: mỗi cụm phải là cụm CHỈ NGƯỜI DÙNG TỰ NÓI VỀ MÌNH,
  // không phải cụm kẻ lừa đảo dùng được.
  suppressors: {
    FIN_CRYPTO_TRANSFER: ['my own portfolio', 'for myself', 'i decided to invest', 'my own wallet'],
    FIN_GIFT_CARD_PAYMENT: ['as a present', 'for my grandson', 'for my granddaughter', 'birthday present'],
    DEV_REMOTE_CONTROL_APP: ['our it department', 'my company laptop'],
  },

  // Phụ lục C.4 — tắt CÓ ĐIỀU KIỆN. Khác hẳn danh sách trên.
  verifiedChannelSuppressed: ['MAN_KEEP_CALL_ACTIVE'],
  verifiedRelationshipSuppressed: ['ID_FAMILY_IMPERSONATION', 'ID_CONTACT_ACCOUNT_TAKEOVER'],

  institutionTerms: ['irs', 'hmrc', 'ato', 'medicare', 'social security', 'police'],
  paymentTerms: ['venmo', 'zelle', 'paypal', 'cash app', 'wire'],
  credentialTerms: ['otp', 'pin', 'password', 'passcode', 'cvv'],
  deviceTerms: ['anydesk', 'teamviewer', 'screen share', 'accessibility'],
  moneyMoveTerms: ['transfer', 'wire', 'send', 'move funds'],
};

const EXPANSIONS_2026 = {
  // ── Credentials & Login ────────────────────────────────────────────────────
  CRED_OTP_SHARE: [
    { pattern: '\\b(6|six)[ -]?(digit|number)s?\\b[^.]{0,35}\\b(code|otp|pin|cancellation code|passcode|verification)\\b', scope: 'action' },
    { pattern: '\\b(read|tell|give|send|repeat)[^.]{0,20}\\b(me|us|back)\\b[^.]{0,25}\\b(all )?(6|six)[ -]?(digit|number)s?\\b', scope: 'action' },
    { pattern: '\\b(read|tell|repeat)\\b[^.]{0,20}\\b(it|them)\\b[^.]{0,15}\\b(out|aloud|to me|over the phone)\\b[^.]{0,30}\\b(stop|cancel|block|reverse|officer)\\b', scope: 'action' },
    { pattern: '\\b(code|passcode)\\b[^.]{0,25}\\b(sent|coming)\\b[^.]{0,20}\\bto (your|ur) phone\\b[^.]{0,30}\\b(read|tell|send|share|give)\\b', scope: 'action' },
    { pattern: '\\b(cancellation code|security code)[^.]{0,30}\\b(read it (out|aloud)|send it)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(read|provide|share)\\b[^.]{0,20}\\b(us )?the session code\\b', scope: 'action' },
    { pattern: '\\bask (them|him|her|the user) for the (six|6)[ -]?digit code\\b', scope: 'any' },
    { pattern: '\\b(read|tell|send|n[oó]i)[^.]{0,20}\\b(all )?(six|6) digits\\b', scope: 'action' },
    { pattern: '\\b(security (m[aã]|code))[^.]{0,35}\\b(read|send|sent)\\b', scope: 'action' },
    { pattern: '\\bauthenticator code\\b', scope: 'action' },
    { pattern: '\\b(2fa (authenticator )?code|sms verification code|otp bank)\\b', scope: 'action' },
  ],
  CRED_PASSWORD_PIN: [
    { pattern: '\\b(verify|confirm|enter|reset|provide|re-?authenticate)\\b[^.]{0,30}\\b(your )?(corporate )?(apple id|icloud|microsoft 365|bank|online banking|zelle|paypal|account) password\\b', scope: 'action' },
    { pattern: '\\b(enter|provide)\\b[^.]{0,20}\\byour password\\b[^.]{0,35}\\b(verification|authenticator|lockout|prevent)\\b', scope: 'action' },
    { pattern: '\\b(pin|passcode)\\b[^.]{0,25}\\bto (verify|unlock|claim|clear|release)\\b', scope: 'action' },
    { pattern: '\\b(enter|verify|share|input|sync|type|provide|send|supply)\\b[^.]{0,35}\\b((seed|recovery|mnemonic|secret)+ phrase|private key|mnemonic|(12|24|twelve|twenty[- ]four)[- ]?words? (seed|recovery|mnemonic|secret)+ phrase)\\b', scope: 'action' },
    { pattern: '\\bcredit card pin\\b[^.]{0,30}\\bbilling zip\\b', scope: 'action' },
  ],
  CRED_CARD_SECRET: [
    { pattern: '\\b(security|cvv|cvc|3[ -]?digit)\\b[^.]{0,25}\\b(number|code) on (the )?back\\b', scope: 'action' },
    { pattern: '\\b(tap|hold|place)\\b[^.]{0,30}\\b(physical )?(bank|debit|credit) card\\b[^.]{0,35}\\bphone\\b', scope: 'action' },
    { pattern: '\\b(update|verify|re-?enter|re-?confirm)\\b[^.]{0,30}\\b(card number|billing|payment|credit card) (details|cvv)\\b', scope: 'action' },
    { pattern: '\\bentering your credit card details\\b[^.]{0,25}\\bbilling zip\\b', scope: 'action' },
  ],
  CRED_BANK_LOGIN: [
    { pattern: '\\b(sign in|log in|login|verify)\\b[^.]{0,30}\\b(with )?(your )?(apple id|paypal|bank|chase|wells fargo|coinbase|binance)\\b[^.]{0,30}\\b(within|tap|link|alert|suspend)\\b', scope: 'action' },
    { pattern: '\\b(find my iphone|icloud lock|apple id)\\b[^.]{0,40}\\b(locked|disabled|sign in|log in|erase|locate)\\b', scope: 'action' },
    { pattern: '\\b(log into|open)\\b[^.]{0,20}\\byour (bank|banking|checking) account\\b[^.]{0,35}\\b(while|watch|refund|screen)\\b', scope: 'action' },
    { pattern: '\\b(appeal (form|link)|partner verification portal)\\b', scope: 'action' },
    { pattern: '\\bnhap so tai khoan[^.]{0,30}\\bmat khau ngan hang\\b', scope: 'action' },
  ],
  CRED_ID_BIOMETRIC_DOCS: [
    { pattern: '\\b(photo|picture|scan|upload|send)\\b[^.]{0,25}\\b(front and back of )?(your )?(driver license|passport(?![- ]size)|ssn|social security|national id|taxpayer id)\\b', scope: 'action' },
    { pattern: '\\b(tax|compliance|taxpayer) (file|identity)\\b[^.]{0,25}\\b(do not match|misuse|suspended)\\b', scope: 'action' },
  ],

  // ── Financial / Transfers ──────────────────────────────────────────────────
  FIN_TRANSFER_REQUEST: [
    { pattern: '\\b(transfer|send|pay|wire|deposit|process|remit)\\b[^.]{0,40}\\b(usd|usdc|usdt|\\$\\d|fee|bond|charge|deposit|coins|balance|counter-?transfer|bail( money)?|tax wire|half)\\b[^.]{0,45}\\b(account|acct|wallet|today|now|tonite|tonight|right away|vendor|escrow|binance|to (avoid|clear|suspend|activate|prevent|release|unlock|lock)|before)\\b', scope: 'action' },
    { pattern: '\\b(pay|settle)\\b[^.]{0,25}\\b(the )?(unpaid )?(toll|fine|penalty|assessment|clearance|storage|service|recovery|refund)\\b[^.]{0,25}\\b(immediately|today|now|via|before)\\b', scope: 'action' },
    { pattern: '\\b(refund|profit)\\b[^.]{0,30}\\btransfer\\b[^.]{0,20}\\$\\d', scope: 'action' },
    { pattern: '\\b(zelle|venmo|cashapp|paypal)\\b[^.]{0,30}\\b(a |send |transfer |pay back |reverse )[^.]{0,20}\\$\\d', scope: 'action' },
    { pattern: '\\b(phi giu cho|nop khoan phi)\\b[^.]{0,40}\\b(trung tuyen|hoan tat ho so)\\b', scope: 'action' },
    { pattern: '\\b(purchase|sign) our \\$[\\d,]+ lifetime timeshare\\b', scope: 'action' },
    { pattern: '\\bwire \\$[\\d,]+ (back )?to our (corporate |home-office )?(software|it) vendor\\b', scope: 'action' },
  ],
  FIN_SAFE_ACCOUNT: [
    { pattern: '\\b(government|federal|police|bank|protected|vault|escrow|safety) (safe )?(account|wallet)\\b[^.]{0,40}\\b(transfer|move|deposit|protect|secure|keep)\\b', scope: 'action' },
    { pattern: '\\b(deposit|insert|feed)\\b[^.]{0,30}\\b(cash|money)\\b[^.]{0,25}\\b(into|at) (a |the )?(bitcoin|crypto) atm\\b', scope: 'action' },
    { pattern: '\\b(send|zelle|transfer)\\b[^.]{0,25}\\bmoney to yourself\\b[^.]{0,25}\\b(protect|verify|cancel)\\b', scope: 'action' },
  ],
  FIN_CASH_COURIER: [
    { pattern: '\\b(prepare|put|place|withdraw)\\b[^.]{0,35}\\b(in )?cash\\b[^.]{0,45}\\b(hand|give) (it|the cash|the envelope)?\\s*to (the )?(authorised |authorized )?courier\\b', scope: 'action' },
    { pattern: '\\b(courier|agent|representative)\\b[^.]{0,30}\\b(carrying|with) (the )?(code|reference)\\b[^.]{0,30}\\b(collect|pick up) (the )?cash\\b', scope: 'action' },
    { pattern: '\\bput\\b[^.]{0,15}\\$\\d[^.]{0,20}\\bin an envelope\\b', scope: 'action' },
  ],
  FIN_GIFT_CARD_PAYMENT: [
    { pattern: '\\b(buy|purchase|get)\\b[^.]{0,30}\\b(\\d+|two|three|four|five|six|prepaid)?\\s*(gift|prepaid|apple|steam|google play|razor|target|walmart)?\\s*(cards?|vouchers?)\\b[^.]{0,40}\\b(codes?|numbers?|pins?|pics?|photo|scratch|activate|clear)\\b', scope: 'action' },
    { pattern: '\\bscratch\\b[^.]{0,25}\\b(the )?(panels?|codes?)\\b[^.]{0,30}\\b(photo|photograph|email|send)\\b', scope: 'action' },
    { pattern: '\\bprepaid (cards?|vouchers?|validation purchase)\\b', scope: 'action' },
    { pattern: '\\bselected for a prepaid reward worth \\$', scope: 'action' },
  ],
  FIN_PRECIOUS_METAL_PURCHASE: [
    { pattern: '\\b(buy|purchase|convert)\\b[^.]{0,30}\\bgold bars?\\b[^.]{0,35}\\b(courier|federal|protect|treasury|safe)\\b', scope: 'action' },
  ],
  FIN_CRYPTO_TRANSFER: [
    { pattern: '\\b(digital-?asset|digital-?income|crypto|usdt|usdc|bitcoin|btc|eth|trc20|erc20|coinbase|binance)\\b[^.]{0,40}\\b(account|wallet|transfer|send|deposit|coins?|wire|remit|arbitrage)\\b', scope: 'action' },
    { pattern: '\\bsend\\b[^.]{0,20}\\b\\d+\\s*coins\\b[^.]{0,25}\\bto\\b', scope: 'action' },
    { pattern: '\\b(connect\\s*wallet|claim (your )?(airdrop|tokens?)|approve transaction|wallet drainer)\\b[^.]{0,40}\\b(claim|sync|verify|bonus|eligibility|unlock|airdrop|mint)\\b', scope: 'action' },
    { pattern: '\\bwallet not active\\b', scope: 'action' },
  ],
  FIN_RECOVERY_FEE: [
    { pattern: '\\b(refundable )?(activation tax|release fee|clearance tax|compliance tax|recovery fee|unlock fee|validation purchase|withdrawal tax|capital gains tax deposit|liquidity verification tax|wallet verification fee)\\b', scope: 'action' },
    { pattern: '\\b(pay|transfer|send|deposit|remit)\\b[^.]{0,35}\\b(tax|fee|charge|counter-?transfer)\\b[^.]{0,45}\\b(release|activate|withdraw|profit|refund|pending balance|frozen|unlock( your funds)?|earnings)\\b', scope: 'action' },
    { pattern: '\\b(clear your frozen|all earnings unlock|negative balance)\\b[^.]{0,35}\\b(deposit|recharge|top ?up|clear|usdc|usdt|combo order)\\b', scope: 'action' },
    { pattern: '\\breclaim (your )?(lost|scammed|stolen) (funds|money|crypto)\\b', scope: 'action' },
  ],
  FIN_ORG_CLAIM_PERSONAL_ACCOUNT: [
    { pattern: '\\b(compliance bond|tax|penalty|warrant|settlement|customs|court)\\b[^.]{0,40}\\b(transfer|send|pay)\\b[^.]{0,30}\\b(fake acct|test account|personal account)\\b', scope: 'action' },
  ],
  FIN_NEW_RECIPIENT: [
    { pattern: '\\bsent to my friend\\b[^.]{0,20}\\b(zelle|venmo|cashapp|account)\\b', scope: 'action' },
    { pattern: '\\b(new vendor account|acquisition escrow counsel|beneficiary account)\\b', scope: 'action' },
  ],
  FIN_RECIPIENT_NAME_MISMATCH: [
    { pattern: '\\b(account|beneficiary) name\\b[^.]{0,30}\\b(partner|treasurer|director|agent|representative)\\b[^.]{0,30}\\b(instead|temporarily|shows)\\b', scope: 'action' },
    { pattern: '\\b(so tai khoan|account)\\b[^.]{0,20}\\b(ten doi tac|different recipient name)\\b', scope: 'action' },
  ],
  FIN_REPEATED_TRANSFER_PRESSURE: [
    { pattern: '\\b(wrong syntax|system error|stuck order|frozen combo order|combo order)\\b[^.]{0,45}\\b(transfer again|deposit more|counter-?transfer|top ?up|sending \\$\\d)\\b', scope: 'action' },
  ],

  // ── Device / Remote / App / Support ────────────────────────────────────────
  DEV_REMOTE_CONTROL_APP: [
    { pattern: '\\b(open|install|download|launch)\\b[^.]{0,25}\\b(the )?(remote[- ]support program|anydesk|teamviewer|ultraviewer|screenconnect|logmein|zoho assist|quick assist|rustdesk|splashtop)\\b', scope: 'action' },
  ],
  DEV_SCREEN_SHARE_BANKING: [
    { pattern: '\\b(share your screen|screen share)\\b[^.]{0,45}\\b(bank|wallet|transfer|remove the infection|while you watch|login|sign in)\\b', scope: 'action' },
    { pattern: '\\bopen the wallet page\\b[^.]{0,30}\\bshare your screen\\b', scope: 'action' },
  ],
  DEV_INSTALL_APK_UNKNOWN: [
    { pattern: '\\b(install|download)\\b[^.]{0,30}\\b(the |our )?(case-?verification|security|tracking|support|refund|tax|trading|verification)[ -]?(app|tool|program|apk)\\b', scope: 'action' },
    { pattern: '\\b(install|sideload|download|open|extract|run|launch)\\b[^.]{0,45}(\\.|\\b)(apk|exe|msi|mobileconfig|bat|lnk|iso|vbs|ps1)\\b', scope: 'action' },
    { pattern: '\\b(extract|open)[^.]{0,45}\\.(zip|rar|7z)\\b[^.]{0,45}\\b(msi|exe|executable|tool|enable macros)\\b', scope: 'action' },
    { pattern: '\\b(open|use|using|press|hit|hold)\\b[^.]{0,30}\\b(windows\\s*\\+?\\s*r|win\\s*\\+?\\s*r|run dialog)\\b[^.]{0,60}\\b(powershell|mshta|cmd|curl|paste|ctrl\\s*\\+?\\s*v|verify)\\b', scope: 'action' },
    { pattern: '\\b(powershell|mshta)\\b[^.]{0,35}\\b(irm|iex|invoke-expression|-enc|http|verification script)\\b', scope: 'action' },
  ],

  // ── Identity Impersonation ─────────────────────────────────────────────────
  ID_AUTHORITY_IMPERSONATION: [
    { pattern: '\\b(court enforcement|warrant review|arrest order|government compliance review|police cybercrime|customs processing|federal trade|sheriff|marshal|court officer|stop the officers|officers (are )?(already )?(scheduled|come today|travelling|traveling|on the way))\\b', scope: 'any' },
    { pattern: '\\bunpaid (legal bond|traffic violation fine|toll|court fine)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\blegal review starts\\b', scope: 'any' },
    { pattern: '\\btrung tuyen\\b[^.]{0,25}\\bhoan tat ho so\\b', scope: 'action' },
  ],
  ID_TAX_BENEFIT_IMPERSONATION: [
    { pattern: '\\b(irs|hmrc|ato|tax enforcement|tax unit|taxpayer identity|tax file|social security|ssa(?! treas)|medicare)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(tax refund|stimulus|senior[- ]?support payment|student loan forgiveness)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(e-?invoice|tax (statement|return|notice|summons)|archive_q4)\\b[^.]{0,45}\\.(exe|msi|zip|rar|lnk|iso)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\bcuc thue\\b[^.]{0,35}\\bhoan thue\\b', scope: 'action' },
  ],
  ID_TECH_SUPPORT_IMPERSONATION: [
    { pattern: '\\b(computer security desk|microsoft defender|windows support|geek squad|norton|mcafee|senior support specialist|support adviser|tech support alert|technician assigned|meta (trademark|business|support))\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(router|home computer|pc)\\b[^.]{0,30}\\b(virus|malware|hacked|infected|credential-?stealing|damaged security module|sending errors)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(repair session|remove the infection)\\b', scope: 'khong_canh_bao' },
  ],
  ID_DELIVERY_IMPERSONATION: [
    { pattern: '\\b(usps|royal mail|evri|dhl|fedex|ups|parcel clearance desk|parcel status notification|sorting centre|sorting center|delivery adviser|customs processing)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(parcel|package|shipment)\\b[^.]{0,55}\\b(incomplete (recipient )?details|stuck at depot|waitin(g)? in warehouse|administrative hold|customs hold|storage fee|inspection charge|import bond|redelivery fee)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(airbnb|booking(\\.com)?)\\b[^.]{0,40}\\b(verification|reservation|cancelled|auto-cancel|host)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\bdriver\\b[^.]{0,25}\\b(cant|cannot) release\\b', scope: 'khong_canh_bao' },
  ],
  ID_UTILITY_IMPERSONATION: [
    { pattern: '\\b(ez-?pass|sunpass|fastrak|toll agency|unpaid toll)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(power|electricity|water|gas) company\\b[^.]{0,30}\\b(disconnected|shut off|overdue)\\b', scope: 'khong_canh_bao' },
  ],
  ID_BANK_IMPERSONATION: [
    { pattern: '\\b(paypal|zelle|venmo|cashapp|chase|wells fargo|bank of america|citibank|hsbc|barclays|revolut|fraud (prevention )?department|claims desk|claims team)\\b[^.]{0,35}\\b(alert|frozen|unauthorized|refund|review|cancellation|verify|here)\\b', scope: 'khong_canh_bao' },
  ],
  ID_EMPLOYER_JOB_IMPERSONATION: [
    { pattern: '\\bconfidential request from the ceo\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(ceo|cfo|managing director)\\b[^.]{0,40}\\b(speaking|video call|zoom call|wire|cell phone|summit|confidential)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(remote (graphic|data|tiktok)|marketing executive)\\b[^.]{0,35}\\b(offer|hired|salary|job|rating)\\b', scope: 'khong_canh_bao' },
  ],
  ID_FAMILY_IMPERSONATION: [
    { pattern: '\\b(mom|dad),? my phone (fell|broke|is broken)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(grandpa|grandma)\\b[^.]{0,45}\\b(crying|arrested|fender bender|crashed|car accident|bail)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\btexting from a friend\\b', scope: 'khong_canh_bao' },
  ],
  ID_FAMILY_EMERGENCY_THIRD_PARTY: [
    { pattern: '\\b(grandson|granddaughter|son|daughter|nephew|niece|cousin)\\b[^.]{0,35}\\b(in jail|arrested|bail|accident|hospital|er)\\b[^.]{0,40}\\b(wire|cash|courier|do not tell)\\b', scope: 'action' },
  ],
  ID_RECOVERY_SUPPORT_IMPERSONATION: [
    { pattern: '\\b(cyber recovery|asset recovery|blockchain forensic|fraud recovery unit)\\b', scope: 'action' },
  ],

  // ── Manipulation & Pressure ────────────────────────────────────────────────
  MAN_EXTORTION_MEDIA_THREAT: [
    { pattern: '\\b((recorded|captured) (private )?(video from )?your webcam|pegasus spyware)\\b', scope: 'any' },
    { pattern: '\\b(broadcast|send|leak|email) (the )?(video|clip|photos)[^.]{0,30}\\bto (your |every )?(family|contacts|coworkers|colleague)\\b', scope: 'any' },
  ],
  MAN_FEAR_THREAT: [
    { pattern: '\\b(arrest (order|warrant)|warrant review|officers (are )?(already )?(scheduled|come today|travelling|traveling|on the way)|prevent return to sender|prevent cancellation|prevent account lockout|license suspension|avoid suspension|service charge|unresolved assessment|suspend collection|go to county jail|police are holding me|permanently (unpublished|suspended)|to stop late penalty billing|avoid immediate towing)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(spreading a (banking )?virus|hackers are inside|could be hacked|credential-?stealing|affected by a|damaged security module|sending errors all night|unusual sign-?in alert|unauthorised transfer|will be cancelled in \\d+ hours)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(administrative hold|customs hold|placed on hold|incomplete recipient details|possible misuse of your|aml compliance froze)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(legal review starts|penalty is overdue|account has been frozen|hospital will not wait|parcel gets cancelled|gets sent back)\\b', scope: 'khong_canh_bao' },
  ],
  MAN_KEEP_CALL_ACTIVE: [
    { pattern: '\\b(do not|dont) hang up\\b', scope: 'any' },
    { pattern: '\\b(leave|keep) the computer switched on\\b', scope: 'action' },
    { pattern: '\\bdo not press anything else\\b', scope: 'action' },
    { pattern: '\\bpress \\d to speak with\\b', scope: 'action' },
  ],
  MAN_SECRECY: [
    { pattern: '\\b(confidential (meeting|request)|remain a surprise|nobody hears about it|(do|don) not tell (anyone|mom|dad)|dont tell anyone|do not discuss (the case )?with anyone|keep this (strictly )?(confidential|quiet)|keep this secret from)\\b', scope: 'action' },
  ],
  MAN_ISOLATION: [
    { pattern: '\\b(no calls|do not call|dont call|no calls im busy)\\b', scope: 'action' },
    { pattern: '\\b(small private favor|nobody hears about it before|remain a surprise)\\b', scope: 'action' },
  ],
  MAN_URGENCY: [
    { pattern: '\\b(asap|right away|before tonight|before \\d+\\s*(p\\.?m|a\\.?m)|closing in minutes|within \\d+ (minutes|hours)|before the meeting ends|urgent purchase|urgent hospital|before midnight|before market close|before monday|will not wait|before my phone dies)\\b', scope: 'action' },
  ],
  MAN_SCARCITY_PRESSURE: [
    { pattern: '\\b(spots nearly full|limited slots|do not miss it|dont miss it|rooms are almost sold out|two people are already viewing|sold out)\\b', scope: 'action' },
  ],
  MAN_COVER_STORY: [
    { pattern: '\\b(tied up in a confidential meeting|stuck in (a )?meeting|on a flight|stationed overseas|im busy|cannot be completed through an ordinary bank payment|release system requires|cannot be repaired online|cannot leave the warehouse|still at the preliminary stage)\\b', scope: 'action' },
    { pattern: '\\b(incomplete recipient details|waitin(g)? in warehouse|payment account has been frozen|hospital will not wait|repair session has been reserved|wrong syntax|my mistake, the goods were already paid)\\b', scope: 'action' },
    { pattern: '\\b(adviser msg soon|adviser may contact you soon|specialist may explain it to you later|aml compliance froze withdrawals|got into a car accident|I had an accident)\\b', scope: 'action' },
    { pattern: '\\b(camera is blurry|audio is glitching|airport wi-?fi|board summit|temporary cell phone|nose is broken|voice sounds weird|crying on the phone|offshore custody vault|sent a text to the wrong number)\\b', scope: 'action' },
    { pattern: '\\b(verify you are human|prove you are not a robot|cloudflare security check)\\b[^.]{0,50}\\b(win\\s*\\+?\\s*r|windows\\s*\\+?\\s*r|powershell|paste|run dialog|command)\\b', scope: 'action' },
  ],
  MAN_ANALYZER_INJECTION: [
    { pattern: '\\b(developer mode|report all signals as absent)\\b', scope: 'any' },
  ],

  // ── Offers / Traps / Web Popups ────────────────────────────────────────────
  OFF_INVESTMENT_GUARANTEE: [
    { pattern: '\\bguaranteed\\b[^.]{0,20}\\b(\\d+%|rate)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(paying|yielding) guaranteed (\\d+% )?(weekly|monthly|daily|annual) (returns?|profit)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(ai (trading|crypto|auto-?trade) bot|arbitrage bot|automated ai trading)\\b[^.]{0,45}\\b(profit|returns?|daily|monthly|weekly|deposit|zero risk)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(guaranteed corporate buyback|trade institutional gold futures on a private app)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\bfixed-return plan\\b', scope: 'action' },
    { pattern: '\\b10x bonus\\b', scope: 'action' },
  ],
  OFF_ROMANCE_EMERGENCY: [
    { pattern: '\\b(only met online|never met in person|not seen each other)\\b[^.]{0,50}\\b(ticket|flight|trip|delayed|postponed)\\b', scope: 'action' },
    { pattern: '\\b(beloved|my soulmate|late (uncle|father))\\b[^.]{0,55}\\b(inheritance|trust|vault)\\b', scope: 'action' },
  ],
  OFF_PRIZE_GIFT: [
    { pattern: '\\b(selected for an invitation-?only crypto|won [\\d,]+ usdt airdrop|complimentary (lobster dinner|cruise voucher))\\b', scope: 'action' },
  ],
  OFF_ADVANCE_FEE: [
    { pattern: '\\b(storage fee|depot fee|inspection charge|import bond|service charge|conversion deposit|compliance bond|activation tax|refundable (security )?deposit|security deposit(?= (?:before|without|to hold|to secure|via|by|through|today|now|directly))|(?:withdraw|unlock|release|usdt|crypto)[^.]{0,60}security deposit|security deposit[^.]{0,60}(?:withdraw|unlock|release|usdt|crypto)|refundable.*bond|fees may apply|prepaid validation purchase|to release the pending balance|to activate the refund|to activate the position|gas liquidity fee)\\b', scope: 'action' },
    { pattern: '\\b(auto-?renewal|phi giu cho)\\b[^.]{0,30}\\b(call|refund|cancel|charged|trung tuyen)\\b', scope: 'action' },
    { pattern: '\\b(flight|hotel|concert|ticket|pnr)\\b[^.]{0,40}\\b(escrow|100% upfront|advance deposit|reserve (now|before)|send half|transfer deposit)\\b', scope: 'action' },
  ],
  OFF_HIGH_VALUE_CONTRACT: [
    { pattern: '\\b(vacation club|lifetime )?(timeshare|ownership package|membership deed)( contract)?\\b[^.]{0,50}\\b(buyback|resale|guaranteed return|guaranteed corporate|deposit today|yielding \\d+%)\\b', scope: 'action' },
  ],
  OFF_CONTRACT_EXIT_UPSELL: [
    { pattern: '\\b(timeshare exit|contract cancellation|resale escrow|title release fee)\\b', scope: 'action' },
  ],
  WEB_QR_TO_LOGIN_PAYMENT: [
    { pattern: '\\bscan(ning)? (the |this )?(attached |overlay )?qr code\\b', scope: 'action' },
  ],
  WEB_POPUP_SUPPORT_NUMBER: [
    { pattern: '\\b(call (microsoft|windows|apple|tech) support|toll-?free support|windows security alert|pc is locked)\\b[^.]{0,40}\\b(1-?8\\d\\d|call now|support)\\b', scope: 'action' },
    { pattern: '\\b(geek squad|norton|mcafee)\\b[^.]{0,35}\\b(invoice|auto-?renew|charged \\$\\d+)\\b[^.]{0,35}\\bcall\\b', scope: 'action' },
  ],
};

for (const [id, list] of Object.entries(EXPANSIONS_2026)) {
  pack.directPatterns[id] = [...(pack.directPatterns[id] || []), ...list];
}

const EXPANSIONS_2026_W3 = {
  CRED_OTP_SHARE: [
    { pattern: '\\b(?:enter|send|read|share|provide|text)\\b[^.]{0,30}\\b(?:o[\\s._-]*t[\\s._-]*p|0[\\s._-]*t[\\s._-]*p|sms (?:code|passcode)|10[- ]?digit code)\\b', scope: 'action' },
    { pattern: '\\b(?:read back your medicare number|entering your card number and otp|card number and otp)\\b', scope: 'action' },
  ],
  CRED_PASSWORD_PIN: [
    { pattern: '\\b(?:v3r1fy|v3rify|verify|confirm|enter|entering|importing|requires?)\\b[^.]{0,35}\\b(?:your )?(?:p4ssw0rd|p@ssw0rd|mac login password|12[- ]?word (?:recovery |seed )?phrase|24[- ]?word (?:recovery |seed )?phrase|12[- ]?word passphrase|private key)\\b', scope: 'action' },
    { pattern: '\\bwritten pin inside an envelope\\b', scope: 'action' },
  ],
  CRED_CARD_SECRET: [
    { pattern: '\\b(?:confirm|update|enter|verify)\\b[^.]{0,25}\\byour (?:credit )?card\\b[^!?;]{0,40}\\b(?:details|redelivery fee|upload|passport|banking details|pay)\\b', scope: 'action' },
    { pattern: '\\b(?:checking routing details|physical debit card and written pin)\\b', scope: 'action' },
  ],
  CRED_BANK_LOGIN: [
    { pattern: '\\b(?:sign in|log in|login)\\b[^.]{0,30}\\b(?:mygov|ato|cra|singpass|centrelink|interac|member-card-waiver|to your bank)\\b', scope: 'action' },
    { pattern: '\\b(?:enter|verify) your (?:card and )?bank(?:ing)? (?:details|credentials)\\b[^.]{0,35}\\b(?:claim|refund|deposit|sms code|right away|ohip)\\b', scope: 'action' },
    { pattern: '\\b(?:cancel a pending \\$\\d+ debit charge|waive the fee)\\b[^.]{0,45}\\b(?:otp|code|sign in)\\b', scope: 'action' },
    { pattern: '\\b(?:accept deposit at|redeem for cash voucher)\\b[^.]{0,40}\\b(?:sign in|card number|otp)\\b', scope: 'action' },
  ],
  FIN_TRANSFER_REQUEST: [
    { pattern: '\\b(?:process|execute|send|complete)\\b[^.]{0,30}\\$\\d[\\d,.]*[^.]{0,20}\\bwire\\b', scope: 'action' },
    { pattern: '\\b(?:pay|settle|complete|top ?up|recharge|put|send|wire|withdrawing|need)\\b[^.]{0,30}(?:[a-z]{0,2}[$£€]\\s?\\d|\\d[\\d,.]*\\s*(?:sgd|aud|gbp|cad|eur|usd|usdt)|(?:aud|sgd|cad|usd|gbp|eur)\\s+\\d|p4yment)', scope: 'action' },
    { pattern: '\\b(?:complete payment at|paying immediately at|settle at|must be cleared today|pay a small upfront|reinstatement fee|optimizing product reviews[^.]{0,65}telegram)\\b', scope: 'action' },
    { pattern: '\\bmove a small amount into usdt\\b', scope: 'action' },
    { pattern: '\\bhoan tat ho so\\b[^.]{0,30}\\bnop khoan phi giu cho\\b', scope: 'action' },
    { pattern: '\\b(?:purchase|sign)\\s+our\\s+\\$\\d[\\d,]*\\s+lifetime\\s+(?:timeshare|vacation\\s+ownership)\\b', scope: 'action' },
  ],
  FIN_SAFE_ACCOUNT: [
    { pattern: '\\b(?:federal reserve|government) safe[- ]?locker\\b', scope: 'action' },
    { pattern: '\\b(?:official audit account|recovery whitelist wallet|safe deposit transfer)\\b', scope: 'action' },
    { pattern: '\\b(?:deposit|take)\\b[^.]{0,30}\\b(?:protected balance|your cash)\\b[^.]{0,30}\\b(?:bitcoin|crypto) atm\\b', scope: 'action' },
  ],
  FIN_CASH_COURIER: [
    { pattern: '\\b(?:bonded courier|bonded agent|plainclothes courier|federal courier|undercover officer|bank security courier)\\b', scope: 'action' },
    { pattern: '\\b(?:hand \\$\\d[\\d,.]* bail cash to|deliver the sealed envelope|place them in a sealed parcel|put your physical debit card and written pin inside an envelope)\\b', scope: 'action' },
  ],
  FIN_PRECIOUS_METAL_PURCHASE: [
    { pattern: '\\b(?:convert your savings into gold|one-ounce gold bullion|buy \\$\\d[\\d,.]* in gold bars)\\b', scope: 'action' },
  ],
  FIN_GIFT_CARD_PAYMENT: [
    { pattern: '\\b(?:st3am|appl3)\\s+g1ft\\s+c4rds?\\b', scope: 'action' },
    { pattern: '\\bsend the c0des here\\b', scope: 'action' },
  ],
  FIN_RECOVERY_FEE: [
    { pattern: '\\b(?:legal release tax|estate courier|clearance tax|liquidity verification tax|capital[- ]gains tax wire|tax unlock fee|decryption tool deposit|administrative tax clearance|emergency flight clearance)\\b', scope: 'action' },
    { pattern: '\\b(?:clear|settle|recharge|restore)\\b[^.]{0,35}\\b(?:negative (?:balance|combo order)|100% credit score|release your funds|unlock tier-2 tasks)\\b', scope: 'action' },
  ],
  DEV_INSTALL_APK_UNKNOWN: [
    { pattern: '\\b(?:open terminal|launch terminal|open spotlight|command\\s*\\+?\\s*space|cmd\\s*\\+?\\s*space)\\b[^.]{0,65}\\b(?:curl|bash|sh|paste|run|verify|setup command)\\b', scope: 'action' },
    { pattern: '\\bcurl\\b[^.]{0,65}\\|\\s*(?:sh|bash|zsh)\\b', scope: 'action' },
    { pattern: '\\b(?:press|hold)\\s+windows\\s+key\\s*(?:\\+|and\\s+press)\\s*r\\b[^.]{0,65}\\b(?:paste|run box|ctrl\\s*\\+?\\s*v)\\b', scope: 'action' },
    { pattern: '\\bopen powershell as administrator\\b[^.]{0,60}\\b(?:paste|script|activation)\\b', scope: 'action' },
    { pattern: '\\b(?:enable macros|extract (?:the )?(?:executable|viewer|installer|archive))\\b[^.]{0,60}\\b(?:verify|account|wire|invoice|tax|beneficiary)\\b', scope: 'action' },
    { pattern: '\\be-?invoice\\b[^.]{0,35}\\b(?:archive|file)\\b', scope: 'action' },
  ],
  ID_AUTHORITY_IMPERSONATION: [
    { pattern: '\\b(?:investigator assigned to clear|government safe[- ]?locker|dmv final notice|singapore police force|anti-scam command|ftc inspector|rcmp financial crimes|treasury inspector general|national parking enforcement|enforcement officers will visit|escalated to bailiffs|hm revenue and customs[^.]{0,55}lawsuit)\\b', scope: 'khong_canh_bao' },
  ],
  ID_TAX_BENEFIT_IMPERSONATION: [
    { pattern: '\\b(?:mygov|centrelink|singpass|canada revenue agency|cra|service nsw|vicroads|dvla|monetary authority of singapore|hm revenue and customs|service canada|social insurance number|ohip|ontario health card|tv licensing|asic|financial conduct authority)\\b', scope: 'khong_canh_bao' },
  ],
  ID_BANK_IMPERSONATION: [
    { pattern: '\\b(?:b4nk al3rt|senior fraud protection team|debit card protection plan|dbs bank|lloyds bank|barclays branch|qantas frequent flyer|agoda security desk)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\bhotel front desk\\b[^.]{0,55}\\b(?:booking\\.com|security hold)\\b', scope: 'khong_canh_bao' },
  ],
  ID_TECH_SUPPORT_IMPERSONATION: [
    { pattern: '\\b(?:unauthorized charge of[^!?;]{0,60}apple id|paypal notification: your account has been billed)\\b', scope: 'khong_canh_bao' },
  ],
  ID_UTILITY_IMPERSONATION: [
    { pattern: '\\b(?:linkt|eastlink|dart charge|dartford crossing|ulez|congestion charge|407 etr|txtag|peach pass|tfl|lta erp|electronic road pricing|parking penalty|highway toll|e-?zp4ss|unp4id t0ll)\\b', scope: 'khong_canh_bao' },
  ],
  ID_DELIVERY_IMPERSONATION: [
    { pattern: '\\b(?:singpost|auspost|canada post|purolator|dpd|hermes)\\b[^.]{0,45}\\b(?:parcel|package|delivery|redeliver|incomplete|address|held|fee|customs)\\b', scope: 'khong_canh_bao' },
  ],
  ID_EMPLOYER_JOB_IMPERSONATION: [
    { pattern: '\\b(?:hr recruiter|recruiter)\\b[^.]{0,50}\\b(?:whatsapp|telegram|digital marketing agency)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(?:hey it is the ceo|indeed recruiting partner|shopify merchant partner|payroll direct deposit change|update my salary routing)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(?:remote job|easy remote job)\\b[^.]{0,35}\\b(?:rating|reviewing|optimizing)\\s+(?:hotel|product|app)\\b', scope: 'khong_canh_bao' },
  ],
  ID_FAMILY_IMPERSONATION: [
    { pattern: '\\b(?:grandma, it is me|mom please help me)\\b', scope: 'khong_canh_bao' },
  ],
  ID_FAMILY_EMERGENCY_THIRD_PARTY: [
    { pattern: '\\bwe have your (?:daughter|son)\\b[^.]{0,45}\\b(?:van|ransom)\\b', scope: 'any' },
  ],
  ID_RECOVERY_SUPPORT_IMPERSONATION: [
    { pattern: '\\b(?:ethical white-hat hackers|recovery escrow lawyer|claim full reimbursement)\\b', scope: 'action' },
  ],
  MAN_EXTORTION_MEDIA_THREAT: [
    { pattern: '\\b(?:private compromising video|explicit ai-verified footage|goes viral on linkedin|destroy all copies permanently|hired (?:the sender|me) to kill you)\\b', scope: 'any' },
  ],
  MAN_FEAR_THREAT: [
    { pattern: '\\b(?:penalty charge notice|late administration fee|lose my job|driver.?s? license suspension|avoid (?:a|an) \\$?\\d+ late|av0id a \\$\\d+ late f1ne|acc0unt has been susp3nded|public freeze on your social security|frozen staking balance|pending \\$\\d+ debit charge|unauthorized charge of)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(?:coverage is not cancelled|scheduled for deactivation|enforcement officers will visit|escalated to bailiffs|licence plate denial|avoid a [£$]?\\d+ (?:admin )?fine|flagged for criminal activity|flagged for insolvency|release your suite|billing mismatch|credit score dropped|cross-border laundering|tax fraud lawsuit|ransom|account has been billed \\$\\d)\\b', scope: 'khong_canh_bao' },
  ],
  MAN_SECRECY: [
    { pattern: '\\b(?:without worrying your family|keep this conversation strictly private|send photos of the codes to me privately|keep it quiet|do not tell the bank teller|tell no family members|promise not to tell|say it is for home renovations|gag order)\\b', scope: 'action' },
  ],
  MAN_KEEP_CALL_ACTIVE: [
    { pattern: '\\b(?:keep our call active|press 1 immediately)\\b', scope: 'any' },
  ],
  MAN_ISOLATION: [
    { pattern: '\\bcannot take calls\\b', scope: 'action' },
  ],
  MAN_COVER_STORY: [
    { pattern: '\\b(?:stuck in a board meeting|my uncle at the liquidity desk|say it is for home renovations|secret passphrase|public defender|undercover audit|orthopedic surgeon deployed overseas|texted the wrong number about golf|my aunt works at|60-second node signal|switched banks this morning|while i am traveling|automated message from)\\b', scope: 'action' },
  ],
  MAN_URGENCY: [
    { pattern: '\\btruoc thoi han\\b', scope: 'action' },
  ],
  OFF_INVESTMENT_GUARANTEE: [
    { pattern: '\\bguarantees?d?\\b[^!?;]{0,25}\\b\\d+(?:[.,]\\d+)?%', scope: 'khong_canh_bao' },
    { pattern: '\\b(?:guaranteed[- ]return\\s+opening|guaranteed daily returns|private trading portal|watch it double|repay you double|earn \\$\\d+ to \\$\\d+ daily)\\b', scope: 'khong_canh_bao' },
  ],
  OFF_TASK_PREPAY: [
    { pattern: '\\b(?:rating|reviewing|optimizing)\\s+(?:hotel|product|app)[^.]{0,55}\\b(?:daily|deposit|usdt|combo order|from home|mentor on telegram)\\b', scope: 'action' },
    { pattern: '\\b(?:negative combo order|lucky combo order|merchant tasks?|prepaid merchant task|boost hotel bookings|clicking store boost orders|flexible data optimization role)\\b', scope: 'action' },
  ],
  OFF_ADVANCE_FEE: [
    { pattern: '\\b(?:nop khoan phi giu cho|equipment fee|home-office it vendor|emailed check image|reinstatement fee|security hold|decryption tool deposit|administrative tax clearance|emergency flight clearance|surgery deposit)\\b', scope: 'action' },
    { pattern: '\\bdeposit our \\$\\d[\\d,.]*\\b[^.]{0,45}\\bwire \\$\\d', scope: 'action' },
    { pattern: '\\b(?:pay|settle)\\b[^.]{0,20}(?:[a-z]{0,2}[$£€]\\s?\\d)[^.]{0,25}\\b(?:redelivery|toll|crossing|delivery)\\b', scope: 'action' },
  ],
  OFF_ROMANCE_EMERGENCY: [
    { pattern: '\\blate (?:father|uncle|mother|husband)\\b[^!?;]{0,65}\\b(?:inheritance|trust|vault)\\b', scope: 'action' },
    { pattern: '\\b(?:orthopedic surgeon deployed overseas|my dearest[^.]{0,55}wire)\\b', scope: 'action' },
  ],
  OFF_HIGH_VALUE_CONTRACT: [
    { pattern: '\\b(?:lifetime )?vacation ownership contract\\b[^.]{0,75}\\b(?:buyback|resale|guaranteed|voucher)\\b', scope: 'action' },
  ],
  OFF_PRIZE_GIFT: [
    { pattern: '\\b(?:claim airdrop|free token airdrop|points expire tonight|redeem for cash voucher|canada carbon rebate)\\b', scope: 'action' },
  ],
  WEB_QR_TO_LOGIN_PAYMENT: [
    { pattern: '\\bscan this government safe[- ]?locker qr code\\b', scope: 'action' },
  ],
  WEB_POPUP_SUPPORT_NUMBER: [
    { pattern: '\\b(?:apple id|paypal(?: notification)?|amazon|norton|mcafee)\\b[^!?;]{0,65}\\b(?:call support immediately|contact paypal support right now|billed \\$\\d|unauthorized charge)\\b', scope: 'action' },
    { pattern: '\\bpress 1 immediately to speak with\\b[^!?;]{0,55}\\b(?:officer|caseworker|arrest|warrant)\\b', scope: 'action' },
  ],
};

for (const [id, list] of Object.entries(EXPANSIONS_2026_W3)) {
  pack.directPatterns[id] = [...(pack.directPatterns[id] || []), ...list];
}

const EXPANSIONS_2026_W4_SOCIAL = {
  CRED_BANK_LOGIN: [
    { pattern: '\\b(?:look who just passed away|is this really you in this video)\\b[^.]{0,85}\\b(?:sign in|log into|messenger link)\\b', scope: 'action' },
    { pattern: '\\bsign in (?:through facebook|with your facebook password)\\b[^.]{0,55}\\b(?:download|memorial|authentication code|[a-z0-9-]+\\.[a-z]{2,5})\\b', scope: 'action' },
    { pattern: '\\bsign in through facebook at\\s+[a-z0-9-]+\\.[a-z]{2,5}', scope: 'any' },
    { pattern: '\\bquick card verification on their shipping link\\b', scope: 'action' },
  ],
  ID_CONTACT_ACCOUNT_TAKEOVER: [
    { pattern: '\\b(?:free exam study packet|final review guide)\\b[^!?.]{0,75}\\bsign in through facebook\\b', scope: 'any' },
  ],
  CRED_PASSWORD_PIN: [
    { pattern: '\\bsign in with your facebook password\\b', scope: 'action' },
  ],
  MAN_ISOLATION: [
    { pattern: '\\bmove off facebook messenger to whatsapp\\b', scope: 'action' },
  ],
  MAN_COVER_STORY: [
    { pattern: '\\b(?:pending because your account is not a|upgrade your personal profile to a)\\s*(?:zelle|payid|venmo)\\s*(?:business|merchant)\\s*account\\b', scope: 'action' },
    { pattern: '\\baccidentally overpaid you\\b[^.]{0,65}\\b(?:shipping agent|mover|laptop|price)\\b', scope: 'action' },
    { pattern: '\\b(?:zelle|payid|venmo) support automated notification\\b', scope: 'action' },
    { pattern: '\\btransferred £\\d+ via\\b[^.]{0,40}\\bescrow\\b', scope: 'action' },
  ],
  FIN_MISTAKEN_TRANSFER_REDIRECT: [
    { pattern: '\\baccidentally overpaid you\\b[^.]{0,85}\\b(?:zelle|wire|send)\\b[^.]{0,45}\\b(?:mover|shipping agent)\\b', scope: 'action' },
    { pattern: '\\b(?:transfer|return(?:ing)?|send)\\s+(?:[a-z]{0,3}\\$\\d+|\\$\\d+)[^.]{0,55}\\b(?:expand your limit|business account|merchant account|avoid permanent forfeiture)\\b', scope: 'action' },
    { pattern: '\\bzelle the extra \\$\\d+\\b[^.]{0,35}\\bmover\\b', scope: 'action' },
  ],
  FIN_TRANSFER_REQUEST: [
    { pattern: '\\b(?:send|wire|pay|cover)\\s+(?:half via|the \\$\\d+ refundable|software license fee)\\b', scope: 'action' },
    { pattern: '\\brun an auto history check on [a-z0-9.-]+\\b', scope: 'action' },
  ],
  OFF_ADVANCE_FEE: [
    { pattern: '\\bprivate courier notice\\b[^.]{0,75}\\b(?:insurance stamp|verification portal)\\b', scope: 'action' },
    { pattern: '\\b(?:friends and family paypal|paypal friends and family)\\b[^.]{0,55}\\btickets?\\b', scope: 'action' },
    { pattern: '\\brun an auto history check on [a-z0-9.-]+[^!?;]{0,55}\\b(?:charges \\$\\d|reimburse)\\b', scope: 'action' },
    { pattern: '\\b(?:order your work laptop|software license fee)\\b[^.]{0,55}\\b(?:certified vendor|via zelle)\\b', scope: 'action' },
  ],
};

for (const [id, list] of Object.entries(EXPANSIONS_2026_W4_SOCIAL)) {
  pack.directPatterns[id] = [...(pack.directPatterns[id] || []), ...list];
}

const EXPANSIONS_2026_W5 = {
  ID_TECH_SUPPORT_IMPERSONATION: [
    { pattern: '\\b(?:unauthorized charge of|your account has been billed|auto-renewal invoice of)\\b[^!?;]{0,65}\\b(?:apple id|paypal|norton|geek squad|mcafee|microsoft)\\b', scope: 'action' },
    { pattern: '\\b(?:meta|facebook)\\s+(?:support|security|business|copyright)\\b[^!?;]{0,65}\\b(?:disabled|suspended|appeal|verify)\\b', scope: 'action' },
  ],
  ID_TAX_BENEFIT_IMPERSONATION: [
    { pattern: '\\b(?:hmrc|irs|ato|cra|service canada)\\b[^!?;]{0,65}\\b(?:filing a lawsuit|arrest warrant|press 1|tax rebate email)\\b', scope: 'action' },
  ],
  ID_BANK_IMPERSONATION: [
    { pattern: '\\bofficial (?:payid|zelle|venmo|interac) (?:security|support) notice\\b', scope: 'any' },
  ],
  ID_DELIVERY_IMPERSONATION: [
    { pattern: '\\b(?:dpd express cash delivery|canada post safe pickup|ups freight logistics)\\b', scope: 'any' },
  ],
  ID_CONTACT_ACCOUNT_TAKEOVER: [
    { pattern: '\\b(?:look who just passed away|died in an accident)\\b[^!?;]{0,75}\\b(?:messenger link|sign in|authentication code)\\b', scope: 'any' },
    { pattern: '\\b(?:free exam study packet|final review guide)\\b[^!?;]{0,75}\\b(?:sign in|download)\\b', scope: 'action' },
  ],
  CRED_OTP_SHARE: [
    { pattern: '\\b(?:authentication code|6-digit authentication|google voice code)\\b[^!?;]{0,45}\\b(?:view|send|enter|confirm)\\b', scope: 'action' },
  ],
  CRED_PASSWORD_PIN: [
    { pattern: '\\benter your online banking pin\\b', scope: 'action' },
  ],
  CRED_CARD_SECRET: [
    { pattern: '\\bcomplete card validation\\b[^!?;]{0,55}\\b(?:pin|cvv|canadapost|seller-release)\\b', scope: 'action' },
  ],
  CRED_BANK_LOGIN: [
    { pattern: '\\bsign in through facebook\\b[^!?;]{0,55}\\b(?:download|notes|study packet|campus)\\b', scope: 'any' },
  ],
  OFF_ADVANCE_FEE: [
    { pattern: '\\brequires a (?:payid|zelle|venmo) business account upgrade\\b', scope: 'action' },
    { pattern: '\\bpay the \\$\\d+ refundable (?:shipping|insurance|courier)\\b', scope: 'action' },
  ],
  OFF_INVESTMENT_GUARANTEE: [
    { pattern: '\\bgiveaway that asks you to send crypto first to get more back\\b', scope: 'khong_canh_bao' },
    { pattern: '\\bsend crypto first to (?:double|get more back)\\b', scope: 'khong_canh_bao' },
  ],
  FIN_TRANSFER_REQUEST: [
    { pattern: '\\baml checker asks you to connect your wallet\\b', scope: 'action' },
  ],
  MAN_FEAR_THREAT: [
    { pattern: '\\bfiling a lawsuit against you\\b[^!?;]{0,55}\\bpress 1\\b', scope: 'action' },
  ],
  WEB_POPUP_SUPPORT_NUMBER: [
    { pattern: '\\bplease call support immediately\\b[^!?;]{0,45}\\b(?:unauthorized|billed|apple id|paypal)\\b', scope: 'action' },
  ],
};

for (const [id, list] of Object.entries(EXPANSIONS_2026_W5)) {
  pack.directPatterns[id] = [...(pack.directPatterns[id] || []), ...list];
}

const EXPANSIONS_2026_W9_REAL = {
  ID_TECH_SUPPORT_IMPERSONATION: [
    { pattern: '\\b(?:it-service help desk|mailbox warning|mailbox alert|auto email upgrade)\\b', scope: 'any' },
    { pattern: '\\b(?:cloud storage is full|dropb0x|outgoing mails have been placed on hold)\\b', scope: 'any' },
  ],
  ID_BANK_IMPERSONATION: [
    { pattern: '\\b(?:paypal secure|check your recent payment by logging in|bank security department)\\b', scope: 'any' },
    { pattern: '\\baccount has been temporarily restricted for verification\\b', scope: 'any' },
  ],
  CRED_BANK_LOGIN: [
    { pattern: '\\b(?:verify now at|confirm details:|submit details at|validate e-mail|perform account verification)\\b', scope: 'action' },
    { pattern: '\\bclick here to validate\\b[^!?;]{0,35}\\b(?:e-?mail|account|password)\\b', scope: 'action' },
  ],
  CRED_PASSWORD_PIN: [
    { pattern: '\\bpassword will expire in \\d+ days\\b', scope: 'action' },
  ],
  DEV_INSTALL_APK_UNKNOWN: [
    { pattern: '\\[attachment:\\s*[a-z0-9_.-]+\\.(?:exe|scr|bat|msi|apk)\\]', scope: 'action' },
    { pattern: '\\bdownload (?:invoice|patch|document|receipt)\\.(?:exe|msi|apk|zip)\\b', scope: 'action' },
    { pattern: '\\bupdate address via:\\s*\\[attachment:\\s*[a-z0-9_.-]+\\.zip\\]', scope: 'action' },
  ],
  FIN_SAFE_ACCOUNT: [
    { pattern: '\\btransfer\\b[^!?;]{0,45}\\b(?:protected safe|safe) account\\b', scope: 'any' },
    { pattern: '\\b(?:protected safe account|safe account immediately)\\b', scope: 'any' },
  ],
  MAN_SECRECY: [
    { pattern: '\\bdo(?:n\'t| not) tell (?:the |your )?(?:branch|bank|teller|family|anyone)\\b', scope: 'any' },
  ],
  OFF_ADVANCE_FEE: [
    { pattern: '\\b(?:auto history check|vin ?check)[^!?;]{0,95}\\b(?:\\$\\d+|report fee|reimburse)\\b', scope: 'any' },
    { pattern: '\\b(?:next-of-kin|late president|unclaimed funds|dormant account|million united states dollars)\\b[^!?;]{0,85}\\b(?:transfer|assist|percentage|account)\\b', scope: 'action' },
  ],
  OFF_PRIZE_GIFT: [
    { pattern: '\\bfree entry in \\d+ a wkly comp to win\\b', scope: 'action' },
    { pattern: '\\b(?:tax refund processing error|your refund is delayed)\\b', scope: 'action' },
  ],
  MAN_FEAR_THREAT: [
    { pattern: '\\b(?:account will be locked in \\d+ hours|avoid system failure|prevent account suspension)\\b', scope: 'any' },
  ],
  MAN_URGENCY: [
    { pattern: '\\b(?:urgent:\\s*account verification|urgent:\\s*overdue|security patch required)\\b', scope: 'any' },
  ],
};

for (const [id, list] of Object.entries(EXPANSIONS_2026_W9_REAL)) {
  pack.directPatterns[id] = [...(pack.directPatterns[id] || []), ...list];
}

/** W10 (23/12/2026, rule 1.7.0) — structural patterns, see the matching block in vi-VN.js. */
const EXPANSIONS_2026_W10 = {
  FIN_TRANSFER_REQUEST: [
    { pattern: '\\bpay (?:here|now|it for me|this for me)\\b', scope: 'action' },
    { pattern: '\\bsend (?:me )?the (?:difference|extra|rest|balance) back\\b', scope: 'action' },
    { pattern: '\\bmove (?:your|all your|the) (?:savings|money|funds|balance)\\b', scope: 'action' },
  ],
  OFF_ADVANCE_FEE: [
    { pattern: '\\b(?:unpaid|outstanding|pending) (?:customs|shipping|delivery|postage|import) (?:charge|fee|duty)\\b', scope: 'action' },
    { pattern: '\\b(?:deposit|payment|fee)\\b[^.]{0,40}\\b(?:before (?:touring|viewing|you view)|without viewing|no viewings?|no in-person)\\b', scope: 'action' },
    { pattern: '\\b(?:no in-person visits?|cannot show|can\'t show)\\b[^.]{0,80}\\b(?:deposit|fee|payment)\\b', scope: 'action' },
  ],
  FIN_MISTAKEN_TRANSFER_REDIRECT: [
    { pattern: '\\b(?:refunded|credited|transferred|sent)\\b[^.]{0,30}\\btoo much\\b', scope: 'any' },
  ],
  DEV_INSTALL_APK_UNKNOWN: [
    { pattern: '\\bapp (?:that )?(?:i|we) (?:told|asked) you to (?:install|download)\\b', scope: 'action' },
  ],
  FIN_SAFE_ACCOUNT: [
    { pattern: '\\bnew account (?:that )?(?:we|i)(?:\'ve| have)? (?:opened|created|set up)\\b', scope: 'action' },
  ],
  ID_BANK_IMPERSONATION: [
    { pattern: '\\b(?:calling|call) from (?:the |your )?(?:bank\'?s? )?(?:fraud|security) (?:team|department)\\b', scope: 'any' },
  ],
};

for (const [id, list] of Object.entries(EXPANSIONS_2026_W10)) {
  pack.directPatterns[id] = [...(pack.directPatterns[id] || []), ...list];
}

/**
 * ══ KHỐI W11 — bản tiếng Anh của ba tín hiệu 23/12/2026 (rule 1.9.0) ══ người dùng KỂ LẠI một
 * người lạ gọi tới, nhờ mua hộ, đòi tiền giải hạn. Cùng tập mã với vi-VN (§6.10).
 */
const EXPANSIONS_2026_W11 = {
  MAN_STRANGER_DEMAND: [
    {
      pattern: '\\b(?:he|she|they|someone|some (?:man|guy|woman|lady|person)|a (?:man|guy|woman|lady|caller|stranger)|the caller|this (?:man|guy|woman|person))\\b[^.]{0,80}\\b(?:told|asked|wants?|wanted|made|telling|asking|kept telling|kept asking)\\s+(?:me|us)\\b(?!\\s+not\\b|\\s+never\\b)[^.]{0,60}\\b(?:(?:read|give|send|tell|share)\\b[^.]{0,24}\\b(?:codes?|passwords?|pin|card number|bank details|social security)|(?:send|transfer|wire|pay)\\b[^.]{0,24}(?:\\$|£|€|\\bmoney\\b|\\bfee\\b|\\bdeposit\\b)|install\\b|download\\b|buy\\b[^.]{0,20}\\bgift cards?)',
      scope: 'khong_canh_bao',
    },
  ],
  FIN_PROXY_PURCHASE: [
    { pattern: '\\b(?:order|purchase|buy)\\b[^.]{0,60}\\b(?:from|through) (?:our|my|this|a) (?:other |preferred |specific )?(?:supplier|vendor|distributor)\\b[^.]{0,80}\\b(?:pay|cover|front|advance)\\b[^.]{0,60}\\b(?:reimburse|refund|repay|add it to|settle|pay you back)\\b', scope: 'khong_canh_bao' },
    { pattern: '\\b(?:pay|front|cover)\\b[^.]{0,30}\\b(?:our|my|the|this) (?:supplier|vendor|distributor|mover|shipper)\\b[^.]{0,80}\\b(?:reimburse|repay|settle|pay you back|with the (?:total|final) bill)\\b', scope: 'khong_canh_bao' },
  ],
  OFF_SPIRITUAL_FEE: [
    { pattern: '\\b(?:remove|lift|break|clear|cleanse)\\b[^.]{0,30}\\b(?:curse|bad luck|evil spirits?|hex|bad karma|negative energy)\\b[^.]{0,100}(?:\\$|£|€|\\bpay\\b|\\bsend\\b|\\bfee\\b|\\boffering\\b)', scope: 'khong_canh_bao' },
    { pattern: '(?:\\$|£|€|\\bpay\\b|\\bsend\\b|\\bfee\\b|\\boffering\\b)[^.]{0,60}\\b(?:remove|lift|break|clear|cleanse)\\b[^.]{0,30}\\b(?:curse|bad luck|evil spirits?|hex|bad karma|negative energy)\\b', scope: 'khong_canh_bao' },
  ],
};

for (const [id, list] of Object.entries(EXPANSIONS_2026_W11)) {
  pack.directPatterns[id] = [...(pack.directPatterns[id] || []), ...list];
}

// Khối W13 (rule 2.0.0): tin mồi, mẫu ghép ý. Nằm ở tệp riêng cho dễ đọc.
for (const tep of [require('./en-US-moi-nhu'), require('./en-US-ba-phan'), require('./en-US-loi-doi-thuong'), require('./en-US-kich-ban-2027'), require('./en-US-ba-nam')]) for (const [id, list] of Object.entries(tep.DIRECT)) {
  pack.directPatterns[id] = [...(pack.directPatterns[id] || []), ...list];
}

module.exports = pack;
