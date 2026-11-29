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
const MODEL_MAC_DINH = 'gemini-2.5-flash';
const HAN_MS = 25_000;

const LOI_NHAC_GO_BANG = [
  'Hãy nghe đoạn ghi âm này và chép lại NGUYÊN VĂN những gì người nói đã nói.',
  'Chỉ trả về phần lời nói thuần túy bằng đúng ngôn ngữ trong file (tiếng Việt hoặc tiếng Anh).',
  'Không thêm lời giải thích, không nhận xét, không đánh giá lừa đảo hay an toàn.',
  'Nếu đoạn ghi âm chỉ có tiếng ồn hoặc không nghe rõ lời nói nào, trả về chuỗi rỗng "".',
].join(' ');

function layKhoaGemini(env = process.env) {
  return (
    env.GEMINI_API_KEY
    || env.GOOGLE_AI_STUDIO_KEY_1
    || env.GOOGLE_AI_STUDIO_KEY_2
    || env.GOOGLE_AI_STUDIO_KEY_3
    || ''
  ).trim();
}

/**
 * @param {{ base64: string, mimeType: string }} tep
 * @param {{ env?: NodeJS.ProcessEnv, goi?: typeof fetch }} [opts]
 * @returns {Promise<{ ok: boolean, vanBan: string, maLoi?: string, trangThai?: number }>}
 */
async function goBangAmThanh({ base64, mimeType }, { env = process.env, goi = fetch } = {}) {
  const key = layKhoaGemini(env);
  if (!key) {
    return { ok: false, vanBan: '', maLoi: 'AI_NOT_CONFIGURED' };
  }
  const model = (env.GEMINI_AUDIO_MODEL || MODEL_MAC_DINH).trim();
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
      return { ok: false, vanBan: '', maLoi: 'AI_HTTP_ERROR', trangThai: r.status };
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
    return { ok: false, vanBan: '', maLoi: isAbort ? 'AI_TIMEOUT' : 'AI_NETWORK_ERROR' };
  } finally {
    clearTimeout(hen);
  }
}

module.exports = { goBangAmThanh, layKhoaGemini };
