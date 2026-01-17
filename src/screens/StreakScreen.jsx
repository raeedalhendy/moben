import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";
import { getCurrentStreak, getLongestStreak } from "../database/repositories/statsRepo";
import { canUseStreakSaveThisWeek, useStreakSaveToday } from "../database/repositories/streakRepo";

export default function StreakScreen({ navigation }) {
  const [current, setCurrent] = useState(0);
  const [best, setBest] = useState(0);
  const [canSave, setCanSave] = useState(false);

  const load = async () => {
    setCurrent(await getCurrentStreak().catch(() => 0));
    setBest(await getLongestStreak().catch(() => 0));
    setCanSave(await canUseStreakSaveThisWeek().catch(() => false));
  };

  useEffect(() => { load(); }, []);

  const doSave = async () => {
    if (!canSave) return;
    Alert.alert("إنقاذ السلسلة", "سيتم استخدام إنقاذ السلسلة للأسبوع الحالي. متابعة؟", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "متابعة",
        style: "default",
        onPress: async () => {
          await useStreakSaveToday().catch(() => null);
          await load();
          Alert.alert("تم", "تم حفظ الإنقاذ لهذا الأسبوع.");
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()} activeOpacity={0.9}>
          <MaterialCommunityIcons name="arrow-right" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>سلسلة الالتزام</Text>
          <Text style={styles.sub}>ثبات تدريجي… بدون ضغط</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.big}>{current} يوم</Text>
        <Text style={styles.small}>السلسلة الحالية</Text>

        <View style={{ height: 12 }} />

        <Text style={styles.big2}>{best} يوم</Text>
        <Text style={styles.small}>أطول سلسلة</Text>

        <TouchableOpacity
          style={[styles.btn, !canSave && { opacity: 0.55 }]}
          activeOpacity={0.9}
          onPress={doSave}
          disabled={!canSave}
        >
          <MaterialCommunityIcons name="lifebuoy" size={18} color="white" />
          <Text style={styles.btnText}>{canSave ? "إنقاذ السلسلة (مرة بالأسبوع)" : "تم استخدام الإنقاذ هذا الأسبوع"}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingTop: 56, paddingHorizontal: SPACING.md },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconBtn: { width: 44, height: 44, borderRadius: 16, backgroundColor: "rgba(109,76,247,0.10)", alignItems: "center", justifyContent: "center" },
  title: { fontSize: 20, fontWeight: "900", color: COLORS.text },
  sub: { marginTop: 6, color: COLORS.muted, fontWeight: "700" },

  card: { marginTop: 12, backgroundColor: COLORS.card, borderRadius: RADIUS.xl, padding: SPACING.lg, ...SHADOW.card, alignItems: "center" },
  big: { fontSize: 44, fontWeight: "900", color: COLORS.text },
  big2: { fontSize: 34, fontWeight: "900", color: COLORS.text },
  small: { marginTop: 4, fontWeight: "800", color: "rgba(31,27,46,0.65)" },

  btn: { marginTop: 14, height: 52, width: "100%", borderRadius: RADIUS.lg, backgroundColor: COLORS.primary, ...SHADOW.card, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" },
  btnText: { color: "white", fontWeight: "900" },
});