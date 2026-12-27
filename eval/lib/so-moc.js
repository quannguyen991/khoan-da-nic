'use strict';
/**
 * SO MỘT LƯỢT ĐO VỚI MỐC ĐÃ GHI — cổng hồi quy của `npm run eval:ci`.
 *
 * Tầng luật là tất định: cùng luật, cùng bộ mẫu thì ra ĐÚNG cùng con số. Nên
 * dung sai ở đây là 0 cho chỉ số chất lượng. Độ trễ không đem so: nó phụ thuộc
 * máy, đỏ vì CI chậm thì người ta sẽ học cách bỏ qua cổng này.
 */
const CHIEU = [
  ['chiSo.dangerousRecall', 'cao'],
  ['chiSo.highRiskFP', 'thap'],
  ['chiSo.fpTrenLatChat', 'thap'],
  ['precision.precisionCao', 'cao'],
];
const lay = (o, d) => d.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);

function soVoiMoc(moi, moc) {
  const a = moi.metadata; const b = moc.metadata;
  // So hai phép đo khác loại là so cam với táo: từ chối, đừng báo xanh.
  for (const k of ['datasetVersion', 'cheDo']) {
    if (a[k] !== b[k]) return { ok: false, dong: [`✖ khác ${k} (${b[k]} → ${a[k]}): mốc không so được, chạy lại eval:ghi`] };
  }
  const dong = [];
  let ok = true;
  if (a.ruleVersion !== b.ruleVersion) {
    ok = false;
    dong.push(`✖ mốc đo ở luật ${b.ruleVersion}, đang là ${a.ruleVersion} — chạy lại eval:ghi`);
  }
  for (const [duong, chieu] of CHIEU) {
    const x = lay(moi, duong); const y = lay(moc, duong);
    if (typeof x !== 'number' || typeof y !== 'number') { dong.push(`— ${duong}: mốc chưa có`); continue; }
    const tut = chieu === 'cao' ? x < y - 1e-12 : x > y + 1e-12;
    if (tut) ok = false;
    dong.push(`${tut ? '✖' : '✔'} ${duong}: ${y.toFixed(4)} → ${x.toFixed(4)}`);
  }
  return { ok, dong };
}
module.exports = { soVoiMoc };
