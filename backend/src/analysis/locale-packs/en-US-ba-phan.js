'use strict';
/**
 * ══════ KHỐI W14 — BẢN TIẾNG ANH (rule 2.1.0, 23/12/2026) ══════
 * Cùng khung ba phần với vi-VN-ba-phan.js: AI XƯNG · CỚ GÌ · ĐÒI GÌ. Mỗi phần chỉ nổ khi hai
 * phần kia có mặt gần đó. Nguồn chiêu (FTC 10–12/2026): xem `eval/tet-2027/README.md`.
 */
const w = (s) => '\\b(?:' + s + ')\\b';
const hoac = (...ds) => '(?:' + ds.join('|') + ')';
const WARN = w('scams?|scammers?|fraudsters?|beware|be aware|never (?:ask|tell|send|share|give|buy|pay|let|move|read)|gave a talk|we will not (?:ask|call)|won.t ask|do not (?:share|give|reply)|don.t (?:share|give)|will ever (?:ask|tell)|no government agency|reportfraud');
const Y = (pattern, cung, them = {}) => ({
  pattern, cung, scope: 'khong_canh_bao', toanTin: true, daiNhat: 700, ...them, khong: [WARN, ...(them.khong || [])],
});
const TIEN = '(?:[$£€]\\s*\\d[\\d,.]*k?|\\b\\d[\\d,.]*\\s*(?:dollars|pounds|euros|usd)\\b)';

const CONG_QUYEN = w('ftc|chairman|federal (?:agent|officer|trade commission)|fbi|police|sheriff|officer|detective|marshals?|customs|homeland security|court|district attorney');
const PHUC_LOI = w('social security administration|social security office|irs|medicare|veterans? (?:benefits|affairs|relief fund)|department of veterans affairs|benefits office|passport (?:agency|office|agent|services)|hmrc|dwp');
const NGAN_HANG = w('your bank|the bank|fraud (?:department|team|unit)|(?:from|with) (?:chase|wells fargo|bank of america|barclays|hsbc)');
const VIEC = w('you are hired|you\'re hired|you got the job|new employer|our vendor|your (?:first|starter) (?:check|cheque)|equipment');
const VAN_CHUYEN = w('shipper|courier company|airline|pet transport|delivery agent|shipping agent|movers?');
/** Retold by the older person: the asker is a stranger on the phone, not family. */
const KE_LAI = w('(?:man|woman|lady|gentleman|guy|fella|fellow|bloke|chap|caller|voice|agent|technician|person|girl|boy) (?:on the (?:phone|line|other end)|from|called|rang|phoned|who|at (?:the|my) door)|(?:he|she|they) (?:said|says|told|asked|wanted|had|got|made|walked|talked|needed|insisted|kept)(?: (?:me|us|i|that|to))?');
const MOI_VAI = hoac(KE_LAI, CONG_QUYEN, PHUC_LOI, NGAN_HANG, VIEC, VAN_CHUYEN);

const MOI_CO = w('until the case|case is cleared|clear your name|under investigation|used (?:for|in) (?:a )?(?:crimes?|fraud)|linked to|deactivated|suspended|warrant|safekeeping|keep it safe|protect (?:it|your (?:money|savings))|hackers?|compromised'
  + '|overpaid|overpayment|will stop|expedite|speed up|renewal|insurance|refundable|crate|held at|stays at|check for equipment|deposit (?:it|the check)|reinstatement|processing fee|bail|accident|car crash'
  + '|virus|infected|fraud|suspicious|refund|won|prize|by (?:accident|mistake)|police|arrest|lawsuit|investigation|problem with my|locked|closed|cancel(?:led|ed)?|shut off|cut off|new card|roof|inheritance|customs|bills?|safe|secure|before (?:it|they)|or else');

const DOI_TIEN_MAT = w('(?:put|place|pack|wrap|seal|hide)[^.]{0,40}(?:shoe ?box|box|envelope|bag|package)|mail (?:it|the cash|the money|cash)|cash[^.]{0,40}(?:courier|pick(?:ed)? up|mail)|send (?:it|the cash|the money)[^.]{0,12} by courier|(?:pick up|collect) the (?:cash|money)');
const TIEN_MAT = w('cash|savings|money|withdraw|gold');
const DOI_TIEN = hoac(
  w('(?:return|send|pay|wire|transfer|forward|refund)[^.]{0,45}(?:zelle|wire|venmo|cash ?app|paypal|western union|moneygram|bitcoin|crypto|the rest|gift cards?|bank transfer)'),
  w('send it by (?:zelle|wire|venmo)|send the rest|keep ' + '[$£€]?\\d+[^.]{0,20} and send'));
/** Acts described the way people describe them afterwards. */
const DOI_MA = w('(?:read|give|gave|tell|told|text|send|forward|repeat)(?:ing)?[^.]{0,40}(?:codes?|digits|six numbers|pin|password|passcode)|(?:codes?|digits)[^.]{0,30}(?:read (?:it|them|back|out)|back to (?:him|her|them)|to (?:him|her|them))');
const DOI_THE = w('(?:numbers? (?:off|on|from) (?:the |my )?(?:back|front|card)|long number|three (?:digits|numbers) on the back|sort code)');
const DOI_MAY = w('(?:download|install|put)[^.]{0,40}(?:app|program|programme|software|anydesk|teamviewer|something)[^.]{0,60}(?:see my screen|so (?:he|she|they) can|take over|control|fix|help)|(?:let|give|gave) (?:him|her|them)[^.]{0,30}(?:my computer|my screen|remote|control|access|laptop)|moving (?:my|the) (?:mouse|cursor)|(?:he|she|they) (?:took over|was in|got into) my (?:computer|laptop|phone)');
const DOI_THE_QUA = w('(?:buy|bought|get|got|pick up|picked up|purchase)[^.]{0,40}(?:gift cards?|(?:apple|google play|steam|target|amazon|vanilla) cards?|vouchers)|scratch(?:ed)? (?:off|the)[^.]{0,30}(?:back|numbers?|codes?|silver)');
const DOI_COIN = w('(?:bitcoin|crypto) (?:machine|atm|kiosk|wallet|account)|(?:put|deposit|feed|turn|convert)[^.]{0,40}(?:bitcoin|crypto|usdt)');
const DOI_VANG = w('(?:buy|bought|turn|convert|purchase)[^.]{0,40}gold (?:bars?|coins?)|gold (?:bars?|coins?)[^.]{0,60}(?:courier|driver|pick|collect|hand)');
const DOI_CHUYEN_KE = w('(?:move|transfer|wire|send|sent|transferred|moved|take out|took out|withdraw|withdrew)[^.]{0,50}(?:savings|money|cash|funds|thousand|[$£€] ?\\d+|new account|another account|everything)');
const DOI_SSN = w('(?:give|send|confirm|provide|read|photo of|verify)[^.]{0,30}(?:social security (?:number|card)|ssn|driver\'?s licen[cs]e|passport number|date of birth)');
const MOI_DOI = hoac(DOI_MA, DOI_THE, DOI_MAY, DOI_THE_QUA, DOI_COIN, DOI_VANG, DOI_CHUYEN_KE, DOI_TIEN_MAT, DOI_TIEN, DOI_SSN);

/** A relative or the branch in person: the retelling frame stays quiet. */
const NGUOI_NHA = { khong: [w('my (?:son|daughter|grandson|granddaughter|husband|wife|nephew|niece) (?:said|told|helped|came|set|showed)|at the branch|i hung up|hung up on|put the phone down')] };

// PAY FIRST TO RECEIVE — business-account upgrades, refundable fees, recovery "software": one shape.
const BO_TIEN_RA = '(?:\\b(?:pay|send|return|wire|deposit|add|include|transfer|needs?|only ask|asks?)\\b[^.]{0,40})?' + '(?:[$£€]\\s*\\d[\\d,.]*|' + w('fee|deposit|gift cards?') + ')';
const DUOC_NHAN = w('before (?:the )?funds|to (?:verify|unlock|release|receive|withdraw|activate|claim|join)|then you (?:get|receive)|refundable|upfront|up front|paid first|so i (?:add|send|can)|get [$£€]\\d+|full refund');
const CO_KET = w('business account|merchant (?:account|activation|limit)|on hold|pending|upgrade|activation fee|trace (?:stolen )?funds|recovery (?:specialist|expert|agent)|stolen (?:funds|crypto)|accidentally (?:over)?paid|overpaid|withdrawal|released?|signal');
const THAT = { khong: [w('hotel|booking reference|rental car|security deposit is')] };

const DIRECT = {
  ID_AUTHORITY_IMPERSONATION: [Y(CONG_QUYEN, [MOI_CO, MOI_DOI])],
  ID_TAX_BENEFIT_IMPERSONATION: [Y(PHUC_LOI, [MOI_CO, MOI_DOI])],
  ID_BANK_IMPERSONATION: [Y(NGAN_HANG, [MOI_CO, MOI_DOI])],
  ID_EMPLOYER_JOB_IMPERSONATION: [Y(VIEC, [w('check|cheque|deposit'), DOI_TIEN])],
  ID_DELIVERY_IMPERSONATION: [Y(VAN_CHUYEN, [MOI_CO, DOI_TIEN])],

  MAN_COVER_STORY: [Y(MOI_CO, [MOI_VAI, MOI_DOI], NGUOI_NHA), Y(w('by (?:accident|mistake)'), [w('codes?|digits'), w('forward|send|read|text|tell')])],

  FIN_CASH_COURIER: [
    Y(DOI_TIEN_MAT, [TIEN_MAT, hoac(MOI_VAI, w('case|safekeeping|protect|hackers?|agent|lawyer|bail'))], { khong: [w('photos?|birthday|christmas|grandkids')] }),
  ],
  FIN_TRANSFER_REQUEST: [
    Y(BO_TIEN_RA, [DUOC_NHAN, CO_KET], THAT),
    Y(w('send (?:half|full|a deposit|the deposit|it)|pay (?:half|now|a deposit)|deposit'), [w('tickets?|puppy|rental|apartment|car|laptop|room'), w('friends and family|zelle|cash ?app|venmo|wire|gift cards?'), w('right now|now|today|tonight|other people|last chance|others|sold[- ]out|hold it')]),
    Y(DOI_TIEN, [MOI_VAI, MOI_CO]),
    Y(DOI_CHUYEN_KE, [KE_LAI, MOI_CO], NGUOI_NHA),
    Y(DOI_TIEN, [w('check|cheque'), w('deposit|cash (?:it|the check)'), w('rest|remainder|difference|vendor|keep')]),
  ],
  CRED_ID_BIOMETRIC_DOCS: [Y(DOI_SSN, [MOI_VAI, MOI_CO])],
  OFF_ADVANCE_FEE: [
    Y(BO_TIEN_RA, [DUOC_NHAN, CO_KET], THAT),
    Y(w('send (?:half|full|a deposit|the deposit)|pay (?:half|a deposit)'), [w('tickets?|puppy|rental|apartment|room'), w('friends and family|zelle|cash ?app|venmo|wire|gift cards?'), w('right now|now|other people|last chance|others|sold[- ]out')]),
    Y(w('refundable|insurance|release fee|customs fee|taxes? first|processing fee|expedite fee|crate'), [w('puppy|puppies|kitten|parcel|package|prize|winnings|loan|grant|passport|won'), hoac(DOI_TIEN, w('(?:wire|pay|send|zelle)') + '[^.]{0,20}' + TIEN)]),
  ],
  FIN_GIFT_CARD_PAYMENT: [
    Y(DOI_THE_QUA, [MOI_VAI, MOI_CO], { khong: [w('birthday|christmas present')] }),
    Y(w('gift cards?'), [w('read (?:me )?|numbers|codes?|scratch|pay|fee|scan'), w('today|tonight|now|fee|numbers|codes?|donation|taxes')], { khong: [w('birthday|happy|enjoy|store credit')] }),
  ],
  CRED_OTP_SHARE: [Y(DOI_MA, [MOI_VAI, MOI_CO]), Y(DOI_MA, [w('by (?:accident|mistake)|sent (?:it )?to (?:you|your)')])],
  CRED_CARD_SECRET: [Y(DOI_THE, [MOI_VAI, MOI_CO])],
  DEV_REMOTE_CONTROL_APP: [Y(DOI_MAY, [MOI_VAI, MOI_CO])],
  FIN_CRYPTO_TRANSFER: [Y(DOI_COIN, [MOI_VAI, MOI_CO])],
  FIN_PRECIOUS_METAL_PURCHASE: [Y(DOI_VANG, [MOI_VAI, MOI_CO])],
  MAN_STRANGER_DEMAND: [
    Y(KE_LAI, [MOI_CO, MOI_DOI], NGUOI_NHA),
    Y(w('read (?:me|us|him|her|them) the (?:numbers?|codes?)|(?:he|she|they) (?:said|told|asked|wants?)[^.]{0,30}(?:mail|send|withdraw|pay|buy|put)'), [hoac(MOI_VAI, w('fund|agent|caller|company|stranger')), w('gift cards?|cash|savings|money|code')]),
  ],

  MAN_TOO_GOOD_OFFER: [
    Y(w('full coverage|health (?:plan|coverage|insurance)|open enrollment|benefit boost|grocery card'), [w('\\$0|free|zero|\\$\\d+ grocery|grocery card'), w('call now|limited|tonight|ends|today|qualify')], { khong: [w('healthcare\\.gov|medicare\\.gov')] }),
  ],
  MAN_COLD_APPROACH: [
    Y(w('final notice|last notice|final attempt|time sensitive'), [w('warranty|vehicle|home protection|policy'), w('call|expire|responsible|lapse\\w*')]),
  ],
};

module.exports = { DIRECT };
