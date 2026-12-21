export function parseSmartDate(rawDate, state) {
  const fallback = new Date().toISOString().split('T')[0];
  if (!rawDate) return fallback;

  if (!isNaN(Number(rawDate)) && Number(rawDate) > 20000) {
    const d = new Date((Number(rawDate) - 25569) * 86400 * 1000);
    return isNaN(d.getTime()) ? fallback : d.toISOString().split('T')[0];
  }

  // 날짜에서 오직 숫자만 추출 (요일, 괄호, 한글 자동 무시)
  const nums = String(rawDate).match(/\d+/g);
  if (!nums || nums.length < 2) return fallback;

  let y = state.year;
  let m = 1;
  let d = 1;

  if (nums.length >= 3 && (nums[0].length === 4 || Number(nums[0]) > 12)) {
    y = nums[0].length === 2 ? Number('20' + nums[0]) : Number(nums[0]);
    m = Number(nums[1]);
    d = Number(nums[2]);
    state.year = y;
    state.lastMonth = m;
  } else {
    m = Number(nums[0]);
    d = Number(nums[1]);
    if (state.lastMonth >= 10 && m <= 3) state.year += 1;
    y = state.year;
    state.lastMonth = m;
  }

  if (m < 1 || m > 12 || d < 1 || d > 31) return fallback;
  return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
}
