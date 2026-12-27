'use strict';
/**
 * SBOM CycloneDX 1.6 từ package-lock.json và build.gradle.
 *
 *   node scripts/tao-sbom.js [tệp ra]     (mặc định dist/sbom.cdx.json)
 *
 * · Không gọi mạng. Cùng khoá gói thì ra đúng cùng một tệp, nên so được giữa hai lần dựng.
 * · `npm sbom` của npm 11 mới ra bản 1.5, nên viết riêng.
 * · Android: chỉ liệt kê phụ thuộc KHAI TRỰC TIẾP. Phụ thuộc bắc cầu của Gradle chưa có, và tệp ra nói rõ điều đó.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const GOC = path.join(__dirname, '..');
const THUAT_TOAN = { sha1: 'SHA-1', sha256: 'SHA-256', sha384: 'SHA-384', sha512: 'SHA-512' };
const purlNpm = (ten, v) => `pkg:npm/${ten.replace(/^@/, '%40')}@${v}`;

function dung() {
  const chu = fs.readFileSync(path.join(GOC, 'package-lock.json'), 'utf8').replace(/\r\n/g, '\n');
  const khoa = JSON.parse(chu); const gradle = fs.readFileSync(path.join(GOC, 'android/app/build.gradle'), 'utf8');
  const bien = fs.readFileSync(path.join(GOC, 'android/variables.gradle'), 'utf8');
  const goc = khoa.packages['']; const theo = new Map();
  for (const [duong, p] of Object.entries(khoa.packages)) {
    if (!duong || p.link) continue;
    const ten = p.name || duong.slice(duong.lastIndexOf('node_modules/') + 13);
    const ref = purlNpm(ten, p.version);
    const cu = theo.get(ref);
    if (cu) { if (!p.dev) cu.scope = p.optional ? 'optional' : 'required'; continue; }
    const c = { type: 'library', 'bom-ref': ref, ...(ten[0] === '@' ? { group: ten.split('/')[0], name: ten.split('/')[1] } : { name: ten }), version: p.version, scope: p.dev ? 'excluded' : p.optional ? 'optional' : 'required' };
    const bam = (p.integrity || '').split(/\s+/).filter(Boolean).map((s) => { const i = s.indexOf('-'); return { alg: THUAT_TOAN[s.slice(0, i)], content: Buffer.from(s.slice(i + 1), 'base64').toString('hex') }; });
    if (bam.length) c.hashes = bam;
    if (p.license) c.licenses = /[\s()]/.test(p.license) ? [{ expression: p.license }] : [{ license: /^SEE |^UNLICENSED/.test(p.license) ? { name: p.license } : { id: p.license } }];
    c.purl = ref; theo.set(ref, c);
  }
  for (const m of gradle.matchAll(/^\s*implementation\s+['"]([^:'"]+):([^:'"]+):([^'"]+)['"]/gm)) {
    const v = m[3].startsWith('$') ? (bien.match(new RegExp(`${m[3].slice(1)}\\s*=\\s*'([^']+)'`)) || [])[1] : m[3];
    if (!v) throw new Error(`không tra được phiên bản ${m[1]}:${m[2]}`);
    const ref = `pkg:maven/${m[1]}/${m[2]}@${v}`;
    theo.set(ref, { type: 'library', 'bom-ref': ref, group: m[1], name: m[2], version: v, scope: 'required', purl: ref });
  }
  const h = crypto.createHash('sha256').update(chu).update(gradle.replace(/\r\n/g, '\n')).digest('hex');
  return {
    $schema: 'http://cyclonedx.org/schema/bom-1.6.schema.json', bomFormat: 'CycloneDX', specVersion: '1.6',
    serialNumber: `urn:uuid:${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`, version: 1,
    metadata: {
      component: { type: 'application', 'bom-ref': 'khoan-da', name: goc.name, version: goc.version || '0.0.0' },
      properties: [{ name: 'khoan-da:chua-gom', value: 'Phụ thuộc bắc cầu của Gradle; thư viện hệ thống Android; dữ liệu và mô hình AI chạy ở nhà cung cấp' }],
    },
    components: [...theo.values()].sort((a, b) => (a.purl < b.purl ? -1 : 1)),
    compositions: [{ aggregate: 'incomplete', assemblies: ['khoan-da'] }],
  };
}
module.exports = { dung };
if (require.main === module) {
  const ra = path.resolve(process.argv[2] || path.join(GOC, 'dist', 'sbom.cdx.json')); const b = dung();
  fs.mkdirSync(path.dirname(ra), { recursive: true }); fs.writeFileSync(ra, `${JSON.stringify(b, null, 1)}\n`);
  console.log(`${b.components.length} thành phần (${b.components.filter((c) => c.scope !== 'excluded').length} đi vào bản chạy) → ${ra}`);
}
