import { FileText } from 'lucide-react';
import { laPdf } from '../lib/tep-gui';

/** Ô xem trước tệp đã chọn. PDF không vẽ trang ra (§4: không chạy gì trong tệp lạ), chỉ hiện hình tờ giấy. */
export function XemTep({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  return laPdf(src)
    ? <span role="img" aria-label={alt} className={`giot grid place-items-center ${className}`}><FileText size={24} aria-hidden="true" /></span>
    : <img src={src} alt={alt} draggable={false} className={`object-cover select-none ${className}`} />;
}
