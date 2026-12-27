/**
 * KHUNG TRỢ LÝ GIỌNG NÓI TRONG MÁY — chỗ cắm bộ nghe, bộ đọc, và luật chờ im lặng.
 *
 * ⚠️ CHƯA MÔ HÌNH NÀO ĐƯỢC ĐÓNG GÓI. Bảng `MO_HINH` là danh sách ứng viên kèm giấy phép và
 * dung lượng, `daDongGoi: false` ở mọi dòng. Bản đang chạy dùng bộ nghe trên máy của Android
 * (`NgheGiongNoi.java`) và giọng đọc của hệ thống. Muốn thêm mô hình: đóng gói tệp, viết một
 * `BoNghe`, gọi `dangKyBoNghe()`. Màn hình không phải sửa.
 *
 * ⚠️ §6.9 — Bộ nghe cắm vào đây phải chạy TRONG MÁY.
 */
import type { KetQuaNghe } from '../native';

// ═══════════════ Luật chờ im lặng ═══════════════

/** Người gần 80 tuổi ngừng giữa câu trung bình 5,0–5,3 giây (PMC11431598), nên chốt câu phải lâu hơn mức đó. */
export const NHAC_SAU_MS = 4_000;
export const HET_CAU_MS = 6_000;

export type TrangThaiIm = 'chua_noi' | 'dang_noi' | 'nhac_noi_tiep' | 'het_cau';

/**
 * Đếm khoảng im. Chỉ nhận MỐC THỜI GIAN từ ngoài vào nên thử được không cần micro.
 * Chưa nói tiếng nào thì không bao giờ ra `het_cau`: im từ đầu là chưa nghe được, không phải đã kể xong (§4.3).
 */
export class DoIm {
  private lanCuoi: number | null = null;
  coTieng(luc: number): void { this.lanCuoi = luc; }
  xem(luc: number): TrangThaiIm {
    if (this.lanCuoi === null) return 'chua_noi';
    const im = luc - this.lanCuoi;
    return im >= HET_CAU_MS ? 'het_cau' : im >= NHAC_SAU_MS ? 'nhac_noi_tiep' : 'dang_noi';
  }
  xoa(): void { this.lanCuoi = null; }
}

// ═══════════════ Chỗ cắm ═══════════════

export interface BoNghe {
  ma: string;
  /** Tệp mô hình có thật trong máy và chạy được không. Không chắc thì trả `false`. */
  sanSang(): Promise<boolean>;
  nghe(o: { ngonNgu: string; imLangMs: number }): Promise<KetQuaNghe>;
  dung(): Promise<void>;
}

export interface BoDoc {
  ma: string;
  sanSang(): Promise<boolean>;
  doc(chu: string, o: { ngonNgu: string; tocDo: number }): Promise<boolean>;
  dung(): Promise<void>;
}

export interface MoHinh {
  ma: string;
  viec: 'do_tieng' | 'nghe' | 'doc';
  mb: number;
  giayPhep: string;
  /** Giấy phép có cho đưa vào bản phát hành thương mại không. */
  duocBan: boolean;
  daDongGoi: boolean;
}

/** Dung lượng theo tên gói nhà phát hành công bố; chưa tải về để cân lại. */
export const MO_HINH: readonly MoHinh[] = [
  { ma: 'silero_vad', viec: 'do_tieng', mb: 2, giayPhep: 'MIT', duocBan: true, daDongGoi: false },
  // CC-BY-NC-ND: chỉ dùng cho thi đấu và nghiên cứu. Không được đưa vào bản bán hoặc bản lên chợ ứng dụng.
  { ma: 'sherpa-onnx-zipformer-vi-int8', viec: 'nghe', mb: 74, giayPhep: 'CC-BY-NC-ND-4.0', duocBan: false, daDongGoi: false },
  { ma: 'vosk-model-small-vn-0.4', viec: 'nghe', mb: 32, giayPhep: 'Apache-2.0', duocBan: true, daDongGoi: false },
  // Giấy phép của bộ tiếng nói gốc phải đọc lại trước khi đóng gói, nên chưa ghi `duocBan: true`.
  { ma: 'piper-vi_VN-vais1000-medium', viec: 'doc', mb: 63, giayPhep: 'CHUA_XAC_MINH', duocBan: false, daDongGoi: false },
  { ma: 'piper-vi_VN-vivos-x_low', viec: 'doc', mb: 28, giayPhep: 'CHUA_XAC_MINH', duocBan: false, daDongGoi: false },
];

const boNghe: BoNghe[] = [];
const boDoc: BoDoc[] = [];
export const dangKyBoNghe = (b: BoNghe): void => { boNghe.push(b); };
export const dangKyBoDoc = (b: BoDoc): void => { boDoc.push(b); };

/** Bộ ĐẦU TIÊN sẵn sàng, theo thứ tự đăng ký. `null` ⇒ dùng đường hệ thống sẵn có. Bộ nào ném lỗi thì bỏ qua. */
async function chon<T extends { sanSang(): Promise<boolean> }>(ds: readonly T[]): Promise<T | null> {
  for (const b of ds) {
    try { if (await b.sanSang()) return b; } catch { /* mô hình hỏng thì thử bộ sau */ }
  }
  return null;
}
export const chonBoNghe = (): Promise<BoNghe | null> => chon(boNghe);
export const chonBoDoc = (): Promise<BoDoc | null> => chon(boDoc);
