'use strict';

/**
 * CỘNG ĐỒNG CẢNH GIÁC — không lưu lời kể gốc, bền vững qua vault-store (§6.9 · §12).
 *
 * Dữ liệu đi vào chỉ tồn tại trong lượt xử lý: bộ phân tích trích mã thủ đoạn,
 * sau đó kho chỉ giữ bản tóm tắt chuẩn hoá và trạng thái duyệt. Không có tên,
 * số điện thoại, link, nội dung gốc hay id tài khoản người đăng.
 *
 * Bảo mật & chống đầu độc:
 * - Đồng bộ đọc/ghi xuống `vault-store` (Postgres/SQLite/bộ nhớ tạm) qua các bảng
 *   `cong_dong_bai`, `cong_dong_hash`, `cong_dong_hieu_chinh`; giữ bộ nhớ đệm
 *   để các hàm đồng bộ hiện có giữ nguyên tương thích ngược.
 * - KHÔNG tự động nâng cấp `cho_duyet -> da_duyet` từ báo cáo ẩn danh chưa xác thực
 *   (chống tấn công Sybil); mọi mục báo cáo cộng đồng dù đạt >= 3 người báo cáo
 *   độc lập vẫn ở `cho_duyet` tới khi quản trị xác thực qua `duyet()` / `duyetHash()`.
 * - Mã băm STK/URL đầu vào được băm lại bằng server HMAC pepper trước khi lưu/tra cứu,
 *   và không bao giờ phản chiếu mã băm không muối ra phản hồi công khai.
 * - Bộ đếm hiệu chỉnh ẩn danh ('Tôi ổn' / 'Báo nhầm' / 'Xác nhận đúng') kiểm
 *   danh sách trắng qua `laTinHieu()` và `TEN_HO` để chống phình kho dữ liệu.
 */
const crypto = require('node:crypto');
const { analyze } = require('./analysis/pipeline');
const { trichTinHieu } = require('./analysis/llm-extractor');
const { laTinHieu } = require('./analysis/signal-registry');
const { kiemTruongCam } = require('./vault-store');

const MAX = 5000;
const MAX_POSTS = 200;
const MAX_HASHES = 2000;
const MAX_CHO_DUYET_HASHES = 1000;
const MAX_TACTIC_KEYS = 500;
const MAX_REPORTER_HASHES = 50;
const NGUONG_DONG_THUAN = 3;
const THOI_HAN_MAC_DINH_MS = 30 * 24 * 60 * 60 * 1000; // 30 ngày

const PEPPER_MAC_DINH = process.env.KHOAN_DA_HASH_PEPPER
  || process.env.KHOAN_DA_COMMUNITY_SECRET
  || crypto.randomBytes(32).toString('hex');

const BANG = Object.freeze({
  BAI: 'cong_dong_bai',
  HASH: 'cong_dong_hash',
  HIEU_CHINH: 'cong_dong_hieu_chinh',
});

const TRANG_THAI = Object.freeze(['cho_duyet', 'da_duyet', 'tu_choi', 'het_han']);
const LOAI_HASH = Object.freeze(['stk', 'url']);
const LOAI_PHAN_HOI = Object.freeze(['toi_on', 'bao_nham', 'xac_nhan_that']);
const NHAN_HOP_LE = Object.freeze(['CAO', 'NGHI_NGO', 'CHUA_THAY']);
const CAN_THIEP_HOP_LE = Object.freeze(['TRUST_RECEIPT', 'VERIFY_PATH', 'PAUSE_60S', 'PROTECTED_CRITICAL', 'RECOVERY']);

const RE_SHA256 = /^[a-f0-9]{64}$/;
const RE_HO_KICH_BAN = /^[a-z][a-z0-9_]{1,60}$/;
const RE_MA_TIN_HIEU = /^[A-Z][A-Z0-9_]{1,60}$/;
const RE_SO_DAI = /(?:\+?\d[\s.-]?){9,}/;
const RE_URL_THO = /https?:\/\/|www\./i;

const TRUONG_CAM_CONG_DONG = new Set([
  'noiDung', 'vanBan', 'rawText', 'noi_dung', 'content', 'message',
  'anh', 'file', 'tepDinhKem', 'evidence', 'quote',
  'otp', 'matKhau', 'password', 'pin', 'cvv', 'soTaiKhoan', 'accountNumber',
  'soDienThoai', 'phone', 'phoneNumber', 'hoTen', 'ten', 'name', 'fullName',
  'cccd', 'cmnd', 'nationalId', 'email', 'facebook', 'zalo', 'diaChi', 'address',
  'url', 'link', 'stk', 'nguoiBiTo', 'accused',
]);

/*
 * ⚠️ SỬA 22/9/2026 — `lua_dau_tu` KHÔNG PHẢI MỘT MÃ THẬT.
 * Danh sách dưới đây liệt kê ĐỦ mọi mã `HO_KICH_BAN_MA` mà pipeline có thể
 * trả — thiếu một mã là lặp lại đúng lỗi rơi về câu chung chung.
 */
const TEN_HO = Object.freeze({
  gia_danh_cong_an: 'Giả danh công an / cơ quan nhà nước',
  gia_danh_co_quan_thue: 'Giả danh cơ quan thuế',
  gia_danh_ngan_hang: 'Giả danh ngân hàng',
  gia_danh_ho_tro_ky_thuat: 'Giả danh hỗ trợ kỹ thuật',
  gia_danh_ho_tro_lay_lai_tien: 'Giả danh bên nhận lấy lại tiền',
  gia_danh_nguoi_than: 'Giả danh người thân',
  bao_tin_nguoi_than_gap_nan: 'Báo tin người thân gặp nạn',
  tai_khoan_nguoi_than_bi_chiem: 'Tài khoản người thân bị chiếm',
  gia_danh_giao_hang: 'Giả danh giao hàng',
  gia_danh_dich_vu_thiet_yeu: 'Giả danh điện, nước, viễn thông',
  gia_danh_tuyen_dung: 'Giả danh bên tuyển dụng',
  lua_lay_lai_tien: 'Hứa lấy lại tiền đã mất',
  chiem_quyen_thiet_bi: 'Dụ cài ứng dụng hoặc chiếm quyền máy',
  du_dau_tu_loi_nhuan_cao: 'Mời đầu tư, lợi nhuận cao',
  lua_tinh_cam: 'Lừa tình cảm',
  tong_tien_hinh_anh: 'Tống tiền bằng hình ảnh, clip riêng tư',
  gia_vo_chuyen_nham: 'Giả vờ chuyển nhầm tiền',
  chiem_sim: 'Dụ đổi eSIM hoặc chuyển hướng cuộc gọi',
  thue_muon_tai_khoan: 'Thuê, mượn tài khoản ngân hàng',
  trung_thuong_nhan_qua: 'Báo trúng thưởng, tặng quà',
  xin_ma_mat_khau: 'Xin mã, mật khẩu hoặc số thẻ',
  tai_khoan_tam_giu_gia: 'Dụ chuyển vào "tài khoản tạm giữ"',
  bat_mua_the_cao: 'Bắt mua thẻ cào, thẻ quà tặng',
  doi_tien_truoc: 'Đòi cọc hoặc phí trước',
  duong_dan_mao_ten: 'Đường dẫn mạo tên thương hiệu',
  quang_cao_chua_benh: 'Quảng cáo chữa bệnh thần kỳ',
  dat_hang_mua_ho: 'Đặt hàng rồi nhờ ứng tiền mua hộ',
  doi_tien_cung_giai_han: 'Đòi tiền cúng, giải hạn',
  dan_vao_link_la: 'Dẫn vào một đường link lạ',
  chao_moi_qua_tot: 'Lời mời tốt bất thường',
  nguoi_la_lam_quen: 'Số lạ bắt chuyện hoặc báo đổi số',
  hang_khong_dat: 'Gói hàng bác không đặt',
  bien_lai_gia: 'Đưa ảnh biên lai khi tiền chưa về',
  keu_goi_tu_thien: 'Kêu gọi từ thiện chưa rõ nơi nhận',
});

const TEN_MA = Object.freeze({
  FIN_TRANSFER_REQUEST: 'thúc chuyển tiền',
  FIN_SAFE_ACCOUNT: 'dụ chuyển vào tài khoản an toàn',
  CRED_OTP_SHARE: 'xin mã OTP hoặc mã xác thực',
  MAN_FEAR_THREAT: 'dùng đe doạ hoặc gây hoảng sợ',
  DEV_SCREEN_SHARE_BANKING: 'đòi chia sẻ màn hình ngân hàng',
  DEV_REMOTE_CONTROL_APP: 'dụ cài ứng dụng điều khiển máy',
});

function chuoi(v) {
  return typeof v === 'string' ? v.trim() : '';
}

function chuanHoaHash(h) {
  if (typeof h !== 'string') return '';
  const s = h.trim().toLowerCase();
  return RE_SHA256.test(s) ? s : '';
}

function taoHmacHex(pepper, domainTag, value) {
  return crypto.createHmac('sha256', pepper).update(`${domainTag}:${value}`).digest('hex');
}

function chuanLoaiHash(loai) {
  if (loai === undefined || loai === null || loai === '') return 'stk';
  const s = String(loai).trim().toLowerCase();
  return LOAI_HASH.includes(s) ? s : '';
}

function taoTomTat(ketQua) {
  const ho = chuoi(ketQua.hoKichBan);
  const ma = Array.isArray(ketQua.maLyDo) ? ketQua.maLyDo : [];
  const hanhVi = [...new Set(ma.map((x) => TEN_MA[x]).filter(Boolean))].slice(0, 3);
  const dau = hanhVi.length ? ` Có dấu hiệu ${hanhVi.join(', ')}.` : '';
  return `${TEN_HO[ho] || 'Một tình huống có dấu hiệu lừa đảo'} được hệ thống tổng hợp từ một chia sẻ ẩn danh.${dau}`;
}

function soSanhTokenAnToan(token) {
  const dungToken = process.env.KHOAN_DA_REVIEW_TOKEN;
  if (!dungToken || typeof token !== 'string' || !token) return false;
  const a = crypto.createHash('sha256').update(token).digest();
  const b = crypto.createHash('sha256').update(dungToken).digest();
  return crypto.timingSafeEqual(a, b);
}

function kiemTraDuLieuAnToan(obj, duong = '') {
  if (obj === null || obj === undefined) return null;
  if (typeof obj === 'string') {
    if (RE_SO_DAI.test(obj) || RE_URL_THO.test(obj)) {
      return duong || 'giaTri';
    }
    return null;
  }
  if (typeof obj !== 'object') return null;
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i += 1) {
      const hit = kiemTraDuLieuAnToan(obj[i], `${duong}[${i}]`);
      if (hit) return hit;
    }
    return null;
  }
  for (const [k, v] of Object.entries(obj)) {
    if (TRUONG_CAM_CONG_DONG.has(k)) return `${duong}${duong ? '.' : ''}${k}`;
    const hit = kiemTraDuLieuAnToan(v, `${duong}${duong ? '.' : ''}${k}`);
    if (hit) return hit;
  }
  return null;
}

function taoBoDemHieuChinhRong(now = Date.now()) {
  return {
    id: 'tong_hop',
    tongSuKien: 0,
    theoLoai: { toi_on: 0, bao_nham: 0, xac_nhan_that: 0 },
    theoTinHieu: {},
    theoHoKichBan: {},
    theoNhan: {},
    theoCanThiep: {},
    capNhatLuc: now,
  };
}

function congMotMucDem(bang, khoa, loai) {
  if (!khoa) return;
  if (!bang[khoa]) {
    bang[khoa] = { toi_on: 0, bao_nham: 0, xac_nhan_that: 0, tong: 0 };
  }
  bang[khoa][loai] += 1;
  bang[khoa].tong += 1;
}

function taoBaiCongKhai(ban) {
  return {
    id: ban.id,
    trangThai: ban.trangThai,
    luc: ban.luc,
    hoKichBan: ban.hoKichBan,
    maLyDo: Array.isArray(ban.maLyDo) ? [...ban.maLyDo] : [],
    tomTat: ban.tomTat,
    aiDaChay: ban.aiDaChay === true,
  };
}

function taoKhoCongDong({
  khoGoc = null,
  thoiHanBaiMs = THOI_HAN_MAC_DINH_MS,
  thoiHanHashMs = THOI_HAN_MAC_DINH_MS,
  nguongDongThuan = NGUONG_DONG_THUAN,
  maxHashes = MAX_HASHES,
  maxChoDuyetHashes = MAX_CHO_DUYET_HASHES,
  maxTacticKeys = MAX_TACTIC_KEYS,
  pepper = PEPPER_MAC_DINH,
} = {}) {
  const baiMap = new Map();
  const hashMap = new Map();
  const dongThuanThuDoan = new Map(); // tacticKey -> Set<reporterHmac>
  let hieuChinh = taoBoDemHieuChinhRong(0);
  let khoLuu = khoGoc;
  let daTai = false;
  let dangTai = null;
  const pendingWrites = new Set();

  const khoaHash = (cleanSha256) => taoHmacHex(pepper, 'hash', cleanSha256);
  const khoaBaoCaoVien = (rawKey) => {
    const s = typeof rawKey === 'string' ? rawKey.trim() : '';
    if (s.length < 3 || s.length > 256) return '';
    return taoHmacHex(pepper, 'rep', s);
  };

  const theoDoiGhi = (promise) => {
    const p = Promise.resolve(promise).catch(() => {});
    pendingWrites.add(p);
    p.finally(() => pendingWrites.delete(p));
    return p;
  };

  const luuBai = async (ban) => {
    if (!khoLuu || typeof khoLuu.luu !== 'function') return;
    if (kiemTruongCam(ban)) return;
    await theoDoiGhi(khoLuu.luu(BANG.BAI, ban.id, ban));
  };

  const luuHash = async (muc) => {
    if (!khoLuu || typeof khoLuu.luu !== 'function') return;
    if (kiemTruongCam(muc)) return;
    await theoDoiGhi(khoLuu.luu(BANG.HASH, muc.hashKey, muc));
  };

  const xoaHashKhoiKho = (key) => {
    if (!khoLuu || typeof khoLuu.xoa !== 'function') return;
    void theoDoiGhi(khoLuu.xoa(BANG.HASH, key));
  };

  const luuHieuChinh = async () => {
    if (!khoLuu || typeof khoLuu.luu !== 'function') return;
    if (kiemTruongCam(hieuChinh)) return;
    await theoDoiGhi(khoLuu.luu(BANG.HIEU_CHINH, 'tong_hop', hieuChinh));
  };

  const ghiAuditAnToan = async (banGhi) => {
    if (!khoLuu || typeof khoLuu.themAudit !== 'function') return;
    if (kiemTruongCam(banGhi)) return;
    await theoDoiGhi(khoLuu.themAudit(banGhi));
  };

  const quetHetHanNoiBo = (now = Date.now()) => {
    const baiCapNhat = [];
    const hashCapNhat = [];

    for (const ban of baiMap.values()) {
      if (
        Number.isFinite(ban.hanLuc) &&
        ban.hanLuc <= now &&
        ban.trangThai !== 'tu_choi' &&
        ban.trangThai !== 'het_han'
      ) {
        ban.trangThai = 'het_han';
        baiCapNhat.push(ban);
      }
    }

    for (const muc of hashMap.values()) {
      if (
        Number.isFinite(muc.hanLuc) &&
        muc.hanLuc <= now &&
        muc.trangThai !== 'tu_choi' &&
        muc.trangThai !== 'het_han'
      ) {
        muc.trangThai = 'het_han';
        hashCapNhat.push(muc);
      }
    }

    return { baiCapNhat, hashCapNhat };
  };

  const catGiamBoNhoBai = () => {
    if (baiMap.size <= MAX_POSTS) return;
    const sapXep = [...baiMap.values()].sort((a, b) => (b.luc ?? 0) - (a.luc ?? 0));
    const giu = new Set(sapXep.slice(0, MAX_POSTS).map((x) => x.id));
    for (const id of [...baiMap.keys()]) {
      if (!giu.has(id)) {
        baiMap.delete(id);
        if (khoLuu && typeof khoLuu.xoa === 'function') {
          void theoDoiGhi(khoLuu.xoa(BANG.BAI, id));
        }
      }
    }
  };

  const catGiamHashMap = (now = Date.now(), baoVeKey = null) => {
    quetHetHanNoiBo(now);

    const demChoDuyet = () => {
      let c = 0;
      for (const m of hashMap.values()) {
        if (m.trangThai === 'cho_duyet') c += 1;
      }
      return c;
    };

    // 1. Dọn mục hết hạn / từ chối trước nếu vượt ngưỡng
    if (hashMap.size >= maxHashes || demChoDuyet() >= maxChoDuyetHashes) {
      for (const [k, m] of hashMap.entries()) {
        if (k === baoVeKey) continue;
        if (m.trangThai === 'het_han' || m.trangThai === 'tu_choi') {
          hashMap.delete(k);
          xoaHashKhoiKho(k);
        }
      }
    }

    // 2. Giới hạn riêng hàng đợi `cho_duyet` để spam báo cáo không đẩy mất hash `da_duyet`
    while (demChoDuyet() > maxChoDuyetHashes) {
      let daXoa = false;
      for (const [k, m] of hashMap.entries()) {
        if (k !== baoVeKey && m.trangThai === 'cho_duyet') {
          hashMap.delete(k);
          xoaHashKhoiKho(k);
          daXoa = true;
          break;
        }
      }
      if (!daXoa) break;
    }

    // 3. Nếu tổng kho vẫn chạm trần -> ưu tiên bỏ `cho_duyet` trước, sau cùng mới bỏ cũ nhất
    while (hashMap.size > maxHashes) {
      let targetKey = null;
      for (const [k, m] of hashMap.entries()) {
        if (k !== baoVeKey && m.trangThai !== 'da_duyet') {
          targetKey = k;
          break;
        }
      }
      if (!targetKey) {
        for (const k of hashMap.keys()) {
          if (k !== baoVeKey) {
            targetKey = k;
            break;
          }
        }
      }
      if (!targetKey) break;
      hashMap.delete(targetKey);
      xoaHashKhoiKho(targetKey);
    }
  };

  const catGiamDongThuanThuDoan = () => {
    while (dongThuanThuDoan.size > maxTacticKeys) {
      const oldest = dongThuanThuDoan.keys().next().value;
      if (oldest === undefined) break;
      dongThuanThuDoan.delete(oldest);
    }
  };

  const ganKho = (khoMoi) => {
    if (khoMoi !== khoLuu) {
      khoLuu = khoMoi || null;
      daTai = false;
      dangTai = null;
    }
  };

  const taiTuKho = async (khoMoi, { epTaiLai = false, now = Date.now() } = {}) => {
    if (khoMoi !== undefined && khoMoi !== khoLuu) {
      khoLuu = khoMoi || null;
      daTai = false;
      dangTai = null;
    }
    if (!khoLuu || typeof khoLuu.liet !== 'function') return { bai: 0, hash: 0, hieuChinh: false };
    if (daTai && !epTaiLai) return { bai: baiMap.size, hash: hashMap.size, hieuChinh: true };
    if (dangTai && !epTaiLai) return dangTai;

    dangTai = (async () => {
      try {
        const [dsBai, dsHash, banHieuChinh] = await Promise.all([
          khoLuu.liet(BANG.BAI),
          khoLuu.liet(BANG.HASH),
          typeof khoLuu.doc === 'function' ? khoLuu.doc(BANG.HIEU_CHINH, 'tong_hop') : Promise.resolve(null),
        ]);

        let baiMoi = 0;
        for (const b of Array.isArray(dsBai) ? dsBai : []) {
          if (b && typeof b.id === 'string' && TRANG_THAI.includes(b.trangThai)) {
            if (!baiMap.has(b.id)) baiMoi += 1;
            const maSach = Array.isArray(b.maLyDo) ? b.maLyDo.filter((x) => RE_MA_TIN_HIEU.test(x) && laTinHieu(x)) : [];
            const banSach = {
              ...b,
              maLyDo: maSach,
              baoCaoVienHashes: Array.isArray(b.baoCaoVienHashes) ? b.baoCaoVienHashes.slice(0, MAX_REPORTER_HASHES) : [],
            };
            baiMap.set(b.id, banSach);
            if (
              banSach.baoCaoVienHashes.length > 0 &&
              banSach.trangThai !== 'het_han' &&
              banSach.trangThai !== 'tu_choi' &&
              (!Number.isFinite(banSach.hanLuc) || banSach.hanLuc > now) &&
              (banSach.hoKichBan || maSach.length > 0)
            ) {
              const khoaThuDoan = `${banSach.hoKichBan || 'khac'}|${[...maSach].sort().join(',')}`;
              if (!dongThuanThuDoan.has(khoaThuDoan)) dongThuanThuDoan.set(khoaThuDoan, new Set());
              for (const rh of banSach.baoCaoVienHashes) dongThuanThuDoan.get(khoaThuDoan).add(rh);
            }
          }
        }
        catGiamBoNhoBai();
        catGiamDongThuanThuDoan();

        let hashMoi = 0;
        for (const h of Array.isArray(dsHash) ? dsHash : []) {
          const cleanKey = chuanHoaHash(h?.hashKey);
          if (cleanKey && TRANG_THAI.includes(h.trangThai)) {
            if (!hashMap.has(cleanKey)) hashMoi += 1;
            hashMap.set(cleanKey, {
              hashKey: cleanKey,
              loai: chuanLoaiHash(h.loai) || 'stk',
              trangThai: h.trangThai,
              luc: Number.isFinite(h.luc) ? h.luc : now,
              hanLuc: Number.isFinite(h.hanLuc) ? h.hanLuc : now + thoiHanHashMs,
              duyetLuc: Number.isFinite(h.duyetLuc) ? h.duyetLuc : null,
              nguonDuyet: h.nguonDuyet || null,
              hoKichBan: typeof h.hoKichBan === 'string' && Object.prototype.hasOwnProperty.call(TEN_HO, h.hoKichBan) ? h.hoKichBan : null,
              baoCaoVienHashes: Array.isArray(h.baoCaoVienHashes) ? h.baoCaoVienHashes.slice(0, MAX_REPORTER_HASHES) : [],
              soBaoCao: Number.isInteger(h.soBaoCao) ? h.soBaoCao : 1,
            });
          }
        }
        catGiamHashMap(now);

        if (banHieuChinh && typeof banHieuChinh === 'object' && banHieuChinh.theoLoai) {
          const tinHieuSach = {};
          for (const [k, v] of Object.entries(banHieuChinh.theoTinHieu || {})) {
            if (laTinHieu(k) && v && typeof v === 'object') tinHieuSach[k] = v;
          }
          const hoSach = {};
          for (const [k, v] of Object.entries(banHieuChinh.theoHoKichBan || {})) {
            if (Object.prototype.hasOwnProperty.call(TEN_HO, k) && v && typeof v === 'object') hoSach[k] = v;
          }
          hieuChinh = {
            ...taoBoDemHieuChinhRong(banHieuChinh.capNhatLuc || now),
            ...banHieuChinh,
            theoLoai: {
              toi_on: Number(banHieuChinh.theoLoai.toi_on) || 0,
              bao_nham: Number(banHieuChinh.theoLoai.bao_nham) || 0,
              xac_nhan_that: Number(banHieuChinh.theoLoai.xac_nhan_that) || 0,
            },
            theoTinHieu: tinHieuSach,
            theoHoKichBan: hoSach,
            theoNhan: banHieuChinh.theoNhan && typeof banHieuChinh.theoNhan === 'object' ? banHieuChinh.theoNhan : {},
            theoCanThiep: banHieuChinh.theoCanThiep && typeof banHieuChinh.theoCanThiep === 'object' ? banHieuChinh.theoCanThiep : {},
          };
        }

        const { baiCapNhat, hashCapNhat } = quetHetHanNoiBo(now);
        await Promise.all([
          ...baiCapNhat.map((b) => luuBai(b).catch(() => {})),
          ...hashCapNhat.map((h) => luuHash(h).catch(() => {})),
        ]);

        daTai = true;
        return { bai: baiMoi, hash: hashMoi, hieuChinh: Boolean(banHieuChinh) };
      } finally {
        dangTai = null;
      }
    })();

    return dangTai;
  };

  const quetHetHan = async (now = Date.now(), khoMoi = undefined) => {
    if (khoMoi) ganKho(khoMoi);
    if (khoLuu && !daTai) await taiTuKho(khoLuu, { now });
    const { baiCapNhat, hashCapNhat } = quetHetHanNoiBo(now);
    await Promise.all([
      ...baiCapNhat.map((b) => luuBai(b).catch(() => {})),
      ...hashCapNhat.map((h) => luuHash(h).catch(() => {})),
    ]);
    return { baiHetHan: baiCapNhat.length, hashHetHan: hashCapNhat.length };
  };

  async function taoBanChoDuyet(noiDung, tuyChon = {}) {
    if (tuyChon?.kho) ganKho(tuyChon.kho);
    const now = Number.isFinite(tuyChon?.now) ? tuyChon.now : Date.now();
    if (khoLuu && !daTai) await taiTuKho(khoLuu, { now });

    const vanBan = chuoi(noiDung).slice(0, MAX);
    if (vanBan.length < 12) throw new Error('NOI_DUNG_QUA_NGAN');

    let ai = null;
    if (tuyChon?.khongGoiAi !== true) {
      try {
        ai = await Promise.race([
          trichTinHieu(vanBan, { sourceId: 'cong_dong' }),
          new Promise((resolve) => setTimeout(() => resolve(null), 8000)),
        ]);
      } catch {
        ai = null;
      }
    }

    const ketQua = analyze({ vanBan });
    const maLyDo = [...new Set([
      ...(Array.isArray(ketQua.maLyDo) ? ketQua.maLyDo : []),
      ...(ai?.signals || []).filter((s) => s?.state === 'present').map((s) => s.id),
    ])].filter((x) => RE_MA_TIN_HIEU.test(x)).slice(0, 12);

    const hoKichBan = RE_HO_KICH_BAN.test(ketQua.hoKichBan || '') ? ketQua.hoKichBan : null;
    const ttl = Number.isFinite(tuyChon?.thoiHanMs) && tuyChon.thoiHanMs > 0 ? tuyChon.thoiHanMs : thoiHanBaiMs;

    // Ghi nhận cụm báo cáo viên do máy chủ suy xuất để kiểm duyệt viên tham khảo;
    // KHÔNG BAO GIỜ tự động chuyển sang `da_duyet` khi chưa có quản trị viên duyệt.
    const reporterDigest = khoaBaoCaoVien(tuyChon?.reporterKey || '');
    const baoCaoVienHashes = reporterDigest ? [reporterDigest] : [];
    let soBaoCaoThuDoan = 1;
    if (reporterDigest && (hoKichBan || maLyDo.length > 0)) {
      const khoaThuDoan = `${hoKichBan || 'khac'}|${[...maLyDo].sort().join(',')}`;
      if (!dongThuanThuDoan.has(khoaThuDoan)) dongThuanThuDoan.set(khoaThuDoan, new Set());
      const tapBaoCao = dongThuanThuDoan.get(khoaThuDoan);
      tapBaoCao.add(reporterDigest);
      soBaoCaoThuDoan = tapBaoCao.size;
      catGiamDongThuanThuDoan();
    }

    const ban = {
      id: crypto.randomUUID(),
      trangThai: 'cho_duyet',
      luc: now,
      hanLuc: now + ttl,
      hoKichBan,
      maLyDo,
      tomTat: taoTomTat({ hoKichBan, maLyDo }),
      aiDaChay: ai?.aiDaChay === true,
      baoCaoVienHashes,
      soBaoCao: soBaoCaoThuDoan,
    };

    baiMap.set(ban.id, ban);
    catGiamBoNhoBai();
    await luuBai(ban).catch(() => {});

    return taoBaiCongKhai(ban);
  }

  function layDaDuyet(tuyChon = {}) {
    const now = Number.isFinite(tuyChon?.now) ? tuyChon.now : Date.now();
    const { baiCapNhat } = quetHetHanNoiBo(now);
    for (const b of baiCapNhat) void luuBai(b).catch(() => {});

    return [...baiMap.values()]
      .filter((x) => x.trangThai === 'da_duyet')
      .sort((a, b) => (b.luc ?? 0) - (a.luc ?? 0))
      .map(({ id, luc, tomTat, hoKichBan, maLyDo }) => ({
        id, luc, tomTat, hoKichBan, maLyDo,
      }));
  }

  function duyet(id, token, tuyChon = {}) {
    if (!soSanhTokenAnToan(token)) return null;
    const ban = baiMap.get(id);
    if (!ban) return null;
    const now = Number.isFinite(tuyChon?.now) ? tuyChon.now : Date.now();
    if (Number.isFinite(ban.hanLuc) && ban.hanLuc <= now) {
      ban.trangThai = 'het_han';
      void luuBai(ban).catch(() => {});
      return null;
    }
    if (ban.trangThai === 'tu_choi' || ban.trangThai === 'het_han') return null;

    ban.trangThai = 'da_duyet';
    ban.duyetLuc = now;
    const ttl = Number.isFinite(tuyChon?.thoiHanMs) && tuyChon.thoiHanMs > 0 ? tuyChon.thoiHanMs : thoiHanBaiMs;
    ban.hanLuc = now + ttl;
    void luuBai(ban).catch(() => {});

    if (tuyChon?.hashStk) {
      themHashStk(tuyChon.hashStk, { loai: tuyChon?.loaiHash || 'stk', now });
    }
    return taoBaiCongKhai(ban);
  }

  function tuChoi(id, token, tuyChon = {}) {
    if (!soSanhTokenAnToan(token)) return null;
    const ban = baiMap.get(id);
    if (!ban) return null;
    ban.trangThai = 'tu_choi';
    ban.duyetLuc = Number.isFinite(tuyChon?.now) ? tuyChon.now : Date.now();
    void luuBai(ban).catch(() => {});
    return taoBaiCongKhai(ban);
  }

  /** Cổng quản trị duyệt một hash cộng đồng sang `da_duyet` (yêu cầu đúng token). */
  function duyetHash(hashSha256, token, tuyChon = {}) {
    if (!soSanhTokenAnToan(token)) return null;
    const clean = chuanHoaHash(hashSha256);
    if (!clean) return null;
    const key = khoaHash(clean);
    const now = Number.isFinite(tuyChon?.now) ? tuyChon.now : Date.now();
    const cu = hashMap.get(key);
    if (cu && Number.isFinite(cu.hanLuc) && cu.hanLuc <= now && cu.trangThai !== 'tu_choi') {
      cu.trangThai = 'het_han';
      void luuHash(cu).catch(() => {});
      return null;
    }
    if (cu && (cu.trangThai === 'tu_choi' || cu.trangThai === 'het_han')) return null;

    const loai = chuanLoaiHash(tuyChon?.loai || cu?.loai);
    if (!loai) return null;
    const ttl = Number.isFinite(tuyChon?.thoiHanMs) && tuyChon.thoiHanMs > 0 ? tuyChon.thoiHanMs : thoiHanHashMs;
    const muc = {
      hashKey: key,
      loai,
      trangThai: 'da_duyet',
      luc: cu?.luc ?? now,
      hanLuc: now + ttl,
      duyetLuc: now,
      nguonDuyet: 'quan_tri',
      hoKichBan: cu?.hoKichBan || null,
      soBaoCao: Number(cu?.soBaoCao) || 1,
      baoCaoVienHashes: Array.isArray(cu?.baoCaoVienHashes) ? cu.baoCaoVienHashes : [],
    };
    hashMap.set(key, muc);
    catGiamHashMap(now, key);
    void luuHash(muc).catch(() => {});
    return {
      loai: muc.loai,
      trangThai: muc.trangThai,
      soBaoCao: muc.soBaoCao,
      hanLuc: muc.hanLuc,
    };
  }

  function themHashStk(hashSha256, tuyChon = {}) {
    const clean = chuanHoaHash(hashSha256);
    const loai = chuanLoaiHash(tuyChon?.loai);
    if (!clean || !loai) return false;

    const now = Number.isFinite(tuyChon?.now) ? tuyChon.now : Date.now();
    const ttl = Number.isFinite(tuyChon?.thoiHanMs) && tuyChon.thoiHanMs > 0 ? tuyChon.thoiHanMs : thoiHanHashMs;
    const key = khoaHash(clean);
    const cu = hashMap.get(key);
    const muc = {
      hashKey: key,
      loai,
      trangThai: 'da_duyet',
      luc: cu?.luc ?? now,
      hanLuc: now + ttl,
      duyetLuc: now,
      nguonDuyet: 'quan_tri',
      hoKichBan: cu?.hoKichBan || null,
      soBaoCao: Math.max(nguongDongThuan, Number(cu?.soBaoCao) || nguongDongThuan),
      baoCaoVienHashes: Array.isArray(cu?.baoCaoVienHashes) ? cu.baoCaoVienHashes : [],
    };
    hashMap.set(key, muc);
    catGiamHashMap(now, key);
    void luuHash(muc).catch(() => {});
    return true;
  }

  async function baoCaoHash({
    hashSha256,
    loai = 'stk',
    reporterKey,
    hoKichBan = null,
    now: nowInput,
    thoiHanMs,
    kho,
  } = {}) {
    if (kho) ganKho(kho);
    const now = Number.isFinite(nowInput) ? nowInput : Date.now();
    if (khoLuu && !daTai) await taiTuKho(khoLuu, { now });

    const clean = chuanHoaHash(hashSha256);
    if (!clean) return { hopLe: false, maLoi: 'HASH_KHONG_HOP_LE' };

    const loaiSach = chuanLoaiHash(loai);
    if (!loaiSach) return { hopLe: false, maLoi: 'LOAI_HASH_KHONG_HOP_LE' };

    const reporterDigest = khoaBaoCaoVien(reporterKey);
    if (!reporterDigest) return { hopLe: false, maLoi: 'THIEU_MA_BAO_CAO_VIEN' };

    const ttl = Number.isFinite(thoiHanMs) && thoiHanMs > 0 ? thoiHanMs : thoiHanHashMs;
    const hoSach = typeof hoKichBan === 'string' && Object.prototype.hasOwnProperty.call(TEN_HO, hoKichBan) ? hoKichBan : null;
    const key = khoaHash(clean);

    let muc = hashMap.get(key);
    if (muc && Number.isFinite(muc.hanLuc) && muc.hanLuc <= now && muc.trangThai !== 'tu_choi') {
      muc = null;
    }

    if (muc && muc.trangThai === 'tu_choi') {
      return {
        hopLe: true,
        loai: muc.loai,
        trangThai: 'tu_choi',
        trung: false,
        soBaoCao: muc.soBaoCao || 0,
        nguongDongThuan,
        duNguongBaoCao: false,
        trungBaoCaoVien: false,
        hanLuc: muc.hanLuc ?? null,
      };
    }

    if (!muc) {
      muc = {
        hashKey: key,
        loai: loaiSach,
        trangThai: 'cho_duyet',
        luc: now,
        hanLuc: now + ttl,
        hoKichBan: hoSach,
        soBaoCao: 0,
        baoCaoVienHashes: [],
        nguonDuyet: null,
        duyetLuc: null,
      };
    }

    const daBaoCao = muc.baoCaoVienHashes.includes(reporterDigest);
    const chuaDatTranBaoCao = muc.baoCaoVienHashes.length < MAX_REPORTER_HASHES;
    if (!daBaoCao && chuaDatTranBaoCao) {
      muc.baoCaoVienHashes.push(reporterDigest);
      muc.soBaoCao = Math.min(
        MAX_REPORTER_HASHES,
        Math.max(muc.baoCaoVienHashes.length, (Number(muc.soBaoCao) || 0) + 1),
      );
      muc.hanLuc = now + ttl;
      if (hoSach && !muc.hoKichBan) muc.hoKichBan = hoSach;
    }

    // §12: báo cáo cộng đồng chỉ gom vào hàng đợi `cho_duyet` (dù đạt >= nguongDongThuan);
    // chỉ quản trị viên xác thực qua `duyetHash()` mới được chuyển sang `da_duyet`.
    hashMap.set(key, muc);
    catGiamHashMap(now, key);
    await luuHash(muc).catch(() => {});

    const duNguongBaoCao = muc.soBaoCao >= nguongDongThuan;
    if (!daBaoCao && duNguongBaoCao && muc.soBaoCao === nguongDongThuan) {
      await ghiAuditAnToan({
        loai: 'cong_dong_hash_du_nguong_cho_duyet',
        hashKey: key,
        loaiHash: muc.loai,
        soBaoCao: muc.soBaoCao,
        luc: now,
      }).catch(() => {});
    }

    return {
      hopLe: true,
      loai: muc.loai,
      trangThai: muc.trangThai,
      trung: muc.trangThai === 'da_duyet',
      soBaoCao: muc.soBaoCao,
      nguongDongThuan,
      duNguongBaoCao,
      trungBaoCaoVien: daBaoCao,
      hanLuc: muc.hanLuc,
    };
  }

  function kiemHashStk(hashSha256, tuyChon = {}) {
    const clean = chuanHoaHash(hashSha256);
    if (!clean) return { hopLe: false, trung: false };

    const now = Number.isFinite(tuyChon?.now) ? tuyChon.now : Date.now();
    const { hashCapNhat } = quetHetHanNoiBo(now);
    for (const h of hashCapNhat) void luuHash(h).catch(() => {});

    let soLuongKho = 0;
    for (const h of hashMap.values()) {
      if (h.trangThai === 'da_duyet') soLuongKho += 1;
    }

    const key = khoaHash(clean);
    const muc = hashMap.get(key) || null;
    const trung = Boolean(muc && muc.trangThai === 'da_duyet');
    return {
      hopLe: true,
      trung,
      soLuongKho,
      trangThai: muc ? muc.trangThai : null,
      loai: muc ? muc.loai : null,
      soBaoCao: muc ? muc.soBaoCao : 0,
      hanLuc: muc ? muc.hanLuc : null,
    };
  }

  async function ghiHieuChinh(dauVao = {}, tuyChon = {}) {
    if (tuyChon?.kho) ganKho(tuyChon.kho);
    const now = Number.isFinite(tuyChon?.now) ? tuyChon.now : Date.now();
    if (khoLuu && !daTai) await taiTuKho(khoLuu, { now });

    if (!dauVao || typeof dauVao !== 'object' || Array.isArray(dauVao)) {
      return { ok: false, maLoi: 'PHAN_HOI_KHONG_HOP_LE' };
    }
    const viPhamPii = kiemTraDuLieuAnToan(dauVao);
    if (viPhamPii || kiemTruongCam(dauVao)) {
      return { ok: false, maLoi: 'DU_LIEU_THO_BI_CAM' };
    }

    const rawLoai = chuoi(dauVao.loaiPhanHoi || dauVao.ketQua).toLowerCase();
    const loai = rawLoai === 'that' ? 'xac_nhan_that' : rawLoai;
    if (!LOAI_PHAN_HOI.includes(loai)) {
      return { ok: false, maLoi: 'LOAI_PHAN_HOI_KHONG_HOP_LE' };
    }

    if (dauVao.maLyDo !== undefined && !Array.isArray(dauVao.maLyDo)) {
      return { ok: false, maLoi: 'MA_TIN_HIEU_KHONG_HOP_LE' };
    }
    const dsTho = Array.isArray(dauVao.maLyDo) ? dauVao.maLyDo : [];
    if (dsTho.length > 20 || dsTho.some((m) => typeof m !== 'string' || !laTinHieu(m))) {
      return { ok: false, maLoi: 'MA_TIN_HIEU_KHONG_HOP_LE' };
    }
    const maLyDo = [...new Set(dsTho)];

    let hoKichBan = null;
    if (dauVao.hoKichBan !== undefined && dauVao.hoKichBan !== null && dauVao.hoKichBan !== '') {
      if (typeof dauVao.hoKichBan !== 'string' || !Object.prototype.hasOwnProperty.call(TEN_HO, dauVao.hoKichBan)) {
        return { ok: false, maLoi: 'HO_KICH_BAN_KHONG_HOP_LE' };
      }
      hoKichBan = dauVao.hoKichBan;
    }

    const nhan = typeof dauVao.nhan === 'string' && NHAN_HOP_LE.includes(dauVao.nhan)
      ? dauVao.nhan
      : null;
    const canThiep = typeof dauVao.canThiep === 'string' && CAN_THIEP_HOP_LE.includes(dauVao.canThiep)
      ? dauVao.canThiep
      : null;

    hieuChinh.tongSuKien += 1;
    hieuChinh.theoLoai[loai] += 1;
    for (const ma of maLyDo) congMotMucDem(hieuChinh.theoTinHieu, ma, loai);
    if (hoKichBan) congMotMucDem(hieuChinh.theoHoKichBan, hoKichBan, loai);
    if (nhan) congMotMucDem(hieuChinh.theoNhan, nhan, loai);
    if (canThiep) congMotMucDem(hieuChinh.theoCanThiep, canThiep, loai);
    hieuChinh.capNhatLuc = now;

    await luuHieuChinh().catch(() => {});
    return { ok: true, tongHop: layTongHopHieuChinh() };
  }

  function layTongHopHieuChinh() {
    const theoTinHieu = {};
    for (const [ma, dem] of Object.entries(hieuChinh.theoTinHieu)) {
      if (!laTinHieu(ma)) continue;
      const tong = Number(dem.tong) || 0;
      const soPhanHoiOn = (Number(dem.toi_on) || 0) + (Number(dem.bao_nham) || 0);
      theoTinHieu[ma] = {
        toi_on: Number(dem.toi_on) || 0,
        bao_nham: Number(dem.bao_nham) || 0,
        xac_nhan_that: Number(dem.xac_nhan_that) || 0,
        tong,
        tyLeBaoNham: tong > 0 ? Math.round((soPhanHoiOn / tong) * 10000) / 10000 : 0,
      };
    }

    return {
      tongSuKien: hieuChinh.tongSuKien,
      theoLoai: { ...hieuChinh.theoLoai },
      theoTinHieu,
      theoHoKichBan: { ...hieuChinh.theoHoKichBan },
      theoNhan: { ...hieuChinh.theoNhan },
      theoCanThiep: { ...hieuChinh.theoCanThiep },
      capNhatLuc: hieuChinh.capNhatLuc,
      ghiChuChinhSach: 'CHI_THAM_KHAO_KHONG_TU_HA_MUC',
    };
  }

  function layThongKe(tuyChon = {}) {
    const now = Number.isFinite(tuyChon?.now) ? tuyChon.now : Date.now();
    const { baiCapNhat, hashCapNhat } = quetHetHanNoiBo(now);
    for (const b of baiCapNhat) void luuBai(b).catch(() => {});
    for (const h of hashCapNhat) void luuHash(h).catch(() => {});

    let daDuyet = 0;
    let choDuyet = 0;
    let hetHan = 0;
    for (const b of baiMap.values()) {
      if (b.trangThai === 'da_duyet') daDuyet += 1;
      else if (b.trangThai === 'cho_duyet') choDuyet += 1;
      else if (b.trangThai === 'het_han') hetHan += 1;
    }

    let soHashStk = 0;
    let soHashUrl = 0;
    let soHashChoDuyet = 0;
    for (const h of hashMap.values()) {
      if (h.trangThai === 'da_duyet') {
        soHashStk += 1;
        if (h.loai === 'url') soHashUrl += 1;
      } else if (h.trangThai === 'cho_duyet') {
        soHashChoDuyet += 1;
      }
    }

    return {
      daDuyet,
      choDuyet,
      hetHan,
      soHashStk,
      soHashUrl,
      soHashChoDuyet,
      tongPhanHoiHieuChinh: hieuChinh.tongSuKien,
    };
  }

  function datLaiBoNho() {
    baiMap.clear();
    hashMap.clear();
    dongThuanThuDoan.clear();
    hieuChinh = taoBoDemHieuChinhRong(0);
    daTai = false;
    dangTai = null;
  }

  async function choDongBo() {
    while (pendingWrites.size > 0) {
      await Promise.all([...pendingWrites]);
    }
  }

  return {
    taoBanChoDuyet,
    layDaDuyet,
    duyet,
    tuChoi,
    duyetHash,
    layThongKe,
    themHashStk,
    kiemHashStk,
    baoCaoHash,
    ghiHieuChinh,
    layTongHopHieuChinh,
    quetHetHan,
    ganKho,
    taiTuKho,
    choDongBo,
    datLaiBoNho,
  };
}

const macDinh = taoKhoCongDong();

// TEN_HO: Phần 3 (23/9/2026) dùng lại tên họ kịch bản cho thông báo gửi con — một bảng, không chép.
module.exports = {
  ...macDinh,
  taoKhoCongDong,
  chuanHoaHash,
  MAX,
  MAX_POSTS,
  MAX_HASHES,
  MAX_CHO_DUYET_HASHES,
  MAX_TACTIC_KEYS,
  MAX_REPORTER_HASHES,
  NGUONG_DONG_THUAN,
  THOI_HAN_MAC_DINH_MS,
  BANG,
  TRANG_THAI,
  LOAI_HASH,
  LOAI_PHAN_HOI,
  TEN_HO,
  TEN_MA,
};
