// src/services/adhanNotificationService.js
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { PrayerTimes, Coordinates, CalculationMethod, Madhab } from "adhan";

import { todayKey } from "../utils/dates";
import { STORAGE_KEYS } from "../utils/storageKeys";

const ADHAN_CHANNEL_ID = "adhan_vib"; // غيّرته حتى ما يتأثر بchannel قديم

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false, // ✅ بدون صوت
    shouldSetBadge: false,
  }),
});

async function getEnabled() {
  const v = await AsyncStorage.getItem(STORAGE_KEYS.adhanEnabled);
  return v === "1";
}
async function setEnabled(val) {
  await AsyncStorage.setItem(STORAGE_KEYS.adhanEnabled, val ? "1" : "0");
}

async function saveIds(ids) {
  await AsyncStorage.setItem(STORAGE_KEYS.adhanIds, JSON.stringify(ids || {}));
}
async function readIds() {
  const s = await AsyncStorage.getItem(STORAGE_KEYS.adhanIds);
  try {
    return s ? JSON.parse(s) : {};
  } catch {
    return {};
  }
}

export async function requestNotifPermission() {
  const settings = await Notifications.getPermissionsAsync();
  if (settings.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return !!req.granted;
}

// ✅ أزرار داخل الإشعار
export async function ensureAdhanCategory() {
  await Notifications.setNotificationCategoryAsync("ADHAN_CATEGORY", [
    // هذا الزر يظهر على شاشة الإشعار حتى لو التطبيق بالخلفية
    { identifier: "STOP_TODAY", buttonTitle: "إيقاف اليوم", options: { opensAppToForeground: true } },
    { identifier: "OPEN_APP", buttonTitle: "فتح", options: { opensAppToForeground: true } },
  ]);
}

// ✅ قناة أندرويد بدون صوت + اهتزاز قوي
async function ensureAndroidChannel() {
  if (Platform.OS !== "android") return;

  await Notifications.setNotificationChannelAsync(ADHAN_CHANNEL_ID, {
    name: "أذان (اهتزاز)",
    importance: Notifications.AndroidImportance.MAX,
    sound: null, // ✅ بدون صوت
    vibrationPattern: [0, 800, 300, 800, 300, 800],
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
}

async function getTodayPrayerTimes() {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") throw new Error("Location permission not granted");

  const pos = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  const latitude = pos.coords.latitude;
  const longitude = pos.coords.longitude;

  const coordinates = new Coordinates(latitude, longitude);
  const params = CalculationMethod.MuslimWorldLeague();
  params.madhab = Madhab.Shafi;

  const pt = new PrayerTimes(coordinates, new Date(), params);

  return {
    fajr: pt.fajr,
    dhuhr: pt.dhuhr,
    asr: pt.asr,
    maghrib: pt.maghrib,
    isha: pt.isha,
  };
}

function isFuture(d) {
  return d && new Date(d).getTime() > Date.now() + 15000;
}

// ✅ SDK 53: trigger لازم type DATE
async function scheduleAt(date, title, body) {
  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: false, // ✅ بدون صوت
      categoryIdentifier: "ADHAN_CATEGORY",
      ...(Platform.OS === "android" ? { channelId: ADHAN_CHANNEL_ID } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date,
    },
  });
}

export async function cancelAdhanNotifications() {
  const ids = await readIds();
  const all = Object.values(ids || {}).filter(Boolean);
  await Promise.all(all.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => null)));
  await saveIds({});
}

// ✅ إيقاف اليوم فقط (بدون تعطيل الميزة نهائياً)
export async function pauseAdhanForToday() {
  await AsyncStorage.setItem(STORAGE_KEYS.adhanPausedUntil, todayKey());
  await cancelAdhanNotifications();
  return true;
}

export async function enableAdhanNotifications() {
  await setEnabled(true);
  await AsyncStorage.removeItem(STORAGE_KEYS.adhanPausedUntil);
  return setupOrUpdateAdhanNotifications();
}

export async function disableAdhanNotifications() {
  await setEnabled(false);
  await AsyncStorage.removeItem(STORAGE_KEYS.adhanPausedUntil);
  await cancelAdhanNotifications();
  return true;
}

export async function setupOrUpdateAdhanNotifications() {
  const enabled = await getEnabled();
  if (!enabled) {
    await cancelAdhanNotifications();
    return { enabled: false };
  }

  const pausedUntil = await AsyncStorage.getItem(STORAGE_KEYS.adhanPausedUntil);
  if (pausedUntil === todayKey()) {
    // ✅ المستخدم كبس إيقاف اليوم
    await cancelAdhanNotifications();
    return { enabled: true, pausedToday: true };
  }

  const ok = await requestNotifPermission();
  if (!ok) return { enabled: true, permission: false };

  await ensureAdhanCategory();
  await ensureAndroidChannel();

  const today = todayKey();
  const lastDate = await AsyncStorage.getItem(STORAGE_KEYS.adhanLastDate);
  const ids = await readIds();

  const need =
    lastDate !== today ||
    !ids?.fajr || !ids?.dhuhr || !ids?.asr || !ids?.maghrib || !ids?.isha;

  if (!need) return { enabled: true, scheduled: true, already: true };

  await cancelAdhanNotifications();

  const t = await getTodayPrayerTimes();
  const newIds = {};

  if (isFuture(t.fajr)) newIds.fajr = await scheduleAt(t.fajr, "أذان الفجر", "حان الآن وقت أذان الفجر");
  if (isFuture(t.dhuhr)) newIds.dhuhr = await scheduleAt(t.dhuhr, "أذان الظهر", "حان الآن وقت أذان الظهر");
  if (isFuture(t.asr)) newIds.asr = await scheduleAt(t.asr, "أذان العصر", "حان الآن وقت أذان العصر");
  if (isFuture(t.maghrib)) newIds.maghrib = await scheduleAt(t.maghrib, "أذان المغرب", "حان الآن وقت أذان المغرب");
  if (isFuture(t.isha)) newIds.isha = await scheduleAt(t.isha, "أذان العشاء", "حان الآن وقت أذان العشاء");

  await saveIds(newIds);
  await AsyncStorage.setItem(STORAGE_KEYS.adhanLastDate, today);

  return { enabled: true, scheduled: true, ids: newIds };
}
