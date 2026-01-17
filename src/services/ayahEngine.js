// src/services/ayahEngine.js

export function getContextKey({
  pagesRemaining = 0,
  morningDone = false,
  eveningDone = false,
  gapDays = 0,
}) {
  if (gapDays >= 3) return "after_gap";
  if (!morningDone && isMorningNow()) return "morning";
  if (!eveningDone && isEveningNow()) return "evening";
  if (pagesRemaining > 0 && pagesRemaining <= 2) return "close_to_goal";
  return "normal";
}

export function pickAyahForContext(contextKey) {
  const matches = AYAH_POOL.filter((a) => a.contextKey === contextKey);
  if (matches.length > 0) return matches[Math.floor(Math.random() * matches.length)];
  return AYAH_POOL[0];
}

function isMorningNow() {
  const h = new Date().getHours();
  return h >= 5 && h < 12;
}
function isEveningNow() {
  const h = new Date().getHours();
  return h >= 16 && h < 23;
}

// ملاحظة: هنا نضيف "text" لنص الآية
const AYAH_POOL = [
  // صباح
  {
    contextKey: "morning",
    surah: "الشرح",
    ayah: 5,
    text: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا",
  },
  {
    contextKey: "morning",
    surah: "طه",
    ayah: 46,
    text: "قَالَ لَا تَخَافَا إِنَّنِي مَعَكُمَا أَسْمَعُ وَأَرَى",
  },

  // مساء
  {
    contextKey: "evening",
    surah: "الرعد",
    ayah: 28,
    text: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ",
  },
  {
    contextKey: "evening",
    surah: "الزمر",
    ayah: 53,
    text: "قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ",
  },

  // بعد انقطاع
  {
    contextKey: "after_gap",
    surah: "الفرقان",
    ayah: 70,
    text: "إِلَّا مَن تَابَ وَآمَنَ وَعَمِلَ عَمَلًا صَالِحًا فَأُولَٰئِكَ يُبَدِّلُ اللَّهُ سَيِّئَاتِهِمْ حَسَنَاتٍ",
  },
  {
    contextKey: "after_gap",
    surah: "الأنعام",
    ayah: 54,
    text: "كَتَبَ رَبُّكُمْ عَلَىٰ نَفْسِهِ الرَّحْمَةَ",
  },

  // قريب من الهدف
  {
    contextKey: "close_to_goal",
    surah: "محمد",
    ayah: 7,
    text: "إِن تَنصُرُوا اللَّهَ يَنصُرْكُمْ وَيُثَبِّتْ أَقْدَامَكُمْ",
  },
  {
    contextKey: "close_to_goal",
    surah: "آل عمران",
    ayah: 139,
    text: "وَلَا تَهِنُوا وَلَا تَحْزَنُوا وَأَنتُمُ الْأَعْلَوْنَ إِن كُنتُم مُّؤْمِنِينَ",
  },

  // افتراضي
  {
    contextKey: "normal",
    surah: "البقرة",
    ayah: 286,
    text: "لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا",
  },
];
