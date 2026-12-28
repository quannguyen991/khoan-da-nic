import { DOC_TO, chuTienIch } from '../catalog-tien-ich';
import type { Lang } from '../catalog';

/**
 * CHẾ ĐỘ "CHỈ NGHE" (Pha 5). Tắt: màn khẩn cấp vẫn tự đọc MỘT câu lệnh như trước. Bật: mọi kết quả được đọc hết, kể cả
 * phần chưa kiểm được, và màn khẩn cấp đọc chậm từng bước.
 */
const KHOA = 'khoan_da_tu_doc_het';
export const TOC_DO_TRAN_AN = 0.8;
export const docTuDocHet = (): boolean => { try { return localStorage.getItem(KHOA) === '1'; } catch { return false; } };
export function luuTuDocHet(bat: boolean): void { try { localStorage.setItem(KHOA, bat ? '1' : '0'); } catch { /* bị chặn thì lần sau hỏi lại */ } }

/** Bản ngắn cho tin vừa chia sẻ sang: mức và một việc. Có thứ chưa kiểm được thì nói ra, không để im (§4.3). */
export function cauDocNgan({ dau, viec, coChuaKiem, lang }: { dau: string; viec: string; coChuaKiem: boolean; lang: Lang }): string {
  return [dau, viec, coChuaKiem ? chuTienIch(DOC_TO, 'CON_CHUA_KIEM', lang) : ''].filter(Boolean).join(' ');
}

/** Màn khẩn cấp ở chế độ chỉ nghe. Câu cuối luôn chỉ lối ra (§4.6). */
export function cauDocTranAn({ dau, coSo, lang }: { dau: string; coSo: boolean; lang: Lang }): string {
  return [dau, ...['THO', 'KHONG_CHUYEN', coSo ? 'GOI_CON' : 'GOI_113', 'TOI_ON'].map((m) => chuTienIch(DOC_TO, m, lang))].join(' ');
}
