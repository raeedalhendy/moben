export const RECITERS = {
  AFASY: {
    key: "AFASY",
    name: "مشاري العفاسي",
    baseUrl: "https://everyayah.com/data/Alafasy_128kbps/",
    pattern: "{surah3}{ayah3}.mp3",
  },

  HUSARY: {
    key: "HUSARY",
    name: "الحصري (مجوّد)",
    baseUrl: "https://everyayah.com/data/Husary_128kbps/",
    pattern: "{surah3}{ayah3}.mp3",
  },

  ABDULBASIT: {
    key: "ABDULBASIT",
    name: "عبدالباسط (مجوّد)",
    baseUrl: "https://everyayah.com/data/Abdul_Basit_Mujawwad_128kbps/",
    pattern: "{surah3}{ayah3}.mp3",
  },

  MINSHAWI: {
    key: "MINSHAWI",
    name: "المنشاوي (مجوّد)",
    baseUrl: "https://everyayah.com/data/Minshawy_Mujawwad_128kbps/",
    pattern: "{surah3}{ayah3}.mp3",
  },

  SUDAIS: {
    key: "SUDAIS",
    name: "السديس",
    baseUrl: "https://everyayah.com/data/Abdurrahmaan_As-Sudais_128kbps/",
    pattern: "{surah3}{ayah3}.mp3",
  },
};

export function pad3(n) {
  return String(Number(n)).padStart(3, "0");
}

export function buildAyahAudioUrl({ reciterKey = "AFASY", surahId, ayahId }) {
  const r = RECITERS[reciterKey] || RECITERS.AFASY;
  const surah3 = pad3(surahId);
  const ayah3 = pad3(ayahId);
  const file = r.pattern.replace("{surah3}", surah3).replace("{ayah3}", ayah3);
  return r.baseUrl + file;
}
