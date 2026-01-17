// src/services/prayerNotificationsService.js
import * as Notifications from "expo-notifications";
import * as Location from "expo-location";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { PrayerTimes, Coordinates, CalculationMethod, Madhab } from "adhan";

import { STORAGE_KEYS } from "../utils/storageKeys";
import { todayKey } from "../utils/dates";

const ENABLED_KEY = STORAGE_KEYS.prayerNotifEnabled || "prayer_notif_enabled";
const IDS_KEY = STORAGE_KEYS.prayerNotifIds || "prayer_notif_ids";
const LAST_DATE_KEY = STORAGE_KEYS.prayerNotifLastDate || "prayer_notif_last_date";

// تذكير بعد الصلاة (بالدقائق)
const REMIND_AFTER_MIN = 30;

// تجاهل الشروق عادةً (مو صلاة) — بس إذا بدك إشعار للشروق فعلّه
const PRAYERS = ["fajr", "dhuhr", "asr", "maghrib", "isha"];

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false, // إذا بدك صوت: true + إعداد قناة اندرويد
    shouldSetBadge: false,
  }),
});

let _lock = false;

async function ensurePermission() {
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return !!req.granted;
}

async function ensureAndroidChannel() {
  if (Platform.OS !== "android") return;

  await Notifications.setNotificationChannelAsync("prayer", {
    name: "Prayer Times",
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: undefined, // إذا بدك صوت أذان لازم تحط sound file وتضبطه هون
  });

  await Notifications.setNotificationChannelAsync("prayer_reminder", {
    name: "Prayer Reminders",
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: undefined,
  });
}

function startOfToday() {
  const t = todayKey(); // YYYY-MM-DD
  return new Date(t + "T00:00:00");
}

function toDateTrigger(d) {
  if (!(d instanceof Date)) d = new Date(d);
  if (isNaN(d.getTime())) return null;

  const now = new Date();
  // لازم يكون بالمستقبل (هامش ثانية)
  if (d.getTime() <= now.getTime() + 1000) return null;

  return {
    type: Notifications.SchedulableTriggerInputTypes.DATE,
    date: d,
  };
}


function fmtLabel(key) {
  switch (key) {
    case "fajr":
      return "الفجر";
    case "dhuhr":
      return "الظهر";
    case "asr":
      return "العصر";
    case "maghrib":
      return "المغرب";
    case "isha":
      return "العشاء";
    case "sunrise":
      return "الشروق";
    default:
      return key;
  }
}

async function getCoords() {
  const { status } = await Location.getForegroundPermissionsAsync();
  if (status !== "granted") {
    const req = await Location.requestForegroundPermissionsAsync();
    if (req.status !== "granted") return null;
  }

  const pos = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  return {
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
  };
}

function computePrayerTimes(latitude, longitude) {
  const coordinates = new Coordinates(latitude, longitude);

  // نفس اللي عندك بالشاشة
  const params = CalculationMethod.MuslimWorldLeague();
  params.madhab = Madhab.Shafi;

  const pt = new PrayerTimes(coordinates, new Date(), params);

  return {
    fajr: pt.fajr,
    sunrise: pt.sunrise,
    dhuhr: pt.dhuhr,
    asr: pt.asr,
    maghrib: pt.maghrib,
    isha: pt.isha,
  };
}

async function cancelStored() {
  const raw = await AsyncStorage.getItem(IDS_KEY);
  let ids = [];
  try {
    const obj = raw ? JSON.parse(raw) : {};
    ids = Object.values(obj || {}).flat().filter(Boolean);
  } catch {
    ids = [];
  }

  await Promise.all(
    ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => null))
  );

  await AsyncStorage.setItem(IDS_KEY, JSON.stringify({}));
}

async function storeIds(dateKey, list) {
  // list: [{prayerKey, mainId, remindId}]
  const obj = {};
  for (const it of list) {
    obj[it.prayerKey] = [it.mainId, it.remindId].filter(Boolean);
  }
  await AsyncStorage.setItem(IDS_KEY, JSON.stringify(obj));
  await AsyncStorage.setItem(LAST_DATE_KEY, dateKey);
}

async function scheduleOne({ channelId, title, body, when }) {
  const trigger = toDateTrigger(when);
  if (!trigger) return null;

  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      ...(Platform.OS === "android" ? { channelId } : {}),
    },
    trigger,
  });
}


export async function setPrayerNotificationsEnabled(enabled) {
  await AsyncStorage.setItem(ENABLED_KEY, enabled ? "1" : "0");
  if (!enabled) {
    await cancelStored();
  } else {
    await setupOrUpdatePrayerNotifications({ force: true });
  }
  return true;
}

export async function isPrayerNotificationsEnabled() {
  const v = await AsyncStorage.getItem(ENABLED_KEY);
  return v === "1";
}

export async function setupOrUpdatePrayerNotifications({ force = false } = {}) {
  if (_lock) return { skipped: true };
  _lock = true;

  try {
    const enabled = await isPrayerNotificationsEnabled();
    if (!enabled) {
      await cancelStored();
      return { enabled: false };
    }

    const ok = await ensurePermission();
    if (!ok) return { enabled: true, permission: false };

    await ensureAndroidChannel();

    const dateKey = todayKey();
    const lastDate = await AsyncStorage.getItem(LAST_DATE_KEY);

    // إذا نفس اليوم وما في force، ما نعيد جدولة
    if (!force && lastDate === dateKey) {
      return { enabled: true, scheduled: true, already: true };
    }

    // جدولة جديدة لليوم
    await cancelStored();

    const c = await getCoords();
    if (!c) return { enabled: true, location: false };

    const times = computePrayerTimes(c.latitude, c.longitude);

    const scheduled = [];

    for (const prayerKey of PRAYERS) {
      const t = times[prayerKey];
      if (!t) continue;

      // إشعار وقت الصلاة
      const mainId = await scheduleOne({
        channelId: "prayer",
        title: "وقت الصلاة",
        body: `حان الآن وقت صلاة ${fmtLabel(prayerKey)}.`,
        when: new Date(t),
      });

      // تذكير بعد 30 دقيقة
      const remindWhen = new Date(new Date(t).getTime() + REMIND_AFTER_MIN * 60 * 1000);
      const remindId = await scheduleOne({
        channelId: "prayer_reminder",
        title: "تذكير بعد الصلاة",
        body: `مرّ ${REMIND_AFTER_MIN} دقيقة على ${fmtLabel(prayerKey)}. لا تنسَ الأذكار.`,
        when: remindWhen,
      });

      if (mainId || remindId) {
        scheduled.push({ prayerKey, mainId, remindId });
      }
    }

    await storeIds(dateKey, scheduled);

    return { enabled: true, permission: true, scheduled: true, dateKey, count: scheduled.length };
  } finally {
    _lock = false;
  }
}

export async function disablePrayerNotifications() {
  await AsyncStorage.setItem(ENABLED_KEY, "0");
  await cancelStored();
  return true;
}
