import AsyncStorage from "@react-native-async-storage/async-storage";
import { todayKey } from "../utils/dates";
import { getTotalQuranPagesSince } from "../database/repositories/progressRepo";

const PLAN_KEY = "khatm_plan_v1";

// المصحف الشائع 604 صفحات (يمكن تغييره لاحقاً من الإعدادات)
export const DEFAULT_QURAN_TOTAL_PAGES = 604;

export async function getKhatmPlan() {
  try {
    const raw = await AsyncStorage.getItem(PLAN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function saveKhatmPlan(plan) {
  await AsyncStorage.setItem(PLAN_KEY, JSON.stringify(plan));
  return true;
}

export async function clearKhatmPlan() {
  await AsyncStorage.removeItem(PLAN_KEY);
}

function addDays(dateKey, days) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function diffDays(fromKey, toKey) {
  const [y1, m1, d1] = fromKey.split("-").map(Number);
  const [y2, m2, d2] = toKey.split("-").map(Number);
  const a = new Date(y1, m1 - 1, d1).getTime();
  const b = new Date(y2, m2 - 1, d2).getTime();
  const ms = b - a;
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}

/**
 * الخطة “متكيّفة”:
 * كل مرة نعرضها نحسب:
 * - totalReadSinceStart (من SQLite)
 * - remainingPages
 * - remainingDays
 * => pagesTodayTarget = ceil(remainingPages / remainingDays)
 */
export async function computeKhatmStatus(nowKey = todayKey()) {
  const plan = await getKhatmPlan();
  if (!plan) return { plan: null };

  const start = plan.startDate;                 // YYYY-MM-DD
  const durationDays = Number(plan.durationDays);
  const totalPages = Number(plan.totalPages);

  const endDate = addDays(start, durationDays - 1);

  // إذا انتهت المدة
  const daysFromStart = diffDays(start, nowKey);
  const dayIndex = Math.max(0, daysFromStart + 1); // اليوم رقم كم في الخطة
  const remainingDays = Math.max(0, durationDays - daysFromStart);

  const totalRead = await getTotalQuranPagesSince(start);
  const remainingPages = Math.max(0, totalPages - totalRead);

  const isCompleted = remainingPages <= 0;
  const isExpired = nowKey > endDate && !isCompleted;

  // هدف اليوم (متكيّف)
  const pagesTodayTarget =
    remainingDays > 0 ? Math.ceil(remainingPages / remainingDays) : remainingPages;

  return {
    plan,
    startDate: start,
    endDate,
    durationDays,
    totalPages,
    totalRead,
    remainingPages,
    remainingDays,
    dayIndex,
    pagesTodayTarget: Math.max(0, pagesTodayTarget),
    isCompleted,
    isExpired,
  };
}

export async function createKhatmPlan({ durationDays, totalPages = DEFAULT_QURAN_TOTAL_PAGES }) {
  const startDate = todayKey();
  const plan = {
    startDate,
    durationDays: Number(durationDays),
    totalPages: Number(totalPages),
    createdAt: Date.now(),
  };
  await saveKhatmPlan(plan);
  return plan;
}
