'use strict';
/**
 * CHỖ CẮM MÔ HÌNH NHỎ CHẠY TRÊN MÁY (ONNX) — Pha 4 · 28/12/2026.
 *
 * ⚠️ CHƯA CÓ MÔ HÌNH NÀO ĐI KÈM. PhoBERT-base-v2 công khai chỉ hiểu tiếng Việt, chưa biết 77 tín hiệu của dự án; phải huấn luyện
 *    thêm rồi mới có tệp để đặt vào đây. Chưa có tệp thì mô-đun này đứng yên và bộ luật chạy như cũ.
 * ⚠️ §4.2 — CHỈ BẬT CỜ. Đầu ra là `present` kèm câu trích, hoặc `unknown`. Không có `absent`, không điểm, không mức.
 * ⚠️ §4.3 — KHÔNG CHẠY ĐƯỢC ≠ KHÔNG THẤY GÌ. Mọi ca hỏng trả `daChay: false` và `signals: null`, không bao giờ là danh sách rỗng.
 *
 * Mô hình đọc TỪNG CÂU, nên bằng chứng là chính câu đó và vẫn đi qua hai hàng rào evidence/scope như tín hiệu của AI lớn.
 *
 * Thư mục mô hình (biến KHOAN_DA_MO_HINH_CUC_BO): `mo-hinh.onnx` và `cau-hinh.json` =
 *   { "nhan": [mã tín hiệu, đúng thứ tự nút], "nguong": [τ của từng nút], "sha256": "…của tệp .onnx" }
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { SIGNAL_IDS, SIGNAL_IDS_CHO_AI } = require('./signal-registry');
const { buildContext } = require('./context-builder');

const TOI_DA_CAU = 40;
const HAN_MS = 3000;
const RAM_CHUA_LAI = 512 * 1024 * 1024;
const CHO_AI = new Set(SIGNAL_IDS_CHO_AI);
const khong = (lyDo) => ({ daChay: false, lyDo, signals: null });
const nem = (ma) => { throw Object.assign(new Error(ma), { ma }); };

/** Nhãn và ngưỡng phải khớp registry đang chạy. Mô hình học theo bảng tín hiệu cũ thì không được dùng. */
function kiemCauHinh(c) {
  const ok = c && Array.isArray(c.nhan) && c.nhan.length === SIGNAL_IDS.length && new Set(c.nhan).size === c.nhan.length && c.nhan.every((x) => SIGNAL_IDS.includes(x))
    && Array.isArray(c.nguong) && c.nguong.length === c.nhan.length && c.nguong.every((t) => typeof t === 'number' && t >= 0.5 && t < 1);
  if (!ok) nem('CAU_HINH_MO_HINH_SAI');
  return { nhan: c.nhan, nguong: c.nguong };
}

/** logits của MỘT câu → trạng thái từng nút. Một nút hỏng (NaN, vô cực, sai số lượng) là hỏng cả lượt. */
function anhXa(logits, { nhan, nguong }) {
  if (!logits || logits.length !== nhan.length) nem('DAU_RA_HONG');
  return nhan.map((id, i) => {
    const z = Number(logits[i]); if (!Number.isFinite(z)) nem('DAU_RA_HONG');
    const p = 1 / (1 + Math.exp(-z));
    return { id, state: p > nguong[i] ? 'present' : 'unknown', confidence: p };
  });
}

function taoBoTrichCucBo({ thuMuc = process.env.KHOAN_DA_MO_HINH_CUC_BO, tachTu = null, napOrt = () => require('onnxruntime-node'), ramTrong = os.freemem, hanMs = HAN_MS } = {}) {
  let phien = null; let hong = null;

  async function moPhien() {
    const tep = path.join(thuMuc, 'mo-hinh.onnx');
    if (!fs.existsSync(tep) || !fs.existsSync(path.join(thuMuc, 'cau-hinh.json'))) nem('CHUA_CO_MO_HINH');
    if (typeof tachTu !== 'function') nem('CHUA_CO_BO_TACH_TU');
    let tho; try { tho = JSON.parse(fs.readFileSync(path.join(thuMuc, 'cau-hinh.json'), 'utf8')); } catch { nem('CAU_HINH_MO_HINH_SAI'); }
    const cauHinh = kiemCauHinh(tho);
    // Hỏi RAM trước: thiếu bộ nhớ trong mã C++ thì sập cả tiến trình, try/catch không đỡ được.
    if (ramTrong() < fs.statSync(tep).size * 2 + RAM_CHUA_LAI) nem('THIEU_BO_NHO');
    const byte = fs.readFileSync(tep);
    if (crypto.createHash('sha256').update(byte).digest('hex') !== tho.sha256) nem('TEP_MO_HINH_SAI');
    let ort; try { ort = napOrt(); } catch { nem('CHUA_CO_THU_VIEN'); }
    return { ort, cauHinh, chay: await ort.InferenceSession.create(byte, { intraOpNumThreads: 1 }) };
  }

  async function chayTungCau(vanBan) {
    const { ort, cauHinh, chay } = await (phien ||= moPhien());
    const cau = buildContext(vanBan).segments.filter((d) => d.text.trim());
    if (cau.length > TOI_DA_CAU) nem('NOI_DUNG_QUA_DAI');
    const theoId = new Map();
    for (const d of cau) {
      const so = tachTu(d.text); if (!Array.isArray(so) || !so.length || !so.every(Number.isInteger)) nem('TACH_TU_HONG');
      const hinh = [1, so.length];
      const ra = await chay.run({
        input_ids: new ort.Tensor('int64', BigInt64Array.from(so, BigInt), hinh),
        attention_mask: new ort.Tensor('int64', new BigInt64Array(so.length).fill(1n), hinh),
      });
      for (const s of anhXa(ra?.logits?.data, cauHinh)) {
        const cu = theoId.get(s.id);
        if (cu && cu.confidence >= s.confidence) continue;
        // Mã `direct-only` đã có luật cố định đọc riêng; AI lớn không được bật chúng thì mô hình nhỏ cũng vậy.
        const bat = s.state === 'present' && CHO_AI.has(s.id);
        theoId.set(s.id, { id: s.id, state: bat ? 'present' : 'unknown', source: 'local_onnx', confidence: s.confidence, evidence: bat ? [{ quote: d.text, start: d.start, end: d.end, sourceId: 'van_ban' }] : [] });
      }
    }
    return [...theoId.values()];
  }

  /** Không bao giờ ném lỗi. @returns {{daChay: boolean, lyDo: string|null, signals: Array|null}} */
  async function trich(vanBan) {
    if (!thuMuc) return khong('CHUA_CAU_HINH');
    if (typeof vanBan !== 'string' || !vanBan.trim()) return khong('KHONG_CO_CHU');
    if (hong) return khong(hong);
    let dongHo;
    try {
      const signals = await Promise.race([chayTungCau(vanBan), new Promise((_, tu) => { dongHo = setTimeout(() => tu(Object.assign(new Error('HET_GIO'), { ma: 'HET_GIO' })), hanMs); })]);
      return { daChay: true, lyDo: null, signals };
    } catch (e) {
      const ma = e?.ma || (/alloc|memory/i.test(String(e?.message)) ? 'THIEU_BO_NHO' : 'MO_HINH_HONG');
      // Hỏng lúc MỞ thì lượt sau cũng hỏng y vậy: nhớ lại để không đọc hàng trăm MB mỗi lần bác hỏi. Hết giờ thì được thử lại.
      if (ma !== 'HET_GIO' && ma !== 'NOI_DUNG_QUA_DAI') { hong = ma; phien = null; console.error(`[mo-hinh-cuc-bo] tạm bỏ qua: ${ma}`); }
      return khong(ma);
    } finally { clearTimeout(dongHo); }
  }
  return { trich };
}

const macDinh = taoBoTrichCucBo();
module.exports = { trichCucBo: macDinh.trich, taoBoTrichCucBo, anhXa, kiemCauHinh };
