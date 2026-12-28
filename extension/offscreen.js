/**
 * KHUNG ONNX RUNTIME WEB — CHƯA CÓ MÔ HÌNH.
 *
 * Để chạy được cần đủ ba thứ đóng gói sẵn trong thư mục tiện ích:
 *   globalThis.ort            — onnxruntime-web bản cục bộ
 *   globalThis.KD_WASM_B64    — tệp .wasm dạng base64
 *   globalThis.KD_MO_HINH_B64 — mô hình .onnx dạng base64
 *
 * ⚠️ VÌ SAO LÀ BASE64, KHÔNG PHẢI `env.wasm.wasmPaths`: ORT tải tệp ở wasmPaths bằng `fetch`, mà CSP
 * của tiện ích đặt `connect-src 'none'`, chặn cả tệp NỘI BỘ. Nới CSP thành 'self' thì mất lời hứa
 * "trang tiện ích không có đường nào ra mạng", nên đưa thẳng byte vào `env.wasm.wasmBinary`.
 * ⚠️ Lúc đó `script-src` phải thêm 'wasm-unsafe-eval'. Bây giờ chưa cần nên chưa mở.
 * ⚠️ §4.2 — Mô hình chỉ được trả TÍN HIỆU; mức rủi ro vẫn do bộ luật quyết định.
 */
(function () {
  'use strict';
  const byte = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const du = () => Boolean(globalThis.ort && globalThis.KD_WASM_B64 && globalThis.KD_MO_HINH_B64);
  let phien = null;

  async function moPhien() {
    if (!du()) return null;
    if (!phien) {
      ort.env.wasm.wasmBinary = byte(globalThis.KD_WASM_B64);
      ort.env.wasm.numThreads = 1; // nhiều luồng cần SharedArrayBuffer, trang tiện ích không có
      phien = await ort.InferenceSession.create(byte(globalThis.KD_MO_HINH_B64), { executionProviders: ['wasm'] });
    }
    return phien;
  }

  /** Bản chép của `anhXa` trong backend/src/analysis/local-neural-extractor.js: chỉ `present` hoặc `unknown`. */
  function anhXa(logits, { nhan, nguong }) {
    if (!logits || logits.length !== nhan.length) throw new Error('DAU_RA_HONG');
    return nhan.map((id, i) => {
      const z = Number(logits[i]);
      if (!Number.isFinite(z)) throw new Error('DAU_RA_HONG');
      const p = 1 / (1 + Math.exp(-z));
      return { id, state: p > nguong[i] ? 'present' : 'unknown', confidence: p };
    });
  }

  globalThis.KD_KHUNG = {
    anhXa,
    trangThai: () => (du() ? { sanSang: true } : { sanSang: false, lyDo: 'CHUA_DONG_GOI_MO_HINH' }),
    moPhien,
  };
})();
