import { getDb } from "../db";
import { todayKey } from "../../utils/dates";

export async function ensureTodayRow() {
  const db = getDb();
  const dateKey = todayKey();
  await db.runAsync(
    `INSERT OR IGNORE INTO daily_progress (date, quran_pages, morning_azkar, evening_azkar)
     VALUES (?, 0, 0, 0)`,
    [dateKey]
  );
  return dateKey;
}

export async function getProgressByDate(dateKey) {
  const db = getDb();
  const rows = await db.getAllAsync("SELECT * FROM daily_progress WHERE date = ? LIMIT 1", [dateKey]);
  return rows?.[0] || null;
}

export async function incrementQuranPagesToday(delta = 1) {
  const db = getDb();
  const dateKey = await ensureTodayRow();
  await db.runAsync(
    `UPDATE daily_progress SET quran_pages = COALESCE(quran_pages,0) + ? WHERE date = ?`,
    [delta, dateKey]
  );
  return true;
}

export async function setAzkarDoneToday(type, done) {
  const db = getDb();
  const dateKey = await ensureTodayRow();
  const col = type === "morning" ? "morning_azkar" : "evening_azkar";
  await db.runAsync(`UPDATE daily_progress SET ${col} = ? WHERE date = ?`, [done ? 1 : 0, dateKey]);
  return true;
}
// ✅ جديد: جمع صفحات القراءة منذ تاريخ معين (YYYY-MM-DD)
export async function getTotalQuranPagesSince(dateKey) {
  const db = getDb();
  const rows = await db.getAllAsync(
    `SELECT COALESCE(SUM(COALESCE(quran_pages,0)),0) AS total
     FROM daily_progress
     WHERE date >= ?`,
    [dateKey]
  );
  return Number(rows?.[0]?.total ?? 0);
}

// ✅ جديد: جمع صفحات القراءة بين تاريخين (شامل)
export async function getTotalQuranPagesBetween(startDateKey, endDateKey) {
  const db = getDb();
  const rows = await db.getAllAsync(
    `SELECT COALESCE(SUM(COALESCE(quran_pages,0)),0) AS total
     FROM daily_progress
     WHERE date >= ? AND date <= ?`,
    [startDateKey, endDateKey]
  );
  return Number(rows?.[0]?.total ?? 0);
}

export async function setQuranPagesToday(value = 0) {
  const db = getDb();
  const dateKey = await ensureTodayRow(); // يضمن وجود صف اليوم
  const v = Math.max(0, Number(value) || 0);

  await db.runAsync(
    `UPDATE daily_progress SET quran_pages = ? WHERE date = ?`,
    [v, dateKey]
  );

  return true;
}