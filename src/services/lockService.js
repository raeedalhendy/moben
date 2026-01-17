import * as SecureStore from "expo-secure-store";
import * as LocalAuthentication from "expo-local-authentication";
import CryptoJS from "crypto-js";

const KEY_LOCK_ENABLED = "lock_enabled";
const KEY_LOCK_PIN_HASH = "lock_pin_hash";

export async function isLockEnabled() {
  const v = await SecureStore.getItemAsync(KEY_LOCK_ENABLED);
  return v === "1";
}

export async function setLockEnabled(enabled) {
  await SecureStore.setItemAsync(KEY_LOCK_ENABLED, enabled ? "1" : "0");
}

export async function setPin(pin) {
  const hash = CryptoJS.SHA256(pin).toString();
  await SecureStore.setItemAsync(KEY_LOCK_PIN_HASH, hash);
}

export async function verifyPin(pin) {
  const stored = await SecureStore.getItemAsync(KEY_LOCK_PIN_HASH);
  if (!stored) return false;
  const hash = CryptoJS.SHA256(pin).toString();
  return stored === hash;
}

export async function canUseBiometrics() {
  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  const enrolled = await LocalAuthentication.isEnrolledAsync();
  return hasHardware && enrolled;
}

export async function authBiometric(prompt = "فتح سجل السكينة") {
  const res = await LocalAuthentication.authenticateAsync({
    promptMessage: prompt,
    fallbackLabel: "استخدم رمز",
    cancelLabel: "إلغاء",
  });
  return !!res?.success;
}
