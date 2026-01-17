import React, { useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert,ScrollView } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";
import { todayKey } from "../utils/dates";

import { computeKhatmStatus } from "../services/khatmPlanService";
import {
  ensureTodayRow,
  getProgressByDate,
  incrementQuranPagesToday,
  setQuranPagesToday,
} from "../database/repositories/progressRepo";

import { getKhatmLastPosition, clearKhatmLastPosition } from "../services/lastPositionKhatm";
import { getSurahById } from "../services/quranSurahsData";

export default function KhatmTodayScreen({ navigation }) {
  const [loading, setLoading] = useState(true);

  const [status, setStatus] = useState(null);
  const [pagesToday, setPagesToday] = useState(0);

  const [lastPos, setLastPos] = useState(null);
  const [lastSurah, setLastSurah] = useState(null);

  const load = async () => {
    setLoadingPreventFlicker(true);
    try {
      const s = await computeKhatmStatus();
      setStatus(s);

      const dk = await ensureTodayRow();
      const p = await getProgressByDate(dk);
      setPagesToday(p?.quran_pages ?? 0);

      // ✅ آخر موضع ختمة (ليس العام)
      const pos = await getKhatmLastPosition();
      setLastPos(pos);
      setLastSurah(pos?.surahId ? getSurahById(pos.surahId) : null);
    } finally {
      setLoading(false);
    }
  };

  // helper لتجنب رعشة تحميل سريعة (اختياري)
  const setLoadingPreventFlicker = (v) => setLoading(v);

  useEffect(() => {
    const unsub = navigation.addListener("focus", load);
    load();
    return unsub;
  }, [navigation]);

  const hasPlan = !!status?.plan;
  const target = Math.max(0, status?.pagesTodayTarget ?? 0);

  const remainingForToday = useMemo(() => Math.max(0, target - pagesToday), [target, pagesToday]);
  const doneToday = useMemo(() => target > 0 && pagesToday >= target, [target, pagesToday]);

  // ✅ الذهاب لقارئ الختمة فقط
  const continueKhatm = () => {
    if (!lastPos?.surahId) {
      navigation.navigate("KhatmQuran");
      return;
    }
    navigation.navigate("KhatmSurahReader", {
      surahId: lastPos.surahId,
      pageIndex: lastPos.pageIndex || 0,
      startIndex: lastPos.ayahIndex || 0,
    });
  };

  const addPage = async (delta) => {
    if (delta < 0 && pagesToday <= 0) return;

    if (delta < 0) {
      Alert.alert("تنبيه", "لتنقيص الصفحات يلزم دالة خاصة (أو عدّل يدويًا من DB).");
      return;
    }

    await incrementQuranPagesToday(delta);
    await load();
  };
const resetProgress = () => {
  Alert.alert(
    "إعادة ضبط التقدم",
    "بدك تصفّر تقدم اليوم وتمسح آخر موضع الختمة؟",
    [
      { text: "إلغاء", style: "cancel" },
      {
        text: "تصفير",
        style: "destructive",
        onPress: async () => {
          try {
            // 1) صفّر صفحات اليوم
            await setQuranPagesToday(0);

            // 2) امسح آخر موضع الختمة
            await clearKhatmLastPosition();

            // 3) أعد تحميل الشاشة
            await load();
          } catch (e) {
            Alert.alert("خطأ", "ما قدرت صفّر التقدم. جرّب مرة ثانية.");
          }
        },
      },
    ]
  );
};

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator />
        <Text style={styles.muted}>جارِ التحميل...</Text>
      </View>
    );
  }

  if (!hasPlan) {
    return (
      <View
       style={[styles.container, styles.center]}>
        <MaterialCommunityIcons name="calendar-alert" size={32} color={COLORS.primary} />
        <Text style={styles.title}>ما في خطة ختمة مفعّلة</Text>
        <Text style={styles.mutedCenter}>روح على “خطة الختمة” وأنشئ خطة (30/40/60 يوم).</Text>

        <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.9} onPress={() => navigation.navigate("KhatmPlan")}>
          <MaterialCommunityIcons name="calendar-clock" size={18} color="white" />
          <Text style={styles.primaryText}>افتح خطة الختمة</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
        <ScrollView
      style={{ flex: 1 }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.scrollContent}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.hTitle}>ورد الختمة اليومي</Text>
          <Text style={styles.hSub}>اليوم {todayKey()} • هدف اليوم متكيّف تلقائياً</Text>
        </View>

        <TouchableOpacity style={styles.iconBtn} onPress={load} activeOpacity={0.9}>
          <MaterialCommunityIcons name="refresh" size={22} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      {/* Card 1: Goal */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>هدف اليوم</Text>

        <View style={styles.heroRow}>
          <View style={styles.metric}>
            <Text style={styles.metricLabel}>هدفك</Text>
            <Text style={styles.metricValue}>{target}</Text>
            <Text style={styles.metricUnit}>صفحة</Text>
          </View>

          <View style={styles.metric}>
            <Text style={styles.metricLabel}>قرأت اليوم</Text>
            <Text style={styles.metricValue}>{pagesToday}</Text>
            <Text style={styles.metricUnit}>صفحة</Text>
          </View>

          <View style={styles.metric}>
            <Text style={styles.metricLabel}>باقي</Text>
            <Text style={[styles.metricValue, { color: COLORS.primary }]}>{remainingForToday}</Text>
            <Text style={styles.metricUnit}>صفحة</Text>
          </View>
        </View>

        {doneToday ? (
          <View style={styles.badgeOk}>
            <MaterialCommunityIcons name="check-circle-outline" size={16} color="white" />
            <Text style={styles.badgeOkText}>ممتاز! كملت هدف اليوم</Text>
          </View>
        ) : (
          <View style={styles.badgeInfo}>
            <MaterialCommunityIcons name="lightbulb-on-outline" size={16} color={COLORS.primary} />
            <Text style={styles.badgeInfoText}>اقرأ {remainingForToday} صفحة لتكمل ورد اليوم.</Text>
          </View>
        )}

        {/* ✅ يبدأ ورد اليوم => قارئ الختمة */}
        <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.9} onPress={continueKhatm}>
          <MaterialCommunityIcons name="play-circle-outline" size={18} color="white" />
          <Text style={styles.primaryText}>ابدأ ورد اليوم</Text>
        </TouchableOpacity>

        <View style={styles.quickRow}>
          <TouchableOpacity style={styles.quickBtn} activeOpacity={0.9} onPress={() => addPage(1)}>
            <MaterialCommunityIcons name="plus" size={18} color="white" />
            <Text style={styles.quickText}>+ صفحة</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.quickGhost} activeOpacity={0.9} onPress={load}>
            <MaterialCommunityIcons name="sync" size={18} color={COLORS.primary} />
            <Text style={styles.quickGhostText}>تحديث</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.planMini}>
          <View style={styles.planPill}>
            <MaterialCommunityIcons name="calendar" size={16} color={COLORS.primary} />
            <Text style={styles.planPillText}>اليوم {status.dayIndex}/{status.durationDays}</Text>
          </View>
          <View style={styles.planPill}>
            <MaterialCommunityIcons name="book-open-page-variant" size={16} color={COLORS.primary} />
            <Text style={styles.planPillText}>المتبقي {status.remainingPages} صفحة</Text>
          </View>
          <View style={styles.planPill}>
            <MaterialCommunityIcons name="calendar-clock" size={16} color={COLORS.primary} />
            <Text style={styles.planPillText}>باقي {status.remainingDays} يوم</Text>
          </View>
        </View>
      </View>

      {/* Card 2: Last position (ختمة فقط) */}
      <View style={[styles.card, { marginTop: SPACING.md }]}>
        <View style={styles.lastHeader}>
          <Text style={styles.cardTitle}>آخر موضع (الختمة)</Text>
          <View style={styles.lastIcon}>
            <MaterialCommunityIcons name="bookmark-outline" size={18} color={COLORS.primary} />
          </View>
        </View>

        <Text style={styles.lastLine} numberOfLines={2}>
          {lastSurah
            ? `${lastSurah.name} • صفحة ${Number(lastPos?.pageIndex || 0) + 1}${lastPos?.ayahId ? ` • آية ${lastPos.ayahId}` : ""}`
            : "لا يوجد آخر موضع ختمة محفوظ حالياً."}
        </Text>

        <View style={styles.lastActions}>
          <TouchableOpacity style={[styles.primaryBtn, { marginTop: 10, flex: 1 }]} activeOpacity={0.9} onPress={continueKhatm}>
            <MaterialCommunityIcons name="arrow-left-circle-outline" size={18} color="white" />
            <Text style={styles.primaryText}>تابع</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.ghostWide, { marginTop: 10 }]}
            activeOpacity={0.9}
            onPress={() => navigation.navigate("KhatmQuran")}
          >
            <MaterialCommunityIcons name="book-open-variant" size={18} color={COLORS.primary} />
            <Text style={styles.ghostWideText}>اختيار سورة</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.resetBtn} activeOpacity={0.9} onPress={resetProgress}>
            <MaterialCommunityIcons name="trash-can-outline" size={18} color="rgba(31,27,46,0.70)" />
            <Text style={styles.resetText}>إعادة ضبط التقدم</Text>
           </TouchableOpacity>
        </View>
      </View>
      </ScrollView>
    </View>
  );


}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    paddingTop: 56,
    paddingHorizontal: SPACING.md,
    direction: "rtl",
  },
  center: { alignItems: "center", justifyContent: "center" },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.md,
  },
  hTitle: { fontSize: 20, fontWeight: "900", color: COLORS.text },
  hSub: { marginTop: 4, color: COLORS.muted, fontWeight: "700" },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    ...SHADOW.card,
  },

  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOW.card,
  },
  cardTitle: { fontWeight: "900", color: COLORS.text, fontSize: 16 },

  heroRow: { marginTop: 12, flexDirection: "row", gap: 10 },
  metric: {
    flex: 1,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(31,27,46,0.04)",
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  metricLabel: { fontWeight: "800", color: "rgba(31,27,46,0.60)" },
  metricValue: { marginTop: 6, fontSize: 22, fontWeight: "900", color: COLORS.text },
  metricUnit: { marginTop: 2, fontWeight: "800", color: "rgba(31,27,46,0.55)" },

  badgeOk: {
    marginTop: 12,
    borderRadius: 999,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  badgeOkText: { color: "white", fontWeight: "900" },

  badgeInfo: {
    marginTop: 12,
    borderRadius: 999,
    backgroundColor: "rgba(109,76,247,0.10)",
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  badgeInfoText: { color: COLORS.primary, fontWeight: "900" },

  primaryBtn: {
    marginTop: 12,
    height: 52,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    ...SHADOW.card,
  },
  primaryText: { color: "white", fontWeight: "900" },

  quickRow: { marginTop: 10, flexDirection: "row", gap: 10 },
  quickBtn: {
    flex: 1,
    height: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    ...SHADOW.card,
  },
  quickText: { color: "white", fontWeight: "900" },

  quickGhost: {
    width: 120,
    height: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(109,76,247,0.10)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  quickGhostText: { color: COLORS.primary, fontWeight: "900" },

  planMini: { marginTop: 12, flexDirection: "row", gap: 10, flexWrap: "wrap" },
  planPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "rgba(109,76,247,0.10)",
  },
  planPillText: { fontWeight: "900", color: COLORS.primary },

  lastHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  lastIcon: {
    width: 38,
    height: 38,
    borderRadius: 16,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  lastLine: {
    marginTop: 10,
    color: "rgba(31,27,46,0.78)",
    fontWeight: "800",
    lineHeight: 20,
  },
  lastActions: { flexDirection: "row",width:"90%", gap: 10, alignItems: "center",justifyContent:"center",flexWrap:"wrap" },
  ghostWide: {
    height: 52,
    paddingHorizontal: 14,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(109,76,247,0.10)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minWidth: 140,
  },
  ghostWideText: { color: COLORS.primary, fontWeight: "900" },

  title: { marginTop: 10, fontSize: 18, fontWeight: "900", color: COLORS.text },
  muted: { marginTop: 10, color: COLORS.muted, fontWeight: "800" },
  mutedCenter: { marginTop: 10, color: COLORS.muted, fontWeight: "800", textAlign: "center", lineHeight: 20 },
  resetBtn: {
  marginTop: 12,
  height: 48,
  borderRadius: RADIUS.lg,
  backgroundColor: "rgba(31,27,46,0.06)",
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  paddingLeft:10,
  paddingRight:10
},
resetText: {
  fontWeight: "900",
  color: "rgba(31,27,46,0.70)",
},
});
