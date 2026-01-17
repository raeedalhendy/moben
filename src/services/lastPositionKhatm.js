import AsyncStorage from "@react-native-async-storage/async-storage";

const KHATM_LAST_POS_KEY = "khatm_last_position_v1";

const DEFAULT_POS = {
  surahId: null,
  pageIndex: 0,
  ayahId: null,
  ayahIndex: 0,
};

export async function getKhatmLastPosition() {
  try {
    const raw = await AsyncStorage.getItem(KHATM_LAST_POS_KEY);
    if (!raw) return DEFAULT_POS;
    const obj = JSON.parse(raw);
    return { ...DEFAULT_POS, ...(obj || {}) };
  } catch {
    return DEFAULT_POS;
  }
}

export async function setKhatmLastPosition(pos) {
  try {
    const safe = { ...DEFAULT_POS, ...(pos || {}) };
    await AsyncStorage.setItem(KHATM_LAST_POS_KEY, JSON.stringify(safe));
    return true;
  } catch {
    return false;
  }
}

export async function clearKhatmLastPosition() {
  try {
    await AsyncStorage.removeItem(KHATM_LAST_POS_KEY);
  } catch {
    // ignore
  }
}
