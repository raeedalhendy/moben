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

export async function getSelectedAzkarToday(type) {
  assertType(type);

  const db = getDb();
  const dateKey = safeDateKey();

  const rows = await db.getAllAsync(
    "SELECT zekr_id FROM azkar_tasks WHERE date = ? AND type = ?",
    [dateKey, type]
  );

  const map = {};
  (rows || []).forEach((r) => {
    map[r.zekr_id] = true;
  });

  return { dateKey, selectedMap: map };
}

export async function isZekrSelectedToday(type, zekrId) {
  assertType(type);
  if (!zekrId) return false;

  const db = getDb();
  const dateKey = safeDateKey();

  const rows = await db.getAllAsync(
    "SELECT 1 as ok FROM azkar_tasks WHERE date = ? AND type = ? AND zekr_id = ? LIMIT 1",
    [dateKey, type, String(zekrId)]
  );

  return (rows || []).length > 0;
}

export async function addSelectedZekrToday(type, zekrId) {
  assertType(type);
  if (!zekrId) return false;

  const db = getDb();
  const dateKey = safeDateKey();

  await db.runAsync(
    "INSERT OR IGNORE INTO azkar_tasks (date, type, zekr_id) VALUES (?, ?, ?)",
    [dateKey, type, String(zekrId)]
  );

  return true;
}

export async function removeSelectedZekrToday(type, zekrId) {
  assertType(type);
  if (!zekrId) return false;

  const db = getDb();
  const dateKey = safeDateKey();

  await db.runAsync(
    "DELETE FROM azkar_tasks WHERE date = ? AND type = ? AND zekr_id = ?",
    [dateKey, type, String(zekrId)]
  );

  return true;
}

export async function clearSelectedAzkarToday(type) {
  assertType(type);

  const db = getDb();
  const dateKey = safeDateKey();

  await db.runAsync(
    "DELETE FROM azkar_tasks WHERE date = ? AND type = ?",
    [dateKey, type]
  );

  return true;
}

export async function countSelectedAzkarToday(type) {
  assertType(type);

  const db = getDb();
  const dateKey = safeDateKey();

  const rows = await db.getAllAsync(
    "SELECT COUNT(*) as c FROM azkar_tasks WHERE date = ? AND type = ?",
    [dateKey, type]
  );

  return Number(rows?.[0]?.c ?? 0);
}
