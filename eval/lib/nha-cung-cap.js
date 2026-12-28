'use strict';
/**
 * HAI ĐƯỜNG ĐO CÓ AI KHÔNG TỐN TIỀN (Pha 4 · 28/12/2026). Chọn bằng `EVAL_PROVIDER`.
 *
 *   ollama       mô hình chạy trên chính máy này. Biến: EVAL_OLLAMA_MODEL (mặc định qwen3:1.7b).
 *   gemini_free  gói miễn phí của Google AI Studio. Biến: GEMINI_FREE_API_KEY, EVAL_RPM (5–15, mặc định 10).
 *
 * ⚠️ GÓI MIỄN PHÍ CỦA GOOGLE ĐƯỢC PHÉP DÙNG NỘI DUNG GỬI LÊN ĐỂ CẢI THIỆN SẢN PHẨM. Nên `gemini_free` chỉ nhận mẫu tự soạn:
 *    `nguonMau()` phải ra 'synthetic'. Tin người dùng báo, mẫu thật và tin trích từ nguồn mở đều bị từ chối ngay trước lời gọi mạng.
 * ⚠️ Mỗi lượt chỉ dùng MỘT khoá. Không xoay nhiều khoá để lách hạn mức miễn phí.
 */
const { layCauHinh } = require('../../backend/src/ai/fable-client');

/** Danh sách CHO PHÉP, không phải danh sách cấm: nhãn nguồn mới chưa ai xét thì mặc định không được gửi đi. */
const TU_SOAN = new Set(['tai_dung', 'bien_the', 'doi_chung', 'synthetic']);
const nguonMau = (mau) => (mau && (mau.source === undefined || mau.source === 'synthetic') && TU_SOAN.has(mau.nguon) ? 'synthetic' : 'khong_gui_duoc');

const NGHI = (ms) => new Promise((r) => setTimeout(r, ms));
const TRONG_MAY = /^http:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:\/|$)/i;
const NGU_CANH_TOI_THIEU = 16_384;
const loi = (chu) => Object.assign(new Error(chu), { ma: 'EVAL_PROVIDER' });

/** Giãn đều các lời gọi. Hai lời gọi liền nhau cách nhau ít nhất 60/rpm giây, kể cả khi lời trước hỏng. */
function taoGianNhip(rpm, { gio = Date.now, nghi = NGHI } = {}) {
  const cach = 60_000 / rpm; let ke = 0;
  return async () => { const luc = Math.max(gio(), ke); ke = luc + cach; if (luc > gio()) await nghi(luc - gio()); };
}

function chonNhaCungCap(env = process.env, tuyChon = {}) {
  const ten = env.EVAL_PROVIDER; if (!ten) return null;
  if (ten === 'ollama') {
    const goc = (env.EVAL_OLLAMA_BASE || 'http://127.0.0.1:11434').replace(/\/+$/, '');
    if (!TRONG_MAY.test(goc)) throw loi('ollama chỉ được trỏ vào chính máy này (127.0.0.1)');
    const c = layCauHinh({ LLM_CUC_BO: '1', LLM_CUC_BO_BASE: `${goc}/v1`, LLM_CUC_BO_MODEL: env.EVAL_OLLAMA_MODEL || 'qwen3:1.7b' });
    // Ollama tắt phần suy nghĩ bằng `reasoning_effort: none`, không bằng `enable_thinking`.
    return { ten, goc, chiTuSoan: false, songSong: 1, choPhep: () => true, nhip: async () => {}, duong: { ...c, tatSuyNghi: false, mucSuyLuan: 'none', timeout: 180_000 } };
  }
  if (ten === 'gemini_free') {
    const key = env.GEMINI_FREE_API_KEY || env.GOOGLE_AI_STUDIO_KEY_1 || env.GEMINI_API_KEY;
    if (!key) throw loi('gemini_free cần GEMINI_FREE_API_KEY');
    const rpm = Math.min(15, Math.max(5, Number(env.EVAL_RPM) || 10));
    const c = layCauHinh({ GEMINI_API_KEY: String(key).split(/[\s,;]+/)[0], GEMINI_MODEL: env.EVAL_GEMINI_MODEL });
    return { ten, rpm, chiTuSoan: true, songSong: Math.min(4, Math.ceil(rpm / 3)), choPhep: (m) => nguonMau(m) === 'synthetic', nhip: taoGianNhip(rpm, tuyChon), duong: c };
  }
  throw loi(`EVAL_PROVIDER "${ten}" không có. Chọn: ollama, gemini_free`);
}

/** Ollama: mô hình đã có chưa, và cửa sổ ngữ cảnh có chứa nổi lời nhắc không. Nhỏ quá thì Ollama cắt lời nhắc mà KHÔNG báo. */
async function kiemTruoc(nha, goi = fetch) {
  if (nha.ten !== 'ollama') return;
  const hoi = async (d, o) => { const r = await goi(`${nha.goc}${d}`, o); if (!r.ok) throw loi(`Ollama trả ${r.status} ở ${d}`); return r.json(); };
  const ds = await hoi('/api/tags').catch((e) => { throw e.ma ? e : loi('Ollama chưa chạy trên máy này'); });
  if (!(ds.models || []).some((m) => m.name === nha.duong.model || m.name === `${nha.duong.model}:latest`)) throw loi(`chưa có mô hình. Chạy: ollama pull ${nha.duong.model}`);
  await hoi('/api/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: nha.duong.model, stream: false }) });
  const co = ((await hoi('/api/ps')).models || []).find((m) => String(m.name).startsWith(nha.duong.model))?.context_length;
  if (co && co < NGU_CANH_TOI_THIEU) throw loi(`cửa sổ ngữ cảnh ${co} quá nhỏ, lời nhắc sẽ bị cắt. Đặt OLLAMA_CONTEXT_LENGTH=${NGU_CANH_TOI_THIEU} rồi mở lại Ollama`);
}

module.exports = { chonNhaCungCap, kiemTruoc, nguonMau, taoGianNhip, TU_SOAN };
