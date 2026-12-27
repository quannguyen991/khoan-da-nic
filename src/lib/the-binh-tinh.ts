/**
 * ═════ THẺ "THỬ BÌNH TĨNH 5 GIÂY" — phần luật, thêm 27/12/2026 ═════
 *
 * Người gọi video trông giống con cháu. App KHÔNG xem được màn hình cuộc gọi và
 * không xin quyền để xem. Thứ làm được là đưa cho bác một việc nhỏ để NHỜ NGƯỜI
 * KIA làm, rồi đưa bác về đúng một hành động: cúp máy, gọi lại số đã lưu.
 *
 * ⚠️ LÀM ĐƯỢC ĐỘNG TÁC KHÔNG PHẢI BẰNG CHỨNG LÀ NGƯỜI THẬT.
 * Nghiên cứu GOTCHA (arXiv 2210.06186) dùng thử thách kiểu này, và người chấm chỉ
 * đạt AUC 88,6% — tức vẫn nhầm. Phần mềm giả mặt cũng khá lên từng tháng. Nên
 * `loiKhuyen()` trả về CÙNG MỘT hành động ở mọi nhánh. Ai định thêm một nhánh
 * "có vẻ là người thật" thì đọc lại §4.3 trước.
 *
 * ⚠️ KHÔNG ĐỤNG VÀO MỨC RỦI RO (§4.2). Không gửi gì lên máy chủ.
 */

export type HuongQuay = 'trai' | 'phai';
export type DongTac = 'bop_ma' | 'gap_tai' | 'an_mui' | 'keo_moi';

export interface TheThuThach {
  huong: HuongQuay;
  dongTac: DongTac;
  soNgon: number;
}

/** Bác quan sát thấy gì. Không có lựa chọn nào tên là "người thật". */
export type QuanSat = 'ne_tranh' | 'lam_duoc' | 'khong_ro';

export const DONG_TAC: readonly DongTac[] = ['bop_ma', 'gap_tai', 'an_mui', 'keo_moi'];
export const SO_THE = 2 * DONG_TAC.length * 5;

/** Số nguyên đều trong [0, n) từ CSPRNG, loại phần dư để không lệch. */
function ngauNhien(n: number): number {
  const tran = Math.floor(0x100000000 / n) * n;
  const o = new Uint32Array(1);
  do { crypto.getRandomValues(o); } while (o[0]! >= tran);
  return o[0]! % n;
}

const tuChiSo = (i: number): TheThuThach => ({
  huong: i % 2 === 0 ? 'trai' : 'phai',
  dongTac: DONG_TAC[Math.floor(i / 2) % DONG_TAC.length]!,
  soNgon: Math.floor(i / (2 * DONG_TAC.length)) + 1,
});

const giong = (a: TheThuThach, b: TheThuThach) => a.huong === b.huong && a.dongTac === b.dongTac && a.soNgon === b.soNgon;

/**
 * Rút một thẻ. Kẻ gian không tập trước được vì không biết sẽ gặp thẻ nào.
 * "Đổi thẻ khác" phải ra thẻ KHÁC — bấm mà màn không đổi thì bác tưởng máy treo.
 */
export function rutThe(truoc?: TheThuThach | null): TheThuThach {
  let the = tuChiSo(ngauNhien(SO_THE));
  while (truoc && giong(the, truoc)) the = tuChiSo(ngauNhien(SO_THE));
  return the;
}

/** Mã câu nhận xét + hành động. Hành động KHÔNG phụ thuộc quan sát — đó là luật. */
export function loiKhuyen(q: QuanSat): { ma: string; hanhDong: 'cup_may_goi_lai' } {
  const ma = { ne_tranh: 'KQ_NE_TRANH', lam_duoc: 'KQ_LAM_DUOC', khong_ro: 'KQ_KHONG_RO' }[q];
  return { ma, hanhDong: 'cup_may_goi_lai' };
}
