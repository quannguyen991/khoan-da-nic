'use strict';
/**
 * ══════ CÂU ĐÁNG NGỜ TRONG TIN — 23/12/2026 ══════
 *
 * Thẻ dấu hiệu nói "có lời hối thúc", nhưng bác không biết CÂU NÀO trong tin là lời hối
 * thúc đó. Module này chỉ ra đúng câu, để bác tự đọc lại và để con cháu nhìn là hiểu.
 *
 * ⚠️ CHỈ ĐỂ HIỂN THỊ. Không tính điểm, không trả nhãn, không đụng `/api/analyze` (§HĐ, §4.2).
 *
 * ⚠️ KHÔNG BAO GIỜ NÓI PHẦN CÒN LẠI LÀ ỔN (§4.3, §11). Danh sách này chỉ gồm câu mà mẫu cố
 * định chỉ được chỗ. Dấu hiệu do AI hoặc do kiểm đường dẫn tìm ra không có mặt ở đây, nên
 * `cau` rỗng nghĩa là "chưa chỉ được chỗ", không phải "không có gì". Màn hình phải nói thế.
 *
 * ⚠️ HÀM THUẦN. Không mạng, không AI, không ghi nội dung tin vào đâu cả.
 */
const { buildContext, boDau } = require('./analysis/context-builder');
const { directPrecheck } = require('./analysis/direct-precheck');
const { SIGNALS } = require('./analysis/signal-registry');

const TOI_DA_CAU = 4;       // người đang lo không đọc hết một danh sách dài
const TOI_DA_CHU = 220;     // lời kể bằng giọng nói có thể là MỘT câu dài vài trăm chữ

const thoat = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Chỗ của cụm khớp trong câu gốc. Bản khớp đã hạ chữ / bỏ dấu nên phải dò lại; không thấy ⇒ null. */
function timCum(cauGoc, cum) {
  const goc = cauGoc.normalize('NFC');
  const phang = boDau(goc).toLowerCase();
  if (phang.length !== goc.length) return null;
  const mau = boDau(String(cum).normalize('NFC')).toLowerCase().trim().split(/\s+/).map(thoat).join('\\s+');
  if (!mau) return null;
  const m = new RegExp(mau).exec(phang);
  return m ? { dau: m.index, cuoi: m.index + m[0].length } : null;
}

/** Cắt câu dài quanh cụm khớp, không cắt giữa chữ. */
function catQuanh(cau, cho) {
  if (cau.length <= TOI_DA_CHU) return { cau, cho };
  const giua = cho ? Math.floor((cho.dau + cho.cuoi) / 2) : 0;
  let a = Math.max(0, Math.min(giua - TOI_DA_CHU / 2, cau.length - TOI_DA_CHU));
  let b = Math.min(cau.length, a + TOI_DA_CHU);
  if (a > 0) { const k = cau.indexOf(' ', a); if (k >= 0 && k < b) a = k + 1; }
  if (b < cau.length) { const k = cau.lastIndexOf(' ', b); if (k > a) b = k; }
  const truoc = a > 0 ? '… ' : '';
  const ra = truoc + cau.slice(a, b) + (b < cau.length ? ' …' : '');
  if (!cho) return { cau: ra, cho: null };
  const lech = truoc.length - a;
  const dau = Math.max(cho.dau, a) + lech;
  const cuoi = Math.min(cho.cuoi, b) + lech;
  return { cau: ra, cho: cuoi > dau ? { dau, cuoi } : null };
}

/**
 * @param {string} vanBan
 * @returns {{cau: Array<{cau:string, dau:number|null, cuoi:number|null, maLyDo:string[]}>}}
 *          Theo thứ tự xuất hiện trong tin. Mã, không phải câu chữ hiển thị (§HĐ luật 2).
 */
function cauDangNgo(vanBan) {
  if (typeof vanBan !== 'string' || !vanBan.trim()) return { cau: [] };
  const ctx = buildContext(vanBan);
  const luot = [ctx.segments, ctx.segmentsDocLien, ctx.segmentsVnCanon].filter(Boolean);

  const daCo = new Set();
  const theoCau = new Map();
  luot.forEach((segments, thu) => {
    for (const t of directPrecheck({ ...ctx, segments, segmentsDocLien: null, segmentsVnCanon: null })) {
      if (daCo.has(t.id)) continue;
      daCo.add(t.id);
      const bc = t.evidence[0];
      const doan = segments[bc.segmentIndex];
      if (!doan) continue;
      const khoa = `${thu}:${bc.segmentIndex}`;
      const co = theoCau.get(khoa) || { thu, viTri: doan.start, goc: doan.text.normalize('NFC'), ma: [], nang: 0, cho: null, nangCho: -1 };
      const w = SIGNALS[t.id]?.weight || 0;
      co.ma.push([t.id, w]);
      co.nang += w;
      // Tô MỘT cụm mỗi câu, cụm của dấu hiệu nặng nhất: tô nhiều cụm thì cả câu thành một mảng màu.
      if (w > co.nangCho) {
        const cho = timCum(co.goc, bc.quote);
        if (cho) { co.cho = cho; co.nangCho = w; }
      }
      theoCau.set(khoa, co);
    }
  });

  const cau = [...theoCau.values()]
    .sort((a, b) => b.nang - a.nang)
    .slice(0, TOI_DA_CAU)
    .sort((a, b) => a.thu - b.thu || a.viTri - b.viTri)
    .map((x) => {
      const c = catQuanh(x.goc.replace(/\s/g, ' '), x.cho);
      return {
        cau: c.cau,
        dau: c.cho ? c.cho.dau : null,
        cuoi: c.cho ? c.cho.cuoi : null,
        maLyDo: x.ma.sort((a, b) => b[1] - a[1]).map(([id]) => id),
      };
    });
  return { cau };
}

module.exports = { cauDangNgo, TOI_DA_CAU, TOI_DA_CHU };
