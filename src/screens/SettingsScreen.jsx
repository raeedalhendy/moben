// src/screens/SettingsScreen.js
// (الكود الأساسي كما أرسلته + أضفت قسم هدف الورد اليومي + إشعارات + AutoPick + About)
import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView, Linking } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";
import PressableScale from "../components/PressableScale";
import SkeletonCard from "../components/SkeletonCard";
import { getSettings, setFontScale, setVersesPerPage, setReciterKey } from "../services/settings";
import { RECITERS } from "../services/audioSources";
import { STORAGE_KEYS } from "../utils/storageKeys";

const VPP_OPTIONS = [6, 8, 10, 12];

export default function SettingsScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [fontScale, setFontScaleState] = useState(1.05);
  const [versesPerPage, setVppState] = useState(8);
  const [reciterKey, setReciterKeyState] = useState("AFASY");

  // ✅ إضافات: AutoPick + إشعارات
  const [autoPick, setAutoPick] = useState(true);
  const [notifEnabled, setNotifEnabled] = useState(true);

  // ✅ جديد: هدف الورد اليومي (صفحات)
  const [dailyGoalPages, setDailyGoalPages] = useState(2);

  const load = async () => {
    setLoading(true);

    const s = await getSettings();
    setFontScaleState(s.fontScale);
    setVppState(s.versesPerPage);
    setReciterKeyState(s.reciterKey);

    const a = await AsyncStorage.getItem(STORAGE_KEYS.autoPickEnabled);
    setAutoPick(a === null ? true : a === "1");

    const ne = await AsyncStorage.getItem(STORAGE_KEYS.notifEnabled);
    setNotifEnabled(ne === null ? true : ne === "1");

    // ✅ تحميل هدف الصفحات
    const g = await AsyncStorage.getItem(STORAGE_KEYS.dailyGoalPages);
    const parsed = g ? Number(g) : 2;
    setDailyGoalPages(Number.isFinite(parsed) && parsed > 0 ? parsed : 2);

    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const decFont = async () => {
    const v = await setFontScale(fontScale - 0.05);
    setFontScaleState(v);
  };
  const incFont = async () => {
    const v = await setFontScale(fontScale + 0.05);
    setFontScaleState(v);
  };

  const chooseVpp = async (v) => {
    const saved = await setVersesPerPage(v);
    setVppState(saved);
  };

  const chooseReciter = async (key) => {
    const saved = await setReciterKey(key);
    setReciterKeyState(saved);
  };

  // ✅ AutoPick Toggle
  const toggleAutoPick = async () => {
    const next = !autoPick;
    setAutoPick(next);
    await AsyncStorage.setItem(STORAGE_KEYS.autoPickEnabled, next ? "1" : "0");
  };

  // ✅ Notifications toggle (لا نغير service هنا، فقط نخزن المفتاح)
  const toggleNotifications = async () => {
    const next = !notifEnabled;
    setNotifEnabled(next);
    await AsyncStorage.setItem(STORAGE_KEYS.notifEnabled, next ? "1" : "0");
    Alert.alert("تم", next ? "تم تفعيل الإشعارات." : "تم إيقاف الإشعارات.");
  };

  // ✅ هدف الصفحات: حفظ
  const saveDailyGoalPages = async (val) => {
    const safe = Math.max(1, Math.min(50, Number(val) || 1)); // حد منطقي 1..50
    setDailyGoalPages(safe);
    await AsyncStorage.setItem(STORAGE_KEYS.dailyGoalPages, String(safe));
  };

  const decGoal = async () => {
    await saveDailyGoalPages(dailyGoalPages - 1);
  };

  const incGoal = async () => {
    await saveDailyGoalPages(dailyGoalPages + 1);
  };

  const openWhatsApp = async () => {
    const phone = "+963988141718";
    const url = `https://wa.me/${phone.replace("+", "")}`;
    try {
      const can = await Linking.canOpenURL(url);
      if (can) {
        await Linking.openURL(url);
      } else {
        Alert.alert("تنبيه", "تعذر فتح واتساب على هذا الجهاز.");
      }
    } catch {
      Alert.alert("تنبيه", "تعذر فتح واتساب.");
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topCard}>
        <PressableScale onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <View style={styles.iconBtnInner}>
            <MaterialCommunityIcons name="arrow-right" size={20} color={COLORS.text} />
          </View>
        </PressableScale>

        <View style={{ flex: 1 }}>
          <Text style={styles.title}>الإعدادات</Text>
          <Text style={styles.sub}>خصص تجربتك</Text>
        </View>
      </View>

      {loading ? (
        <View style={{ marginTop: 12, gap: 12 }}>
          <SkeletonCard height={86} />
          <SkeletonCard height={86} />
          <SkeletonCard height={86} />
        </View>
      ) : (
        <>
          {/* ✅ هدف الورد اليومي */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>ورد القرآن</Text>

            <View style={styles.goalRow}>
              <View style={styles.goalLeft}>
                <MaterialCommunityIcons name="book-open-variant" size={20} color={COLORS.primary} />
                <View style={{ marginLeft: 10 }}>
                  <Text style={styles.goalTitle}>هدف الصفحات اليومي</Text>
                  <Text style={styles.goalSub}>حدد عدد الصفحات التي تريد قراءتها يوميًا</Text>
                </View>
              </View>

              <View style={styles.goalControls}>
                <PressableScale onPress={decGoal}>
                  <View style={styles.smallBtn}>
                    <MaterialCommunityIcons name="minus" size={20} color={COLORS.text} />
                  </View>
                </PressableScale>

                <View style={styles.goalValuePill}>
                  <Text style={styles.goalValueText}>{dailyGoalPages}</Text>
                  <Text style={styles.goalValueSub}>صفحة</Text>
                </View>

                <PressableScale onPress={incGoal}>
                  <View style={styles.smallBtn}>
                    <MaterialCommunityIcons name="plus" size={20} color={COLORS.text} />
                  </View>
                </PressableScale>
              </View>
            </View>
          </View>

          {/* ✅ قسم الأذكار / التنبيهات */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>الأذكار والتنبيهات</Text>

            <PressableScale onPress={toggleAutoPick} style={{ marginTop: 10 }}>
              <View style={styles.optionRow}>
                <MaterialCommunityIcons name="star-outline" size={20} color={COLORS.primary} />
                <Text style={styles.optionText}>اختيار مهام تلقائي</Text>
                <View style={[styles.badge, autoPick && styles.badgeOn]}>
                  <Text style={[styles.badgeText, autoPick && styles.badgeTextOn]}>
                    {autoPick ? "ON" : "OFF"}
                  </Text>
                </View>
              </View>
            </PressableScale>

            <PressableScale onPress={toggleNotifications} style={{ marginTop: 10 }}>
              <View style={styles.optionRow}>
                <MaterialCommunityIcons name="bell-outline" size={20} color={COLORS.primary} />
                <Text style={styles.optionText}>إشعارات يومية</Text>
                <View style={[styles.badge, notifEnabled && styles.badgeOn]}>
                  <Text style={[styles.badgeText, notifEnabled && styles.badgeTextOn]}>
                    {notifEnabled ? "ON" : "OFF"}
                  </Text>
                </View>
              </View>
            </PressableScale>
          </View>

          {/* Reciter */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>القارئ</Text>

            {Object.values(RECITERS).map((r) => {
              const active = reciterKey === r.key;

              return (
                <PressableScale key={r.key} onPress={() => chooseReciter(r.key)} style={{ marginTop: 10 }}>
                  <View style={[styles.optionRow, active && styles.optionActive]}>
                    <MaterialCommunityIcons name="account-voice" size={20} color={COLORS.primary} />
                    <Text style={styles.optionText}>{r.name}</Text>
                    {active ? (
                      <MaterialCommunityIcons name="check-circle" size={20} color="#22C7B8" />
                    ) : (
                      <MaterialCommunityIcons name="chevron-left" size={22} color="rgba(31,27,46,0.25)" />
                    )}
                  </View>
                </PressableScale>
              );
            })}
          </View>

          {/* Font scale */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>حجم الخط</Text>
            <View style={styles.rowBetween}>
              <PressableScale onPress={decFont}>
                <View style={styles.smallBtn}>
                  <MaterialCommunityIcons name="minus" size={20} color={COLORS.text} />
                </View>
              </PressableScale>

              <Text style={styles.valueText}>{fontScale.toFixed(2)}</Text>

              <PressableScale onPress={incFont}>
                <View style={styles.smallBtn}>
                  <MaterialCommunityIcons name="plus" size={20} color={COLORS.text} />
                </View>
              </PressableScale>
            </View>
          </View>

          {/* Verses per page */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>عدد الآيات في الصفحة</Text>
            <View style={styles.pillsRow}>
              {VPP_OPTIONS.map((v) => {
                const active = versesPerPage === v;
                return (
                  <PressableScale key={v} onPress={() => chooseVpp(v)} style={{ flex: 1 }}>
                    <View style={[styles.pill, active && styles.pillActive]}>
                      <Text style={[styles.pillText, active && styles.pillTextActive]}>{v}</Text>
                    </View>
                  </PressableScale>
                );
              })}
            </View>
            <Text style={styles.hint}>يؤثر على “صفحات السورة” فقط.</Text>
          </View>

          {/* ✅ About */}
          <View style={styles.aboutCard}>
            <Text style={styles.aboutTitle}>عن التطبيق</Text>

            <View style={styles.aboutRow}>
              <MaterialCommunityIcons name="information-outline" size={18} color={COLORS.primary} />
              <Text style={styles.aboutText}>الإصدار: 1.0.0</Text>
            </View>

            <View style={styles.aboutRow}>
              <MaterialCommunityIcons name="account-badge-outline" size={18} color={COLORS.primary} />
              <Text style={styles.aboutText}>تم تطويره بواسطة: رائد الهندي</Text>
            </View>

            <TouchableOpacity activeOpacity={0.9} onPress={openWhatsApp} style={styles.whatsRow}>
              <View style={styles.whatsIcon}>
                <MaterialCommunityIcons name="whatsapp" size={18} color="#22C7B8" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.whatsTitle}>للتواصل على واتساب</Text>
                <Text style={styles.whatsNumber}>+963988141718</Text>
              </View>
              <MaterialCommunityIcons name="chevron-left" size={22} color="rgba(31,27,46,0.25)" />
            </TouchableOpacity>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingTop: 56, paddingHorizontal: SPACING.md , direction:"rtl"},

  content: {
    paddingBottom: 60, // مهم للسكرول
  },

  topCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.xs,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...SHADOW.card,
  },
  iconBtn: { width: 52, height: 52 },
  iconBtnInner: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 18, fontWeight: "900", color: COLORS.text },
  sub: { marginTop: 4, color: COLORS.muted, fontWeight: "700" },

  card: {
    marginTop: 12,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOW.card,
  },
  cardTitle: { fontSize: 15, fontWeight: "900", color: COLORS.text, marginBottom: 10 },

  // --- Goal ---
  goalRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  goalLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap:4,
    marginBottom:15
  },
  goalTitle: { fontWeight: "900", color: COLORS.text },
  goalSub: { marginTop: 4, color: "rgba(31,27,46,0.65)", fontWeight: "800", lineHeight: 18 },

  goalControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  goalValuePill: {
    minWidth: 88,
    height: 44,
    borderRadius: 16,
    backgroundColor: "rgba(31,27,46,0.06)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  goalValueText: { fontSize: 16, fontWeight: "900", color: COLORS.text },
  goalValueSub: { marginTop: 2, fontSize: 11, fontWeight: "800", color: "rgba(31,27,46,0.55)" },

  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(31,27,46,0.04)",
  },
  optionActive: { borderWidth: 1, borderColor: "rgba(34,199,184,0.35)" },
  optionText: { flex: 1, fontWeight: "900", color: COLORS.text },

  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(109,76,247,0.10)",
  },
  badgeOn: { backgroundColor: COLORS.primary },
  badgeText: { fontWeight: "900", color: COLORS.primary },
  badgeTextOn: { color: "white" },

  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  smallBtn: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  valueText: { fontWeight: "900", color: COLORS.text, fontSize: 16 },

  pillsRow: { flexDirection: "row", gap: 10 },
  pill: {
    height: 44,
    borderRadius: 999,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  pillActive: { backgroundColor: COLORS.primary },
  pillText: { fontWeight: "900", color: COLORS.primary },
  pillTextActive: { color: "white" },

  hint: { marginBottom: 0, marginTop: 8, color: COLORS.muted, fontWeight: "700", lineHeight: 19 },

  // --- About ---
  aboutCard: {
    marginTop: 12,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOW.card,
    marginBottom: 10,
  },
  aboutTitle: { fontSize: 15, fontWeight: "900", color: COLORS.text, marginBottom: 10 },

  aboutRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
  },
  aboutText: { fontWeight: "800", color: "rgba(31,27,46,0.75)" },

  whatsRow: {
    marginTop: 12,
    borderRadius: RADIUS.lg,
    padding: 12,
    backgroundColor: "rgba(31,27,46,0.04)",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  whatsIcon: {
    width: 42,
    height: 42,
    borderRadius: 16,
    backgroundColor: "rgba(34,199,184,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  whatsTitle: { fontWeight: "900", color: COLORS.text },
  whatsNumber: { marginTop: 4, fontWeight: "900", color: "rgba(31,27,46,0.65)" },
});
