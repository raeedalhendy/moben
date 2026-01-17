import { getDb } from "../db";
import { todayKey } from "../../utils/dates";

export async function upsertDailyWrap({ gratitude = "", reflection = "", dua = "", mood = 0 } = {}) {
  const db = getDb();
  const date = todayKey();
  const createdAt = new Date().toISOString();

  const g = String(gratitude ?? "");
  const r = String(reflection ?? "");
  const d = String(dua ?? "");
  const m = Number.isFinite(Number(mood)) ? Number(mood) : 0;

  await db.runAsync(
    `INSERT INTO daily_wraps (date, gratitude, reflection, dua, mood, created_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(date) DO UPDATE SET
      gratitude=excluded.gratitude,
      reflection=excluded.reflection,
      dua=excluded.dua,
      mood=excluded.mood,
      created_at=excluded.created_at`,
    [date, g, r, d, m, createdAt]
  );

  return true;
}

export async function getDailyWrap(dateKey) {
  const db = getDb();
  const dk = dateKey || todayKey();
  const rows = await db.getAllAsync(
    `SELECT date, gratitude, reflection, dua, mood, created_at
     FROM daily_wraps WHERE date = ? LIMIT 1`,
    [dk]
  );
  return rows?.[0] || null;
}
