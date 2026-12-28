import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X, 
  ShieldAlert,  
  PhoneCall, 
  MessageSquare,  
  Settings, 
  ShieldCheck,
  Radio,
} from 'lucide-react';
import { ViewState, NguoiThan } from '../App';
import { nguoiGoiDauTien } from '../lib/vong-tron-gia-dinh';
import { TRUNG_TAM_BAO_VE, tra } from '../catalog';
import { TIEN_ICH, chuTienIch } from '../catalog-tien-ich';
import { HangMuc, NhomHang } from './DauMan';

interface AppMenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  setView: (view: ViewState) => void;
  t: (key: any) => string;
  pinnedNotification?: boolean;
  togglePinnedNotification?: () => void;
  familyMembers?: NguoiThan[];
  onTriggerEmergency?: () => void;
  onSelectImage?: () => void;
  onOpenOutsideMode?: () => void;
  showFloatingBall?: boolean;
  setShowFloatingBall?: (val: boolean) => void;
}

export function AppMenuModal({
  isOpen,
  onClose,
  setView,
  t,
  pinnedNotification,
  togglePinnedNotification,
  familyMembers = [],
  onTriggerEmergency,
  onSelectImage,
  onOpenOutsideMode,
  showFloatingBall = true,
  setShowFloatingBall
}: AppMenuModalProps) {

  /**
   * ⚠️ PHÍM ESC ĐÓNG LỚP PHỦ — thêm 19/9/2026.
   *
   * Đo cùng ngày: `grep "Escape"` trên cả `src/` ra 0 kết quả. Người dùng bàn
   * phím (và người dùng trình đọc màn hình) mở tấm thẻ này ra thì không có cách
   * nào thoát ngoài việc đi tìm nút X bằng phím Tab — §4.6 nói phải LUÔN có lối
   * ra, và một lối ra chỉ bấm được bằng chuột thì không phải lối ra cho họ.
   *
   * ⚠️ CHỈ GẮN KHI ĐANG MỞ. Gắn thường trực thì mỗi lần bấm Esc ở màn khác cũng
   * chạy qua hàm này — vô hại nhưng là rác, và rác kiểu đó hay biến thành lỗi.
   */
  useEffect(() => {
    if (!isOpen) return undefined;
    const khiBam = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', khiBam);
    return () => window.removeEventListener('keydown', khiBam);
  }, [isOpen, onClose]);

  /**
   * ⚠️ `null` KHI CHƯA CÓ AI — KHÔNG CÓ SỐ DỰ PHÒNG.
   *
   * Bản trước rơi về `{ name: 'Người thân', phone: '0988888888' }`. Đó là số
   * thật của một người lạ, và nút bấm nó tên là "Gọi Cho Con Cháu". Một cụ
   * đang hoảng bấm vào đấy sẽ gọi cho người không quen — và tin rằng mình vừa
   * gọi cho con.
   *
   * Chưa thêm ai thì đưa bác tới màn thêm người thân, đừng quay số bừa.
   */
  /*
   * Đã lập đội phản ứng nhanh thì gọi đúng người "gọi đầu tiên" — mọi nút gọi
   * con cháu trong app phải trỏ CÙNG một người.
   */
  const nguoiDoi = nguoiGoiDauTien();
  const firstContact = nguoiDoi
    ? { name: nguoiDoi.ten, phone: nguoiDoi.dienThoai }
    : familyMembers && familyMembers.length > 0
      ? familyMembers[0]
      : null;

  const handleCall = () => {
    onClose();
    if (!firstContact?.phone) { setView('family'); return; }
    window.open(`tel:${firstContact?.phone}`, '_self');
  };

  const handleSosSms = () => {
    onClose();
    const text = `[KHOAN ĐÃ - CẦU CỨU] Bố/Mẹ đang gặp tình huống nghi ngờ lừa đảo. Con hãy gọi lại ngay cho bố mẹ nhé!`;
    if (!firstContact?.phone) { setView('family'); return; }
    window.open(`sms:${firstContact?.phone}?body=${encodeURIComponent(text)}`, '_self');
  };

  const handleGo = (view: ViewState) => {
    onClose();
    setView(view);
  };

  const handleEmergency = () => {
    onClose();
    if (onTriggerEmergency) {
      onTriggerEmergency();
    } else {
      setView('warning');
    }
  };

  const lang = (() => { try { return localStorage.getItem('lang') === 'en' ? 'en' as const : 'vi' as const; } catch { return 'vi' as const; } })();


  return (
    <AnimatePresence>
      {isOpen && (
      <div key="menu-tac-vu" className="fixed inset-0 z-[140] flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6">
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#1b0a45]/60"
        />

        {/* Modal Sheet - Optimized for Mobile & iPad/Tablet */}
        <motion.div
          /*
            ⚠️ KHÔNG BẮT ĐẦU Ở NGOÀI MÀN HÌNH.
            `initial={{ y: '100%' }}` đẩy tấm thẻ xuống dưới đáy rồi trông chờ
            hiệu ứng kéo nó về 0. Hiệu ứng nào không chạy — máy bật "giảm chuyển
            động", trang không được vẽ, hay WebView chặn requestAnimationFrame —
            thì tấm thẻ NẰM NGOÀI MÀN HÌNH VĨNH VIỄN. Người dùng bấm Menu tác vụ
            và thấy không có gì hiện ra, đo trên máy thật 20/8/2026.

            Đây đúng cái bẫy đã ghi trong `App.tsx` cho thanh điều hướng: hiệu
            ứng không được quyết định VỊ TRÍ hay việc nội dung có hiện hay không.
            Nó chỉ được làm đẹp thêm cho thứ vốn đã đúng chỗ.

            Giờ chỉ chạy độ mờ và một quãng trượt NGẮN (24px). Hiệu ứng hỏng thì
            tệ nhất là thẻ hiện ra không mượt — vẫn đọc được, vẫn bấm được.
          */
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0 }}
          transition={{ type: 'spring', damping: 26, stiffness: 280 }}
 className="relative w-full max-w-lg md:max-w-2xl lg:max-w-3xl nen-kinh rounded-t-[2.25rem] sm:rounded-[2.25rem] overflow-hidden max-h-[92vh] flex flex-col z-10 shadow-[0_-20px_60px_-10px_rgba(30,10,70,0.5)]"
        >
          {/* Header - Large & Bold */}
          <div className="flex shrink-0 items-center justify-between gap-3 px-5 pt-5 pb-2">
            <h3 className="text-[1.5rem] font-bold text-[#2b1064]">{t("Khi bác đang lo")}</h3>
            <button aria-label={t("Đóng")} title={t("Đóng menu")} onClick={onClose} className="nut-ve kinh-noi rounded-full">
              <X size={26} aria-hidden="true" />
            </button>
          </div>

          {/*
            ⚠️ BẢY MỤC, KHÔNG PHẢI MƯỜI BA — RÚT GỌN 19/8/2026.

            Menu cũ có 13 mục trong 3 nhóm. Với người cao tuổi, một danh sách dài
            không phải là "nhiều lựa chọn" mà là một bài kiểm tra trí nhớ giữa
            lúc đang hoảng: phải đọc hết 13 dòng rồi mới quyết được bấm cái nào.

            ⚠️ KHÔNG MỤC NÀO BỊ MẤT ĐƯỜNG VÀO. Sáu mục gỡ khỏi đây đều còn lối
            khác, đã kiểm từng cái:
              · Lịch sử · Gia đình · Tra cứu   → thanh điều hướng
              · Bóng nổi · Mô phỏng màn khoá   → Cài đặt
              · Ghim thông báo · Quyền riêng tư → Hồ sơ (và nút "Ghim tin" ở đầu
                                                 màn chính)
            Trước khi gỡ thêm mục nào, kiểm nó còn đường vào nào không — gỡ một
            chức năng khỏi menu mà không còn lối khác là làm mất nó, im lặng.

            Thứ tự cũng có chủ đích: ba việc làm khi ĐANG LO đứng trên cùng, vì
            đó là lúc người ta mở menu này.
          */}

          <div className="overflow-y-auto px-5 pt-2 pb-6 flex flex-col gap-3.5">

            {/* ── Khi bác đang lo ─────────────────────────────────────── */}
            <div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  data-vai-tro="nut-chinh"
                  onClick={handleEmergency}
                  className="nut-do rounded-[28px] p-4 flex items-center gap-3.5 text-left"
                >
                  <span className="giot" style={{ color: "#b91c1c" }}>
                    <ShieldAlert size={24} />
                  </span>
                  <span className="min-w-0">
                    <span className="font-black text-[17px] leading-tight block">{t("Dừng lại 60 giây")}</span>
                  </span>
                </button>

                <button
                  data-vai-tro="nut-chinh"
                  onClick={handleCall}
                  className="nut-xanh rounded-[28px] p-4 flex items-center gap-3.5 text-left"
                >
                  <span className="giot" style={{ color: "#046245" }}>
                    <PhoneCall size={24} />
                  </span>
                  <span className="min-w-0">
                    <span className="font-black text-[17px] leading-tight block">{t("Gọi Cho Con Cháu")}</span>
                    {/*
                      ⚠️ `firstContact?.name` — CÓ DẤU `?`, ĐỪNG BỎ.
                      `firstContact` là `null` khi bác chưa thêm người thân nào,
                      và đó là trạng thái MẶC ĐỊNH của app (dữ liệu mẫu bịa đã
                      bỏ từ lâu). Bản trước đọc thẳng thuộc tính `name` mà thiếu
                      dấu hỏi, nên ném TypeError; hàng rào lỗi chặn cả menu, và
                      bác bấm "Menu tác vụ" thì không vào được — báo 4/9/2026.
                      Chưa có ai thì nói thẳng là chưa có, đúng như `handleCall`
                      vốn đã đưa bác sang màn Gia đình trong trường hợp đó.
                    */}
                    <span className="text-[14px] text-white font-medium block mt-0.5">
                      {firstContact?.name ?? t("Chưa có ai — bấm để thêm")}
                    </span>
                  </span>
                </button>

              </div>
            </div>
            {/*
              ⚠️ §11 — "Soạn tin", KHÔNG phải "gửi tự động".
              Nút này MỞ ứng dụng tin nhắn; người bấm Gửi là bác. Nhãn cũ ghi
              "Gửi SMS tự động đến số người thân" — hứa một việc app không làm.
            */}
            <NhomHang>
              <HangMuc Icon={MessageSquare} nhan={t("Soạn tin nhắn cho con cháu")} onClick={handleSosSms} />
              <HangMuc Icon={ShieldCheck} nhan={tra(TRUNG_TAM_BAO_VE, 'CENTER_MENU', lang)} onClick={() => handleGo('trung_tam_bao_ve')} />
              <HangMuc Icon={Radio} nhan={chuTienIch(TIEN_ICH, 'TIEU_DE', lang)} onClick={() => handleGo('tien_ich')} />
              <HangMuc Icon={Settings} nhan={t("Cài Đặt")} onClick={() => handleGo('settings')} />
            </NhomHang>
            {/*
              ⚠️ KHỐI "KIỂM TRA NGAY" ĐÃ BỎ — 5/9/2026, người dùng yêu cầu.
              Ba thẻ cũ (Chạm Để Nói · Quét Ảnh Chụp · Cẩm Nang & Hotline) KHÔNG
              mất đường vào: `voice` và chọn ảnh mỗi thứ còn bốn lối khác, `learn`
              còn năm lối ngay ở trang chủ. Đã kiểm trước khi bỏ.

              Menu này là thứ bác mở khi đang lo. Càng ít ô phải đọc càng tốt —
              giữ lại đúng phần "khi bác đang lo" và Cài đặt.
              ⚠️ Thêm lại thì phải đếm lại số ô: mỗi ô thêm là một giây chần chừ.
            */}

          </div>

        </motion.div>
      </div>
      )}
    </AnimatePresence>
  );
}
