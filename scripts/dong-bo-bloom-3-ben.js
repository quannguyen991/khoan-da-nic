'use strict';
/**
 * ĐỒNG BỘ BLOOM SNAPSHOT 3 BÊN — Node · Extension · Android.
 *
 *   node scripts/dong-bo-bloom-3-ben.js            # dựng lại và ghi cả 3 tệp
 *   node scripts/dong-bo-bloom-3-ben.js --kiem     # chỉ in thống kê, không ghi
 *   node scripts/dong-bo-bloom-3-ben.js --go <tệp> # gỡ hẳn các tên miền trong tệp (mỗi dòng một tên), trừ tên còn nguồn khác
 *
 * Nguồn tên miền:
 *   · backend/data/phishing-domains-crawled.json  — domains + subdomainsOnSharedHosts (TẤT CẢ,
 *     không cắt 7.500 như bản 2026.12.18+5)
 *   · backend/data/phishing-domains-sms-that.json — trích từ tin lừa đảo thật
 *   · MỌI prefix của snapshot đang có — giữ 42 hash gốc không còn tên miền rõ, và không làm
 *     mất mục nào đã từng chặn
 *
 * Ghi đè đúng khối snapshot trong:
 *   backend/src/detect/blocklist-bloom.js     (BO_LOC_HASH_MAC_DINH)
 *   extension/tang0-rules.js                  (BO_LOC_HASH_MAC_DINH)
 *   android/.../BoLocTenMien.java             (PHIEN_BAN, BLOOM_BITS, BLOOM_K, BLOOM_BASE64, SO_LUONG, taoHashMacDinh, napNhomHash0..N)
 *
 * ⚠️ BA BÊN PHẢI KHỚP BIT-FOR-BIT — `test/blocklist-bloom.test.js` chặn lệch.
 * ⚠️ Java: một chuỗi hằng tối đa 65.535 byte và một method tối đa 64 KB bytecode — nên chia
 *    prefix thành nhóm 360 mục mỗi method, và dừng lại nếu base64 vượt trần.
 */

const fs = require('node:fs');
const path = require('node:path');
const bloom = require('../backend/src/detect/blocklist-bloom');

const GOC = path.join(__dirname, '..');
const PHIEN_BAN = '2026.12.28+10';
const VN_SMS_TYPOSQUATS_W9 = Object.freeze([
  'vietinbamk.com', 'whastxpp.vip', 'vietcompriority.com', 'vietcompriority-diem.com',
  'dichvuconggov-vn.com', 'dichvucongvn.com', 'dichvucongvngov.com', 'dichvucong-vn.com',
  'gov-dichvucong.com', 'govvn-dichvucong.com', 'vndichvucong-gov.com', 'vndichvuconggov.com',
  'thuedjentuu.vn', 'v-c-b-priority.com', 'vcb-doi-thuong.com', 'vcbankpriority.com',
  'priority-vcb.com', 'diamond-vp-bank.com', 'vn-priority-tech.com', 'vp-diamond-vn-diem.com',
  'vietcomi.com', 'vnptdiem.com', 'vaynhanhuytin.com',
]);
const TEP_NODE = path.join(GOC, 'backend', 'src', 'detect', 'blocklist-bloom.js');
const TEP_EXT = path.join(GOC, 'extension', 'tang0-rules.js');
const TEP_JAVA = path.join(GOC, 'android', 'app', 'src', 'main', 'java', 'vn', 'khoanda', 'app', 'BoLocTenMien.java');
const MUC_MOI_NHOM_JAVA = 360;

function docJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }

/** Gỡ là việc có chủ ý và phải nêu tên: bình thường snapshot chỉ được lớn thêm. */
function dungGoi(go = []) {
  const crawl = docJson(path.join(GOC, 'backend', 'data', 'phishing-domains-crawled.json'));
  const sms = docJson(path.join(GOC, 'backend', 'data', 'phishing-domains-sms-that.json'));
  const recovery = docJson(path.join(GOC, 'backend', 'data', 'recovery-scam-domains-2026.json'));
  const domains = [
    ...(crawl.domains || []),
    ...(crawl.subdomainsOnSharedHosts || []),
    ...(sms.domains || []),
    ...(recovery.domains || []),
    ...VN_SMS_TYPOSQUATS_W9,
  ];
  const con = new Set(domains.map(bloom.chuanHoaTenMien));
  const bamGo = new Set(go.map(bloom.chuanHoaTenMien).filter((d) => d && !con.has(d)).map((d) => bloom.bamSha256(d).toString('hex').slice(0, 16)));
  const goi = bloom.taoBoLocNhoGon(domains, {
    phienBan: PHIEN_BAN,
    extraPrefixes: bloom.BO_LOC_HASH_MAC_DINH.prefixes.filter((p) => !bamGo.has(p)),
  });
  return {
    goi,
    bamGo,
    nguon: {
      crawl: crawl.domains.length,
      nenTang: crawl.subdomainsOnSharedHosts.length,
      sms: sms.domains.length,
      recovery: (recovery.domains || []).length,
      vnTyposquatW9: VN_SMS_TYPOSQUATS_W9.length,
    },
  };
}

function dongPrefixJs(prefixes, thut) {
  const dong = [];
  for (let i = 0; i < prefixes.length; i += 6) {
    dong.push(`${thut}${prefixes.slice(i, i + 6).map((p) => `'${p}'`).join(', ')},`);
  }
  return dong.join('\n');
}

function khoiJs(goi, thut) {
  const t1 = `${thut}  `;
  return [
    `${thut}const BO_LOC_HASH_MAC_DINH = Object.freeze({`,
    `${t1}phienBan: '${goi.phienBan}',`,
    `${t1}thuatToan: '${goi.thuatToan}',`,
    `${t1}prefixBytes: ${goi.prefixBytes},`,
    `${t1}bloomBits: ${goi.bloomBits},`,
    `${t1}bloomK: ${goi.bloomK},`,
    `${t1}bloomBase64: '${goi.bloomBase64}',`,
    `${t1}prefixes: Object.freeze([`,
    dongPrefixJs(goi.prefixes, `${t1}  `),
    `${t1}]),`,
    `${t1}soLuong: ${goi.soLuong},`,
    `${thut}});`,
  ].join('\n');
}

function thayKhoiJs(src, goi, thut) {
  const dau = `${thut}const BO_LOC_HASH_MAC_DINH = Object.freeze({`;
  const i = src.indexOf(dau);
  if (i < 0) throw new Error('không thấy khối BO_LOC_HASH_MAC_DINH');
  const cuoi = `\n${thut}});`;
  const j = src.indexOf(cuoi, i);
  if (j < 0) throw new Error('không thấy cuối khối BO_LOC_HASH_MAC_DINH');
  return src.slice(0, i) + khoiJs(goi, thut) + src.slice(j + cuoi.length);
}

function thayJava(src, goi) {
  if (Buffer.byteLength(goi.bloomBase64, 'utf8') >= 65535) {
    throw new Error(`bloomBase64 ${goi.bloomBase64.length} ký tự vượt trần hằng chuỗi Java`);
  }
  let ra = src;
  const thayDong = (re, moi) => {
    if (!re.test(ra)) throw new Error(`Java thiếu ${re}`);
    ra = ra.replace(re, moi);
  };
  thayDong(/PHIEN_BAN_HASH_MAC_DINH = "[^"]*";/, `PHIEN_BAN_HASH_MAC_DINH = "${goi.phienBan}";`);
  thayDong(/BLOOM_BITS_MAC_DINH = \d+;/, `BLOOM_BITS_MAC_DINH = ${goi.bloomBits};`);
  thayDong(/BLOOM_K_MAC_DINH = \d+;/, `BLOOM_K_MAC_DINH = ${goi.bloomK};`);
  thayDong(/BLOOM_BASE64_MAC_DINH = "[^"]*";/, `BLOOM_BASE64_MAC_DINH = "${goi.bloomBase64}";`);
  thayDong(/SO_LUONG_HASH_MAC_DINH = \d+;/, `SO_LUONG_HASH_MAC_DINH = ${goi.soLuong};`);

  const dau = '    private static final Set<String> HASH_PREFIX_MAC_DINH = taoHashMacDinh();';
  const sau = '    private static final Set<String> DANH_SACH_DEN_BO_SUNG';
  const i = ra.indexOf(dau);
  const j = ra.indexOf(sau, i);
  if (i < 0 || j < 0) throw new Error('Java thiếu khối HASH_PREFIX_MAC_DINH … DANH_SACH_DEN_BO_SUNG');

  const nhom = [];
  for (let k = 0; k < goi.prefixes.length; k += MUC_MOI_NHOM_JAVA) nhom.push(goi.prefixes.slice(k, k + MUC_MOI_NHOM_JAVA));
  const dong = [dau, '', '    private static Set<String> taoHashMacDinh() {',
    `        Set<String> out = new HashSet<>(${Math.max(16384, 2 ** Math.ceil(Math.log2(goi.prefixes.length * 2)))});`];
  nhom.forEach((_, n) => dong.push(`        napNhomHash${n}(out);`));
  dong.push('        return Collections.unmodifiableSet(out);', '    }', '');
  nhom.forEach((ds, n) => {
    dong.push(`    private static void napNhomHash${n}(Set<String> out) {`, '        Collections.addAll(out,');
    const hang = [];
    for (let k = 0; k < ds.length; k += 6) hang.push(`                ${ds.slice(k, k + 6).map((p) => `"${p}"`).join(', ')}`);
    dong.push(hang.join(',\n'), '        );', '    }');
    if (n < nhom.length - 1) dong.push('');
  });
  return `${ra.slice(0, i)}${dong.join('\n')}\n${ra.slice(j)}`;
}

function chay({ ghi = true, go = [] } = {}) {
  const { goi, nguon, bamGo } = dungGoi(go);
  const cu = bloom.BO_LOC_HASH_MAC_DINH;
  const tapMoi = new Set(goi.prefixes);
  const mat = cu.prefixes.filter((p) => !tapMoi.has(p) && !bamGo.has(p));
  if (mat.length) throw new Error(`snapshot mới làm MẤT ${mat.length} prefix cũ — dừng`);
  console.log(`[bloom] ${cu.phienBan} (${cu.soLuong}) → ${goi.phienBan} (${goi.soLuong}); `
    + `bits=${goi.bloomBits} k=${goi.bloomK} base64=${goi.bloomBase64.length} ký tự; `
    + `nguồn crawl=${nguon.crawl} nền tảng=${nguon.nenTang} sms thật=${nguon.sms} recovery=${nguon.recovery} typosquatW9=${nguon.vnTyposquatW9}`);
  if (!ghi) return goi;
  fs.writeFileSync(TEP_NODE, thayKhoiJs(fs.readFileSync(TEP_NODE, 'utf8'), goi, ''), 'utf8');
  fs.writeFileSync(TEP_EXT, thayKhoiJs(fs.readFileSync(TEP_EXT, 'utf8'), goi, '  '), 'utf8');
  fs.writeFileSync(TEP_JAVA, thayJava(fs.readFileSync(TEP_JAVA, 'utf8'), goi), 'utf8');
  console.log('[bloom] đã ghi Node · Extension · Android');
  return goi;
}

if (require.main === module) {
  const i = process.argv.indexOf('--go');
  const go = i > 0 ? fs.readFileSync(process.argv[i + 1], 'utf8').split(/\r?\n/).filter(Boolean) : [];
  chay({ ghi: !process.argv.includes('--kiem'), go });
}

module.exports = { dungGoi, khoiJs, thayKhoiJs, thayJava, chay, PHIEN_BAN };
