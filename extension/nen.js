/**
 * TRÌNH CHẠY NỀN — nạp luật động và nhận đúng một lệnh "vẫn vào trang này".
 *
 * ⚠️ KHÔNG GỌI MẠNG. Không đọc lịch sử, không ghi lại trang nào đã mở. Trình duyệt tự so luật;
 * tiện ích chỉ biết địa chỉ khi trang cảnh báo của chính nó được mở ra.
 */
importScripts('dnr-du-lieu.js');

const TRANG = chrome.runtime.getURL('canh-bao.html');

/** Mọi luật động đều cùng một kiểu: mở trang chính ⇒ sang trang cảnh báo, mang theo địa chỉ gốc sau dấu #. */
async function napLuat() {
  const { mien, bieuThuc } = globalThis.KD_DNR;
  const luat = (id, dk) => ({
    id, priority: 1,
    action: { type: 'redirect', redirect: { regexSubstitution: `${TRANG}#\\0` } },
    // Tên miền luôn được trình duyệt viết thường, nên so phân biệt hoa thường cho luật nhẹ đi một nửa.
    condition: { resourceTypes: ['main_frame'], isUrlFilterCaseSensitive: true, ...dk },
  });
  // Chrome từ chối CẢ LÔ nếu một biểu thức quá 2 KB, nên hỏi trước và bỏ riêng cái không được nhận.
  const nhan = await Promise.all(bieuThuc.map((regex) => chrome.declarativeNetRequest.isRegexSupported({ regex, isCaseSensitive: true, requireCapturing: true })));
  const moi = [
    luat(1, { requestDomains: mien, regexFilter: '^https?://.*' }),
    ...bieuThuc.map((r, i) => luat(i + 2, { regexFilter: r })).filter((_, i) => nhan[i].isSupported),
  ];
  const cu = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: cu.map((r) => r.id), addRules: moi });
}
chrome.runtime.onInstalled.addListener(() => { void napLuat(); });

/** §4.6 — Lối ra. Cho qua đúng một tên miền, tới khi đóng trình duyệt (luật phiên, không ghi xuống đĩa). */
async function choQua(url) {
  const u = new URL(url);
  if (!/^https?:$/.test(u.protocol)) return false;
  const co = await chrome.declarativeNetRequest.getSessionRules();
  await chrome.declarativeNetRequest.updateSessionRules({
    addRules: [{
      id: Math.max(0, ...co.map((r) => r.id)) + 1, priority: 10, action: { type: 'allow' },
      condition: { requestDomains: [u.hostname], resourceTypes: ['main_frame'] },
    }],
  });
  return true;
}

chrome.runtime.onMessage.addListener((tin, nguoiGui, traLoi) => {
  // Chỉ trang cảnh báo của chính tiện ích được ra lệnh này; content script chạy trong trang lạ thì không.
  if (nguoiGui.id !== chrome.runtime.id || !nguoiGui.url?.startsWith(TRANG)) return false;
  if (tin?.loai !== 'van_vao') return false;
  choQua(String(tin.url)).then(traLoi, () => traLoi(false));
  return true;
});

/**
 * KHUNG CHẠY MÔ HÌNH NGOÀI MÀN HÌNH. Chưa mô hình nào được đóng gói, nên hiện luôn trả
 * `sanSang: false` và không tự mở trang nào. Xem điều kiện trong offscreen.js.
 */
async function moKhungMoHinh() {
  if (await chrome.offscreen.hasDocument()) return;
  await chrome.offscreen.createDocument({
    url: 'offscreen.html', reasons: ['WORKERS'], justification: 'Chạy mô hình đọc chữ ngay trong máy, không gửi nội dung đi đâu.',
  });
}
globalThis.KD_NEN = { napLuat, choQua, moKhungMoHinh };
