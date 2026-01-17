import { getDb } from "../db";
import { todayKey } from "../../utils/dates";

function assertType(type) {
  if (type !== "morning" && type !== "evening") throw new Error("Invalid type: " + String(type));
}

export async function startFocusSession(type, durationSec) {
  assertType(type);
  const db = getDb();
  const date = todayKey();
  const createdAt = new Date().toISOString();
  const dur = Math.max(60, Number(durationSec || 300));

  const res = await db.runAsync(
    `INSERT INTO focus_sessions (date, type, duration_sec, completed, created_at)
     VALUES (?, ?, ?, 0, ?)`,
    [date, type, dur, createdAt]
  );
  return res?.lastInsertRowId;
}

export async function completeFocusSession(sessionId) {
  const db = getDb();
  const id = Number(sessionId);
  if (!Number.isFinite(id)) throw new Error("Invalid sessionId");
  await db.runAsync(`UPDATE focus_sessions SET completed = 1 WHERE id = ?`, [id]);
  return true;
}

export async function getFocusSummaryToday() {
  const db = getDb();
  const date = todayKey();
  const rows = await db.getAllAsync(
    `SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) AS completed,
      SUM(CASE WHEN completed = 1 THEN duration_sec ELSE 0 END) AS total_sec
     FROM focus_sessions
     WHERE date = ?`,
    [date]
  );
  const r = rows?.[0] || {};
  return {
    total: Number(r.total ?? 0),
    completed: Number(r.completed ?? 0),
    totalSec: Number(r.total_sec ?? 0),
  };
}
