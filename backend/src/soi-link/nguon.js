'use strict';
/**
 * SOI ĐƯỜNG LINK NHIỀU PHÍA — phần HỎI NGUỒN NGOÀI (29/12/2026).
 *
 * §6.8 — KHÔNG hàm nào ở đây nối tới trang đang bị hỏi. Chỉ gọi các máy chủ CỐ ĐỊNH dưới đây và chỉ gửi TÊN MIỀN
 * (hoặc địa chỉ IP của nó), không gửi đường dẫn, không gửi nội dung tin.
 * §4.3 — nguồn không trả lời thì ra `KHONG_KIEM_DUOC`, không bao giờ ra `KHONG_THAY`.
 */
const http2 = require('node:http2');

const TRAN_MS = 4500;
const TRAN_LUU_TRU_MS = 8000; // Internet Archive hay mất 5–6 giây
const DNS_THUONG = 'https://cloudflare-dns.com/dns-query';
const DNS_LOC = 'https://security.cloudflare-dns.com/dns-query';
const QUAD9 = 'https://dns.quad9.net';
const RIPE = 'https://stat.ripe.net/data';
const LUU_TRU = 'https://archive.org/wayback/available';
const LA_IP = /^\d{1,3}(?:\.\d{1,3}){3}$/;

const thieu = (ma, vi) => ({ ma, trangThai: 'KHONG_KIEM_DUOC', ...(vi ? { vi } : {}) });

async function layJson(fetchFn, url, tran = TRAN_MS, headers = {}) {
  const r = await fetchFn(url, { headers, redirect: 'error', signal: AbortSignal.timeout(tran) });
  if (!r.ok) throw new Error(`http_${r.status}`);
  return r.json();
}

/** Loại bản ghi: 1 = A, 2 = NS, 15 = MX. */
async function hoiDns(fetchFn, goc, ten, loai) {
  const kq = await layJson(fetchFn, `${goc}?name=${encodeURIComponent(ten)}&type=${loai}`, TRAN_MS, { accept: 'application/dns-json' });
  if (typeof kq?.Status !== 'number') throw new Error('dns_la');
  return { ma: kq.Status, tra: (kq.Answer || []).filter((x) => x.type === loai).map((x) => String(x.data)) };
}

/** Câu hỏi DNS bản ghi A theo RFC 1035. Quad9 không có đường JSON và chỉ nhận HTTP/2 (tắt HTTP/1.1 từ 15/12/2025). */
function goiCauHoiDns(ten) {
  const b = [0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0];
  for (const p of ten.split('.')) b.push(p.length, ...Buffer.from(p, 'ascii'));
  return Buffer.from([...b, 0, 0, 1, 0, 1]);
}
function hoiQuad9(ten, tran = TRAN_MS) {
  return new Promise((ok, hong) => {
    const noi = http2.connect(QUAD9);
    const dong = (viec, x) => { clearTimeout(hen); noi.destroy(); viec(x); };
    const hen = setTimeout(() => dong(hong, new Error('qua_gio')), tran);
    noi.on('error', (e) => dong(hong, e));
    const goi = noi.request({ ':path': `/dns-query?dns=${goiCauHoiDns(ten).toString('base64url')}`, accept: 'application/dns-message' });
    const manh = []; let ma = 0;
    goi.on('response', (h) => { ma = h[':status']; });
    goi.on('data', (d) => manh.push(d));
    goi.on('error', (e) => dong(hong, e));
    goi.on('end', () => {
      const b = Buffer.concat(manh);
      if (ma !== 200 || b.length < 12) { dong(hong, new Error(`quad9_${ma}`)); return; }
      dong(ok, { ma: b[3] & 15, soTra: b.readUInt16BE(6), soThamQuyen: b.readUInt16BE(8) });
    });
    goi.end();
  });
}

/**
 * Hỏi mọi nguồn cho một tên miền. `bao(kq)` được gọi ngay khi TỪNG nguồn xong, để màn hình hiện dần.
 * @returns {Promise<object[]>} theo thứ tự trong `chi`
 */
/** Ba nơi giữ danh sách trang lừa: góp vào mức. */
const NGUON_CHAN = Object.freeze(['kho_khoan_da', 'loc_cloudflare', 'loc_quad9']);
/** Bốn nơi cho biết thêm về trang: chỉ để đọc, không góp vào mức. */
const NGUON_TIN = Object.freeze(['so_dang_ky', 'mang', 'may_chu_ten', 'kho_luu_tru']);
const MA_NGUON = Object.freeze([...NGUON_CHAN, ...NGUON_TIN]);

function taoBoHoiNguon({ fetchFn = fetch, quad9Fn = hoiQuad9, traCuuRdap, traMienLua, nghiNgoMienLua, soMienTrongKho }) {
  async function hoiTatCa({ host, goc }, bao = () => {}, chi = MA_NGUON) {
    const laIp = LA_IP.test(host);
    // Bản phân giải KHÔNG lọc: mốc để biết "bị chặn" khác "không tồn tại".
    const thuong = laIp ? Promise.resolve({ ma: 0, tra: [host] }) : hoiDns(fetchFn, DNS_THUONG, host, 1).catch(() => null);

    const viec = {
      async kho_khoan_da() {
        const t = traMienLua(host);
        if (t.khop) return { trangThai: 'THAY', mien: t.mien };
        if (nghiNgoMienLua(host)) return { trangThai: 'THAY', mien: host };
        const so = soMienTrongKho();
        return so > 0 ? { trangThai: 'KHONG_THAY', so } : { trangThai: 'KHONG_KIEM_DUOC' };
      },
      async loc_cloudflare() {
        if (laIp) return { trangThai: 'KHONG_KIEM_DUOC', vi: 'la_ip' };
        const [t, l] = await Promise.all([thuong, hoiDns(fetchFn, DNS_LOC, host, 1)]);
        if (!t) return { trangThai: 'KHONG_KIEM_DUOC' };
        if (t.ma === 3) return { trangThai: 'KHONG_KIEM_DUOC', vi: 'khong_ton_tai' };
        if (l.tra.includes('0.0.0.0') && !t.tra.includes('0.0.0.0')) return { trangThai: 'THAY' };
        return l.ma === 0 && l.tra.length > 0 ? { trangThai: 'KHONG_THAY' } : { trangThai: 'KHONG_KIEM_DUOC' };
      },
      async loc_quad9() {
        if (laIp) return { trangThai: 'KHONG_KIEM_DUOC', vi: 'la_ip' };
        const [t, q] = await Promise.all([thuong, quad9Fn(host)]);
        if (!t) return { trangThai: 'KHONG_KIEM_DUOC' };
        if (t.ma === 3) return { trangThai: 'KHONG_KIEM_DUOC', vi: 'khong_ton_tai' };
        // Tài liệu Quad9: NXDOMAIN kèm AUTHORITY 0 là bị chặn, AUTHORITY 1 là không tồn tại.
        if (q.ma === 3 && q.soThamQuyen === 0 && t.tra.length > 0) return { trangThai: 'THAY' };
        return q.ma === 0 && q.soTra > 0 ? { trangThai: 'KHONG_THAY' } : { trangThai: 'KHONG_KIEM_DUOC' };
      },
      async so_dang_ky() {
        if (laIp) return { trangThai: 'KHONG_KIEM_DUOC', vi: 'la_ip' };
        const r = await traCuuRdap(host);
        if (!r?.rdapChecked) return { trangThai: 'KHONG_KIEM_DUOC' };
        return {
          trangThai: r.isNewlyRegistered ? 'LUU_Y' : 'THONG_TIN',
          ngayDangKy: r.registrationDate, ngayHetHan: r.expirationDate, ngayCapNhat: r.lastChangedDate,
          tuoiNgay: r.domainAgeDays, nhaDangKy: typeof r.registrar === 'string' ? r.registrar.slice(0, 120) : null,
        };
      },
      async mang() {
        const t = await thuong;
        if (!t) return { trangThai: 'KHONG_KIEM_DUOC' };
        if (t.ma === 3) return { trangThai: 'LUU_Y', vi: 'khong_ton_tai' };
        const ip = t.tra.find((x) => LA_IP.test(x));
        if (!ip) return { trangThai: 'KHONG_KIEM_DUOC' };
        const [chu, noi] = await Promise.all([
          layJson(fetchFn, `${RIPE}/prefix-overview/data.json?resource=${ip}`).catch(() => null),
          layJson(fetchFn, `${RIPE}/rir-stats-country/data.json?resource=${ip}`).catch(() => null),
        ]);
        const asn = chu?.data?.asns?.[0];
        const nuoc = noi?.data?.located_resources?.[0]?.location;
        return {
          trangThai: 'THONG_TIN', ip,
          nhaMang: asn ? String(asn.holder).slice(0, 120) : null,
          nuoc: /^[A-Z]{2}$/.test(nuoc || '') ? nuoc : null,
        };
      },
      async may_chu_ten() {
        if (laIp) return { trangThai: 'KHONG_KIEM_DUOC', vi: 'la_ip' };
        const [ns, mx] = await Promise.all([hoiDns(fetchFn, DNS_THUONG, goc, 2), hoiDns(fetchFn, DNS_THUONG, goc, 15)]);
        const gon = (x) => x.replace(/^\d+\s+/, '').replace(/\.$/, '').slice(0, 100);
        // "0 ." là bản ghi MX rỗng (RFC 7505): chủ tên miền nói rõ không nhận thư.
        return { trangThai: 'THONG_TIN', ns: ns.tra.map(gon).filter(Boolean).slice(0, 4), coThu: mx.tra.map(gon).some(Boolean) };
      },
      async kho_luu_tru() {
        if (laIp) return { trangThai: 'KHONG_KIEM_DUOC', vi: 'la_ip' };
        const k = await layJson(fetchFn, `${LUU_TRU}?url=${encodeURIComponent(goc)}&timestamp=19960101`, TRAN_LUU_TRU_MS);
        if (!k?.archived_snapshots) return { trangThai: 'KHONG_KIEM_DUOC' };
        const m = /^(\d{4})(\d{2})(\d{2})/.exec(k.archived_snapshots.closest?.timestamp || '');
        // Rỗng là KHÔNG BIẾT: đo 29/12/2026, kho này trả danh sách rỗng cho cả wikipedia.org lúc đang bận (§4.3).
        return m ? { trangThai: 'THONG_TIN', tuNgay: `${m[1]}-${m[2]}-${m[3]}` } : { trangThai: 'KHONG_KIEM_DUOC' };
      },
    };

    return Promise.all(chi.map(async (ma) => {
      let kq;
      try { kq = { ma, ...(await viec[ma]()) }; } catch { kq = thieu(ma); }
      bao(kq);
      return kq;
    }));
  }
  return { hoiTatCa };
}

/** Cloudflare xuất hiện ở hai chỗ (bộ lọc DNS và máy quét trang) nhưng là MỘT phía: chỉ đếm một lần. */
function demPhiaChan(nguon, cloudflareQuetThay = false) {
  const thay = (ma) => nguon.some((n) => n.ma === ma && n.trangThai === 'THAY');
  return Number(thay('kho_khoan_da')) + Number(thay('loc_cloudflare') || cloudflareQuetThay) + Number(thay('loc_quad9'));
}

module.exports = { taoBoHoiNguon, hoiQuad9, goiCauHoiDns, demPhiaChan, MA_NGUON, NGUON_CHAN, NGUON_TIN };
