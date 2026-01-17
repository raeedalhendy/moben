import { getStatsSummary, getCurrentStreak } from "../database/repositories/statsRepo";
import { getFocusSummaryToday } from "../database/repositories/focusRepo";
import { todayKey } from "../utils/dates";

export async function buildDailyWrapSummary({ pagesToday = 0, morningDone = false, eveningDone = false } = {}) {
  const streak = await getCurrentStreak().catch(() => 0);
  const focus = await getFocusSummaryToday().catch(() => ({ completed: 0, totalSec: 0 }));
  const focusMin = Math.round((focus.totalSec || 0) / 60);

  const parts = [];
  parts.push(`ملخص اليوم ${todayKey()}`);
  parts.push(`ورد القرآن: ${pagesToday} صفحة`);
  parts.push(`أذكار الصباح: ${morningDone ? "مكتملة" : "غير مكتملة"}`);
  parts.push(`أذكار المساء: ${eveningDone ? "مكتملة" : "غير مكتملة"}`);
  parts.push(`جلسات السكينة: ${focus.completed} جلسة (${focusMin} دقيقة)`);
  parts.push(`سلسلة الالتزام الحالية: ${streak} يوم`);

  return parts.join("\n");
}
