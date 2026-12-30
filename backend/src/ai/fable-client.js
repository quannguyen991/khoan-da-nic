'use strict';
/**
 * §7.0 — ĐƯỜNG TEXT. Gateway openai-compatible.
 * Endpoint: POST ${LLM_API_BASE}/chat/completions
 *
 * ⚠️ Nếu gateway đổi hình dạng response, CHỈ SỬA BÊN TRONG FILE NÀY — không đổi
 * route ứng dụng hay hợp đồng domain.
 *
 * ⚠️ §6.7: "Nhà cung cấp hết tiền hỏng GIỐNG HỆT hỏng do mã." Gateway từng trả
 * HTTP 402 "Insufficient balance" và mất gần một ngày mới nhìn ra vì lỗi bị vứt
 * mất nguyên nhân gốc. Nên mọi lỗi ở đây mang theo `cause` / `providerStatus` /
 * `providerMessage` — CHỈ VÀO LOG, câu người dùng thấy vẫn sạch.
 *
 * ⚠️ §6.9: KHÔNG log prompt/response ở production.
 */

/**
 * ĐO 15/8/2026, 9 lượt trên `aws/claude-sonnet-5-medium` qua vertex-key.com,
 * dùng đúng lời nhắc trích tín hiệu thật. 9/9 lượt đều về:
 *   5,6 · 5,7 · 5,9 · 6,0 · 6,5 · 8,3 · 17,5 · 19,7 · 27,2 giây
 * Trung vị 6,5s nhưng phân bố LƯỠNG CỰC, đuôi tới 27,2s.
 *
 * ⚠️ Đừng chốt ngưỡng theo trung vị. Ngưỡng 20s (chốt vội trên 3 mẫu đầu) cắt oan
 * 2/9 lượt — tức ~22% số lượt bị đẩy xuống chế độ suy giảm DÙ AI VẪN ĐANG TRẢ LỜI.
 * 35s phủ hết dải đã đo với biên ~28%.
 *
 * Chờ lâu không phải vấn đề với ca nguy hiểm: §6.10 cho bộ luật chạy trước, ca có
 * critical override trả về dưới 1 giây và KHÔNG chạm tới tầng này.
 *
 * ══════════ CẬP NHẬT 16/8/2026 — ĐỔI GATEWAY, SỐ TRÊN KHÔNG CÒN ĐÚNG ══════════
 *
 * Sang `codex.hungnguyen.codes`, tên model là `claude-sonnet-5` TRẦN — gateway
 * này không có biến thể `-low/-medium/-high`, và mặc định bật suy luận sâu.
 * Đo lại trên đúng lời nhắc đó: 25,6 · 26,3 · 31,6 · 35,0(timeout) · 35,0(timeout).
 * Chậm gấp năm, và 2/5 lượt bị chính trần 35s cắt.
 *
 * ⚠️ NGUYÊN NHÂN KHÔNG PHẢI "GATEWAY CHẬM". Đo tách bạch:
 *     lời nhắc 8 chữ, 8 lượt          1,9–4,4s   → gateway nhanh
 *     3.378 token vào, đầu ra ngắn      2,2s     → đầu vào dài KHÔNG tốn kém
 *     471 token ra                      5,1s     → 92 tok/s, throughput tốt
 *     lời nhắc trích tín hiệu thật     23–32s    → 2.703 token ra, nội dung ~400
 * Tức là ~4/5 token sinh ra là TOKEN SUY LUẬN. 2.700 ÷ 90 tok/s ≈ 30 giây.
 *
 * Vá bằng `reasoning_effort: 'low'` (xem `layCauHinh`), không phải bằng cách hạ
 * trần timeout — trần 12s làm hỏng 100% lượt gọi.
 *
 * ⚠️ GIỮ TRẦN 35s. Với mức `low` thì lượt gọi về trong ~7s nên trần rộng không
 * tốn gì; và nó vẫn đỡ được lúc gateway tắc.
 */
const TIMEOUT_MAC_DINH = 35_000;

/**
 * Trần cho ĐƯỜNG CUỐI trong chuỗi dự phòng. Rộng hơn trần đường chính là cố ý:
 * quá trần này thì không còn gì để thử nữa, nên bỏ sớm chỉ đổi một câu trả lời
 * chậm lấy không có câu trả lời nào. 45s vẫn dưới ngưỡng bỏ cuộc của người dùng
 * mà đủ cho Gemini (đo được trung vị ~28,8s, đuôi ~48s).
 */
const TIMEOUT_DU_PHONG_CUOI = 45_000;
/** Gemini đứng trước cổng thì không được chờ như đường cuối: phải còn giờ cho cổng. Ảnh đo được dưới 8 giây. */
const TIMEOUT_GEMINI_TRUOC = 20_000;
/** Chừng này đường Gemini treo trong một lượt thì coi là kẹt cả nhà cung cấp, không phải kẹt một khoá. */
const SO_GEMINI_TREO_THI_DOI = 2;

class LoiNhaCungCap extends Error {
  constructor(ma, { cause, providerStatus, providerMessage, nghiMs } = {}) {
    super(ma);
    this.nghiMs = nghiMs;
    this.name = 'LoiNhaCungCap';
    this.ma = ma;
    this.cause = cause;
    this.providerStatus = providerStatus;
    this.providerMessage = providerMessage;
  }
}

/**
 * Dấu hiệu gateway trả THÔNG BÁO DỊCH VỤ thay vì nội dung trả lời.
 * Cố ý bắt cả tiếng Anh lẫn tiếng Trung — gateway này trả tiếng Trung.
 */
const MAU_THONG_BAO_DICH_VU = [
  /\[?key expired\]?/i,
  /密钥已过期|额度耗尽|请新购/,
  /quota (exhausted|exceeded)/i,
  /insufficient (balance|credit|quota)/i,
  /(credit|subscription).{0,20}(expired|exhausted)/i,
];

const laThongBaoDichVu = (s) => typeof s === 'string'
  && s.length < 600                      // thông báo dịch vụ luôn ngắn
  && MAU_THONG_BAO_DICH_VU.some((re) => re.test(s));

/**
 * ─────────── BA ĐƯỜNG CHẠY AI, XẾP THEO THỨ TỰ ƯU TIÊN ───────────
 *
 * ① CỤC BỘ (`LLM_CUC_BO=1`) — mô hình chạy ngay trên máy người dùng qua một máy
 *    chủ nói giao thức OpenAI (Ollama, llama.cpp, LM Studio, OpenVINO Model
 *    Server). Đây là đường ĐƯỢC ƯU TIÊN, vì ba lý do đo được:
 *
 *      · Riêng tư: nội dung tin nhắn KHÔNG rời khỏi máy. Mọi đường khác đều
 *        phải gửi nguyên văn tin nhắn của bác sang một công ty thứ ba.
 *      · Năng lượng: không đánh thức một trung tâm dữ liệu cho mỗi lượt kiểm.
 *      · Mất mạng vẫn chạy: §4.3 — "không kiểm được" là một trạng thái phải
 *        tránh, không phải chỉ để khai báo.
 *
 *    ⚠️ ĐƯỜNG CỤC BỘ KHÔNG CẦN KHOÁ. Ollama không đòi `Authorization`, và ép nó
 *    phải có khoá (như điều kiện `daCauHinh` cũ) là khoá luôn cả đường này —
 *    máy chủ sẽ báo `AI_NOT_CONFIGURED` trong khi mô hình đang chạy ngay bên
 *    cạnh. Nên `daCauHinh` xét base + (khoá HOẶC cục bộ).
 *
 *    ⚠️ KHÔNG GỬI `reasoning_effort` cho đường cục bộ. Mô hình nhỏ chạy tại chỗ
 *    không hiểu tham số này; gửi thừa thì một số máy chủ trả 400 và cả lượt gọi
 *    hỏng vì một trường không ai cần.
 *
 * ② GEMINI (`GEMINI_API_KEY`, `GOOGLE_AI_STUDIO_KEY_n`) — đứng đầu chuỗi từ 30/12/2026.
 * ③ GATEWAY (`LLM_API_BASE` + `LLM_API_KEY`) — dự phòng. Đặt `AI_UU_TIEN=gateway` để đứng đầu lại.
 *
 * `noiChay` được trả ra để `/api/suc-khoe` nói THẬT với người dùng nội dung của
 * họ có rời khỏi máy hay không. §11: không khai "chạy trên máy" khi đang gọi ra
 * ngoài, và ngược lại.
 */
const CUC_BO_MAC_DINH = 'http://127.0.0.1:11434/v1';
const MODEL_CUC_BO_MAC_DINH = 'qwen2.5:3b-instruct-q4_K_M';
/** Địa chỉ Gemini theo giao diện tương thích OpenAI. Dùng chung cho cả hai chỗ. */
const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/openai';

/**
 * ═════ HỌC MÔ HÌNH VỪA NGHIĨ VỪA TRẢ LỜI — PHẢI TẮT PHẦN NGHIĨ ═════
 *
 * Đo 20/8/2026 trên gateway `api.ai-box.vn`, cùng một lời nhắc thật (2.214 token
 * vào), cần đúng một mẩu JSON ~170 token ra:
 *
 *   qwen3.7-flash  để nguyên            22,05s · 30,57s   — ra 4.084 token
 *   qwen3.7-flash  enable_thinking:false    2,03s · 2,36s   — ra   169 token
 *
 * **Gấp 11 lần.** Thời gian không mất ở đường truyền hay ở lời nhắc — nó mất vào
 * việc model viết ra hàng nghìn token suy nghĩ mà mình vứt đi không đọc.
 *
 * ⚠️ GỬI KÈM `reasoning_effort` LÀ BẬT LẠI PHẦN NGHIĨ. Đo cùng ngày:
 *
 *   enable_thinking:false                        2,51s — ra   169 token
 *   enable_thinking:false + reasoning_effort    30,17s — ra 3.569 token
 *
 * Hai tham số đá nhau và `reasoning_effort` thắng. Nên khi tắt thì phải tắt CẢ
 * HAI — đây là lý do `mucSuyLuan` bị xóa ngay bên dưới, không phải thừa.
 *
 * ⚠️ NHẬN DIỆN THEO TÊN MÔ HÌNH LÀ CHỦ Ý, DÙ KHÔNG CHẮC CHẮN BẮNG MỘT CỜ RIÊNG.
 * Bắt người vận hành nhớ đặt thêm một biến nữa thì phần đông sẽ không đặt, và
 * app chạy chậm gấp 11 lần mà không ai biết tại sao — một lỗi im lặng. Đặt
 * `LLM_TAT_SUY_NGHI=0` để ép gửi như cũ, `=1` để ép tắt cho mô hình ngoài danh sách.
 */
const HO_VUA_NGHI_VUA_TRA_LOI = /^(qwen3|glm-?[45]|deepseek-v[34]|kimi-k[23]|minimax-m[23]|mimo-v)/i;

function nenTatSuyNghi(model, env) {
  if (env.LLM_TAT_SUY_NGHI === '0') return false;
  if (env.LLM_TAT_SUY_NGHI === '1') return true;
  return typeof model === 'string' && HO_VUA_NGHI_VUA_TRA_LOI.test(model.replace(/^.*\//, ''));
}

/*
 * 30/12/2026, đo bằng đúng lời nhắc của app: `gemini-3.6-flash` hỏng 8/8 lượt chữ và quá 30 giây ở 5/5 lượt ảnh, nên ảnh chụp
 * tin nhắn không có AI đọc. `gemini-3-flash-preview` chạy 7/8 lượt chữ, đọc đúng ảnh 5/5 trong khoảng 3 giây. Bản preview có
 * thể bị gỡ bất cứ lúc nào, nên 3.6 đứng làm đường chót.
 */
const MODEL_GEMINI = 'gemini-3-flash-preview';
const MODEL_GEMINI_CHOT = 'gemini-3.6-flash';

function layCauHinh(env = process.env) {
  let base = env.LLM_API_BASE || env.LLM_BASE_URL;
  let key = env.LLM_API_KEY;
  let model = env.RISK_LLM_MODEL || env.CHAT_MODEL || env.LLM_MODEL;
  let mucSuyLuan = env.LLM_REASONING_EFFORT || 'low';
  let noiChay = 'gateway';

  if (env.LLM_CUC_BO === '1') {
    base = env.LLM_CUC_BO_BASE || CUC_BO_MAC_DINH;
    key = env.LLM_CUC_BO_KEY || 'khong-can-khoa';
    model = env.LLM_CUC_BO_MODEL || MODEL_CUC_BO_MAC_DINH;
    mucSuyLuan = undefined;
    /**
     * ⚠️ HAI CÂU CHUYỆN KHÁC NHAU, ĐỪNG GỘP — §11.
     *
     *   `tren_may_nguoi_dung` — người dùng chạy CẢ app lẫn mô hình trên chính
     *      máy của họ. Lúc đó "nội dung không rời khỏi máy" là ĐÚNG.
     *
     *   `tren_may_chu_tu_van_hanh` — mô hình chạy cùng máy với MÁY CHỦ, nhưng
     *      người dùng truy cập từ điện thoại qua mạng. Nội dung VẪN rời khỏi máy
     *      của họ — chỉ là không đi sang một công ty thứ ba.
     *
     * Cùng một cấu hình `LLM_CUC_BO=1`, hai sự thật khác nhau, và máy chủ KHÔNG
     * TỰ BIẾT mình đang ở tình huống nào. Nói bừa "không rời khỏi máy" khi đang
     * host cho người khác là lời khai SAI về đúng thứ người dùng dựa vào để
     * quyết định có gõ số tài khoản vào hay không.
     *
     * Mặc định là `tren_may_chu_tu_van_hanh` — giả định AN TOÀN HƠN. Chỉ khi
     * người triển khai khai rõ `LLM_CHAY_TREN_MAY_NGUOI_DUNG=1` thì mới nói câu
     * mạnh hơn.
     */
    noiChay = env.LLM_CHAY_TREN_MAY_NGUOI_DUNG === '1'
      ? 'tren_may_nguoi_dung'
      : 'tren_may_chu_tu_van_hanh';
  } else if (!key && env.GEMINI_API_KEY) {
    base = GEMINI_BASE;
    key = env.GEMINI_API_KEY;
    /**
     * ⚠️ GOOGLE NGỪNG CẤP MODEL CŨ CHO TÀI KHOẢN MỚI, VÀ BÁO BẰNG 404.
     *
     * Đo 18/8/2026 trên bản công khai: `gemini-2.5-flash` trả
     *   404 "This model is no longer available to new users.
     *        Please update your code to use models/gemini-3.6-flash"
     *
     * Triệu chứng nhìn từ ngoài rất dễ đọc nhầm: app khai `aiCauHinh: true`
     * (khoá có thật), nhưng mọi lượt kiểm ra "Chưa thấy dấu hiệu rủi ro" kèm
     * `ai_khong_phan_hoi`. Trông y hệt khoá sai, trong khi khoá hoàn toàn ổn.
     *
     * Đây là lý do `/api/suc-khoe` trả `loiAiGanNhat` — không có nó thì phải mò
     * trong log máy chủ mới biết là lỗi TÊN MODEL chứ không phải lỗi khoá.
     *
     * Google sẽ còn đổi nữa. Đè bằng biến `RISK_LLM_MODEL` khi cần, đừng chờ
     * sửa mã.
     */
    /*
     * ⚠️ BỎ QUA `RISK_LLM_MODEL` NẾU NÓ KHÔNG PHẢI MODEL GEMINI — BẪY ĐẶT RA
     * NGÀY 19/8/2026 KHI CHUYỂN ĐƯỜNG AI CHÍNH SANG GATEWAY.
     *
     * Cấu hình triển khai giờ đặt `RISK_LLM_MODEL=gpt-5.4` cho gateway, và giữ
     * `GEMINI_API_KEY` làm đường dự phòng. Nhưng `model` được đọc chung ở đầu
     * hàm, nên khi rơi về nhánh Gemini thì `model || 'gemini-3.6-flash'` giữ
     * nguyên `gpt-5.4` — và Google trả 404 cho một tên model nó chưa từng có.
     *
     * Hỏng đúng lúc tệ nhất: đường dự phòng chỉ được dùng khi đường chính đã
     * chết, tức là lúc không còn gì đỡ. Và nhìn từ ngoài nó giống hệt "khoá
     * Gemini sai" chứ không giống "tên model của nhà cung cấp khác".
     *
     * Chọn model theo NHÀ CUNG CẤP đang dùng, không theo biến người vận hành
     * đặt cho nhà cung cấp khác. Vẫn đè được bằng `GEMINI_MODEL` khi Google
     * đổi tên model.
     */
    model = (env.GEMINI_MODEL || (model && /^gemini/i.test(model) ? model : null))
      || MODEL_GEMINI;
    /**
     * ⚠️ HẠ MỨC SUY LUẬN — CÙNG BÀI HỌC ĐÃ ĐO TRÊN GATEWAY, LẶP LẠI Ở GEMINI.
     *
     * Đo 18/8/2026 trên bản công khai: `gemini-3.6-flash` KHÔNG gửi kèm
     * `reasoning_effort` thì mọi lượt gọi chạm trần 35s và trả `AI_TIMEOUT` —
     * người dùng thấy "Chưa thấy dấu hiệu rủi ro" cho một tin nhắn giả danh công
     * an rõ ràng. Bản 2.5 trước đây không nhận tham số này nên code cố ý bỏ
     * trống; bản 3.x thì nhận, và mặc định của nó là suy luận sâu.
     *
     * VÌ SAO HẠ MỨC LÀ ĐÚNG CHỨ KHÔNG PHẢI ĐÁNH ĐỔI (§4.2): tầng AI CHỈ BẬT CỜ,
     * bộ luật mới quyết mức. Trích tín hiệu là việc PHÂN LOẠI CÓ BẰNG CHỨNG —
     * nó không cần hàng nghìn token suy luận, và mỗi giây suy luận là một giây
     * người đang bị thúc trên điện thoại phải chờ.
     *
     * Số đo cũ trên gateway, cùng lời nhắc: mặc định 23,5s · 1.796 token ra —
     * `low` 6,7s · 427 token ra, và recall còn TĂNG (62,5% → 71,9%).
     *
     * ⚠️ ĐỪNG "vá" bằng cách nâng LLM_TIMEOUT_MS. Chờ lâu hơn không làm kết quả
     * đúng hơn, chỉ làm bác đứng chờ lâu hơn giữa lúc kẻ lừa đảo đang thúc.
     */
    /**
     * ⚠️ `none`, KHÔNG PHẢI `low` — ĐO ĐƯỢC QUA BỐN VÒNG 18/8/2026.
     *
     * Chuỗi triệu chứng, tất cả đều hiện ra trên màn hình y hệt nhau
     * ("Chưa thấy dấu hiệu rủi ro" cho một tin nhắn giả danh công an rõ ràng):
     *
     *   1. không gửi reasoning_effort  → AI_TIMEOUT   (chạm trần 35s)
     *   2. low + max_tokens 1500       → content RỖNG (thinking ăn hết ngân sách)
     *   3. low + max_tokens 4000       → AI_TIMEOUT   (nghĩ lâu hơn)
     *   4. none                        → ✅
     *
     * Ba lần đầu là cùng một nguyên nhân gốc: phần suy nghĩ vừa tốn token vừa
     * tốn thời gian, mà việc ở đây KHÔNG CẦN suy nghĩ. §4.2 — tầng AI chỉ bật
     * cờ, bộ luật mới quyết mức; trích tín hiệu là việc QUAN SÁT CÓ BẰNG CHỨNG.
     *
     * Và tắt suy luận không phải đánh đổi: đo trên gateway cho thấy hạ mức làm
     * recall TĂNG (62,5% → 71,9%), vì model nghĩ nhiều lại tự vấn rồi bỏ bớt
     * tín hiệu nó đã nhìn thấy.
     *
     * Đè bằng `LLM_REASONING_EFFORT` nếu nhà cung cấp đổi cách hiểu tham số.
     */
    /**
     * ⚠️ `none` BỊ GEMINI TỪ CHỐI: 400 INVALID_ARGUMENT (đo 18/8/2026).
     * Nhà cung cấp này chỉ nhận low/medium/high. Không tắt hẳn suy luận được,
     * nên phải nới thời gian chờ thay vì cắt phần suy nghĩ — xem `timeout` bên
     * dưới.
     */
    mucSuyLuan = env.LLM_REASONING_EFFORT || 'low';
    noiChay = 'gemini';
  }

  /**
   * ⚠️⚠️ MÔ HÌNH CÓ NHÌN ĐƯỢC ẢNH KHÔNG — HỎI TRƯỚC KHI GỬI, ĐỪNG GỬI RỒI ĐOÁN.
   *
   * `llm-extractor.js` gửi ảnh dạng `image_url`. Mô hình CHỈ ĐỌC CHỮ
   * (`qwen2.5:7b`, `llama3.1:8b`…) nhận khối đó rồi lặng lẽ bỏ qua phần ảnh —
   * không báo lỗi, không nói gì. Nhưng `unreadableInputFloor()` thấy có trường
   * `anh` nên vẫn khai `daKiem: ['anh_ocr']`, tức MÀN HÌNH NÓI "đã đọc chữ trong
   * ảnh" về một tấm ảnh chưa ai nhìn.
   *
   * Đó đúng là dạng lỗi §4.3, và nó nguy hiểm hơn bình thường vì chỉ xuất hiện
   * khi đổi sang mô hình cục bộ — mọi test chạy bằng văn bản đều xanh.
   *
   * Nên mặc định của đường cục bộ là KHÔNG có thị giác. Muốn bật thì phải khai
   * rõ `LLM_CUC_BO_CO_THI_GIAC=1`, và chỉ khai khi mô hình thật sự là bản vision
   * (`qwen2.5vl`, `gemma3`, `llama3.2-vision`, `minicpm-v`…).
   *
   * Gateway và Gemini đều dùng mô hình đa phương thức nên mặc định là có.
   */
  const coThiGiac = noiChay === 'gemini'
    ? env.LLM_KHONG_CO_THI_GIAC !== '1'
    : noiChay === 'gateway'
      ? (env.LLM_KHONG_CO_THI_GIAC !== '1' && coThiGiacTheoTen(model, env))
      : env.LLM_CUC_BO_CO_THI_GIAC === '1';

  // Xem `HO_VUA_NGHI_VUA_TRA_LOI`: tắt thì phải tắt cả `reasoning_effort`, nếu không
  // phần nghĩ bật lại và lượt gọi từ 2,5s vọt lên 30s.
  const tatSuyNghi = nenTatSuyNghi(model, env);
  if (tatSuyNghi) mucSuyLuan = undefined;

  return {
    tatSuyNghi,
    base,
    key,
    model: model || 'claude-sonnet-5',
    mucSuyLuan,
    noiChay,
    coThiGiac,
    laCucBo: noiChay === 'tren_may_nguoi_dung' || noiChay === 'tren_may_chu_tu_van_hanh',
    /**
     * ⚠️ GEMINI CẦN NHIỀU THỜI GIAN HƠN, VÀ KHÔNG CÓ CÁCH NÀO CẮT.
     *
     * Đo 18/8/2026, cùng một lời nhắc, cùng một tin nhắn:
     *   không gửi reasoning_effort → chạm trần 35s
     *   low + max_tokens 1500      → xong trong 35s nhưng content RỖNG
     *                                (thinking ăn hết ngân sách token)
     *   low + max_tokens 4000      → chạm trần 35s
     *   none                       → 400 INVALID_ARGUMENT, không nhận
     *
     * Model này bắt buộc suy nghĩ, và phần suy nghĩ vừa tốn token vừa tốn giây.
     * Ngân sách phải đủ cho CẢ phần nghĩ LẪN phần trả lời, nên trần thời gian
     * cũng phải nới theo.
     *
     * ⚠️ ĐÂY LÀ CÁI GIÁ CỦA ĐƯỜNG ĐÁM MÂY, và là một lý do nữa để đường cục bộ
     * tồn tại: mô hình chạy trên GPU của chính mình không có phần "suy nghĩ" ép
     * buộc nào cả. Bác đang bị thúc trên điện thoại không chờ nổi 60 giây —
     * `/api/analyze/so-bo` trả kết quả tầng luật dưới 50ms chính là để đỡ chỗ này.
     */
    timeout: Number(env.LLM_TIMEOUT_MS)
      || (noiChay === 'gemini' ? 90_000 : TIMEOUT_MAC_DINH),
    daCauHinh: Boolean(base && key),
  };
}

/** @returns {string} nội dung thô của lượt trả lời. Ném LoiNhaCungCap nếu hỏng. */
/**
 * ══════════ CHUỖI ĐƯỜNG AI — CHÍNH RỒI DỰ PHÒNG ══════════
 *
 * `layCauHinh` chọn ĐÚNG MỘT đường. Hàm này dựng cả DANH SÁCH, theo thứ tự thử.
 *
 * ⚠️ THỨ TỰ XẾP THEO SỐ ĐO, KHÔNG THEO CẢM TÍNH (đo 19/8/2026, 10 tình huống):
 *
 *   gateway gpt-5.4     5,3s · đuôi  7,4s · bắt 5/5 · oan 0/5   ← chính
 *   qwen2.5:7b cục bộ   2,4s · đuôi 10,4s · bắt 4/5 · oan 0/5   ← dự phòng 1
 *   gemini-3.6-flash   28,8s · đuôi 48,2s · bắt 5/5 · oan 0/5   ← dự phòng 2
 *
 * ⚠️ QWEN ĐỨNG TRƯỚC GEMINI DÙ BẮT ÍT HƠN MỘT CA. Nó nhanh hơn Gemini 12 lần
 * và không báo oan lần nào. Khi đường chính đã chết, thứ người dùng cần là một
 * câu trả lời trong vài giây, không phải câu trả lời hoàn hảo sau gần một phút
 * — lúc đó bác đang bị thúc chuyển tiền.
 *
 * ⚠️ QWEN BỎ SÓT CA "việc nhẹ lương cao" (viết không dấu, không giả danh ai).
 * Đó đúng là ca mà tầng AI sinh ra để xử lý, nên qwen KHÔNG được làm đường
 * chính — chỉ làm lưới đỡ khi không còn gì khác.
 *
 * ⚠️ MỖI ĐƯỜNG MỘT TIMEOUT RIÊNG. Thử tuần tự với timeout dài là cộng dồn:
 * gateway chết (35s) + Gemini chậm (35s) = bác nhìn màn chờ 70 giây. Đường dự
 * phòng cục bộ để 12s là đủ — nó ở trong mạng LAN, đo được 2,4s; quá 12s nghĩa
 * là máy đã tắt hoặc Tailscale rớt, và chờ thêm không giúp gì.
 */
function layCacDuong(env = process.env) {
  const ds = [];
  const chinh = layCauHinh(env);
  if (chinh.daCauHinh) ds.push(chinh);

  /*
   * ═════ GATEWAY THỨ HAI — CÙNG HẠNG VỚI ĐƯỜNG CHÍNH, KHÁC NHÀ CUNG CẤP ═════
   *
   * Vì sao cần: ngày 20/8/2026 gateway chính **ngừng hồi đáp hoàn toàn**. Đo sạch,
   * không có gì chạy song song: 35,44 · 35,44 · 35,45 · 35,50 · 39,36 giây — sáu
   * lần dừng đúng ở trần chờ, AI chạy 1/5 lượt. Cùng lúc đó khoá Gemini dưới
   * đây trả **429 hết hạn mức**. Cả chuỗi không còn đường nào sống.
   *
   * Một nhà cung cấp chết là chuyện bình thường. Chuỗi chỉ có một gateway thì
   * ngày nó chết, tầng AI của app cũng chết theo.
   *
   * ⚠️ `noiChay` VẪN LÀ `gateway`, KHÔNG ĐẶT TÊN KHÁC CHO SANG (§11).
   * Nội dung của bác vẫn rời khỏi máy đi sang một bên thứ ba — đường thứ hai
   * không làm điều đó khác đi, nên màn hình phải nói y hệt.
   *
   * ⚠️ TRẦN CHỜ RIÊNG (`LLM_TIMEOUT_MS2`). Xem bài học ở đường cuối bên dưới:
   * thừa trần chặt của đường chính là hỏng cả hai đường cùng một lúc.
   */
  const base2 = env.LLM_API_BASE2;
  const key2 = env.LLM_API_KEY2;
  if (base2 && key2 && !ds.some((d) => d.base === base2)) {
    const model2 = env.RISK_LLM_MODEL2 || env.LLM_MODEL2;
    const tat2 = nenTatSuyNghi(model2, env);
    ds.push({
      daCauHinh: true,
      base: base2,
      key: key2,
      model: model2,
      tatSuyNghi: tat2,
      mucSuyLuan: tat2 ? undefined : (env.LLM_REASONING_EFFORT2 || env.LLM_REASONING_EFFORT || 'low'),
      noiChay: 'gateway',
      // Cùng luật với đường chính — xem `TEN_MO_HINH_CO_THI_GIAC`. Đường thứ hai
      // cũng là gateway, nên nó nói dối được y hệt nếu để mặc định là có.
      coThiGiac: env.LLM_KHONG_CO_THI_GIAC2 !== '1' && coThiGiacTheoTen(model2, env),
      timeout: Number(env.LLM_TIMEOUT_MS2) || TIMEOUT_MAC_DINH,
      laDuPhong: true,
    });
  }

  /*
   * Dự phòng cục bộ: chỉ dựng khi người vận hành khai địa chỉ. Không tự đoán
   * `127.0.0.1:11434` — đoán sai thì mỗi lượt hỏng lại tốn thêm một timeout
   * cho một máy chủ không tồn tại.
   */
  const duBase = env.LLM_DU_PHONG_BASE;
  if (duBase && !ds.some((d) => d.base === duBase)) {
    ds.push({
      daCauHinh: true,
      base: duBase,
      key: env.LLM_DU_PHONG_KEY || 'khong-can-khoa',
      model: env.LLM_DU_PHONG_MODEL || MODEL_CUC_BO_MAC_DINH,
      mucSuyLuan: undefined,          // mô hình nhỏ không có phần suy luận
      tatSuyNghi: nenTatSuyNghi(env.LLM_DU_PHONG_MODEL || MODEL_CUC_BO_MAC_DINH, env),
      noiChay: env.LLM_DU_PHONG_TREN_MAY_NGUOI_DUNG === '1'
        ? 'tren_may_nguoi_dung' : 'tren_may_chu_tu_van_hanh',
      coThiGiac: env.LLM_DU_PHONG_CO_THI_GIAC === '1',
      timeout: Number(env.LLM_DU_PHONG_TIMEOUT_MS) || 12_000,
      laDuPhong: true,
    });
  }

  /*
   * Dự phòng Gemini: chỉ khi đường chính KHÔNG phải Gemini (tránh thử lại đúng
   * nhà cung cấp vừa chết) và có khoá riêng.
   */
  /*
   * ═════ NHIỀU KHOÁ GEMINI — MỖI KHOÁ MỘT ĐƯỜNG, CÓ NGẮT RIÊNG (27/11/2026) ═════
   *
   * `GEMINI_API_KEY` + `GOOGLE_AI_STUDIO_KEY_1..5` (cùng một nhà cung cấp). Khoá này
   * hết hạn mức thì khoá kia còn chạy. Mỗi khoá là một đường riêng để `ghiHong`
   * (khoá = base::model) không ngắt cả năm khoá vì một khoá. Thứ tự: khoá chính trước.
   */
  const tuChuoi = (s) => (typeof s === 'string' ? s.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean) : []);
  const dong = Object.keys(env)
    .filter((t) => /^(?:GOOGLE_AI_STUDIO_KEY|GEMINI_API_KEY)_\d+$/.test(t))
    .sort((a, b) => Number(a.match(/\d+$/)?.[0] || 0) - Number(b.match(/\d+$/)?.[0] || 0))
    .flatMap((t) => tuChuoi(env[t]));
  const khoaGemini = [...new Set([
    ...tuChuoi(env.GEMINI_API_KEY),
    ...tuChuoi(env.GEMINI_API_KEYS),
    ...dong,
  ])];
  khoaGemini.forEach((key, i) => {
    if (ds.some((d) => d.noiChay === 'gemini' && d.key === key)) return;
    ds.push(duongGemini(env, key, i));
  });

  /*
   * ═════ GEMINI ĐỨNG TRƯỚC CỔNG TRUNG GIAN (30/12/2026, chủ dự án chọn) ═════
   * Cổng chính hết hạn mức và mô hình ở đó không đọc được ảnh. Mô hình chạy tại chỗ thì vẫn
   * đứng đầu: đổi thứ tự không được tự ý đưa nội dung ra khỏi máy.
   */
  if (env.AI_UU_TIEN === 'gateway' || chinh.laCucBo) return ds;
  const gemini = ds.filter((d) => d.noiChay === 'gemini');
  const khac = ds.filter((d) => d.noiChay !== 'gemini');
  if (gemini.length === 0 || khac.length === 0) return ds;
  return [
    ...gemini.map((d) => ({ ...d, laDuPhong: false, timeout: Number(env.GEMINI_TIMEOUT_MS) || TIMEOUT_GEMINI_TRUOC })),
    ...khac.map((d) => ({ ...d, laDuPhong: true })),
  ];
}

/**
 * ĐƯỜNG GEMINI NHANH, đứng ngay trước các đường Gemini thường và CHỈ cho tin chữ (28/12/2026).
 *
 * Đo bằng đúng lời nhắc của app: `gemini-3.6-flash` có lượt chạm trần 28 giây, `gemini-3.5-flash-lite` 1–5 giây.
 * Hạn mức miễn phí tính riêng từng model, nên thêm đường này không ăn vào lượt của đường cũ.
 * `coThiGiac: false` là cố ý: chưa đo bản nhẹ đọc ảnh, nên ảnh vẫn đi model cũ (§4.3).
 * `GEMINI_MODEL_NHANH=tat` để tắt. Đã đặt `GEMINI_MODEL` thì theo lựa chọn đó, trừ khi đặt cả hai.
 */
const TIMEOUT_DUONG_NHANH = 8_000;
/** Đo 72 lượt 28/12/2026: giữa 1,3 giây, 95% dưới 2,4 giây. Quá mốc này coi như kẹt: gọi thêm khoá kế, ai xong trước thì lấy. */
const CHAY_DUA_SAU_MS = 2_500;

function chuoiDuong(env = process.env) {
  const goc = layCacDuong(env);
  // Đã đặt `GEMINI_MODEL` thì chỉ dùng model đó.
  const chot = env.GEMINI_MODEL ? [] : goc.filter((d) => d.noiChay === 'gemini' && d.model !== MODEL_GEMINI_CHOT)
    .map((d) => ({ ...d, model: MODEL_GEMINI_CHOT, laDuPhong: true, timeout: Number(env.GEMINI_TIMEOUT_MS) || TIMEOUT_DU_PHONG_CUOI }));
  const duong = [...goc, ...chot];
  const model = env.GEMINI_MODEL_NHANH || (env.GEMINI_MODEL ? 'tat' : 'gemini-3.5-flash-lite');
  const dau = duong.findIndex((d) => d.noiChay === 'gemini');
  if (dau < 0 || model === 'tat') return duong;
  const nhanh = goc.filter((d) => d.noiChay === 'gemini' && d.model !== model)
    .map((d) => ({ ...d, model, nhanh: true, coThiGiac: false, timeout: Math.min(d.timeout, TIMEOUT_DUONG_NHANH) }));
  return [...duong.slice(0, dau), ...nhanh, ...duong.slice(dau)];
}

function duongGemini(env, key, i) {
  return {
      daCauHinh: true,
      base: GEMINI_BASE,
      key,
      nhanKhoa: `gemini#${i}`,
      model: env.GEMINI_MODEL || MODEL_GEMINI,
      mucSuyLuan: env.LLM_REASONING_EFFORT || 'low',
      noiChay: 'gemini',
      coThiGiac: env.LLM_KHONG_CO_THI_GIAC !== '1',
      /*
       * ⚠️ ĐƯỜNG DỰ PHÒNG KHÔNG ĐƯỢC THỪA TRẦN CHỜ CỦA ĐƯỜNG CHÍNH.
       *
       * Trước 20/8/2026 dòng này đọc `LLM_TIMEOUT_MS` — cùng biến với đường
       * chính. Nghe thì gọn, nhưng nó phá đúng công dụng của dự phòng:
       *
       * Đo trên bản chạy thật với `LLM_TIMEOUT_MS=20000` — trần đặt để cắt
       * gateway lúc nó treo. Nhưng nó cắt luôn Gemini, mà Gemini đo được
       * trung vị ~28,8s. Kết quả: gateway hỏng (20s) → Gemini cũng bị bỏ (20s)
       * → `aiDaChay: false` sau 37 giây chờ. Bác chờ lâu HƠN trước khi sửa, và
       * còn MẤT luôn tầng AI — tệ cả hai đầu.
       *
       * Trần của đường chính là câu "bỏ sớm để còn kịp thử đường khác".
       * Đường cuối cùng thì không còn đường nào để kịp nữa — nó cần ngân sách
       * của riêng nó. Đặt `GEMINI_TIMEOUT_MS` nếu muốn đổi.
       */
      timeout: Number(env.GEMINI_TIMEOUT_MS) || TIMEOUT_DU_PHONG_CUOI,
      laDuPhong: true,
  };
}

/**
 * Gọi AI, thử lần lượt các đường cho tới khi có câu trả lời.
 *
 * ⚠️ TRẢ VỀ CẢ ĐƯỜNG ĐÃ DÙNG, KHÔNG CHỈ NỘI DUNG — §11.
 *
 * Màn kết quả nói với bác "AI chạy ở đâu". Nếu đường chính chết và app rơi
 * xuống qwen trên máy chủ tự vận hành, mà giao diện vẫn khai tên đường chính,
 * thì đó là lời khai sai về đúng thứ bác cần biết để quyết định có gõ nội dung
 * nhạy cảm vào hay không.
 */
/**
 * ══════════ CẦU DAO: ĐƯỜNG ĐÃ CHẾT THÌ ĐỪNG XẾP HÀNG CHỜ NÓ MÃI ══════════
 *
 * Đo trên bản chạy thật 20/8/2026: gateway chính ngừng hồi đáp hoàn toàn — sáu
 * lượt liên tiếp dừng đúng ở trần chờ 35 giây. Không có cầu dao thì **mọi lượt
 * hỏi AI của mọi người đều trả đủ 35 giây đó**, mãi mãi, cho tới khi có người
 * vào sửa cấu hình. Bác đang bị thúc chuyển tiền không chờ nổi 35 giây để
 * biết một nhà cung cấp ở đâu đó đang hỏng.
 *
 * Một nhà cung cấp chết là chuyện bình thường, không phải sự cố hiếm. Đây là
 * sự bền bỉ của mã, không phải chuyện của cấu hình.
 *
 * ⚠️ CHỈ NGẮT VÌ LỖI CỦA ĐƯỜNG, KHÔNG NGẮT VÌ LỖI CỦA LỜI NHẮC.
 * `AI_SCHEMA_INVALID` là lỗi của mình — đổi nhà cung cấp không chữa được, và
 * đếm nó vào cầu dao là tự cắt hết đường của mình vì một lỗi mình tự gây ra.
 *
 * ⚠️ KHÔNG BAO GIỜ Bỏ QUA ĐƯỜNG CUỐI CÙNG CÒN LẠI. Thà chờ lâu mà có câu trả
 * lời, còn hơn trả về "không có AI" trong khi đường đó có thể đã sống lại.
 * Cầu dao là để đi nhanh tới đường sống, không phải để từ chối phục vụ.
 */
const SO_LAN_HONG_THI_NGAT = 3;
const NGAT_TRONG_MS = 5 * 60_000;

/**
 * HẾT LƯỢT THEO NGÀY — THÊM 23/12/2026. Khoá Gemini miễn phí chỉ có 20 lượt/ngày; hết rồi thì 5 phút sau
 * vẫn hết. Google nói rõ tên hạn mức (`...PerDay...`) và giờ chờ, nhưng cả hai nằm SAU 300 ký tự đầu, nên
 * phải đọc từ thân lỗi đầy đủ. Quá nhịp theo phút thì không tính ở đây.
 * @returns {number|undefined} số mili giây nên để đường này nghỉ
 */
const NGHI_NGAY_TOI_DA_MS = 24 * 60 * 60_000;
function thoiGianNghi(status, than) {
  if (status !== 429 || !/PerDay/.test(than)) return undefined;
  const m = than.match(/retry in (?:(\d+)h)?(?:(\d+)m)?(\d+(?:\.\d+)?)s/i);
  if (!m) return 60 * 60_000;
  const giay = (Number(m[1]) || 0) * 3600 + (Number(m[2]) || 0) * 60 + Number(m[3]);
  return Math.min(Math.ceil(giay * 1000), NGHI_NGAY_TOI_DA_MS);
}

/** khoá = base + model. Một model hỏng không nên làm tội model khác cùng gateway. */
const soHong = new Map();

function khoaDuong(c) { return `${c.base}::${c.model}${c.nhanKhoa ? `::${c.nhanKhoa}` : ''}`; }

function dangNgat(c, bayGio) {
  const t = soHong.get(khoaDuong(c));
  return Boolean(t && t.ngatToi > bayGio);
}

/**
 * ══════ HẾT TIỀN / HẾT HẠN MỨC PHẢI KÊU LÊN — THÊM 23/12/2026 ══════
 *
 * Ngày 23/12/2026 gateway chính trả 403 `insufficient_user_quota` (số dư âm) và cả năm
 * khoá Gemini trả 429 hết hạn mức. App vẫn "chạy": mọi lượt lặng lẽ rơi về rule-only,
 * còn lỗi duy nhất đọc được là của đường CUỐI, che mất lỗi của đường chính.
 * Đo cùng ngày trên 85 tin lừa của bộ mù: chỉ luật bắt 37, có AI bắt 76. Nên ví cạn
 * là hỏng nặng, không phải chuyện nhỏ.
 *
 * Phần này chỉ GHI NHỚ kết quả lượt gọi thật gần nhất của từng đường để `/api/suc-khoe`
 * nói ra; không tự gọi thêm lượt nào. Không giữ khoá, địa chỉ, số dư hay nội dung.
 */
const trangThai = new Map();

function lyDoHong(e) {
  if (!(e instanceof LoiNhaCungCap)) return 'KHONG_RO';
  const chu = String(e.providerMessage || '');
  if (e.providerStatus === 402 || e.ma === 'AI_KEY_EXPIRED'
    || ([403, 429].includes(e.providerStatus) && /quota|balance|billing|credit|余额|额度/i.test(chu))) return 'HET_HAN_MUC';
  if (e.providerStatus === 401 || e.providerStatus === 403) return 'KHOA_BI_TU_CHOI';
  if (e.providerStatus === 429) return 'QUA_TAN_SUAT';
  if (e.providerStatus) return `HTTP_${e.providerStatus}`;
  return e.ma;
}

function ghiHong(c, bayGio, loi) {
  const k = khoaDuong(c);
  const t = soHong.get(k) || { lan: 0, ngatToi: 0 };
  const lyDo = loi ? lyDoHong(loi) : null;
  t.lan += 1;
  // Ví cạn thì lượt sau cũng cạn: ngắt ngay, không bắt hai bác tiếp theo chờ thử lại.
  if (t.lan >= SO_LAN_HONG_THI_NGAT || lyDo === 'HET_HAN_MUC') { t.ngatToi = bayGio + NGAT_TRONG_MS; t.lan = 0; }
  if (loi?.nghiMs) t.ngatToi = Math.max(t.ngatToi, bayGio + loi.nghiMs);
  soHong.set(k, t);
  if (!lyDo) return;
  if (trangThai.get(k)?.lyDo !== lyDo) console.error(`[ai] đường ${c.nhanKhoa || c.noiChay} (${c.model}) hỏng: ${lyDo}`);
  trangThai.set(k, { chay: false, lyDo, luc: bayGio });
}

function ghiChay(c) {
  const k = khoaDuong(c);
  soHong.delete(k);
  trangThai.set(k, { chay: true, lyDo: null, luc: Date.now() });
}

/**
 * Tóm tắt cho `/api/suc-khoe`. `chay: null` = chưa gọi lượt nào từ lúc khởi động —
 * KHÔNG được đọc thành "đang chạy tốt" (§4.3).
 */
function tomTatDuong(env = process.env) {
  const duong = chuoiDuong(env).map((c, i) => {
    const t = trangThai.get(khoaDuong(c));
    const nghi = soHong.get(khoaDuong(c))?.ngatToi;
    return { ten: `${i}:${c.noiChay}`, model: c.model, chay: t ? t.chay : null, lyDo: t?.lyDo ?? null, luc: t ? new Date(t.luc).toISOString() : null, nghiToi: nghi > Date.now() ? new Date(nghi).toISOString() : null };
  });
  return { duong, hetDuong: duong.length > 0 && duong.every((d) => d.chay === false) };
}

/** Cho test dọn trạng thái giữa các ca — không dùng trong mã chạy thật. */
function xoaCauDao() { soHong.clear(); trangThai.clear(); }

/**
 * Bỏ những đường đang ngắt — nhưng nếu ngắt hết thì trả lại cả danh sách.
 *
 * ⚠️ "Không còn đường nào" phải là sự thật ĐO ĐƯỢC Ở LƯỢT NÀY, không phải
 * kết luận suy ra từ vài phút trước. Trả về `aiDaChay: false` trong khi chưa thử
 * đường nào là khai không đúng về việc đã kiểm tới đâu — §4.3.
 *
 * Hàm thuần để test được mà không cần mạng.
 */
/*
 * ══════ MÔ HÌNH NÀO THẬT SỰ NHÌN ĐƯỢC ẢNH ══════
 *
 * Đo được 20/8/2026 trên bản chạy thật (`glm-5.2` qua gateway). Cùng một
 * nội dung giả danh công an, gửi hai kiểu:
 *   dạng CHỮ → NGHI_NGỜ, maLyDo=[MAN_FEAR_THREAT, ID_AUTHORITY_IMPERSONATION]
 *   dạng ẢNH → CHƯA_THẤY, maLyDo=[], daKiem=['anh_ocr']
 *
 * `daKiem: ['anh_ocr']` là lời khai ĐÃ ĐỌC ẢNH về một tấm ảnh chưa ai nhìn.
 * Đó đúng là §4.3: "không kiểm được" bị trình bày thành "đã kiểm, không
 * thấy gì". Người dùng báo đúng triệu chứng: "cho ảnh có tin nhắn dấu hiệu
 * lừa đảo vẫn ghi là chưa thấy dấu hiệu rủi ro".
 *
 * Nguyên nhân: gateway nhận khối `image_url` rồi LẶNG LẼ BỎQUA nó khi mô hình
 * chỉ đọc chữ. Không báo lỗi, không cảnh báo — trả về 200 với danh sách rỗng,
 * trông y hệt một tấm ảnh sạch.
 *
 * ⚠️ MẶC ĐỊNH ĐỔI CHIỀU: TRƯỚC ĐÂY "gateway ⇒ có thị giác", GIỜ LÀ
 * "chỉ khi TÊN MÔ HÌNH là bản vision". Hai hướng đoán sai KHÔNG cùng giá:
 *   đoán thừa thị giác ⇒ NÓI DỐI người dùng rằng đã đọc ảnh
 *   đoán thiếu thị giác ⇒ chuyển sang Gemini, chậm hơn vài giây
 * Nên mặc định phải là KHÔNG, và phải biết chắc mới khai CÓ.
 *
 * ⚠️ `glm-5.2` KHÁC `glm-4.5v`. Bản vision của họ GLM có hậu tố `v`; bỏ sót
 * chữ `v` đó là toàn bộ gốc của lỗi này.
 *
 * ⚠️ CÓ CỬA THOÁT. `LLM_CO_THI_GIAC=1` để người vận hành khai tay khi dùng một
 * mô hình vision mới chưa có trong danh sách — đừng bắt họ sửa mã nguồn.
 */
const TEN_MO_HINH_CO_THI_GIAC = /(gpt-4o|gpt-4\.1|gpt-5|(^|[^a-z])o[34]([^a-z]|$)|claude|gemini|llava|pixtral|internvl|minicpm-v|gemma-?3|molmo|idefics|kosmos|florence)|(^|[-_.])vl([-_.]|$)|[0-9]vl?([-_.]|$)|vision/i;

function coThiGiacTheoTen(model, env) {
  if (env && env.LLM_CO_THI_GIAC === '1') return true;
  if (!model || typeof model !== 'string') return false;
  return TEN_MO_HINH_CO_THI_GIAC.test(model);
}

/*
 * Lọc chuỗi xuống những đường THẬT SỰ nhìn được ảnh.
 *
 * ⚠️ KHÔNG CÒN ĐƯỜNG NÀO THÌ TRẢ RỖNG, không âm thầm dùng đường mù. Gọi
 * một mô hình chỉ-đọc-chữ rồi nhận danh sách rỗng chính là cái bẫy vừa gỡ.
 * Rỗng ⇒ tầng trên khai `khong_doc_duoc_anh` (§4.3).
 */
function locDuongThiGiac(duong) {
  return (duong || []).filter((d) => d.coThiGiac);
}

function locDuongConSong(duong, bayGio) {
  const conSong = duong.filter((c) => !dangNgat(c, bayGio));
  return conSong.length > 0 ? conSong : duong;
}

const CON_LAI_TOI_THIEU_MS = 1500;           // dưới mức này không lượt nào kịp trả lời
const CAT_NGAN_KHONG_TINH_LOI_MS = 15_000;

async function goiChatCoDuPhong(messages, opts = {}) {
  // `opts.duong`: bộ đo chỉ định đúng một đường, để số đo không lẫn câu trả lời của đường dự phòng (§11).
  const duong = opts.duong ? [opts.duong] : chuoiDuong(opts.env);
  if (duong.length === 0) throw new LoiNhaCungCap('AI_NOT_CONFIGURED');

  const bayGio = Date.now();
  /*
   * Bỏ qua những đường đang ngắt — nhưng nếu ngắt hết thì dùng lại cả danh sách.
   * "Không còn đường nào" phải là sự thật đo được ở lượt này, không phải kết luận
   * suy ra từ vài phút trước.
   */
  let thuTu = locDuongConSong(duong, bayGio);

  /*
   * Lượt này có ảnh ⇒ chỉ đi đường nhìn được ảnh. Xem `coThiGiacTheoTen`.
   * Hết đường thì ném `AI_KHONG_CO_THI_GIAC` để tầng trên khai thật, chứ
   * không rơi về một đường mù rồi báo "không thấy dấu hiệu".
   */
  if (opts.canThiGiac) {
    const nhinDuoc = locDuongThiGiac(thuTu);
    if (nhinDuoc.length === 0) {
      const eh = new LoiNhaCungCap('AI_KHONG_CO_THI_GIAC',
        'Không có đường nào nhìn được ảnh trong lượt này.');
      throw eh;
    }
    thuTu = nhinDuoc;
  }

  let loiCuoi;
  let geminiTreo = 0;
  for (let i = 0; i < thuTu.length; i += 1) {
    const c = thuTu[i];
    // Còn đường khác nhà cung cấp phía sau thì đừng thử tiếp khoá Gemini khi chúng đang treo.
    if (c.noiChay === 'gemini' && geminiTreo >= SO_GEMINI_TREO_THI_DOI
      && thuTu.slice(i).some((d) => d.noiChay !== 'gemini')) continue;
    /*
     * TRẦN CHỜ CHUNG (`opts.hanChot`, 23/12/2026). Trần của từng đường cộng lại dài hơn nhiều so với lúc app
     * còn chờ; gọi tiếp sau đó chỉ tốn lượt cho một câu trả lời không ai đọc.
     */
    let duongGoi = c;
    let biCat = false;
    if (opts.hanChot) {
      const con = opts.hanChot - Date.now();
      if (con < CON_LAI_TOI_THIEU_MS) break;
      if (con < c.timeout) { duongGoi = { ...c, timeout: con }; biCat = con < CAT_NGAN_KHONG_TINH_LOI_MS; }
    }
    try {
      const ke = c.nhanh && thuTu[i + 1]?.nhanh ? thuTu[i + 1] : null;
      if (!ke) {
        const noiDung = await goiMotDuong(messages, duongGoi, opts);
        ghiChay(c);
        return { noiDung, cauHinh: c };
      }
      const dau = goiMotDuong(messages, duongGoi, opts).then((noiDung) => { ghiChay(c); return { noiDung, cauHinh: c }; });
      let dongHo;
      const som = await Promise.race([dau, new Promise((r) => { dongHo = setTimeout(() => r(null), CHAY_DUA_SAU_MS); })]).finally(() => clearTimeout(dongHo));
      if (som) return som;
      i += 1;
      const con = opts.hanChot ? opts.hanChot - Date.now() : Infinity;
      const phu = goiMotDuong(messages, { ...ke, timeout: Math.min(ke.timeout, con) }, opts)
        .then((noiDung) => { ghiChay(ke); return { noiDung, cauHinh: ke }; }, (e) => { if (e.ma !== 'AI_TIMEOUT') ghiHong(ke, bayGio, e); throw e; });
      // Cả hai cùng hỏng thì ném lỗi của khoá đầu, để phần dưới ghi sổ như mọi đường khác.
      return await Promise.any([dau, phu]).catch(() => dau);
    } catch (e) {
      loiCuoi = e;
      if (c.noiChay === 'gemini' && e.ma === 'AI_TIMEOUT') geminiTreo += 1;
      /*
       * ⚠️ KHÔNG THỬ ĐƯỜNG SAU KHI LỖI LÀ DO LỜI NHẮC, KHÔNG PHẢI DO ĐƯỜNG.
       * Nội dung quá dài hay lược đồ sai thì đường nào cũng hỏng y hệt — thử
       * tiếp chỉ tốn thêm thời gian của một người đang chờ.
       */
      if (e instanceof LoiNhaCungCap && e.ma === 'AI_SCHEMA_INVALID') throw e;
      // Bị cắt vì giờ chung sắp hết thì chưa biết đường đó hỏng hay không.
      if (!(biCat && e.ma === 'AI_TIMEOUT')) ghiHong(c, bayGio, e);
    }
  }
  throw loiCuoi || new LoiNhaCungCap('AI_TIMEOUT');
}

/** Gọi ĐÚNG MỘT đường đã cho. Phần dựng chuỗi nằm ở `goiChatCoDuPhong`. */
async function goiMotDuong(messages, cauHinh, opts = {}) {
  const huy = new AbortController();
  const dongHo = setTimeout(() => huy.abort(), cauHinh.timeout);

  let res;
  try {
    res = await fetch(`${cauHinh.base}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${cauHinh.key}`,
      },
      body: JSON.stringify({
        model: cauHinh.model,
        messages,
        temperature: 0,
        /**
         * ⚠️ KHAI BÁO KHÔNG-STREAM CHO RÕ. KHÔNG GỬI ≠ GỬI `false`.
         *
         * Đo 4/9/2026 trên một gateway openai-compatible chạy ở
         * `localhost:20128`, gom 155 model từ 8 nhà cung cấp: không gửi trường
         * này thì nó trả `content-type: text/event-stream` cho MỌI model.
         * `res.json()` ở dưới ném lỗi → `AI_SCHEMA_INVALID` → `aiDaChay:
         * false` → rơi hết về tầng luật. Cùng lượt gọi đó, thêm `stream: false`
         * thì trả `application/json`.
         *
         * Đo được, cùng một model, cùng một lời nhắc, chỉ khác trường này:
         *   không gửi   `kr/claude-sonnet-4.5`  AI_SCHEMA_INVALID  0 tín hiệu
         *   stream:false `kr/claude-sonnet-4.5`  aiDaChay: true     7 tín hiệu
         *
         * ⚠️ ĐÂY LÀ DẠNG HỎNG NGUY HIỂM NHẤT (§4.3): ca giả danh công an VẪN ra
         * `CAO` vì tầng luật tự bắt được, nên nhìn từ ngoài giống hệt lúc chạy
         * đúng. Chỉ `aiDaChay: false` tố cáo. Còn mẫu nào tầng luật bỏ sót —
         * đo được 127/217 mẫu CAO tiếng Việt trong `eval/dataset` — thì im
         * lặng ra "Chưa thấy dấu hiệu rủi ro".
         *
         * `false` là mặc định của chuẩn OpenAI, nên gửi tường minh không đổi
         * hành vi của gateway nào đang chạy đúng.
         */
        stream: false,
        /**
         * ⚠️ TOKEN SUY NGHĨ ĂN CHUNG NGÂN SÁCH VỚI CÂU TRẢ LỜI.
         *
         * Đo 18/8/2026 trên bản công khai: `gemini-3.6-flash` với
         * `max_tokens: 1500` trả về `content` RỖNG — model tiêu hết ngân sách cho
         * phần suy nghĩ, không còn chỗ viết JSON. Nhìn từ ngoài là
         * `AI_SCHEMA_INVALID`, dễ tưởng lời nhắc sai, trong khi lời nhắc không
         * liên quan gì.
         *
         * Đây là nguyên nhân thứ BA của cùng một triệu chứng "app không phát hiện
         * gì", sau tên model đã ngừng cấp và timeout. Cả ba đều hiện ra giống hệt
         * nhau trên màn hình người dùng — đó là lý do `/api/suc-khoe` phải nói
         * được chúng khác nhau.
         */
        max_tokens: opts.maxTokens || (cauHinh.noiChay === 'gemini' ? 4000 : 1500),
        /**
         * ⚠️ CHỈ ÉP JSON VỚI NHÀ CUNG CẤP CHẮC CHẮN HIỂU THAM SỐ NÀY.
         * Gateway cũ KHÔNG ép được `response_format` (xem chú thích ở
         * `parseJsonLoose`), và gửi tham số lạ cho nó thì cả lượt gọi trả 400 —
         * đổi một lỗi im lặng lấy một lỗi ồn ào hơn nhưng vẫn là lỗi.
         */
        ...(cauHinh.noiChay === 'gemini' ? { response_format: { type: 'json_object' } } : {}),
        // `tat` = không gửi tham số, để gateway tự quyết như trước.
        ...(cauHinh.tatSuyNghi ? { enable_thinking: false } : {}),
        ...(cauHinh.mucSuyLuan && cauHinh.mucSuyLuan !== 'tat'
          ? { reasoning_effort: cauHinh.mucSuyLuan } : {}),
      }),
      signal: huy.signal,
    });
  } catch (e) {
    throw new LoiNhaCungCap(e.name === 'AbortError' ? 'AI_TIMEOUT' : 'AI_NETWORK', { cause: e });
  } finally {
    clearTimeout(dongHo);
  }

  if (!res.ok) {
    // Giữ nguyên nhân gốc: 402 "Insufficient balance" phải đọc ra được ở log.
    const chiTiet = await res.text().catch(() => '');
    throw new LoiNhaCungCap('AI_PROVIDER_ERROR', {
      providerStatus: res.status,
      providerMessage: chiTiet.slice(0, 300),
      nghiMs: thoiGianNghi(res.status, chiTiet),
    });
  }

  const data = await res.json().catch((e) => {
    throw new LoiNhaCungCap('AI_SCHEMA_INVALID', { cause: e });
  });

  const noiDung = data?.choices?.[0]?.message?.content;
  if (typeof noiDung !== 'string') {
    throw new LoiNhaCungCap('AI_SCHEMA_INVALID', {
      providerMessage: 'choices[0].message.content không phải chuỗi',
    });
  }

  /**
   * ⚠️ §6.7 LẦN THỨ BA, CẢI TRANG KIỂU MỚI.
   *
   * Gateway hết hạn khoá trả về HTTP 200 kèm một câu THÔNG BÁO DỊCH VỤ nằm đúng
   * chỗ của nội dung trả lời:
   *   "[Key Expired] 密钥已过期 / 额度耗尽，请新购后重新运行一次配置命令…"
   *
   * Không có mã lỗi nào. Tầng trên đọc thành AI_SCHEMA_INVALID và trông y hệt
   * lỗi định dạng của model — đúng cái bẫy §6.7 mô tả: "nhà cung cấp hết tiền
   * hỏng GIỐNG HỆT hỏng do mã".
   *
   * Nên nhận diện nó thành mã RIÊNG. Sai một chẩn đoán ở đây là mất hàng giờ đi
   * sửa lời nhắc trong khi thứ hỏng là cái ví.
   */
  if (laThongBaoDichVu(noiDung)) {
    throw new LoiNhaCungCap('AI_KEY_EXPIRED', {
      providerStatus: res.status,
      providerMessage: noiDung.slice(0, 200),
    });
  }
  return noiDung;
}

module.exports = {
  goiChat: goiChatCoDuPhong, goiMotDuong, layCauHinh, layCacDuong, chuoiDuong, nenTatSuyNghi, xoaCauDao, locDuongConSong, locDuongThiGiac, coThiGiacTheoTen, ghiHong, ghiChay,
  tomTatDuong, lyDoHong,
  LoiNhaCungCap, TIMEOUT_MAC_DINH,
  laThongBaoDichVu, MAU_THONG_BAO_DICH_VU,
};
