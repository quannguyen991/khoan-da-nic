'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const { kiemTepAmThanh } = require('../backend/src/media-validation');
const { goBangAmThanh } = require('../backend/src/go-bang-am-thanh');

function lamWavGia(noiDung = 'data') {
  const buf = Buffer.alloc(16 + noiDung.length);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(buf.length - 8, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write(noiDung, 12, 'ascii');
  return `data:audio/wav;base64,${buf.toString('base64')}`;
}

test('kiemTepAmThanh nhận diện đúng magic bytes WAV, MP3, OGG, M4A, WebM và không tin MIME giả', () => {
  const wav = kiemTepAmThanh(lamWavGia());
  assert.equal(wav.hopLe, true);
  assert.equal(wav.loai, 'audio/wav');

  const mp3Buf = Buffer.from([0x49, 0x44, 0x33, 0x03, 0x00, 0x00, 0x00, 0x00]);
  const mp3Spoofed = kiemTepAmThanh(`data:audio/ogg;base64,${mp3Buf.toString('base64')}`);
  assert.equal(mp3Spoofed.hopLe, true);
  assert.equal(mp3Spoofed.loai, 'audio/mpeg');
  assert.equal(mp3Spoofed.giaMaoMime, true);

  const oggBuf = Buffer.from([0x4F, 0x67, 0x67, 0x53, 0x00, 0x02]);
  assert.equal(kiemTepAmThanh(oggBuf.toString('base64')).loai, 'audio/ogg');

  const m4aBuf = Buffer.from([0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x4D, 0x34, 0x41, 0x20]);
  assert.equal(kiemTepAmThanh(m4aBuf.toString('base64')).loai, 'audio/mp4');

  const webmBuf = Buffer.from([0x1A, 0x45, 0xDF, 0xA3, 0x9F, 0x42]);
  assert.equal(kiemTepAmThanh(webmBuf.toString('base64')).loai, 'audio/webm');
});

test('kiemTepAmThanh từ chối tệp nguy hiểm giả danh audio và tệp lạ / quá 5MB', () => {
  const peBuf = Buffer.from([0x4D, 0x5A, 0x90, 0x00, 0x03, 0x00]);
  const rPe = kiemTepAmThanh(`data:audio/mpeg;base64,${peBuf.toString('base64')}`);
  assert.equal(rPe.hopLe, false);
  assert.equal(rPe.maLoi, 'dinh_dang_khong_cho_phep');

  const htmlBuf = Buffer.from('<!DOCTYPE html><script>alert(1)</script>');
  const rHtml = kiemTepAmThanh(`data:audio/wav;base64,${htmlBuf.toString('base64')}`);
  assert.equal(rHtml.hopLe, false);
  assert.equal(rHtml.maLoi, 'dinh_dang_khong_cho_phep');

  const laBuf = Buffer.from([0x11, 0x22, 0x33, 0x44, 0x55]);
  const rLa = kiemTepAmThanh(`data:audio/wav;base64,${laBuf.toString('base64')}`);
  assert.equal(rLa.hopLe, false);
  assert.equal(rLa.maLoi, 'chu_ky_tep_khong_nhan_ra');

  const quaLon = Buffer.alloc(5 * 1024 * 1024 + 10);
  quaLon.write('OggS', 0, 'ascii');
  const rLon = kiemTepAmThanh(quaLon.toString('base64'));
  assert.equal(rLon.hopLe, false);
  assert.equal(rLon.maLoi, 'FILE_TOO_LARGE');
});

test('goBangAmThanh báo AI_NOT_CONFIGURED khi thiếu khoá và gỡ băng đúng khi có Gemini mock', async () => {
  const khongKhoa = await goBangAmThanh({ base64: 'UklGRg==', mimeType: 'audio/wav' }, { env: {} });
  assert.equal(khongKhoa.ok, false);
  assert.equal(khongKhoa.maLoi, 'AI_NOT_CONFIGURED');

  let bodyGuiLen = null;
  const mockGoi = async (_url, opts) => {
    bodyGuiLen = JSON.parse(opts.body);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{
          content: { parts: [{ text: 'Tôi là công an, bác đọc mã OTP ngay để xác minh.' }] },
        }],
      }),
    };
  };

  const coKhoa = await goBangAmThanh(
    { base64: 'UklGRg==', mimeType: 'audio/wav' },
    { env: { GEMINI_API_KEY: 'test-key' }, goi: mockGoi },
  );
  assert.equal(coKhoa.ok, true);
  assert.match(coKhoa.vanBan, /công an.*OTP/i);
  assert.equal(bodyGuiLen.contents[0].parts[1].inlineData.mimeType, 'audio/wav');

  const rong = await goBangAmThanh(
    { base64: 'UklGRg==', mimeType: 'audio/wav' },
    {
      env: { GEMINI_API_KEY: 'test-key' },
      goi: async () => ({
        ok: true,
        status: 200,
        json: async () => ({ candidates: [{ content: { parts: [{ text: '""' }] } }] }),
      }),
    },
  );
  assert.equal(rong.ok, false);
  assert.equal(rong.maLoi, 'KHONG_CO_TIENG_NOI');

  // Xoay vòng qua GOOGLE_AI_STUDIO_KEY_1..N khi key trước gặp 429
  const goiThuTu = [];
  const xoay = await goBangAmThanh(
    { base64: 'UklGRg==', mimeType: 'audio/wav' },
    {
      env: { GOOGLE_AI_STUDIO_KEY_1: 'k1', GOOGLE_AI_STUDIO_KEY_2: 'k2' },
      goi: async (_url, opts) => {
        goiThuTu.push(opts.headers['x-goog-api-key']);
        if (opts.headers['x-goog-api-key'] === 'k1') {
          return { ok: false, status: 429, json: async () => ({}) };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({ candidates: [{ content: { parts: [{ text: 'Đọc mã OTP cho cháu.' }] } }] }),
        };
      },
    },
  );
  assert.equal(xoay.ok, true);
  assert.deepEqual(goiThuTu, ['k1', 'k2']);
});

test('POST /api/analyze xử lý amThanh đúng §4.3 và §6.8', async () => {
  process.env.KHOAN_DA_KHONG_GOI_AI = '1';
  const { app } = require('../backend/server');
  const srv = http.createServer(app);
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
  const { port } = srv.address();

  try {
    const peBuf = Buffer.from([0x4D, 0x5A, 0x90, 0x00, 0x03, 0x00]);
    const rBad = await fetch(`http://127.0.0.1:${port}/api/analyze`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ amThanh: `data:audio/mpeg;base64,${peBuf.toString('base64')}` }),
    });
    assert.equal(rBad.status, 400);
    const jBad = await rBad.json();
    assert.equal(jBad.maLoi, 'dinh_dang_khong_cho_phep');

    const rWav = await fetch(`http://127.0.0.1:${port}/api/analyze`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ amThanh: lamWavGia() }),
    });
    assert.equal(rWav.status, 200);
    const jWav = await rWav.json();
    assert.equal(Object.keys(jWav).length, 7);
    assert.ok(jWav.chuaKiem.includes('khong_nghe_duoc_ghi_am'));
  } finally {
    srv.closeAllConnections?.();
    await new Promise((resolve) => srv.close(resolve));
  }
});

test('VoiceView có nút Tải tệp ghi âm lên với accept="audio/*"', () => {
  const appTsx = fs.readFileSync(path.join(__dirname, '..', 'src', 'App.tsx'), 'utf8');
  assert.match(appTsx, /accept="audio\/\*"/);
  assert.match(appTsx, /Tải tệp ghi âm lên/);
});

/*
 * 29/12/2026: đo trên giọng tổng hợp, `gemini-3.5-transcribe` chép đúng hơn bản lite, không bịa chữ khi im lặng.
 * Model mới có thể hết hạn mức hay bị gỡ, nên phải còn đường lui.
 */
function giaGemini(traLoi) {
  const daGoi = [];
  const goi = async (url) => {
    const model = /models\/([^:]+):/.exec(url)[1];
    daGoi.push(model);
    const r = traLoi(model);
    return r.status
      ? { ok: false, status: r.status, json: async () => ({}) }
      : { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: r.chu ? [{ text: r.chu }] : [] } }] }) };
  };
  return { goi, daGoi };
}
const HAI_KHOA = { GEMINI_API_KEY: 'a', GEMINI_API_KEY_2: 'b' };
const TEP = { base64: 'UklGRg==', mimeType: 'audio/wav' };

test('chép lời dùng model chuyên chép trước', async () => {
  const { goi, daGoi } = giaGemini(() => ({ chu: 'alo' }));
  const r = await goBangAmThanh(TEP, { env: HAI_KHOA, goi });
  assert.equal(r.vanBan, 'alo');
  assert.deepEqual(daGoi, ['gemini-3.5-transcribe']);
});

test('model chuyên chép bị gỡ (404) thì sang ngay model lite, không thử lại từng khoá', async () => {
  const { goi, daGoi } = giaGemini((m) => (m === 'gemini-3.5-transcribe' ? { status: 404 } : { chu: 'alo' }));
  const r = await goBangAmThanh(TEP, { env: HAI_KHOA, goi });
  assert.equal(r.ok, true);
  assert.deepEqual(daGoi, ['gemini-3.5-transcribe', 'gemini-3.5-flash-lite']);
});

test('model chuyên chép quá tải ở mọi khoá thì sang model lite', async () => {
  const { goi, daGoi } = giaGemini((m) => (m === 'gemini-3.5-transcribe' ? { status: 503 } : { chu: 'alo' }));
  const r = await goBangAmThanh(TEP, { env: HAI_KHOA, goi });
  assert.equal(r.ok, true);
  assert.deepEqual(daGoi, ['gemini-3.5-transcribe', 'gemini-3.5-transcribe', 'gemini-3.5-flash-lite']);
});

test('im lặng thì nói là không có tiếng nói, không đem hỏi model khác', async () => {
  const { goi, daGoi } = giaGemini(() => ({ chu: '' }));
  const r = await goBangAmThanh(TEP, { env: HAI_KHOA, goi });
  assert.equal(r.maLoi, 'KHONG_CO_TIENG_NOI');
  assert.deepEqual(daGoi, ['gemini-3.5-transcribe']);
});
