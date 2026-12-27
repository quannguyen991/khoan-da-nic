'use strict';
/**
 * ══════ KHỐI W13 — BẢN TIẾNG ANH (rule 2.0.0, 23/12/2026) ══════ cùng tập mã với
 * vi-VN-moi-nhu.js (§6.10). Đo trên tin tiếng Anh soạn độc lập: luật 1.9.0 bắt đúng 4/20 tin
 * nguy hiểm ở nửa luyện và 0/20 tin mồi, vì mẫu cũ là cụm đúng thứ tự.
 * Dữ liệu thuần. Soạn từ NỬA LUYỆN của `eval/g4-12-2026`; nửa chấm không đọc.
 */
const w = (s) => '\\b(?:' + s + ')\\b';
const Y = (pattern, cung = [], them = {}) => ({ pattern, cung, scope: 'khong_canh_bao', toanTin: true, daiNhat: 600, ...them });
const L = (pattern, cung = [], them = {}) => Y(pattern, cung, { canLink: true, ...them });
const TIEN = '(?:(?:[$£€]|a\\$|us\\$|c\\$)\\s*\\d[\\d,.]*k?|\\b\\d[\\d,.]*\\s*(?:dollars|pounds|euros|quid|bucks|usd|gbp|usdt|btc)\\b|\\b(?:one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|fifty|a few|several)\\s+(?:hundred|thousand|grand)\\b)';
const WARN = w('scams?|scammers?|fraudsters?|beware|be aware|warning about|never (?:buy|send|share|give|click)|do not (?:click|reply)|gave a talk|in the news|on the news');
const LAM = w('verify|confirm|update|log ?in|sign in|view|check|review|claim|redeem|settle|pay|restore|reactivate|unlock|reschedule|tap|click|open|visit|request|keep|see|apply|respond|complete|validate');

const DIRECT = {
  WEB_LINK_LURE: [
    L(w('account|card|wallet|profile|mailbox|password|membership|subscription|plan|apple id|icloud|email'), [
      w('locked|suspended|limited|restricted|on hold|hold|expires?|expired|expiring|unusual|declined|disabled|closed|deactivat\\w+|failed|problem|issue|paused|blocked|full|unverified|flagged'), LAM]),
    L(w('unpaid|outstanding|overdue|past due|owing|balance due'), [w('tolls?|fine|penalty|ticket|parking|bill|invoice|fee|charge|duty|congestion')]),
    L(w('refund|rebate|overpayment|overpaid|tax credit|compensation|settlement|credit|unclaimed|benefit|grant|stimulus|allowance'), [
      w('claim|waiting|request|due|eligible|owed|pending|available|entitled|receive|qualif\\w+')], { khong: [w('credit card statement|statement is ready')] }),
    L(w('points|rewards?|prize|winner|won|drawn|giveaway|gift|voucher|congrats|congratulations|lucky|survey|raffle'), [
      w('claim|redeem|tap|see|lapse|expire|expires|expiring|won|collect|confirm|receive|tonight|today|complete')]),
    L(w('parcel|package|delivery|shipment|courier|item'), [
      w('could not|unable|missed|failed|incomplete|wrong address|address|held|on hold|customs|reschedule|redelivery|returned|depot'), w('update|confirm|reschedule|pay|verify|book|fix|correct|view|rearrange')]),
    L(w('is this you|this you|photo of you|video of you|pictures? of you|tagged you|look (?:at )?what|who (?:just )?(?:died|passed)')),
    // Other common pretexts, written from general knowledge of these scams rather than from the samples.
    L(w('jury duty|court|summons|warrant|lawsuit|legal notice|case (?:number|file)'), [w('view|respond|download|failure|missed|avoid|see|review')]),
    L(w('tax|irs|hmrc|medicare|social security|licen[cs]e|passport|insurance|pension|benefits?|blue badge|council'), [w('renew\\w*|update|expir\\w*|confirm|verify|new card|suspended|eligible|revalidate|incomplete|discrepancy|mismatch|action')]),
    L(w('sign[- ]?in|login|log-?in|payment|transaction|purchase|order|charge|transfer|device'), [w('not you|wasn.?t you|unrecogni[sz]ed|unusual|new device|cancel|decline|if this|suspicious|approve|did not make')]),
    L(w('voicemail|voice message|document|file|invoice|fax|e-?card|invitation'), [w('listen|waiting|shared with you|sign|download|play|new|pending')]),
    L(w('storage|cloud|antivirus|device|phone|computer|browser|software'), [w('full|infected|expired|virus|out of date|at risk|deleted|upgrade')]),
    L(w('energy|electric\\w*|gas|water|power|broadband|internet|phone line|sim|toll|bank|streaming'), [w('disconnect\\w*|cut off|interrupt\\w*|rebate|final notice|deactivat\\w*|smart meter|last (?:reminder|notice|chance)|verify|update')]),
    L(w('vote|voting|petition|register|registration'), [w('for me|not registered|my (?:daughter|son|niece|nephew)|contest|competition|expires?')]),
  ],

  MAN_TOO_GOOD_OFFER: [
    Y(w('job|role|part[- ]time|remote|staffing|recruiter|recruiting|hiring|work from|position|earn|side income|assistant wanted'), [
      '(?:' + TIEN + '|' + w('daily|a day|per day|an hour|weekly|a week') + ')',
      w('no interview|no experience|from your phone|from home|your phone|minutes a day|flexible|selected|interested|chat app|whatsapp|telegram|reviewed your resume|daily|just (?:like|rate|click)|text (?:back|yes|me)|simple tasks?')],
    { khong: [w('apply in person|interview (?:is|on|at)|benefits package')] }),
    Y(w('loans?|cash advance|borrow|lend(?:er|ing)?'), [
      w('no credit check|zero checks|no checks|bad credit|guaranteed|instant|in (?:\\d+|ten|five) minutes|same day|approved|everyone|no paperwork|pre-?approved')], { khong: [w('branch|student loan')] }),
    Y(w('group|circle|club|professor|mentor|coach|signals?|community|chat|friend'), [
      w('stocks?|trad(?:e|es|ing)|crypto|coins?|bitcoin|invest\\w*|picks|forex|market'),
      '(?:\\d+\\s*%|' + w('profits?|gains?|made|doubled|returns|doing (?:so |really )?well|winning|free|guaranteed|show me') + ')'], { khong: [w('adviser|advisor|pension statement')] }),
    Y(w('guaranteed|risk[- ]free|no risk|double your|passive income'), [w('returns?|profit|income|investment|money|%')]),
    Y(w('selling|for sale|tickets?|rental|apartment|flat|cottage|room|house|cruise|holiday|flights?|caravan|puppy|puppies|generator|iphone|tv'), [
      w('below market|under face value|way under|half price|too good|unbelievable|cheap|only|bargain|clearance|closing down|liquidation|just'),
      w('dm|message|deposit|hold it|holds|quick|abroad|overseas|not in the country|gone (?:fast|soon)|last (?:one|few)|today only|text me|others (?:are )?interested|private')]),
    Y(w('grants?|inheritance|estate|legacy|beneficiary|next of kin|windfall|lottery|sweepstakes?'), [
      w('eligible|unclaimed|surname|ask me how|no repayment|reply|particulars|selected|entitled|share|contact|won')], { khong: [w('funeral|my (?:mum|mom|dad|father|mother)\'s')] }),
    Y(w('free'), [w('seminar|lunch|dinner|workshop|health check|hearing test|trial|sample|consultation|inspection|roof'), w('seniors?|retire\\w*|spots|seats|address|medicare|card number|shipping|only pay|limited|reserve')]),
    Y(w('timeshare|vacation|getaway|cruise|hotel stay|resort'), [w('free|complimentary|selected|won|buyer|only pay'), w('call|presentation|taxes|claim|reply|fees?|today')]),
    Y(w('debts?|credit cards?|student loans?|mortgage|back taxes'), [w('forgiv\\w+|wipe[ds]?|erase|lower your|relief|consolidat\\w+|0%|write off|written off'), w('call|qualif\\w+|reply|today|limited|approved|act now')], { khong: [w('branch|statement')] }),
    Y(w('solar|windows|boiler|insulation|medical alert|back brace|knee brace|hearing aids?|genetic test|stairlift'), [w('free|no cost|grant|fully funded|covered by medicare|government'), w('qualif\\w+|call|reply|postcode|zip|address|book|eligible|medicare')], { khong: [w('surgery|your doctor')] }),
    Y(w('mystery shopper|secret shopper|car wrap|envelope stuffing|reship\\w*|package handler|survey taker'), ['(?:' + TIEN + '|' + w('weekly|cheque|check|paid|earn|pay') + ')']),
    Y(w('gold|silver|rare coins?|antiques?|stamps|jewellery|jewelry'), [w('top prices|cash|appraisal|buyer|invest\\w*|safe haven|limited mint'), w('at your home|visit you|today|call|free|door|limited')], { khong: [w('investigation|officer|detective')] }),
    Y(w('recover|get back|retrieve'), [w('lost (?:money|funds|crypto)|scammed|stolen'), w('message|contact|dm|whatsapp|specialist|expert|team')], { khong: [w('police|your bank')] }),
    Y(w('modell?ing|model|casting|brand ambassador|influencer'), [w('no experience|your (?:child|daughter|son|photos?)|selected|paid|pay')]),
  ],

  MAN_COLD_APPROACH: [
    Y(w('new number|new phone|changed (?:my )?number|different number|temporary number|new account|this is my new'), [
      w('mum|mom|dad|gran|grandma|grandpa|nan|nana|aunt\\w*|me|love|sis|bro|mate'),
      w('dropped|broke|broken|lost|smashed|cracked|text (?:me )?back|message me|save (?:this|it)|old (?:one|phone|number)|loo|toilet|water|stolen|hacked')], { khong: [WARN] }),
    Y(w('wrong number|wrong person|sorry,? (?:is this|i thought)|mixed up (?:the )?numbers?'), [w('nice|kind|fate|chat(?:ting)?|lovely|get to know|friendly|be friends|meet you|polite|destiny|where are you from')]),
    Y(w('saw your (?:profile|photo|picture|comment|smile)|came across your|beautiful smile|you seem|lovely profile|like to know you|get to know you|be friends|soulmate|darling|my dear'), [
      w('widow\\w*|engineer|surgeon|doctor|army|military|soldier|oil rig|offshore|overseas|deployed|abroad|captain|general|lonely|honest|god[- ]fearing|chat|talk')]),
    Y(w('met (?:online|on)|online (?:friend|bridge|game|group|dating)|dating (?:site|app)|a nice (?:person|man|lady|woman|gentleman)'), [
      w('never met|have(?:n.t| not) met|video call|private|coins?|crypto|money|overseas|show me|abroad|keeps? (?:asking|mentioning)|more private')], { khong: [WARN] }),
    Y(w('singer|actor|actress|celebrity|star'), [w('private account|chat somewhere|more private|personal account|fan'), w('message|thank\\w*|chat|asked')]),
    Y(w('someone|caller|a (?:man|woman|lady|lad|chap|young man|young woman)|they|he|she'), [
      w('asked (?:if|whether|me if|me whether)|wanted to know|was asking|kept asking|asking (?:if|about)'),
      w('live alone|living alone|on my own|home alone|who else lives|when (?:my|the) (?:son|daughter|family)|which bank|how much (?:i|we) (?:have|had)|when (?:i am|i\'m) (?:out|away))|(?:my savings')]),
    Y(w('knocked|came to (?:the|my) door|at (?:the|my) door|doorstep|left a leaflet'), [
      w('charity|roof|gutters?|driveway|survey|solar|energy|flood|collect\\w*|leaflet|inspection'), w('never heard|web address|any amount|cash|today only|sign|quote|bank details|meter|cheap')]),
    Y(w('are you (?:there|free|busy|available)|quick (?:favou?r|question|task|one)|need a (?:small |quick )?favou?r|do me a favou?r'), [w('in a meeting|can.?t talk|don.?t call|do not call|text only|only text|reply here|can.?t take calls')]),
    Y(w('recorded (?:message|voice|call)|robocall|automated (?:call|voice|message)|press (?:one|1|two|2|nine|9)'), [w('warranty|arrest|account|suspended|charge|benefits|refund|speak to|interest rate|agent|medicare|package')], { khong: [WARN] }),
    Y(w('rang once|one ring|missed call'), [w('foreign|overseas|international|unknown|strange|don.?t know')]),
    Y(w('old (?:school ?friend|classmate|colleague|army friend|neighbou?r)|went to school|used to work together'), [w('message\\w*|number|add|whatsapp|found'), w('favou?r|help|lend|invest\\w*|do not remember|don.?t remember|can.?t place')]),
    Y(w('remember me|guess who|do you know who this is|long time no'), [w('years|old (?:friend|school|days)|guess|number|how have you been|back then')]),
  ],

  FIN_UNORDERED_PARCEL: [
    Y(w('parcel|package|box|delivery|order|item|courier'), [
      w('(?:never|did not|didn\'t|do not|don\'t|have not|haven\'t|nobody|no one)(?: \\w+){0,4} (?:order\\w*|bought|buy|asked for)|not (?:order|expect)\\w*')], { khong: [WARN, w('you ordered|order number|can i speak to')] }),
  ],

  FIN_RECEIPT_SCREENSHOT: [
    Y(w('screenshot|picture|photo|receipt|confirmation|email (?:from|showing)'), [
      w('already paid|paid|payment|transfer(?:red)?|sent (?:the )?money|pending'),
      w('ship|post it|send it|collect|pick ?up|hand it over|courier|release|let (?:him|her|them) take|deliver'),
      w('today|now|bank yet|not (?:arrived|cleared|shown|in)|have(?:n\'t| not)|right away|quick\\w*|already|asap|waiting|tonight')], { khong: [w('money (?:is|has) (?:in|arrived)|payment received')] }),
  ],

  FIN_CHARITY_PLEA: [
    Y(w('donat\\w+|charity|appeal|fundrais\\w+|go ?fund|help (?:save|little|baby)|surgery|relief fund'), [
      w('scan|link|qr|gift cards?|cash ?app|venmo|zelle|wire|transfer|web address|bitcoin|card number'), w('urgent\\w*|tonight|every|any amount|little|baby|child|children|victims|before|dying')], { khong: [WARN, w('registered charity number|church hall')] }),
  ],

  // ── Plain demands the ordered patterns miss ──────────────────────────────────────────────
  MAN_STRANGER_DEMAND: [
    Y(w('(?:he|she|they|(?:the|a|some) (?:\\w+ )?(?:man|woman|lady|girl|guy|caller|voice|officer|detective|agent|technician|driver|person)|someone|caller)(?: \\w+){0,6} (?:said|says|asked|told|wants?|wanted|kept|had me|made me|insisted|claimed)'), [
      w('read (?:her|him|them|out|back)|six (?:numbers|digits)|digits|code|pin|password|control my (?:screen|computer|phone)|my card|card number|draw out|take out|withdraw|cash|bitcoin|gift cards?|envelope|install|download|wire|transfer|send (?:him|her|them)')], { khong: [WARN, w('at the (?:branch|counter|surgery)')] }),
  ],
  CRED_OTP_SHARE: [
    Y(w('code|six numbers|six digits|digits|numbers'), [
      w('read (?:her|him|them|me|it|out|back)|send it back|forward it|forward|text it|tell me|give (?:me|him|her)|share it|sent (?:you )?a|just (?:arrived|texted|sent)'),
      w('arrived on my phone|came (?:through|to my phone)|just texted|by (?:accident|mistake)|sent a (?:6|six)|to your phone|protect your (?:number|account)|stop a|stopping a')], { khong: [WARN, w('never share|do not share|don\'t share|will never ask')] }),
  ],
  CRED_PASSWORD_PIN: [
    Y(w('pin|password|passcode'), [w('type(?:d)? in|written down|write down|wrote|tell (?:him|her|them)|(?<!nobody.s )(?<!no one.s )(?<!nobody )asked me|(?:said|told me to|have me) (?:type|enter)|envelope|while (?:he|she|they) watched|read out|hand over|give')], { khong: [WARN, w('never|do not share|don\'t share')] }),
  ],
  CRED_CARD_SECRET: [
    Y(w('card number|the (?:three|3) digits|digits on the back|cvv|security code|expiry'), [w('wanted|asked|asking|read|give|needs?|needed|provide|enter'), w('right then|tonight|now|voice|caller|phone|he|she|they|you|your')], { khong: [WARN, w('never share|do not share')] }),
  ],
  DEV_REMOTE_CONTROL_APP: [
    Y(w('control my (?:screen|computer|phone|laptop)|take over my|remote access|see my screen|share my screen|let (?:him|her|them) (?:in|into)'), [w('he|she|they|man|woman|caller|asked|had me|told|agent|technician')], { khong: [WARN, w('my (?:son|daughter|grandson|granddaughter)')] }),
  ],
  FIN_CASH_COURIER: [
    Y(w('cash|card|money|envelope|gold|notes'), [
      w('driver|courier|someone (?:will|is coming)|collect|pick(?:ed)? (?:it )?up|hand (?:it )?over|give it to|take out|draw out|withdraw|drew out'),
      w('envelope|cut it in half|check the notes|fakes?|counterfeit|bitcoin machine|bitcoin atm|sending|investigation|detective|officer|evidence|linked to a crime')], { khong: [WARN, w('receipt|branch manager')] }),
  ],
  FIN_TRANSFER_REQUEST: [
    Y(w('send|wire|transfer|pay|post|deposit'), [TIEN, w('today|tonight|right away|now|within|in the next|first|before|or (?:every|i|she|he|officers?|the)|minutes|hours|urgent\\w*|immediately|asap')], { khong: [w('receipt|invoice (?:number|no)|statement|direct debit|thank you for|no rush|whenever|order (?:number|no)')] }),
  ],
  MAN_EXTORTION_MEDIA_THREAT: [
    Y(w('recordings?|video (?:chat)?|webcam|photos?|pictures?|footage|screenshots?'), [
      w('saved|have|recorded|hacked|got'), w('contacts?|family|church|employer|friends|everyone|post it|send it|share it|publish|gets? them'), '(?:' + TIEN + '|' + w('bitcoin|gift cards?|pay') + ')'], { khong: [WARN, w('wedding|birthday|holiday|graduation')] }),
  ],
  MAN_SECRECY: [
    Y(w('do ?n.?t (?:tell|mention|let)|do not (?:tell|mention|call anyone)|keep (?:this|it) (?:between us|secret|quiet)|between (?:us|you and me)|tell (?:the|your) (?:cashier|teller|bank)|not a word'), [w('dad|mum|mom|daughter|son|family|anyone|bank|cashier|teller|husband|wife|kitchen|us|secret|quiet|word')], { khong: [WARN, w('surprise (?:party|gift)?')] }),
  ],
  MAN_FEAR_THREAT: [
    Y(w('we have your|kidnapp\\w+|officers? will|arrest\\w*|warrant|legal action|back taxes|deported|cut off|linked to (?:a )?(?:crime|fraud)|was cloned|or (?:every|she will|he will|i post)|will be returned'), [w('pay|send|wire|transfer|cash|account|card|call|today|now|tonight|minutes|hours')], { khong: [WARN] }),
  ],
  ID_FAMILY_IMPERSONATION: [
    Y(w('grandpa|grandma|gran|nan|nana|mum|mom|dad|granddad|papa'), [w('it.?s (?:me|[a-z]+)|this is (?:me|your)'), w('trouble|accident|lost my|jail|arrested|hospital|stranded|abroad|wallet|police|emergency|bail'), w('send|wire|need|pay|money|transfer')], { khong: [WARN] }),
  ],
  ID_AUTHORITY_IMPERSONATION: [
    Y(w('detective|officer|police|constable|inspector|fbi|sheriff|court'), [w('asked me|told me|said'), w('draw out|take out|withdraw|cash|transfer|bitcoin|gift cards?|move (?:my|the) money')], { khong: [WARN] }),
  ],
  ID_BANK_IMPERSONATION: [
    Y(w('card was cloned|stopping a fraud|fraud (?:team|department)|bank.?s? security|suspicious (?:payment|transaction)|cancel the charge'), [w('caller|phone|asked|told|said|cut|read|driver|girl|man|he|she')], { khong: [WARN, w('at the branch')] }),
  ],
  ID_TECH_SUPPORT_IMPERSONATION: [
    Y(w('antivirus|renewed for|auto[- ]?renew\\w*|subscription|membership|invoice|order'), [TIEN, w('did not authori[sz]e|didn\'t authori[sz]e|not you|to cancel|cancel|dispute|refund'), w('call|phone|ring|dial')]),
    Y(w('sim swap|phone carrier|mobile carrier|network provider|it desk|it support|help ?desk'), [w('code|password|keep|send|protect|expires?')], { khong: [WARN] }),
  ],
  WEB_POPUP_SUPPORT_NUMBER: [
    Y(w('renewed|charged|debited|billed|purchase|order'), [TIEN, w('did not authori[sz]e|didn\'t authori[sz]e|not you|did not make|didn\'t make|to cancel|dispute'), w('call|ring|dial')]),
  ],
  OFF_ADVANCE_FEE: [
    Y(w('first|before|upfront|up front|in advance'), [TIEN, w('deposit|fee|insurance|tax|customs|processing|release|clearance|admin|activation'), w('loan|funds?|release\\w*|prize|parcel|crate|approved|payout|winnings|inheritance|job|equipment')], { khong: [WARN] }),
  ],
  OFF_ROMANCE_EMERGENCY: [
    Y(w('darling|sweetheart|my love|honey|my dear|babe'), [w('customs|hospital|contract|equipment|stuck|ticket|visa|accident|surgery'), w('send|wire|transfer|pay|money|need')], { khong: [w('dinner|tonight\'s tea')] }),
  ],
};

module.exports = { DIRECT };
