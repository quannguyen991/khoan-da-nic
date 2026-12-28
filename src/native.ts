/**
 * CẦU NỐI TỚI HAI TÍNH NĂNG NATIVE CỦA BẢN APK.
 *
 * ⚠️ MỌI HÀM Ở ĐÂY PHẢI CHẠY ĐƯỢC KHI KHÔNG CÓ NATIVE.
 * Cùng một mã nguồn chạy ở ba nơi: trình duyệt trên máy tính, PWA cài trên điện
 * thoại, và APK. Chỉ APK có plugin. Nên mọi thứ đều trả về "không hỗ trợ" một
 * cách bình thường, KHÔNG ném lỗi, KHÔNG chặn đường kiểm tin nhắn (§6.7).
 *
 * ⚠️ §4.2 — TẦNG NÀY KHÔNG QUYẾT ĐỊNH GÌ VỀ RỦI RO.
 * Nó lấy nội dung thô rồi đưa sang `/api/analyze`. Không có chỗ nào ở đây chấm
 * điểm hay xếp mức. Thêm một dòng `if (noiDung.includes('OTP'))` là tạo đường
 * quyết định thứ hai — §12 cấm.
 */

// Chỉ dùng cho đường đọc to dự phòng (`/api/doc-to`) — bản APK phải gọi sang máy chủ thật.
import { docChonGiong } from './lib/giong-doc';
import type { DongChu } from './lib/kiem-anh';
import { api } from './api-goc';

/**
 * ⚠️ KHAI TẠI CHỖ, KHÔNG IMPORT — ba nhãn của §4.1.
 * Bản này không có `src/api.ts`; giữ nguyên ENUM để §HĐ luật 1 không bị phá:
 * backend không bao giờ trả chuỗi hiển thị, và tầng này không bao giờ so sánh
 * bằng chuỗi tiếng Việt. Chữ hiện ra nằm ở `catalog.ts`.
 */
type Nhan = 'CAO' | 'NGHI_NGO' | 'CHUA_THAY';

interface CauNoi {
  addListener(eventName: 'rescueGesture', listener: (data: { cuChi: string }) => void): Promise<{ remove(): Promise<void> }>;
  addListener(eventName: 'ngheImLang', listener: () => void): Promise<{ remove(): Promise<void> }>;
  trangThaiCuChiCuuGiu(): Promise<{ hoTro: boolean; dangBat: boolean; latMay: boolean; lacMay: boolean; dangLangNghe: boolean }>;
  datCuChiCuuGiu(o: { latMay?: boolean; lacMay?: boolean }): Promise<{ hoTro: boolean; dangBat: boolean; latMay: boolean; lacMay: boolean; dangLangNghe: boolean }>;
  batBongBong(): Promise<{ ket: string }>;
  tatBongBong(): Promise<void>;
  trangThaiBongBong(): Promise<{ dangChay: boolean; coQuyen: boolean }>;
  dayAppXuong(): Promise<void>;
  docTo(o: { chu: string; ngonNgu: string; giong?: string | null; tocDo?: number }): Promise<{ xong: boolean }>;
  dsGiongDoc(o: { ngonNgu: string }): Promise<{ ds: string[] }>;
  /** `coRung:false` khi máy không chỉnh được độ mạnh: khi đó Java KHÔNG rung gì cả. */
  rungTho(o: { bat: boolean }): Promise<{ coRung: boolean }>;
  dungDocTo(): Promise<void>;
  trangThaiQuyenDocThongBao(): Promise<{ daBat: boolean }>;
  moCaiDatDocThongBao(): Promise<void>;
  /**
   * Quyền POST_NOTIFICATIONS (Android 13+).
   * Trước API 33 thì luôn `daBat: true` — không có quyền này để hỏi.
   */
  trangThaiQuyenThongBao(): Promise<{ daBat: boolean }>;
  /** Mở Cài đặt thông báo của app — nơi người dùng tự bật quyền. */
  moCaiDatThongBao(): Promise<void>;
  layTinMoiNhat(): Promise<{
    co: boolean; tuApp?: string; noiDung?: string; trangThai?: string; luc?: number;
  }>;
  xoaTinDaBat(): Promise<void>;
  /**
   * Ứng dụng lạ vừa được cài. `installer === null` nghĩa là KHÔNG có trình cài
   * nào đứng tên — app được cài bằng tệp .apk tải tay, và đó là tín hiệu MẠNH
   * NHẤT chứ không phải một giá trị thiếu.
   */
  layAppMoi(): Promise<{
    danhSach: Array<{
      goi: string; tenHienThi: string | null; installer: string | null;
      laCapNhat: boolean; thoiDiem: number;
      quyenYeuCau?: string[]; docDuocQuyen?: boolean; coQuyenRuiRo?: boolean;
    }>;
  }>;
  trangThaiQuyenPopup(): Promise<{ daBat: boolean }>;
  moCaiDatPopup(): Promise<void>;
  hienPopup(o: { tieuDe: string; nutMo: string; nutOn: string }): Promise<{ ket: string }>;
  anPopup(): Promise<void>;
  /**
   * Heads-up notification khi mức CAO. Bấm vào → mở app vào màn Dừng 60s.
   * `daHien` phản ánh `getActiveNotifications()` — ROM chặn thì trả false.
   */
  hienCanhBaoHeadsUp(o: { tieuDe: string; noiDung: string }): Promise<{ daHien: boolean }>;
  anCanhBaoHeadsUp(): Promise<void>;
  /**
   * Lối tắt thường trực: bác đã chọn bật chưa, và nó có đang nằm trên thanh
   * thật không. Hai giá trị KHÁC NHAU — xem chú thích bên Java.
   */
  trangThaiThongBaoThuongTruc(): Promise<{ daChon: boolean; dangHien: boolean }>;
  napChuCuocGoi(o: {
    tieuDe: string; noiDung: string; nutMo: string; nutOn: string; phut?: number;
  }): Promise<void>;
  napChuKiemTraCon(o: {
    bat?: boolean; tieuDe: string; nutKiemTra: string; nutOn: string;
  }): Promise<void>;
  napBoLuatTang0(o: { json: string }): Promise<{ ok: boolean }>;
  napDeltaMienLua(o: { goi: string }): Promise<{ ok: boolean; lyDo: string }>;
  moCaiDatNfc(): Promise<{ daMo: boolean }>;
  henNhacTheoDoi72Gio(o: { batDau: number; tieuDe: string; noiDungJson: string }): Promise<{ soMocDaHen: number }>;
  huyNhacTheoDoi72Gio(): Promise<void>;
  trangThaiTheoDoiCuocGoi(): Promise<{ coQuyen: boolean; dangBat: boolean }>;
  datTheoDoiCuocGoi(o: { bat: boolean }): Promise<{ dangBat: boolean; maLoi?: string }>;
  /** Phần 4 (23/9/2026) — gọi thẳng một chạm; thiếu quyền thì mở bàn phím quay số. */
  /** Mở bảng chia sẻ của Android. Không biết bác chọn ai, có bấm gửi hay không. */
  moBangChiaSe(o: { chu: string }): Promise<void>;
  goiThang(o: { so: string }): Promise<{ cach: 'goi_thang' | 'mo_ban_phim' }>;
  xinQuyenGoiThang(): Promise<{ daCo: boolean }>;
  /** 3/10/2026 — nhắn SMS cho con khi thông báo đẩy không tới được. CHỈ GỬI, không đọc SMS. */
  trangThaiQuyenGuiSms(): Promise<{ daCo: boolean }>;
  xinQuyenGuiSms(): Promise<{ daCo: boolean }>;
  guiSms(o: { so: string; noiDung: string }): Promise<{ ketQua: 'da_gui' | 'loi_gui' | 'khong_xac_nhan' | 'khong_co_quyen' }>;
  /** Nhịp bảo vệ (23/9/2026): trao/thu hồi token cho dịch vụ nền báo về mỗi 6 giờ. */
  datNhipBaoVe(o: { bat: boolean; token?: string; duong?: string }): Promise<{ ok: boolean }>;
  trangThaiMay(): Promise<{
    docDuoc: boolean;
    dichVuTroNang: { goi: string; ten: string; nguonCai: string; ngayCai: number }[];
    goLoiUsb?: boolean;
    nhaPhatTrien?: boolean;
  }>;
  moCaiDatTroNang(): Promise<void>;
  moCaiDatNguonLa(): Promise<void>;
  moCaiDatMang(): Promise<void>;
  trangThaiBoNghe(): Promise<{ daCo: boolean; lyDo?: string; sdk?: number }>;
  moCaiDatGiongNoi(): Promise<void>;
  trangThaiBanPhimKhoanDa(): Promise<{ daBat: boolean }>;
  moCaiDatBanPhimKhoanDa(): Promise<void>;
  chonBanPhimKhoanDa(): Promise<void>;
  batDauNghe(o: { ngonNgu?: string }): Promise<{
    vanBan: string; doTinCayThapNhat: number; ghiAmFailed: boolean; maLoi?: string;
  }>;
  dungNghe(): Promise<void>;
  trangThaiAppTinNhanMacDinh(): Promise<{
    goiSmsMacDinh: string | null; daBatDocThongBao: boolean; daBatThongBaoHeThong: boolean; hoTroSmsQuaThongBao: boolean;
  }>;
  trangThaiQuyenUsageStats(): Promise<{ daBat: boolean }>;
  moCaiDatUsageStats(): Promise<void>;
  kiemTraNfc(): Promise<{ hoTro: boolean; dangBat: boolean }>;
  ocrAnh(o: { anh: string; boCuc?: boolean }): Promise<{
    boCuc?: string; docDuoc: boolean; vanBan: string; dangKiem: boolean; coTinHieuTien: boolean; maLoi?: string;
  }>;
  trangThaiVpnDns(): Promise<{ dangChay: boolean; daCapQuyen: boolean; soTenMienDaChan: number }>;
  batVpnDns(): Promise<{ dangChay: boolean; maLoi?: string }>;
  tatVpnDns(): Promise<{ dangChay: boolean }>;
  trangThaiLocCuocGoi(): Promise<{ hoTro: boolean; daBat: boolean }>;
  xinQuyenLocCuocGoi(): Promise<{ daBat: boolean; maLoi?: string }>;
  ganNhanSoDienThoai(o: { so: string; nhan: string }): Promise<{ ok: boolean }>;
  traCuuSoDienThoai(o: { so: string }): Promise<{ maNhan: string; nguon: string; canCanhBao: boolean }>;
  trangThaiCongKiemLink(): Promise<{ daDatMacDinh: boolean; goiMacDinh?: string | null }>;
  moCaiDatTrinhDuyetMacDinh(): Promise<{ daMo: boolean }>;
}

/**
 * ⚠️ MỌI LỆNH GỌI NATIVE PHẢI CÓ HẠN GIỜ — LỖI ĐÃ MẮC 16/8/2026.
 *
 * Màn ghi âm kẹt vĩnh viễn ở dòng "Đang xem máy bác có nghe được không…" trên
 * máy thật. Nguyên nhân gốc không quan trọng bằng bài học: cầu nối native là
 * một tiến trình KHÁC, và không có gì bảo đảm nó trả lời. Một `await` không
 * hạn giờ ở đây là một màn hình treo bên kia — không lỗi, không nhật ký, không
 * cách nào bác thoát ra ngoài việc gỡ ứng dụng.
 *
 * Hết giờ ⇒ trả về giá trị "không biết" đã định sẵn. §4.3: KHÔNG BIẾT phải nói
 * ra được, chứ không được biến thành một vòng quay bất tận.
 */
const HAN_GIO_MS = 2500;

function hanGio<T>(viec: Promise<T>, khiHetGio: T, ms = HAN_GIO_MS): Promise<T> {
  return new Promise<T>((xong) => {
    const h = setTimeout(() => xong(khiHetGio), ms);
    viec.then(
      (v) => { clearTimeout(h); xong(v); },
      () => { clearTimeout(h); xong(khiHetGio); },
    );
  });
}

/**
 * ⚠️ NHỚ LỜI HỨA, KHÔNG NHỚ CỜ.
 *
 * Bản trước đặt `daThu = true` NGAY khi vào hàm, rồi mới `await`. Lượt gọi thứ
 * hai trong lúc lượt đầu còn đang chạy sẽ thấy cờ đã bật và trả về `cau` — lúc
 * đó vẫn là `null`. Tức là màn nào gọi sớm sẽ nhận "máy không có native" một
 * cách sai, vĩnh viễn, vì cờ không bao giờ được đặt lại.
 */
let cauHua: Promise<KetCau> | null = null;

/**
 * ⚠️ "KHÔNG CÓ NATIVE" KHÁC "CẦU NỐI KHÔNG TRẢ LỜI" — §4.3 ở tầng thiết bị.
 *
 * Chạy trên trình duyệt thì ta BIẾT CHẮC không có bộ nghe trên máy, và nói câu
 * đó ra là trung thực. Cầu nối hết giờ thì ta KHÔNG BIẾT GÌ CẢ — nói "máy bác
 * không có bộ nghe" lúc đó là bịa, và bác mất đường nói dù máy nghe được.
 * Gộp hai ca này vào một `null` là đúng con bug §4.3 mô tả.
 */
type KetCau =
  | { co: true; cau: CauNoi }
  | { co: false; vi: 'khong_native' | 'het_gio' };

/**
 * Nạp plugin nếu đang chạy trong APK.
 *
 * ⚠️ Import động, và nuốt lỗi. Trình duyệt thường không có `@capacitor/core`
 * trong bundle chạy được — nhưng kể cả có thì `registerPlugin` cũng trả về một
 * proxy ném lỗi khi gọi. Nên phải thử gọi thật mới biết.
 */
function layCau(): Promise<KetCau> {
  if (!cauHua) cauHua = hanGio(doCau(), { co: false, vi: 'het_gio' }, HAN_GIO_MS * 2);
  return cauHua;
}

async function doCau(): Promise<KetCau> {
  let c: CauNoi;
  try {
    const { registerPlugin, Capacitor } = await import('@capacitor/core');
    if (!Capacitor?.isNativePlatform?.()) return { co: false, vi: 'khong_native' };
    c = registerPlugin<CauNoi>('KhoanDa');
  } catch {
    // Không nạp được `@capacitor/core` ⇒ chắc chắn không phải APK.
    return { co: false, vi: 'khong_native' };
  }
  // Gọi thử một lượt: `registerPlugin` không ném cho tới khi thật sự gọi.
  // Lượt thử này CŨNG phải có hạn giờ — nó chính là chỗ từng treo.
  const thu = await hanGio(
    c.trangThaiQuyenPopup().then(() => 'oke' as const),
    'het_gio' as const,
  );
  return thu === 'oke' ? { co: true, cau: c } : { co: false, vi: 'het_gio' };
}

/**
 * Dạng rút gọn cho các đường không cần phân biệt lý do.
 *
 * ══════════ ⚠️ VÌ SAO TRẢ VỀ MỘT CÁI HỘP, KHÔNG TRẢ THẲNG PLUGIN ══════════
 *
 * ĐO ĐƯỢC 19/8/2026 TRÊN MÁY ẢO ANDROID 14 — logcat:
 *     Error: "KhoanDa.then()" is not implemented on android
 *
 * Bản trước viết `return k.co ? k.cau : null` trong một `async function`, tức
 * trả THẲNG đối tượng plugin ra khỏi một Promise. Và đó là cái bẫy:
 *
 *  ① `registerPlugin()` của Capacitor trả về một **Proxy**, bắt MỌI truy cập
 *     thuộc tính và biến nó thành một lời gọi sang tầng native.
 *  ② JavaScript, khi resolve một Promise, kiểm tra giá trị có phải "thenable"
 *     không — bằng cách ĐỌC thuộc tính `.then`.
 *  ③ Proxy trả về một hàm cho `.then` (nó trả hàm cho mọi tên), nên JS tưởng
 *     đây là một Promise và GỌI `c.then(resolve, reject)`.
 *  ④ Tầng native không có method tên `then` ⇒ ném ⇒ Promise bị reject.
 *
 * Hệ quả: `cauHoacNull()` KHÔNG BAO GIỜ resolve được. Mọi hàm dựa vào nó —
 * popup đè màn hình, thông báo, đọc tin nhắn, nghe giọng nói — đều rơi vào
 * `catch` và trả về "không hỗ trợ".
 *
 * ⚠️ VÀ NÓ HỎNG THEO ĐÚNG KIỂU §4.3 CẢNH BÁO. Không có màn hình đỏ nào. App
 * đơn giản kết luận "máy bác không có tính năng này" — một câu KHÔNG ĐÚNG, và
 * đổ cho thiết bị đúng thứ mà mã nguồn làm hỏng. Suốt thời gian đó bản APK vẫn
 * cài được, vẫn mở được, vẫn kiểm được tin nhắn; chỉ riêng phần native thì im.
 *
 * ⚠️ ĐỪNG "DỌN GỌN" BẰNG CÁCH BỎ CÁI HỘP ĐI. Cái hộp `{ cau }` là thứ duy nhất
 * ngăn JS chạm vào `.then` của proxy. Trả thẳng plugin ra khỏi bất kỳ `async`
 * hay `.then()` nào cũng làm sống lại đúng con bug này.
 */
async function cauHoacNull(): Promise<{ cau: CauNoi } | null> {
  const k = await layCau();
  return k.co ? { cau: k.cau } : null;
}

export const laApk = async () => (await layCau()).co;

export type TrangThaiCuChiCuuGiu = {
  hoTro: boolean; dangBat: boolean; latMay: boolean; lacMay: boolean; dangLangNghe: boolean;
};

/** Cử chỉ chỉ được nghe khi APK đang ở tiền cảnh; trình duyệt trả về không hỗ trợ. */
export async function trangThaiCuChiCuuGiu(): Promise<TrangThaiCuChiCuuGiu | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.trangThaiCuChiCuuGiu !== 'function') return null;
  try { return await hanGio(c.trangThaiCuChiCuuGiu(), { hoTro: false, dangBat: false, latMay: false, lacMay: false, dangLangNghe: false }); }
  catch { return null; }
}

export async function datCuChiCuuGiu(o: { latMay?: boolean; lacMay?: boolean }): Promise<TrangThaiCuChiCuuGiu | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.datCuChiCuuGiu !== 'function') return null;
  try { return await hanGio(c.datCuChiCuuGiu(o), { hoTro: false, dangBat: false, latMay: false, lacMay: false, dangLangNghe: false }); }
  catch { return null; }
}

export async function ngheCuChiCuuGiu(onRescue: (data: { cuChi: string }) => void): Promise<() => void> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.addListener !== 'function') return () => {};
  try {
    const handle = await hanGio(c.addListener('rescueGesture', onRescue), { remove: async () => {} });
    return () => { void handle.remove().catch(() => {}); };
  } catch { return () => {}; }
}

/** Bác đang kể thì ngừng khoảng 4 giây (bộ nghe trên máy báo lên). Chỉ để HIỆN lời nhắc, không đọc to: micro đang mở. */
export async function ngheImLang(goi: () => void): Promise<() => void> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.addListener !== 'function') return () => {};
  try {
    const h = await hanGio(c.addListener('ngheImLang', goi), { remove: async () => {} });
    return () => { void h.remove().catch(() => {}); };
  } catch { return () => {}; }
}

/** Đọc câu Safe Exit bằng giọng máy sẵn có; chỉ âm thanh trên thiết bị. */
export async function docCauCuuGiu(chu: string): Promise<boolean> {
  const kq = await docTo(chu, 'vi-VN');
  return kq.ok;
}

// ═══════════ Đọc thông báo tin nhắn — §15.4 ═══════════

export type QuyenNative = 'da_bat' | 'chua_bat' | 'khong_ho_tro';

export async function quyenDocThongBao(): Promise<QuyenNative> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return 'khong_ho_tro';
  return (await c.trangThaiQuyenDocThongBao()).daBat ? 'da_bat' : 'chua_bat';
}

/** Mở màn Cài đặt hệ thống. Không có API nào tự cấp quyền này, và không nên có. */
export async function xinQuyenDocThongBao(): Promise<void> {
  (await cauHoacNull())?.cau.moCaiDatDocThongBao();
}

/**
 * ⚠️ 16/8/2026 — QUYỀN GỬI THÔNG BÁO (POST_NOTIFICATIONS).
 *
 * Tách riêng quyền đọc (`quyenDocThongBao`) vì đây là hai quyền khác nhau:
 *  - Đọc  → cần để lấy nội dung tin nhắn từ app khác.
 *  - Gửi  → cần để thông báo cố định + cảnh báo có thể hiện lên thanh trên.
 *
 * Thiếu quyền GỬI thì `ThongBaoThuongTruc.bat()` không ném gì cả — nó chỉ
 * im lặng không hiện. Đó chính là dạng §4.3 tệ nhất: báo là "bật được" trong
 * khi không bật được, và bác tin rằng có một lối tắt đang chờ lúc cần.
 *
 * Trước Android 13, `POST_NOTIFICATIONS` không tồn tại — `daBat` luôn `true`,
 * không có gì để kiểm. Tránh hỏi ở đó vì Capacitor sẽ trả DENIED vĩnh viễn.
 */
export async function quyenThongBao(): Promise<QuyenNative> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return 'khong_ho_tro';
  return (await c.trangThaiQuyenThongBao()).daBat ? 'da_bat' : 'chua_bat';
}

/** Mở màn Cài đặt thông báo của app để bác tự bật. */
export async function xinQuyenThongBao(): Promise<void> {
  (await cauHoacNull())?.cau.moCaiDatThongBao();
}

/**
 * Tin nhắn mới nhất bắt được.
 *
 * ⚠️ §4.3 — TRẢ VỀ CẢ `maChuaKiem`, KHÔNG CHỈ NỘI DUNG.
 * "Đọc được một phần" ≠ "đọc rồi, không thấy gì". Ba ca hỏng có ba mã riêng, và
 * `unreadableInputFloor()` bên backend đã có sẵn nhánh cho từng mã. Nuốt chúng
 * rồi chỉ trả chuỗi rỗng là đúng con bug §4.3 mô tả.
 */
export async function tinMoiNhat(): Promise<{
  co: boolean; noiDung: string; maChuaKiem: string | null;
} | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return null;

  const t = await c.layTinMoiNhat();
  if (!t.co) return { co: false, noiDung: '', maChuaKiem: null };

  // `doc_duoc` là ca duy nhất KHÔNG kèm mã chưa-kiểm.
  const maChuaKiem = t.trangThai && t.trangThai !== 'doc_duoc' ? t.trangThai : null;
  return { co: true, noiDung: t.noiDung || '', maChuaKiem };
}

export async function xoaTinDaBat(): Promise<void> {
  (await cauHoacNull())?.cau.xoaTinDaBat();
}

export interface AppVuaCai {
  goi: string;
  tenHienThi: string | null;
  installer: string | null;
  laCapNhat: boolean;
  thoiDiem: number;
  quyenYeuCau?: string[];
  docDuocQuyen?: boolean;
  coQuyenRuiRo?: boolean;
}

/**
 * Ứng dụng lạ vừa được cài — lấy và XOÁ bộ đệm bên native.
 *
 * ⚠️ TRẢ `null` KHI KHÔNG PHẢI BẢN APK, KHÔNG TRẢ MẢNG RỖNG.
 * Mảng rỗng có nghĩa "đã hỏi, không có app nào mới"; `null` có nghĩa "không hỏi
 * được, vì đây là trình duyệt". Hai thứ khác nhau, và §4.3 nói đúng chỗ này —
 * gộp chúng lại là để một "chưa kiểm được" đi ra ngoài dưới dạng "không có gì".
 *
 * ⚠️ KHÔNG QUYẾT ĐỊNH MỨC RỦI RO Ở ĐÂY. Đưa từng mục cho
 * `backend/src/detect/ung-dung-la.js` — bộ luật chỉ có một bản (§4.2).
 */
export async function appVuaCai(): Promise<AppVuaCai[] | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return null;
  try {
    const r = await c.layAppMoi();
    if (!Array.isArray(r?.danhSach)) return [];
    return r.danhSach.map((m) => ({
      goi: m.goi,
      tenHienThi: m.tenHienThi,
      installer: m.installer,
      laCapNhat: m.laCapNhat,
      thoiDiem: m.thoiDiem,
      ...(Array.isArray(m.quyenYeuCau) ? { quyenYeuCau: m.quyenYeuCau } : {}),
      ...(typeof m.docDuocQuyen === 'boolean' ? { docDuocQuyen: m.docDuocQuyen } : {}),
      ...(typeof m.coQuyenRuiRo === 'boolean' ? { coQuyenRuiRo: m.coQuyenRuiRo } : {}),
    }));
  } catch {
    /*
     * Bản APK cũ chưa có phương thức này ⇒ Capacitor ném "not implemented".
     * Trả `null` (không hỏi được) chứ KHÔNG trả `[]` (đã hỏi, không có gì).
     */
    return null;
  }
}

// ═══════════ Popup đè màn hình ═══════════

export async function quyenPopup(): Promise<QuyenNative> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return 'khong_ho_tro';
  return (await c.trangThaiQuyenPopup()).daBat ? 'da_bat' : 'chua_bat';
}

export async function xinQuyenPopup(): Promise<void> {
  (await cauHoacNull())?.cau.moCaiDatPopup();
}

/**
 * Hiện dải cảnh báo đè lên app đang dùng.
 *
 * ⚠️ CHỈ HIỆN KHI MỨC LÀ `CAO`. Đè lên màn hình của người ta là việc rất xâm
 * phạm; làm thế cho một kết quả `NGHI_NGO` là dạy người dùng bỏ qua nó, rồi lần
 * CAO thật họ cũng bỏ qua nốt.
 *
 * ⚠️ BA CHUỖI ĐỀU DO CHỖ GỌI TRA CATALOG i18n rồi truyền vào. Lớp native từ chối
 * hiện nếu thiếu chuỗi nào — §11: thà không hiện còn hơn hiện câu bịa.
 * `nutOn` là lối ra của §4.6, không được bỏ.
 */
export async function hienPopupCanhBao(p: {
  nhan: Nhan; tieuDe: string; nutMo: string; nutOn: string;
}): Promise<'hien' | 'chua_co_quyen' | 'thieu_chu' | 'rom_chan' | 'khong_phai_apk'> {
  if (p.nhan !== 'CAO') return 'thieu_chu';
  const c = (await cauHoacNull())?.cau;
  if (!c) return 'khong_phai_apk';
  try {
    const r = await c.hienPopup({ tieuDe: p.tieuDe, nutMo: p.nutMo, nutOn: p.nutOn });
    /*
     * ⚠️ ĐỪNG QUY MỌI THỨ VỀ true/false NỮA.
     * "ROM chặn" và "chưa có quyền" cần hai cách sửa khác hẳn nhau, và gộp
     * chúng thành `false` là vứt đúng thông tin duy nhất giúp sửa được —
     * đã trả giá ba vòng gỡ lỗi cho chuyện này.
     */
    const ket = (r?.ket as any) || 'rom_chan';
    if (typeof console !== 'undefined') console.info('[KhoanĐã] popup:', ket);
    return ket;
  } catch (e) {
    /*
     * §4.3 — lớp native ném thay vì trả mã (bản APK cũ, hoặc lỗi lúc gọi cầu).
     * App vẫn phải chạy (§6.7) — nhưng in nguyên nhân ra console để người sửa
     * máy giúp bác còn biết vì sao.
     */
    const ma = (e && (e as { ma?: string }).ma) || String(e);
    if (typeof console !== 'undefined') console.warn('[KhoanĐã] popup KHÔNG hiện được:', ma);
    return 'rom_chan';
  }
}

export async function anPopup(): Promise<void> {
  (await cauHoacNull())?.cau.anPopup();
}

/**
 * Heads-up notification khi mức CAO. Bấm vào mở app vào màn Dừng 60s.
 *
 * ⚠️ CHỈ HIỆN KHI MỨC LÀ `CAO`. Nghi ngờ thì heads-up cũng đè — dạy bác bỏ qua,
 * và lượt CAO thật cũng bị bỏ qua theo. Tầng gọi phải cờ chặn trước khi gọi.
 *
 * ⚠️ BA THỨ BẮT BUỘC ĐỂ TẦNG NÀY NÓI RA ĐƯỢC: ROM chặn, kênh bị hạ, quyền thu hồi.
 * Gộp ba ca thành một thì app vẫn "chạy được" nhưng bác tin rằng mình được cảnh
 * báo trong khi không — §4.3 dạng thiết bị.
 */
export async function hienCanhBaoHeadsUp(p: {
  tieuDe: string; noiDung: string;
}): Promise<boolean> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return false;
  try {
    const r = await hanGio(
      c.hienCanhBaoHeadsUp({ tieuDe: p.tieuDe, noiDung: p.noiDung }),
      { daHien: false } as { daHien: boolean },
    );
    return r.daHien;
  } catch {
    return false;
  }
}

export async function anCanhBaoHeadsUp(): Promise<void> {
  (await cauHoacNull())?.cau.anCanhBaoHeadsUp();
}

// ═══════════ Nghe giọng nói — nguồn đầu vào thứ sáu (§4.3) ═══════════

/**
 * Kết quả một lượt nghe. Hình dạng này KHỚP ĐÚNG thứ `unreadableInputFloor()`
 * bên backend chờ — đổi ở đây thì đổi cả hai đầu.
 *
 * ⚠️ `doTinCayThapNhat = -1` nghĩa là MÁY KHÔNG CHẤM ĐIỂM, không phải "điểm
 * thấp". Backend có nhánh riêng cho ca đó: thiếu số đo KHÁC đo rồi thấy tốt.
 * Đừng "làm gọn" bằng cách đổi thành 1.0 hay 0.
 */
export interface KetQuaNghe {
  vanBan: string;
  doTinCayThapNhat: number;
  ghiAmFailed: boolean;
  maLoi?: string;
}

/**
 * Máy có bộ nghe CHẠY TRÊN MÁY không? Không có ⇒ không nghe, không rơi về đám mây.
 *
 * Ba kết quả, không phải hai:
 *   `true`     — có, đo được
 *   `false`    — không có, đo được
 *   `'chua_ro'`— HỎI KHÔNG TRẢ LỜI (hết giờ, hoặc không có native)
 *
 * ⚠️ ĐỪNG GỘP `'chua_ro'` VÀO `false`. Đó đúng là §4.3 ở tầng thiết bị: "không
 * đo được" khác "đo rồi, không có". Gộp lại thì màn ghi âm sẽ khẳng định chắc
 * nịch "máy bác không có bộ nghe" trong khi thật ra chỉ là cầu nối chậm — và
 * bác mất luôn đường nói, dù máy hoàn toàn nghe được.
 */
export type CoBoNghe = boolean | 'chua_ro';

export async function coBoNghe(): Promise<CoBoNghe> {
  const k = await layCau();
  // Trình duyệt / PWA: BIẾT CHẮC không có bộ nghe trên máy. Nói ra được.
  if (k.co !== true) return k.vi === 'khong_native' ? false : 'chua_ro';
  return hanGio(
    k.cau.trangThaiBoNghe().then((r) => r.daCo as CoBoNghe),
    'chua_ro' as CoBoNghe,
  );
}

/**
 * Nghe một lượt.
 *
 * ⚠️ §6.9 · §12 — GIỌNG KHÔNG RỜI KHỎI MÁY. Lớp native chỉ dùng
 * `createOnDeviceSpeechRecognizer`; máy không có bộ nghe thì TỪ CHỐI chứ không
 * rơi về bản đám mây. Đừng thêm đường dự phòng nào gửi tiếng ra ngoài.
 *
 * ⚠️ HỎNG THÌ TRẢ VỀ KẾT QUẢ HỎNG, KHÔNG NÉM LỖI. Tầng trên phải khai được ca
 * hỏng vào `chuaKiem` — nuốt lỗi rồi trả chuỗi rỗng là đúng con bug §4.3.
 */
/**
 * ⚠️ NÚT "DỪNG" KHÔNG ĐƯỢC PHỤ THUỘC VÀO VIỆC NATIVE CÓ TRẢ LỜI HAY KHÔNG.
 *
 * ĐO ĐƯỢC 16/8/2026 — người dùng báo LƯỢT THỨ BA: "ấn vào ghi âm rồi mà nó cứ
 * hiện cháu đang nghe, ấn dừng thì chả dừng được".
 *
 * Hai bản vá trước đều sửa ở TẦNG NATIVE: bản một gọi thêm `stopListening()`,
 * bản hai tự tay resolve lượt đang treo trong `KhoanDaPlugin.dungNghe`. Cả hai
 * đều đúng, và cả hai đều CÙNG MỘT ĐIỂM YẾU: giao diện chỉ rời khỏi màn "Cháu
 * đang nghe…" khi lời hứa `batDauNghe` được giải. Bất cứ thứ gì chặn đường đó —
 * `stopListening()` ném lỗi trong runnable UI (nuốt luôn phần resolve phía sau),
 * `SpeechRecognizer` chết mà không gọi `onError`, ROM chặn, cầu nối kẹt — đều
 * biến một cú chạm thành 45 giây đứng hình. Người dùng không chờ 45 giây; họ bấm
 * lại vài lần rồi thoát app, và với họ tính năng này là hỏng.
 *
 * Nên lượt nghe nay được CHỐT Ở TẦNG WEB. Native trả về thì dùng kết quả của
 * native (có phần chữ đã nghe được — tốt hơn). Native im lặng thì sau một khoảng
 * ân hạn ngắn, chính tầng này chốt lượt và khai `BI_CAT`.
 *
 * §4.3 — chốt bằng `BI_CAT`/`KHONG_CO_TIENG_NOI` chứ KHÔNG phải một kết quả
 * rỗng trông như "nghe rồi, không có gì". Bác dừng giữa chừng thì lượt đó CHƯA
 * HOÀN CHỈNH, và bộ luật phải biết điều đó.
 */
let chotLuotNghe: ((k: KetQuaNghe) => void) | null = null;

const NGHE_HONG = (maLoi: string): KetQuaNghe =>
  ({ vanBan: '', doTinCayThapNhat: -1, ghiAmFailed: true, maLoi });

/** Ân hạn cho native trả về kèm phần chữ đã nghe, trước khi tầng web tự chốt. */
const AN_HAN_DUNG_MS = 900;

/** Lưới cuối: bộ nghe chết mà không gọi `onError` thì lượt vẫn phải kết thúc. */
const TRAN_NGHE_MS = 45_000;

export async function ngheGiongNoi(ngonNgu = 'vi-VN'): Promise<KetQuaNghe> {
  const c = (await cauHoacNull())?.cau;
  if (!c) {
    return NGHE_HONG('CHUA_TAI_MODEL');
  }

  // Lượt cũ còn treo (bác bấm "Nói lại" khi lượt trước chưa chốt) ⇒ đóng nó
  // trước. Hai lượt cùng sống thì kết quả lượt cũ sẽ ghi đè lượt mới.
  chotLuotNghe?.(NGHE_HONG('BI_CAT'));

  return new Promise<KetQuaNghe>((traVe) => {
    let daChot = false;
    const chot = (k: KetQuaNghe) => {
      if (daChot) return;
      daChot = true;
      clearTimeout(luoiCuoi);
      if (chotLuotNghe === chot) chotLuotNghe = null;
      traVe(k);
    };
    /*
     * ⚠️ TRẦN 45 GIÂY. Nghe lâu là bình thường — bác kể một tình huống có thể
     * mất nửa phút. Nhưng KHÔNG có trần thì bộ nghe chết giữa chừng (không gọi
     * `onError`, đã xảy ra trên vài ROM) là màn hình đứng ở "Cháu đang nghe…"
     * vĩnh viễn. Hết trần ⇒ khai là hỏng, KHÔNG khai là "nghe rồi, không có gì".
     */
    const luoiCuoi = setTimeout(() => chot(NGHE_HONG('BI_CAT')), TRAN_NGHE_MS);
    chotLuotNghe = chot;

    c.batDauNghe({ ngonNgu }).then(
      (r) => chot(r),
      (e) => {
        // Người dùng từ chối quyền micro, hoặc bộ nghe chết giữa chừng.
        const ma = (e as { message?: string })?.message;
        // `CHUA_CHO_QUYEN_MICRO` không nằm trong MA_LOI_GHI_AM ⇒ backend rơi về
        // `khong_nghe_duoc_ghi_am`. Vẫn nói ra, không im lặng.
        chot({
          vanBan: '',
          doTinCayThapNhat: -1,
          ghiAmFailed: true,
          maLoi: ma && /^[A-Z_]+$/.test(ma) ? ma : undefined,
        });
      },
    );
  });
}

/**
 * Dừng lượt nghe đang chạy.
 *
 * ⚠️ HÀM NÀY LUÔN KẾT THÚC LƯỢT, kể cả khi native không trả lời gì. Xem chú
 * thích của `chotLuotNghe` ở trên để biết vì sao đó là điều kiện bắt buộc chứ
 * không phải phòng xa.
 */
export async function dungNghe(): Promise<void> {
  const chot = chotLuotNghe;

  // Hẹn giờ tự chốt ĐẶT TRƯỚC lượt gọi native — `cauHoacNull()` cũng có thể là
  // chỗ kẹt (cầu nối chưa dựng xong), và đặt sau nó là để nút Dừng lại phụ thuộc
  // vào đúng thứ nó phải độc lập.
  if (chot) setTimeout(() => chot(NGHE_HONG('BI_CAT')), AN_HAN_DUNG_MS);

  try {
    const c = (await cauHoacNull())?.cau;
    // Vẫn bảo native dừng: nó tắt micro (§6.9 — đừng giữ micro mở) và trả về
    // phần chữ đã nghe được. Về kịp trong ân hạn thì kết quả của nó thắng.
    await c?.dungNghe();
  } catch {
    // ROM chặn, quyền bị thu hồi, cầu nối chết — lượt vẫn đã được chốt ở trên.
  }
}

// ═══════════ Nhận chia sẻ · lối tắt · kênh thông báo ═══════════

/**
 * Nội dung bác chia sẻ vào Khoan Đã từ app khác, hoặc lối tắt vừa bấm.
 *
 * ⚠️ ANDROID KHÔNG CHO APP TỰ CHỤP MÀN HÌNH CỦA APP KHÁC, và đó là điều đúng.
 * `MediaProjection` làm được nhưng đòi xác nhận mỗi lần và hiện biểu tượng ghi
 * màn hình — dùng nó để "âm thầm theo dõi màn hình người già" vừa bất khả thi
 * vừa sai, và Play Store sẽ từ chối.
 *
 * Đường đúng: bác tự chụp màn hình rồi bấm Chia sẻ → Khoan Đã. Đây cũng là cách
 * duy nhất lấy được nội dung đầy đủ từ Zalo, Messenger, app ngân hàng — những
 * chỗ mà đọc thông báo chỉ thấy một dòng tóm tắt.
 */
export interface NoiDungChiaSe {
  co: boolean;
  vanBan?: string;
  /** data URI. Backend `/api/analyze` nhận đúng hình dạng này ở trường `anh`. */
  anh?: string;
  /** Chỉ có ở lối `soi-bien-lai`: 64 KB đầu tệp gốc (base64) và khổ ảnh gốc. Không gửi đi đâu. */
  dauTep?: string;
  rong?: number;
  cao?: number;
  /** `dang-bi-goi` · `kiem-tin-nhan` · `goi-nguoi-than` */
  loiTat?: string;
  /** Các mã enum cờ quyền rủi ro từ deep-link thông báo (`?riskFlags=...`), không chứa PII. */
  riskFlags?: string[];
  /** §4.3 — `ANH_QUA_LON` · `KHONG_DOC_DUOC_ANH` · `KHONG_CHUP_DUOC`. Hỏng thì NÓI, không im. */
  maLoi?: string;
  /**
   * `true` ⇒ ảnh do nút "Chụp màn hình đi kiểm" của bong bóng nổi tạo ra (30/10/2026).
   * Tầng web đặt nó vào ô xem trước và ĐỢI BÁC BẤM "Kiểm tra" — không tự gửi đi.
   */
  tuChup?: boolean;
  /** Bác vừa chia sẻ tin hoặc ảnh sang: kiểm xong thì đọc to luôn. */
  tuDoc?: boolean;
}

export async function noiDungChiaSe(): Promise<NoiDungChiaSe> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return { co: false };
  return hanGio(
    (c as unknown as { layNoiDungChiaSe(): Promise<NoiDungChiaSe> }).layNoiDungChiaSe(),
    { co: false },
  );
}

/**
 * Dựng kênh thông báo cảnh báo và ĐO LẠI mức thật của nó.
 *
 * ⚠️ `dungMuc: false` PHẢI ĐƯỢC NÓI RA CHO NGƯỜI DÙNG (§4.3).
 * Kênh thông báo trên Android KHÔNG sửa được sau khi tạo, và người dùng có thể
 * đã tự hạ mức trong Cài đặt. App không nâng lại được. Im lặng lúc đó là để bác
 * tin rằng mình sẽ được cảnh báo kịp, trong khi thông báo sẽ nằm im dưới đáy.
 */
export async function dungKenhCanhBao(): Promise<{ dungMuc: boolean; mucThat: number } | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return null;
  return hanGio(
    (c as unknown as { dungKenhCanhBao(): Promise<{ dungMuc: boolean; mucThat: number }> })
      .dungKenhCanhBao(),
    null as unknown as { dungMuc: boolean; mucThat: number },
  );
}

/**
 * Mở màn Cài đặt nhập liệu bằng giọng nói của Android.
 *
 * ⚠️ APP KHÔNG TỰ TẢI ĐƯỢC GÓI TIẾNG VIỆT NGOẠI TUYẾN — Android không có API
 * nào cho phép. §6.9 và §12 buộc giọng nói không rời khỏi máy, nên bộ nghe
 * phải là bộ chạy trên máy, và máy chưa có gói thì chịu.
 *
 * Thứ duy nhất làm được là đưa bác tới đúng chỗ để tự tải. Nói "máy bác chưa
 * có bộ nghe" rồi dừng lại là bỏ bác giữa đường.
 */
export async function moCaiDatGiongNoi(): Promise<boolean> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return false;
  try {
    await (c as unknown as { moCaiDatGiongNoi(): Promise<void> }).moCaiDatGiongNoi();
    return true;
  } catch {
    return false;   // ROM không có màn đó — §6.7, app vẫn chạy.
  }
}

export async function trangThaiBanPhimKhoanDa(): Promise<boolean | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return null;
  try {
    const r = await hanGio(c.trangThaiBanPhimKhoanDa(), { daBat: false });
    return r.daBat;
  } catch { return null; }
}

export async function moCaiDatBanPhimKhoanDa(): Promise<boolean> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return false;
  try { await c.moCaiDatBanPhimKhoanDa(); return true; } catch { return false; }
}

export async function chonBanPhimKhoanDa(): Promise<boolean> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return false;
  try { await c.chonBanPhimKhoanDa(); return true; } catch { return false; }
}

// ═══════════ Thông báo thường trực ═══════════

const KEY_TT = 'khoanda.thongBaoThuongTruc';

/** Người dùng đã bật chưa (lưu trên máy — §12: mặc định TẮT). */
export const dangBatThongBaoThuongTruc = () => localStorage.getItem(KEY_TT) === '1';

/**
 * Bật/tắt dòng thông báo thường trực.
 *
 * ⚠️ TRẢ VỀ TRẠNG THÁI THẬT, KHÔNG PHẢI THỨ VỪA YÊU CẦU.
 * Android 13+ đòi quyền `POST_NOTIFICATIONS`. Chưa có quyền thì gửi thất bại,
 * và công tắc PHẢI ở lại vị trí cũ — tự bật rồi im lặng là để bác tin rằng có
 * một lối tắt đang chờ sẵn, trong khi không có gì cả (§4.3).
 */
/**
 * TRẠNG THÁI THẬT CỦA LỐI TẮT THƯỜNG TRỰC.
 *
 * ⚠️ ĐỌC CÁI NÀY, ĐỪNG ĐỌC localStorage — LỖI ĐO ĐƯỢC 19/8/2026.
 *
 * `dangBatThongBaoThuongTruc()` ngay dưới chỉ đọc localStorage, và localStorage
 * không biết gì về những chuyện xảy ra bên ngoài WebView: máy khởi động lại
 * (Android xoá sạch thông báo), app được cập nhật, người dùng tắt thông báo
 * trong Cài đặt hệ thống, ROM chặn ở tầng riêng của hãng.
 *
 * Sau mỗi ca đó, localStorage vẫn ghi `'1'` và công tắc vẫn xanh — trong khi
 * trên thanh thông báo không còn gì. Bác tin có một lối tắt chờ sẵn cho lúc bị
 * gọi thúc, và lúc cần thì không có. §4.3, ở đúng chỗ nguy hiểm nhất.
 *
 * `null` = không phải APK, hoặc cầu nối không trả lời. KHÔNG BIẾT thì nói không
 * biết, đừng bịa ra `false` — bản web không có tính năng này, mà "không có" và
 * "có nhưng đang tắt" là hai câu khác nhau.
 */
export async function trangThaiThuongTruc(): Promise<{
  daChon: boolean; dangHien: boolean;
} | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return null;
  try {
    return await hanGio(
      c.trangThaiThongBaoThuongTruc(),
      null as unknown as { daChon: boolean; dangHien: boolean },
    );
  } catch {
    return null;
  }
}

// ═══════════ Trạng thái máy — nguồn đầu vào thứ tư (§4.3) ═══════════

/** Một ứng dụng đang có thể xem và bấm thay người dùng. */
export interface UngDungXemVaBam {
  /** Tên hiển thị — CHỈ dùng trong máy, không gửi đi đâu (§6.9). */
  ten: string;
  goi: string;
  nguonCai: 'cai_san' | 'ch_play' | 'tu_tep' | 'khong_ro';
  /** Mốc thời gian cài (ms). 0 = không đọc được. */
  ngayCai: number;
  /** Cài trong 7 ngày qua — dấu hiệu mạnh hơn hẳn (§4.2: chỉ bật cờ). */
  vuaCai: boolean;
}

export interface TrangThaiMay {
  /**
   * ⚠️ `false` KHÔNG PHẢI "MÁY SẠCH". Nó là "chưa xem được".
   * Tầng gọi PHẢI đẩy `chua_xem_duoc_trang_thai_may` vào `chuaKiem` (§4.3).
   */
  docDuoc: boolean;
  /** Chỉ những ứng dụng ĐÁNG NÓI: không phải app cài sẵn của máy. */
  dangNgo: UngDungXemVaBam[];
  /** Tổng số dịch vụ trợ năng đang bật, kể cả app hệ thống. */
  tongSo: number;
  /** `null` = máy không cho đọc, KHÔNG phải "đang tắt" (§4.3). Chỉ dùng trong máy, không gửi đi. */
  goLoiUsb?: boolean | null;
  nhaPhatTrien?: boolean | null;
}

const BAY_NGAY = 7 * 24 * 60 * 60 * 1000;

/**
 * ĐỌC TRẠNG THÁI MÁY.
 *
 * ⚠️ LỌC APP CÀI SẴN RA KHỎI `dangNgo` — VÀ ĐÂY LÀ PHẦN DỄ GÂY HẠI NHẤT.
 *
 * TalkBack là mắt của người khiếm thị. Bàn phím nào cũng cần đúng quyền này.
 * Nếu app đem chúng ra kể như một mối nguy, bác sẽ tắt đúng thứ mình cần —
 * và đó là một tác hại thật do app này gây ra, không phải do kẻ lừa đảo.
 *
 * Nên chỉ app KHÔNG cài sẵn và KHÔNG từ CH Play mới được nêu tên. `khong_ro`
 * cũng vào danh sách: không đọc được nguồn cài thì nói ra, đừng cho qua (§4.3).
 *
 * `null` = không phải APK. Bản web không có cách nào biết, và cũng không nên có.
 */
export async function trangThaiMay(): Promise<TrangThaiMay | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return null;
  try {
    const r = await hanGio(
      c.trangThaiMay(),
      { docDuoc: false, dichVuTroNang: [] },
    );
    const tat = r.dichVuTroNang ?? [];
    const bayGio = Date.now();
    return {
      docDuoc: r.docDuoc === true,
      tongSo: tat.length,
      goLoiUsb: typeof r.goLoiUsb === 'boolean' ? r.goLoiUsb : null,
      nhaPhatTrien: typeof r.nhaPhatTrien === 'boolean' ? r.nhaPhatTrien : null,
      dangNgo: tat
        .filter((m) => m.nguonCai !== 'cai_san' && m.nguonCai !== 'ch_play')
        .map((m) => ({
          ten: m.ten || m.goi,
          goi: m.goi,
          nguonCai: (m.nguonCai as UngDungXemVaBam['nguonCai']) ?? 'khong_ro',
          ngayCai: m.ngayCai ?? 0,
          vuaCai: m.ngayCai > 0 && bayGio - m.ngayCai < BAY_NGAY,
        })),
    };
  } catch {
    // Ném ⇒ chưa xem được. KHÔNG trả về danh sách rỗng với `docDuoc: true`.
    return { docDuoc: false, dangNgo: [], tongSo: 0 };
  }
}

/**
 * PHẦN DUY NHẤT ĐƯỢC PHÉP RỜI KHỎI MÁY.
 *
 * ⚠️ KHÔNG CÓ TÊN ỨNG DỤNG NÀO Ở ĐÂY, VÀ ĐÓ LÀ CHỦ Ý.
 *
 * Danh sách ứng dụng đã cài là một trong những dấu vân tay mạnh nhất của một
 * người: nó lộ ngân hàng bác dùng, tôn giáo, bệnh, xu hướng chính trị. Gửi nó
 * lên máy chủ để "phân tích cho chính xác hơn" là đánh đổi mà bác không hề được
 * hỏi — và §6.9 không cho đánh đổi đó.
 *
 * Bộ luật chỉ cần biết CÓ HAY KHÔNG và MỚI CÀI HAY CHƯA. Ba con số dưới đây đủ
 * để ra quyết định, và không con số nào chỉ về một người cụ thể.
 */
export function tomTatChoMayChu(t: TrangThaiMay | null): {
  docDuoc: boolean; soUngDungLa: number; coCaiTrongTuan: boolean;
} | undefined {
  if (!t) return undefined;   // bản web — không gửi trường này đi
  return {
    docDuoc: t.docDuoc,
    soUngDungLa: t.dangNgo.length,
    coCaiTrongTuan: t.dangNgo.some((m) => m.vuaCai),
  };
}

// ═══════════ Nhắc cuộc gọi dài ═══════════

/**
 * NẠP CHỮ CHO LỜI NHẮC — phải gọi TRƯỚC khi bật, và mỗi lần đổi ngôn ngữ.
 *
 * ⚠️ §11 — SERVICE CHẠY KHI APP ĐÃ ĐÓNG, nên lúc cần hiện lời nhắc thì không
 * còn tầng web nào để hỏi chữ. Chữ nằm sẵn trong SharedPreferences, đã qua
 * catalog i18n. Thiếu chữ ⇒ lớp native KHÔNG hiện gì.
 */
/**
 * NHẮC TRONG 72 GIỜ SAU SỰ CỐ — chỉ bản Android. Bản web trả `null`: không có
 * gì để hẹn, và thẻ theo dõi trên trang chủ vẫn nhắc khi bác mở app.
 *
 * `noiDung` là chữ của từng mốc, CÙNG THỨ TỰ với `MOC_NHAC_GIO` — đã qua catalog.
 */
export async function henNhacTheoDoi72Gio(o: {
  batDau: number; tieuDe: string; noiDung: string[];
}): Promise<number | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return null;
  try {
    const r = await hanGio(
      c.henNhacTheoDoi72Gio({ batDau: o.batDau, tieuDe: o.tieuDe, noiDungJson: JSON.stringify(o.noiDung) }),
      { soMocDaHen: 0 },
    );
    return r.soMocDaHen;
  } catch {
    // Không hẹn được thì nói là không hẹn được — không giả vờ đã hẹn.
    return null;
  }
}

export async function huyNhacTheoDoi72Gio(): Promise<void> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return;
  try {
    await hanGio(c.huyNhacTheoDoi72Gio(), undefined as unknown as void);
  } catch {
    // Không có gì để huỷ.
  }
}

export async function napChuCuocGoi(o: {
  tieuDe: string; noiDung: string; nutMo: string; nutOn: string; phut?: number;
}): Promise<void> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return;
  try {
    await hanGio(c.napChuCuocGoi(o), undefined as unknown as void);
  } catch {
    // Không nạp được thì tính năng im lặng không hiện — đúng hơn là hiện bậy.
  }
}

export async function napChuKiemTraCon(o: {
  bat?: boolean; tieuDe: string; nutKiemTra: string; nutOn: string;
}): Promise<void> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.napChuKiemTraCon !== 'function') return;
  try {
    await hanGio(c.napChuKiemTraCon(o), undefined as unknown as void);
  } catch {
    // Chưa nạp được thì thanh overlay cuộc gọi không hiện bậy.
  }
}

export async function napBoLuatTang0(json: string): Promise<boolean> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.napBoLuatTang0 !== 'function') return false;
  try {
    const r = await hanGio(c.napBoLuatTang0({ json }), { ok: false });
    return r?.ok === true;
  } catch {
    return false;
  }
}

/** Đưa gói cập nhật tên miền xuống máy. Android tự kiểm chữ ký; sai thì bỏ gói và giữ kho cũ. */
export async function napDeltaMienLua(goi: string): Promise<boolean> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.napDeltaMienLua !== 'function') return false;
  try {
    return (await hanGio(c.napDeltaMienLua({ goi }), { ok: false, lyDo: '' }))?.ok === true;
  } catch {
    return false;
  }
}

export async function moCaiDatNfc(): Promise<boolean> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.moCaiDatNfc !== 'function') return false;
  try {
    const r = await hanGio(c.moCaiDatNfc(), { daMo: false });
    return r?.daMo === true;
  } catch {
    return false;
  }
}

/**
 * ⚠️ TRẢ VỀ CẢ `coQuyen`, KHÔNG CHỈ `dangBat`.
 * "Chưa bật bao giờ" và "đã bật nhưng máy vừa rút quyền" là hai câu khác nhau,
 * và giao diện phải nói được câu thứ hai chứ không lặng lẽ gạt công tắc về tắt.
 */
export async function trangThaiTheoDoiCuocGoi(): Promise<{
  coQuyen: boolean; dangBat: boolean;
} | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return null;
  try {
    return await hanGio(c.trangThaiTheoDoiCuocGoi(), null as unknown as {
      coQuyen: boolean; dangBat: boolean;
    });
  } catch {
    return null;
  }
}

export async function datTheoDoiCuocGoi(bat: boolean): Promise<{
  dangBat: boolean; maLoi?: string;
}> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return { dangBat: false, maLoi: 'KHONG_PHAI_APK' };
  try {
    return await hanGio(c.datTheoDoiCuocGoi({ bat }), { dangBat: false, maLoi: 'HET_GIO' });
  } catch {
    return { dangBat: false, maLoi: 'KHONG_BAT_DUOC' };
  }
}

/** Mở màn Cài đặt trợ năng của hệ điều hành. */
export async function moCaiDatTroNang(): Promise<void> {
  (await cauHoacNull())?.cau.moCaiDatTroNang();
}

/** Mở màn Cài đặt mạng để bác tự đặt DNS riêng. App không đọc cũng không đổi thiết lập này. */
export async function moCaiDatMang(): Promise<boolean> {
  try { const c = (await cauHoacNull())?.cau; if (!c) return false; await c.moCaiDatMang(); return true; } catch { return false; }
}

/** Mở danh sách app được phép cài ứng dụng lạ. Chỉ mở màn Cài đặt; app không xin quyền cài đặt nào. */
export async function moCaiDatNguonLa(): Promise<void> {
  try { await (await cauHoacNull())?.cau.moCaiDatNguonLa(); } catch { /* ROM không có màn này */ }
}

export async function datThongBaoThuongTruc(bat: boolean): Promise<{
  dangBat: boolean; maLoi?: string;
}> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return { dangBat: false, maLoi: 'KHONG_HO_TRO' };
  try {
    const r = await hanGio(
      (c as unknown as { datThongBaoThuongTruc(o: { bat: boolean }): Promise<{ dangBat: boolean; maLoi?: string }> })
        .datThongBaoThuongTruc({ bat }),
      { dangBat: false, maLoi: 'HET_GIO' },
    );
    // Chỉ ghi nhớ khi máy chủ thật sự làm được.
    if (r.dangBat) localStorage.setItem(KEY_TT, '1');
    else localStorage.removeItem(KEY_TT);
    return r;
  } catch {
    return { dangBat: false, maLoi: 'KHONG_HO_TRO' };
  }
}

/**
 * VÌ SAO MÁY NÀY KHÔNG NGHE ĐƯỢC — LẤY LÝ DO CỤ THỂ.
 *
 * ⚠️ NGƯỜI DÙNG BÁO "GHI ÂM KHÔNG HOẠT ĐỘNG" BA LƯỢT LIÊN TIẾP, và không lượt
 * nào ta biết được VÌ SAO — màn chỉ hiện một câu chung chung. Ba nguyên nhân
 * hoàn toàn khác nhau, cần ba cách xử lý khác nhau, cùng dồn vào một câu:
 *
 *   ANDROID_QUA_CU  — máy dưới Android 13. Không sửa được, phải gõ chữ.
 *   MAY_CHUA_CAI    — máy chưa tải gói nghe ngoại tuyến. SỬA ĐƯỢC: mở Cài đặt.
 *   KHONG_HO_TRO    — đang chạy trên trình duyệt, không phải bản cài.
 *
 * Đây là §4.3 ở tầng chẩn đoán: gộp nhiều ca "không làm được" thành một thông
 * báo thì mất luôn thông tin cần để sửa, và mất luôn lối đi tiếp cho bác.
 */
export interface TinhTrangNghe {
  ngheDuoc: boolean;
  lyDo: 'CO' | 'ANDROID_QUA_CU' | 'MAY_CHUA_CAI' | 'KHONG_HO_TRO' | 'CHUA_RO';
  sdk?: number;
}

export async function tinhTrangNghe(): Promise<TinhTrangNghe> {
  const k = await layCau();
  if (k.co !== true) {
    return { ngheDuoc: false, lyDo: k.vi === 'khong_native' ? 'KHONG_HO_TRO' : 'CHUA_RO' };
  }
  const r = await hanGio(
    k.cau.trangThaiBoNghe().then((x) => ({
      ngheDuoc: x.daCo,
      lyDo: (x.lyDo ?? (x.daCo ? 'CO' : 'MAY_CHUA_CAI')) as TinhTrangNghe['lyDo'],
      sdk: x.sdk,
    })),
    { ngheDuoc: false, lyDo: 'CHUA_RO' } as TinhTrangNghe,
  );
  return r;
}



/*
 * ═════ ĐỌC TO — TRÊN APK DÙNG BỘ ĐỌC CỦA MÁY ═════
 *
 * `window.speechSynthesis` chạy trên Chrome nhưng KHÔNG chạy trong WebView của
 * Android — và nó hỏng IM LẶNG: ở vài bản WebView, `'speechSynthesis' in window`
 * vẫn true và `speak()` vẫn trả về bình thường, chỉ là không ai nghe thấy gì.
 * Người dùng báo 20/8/2026: "ấn cái read aloud thì nó chưa hoạt động ở app".
 *
 * ⚠️ ĐÂY LÀ TÍNH NĂNG TIẾP CẬN. Với người mắt kém hoặc đang hoảng không
 * đọc nổi chữ, đây là đường duy nhất để biết kết quả.
 *
 * Trả về `false` khi không đọc được, kèm mã lý do — để tầng giao diện nói
 * ra thay vì để bác ngồi chờ một giọng nói không bao giờ tới (§4.3).
 */
/**
 * Chọn giọng tốt nhất ĐÚNG ngôn ngữ, không bao giờ lấy giọng ngôn ngữ khác.
 *
 * ⚠️ `lang` CÓ MÁY VIẾT `vi_VN` (gạch dưới) — Chrome trên vài bản Android. So
 * `startsWith('vi-')` trần thì giọng Việt có thật bị bỏ qua. Chuẩn hoá trước.
 * Nhiều giọng cùng ngôn ngữ thì ưu tiên giọng tự nhiên (Natural/Online/Google)
 * hơn giọng máy đọc cứng.
 */
function locGiong(dsGiong: SpeechSynthesisVoice[], ngonNgu: string): SpeechSynthesisVoice[] {
  const ma = ngonNgu.toLowerCase().split(/[-_]/)[0];
  return dsGiong.filter((v) => {
    const l = String(v.lang || '').toLowerCase().replace('_', '-');
    return l === ma || l.startsWith(`${ma}-`);
  });
}

export function chonGiong(dsGiong: SpeechSynthesisVoice[], ngonNgu: string): SpeechSynthesisVoice | null {
  const cungTieng = locGiong(dsGiong, ngonNgu);
  if (cungTieng.length === 0) return null;
  return cungTieng.find((v) => /natural|online|neural|google/i.test(v.name)) ?? cungTieng[0] ?? null;
}

/*
 * ═════ KHÔNG CÓ GIỌNG VIỆT TRÊN MÁY ⇒ NHỜ MÁY CHỦ ĐỌC — 23/9/2026 ═════
 *
 * Đo trên máy Windows của người dùng: trình duyệt chỉ có ba giọng tiếng Anh.
 * Trước đây gặp máy như vậy thì nút "Đọc to" chỉ báo "máy chưa có giọng" — tức
 * là trên máy tính của hội đồng, app không bao giờ nói được tiếng Việt.
 *
 * Nay: máy có giọng Việt thì dùng máy (không mạng, không chờ). Không có thì xin
 * máy chủ một tệp âm thanh giọng Việt (`/api/doc-to`) rồi phát. Máy chủ cũng
 * không đọc được thì vẫn trả `MAY_CHUA_CO_GIONG` để màn hình nói ra (§4.3) —
 * KHÔNG BAO GIỜ đọc chữ Việt bằng giọng Anh.
 */
let amMayChu: HTMLAudioElement | null = null;
let urlAmMayChu: string | null = null;

function dungAmMayChu(): void {
  try { amMayChu?.pause(); } catch { /* đã dừng */ }
  if (urlAmMayChu) { try { URL.revokeObjectURL(urlAmMayChu); } catch { /* không sao */ } }
  amMayChu = null;
  urlAmMayChu = null;
}

/** `tocDo` 1 = tốc độ thường. `khiXong` gọi khi ĐỌC HẾT (không gọi khi bác tự dừng trên APK). */
export interface TuyChonDoc { tocDo?: number; khiXong?: () => void }
const TOC_DO_THUONG = 0.92;

async function docBangMayChu(chu: string, ngonNgu: string, o: TuyChonDoc = {}): Promise<{ ok: boolean; ma?: string }> {
  try {
    const r = await fetch(api('/api/doc-to'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chu, ngonNgu }),
    });
    if (!r.ok) return { ok: false, ma: 'MAY_CHUA_CO_GIONG' };
    const tep = await r.blob();
    dungAmMayChu();
    const url = URL.createObjectURL(tep);
    const am = new Audio(url);
    amMayChu = am;
    urlAmMayChu = url;
    // Tệp máy chủ đã ở tốc độ thường của app: nhân theo tỉ lệ, đừng chậm hai lần.
    if (o.tocDo) am.playbackRate = o.tocDo / TOC_DO_THUONG;
    am.onended = () => { if (amMayChu === am) dungAmMayChu(); o.khiXong?.(); };
    await am.play();
    return { ok: true };
  } catch {
    return { ok: false, ma: 'MAY_CHUA_CO_GIONG' };
  }
}

export async function docTo(chu: string, ngonNgu = 'vi-VN', o: TuyChonDoc = {}): Promise<{ ok: boolean; ma?: string }> {
  dungAmMayChu();
  const c = (await cauHoacNull())?.cau;
  if (!c) {
    // Không phải APK ⇒ dùng bộ đọc của trình duyệt, nơi nó thực sự chạy.
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return docBangMayChu(chu, ngonNgu, o);
    try {
      window.speechSynthesis.cancel();
      /*
       * Chỉ đặt `lang` chưa đủ trên Chrome/WebView: nếu danh sách giọng đã
       * nạp sẵn mà không chọn voice, máy có thể lấy giọng mặc định (thường là
       * English) và đọc tiếng Việt như đánh vần tiếng Anh.
       */
      let dsGiong = window.speechSynthesis.getVoices();
      if (dsGiong.length === 0) {
        dsGiong = await new Promise<SpeechSynthesisVoice[]>((resolve) => {
          let xong = false;
          const traVe = () => {
            if (xong) return;
            xong = true;
            window.speechSynthesis.removeEventListener('voiceschanged', traVe);
            resolve(window.speechSynthesis.getVoices());
          };
          window.speechSynthesis.addEventListener('voiceschanged', traVe, { once: true });
          window.setTimeout(traVe, 700);
        });
      }
      const giong = locGiong(dsGiong, ngonNgu).find((v) => v.voiceURI === docChonGiong().giong) ?? chonGiong(dsGiong, ngonNgu);
      if (!giong) return docBangMayChu(chu, ngonNgu, o);
      const u = new SpeechSynthesisUtterance(chu);
      u.lang = giong.lang;
      u.voice = giong;
      u.rate = o.tocDo ?? TOC_DO_THUONG;
      if (o.khiXong) u.onend = o.khiXong;
      window.speechSynthesis.speak(u);
      return { ok: true };
    } catch { return docBangMayChu(chu, ngonNgu, o); }
  }
  try {
    await c.docTo({ chu, ngonNgu, giong: docChonGiong().giong, ...(o.tocDo ? { tocDo: o.tocDo } : {}) });
    o.khiXong?.();
    return { ok: true };
  } catch (e: any) {
    const ma = String(e?.message || e?.code || 'DOC_HONG');
    // Máy thiếu giọng Việt hoặc không có bộ đọc ⇒ nhờ máy chủ, đừng im.
    if (ma === 'MAY_CHUA_CO_GIONG' || ma === 'MAY_KHONG_CO_BO_DOC') return docBangMayChu(chu, ngonNgu, o);
    return { ok: false, ma };
  }
}

/** Các giọng đúng ngôn ngữ mà máy đang có. Rỗng = máy không có giọng nào, hoặc không hỏi được. */
export async function dsGiongDoc(ngonNgu: string): Promise<{ ma: string }[]> {
  const c = (await cauHoacNull())?.cau;
  if (c) return (await hanGio(c.dsGiongDoc({ ngonNgu }).then((r) => r.ds), [] as string[], 4000)).map((ma) => ({ ma }));
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  let ds = window.speechSynthesis.getVoices();
  if (!ds.length) { await new Promise((r) => { window.setTimeout(r, 700); }); ds = window.speechSynthesis.getVoices(); }
  return locGiong(ds, ngonNgu).slice(0, 6).map((v) => ({ ma: v.voiceURI }));
}

/** Rung theo nhịp thở. `true` = máy chỉnh được độ mạnh nên có rung; `false` = dùng hình và tiếng. */
export async function rungTho(bat: boolean): Promise<boolean> {
  const c = (await cauHoacNull())?.cau;
  // Trình duyệt chỉ rung bật/tắt được, không rung êm: coi như không có.
  if (!c) return false;
  return hanGio(c.rungTho({ bat }).then((r) => r.coRung === true), false);
}

export async function dungDocTo(): Promise<void> {
  dungAmMayChu();
  const c = (await cauHoacNull())?.cau;
  if (!c) { try { window.speechSynthesis?.cancel(); } catch { /* không sao */ } return; }
  try { await c.dungDocTo(); } catch { /* đã dừng rồi */ }
}


/**
 * Đẩy app xuống nền — xem chú thích ở `dayAppXuong` bên Java.
 * Dùng sau khi bắn dải cảnh báo thử, để bác thấy nó nằm NGOÀI app thật.
 * Ở bản web thì không làm gì — trình duyệt không tự thu nhỏ được.
 */
export async function dayAppXuong(): Promise<void> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return;
  try { await c.dayAppXuong(); } catch { /* ROM chặn thì thôi */ }
}


/*
 * ═════ BONG BÓNG NỔI — KHÁC HẲN DẢI CẢNH BÁO ═════
 *
 * Hai thứ này đã bị gọi chung là "popup" và gây hiểu nhầm suốt nhiều vòng:
 *   · `hienPopupCanhBao` — dải ĐỎonly khi bộ luật ra mức CAO, tự tắt.
 *   · `batBongBong`      — nút tròn mờ LUÔN nằm trên màn hình, không mang cảnh
 *                          báo gì cả, chạm vào là mở app. Giống AssistiveTouch.
 *
 * ⚠️ `FloatingQuickAccess` bên tang web KHÔNG PHẢI thứ này. Nó vẽ trong trang,
 * nên chết ngay khi bác rời app — tức không bao giờ có mặt vào đúng lúc nó
 * hứa sẽ có mặt. Bong bóng thật sống bằng tiến trình (foreground service).
 */
export async function batBongBong(): Promise<'bat' | 'chua_co_quyen' | 'rom_chan' | 'khong_phai_apk'> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return 'khong_phai_apk';
  try {
    const r = await c.batBongBong();
    return (r?.ket as any) || 'rom_chan';
  } catch { return 'rom_chan'; }
}

export async function tatBongBong(): Promise<void> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return;
  try { await c.tatBongBong(); } catch { /* đã tắt rồi */ }
}

export async function trangThaiBongBong(): Promise<{ dangChay: boolean; coQuyen: boolean } | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return null;
  try { return await c.trangThaiBongBong(); } catch { return null; }
}

/*
 * ══════════ GỌI NGƯỜI THÂN — MỘT CHẠM TRÊN APK (Phần 4, 23/9/2026) ══════════
 *
 * Web: mở `tel:` NGAY TRONG cú bấm (đồng bộ) — chờ một Promise trước rồi mới mở
 * thì trình duyệt có thể coi là không còn do người dùng bấm.
 * APK: nhờ Java gọi thẳng (ACTION_CALL) nếu bác đã cho quyền; chưa cho thì Java
 * tự mở bàn phím quay số. Cầu nối hỏng thì rơi về `tel:` — nút không bao giờ chết.
 *
 * ⚠️ `window.Capacitor` do cầu nối native tiêm vào TRƯỚC khi app chạy, nên kiểm
 * đồng bộ được. Trên web nó không có hoặc `isNativePlatform()` là false.
 * ⚠️ Không có đường nào gọi mà không qua một cú bấm của bác (§12).
 */
export function laMayCaiDongBo(): boolean {
  try {
    return typeof window !== 'undefined'
      && (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.() === true;
  } catch { return false; }
}

/**
 * Mở bảng chia sẻ của hệ điều hành. ⚠️ `da_mo` chỉ nghĩa là bảng ĐÃ MỞ, không phải đã gửi (§11).
 * WebView của Android không có `navigator.share`, nên trên APK phải đi qua Java.
 */
export async function moBangChiaSe(chu: string): Promise<'da_mo' | 'da_chep' | 'khong_duoc'> {
  if (laMayCaiDongBo()) {
    const c = (await cauHoacNull())?.cau;
    if (c && await hanGio(c.moBangChiaSe({ chu }).then(() => true), false)) return 'da_mo';
  } else if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try { await navigator.share({ text: chu }); return 'da_mo'; } catch (e) {
      // Bác tự đóng bảng: bảng đã mở thật, không chép gì thêm sau lưng bác.
      if ((e as { name?: string })?.name === 'AbortError') return 'da_mo';
    }
  }
  try { await navigator.clipboard.writeText(chu); return 'da_chep'; } catch { return 'khong_duoc'; }
}

export function goiDienThoai(so: string): void {
  const sach = String(so ?? '').replace(/[^\d+]/g, '');
  if (!sach) return;
  if (!laMayCaiDongBo()) {
    window.open(`tel:${sach}`, '_self');
    return;
  }
  void cauHoacNull().then(async (k) => {
    const c = k?.cau;
    if (!c) { window.open(`tel:${sach}`, '_self'); return; }
    // ⚠️ Có hạn giờ như mọi lệnh native (xem `hanGio`): cầu nối treo thì rơi về `tel:`.
    const kq = await hanGio(c.goiThang({ so: sach }).then(() => 'da_goi' as const), 'khong_xong' as const);
    if (kq !== 'da_goi') window.open(`tel:${sach}`, '_self');
  });
}

/**
 * ══════ NHẮN SMS CHO CON (3/10/2026) ══════
 * Trả LỜI THẬT, không phải lời hứa (§4.3, §11):
 *   da_gui         — modem báo gửi xong MỌI phần của tin. KHÔNG có nghĩa con đã đọc.
 *   loi_gui        — có phần bị từ chối (hết tiền, không SIM, chế độ máy bay…) hoặc cầu nối hỏng.
 *   khong_xac_nhan — hết hạn chờ mà hệ điều hành chưa báo gì.
 *   khong_co_quyen — bác chưa cho phép SEND_SMS.
 *   khong_phai_apk — bản web / APK cũ chưa có hàm này: không có đường SMS, và KHÔNG hiện lỗi.
 */
export type KetQuaGuiSms = 'da_gui' | 'loi_gui' | 'khong_xac_nhan' | 'khong_co_quyen' | 'khong_phai_apk';

export async function guiSms(so: string, noiDung: string): Promise<KetQuaGuiSms> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.guiSms !== 'function') return 'khong_phai_apk';
  try {
    // Hạn chờ dài hơn native (20 giây) một chút: để native tự báo "không xác nhận" trước.
    return (await hanGio(c.guiSms({ so, noiDung }).then((r) => r.ketQua), 'khong_xac_nhan' as const, 25_000));
  } catch { return 'loi_gui'; }
}

/** Xin quyền gửi SMS — CHỈ gọi đúng lúc bác bấm công tắc "nhắn SMS cho con". `null` = không phải APK. */
export async function xinQuyenGuiSms(): Promise<boolean | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.xinQuyenGuiSms !== 'function') return null;
  try {
    return (await hanGio(c.xinQuyenGuiSms(), { daCo: false }, 60_000)).daCo;
  } catch { return false; }
}

/** Xin quyền gọi thẳng (bước "Con cháu cài giúp"). `null` = không phải APK. */
export async function xinQuyenGoiThang(): Promise<boolean | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return null;
  try {
    return (await hanGio(c.xinQuyenGoiThang(), { daCo: false }, 60_000)).daCo;
  } catch { return false; }
}

/**
 * ══════ NHỊP BẢO VỆ — trao token cho dịch vụ nền (23/9/2026) ══════
 * Chỉ gọi sau khi đã đọc quy tắc: bác CHƯA bật "cho con xem" thì luôn `{ bat: false }`,
 * và native xoá token đã giữ. Bản web / APK cũ chưa có hàm này ⇒ lặng lẽ bỏ qua —
 * nhịp lúc mở app vẫn chạy ở tầng web.
 */
export async function datNhipBaoVeNative(o: { bat: boolean; token?: string; duong?: string }): Promise<void> {
  const c = (await cauHoacNull())?.cau;
  if (!c) return;
  try {
    await hanGio(c.datNhipBaoVe(o), { ok: false });
  } catch { /* APK cũ chưa có hàm này */ }
}

// ═══════════ Mở rộng Play-Store-safe: SMS qua thông báo, UsageStats F3, NFC F1, OCR offline, Local DNS VPN ═══════════

export interface TrangThaiSmsMacDinh {
  goiSmsMacDinh: string | null;
  daBatDocThongBao: boolean;
  daBatThongBaoHeThong: boolean;
  hoTroSmsQuaThongBao: boolean;
}

export async function trangThaiAppTinNhanMacDinh(): Promise<TrangThaiSmsMacDinh | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.trangThaiAppTinNhanMacDinh !== 'function') return null;
  try {
    return await hanGio(c.trangThaiAppTinNhanMacDinh(), null as unknown as TrangThaiSmsMacDinh);
  } catch { return null; }
}

export async function quyenUsageStats(): Promise<QuyenNative> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.trangThaiQuyenUsageStats !== 'function') return 'khong_ho_tro';
  try {
    return (await hanGio(c.trangThaiQuyenUsageStats(), { daBat: false })).daBat ? 'da_bat' : 'chua_bat';
  } catch { return 'khong_ho_tro'; }
}

export async function xinQuyenUsageStats(): Promise<void> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.moCaiDatUsageStats !== 'function') return;
  try { await c.moCaiDatUsageStats(); } catch { /* ROM chặn */ }
}

export async function kiemTraNfc(): Promise<{ hoTro: boolean; dangBat: boolean } | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.kiemTraNfc !== 'function') return null;
  try {
    return await hanGio(c.kiemTraNfc(), null as unknown as { hoTro: boolean; dangBat: boolean });
  } catch { return null; }
}

export interface KetQuaOcrTaiMay {
  docDuoc: boolean;
  vanBan: string;
  dangKiem: boolean;
  coTinHieuTien: boolean;
  maLoi?: string;
}

/** Chữ kèm vị trí từng dòng, từng cụm. `null` khi không phải APK hoặc máy không đọc được: khai ở `chuaKiem`. */
export async function ocrBoCuc(anh: string): Promise<{ rong: number; cao: number; dong: DongChu[] } | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.ocrAnh !== 'function') return null;
  try {
    const r = await hanGio(c.ocrAnh({ anh, boCuc: true }), null as unknown as { docDuoc: boolean; boCuc?: string }, 8000);
    if (!r?.docDuoc || !r.boCuc) return null;
    const b = JSON.parse(r.boCuc);
    return b.rong > 0 && Array.isArray(b.dong) && b.dong.length ? b : null;
  } catch { return null; }
}

/** Chạy OCR offline trên thiết bị cho một ảnh chụp/chia sẻ (không quét thư viện ảnh). */
export async function ocrAnhTaiMay(anh: string): Promise<KetQuaOcrTaiMay | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.ocrAnh !== 'function') return null;
  try {
    return await hanGio(
      c.ocrAnh({ anh }),
      { docDuoc: false, vanBan: '', dangKiem: false, coTinHieuTien: false, maLoi: 'HET_GIO_OCR' },
      8000,
    );
  } catch {
    return { docDuoc: false, vanBan: '', dangKiem: false, coTinHieuTien: false, maLoi: 'OCR_THAT_BAI' };
  }
}

export async function trangThaiVpnDns(): Promise<{ dangChay: boolean; daCapQuyen: boolean; soTenMienDaChan: number } | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.trangThaiVpnDns !== 'function') return null;
  try {
    return await hanGio(c.trangThaiVpnDns(), null as unknown as { dangChay: boolean; daCapQuyen: boolean; soTenMienDaChan: number });
  } catch { return null; }
}

export async function batVpnDns(): Promise<{ dangChay: boolean; maLoi?: string } | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.batVpnDns !== 'function') return null;
  try {
    return await hanGio(c.batVpnDns(), { dangChay: false, maLoi: 'HET_GIO' }, 60_000);
  } catch { return { dangChay: false, maLoi: 'KHONG_BAT_DUOC_VPN' }; }
}

export async function tatVpnDns(): Promise<boolean> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.tatVpnDns !== 'function') return false;
  try {
    await hanGio(c.tatVpnDns(), { dangChay: false });
    return true;
  } catch { return false; }
}

export async function trangThaiLocCuocGoi(): Promise<{ hoTro: boolean; daBat: boolean } | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.trangThaiLocCuocGoi !== 'function') return null;
  try {
    return await hanGio(c.trangThaiLocCuocGoi(), { hoTro: false, daBat: false });
  } catch { return null; }
}

export async function xinQuyenLocCuocGoi(): Promise<{ daBat: boolean; maLoi?: string } | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.xinQuyenLocCuocGoi !== 'function') return null;
  try {
    return await hanGio(c.xinQuyenLocCuocGoi(), { daBat: false, maLoi: 'HET_GIO' }, 60_000);
  } catch { return { daBat: false, maLoi: 'KHONG_MO_DUOC_VAI_TRO' }; }
}

export async function ganNhanSoDienThoaiNative(so: string, nhan: string): Promise<boolean> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.ganNhanSoDienThoai !== 'function') return false;
  try {
    const r = await hanGio(c.ganNhanSoDienThoai({ so, nhan }), { ok: false });
    return Boolean(r?.ok);
  } catch { return false; }
}

export async function trangThaiCongKiemLink(): Promise<{ daDatMacDinh: boolean; goiMacDinh?: string | null } | null> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.trangThaiCongKiemLink !== 'function') return null;
  try {
    return await hanGio(c.trangThaiCongKiemLink(), { daDatMacDinh: false, goiMacDinh: null });
  } catch { return null; }
}

export async function moCaiDatTrinhDuyetMacDinh(): Promise<boolean> {
  const c = (await cauHoacNull())?.cau;
  if (!c || typeof c.moCaiDatTrinhDuyetMacDinh !== 'function') return false;
  try {
    const r = await hanGio(c.moCaiDatTrinhDuyetMacDinh(), { daMo: false });
    return Boolean(r?.daMo);
  } catch { return false; }
}
