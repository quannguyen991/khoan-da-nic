'use strict';
/**
 * ═════════ KIỂM TRA TRƯỚC KHI ĐI & SOI HỢP ĐỒNG GIẤY — KHOAN ĐÃ ═════════
 *
 * Hai lớp phòng vệ cho tình huống ngoài đời thật (hội thảo tặng quà, gặp người lạ,
 * ra ngân hàng rút tiết kiệm, ký hợp đồng giấy / phiếu thu):
 *   1. `danhGiaTruocKhiDi`: 4 câu hỏi rủi ro tất định + payload hẹn kiểm tra
 *      tương thích 100% với `nhip-bao-ve.js`.
 *   2. `kiemTraHopDongGiay`: bắt điều khoản bẫy trên hợp đồng / phiếu thu giấy
 *      và trả về câu hỏi trung lập cho người thân / luật sư kiểm tra chéo.
 *
 * Ràng buộc §4.1, §4.2, §4.3, §6.9, §11, §12:
 * - Không tạo bộ chấm điểm thứ hai: mọi nhãn rủi ro và mức can thiệp đi qua
 *   `pipeline.analyze()` / `decision-engine.js` duy nhất.
 * - Không bao giờ dùng nhãn "An toàn" / "Safe", không bao giờ đưa phán quyết pháp lý.
 * - Không lưu nội dung ghi chú / văn bản hợp đồng thô.
 */

const { analyze } = require('./analysis/pipeline');
const { decide } = require('./analysis/decision-engine');
const { evaluateOverrides } = require('./analysis/critical-overrides');
const { chonMuc } = require('./intervention-ladder');
const { nhanHopDong } = require('./risk-labels');
const { boDau } = require('./analysis/context-builder');
const { laTinHieu } = require('./analysis/signal-registry');
const NBV = require('./nhip-bao-ve');

const LOAI_SU_KIEN_TRUOC = Object.freeze([
  'di_gap',
  'di_hoi_thao',
  'ra_ngan_hang',
  'khac',
]);

const HEN_MAC_DINH_PHUT = Object.freeze({
  di_gap: 90,
  di_hoi_thao: 120,
  ra_ngan_hang: 60,
  khac: 60,
});

/**
 * 4 câu hỏi cốt lõi trước khi ra khỏi nhà.
 * Chỉ dùng mã chuẩn và ánh xạ sang SIGNAL_ID của Phụ lục A (§4.2).
 */
const CAU_HOI_TRUOC_KHI_DI = Object.freeze([
  {
    ma: 'khong_noi_voi_gia_dinh',
    aliases: ['duocDanGiauGiaDinh', 'giauGiaDinh', 'diMotMinhKhongBaoCon', 'q1'],
    vi: 'Có ai dặn bác giữ bí mật với con cháu hoặc đi một mình, không báo gia đình không?',
    en: 'Did anyone ask you to keep this secret from your family or go alone without telling them?',
    tinHieuKhiCo: () => ['MAN_SECRECY'],
    cauHoiXacMinh: {
      ma: 'HOI_VI_SAO_PHAI_GIU_BI_MAT_KHI_DI',
      vi: 'Vì sao cuộc hẹn hoặc giao dịch này lại yêu cầu không cho con cháu biết trước?',
      en: 'Why does this meeting or transaction require keeping it secret from family members?',
    },
  },
  {
    ma: 'co_xe_don_hoac_noi_kin',
    aliases: ['coXeDonHoacDiaDiemKin', 'xeDonTanNha', 'hoiThaoTangQua', 'q2'],
    vi: 'Có người lạ cho xe đón tận nhà, hẹn ở nơi kín/lạ, hoặc mời đi hội thảo tặng quà miễn phí không?',
    en: 'Is a stranger offering free pickup, a closed/unfamiliar venue, or a free-gift seminar?',
    tinHieuKhiCo: (loaiSuKien) => (
      loaiSuKien === 'di_hoi_thao' ? ['MAN_ISOLATION', 'OFF_PRIZE_GIFT'] : ['MAN_ISOLATION']
    ),
    cauHoiXacMinh: {
      ma: 'HOI_DIA_DIEM_VA_NGUOI_DI_CUNG',
      vi: 'Địa điểm cụ thể ở đâu, ai tổ chức, và có thể hẹn con cháu hoặc hàng xóm đi cùng không?',
      en: 'Where is the exact venue, who is organizing it, and can a relative accompany you?',
    },
  },
  {
    ma: 'mang_tien_hoac_ky_giay_to',
    aliases: ['coGiaoDichTaiChinhHoacGiayTo', 'rutSoTietKiem', 'kyHopDongTaiCho', 'q3'],
    vi: 'Bác có định mang tiền mặt, rút sổ tiết kiệm, chuyển khoản, đặt cọc hay ký hợp đồng ngay tại chỗ không?',
    en: 'Are you planning to bring cash, withdraw savings, transfer money, pay a deposit, or sign a contract on the spot?',
    tinHieuKhiCo: (loaiSuKien) => (
      loaiSuKien === 'di_hoi_thao'
        ? ['OFF_HIGH_VALUE_CONTRACT', 'FIN_TRANSFER_REQUEST']
        : ['FIN_TRANSFER_REQUEST']
    ),
    cauHoiXacMinh: {
      ma: 'HOI_HOAN_DONG_TIEN_CHO_NGUOI_NHA_XEM',
      vi: 'Có thể tạm hoãn việc mang tiền hoặc ký giấy tờ hôm nay để mang bản thảo về hỏi gia đình trước không?',
      en: 'Can you postpone bringing money or signing today and bring the draft home for family review first?',
    },
  },
  {
    ma: 'bi_thuc_ep_trong_ngay',
    aliases: ['biThucEpTrongNgay', 'thucEpHomNay', 'suatCuoi', 'q4'],
    vi: 'Có ai thúc bác phải đi ngay hoặc quyết định trong ngày kẻo "hết suất / hết ưu đãi / gặp rắc rối" không?',
    en: 'Is anyone pressuring you to go or decide today because of "last slots", expiring offers, or emergencies?',
    tinHieuKhiCo: (loaiSuKien) => (
      loaiSuKien === 'di_hoi_thao' ? ['MAN_URGENCY', 'MAN_SCARCITY_PRESSURE'] : ['MAN_URGENCY']
    ),
    cauHoiXacMinh: {
      ma: 'HOI_LY_DO_PHAI_QUYET_TRONG_NGAY',
      vi: 'Vì sao việc này không thể chờ sang ngày mai sau khi bác trao đổi kỹ với con cháu?',
      en: 'Why cannot this wait until tomorrow after you discuss it carefully with your family?',
    },
  },
]);

/**
 * Danh mục điều khoản bẫy trên hợp đồng giấy / phiếu thu / giấy biên nhận.
 * Trả câu hỏi xác minh trung lập cho gia đình/luật sư; tuyệt đối không phán quyết pháp lý.
 */
const DIEU_KHOAN_BAY_HOP_DONG = Object.freeze([
  {
    ma: 'HOP_DONG_SO_HUU_KY_NGHI',
    tinHieu: ['OFF_HIGH_VALUE_CONTRACT'],
    mau: /\b(so huu ky nghi|ky nghi duong|timeshare|hop dong ky nghi|the nghi duong|quyen su dung ky nghi|trao doi ky nghi|so huu ky nghi vinh vien|hop dong (10|15|20|25|30) nam)\b/i,
    tomTatVi: 'Điều khoản nhắc đến "sở hữu kỳ nghỉ" hoặc hợp đồng dịch vụ kéo dài nhiều năm.',
    tomTatEn: 'Clause references "vacation ownership / timeshare" or a multi-year service contract.',
    cauHoiVi: 'Hợp đồng ghi "sở hữu kỳ nghỉ / dài hạn" có tổng chi phí thực tế cả đời (gồm phí duy trì, phí quản lý hằng năm) là bao nhiêu, và đây có phải quyền sở hữu bất động sản hay chỉ là quyền đặt phòng?',
    cauHoiEn: 'What is the total lifetime cost (including annual maintenance/management fees) of this vacation-ownership contract, and does it convey real property or only booking rights?',
  },
  {
    ma: 'CAM_KET_MUA_LAI_BANG_MIENG',
    tinHieu: ['OFF_INVESTMENT_GUARANTEE', 'MAN_COVER_STORY'],
    mau: /\b(cam ket mua lai|hua mua lai|mua lai bang mieng|chi noi mieng|khong ghi vao hop dong|mua lai gia cao|cam ket thue lai|bao hiem von 100%|sinh loi chac chan|thu hoi von sau)\b/i,
    tomTatVi: 'Có lời hứa mua lại, thuê lại hoặc bảo đảm sinh lời nhưng không rõ ràng bằng văn bản ràng buộc.',
    tomTatEn: 'Mentions a buyback, lease-back, or guaranteed profit promise that may be verbal or outside binding terms.',
    cauHoiVi: 'Lời "cam kết mua lại / trả lãi / thuê lại" có được ghi rõ thành điều khoản ràng buộc có con dấu pháp nhân và chế tài cụ thể trong hợp đồng chính không, hay chỉ nói miệng hoặc ghi giấy tay riêng?',
    cauHoiEn: 'Is the "buyback / guaranteed profit" promise written into the signed corporate contract with enforceable remedies, or was it only stated verbally or on a separate side note?',
  },
  {
    ma: 'KHONG_DUOC_HUY_NGANG',
    tinHieu: ['OFF_HIGH_VALUE_CONTRACT', 'OFF_ADVANCE_FEE'],
    mau: /\b(khong duoc huy ngang|khong duoc cham dut truoc han|khong hoan lai|khong hoan coc|mat toan bo tien coc|tu bo quyen khieu nai|mien tru trach nhiem|khong duoc huy hop dong)\b/i,
    tomTatVi: 'Điều khoản hạn chế hủy hợp đồng, không hoàn tiền cọc hoặc miễn trừ trách nhiệm.',
    tomTatEn: 'Clause restricts cancellation, makes deposits non-refundable, or waives liability/complaints.',
    cauHoiVi: 'Nhờ con cháu hoặc luật sư kiểm tra điều khoản chấm dứt trước hạn: nếu đổi ý sau khi rời buổi tư vấn hoặc trong thời gian cân nhắc thì điều kiện hủy và hoàn tiền quy định thế nào?',
    cauHoiEn: 'Please ask family or a lawyer to review the termination clause: what are the exact cancellation and refund terms if you reconsider after leaving the session?',
  },
  {
    ma: 'GIU_BI_MAT_VOI_CON_CHAU',
    tinHieu: ['MAN_SECRECY', 'MAN_ISOLATION'],
    mau: /\b(giu bi mat voi con chau|khong noi voi con chau|khong cho con chau biet|khong bao gia dinh|dung ke voi ai|ky rieng khong can nguoi nha|bi mat khong tiet lo cho gia dinh)\b/i,
    tomTatVi: 'Có nội dung hoặc lời dặn giữ bí mật với con cháu / người nhà.',
    tomTatEn: 'Contains wording or an instruction asking to keep the agreement secret from family.',
    cauHoiVi: 'Vì sao bên mời ký lại đề nghị giữ bí mật hoặc không muốn con cháu xem trước bản dự thảo hợp đồng này?',
    cauHoiEn: 'Why is the counterparty asking to keep the contract secret or discouraging showing the draft to family first?',
  },
  {
    ma: 'EP_KY_NGAY_TAI_CHO',
    tinHieu: ['MAN_SCARCITY_PRESSURE', 'MAN_URGENCY'],
    mau: /\b(ky ngay hom nay|ky ngay tai cho|chi ap dung hom nay|chi ap dung tai hoi thao|ra khoi cua la het|giam gia soc hom nay|suat cuoi cung|dat coc ngay giu suat)\b/i,
    tomTatVi: 'Điều kiện ưu đãi gắn với sức ép phải ký hoặc đặt cọc ngay tại chỗ.',
    tomTatEn: 'Promotional discount or slot depends on signing or paying a deposit immediately on site.',
    cauHoiVi: 'Có được phép mang toàn bộ bản dự thảo hợp đồng về nhà cho người thân hoặc luật sư đọc kỹ ít nhất vài ngày trước khi đặt bút ký hoặc đóng tiền không?',
    cauHoiEn: 'Are you permitted to take the complete draft contract home for family or a lawyer to review for several days before signing or paying?',
  },
  {
    ma: 'PHIEU_THU_KHONG_RO_PHAP_NHAN',
    tinHieu: ['FIN_ORG_CLAIM_PERSONAL_ACCOUNT', 'FIN_TRANSFER_REQUEST'],
    mau: /\b(phieu thu viet tay|chuyen vao tai khoan ca nhan|tai khoan ca nhan|khong xuat hoa don|thu tien mat khong hoa don|khong co ma so thue|chua co con dau|uy quyen ca nhan thu|giay bien nhan viet tay)\b/i,
    tomTatVi: 'Phiếu thu hoặc phương thức thanh toán nhắc tới biên nhận tay, không hóa đơn hoặc chuyển tài khoản cá nhân.',
    tomTatEn: 'Receipt or payment terms mention handwritten notes, missing VAT invoices, or transfer to an individual account.',
    cauHoiVi: 'Tên pháp nhân, mã số thuế trên giấy phép kinh doanh, con dấu và tên chủ tài khoản nhận tiền có khớp hoàn toàn với đơn vị đứng tên trong hợp đồng không?',
    cauHoiEn: 'Do the legal entity name, tax ID, official seal, and receiving bank account holder match the organization named in the contract?',
  },
  {
    ma: 'NOP_THEM_DE_THOAT_HOP_DONG',
    tinHieu: ['OFF_CONTRACT_EXIT_UPSELL', 'OFF_ADVANCE_FEE'],
    mau: /\b(mua them hop dong|mua them goi|nang cap hop dong|dong phi thanh ly|phi chuyen nhuong|nop them tien de thanh ly|dong phi moi rut|mua hop dong moi de ban hop dong cu)\b/i,
    tomTatVi: 'Yêu cầu đóng thêm phí hoặc mua thêm gói/hợp đồng mới để thanh lý hoặc chuyển nhượng hợp đồng cũ.',
    tomTatEn: 'Requires paying extra fees or purchasing another contract/package to liquidate or transfer an existing one.',
    cauHoiVi: 'Nhờ luật sư kiểm tra cơ sở pháp lý độc lập của yêu cầu nộp thêm tiền hoặc mua thêm gói mới mới được thanh lý/chuyển nhượng hợp đồng cũ.',
    cauHoiEn: 'Ask a lawyer to verify whether there is any binding legal basis requiring extra payment or another purchase to exit or transfer an earlier contract.',
  },
  {
    ma: 'COC_VIEC_LAM_XKLD',
    tinHieu: ['OFF_ADVANCE_FEE', 'ID_EMPLOYER_JOB_IMPERSONATION'],
    mau: /\b(xuat khau lao dong|xkld|don hang (nhat|dai loan|han quoc|duc|uc)|phi chong tron|dat coc (xkld|du hoc|xin viec|phong van|di lam)|phi moi gioi lao dong|sat ngay bay.{0,30}(dong them|nop them|bo sung)|tru.{0,20}tien coc neu khong di)\b/i,
    tomTatVi: 'Hợp đồng tìm việc hoặc xuất khẩu lao động yêu cầu phí đặt cọc / chống trốn hoặc phát sinh phí sát ngày bay.',
    tomTatEn: 'Job placement or overseas labor contract mentions upfront security/anti-absconding deposits or last-minute fees.',
    cauHoiVi: 'Số giấy phép hoạt động dịch vụ đưa người lao động đi làm việc ở nước ngoài do Bộ LĐTBXH cấp là gì, khoản đặt cọc có ký quỹ tại ngân hàng đứng tên người lao động không, và tổng chi phí trọn gói đã ghi rõ không?',
    cauHoiEn: 'What is the official labor-export license number, is the security deposit held in a personal bank escrow account rather than agency cash, and is the all-in fee capped in writing?',
  },
  {
    ma: 'KHOA_HOC_AI_LAM_GIAU_GIU_CHO',
    tinHieu: ['OFF_INVESTMENT_GUARANTEE', 'OFF_ADVANCE_FEE', 'MAN_SCARCITY_PRESSURE'],
    mau: /\b(khoa hoc (ai|lam giau|kiem tien|chung khoan|crypto|dau tu)|lop hoc (lam giau|tai chinh|thu nhap thu dong)|dong phi giu cho|dat coc giu suat hoc|hoc phi uu dai.{0,25}hom nay|cam ket (thu nhap|kiem tien|ra nghe|hoan hoc phi) sau khoa hoc)\b/i,
    tomTatVi: 'Khóa học làm giàu / AI / đầu tư thu phí đặt cọc giữ chỗ kèm lời hứa thu nhập hoặc hoàn học phí.',
    tomTatEn: 'AI, wealth, or investment course requests a seat-reservation deposit alongside income or refund promises.',
    cauHoiVi: 'Lời cam kết thu nhập hoặc "hoàn học phí nếu không kiếm được tiền" có quy định rõ điều kiện hoàn trả bằng văn bản pháp nhân không, hay chỉ là quảng cáo giữ chỗ tại hội thảo?',
    cauHoiEn: 'Is the promised income or "money-back guarantee" backed by clear written refund conditions with an identifiable corporate entity, rather than a seminar seat-deposit pitch?',
  },
  {
    ma: 'GIAY_NHAN_NO_THUC_PHAM_CHUC_NANG',
    tinHieu: ['MAN_HEALTH_MIRACLE_CLAIM', 'OFF_PRIZE_GIFT', 'OFF_HIGH_VALUE_CONTRACT'],
    mau: /\b(giay nhan no|giay ghi no|hop dong mua (thuc pham chuc nang|sua non|thuoc|may massage|may loc nuoc)|tang qua.{0,35}(ky giay|mua goi|nhan no|dong tien)|chua (bach benh|tieu duong|ung thu|xuong khop|tai bien)|than duoc|bo thuoc bac si|bo thuoc benh vien)\b/i,
    tomTatVi: 'Giấy nhận nợ hoặc hợp đồng mua thực phẩm chức năng / máy chăm sóc sức khỏe gắn với tặng quà hội thảo hoặc lời quảng cáo chữa bệnh.',
    tomTatEn: 'Debt acknowledgment or supplement/device contract linked to seminar free gifts or miracle health claims.',
    cauHoiVi: 'Nhờ con cháu và bác sĩ kiểm tra số công bố sản phẩm của Bộ Y tế, và xác minh tờ giấy định ký có phải giấy nhận nợ trả góp ẩn dưới danh nghĩa phiếu nhận quà hay không?',
    cauHoiEn: 'Ask family and a doctor to verify official health product registration, and check whether the "gift receipt" is actually an installment debt agreement?',
  },
  {
    ma: 'GOI_VIP_THAM_MY_EP_VAY_TRA_GOP',
    tinHieu: ['OFF_HIGH_VALUE_CONTRACT', 'FIN_TRANSFER_REQUEST'],
    mau: /\b((?:goi(?:\s+dich\s+vu)?|the)\s+(?:vip|cham soc da|tham my|lam dep|nha khoa).{0,55}(?:vay tra gop|ep.{0,12}vay|cong ty tai chinh|hop dong vay|chuyen no|khong duoc huy)|(?:tham my vien|vien tham my|spa|nha khoa).{0,55}(?:ep ky.{0,20}(?:vay|tra gop)|hop dong vay tra gop|cong ty tai chinh)|(?:ep|bat|huong dan) ky (?:hop dong vay|ho so tra gop|giay vay).{0,45}(?:cccd|tham my|goi vip|dich vu|spa|cong ty tai chinh))\b/i,
    tomTatVi: 'Gói dịch vụ VIP / thẩm mỹ / nha khoa gắn với ký hợp đồng vay trả góp qua công ty tài chính.',
    tomTatEn: 'VIP, beauty, or dental package paired with signing a consumer-finance installment loan.',
    cauHoiVi: 'Nhờ người thân đọc kỹ hợp đồng vay trả góp với công ty tài chính bên thứ ba: lãi suất thực tế, phí phạt tất toán sớm là bao nhiêu, và nếu ngừng dịch vụ giữa chừng có còn phải trả nợ ngân hàng/công ty tài chính không?',
    cauHoiEn: 'Ask a family member to check the third-party consumer-finance loan terms: total interest, early-settlement fees, and whether debt payments continue even if services are cancelled?',
  },
  {
    ma: 'UY_THAC_GIAO_DICH_CRYPTO_VANG_FOREX',
    tinHieu: ['OFF_INVESTMENT_GUARANTEE', 'OFF_HIGH_VALUE_CONTRACT', 'FIN_CRYPTO_TRANSFER'],
    mau: /\b((?:hop dong|giay)\s+(?:uy thac|uy quyen)\s+(?:dau tu|giao dich|quan ly tai khoan).{0,45}(?:crypto|usdt|forex|vang|chung khoan|bot ai|lai suat|loi nhuan)|(?:giao dich ho|bot giao dich ai|chuyen gia danh lenh ho).{0,40}(?:chia loi nhuan|cam ket lai|hang thang|ky quy)|cam ket chia loi nhuan co dinh hang thang.{0,30}(?:forex|crypto|vang|usdt))\b/i,
    tomTatVi: 'Hợp đồng ủy thác đầu tư / giao dịch hộ tài khoản tiền số, forex hoặc vàng hứa hẹn lãi cố định.',
    tomTatEn: 'Power-of-attorney or managed account contract for crypto, forex, or gold promising fixed monthly returns.',
    cauHoiVi: 'Đơn vị nhận ủy thác có giấy phép môi giới / quản lý quỹ hợp pháp của Ủy ban Chứng khoán Nhà nước hay Ngân hàng Nhà nước không, và hợp đồng có ghi rõ rủi ro mất vốn thuộc về ai không?',
    cauHoiEn: 'Does this entity hold a verified securities or fund-management license from national regulators, and does the contract clearly disclose who bears principal losses?',
  },
  {
    ma: 'VAY_TRA_GOP_THIET_BI_Y_TE_DUOC_LIEU',
    tinHieu: ['MAN_HEALTH_MIRACLE_CLAIM', 'OFF_HIGH_VALUE_CONTRACT', 'FIN_TRANSFER_REQUEST'],
    mau: /\b((?:hop dong|ho so)\s+(?:tra gop|vay mua)\s+(?:ghe massage|may tri lieu|thiet bi y te|may tao kiem|thuc pham bao ve suc khoe|duoc lieu|dong y|thao duoc)|khong can chung minh thu nhap.{0,35}(?:tra gop|vay mua)\s+(?:may|thiet bi|ghe massage|thuc pham)|phieu bao hanh.{0,30}(?:hop dong vay|tra gop|ky nhan no))\b/i,
    tomTatVi: 'Hợp đồng vay trả góp mua thiết bị chăm sóc sức khỏe, máy trị liệu hoặc dược liệu tại buổi tư vấn.',
    tomTatEn: 'Installment loan contract for unverified health devices, therapy machines, or herbal packages at a seminar.',
    cauHoiVi: 'Nhờ bác sĩ hoặc người thân kiểm tra giá thị trường thật, giấy phép lưu hành thiết bị y tế Bộ Y tế, và kiểm tra kỹ xem phiếu bảo hành/nhận máy có kèm hợp đồng vay trả góp đứng tên bác hay không?',
    cauHoiEn: 'Ask a doctor and family to verify market price, medical device licensing, and whether the "warranty/delivery form" also binds you to a consumer-finance loan?',
  },
  {
    ma: 'PHI_HO_SO_NANG_KHIEU_NGHE_MAU',
    tinHieu: ['OFF_ADVANCE_FEE', 'ID_EMPLOYER_JOB_IMPERSONATION'],
    mau: /\b((?:phi ho so|phi dao tao|phi ra mat|phi giu vai|phi casting|dat coc).{0,35}(?:dien vien|nguoi mau|mau nhi|nang khieu|show dien|hoa hau)|goi chup anh\s*(?:profile|portfolio|casting).{0,35}(?:dong phi|dat coc|ky hop dong|nhan show)|cong ty giai tri.{0,35}(?:thu phi|dat coc|chup portfolio).{0,25}(?:truoc|ngay))\b/i,
    tomTatVi: 'Hợp đồng tuyển mẫu nhí, diễn viên hoặc người mẫu yêu cầu đóng phí hồ sơ / chụp portfolio trước khi nhận show.',
    tomTatEn: 'Talent, modeling, or child-acting agency contract charging upfront portfolio, casting, or training fees.',
    cauHoiVi: 'Vì sao bên tuyển dụng lại thu phí hồ sơ / chụp ảnh hoặc đặt cọc trước thay vì ký hợp đồng thù lao biểu diễn rõ ràng, và điều kiện hoàn cọc khi không có show như thế nào?',
    cauHoiEn: 'Why does the agency charge upfront portfolio, casting, or training fees instead of paying contracted performance compensation, and what are the written refund terms if no bookings happen?',
  },
  {
    ma: 'PHI_CHUYEN_NHUONG_THOAT_TIMESHARE',
    tinHieu: ['OFF_CONTRACT_EXIT_UPSELL', 'OFF_ADVANCE_FEE', 'FIN_RECOVERY_FEE'],
    mau: /\b((?:phi rao ban|phi moi gioi|phi ho so|phi chuyen nhuong|phi sang ten).{0,35}(?:ky nghi|timeshare|the nghi duong|thoat hop dong)|da co khach mua lai\s*(?:ky nghi|timeshare).{0,40}(?:dong phi|nop thue|dat coc|thanh toan truoc)|giai phap thoat\s*(?:hop dong ky nghi|timeshare).{0,30}(?:phi|dat coc|ung truoc))\b/i,
    tomTatVi: 'Dịch vụ môi giới rao bán lại hoặc thoát hợp đồng sở hữu kỳ nghỉ (timeshare) đòi nộp phí / thuế trước.',
    tomTatEn: 'Timeshare exit or resale brokerage agreement demanding upfront listing, transfer, or tax fees.',
    cauHoiVi: 'Nhờ luật sư kiểm tra giấy tờ chứng minh người mua thật và yêu cầu chỉ trả phí dịch vụ khi tiền chuyển nhượng đã vào tài khoản của bác, không đóng trước bất kỳ khoản phí rao bán/thuế nào.',
    cauHoiEn: 'Ask a lawyer to verify independent proof of any buyer and insist fees only be paid upon closed escrow settlement, never upfront for listing or transfer taxes.',
  },
  {
    ma: 'HOP_TAC_NANG_LUONG_NHUONG_QUYEN_LOI_NHUAN_CO_DINH',
    tinHieu: ['OFF_INVESTMENT_GUARANTEE', 'OFF_HIGH_VALUE_CONTRACT', 'OFF_ADVANCE_FEE'],
    mau: /\b((?:hop tac dau tu|nhuong quyen|hop dong gop von).{0,45}(?:dien mat troi|tram sac xe dien|tram sac|may ban hang tu dong|tuyen diem).{0,45}(?:co tuc co dinh|cam ket loi nhuan|hoan von|tra lai hang thang)|cam ket chia co tuc co dinh hang thang.{0,35}(?:gop von|nhuong quyen|nang luong|tram sac)|dat coc lap dat.{0,35}(?:cam ket hoan von|thu nhap thu dong))\b/i,
    tomTatVi: 'Hợp đồng góp vốn / nhượng quyền năng lượng mặt trời hoặc trạm sạc cam kết chia cổ tức cố định hằng tháng.',
    tomTatEn: 'Solar, EV-charging, or franchise capital-contribution contract promising fixed monthly dividends.',
    cauHoiVi: 'Nhờ kiểm toán hoặc luật sư xem báo cáo tài chính thực tế, tài sản thế chấp đảm bảo hoàn vốn của công ty là gì, và doanh thu có phụ thuộc dòng tiền người góp sau hay không?',
    cauHoiEn: 'Ask an accountant or lawyer to check audited revenues, real collateral securing your capital, and whether promised monthly payouts depend on new investor deposits?',
  },
  {
    ma: 'HOI_THAO_THUC_PHAM_VANG_HOAN_TIEN',
    tinHieu: ['MAN_HEALTH_MIRACLE_CLAIM', 'OFF_PRIZE_GIFT', 'MAN_ISOLATION'],
    mau: /\b((?:xe dua ruoc|dua don) mien phi.{0,45}hoi thao (?:suc khoe|dinh duong|du lich)|thuc pham vang.{0,45}(?:hoan tien 100%|tang phieu du lich|ky hop dong)|bo het thuoc bao hiem|thuoc gia truyen chua dut diem)\b/i,
    tomTatVi: 'Hội thảo có xe đưa đón miễn phí gắn với bán gói thực phẩm chức năng / thuốc gia truyền và lời hứa hoàn tiền 100%.',
    tomTatEn: 'Free-pickup health or travel seminar pitching high-priced supplements or miracle remedies with 100% money-back promises.',
    cauHoiVi: 'Bác có thể không mang theo tiền mặt/thẻ ngân hàng tới buổi hội thảo và nhờ bác sĩ chuyên khoa cùng con cháu kiểm tra nguồn gốc sản phẩm trước khi mua bất kỳ gói nào không?',
    cauHoiEn: 'Can you leave cash and bank cards at home for this seminar and ask a licensed physician and family to review the product before purchasing anything?',
  },
  {
    ma: 'BAN_GIAO_VANG_TIEN_MAT_NIEM_PHONG',
    tinHieu: ['FIN_PRECIOUS_METAL_PURCHASE', 'FIN_CASH_COURIER', 'MAN_SECRECY'],
    mau: /\b((?:rut tien mat|rut so tiet kiem).{0,35}mua vang mieng|(?:ban giao|dong goi).{0,35}(?:vang mieng|tien mat|phong bi).{0,35}(?:niem phong|thanh tra|co quan|giu ho|chung minh trong sach)|bonded courier|gold bullion.{0,35}(?:courier|safe[- ]?locker))\b/i,
    tomTatVi: 'Yêu cầu rút tiền mặt mua vàng miếng hoặc đóng gói tiền/vàng bàn giao cho người lạ tự xưng cơ quan giữ hộ niêm phong.',
    tomTatEn: 'Instruction to convert savings into gold bars or hand cash/valuables to a courier claiming to secure or inspect assets.',
    cauHoiVi: 'Cơ quan chức năng hay ngân hàng có bao giờ yêu cầu công dân rút tiết kiệm mua vàng hoặc giao tiền mặt cho người đến tận nhà không? Hãy dừng ngay và gọi kiểm tra với gia đình và đường dây nóng công an địa phương.',
    cauHoiEn: 'Would any real agency or bank ever ask you to withdraw savings, buy gold bars, or hand cash to a home courier? Pause and verify directly with family and local police.',
  },
  {
    ma: 'HOC_BONG_CHUNG_MINH_TAI_CHINH_BANG_LAI',
    tinHieu: ['OFF_ADVANCE_FEE', 'ID_AUTHORITY_IMPERSONATION', 'FIN_TRANSFER_REQUEST'],
    mau: /\b((?:hoc bong|du hoc|trao doi quoc te).{0,55}(?:chung minh nang luc tai chinh|chung minh so du gia dinh|tai khoan ky quy.{0,25}ban to chuc|phi dich thuat va bao lanh)|lam bang lai.{0,35}bao dau 100%)\b/i,
    tomTatVi: 'Giấy tờ đề nghị chuyển tiền chứng minh năng lực tài chính / bảo lãnh học bổng vào tài khoản tổ chức lạ hoặc đặt cọc làm bằng lái bao đậu.',
    tomTatEn: 'Document requesting upfront deposits to prove financial capacity for a scholarship or guaranteeing a driver license without exams.',
    cauHoiVi: 'Phụ huynh và sinh viên đã xác minh trực tiếp qua cổng thông tin và số điện thoại chính thức của nhà trường / Sở GTVT (không qua số ghi trên giấy mời) xem có khoản ký quỹ hay lệ phí nào như vậy không?',
    cauHoiEn: 'Have you verified directly with the university or official transport authority via their published phone number whether any such escrow deposit or fee exists?',
  },
  {
    ma: 'THU_MUA_THUE_TAI_KHOAN_SINH_TRAC',
    tinHieu: ['FIN_ACCOUNT_OPENING_FOR_OTHERS', 'CRED_ID_BIOMETRIC_DOCS'],
    mau: /\b((?:thu mua|cho thue|mo va cho thue) tai khoan ngan hang.{0,45}(?:sinh trac hoc|cccd|the|sim|mat khau)|dung ten thanh lap cong ty nhan luong cung)\b/i,
    tomTatVi: 'Thỏa thuận thuê, mua tài khoản ngân hàng đã xác thực sinh trắc học hoặc nhờ đứng tên thành lập doanh nghiệp nhận lương cứng.',
    tomTatEn: 'Agreement to rent or sell a biometrically verified bank account or act as a nominee company director for a fixed monthly fee.',
    cauHoiVi: 'Nhờ luật sư và gia đình tư vấn ngay về trách nhiệm pháp lý khi cho mượn/bán tài khoản ngân hàng hoặc đứng tên pháp nhân hộ người khác trước khi ký bất kỳ giấy tờ nào.',
    cauHoiEn: 'Consult a lawyer and family immediately regarding legal liability before lending/selling any bank account or acting as a nominee company director.',
  },
  {
    ma: 'HOP_DONG_DUONG_LAO_DAT_COC_MAI_TANG',
    tinHieu: ['OFF_HIGH_VALUE_CONTRACT', 'OFF_ADVANCE_FEE', 'FIN_TRANSFER_REQUEST'],
    mau: /\b((?:hop dong|goi|the)\s+(?:duong lao tron doi|vien duong lao tra truoc|an tang tra truoc|mai tang tron doi)|(?:trai phieu mai tang|dat coc phan mo|o luu tro).{0,40}(?:tra truoc|giu cho|khong hoan lai|dong 100%|giam gia soc)|giu cho suat duong lao.{0,35}(?:khong hoan lai|dong truoc|dong ngay))\b/i,
    tomTatVi: 'Hợp đồng dưỡng lão trọn gói, đặt cọc phần mộ hoặc phiếu trả trước dịch vụ an táng thu tiền lớn ngay từ đầu.',
    tomTatEn: 'Long-term senior care, nursing-home seat, or prepaid burial/memorial bond demanding large upfront payment.',
    cauHoiVi: 'Khoản tiền đóng trước có được giữ trong tài khoản bảo lãnh / quỹ tín thác độc lập không, quyền rút lại vốn khi đổi chỗ ở hoặc người thừa kế sử dụng được ghi thế nào trong hợp đồng?',
    cauHoiEn: 'Are prepaid care or burial funds held in an independent regulated trust account, and what are the written refund or transfer rights for you and your heirs?',
  },
  {
    ma: 'THUE_MAY_DAO_CLOUD_MINING_AI_NODE',
    tinHieu: ['OFF_INVESTMENT_GUARANTEE', 'FIN_CRYPTO_TRANSFER', 'OFF_HIGH_VALUE_CONTRACT'],
    mau: /\b((?:hop dong|goi)\s+(?:thue may dao|cloud mining|thue node ai|gpu dao coin|server ai|hash rate).{0,45}(?:tra lai|sinh loi|thu nhap|hang ngay|hang thang|cam ket)|cho thue\s*(?:may dao|node ai|thiet bi khai thac).{0,35}(?:tra lai hang ngay|cam ket hoan von|tien ao|usdt)|mua goi\s*(?:hash rate|node ai|khai thac tien ao))\b/i,
    tomTatVi: 'Hợp đồng thuê máy đào tiền ảo, cloud mining hoặc node AI hứa trả lợi nhuận thụ động hằng ngày/hằng tháng.',
    tomTatEn: 'Cloud mining hardware, AI node, or hash-rate lease contract promising fixed daily or monthly payouts.',
    cauHoiVi: 'Thiết bị thật đặt tại trung tâm dữ liệu nào có thể kiểm chứng độc lập không, vì sao bên bán không tự vận hành hưởng lãi mà lại chia lợi nhuận cố định cho người thuê gói?',
    cauHoiEn: 'Can the physical hardware and audited data-center operations be independently verified, and why would the operator share fixed daily profits instead of running the rigs themselves?',
  },
]);

function chuanHoaLoaiSuKien(loai) {
  const s = typeof loai === 'string' ? loai.trim().toLowerCase() : '';
  return LOAI_SU_KIEN_TRUOC.includes(s) ? s : 'khac';
}

function rutTraLoiBonCau(vao = {}) {
  const nguon = vao.traLoi && typeof vao.traLoi === 'object' && !Array.isArray(vao.traLoi)
    ? vao.traLoi
    : (vao.cauTraLoi && typeof vao.cauTraLoi === 'object' && !Array.isArray(vao.cauTraLoi)
      ? vao.cauTraLoi
      : vao);

  const ketQua = {};
  let soCauDaTraLoi = 0;

  for (const ch of CAU_HOI_TRUOC_KHI_DI) {
    let val;
    if (typeof nguon[ch.ma] === 'boolean') {
      val = nguon[ch.ma];
    } else {
      for (const alias of ch.aliases) {
        if (typeof nguon[alias] === 'boolean') {
          val = nguon[alias];
          break;
        }
      }
    }
    if (typeof val === 'boolean') {
      ketQua[ch.ma] = val;
      soCauDaTraLoi += 1;
    } else {
      ketQua[ch.ma] = null;
    }
  }
  return { ketQua, soCauDaTraLoi };
}

/**
 * Tạo payload hẹn kiểm tra sau sự kiện tương thích 100% với `nhip-bao-ve.js`.
 * @param {object} tuyChon
 */
function taoPayloadCheckInTruocKhiDi({
  loaiSuKien = 'khac',
  trangThaiQuyen = {},
  laApk = false,
  henKiemTraSauPhut,
  bayGio = 0,
  nhanRuiRo = 'NGHI_NGO',
  maLyDo = [],
} = {}) {
  const loai = chuanHoaLoaiSuKien(loaiSuKien);
  const phut = Number.isFinite(henKiemTraSauPhut) && henKiemTraSauPhut > 0
    ? Math.min(240, Math.max(15, Math.round(henKiemTraSauPhut)))
    : HEN_MAC_DINH_PHUT[loai];

  const quyenTho = trangThaiQuyen && typeof trangThaiQuyen === 'object' ? trangThaiQuyen : {};
  const quyenHopLe = {};
  for (const k of NBV.QUYEN) {
    const v = quyenTho[k];
    quyenHopLe[k] = (v === true || v === false || v === null) ? v : null;
  }

  // Chuẩn hóa qua đúng hàm của `nhip-bao-ve.js` để đảm bảo không lệch cấu trúc.
  const nhipBaoVe = NBV.chuanHoa({
    nguon: 'mo_app',
    laApk: laApk === true,
    quyen: quyenHopLe,
  });

  const moc = Number.isFinite(bayGio) ? bayGio : 0;
  return {
    nhipBaoVe,
    lichHen: {
      loaiSuKien: loai,
      henKiemTraSauPhut: phut,
      henKiemTraLuc: moc > 0 ? moc + phut * 60_000 : null,
      batBuocXacNhanNguoiDung: true,
      chiaSeVoiGiaDinhMacDinh: false,
      maTrangThai: 'cho_xac_nhan_sau_su_kien',
      nhanRuiRo,
      maLyDo: Array.isArray(maLyDo) ? [...maLyDo] : [],
    },
  };
}

/**
 * Đánh giá rủi ro "Sắp đi gặp / đi hội thảo / ra ngân hàng" (4 câu hỏi + ghi chú tuỳ chọn).
 * Không bao giờ trả "An toàn" / "Safe", luôn đi qua `decision-engine.js`.
 */
function danhGiaTruocKhiDi(vao = {}) {
  const ngonNgu = vao?.lang === 'en' ? 'en' : 'vi';
  const loaiSuKien = chuanHoaLoaiSuKien(vao?.loaiSuKien);
  const ghiChu = typeof vao?.ghiChu === 'string' ? vao.ghiChu.slice(0, 5000).trim() : '';
  const { ketQua, soCauDaTraLoi } = rutTraLoiBonCau(vao);

  const tinHieuTuCauHoi = [];
  const cauHoiXacMinh = [];
  const coCauCo = [];

  for (const ch of CAU_HOI_TRUOC_KHI_DI) {
    if (ketQua[ch.ma] === true) {
      coCauCo.push(ch.ma);
      cauHoiXacMinh.push({
        ma: ch.cauHoiXacMinh.ma,
        cauHoi: ngonNgu === 'en' ? ch.cauHoiXacMinh.en : ch.cauHoiXacMinh.vi,
      });
      for (const sigId of ch.tinHieuKhiCo(loaiSuKien)) {
        if (laTinHieu(sigId)) {
          tinHieuTuCauHoi.push({
            id: sigId,
            state: 'present',
            source: 'user_confirmed',
            confidence: 1.0,
            evidence: [{ quote: ch.ma, start: 0, end: ch.ma.length, sourceId: 'truoc_khi_di' }],
          });
        }
      }
    }
  }

  let nhan;
  let maLyDo;
  let canThiep;
  let overrides = [];
  const daKiem = [];
  const chuaKiem = ['ai_khong_chay'];

  if (ghiChu) {
    const env = analyze({ vanBan: ghiChu, tinHieuVuViec: tinHieuTuCauHoi });
    nhan = env.nhan;
    maLyDo = env.maLyDo;
    canThiep = env.canThiep;
    overrides = env.overrides || [];
    for (const d of env.daKiem || []) daKiem.push(d);
    for (const c of env.chuaKiem || []) {
      if (!chuaKiem.includes(c)) chuaKiem.push(c);
    }
    if (soCauDaTraLoi > 0) daKiem.push('bo_hoi_truoc_khi_di');
  } else {
    const kq = decide(tinHieuTuCauHoi);
    overrides = evaluateOverrides(kq.maLyDo, {});
    const mucLabel = overrides.length > 0 ? 'HIGH' : kq.riskLabel;
    nhan = nhanHopDong(mucLabel);
    maLyDo = kq.maLyDo;
    canThiep = chonMuc({ score: kq.score, overrides });
    if (soCauDaTraLoi > 0) daKiem.push('bo_hoi_truoc_khi_di');
  }

  // §4.3 — Chưa trả lời đủ 4 câu thì phải khai rõ vào chuaKiem và sàn tối thiểu là NGHI_NGO.
  if (soCauDaTraLoi < CAU_HOI_TRUOC_KHI_DI.length) {
    chuaKiem.push('chua_tra_loi_du_bon_cau_hoi');
    if (!ghiChu) {
      chuaKiem.push('chua_co_ghi_chu_bo_sung');
    }
    if (nhan === 'CHUA_THAY') {
      nhan = 'NGHI_NGO';
      canThiep = 'VERIFY_PATH';
    }
  }

  const hanhDongKhuyenNghi = [];
  if (nhan === 'CAO' || coCauCo.length >= 2) {
    hanhDongKhuyenNghi.push('tam_hoan_di_mot_minh');
    hanhDongKhuyenNghi.push('goi_cho_nguoi_than_truoc_khi_di');
  } else {
    hanhDongKhuyenNghi.push('nhan_cho_nguoi_than_biet_noi_den');
  }
  if (loaiSuKien === 'ra_ngan_hang') {
    hanhDongKhuyenNghi.push('hoi_giao_dich_vien_ngan_hang_neu_co_nguoi_dan_noi_doi');
  }
  if (loaiSuKien === 'di_hoi_thao') {
    hanhDongKhuyenNghi.push('khong_mang_so_tiet_kiem_hoac_ky_hop_dong_tai_cho');
  }

  const checkIn = taoPayloadCheckInTruocKhiDi({
    loaiSuKien,
    trangThaiQuyen: vao?.trangThaiQuyen,
    laApk: vao?.laApk,
    henKiemTraSauPhut: vao?.henKiemTraSauPhut,
    bayGio: vao?.bayGio,
    nhanRuiRo: nhan,
    maLyDo,
  });

  const tomTat = nhan === 'CAO'
    ? (ngonNgu === 'en'
      ? 'Multiple warning signs detected before leaving. Pause and call a trusted family member before going or transferring money.'
      : 'Có nhiều dấu hiệu cần cảnh giác trước khi đi. Bác nên tạm hoãn việc đi một mình và gọi cho người thân kiểm tra trước.')
    : nhan === 'NGHI_NGO'
      ? (soCauDaTraLoi < CAU_HOI_TRUOC_KHI_DI.length && coCauCo.length === 0
        ? (ngonNgu === 'en'
          ? `Only ${soCauDaTraLoi}/${CAU_HOI_TRUOC_KHI_DI.length} pre-event questions were answered, so some risks could not be checked yet. Answer all 4 questions or check with family before going.`
          : `Mới trả lời ${soCauDaTraLoi}/${CAU_HOI_TRUOC_KHI_DI.length} câu hỏi trước khi đi nên chưa kiểm tra đủ các điểm rủi ro. Bác nên trả lời đủ 4 câu hoặc báo cho người thân biết nơi đến trước khi xuất phát.`)
        : (ngonNgu === 'en'
          ? 'Some details still need verification before you go. Share your plan with family first.'
          : 'Còn điểm cần kiểm tra lại trước khi đi. Bác nên báo cho người thân biết nơi đến và lý do trước khi xuất phát.'))
      : (ngonNgu === 'en'
        ? 'No clear risk signals found in the 4 answers provided. Still let your family know where you are going and schedule a check-in.'
        : 'Chưa thấy dấu hiệu rủi ro rõ ràng trong 4 câu trả lời vừa chọn. Bác vẫn nên báo cho con cháu biết nơi đến và đặt giờ hỏi thăm sau khi về.');

  return {
    loaiSuKien,
    traLoi: ketQua,
    soCauDaTraLoi,
    soDauHieuCo: coCauCo.length,
    nhan,
    maLyDo,
    canThiep,
    overrides,
    daKiem: [...new Set(daKiem)],
    chuaKiem: [...new Set(chuaKiem)],
    aiDaChay: false,
    cauHoiXacMinh,
    hanhDongKhuyenNghi,
    tomTat,
    checkIn,
  };
}

const THANG_CAN_THIEP_THU_TU = Object.freeze([
  'TRUST_RECEIPT',
  'VERIFY_PATH',
  'PAUSE_60S',
  'PROTECTED_CRITICAL',
  'RECOVERY',
]);

function toiThieuCanThiep(hienTai, san) {
  const iHien = THANG_CAN_THIEP_THU_TU.indexOf(hienTai);
  const iSan = THANG_CAN_THIEP_THU_TU.indexOf(san);
  if (iHien < 0) return san;
  if (iSan < 0) return hienTai;
  return iHien >= iSan ? hienTai : san;
}

/**
 * Kiểm tra điều khoản bẫy trên hợp đồng giấy / phiếu thu / giấy biên nhận.
 * Luôn trả về câu hỏi xác minh trung lập cho gia đình/luật sư; KHÔNG đưa kết luận pháp lý hay nhãn "An toàn".
 */
function kiemTraHopDongGiay(vao = {}) {
  const ngonNgu = vao?.lang === 'en' ? 'en' : 'vi';
  const vanBan = typeof vao?.vanBan === 'string' ? vao.vanBan.slice(0, 5000).trim() : '';
  const ocrText = typeof vao?.ocrText === 'string' ? vao.ocrText.slice(0, 5000).trim() : '';
  const tongVanBan = [vanBan, ocrText].filter(Boolean).join('\n').trim();
  const loaiGiayTo = typeof vao?.loaiGiayTo === 'string' ? vao.loaiGiayTo.slice(0, 40) : 'hop_dong';

  const ocrHong = vao?.ocrFailed === true
    || (typeof vao?.ocrConfidence === 'number' && (!Number.isFinite(vao.ocrConfidence) || vao.ocrConfidence < 0.5));

  const validImageSignals = [];
  const daThemAnhTinHieu = new Set();
  const rawImageSignals = Array.isArray(vao?.tinHieuPhanTichAnh) ? vao.tinHieuPhanTichAnh.slice(0, 24) : [];
  for (const sig of rawImageSignals) {
    if (typeof sig === 'string') {
      const clean = sig.trim();
      if (laTinHieu(clean) && !daThemAnhTinHieu.has(clean)) {
        daThemAnhTinHieu.add(clean);
        validImageSignals.push({
          id: clean,
          state: 'present',
          source: 'deterministic-context',
          confidence: 1.0,
          evidence: [{ quote: `anh:${clean}`, start: 0, end: clean.length + 4, sourceId: 'hop_dong_anh' }],
        });
      }
    }
  }
  const daPhanTichAnh = vao?.daPhanTichAnh === true;

  const tuyenBoGioiHan = ngonNgu === 'en'
    ? 'These verification questions are meant for family or a lawyer to cross-check the full paper document. This tool does not issue legal rulings.'
    : 'Đây là các câu hỏi gợi ý để con cháu hoặc luật sư đối chiếu toàn văn giấy tờ, không phải kết luận hay tư vấn pháp lý.';

  if (ocrHong || (!tongVanBan && !daPhanTichAnh && validImageSignals.length === 0)) {
    const chuaKiem = [
      'khong_doc_duoc_hop_dong_hoac_anh',
      'chua_kiem_toan_bo_trang_hop_dong',
      'ai_khong_chay',
    ];
    return {
      loaiGiayTo,
      nhan: 'NGHI_NGO',
      maLyDo: [],
      canThiep: 'VERIFY_PATH',
      daKiem: [],
      chuaKiem,
      aiDaChay: false,
      dieuKhoanBay: [],
      cauHoiChoGiaDinhLuatSu: [
        {
          ma: 'HOI_LUAT_SU_VA_CON_CHAU_DOC_TOAN_VAN',
          cauHoi: ngonNgu === 'en'
            ? 'The document text could not be read clearly. Please let a trusted family member or lawyer read every page of the paper contract before signing or paying.'
            : 'Chưa đọc được rõ chữ trên giấy tờ. Bác chưa nên ký hay đóng tiền ngay; hãy nhờ con cháu hoặc luật sư đọc đủ các trang hợp đồng trước.',
        },
      ],
      tuyenBoGioiHan,
    };
  }

  if (!tongVanBan) {
    const envAnh = analyze({ vanBan: '', tinHieuVuViec: validImageSignals });
    const nhanAnh = envAnh.nhan === 'CAO' ? 'CAO' : 'NGHI_NGO';
    const canThiepAnh = toiThieuCanThiep(envAnh.canThiep, 'VERIFY_PATH');
    const daKiemAnh = Array.from(new Set([...(envAnh.daKiem || []), 'anh_hop_dong']));
    const chuaKiemAnh = Array.from(new Set([
      ...(envAnh.chuaKiem || []),
      'khong_co_van_ban_chi_tiet_tu_anh',
      'chua_kiem_toan_bo_trang_hop_dong',
    ]));
    return {
      loaiGiayTo,
      nhan: nhanAnh,
      maLyDo: envAnh.maLyDo || [],
      canThiep: canThiepAnh,
      daKiem: daKiemAnh,
      chuaKiem: chuaKiemAnh,
      aiDaChay: false,
      dieuKhoanBay: [],
      cauHoiChoGiaDinhLuatSu: [
        {
          ma: 'HOI_VE_PHAP_NHAN_HUY_VA_HOA_DON',
          cauHoi: ngonNgu === 'en'
            ? 'The contract photo received an initial screening, but clause-by-clause paper text is not extracted here. Ask family or a lawyer to review cancellation rights, hidden annual fees, and matching company tax ID across all pages before signing.'
            : 'Ảnh hợp đồng đã được phân tích bước đầu, nhưng chưa tách được từng dòng chữ điều khoản để soi chi tiết. Bác vẫn nên nhờ con cháu hoặc luật sư đọc đủ các trang về quyền hủy ngang, phí phát sinh và hóa đơn pháp nhân trước khi ký.',
        },
      ],
      tuyenBoGioiHan,
    };
  }

  const khongDau = boDau(tongVanBan).toLowerCase();
  const dieuKhoanBay = [];
  const cauHoiChoGiaDinhLuatSu = [];
  const tinHieuVuViec = [...validImageSignals];
  const daThemTinHieu = new Set(daThemAnhTinHieu);

  for (const dk of DIEU_KHOAN_BAY_HOP_DONG) {
    if (dk.mau.test(khongDau)) {
      dieuKhoanBay.push({
        ma: dk.ma,
        moTa: ngonNgu === 'en' ? dk.tomTatEn : dk.tomTatVi,
      });
      cauHoiChoGiaDinhLuatSu.push({
        ma: dk.ma,
        cauHoi: ngonNgu === 'en' ? dk.cauHoiEn : dk.cauHoiVi,
      });
      for (const sigId of dk.tinHieu) {
        if (laTinHieu(sigId) && !daThemTinHieu.has(sigId)) {
          daThemTinHieu.add(sigId);
          tinHieuVuViec.push({
            id: sigId,
            state: 'present',
            source: 'deterministic-context',
            confidence: 1.0,
            evidence: [{ quote: dk.ma, start: 0, end: dk.ma.length, sourceId: 'hop_dong_giay' }],
          });
        }
      }
    }
  }

  if (cauHoiChoGiaDinhLuatSu.length === 0) {
    cauHoiChoGiaDinhLuatSu.push({
      ma: 'HOI_VE_PHAP_NHAN_HUY_VA_HOA_DON',
      cauHoi: ngonNgu === 'en'
        ? 'Only an excerpt was checked; ask family or a lawyer to inspect the full pages for cancellation terms, hidden annual fees, and matching company tax ID before signing.'
        : 'Đoạn chữ kiểm tra chỉ là một phần giấy tờ; bác vẫn nên nhờ con cháu hoặc luật sư đọc đủ các trang về điều kiện hủy ngang, phí phát sinh và hóa đơn pháp nhân trước khi ký.',
    });
  }

  const env = analyze({ vanBan: tongVanBan, tinHieuVuViec });
  const daKiem = Array.from(new Set([
    ...(env.daKiem || []),
    'hop_dong_giay',
    ...(daPhanTichAnh || validImageSignals.length > 0 ? ['anh_hop_dong'] : []),
  ]));
  const chuaKiem = Array.from(new Set([...(env.chuaKiem || []), 'chua_kiem_toan_bo_trang_hop_dong']));

  return {
    loaiGiayTo,
    nhan: env.nhan,
    maLyDo: env.maLyDo,
    canThiep: env.canThiep,
    daKiem,
    chuaKiem,
    aiDaChay: false,
    dieuKhoanBay,
    cauHoiChoGiaDinhLuatSu,
    tuyenBoGioiHan,
  };
}

module.exports = {
  LOAI_SU_KIEN_TRUOC,
  HEN_MAC_DINH_PHUT,
  CAU_HOI_TRUOC_KHI_DI,
  DIEU_KHOAN_BAY_HOP_DONG,
  taoPayloadCheckInTruocKhiDi,
  danhGiaTruocKhiDi,
  kiemTraHopDongGiay,
};
