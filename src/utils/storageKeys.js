export const STORAGE_KEYS = {
  dailyGoalPages: "daily_goal_pages",
  lastSurahId: "last_surah_id",
  lastPageIndex: "last_page_index",
  fontScale: "font_scale",

  // ✅ Notifications (ورد/أذكار)
  notifEnabled: "notifEnabled",
  notifMorningTime: "notifMorningTime",
  notifEveningTime: "notifEveningTime",
  notifIds: "notifIds",
  notifLastDate: "notifLastDate",

  // ✅ Adhan Notifications (أذان)
  adhanEnabled: "adhanEnabled",        // "1"/"0"
  adhanIds: "adhanIds",                // JSON ids للصلاوات
  adhanLastDate: "adhanLastDate",      // لتجديد جدولة اليوم
adhanPausedUntil: "adhanPausedUntil",
  // ✅ Auto-pick & preferences
  autoPickEnabled: "autoPickEnabled",
  focusDefaultMinutes: "focusDefaultMinutes",
  notifPrefsHash: "notif_prefs_hash_v1",
  prayerNotifEnabled: "prayer_notif_enabled",
  prayerNotifIds: "prayer_notif_ids",
  prayerNotifLastDate: "prayer_notif_last_date",

};
