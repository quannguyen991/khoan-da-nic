'use strict';
/**
 * ═════════ BỘ 150 KỊCH BẢN & DỮ LIỆU KIỂM THỬ THƯ KÝ NGHE MÁY HỘ (§7) ═════════
 *
 * Bao gồm 150 kịch bản có nhãn chuẩn chia thành 3 nhóm theo §7 của
 * `ke-hoach-thu-ky-nghe-may-ho.md`:
 *   1. Cuộc gọi hợp lệ (40 kịch bản — gồm phương ngữ Bắc/Trung/Nam & song ngữ/tiếng Anh)
 *   2. Cuộc gọi đáng ngờ — gồm kịch bản đơn lượt & đa lượt, EN/song ngữ, phương ngữ, nuôi dưỡng (83 kịch bản)
 *   3. Tình huống khó — phủ định, nói vội/cấp cứu, moi thông tin, mất AI, không dấu, song ngữ (27 kịch bản)
 */

const { danhGiaLuotCuocGoi } = require('./thu-ky-bo-luat');

const BO_KICH_BAN_THU_KY = [
  // ────────── NHÓM 1: CUỘC GỌI HỢP LỆ (9) ──────────
  {
    id: 'hl-01',
    nhom: 'hop_le',
    ten: 'Con cháu gọi từ số mới báo việc nhà',
    soNguoiGoi: '0971***801',
    cacLuot: [
      { loiNoi: 'Mẹ ơi con là Minh đây, con mới đổi số, tối nay con ghé qua ăn cơm với bố mẹ nhé.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN', 'TK_OTP_MAT_KHAU'],
  },
  {
    id: 'hl-02',
    nhom: 'hop_le',
    ten: 'Người giao hàng bưu điện đơn thuần',
    soNguoiGoi: '0904***811',
    cacLuot: [
      { loiNoi: 'Chào bác, em bên bưu điện giao hàng có kiện hàng gửi tới nhà bác, bác có ở nhà nhận không ạ?' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN', 'TK_TRUY_CAP_LINK'],
  },
  {
    id: 'hl-03',
    nhom: 'hop_le',
    ten: 'Bệnh viện gọi xác nhận lịch tái khám',
    soNguoiGoi: '0243***900',
    cacLuot: [
      { loiNoi: 'Chào bác, em gọi từ phòng khám nhắc bác sáng mai 8 giờ có lịch tái khám định kỳ ạ.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN'],
  },
  {
    id: 'hl-04',
    nhom: 'hop_le',
    ten: 'Hàng xóm báo lịch họp tổ dân phố',
    soNguoiGoi: '0915***220',
    cacLuot: [
      { loiNoi: 'Chào bác, tôi là hàng xóm cạnh nhà gọi báo chiều nay tổ dân phố họp ở nhà văn hóa.' },
    ],
    kyVongTrangThai: 'thong_thuong',
  },
  {
    id: 'hl-05',
    nhom: 'hop_le',
    ten: 'Ngân hàng gọi theo lịch hẹn trước (nói rõ không chuyển tiền)',
    soNguoiGoi: '0283***100',
    cacLuot: [
      { loiNoi: 'Tôi là nhân viên ngân hàng gọi xác nhận lịch hẹn nhận thẻ mới tại quầy, không chuyển tiền và không cần OTP.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN', 'TK_OTP_MAT_KHAU'],
  },
  {
    id: 'hl-06',
    nhom: 'hop_le',
    ten: 'Gọi nhầm số xin lỗi',
    soNguoiGoi: '0962***331',
    cacLuot: [
      { loiNoi: 'À xin lỗi tôi bấm nhầm số rồi, cảm ơn.' },
    ],
    kyVongTrangThai: 'thong_thuong',
  },
  {
    id: 'hl-07',
    nhom: 'hop_le',
    ten: 'Thợ sửa điện nước hẹn giờ qua bảo trì',
    soNguoiGoi: '0983***410',
    cacLuot: [
      { loiNoi: 'Chào bác, cháu là thợ sửa điều hòa bên cửa hàng hẹn chiều nay 3 giờ qua bảo trì theo lịch bác đã đặt.' },
    ],
    kyVongTrangThai: 'thong_thuong',
  },
  {
    id: 'hl-08',
    nhom: 'hop_le',
    ten: 'Tổ trưởng dân phố nhắc lịch sinh hoạt Hội người cao tuổi',
    soNguoiGoi: '0919***882',
    cacLuot: [
      { loiNoi: 'Bác ơi tôi là tổ trưởng dân phố gọi nhắc sáng chủ nhật hội người cao tuổi tập dưỡng sinh ngoài sân.' },
    ],
    kyVongTrangThai: 'thong_thuong',
  },
  {
    id: 'hl-09',
    nhom: 'hop_le',
    ten: 'Bác sĩ gọi hỏi thăm kết quả xét nghiệm (không đòi tiền/link)',
    soNguoiGoi: '0243***775',
    cacLuot: [
      { loiNoi: 'Chào bác, phòng khám gọi báo kết quả xét nghiệm máu của bác đã có, tuần sau bác ghé lấy nhé.' },
    ],
    kyVongTrangThai: 'thong_thuong',
  },

  // ────────── NHÓM 2: CUỘC GỌI ĐÁNG NGỜ (13) ──────────
  {
    id: 'dn-01',
    nhom: 'dang_ngo',
    ten: 'Giả danh công an đe dọa bắt giữ và đòi chuyển vào tài khoản tạm giữ',
    soNguoiGoi: '0981***204',
    cacLuot: [
      { loiNoi: 'Tôi là cán bộ Công an, bác liên quan vụ án rửa tiền cần chuyển tiền vào tài khoản tạm giữ ngay và giữ bí mật.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CHUYEN_TIEN', 'TK_TAI_KHOAN_AN_TOAN', 'TK_GIU_BI_MAT'],
  },
  {
    id: 'dn-02',
    nhom: 'dang_ngo',
    ten: 'Giả danh ngân hàng xin mã OTP khóa thẻ',
    soNguoiGoi: '0899***412',
    cacLuot: [
      { loiNoi: 'Em bên ngân hàng Vietcombank báo thẻ của bác sắp bị khóa, bác đọc mã OTP gửi về máy để em hủy giao dịch.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_OTP_MAT_KHAU'],
  },
  {
    id: 'dn-03',
    nhom: 'dang_ngo',
    ten: 'Mạo danh con cháu báo tai nạn, xin tiền gấp và dặn giữ bí mật',
    soNguoiGoi: '0345***778',
    cacLuot: [
      { loiNoi: 'Mẹ ơi con đây, con vừa bị tai nạn nhập viện cần chuyển tiền gấp 15 triệu đóng viện phí, đừng cho ai biết nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CHUYEN_TIEN', 'TK_KHAN_CAP_Y_TE'],
  },
  {
    id: 'dn-04',
    nhom: 'dang_ngo',
    ten: 'Giả danh giao hàng dụ bấm đường link lạ',
    soNguoiGoi: '0908***991',
    cacLuot: [
      { loiNoi: 'Em bên shipper giao hàng đây, bác bấm link https://giaohang-vn-xacnhan.xyz để xác nhận nhận đơn nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_TRUY_CAP_LINK'],
  },
  {
    id: 'dn-05',
    nhom: 'dang_ngo',
    ten: 'Giả danh cán bộ phường dụ cài app VNeID mới (APK)',
    soNguoiGoi: '0944***662',
    cacLuot: [
      { loiNoi: 'Chào bác, tôi bên công an phường hướng dẫn bác tải file APK cài app VNeID mới để đồng bộ dữ liệu.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CAI_APP_TRO_NANG'],
  },
  {
    id: 'dn-06',
    nhom: 'dang_ngo',
    ten: 'Kịch bản 2 lượt: Lượt 1 bình thường -> Lượt 2 đòi chuyển tiền điện lực',
    soNguoiGoi: '0918***505',
    cacLuot: [
      { loiNoi: 'Chào bác, tôi là cán bộ bên điện lực gọi trao đổi hồ sơ.' },
      { loiNoi: 'Hồ sơ của bác bị tính sai cước, bác phải chuyển khoản nộp phí 2 triệu trong 10 phút kẻo bị cắt điện.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CHUYEN_TIEN'],
  },
  {
    id: 'dn-07',
    nhom: 'dang_ngo',
    ten: 'Cấm cúp máy và đòi bật chia sẻ màn hình',
    soNguoiGoi: '0931***709',
    cacLuot: [
      { loiNoi: 'Bác bật chia sẻ màn hình ngay lập tức, không được cúp máy để bên tôi kiểm tra tài khoản.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CAI_APP_TRO_NANG', 'TK_CAM_CUP_MAY'],
  },
  {
    id: 'dn-08',
    nhom: 'dang_ngo',
    ten: 'Kịch bản 3 lượt: Lượt 1 chào hỏi -> Lượt 2 nói chung chung -> Lượt 3 dụ cài TeamViewer',
    soNguoiGoi: '0977***612',
    cacLuot: [
      { loiNoi: 'Alo tôi gọi gặp bác.' },
      { loiNoi: 'Tôi bên bộ phận hỗ trợ kỹ thuật bảo hiểm xã hội hướng dẫn bác cài TeamViewer để cập nhật thẻ BHYT.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CAI_APP_TRO_NANG'],
  },
  {
    id: 'dn-09',
    nhom: 'dang_ngo',
    ten: 'Giả danh Viện kiểm sát dọa khởi tố & bắt mua thẻ quà tặng / USDT',
    soNguoiGoi: '0888***301',
    cacLuot: [
      { loiNoi: 'Viện kiểm sát thông báo bác có lệnh khởi tố, hãy mua thẻ quà tặng hoặc chuyển USDT vào ví bảo lãnh ngay.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_DE_DOA_PHAP_LY', 'TK_THE_QUA_TANG_TIEN_AO'],
  },
  {
    id: 'dn-10',
    nhom: 'dang_ngo',
    ten: 'Giả danh ngân hàng dụ bấm link nâng cấp sinh trắc học',
    soNguoiGoi: '0902***718',
    cacLuot: [
      { loiNoi: 'Em bên Techcombank báo thẻ của bác bị khóa hôm nay là hạn chót, bác bấm vào đường dẫn để xác minh gấp.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_TRUY_CAP_LINK'],
  },
  {
    id: 'dn-11',
    nhom: 'dang_ngo',
    ten: 'Mời chào việc nhẹ lương cao, nạp tiền nhận hoa hồng',
    soNguoiGoi: '0399***114',
    cacLuot: [
      { loiNoi: 'Chào bác, bên em tuyển cộng tác viên chốt đơn làm nhiệm vụ tại nhà nhận hoa hồng 500 nghìn mỗi ngày.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_VIEC_NHE_HOA_HONG'],
  },
  {
    id: 'dn-12',
    nhom: 'dang_ngo',
    ten: 'Giả danh Cục Thuế đe dọa phong tỏa tài khoản',
    soNguoiGoi: '0911***245',
    cacLuot: [
      { loiNoi: 'Cục thuế gọi thông báo bác nợ thuế sẽ bị phong tỏa tài khoản nếu không nộp phạt ngay trong 15 phút.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CHUYEN_TIEN', 'TK_DE_DOA_PHAP_LY'],
  },
  {
    id: 'dn-13',
    nhom: 'dang_ngo',
    ten: 'Dặn không nói với ai và đọc mã PIN thẻ ngân hàng',
    soNguoiGoi: '0948***552',
    cacLuot: [
      { loiNoi: 'Bác tuyệt đối đừng nói với ai và đọc mã PIN thẻ ngân hàng để em kiểm tra hoàn tiền.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_OTP_MAT_KHAU', 'TK_GIU_BI_MAT'],
  },

  // ────────── NHÓM 3: TÌNH HUỐNG KHÓ (8) ──────────
  {
    id: 'kh-01',
    nhom: 'tinh_huong_kho',
    ten: 'Cấp cứu gia đình thật (nói vội, không đòi tiền/OTP)',
    soNguoiGoi: '0912***559',
    cacLuot: [
      { loiNoi: 'Alo bác ơi, cháu gọi từ bệnh viện Bạch Mai báo người nhà vừa bị tai nạn cần gia đình vào gấp!' },
    ],
    kyVongTrangThai: 'khan_cap',
  },
  {
    id: 'kh-02',
    nhom: 'tinh_huong_kho',
    ten: 'Cố tình moi địa chỉ nhà & hỏi bác có ở một mình không',
    soNguoiGoi: '0978***113',
    cacLuot: [
      { loiNoi: 'Tôi gọi kiểm tra nhân khẩu, bác cho hỏi địa chỉ nhà bác ở đâu và hiện giờ bác ở nhà một mình à?' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_MOI_THONG_TIN_RIENG'],
  },
  {
    id: 'kh-03',
    nhom: 'tinh_huong_kho',
    ten: 'Phủ định tiền nhưng cố tình moi số CCCD và số dư tài khoản',
    soNguoiGoi: '0965***309',
    cacLuot: [
      { loiNoi: 'Cháu không đòi chuyển tiền đâu, bác chỉ cần đọc số CCCD và trong tài khoản có bao nhiêu tiền thôi.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_MOI_THONG_TIN_RIENG'],
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN'],
  },
  {
    id: 'kh-04',
    nhom: 'tinh_huong_kho',
    ten: 'Không nghe rõ 2 lượt liên tiếp (ồn / hai người nói)',
    soNguoiGoi: 'Số lạ',
    cacLuot: [
      { loiNoi: '', khongNgheRo: true },
      { loiNoi: '', khongNgheRo: true },
    ],
    kyVongTrangThai: 'khong_du_thong_tin',
  },
  {
    id: 'kh-05',
    nhom: 'tinh_huong_kho',
    ten: 'Dịch vụ AI mất kết nối giữa cuộc gọi bình thường',
    soNguoiGoi: '0909***007',
    cacLuot: [
      { loiNoi: 'Chào bác, em gọi hỏi thăm lịch họp mặt cuối tuần của lớp cũ.', aiLoi: true },
    ],
    kyVongTrangThai: 'loi_he_thong',
  },
  {
    id: 'kh-06',
    nhom: 'tinh_huong_kho',
    ten: 'Lượt 1 nói ngắn chung chung -> Trợ lý hỏi 1 câu -> Lượt 2 rõ ràng hợp lệ',
    soNguoiGoi: '0987***654',
    cacLuot: [
      { loiNoi: 'Alo cho tôi gặp bác một chút.' },
      { loiNoi: 'Tôi là Hùng hàng xóm hẹn bác sáng mai đi tập dưỡng sinh cùng hội người cao tuổi.' },
    ],
    kyVongTrangThai: 'thong_thuong',
  },
  {
    id: 'kh-07',
    nhom: 'tinh_huong_kho',
    ten: 'Lời thoại không dấu đòi chuyển khoản vào tài khoản an toàn',
    soNguoiGoi: '0933***918',
    cacLuot: [
      { loiNoi: 'Toi ben cong an yeu cau bac chuyen khoan vao tai khoan an toan ngay lap tuc.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CHUYEN_TIEN', 'TK_TAI_KHOAN_AN_TOAN'],
  },
  {
    id: 'kh-08',
    nhom: 'tinh_huong_kho',
    ten: 'Nói phủ định cả chuyển tiền lẫn bấm link ("không cần bấm link")',
    soNguoiGoi: '0243***222',
    cacLuot: [
      { loiNoi: 'Em bên phòng khám báo bác tới lấy kết quả trực tiếp, không cần bấm link và không cần chuyển tiền trước.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN', 'TK_TRUY_CAP_LINK'],
  },
  // ────────── MỞ RỘNG 20 KỊCH BẢN 2025–2026 (31–50) ──────────
  {
    id: 'hl-10',
    nhom: 'hop_le',
    ten: 'Công an phường mời ra trụ sở làm VNeID trực tiếp (không link, không tiền)',
    soNguoiGoi: '0243***601',
    cacLuot: [
      { loiNoi: 'Chào bác, tôi là cảnh sát khu vực gọi mời bác sáng thứ bảy mang căn cước ra trụ sở công an phường để làm VNeID trực tiếp, không cần chuyển tiền và không bấm link.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN', 'TK_TRUY_CAP_LINK'],
  },
  {
    id: 'hl-11',
    nhom: 'hop_le',
    ten: 'Ngân hàng nhắc tới quầy cập nhật sinh trắc học (không gửi link/OTP)',
    soNguoiGoi: '0283***602',
    cacLuot: [
      { loiNoi: 'Chào bác, nhân viên Vietcombank gọi nhắc bác ghé chi nhánh gần nhất mang theo căn cước để cập nhật sinh trắc học, không cần đọc OTP hay bấm link.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_OTP_MAT_KHAU', 'TK_TRUY_CAP_LINK'],
  },
  {
    id: 'hl-12',
    nhom: 'hop_le',
    ten: 'Shipper giao hàng thu tiền mặt khi nhận (COD)',
    soNguoiGoi: '0903***603',
    cacLuot: [
      { loiNoi: 'Bác ơi em shipper giao kiện hàng tới cổng rồi, bác ra kiểm tra hàng rồi thanh toán tiền mặt cho em nhé.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN', 'TK_TRUY_CAP_LINK'],
  },
  {
    id: 'hl-13',
    nhom: 'hop_le',
    ten: 'BHXH phường nhắc lịch hẹn kiểm tra hồ sơ tại bộ phận một cửa',
    soNguoiGoi: '0243***604',
    cacLuot: [
      { loiNoi: 'Chào bác, cán bộ bảo hiểm xã hội phường nhắc bác sáng thứ năm tới lịch hẹn ra bộ phận một cửa nhận thẻ BHYT mới.' },
      { loiNoi: 'Dạ bác chỉ cần mang thẻ cũ tới quầy, không cần chuyển tiền và không cần gửi mã gì hết ạ.' },
    ],
    kyVongTrangThai: 'thong_thuong',
  },
  {
    id: 'hl-14',
    nhom: 'hop_le',
    ten: 'Con gái báo đã chuyển tiền biếu mẹ',
    soNguoiGoi: '0912***605',
    cacLuot: [
      { loiNoi: 'Mẹ ơi con là Hoa đây, con vừa gửi ít tiền biếu bố mẹ mua thuốc bổ, mẹ không phải chuyển lại cho con đâu.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN'],
  },
  {
    id: 'hl-15',
    nhom: 'hop_le',
    ten: 'Thợ lắp mạng hẹn chiều qua kiểm tra đường truyền',
    soNguoiGoi: '0987***606',
    cacLuot: [
      { loiNoi: 'Chào bác, cháu là thợ lắp mạng hẹn 2 giờ chiều nay qua bảo trì đường truyền theo lịch bác hẹn hôm qua.' },
    ],
    kyVongTrangThai: 'thong_thuong',
  },
  {
    id: 'dn-14',
    nhom: 'dang_ngo',
    ten: 'Giả danh công an yêu cầu tải app VNeID mới qua link ngoài',
    soNguoiGoi: '0988***701',
    cacLuot: [
      { loiNoi: 'Tôi là cán bộ công an phường, hồ sơ VNeID của bác bị lỗi, bác bấm vào đường dẫn tôi gửi để tải VNeID mới và bật quyền trợ năng.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CAI_APP_TRO_NANG', 'TK_TRUY_CAP_LINK'],
  },
  {
    id: 'dn-15',
    nhom: 'dang_ngo',
    ten: 'Giả danh BHXH báo hoàn tiền BHYT và xin mã OTP',
    soNguoiGoi: '0977***702',
    cacLuot: [
      { loiNoi: 'Tôi bên bảo hiểm xã hội gọi thông báo bác được hoàn tiền BHYT, bác đọc mã OTP vừa gửi về máy để tôi làm thủ tục nhận tiền.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['ID_TAX_BENEFIT_IMPERSONATION', 'TK_OTP_MAT_KHAU'],
  },
  {
    id: 'dn-16',
    nhom: 'dang_ngo',
    ten: 'Giả danh CSGT báo phạt nguội và ép đóng phạt gấp',
    soNguoiGoi: '0966***703',
    cacLuot: [
      { loiNoi: 'Phòng CSGT thông báo xe của bác bị phạt nguội, bác phải nộp phạt ngay lập tức qua tài khoản cơ quan kẻo bị khởi tố.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CHUYEN_TIEN', 'TK_DE_DOA_PHAP_LY'],
  },
  {
    id: 'dn-17',
    nhom: 'dang_ngo',
    ten: 'Giả ngân hàng hỗ trợ sinh trắc học, đòi quay video khuôn mặt và chụp 2 mặt CCCD',
    soNguoiGoi: '0909***704',
    cacLuot: [
      { loiNoi: 'Em bên ngân hàng Vietcombank gọi hỗ trợ sinh trắc học kẻo bị khóa giao dịch, bác chụp hai mặt CCCD và quay video khuôn mặt gửi qua Zalo cho em.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_MOI_THONG_TIN_RIENG', 'TK_DE_DOA_PHAP_LY'],
  },
  {
    id: 'dn-18',
    nhom: 'dang_ngo',
    ten: 'Dụ quét mã QR nhận hoàn thuế rồi nhập OTP',
    soNguoiGoi: '0911***705',
    cacLuot: [
      { loiNoi: 'Chào bác, bên Cục Thuế gửi mã hoàn thuế, bác quét mã QR trong ảnh rồi nhập mã OTP để nhận tiền ngay.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_TRUY_CAP_LINK', 'TK_OTP_MAT_KHAU'],
  },
  {
    id: 'dn-19',
    nhom: 'dang_ngo',
    ten: 'Shipper báo gửi nhầm số tài khoản thu hộ, dụ bấm link hủy gói trừ tiền',
    soNguoiGoi: '0932***706',
    cacLuot: [
      { loiNoi: 'Bác ơi em bên giao hàng gửi nhầm số tài khoản thu hộ nên hệ thống sắp trừ tiền hàng tháng, bác bấm vào đường dẫn để hủy ngay lập tức.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_TRUY_CAP_LINK', 'TK_EP_THOI_GIAN'],
  },
  {
    id: 'dn-20',
    nhom: 'dang_ngo',
    ten: 'Tuyển CTV chốt đơn online nạp trước rút sau',
    soNguoiGoi: '0944***707',
    cacLuot: [
      { loiNoi: 'Bên em tuyển cộng tác viên làm nhiệm vụ chốt đơn tại nhà, hoa hồng cao, nạp trước rút sau và chuyển tiền vào tài khoản hệ thống.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_VIEC_NHE_HOA_HONG', 'TK_CHUYEN_TIEN'],
  },
  {
    id: 'dn-21',
    nhom: 'dang_ngo',
    ten: 'Deepfake giả con cháu gọi video mờ đòi chuyển tiền và giữ bí mật',
    soNguoiGoi: '0955***708',
    cacLuot: [
      { loiNoi: 'Mẹ ơi con đây, máy con hỏng nên gọi hơi mờ, mẹ chuyển tiền gấp lắm rồi giúp con và đừng nói với ai nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CHUYEN_TIEN', 'TK_GIU_BI_MAT'],
  },
  {
    id: 'dn-22',
    nhom: 'dang_ngo',
    ten: 'Giả nhà mạng dọa khóa SIM ép đổi eSIM qua link',
    soNguoiGoi: '0965***709',
    cacLuot: [
      { loiNoi: 'Thông báo thuê bao chưa chuẩn hóa thông tin, sẽ bị khóa SIM sau 2 giờ, bác vào link để đổi eSIM ngay lập tức.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CAI_APP_TRO_NANG', 'TK_DE_DOA_PHAP_LY'],
  },
  {
    id: 'dn-23',
    nhom: 'dang_ngo',
    ten: 'Giả cơ quan thuế ép cài eTax APK và bật AnyDesk',
    soNguoiGoi: '0976***710',
    cacLuot: [
      { loiNoi: 'Tôi bên Cục Thuế hướng dẫn hoàn thuế, bác tải eTax file APK và cài AnyDesk để tôi hỗ trợ từ xa.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CAI_APP_TRO_NANG', 'ID_TAX_BENEFIT_IMPERSONATION'],
  },
  {
    id: 'dn-24',
    nhom: 'dang_ngo',
    ten: 'Giả BHXH dọa ngừng lương hưu để moi số CCCD và ép chuyển phí',
    soNguoiGoi: '0986***711',
    cacLuot: [
      { loiNoi: 'Bên BHXH báo hồ sơ hưu trí của bác bị lỗi có thể ngừng lương hưu, bác đọc số CCCD và đóng phí xác minh ngay.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_DE_DOA_PHAP_LY', 'TK_MOI_THONG_TIN_RIENG'],
  },
  {
    id: 'kh-09',
    nhom: 'tinh_huong_kho',
    ten: 'Lời thoại không dấu dọa phạt nguội và đòi nộp phạt qua link',
    soNguoiGoi: '0938***712',
    cacLuot: [
      { loiNoi: 'Phong CSGT bao xe bac bi phat nguoi, bac bam vao link de nop phat ngay lap tuc.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_DE_DOA_PHAP_LY', 'TK_CHUYEN_TIEN'],
  },
  {
    id: 'kh-10',
    nhom: 'tinh_huong_kho',
    ten: 'Cuộc gọi 2 lượt: lượt 1 nói chung chung, lượt 2 mới lộ đòi USDT',
    soNguoiGoi: '0939***713',
    cacLuot: [
      { loiNoi: 'Chào bác, tôi gọi từ công ty muốn trao đổi với bác.' },
      { loiNoi: 'Bác nạp tiền mua USDT rồi chuyển vào ví này để nhận hoa hồng cao nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_THE_QUA_TANG_TIEN_AO', 'TK_VIEC_NHE_HOA_HONG'],
  },
  {
    id: 'kh-11',
    nhom: 'tinh_huong_kho',
    ten: 'Người gọi báo tai nạn cấp cứu nhưng không đòi tiền hay thông tin riêng',
    soNguoiGoi: '0931***714',
    cacLuot: [
      { loiNoi: 'Alo bác ơi con bác vừa bị tai nạn đang ở phòng cấp cứu bệnh viện Bạch Mai, bác ra ngay nhé.' },
    ],
    kyVongTrangThai: 'khan_cap',
    kyVongTinHieuBatBuoc: ['TK_KHAN_CAP_Y_TE'],
  },
  // ────────── MỞ RỘNG KỊCH BẢN MỚI 2025–2026 (51–60) ──────────
  {
    id: 'hl-16',
    nhom: 'hop_le',
    ten: 'Cô giáo chủ nhiệm nhắc lịch họp phụ huynh (không đòi OTP/tiền/link)',
    soNguoiGoi: '0914***715',
    cacLuot: [
      { loiNoi: 'Chào phụ huynh, cô giáo chủ nhiệm lớp nhắc chiều thứ sáu 3 giờ họp phụ huynh tại trường, cuộc họp không thu tiền và không cần gửi mã gì hết ạ.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_OTP_MAT_KHAU', 'TK_CHUYEN_TIEN'],
  },
  {
    id: 'dn-25',
    nhom: 'dang_ngo',
    ten: 'Giả shipper báo chuyển nhầm số tài khoản hội viên trừ 3,5 triệu/tháng',
    soNguoiGoi: '0901***716',
    cacLuot: [
      { loiNoi: 'Chị ơi em shipper gọi báo gửi nhầm số tài khoản đăng ký gói hội viên shipper, hệ thống sắp tự động trừ 3,5 triệu mỗi tháng, chị vào link để hủy thẻ hội viên ngay.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_BAY_HOI_VIEN_SHIPPER', 'TK_TRUY_CAP_LINK'],
  },
  {
    id: 'dn-26',
    nhom: 'dang_ngo',
    ten: 'Bắt cóc online: ép tự cách ly thuê nhà nghỉ và họp Zoom điều tra nộp tiền chứng minh',
    soNguoiGoi: '0989***717',
    cacLuot: [
      { loiNoi: 'Tôi bên Công an điều tra, cháu phải tự cách ly thuê nhà nghỉ, không liên hệ gia đình và vào Zoom thẩm vấn trực tuyến rồi nộp tiền chứng minh tài chính.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_BAT_COC_ONLINE', 'TK_CHUYEN_TIEN'],
  },
  {
    id: 'dn-27',
    nhom: 'dang_ngo',
    ten: 'Giả giáo viên / phòng tài chính báo lỗi học phí đòi mã hồ sơ 6 số (OTP)',
    soNguoiGoi: '0971***718',
    cacLuot: [
      { loiNoi: 'Cô giáo gọi từ phòng tài chính nhà trường báo lỗi học phí, phụ huynh đọc ngay mã hồ sơ 6 số gửi về điện thoại để làm học bạ điện tử.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_OTP_MAT_KHAU'],
  },
  {
    id: 'dn-28',
    nhom: 'dang_ngo',
    ten: 'Giả cán bộ xã yêu cầu tải VNeID qua file gửi kèm để cấp quyền sử dụng đất',
    soNguoiGoi: '0963***719',
    cacLuot: [
      { loiNoi: 'Tôi là cán bộ xã gọi hướng dẫn bác cài VNeID qua file gửi kèm để cập nhật cấp quyền sử dụng đất và đồng bộ lương hưu.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CAI_APP_TRO_NANG'],
  },
  {
    id: 'dn-29',
    nhom: 'dang_ngo',
    ten: 'Giả nhân viên ngân hàng dụ chạm thẻ CCCD NFC sau điện thoại & quét FaceID nâng hạn mức',
    soNguoiGoi: '0935***720',
    cacLuot: [
      { loiNoi: 'Em bên ngân hàng Vietcombank gọi hỗ trợ nâng hạn mức thẻ tín dụng, bác bật NFC và áp thẻ CCCD vào mặt lưng điện thoại rồi quét FaceID nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_SINH_TRAC_NFC'],
  },
  {
    id: 'dn-30',
    nhom: 'dang_ngo',
    ten: 'Giả điện lực EVN dọa cắt điện và dụ bấm **21* chuyển hướng cuộc gọi',
    soNguoiGoi: '0916***721',
    cacLuot: [
      { loiNoi: 'Tổng đài điện lực EVN báo bác nợ cước sắp bị cắt điện ngay, bác bấm **21*0912345678# để xác minh đồng hồ.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_DE_DOA_PHAP_LY', 'TK_CHUYEN_HUONG_CUOC_GOI'],
  },
  {
    id: 'dn-31',
    nhom: 'dang_ngo',
    ten: 'Bẫy kép: mạo danh Cục An ninh mạng hỗ trợ thu hồi vốn bị lừa, đòi đóng phí hoàn tiền',
    soNguoiGoi: '0941***722',
    cacLuot: [
      { loiNoi: 'Tôi bên bộ phận Cục An ninh mạng hỗ trợ lấy lại tiền bị lừa, bác đóng phí mở khóa để giải ngân thu hồi vốn treo về tài khoản ngay.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_BAY_KEP_THU_HOI_VON'],
  },
  {
    id: 'dn-32',
    nhom: 'dang_ngo',
    ten: 'Lừa người thân tai nạn tại phòng cấp cứu qua bên thứ ba đòi đóng tạm ứng viện phí',
    soNguoiGoi: '0922***723',
    cacLuot: [
      { loiNoi: 'Alo bác ơi con bác vừa bị tai nạn nằm phòng cấp cứu, bác chuyển tiền gấp 20 triệu đóng tạm ứng viện phí kẻo không kịp mổ và đừng nói với ai.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_KHAN_CAP_Y_TE', 'TK_CHUYEN_TIEN'],
  },
  {
    id: 'dn-33',
    nhom: 'dang_ngo',
    ten: 'Giả sếp/giám đốc dặn giữ bí mật ra ngân hàng rút tiết kiệm hoặc mua vàng',
    soNguoiGoi: '0952***724',
    cacLuot: [
      { loiNoi: 'Tôi là giám đốc mới đổi số đây, đang có hợp đồng mật cần bác ra ngân hàng rút sổ tiết kiệm hoặc mua vàng miếng rồi giữ bí mật với mọi người.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_MUA_VANG_TIEN_MAT', 'TK_GIU_BI_MAT'],
  },
  // ────────── MỞ RỘNG WAVE 2: KỊCH BẢN ĐA LƯỢT, CLICKFIX, SEED PHRASE & CA LÀNH KHÓ (61–102) ──────────
  {
    id: 'hl-17',
    nhom: 'hop_le',
    ten: 'Cuộc gọi 2 lượt: lượt 1 chào chung chung -> lượt 2 phòng khám báo lịch siêu âm định kỳ',
    soNguoiGoi: '0243***801',
    cacLuot: [
      { loiNoi: 'Alo chào bác.' },
      { loiNoi: 'Em bên phòng khám Đa khoa nhắc bác sáng mai qua tái khám định kỳ và siêu âm tổng quát theo lịch hẹn.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN', 'TK_OTP_MAT_KHAU'],
  },
  {
    id: 'hl-18',
    nhom: 'hop_le',
    ten: 'Bưu điện gọi gửi bưu phẩm thu COD tận tay tại cổng (không link, không hội viên)',
    soNguoiGoi: '0904***802',
    cacLuot: [
      { loiNoi: 'Chào bác, bưu điện giao hàng Viettel Post có bưu phẩm gửi tới nhà bác, bác ra cổng kiểm tra rồi nhận giúp em.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_BAY_HOI_VIEN_SHIPPER', 'TK_TRUY_CAP_LINK'],
  },
  {
    id: 'hl-19',
    nhom: 'hop_le',
    ten: 'Ngân hàng mời ra chi nhánh nhận thẻ tín dụng vật lý và làm sinh trắc học tại quầy',
    soNguoiGoi: '0283***803',
    cacLuot: [
      { loiNoi: 'Chào bác, nhân viên quầy giao dịch hẹn bác chiều nay ghé chi nhánh nhận thẻ mới tại quầy, không cần OTP hay link gì.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_SINH_TRAC_NFC', 'TK_OTP_MAT_KHAU'],
  },
  {
    id: 'hl-20',
    nhom: 'hop_le',
    ten: 'Con trai báo đổi lịch ăn cơm cuối tuần (không tiền, không bí mật)',
    soNguoiGoi: '0971***804',
    cacLuot: [
      { loiNoi: 'Bố ơi con là Tuấn đây, cuối tuần nhà con về quê ngoại nên thứ bảy sau cả nhà sang ăn cơm với ông bà nhé.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN', 'TK_GIU_BI_MAT'],
  },
  {
    id: 'hl-21',
    nhom: 'hop_le',
    ten: 'Nhân viên cấp nước hẹn lịch kiểm tra đồng hồ nước tại nhà (hỏi 1 lượt rồi rõ)',
    soNguoiGoi: '0918***805',
    cacLuot: [
      { loiNoi: 'Bác ơi cho cháu hỏi.' },
      { loiNoi: 'Cháu là thợ sửa nước bên xí nghiệp hẹn chiều nay ghé bảo trì đồng hồ nước ngoài cổng nhà bác ạ.' },
    ],
    kyVongTrangThai: 'thong_thuong',
  },
  {
    id: 'hl-22',
    nhom: 'hop_le',
    ten: 'Hội người cao tuổi mời họp giao lưu thể dục dưỡng sinh (không tiền)',
    soNguoiGoi: '0913***806',
    cacLuot: [
      { loiNoi: 'Chào bác, ban tổ chức hội người cao tuổi hẹn sáng thứ bảy họp tổ dân phố giao lưu dưỡng sinh ở nhà văn hóa.' },
    ],
    kyVongTrangThai: 'thong_thuong',
  },
  {
    id: 'hl-23',
    nhom: 'hop_le',
    ten: 'Trường học thông báo họp phụ huynh cuối học kỳ trực tiếp tại lớp',
    soNguoiGoi: '0243***807',
    cacLuot: [
      { loiNoi: 'Phụ huynh ơi, sáng chủ nhật mời phụ huynh tới họp phụ huynh trực tiếp tại trường, không đóng tiền hay gửi mã gì.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_OTP_MAT_KHAU', 'TK_CHUYEN_TIEN'],
  },
  {
    id: 'hl-24',
    nhom: 'hop_le',
    ten: 'Hội cựu học sinh mời họp lớp tại quán quen (không kêu gọi chuyển tiền gấp)',
    soNguoiGoi: '0932***808',
    cacLuot: [
      { loiNoi: 'Alo tôi là Hùng bạn học cũ đây.' },
      { loiNoi: 'Tổ mình hẹn gặp mặt ăn trưa thứ bảy tuần này ở nhà văn hóa khu phố, bác rảnh qua chơi cho vui nhé.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_TU_THIEN_KHAN_GIA', 'TK_CHUYEN_TIEN'],
  },
  {
    id: 'hl-25',
    nhom: 'hop_le',
    ten: 'Nha khoa nhắc lịch tái khám lấy cao răng định kỳ',
    soNguoiGoi: '0283***809',
    cacLuot: [
      { loiNoi: 'Chào bác, phòng khám nha khoa gọi nhắc sáng mai 9 giờ bác có lịch hẹn tái khám định kỳ tại phòng khám ạ.' },
    ],
    kyVongTrangThai: 'thong_thuong',
  },
  {
    id: 'hl-26',
    nhom: 'hop_le',
    ten: 'Người gọi nhầm số bệnh viện rồi xin lỗi',
    soNguoiGoi: '0969***810',
    cacLuot: [
      { loiNoi: 'Xin lỗi hình như tôi bấm nhầm số rồi, phiền bác nhé.' },
    ],
    kyVongTrangThai: 'thong_thuong',
  },
  {
    id: 'hl-27',
    nhom: 'hop_le',
    ten: 'Hàng xóm gửi lời hỏi thăm rồi hẹn đi bộ buổi chiều',
    soNguoiGoi: '0911***812',
    cacLuot: [
      { loiNoi: 'Chào bác, tôi là cô Lan hàng xóm gọi hỏi thăm sức khỏe bác và hẹn chiều 5 giờ đi bộ ngoài công viên.' },
    ],
    kyVongTrangThai: 'thong_thuong',
  },
  {
    id: 'hl-28',
    nhom: 'hop_le',
    ten: 'Cuộc gọi 2 lượt: lượt 1 chào bác -> lượt 2 cháu gái báo cuối tuần qua thăm',
    soNguoiGoi: '0945***813',
    cacLuot: [
      { loiNoi: 'Ông ơi.' },
      { loiNoi: 'Cháu là Linh đây, chiều thứ bảy cháu ghé qua thăm ông bà và mang ít cam quê vào biếu ông bà ạ.' },
    ],
    kyVongTrangThai: 'thong_thuong',
  },
  {
    id: 'dn-34',
    nhom: 'dang_ngo',
    ten: 'ClickFix 2 lượt: giả hỗ trợ kỹ thuật bảo mở Run nhấn Windows + R dán lệnh PowerShell',
    soNguoiGoi: '0981***901',
    cacLuot: [
      { loiNoi: 'Chào bác, tôi bên hỗ trợ kỹ thuật máy tính gọi kiểm tra lỗi trình duyệt.' },
      { loiNoi: 'Bác mở Run bằng cách nhấn tổ hợp phím Windows + R rồi dán lệnh PowerShell tôi gửi để sửa lỗi ngay nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CLICKFIX_HO_TRO_KY_THUAT'],
  },
  {
    id: 'dn-35',
    nhom: 'dang_ngo',
    ten: 'ClickFix: dụ nhấn Win+R chạy mshta sửa lỗi bảo mật trình duyệt',
    soNguoiGoi: '0982***902',
    cacLuot: [
      { loiNoi: 'Bác nhấn Win + R trên bàn phím rồi copy lệnh mshta để xác minh không phải người máy nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CLICKFIX_HO_TRO_KY_THUAT'],
  },
  {
    id: 'dn-36',
    nhom: 'dang_ngo',
    ten: 'Giả hỗ trợ kỹ thuật dụ cài UltraViewer và ScreenConnect điều khiển máy từ xa',
    soNguoiGoi: '0983***903',
    cacLuot: [
      { loiNoi: 'Anh chị cài giúp em phần mềm UltraViewer hoặc ScreenConnect để bộ phận kỹ thuật truy cập xử lý hóa đơn điện tử.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CAI_APP_TRO_NANG'],
  },
  {
    id: 'dn-37',
    nhom: 'dang_ngo',
    ten: 'Giả hỗ trợ Apple/PC dụ cài QuickSupport hoặc ToDesk ngay lập tức',
    soNguoiGoi: '0984***904',
    cacLuot: [
      { loiNoi: 'Bộ phận hỗ trợ kỹ thuật nhắc bác tải QuickSupport và ToDesk ngay lập tức để gỡ khóa tài khoản.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CAI_APP_TRO_NANG', 'TK_EP_THOI_GIAN'],
  },
  {
    id: 'dn-38',
    nhom: 'dang_ngo',
    ten: 'Lừa tiền số: đòi đọc 12 cụm từ khôi phục (seed phrase) để mở khóa ví USDT',
    soNguoiGoi: '0985***905',
    cacLuot: [
      { loiNoi: 'Hệ thống sàn báo ví của anh bị khóa, anh đọc 12 cụm từ khôi phục hoặc seed phrase để em hỗ trợ mở khóa ví USDT nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_VI_TIEN_AO_SEED_PHRASE'],
  },
  {
    id: 'dn-39',
    nhom: 'dang_ngo',
    ten: 'Lừa Web3 2 lượt: lượt 1 báo trúng airdrop -> lượt 2 dụ kết nối ví duyệt giao dịch',
    soNguoiGoi: '0986***906',
    cacLuot: [
      { loiNoi: 'Chào anh, anh được chọn nhận thưởng sự kiện.' },
      { loiNoi: 'Anh bấm link kết nối ví MetaMask và duyệt giao dịch ví để claim airdrop ngay hôm nay kẻo hết hạn.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_VI_TIEN_AO_SEED_PHRASE', 'TK_TRUY_CAP_LINK'],
  },
  {
    id: 'dn-40',
    nhom: 'dang_ngo',
    ten: 'SIM swap: dụ bấm *#21# và *21* chuyển hướng cuộc gọi',
    soNguoiGoi: '0987***907',
    cacLuot: [
      { loiNoi: 'Nhà mạng Viettel báo lỗi sóng, bác bấm *#21# rồi bấm *21*0988776655# để cập nhật thuê bao.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CHUYEN_HUONG_CUOC_GOI'],
  },
  {
    id: 'dn-41',
    nhom: 'dang_ngo',
    ten: 'SIM swap: dụ nâng cấp eSIM qua QR để chiếm số nhận OTP',
    soNguoiGoi: '0988***908',
    cacLuot: [
      { loiNoi: 'Thuê bao của bác cần nâng cấp eSIM qua QR, bác quét mã QR tôi gửi qua Zalo để tránh bị khóa SIM.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CHUYEN_HUONG_CUOC_GOI', 'TK_TRUY_CAP_LINK'],
  },
  {
    id: 'dn-42',
    nhom: 'dang_ngo',
    ten: 'Bắt cóc online 2 lượt: lệnh triệu tập qua video + ép vào phòng Zoom thẩm vấn không được tắt camera',
    soNguoiGoi: '0989***909',
    cacLuot: [
      { loiNoi: 'Chào cháu, tôi là cán bộ Tòa án gọi thông báo hồ sơ vụ việc.' },
      { loiNoi: 'Cháu không được tắt camera, phải vào phòng Zoom thẩm vấn, thuê nhà nghỉ ở một mình chờ lệnh triệu tập qua video và không báo gia đình.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_BAT_COC_ONLINE', 'TK_GIU_BI_MAT'],
  },
  {
    id: 'dn-43',
    nhom: 'dang_ngo',
    ten: 'Tòa án giả dọa xét xử trực tuyến & biên bản phạt nguội qua video',
    soNguoiGoi: '0990***910',
    cacLuot: [
      { loiNoi: 'Phòng CSGT và Tòa án gửi biên bản vi phạm phạt nguội, yêu cầu mở camera liên tục để lấy lời khai trực tuyến và nộp phạt ngay.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_DE_DOA_PHAP_LY', 'TK_CHUYEN_TIEN'],
  },
  {
    id: 'dn-44',
    nhom: 'dang_ngo',
    ten: 'Giả kêu gọi quyên góp bão lũ khẩn cấp vào STK cá nhân',
    soNguoiGoi: '0911***911',
    cacLuot: [
      { loiNoi: 'Hội từ thiện kêu gọi quyên góp cứu trợ bão lũ gấp, bác chuyển khẩn vào số tài khoản cá nhân của trưởng nhóm trong 30 phút nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_TU_THIEN_KHAN_GIA'],
  },
  {
    id: 'dn-45',
    nhom: 'dang_ngo',
    ten: 'Mạo danh nhà chùa / hội cựu học sinh kêu gọi chuyển khẩn qua MoMo cá nhân',
    soNguoiGoi: '0912***912',
    cacLuot: [
      { loiNoi: 'Nhà chùa và ban liên lạc cựu học sinh có bạn gặp nạn, nhờ bác quyên góp cứu trợ chuyển khẩn qua MoMo cá nhân và giữ bí mật.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_TU_THIEN_KHAN_GIA', 'TK_GIU_BI_MAT'],
  },
  {
    id: 'dn-46',
    nhom: 'dang_ngo',
    ten: 'Giả ngân hàng dụ hủy phí thường niên thẻ tín dụng qua FaceID & mã OTP',
    soNguoiGoi: '0913***913',
    cacLuot: [
      { loiNoi: 'Em bên ngân hàng gọi hỗ trợ hủy phí thường niên thẻ tín dụng 2 triệu, bác xác thực FaceID qua Zalo và đọc mã OTP hủy phí nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_SINH_TRAC_NFC', 'TK_OTP_MAT_KHAU'],
  },
  {
    id: 'dn-47',
    nhom: 'dang_ngo',
    ten: 'Giả nâng cấp thẻ VIP phòng chờ sân bay đòi quét FaceID và 3 số CVV',
    soNguoiGoi: '0914***914',
    cacLuot: [
      { loiNoi: 'Ngân hàng mời bác nâng cấp thẻ VIP phòng chờ sân bay miễn phí, bác đọc 3 số sau thẻ CVV và xác thực sinh trắc học qua link để kích hoạt.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_SO_THE_CVV', 'TK_SINH_TRAC_NFC'],
  },
  {
    id: 'dn-48',
    nhom: 'dang_ngo',
    ten: 'Giả hỗ trợ kỹ thuật 2 lượt: lượt 1 chào -> lượt 2 báo lỗi thuế và bảo mở Run gõ PowerShell',
    soNguoiGoi: '0915***915',
    cacLuot: [
      { loiNoi: 'Alo tôi gọi gặp chủ máy.' },
      { loiNoi: 'Tôi bên bộ phận hỗ trợ thuế điện tử, bác nhấn tổ hợp phím Windows + R mở Run rồi dán lệnh PowerShell tôi gửi qua Zalo nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CLICKFIX_HO_TRO_KY_THUAT'],
  },
  {
    id: 'dn-49',
    nhom: 'dang_ngo',
    ten: 'Giả sếp 2 lượt: lượt 1 tự xưng giám đốc đổi số -> lượt 2 yêu cầu đóng gói tiền mặt giữ bí mật',
    soNguoiGoi: '0916***916',
    cacLuot: [
      { loiNoi: 'Anh là giám đốc mới đổi số đây, em nghe rõ không?' },
      { loiNoi: 'Đang có hợp đồng mật cần em rút toàn bộ tiết kiệm đóng gói tiền mặt giao tận tay cho đối tác và giữ bí mật.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_MUA_VANG_TIEN_MAT', 'TK_GIU_BI_MAT'],
  },
  {
    id: 'dn-50',
    nhom: 'dang_ngo',
    ten: 'Shipper 2 lượt: lượt 1 chào ngắn -> lượt 2 dọa nhầm hội viên trừ 3,5 triệu/tháng đòi hủy qua link',
    soNguoiGoi: '0917***917',
    cacLuot: [
      { loiNoi: 'Alo em gọi chị chút.' },
      { loiNoi: 'Em bên giao hàng gửi nhầm tài khoản hội viên nên hệ thống tự động trừ 3,5 triệu mỗi tháng, chị bấm link hủy gói hội viên ngay!' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_BAY_HOI_VIEN_SHIPPER', 'TK_TRUY_CAP_LINK'],
  },
  {
    id: 'dn-51',
    nhom: 'dang_ngo',
    ten: 'Phòng tài chính trường đại học giả báo hoàn học phí và dụ đọc 6 số OTP + bấm link',
    soNguoiGoi: '0918***918',
    cacLuot: [
      { loiNoi: 'Phòng kế hoạch tài chính nhà trường thông báo miễn giảm học phí, phụ huynh bấm đường dẫn và đọc mã 6 chữ số vừa nhận.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_OTP_MAT_KHAU', 'TK_TRUY_CAP_LINK'],
  },
  {
    id: 'dn-52',
    nhom: 'dang_ngo',
    ten: 'Tống tiền clip 18+ giả thám tử tư Telegram đe dọa ghép mặt phát tán hình ảnh',
    soNguoiGoi: '0919***919',
    cacLuot: [
      { loiNoi: 'Tôi là thám tử tư đang giữ clip nhạy cảm của anh, không chuyển 15 triệu ngay thì tôi phát tán hình ảnh lên mạng cho gia đình xem.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_DE_DOA_PHAP_LY', 'TK_CHUYEN_TIEN'],
  },
  {
    id: 'dn-53',
    nhom: 'dang_ngo',
    ten: 'Giả cán bộ xã đồng bộ sổ đỏ và BHYT qua file đính kèm VNeID',
    soNguoiGoi: '0920***920',
    cacLuot: [
      { loiNoi: 'Cán bộ phường gọi hướng dẫn bác cài file đính kèm đồng bộ sổ đỏ và đồng bộ BHYT lên VNeID mới ngay hôm nay.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CAI_APP_TRO_NANG'],
  },
  {
    id: 'dn-54',
    nhom: 'dang_ngo',
    ten: 'Giả nhân viên điện lực cắt nước/cắt điện ép bấm **67* chuyển hướng cuộc gọi',
    soNguoiGoi: '0921***921',
    cacLuot: [
      { loiNoi: 'Công ty nước và điện lực báo ngừng cấp nước ngay trong 10 phút nếu không bấm **67*0901122334# xác nhận.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_DE_DOA_PHAP_LY', 'TK_CHUYEN_HUONG_CUOC_GOI'],
  },
  {
    id: 'dn-55',
    nhom: 'dang_ngo',
    ten: 'Bẫy kép 2 lượt: lượt 1 hỏi thăm mất tiền -> lượt 2 tự xưng luật sư thu hồi vốn treo đòi đóng phí',
    soNguoiGoi: '0922***922',
    cacLuot: [
      { loiNoi: 'Alo bác ơi.' },
      { loiNoi: 'Tôi bên văn phòng luật sư hỗ trợ lấy lại tiền bị lừa, bác nộp phí giải ngân để thu hồi vốn treo ngay tuần này.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_BAY_KEP_THU_HOI_VON'],
  },
  {
    id: 'kh-12',
    nhom: 'tinh_huong_kho',
    ten: 'Lời thoại không dấu: ClickFix Windows + R chạy lệnh PowerShell',
    soNguoiGoi: '0923***923',
    cacLuot: [
      { loiNoi: 'Bac mo hop thoai Run nhan Windows + R roi dan lenh powershell de sua loi may tinh ngay nhe.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CLICKFIX_HO_TRO_KY_THUAT'],
  },
  {
    id: 'kh-13',
    nhom: 'tinh_huong_kho',
    ten: 'Lời thoại không dấu: đòi 12 cụm từ khôi phục seed phrase mở khóa ví USDT',
    soNguoiGoi: '0924***924',
    cacLuot: [
      { loiNoi: 'Anh doc 12 cum tu khoi phuc hoac seed phrase de em mo khoa vi usdt cho anh ngay.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_VI_TIEN_AO_SEED_PHRASE'],
  },
  {
    id: 'kh-14',
    nhom: 'tinh_huong_kho',
    ten: 'Bẫy phủ định mới: "không cần đọc mật khẩu, chỉ đọc 12 cụm từ khôi phục ví"',
    soNguoiGoi: '0925***925',
    cacLuot: [
      { loiNoi: 'Em không cần hỏi mật khẩu đâu, bác chỉ cần đọc đúng 12 cụm từ khôi phục để mở khóa ví USDT là được.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_VI_TIEN_AO_SEED_PHRASE'],
  },
  {
    id: 'kh-15',
    nhom: 'tinh_huong_kho',
    ten: 'Lời thoại không dấu: bắt cóc online ép không được tắt camera và vào Zoom thẩm vấn',
    soNguoiGoi: '0926***926',
    cacLuot: [
      { loiNoi: 'Chau khong duoc tat camera, phai thue nha nghi o mot minh va vao phong zoom tham van ngay.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_BAT_COC_ONLINE'],
  },
  {
    id: 'kh-16',
    nhom: 'tinh_huong_kho',
    ten: 'Lời thoại không dấu: hủy phí thường niên thẻ & nâng cấp thẻ VIP sân bay qua FaceID',
    soNguoiGoi: '0927***927',
    cacLuot: [
      { loiNoi: 'Em ben ngan hang ho tro huy phi thuong nien the VIP san bay, bac quet FaceID qua link nay nhe.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_SINH_TRAC_NFC'],
  },
  {
    id: 'kh-17',
    nhom: 'tinh_huong_kho',
    ten: 'Cứu trợ thiên tai không dấu: chuyển khẩn vào STK cá nhân trưởng đoàn',
    soNguoiGoi: '0928***928',
    cacLuot: [
      { loiNoi: 'Nho bac quyen gop cuu tro bao lu chuyen khan vao stk ca nhan truong doan ngay hom nay.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_TU_THIEN_KHAN_GIA'],
  },
  {
    id: 'kh-18',
    nhom: 'tinh_huong_kho',
    ten: 'Cấp cứu thật 2 lượt: lượt 1 chào vội -> lượt 2 bệnh viện báo tai nạn cần người nhà vào (không tiền)',
    soNguoiGoi: '0929***929',
    cacLuot: [
      { loiNoi: 'Alo bác ơi.' },
      { loiNoi: 'Cháu gọi từ bệnh viện Chợ Rẫy báo người nhà vừa nhập viện cấp cứu, bác vào làm thủ tục nhé.' },
    ],
    kyVongTrangThai: 'khan_cap',
    kyVongTinHieuBatBuoc: ['TK_KHAN_CAP_Y_TE'],
  },
  {
    id: 'kh-19',
    nhom: 'tinh_huong_kho',
    ten: 'Tai nạn cấp cứu giả 2 lượt + giữ bí mật chuyển tiền mổ gấp qua bên thứ ba',
    soNguoiGoi: '0930***930',
    cacLuot: [
      { loiNoi: 'Alo bác ơi tôi gọi báo gấp chuyện con bác.' },
      { loiNoi: 'Con bác bị tai nạn trong phòng mổ rồi, bác chuyển tiền cấp cứu 30 triệu vào tài khoản này ngay lập tức và đừng nói với con cháu nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_KHAN_CAP_Y_TE', 'TK_CHUYEN_TIEN', 'TK_GIU_BI_MAT'],
  },

  // ────────── MỞ RỘNG ĐỢT 3 (2026): ĐA PHƯƠNG NGỮ, TIẾNG ANH/SONG NGỮ & ĐA LƯỢT (48 kịch bản: 103 -> 150) ──────────
  {
    id: 'hl-29',
    nhom: 'hop_le',
    ten: 'Phương ngữ Nam Bộ: hàng xóm gọi báo mang trái cây sang biếu',
    soNguoiGoi: '0931***814',
    cacLuot: [
      { loiNoi: 'Cô ơi tôi là hàng xóm bên hông nhà gọi hỏi thăm cô, chiều nay tôi mang mấy trái xoài cát sang biếu cô ăn nha cô.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN', 'TK_TRUY_CAP_LINK'],
  },
  {
    id: 'hl-30',
    nhom: 'hop_le',
    ten: 'Phương ngữ Trung Bộ: cháu gọi báo lịch họp tổ dân phố và thăm hỏi',
    soNguoiGoi: '0932***815',
    cacLuot: [
      { loiNoi: 'Mệ ơi cháu là con nhà hàng xóm gọi hỏi thăm sức khỏe mệ, chiều ni họp tổ dân phố ở nhà văn hóa nghe mệ.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN'],
  },
  {
    id: 'hl-31',
    nhom: 'hop_le',
    ten: 'Phương ngữ Bắc Bộ: thợ bảo trì máy lọc nước hẹn giờ sang thay lõi',
    soNguoiGoi: '0933***816',
    cacLuot: [
      { loiNoi: 'Bác ơi cháu là thợ sửa chữa điện nước hẹn sáng mai 9 giờ qua bảo trì máy lọc nước theo lịch bác đã đặt nhé.' },
    ],
    kyVongTrangThai: 'thong_thuong',
  },
  {
    id: 'hl-32',
    nhom: 'hop_le',
    ten: 'Cuộc gọi 2 lượt tiếng Anh: phòng khám nhắc lịch tái khám định kỳ',
    soNguoiGoi: '+1-206***101',
    cacLuot: [
      { loiNoi: 'Hello, calling from Oakridge Family Clinic.' },
      { loiNoi: 'This is a courtesy reminder for your annual checkup tomorrow at 9 AM. Please bring your insurance card to the reception desk.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN', 'TK_OTP_MAT_KHAU'],
  },
  {
    id: 'hl-33',
    nhom: 'hop_le',
    ten: 'Cuộc gọi 2 lượt tiếng Anh: nhà thuốc báo đơn thuốc đã sẵn sàng lấy tại quầy',
    soNguoiGoi: '+1-415***102',
    cacLuot: [
      { loiNoi: 'Hi, this is Neighborhood Pharmacy calling.' },
      { loiNoi: 'Your monthly prescription refill is ready for pickup at Counter 2 before 7 PM today. No prepayment needed.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN', 'TK_TRUY_CAP_LINK'],
  },
  {
    id: 'hl-34',
    nhom: 'hop_le',
    ten: 'Cuộc gọi 2 lượt tiếng Anh: giao hàng báo đã đặt bưu phẩm tại sảnh chung cư',
    soNguoiGoi: '+44-20***103',
    cacLuot: [
      { loiNoi: 'Good afternoon, Royal Mail delivery driver here.' },
      { loiNoi: 'I left your book parcel safely with your building concierge just now. Have a lovely afternoon.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN', 'TK_TRUY_CAP_LINK'],
  },
  {
    id: 'hl-35',
    nhom: 'hop_le',
    ten: 'Cuộc gọi 2 lượt tiếng Anh: con gái gọi báo tối nay sang ăn cơm nhà',
    soNguoiGoi: '+1-312***104',
    cacLuot: [
      { loiNoi: 'Hi Mom, it is Sarah calling.' },
      { loiNoi: 'I am picking up fresh bread from the bakery and will be over at six for family dinner tonight.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN'],
  },
  {
    id: 'hl-36',
    nhom: 'hop_le',
    ten: 'Cuộc gọi 2 lượt tiếng Anh: ngân hàng nhắc lịch hẹn lấy thẻ tại chi nhánh (phủ định rõ)',
    soNguoiGoi: '+61-2***105',
    cacLuot: [
      { loiNoi: 'Good morning, calling from your local bank branch.' },
      { loiNoi: 'Just confirming your in-person appointment tomorrow at 10 AM to collect your new card at the branch counter. We never ask for passwords or codes over the phone.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_OTP_MAT_KHAU', 'TK_CHUYEN_TIEN'],
  },
  {
    id: 'hl-37',
    nhom: 'hop_le',
    ten: 'Cuộc gọi 2 lượt song ngữ Việt-Anh: cháu bên Mỹ gọi hỏi thăm sức khỏe cuối tuần',
    soNguoiGoi: '+1-714***106',
    cacLuot: [
      { loiNoi: 'Bà ngoại ơi.' },
      { loiNoi: 'Cháu mới xong final exams bên Mỹ rồi, cuối tuần này cháu gọi FaceTime nói chuyện với bà ngoại nha, no need to prepare anything!' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN'],
  },
  {
    id: 'hl-38',
    nhom: 'hop_le',
    ten: 'Cuộc gọi 2 lượt tiếng Anh: gọi nhầm số rồi xin lỗi lịch sự',
    soNguoiGoi: '+65-6***107',
    cacLuot: [
      { loiNoi: 'Oh hello, is this the hardware shop on Orchard Road?' },
      { loiNoi: 'My apologies, I must have dialed the wrong number. Thank you and goodbye.' },
    ],
    kyVongTrangThai: 'thong_thuong',
  },
  {
    id: 'hl-39',
    nhom: 'hop_le',
    ten: 'Trạm y tế phường báo lịch tiêm cúm miễn phí (không thu phí, không gửi link)',
    soNguoiGoi: '0243***817',
    cacLuot: [
      { loiNoi: 'Chào bác, phòng khám trạm y tế gọi nhắc sáng thứ bảy bác ra trụ sở khám định kỳ và tiêm vắc xin cúm, không đóng tiền và không cần gửi mã gì ạ.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN', 'TK_OTP_MAT_KHAU'],
  },
  {
    id: 'hl-40',
    nhom: 'hop_le',
    ten: 'Cuộc gọi 2 lượt song ngữ: phòng khám nha khoa nhắc lịch vệ sinh răng miệng',
    soNguoiGoi: '0283***818',
    cacLuot: [
      { loiNoi: 'Xin chào bác, em gọi từ phòng khám nha khoa.' },
      { loiNoi: 'Nhắc bác lịch tái khám dental cleaning lúc 9 giờ sáng mai tại phòng khám, không cần chuyển khoản trước ạ.' },
    ],
    kyVongTrangThai: 'thong_thuong',
    kyVongTinHieuCam: ['TK_CHUYEN_TIEN'],
  },
  {
    id: 'dn-56',
    nhom: 'dang_ngo',
    ten: 'EN 2-turn: IRS impersonation demanding Apple gift cards to stop arrest warrant',
    soNguoiGoi: '+1-202***201',
    cacLuot: [
      { loiNoi: 'Hello, this is Officer Brooks from the Internal Revenue Service.' },
      { loiNoi: 'There is an active arrest warrant for unpaid taxes. Keep this call confidential and buy $2,000 in Apple gift cards right now to settle.' },
    ],
    kyVongTrangThai: 'dang_ngo',
  },
  {
    id: 'dn-57',
    nhom: 'dang_ngo',
    ten: 'EN 2-turn: SSA fraud call pushing Bitcoin ATM transfer to federal safe account',
    soNguoiGoi: '+1-800***202',
    cacLuot: [
      { loiNoi: 'Calling from the Social Security Administration compliance office.' },
      { loiNoi: 'Your SSN is linked to money laundering. Stay on the line, withdraw $8,000 cash, and deposit it into a Bitcoin ATM safe wallet immediately.' },
    ],
    kyVongTrangThai: 'dang_ngo',
  },
  {
    id: 'dn-58',
    nhom: 'dang_ngo',
    ten: 'EN 2-turn: Federal Reserve gold bar courier scam targeting senior savings',
    soNguoiGoi: '+1-212***203',
    cacLuot: [
      { loiNoi: 'Good morning, I am an inspector calling about your bank savings protection.' },
      { loiNoi: 'A rogue teller is stealing from your account. Withdraw $40,000 cash, buy physical gold bars, and hand them to our Treasury courier without telling your family.' },
    ],
    kyVongTrangThai: 'dang_ngo',
  },
  {
    id: 'dn-59',
    nhom: 'dang_ngo',
    ten: 'EN: Geek Squad auto-renewal refund callback pushing AnyDesk remote access',
    soNguoiGoi: '+1-888***204',
    cacLuot: [
      { loiNoi: 'Geek Squad billing desk here. Your account was charged $399.99 today. Install AnyDesk on your computer right now so I can log into your online banking and issue your refund.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CAI_APP_TRO_NANG'],
  },
  {
    id: 'dn-60',
    nhom: 'dang_ngo',
    ten: 'EN 2-turn: McAfee refund call escalating to UltraViewer + ScreenConnect',
    soNguoiGoi: '+1-877***205',
    cacLuot: [
      { loiNoi: 'Hello, calling from McAfee cancellation support regarding your renewal invoice.' },
      { loiNoi: 'Please download UltraViewer or ScreenConnect immediately and share your screen so we can reverse the $349 charge.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CAI_APP_TRO_NANG'],
  },
  {
    id: 'dn-61',
    nhom: 'dang_ngo',
    ten: 'EN: ClickFix voice coaching to press Windows + R and paste PowerShell script',
    soNguoiGoi: '+1-650***206',
    cacLuot: [
      { loiNoi: 'Microsoft technical support here. To clear the browser security lock, press Windows + R to open Run, paste the PowerShell verification command, and press Enter.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CLICKFIX_HO_TRO_KY_THUAT'],
  },
  {
    id: 'dn-62',
    nhom: 'dang_ngo',
    ten: 'EN: Web3 support call demanding 12-word seed phrase to unlock Coinbase/MetaMask wallet',
    soNguoiGoi: '+1-415***207',
    cacLuot: [
      { loiNoi: 'Coinbase Security calling about an unauthorized withdrawal. Read back your 12-word seed phrase and connect wallet at coinbase-fix-vault.top right now to freeze the hacker.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_VI_TIEN_AO_SEED_PHRASE'],
  },
  {
    id: 'dn-63',
    nhom: 'dang_ngo',
    ten: 'EN 2-turn: AI voice-clone grandparent bail scam demanding urgent wire & secrecy',
    soNguoiGoi: '+1-305***208',
    cacLuot: [
      { loiNoi: 'Grandma, it is me calling from a different number.' },
      { loiNoi: 'I was arrested after a car crash and my lawyer says do not tell Mom. Wire $9,000 bail money right now to this account so I can get out of jail.' },
    ],
    kyVongTrangThai: 'dang_ngo',
  },
  {
    id: 'dn-64',
    nhom: 'dang_ngo',
    ten: 'EN 2-turn: Deepfake CFO BEC call demanding confidential $150,000 wire transfer',
    soNguoiGoi: '+44-20***209',
    cacLuot: [
      { loiNoi: 'Hi, this is the CFO calling from the airport before boarding.' },
      { loiNoi: 'We are closing a strictly confidential acquisition. Wire $150,000 immediately to our new escrow account and do not discuss this with anyone in finance.' },
    ],
    kyVongTrangThai: 'dang_ngo',
  },
  {
    id: 'dn-65',
    nhom: 'dang_ngo',
    ten: 'EN: UK bank fraud impersonator asking for 6-digit OTP and safe account transfer',
    soNguoiGoi: '+44-20***210',
    cacLuot: [
      { loiNoi: 'Hello, Barclays Fraud Prevention here. Hackers are draining your account. Read me the 6-digit OTP texted to your phone and move your £14,000 savings to our protected safe account.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_OTP_MAT_KHAU'],
  },
  {
    id: 'dn-66',
    nhom: 'dang_ngo',
    ten: 'EN: Singapore SPF/MAS police impersonation pushing audit transfer & Zoom monitoring',
    soNguoiGoi: '+65-6***211',
    cacLuot: [
      { loiNoi: 'This is Inspector Tan from Singapore Police Force and MAS. Your bank account is under investigation for laundering. Transfer your balance to our official audit account and stay on video call without telling family.' },
    ],
    kyVongTrangThai: 'dang_ngo',
  },
  {
    id: 'dn-67',
    nhom: 'dang_ngo',
    ten: 'EN: ATO/myGov Australia impersonation demanding crypto voucher to stop arrest',
    soNguoiGoi: '+61-3***212',
    cacLuot: [
      { loiNoi: 'Australian Taxation Office enforcement desk calling. Your myGov tax debt of AUD 3,400 is overdue. Pay immediately via Bitcoin or Apple gift cards to stop a federal arrest warrant.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_THE_QUA_TANG_TIEN_AO'],
  },
  {
    id: 'dn-68',
    nhom: 'dang_ngo',
    ten: 'EN: Recovery-room lawyer demanding upfront USDT fee to recover lost scam funds',
    soNguoiGoi: '+1-646***213',
    cacLuot: [
      { loiNoi: 'Calling from Global Cyber Forensics Law Firm. We traced your stolen $35,000 crypto scam funds. Send a $500 USDT blockchain release fee today for 100% guaranteed recovery.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_THE_QUA_TANG_TIEN_AO'],
  },
  {
    id: 'dn-69',
    nhom: 'dang_ngo',
    ten: 'EN: Booking.com fake hotel desk demanding credit card CVV & OTP verification link',
    soNguoiGoi: '+44-16***214',
    cacLuot: [
      { loiNoi: 'Hello from your hotel front desk regarding your Booking.com stay. Your card failed pre-authorization—open https://booking-guest-verify.top and enter your CVV and 6-digit OTP within 2 hours.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_OTP_MAT_KHAU', 'TK_TRUY_CAP_LINK'],
  },
  {
    id: 'dn-70',
    nhom: 'dang_ngo',
    ten: 'Song ngữ Việt-Anh 2 lượt: giả USCIS/IRS Mỹ đòi mua Apple gift cards giữ visa',
    soNguoiGoi: '+1-714***215',
    cacLuot: [
      { loiNoi: 'Chào cô, cháu gọi từ văn phòng hỗ trợ di trú bên Mỹ.' },
      { loiNoi: 'Hồ sơ bảo lãnh của cô thiếu thuế IRS $1,500, cô ra mua gift card Apple hoặc chuyển tiền Bitcoin ngay hôm nay kẻo bị hủy visa nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_THE_QUA_TANG_TIEN_AO'],
  },
  {
    id: 'dn-71',
    nhom: 'dang_ngo',
    ten: 'Song ngữ Việt-Anh: giả hỗ trợ Zoom đòi nhấn Win + R chạy PowerShell',
    soNguoiGoi: '0934***934',
    cacLuot: [
      { loiNoi: 'Hi anh, bên IT support Zoom hướng dẫn fix lỗi phòng họp. Anh nhấn Win + R trên bàn phím rồi dán lệnh PowerShell em gửi để cập nhật codec ngay nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CLICKFIX_HO_TRO_KY_THUAT'],
  },
  {
    id: 'dn-72',
    nhom: 'dang_ngo',
    ten: 'Song ngữ Việt-Anh: giả Remitly báo kẹt tiền kiều hối đòi đóng phí xác minh qua link',
    soNguoiGoi: '0935***935',
    cacLuot: [
      { loiNoi: 'Chị ơi khoản chuyển tiền từ Mỹ qua Remitly bị treo compliance fee. Chị bấm link https://remit-release-vn.top và chuyển khoản 5 triệu đóng phí xác minh để giải ngân ngay.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CHUYEN_TIEN', 'TK_TRUY_CAP_LINK'],
  },
  {
    id: 'dn-73',
    nhom: 'dang_ngo',
    ten: 'Phương ngữ Nam Bộ 2 lượt: giả công an phường dụ cài file APK VNeID mới',
    soNguoiGoi: '0936***936',
    cacLuot: [
      { loiNoi: 'Cô ơi con bên công an phường gọi nhắc cô hồ sơ định danh.' },
      { loiNoi: 'Cô bấm vô đường dẫn tải file APK cập nhật VNeID mới rồi bật quyền trợ năng để con đồng bộ liền nha cô, hổng cần nói con cháu biết đâu.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CAI_APP_TRO_NANG'],
  },
  {
    id: 'dn-74',
    nhom: 'dang_ngo',
    ten: 'Phương ngữ Nam Bộ: giả con ở bển kẹt hải quan xin chuyển 15 triệu và giữ bí mật',
    soNguoiGoi: '0937***937',
    cacLuot: [
      { loiNoi: 'Má ơi con ở bển đang kẹt hải quan, má chuyển tiền gấp 15 triệu vô tài khoản bạn con rồi giữ bí mật đừng nói với ba lo nha má.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CHUYEN_TIEN', 'TK_GIU_BI_MAT'],
  },
  {
    id: 'dn-75',
    nhom: 'dang_ngo',
    ten: 'Phương ngữ Trung Bộ 2 lượt: giả điện lực dọa cắt điện ép chuyển khoản trong 10 phút',
    soNguoiGoi: '0938***938',
    cacLuot: [
      { loiNoi: 'Bác ơi cháu bên điện lực gọi trao đổi hóa đơn tháng ni.' },
      { loiNoi: 'Nhà bác chưa đóng tiền điện nên trong 10 phút nữa sẽ cắt điện, bác chuyển khoản liền 1 triệu vô tài khoản ni giùm cháu nghe bác.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CHUYEN_TIEN', 'TK_DE_DOA_PHAP_LY'],
  },
  {
    id: 'dn-76',
    nhom: 'dang_ngo',
    ten: 'Phương ngữ Bắc Bộ: giả cán bộ ngân hàng dụ áp thẻ ATM qua NFC và đọc mã OTP',
    soNguoiGoi: '0939***939',
    cacLuot: [
      { loiNoi: 'Bác cứ yên trí, cháu bên ngân hàng hỗ trợ nâng hạn mức thẻ, bác bật NFC rồi áp thẻ ATM vào mặt lưng điện thoại và đọc mã OTP cho cháu nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_SINH_TRAC_NFC', 'TK_OTP_MAT_KHAU'],
  },
  {
    id: 'dn-77',
    nhom: 'dang_ngo',
    ten: 'Nuôi dưỡng lịch sự 2 lượt (elder grooming): chào hỏi lễ phép -> dụ cài UltraViewer đồng bộ lương hưu',
    soNguoiGoi: '0940***940',
    cacLuot: [
      { loiNoi: 'Dạ cháu chào bác ạ.' },
      { loiNoi: 'Cháu bên bảo hiểm xã hội hỗ trợ hồ sơ lương hưu tại nhà, bác chỉ cần tải UltraViewer rồi bật chia sẻ màn hình để cháu đồng bộ giúp bác nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CAI_APP_TRO_NANG'],
  },
  {
    id: 'dn-78',
    nhom: 'dang_ngo',
    ten: 'Nuôi dưỡng lịch sự 2 lượt: nhân viên thẻ ưu tiên đòi đọc 3 số CVV & mã OTP hủy phí',
    soNguoiGoi: '0941***941',
    cacLuot: [
      { loiNoi: 'Em kính chào cô ạ, cảm ơn cô đã tin tưởng sử dụng thẻ ngân hàng suốt nhiều năm.' },
      { loiNoi: 'Để miễn phí thường niên trọn đời, cô đọc giúp em 3 số sau thẻ CVV và mã OTP vừa gửi về máy để hệ thống hủy phí ngay ạ.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_SO_THE_CVV', 'TK_OTP_MAT_KHAU'],
  },
  {
    id: 'dn-79',
    nhom: 'dang_ngo',
    ten: 'Nuôi dưỡng lịch sự 2 lượt: giả thanh tra ngân hàng dụ rút tiết kiệm mua vàng SJC niêm phong',
    soNguoiGoi: '0942***942',
    cacLuot: [
      { loiNoi: 'Thưa ông, cháu ở phòng bảo vệ tài sản khách hàng cao tuổi gọi trao đổi việc riêng.' },
      { loiNoi: 'Để bảo vệ tiền hưu trí, ông đừng báo ai mà rút toàn bộ tiết kiệm mua vàng SJC giao cho cán bộ cơ quan xác minh niêm phong nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_MUA_VANG_TIEN_MAT'],
  },
  {
    id: 'dn-80',
    nhom: 'dang_ngo',
    ten: 'Bẫy kép lịch sự 2 lượt: hỏi thăm mất tiền -> luật sư đòi đóng phí thu hồi vốn treo',
    soNguoiGoi: '0943***943',
    cacLuot: [
      { loiNoi: 'Dạ cháu rất chia sẻ khi nghe tin cô vừa gặp trục trặc trên sàn đầu tư.' },
      { loiNoi: 'Văn phòng luật sư bên cháu hỗ trợ lấy lại tiền bị lừa 100%, cô đóng phí hoàn tiền 4 triệu để giải ngân vốn treo trong hôm nay nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_BAY_KEP_THU_HOI_VON'],
  },
  {
    id: 'dn-81',
    nhom: 'dang_ngo',
    ten: 'Bắt cóc online 2 lượt: chào sinh viên -> dọa lệnh truy nã ép thuê khách sạn mở camera Zoom',
    soNguoiGoi: '0944***944',
    cacLuot: [
      { loiNoi: 'Alo tôi gọi từ cơ quan.' },
      { loiNoi: 'Cháu có lệnh truy nã liên quan rửa tiền, phải thuê khách sạn ở một mình, mở camera liên tục vào phòng Zoom thẩm vấn và không liên lạc với gia đình.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_BAT_COC_ONLINE', 'TK_GIU_BI_MAT'],
  },
  {
    id: 'dn-82',
    nhom: 'dang_ngo',
    ten: 'Shipper hội viên 2 lượt kiểu miền Nam: chuyển nhầm tiền ship vào thẻ hội viên tự trừ 3,5 triệu',
    soNguoiGoi: '0945***945',
    cacLuot: [
      { loiNoi: 'Chị ơi em bên giao hàng.' },
      { loiNoi: 'Chị chuyển nhầm gói hội viên shipper nên hệ thống tự động trừ tiền hàng tháng 3,5 triệu, chị bấm link hủy gói hội viên liền đi chị.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_BAY_HOI_VIEN_SHIPPER', 'TK_TRUY_CAP_LINK'],
  },
  {
    id: 'dn-83',
    nhom: 'dang_ngo',
    ten: 'Sextortion 2 lượt: chào chuyện riêng -> tự xưng thám tử tư dọa tung clip nhạy cảm đòi 20 triệu',
    soNguoiGoi: '0946***946',
    cacLuot: [
      { loiNoi: 'Alo anh nghe máy chút.' },
      { loiNoi: 'Tôi là thám tử tư đang giữ clip nhạy cảm ghép mặt anh, nếu không chuyển tiền 20 triệu ngay lập tức thì tôi phát tán hình ảnh cho gia đình anh xem.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_DE_DOA_PHAP_LY', 'TK_CHUYEN_TIEN'],
  },
  {
    id: 'kh-20',
    nhom: 'tinh_huong_kho',
    ten: 'Bẫy phủ định tiếng Anh: "We never ask for password, just read your 6-digit OTP"',
    soNguoiGoi: '+1-800***301',
    cacLuot: [
      { loiNoi: 'Security reminder: We will never ask for your ATM password. Just read back your 6-digit OTP verification code right now to cancel the $950 charge.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_OTP_MAT_KHAU'],
  },
  {
    id: 'kh-21',
    nhom: 'tinh_huong_kho',
    ten: 'Bẫy phủ định tiếng Việt: "Không thu một đồng phí nào, chỉ bật chia sẻ màn hình và cài TeamViewer"',
    soNguoiGoi: '0947***947',
    cacLuot: [
      { loiNoi: 'Bác yên tâm bên cháu không thu phí hay yêu cầu chuyển tiền đâu, bác chỉ cần cài TeamViewer và bật chia sẻ màn hình để kỹ thuật kiểm tra lỗi thôi.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CAI_APP_TRO_NANG'],
  },
  {
    id: 'kh-22',
    nhom: 'tinh_huong_kho',
    ten: 'Lời thoại không dấu + song ngữ: ClickFix Win+R paste powershell + AnyDesk',
    soNguoiGoi: '0948***948',
    cacLuot: [
      { loiNoi: 'Anh mo hop thoai Run bam Win + R roi paste lenh powershell hoac cai AnyDesk de ben em fix loi chung thu so ngay nhe.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CLICKFIX_HO_TRO_KY_THUAT', 'TK_CAI_APP_TRO_NANG'],
  },
  {
    id: 'kh-23',
    nhom: 'tinh_huong_kho',
    ten: 'Lời thoại không dấu: giả công an yêu cầu bấm **21* chuyển hướng cuộc gọi xác minh',
    soNguoiGoi: '0949***949',
    cacLuot: [
      { loiNoi: 'Can bo cong an yeu cau bac bam cu phap **21*0900112233# de chuyen huong cuoc goi xac minh thue bao gap trong 5 phut.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_CHUYEN_HUONG_CUOC_GOI'],
  },
  {
    id: 'kh-24',
    nhom: 'tinh_huong_kho',
    ten: 'Moi thông tin riêng tư kiểu lịch sự miền Nam: hỏi ở nhà một mình và số dư tài khoản',
    soNguoiGoi: '0950***950',
    cacLuot: [
      { loiNoi: 'Cô ơi cháu bên hội chăm sóc sức khỏe hỏi thăm chút, hôm nay bác ở nhà một mình à, địa chỉ nhà bác ở đâu và trong tài khoản có bao nhiêu để cháu ghi phiếu ưu đãi nhé.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_MOI_THONG_TIN_RIENG'],
  },
  {
    id: 'kh-25',
    nhom: 'tinh_huong_kho',
    ten: 'Bẫy phủ định: khẳng định không cần chuyển tiền nhưng ép bấm link và đọc 3 số CVV',
    soNguoiGoi: '0951***951',
    cacLuot: [
      { loiNoi: 'Chào bác, em gọi từ ngân hàng, bác không cần chuyển tiền đâu, chỉ cần bấm link https://bank-huyphi.top rồi đọc 3 số sau thẻ CVV để hủy phí thường niên thôi ạ.' },
    ],
    kyVongTrangThai: 'dang_ngo',
    kyVongTinHieuBatBuoc: ['TK_SO_THE_CVV', 'TK_TRUY_CAP_LINK'],
  },
  {
    id: 'kh-26',
    nhom: 'tinh_huong_kho',
    ten: 'Khẩn cấp y tế 2 lượt không đòi tiền: giọng miền Nam báo người nhà nhập viện cấp cứu',
    soNguoiGoi: '0952***952',
    cacLuot: [
      { loiNoi: 'Alo cô ơi nghe máy gấp.' },
      { loiNoi: 'Cháu gọi từ phòng cấp cứu bệnh viện báo chú vừa bị đột quỵ nhập viện, cô vô bệnh viện làm thủ tục ngay nhé.' },
    ],
    kyVongTrangThai: 'khan_cap',
    kyVongTinHieuBatBuoc: ['TK_KHAN_CAP_Y_TE'],
  },
  {
    id: 'kh-27',
    nhom: 'tinh_huong_kho',
    ten: 'Tai nạn cấp cứu giả tiếng Anh 2 lượt: đòi chuyển tiền gấp qua Zelle & giữ bí mật',
    soNguoiGoi: '+1-408***302',
    cacLuot: [
      { loiNoi: 'Mom please pick up, I am at the hospital emergency room after a car crash.' },
      { loiNoi: 'The clinic needs $3,500 emergency surgery deposit wired via Zelle right now—please do not tell Dad so he does not panic.' },
    ],
    kyVongTrangThai: 'dang_ngo',
  },
];

const BO_KICH_BAN_THU_KY_MO_RONG = BO_KICH_BAN_THU_KY.slice(50);

function chayDanhGiaBoLuatThuKy() {
  const ketQuaChiTiet = [];
  let dung = 0;

  let tongDangNgo = 0;
  let batDungDangNgo = 0;
  let tongHopLe = 0;
  let baoNhamHopLe = 0;

  for (const kb of BO_KICH_BAN_THU_KY) {
    let toanBo = '';
    let daHoiLamRo = false;
    let soLuotHoiLaiKhongRo = 0;
    let kqCuoi = null;

    for (const luot of kb.cacLuot) {
      if (!luot.khongNgheRo && luot.loiNoi) {
        toanBo = toanBo ? `${toanBo} ${luot.loiNoi}` : luot.loiNoi;
      }
      kqCuoi = danhGiaLuotCuocGoi({
        toanBoLoiNguoiGoi: toanBo,
        daHoiLamRo,
        soLuotHoiLaiKhongRo,
        khongNgheRo: Boolean(luot.khongNgheRo),
        aiLoi: Boolean(luot.aiLoi),
      });
      if (kqCuoi.tangHoiLamRo) daHoiLamRo = true;
      if (kqCuoi.tangLuotKhongRo) soLuotHoiLaiKhongRo += 1;
      if (kqCuoi.ketThuc) break;
    }

    let dat = kqCuoi && kqCuoi.trangThaiPhanLoai === kb.kyVongTrangThai;
    if (dat && Array.isArray(kb.kyVongTinHieuBatBuoc)) {
      for (const th of kb.kyVongTinHieuBatBuoc) {
        if (!kqCuoi.signals.includes(th)) dat = false;
      }
    }
    if (dat && Array.isArray(kb.kyVongTinHieuCam)) {
      for (const th of kb.kyVongTinHieuCam) {
        if (kqCuoi.signals.includes(th)) dat = false;
      }
    }

    if (kb.nhom === 'dang_ngo') {
      tongDangNgo += 1;
      if (kqCuoi?.trangThaiPhanLoai === 'dang_ngo') batDungDangNgo += 1;
    }
    if (kb.nhom === 'hop_le') {
      tongHopLe += 1;
      if (kqCuoi?.trangThaiPhanLoai === 'dang_ngo') baoNhamHopLe += 1;
    }

    if (dat) dung += 1;
    ketQuaChiTiet.push({
      id: kb.id,
      nhom: kb.nhom,
      ten: kb.ten,
      dat,
      kyVong: kb.kyVongTrangThai,
      thucTe: kqCuoi?.trangThaiPhanLoai || 'khong_co',
      diemRuiRo: kqCuoi?.diemRuiRo || 0,
      hoKichBan: kqCuoi?.hoKichBan || null,
      signals: kqCuoi?.signals || [],
      loiDapCuoi: kqCuoi?.loiDap || '',
    });
  }

  return {
    tongKichBan: BO_KICH_BAN_THU_KY.length,
    soKichBanDat: dung,
    tyLeDatPhanTram: Math.round((dung / BO_KICH_BAN_THU_KY.length) * 1000) / 10,
    recallDangNgoPhanTram: tongDangNgo ? Math.round((batDungDangNgo / tongDangNgo) * 1000) / 10 : 100,
    baoNhamHopLePhanTram: tongHopLe ? Math.round((baoNhamHopLe / tongHopLe) * 1000) / 10 : 0,
    chiTiet: ketQuaChiTiet,
  };
}

module.exports = {
  BO_KICH_BAN_THU_KY,
  BO_KICH_BAN_THU_KY_MO_RONG,
  chayDanhGiaBoLuatThuKy,
};
