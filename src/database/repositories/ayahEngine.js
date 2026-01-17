import { todayKey } from "../utils/dates";

function hourNow() {
  return new Date().getHours();
}

// قاعدة بسيطة قابلة للتوسيع
export function getContextKey({ pagesRemaining = 0, morningDone = false, eveningDone = false, gapDays = 0 } = {}) {
  const h = hourNow();
  const isMorning = h >= 4 && h < 12;
  const isEvening = h >= 16 || h < 4;

  if (gapDays >= 3) return "after_gap";
  if (pagesRemaining > 0) return "quran_push";
  if (isMorning && !morningDone) return "morning";
  if (isEvening && !eveningDone) return "evening";
  return "general";
}

// بيانات Offline (مراجع فقط)
const AYAH_BANK = {
  morning: [
    { surah: 94, ayah: 5 }, // الانشراح:5
    { surah: 39, ayah: 53 }, // الزمر:53
  ],
  evening: [
    { surah: 2, ayah: 286 },
    { surah: 13, ayah: 28 },
  ],
  after_gap: [
    { surah: 39, ayah: 53 },
    { surah: 25, ayah: 70 },
  ],
  quran_push: [
    { surah: 29, ayah: 69 },
    { surah: 73, ayah: 20 },
  ],
  general: [
    { surah: 2, ayah: 152 },
    { surah: 14, ayah: 7 },
  ],
};

export function pickAyahForContext(contextKey) {
  const list = AYAH_BANK[contextKey] || AYAH_BANK.general;
  const idx = Math.floor(Math.random() * list.length);
  return { ...list[idx], contextKey, date: todayKey() };
}
