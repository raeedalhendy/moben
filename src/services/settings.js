import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_KEYS } from "../utils/storageKeys";

const DEFAULTS = {
  fontScale: 1.05,
  versesPerPage: 8,
  reciterKey: "AFASY",
};

export async function getSettings() {
  const [fs, vpp, rk] = await Promise.all([
    AsyncStorage.getItem(STORAGE_KEYS.fontScale),
    AsyncStorage.getItem(STORAGE_KEYS.versesPerPage),
    AsyncStorage.getItem(STORAGE_KEYS.reciterKey),
  ]);

  const fontScale = fs ? Number(fs) : DEFAULTS.fontScale;
  const versesPerPage = vpp ? Number(vpp) : DEFAULTS.versesPerPage;
  const reciterKey = rk || DEFAULTS.reciterKey;

  return {
    fontScale: Number.isFinite(fontScale) ? Math.min(1.6, Math.max(0.85, fontScale)) : DEFAULTS.fontScale,
    versesPerPage: Number.isFinite(versesPerPage) ? Math.min(20, Math.max(3, versesPerPage)) : DEFAULTS.versesPerPage,
    reciterKey,
  };
}

export async function setFontScale(value) {
  const v = Math.min(1.6, Math.max(0.85, Number(value)));
  await AsyncStorage.setItem(STORAGE_KEYS.fontScale, String(v));
  return v;
}

export async function setVersesPerPage(value) {
  const v = Math.min(20, Math.max(3, Number(value)));
  await AsyncStorage.setItem(STORAGE_KEYS.versesPerPage, String(v));
  return v;
}

export async function setReciterKey(value) {
  await AsyncStorage.setItem(STORAGE_KEYS.reciterKey, String(value));
  return String(value);
}
