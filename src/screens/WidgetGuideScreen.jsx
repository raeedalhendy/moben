// src/screens/WidgetGuideScreen.js
import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";

export default function WidgetGuideScreen({ navigation }) {
  const defaultTab = Platform.OS === "ios" ? "ios" : "android";
  const [tab, setTab] = useState(defaultTab);

  const steps = useMemo(() => {
    if (tab === "ios") {
      return [
        { icon: "cellphone", text: "افتح الشاشة الرئيسية في جهازك." },
        { icon: "gesture-tap-hold", text: "اضغط مطوّلاً على مساحة فارغة حتى تهتز الأيقونات." },
        { icon: "plus", text: "اضغط زر + بالأعلى لإضافة ويدجت." },
        { icon: "magnify", text: "ابحث عن اسم التطبيق (Quran Coach)." },
        { icon: "widgets-outline", text: "اختر الويدجت، ثم اختر الحجم المناسب." },
        { icon: "check", text: "اضغط إضافة (Add Widget) ثم تم." },
      ];
    }
    return [
      { icon: "cellphone", text: "افتح الشاشة الرئيسية في جهازك." },
      { icon: "gesture-tap-hold", text: "اضغط مطوّلاً على مساحة فارغة." },
      { icon: "widgets-outline", text: "اختر Widgets / الأدوات المصغّرة." },
      { icon: "magnify", text: "ابحث عن اسم التطبيق (Quran Coach)." },
      { icon: "cursor-move", text: "اضغط مطوّلاً على الويدجت واسحبه للشاشة." },
      { icon: "check", text: "تم. سيظهر لك ذكر + آية مختصرة بشكل يومي." },
    ];
  }, [tab]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.9} style={styles.backBtn}>
          <MaterialCommunityIcons name="arrow-right" size={20} color={COLORS.text} />
        </TouchableOpacity>

        <View style={{ flex: 1 }}>
          <Text style={styles.title}>إضافة الويدجت</Text>
          <Text style={styles.sub}>خطوات سريعة لتثبيت الويدجت على الشاشة الرئيسية</Text>
        </View>
      </View>

      {/* Hero */}
      <LinearGradient
        colors={[COLORS.primary, COLORS.primary2]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.heroTitle}>ويدجت السكينة</Text>
          <Text style={styles.heroText}>
            يعرض لك ذكر قصير + آية مختصرة
            {"\n"}
            بدون ما تفتح التطبيق.
          </Text>
        </View>

        <View style={styles.heroIcon}>
          <MaterialCommunityIcons name="widgets-outline" size={40} color="rgba(255,255,255,0.95)" />
        </View>
      </LinearGradient>

      {/* Tabs */}
      <View style={styles.tabsRow}>
        <TouchableOpacity
          onPress={() => setTab("android")}
          activeOpacity={0.9}
          style={[styles.tab, tab === "android" && styles.tabOn]}
        >
          <MaterialCommunityIcons
            name="android"
            size={18}
            color={tab === "android" ? "white" : COLORS.text}
          />
          <Text style={[styles.tabText, tab === "android" && { color: "white" }]}>Android</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setTab("ios")}
          activeOpacity={0.9}
          style={[styles.tab, tab === "ios" && styles.tabOn]}
        >
          <MaterialCommunityIcons
            name="apple"
            size={18}
            color={tab === "ios" ? "white" : COLORS.text}
          />
          <Text style={[styles.tabText, tab === "ios" && { color: "white" }]}>iPhone</Text>
        </TouchableOpacity>
      </View>

      {/* Steps */}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 30 }}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>الخطوات</Text>

          {steps.map((s, idx) => (
            <View key={idx} style={styles.stepRow}>
              <View style={styles.stepIcon}>
                <MaterialCommunityIcons name={s.icon} size={18} color={COLORS.primary} />
              </View>
              <Text style={styles.stepText}>
                <Text style={styles.stepNum}>{idx + 1}. </Text>
                {s.text}
              </Text>
            </View>
          ))}
        </View>

        {/* Notes */}
        <View style={styles.noteCard}>
          <MaterialCommunityIcons name="information-outline" size={18} color="rgba(31,27,46,0.60)" />
          <Text style={styles.noteText}>
            إذا لم يظهر التطبيق ضمن قائمة الويدجت، جرّب تحديث التطبيق أو إعادة تشغيل الجهاز.
          </Text>
        </View>

        {/* Done */}
        <TouchableOpacity
          style={styles.doneBtn}
          activeOpacity={0.9}
          onPress={() => navigation.goBack()}
        >
          <MaterialCommunityIcons name="check-circle-outline" size={18} color="white" />
          <Text style={styles.doneText}>تمام</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingTop: 56, paddingHorizontal: SPACING.md, direction: "rtl" },

  headerRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: SPACING.md },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    ...SHADOW.card,
  },
  title: { fontSize: 20, fontWeight: "900", color: COLORS.text },
  sub: { marginTop: 6, color: COLORS.muted, fontWeight: "700", lineHeight: 18 },

  hero: { borderRadius: RADIUS.xl, padding: SPACING.lg, flexDirection: "row", alignItems: "center", ...SHADOW.card },
  heroTitle: { color: "white", fontSize: 18, fontWeight: "900" },
  heroText: { marginTop: 8, color: "rgba(255,255,255,0.86)", fontWeight: "800", lineHeight: 20 },
  heroIcon: {
    width: 70,
    height: 70,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },

  tabsRow: { flexDirection: "row", gap: 10, marginTop: SPACING.md, marginBottom: 10 },
  tab: {
    flex: 1,
    height: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.card,
    ...SHADOW.card,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  tabOn: { backgroundColor: COLORS.primary },
  tabText: { fontWeight: "900", color: COLORS.text },

  card: { marginTop: 6, backgroundColor: COLORS.card, borderRadius: RADIUS.xl, padding: SPACING.md, ...SHADOW.card },
  cardTitle: { fontWeight: "900", color: COLORS.text, marginBottom: 10, fontSize: 15 },

  stepRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingVertical: 10 },
  stepIcon: {
    width: 34,
    height: 34,
    borderRadius: 14,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  stepText: { flex: 1, color: "rgba(31,27,46,0.85)", fontWeight: "800", lineHeight: 22 },
  stepNum: { fontWeight: "900", color: COLORS.primary },

  noteCard: {
    marginTop: 12,
    backgroundColor: "rgba(31,27,46,0.05)",
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
  noteText: { flex: 1, color: "rgba(31,27,46,0.70)", fontWeight: "800", lineHeight: 20 },

  doneBtn: {
    marginTop: 14,
    height: 52,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    ...SHADOW.card,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  doneText: { color: "white", fontWeight: "900" },
});
