import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY_LAST_NUDGE = "widget_nudge_last";
const KEY_DISMISSED = "widget_nudge_dismissed"; // optional

const DAYS = 4; // كل 4 أيام يظهر مرة

function daysBetween(a, b) {
  const ms = Math.abs(b - a);
  return ms / (1000 * 60 * 60 * 24);
}

export async function shouldShowWidgetNudge() {
  const dismissed = await AsyncStorage.getItem(KEY_DISMISSED);
  if (dismissed === "1") return false;

  const last = await AsyncStorage.getItem(KEY_LAST_NUDGE);
  if (!last) return true;

  const lastDate = new Date(Number(last));
  return daysBetween(lastDate, new Date()) >= DAYS;
}

export async function markWidgetNudgeShown() {
  await AsyncStorage.setItem(KEY_LAST_NUDGE, String(Date.now()));
}

export async function dismissWidgetNudgeForever() {
  await AsyncStorage.setItem(KEY_DISMISSED, "1");
}
