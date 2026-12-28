'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');

const {
  taoBoTraCuuRdap,
  kiemTraAnToanTenMien,
  laMayChuRdapHopLe,
  goiHttpsGhimIp,
} = require('../backend/src/rdap-domain-intel');
const { laIpv6NoiBo } = require('../backend/src/link-shield');
const { taoRouterIntel } = require('../backend/src/routes/intel-routes');
const { analyze } = require('../backend/src/analysis/pipeline');

const DAY_MS = 24 * 60 * 60 * 1000;

test('§6.8 — tuyệt đối không fetch URL/HTML của chính tên miền đang kiểm; chỉ gọi máy chủ RDAP với Accept JSON', async () => {
  const calledUrls = [];
  const calledAccepts = [];
  const now = Date.UTC(2026, 11, 6);
  const regDate = new Date(now - 5 * DAY_MS).toISOString();

  const bo = taoBoTraCuuRdap({
    nowFn: () => now,
    lookupFn: async () => [{ address: '93.184.216.34' }],
    fetchFn: async (url, opts) => {
      calledUrls.push(url);
      calledAccepts.push(opts?.headers?.accept || '');
      return {
        ok: true,
        status: 200,
        headers: { get: (k) => (k.toLowerCase() === 'content-type' ? 'application/rdap+json' : null) },
        text: async () => JSON.stringify({
          ldhName: 'vcb-login-xacthuc.top',
          events: [{ eventAction: 'registration', eventDate: regDate }],
          entities: [{ roles: ['registrar'], vcardArray: ['vcard', [['fn', {}, 'text', 'Example Registrar']]] }],
          status: ['client transfer prohibited'],
        }),
      };
    },
  });

  const kq = await bo.traCuuTenMienRdap('https://sub.vcb-login-xacthuc.top/phishing-page.html?otp=123');
  assert.strictEqual(calledUrls.length, 1);
  assert.ok(calledUrls[0].startsWith('https://rdap.zdnsgtld.com/top/domain/vcb-login-xacthuc.top'));
  assert.ok(!calledUrls.some((u) => u.startsWith('https://sub.vcb-login-xacthuc.top') || u.startsWith('https://vcb-login-xacthuc.top')));
  assert.ok(!calledAccepts[0].includes('text/html'));

  assert.strictEqual(kq.rdapChecked, true);
  assert.strictEqual(kq.dnsChecked, true);
  assert.strictEqual(kq.hasDnsRecord, true);
  assert.strictEqual(kq.domainAgeDays, 5);
  assert.strictEqual(kq.isNewlyRegistered, true);
  assert.strictEqual(kq.registrar, 'Example Registrar');
  assert.deepStrictEqual(kq.chuaKiem, []);
  assert.strictEqual(kq.anhHuongMuc, false);

  const json = JSON.stringify(kq).toLowerCase();
  assert.ok(!/\b(an toàn|safe)\b/.test(json), 'không được có nhãn An toàn / Safe');
});

test('§6.8 — chặn nghiêm ngặt SSRF: IP nội bộ, metadata, .local, scheme lạ, DNS trỏ IP nội bộ, redirect độc hại', async () => {
  let fetchCalled = 0;
  const bo = taoBoTraCuuRdap({
    lookupFn: async (host) => {
      if (host.includes('rebind')) return [{ address: '127.0.0.1' }];
      if (host.includes('meta-redir')) return [{ address: '93.184.216.34' }];
      return [{ address: '93.184.216.34' }];
    },
    fetchFn: async () => {
      fetchCalled += 1;
      return {
        status: 302,
        headers: { get: (k) => (k.toLowerCase() === 'location' ? 'http://169.254.169.254/latest/meta-data/' : null) },
        body: { cancel: async () => {} },
      };
    },
  });

  for (const xau of [
    'http://localhost/admin',
    'http://127.0.0.1:8080/secret',
    'http://10.0.0.5/intranet',
    'http://192.168.1.1/',
    'http://172.16.10.1/',
    'http://169.254.169.254/latest/meta-data/',
    'https://metadata.google.internal/computeMetadata/v1/',
    'http://[::1]/',
    'http://[::ffff:127.0.0.1]/',
    'https://nas.local/',
    'https://db.internal/',
    'javascript:alert(1)',
    'file:///etc/passwd',
    'https://user:pass@example.com',
    'https://rebind-attacker.com/x',
  ]) {
    const r = await bo.traCuuTenMienRdap(xau);
    assert.strictEqual(r.biChanSsrf, true, `phải chặn SSRF cho ${xau}`);
    assert.strictEqual(r.rdapChecked, false);
    assert.ok(r.chuaKiem.includes('ten_mien_noi_bo_bi_chan'));
  }
  assert.strictEqual(fetchCalled, 0, 'không được gọi fetch cho mục bị chặn ở lớp kiểm chuỗi / DNS');

  // Chặn redirect RDAP trỏ về metadata endpoint
  const redir = await bo.traCuuTenMienRdap('meta-redir.com');
  assert.strictEqual(redir.biChanSsrf, true);
  assert.strictEqual(redir.rdapChecked, false);
  assert.ok(redir.chuaKiem.includes('ten_mien_noi_bo_bi_chan'));
});

test('§4.3 & §4.2 — lỗi mạng / timeout / HTML phản hồi trả rdapChecked:false + chuaKiem; tên miền lâu năm không tự hạ mức', async () => {
  const now = Date.UTC(2026, 11, 6);
  const oldDate = new Date(now - 2000 * DAY_MS).toISOString();

  // 1) Timeout -> §4.3
  const boTimeout = taoBoTraCuuRdap({
    nowFn: () => now,
    lookupFn: async () => [{ address: '93.184.216.34' }],
    fetchFn: async () => {
      const e = new Error('timeout');
      e.name = 'AbortError';
      throw e;
    },
  });
  const kqTimeout = await boTimeout.traCuuTenMienRdap('example.org');
  assert.strictEqual(kqTimeout.rdapChecked, false);
  assert.strictEqual(kqTimeout.domainAgeDays, null);
  assert.strictEqual(kqTimeout.isNewlyRegistered, null);
  assert.ok(kqTimeout.chuaKiem.includes('khong_kiem_duoc_rdap'));

  // 2) Phản hồi HTML thay vì JSON -> từ chối, §4.3
  const boHtml = taoBoTraCuuRdap({
    nowFn: () => now,
    lookupFn: async () => [{ address: '93.184.216.34' }],
    fetchFn: async () => ({
      ok: true,
      status: 200,
      headers: { get: () => 'text/html; charset=utf-8' },
      text: async () => '<html><body>Blocked</body></html>',
      body: { cancel: async () => {} },
    }),
  });
  const kqHtml = await boHtml.traCuuTenMienRdap('example.info');
  assert.strictEqual(kqHtml.rdapChecked, false);
  assert.ok(kqHtml.chuaKiem.includes('khong_kiem_duoc_rdap'));

  // 3) Tên miền lâu năm -> không bao giờ hạ mức của pipeline/decision-engine
  const boCu = taoBoTraCuuRdap({
    nowFn: () => now,
    lookupFn: async () => [{ address: '93.184.216.34' }],
    fetchFn: async () => ({
      ok: true,
      status: 200,
      headers: { get: () => 'application/rdap+json' },
      text: async () => JSON.stringify({
        events: [{ eventAction: 'registration', eventDate: oldDate }],
      }),
    }),
  });
  const kqCu = await boCu.traCuuTenMienRdap('example.com');
  assert.strictEqual(kqCu.rdapChecked, true);
  assert.strictEqual(kqCu.domainAgeDays, 2000);
  assert.strictEqual(kqCu.isNewlyRegistered, false);
  assert.strictEqual(kqCu.anhHuongMuc, false);

  const vanBan = 'Tôi là công an, bác chuyển tiền ngay vào tài khoản an toàn tại example.com';
  const kqPhanTich = analyze({ vanBan, rdapContext: kqCu });
  assert.strictEqual(kqPhanTich.nhan, 'CAO');
});

test('Cache TTL: gọi lặp cùng tên miền trong hạn dùng cache không gọi lại mạng; hết hạn tự tra mới', async () => {
  let now = 1_700_000_000_000;
  let calls = 0;
  const bo = taoBoTraCuuRdap({
    nowFn: () => now,
    cacheTtlMs: 60_000,
    lookupFn: async () => [{ address: '93.184.216.34' }],
    fetchFn: async () => {
      calls += 1;
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/rdap+json' },
        text: async () => JSON.stringify({
          events: [{ eventAction: 'registration', eventDate: new Date(now - 10 * DAY_MS).toISOString() }],
        }),
      };
    },
  });

  const lan1 = await bo.traCuuTenMienRdap('a.example.net');
  assert.strictEqual(lan1.tuCache, false);
  assert.strictEqual(calls, 1);

  const lan2 = await bo.traCuuTenMienRdap('b.example.net');
  assert.strictEqual(lan2.tuCache, true);
  assert.strictEqual(calls, 1, 'dùng chung registrableDomain cache');

  now += 61_000;
  const lan3 = await bo.traCuuTenMienRdap('a.example.net');
  assert.strictEqual(lan3.tuCache, false);
  assert.strictEqual(calls, 2);
});

test('Router /api/intel/rdap/tra-cuu trả 400 cho SSRF/thiếu đầu vào và 200 cho tên miền công khai', async () => {
  const bo = taoBoTraCuuRdap({
    lookupFn: async () => [{ address: '93.184.216.34' }],
    fetchFn: async () => ({
      ok: true,
      status: 200,
      headers: { get: () => 'application/rdap+json' },
      text: async () => JSON.stringify({
        events: [{ eventAction: 'registration', eventDate: new Date(Date.now() - 3 * DAY_MS).toISOString() }],
      }),
    }),
  });

  const app = express();
  app.use(express.json());
  app.use('/api/intel', taoRouterIntel({ rdap: bo }));
  const sv = app.listen(0, '127.0.0.1');
  await new Promise((r) => sv.once('listening', r));
  const base = `http://127.0.0.1:${sv.address().port}/api/intel`;

  try {
    const emptyRes = await fetch(`${base}/rdap/tra-cuu`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    });
    assert.strictEqual(emptyRes.status, 400);

    const ssrfRes = await fetch(`${base}/rdap/tra-cuu`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ url: 'http://169.254.169.254/latest/meta-data' }),
    });
    assert.strictEqual(ssrfRes.status, 400);
    assert.strictEqual((await ssrfRes.json()).biChanSsrf, true);

    const okRes = await fetch(`${base}/rdap/tra-cuu?domain=new-scam-site.xyz`);
    assert.strictEqual(okRes.status, 200);
    const body = await okRes.json();
    assert.strictEqual(body.ok, true);
    assert.strictEqual(body.isNewlyRegistered, true);
    assert.strictEqual(body.anhHuongMuc, false);
  } finally {
    sv.close();
  }
});

test('kiemTraAnToanTenMien kiểm chuẩn cú pháp không mạng', () => {
  assert.strictEqual(kiemTraAnToanTenMien('vietcombank.com.vn').hopLe, true);
  assert.strictEqual(kiemTraAnToanTenMien('192.168.0.1').biChanSsrf, true);
  assert.strictEqual(kiemTraAnToanTenMien('').hopLe, false);
  const src = fs.readFileSync(path.join(__dirname, '..', 'backend', 'src', 'rdap-domain-intel.js'), 'utf8');
  assert.ok(!src.includes('innerHTML'));
});

test('link-shield.laIpv6NoiBo chặn đầy đủ IPv6 chưa nén, fec0::/10, 64:ff9b::/96 và cho qua IPv6 công khai', () => {
  for (const noiBo of [
    '::1',
    '0:0:0:0:0:0:0:1',
    '[0000:0000:0000:0000:0000:0000:0000:0001]',
    'fec0::1',
    'febf:ffff::1',
    '64:ff9b::127.0.0.1',
    '64:ff9b::1',
    '64:ff9b:1::10',
    '2001:db8::1',
    'fe80::1',
    'fc00::1',
  ]) {
    assert.strictEqual(laIpv6NoiBo(noiBo), true, `phải chặn IPv6 nội bộ/đặc biệt: ${noiBo}`);
  }
  assert.strictEqual(laIpv6NoiBo('2606:4700:4700::1111'), false);
});

test('RDAP ngắt luồng > 512KB (Content-Length và chunked stream), chặn redirect ra ngoài RDAP và tách cache lỗi theo hostname', async () => {
  // 1. Content-Length vượt 512KB hủy body sớm
  let clCancelled = false;
  const boCl = taoBoTraCuuRdap({
    lookupFn: async () => [{ address: '93.184.216.34' }],
    fetchFn: async () => ({
      ok: true,
      status: 200,
      headers: { get: (k) => (k.toLowerCase() === 'content-length' ? String(600 * 1024) : 'application/rdap+json') },
      body: { async cancel() { clCancelled = true; } },
      text: async () => { throw new Error('khong duoc goi res.text()'); },
    }),
  });
  const kqCl = await boCl.traCuuTenMienRdap('too-large-cl.example');
  assert.strictEqual(clCancelled, true);
  assert.strictEqual(kqCl.rdapChecked, false);
  assert.strictEqual(kqCl.lyDoLoi, 'rdap_qua_lon');

  // 2. Chunked ReadableStream vượt 512KB bị cancel giữa chừng trước khi buffer xong
  let streamCancelled = false;
  const chunk = Buffer.alloc(200 * 1024, 'x');
  const boStream = taoBoTraCuuRdap({
    lookupFn: async () => [{ address: '93.184.216.34' }],
    fetchFn: async () => ({
      ok: true,
      status: 200,
      headers: { get: (k) => (k.toLowerCase() === 'content-type' ? 'application/rdap+json' : null) },
      body: {
        getReader() {
          let i = 0;
          return {
            async read() {
              i += 1;
              if (i <= 5) return { done: false, value: chunk };
              return { done: true, value: undefined };
            },
            async cancel() { streamCancelled = true; },
          };
        },
      },
    }),
  });
  const kqStream = await boStream.traCuuTenMienRdap('too-large-stream.example');
  assert.strictEqual(streamCancelled, true);
  assert.strictEqual(kqStream.lyDoLoi, 'rdap_qua_lon');

  // 3. Chặn redirect từ RDAP tới máy chủ ngoài allowlist (§6.8 anti-SSRF/anti-target)
  const boRedir = taoBoTraCuuRdap({
    lookupFn: async () => [{ address: '93.184.216.34' }],
    fetchFn: async () => ({
      ok: false,
      status: 302,
      headers: {
        get: (k) => (k.toLowerCase() === 'location' ? 'https://evil-target.com/domain/test.example' : null),
      },
      body: { async cancel() {} },
    }),
  });
  const kqRedir = await boRedir.traCuuTenMienRdap('redirect-test.example');
  assert.strictEqual(kqRedir.biChanSsrf, true);
  assert.strictEqual(kqRedir.lyDoLoi, 'rdap_redirect_khong_duoc_phep');

  // 4. Negative cache khóa theo đúng hostname, KHÔNG lây sang subdomain sạch cùng parent domain
  const boNeg = taoBoTraCuuRdap({
    lookupFn: async (host) => {
      if (host === 'bad-sub.example.org') return [{ address: '127.0.0.1' }];
      return [{ address: '93.184.216.34' }];
    },
    fetchFn: async () => ({
      ok: true,
      status: 200,
      headers: { get: () => 'application/rdap+json' },
      text: async () => JSON.stringify({
        events: [{ eventAction: 'registration', eventDate: '2020-01-01T00:00:00Z' }],
      }),
    }),
  });
  const bad = await boNeg.traCuuTenMienRdap('bad-sub.example.org');
  assert.strictEqual(bad.biChanSsrf, true);
  assert.strictEqual(bad.domain, 'bad-sub.example.org');

  const good = await boNeg.traCuuTenMienRdap('good-sub.example.org');
  assert.strictEqual(good.biChanSsrf, false);
  assert.strictEqual(good.rdapChecked, true);
  assert.strictEqual(good.tuCache, false);
});

test('chặn cổng khác 443 và wildcard tên miền phụ không phải RDAP trên suffix đã xác minh', async () => {
  // Cho phép máy chủ RDAP chuẩn ở cổng 443 mặc định và các dạng rdap[-.]<label>.<suffix>
  assert.strictEqual(laMayChuRdapHopLe('https://rdap.verisign.com/com/v1/domain/example.com'), true);
  assert.strictEqual(laMayChuRdapHopLe('https://rdap.verisign.com:443/com/v1/domain/example.com'), true);
  assert.strictEqual(laMayChuRdapHopLe('https://pubapi.registry.google/rdap/domain/example.app'), true);
  assert.strictEqual(laMayChuRdapHopLe('https://rdap-beta.arin.net/rdap/domain/example.com'), true);
  assert.strictEqual(laMayChuRdapHopLe('https://rdap.db.ripe.net/rdap/domain/example.com'), true);
  assert.strictEqual(laMayChuRdapHopLe('https://rdap.nic.fr/domain/example.fr'), true);

  // Chặn mọi cổng tường minh khác 443
  assert.strictEqual(laMayChuRdapHopLe('https://rdap.verisign.com:8443/com/v1/domain/example.com'), false);
  assert.strictEqual(laMayChuRdapHopLe('https://rdap.iana.org:8080/domain/example.com'), false);
  await assert.rejects(
    () => goiHttpsGhimIp('https://rdap.verisign.com:8443/com/v1/domain/example.com', { address: '93.184.216.34', family: 4 }, 1000, 1024),
    /rdap_port_khong_duoc_phep/,
  );

  // Chặn subdomain không phải máy chủ RDAP dù chung suffix tổ chức
  for (const xau of [
    'https://evil.verisign.com/domain/example.com',
    'https://login.registry.google/rdap/domain/example.com',
    'https://attacker.rdap.verisign.com/domain/example.com',
    'https://www.centralnic.com/rdap/domain/example.com',
    'https://rdap.a.b.verisign.com/domain/example.com',
  ]) {
    assert.strictEqual(laMayChuRdapHopLe(xau), false, `không được cho phép host không phải RDAP: ${xau}`);
  }

  // Giữ extraAllowedHosts cho kiểm thử / mở rộng nhưng vẫn chặn cổng lạ trên extraAllowedHosts
  const extra = new Set(['mock-rdap.example']);
  assert.strictEqual(laMayChuRdapHopLe('https://mock-rdap.example/rdap/domain/example.com', extra), true);
  assert.strictEqual(laMayChuRdapHopLe('https://mock-rdap.example:8443/rdap/domain/example.com', extra), false);

  // Chặn redirect qua traCuuTenMienRdap tới :8443 hoặc host không phải RDAP chung suffix
  for (const targetRedirect of [
    'https://rdap.verisign.com:8443/com/v1/domain/test.com',
    'https://evil.verisign.com/domain/test.com',
  ]) {
    const bo = taoBoTraCuuRdap({
      lookupFn: async () => [{ address: '93.184.216.34' }],
      fetchFn: async () => ({
        ok: false,
        status: 302,
        headers: { get: (k) => (k.toLowerCase() === 'location' ? targetRedirect : null) },
        body: { async cancel() {} },
      }),
    });
    const kq = await bo.traCuuTenMienRdap(`redir-${targetRedirect.includes('8443') ? 'port' : 'sub'}.com`);
    assert.strictEqual(kq.biChanSsrf, true, `redirect tới ${targetRedirect} phải bị chặn`);
    assert.strictEqual(kq.rdapChecked, false);
  }
});

// ── Pha 3 (28/12/2026) ──
const R3 = require('../backend/src/rdap-domain-intel');
const traLoiRdap = (ngay) => async () => ({ ok: true, status: 200, headers: { get: () => 'application/rdap+json' }, text: async () => JSON.stringify({ events: [{ eventAction: 'registration', eventDate: new Date(Date.now() - ngay * DAY_MS).toISOString() }] }) });
const khongCo = async () => { throw Object.assign(new Error('x'), { code: 'ENODATA' }); };
const boThu = (o) => taoBoTraCuuRdap({ lookupFn: async () => [{ address: '93.184.216.34' }], fetchFn: traLoiRdap(5), resolveMxFn: khongCo, resolveTxtFn: khongCo, ...o });

test('bảng RDAP có .vn và các đuôi rủi ro cao; mọi máy chủ trong bảng đều qua danh sách cho phép', () => {
  for (const t of ['vn', 'click', 'icu', 'vip', 'cc', 'buzz', 'sbs', 'cfd', 'loan', 'cyou', 'rest']) assert.ok(R3.RDAP_BY_TLD[t], t);
  assert.strictEqual(R3.RDAP_BY_TLD.vn, 'https://rdap.vnnic.vn/domain/');
  for (const [t, u] of Object.entries(R3.RDAP_BY_TLD)) assert.ok(R3.laMayChuRdapHopLe(`${u}a.${t}`), `${t} ${u}`);
});

test('DNS thụ động: chỉ hỏi MX/TXT, tên giả ngân hàng mới đăng ký thì có bối cảnh, mức không đổi', async () => {
  const hoi = [];
  const kq = await boThu({ resolveMxFn: async (d) => { hoi.push(`mx ${d}`); return khongCo(); }, resolveTxtFn: async (d) => { hoi.push(`txt ${d}`); return khongCo(); } }).traCuuTenMienRdap('dangnhap.vietcombank-xacthuc.top');
  assert.deepStrictEqual(hoi.sort(), ['mx vietcombank-xacthuc.top', 'txt _dmarc.vietcombank-xacthuc.top', 'txt vietcombank-xacthuc.top']);
  assert.deepStrictEqual(kq.banGhiThu, { coMx: false, coSpf: false, coDmarc: false });
  assert.deepStrictEqual(kq.nguCanh, ['GIA_DANH_TEN_MIEN_MOI', 'GIA_DANH_THIEU_SPF_DMARC']);
  assert.strictEqual(kq.anhHuongMuc, false); assert.deepStrictEqual(kq.chuaKiem, []);
});

test('DNS thụ động: trang bình thường và trang ngân hàng thật không bị gắn bối cảnh giả danh; đọc đúng SPF/DMARC cắt khúc', async () => {
  for (const d of ['quanao-lan.shop', 'vietcombank.com.vn']) assert.deepStrictEqual((await boThu().traCuuTenMienRdap(d)).nguCanh, [], d);
  const kq = await boThu({ resolveMxFn: async () => [{ exchange: 'mx.a.vn', priority: 1 }], resolveTxtFn: async (d) => (d.startsWith('_dmarc.') ? [['v=DMARC1; p=re', 'ject']] : [['google-site=1'], ['v=spf1 ', '-all']]) }).traCuuTenMienRdap('vietcombank-xacthuc.top');
  assert.deepStrictEqual(kq.banGhiThu, { coMx: true, coSpf: true, coDmarc: true });
  assert.deepStrictEqual(kq.nguCanh, ['GIA_DANH_TEN_MIEN_MOI']);
});

test('§4.3 — DNS lỗi mạng hoặc treo thì ra chuaKiem, không ghi thành "không có bản ghi" và không nhớ lâu', async () => {
  let gio = Date.now(); let lan = 0;
  const bo = boThu({ timeoutMs: 40, nowFn: () => gio, resolveMxFn: async () => { lan += 1; throw Object.assign(new Error('x'), { code: 'ESERVFAIL' }); }, resolveTxtFn: () => new Promise(() => {}) });
  const giuSong = setTimeout(() => {}, 5000);
  const kq = await bo.traCuuTenMienRdap('vietcombank-xacthuc.top');
  assert.deepStrictEqual(kq.banGhiThu, { coMx: null, coSpf: null, coDmarc: null });
  assert.ok(kq.chuaKiem.includes('khong_kiem_duoc_ban_ghi_thu')); assert.ok(!kq.nguCanh.includes('GIA_DANH_THIEU_SPF_DMARC'));
  gio += 3 * 60 * 1000; await bo.traCuuTenMienRdap('vietcombank-xacthuc.top'); assert.strictEqual(lan, 2);
  clearTimeout(giuSong);
});
