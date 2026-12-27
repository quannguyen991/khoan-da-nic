'use strict';
/**
 * PHÉP HỢP MỨC — nửa dàn nối (join-semilattice) cho luật và AI (27/12/2026).
 *
 * §4.2 nói "mọi thứ thông minh thêm vào chỉ được làm TĂNG cảnh giác". Trước đây điều đó
 * đúng nhờ từng chỗ tự giữ: tín hiệu direct đè tín hiệu AI, bảng cộng hưởng không trừ điểm.
 * Ở đây nó thành một phép toán: mức cuối = mức chỉ-có-luật ⊔ mức có-cả-AI. Dù sau này ai
 * thêm một tổ hợp vô tình trừ điểm khi có tín hiệu AI, mức vẫn không tụt.
 *
 * ⊔ giao hoán, kết hợp, luỹ đẳng, và a ≤ a ⊔ b. Bốn tính chất đó có test chạy hết mọi cặp.
 */
const THU_TU = Object.freeze(['NO_SIGNS_FOUND', 'SUSPICIOUS', 'HIGH']);

function hopMuc(...muc) {
  let cao = 0;
  for (const m of muc) {
    const i = THU_TU.indexOf(m);
    // Mức lạ là lỗi lập trình. Im lặng coi như thấp nhất thì thành lỗi §4.3.
    if (i < 0) throw new Error(`hopMuc: mức lạ ${m}`);
    if (i > cao) cao = i;
  }
  return THU_TU[cao];
}

/** AI có nâng mức so với riêng bộ luật không, và nhờ tín hiệu nào. Để giải thích, không để quyết định. */
function giaiThichHop(mucLuat, mucCuoi, idLuat, idAi) {
  const luat = new Set(idLuat);
  return {
    mucLuat,
    mucCuoi,
    aiDaNangMuc: THU_TU.indexOf(mucCuoi) > THU_TU.indexOf(mucLuat),
    tinHieuAiThem: idAi.filter((x) => !luat.has(x)),
  };
}

module.exports = { hopMuc, giaiThichHop, THU_TU };
