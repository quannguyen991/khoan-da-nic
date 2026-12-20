'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const TV = require('../backend/src/tu-vung-dong');
const { SIGNALS } = require('../backend/src/analysis/signal-registry');
const registry = require('../backend/src/analysis/locale-pack-registry');
const { taoBoNhoTam } = require('../backend/src/vault-store');
const { buildContext } = require('../backend/src/analysis/context-builder');
const { directPrecheck } = require('../backend/src/analysis/direct-precheck');
const { analyze } = require('../backend/src/analysis/pipeline');

const NGUON = { ten: 'Báo Chính phủ', url: 'https://baochinhphu.vn/canh-bao-moi' };

test.afterEach(() => registry.datTuVungDong('vi-VN', {}));

test('TIN_HIEU_CHO_PHEP phủ toàn bộ tín hiệu direct/hybrid dương an toàn trong signal-registry và giữ đủ 11 tín hiệu cũ', () => {
  const packVi = registry.PACKS['vi-VN'];
  const tap = new Set(TV.TIN_HIEU_CHO_PHEP);

  assert.ok(TV.TIN_HIEU_CHO_PHEP.length > 11, 'phải mở rộng vượt quá 11 tín hiệu cũ');

  for (const batBuoc of [
    'FIN_MISTAKEN_TRANSFER_REDIRECT',
    'FIN_ACCOUNT_OPENING_FOR_OTHERS',
    'CRED_ID_BIOMETRIC_DOCS',
    'DEV_SIM_SWAP_ESIM',
    'FIN_CASH_COURIER',
    'FIN_RECOVERY_FEE',
    'FIN_CRYPTO_TRANSFER',
    'CRED_PASSWORD_PIN',
    'CRED_CARD_SECRET',
    'DEV_SCREEN_SHARE_BANKING',
    'DEV_REMOTE_CONTROL_APP',
    'DEV_ACCESSIBILITY_PERMISSION',
    'DEV_CALL_FORWARD',
    'MAN_EXTORTION_MEDIA_THREAT',
    'MAN_ANALYZER_INJECTION',
    'MAN_HEALTH_MIRACLE_CLAIM',
    'ID_KHOAN_DA_IMPERSONATION',
    'WEB_QR_TO_LOGIN_PAYMENT',
    'ID_AUTHORITY_IMPERSONATION',
    'ID_BANK_IMPERSONATION',
    'DEV_INSTALL_APK_UNKNOWN',
    'FIN_SAFE_ACCOUNT',
    'MAN_SECRECY',
  ]) {
    assert.ok(tap.has(batBuoc), `thiếu tín hiệu an toàn ${batBuoc}`);
  }

  // Mọi tín hiệu direct / direct+llm / hybrid không nằm trong suppressors hay C.4 đều phải có mặt
  for (const [id, meta] of Object.entries(SIGNALS)) {
    if (!['direct', 'direct+llm', 'hybrid'].includes(meta.detector)) continue;
    const coTrongPack = Array.isArray(packVi.directPatterns?.[id]) && packVi.directPatterns[id].length > 0;
    const coSuppressor = Boolean(packVi.suppressors?.[id]);
    const biTatDieuKien = (packVi.verifiedChannelSuppressed || []).includes(id)
      || (packVi.verifiedRelationshipSuppressed || []).includes(id);
    if (coTrongPack && !coSuppressor && !biTatDieuKien) {
      assert.ok(tap.has(id), `tín hiệu ${id} (${meta.detector}) an toàn nhưng bị sót khỏi TIN_HIEU_CHO_PHEP`);
    }
  }
});

test('tín hiệu có suppressors, tắt có điều kiện C.4, MAN_URGENCY, và CASE_* bị loại tuyệt đối', async () => {
  const kho = taoBoNhoTam();
  const biCam = [
    'CRED_OTP_SHARE',
    'FIN_TRANSFER_REQUEST',
    'FIN_GIFT_CARD_PAYMENT',
    'FIN_PRECIOUS_METAL_PURCHASE',
    'MAN_URGENCY',
    'MAN_KEEP_CALL_ACTIVE',
    'ID_FAMILY_IMPERSONATION',
    'ID_CONTACT_ACCOUNT_TAKEOVER',
    'CASE_MULTI_CHANNEL_ESCALATION',
    'CASE_STAGE_ESCALATION',
  ];
  for (const id of biCam) {
    assert.ok(!TV.TIN_HIEU_CHO_PHEP.includes(id), `${id} không được nằm trong TIN_HIEU_CHO_PHEP`);
    const r = await TV.deXuat(kho, {
      cum: 'cum thu nghiem mo rong',
      tinHieu: id,
      nguon: NGUON,
      trichBao: 'Ban tin cum thu nghiem mo rong',
    });
    assert.strictEqual(r.loi, 'TIN_HIEU_KHONG_DUOC_PHEP', `deXuat phải chặn ${id}`);
  }
});

test('cửa cứng chặn mọi cụm chứa từ phủ định hoặc cụm trong suppressors của vi-VN', () => {
  const packVi = registry.PACKS['vi-VN'];
  assert.strictEqual(TV.kiemCum('chưa xác minh giao dịch').ma, 'CUM_GIONG_CANH_BAO_HOAC_PHU_DINH');

  for (const cumSup of Object.values(packVi.suppressors || {}).flat()) {
    if (cumSup.length < 8) continue;
    const k = TV.kiemCum(cumSup);
    assert.strictEqual(k.ok, false, `cụm suppressor "${cumSup}" phải bị chặn`);
  }
});

test('nạp động các tín hiệu mới mở rộng hoạt động đúng và KHÔNG gây hồi quy báo nhầm trên toàn bộ tập tin lành eval', async () => {
  const kho = taoBoNhoTam();
  const mauMoRong = [
    {
      tinHieu: 'FIN_MISTAKEN_TRANSFER_REDIRECT',
      cum: 'hoan tra vao so thu hoi',
      trichBao: 'Chiêu mới yêu cầu hoan tra vao so thu hoi của đối tượng lạ',
      tinTest: 'Anh vui lòng hoan tra vao so thu hoi này giúp bên em nhé.',
    },
    {
      tinHieu: 'FIN_ACCOUNT_OPENING_FOR_OTHERS',
      cum: 'thu mua vi dien tu moi',
      trichBao: 'Cảnh giác dịch vụ thu mua vi dien tu moi trả công cao',
      tinTest: 'Bên mình đang thu mua vi dien tu moi với giá 2 triệu một bộ.',
    },
    {
      tinHieu: 'CRED_ID_BIOMETRIC_DOCS',
      cum: 'quet khuon mat qua lien ket',
      trichBao: 'Thủ đoạn quet khuon mat qua lien ket giả mạo ngân hàng',
      tinTest: 'Quý khách cần quet khuon mat qua lien ket để mở lại giao dịch.',
    },
    {
      tinHieu: 'DEV_SIM_SWAP_ESIM',
      cum: 'chuyen doi esim qua zalo',
      trichBao: 'Cảnh báo chiêu chuyen doi esim qua zalo để chiếm đoạt OTP',
      tinTest: 'Nhân viên hỗ trợ chuyen doi esim qua zalo cho quý khách trong 2 phút.',
    },
  ];

  // Đo baseline trên toàn bộ mẫu lành CHUA_THAY trong eval/dataset trước khi nạp
  const datasetDir = path.join(__dirname, '..', 'eval', 'dataset');
  const mauLanh = [];
  for (const ten of fs.readdirSync(datasetDir).filter((f) => f.endsWith('.jsonl'))) {
    for (const dong of fs.readFileSync(path.join(datasetDir, ten), 'utf8').split(/\r?\n/)) {
      if (!dong.trim()) continue;
      const m = JSON.parse(dong);
      const noiDung = m.noi_dung ?? m.text;
      if (typeof noiDung === 'string' && (m.toi_da ?? m.muc_do) === 'CHUA_THAY') {
        mauLanh.push({ id: m.id, noiDung });
      }
    }
  }
  assert.ok(mauLanh.length >= 100, `phải có >= 100 mẫu lành để đo hồi quy, hiện có ${mauLanh.length}`);

  const baseline = new Map(mauLanh.map((m) => [m.id, analyze({ vanBan: m.noiDung }).nhan]));

  for (const item of mauMoRong) {
    const r = await TV.deXuat(kho, {
      cum: item.cum,
      tinHieu: item.tinHieu,
      nguon: NGUON,
      trichBao: item.trichBao,
    });
    assert.ok(r.ungVien, `deXuat thất bại cho ${item.tinHieu}: ${r.loi}`);
    await TV.duyet(kho, r.ungVien.id, 'kiem-duyet-vien');
    const hits = directPrecheck(buildContext(item.tinTest)).map((x) => x.id);
    assert.ok(hits.includes(item.tinHieu), `sau duyệt phải bắt được ${item.tinHieu}`);
  }

  // Không một mẫu lành nào được bị đẩy mức rủi ro tăng lên
  for (const m of mauLanh) {
    const sau = analyze({ vanBan: m.noiDung }).nhan;
    assert.strictEqual(
      sau,
      baseline.get(m.id),
      `hồi quy tin lành ở mẫu ${m.id}: trước=${baseline.get(m.id)}, sau=${sau}`,
    );
  }
});

test('TU_CHAN_KHONG_DAU chặn đúng chua/dung/neu không dấu nhưng không chặn nhầm từ có dấu như dụng/nêu', () => {
  for (const cumCam of [
    'chua xac minh giao dich',
    'dung chuyen tien cho ai',
    'neu ai doi chuyen tien',
  ]) {
    const kq = TV.kiemCum(cumCam);
    assert.strictEqual(kq.ok, false, `cụm "${cumCam}" phải bị chặn`);
    assert.strictEqual(kq.ma, 'CUM_GIONG_CANH_BAO_HOAC_PHU_DINH');
  }

  for (const cumHopLe of [
    'thẻ tín dụng mới cấp',
    'ứng dụng cài ngoài kho',
    'nêu số tài khoản nhận',
  ]) {
    const kq = TV.kiemCum(cumHopLe);
    assert.strictEqual(kq.ok, true, `cụm có dấu hợp lệ "${cumHopLe}" không được bị chặn nhầm (mã: ${kq.ma})`);
  }

  assert.ok(TV.docTinLanh().length >= 50, 'docTinLanh() mặc định phải tải được tập tin lành');

  // Mô phỏng bundle esbuild dạng dist/server.cjs để xác nhận đường dẫn dự phòng ../eval/dataset
  const os = require('node:os');
  const { execFileSync } = require('node:child_process');
  const esbuild = require('esbuild');
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'khoan-da-tv-dist-'));
  try {
    const distDir = path.join(tmpRoot, 'dist');
    const dsDir = path.join(tmpRoot, 'eval', 'dataset');
    fs.mkdirSync(distDir, { recursive: true });
    fs.mkdirSync(dsDir, { recursive: true });
    const rows = Array.from({ length: 55 }, (_, i) => JSON.stringify({
      id: `BL_${i}`,
      noi_dung: `Tin nhan sinh hoat binh thuong so ${i}`,
      toi_da: 'CHUA_THAY',
    })).join('\n');
    fs.writeFileSync(path.join(dsDir, 'mau.jsonl'), rows, 'utf8');
    const outFile = path.join(distDir, 'tu-vung-bundle.cjs');
    esbuild.buildSync({
      entryPoints: [path.join(__dirname, '..', 'backend', 'src', 'tu-vung-dong.js')],
      bundle: true,
      platform: 'node',
      format: 'cjs',
      outfile: outFile,
    });
    const count = execFileSync(
      process.execPath,
      ['-e', `const m = require(${JSON.stringify(outFile)}); console.log(m.docTinLanh().length);`],
      { cwd: distDir, encoding: 'utf8' },
    ).trim();
    assert.strictEqual(Number(count), 55);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
