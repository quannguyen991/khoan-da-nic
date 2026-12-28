"use strict";
/**
 * KÍNH LỎNG KHÔNG ĐƯỢC ĂN MẤT ĐỘ ĐỌC (src/kinh.css, 27/12/2026).
 *
 * Kính trong mờ nên nền dưới chữ thay đổi theo chỗ nó nằm. Test tính ở điểm TỐI NHẤT của nền,
 * đọc thẳng số trong CSS chứ không chép lại, để ai hạ độ đục của thẻ là đỏ ngay.
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const GOC = path.join(__dirname, "..");
const doc = (p) => fs.readFileSync(path.join(GOC, p), "utf8").replace(/\r\n/g, "\n");
const CSS = doc("src/kinh.css").replace(/\/\*[\s\S]*?\*\//g, "");
const INDEX = doc("src/index.css");

const hex = (h) => { const x = h.replace("#", ""); const y = x.length === 3 ? [...x].map((c) => c + c).join("") : x; return [0, 2, 4].map((i) => parseInt(y.slice(i, i + 2), 16)); };
const tron = (tren, a, duoi) => tren.map((v, i) => v * a + duoi[i] * (1 - a));
const sang = (c) => { const [r, g, b] = c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const tuongPhan = (a, b) => { const [x, y] = [sang(a), sang(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

/** Thân của luật có bộ chọn ĐÚNG bằng `ten` và có khai `thuocTinh`. */
function khai(ten, thuocTinh) {
  for (const m of CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!m[1].split(",").map((x) => x.trim()).includes(ten)) continue;
    const d = m[2].match(new RegExp("(?:^|[;\\s])" + thuocTinh + ":\\s*([^;]+);"));
    if (d) return d[1];
  }
  throw new Error(`không thấy ${thuocTinh} của ${ten}`);
}
const mauRgb = (s) => [...s.matchAll(/rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)/g)].map((m) => ({ c: [+m[1], +m[2], +m[3]], a: +m[4] }));
const mauHex = (s) => [...s.matchAll(/#[0-9a-f]{3,6}\b/gi)].map((m) => hex(m[0]));
/** Biến màu trong public/tokens.css khai bằng oklch — đổi sang sRGB theo công thức của Björn Ottosson. */
function bien(ten) {
  const m = doc("public/tokens.css").match(new RegExp(ten + ":\\s*oklch\\(([\\d.]+)% ([\\d.]+)\\s+([\\d.]+)\\)"));
  assert.ok(m, `thiếu ${ten}`);
  const L = m[1] / 100; const h = (m[3] * Math.PI) / 180; const a = m[2] * Math.cos(h); const b = m[2] * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const n = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * n + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * n - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * n + 1.707614701 * s]
    .map((v) => 255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
}

/** Nền tối nhất: mọi lớp màu chồng lên cùng một chỗ. Thực tế không bao giờ tối đến thế. */
const NEN = khai(".nen-kinh", "background");
const NEN_TOI = mauRgb(NEN).reduceRight((n, l) => tron(l.c, l.a, n), mauHex(NEN).at(-1));

test("chữ trên thẻ kính đạt 4.5:1 ở điểm tối nhất của nền", () => {
  const duc = Math.min(...mauRgb(khai(".kinh", "background")).map((x) => x.a));
  const the = tron([255, 255, 255], duc, NEN_TOI);
  for (const ten of ["--color-ink", "--color-ink-2", "--color-placeholder"]) {
    const k = tuongPhan(bien(ten), the);
    assert.ok(k >= 4.5, `${ten} trên .kinh: ${k.toFixed(2)}`);
  }
  for (const ten of ["--color-ink", "--color-ink-2"]) {
    const k = tuongPhan(bien(ten), NEN_TOI);
    assert.ok(k >= 4.5, `${ten} đặt thẳng trên nền: ${k.toFixed(2)}`);
  }
});

test("khối nổi và thanh điều hướng vẫn đọc được khi có thứ ĐEN trôi qua bên dưới", () => {
  const noi = mauRgb(khai(".kinh-noi", "background")).at(-1);
  assert.ok(tuongPhan(bien("--color-ink"), tron(noi.c, noi.a, [0, 0, 0])) >= 4.5);
  for (const l of mauRgb(khai(".thanh-duoi", "background"))) {
    const k = tuongPhan(bien("--color-ink"), tron(l.c, l.a, [0, 0, 0]));
    assert.ok(k >= 3, `biểu tượng thanh điều hướng: ${k.toFixed(2)}`);
  }
});

test("chữ trên mọi nút đạt 4.5:1 ở cả điểm sáng lẫn điểm tối của dải màu", () => {
  for (const ten of [".nut-tim", ".nut-do", ".nut-xanh", ".nut-lam"]) {
    const chu = khai(ten, "color");
    const c = chu.startsWith("var(") ? bien(chu.slice(4, -1)) : hex(chu);
    const dai = mauHex(khai(ten, "background"));
    assert.ok(dai.length >= 3, ten);
    for (const m of dai) { const k = tuongPhan(c, m); assert.ok(k >= 4.5, `${ten}: ${k.toFixed(2)}`); }
  }
  assert.ok(tuongPhan(hex(khai(".nut-trang", "color")), tron([255, 255, 255], 0.82, NEN_TOI)) >= 4.5);
});

test("viền nút phụ và ô nhập đạt 3:1 (WCAG 1.4.11) với mặt trắng bên trong", () => {
  for (const ten of [".nut-trang", ".o-nhap"]) {
    const k = tuongPhan(mauHex(khai(ten, "border"))[0], [255, 255, 255]);
    assert.ok(k >= 3, `${ten}: ${k.toFixed(2)}`);
  }
});

test("chỉ khối nổi mới làm mờ nền: cả danh sách thẻ cùng mờ thì máy rẻ giật", () => {
  for (const m of CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/backdrop-filter:\s*[^\sn]/.test(m[2])) continue;
    assert.strictEqual(m[1].trim(), ".kinh-noi");
  }
});

test("bác tắt trong suốt, hoặc máy không làm mờ được, thì kính thành mặt đặc", () => {
  assert.match(CSS, /prefers-reduced-transparency: reduce\)\s*\{\s*\.kinh, \.kinh-noi \{ background: #fff;/);
  assert.match(CSS, /@supports not \(/);
  assert.match(INDEX, /kinh\.css/);
});
