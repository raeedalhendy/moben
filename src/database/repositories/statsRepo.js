// src/database/repositories/statsRepo.js

import { getDb } from "../db";
import { todayKey } from "../../utils/dates";

/**
 * يوم ملتزم = أي يوم فيه:
 * quran_pages > 0 OR morning_azkar=1 OR evening_azkar=1
 */
export async function getStatsSummary() {
  const db = getDb();

  const rows = await db.getAllAsync(`
    SELECT
      COUNT(*) AS total_days,
      SUM(CASE WHEN (COALESCE(quran_pages,0) > 0 OR morning_azkar=1 OR evening_azkar=1) THEN 1 ELSE 0 END) AS committed_days,
      SUM(COALESCE(quran_pages,0)) AS total_pages,
      MAX(COALESCE(quran_pages,0)) AS max_pages_in_day
    FROM daily_progress;
  `);

  const r = rows?.[0] || {};
  return {
    totalDays: Number(r.total_days ?? 0),
    committedDays: Number(r.committed_days ?? 0),
    totalPages: Number(r.total_pages ?? 0),
    maxPagesInDay: Number(r.max_pages_in_day ?? 0),
  };
}

export async function getCurrentStreak() {
  const db = getDb();

  const rows = await db.getAllAsync(
    `SELECT date FROM daily_progress
     WHERE (COALESCE(quran_pages,0) > 0 OR morning_azkar=1 OR evening_azkar=1)
     ORDER BY date DESC`
  );

  if (!rows?.length) return 0;

  const set = new Set(rows.map((r) => r.date).filter(Boolean));
  const tKey = todayKey();

  // إذا اليوم ما فيه نشاط، ابدأ من أمس
  let cursor = new Date(tKey + "T00:00:00");
  if (!set.has(tKey)) cursor.setDate(cursor.getDate() - 1);

  let streak = 0;
  while (true) {
    const k = todayKey(cursor);
    if (set.has(k)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export async function getLongestStreak() {
  const db = getDb();

  const rows = await db.getAllAsync(
    `SELECT date FROM daily_progress
     WHERE (COALESCE(quran_pages,0) > 0 OR morning_azkar=1 OR evening_azkar=1)
     ORDER BY date ASC`
  );

  if (!rows?.length) return 0;

  const dates = rows
    .map((r) => r.date)
    .filter(Boolean)
    .sort(); // YYYY-MM-DD sortable

  if (!dates.length) return 0;

  let best = 1;
  let cur = 1;

  const toDate = (s) => new Date(s + "T00:00:00");

  for (let i = 1; i < dates.length; i++) {
    const prev = toDate(dates[i - 1]);
    const now = toDate(dates[i]);
    const diffDays = Math.round((now - prev) / (24 * 60 * 60 * 1000));

    if (diffDays === 1) {
      cur += 1;
      if (cur > best) best = cur;
    } else {
      cur = 1;
    }
  }

  return best;
}

export async function getLast7Days() {
  const db = getDb();
  const rows = await db.getAllAsync(
    `SELECT date, COALESCE(quran_pages,0) AS quran_pages, morning_azkar, evening_azkar
     FROM daily_progress
     ORDER BY date DESC
     LIMIT 7`
  );
  return rows || [];
}
