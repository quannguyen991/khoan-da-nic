'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const CRAWL = require('../scripts/crawl-vn-deep');
const { laTinHieu } = require('../backend/src/analysis/signal-registry');
const { napDataset } = require('../eval/lib/bo-danh-gia');

const ROOT = path.join(__dirname, '..');
const CATALOG_PATH = path.join(ROOT, 'backend', 'data', 'vn-scams-deep-2026.json');
const EVAL_PATH = path.join(ROOT, 'eval', 'bao-chi', 'bao-chi-vn-deep-2026.jsonl');
const EVAL_BAO_CHI_DIR = path.join(ROOT, 'eval', 'bao-chi');

const RE_VN_PHONE = /(?<![\d])(?:\+?84|0)(?:3|5|7|8|9)\d{8}(?![\d])/;
const RE_EMAIL = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
const RE_CCCD_12 = /\b0\d{11}\b/;

test('crawl-vn-deep.js: bảo vệ §6.8, khử PII §6.9/§12, parser & phân loại 8 hệ sinh thái hoạt động chuẩn offline', async () => {
  // 1. §6.8: Chặn tuyệt đối tên miền phishing, HTTP thường và chuyển hướng sang host lạ
  await assert.rejects(
    () => CRAWL.fetchAnToan('https://evil-etax-phishing.top/login', {
      fetchFn: async () => { throw new Error('must_not_fetch_phishing'); },
    }),
    /untrusted_crawl_host/,
  );
  await assert.rejects(
    () => CRAWL.fetchAnToan('http://vnexpress.net/phap-luat', {
      fetchFn: async () => { throw new Error('must_not_fetch_http'); },
    }),
    /disallowed_scheme_or_auth/,
  );
  await assert.rejects(
    () => CRAWL.fetchAnToan('https://tinnhiemmang.vn/canh-bao-lua-dao', {
      fetchFn: async () => ({
        ok: false,
        status: 302,
        headers: { get: () => 'https://attacker-dropper.xyz/payload.apk' },
        body: { cancel: async () => {} },
      }),
    }),
    /untrusted_crawl_host/,
  );

  // 2. §6.9 & §12: Khử PII (SĐT, STK, CCCD, email, OTP, tên cá nhân) nhưng giữ tên tệp .apk/.zip/.exe
  const dirty = 'Đối tượng Nguyễn Văn Thử (SN 1991, trú tại 12 Lê Lợi, Q.1) gọi từ 0912345678, gửi email test@example.com, đòi CCCD 079091001234, chuyển STK 19031234567890, đọc mã OTP 482913 và cài eTaxMobile.apk hoặc HoaDon.zip.';
  const clean = CRAWL.lamSachVaKhuPii(dirty);
  assert.ok(!RE_VN_PHONE.test(clean), `còn lộ SĐT: ${clean}`);
  assert.ok(!RE_EMAIL.test(clean), `còn lộ email: ${clean}`);
  assert.ok(!RE_CCCD_12.test(clean), `còn lộ CCCD: ${clean}`);
  assert.ok(!clean.includes('19031234567890'), `còn lộ STK: ${clean}`);
  assert.ok(!clean.includes('482913'), `còn lộ OTP: ${clean}`);
  assert.ok(!clean.includes('Nguyễn Văn Thử'), `còn lộ tên cá nhân: ${clean}`);
  assert.ok(clean.includes('eTaxMobile.apk'), 'phải giữ tên file .apk');
  assert.ok(clean.includes('HoaDon.zip'), 'phải giữ tên file .zip');

  // 3. Parser danh sách bài báo chỉ giữ tin lừa đảo trên host tin cậy
  const listingHtml = `
    <a href="https://www.sggp.org.vn/canh-bao-chieu-lua-dao-moi-ve-nop-ho-so-tuyen-sinh-dau-cap-post861901.html" title="Cảnh báo chiêu lừa đảo mới về nộp hồ sơ tuyển sinh đầu cấp">Cảnh báo</a>
    <a href="https://www.sggp.org.vn/du-bao-thoi-tiet-khong-khi-lanh-post861902.html" title="Dự báo thời tiết không khí lạnh tràn về miền Bắc">Thời tiết</a>
    <a href="https://evil-scam-site.top/canh-bao-lua-dao-post999999.html" title="Cảnh báo lừa đảo giả mạo ngân hàng">Host lạ</a>
  `;
  const parsedList = CRAWL.parseVnListingHtml(listingHtml, 'https://www.sggp.org.vn/tim-kiem/', 'generic');
  assert.strictEqual(parsedList.length, 1);
  assert.strictEqual(parsedList[0].nguon, 'Báo Sài Gòn Giải Phóng');

  // 4. Parser bài viết & bộ lọc câu thoại kẻ gian
  const artHtml = `
    <html><head><meta property="article:published_time" content="2026-11-20T09:15:00Z"></head>
    <body>
      <p>Cơ quan công an khuyến cáo người dân không bấm vào đường link lạ.</p>
      <p>Kẻ gian gửi tin nhắn "Quý khách có khoản phạt nguội chưa thanh toán, vui lòng bấm vào đường link nộp phạt trong 48 giờ nếu không sẽ bị tước GPLX" để dụ nạn nhân.</p>
      <p>Nạn nhân kể lại: "Tôi nghĩ khách sạn lớn không thể lừa nên yên tâm chuyển tiền đặt cọc."</p>
    </body></html>
  `;
  const art = CRAWL.parseArticleDetailHtml(artHtml);
  assert.strictEqual(art.ngayDang, '2026-11-20');
  assert.strictEqual(art.quotes.length, 2);
  assert.strictEqual(CRAWL.laCauThoaiKeGian(art.quotes[0]), true);
  assert.strictEqual(CRAWL.laCauThoaiKeGian(art.quotes[1]), false);

  // 5. Phân loại đầy đủ 8 hệ sinh thái & toàn bộ tinHieuLienQuan hợp lệ qua laTinHieu()
  const probes = [
    ['giao_duc_tuyen_sinh', 'Cảnh báo giả mạo Sở Giáo dục yêu cầu cập nhật học bạ điện tử VNeID'],
    ['y_te_bhxh_luong_huu', 'Giả mạo cán bộ BHXH dọa cắt lương hưu và giả bác sĩ Bệnh viện Bạch Mai bán thuốc'],
    ['thue_hoa_don_doanh_nghiep', 'Giả mạo Cục Thuế hướng dẫn hoàn thuế TNCN qua file eTax Mobile apk'],
    ['giao_thong_csgt_gplx', 'Cảnh báo tin nhắn giả mạo CSGT phạt nguội và đổi GPLX online'],
    ['bat_coc_online_the_he_moi', 'Cảnh báo bắt cóc online ép sinh viên tự cách ly nhà nghỉ gọi Zoom tống tiền'],
    ['nfc_sinh_trac_hoc_ngan_hang', 'Mã độc NFC Relay NGate dụ chạm thẻ ngân hàng sau lưng điện thoại rút tiền'],
    ['dau_tu_ai_nhiem_vu_ao', 'Sập bẫy gói AI livestream và mua hàng ảo báo sai cú pháp ép nạp tiền đối ứng'],
    ['doi_song_du_lich_xa_hoi', 'Giả shipper báo chuyển nhầm gói hội viên trừ tiền hàng tháng'],
  ];
  for (const [expectedEco, text] of probes) {
    const cls = CRAWL.phanLoaiThuDoanSau(text);
    assert.strictEqual(cls.ecosystem, expectedEco, `sai hệ sinh thái cho: ${text}`);
    assert.ok(cls.tinHieuLienQuan.length >= 2, `thiếu tín hiệu cho: ${text}`);
    for (const sig of cls.tinHieuLienQuan) {
      assert.ok(laTinHieu(sig), `tín hiệu không hợp lệ: ${sig}`);
    }
  }

  // 6. Kiểm trùng Jaccard
  const normA = CRAWL.chuanHoaSoSanh('Cục CSGT thông báo phương tiện của quý khách vi phạm phạt nguội vượt đèn đỏ');
  const setA = new Set(normA.split(' ').filter((w) => w.length > 1));
  assert.strictEqual(
    CRAWL.biTrungLap('Cục CSGT thông báo phương tiện của quý khách vi phạm phạt nguội vượt đèn đỏ!', new Set([normA]), [setA]),
    true,
  );
  assert.strictEqual(
    CRAWL.biTrungLap('Bác sĩ Bệnh viện 108 mời mua thuốc đặc trị tiểu đường chuyển khoản trước', new Set([normA]), [setA]),
    false,
  );
});

test('backend/data/vn-scams-deep-2026.json đạt đủ số lượng, 8 hệ sinh thái, tín hiệu chuẩn & 0 PII (§6.9, §11, §12)', () => {
  const raw = fs.readFileSync(CATALOG_PATH, 'utf8');
  assert.ok(!raw.startsWith('\uFEFF'), 'không được có UTF-8 BOM');
  const data = JSON.parse(raw);

  assert.ok(Array.isArray(data.advisories), 'advisories phải là mảng');
  assert.ok(data.advisories.length >= 120, `cần >= 120 advisories, hiện có ${data.advisories.length}`);

  const seenIds = new Set();
  const seenUrls = new Set();
  const seenEcosystems = new Set();
  const seenSources = new Set();

  for (const adv of data.advisories) {
    for (const field of ['id', 'ecosystem', 'subTactic', 'maThuDoan', 'attackVector', 'targetGroup', 'tieuDe', 'tomTatThuDoan', 'coQuanNguon', 'sourceUrl', 'ngayCongBo']) {
      assert.ok(typeof adv[field] === 'string' && adv[field].trim().length > 0, `thiếu ${field} ở ${adv.id}`);
    }
    assert.ok(!seenIds.has(adv.id), `trùng id ${adv.id}`);
    seenIds.add(adv.id);

    assert.match(adv.sourceUrl, /^https:\/\//, `sourceUrl không hợp lệ ở ${adv.id}`);
    const host = new URL(adv.sourceUrl).hostname.toLowerCase();
    assert.ok(CRAWL.TRUSTED_VN_HOSTS.has(host), `sourceUrl ngoài host tin cậy: ${adv.sourceUrl}`);
    assert.ok(!seenUrls.has(adv.sourceUrl.toLowerCase()), `trùng sourceUrl ${adv.sourceUrl}`);
    seenUrls.add(adv.sourceUrl.toLowerCase());

    assert.match(adv.ngayCongBo, /^\d{4}-\d{2}-\d{2}$/, `ngayCongBo sai định dạng ở ${adv.id}`);
    assert.ok(Array.isArray(adv.kenh) && adv.kenh.length >= 1, `kenh rỗng ở ${adv.id}`);
    assert.ok(Array.isArray(adv.redFlagPhrases) && adv.redFlagPhrases.length >= 2, `redFlagPhrases mỏng ở ${adv.id}`);
    assert.ok(Array.isArray(adv.tinHieuLienQuan) && adv.tinHieuLienQuan.length >= 1, `thiếu tinHieuLienQuan ở ${adv.id}`);
    for (const sig of adv.tinHieuLienQuan) {
      assert.ok(laTinHieu(sig), `tín hiệu không hợp lệ ${sig} ở ${adv.id}`);
    }

    const joined = `${adv.tieuDe} ${adv.tomTatThuDoan} ${adv.redFlagPhrases.join(' ')}`;
    assert.ok(!RE_VN_PHONE.test(joined), `lộ SĐT VN ở ${adv.id}`);
    assert.ok(!RE_EMAIL.test(joined), `lộ email ở ${adv.id}`);
    assert.ok(!RE_CCCD_12.test(joined), `lộ CCCD 12 số ở ${adv.id}`);

    seenEcosystems.add(adv.ecosystem);
    seenSources.add(adv.coQuanNguon);
  }

  for (const eco of Object.keys(CRAWL.ECOSYSTEM_META)) {
    assert.ok(seenEcosystems.has(eco), `thiếu hệ sinh thái ${eco} trong vn-scams-deep-2026.json`);
  }
  assert.ok(seenSources.size >= 8, `cần đa dạng >= 8 nguồn báo chí/công an VN, hiện có ${seenSources.size}`);
});

test('eval/bao-chi/bao-chi-vn-deep-2026.jsonl đạt schema bo-danh-gia, 0 PII, 0 trùng lặp chéo & phủ sâu thủ đoạn VN', () => {
  const raw = fs.readFileSync(EVAL_PATH, 'utf8');
  assert.ok(!raw.startsWith('\uFEFF'), 'không được có UTF-8 BOM');
  const lines = raw.split(/\r?\n/).filter((l) => l.trim());
  assert.ok(lines.length >= 150, `cần >= 150 dòng eval, hiện có ${lines.length}`);

  // Tương thích hoàn toàn với eval/lib/bo-danh-gia.js
  const loaded = napDataset(EVAL_BAO_CHI_DIR);
  assert.deepStrictEqual(loaded.loi, [], `napDataset(eval/bao-chi) báo lỗi: ${loaded.loi.join('; ')}`);

  // Gom toàn bộ nội dung của các tệp bao-chi khác để kiểm chống trùng chéo
  const otherNorms = new Set();
  const otherTokenSets = [];
  for (const f of fs.readdirSync(EVAL_BAO_CHI_DIR).filter((x) => x.endsWith('.jsonl') && x !== 'bao-chi-vn-deep-2026.jsonl')) {
    for (const l of fs.readFileSync(path.join(EVAL_BAO_CHI_DIR, f), 'utf8').split(/\r?\n/).filter((x) => x.trim())) {
      const o = JSON.parse(l);
      const n = CRAWL.chuanHoaSoSanh(o.noi_dung || '');
      if (!n) continue;
      otherNorms.add(n);
      otherTokenSets.push(new Set(n.split(' ').filter((w) => w.length > 1)));
    }
  }

  const seenIds = new Set();
  const seenSelfNorms = new Set();
  const seenHos = new Set();

  for (const line of lines) {
    const row = JSON.parse(line);
    for (const reqField of ['id', 'ho', 'kenh', 'ngon_ngu', 'noi_dung', 'muc_do', 'toi_da', 'nguon', 'url', 'ngay_dang', 'ghi_chu']) {
      assert.ok(row[reqField] !== undefined && String(row[reqField]).trim() !== '', `thiếu ${reqField} ở ${row.id}`);
    }
    assert.strictEqual(row.ngon_ngu, 'vi');
    assert.strictEqual(row.nguon, 'bao_chi');
    assert.ok(['CAO', 'NGHI_NGO'].includes(row.muc_do), `muc_do không hợp lệ ở ${row.id}: ${row.muc_do}`);
    assert.strictEqual(row.toi_da, 'CAO');

    assert.ok(!seenIds.has(row.id), `trùng id ${row.id}`);
    seenIds.add(row.id);

    assert.match(row.url, /^https:\/\//, `url sai định dạng ở ${row.id}`);
    const host = new URL(row.url).hostname.toLowerCase();
    assert.ok(CRAWL.TRUSTED_VN_HOSTS.has(host), `url ngoài host tin cậy ở ${row.id}: ${row.url}`);
    assert.match(row.ngay_dang, /^\d{4}-\d{2}-\d{2}$/, `ngay_dang sai ở ${row.id}`);

    const norm = CRAWL.chuanHoaSoSanh(row.noi_dung);
    assert.ok(!seenSelfNorms.has(norm), `trùng nội dung nội bộ ở ${row.id}`);
    seenSelfNorms.add(norm);
    assert.ok(!otherNorms.has(norm), `trùng nguyên văn với tệp bao-chi cũ ở ${row.id}`);
    const tok = new Set(norm.split(' ').filter((w) => w.length > 1));
    for (const prev of otherTokenSets) {
      assert.ok(CRAWL.tinhJaccard(tok, prev) < 0.80, `trùng gần (>=0.80 Jaccard) với tệp bao-chi cũ ở ${row.id}`);
    }

    const joined = `${row.noi_dung} ${row.ghi_chu}`;
    assert.ok(!RE_VN_PHONE.test(joined), `lộ SĐT VN ở ${row.id}`);
    assert.ok(!RE_EMAIL.test(joined), `lộ email ở ${row.id}`);
    assert.ok(!RE_CCCD_12.test(joined), `lộ CCCD 12 số ở ${row.id}`);

    seenHos.add(row.ho);
  }

  assert.ok(seenHos.size >= 14, `cần phủ >= 14 họ thủ đoạn sâu, hiện có ${seenHos.size}`);
});
