export function parseSmartDate(rawDate, state) {
  if (!rawDate) return new Date().toISOString().split('T')[0];

  if (!isNaN(Number(rawDate)) && Number(rawDate) > 20000) {
    return new Date((Number(rawDate) - 25569) * 86400 * 1000).toISOString().split('T')[0];
  }

  const cleaned = String(rawDate).replace(/[.\/년월일\s]+/g, '-').replace(/^-+|-+$/g, '');
  const parts = cleaned.split('-').filter(Boolean);

  if (parts.length === 3) {
    const y = parts[0].length === 2 ? '20' + parts[0] : parts[0];
    state.year = Number(y);
    state.lastMonth = Number(parts[1]);
    return y + '-' + parts[1].padStart(2, '0') + '-' + parts[2].padStart(2, '0');
  }

  if (parts.length === 2) {
    const m = Number(parts[0]);
    const d = parts[1].padStart(2, '0');
    if (state.lastMonth >= 10 && m <= 3) state.year += 1;
    state.lastMonth = m;
    return state.year + '-' + String(m).padStart(2, '0') + '-' + d;
  }

  return new Date().toISOString().split('T')[0];
}
