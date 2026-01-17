// src/services/autoPickEngine.js
// اختيار 3 أذكار تلقائيًا (IDs) للصباح/المساء
// ملاحظة: يعتمد على وجود نفس الـ id داخل ملفات JSON: azkar_morning.json و azkar_evening.json

import morningData from "../data/azkar_morning.json";
import eveningData from "../data/azkar_evening.json";

/**
 * سياسات اختيار بسيطة وواضحة:
 * - اختر أول 3 عناصر من القائمة كافتراضي (ثابت ومضمون)
 * - إذا بدك لاحقًا "ذكاء" أكثر: نضيف وزن/ترتيب حسب التكرار أو حسب آخر التزام
 */
export function suggestThreeAzkarIds(type = "morning") {
  const list = type === "evening" ? eveningData : morningData;

  const ids = (list || [])
    .map((z) => z?.id)
    .filter((x) => typeof x === "string" && x.length > 0);

  // fallback إذا الملف فاضي أو غير مطابق
  if (ids.length === 0) return [];

  // خذ أول 3
  const pick = ids.slice(0, 3);

  // لو أقل من 3 لأي سبب، رجّع الموجود
  return pick;
}

/**
 * نسخة "اختيار متنوع" (اختياري)
 * - تحاول تنتقي من البداية/الوسط/النهاية لتنوع بسيط
 * استعملها بدل suggestThreeAzkarIds إذا بتحب.
 */
export function suggestThreeAzkarIdsDiverse(type = "morning") {
  const list = type === "evening" ? eveningData : morningData;

  const ids = (list || [])
    .map((z) => z?.id)
    .filter((x) => typeof x === "string" && x.length > 0);

  if (ids.length === 0) return [];
  if (ids.length <= 3) return ids;

  const a = ids[0];
  const b = ids[Math.floor(ids.length / 2)];
  const c = ids[ids.length - 1];

  // منع التكرار
  const uniq = Array.from(new Set([a, b, c]));
  return uniq.slice(0, 3);
}
