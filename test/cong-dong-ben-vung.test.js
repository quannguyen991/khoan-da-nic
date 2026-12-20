'use strict';

const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const express = require('express');

const {
  taoKhoCongDong,
  NGUONG_DONG_THUAN,
  MAX_REPORTER_HASHES,
} = require('../backend/src/cong-dong-canh-giac');
const { taoSqlite, taoBoNhoTam, bocHangRao } = require('../backend/src/vault-store');
const { taoRouterIntel } = require('../backend/src/routes/intel-routes');
const TLD = require('../backend/src/tin-lua-dao');
const { boDau } = require('../backend/src/analysis/context-builder');

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

test('SQLite persistence: bài đã duyệt, hash SHA-256 và bộ đếm hiệu chỉnh sống sót qua khởi động lại', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'khoan-da-cd-'));
  const dbPath = path.join(dir, 'test.sqlite');
  const prevTok = process.env.KHOAN_DA_REVIEW_TOKEN;
  process.env.KHOAN_DA_REVIEW_TOKEN = 'tok-ben-vung-123';

  const stkHash = sha256('1903000111222');
  const urlHash = sha256('https://vcb-gia-mao.top/login');

  try {
    const store1 = bocHangRao(taoSqlite(dbPath));
    const cd1 = taoKhoCongDong({ khoGoc: store1 });
    await cd1.taiTuKho();

    const ban = await cd1.taoBanChoDuyet(
      'Tôi nhận cuộc gọi giả danh công an đe doạ và thúc chuyển tiền vào tài khoản an toàn.',
      { khongGoiAi: true },
    );
    const daDuyet = cd1.duyet(ban.id, 'tok-ben-vung-123', { hashStk: stkHash });
    assert.strictEqual(daDuyet.trangThai, 'da_duyet');

    // Hash URL cộng đồng: gửi 3 báo cáo độc lập -> giữ cho_duyet (đạt ngưỡng) cho tới khi quản trị duyệt
    const b1 = await cd1.baoCaoHash({ hashSha256: urlHash, loai: 'url', reporterKey: 'user-a-001', hoKichBan: 'gia_danh_ngan_hang' });
    await cd1.baoCaoHash({ hashSha256: urlHash, loai: 'url', reporterKey: 'user-b-002', hoKichBan: 'gia_danh_ngan_hang' });
    const lan3 = await cd1.baoCaoHash({ hashSha256: urlHash, loai: 'url', reporterKey: 'user-c-003', hoKichBan: 'gia_danh_ngan_hang' });
    assert.strictEqual(b1.hashSha256, undefined, 'không phản hồi hash chưa băm');
    assert.strictEqual(lan3.trangThai, 'cho_duyet');
    assert.strictEqual(lan3.duNguongBaoCao, true);
    assert.strictEqual(lan3.trung, false);
    const daDuyetUrl = cd1.duyetHash(urlHash, 'tok-ben-vung-123');
    assert.strictEqual(daDuyetUrl.trangThai, 'da_duyet');

    await cd1.ghiHieuChinh({
      loaiPhanHoi: 'toi_on',
      maLyDo: ['ID_AUTHORITY_IMPERSONATION', 'FIN_SAFE_ACCOUNT'],
      hoKichBan: 'gia_danh_cong_an',
      nhan: 'CAO',
      canThiep: 'PROTECTED_CRITICAL',
    });
    await cd1.ghiHieuChinh({
      loaiPhanHoi: 'bao_nham',
      maLyDo: ['ID_AUTHORITY_IMPERSONATION'],
      hoKichBan: 'gia_danh_cong_an',
      nhan: 'NGHI_NGO',
    });
    await cd1.ghiHieuChinh({
      loaiPhanHoi: 'xac_nhan_that',
      maLyDo: ['ID_AUTHORITY_IMPERSONATION'],
      hoKichBan: 'gia_danh_cong_an',
      nhan: 'CAO',
    });

    await cd1.choDongBo();
    await store1.dong();

    // Khởi tạo lại store & instance mới trên cùng tệp SQLite
    const store2 = bocHangRao(taoSqlite(dbPath));
    const cd2 = taoKhoCongDong({ khoGoc: store2 });
    await cd2.taiTuKho();

    const dsSau = cd2.layDaDuyet();
    assert.ok(dsSau.some((x) => x.id === ban.id), 'bài đã duyệt phải phục hồi từ SQLite');
    assert.strictEqual(cd2.kiemHashStk(stkHash).trung, true, 'hash STK admin duyệt phải phục hồi');
    const urlCheck = cd2.kiemHashStk(urlHash);
    assert.strictEqual(urlCheck.trung, true, 'hash URL đồng thuận phải phục hồi');
    assert.strictEqual(urlCheck.loai, 'url');

    const tongHop = cd2.layTongHopHieuChinh();
    assert.strictEqual(tongHop.tongSuKien, 3);
    assert.strictEqual(tongHop.theoLoai.toi_on, 1);
    assert.strictEqual(tongHop.theoLoai.bao_nham, 1);
    assert.strictEqual(tongHop.theoLoai.xac_nhan_that, 1);
    assert.strictEqual(tongHop.theoTinHieu.ID_AUTHORITY_IMPERSONATION.tong, 3);
    assert.strictEqual(tongHop.theoTinHieu.ID_AUTHORITY_IMPERSONATION.tyLeBaoNham, 0.6667);
    assert.strictEqual(tongHop.ghiChuChinhSach, 'CHI_THAM_KHAO_KHONG_TU_HA_MUC');

    await store2.dong();
  } finally {
    if (prevTok === undefined) delete process.env.KHOAN_DA_REVIEW_TOKEN;
    else process.env.KHOAN_DA_REVIEW_TOKEN = prevTok;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('chống đầu độc đồng thuận Sybil: 3+ báo cáo vẫn chờ duyệt cho tới khi quản trị xác thực qua duyetHash/duyet', async () => {
  const prevTok = process.env.KHOAN_DA_REVIEW_TOKEN;
  process.env.KHOAN_DA_REVIEW_TOKEN = 'tok-anti-sybil';
  const store = bocHangRao(taoBoNhoTam());
  const cd = taoKhoCongDong({ khoGoc: store });
  const hash = sha256('https://evil-bank-login.xyz');

  try {
    // Thiếu mã báo cáo viên hoặc hash thô bị chặn
    const thieuBaoCao = await cd.baoCaoHash({ hashSha256: hash, loai: 'url' });
    assert.strictEqual(thieuBaoCao.hopLe, false);
    assert.strictEqual(thieuBaoCao.maLoi, 'THIEU_MA_BAO_CAO_VIEN');

    const rawStk = await cd.baoCaoHash({ hashSha256: '0912345678', loai: 'stk', reporterKey: 'rep-001' });
    assert.strictEqual(rawStk.hopLe, false);
    assert.strictEqual(rawStk.maLoi, 'HASH_KHONG_HOP_LE');

    // 1 người báo cáo gửi lặp lại 4 lần -> vẫn chỉ tính 1 báo cáo độc lập
    for (let i = 0; i < 4; i += 1) {
      const r = await cd.baoCaoHash({ hashSha256: hash, loai: 'url', reporterKey: 'ke-spam-01' });
      assert.strictEqual(r.soBaoCao, 1);
      assert.strictEqual(r.trangThai, 'cho_duyet');
      assert.strictEqual(r.trung, false);
    }
    assert.strictEqual(cd.kiemHashStk(hash).trung, false);

    // Người thứ 2 và 3 độc lập -> tăng soBaoCao lên 3 (duNguongBaoCao: true), nhưng KHÔNG tự chuyển da_duyet
    const r2 = await cd.baoCaoHash({ hashSha256: hash, loai: 'url', reporterKey: 'nguoi-doc-lap-02' });
    assert.strictEqual(r2.soBaoCao, 2);
    assert.strictEqual(r2.trangThai, 'cho_duyet');

    const r3 = await cd.baoCaoHash({ hashSha256: hash, loai: 'url', reporterKey: 'nguoi-doc-lap-03' });
    assert.strictEqual(r3.soBaoCao, NGUONG_DONG_THUAN);
    assert.strictEqual(r3.duNguongBaoCao, true);
    assert.strictEqual(r3.trangThai, 'cho_duyet');
    assert.strictEqual(r3.trung, false);
    assert.strictEqual(cd.kiemHashStk(hash).trung, false);

    // Sai token hoặc thiếu token không thể duyệt; đúng token mới chuyển da_duyet
    assert.strictEqual(cd.duyetHash(hash, 'sai-token'), null);
    assert.strictEqual(cd.kiemHashStk(hash).trung, false);
    const daDuyet = cd.duyetHash(hash, 'tok-anti-sybil');
    assert.strictEqual(daDuyet.trangThai, 'da_duyet');
    assert.strictEqual(cd.kiemHashStk(hash).trung, true);

    // Tóm tắt thủ đoạn cũng giữ cho_duyet dù >= 3 reporterKey độc lập cho tới khi quản trị duyệt
    const b1 = await cd.taoBanChoDuyet('Giả danh công an yêu cầu chuyển tiền tài khoản an toàn.', {
      khongGoiAi: true,
      reporterKey: 'rep-tactic-1',
    });
    const b1Dup = await cd.taoBanChoDuyet('Giả danh công an yêu cầu chuyển tiền tài khoản an toàn.', {
      khongGoiAi: true,
      reporterKey: 'rep-tactic-1',
    });
    const b2 = await cd.taoBanChoDuyet('Giả danh công an yêu cầu chuyển tiền tài khoản an toàn.', {
      khongGoiAi: true,
      reporterKey: 'rep-tactic-2',
    });
    const b3 = await cd.taoBanChoDuyet('Giả danh công an yêu cầu chuyển tiền tài khoản an toàn.', {
      khongGoiAi: true,
      reporterKey: 'rep-tactic-3',
    });
    assert.strictEqual(b1.trangThai, 'cho_duyet');
    assert.strictEqual(b1Dup.trangThai, 'cho_duyet');
    assert.strictEqual(b2.trangThai, 'cho_duyet');
    assert.strictEqual(b3.trangThai, 'cho_duyet');
    assert.strictEqual(cd.layDaDuyet().length, 0);
    assert.strictEqual(cd.duyet(b3.id, 'tok-anti-sybil').trangThai, 'da_duyet');
    assert.strictEqual(cd.layDaDuyet().length, 1);
  } finally {
    if (prevTok === undefined) delete process.env.KHOAN_DA_REVIEW_TOKEN;
    else process.env.KHOAN_DA_REVIEW_TOKEN = prevTok;
  }
});

test('cơ chế hết hạn (het_han): bài đăng và hash quá TTL tự động hết hạn, không khớp nữa', async () => {
  const prevTok = process.env.KHOAN_DA_REVIEW_TOKEN;
  process.env.KHOAN_DA_REVIEW_TOKEN = 'tok-expire-1';
  const t0 = 1_700_000_000_000;
  const ttl = 10_000;
  const store = bocHangRao(taoBoNhoTam());
  const cd = taoKhoCongDong({ khoGoc: store, thoiHanBaiMs: ttl, thoiHanHashMs: ttl });

  try {
    const ban = await cd.taoBanChoDuyet('Đối tượng mạo danh ngân hàng đòi gửi mã OTP và đăng nhập link lạ.', {
      khongGoiAi: true,
      now: t0,
    });
    const hash = sha256('999888777111');
    cd.duyet(ban.id, 'tok-expire-1', { hashStk: hash, now: t0 + 1000 });
    assert.strictEqual(cd.layDaDuyet({ now: t0 + 2000 }).length, 1);
    assert.strictEqual(cd.kiemHashStk(hash, { now: t0 + 2000 }).trung, true);

    // Sau thời điểm hết hạn
    const sauHan = t0 + 20_000;
    assert.strictEqual(cd.layDaDuyet({ now: sauHan }).length, 0, 'bài hết hạn phải bị loại');
    const kqHash = cd.kiemHashStk(hash, { now: sauHan });
    assert.strictEqual(kqHash.trung, false, 'hash hết hạn không được khớp');
    assert.strictEqual(kqHash.trangThai, 'het_han');
    assert.strictEqual(cd.layThongKe({ now: sauHan }).hetHan, 1);

    // Sau khi hết hạn, báo cáo mới phải bắt đầu lại từ 1 (chống cộng dồn cũ)
    const moi = await cd.baoCaoHash({ hashSha256: hash, loai: 'stk', reporterKey: 'rep-fresh-1', now: sauHan + 100 });
    assert.strictEqual(moi.soBaoCao, 1);
    assert.strictEqual(moi.trangThai, 'cho_duyet');
  } finally {
    if (prevTok === undefined) delete process.env.KHOAN_DA_REVIEW_TOKEN;
    else process.env.KHOAN_DA_REVIEW_TOKEN = prevTok;
  }
});

test('§6.9 — hiệu chỉnh từ chối tuyệt đối nội dung thô, số điện thoại, số tài khoản, link', async () => {
  const store = bocHangRao(taoBoNhoTam());
  const cd = taoKhoCongDong({ khoGoc: store });

  for (const xau of [
    { loaiPhanHoi: 'toi_on', noiDung: 'Tin nhắn thật của con tôi' },
    { loaiPhanHoi: 'toi_on', vanBan: 'abc' },
    { loaiPhanHoi: 'bao_nham', soDienThoai: '0912345678' },
    { loaiPhanHoi: 'bao_nham', soTaiKhoan: '190012345678' },
    { loaiPhanHoi: 'toi_on', maLyDo: ['https://evil.com'] },
    { loaiPhanHoi: 'toi_on', ghiChu: 'gọi 0987654321' },
  ]) {
    const r = await cd.ghiHieuChinh(xau);
    assert.strictEqual(r.ok, false, `phải từ chối dữ liệu thô: ${JSON.stringify(xau)}`);
    assert.strictEqual(r.maLoi, 'DU_LIEU_THO_BI_CAM');
  }
  assert.strictEqual(cd.layTongHopHieuChinh().tongSuKien, 0);
});

test('tin-lua-dao.js — nguồn VN/EN mở rộng đều có tên + sourceUrl HTTPS, hỗ trợ Atom/JSON, giữ §4.3 khi mất nguồn', async () => {
  assert.ok(TLD.NGUON.length >= 8, `cần >= 8 nguồn VN, hiện có ${TLD.NGUON.length}`);
  assert.ok(TLD.NGUON_EN.length >= 6, `cần >= 6 nguồn EN, hiện có ${TLD.NGUON_EN.length}`);
  assert.ok(TLD.NGUON.some((n) => n.loai === 'co_quan_nha_nuoc'), 'phải có nguồn cơ quan nhà nước VN');
  assert.ok(TLD.NGUON_EN.some((n) => n.loai === 'ncsc_cert'), 'phải có nguồn NCSC/CERT EN');

  for (const n of [...TLD.NGUON, ...TLD.NGUON_EN]) {
    assert.ok(n.ten && n.ten.trim());
    assert.match(n.rss, /^https:\/\//);
    assert.match(n.sourceUrl, /^https:\/\//);
  }
  const tenEn = TLD.NGUON_EN.map((n) => n.ten);
  assert.strictEqual(new Set(tenEn).size, tenEn.length);

  // Atom + NCSC JSON parsing & §11 link guard
  const atomXml = `<?xml version="1.0" encoding="utf-8"?>
    <feed xmlns="http://www.w3.org/2005/Atom">
      <entry>
        <title>NCSC phishing campaign advisory on mobile banking</title>
        <link rel="alternate" href="https://www.ncsc.gov.uk/news/phishing-advisory" />
        <summary>Beware credential harvesting via fake banking apps.</summary>
        <updated>2026-12-01T10:00:00Z</updated>
      </entry>
      <entry>
        <title>Missing link scam alert</title>
        <link href="javascript:alert(1)" />
      </entry>
    </feed>`;
  const atomItems = TLD.bocRss(atomXml, 'NCSC UK', { loai: 'ncsc_cert' });
  assert.strictEqual(atomItems.length, 1);
  assert.strictEqual(atomItems[0].nguon, 'NCSC UK');
  assert.strictEqual(atomItems[0].sourceUrl, 'https://www.ncsc.gov.uk/news/phishing-advisory');

  const jsonFeed = JSON.stringify({
    advisories: [
      { title: 'Cảnh báo thủ đoạn VNeID giả mạo cài mã độc', url: 'https://khonggianmang.vn/canh-bao-1', published_at: '2026-12-01T00:00:00Z' },
      { title: 'Tin thiếu url phải bị loại', url: '' },
    ],
  });
  const jsonItems = TLD.bocFeed(jsonFeed, 'NCSC VN', { loai: 'ncsc_cert' });
  assert.strictEqual(jsonItems.length, 1);
  assert.strictEqual(jsonItems[0].nguon, 'NCSC VN');
  assert.ok(TLD.LA_TIN_LUA_DAO.test(boDau(jsonItems[0].tieuDe.toLowerCase())));

  // §4.3 — một nguồn chết nhưng nguồn khác sống -> vẫn có tin VÀ báo chuaLayDuoc
  const kqMotHong = await TLD.layTinMoi('en', {
    nguonTuyChon: [
      { ten: 'Dead Feed', rss: 'https://dead.example/rss', loai: 'ncsc_cert' },
      { ten: 'NCSC UK', rss: 'https://www.ncsc.gov.uk/api/1/services/v1/all-rss-feed.xml', loai: 'ncsc_cert' },
    ],
    fetchFn: async (url) => {
      if (url.includes('dead.example')) return { ok: false, status: 503 };
      return { ok: true, status: 200, text: async () => atomXml };
    },
  });
  assert.strictEqual(kqMotHong.tin.length, 1);
  assert.deepStrictEqual(kqMotHong.nguonHong, ['Dead Feed']);
  assert.deepStrictEqual(kqMotHong.chuaLayDuoc, ['khong_lay_duoc_mot_so_bao']);

  // Tất cả nguồn chết + không đệm -> không ghi đệm rỗng và báo khong_lay_duoc_tin_moi
  let daGhiDemRong = false;
  const kqToanHong = await TLD.tinLuaDao({
    epLayMoi: true,
    lang: 'en',
    nguonTuyChon: [{ ten: 'Dead Feed', rss: 'https://dead.example/rss' }],
    fetchFn: async () => { throw new Error('offline'); },
    docDemFn: () => null,
    ghiDemFn: () => { daGhiDemRong = true; },
  });
  assert.strictEqual(daGhiDemRong, false);
  assert.deepStrictEqual(kqToanHong.chuaLayDuoc, ['khong_lay_duoc_tin_moi']);
});

test('taoRouterIntel: gắn Express router chạy đầy đủ cộng đồng, hash đồng thuận, hiệu chỉnh và tin tức', async () => {
  const prevTok = process.env.KHOAN_DA_REVIEW_TOKEN;
  process.env.KHOAN_DA_REVIEW_TOKEN = 'tok-router-intel';
  const store = bocHangRao(taoBoNhoTam());
  const cd = taoKhoCongDong({ khoGoc: store });
  const app = express();
  app.use(express.json());
  app.use('/api/intel', taoRouterIntel({
    KP: {
      khoChung: async () => store,
      docPhien: async (auth) => (auth && auth.startsWith('Bearer ') ? auth.slice(7).trim() : null),
    },
    congDong: cd,
    tinLuaDaoFn: async ({ lang }) => ({
      tin: [{ tieuDe: `Tin thử ${lang}`, tomTat: '', lienKet: 'https://baochinhphu.vn/tin-1', sourceUrl: 'https://baochinhphu.vn/tin-1', nguon: 'Báo Chính phủ', luc: 1 }],
      luc: 1,
      chuaLayDuoc: [],
      tuDem: false,
    }),
  }));

  const sv = app.listen(0, '127.0.0.1');
  await new Promise((r) => sv.once('listening', r));
  const base = `http://127.0.0.1:${sv.address().port}/api/intel`;

  try {
    const postRes = await fetch(`${base}/cong-dong/canh-giac`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ noiDung: 'Có người giả danh ngân hàng gửi link đăng nhập lạ để lấy mã OTP' }),
    });
    assert.strictEqual(postRes.status, 202);
    const postJson = await postRes.json();
    assert.strictEqual(postJson.trangThai, 'cho_duyet');

    const failApprove = await fetch(`${base}/cong-dong/canh-giac/${postJson.id}/duyet`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-khoan-da-review-token': 'sai' },
      body: '{}',
    });
    assert.strictEqual(failApprove.status, 403);

    const okApprove = await fetch(`${base}/cong-dong/canh-giac/${postJson.id}/duyet`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-khoan-da-review-token': 'tok-router-intel' },
      body: '{}',
    });
    assert.strictEqual(okApprove.status, 200);

    const listRes = await fetch(`${base}/cong-dong/canh-giac`);
    assert.strictEqual(listRes.status, 200);
    const listJson = await listRes.json();
    assert.strictEqual(listJson.baiViet.length, 1);

    // Báo cáo hash qua HTTP: server tự suy xuất reporterKey từ session/IP (bỏ qua baoCaoVienHash giả mạo từ client)
    const h = sha256('https://lua-dao-test.top');
    for (let i = 1; i <= 3; i += 1) {
      const r = await fetch(`${base}/cong-dong/bao-cao-hash`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ hashSha256: h, loai: 'url', baoCaoVienHash: `client-spoof-${i}` }),
      });
      assert.strictEqual(r.status, 200);
      const j = await r.json();
      assert.strictEqual(j.soBaoCao, 1, 'không được tin baoCaoVienHash do client tự chọn');
      assert.strictEqual(j.trangThai, 'cho_duyet');
      assert.strictEqual(j.hashSha256, undefined, 'không phản hồi hash thô');
    }

    // Phiên đăng nhập khác nhau từ KP.docPhien được tính thành báo cáo độc lập, vẫn giữ cho_duyet tới khi quản trị duyệt
    const rUser2 = await fetch(`${base}/cong-dong/bao-cao-hash`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer user-session-2' },
      body: JSON.stringify({ hashSha256: h, loai: 'url' }),
    });
    assert.strictEqual(rUser2.status, 200);
    assert.strictEqual((await rUser2.json()).soBaoCao, 2);

    // Duyệt hash qua cổng quản trị mới thành da_duyet
    const failHashApprove = await fetch(`${base}/cong-dong/hash/duyet`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-khoan-da-review-token': 'sai' },
      body: JSON.stringify({ hashSha256: h, loai: 'url' }),
    });
    assert.strictEqual(failHashApprove.status, 403);

    const okHashApprove = await fetch(`${base}/cong-dong/hash/duyet`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-khoan-da-review-token': 'tok-router-intel' },
      body: JSON.stringify({ hashSha256: h, loai: 'url' }),
    });
    assert.strictEqual(okHashApprove.status, 200);
    assert.strictEqual((await okHashApprove.json()).trangThai, 'da_duyet');

    const checkHash = await fetch(`${base}/cong-dong/kiem-hash`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ hashSha256: h }),
    });
    assert.strictEqual(checkHash.status, 200);
    assert.strictEqual((await checkHash.json()).trung, true);

    // Calibration feedback via HTTP (chặn PII và chặn mã tín hiệu rác ngoài signal-registry)
    const badCal = await fetch(`${base}/hieu-chinh/phan-hoi`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ loaiPhanHoi: 'toi_on', noiDung: 'không được phép lưu' }),
    });
    assert.strictEqual(badCal.status, 400);

    const badSigCal = await fetch(`${base}/hieu-chinh/phan-hoi`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ loaiPhanHoi: 'toi_on', maLyDo: ['MA_KHONG_TON_TAI'] }),
    });
    assert.strictEqual(badSigCal.status, 400);
    assert.strictEqual((await badSigCal.json()).maLoi, 'MA_TIN_HIEU_KHONG_HOP_LE');

    const okCal = await fetch(`${base}/hieu-chinh/phan-hoi`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ loaiPhanHoi: 'toi_on', maLyDo: ['ID_BANK_IMPERSONATION'], nhan: 'NGHI_NGO' }),
    });
    assert.strictEqual(okCal.status, 200);

    const sumCal = await fetch(`${base}/hieu-chinh/tong-hop`);
    assert.strictEqual(sumCal.status, 200);
    const sumJson = await sumCal.json();
    assert.strictEqual(sumJson.tongSuKien, 1);
    assert.strictEqual(sumJson.theoTinHieu.ID_BANK_IMPERSONATION.toi_on, 1);

    const newsRes = await fetch(`${base}/tin-lua-dao?lang=en`);
    assert.strictEqual(newsRes.status, 200);
    assert.strictEqual((await newsRes.json()).tin[0].nguon, 'Báo Chính phủ');
  } finally {
    if (prevTok === undefined) delete process.env.KHOAN_DA_REVIEW_TOKEN;
    else process.env.KHOAN_DA_REVIEW_TOKEN = prevTok;
    sv.close();
  }
});

test('HMAC peppering, giới hạn kích thước bộ nhớ & khóa whitelist hiệu chỉnh', async () => {
  const saved = [];
  const mem = taoBoNhoTam();
  const spyStore = {
    async luu(bang, id, ban) {
      saved.push({ bang, id, ban });
      return mem.luu(bang, id, ban);
    },
    doc: (...a) => mem.doc(...a),
    xoa: (...a) => mem.xoa(...a),
    liet: (...a) => mem.liet(...a),
    themAudit: (...a) => mem.themAudit(...a),
    docAudit: (...a) => mem.docAudit(...a),
  };
  const cd = taoKhoCongDong({
    khoGoc: spyStore,
    pepper: 'bi-mat-server-test',
    maxHashes: 3,
    maxChoDuyetHashes: 2,
    maxTacticKeys: 2,
  });

  const hApproved = sha256('1903999888777');
  assert.strictEqual(cd.themHashStk(hApproved, { loai: 'stk' }), true);
  await cd.choDongBo();

  const savedHashRec = saved.find((s) => s.ban && s.ban.loai === 'stk');
  assert.ok(savedHashRec, 'phải lưu bản ghi hash vào kho');
  assert.notStrictEqual(savedHashRec.id, hApproved, 'khóa lưu phải được HMAC với pepper thay vì SHA-256 trần');
  assert.ok(!JSON.stringify(savedHashRec).includes(hApproved), 'không lưu hash chưa pepper ra kho');

  // Nạp thêm hàng loạt hash chờ duyệt vượt trần -> không được đẩy mất hash đã duyệt
  for (let i = 1; i <= 5; i += 1) {
    await cd.baoCaoHash({ hashSha256: sha256(`pending-${i}`), loai: 'url', reporterKey: `rep-${i}` });
  }
  assert.strictEqual(cd.kiemHashStk(hApproved).trung, true, 'hash đã duyệt phải được bảo vệ khi cắt giảm pending');
  const tk = cd.layThongKe();
  assert.ok(tk.soHashChoDuyet <= 2, `soHashChoDuyet (${tk.soHashChoDuyet}) phải bị chặn ở maxChoDuyetHashes=2`);

  // Tạo nhiều thủ đoạn khác nhau vượt maxTacticKeys=2 không gây lỗi và luôn giới hạn kích thước
  for (const mau of [
    'Giả danh công an yêu cầu chuyển khoản để phục vụ điều tra.',
    'Mạo danh ngân hàng đòi gửi mã OTP qua đường dẫn lạ.',
    'Nhắn tin mạo danh người thân vay tiền gấp chuyển khoản ngay.',
    'Dụ cài ứng dụng VNeID giả mạo ngoài kho chính thức.',
  ]) {
    const b = await cd.taoBanChoDuyet(mau, { khongGoiAi: true, reporterKey: 'rep-cap' });
    assert.strictEqual(b.trangThai, 'cho_duyet');
  }

  // Chặn maLyDo / hoKichBan rác không thuộc whitelist trong hiệu chỉnh
  const badSig = await cd.ghiHieuChinh({ loaiPhanHoi: 'toi_on', maLyDo: ['MA_RAC_TY_LOAI_KHONG_TON_TAI'] });
  assert.strictEqual(badSig.ok, false);
  assert.strictEqual(badSig.maLoi, 'MA_TIN_HIEU_KHONG_HOP_LE');

  const badHo = await cd.ghiHieuChinh({ loaiPhanHoi: 'bao_nham', hoKichBan: 'ho_gia_tao_123', maLyDo: ['FIN_TRANSFER_REQUEST'] });
  assert.strictEqual(badHo.ok, false);
  assert.strictEqual(badHo.maLoi, 'HO_KICH_BAN_KHONG_HOP_LE');
  assert.strictEqual(cd.layTongHopHieuChinh().tongSuKien, 0);
});

test('tin-lua-dao.js — chặn redirect 3xx, giới hạn stream 2MB và không cho JSON item.source ghi đè nguồn §11', async () => {
  // 1. JSON item.source override bị bỏ qua, luôn dùng tên nguồn đã cấu hình
  const jsonItems = TLD.bocFeed(JSON.stringify({
    items: [
      {
        title: 'Cảnh báo giả mạo cơ quan thuế lừa cài app lạ',
        url: 'https://baochinhphu.vn/canh-bao-thue',
        source: 'Tự Phong Làm Bộ Công An',
      },
    ],
  }), 'Báo Chính phủ', { loai: 'co_quan_nha_nuoc' });
  assert.strictEqual(jsonItems.length, 1);
  assert.strictEqual(jsonItems[0].nguon, 'Báo Chính phủ');

  // 2. Chặn redirect 3xx và kiểm tra tùy chọn redirect: 'error'
  let capturedOpts = null;
  const redirRes = await TLD.layTinMoi('vi', {
    nguonTuyChon: [{ ten: 'Nguồn Redirect', rss: 'https://bao.example/rss', loai: 'bao_chi' }],
    fetchFn: async (_url, opts) => {
      capturedOpts = opts;
      return { ok: false, status: 302, redirected: true };
    },
  });
  assert.strictEqual(capturedOpts.redirect, 'error');
  assert.strictEqual(redirRes.tin.length, 0);
  assert.deepStrictEqual(redirRes.nguonHong, ['Nguồn Redirect']);

  // 3. Hủy luồng nếu vượt quá 2MB trước khi buffer hết
  let cancelled = false;
  const bigChunk = Buffer.alloc(1024 * 1024, 'a');
  const streamRes = await TLD.layTinMoi('vi', {
    nguonTuyChon: [{ ten: 'Nguồn Quá Lớn', rss: 'https://bao.example/big.rss', loai: 'bao_chi' }],
    fetchFn: async () => ({
      ok: true,
      status: 200,
      headers: { get: () => null },
      body: {
        getReader() {
          let reads = 0;
          return {
            async read() {
              reads += 1;
              if (reads <= 4) return { done: false, value: bigChunk };
              return { done: true, value: undefined };
            },
            async cancel() { cancelled = true; },
            releaseLock() {},
          };
        },
      },
    }),
  });
  assert.strictEqual(cancelled, true, 'phải hủy reader ngay khi vượt 2MB');
  assert.strictEqual(streamRes.tin.length, 0);
  assert.deepStrictEqual(streamRes.nguonHong, ['Nguồn Quá Lớn']);
});

test('bão hòa MAX_REPORTER_HASHES: không tăng vô hạn soBaoCao và không gia hạn hanLuc cho người báo cáo dư', async () => {
  const store = bocHangRao(taoBoNhoTam());
  const t0 = 1_700_000_000_000;
  const ttl = 60_000;
  const cd = taoKhoCongDong({ khoGoc: store, thoiHanHashMs: ttl });
  const hash = sha256('https://spam-flood-cap.top');

  // Nạp đủ MAX_REPORTER_HASHES người báo cáo độc lập tại thời điểm t0
  let lastRes = null;
  for (let i = 1; i <= MAX_REPORTER_HASHES; i += 1) {
    lastRes = await cd.baoCaoHash({ hashSha256: hash, loai: 'url', reporterKey: `rep-${i}`, now: t0 });
  }
  assert.strictEqual(lastRes.soBaoCao, MAX_REPORTER_HASHES);
  assert.strictEqual(lastRes.hanLuc, t0 + ttl);
  assert.strictEqual(lastRes.trangThai, 'cho_duyet');

  // Các báo cáo viên vượt trần (kể cả lặp lại cùng người ngoài danh sách) KHÔNG được tăng soBaoCao hay gia hạn TTL
  for (let i = 1; i <= 5; i += 1) {
    const excess1 = await cd.baoCaoHash({
      hashSha256: hash,
      loai: 'url',
      reporterKey: `excess-reporter-repeat`,
      now: t0 + 10_000 + i,
    });
    assert.strictEqual(excess1.soBaoCao, MAX_REPORTER_HASHES);
    assert.strictEqual(excess1.hanLuc, t0 + ttl);

    const excessOther = await cd.baoCaoHash({
      hashSha256: hash,
      loai: 'url',
      reporterKey: `excess-reporter-${i}`,
      now: t0 + 20_000 + i,
    });
    assert.strictEqual(excessOther.soBaoCao, MAX_REPORTER_HASHES);
    assert.strictEqual(excessOther.hanLuc, t0 + ttl);
  }
});
