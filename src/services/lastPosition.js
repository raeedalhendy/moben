import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_KEYS } from "../utils/storageKeys";

export async function saveLastPosition({ surahId, pageIndex, ayahId, ayahIndex }) {
  await Promise.all([
    AsyncStorage.setItem(STORAGE_KEYS.lastSurahId, String(Number(surahId))),
    AsyncStorage.setItem(STORAGE_KEYS.lastPageIndex, String(Number(pageIndex))),
    AsyncStorage.setItem(STORAGE_KEYS.lastAyahId, String(Number(ayahId))),
    AsyncStorage.setItem(STORAGE_KEYS.lastAyahIndex, String(Number(ayahIndex))),
  ]);
}

export async function getLastPosition() {
  const [s, p, a, ai] = await Promise.all([
    AsyncStorage.getItem(STORAGE_KEYS.lastSurahId),
    AsyncStorage.getItem(STORAGE_KEYS.lastPageIndex),
    AsyncStorage.getItem(STORAGE_KEYS.lastAyahId),
    AsyncStorage.getItem(STORAGE_KEYS.lastAyahIndex),
  ]);

  return {
    surahId: s ? Number(s) : null,
    pageIndex: p ? Number(p) : 0,
    ayahId: a ? Number(a) : null,
    ayahIndex: ai ? Number(ai) : 0,
  };
}
