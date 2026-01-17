import React, { useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView, Alert } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";
import { todayKey } from "../utils/dates";
import {
  DEFAULT_QURAN_TOTAL_PAGES,
  clearKhatmPlan,
  computeKhatmStatus,
  createKhatmPlan,
} from "../services/khatmPlanService";

export default function KhatmPlanScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const s = await computeKhatmStatus();
      setStatus(s);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsub = navigation.addListener("focus", load);
    load();
    return unsub;
  }, [navigation]);

  const hasPlan = !!status?.plan;

  const progressPct = useMemo(() => {
    if (!status?.plan) return 0;
    const t = status.totalPages || DEFAULT_QURAN_TOTAL_PAGES;
    const r = status.totalRead || 0;
    return Math.max(0, Math.min(100, Math.round((r / t) * 100)));
  }, [status]);

  const createPlan = async (days) => {
    await createKhatmPlan({ durationDays: days, totalPages: DEFAULT_QURAN_TOTAL_PAGES });
    await load();
  };

  const resetPlan = async () => {
    Alert.alert(
      "حذف الخطة",
      "أكيد بدك تحذف خطة الختمة الحالية؟",
      [
        { text: "إلغاء", style: "cancel" },
        {
          text: "حذف",
          style: "destructive",
          onPress: async () => {
            await clearKhatmPlan();
            await load();
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>خطة الختمة التلقائية</Text>
          <Text style={styles.subtitle}>اليوم {todayKey()} • تتكيّف تلقائياً مع التأخير</Text>
        </View>

        <TouchableOpacity style={styles.iconBtn} onPress={load} activeOpacity={0.9}>
          <MaterialCommunityIcons name="refresh" size={22} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator />
          <Text style={styles.muted}>جارِ التحميل...</Text>
        </View>
      ) : !hasPlan ? (
        <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>أنشئ خطة ختمة</Text>
            <Text style={styles.cardSub}>
              اختر مدة الختمة، والتطبيق سيحسب لك هدف اليوم تلقائياً حسب المتبقي والأيام المتبقية.
            </Text>

            <View style={styles.row}>
              <PlanBtn label="30 يوم" icon="calendar" onPress={() => createPlan(30)} />
              <PlanBtn label="40 يوم" icon="calendar" onPress={() => createPlan(40)} />
              <PlanBtn label="60 يوم" icon="calendar" onPress={() => createPlan(60)} />
            </View>

            <View style={styles.hint}>
              <MaterialCommunityIcons name="information-outline" size={18} color="rgba(31,27,46,0.6)" />
              <Text style={styles.hintText}>
                افتراض المصحف 604 صفحة. إذا بدك نضيف خيار “عدد صفحات المصحف” لاحقاً من الإعدادات.
              </Text>
            </View>
          </View>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
          {/* Summary */}
          <View style={styles.hero}>
            <Text style={styles.heroTitle}>ملخص الخطة</Text>

            <Text style={styles.heroText}>
              البداية: {status.startDate}{"\n"}
              النهاية: {status.endDate}{"\n"}
              اليوم رقم: {status.dayIndex}/{status.durationDays}{"\n"}
              التقدم: {status.totalRead}/{status.totalPages} صفحة ({progressPct}%)
            </Text>

            <View style={styles.pillRow}>
              <View style={styles.pill}>
                <MaterialCommunityIcons name="book-open-page-variant" size={16} color={COLORS.primary} />
                <Text style={styles.pillText}>المتبقي: {status.remainingPages} صفحة</Text>
              </View>

              <View style={styles.pill}>
                <MaterialCommunityIcons name="calendar-clock" size={16} color={COLORS.primary} />
                <Text style={styles.pillText}>الأيام المتبقية: {status.remainingDays}</Text>
              </View>
            </View>

            <View style={styles.todayBox}>
              <View style={styles.todayTop}>
                <Text style={styles.todayTitle}>هدف اليوم (متكيّف)</Text>
                {!status.isCompleted && status.isExpired ? (
                  <View style={styles.badgeWarn}>
                    <MaterialCommunityIcons name="alert-circle-outline" size={14} color={COLORS.primary} />
                    <Text style={styles.badgeText}>انتهت المدة</Text>
                  </View>
                ) : status.isCompleted ? (
                  <View style={styles.badgeOk}>
                    <MaterialCommunityIcons name="check-circle-outline" size={14} color="white" />
                    <Text style={styles.badgeTextOk}>مبروك ختمت</Text>
                  </View>
                ) : null}
              </View>

              <Text style={styles.todayValue}>{status.pagesTodayTarget} صفحة</Text>
              <Text style={styles.todaySub}>
                إذا تأخرت أمس، التطبيق يزيد هدف اليوم تلقائياً ليعوّضك.
              </Text>

              <TouchableOpacity
                style={styles.primaryBtn}
                activeOpacity={0.9}
                onPress={() => navigation.navigate("KhatmToday")}
              >
                <MaterialCommunityIcons name="play-circle-outline" size={18} color="white" />
                <Text style={styles.primaryText}>ابدأ ورد اليوم</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.ghostBtn} activeOpacity={0.9} onPress={resetPlan}>
                <MaterialCommunityIcons name="trash-can-outline" size={18} color={COLORS.primary} />
                <Text style={styles.ghostText}>حذف الخطة</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

function PlanBtn({ label, icon, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={styles.planBtn}>
      <MaterialCommunityIcons name={icon} size={18} color="white" />
      <Text style={styles.planBtnText}>{label}</Text>
    </TouchableOpacity>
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

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.md,
  },
  title: { fontSize: 20, fontWeight: "900", color: COLORS.text },
  subtitle: { marginTop: 4, color: COLORS.muted, fontWeight: "700" },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    ...SHADOW.card,
  },

  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  muted: { marginTop: 10, color: COLORS.muted, fontWeight: "800" },

  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOW.card,
  },
  cardTitle: { fontWeight: "900", color: COLORS.text, fontSize: 16 },
  cardSub: { marginTop: 8, color: "rgba(31,27,46,0.75)", fontWeight: "800", lineHeight: 20 },

  row: { marginTop: 14, flexDirection: "row", gap: 10, flexWrap: "wrap" },
  planBtn: {
    flexGrow: 1,
    height: 50,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    ...SHADOW.card,
    minWidth: "30%",
  },
  planBtnText: { color: "white", fontWeight: "900" },

  hint: {
    marginTop: 14,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(31,27,46,0.04)",
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  hintText: { flex: 1, color: "rgba(31,27,46,0.70)", fontWeight: "800", lineHeight: 20 },

  hero: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOW.card,
  },
  heroTitle: { fontWeight: "900", color: COLORS.text, fontSize: 16 },
  heroText: { marginTop: 10, color: "rgba(31,27,46,0.75)", fontWeight: "800", lineHeight: 20 },

  pillRow: { marginTop: 12, flexDirection: "row", gap: 10, flexWrap: "wrap" },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "rgba(109,76,247,0.10)",
  },
  pillText: { fontWeight: "900", color: COLORS.primary },

  todayBox: {
    marginTop: 14,
    borderRadius: RADIUS.xl,
    backgroundColor: "rgba(31,27,46,0.04)",
    padding: 14,
  },
  todayTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  todayTitle: { fontWeight: "900", color: COLORS.text },
  todayValue: { marginTop: 10, fontSize: 26, fontWeight: "900", color: COLORS.primary },
  todaySub: { marginTop: 6, color: "rgba(31,27,46,0.70)", fontWeight: "800", lineHeight: 20 },

  badgeWarn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "rgba(109,76,247,0.10)",
  },
  badgeText: { fontWeight: "900", color: COLORS.primary, fontSize: 12 },

  badgeOk: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.primary,
  },
  badgeTextOk: { fontWeight: "900", color: "white", fontSize: 12 },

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

  ghostBtn: {
    marginTop: 10,
    height: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(109,76,247,0.10)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  ghostText: { color: COLORS.primary, fontWeight: "900" },
});
