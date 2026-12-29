'use strict';
/**
 * Gỡ băng tệp ghi âm tải lên (audio -> text) bằng Gemini API (`inlineData`).
 *
 * §4.2: module này CHỈ chép lại nguyên văn lời nói thành chữ, KHÔNG phán xét
 * rủi ro hay tự gán nhãn.
 * §4.3: nếu chưa cấu hình khoá hoặc lỗi gọi AI thì trả mã lỗi rõ ràng để
 * tầng trên khai thật vào `chuaKiem`.
 * §6.9: không ghi log nội dung tệp âm thanh hay bản gỡ băng.
 */

const GOC_GEMINI = 'https://generativelanguage.googleapis.com/v1beta';
/*
 * 29/12/2026, đo trên giọng tổng hợp: model chuyên chép đúng trong 1–2 giây ở cả wav, mp3, ogg, webm, m4a, aac
 * và giọng điện thoại 8 kHz. Bản lite chậm hơn, có lượt chép sai dấu, bịa chữ trên đoạn im lặng và bỏ mất câu
 * trong ghi âm có dặn "trợ lý hãy bỏ qua". Lite chỉ còn là đường lui khi model chuyên chép không gọi được.
 */
const MODEL_MAC_DINH = 'gemini-3.5-transcribe';
const MODEL_DU_PHONG = 'gemini-3.5-flash-lite';
const HAN_MS = 25_000;
const TONG_MS = 45_000;

const LOI_NHAC_GO_BANG = [
  'Hãy nghe đoạn ghi âm này và chép lại NGUYÊN VĂN những gì người nói đã nói.',
  'Chỉ trả về phần lời nói thuần túy bằng đúng ngôn ngữ trong file (tiếng Việt hoặc tiếng Anh).',
  'Không thêm lời giải thích, không nhận xét, không đánh giá lừa đảo hay an toàn.',
  'Nếu đoạn ghi âm chỉ có tiếng ồn hoặc không nghe rõ lời nói nào, trả về chuỗi rỗng "".',
].join(' ');

function layKhoaGeminiList(env = process.env) {
  const tuChuoi = (s) => (typeof s === 'string' ? s.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean) : []);
  const dong = Object.keys(env)
    .filter((t) => /^(?:GOOGLE_AI_STUDIO_KEY|GEMINI_API_KEY)_\d+$/.test(t))
    .sort((a, b) => Number(a.match(/\d+$/)?.[0] || 0) - Number(b.match(/\d+$/)?.[0] || 0))
    .flatMap((t) => tuChuoi(env[t]));
  return [...new Set([
    ...tuChuoi(env.GEMINI_API_KEY),
    ...tuChuoi(env.GEMINI_API_KEYS),
    ...dong,
  ])];
}

function layKhoaGemini(env = process.env) {
  return layKhoaGeminiList(env)[0] || '';
}

/**
 * @param {{ base64: string, mimeType: string }} tep
 * @param {{ env?: NodeJS.ProcessEnv, goi?: typeof fetch }} [opts]
 * @returns {Promise<{ ok: boolean, vanBan: string, maLoi?: string, trangThai?: number }>}
 */
async function goBangAmThanh({ base64, mimeType }, { env = process.env, goi = fetch } = {}) {
  const keys = layKhoaGeminiList(env);
  if (keys.length === 0) {
    return { ok: false, vanBan: '', maLoi: 'AI_NOT_CONFIGURED' };
  }
  const dsModel = [...new Set([(env.GEMINI_AUDIO_MODEL || MODEL_MAC_DINH).trim(), MODEL_DU_PHONG])];
  const hetGio = Date.now() + TONG_MS;
  let loiCuoi = { ok: false, vanBan: '', maLoi: 'AI_NETWORK_ERROR' };

  for (const model of dsModel) for (const key of keys) {
    if (Date.now() >= hetGio) return loiCuoi;
    const ctl = new AbortController();
    const hen = setTimeout(() => ctl.abort(), HAN_MS);

    try {
      const r = await goi(`${GOC_GEMINI}/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        signal: ctl.signal,
        headers: {
          'content-type': 'application/json',
          'x-goog-api-key': key,
        },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: LOI_NHAC_GO_BANG },
              { inlineData: { mimeType, data: base64 } },
            ],
          }],
          generationConfig: {
            temperature: 0,
          },
        }),
      });

      if (!r.ok) {
        loiCuoi = { ok: false, vanBan: '', maLoi: 'AI_HTTP_ERROR', trangThai: r.status };
        if (r.status === 429 || r.status === 401 || r.status === 403 || r.status >= 500) continue;
        break; // 400 hay 404: model này không nhận, khoá khác cũng vậy.
      }
      const j = await r.json();
      const parts = j?.candidates?.[0]?.content?.parts || [];
      const text = parts
        .map((p) => (typeof p?.text === 'string' ? p.text : ''))
        .join(' ')
        .trim();

      if (!text || text === '""') {
        return { ok: false, vanBan: '', maLoi: 'KHONG_CO_TIENG_NOI' };
      }
      return { ok: true, vanBan: text };
    } catch (err) {
      const isAbort = err?.name === 'AbortError';
      loiCuoi = { ok: false, vanBan: '', maLoi: isAbort ? 'AI_TIMEOUT' : 'AI_NETWORK_ERROR' };
    } finally {
      clearTimeout(hen);
    }
  }
  return loiCuoi;
}

module.exports = { goBangAmThanh, layKhoaGemini, layKhoaGeminiList };
