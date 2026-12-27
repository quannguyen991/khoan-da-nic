/**
 * ═════════ BỘ SINH MÃ QR THUẦN TYPESCRIPT (ISO-18004 BYTE MODE, EC LEVEL L) ═════════
 * Không cần cài thư viện ngoài; đủ sinh mã QR VietQR (EMVCo) và link dài tới ~190 byte UTF-8.
 */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255] ?? 0;
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[(GF_LOG[a] ?? 0) + (GF_LOG[b] ?? 0)] ?? 0;
}

function rsGeneratorPoly(ecCount: number): number[] {
  let poly = [1];
  for (let i = 0; i < ecCount; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const root = GF_EXP[i] ?? 1;
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j] ?? 0;
      next[j + 1] ^= gfMul(poly[j] ?? 0, root);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEc(data: number[], ecCount: number): number[] {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Array(ecCount).fill(0);
  for (const b of data) {
    const factor = b ^ (res[0] ?? 0);
    res.shift();
    res.push(0);
    for (let i = 0; i < ecCount; i++) {
      res[i] ^= gfMul(gen[i + 1] ?? 0, factor);
    }
  }
  return res;
}

interface QrVersionSpec {
  ver: number;
  size: number;
  dataCap: number; // total data codewords at Level L
  blocks: number;
  ecPerBlock: number;
  align: number[];
}

const VERSIONS_L: QrVersionSpec[] = [
  { ver: 1, size: 21, dataCap: 19, blocks: 1, ecPerBlock: 7, align: [] },
  { ver: 2, size: 25, dataCap: 34, blocks: 1, ecPerBlock: 10, align: [6, 18] },
  { ver: 3, size: 29, dataCap: 55, blocks: 1, ecPerBlock: 15, align: [6, 22] },
  { ver: 4, size: 33, dataCap: 80, blocks: 1, ecPerBlock: 20, align: [6, 26] },
  { ver: 5, size: 37, dataCap: 108, blocks: 1, ecPerBlock: 26, align: [6, 30] },
  { ver: 6, size: 41, dataCap: 136, blocks: 2, ecPerBlock: 18, align: [6, 34] },
  { ver: 7, size: 45, dataCap: 156, blocks: 2, ecPerBlock: 20, align: [6, 22, 38] },
  { ver: 8, size: 49, dataCap: 194, blocks: 2, ecPerBlock: 24, align: [6, 24, 42] },
];

// BCH format strings cho Error Correction Level L (01) và mask 0..7, đã XOR với 0x5412
const FORMAT_INFO_L = [
  0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976,
];

// BCH version info 18-bit cho các phiên bản >= 7
const VERSION_INFO: Record<number, number> = {
  7: 0x07c94,
  8: 0x085bc,
};

export function taoMaTranQr(noiDung: string): { size: number; modules: boolean[][] } | null {
  const bytes = Array.from(new TextEncoder().encode(noiDung));
  // 2 byte header (4-bit mode 0100 + 8-bit length + 4-bit terminator) -> cần dataCap >= bytes.length + 2
  const spec = VERSIONS_L.find((v) => v.dataCap >= bytes.length + 2);
  if (!spec) return null;
  const payload = bytes;

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4); // Byte mode
  pushBits(payload.length, 8);
  for (const b of payload) pushBits(b, 8);
  const totalDataBits = spec.dataCap * 8;
  pushBits(0, Math.min(4, totalDataBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (bits.length < totalDataBits) {
    pushBits(padBytes[padIdx % 2] ?? 0xec, 8);
    padIdx++;
  }

  const dataBytes: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | (bits[i + j] ?? 0);
    dataBytes.push(byte);
  }

  const blockSize = Math.floor(spec.dataCap / spec.blocks);
  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  for (let b = 0; b < spec.blocks; b++) {
    const part = dataBytes.slice(b * blockSize, (b + 1) * blockSize);
    dataBlocks.push(part);
    ecBlocks.push(rsComputeEc(part, spec.ecPerBlock));
  }

  const allCodewords: number[] = [];
  for (let i = 0; i < blockSize; i++) {
    for (let b = 0; b < spec.blocks; b++) allCodewords.push(dataBlocks[b]?.[i] ?? 0);
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) allCodewords.push(ecBlocks[b]?.[i] ?? 0);
  }

  const size = spec.size;
  const grid: (boolean | null)[][] = Array.from({ length: size }, () => Array(size).fill(null));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const setFixed = (r: number, c: number, v: boolean) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    grid[r]![c] = v;
    reserved[r]![c] = true;
  };

  const placeFinder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r;
        const cc = c0 + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const inside = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const black = inside && (
          r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)
        );
        setFixed(rr, cc, black);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFixed(6, i, i % 2 === 0);
    setFixed(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  // ⚠️ Chỉ bỏ ba góc có ô định vị. Từ cỡ 7, ô canh ở hàng/cột 6 PHẢI đè lên đường nhịp; bản trước
  // bỏ qua mọi ô "đã dùng" nên mã dài trên ~134 byte vẽ ra không máy nào đọc được (27/12/2026).
  const cuoi = spec.align[spec.align.length - 1];
  for (const ar of spec.align) {
    for (const ac of spec.align) {
      if ((ar === 6 && ac === 6) || (ar === 6 && ac === cuoi) || (ar === cuoi && ac === 6)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const black = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setFixed(ar + dr, ac + dc, black);
        }
      }
    }
  }

  // Dark module
  setFixed(size - 8, 8, true);

  // Reserve format info areas
  for (let i = 0; i < 9; i++) {
    if (!reserved[8]?.[i]) { reserved[8]![i] = true; grid[8]![i] = false; }
    if (!reserved[i]?.[8]) { reserved[i]![8] = true; grid[i]![8] = false; }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8]![size - 1 - i] = true;
    grid[8]![size - 1 - i] = false;
    if (i < 7) {
      reserved[size - 1 - i]![8] = true;
      grid[size - 1 - i]![8] = false;
    }
  }

  // Version info areas (ver >= 7)
  const vInfo = VERSION_INFO[spec.ver];
  if (vInfo !== undefined) {
    for (let i = 0; i < 18; i++) {
      const bit = ((vInfo >> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = i % 3;
      setFixed(a, size - 11 + b, bit);
      setFixed(size - 11 + b, a, bit);
    }
  }

  // Place data bits in zig-zag
  const bitStream: boolean[] = [];
  for (const cw of allCodewords) {
    for (let i = 7; i >= 0; i--) bitStream.push(((cw >> i) & 1) === 1);
  }
  let bitIdx = 0;
  let dir = -1;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    let row = dir === -1 ? size - 1 : 0;
    while (row >= 0 && row < size) {
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!reserved[row]?.[c]) {
          grid[row]![c] = bitIdx < bitStream.length ? (bitStream[bitIdx++] ?? false) : false;
        }
      }
      row += dir;
    }
    dir *= -1;
  }

  // Evaluate masks 0..7
  let bestModules: boolean[][] | null = null;
  let bestPenalty = Infinity;

  const maskFn = (mask: number, r: number, c: number) => {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  };

  for (let mask = 0; mask < 8; mask++) {
    const m: boolean[][] = grid.map((row, r) =>
      row.map((val, c) => (reserved[r]?.[c] ? Boolean(val) : Boolean(val) !== maskFn(mask, r, c))),
    );
    const fmt = FORMAT_INFO_L[mask] ?? 0;
    // Copy 1: top-left (bits 14..9 horizontal, 8..7 corner, 6..0 vertical)
    for (let i = 0; i < 6; i++) {
      m[8]![i] = ((fmt >> (14 - i)) & 1) === 1;
      m[5 - i]![8] = ((fmt >> (5 - i)) & 1) === 1;
    }
    m[8]![7] = ((fmt >> 8) & 1) === 1;
    m[8]![8] = ((fmt >> 7) & 1) === 1;
    m[7]![8] = ((fmt >> 6) & 1) === 1;
    // Copy 2: bottom-left vertical (bits 14..8) & top-right horizontal (bits 7..0)
    for (let i = 0; i < 7; i++) {
      m[size - 1 - i]![8] = ((fmt >> (14 - i)) & 1) === 1;
    }
    for (let i = 0; i < 8; i++) {
      m[8]![size - 8 + i] = ((fmt >> (7 - i)) & 1) === 1;
    }

    // Simple N1 + N3 penalty check
    let pen = 0;
    for (let r = 0; r < size; r++) {
      let run = 1;
      for (let c = 1; c < size; c++) {
        if (m[r]![c] === m[r]![c - 1]) {
          run++;
          if (run === 5) pen += 3;
          else if (run > 5) pen += 1;
        } else run = 1;
      }
    }
    for (let c = 0; c < size; c++) {
      let run = 1;
      for (let r = 1; r < size; r++) {
        if (m[r]![c] === m[r - 1]![c]) {
          run++;
          if (run === 5) pen += 3;
          else if (run > 5) pen += 1;
        } else run = 1;
      }
    }
    if (pen < bestPenalty) {
      bestPenalty = pen;
      bestModules = m;
    }
  }

  return { size, modules: bestModules! };
}

export function veQrRaCanvas(canvas: HTMLCanvasElement, noiDung: string, pixelSize = 240): string | null {
  const matrix = taoMaTranQr(noiDung);
  if (!matrix) return null;
  const { size, modules } = matrix;
  const quiet = 4;
  const total = size + quiet * 2;
  const cell = Math.max(4, Math.floor(pixelSize / total));
  const dim = total * cell;
  canvas.width = dim;
  canvas.height = dim;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, dim, dim);
  ctx.fillStyle = '#000000';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r]?.[c]) {
        ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
      }
    }
  }
  return canvas.toDataURL('image/png');
}
