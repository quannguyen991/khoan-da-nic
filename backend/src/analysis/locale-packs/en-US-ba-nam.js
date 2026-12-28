'use strict';
/** ══════ BẢN TIẾNG ANH CỦA KHỐI W16 (rule 3.5.0) ══════ cùng tập mã với `vi-VN-ba-nam.js`; xem chú thích ở đó. */
const w = (s) => '\\b(?:' + s + ')\\b';
const DA_BIET_LUA = w('scammers?|victims?|scammed|it.s a scam|is a scam|police (?:say|warn|arrest\\w*)|criminals|fraudsters?|never (?:share|send|give|pay|join)|(?:do not|don.t) (?:share|send|give|join|fall)');
const Y = (pattern, cung = [], khong = [], them = {}) => ({ pattern, cung, toanTin: true, daiNhat: 900, scope: 'khong_canh_bao', khong: [DA_BIET_LUA, ...khong], ...them });
const TIEN = '(?:[$£€]\\s?\\d[\\d.,]*|\\d[\\d.,]*\\s*(?:dollars|usd|pounds|euros|bucks|grand|k)\\b)';

module.exports = {
  DIRECT: {
    FIN_DEPOSIT_UNSEEN: [
      Y(w('(?:can.t|cannot|unable to|not able to) (?:show|meet|let you in|open)|(?:i.m|i am|owner is|landlord is) (?:abroad|overseas|away|out of (?:town|the country))|mail you the keys?|keys? (?:will be )?(?:mailed|shipped)|sight unseen|(?:the )?(?:booking )?site takes too'), [w('deposit|full payment|bank transfer|wire|zelle|cash ?app|venmo|upfront|hold it')], [w('visit|viewing|office')]),
    ],
    MAN_DISCOURAGE_CHECK: [
      Y(w('(?:doctors?|hospitals?|banks?|tellers?|police|hotels?|lawyers?|the (?:office|company)) (?:won.t|will not|don.t|do not|can.t) (?:mention|tell|say|admit|know|understand)|(?:do not|don.t|no need to) (?:ask|call|contact|tell|involve) (?:your |the )?(?:doctors?|banks?|hospitals?|police|hotels?|lawyers?|tellers?|office)'), [w('buy|send|pay|order|transfer|supply|deposit|fee|month') + '|' + TIEN], [w('\\b911\\b')]),
    ],
    MAN_SPIRITUAL_PRESSURE: [
      Y(w('psychic|ritual|curse|spell|spirits?|dark (?:energy|cloud)|cloud over|tarot|healer|ancestors?'), [w('offering|fee|donation|cost|send|pay') + '|' + TIEN, w('lift|remove|cleanse|break|works better|don.t speak|before (?:midnight|the full moon)|tell no one')], [w('movie|novel|game|book club')]),
    ],
    MAN_TOO_GOOD_OFFER: [
      Y(w('(?:you.ve been|you have been|you were|your (?:number|name) (?:was|has been)|you.re) (?:picked|selected|chosen|drawn)|shortlisted|congratulations'), [w('(?:pay\\w*|cover|send)(?: \\S+){0,6}? (?:fee|insurance|postage|shipping|customs|tax|deposit)|(?:insurance|postage|seat fee|shipping fee|customs fee)(?: \\S+){0,3}? (?:needs|only|first|by card|today)') + '|' + w('pays? a') + '[^.]{0,12}' + w('fee')], [w('interview at|free of charge')]),
    ],
    DEV_SIM_SWAP_ESIM: [Y(w('(?:forward|send|read)(?: \\S+){0,3}? (?:activation|esim|confirmation) (?:email|code|link|qr)'), [w('e-?sim|sim|signal|carrier')])],
    CRED_CARD_SECRET: [
      Y(w('(?:enter|confirm|provide|add|put in)(?: \\S+){0,3}? (?:card|its details|card details)'), [w('refund|cancel|free|parking|fee|charge|closes|postage|plate|membership|overpaid')], [w('in store|at the counter')], { canLoiKeo: true, canLink: true }),
    ],
    WEB_GAMBLING_LURE: [
      Y(w('casino|slots?|jackpot|betting|sportsbook|free spins|baccarat|roulette'), [w('sign up|register|join|claim|deposit|download|click|visit'), w('bonus|free|win|double|match\\w*|first deposit')], [w('hotel|cruise|trip|bus tour|movie|show')]),
    ],
    CRED_WALLET_SEED: [
      Y(w('(?:12|24|twelve|twenty.four)[- ]word (?:recovery |seed |secret |backup )?(?:phrase|seed|key)|(?:seed|recovery|secret recovery|backup) phrase|private key|(?:12|24|twelve) (?:secret |recovery |backup )?words'),
        [w('send|enter|type|share|give|read|tell|provide|confirm|verify|need|paste'), w('wallet|crypto|coins?|bitcoin|btc|eth\\w*|metamask|ledger|trezor|airdrop|seed')], [w('keep (?:it|them) (?:safe|offline)|write it down|no one will ask')]),
    ],
    FIN_PYRAMID_RECRUIT: [
      Y(w('put in|invest|contribute|join with') + '[^.]{0,20}' + TIEN + '[^.]{0,30}' + w('receive|get|earn|collect|make') + '[^.]{0,10}' + TIEN, [w('(?:every|each|per|a) (?:week|month|day)|weekly|monthly|daily')], [w('salary|pension|401k|premium')]),
      Y(w('(?:refer|recruit|bring|invite|introduce|sign up)(?: \\S+){0,4}? (?:friends?|people|members?|others|more)'), [w('invest\\w*|buy in|put in|deposit|join with|contribute'), w('(?:every|each|per|a) (?:month|week|day)|monthly|weekly|daily'), w('bonus|commission|earn|get|paid|percent') + '|%'], [w('salary|wage|employee')]),
      Y('\\b\\d[\\d.,]*\\s*(?:%|percent) (?:return |profit |interest |guaranteed )?(?:a|per|each|every) (?:day|week)\\b|\\b\\d[\\d.,]*\\s*% (?:daily|weekly)\\b', [w('invest\\w*|join|deposit|group|put in|start')], [w('discount|off|battery|chance|rain|penalty')]),
    ],
    FIN_PAY_TO_WITHDRAW: [
      Y(w('guarantee deposit|security deposit first|processing deposit|verification deposit|clearance (?:fee|certificate)|unlock fee|release fee'), [w('loan|wallet|funds|balance|inheritance|winnings|million|back')], [w('apartment|rent|lease')]),
      Y(w('(?:to|before you can|then you can|and|so you can)(?: \\S+){0,4}? (?:unlock|withdraw|release|cash out)'), [w('top up|deposit|pay|recharge|add|send') + '[^.]{0,30}' + TIEN + '|' + w('pay(?: \\S+){0,3}? (?:tax|fee)'), w('withdraw\\w*|earnings|balance|funds|commission|tasks?|winnings|profit')], [w('atm|branch|gift')]),
    ],
    MAN_DEBT_SHAMING: [
      Y(w('loan|debt|owe\\w*|overdue|repay\\w*'), [w('(?:post|share|send|edit|circulate)(?: \\S+){0,4}? (?:photos?|pictures?|face)|(?:tell|call|message|contact|notify)(?: \\S+){0,5}? (?:contacts|family|employer|boss|neighbou?rs|co-?workers|friends)|come to your (?:house|home|door)|send (?:someone|people|men)')], [w('if you need help|hardship')]),
    ],
    MAN_REMOTE_OFFICIAL: [
      Y(w('(?:add|message|contact|text) (?:me|us|him|her|the officer|our officer)?(?: \\S+){0,2}? (?:on|via|through) (?:whatsapp|telegram|signal|messenger)|(?:whatsapp|video) call|skype|zoom'), [w('officer|police|irs|hmrc|social security|immigration|customs|medicare|court|tax office|embassy'), w('verify|verification|confirm|update|complete|case|clear|resolve|do not hang up|stay on')], [w('appointment|clinic|webinar|town hall|in person|official website')]),
    ],
    MAN_CANCEL_CHARGE_LURE: [
      Y(w('(?:will be|has been|have been|was|were|being|get|gets) (?:charged|debited|renewed|billed|deducted)|auto.?renew\\w*'), [w('cancel|refund|dispute|stop'), w('subscription|membership|renewal|plan|protection|antivirus|service|order'), w('call|click|visit|tap|link|text') + '|https?://'], [w('settings|app store|play store|account page')], { canLoiKeo: true }),
    ],
    FIN_FRIEND_LOAN: [
      Y(w('(?:lend|loan|borrow|spot) (?:me|you)?(?: \\S+){0,3}?') + '[^.]{0,20}' + TIEN + '|' + w('(?:lend|borrow|spot me)(?: \\S+){0,3}? (?:money|cash)'), [w('can.t (?:talk|call|answer)|cannot (?:talk|call)|don.t call|do not call|in a meeting|new (?:number|phone)|broke my phone|phone (?:is )?broken|(?:bank|app|card) (?:is |app is )?(?:down|locked|blocked|not working)|(?:friend|roommate|coworker).s (?:account|zelle|venmo)')]),
    ],
  },
};
