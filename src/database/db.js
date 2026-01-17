import * as SQLite from "expo-sqlite";

const db = SQLite.openDatabaseSync("quran_coach.db");

export async function initDb() {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS daily_progress (
      date TEXT PRIMARY KEY,
      quran_pages INTEGER DEFAULT 0,
      morning_azkar INTEGER DEFAULT 0,
      evening_azkar INTEGER DEFAULT 0
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS surah_page_progress (
      date TEXT NOT NULL,
      surah_id INTEGER NOT NULL,
      page_index INTEGER NOT NULL,
      done INTEGER DEFAULT 0,
      PRIMARY KEY (date, surah_id, page_index)
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS azkar_tasks (
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      zekr_id TEXT NOT NULL,
      PRIMARY KEY (date, type, zekr_id)
    );
  `);

  // ✅ جدول العدّادات للأذكار (كان ناقص عندك)
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS azkar_counts (
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      zekr_id TEXT NOT NULL,
      count INTEGER DEFAULT 0,
      PRIMARY KEY (date, type, zekr_id)
    );
  `);

  // ✅ سجل السكينة (Journal)
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS sakinah_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      title TEXT,
      body TEXT NOT NULL,
      mood INTEGER DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);

  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_sakinah_date ON sakinah_entries(date);
  `);

  // ✅ جلسات الأذكار (Focus Sessions)
await db.execAsync(`
  CREATE TABLE IF NOT EXISTS focus_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    type TEXT NOT NULL,              -- 'morning' | 'evening'
    duration_sec INTEGER NOT NULL,   -- 300 / 600 ...
    completed INTEGER DEFAULT 0,
    created_at TEXT NOT NULL
  );
`);

// ✅ ملخص اليوم (Daily Wrap)
await db.execAsync(`
  CREATE TABLE IF NOT EXISTS daily_wraps (
    date TEXT PRIMARY KEY,
    gratitude TEXT DEFAULT '',
    reflection TEXT DEFAULT '',
    dua TEXT DEFAULT '',
    mood INTEGER DEFAULT 0,
    created_at TEXT NOT NULL
  );
`);

// ✅ إنقاذ السلسلة (Streak Save) مرة بالأسبوع
await db.execAsync(`
  CREATE TABLE IF NOT EXISTS streak_saves (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    used_on_date TEXT NOT NULL,
    week_key TEXT NOT NULL,
    created_at TEXT NOT NULL,
    UNIQUE(week_key)
  );
`);

// ✅ التحديات الأسبوعية
await db.execAsync(`
  CREATE TABLE IF NOT EXISTS challenges (
    id TEXT PRIMARY KEY,             -- 'weekly_basic_1'...
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    target_days INTEGER NOT NULL,    -- مثلا 3
    created_at TEXT NOT NULL
  );
`);

await db.execAsync(`
  CREATE TABLE IF NOT EXISTS challenge_progress (
    challenge_id TEXT NOT NULL,
    week_key TEXT NOT NULL,
    day_key TEXT NOT NULL,
    done INTEGER DEFAULT 0,
    PRIMARY KEY (challenge_id, week_key, day_key)
  );
`);

}

export function getDb() {
  return db;
}
