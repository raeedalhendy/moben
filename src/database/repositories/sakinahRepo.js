// src/database/repositories/sakinahRepo.js

import { getDb } from "../db";
import { todayKey } from "../../utils/dates";

export async function addSakinahEntry({ title = "", body, mood = 0 }) {
  const db = getDb();

  const date = todayKey();
  const createdAt = new Date().toISOString();

  const safeTitle = typeof title === "string" ? title : String(title ?? "");
  const safeBody = typeof body === "string" ? body : String(body ?? "");
  const safeMood = Number.isFinite(Number(mood)) ? Number(mood) : 0;

  if (!safeBody.trim()) {
    throw new Error("Sakinah entry body is required");
  }

  await db.runAsync(
    `INSERT INTO sakinah_entries (date, title, body, mood, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [date, safeTitle, safeBody, safeMood, createdAt]
  );

  return true;
}

export async function listSakinahEntries(limit = 50) {
  const db = getDb();

  let safeLimit = Number(limit);
  if (!Number.isFinite(safeLimit) || safeLimit <= 0) safeLimit = 50;
  safeLimit = Math.min(500, Math.floor(safeLimit)); // سقف منطقي

  const rows = await db.getAllAsync(
    `SELECT id, date, title, body, mood, created_at
     FROM sakinah_entries
     ORDER BY created_at DESC
     LIMIT ?`,
    [safeLimit]
  );

  return rows || [];
}

export async function deleteSakinahEntry(id) {
  const db = getDb();

  const safeId = Number(id);
  if (!Number.isFinite(safeId)) {
    throw new Error("Invalid id: " + String(id));
  }

  await db.runAsync("DELETE FROM sakinah_entries WHERE id = ?", [safeId]);
  return true;
}
