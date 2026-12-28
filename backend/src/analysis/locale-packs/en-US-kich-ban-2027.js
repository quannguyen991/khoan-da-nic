'use strict';
/**
 * ══════ BẢN TIẾNG ANH CỦA KHỐI 2027 (rule 3.0.0, 28/12/2026) ══════ cùng tập mã với vi-VN (§6.10).
 * Hàng rào theo CẤU TRÚC như bản tiếng Việt: chỉ nhường khi câu KỂ VỀ kẻ gian hoặc DẶN ĐỪNG làm.
 */
const w = (s) => '\\b(?:' + s + ')\\b';
const DA_BIET_LUA = w('scammers? (?:will|may|often|are|tell|told|ask|trick\\w*|pretend\\w*)|criminals (?:will|may|are|trick\\w*)|victims?|never (?:tap|hold|place|split|share|let|send|pay)|(?:do not|don.t) (?:tap|hold|place|split|share|let|fall|follow)|is a scam|this scam');
const Y = (pattern, cung = [], khong = []) => ({ pattern, cung, toanTin: true, daiNhat: 700, scope: 'khong_canh_bao', khong: [DA_BIET_LUA, ...khong] });

const THE = '(?:bank|debit|credit|atm|visa|your) card';
const GIAY = w('arrest warrant|warrant (?:of|for (?:your|the)) arrest|court summons|subpoena|asset freez\\w+ order|indictment');

// Đòi thẻ quà theo TÊN HÃNG, không có chữ "gift card".
const HANG_THE = '(?:steam|apple|itunes|google play|amazon|razer|vanilla|visa gift|target|walmart|ebay) (?:gift )?(?:cards?|codes?|vouchers?)';
const XIN_THE = w('(?:send|get|buy|grab|pick up|purchase|need)(?: \\S+){0,5}? ' + HANG_THE);
const NGAY_VUI = w('birthday|christmas|xmas|graduation|raffle|(?:for|to) (?:the kids|my (?:son|daughter|nephew|niece|grandson|granddaughter))|bought|won');
const SO_GIAY_TO = '(?:medicare|medicaid|social security|ssn|nhs|national insurance|insurance|passport|driver.?s licen[cs]e|tax file|benefit) (?:card )?(?:number|no\\.?|details)';

module.exports = {
  DIRECT: {
    FIN_GIFT_CARD_PAYMENT: [Y(XIN_THE, [], [NGAY_VUI])],
    OFF_ROMANCE_EMERGENCY: [
      Y(w('oil rig|offshore|deployed|deployment|peacekeeping|on (?:the|a) ship|un mission'), [w('dear|darling|honey|sweetheart|my love|babe'), w('send|wire|card|money|loan|pay')]),
    ],
    CRED_ID_BIOMETRIC_DOCS: [
      Y(w('(?:confirm|verify|provide|give|read|text|send|tell|update)(?: \\S+){0,4}? ' + SO_GIAY_TO), [
        w('avoid|lose|losing|suspend\\w*|cancel\\w*|expire\\w*|terminat\\w*|new (?:plastic )?cards?|refund|eligible|within|today|now|immediately|urgent\\w*'),
      ], [w('at (?:the|your) (?:clinic|appointment|desk|office)|bring')]),
    ],
    DEV_NFC_CARD_TAP: [
      Y(w('(?:hold|tap|place|put|press|keep)(?: \\S+){0,3}? ' + THE), [
        w('(?:back|rear) of (?:your|the) (?:phone|mobile|handset)|against (?:your|the) phone|nfc'),
        w('pin|apk|(?:our|this|the) (?:security |protection |verification )?app|link (?:i|we) sent|install\\w*|download\\w*'),
      ], [w('at (?:the )?(?:till|checkout|terminal|register|store)|contactless reader')]),
    ],
    FIN_SPLIT_TRANSFER_EVASION: [
      Y(w('split (?:it|the (?:payment|transfer|amount|money))|(?:several|multiple|two|three|four|five) (?:smaller|separate) (?:payments|transfers|amounts)|break (?:it|the (?:payment|transfer|amount)) (?:up|into)'), [
        w('(?:so|to avoid|to get around|to bypass|won.t|not get|without)(?: \\S+){0,8}? (?:flag\\w*|block\\w*|held|hold|delay\\w*|report\\w*|limit|24[- ]?hours?|question\\w*|fraud team)|under (?:the )?(?:limit|\\$?10,?000|400 million)'),
        w('transfer\\w*|send\\w*|wire\\w*|pay\\w*|deposit\\w*'),
      ], [w('split the (?:bill|rent|cost)')]),
    ],
    ID_FORGED_LEGAL_DOC: [
      Y(GIAY, [
        w('attached|(?:see|open|sending|sent|send)(?: \\S+){0,5}? (?:pdf|file|photo|copy|document)|by (?:text|email|whatsapp|zalo|telegram)|on whatsapp|(?:pdf|photo|copy) of'),
        w('do not (?:tell|discuss|share|contact)|keep (?:this|it) (?:confidential|secret)|pay\\w*|bail|bond|transfer\\w*|gift cards?|video call|settle\\w*|avoid arrest'),
      ]),
    ],
  },
};
