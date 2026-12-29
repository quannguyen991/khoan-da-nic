/**
 * CÀI KHOAN ĐÃ VÀO MÁY TỪ BẢN WEB (test: test/cai-vao-may.test.js).
 * Trình duyệt chỉ mời một lần lúc nạp trang, nên phải giữ lời mời từ sớm (main.tsx) để bác bấm khi cần.
 * Máy không mời (iPhone, đã cài rồi, APK) thì không có nút nào hiện ra.
 */
type LoiMoi = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let loiMoi: LoiMoi | null = null;
const nguoiNghe = new Set<() => void>();
const doi = (x: LoiMoi | null) => { loiMoi = x; nguoiNghe.forEach((f) => f()); };

export function ngheLoiMoiCai(w: EventTarget): void {
  w.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); doi(e as LoiMoi); });
  w.addEventListener('appinstalled', () => doi(null));
}

export const coTheCai = (): boolean => loiMoi !== null;

export function theoDoiCai(f: () => void): () => void {
  nguoiNghe.add(f);
  return () => { nguoiNghe.delete(f); };
}

/** Mở hộp cài của trình duyệt. `true` chỉ khi người dùng bấm đồng ý trong hộp đó. */
export async function caiVaoMay(): Promise<boolean> {
  const x = loiMoi;
  if (!x) return false;
  doi(null);
  try {
    await x.prompt();
    return (await x.userChoice).outcome === 'accepted';
  } catch {
    return false;
  }
}
