import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadTsModule(relPath) {
  const src = readFileSync(path.join(GOC, relPath), 'utf8');
  const out = esbuild.transformSync(src, { loader: 'ts', format: 'cjs' });
  const mod = { exports: {} };
  const fn = new Function('exports', 'module', 'require', out.code);
  fn(mod.exports, mod, (id) => { throw new Error(`Unexpected import: ${id}`); });
  return mod.exports;
}

const { chuanHoaSoDienThoai, traCuuNhanSdt } = loadTsModule('src/lib/nhan-so-dien-thoai.ts');

describe('Tra cứu & Tự động gắn nhãn số điện thoại (offline)', () => {
  it('chuẩn hóa đúng số VN và quốc tế, nhận diện đầu số rủi ro và nhãn gia đình tự gán', () => {
    assert.equal(chuanHoaSoDienThoai('+84 912-345-678'), '0912345678');
    assert.equal(chuanHoaSoDienThoai('00224 1234567'), '+2241234567');

    const qtRuiRo = traCuuNhanSdt('+2241234567', 'vi', {});
    assert.equal(qtRuiRo.maNhan, 'QUOC_TE_RUI_RO');
    assert.equal(qtRuiRo.canCanhBao, true);

    const tongDai = traCuuNhanSdt('02499912345', 'vi', {});
    assert.equal(tongDai.maNhan, 'DAU_SO_TONG_DAI_AO');
    assert.equal(tongDai.canCanhBao, true);

    const tuGan = traCuuNhanSdt('0987654321', 'vi', { '0987654321': 'GIA_CONG_AN' });
    assert.equal(tuGan.maNhan, 'GIA_CONG_AN');
    assert.equal(tuGan.nguon, 'tu_gan');
    assert.equal(tuGan.canCanhBao, true);

    const nguoiQuen = traCuuNhanSdt('0987654321', 'vi', { '0987654321': 'NGUOI_QUEN' });
    assert.equal(nguoiQuen.canCanhBao, false);
    assert.doesNotMatch(nguoiQuen.moTa, /an toàn/i);
  });

  it('Android CallScreeningService tuân thủ §12 (không tự chặn cuộc gọi) và §6.9 (không log số)', () => {
    const manifest = readFileSync(path.join(GOC, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
    assert.match(manifest, /BIND_SCREENING_SERVICE/);
    assert.match(manifest, /android\.telecom\.CallScreeningService/);

    const java = readFileSync(path.join(GOC, 'android/app/src/main/java/vn/khoanda/app/LocCuocGoiDen.java'), 'utf8');
    assert.match(java, /setDisallowCall\(false\)/);
    assert.match(java, /setRejectCall\(false\)/);
    assert.ok(!/Log\.[dvie]\(/.test(java), 'Không được ghi log số điện thoại');
  });
});
