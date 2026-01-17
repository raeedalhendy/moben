import { getDb } from "../db";
import { todayKey, weekKey } from "../../utils/dates";

// تحديات افتراضية
const DEFAULT_CHALLENGES = [
  {
    id: "weekly_basic_1",
    title: "تحدي 3 أيام",
    description: "3 أيام هذا الأسبوع: أذكار الصباح + صفحتين قرآن.",
    target_days: 3,
  },
  {
    id: "weekly_basic_2",
    title: "تحدي المساء الهادئ",
    description: "3 أيام هذا الأسبوع: أذكار المساء + سكينة قصيرة.",
    target_days: 3,
  },
];

export async function ensureChallengesSeeded() {
  const db = getDb();
  const createdAt = new Date().toISOString();
  for (const ch of DEFAULT_CHALLENGES) {
    await db.runAsync(
      `INSERT OR IGNORE INTO challenges (id, title, description, target_days, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [ch.id, ch.title, ch.description, ch.target_days, createdAt]
    );
  }
}

export async function listChallenges() {
  const db = getDb();
  const rows = await db.getAllAsync(
    `SELECT id, title, description, target_days FROM challenges ORDER BY id ASC`
  );
  return rows || [];
}

export async function markChallengeDayDone(challengeId, dayKey = null, done = true) {
  const db = getDb();
  const wk = weekKey();
  const dk = dayKey || todayKey();
  await db.runAsync(
    `INSERT INTO challenge_progress (challenge_id, week_key, day_key, done)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(challenge_id, week_key, day_key) DO UPDATE SET done=excluded.done`,
    [challengeId, wk, dk, done ? 1 : 0]
  );
  return true;
}

export async function getChallengeProgressThisWeek(challengeId) {
  const db = getDb();
  const wk = weekKey();
  const rows = await db.getAllAsync(
    `SELECT day_key, done FROM challenge_progress
     WHERE challenge_id = ? AND week_key = ?`,
    [challengeId, wk]
  );
  const doneDays = (rows || []).filter(r => r.done === 1).length;
  return { weekKey: wk, doneDays, rows: rows || [] };
}
