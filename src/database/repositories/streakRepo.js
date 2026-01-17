import { getDb } from "../db";
import { todayKey, weekKey } from "../../utils/dates";

export async function canUseStreakSaveThisWeek() {
  const db = getDb();
  const wk = weekKey();
  const rows = await db.getAllAsync(
    `SELECT 1 as ok FROM streak_saves WHERE week_key = ? LIMIT 1`,
    [wk]
  );
  return (rows || []).length === 0;
}

export async function useStreakSaveToday() {
  const db = getDb();
  const wk = weekKey();
  const usedOn = todayKey();
  const createdAt = new Date().toISOString();

  await db.runAsync(
    `INSERT INTO streak_saves (used_on_date, week_key, created_at)
     VALUES (?, ?, ?)`,
    [usedOn, wk, createdAt]
  );
  return true;
}
