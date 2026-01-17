// src/services/notificationService.js
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { STORAGE_KEYS } from "../utils/storageKeys";
import { todayKey } from "../utils/dates";
import { ensureTodayRow, getProgressByDate } from "../database/repositories/progressRepo";
import { getSelectedAzkarToday } from "../database/repositories/azkarTasksRepo";
import { getAzkarCountsToday } from "../database/repositories/azkarRepo";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

// ✅ Lock لمنع استدعاءين بنفس الوقت
let _setupLock = false;

function parseTimeHHMM(str, fallbackHH = 8, fallbackMM = 30) {
  if (!str || typeof str !== "string") return { hh: fallbackHH, mm: fallbackMM };
  const [h, m] = str.split(":").map((x) => Number(x));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return { hh: fallbackHH, mm: fallbackMM };
  return { hh: Math.max(0, Math.min(23, h)), mm: Math.max(0, Math.min(59, m)) };
}

async function getPrefs() {
  const enabledStr = await AsyncStorage.getItem(STORAGE_KEYS.notifEnabled);
  const enabled = enabledStr === null ? true : enabledStr === "1";

  const morningStr = await AsyncStorage.getItem(STORAGE_KEYS.notifMorningTime);
  const eveningStr = await AsyncStorage.getItem(STORAGE_KEYS.notifEveningTime);

  const morning = parseTimeHHMM(morningStr, 9, 30);
  const evening = parseTimeHHMM(eveningStr, 20, 30);

  return { enabled, morning, evening };
}

async function saveNotifIds(idsObj) {
  await AsyncStorage.setItem(STORAGE_KEYS.notifIds, JSON.stringify(idsObj || {}));
}

async function getNotifIds() {
  const s = await AsyncStorage.getItem(STORAGE_KEYS.notifIds);
  try {
    return s ? JSON.parse(s) : {};
  } catch {
    return {};
  }
}

async function cancelStoredNotifications() {
  const ids = await getNotifIds();
  const all = Object.values(ids || {}).filter(Boolean);

  await Promise.all(
    all.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => null))
  );

  await saveNotifIds({});
}

// --------- رسالة حسب تقدّم اليوم ---------
async function buildSmartMessages() {
  const dk = await ensureTodayRow();
  const dateKey = typeof dk === "string" ? dk : (dk?.dateKey || dk?.date || todayKey());

  const p = await getProgressByDate(dateKey);

  const goalStr = await AsyncStorage.getItem(STORAGE_KEYS.dailyGoalPages);
  const goal = Number(goalStr || 2);
  const goalPages = Number.isFinite(goal) && goal > 0 ? goal : 2;

  const pagesToday = p?.quran_pages ?? 0;
  const remainingPages = Math.max(0, goalPages - pagesToday);

  const REQUIRED_TASKS = 3;

  const selectedMorning = await getSelectedAzkarToday("morning");
  const selectedEvening = await getSelectedAzkarToday("evening");

  const morningSelIds = Object.keys(selectedMorning?.selectedMap || {});
  const eveningSelIds = Object.keys(selectedEvening?.selectedMap || {});

  const morningCounts = await getAzkarCountsToday("morning");
  const eveningCounts = await getAzkarCountsToday("evening");

  const countCompletedSelected = (selIds, countsMap) => {
    if (!selIds?.length) return 0;
    let done = 0;
    for (const id of selIds) if ((countsMap?.[id] ?? 0) > 0) done += 1;
    return Math.min(done, REQUIRED_TASKS);
  };

  const morningDoneTasks = countCompletedSelected(morningSelIds, morningCounts?.counts || {});
  const eveningDoneTasks = countCompletedSelected(eveningSelIds, eveningCounts?.counts || {});

  const morningMsg =
    morningSelIds.length < REQUIRED_TASKS
      ? "مهام أذكار الصباح جاهزة. اختر 3 مهام لتفعيل «تم»."
      : morningDoneTasks >= REQUIRED_TASKS
      ? "أحسنت. مهام أذكار الصباح مكتملة اليوم."
      : `مهام أذكار الصباح: أنجزت ${morningDoneTasks}/${REQUIRED_TASKS}. باقي ${REQUIRED_TASKS - morningDoneTasks}.`;

  const eveningMsg =
    remainingPages === 0
      ? "ورد القرآن مكتمل. ثبتك الله. هل تريد دقائق سكينة؟"
      : `باقي ${remainingPages} صفحة على ورد القرآن اليوم. خذها على دفعة صغيرة.`;

  const eveningAzkarMsg =
    eveningSelIds.length < REQUIRED_TASKS
      ? "أذكار المساء: اختر 3 مهام لتسهيل الالتزام."
      : eveningDoneTasks >= REQUIRED_TASKS
      ? "أحسنت. مهام أذكار المساء مكتملة."
      : `أذكار المساء: ${eveningDoneTasks}/${REQUIRED_TASKS} مكتملة.`;

  return {
    morning: { title: "صباح الخير", body: morningMsg },
    evening: { title: "مساء الخير", body: `${eveningMsg}\n${eveningAzkarMsg}` },
  };
}

export async function requestNotifPermission() {
  const settings = await Notifications.getPermissionsAsync();
  if (settings.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return !!req.granted;
}

// ✅ SDK 53: DAILY trigger
async function scheduleDailyAt(hh, mm, content) {
  return Notifications.scheduleNotificationAsync({
    content: {
      ...content,
      ...(Platform.OS === "android" ? { channelId: "default" } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: hh,
      minute: mm,
    },
  });
}

/**
 * ✅ مهمة جداً:
 * - لا تستدعِها من HomeScreen
 * - استدعِها من App.js مرة
 * - أو من Settings عند تغيير الوقت (مع force:true)
 */
export async function setupOrUpdateDailyNotifications({ force = false } = {}) {
  if (_setupLock) return { skipped: true };
  _setupLock = true;

  try {
    const { enabled, morning, evening } = await getPrefs();

    if (!enabled) {
      await cancelStoredNotifications();
      return { enabled: false };
    }

    const ok = await requestNotifPermission();
    if (!ok) return { enabled: true, permission: false };

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    const today = todayKey();
    const lastDate = await AsyncStorage.getItem(STORAGE_KEYS.notifLastDate);

    const ids = await getNotifIds();

    // ✅ بصمة الإعدادات (إذا تغيّر الوقت أو التفعيل نعيد جدولة)
    const prefsHash = JSON.stringify({ enabled, morning, evening });
    const lastPrefsHash = await AsyncStorage.getItem(STORAGE_KEYS.notifPrefsHash);

    const needReschedule =
      force ||
      !ids?.morningId ||
      !ids?.eveningId ||
      lastDate !== today ||
      lastPrefsHash !== prefsHash;

    if (!needReschedule) {
      return { enabled: true, permission: true, scheduled: true, already: true };
    }

    await cancelStoredNotifications();

    const smart = await buildSmartMessages();

    const morningId = await scheduleDailyAt(morning.hh, morning.mm, {
      title: smart.morning.title,
      body: smart.morning.body,
      sound: false,
    });

    const eveningId = await scheduleDailyAt(evening.hh, evening.mm, {
      title: smart.evening.title,
      body: smart.evening.body,
      sound: false,
    });

    await saveNotifIds({ morningId, eveningId });
    await AsyncStorage.setItem(STORAGE_KEYS.notifLastDate, today);
    await AsyncStorage.setItem(STORAGE_KEYS.notifPrefsHash, prefsHash);

    return { enabled: true, permission: true, scheduled: true, ids: { morningId, eveningId } };
  } finally {
    _setupLock = false;
  }
}

export async function disableNotifications() {
  await AsyncStorage.setItem(STORAGE_KEYS.notifEnabled, "0");
  await cancelStoredNotifications();
  return true;
}

export async function enableNotifications() {
  await AsyncStorage.setItem(STORAGE_KEYS.notifEnabled, "1");
  await setupOrUpdateDailyNotifications({ force: true });
  return true;
}
