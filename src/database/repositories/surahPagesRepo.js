// src/database/repositories/surahPageRepo.js

import { getDb } from "../db";
import { ensureTodayRow, incrementQuranPagesToday } from "./progressRepo";
import { normalizeRows } from "../sqliteHelpers";

export async function getSurahPagesDoneMapToday(surahId) {
  const db = getDb();
  const dateKey = await ensureTodayRow();

  const sid = Number(surahId);
  if (!Number.isFinite(sid)) {
    throw new Error("Invalid surahId: " + String(surahId));
  }

  const res = await db.getAllAsync(
    `SELECT page_index, done
     FROM surah_page_progress
     WHERE date = ? AND surah_id = ?;`,
    [dateKey, sid]
  );

  const rows = normalizeRows(res);

  const map = {};
  for (const r of rows) {
    map[r.page_index] = r.done === 1;
  }

  return { dateKey, doneMap: map };
}

export async function setSurahPageDoneToday(surahId, pageIndex, done = true) {
  const db = getDb();
  const dateKey = await ensureTodayRow();

  const sid = Number(surahId);
  const pidx = Number(pageIndex);

  if (!Number.isFinite(sid)) throw new Error("Invalid surahId: " + String(surahId));
  if (!Number.isFinite(pidx)) throw new Error("Invalid pageIndex: " + String(pageIndex));

  const nextDone = done ? 1 : 0;

  // اقرأ الحالة السابقة حتى لا تزيد الصفحات كل مرة بالخطأ
  const prevRows = await db.getAllAsync(
    `SELECT done FROM surah_page_progress
     WHERE date = ? AND surah_id = ? AND page_index = ?
     LIMIT 1;`,
    [dateKey, sid, pidx]
  );

  const prevDone = (prevRows?.[0]?.done ?? 0) === 1;

  await db.runAsync(
    `INSERT INTO surah_page_progress (date, surah_id, page_index, done)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(date, surah_id, page_index) DO UPDATE SET done=excluded.done;`,
    [dateKey, sid, pidx, nextDone]
  );

  // زِد الصفحات فقط إذا تحولت من false -> true
  if (!prevDone && done) {
    await incrementQuranPagesToday(1);
  }

  return true;
}
