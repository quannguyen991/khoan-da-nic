'use strict';
/**
 * KIỂM TRA BỘ LỌC TÊN MIỀN HASH-PREFIX + BLOOM OFFLINE (`blocklist-bloom.js`)
 * VÀ TƯƠNG THÍCH VỚI `extension/tang0-rules.js` & `BoLocTenMien.java`.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const bloomMod = require('../backend/src/detect/blocklist-bloom');
const extRules = require('../extension/tang0-rules');

const GOC = path.join(__dirname, '..');
const boChuThich = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

test('taoBoLocNhoGon sinh gói tất định, loại bỏ allowlist và giữ kích thước gọn', () => {
  const ds = [
    'https://Login.Phishing-Bank.xyz/auth?x=1',
    'capnhat-vneid.top.',
    'dichvucong.gov.vn',      // allowlist — PHẢI bị loại dù đưa vào đầu vào
    'vietcombank.com.vn',     // allowlist — PHẢI bị loại
    'sub.vietcombank.com.vn', // allowlist — PHẢI bị loại
  ];

  const a = bloomMod.taoBoLocNhoGon(ds, { phienBan: '2026.12.06+1' });
  const b = bloomMod.taoBoLocNhoGon([...ds].reverse(), { phienBan: '2026.12.06+1' });

  assert.deepEqual(a, b, 'thứ tự đầu vào khác nhau vẫn phải sinh cùng gói tất định');
  assert.equal(a.soLuong, 2);
  assert.equal(a.prefixes.length, 2);
  assert.ok(a.bloomBase64.length > 0);
  assert.equal(a.thuatToan, 'sha256-prefix-64+bloom');

  const matcher = bloomMod.taoBoKhopHash(JSON.stringify(a));
  assert.equal(matcher.kiemTra('login.phishing-bank.xyz').khop, true);
  assert.equal(matcher.kiemTra('https://deep.login.phishing-bank.xyz/step2').khop, true);
  assert.equal(matcher.kiemTra('capnhat-vneid.top').khop, true);
  assert.equal(matcher.kiemTra('dichvucong.gov.vn').khop, false);
  assert.equal(matcher.kiemTra('vietcombank.com.vn').khop, false);
  assert.equal(matcher.kiemTra('wikipedia.org').khop, false);
});

test('hỗ trợ chế độ Bloom-only (chỉ nghi_ngo, không coi như khop chắc chắn) và ngăn false-positive ở hậu tố kép', () => {
  const goi = bloomMod.taoBoLocNhoGon(['evil-clone.com.vn', 'scam-portal.top'], {
    includePrefixes: false,
    bloomBits: 512,
    bloomK: 4,
  });
  assert.equal(goi.prefixes.length, 0);
  const matcher = bloomMod.taoBoKhopHash(goi);

  const hit1 = matcher.kiemTra('sub.evil-clone.com.vn');
  assert.equal(hit1.khop, false, 'Bloom-only không được khẳng định chắc chắn như prefix');
  assert.equal(hit1.khopChacChan, false);
  assert.equal(hit1.nghiNgo, true);
  assert.equal(hit1.loai, 'bloom_nghi_ngo');

  const hit2 = matcher.kiemTra('scam-portal.top');
  assert.equal(hit2.nghiNgo, true);
  assert.equal(hit2.loai, 'bloom_nghi_ngo');

  assert.equal(matcher.kiemTra('other.com.vn').nghiNgo, false);
  assert.equal(matcher.kiemTra('gov.vn').nghiNgo, false);
  assert.deepEqual(bloomMod.cacMienUngVien('sub.evil-clone.com.vn'), ['sub.evil-clone.com.vn', 'evil-clone.com.vn']);
});

test('giới hạn bloomK <= 16 chống DoS và không im lặng trước tên miền homoglyph Cyrillic / ngoài ASCII', () => {
  const tampered = bloomMod.taoBoLocNhoGon(['scam.top']);
  tampered.bloomK = 99999999;
  const matcher = bloomMod.taoBoKhopHash(tampered);
  assert.equal(matcher.bloomK, 16);
  assert.equal(bloomMod.viTriBitBloom(bloomMod.bamSha256('scam.top'), 512, 99999999).length, 16);

  // Chữ 'а' Cyrillic U+0430 giống chữ 'a' Latin
  const homoglyph = matcher.kiemTra('vietcomb\u0430nk.com');
  assert.equal(homoglyph.nghiNgo, true, '§4.3 — homoglyph ngoài ASCII không được trả sạch im lặng');
  assert.equal(homoglyph.dangNgo, true);
  assert.equal(homoglyph.loai, 'homoglyph_non_ascii');
});

test('đối chiếu khớp bit-for-bit giữa Node blocklist-bloom.js và Extension tang0-rules.js (pure-JS SHA-256)', () => {
  const testDomains = [
    'vneid-hotro247.com',
    'capnhat-dinhdanh.com',
    'anydesk-hotro.com',
    'sub.govdichvucongvn.com',
    'benign-site.org',
  ];
  for (const d of testDomains) {
    const clean = bloomMod.chuanHoaTenMien(d);
    const nodeHex = bloomMod.bamSha256(clean).toString('hex');
    const extHex = extRules.sha256Hex(clean);
    assert.equal(extHex, nodeHex, `SHA-256 lệch ở ${d}`);
  }

  // Nạp gói sinh từ backend sang extension và kiểm tra round-trip
  try {
    const custom = bloomMod.taoBoLocNhoGon(['custom-scam-domain.net', 'fake-tax-refund.org']);
    assert.equal(extRules.napBoLocHash(custom), true);
    assert.equal(extRules.kiemTraTenMienHash('login.custom-scam-domain.net').khop, true);
    assert.equal(extRules.kiemTraTenMien('login.custom-scam-domain.net').dangNgo, true);
    assert.equal(extRules.kiemTraTenMienHash('vietcombank.com.vn').khop, false);
    assert.equal(extRules.kiemTraTenMienHash('wikipedia.org').khop, false);
  } finally {
    extRules.datLaiBoLocHash();
  }
});

test('§6.8 & §6.9 — Android BoLocTenMien có tpb.vn, snapshot hash mặc định, không chặn DNS chỉ bằng Bloom FP và không ra mạng/log', () => {
  const boLoc = boChuThich(fs.readFileSync(
    path.join(GOC, 'android/app/src/main/java/vn/khoanda/app/BoLocTenMien.java'),
    'utf8',
  ));

  assert.match(boLoc, /"tpb\.vn"/, 'allowlist Java phải khớp tpb.vn');
  assert.match(boLoc, /HASH_PREFIX_MAC_DINH/, 'BoLocTenMien phải có snapshot hash mặc định offline');
  assert.match(boLoc, /dongBoTapHash\(/);
  assert.match(boLoc, /apDungTapHashJson\(/);
  assert.match(boLoc, /khopTapHash\(/);
  assert.match(boLoc, /MessageDigest\.getInstance\("SHA-256"\)/);
  assert.match(boLoc, /bloomBase64/);
  assert.match(boLoc, /bo_loc_hash_json/);
  assert.ok(!/bo\.prefixes\.isEmpty\(\)\)\s*\{\s*return true;/.test(boLoc), 'khopTapHash không được chặn DNS khi chỉ trúng Bloom mà không có prefix xác nhận');
  assert.ok(boLoc.indexOf('laAllowlist(d)') < boLoc.indexOf('khopTapHash(d)'), 'allowlist phải chạy trước khopTapHash');
  assert.ok(!/Log\.[dvie]\(/.test(boLoc), '§6.9 — không ghi log tên miền');
  assert.ok(!/HttpURLConnection|OkHttp|Socket|URL\(/.test(boLoc), '§6.8 — không kết nối mạng');
});

test('đồng bộ 3 bên (Node blocklist-bloom / Extension tang0-rules / Android BoLocTenMien) với 42 hash cũ + TOÀN BỘ miền crawl + miền SMS thật', () => {
  const boLoc = boChuThich(fs.readFileSync(
    path.join(GOC, 'android/app/src/main/java/vn/khoanda/app/BoLocTenMien.java'),
    'utf8',
  ));
  const crawled = JSON.parse(fs.readFileSync(
    path.join(GOC, 'backend/data/phishing-domains-crawled.json'),
    'utf8',
  ));

  const nodeSnap = bloomMod.BO_LOC_HASH_MAC_DINH;
  const extSnap = extRules.BO_LOC_HASH_MAC_DINH;

  assert.ok(nodeSnap && Array.isArray(nodeSnap.prefixes), 'thiếu BO_LOC_HASH_MAC_DINH trong blocklist-bloom.js');
  assert.equal(extSnap.phienBan, nodeSnap.phienBan);
  assert.equal(extSnap.prefixBytes, nodeSnap.prefixBytes);
  assert.equal(extSnap.bloomBits, nodeSnap.bloomBits);
  assert.equal(extSnap.bloomK, nodeSnap.bloomK);
  assert.equal(extSnap.bloomBase64, nodeSnap.bloomBase64);
  assert.equal(extSnap.soLuong, nodeSnap.soLuong);
  assert.deepEqual([...extSnap.prefixes], [...nodeSnap.prefixes]);
  assert.equal(nodeSnap.phienBan, '2026.12.28+10');
  // 2026.12.28+10: gỡ có chủ ý 288 mục (280 của OpenPhish vì điều khoản, 7 dịch vụ thật và bidv.vn bị nguồn ngoài liệt nhầm).
  // 2026.12.19+9: siêu tập của 2026.12.19+1 (9.702 miền crawl + 1.500 subdomain nền tảng + 288 miền SMS thật + 36 FCA recovery + 23 typosquat VN W9).
  assert.ok(nodeSnap.soLuong >= 11300, `cần >= 11300 prefix đồng bộ (thực tế ${nodeSnap.soLuong})`);

  // Đối chiếu hằng số trong BoLocTenMien.java khớp bit-for-bit với Node & Extension
  const javaVer = boLoc.match(/PHIEN_BAN_HASH_MAC_DINH\s*=\s*"([^"]+)"/)?.[1];
  const javaBits = Number(boLoc.match(/BLOOM_BITS_MAC_DINH\s*=\s*(\d+)/)?.[1]);
  const javaK = Number(boLoc.match(/BLOOM_K_MAC_DINH\s*=\s*(\d+)/)?.[1]);
  const javaB64 = boLoc.match(/BLOOM_BASE64_MAC_DINH\s*=\s*"([^"]+)"/)?.[1];
  const javaCount = Number(boLoc.match(/SO_LUONG_HASH_MAC_DINH\s*=\s*(\d+)/)?.[1]);
  const javaHashBlock = boLoc.match(/HASH_PREFIX_MAC_DINH\s*=([\s\S]*?)private static final Set<String> DANH_SACH_DEN_BO_SUNG/)?.[1] || '';
  const javaPrefixes = [...javaHashBlock.matchAll(/"([0-9a-f]{16})"/g)].map((m) => m[1]).sort();

  assert.equal(javaVer, nodeSnap.phienBan);
  assert.equal(javaBits, nodeSnap.bloomBits);
  assert.equal(javaK, nodeSnap.bloomK);
  assert.equal(javaB64, nodeSnap.bloomBase64);
  assert.equal(javaCount, nodeSnap.soLuong);
  assert.ok(javaPrefixes.length >= 11300, `cần >= 11300 prefix trong Java (thực tế ${javaPrefixes.length})`);
  assert.deepEqual(javaPrefixes, [...nodeSnap.prefixes]);

  // Kiểm chứng đủ 42 hash gốc/2026 VN + mẫu 7,500 tên miền crawl từ phishing-domains-crawled.json
  const matcher = bloomMod.taoBoKhopHash(nodeSnap);
  for (const pxOrig of [
    '015fa43e768d5d64', '0aaf5cd6d34cd1ce', '12ef9982edbebc43', '19869827ff6714cf',
    '1bcaac99916cdf94', '1bd6f3ae9ce2073b', '1e2ffb709f34291b', '2995c8c220845d66',
    '2dd2335cbe16f385', '2f63f5d7cb5b9638', '312ddcaaac131f95', '3dbb212f11e43e0e',
    '41819b86e03e9e37', '4730830fe9cf3004', '4b61c12c2bc8d739', '4f6db189815b5db7',
    '65b91202f2f9f895', '660066fcc5384c8e', '67754702d6effd93', '7dd0c33148a8fb32',
    '8d67f8a521686bf5', '91b390711a4de654', '94b8d46be68da3d3', '9f8abd294d27f519',
    'a02dc6452f0c1216', 'a0bea9176439de8f', 'ac87273f46e04a82', 'ae315bdfb3c99ac9',
    'b2c16ae8bab8368f', 'b905dc2c07a9548b', 'b9dd918628cc76ae', 'ba6e12d64a1ae8b3',
    'd2333003f662c6e9', 'd5e63b45bbe785c6', 'e012dc1f93b45bfd', 'e91c8674743392e6',
    'f2886ddef2c053ed', 'f4a07067c9b3f5b4', 'fc80564e302183e6', 'fe3a95638915e644',
    'ff2efad348f60084', 'ff8fb77504bc2bf5',
  ]) {
    assert.ok(nodeSnap.prefixes.includes(pxOrig), `mất prefix cũ ${pxOrig}`);
  }

  for (const legacyDomain of ['vneid-hotro247.com', 'govdichvucongvn.com', 'ezpass-toll-pay.top']) {
    assert.equal(matcher.kiemTra(legacyDomain).khop, true);
    assert.equal(extRules.kiemTraTenMienHash(legacyDomain).khop, true);
  }

  // 2026.12.19+1: kiểm MỌI miền crawl, mọi subdomain nền tảng và mọi miền trích từ SMS lừa đảo thật.
  const smsThat = JSON.parse(fs.readFileSync(
    path.join(GOC, 'backend/data/phishing-domains-sms-that.json'),
    'utf8',
  ));
  assert.ok(smsThat.domains.length >= 200, `cần >= 200 miền SMS thật (thực tế ${smsThat.domains.length})`);
  const crawledSample = [...crawled.domains, ...crawled.subdomainsOnSharedHosts, ...smsThat.domains]
    .filter((d) => !bloomMod.laAllowlist(d));
  for (const d of crawledSample) {
    assert.equal(matcher.kiemTra(d).khop, true, `Node matcher bỏ sót crawled domain ${d}`);
    assert.equal(extRules.kiemTraTenMienHash(d).khop, true, `Extension bỏ sót crawled domain ${d}`);
  }

  for (const w9Domain of ['i-sacombank.com', 'vietinbamk.com', 'whastxpp.vip', 'vietcompriority.com', 'recoverxonline.top', 'titanfundrecovery.com']) {
    assert.equal(matcher.kiemTra(w9Domain).khop, true, `Node matcher bỏ sót Wave 9 domain ${w9Domain}`);
    assert.equal(extRules.kiemTraTenMienHash(w9Domain).khop, true, `Extension bỏ sót Wave 9 domain ${w9Domain}`);
  }

  for (const clean of ['vietcombank.com.vn', 'dichvucong.gov.vn', 'csgt.vn', 'wikipedia.org']) {
    assert.equal(matcher.kiemTra(clean).khop, false);
    assert.equal(extRules.kiemTraTenMienHash(clean).khop, false);
  }
});
