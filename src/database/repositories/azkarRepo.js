import { getDb } from "../db";
import { todayKey } from "../../utils/dates";

function assertType(type) {
  if (type !== "morning" && type !== "evening") {
    throw new Error("Invalid azkar type: " + String(type));
  }
}

function safeDateKey() {
  const k = todayKey?.();
  if (typeof k === "string" && k.trim().length > 0) return k;
  return new Date().toISOString().slice(0, 10);
}

export async function getAzkarCountsToday(type) {
  assertType(type);

  const db = getDb();
  const dateKey = safeDateKey();

  const rows = await db.getAllAsync(
    "SELECT zekr_id, count FROM azkar_counts WHERE date = ? AND type = ?",
    [dateKey, type]
  );

  const map = {};
  (rows || []).forEach((r) => {
    map[r.zekr_id] = Number(r.count ?? 0);
  });

  return { dateKey, counts: map };
}

export async function setZekrCountToday(type, zekrId, nextCount) {
  assertType(type);
  if (!zekrId) throw new Error("zekrId is required");

  const db = getDb();
  const dateKey = safeDateKey();
  const safe = Math.max(0, Number(nextCount ?? 0));

  // Upsert
  await db.runAsync(
    `INSERT INTO azkar_counts (date, type, zekr_id, count)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(date, type, zekr_id) DO UPDATE SET count = excluded.count`,
    [dateKey, type, String(zekrId), safe]
  );

  return safe;
}

export async function resetAzkarTypeToday(type) {
  assertType(type);

  const db = getDb();
  const dateKey = safeDateKey();

  await db.runAsync(
    "DELETE FROM azkar_counts WHERE date = ? AND type = ?",
    [dateKey, type]
  );

  return true;
}
