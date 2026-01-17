function pad2(n) {
  return String(n).padStart(2, "0");
}

export function todayKey(dateObj) {
  const d = dateObj instanceof Date ? dateObj : new Date();
  const yyyy = d.getFullYear();
  const mm = pad2(d.getMonth() + 1);
  const dd = pad2(d.getDate());
  return `${yyyy}-${mm}-${dd}`;
}

// Monday-based week key: YYYY-WW
export function weekKey(dateObj) {
  const d0 = dateObj instanceof Date ? new Date(dateObj) : new Date();
  d0.setHours(0, 0, 0, 0);

  // ISO week
  const d = new Date(Date.UTC(d0.getFullYear(), d0.getMonth(), d0.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-${pad2(weekNo)}`;
}
