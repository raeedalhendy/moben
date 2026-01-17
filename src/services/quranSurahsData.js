import raw from "../data/quran.json";

const surahs = Array.isArray(raw) ? raw : (raw?.data || raw?.surahs || []);
const surahMap = new Map();
for (const s of surahs) surahMap.set(Number(s.id), s);

export function getAllSurahs() {
  return surahs;
}

export function getSurahById(id) {
  return surahMap.get(Number(id)) || null;
}
