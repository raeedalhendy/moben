import morningData from "../data/azkar_morning.json";
import eveningData from "../data/azkar_evening.json";

// اختيار “خفيف” + “متوسط” + “قلب”
export function suggestThreeAzkarIds(type) {
  const data = type === "morning" ? morningData : eveningData;

  // ترتيب حسب target (الأخف أولاً)
  const sorted = [...data].sort((a, b) => (a.target ?? 1) - (b.target ?? 1));

  // نأخذ 1 خفيف + 1 متوسط + 1 من النصوص الأطول (آخر القائمة)
  const first = sorted[0]?.id;
  const mid = sorted[Math.floor(sorted.length / 2)]?.id;
  const last = sorted[sorted.length - 1]?.id;

  // ضمان عدم تكرار
  const set = new Set([first, mid, last].filter(Boolean));
  return Array.from(set).slice(0, 3);
}
