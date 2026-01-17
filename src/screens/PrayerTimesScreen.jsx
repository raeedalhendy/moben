// src/screens/PrayerTimesScreen.js
import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
  Modal,
  Pressable,
  Animated,
  Easing,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { PrayerTimes, Coordinates, CalculationMethod, Madhab } from "adhan";
import AsyncStorage from "@react-native-async-storage/async-storage";

import {  isPrayerNotificationsEnabled, setPrayerNotificationsEnabled, setupOrUpdatePrayerNotifications,} from "../services/prayerNotificationsService";
import { COLORS, RADIUS, SHADOW, SPACING } from "../theme/index";
import {
  enableAdhanNotifications,
  disableAdhanNotifications,
  setupOrUpdateAdhanNotifications,
} from "../services/adhanNotificationService";
import { STORAGE_KEYS } from "../utils/storageKeys";
function pad2(n) {
  const s = String(n);
  return s.length === 1 ? `0${s}` : s;
}

function fmtTime(dateObj) {
  if (!dateObj) return "--:--";
  const d = new Date(dateObj);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

// ====== Qibla helpers ======
const KAABA = { lat: 21.422487, lon: 39.826206 };
const toRad = (deg) => (deg * Math.PI) / 180;
const toDeg = (rad) => (rad * 180) / Math.PI;

function qiblaBearing(lat, lon) {
  const φ1 = toRad(lat);
  const φ2 = toRad(KAABA.lat);
  const Δλ = toRad(KAABA.lon - lon);

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x =
    Math.cos(φ1) * Math.sin(φ2) -
    Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);

  let θ = toDeg(Math.atan2(y, x));
  θ = (θ + 360) % 360;
  return θ;
}

const ADHAN_ENABLED_KEY = STORAGE_KEYS.adhanEnabled;

export default function PrayerTimesScreen() {
  const [loading, setLoading] = useState(true);
  const [city, setCity] = useState("");
  const [coords, setCoords] = useState(null);
  const [times, setTimes] = useState(null);

  // Qibla
  const [heading, setHeading] = useState(null);
  const [qibla, setQibla] = useState(null);

  // Qibla modal
  const [qiblaOpen, setQiblaOpen] = useState(false);
  const qAnim = useState(new Animated.Value(0))[0];

  // ✅ Adhan notifications toggle state
  const [adhanOn, setAdhanOn] = useState(false);
  const [adhanBusy, setAdhanBusy] = useState(false);

  const [prayerNotifOn, setPrayerNotifOn] = useState(false);
const [prayerNotifBusy, setPrayerNotifBusy] = useState(false);

useEffect(() => {
  (async () => {
    const on = await isPrayerNotificationsEnabled();
    setPrayerNotifOn(on);
  })();
}, []);
  const loadAdhanPref = async () => {
    try {
      const v = await AsyncStorage.getItem(ADHAN_ENABLED_KEY);
      setAdhanOn(v === "1");
    } catch {}
  };

  useEffect(() => {
    loadAdhanPref();
  }, []);

  useEffect(() => {
    Animated.timing(qAnim, {
      toValue: qiblaOpen ? 1 : 0,
      duration: qiblaOpen ? 220 : 180,
      easing: qiblaOpen ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [qiblaOpen, qAnim]);

  const calc = async () => {
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("صلاحية الموقع", "لازم تفعّل الموقع حتى نقدر نحسب أوقات الصلاة بدقة.");
        setLoading(false);
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const latitude = pos.coords.latitude;
      const longitude = pos.coords.longitude;

      setCoords({ latitude, longitude });
      setQibla(qiblaBearing(latitude, longitude));

      try {
        const places = await Location.reverseGeocodeAsync({ latitude, longitude });
        const p = places?.[0];
        const nice = [p?.city, p?.subregion, p?.region].filter(Boolean)[0] || "";
        setCity(nice);
      } catch {
        setCity("");
      }

      const coordinates = new Coordinates(latitude, longitude);
      const params = CalculationMethod.MuslimWorldLeague();
      params.madhab = Madhab.Shafi;

      const pt = new PrayerTimes(coordinates, new Date(), params);

      setTimes({
        fajr: pt.fajr,
        sunrise: pt.sunrise,
        dhuhr: pt.dhuhr,
        asr: pt.asr,
        maghrib: pt.maghrib,
        isha: pt.isha,
      });
    } catch (e) {
      console.log("PrayerTimes error:", e);
      Alert.alert("خطأ", "صار خطأ أثناء جلب الموقع أو حساب الأوقات.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    calc();
  }, []);

  // ✅ Heading أدق (trueHeading/magHeading)
  useEffect(() => {
    let sub;

    (async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== "granted") return;

        sub = await Location.watchHeadingAsync((h) => {
          const raw = h.trueHeading && h.trueHeading > 0 ? h.trueHeading : h.magHeading;

          setHeading((prev) => {
            if (prev == null) return raw;
            let diff = ((raw - prev + 540) % 360) - 180;
            return (prev + diff * 0.18 + 360) % 360;
          });
        });
      } catch (e) {
        console.log("watchHeading error:", e);
      }
    })();

    return () => {
      try {
        sub?.remove?.();
      } catch {}
    };
  }, []);

  const rows = useMemo(() => {
    return [
      { key: "fajr", label: "الفجر", icon: "weather-sunset-up", value: fmtTime(times?.fajr) },
      { key: "sunrise", label: "الشروق", icon: "white-balance-sunny", value: fmtTime(times?.sunrise) },
      { key: "dhuhr", label: "الظهر", icon: "weather-sunny-alert", value: fmtTime(times?.dhuhr) },
      { key: "asr", label: "العصر", icon: "weather-partly-cloudy", value: fmtTime(times?.asr) },
      { key: "maghrib", label: "المغرب", icon: "weather-sunset-down", value: fmtTime(times?.maghrib) },
      { key: "isha", label: "العشاء", icon: "moon-waning-crescent", value: fmtTime(times?.isha) },
    ];
  }, [times]);

  const arrowRotateDeg =
    qibla != null && heading != null ? (qibla - heading + 360) % 360 : 0;

  // ✅ Toggle Adhan notifications (button in this screen)
  const toggleAdhan = async () => {
    if (adhanBusy) return;
    setAdhanBusy(true);
    try {
      const next = !adhanOn;
      setAdhanOn(next);

      if (next) {
        await enableAdhanNotifications(); // schedules today's prayer notifications with sound
        Alert.alert("تم", "تم تفعيل إشعارات الأذان لليوم.");
      } else {
        await disableAdhanNotifications();
        Alert.alert("تم", "تم إيقاف إشعارات الأذان.");
      }
    } catch (e) {
      console.log("toggleAdhan error:", e);
      Alert.alert("خطأ", "ما قدرنا نغيّر إعداد إشعارات الأذان.");
      // revert
      setAdhanOn((p) => !p);
    } finally {
      setAdhanBusy(false);
    }
  };

  const refreshAdhan = async () => {
    if (adhanBusy) return;
    setAdhanBusy(true);
    try {
      await setupOrUpdateAdhanNotifications();
      Alert.alert("تم", "تم تحديث إشعارات الأذان حسب موقعك لليوم.");
    } catch (e) {
      console.log("refreshAdhan error:", e);
      Alert.alert("خطأ", "تعذر تحديث إشعارات الأذان.");
    } finally {
      setAdhanBusy(false);
    }
  };

  const togglePrayerNotifs = async () => {
  if (prayerNotifBusy) return;
  setPrayerNotifBusy(true);
  try {
    const next = !prayerNotifOn;
    setPrayerNotifOn(next);
    await setPrayerNotificationsEnabled(next);

    Alert.alert("تم", next ? "تم تفعيل إشعارات الصلاة لليوم." : "تم إيقاف إشعارات الصلاة.");
  } catch (e) {
    console.log("togglePrayerNotifs error:", e);
    setPrayerNotifOn((p) => !p);
    Alert.alert("خطأ", "تعذر تغيير إشعارات الصلاة.");
  } finally {
    setPrayerNotifBusy(false);
  }
};

const refreshPrayerNotifs = async () => {
  if (prayerNotifBusy) return;
  setPrayerNotifBusy(true);
  try {
    await setupOrUpdatePrayerNotifications({ force: true });
    Alert.alert("تم", "تم تحديث إشعارات الصلاة حسب موقعك لليوم.");
  } catch (e) {
    console.log("refreshPrayerNotifs error:", e);
    Alert.alert("خطأ", "تعذر تحديث إشعارات الصلاة.");
  } finally {
    setPrayerNotifBusy(false);
  }
};

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 110 }}>
        
      {/* Header */}
      <View style={styles.topRow}>
        
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>أوقات الصلاة</Text>
          <Text style={styles.sub}>
            {loading ? "جارِ تحديد الموقع وحساب الأوقات..." : city ? `حسب موقعك: ${city}` : "حسب موقعك الحالي"}
          </Text>

          {!!coords && !loading && (
            <Text style={styles.mini}>
              {coords.latitude.toFixed(4)}, {coords.longitude.toFixed(4)}
            </Text>
          )}
        </View>

        <TouchableOpacity style={styles.iconBtn} onPress={calc} activeOpacity={0.9}>
          {loading ? <ActivityIndicator /> : <MaterialCommunityIcons name="refresh" size={20} color={COLORS.text} />}
        </TouchableOpacity>
      </View>
        {/* ✅ Adhan Notifications Card (NEW) */}
      <View style={[styles.card, { marginBottom: 14 }]}>
  <View style={styles.adhanTop}>
    <View style={styles.adhanIcon}>
      <MaterialCommunityIcons name="bell-ring-outline" size={20} color={COLORS.primary} />
    </View>

    <View style={{ flex: 1 }}>
      <Text style={styles.cardTitle}>إشعارات الصلاة</Text>
      <Text style={styles.adhanSub}>
        {prayerNotifOn ? "مفعّلة (وقت الصلاة + تذكير بعد 30 دقيقة)" : "غير مفعّلة"}
      </Text>
    </View>

    <TouchableOpacity
      activeOpacity={0.9}
      onPress={togglePrayerNotifs}
      style={[styles.adhanToggle, prayerNotifOn && styles.adhanToggleOn]}
    >
      {prayerNotifBusy ? (
        <ActivityIndicator color={prayerNotifOn ? "white" : COLORS.text} />
      ) : (
        <>
          <MaterialCommunityIcons
            name={prayerNotifOn ? "bell-off" : "bell"}
            size={18}
            color={prayerNotifOn ? "white" : COLORS.text}
          />
          <Text style={[styles.adhanToggleText, prayerNotifOn && { color: "white" }]}>
            {prayerNotifOn ? "إيقاف" : "تشغيل"}
          </Text>
        </>
      )}
    </TouchableOpacity>
  </View>

  {prayerNotifOn ? (
    <TouchableOpacity activeOpacity={0.9} onPress={refreshPrayerNotifs} style={styles.adhanRefresh}>
      <MaterialCommunityIcons name="refresh" size={18} color={COLORS.primary} />
      <Text style={styles.adhanRefreshText}>تحديث إشعارات اليوم حسب موقعك</Text>
    </TouchableOpacity>
  ) : null}

  <Text style={styles.adhanHint}>
    ملاحظة: الأوقات تتغير يوميًا، لذلك يفضّل تحديثها عند فتح التطبيق.
  </Text>
</View>

      {/* Times Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>اليوم</Text>

        <View style={{ marginTop: 10, gap: 10 }}>
          {rows.map((r) => (
            <View key={r.key} style={styles.row}>
              <View style={styles.rowIcon}>
                <MaterialCommunityIcons name={r.icon} size={18} color={COLORS.primary} />
              </View>

              <Text style={styles.rowLabel}>{r.label}</Text>
              <Text style={styles.rowValue}>{r.value}</Text>
            </View>
          ))}
        </View>
      </View>

      

      {/* Qibla Button Card */}
      <TouchableOpacity
        activeOpacity={0.92}
        onPress={() => setQiblaOpen(true)}
        style={[styles.qiblaCardBtn, { marginTop: 14 }]}
      >
        <View style={styles.qiblaCardTop}>
          <View style={styles.qiblaIconBox}>
            <MaterialCommunityIcons name="compass-outline" size={20} color={COLORS.primary} />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.qiblaCardTitle}>اتجاه القبلة</Text>
            <Text style={styles.qiblaCardSub}>
              {qibla == null ? "جارِ الحساب..." : `زاوية القبلة: ${Math.round(qibla)}° • اضغط للعرض الكبير`}
            </Text>
          </View>

          <MaterialCommunityIcons name="chevron-left" size={24} color="rgba(31,27,46,0.35)" />
        </View>

        <View style={styles.qiblaMiniWrap}>
          <View style={styles.qiblaMiniDial}>
            <View style={styles.qiblaRing} />
            <View style={[styles.qiblaArrow, { transform: [{ rotate: `${arrowRotateDeg}deg` }] }]}>
              <MaterialCommunityIcons name="navigation" size={30} color={COLORS.primary} />
            </View>
            <View style={styles.qiblaCenter} />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.qiblaHint}>حرّك الجهاز ببطء لتحسين الدقة</Text>
            <Text style={styles.qiblaHint2}>يفضّل إبعاده عن المعادن/المغناطيس</Text>
          </View>
        </View>
      </TouchableOpacity>

      {/* Big Qibla Modal */}
      <Modal visible={qiblaOpen} transparent animationType="fade" onRequestClose={() => setQiblaOpen(false)}>
        <View style={styles.modalRoot}>
          <Pressable style={StyleSheet.absoluteFillObject} onPress={() => setQiblaOpen(false)} />

          <Animated.View
            style={[
              styles.modalPanel,
              {
                opacity: qAnim,
                transform: [
                  { translateY: qAnim.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) },
                  { scale: qAnim.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1] }) },
                ],
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>اتجاه القبلة</Text>
                <Text style={styles.modalSub}>{city ? `حسب موقعك: ${city}` : "حسب موقعك الحالي"}</Text>
              </View>

              <TouchableOpacity style={styles.modalClose} activeOpacity={0.9} onPress={() => setQiblaOpen(false)}>
                <MaterialCommunityIcons name="close" size={18} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.bigCompassWrap}>
              <View style={styles.bigCompass}>
                <View style={styles.bigRingOuter} />
                <View style={styles.bigRingInner} />

                <View style={[styles.bigArrow, { transform: [{ rotate: `${arrowRotateDeg}deg` }] }]}>
                  <MaterialCommunityIcons name="navigation" size={72} color={COLORS.primary} />
                </View>

                <View style={styles.bigCenter} />

                <View style={styles.nBadge}>
                  <Text style={styles.nText}>N</Text>
                </View>
              </View>

              <View style={styles.bigInfo}>
                <Text style={styles.bigAngle}>{qibla == null ? "..." : `${Math.round(qibla)}°`}</Text>
                <Text style={styles.bigHint}>وجّه السهم للأعلى باتجاه القبلة</Text>
                <Text style={styles.bigHint2}>إذا كان السهم يهتز: حرّك الموبايل بشكل رقم 8 للمعايرة</Text>
              </View>
            </View>

            {!!coords && (
              <View style={styles.coordsBox}>
                <MaterialCommunityIcons name="map-marker-outline" size={18} color="rgba(31,27,46,0.55)" />
                <Text style={styles.coordsText}>
                  {coords.latitude.toFixed(4)}, {coords.longitude.toFixed(4)}
                </Text>
              </View>
            )}
          </Animated.View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingTop: 56, paddingHorizontal: SPACING.md, direction: "rtl" },

  topRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: SPACING.md },
  title: { fontSize: 20, fontWeight: "900", color: COLORS.text },
  sub: { marginTop: 6, color: COLORS.muted, fontWeight: "700" },
  mini: { marginTop: 6, color: "rgba(31,27,46,0.45)", fontWeight: "800" },

  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    ...SHADOW.card,
  },

  card: {
    marginTop: 6,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOW.card,
  },
  cardTitle: { fontSize: 16, fontWeight: "900", color: COLORS.text },

  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 14,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: { flex: 1, fontWeight: "900", color: COLORS.text },
  rowValue: { fontWeight: "900", color: COLORS.primary },

  note: {
    marginTop: 14,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(31,27,46,0.04)",
    padding: 12,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
  noteText: { flex: 1, color: "rgba(31,27,46,0.65)", fontWeight: "800", lineHeight: 20 },

  // ✅ Adhan section
  adhanTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  adhanIcon: {
    width: 42,
    height: 42,
    borderRadius: 16,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  adhanSub: { marginTop: 6, color: "rgba(31,27,46,0.65)", fontWeight: "800" },

  adhanToggle: {
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: "rgba(31,27,46,0.06)",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  adhanToggleOn: { backgroundColor: COLORS.primary },
  adhanToggleText: { fontWeight: "900", color: COLORS.text },

  adhanRefresh: {
    marginTop: 12,
    height: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(109,76,247,0.10)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  adhanRefreshText: { fontWeight: "900", color: COLORS.primary },

  adhanHint: {
    marginTop: 10,
    color: "rgba(31,27,46,0.55)",
    fontWeight: "800",
    lineHeight: 20,
  },

  // Qibla preview base
  qiblaRing: {
    position: "absolute",
    width: 108,
    height: 108,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: "rgba(109,76,247,0.18)",
  },
  qiblaArrow: { position: "absolute", alignItems: "center", justifyContent: "center" },
  qiblaCenter: { width: 10, height: 10, borderRadius: 999, backgroundColor: "rgba(31,27,46,0.25)" },

  qiblaCardBtn: { backgroundColor: COLORS.card, borderRadius: RADIUS.xl, padding: SPACING.lg, ...SHADOW.card },
  qiblaCardTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  qiblaIconBox: {
    width: 42,
    height: 42,
    borderRadius: 16,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  qiblaCardTitle: { fontSize: 16, fontWeight: "900", color: COLORS.text },
  qiblaCardSub: { marginTop: 6, color: "rgba(31,27,46,0.65)", fontWeight: "800" },

  qiblaMiniWrap: { marginTop: 14, flexDirection: "row", alignItems: "center", gap: 14 },
  qiblaMiniDial: {
    width: 92,
    height: 92,
    borderRadius: 26,
    backgroundColor: "rgba(109,76,247,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  qiblaHint: { color: "rgba(31,27,46,0.65)", fontWeight: "800", lineHeight: 18 },
  qiblaHint2: { marginTop: 6, color: "rgba(31,27,46,0.45)", fontWeight: "800", lineHeight: 18 },

  // Modal
  modalRoot: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)", padding: SPACING.md, justifyContent: "flex-end" },
  modalPanel: { backgroundColor: COLORS.card, borderRadius: RADIUS.xl, padding: SPACING.lg, ...SHADOW.card },
  modalHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 },
  modalTitle: { fontSize: 18, fontWeight: "900", color: COLORS.text },
  modalSub: { marginTop: 6, color: COLORS.muted, fontWeight: "800" },
  modalClose: {
    width: 42,
    height: 42,
    borderRadius: 16,
    backgroundColor: "rgba(31,27,46,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },

  bigCompassWrap: { flexDirection: "row", alignItems: "center", gap: 16 },
  bigCompass: {
    width: 200,
    height: 200,
    borderRadius: 44,
    backgroundColor: "rgba(109,76,247,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  bigRingOuter: {
    position: "absolute",
    width: 184,
    height: 184,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: "rgba(109,76,247,0.20)",
  },
  bigRingInner: {
    position: "absolute",
    width: 146,
    height: 146,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: "rgba(109,76,247,0.12)",
  },
  bigArrow: { position: "absolute", alignItems: "center", justifyContent: "center" },
  bigCenter: { width: 12, height: 12, borderRadius: 999, backgroundColor: "rgba(31,27,46,0.28)" },
  nBadge: { position: "absolute", top: 10, backgroundColor: "rgba(31,27,46,0.08)", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  nText: { fontWeight: "900", color: "rgba(31,27,46,0.75)" },

  bigInfo: { flex: 1 },
  bigAngle: { fontSize: 28, fontWeight: "900", color: COLORS.text },
  bigHint: { marginTop: 8, color: "rgba(31,27,46,0.75)", fontWeight: "800", lineHeight: 20 },
  bigHint2: { marginTop: 8, color: "rgba(31,27,46,0.50)", fontWeight: "800", lineHeight: 20 },

  coordsBox: { marginTop: 14, borderRadius: RADIUS.lg, backgroundColor: "rgba(31,27,46,0.04)", padding: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  coordsText: { fontWeight: "800", color: "rgba(31,27,46,0.70)" },
});
