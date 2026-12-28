'use strict';
/**
 * CHÂN TRANG DÙNG CHUNG cho mọi trang dựng ở máy chủ (28/12/2026): /gioi-thieu, /transparency,
 * và các trang ở trang-thong-tin.js.
 *
 * CSS tự đủ, không mượn biến của trang chứa: /transparency có bộ màu riêng và có chế độ tối.
 * Mọi chuỗi nằm trong CHU_CHAN, hai ngôn ngữ cùng khoá (test/trang-thong-tin.test.js).
 */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Địa chỉ chính thức của trang web. Máy chủ còn trả lời ở khoan-da.onrender.com (APK đang gọi vào đó). */
const GOC_WEB = 'https://khoanda.com';

/**
 * Đường dẫn các trang theo ngôn ngữ. `/gioi-thieu` mặc định tiếng Anh (người dùng chốt 3/10/2026),
 * các trang còn lại mặc định tiếng Việt. Luôn đi qua hàm này, đừng ghép tay.
 */
const duong = (ten, l) => {
  if (ten === '/gioi-thieu') return l === 'en' ? ten : `${ten}?lang=vi`;
  return l === 'en' ? `${ten}?lang=en` : ten;
};
/** Như `duong`, thêm điểm nhảy trong trang. */
const duongNeo = (ten, l, neo) => `${duong(ten, l)}#${neo}`;

const CHU_CHAN = {
  vi: {
    nhan: 'Chân trang',
    khauHieu: 'Dừng lại. Kiểm tra. Bảo vệ.',
    luuY: 'Khoan Đã là dự án đang thử nghiệm. Kết quả để tham khảo, không thay cho ngân hàng hay công an.',
    cotUngDung: 'Ứng dụng',
    moApp: 'Mở Khoan Đã',
    gioiThieu: 'Giới thiệu',
    android: 'Bản Android',
    cotTimHieu: 'Tìm hiểu',
    kieuLua: 'Kiểu lừa hay gặp',
    veChungToi: 'Về Khoan Đã',
    capNhat: 'Có gì mới',
    soDo: 'Số đo công khai',
    soLieu: 'Số liệu thật',
    troGiup: 'Trợ giúp',
    tinhTrang: 'Tình trạng hệ thống',
    tiepCan: 'Dùng được cho nhiều người',
    cotPhapLy: 'Quy định và liên hệ',
    riengTu: 'Chính sách quyền riêng tư',
    dieuKhoan: 'Điều khoản sử dụng',
    lienHe: 'Liên hệ',
    baoMat: 'Báo lỗi bảo mật',
    cotGoi: 'Cần gọi ngay',
    goi: [['113', 'Công an'], ['156', 'Báo cuộc gọi, tin nhắn lừa đảo'], ['115', 'Cấp cứu y tế']],
    banQuyen: '© 2026 nhóm Khoan Đã',
  },
  en: {
    nhan: 'Footer',
    khauHieu: 'Pause. Verify. Protect.',
    luuY: 'Khoan Đã is a project still on trial. Results are for reference and do not replace your bank or the police.',
    cotUngDung: 'The app',
    moApp: 'Open Khoan Đã',
    gioiThieu: 'Introduction',
    android: 'Android version',
    cotTimHieu: 'Learn',
    kieuLua: 'Common scams',
    veChungToi: 'About Khoan Đã',
    capNhat: 'What is new',
    soDo: 'Published measurements',
    soLieu: 'Real figures',
    troGiup: 'Help',
    tinhTrang: 'System status',
    tiepCan: 'Accessibility',
    cotPhapLy: 'Policies and contact',
    riengTu: 'Privacy policy',
    dieuKhoan: 'Terms of use',
    lienHe: 'Contact',
    baoMat: 'Report a security issue',
    cotGoi: 'Call now, in Vietnam',
    goi: [['113', 'Police'], ['156', 'Report scam calls and texts'], ['115', 'Medical emergency']],
    banQuyen: '© 2026 the Khoan Đã team',
  },
};

const CSS_CHAN = `
.chan-kd{background:#170d33;color:#cdbef7;font-size:1rem;line-height:1.6}
.chan-kd *{box-sizing:border-box}
.chan-kd-trong{max-width:72rem;margin:0 auto;padding:56px clamp(16px,5vw,56px) 40px;display:grid;gap:36px}
@media (min-width:640px){.chan-kd-trong{grid-template-columns:1fr 1fr}}
@media (min-width:1000px){.chan-kd-trong{grid-template-columns:1.5fr 1fr 1fr 1.25fr 1.25fr;gap:32px}}
.chan-kd h2{margin:0 0 8px;font-size:1rem;line-height:1.35;font-weight:700;color:#fff;letter-spacing:0}
.chan-kd ul{list-style:none;margin:0;padding:0}
.chan-kd li{margin:0}
.chan-kd p{margin:0;max-width:34ch}
.chan-kd a{display:inline-flex;align-items:center;min-height:52px;color:#e6dcff;text-decoration:none;font-weight:600}
.chan-kd a:hover{color:#fff;text-decoration:underline;text-underline-offset:4px}
.chan-kd a:focus-visible{outline:3px solid #fbbf24;outline-offset:3px;border-radius:8px}
.chan-kd .chan-ten{gap:12px;font-size:1.25rem;font-weight:700;color:#fff}
.chan-kd .chan-ten img{border-radius:12px;display:block}
.chan-kd .chan-khau{margin:6px 0 14px;font-weight:700;color:#fff}
.chan-kd .chan-goi a{gap:10px;line-height:1.35;padding:4px 0}
.chan-kd .chan-goi b{font-size:1.25rem;color:#fbbf24;font-variant-numeric:tabular-nums}
.chan-kd .chan-cuoi{grid-column:1/-1;font-size:.95rem}
`;

function dungChanTrang(ngonNgu) {
  const l = ngonNgu === 'en' ? 'en' : 'vi';
  const c = CHU_CHAN[l];
  const cot = (ten, muc) => `<nav aria-label="${esc(ten)}"><h2>${esc(ten)}</h2><ul>${muc.map(([d, chu]) => `<li><a href="${esc(d)}">${esc(chu)}</a></li>`).join('')}</ul></nav>`;
  return `<footer class="chan-kd" aria-label="${esc(c.nhan)}">
  <div class="chan-kd-trong">
    <div>
      <a class="chan-ten" href="${duong('/gioi-thieu', l)}"><img src="/logo-192.png" width="44" height="44" alt=""><span>Khoan&nbsp;Đã</span></a>
      <p class="chan-khau">${esc(c.khauHieu)}</p>
      <p>${esc(c.luuY)}</p>
    </div>
    ${cot(c.cotUngDung, [['/', c.moApp], [duong('/gioi-thieu', l), c.gioiThieu], [duongNeo('/gioi-thieu', l, 'android'), c.android], [duong('/tro-giup', l), c.troGiup], [duong('/tinh-trang', l), c.tinhTrang]])}
    ${cot(c.cotTimHieu, [[duong('/kieu-lua', l), c.kieuLua], [duong('/so-lieu', l), c.soLieu], [duong('/transparency', l), c.soDo], [duong('/cap-nhat', l), c.capNhat], [duong('/ve-chung-toi', l), c.veChungToi]])}
    ${cot(c.cotPhapLy, [[duong('/chinh-sach-rieng-tu.html', l), c.riengTu], [duong('/dieu-khoan', l), c.dieuKhoan], [duong('/lien-he', l), c.lienHe], [duong('/tiep-can', l), c.tiepCan], [duongNeo('/lien-he', l, 'bao-mat'), c.baoMat]])}
    <div class="chan-goi"><h2>${esc(c.cotGoi)}</h2><ul>${c.goi.map(([so, ten]) => `<li><a href="tel:${so}"><b>${so}</b><span>${esc(ten)}</span></a></li>`).join('')}</ul></div>
    <p class="chan-cuoi">${esc(c.banQuyen)}</p>
  </div>
</footer>`;
}

module.exports = { dungChanTrang, CSS_CHAN, CHU_CHAN, GOC_WEB, duong, duongNeo };
