'use strict';
/**
 * ══════ KHỐI W15 — BẢN TIẾNG ANH (rule 2.1.0, 23/12/2026) ══════ việc nguy hiểm, kể bằng lời đời thường.
 * Cùng ý với vi-VN-loi-doi-thuong.js. Mỗi mẫu tả một VIỆC và phải có NGƯỜI ĐÒI hoặc CỚ ở gần.
 */
const w = (s) => '\\b(?:' + s + ')\\b';
const hoac = (...ds) => '(?:' + ds.join('|') + ')';
const WARN = w('scams?|scammers?|fraudsters?|beware|be aware|never (?:ask|tell|send|share|give|buy|pay|let)|gave a talk|we will not (?:ask|call)|do not (?:share|give)|don.t (?:share|give|download)');
const XONG = w('i hung up|hung up on|put the phone down|told (?:him|her|them) (?:no|where to go)|nothing lost|didn.t fall|my (?:son|daughter|grandson|granddaughter|husband|wife|nephew|niece) (?:set|showed|helped|came|sorted)|birthday|printer|router|model number|serial number|as booked|at the (?:branch|counter)|written quote');
const Y = (pattern, cung = [], them = {}) => ({
  pattern, cung, scope: 'khong_canh_bao', toanTin: true, daiNhat: 700, ...them, khong: [WARN, XONG, ...(them.khong || [])],
});

const TIEN = '(?:[$£€]\\s*\\d[\\d,.]*k?|\\b\\d[\\d,.]*\\s*(?:dollars|pounds|euros|usd|euro|quid|bucks|grand)\\b|\\b(?:(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|a|few|several|couple|and)\\s+){1,5}(?:hundred|thousand|grand)\\b)';

const NGUOI_DOI = w('(?:young |nice |lovely |polite |old )*(?:man|woman|lady|gal|gentleman|guy|fella|fellow|bloke|chap|lads?|caller|voice|agent|technician|driver|boy|girl)(?: (?:on the phone|from|called|rang|phoned|who|came on|knocked|i met))?'
  + '|he|she|they|him and me|this is (?:uh )?\\w+ (?:with|from)|this is (?:officer|agent|detective|deputy|sergeant)|card services|pastor here|your account|your wallet');

const CO = w('charge|refund|giving me back|typed it wrong|protection|virus|speed|broadband|fixing|frozen|freeze|closed|limited|locked|regulation|compliance|pension|super|savings|treasury|badge|jury duty|warrant|custody|arrest|bail|bond|lawyer|hit a|crash|hospital|accident|jail'
  + '|pull the plug|disconnect\\w*|cut off|power|electric\\w*|back brace|medicare|shipping|free|oil rig|wages|broke|customs|released?|located the funds|court|escrow|notary|cash buyer|viewings|abroad|keys|deposit|roof|tiles|ceiling|member|surprise|reimburse|charity|donations|recorded you|device|order going|stopping|emptied|stale|in a meeting');

const DUA_MA = w('(?:read|reading|type|text|tell|give|gave|send|reply with|ring back with)[^.]{0,45}(?:numbers? (?:that|which) (?:popped|came)|little numbers|codes?|digits|passcode|memorable word|security word)|(?:codes?|digits|numbers) (?:that )?(?:popped up|came (?:up|through)|you just got|we have just texted)|the next (?:set|one|lot) too');
const DUA_THE = w('(?:long )?numbers?[^.]{0,20}(?:across the front|on the front|off my[^.]{0,30}card|off the card|on the back)|(?:the )?three on the back|(?:my|your) (?:red white and blue|medicare|bank|credit|debit) card (?:number|and my social)');
const DUA_SSN = w('my social|social security|(?:licen[cs]e|passport|id)[^.]{0,30}(?:beside|next to|up to|by) my face|turning left|turn(?:ing)? (?:my head )?(?:left|right)|red white and blue card');
const DUA_MAY = w('(?:arrow|mouse|cursor|pointer|screen) (?:is |was )?(?:moving|going|jumping)[^.]{0,20}(?:own|itself)?|see what i see|while (?:he|she|they)(?:.s| is| are|.re) in there|type (?:some )?(?:letters|something) in(?:to)? a box|(?:nine|ten|9|10)[- ]digits?|(?:fetch|get|download|install|put on)[^.]{0,30}(?:programme?|app|software|quick something|support tool)|share (?:my|your) screen|let (?:him|her|them) in');
const DUA_KHOA_VI = w('(?:12|24|twelve|twenty[- ]four)[- ]word|recovery phrase|seed phrase|online (?:log ?in|banking (?:log ?in|password))|my (?:log ?in|password)');
const TIEN_MAT = w('cash[^.]{0,30}(?:wrapped|in a|envelope|box|magazine|bag)|(?:wrapped|hidden|put) in (?:a |some )?(?:magazine|newspaper|foil|box|envelope)|(?:man|driver|courier|someone|chap)(?:.s| is| will)?[^.]{0,20}(?:on his way|collect|pick (?:it|them) up|come (?:by|round|over))|(?:post|mail|send)[^.]{0,25} in cash|cashpoint|run me to the (?:bank|cash)');
const VANG = w('gold (?:bars?|coins?)|krugerrands?|bullion');
const COIN = w('bitcoin|crypto|usdt|kiosk at|(?:machine|kiosk) (?:in|at) the (?:petrol|gas|grocery|shop|store|corner)|feeding in');
const THE_QUA = w('(?:steam|apple|google play|amazon|target|vanilla|gift|ebay|itunes) (?:gift )?cards?|scratch (?:them|it|the back)');
// Không đặt \b ngay trước ký hiệu tiền: giữa dấu cách và "$" không có ranh giới từ nên mẫu sẽ không bao giờ khớp.
const TRA = hoac('\\b(?:pay|paid|wire|wiring|send|sent|remit|lodge|post|need|needs|put in|give|transfer|feed\\w*)\\b[^.]{0,40}' + TIEN, TIEN + '[^.]{0,40}' + w('by (?:friday|tonight|noon|today|tomorrow|zelle|wire)|in \\d+ hours|cash|to the wallet|legal|tax|fee|or (?:else|they|he|she|your)'));

const VIEC = hoac(DUA_MA, DUA_THE, DUA_SSN, DUA_MAY, DUA_KHOA_VI, TIEN_MAT, VANG, COIN, THE_QUA, TRA);

const DIRECT = {
  MAN_STRANGER_DEMAND: [Y(NGUOI_DOI, [CO, hoac(DUA_MA, DUA_THE, DUA_SSN, DUA_MAY, DUA_KHOA_VI, TIEN_MAT, VANG, COIN, THE_QUA), w('had me|got me|asked|asking|told|wants?|wanted|needed|need|gonna need|says?|said|i.m to|have to|had to|must|please|reply|keeps')])],
  MAN_COVER_STORY: [
    Y(CO, [NGUOI_DOI, hoac(DUA_MA, DUA_THE, DUA_SSN, DUA_MAY, DUA_KHOA_VI, TIEN_MAT, VANG, COIN, THE_QUA)]),
    Y(w('typed it wrong|too much|by mistake|went in'), [w('giving me back|refund|difference|give (?:it|the rest) back'), hoac(TIEN, w('cash'))]),
    Y(w('working abroad|no viewings|can.t (?:show|do viewings)|post the keys|mail (?:you )?the keys'), [TRA, w('deposit|first month|rent|keys')]),
    Y(w('oil rig|overseas|army|deployed|drill bit|customs|stuck'), [w('chatting|met|love|dear|darling|since'), TRA]),
    Y(w('power (?:mob|company)|electric\\w*|gas company|water company|pull the plug|disconnect\\w*'), [w('not on the bill|mobile number|phone-transfer|gift cards?|zelle|bitcoin|kiosk|in the next|at \\d+ o.clock'), TRA]),
  ],
  MAN_SECRECY: [Y(w('not to tell|don.t (?:tell|mention)|speak to (?:nobody|no one)|keep (?:it|this) (?:as )?(?:our|a|between)|tell (?:nobody|no one)|don.t mention it'), [VIEC])],
  MAN_FEAR_THREAT: [Y(w('get the file|sent to (?:your|all)|warrant|custody|pull the plug|frozen at|will be frozen|come through the ceiling|sack him|lose his job'), [VIEC])],

  CRED_OTP_SHARE: [Y(DUA_MA, [NGUOI_DOI, CO], { khong: [w('i put it in the box|on the page|in the app')] })],
  CRED_CARD_SECRET: [Y(DUA_THE, [NGUOI_DOI, hoac(CO, w('need|wanted'))])],
  CRED_ID_BIOMETRIC_DOCS: [Y(DUA_SSN, [NGUOI_DOI, CO], { khong: [w('passport office|post office counter|dmv')] })],
  CRED_PASSWORD_PIN: [Y(DUA_KHOA_VI, [hoac(NGUOI_DOI, w('validate|typing|enter')), w('wants?|asked|validate|typing|enter|frozen|do it (?:herself|himself)|reply')])],
  DEV_REMOTE_CONTROL_APP: [Y(DUA_MAY, [NGUOI_DOI, w('banking|bank|number on (?:it|the screen)|fixing|fix|speed|see what i see|moving|control')], { khong: [w('it department|help ?desk at work')] })],

  FIN_CASH_COURIER: [Y(TIEN_MAT, [hoac(TIEN, VANG, w('cash|savings')), CO])],
  FIN_PRECIOUS_METAL_PURCHASE: [Y(VANG, [NGUOI_DOI, w('savings|driver|courier|collect|treasury|turn|convert')])],
  FIN_CRYPTO_TRANSFER: [Y(COIN, [hoac(NGUOI_DOI, w('wallet')), hoac(CO, TIEN)])],
  FIN_GIFT_CARD_PAYMENT: [Y(THE_QUA, [w('scratch|codes?|pictures? of|numbers'), w('need|buy|please|reimburse|today|this morning|surprise|fee|pay')])],
  FIN_TRANSFER_REQUEST: [
    Y(TRA, [NGUOI_DOI, CO, w('or|by|tonight|today|before|until|so (?:we|i|he|she)|not (?:on|to)|won.t|whoever|noon|in \\d+|same day|had to|must')], { khong: [w('receipt|at the counter|invoice attached|in the house')] }),
    Y(w('wire|pay|send'), [w('first month|deposit|transfer tax|stamp tax|bond|release'), w('abroad|escrow|personal account|kiosk|zelle|post the keys|court')]),
    Y(w('off to the bank|to the bank to'), [w('difference|cash|typed it wrong|lose his job|too much')]),
    Y(w('come (?:up|through)[^.]{0,20}|the whole lot|it.s now|now it.s'), [w('roof|tiles|ridge|gutters?|driveway|chimney'), hoac(TIEN, w('cashpoint'))]),
  ],
  FIN_ACCOUNT_OPENING_FOR_OTHERS: [Y(w('pass (?:them|it) along|sends? (?:donations|money|payments) to my account|use my account'), [w('keep\\w*|for my trouble|wire|transfer|log ?in')])],
  OFF_ADVANCE_FEE: [
    Y(TRA, [w('located the funds|holding|winnings|release same day|cash buyer|full sum|lost to|inheritance'), w('tax|fee|stamp|bond|escrow|legal')]),
    Y(w('first month|deposit'), [w('no viewings|working abroad|post the keys'), w('wire|send|pay')]),
  ],
  OFF_ROMANCE_EMERGENCY: [Y(w('oil rig|deployed|overseas|army|surgeon|engineer'), [w('chatting|met online|since|love|dear|darling'), hoac(TRA, w('wiring|wire|money|wages'))])],
  MAN_EXTORTION_MEDIA_THREAT: [Y(w('recorded you|your camera|through your (?:webcam|camera)|footage of you'), [w('bitcoin|wallet|pay|send|\\$\\d+'), w('contacts|children|family|friends|file|video|everyone')])],
  ID_FAMILY_EMERGENCY_THIRD_PARTY: [Y(w('lawyer (?:came on|said|told)|then a (?:lawyer|policeman|officer)|public defender'), [w('crying|hit a|crash|jail|accident|bail'), hoac(TIEN, w('cash'))])],
  ID_AUTHORITY_IMPERSONATION: [Y(w('from the treasury|officer \\w+|badge|deputy \\w+|jury duty'), [VIEC])],
  ID_EMPLOYER_JOB_IMPERSONATION: [Y(w('pastor here|it.s (?:the )?(?:pastor|boss|vicar)|your (?:boss|manager)'), [THE_QUA])],

  MAN_COLD_APPROACH: [
    Y(w('can you hear me|are you there'), [w('hung up|he was gone|line went dead|no name')]),
    Y(w('who lives here|on my own|live alone|lives? alone|what sort of alarm|when (?:i.m|you.re) (?:out|home)'), [w('study|survey|came by|knocked|asked|asking'), w('back|lanyards?|door|neighbou?rhood|called')]),
  ],
  MAN_TOO_GOOD_OFFER: [
    Y(w('picked for|selected for|you.ve been (?:picked|chosen|selected)'), [w('draw|hamper|prize|gift|reward'), w('text back|reply|ring you|call you|collect')]),
    Y(w('free (?:check|review|assessment)'), [w('super|pension|roof|investments?|savings'), w('minutes|try again|ripped off|call\\w*|phoned')]),
  ],
};

module.exports = { DIRECT };
