import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";
import { getDailyWrap, upsertDailyWrap } from "../database/repositories/dailyWrapRepo";
import { todayKey } from "../utils/dates";

export default function DailyWrapScreen({ navigation }) {
  const [gratitude, setGratitude] = useState("");
  const [reflection, setReflection] = useState("");
  const [dua, setDua] = useState("");
  const [mood, setMood] = useState(0);

  useEffect(() => {
    (async () => {
      const w = await getDailyWrap(todayKey());
      if (w) {
        setGratitude(w.gratitude || "");
        setReflection(w.reflection || "");
        setDua(w.dua || "");
        setMood(Number(w.mood || 0));
      }
    })();
  }, []);

  const save = async () => {
    await upsertDailyWrap({ gratitude, reflection, dua, mood });
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()} activeOpacity={0.9}>
          <MaterialCommunityIcons name="arrow-right" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>ملخص اليوم</Text>
          <Text style={styles.sub}>{todayKey()}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>نعمة اليوم</Text>
        <TextInput value={gratitude} onChangeText={setGratitude} style={styles.input} placeholder="اكتب نعمة واحدة…" placeholderTextColor="rgba(31,27,46,0.35)" />

        <Text style={styles.label}>محاسبة لطيفة</Text>
        <TextInput value={reflection} onChangeText={setReflection} style={[styles.input, { height: 92 }]} multiline placeholder="شيء أصلحه بهدوء…" placeholderTextColor="rgba(31,27,46,0.35)" />

        <Text style={styles.label}>دعاء</Text>
        <TextInput value={dua} onChangeText={setDua} style={[styles.input, { height: 72 }]} multiline placeholder="اكتب دعاء مختصر…" placeholderTextColor="rgba(31,27,46,0.35)" />

        <Text style={styles.label}>مزاج (0–5)</Text>
        <View style={styles.moodRow}>
          {[0,1,2,3,4,5].map((x) => (
            <TouchableOpacity key={x} style={[styles.moodPill, mood === x && styles.moodPillOn]} onPress={() => setMood(x)} activeOpacity={0.9}>
              <Text style={[styles.moodText, mood === x && styles.moodTextOn]}>{x}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.btn} activeOpacity={0.9} onPress={save}>
          <MaterialCommunityIcons name="content-save" size={18} color="white" />
          <Text style={styles.btnText}>حفظ</Text>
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

  card: { marginTop: 12, backgroundColor: COLORS.card, borderRadius: RADIUS.xl, padding: SPACING.lg, ...SHADOW.card },
  label: { marginTop: 8, fontWeight: "900", color: COLORS.text },
  input: { marginTop: 8, borderRadius: RADIUS.lg, padding: 12, backgroundColor: "rgba(31,27,46,0.06)", color: COLORS.text, fontWeight: "800" },
  moodRow: { flexDirection: "row", gap: 8, marginTop: 10, flexWrap: "wrap" },
  moodPill: { width: 44, height: 44, borderRadius: 14, backgroundColor: "rgba(109,76,247,0.10)", alignItems: "center", justifyContent: "center" },
  moodPillOn: { backgroundColor: COLORS.primary },
  moodText: { fontWeight: "900", color: COLORS.primary },
  moodTextOn: { color: "white" },

  btn: { marginTop: 14, height: 52, borderRadius: RADIUS.lg, backgroundColor: COLORS.primary, ...SHADOW.card, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" },
  btnText: { color: "white", fontWeight: "900" },
});