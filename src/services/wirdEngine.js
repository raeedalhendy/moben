import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_KEYS } from "../utils/storageKeys";
import { getCurrentStreak } from "../database/repositories/statsRepo";
import { ensureTodayRow, getProgressByDate } from "../database/repositories/progressRepo";
import { todayKey } from "../utils/dates";

export async function getAdaptiveWirdPlan() {
  const baseGoalStr = await AsyncStorage.getItem(STORAGE_KEYS.dailyGoalPages);
  const baseGoal = Number(baseGoalStr || 2);
  const goal = Number.isFinite(baseGoal) && baseGoal > 0 ? baseGoal : 2;

  const streak = await getCurrentStreak();
  const dk = await ensureTodayRow();
  const p = await getProgressByDate(dk);
  const pagesToday = p?.quran_pages ?? 0;

  // منطق بسيط لكنه فعّال
  // - لو ستريك عالي -> اقترح زيادة لطيفة (اختياري)
  // - لو اليوم متأخر وما قرأ -> اقترح هدف أصغر قابل للتحقيق
  const h = new Date().getHours();
  let suggestedGoal = goal;

  if (streak >= 10) suggestedGoal = Math.min(goal + 1, 10);
  if (h >= 20 && pagesToday === 0) suggestedGoal = Math.max(1, Math.min(goal, 2));
  if (pagesToday >= goal) suggestedGoal = goal; // اكتمل

  const remaining = Math.max(0, suggestedGoal - pagesToday);

  let message = "";
  if (remaining === 0) message = "أحسنت. ورد اليوم مكتمل. ثبتك الله.";
  else if (remaining === 1) message = "باقي صفحة واحدة وتكتمل. دقائق وتغلق يومك بنور.";
  else message = `باقي ${remaining} صفحات لتكمل ورد اليوم. خذها على دفعتين.`;

  return {
    baseGoal: goal,
    suggestedGoal,
    pagesToday,
    remaining,
    streak,
    message,
  };
}
