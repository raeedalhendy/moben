import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";
import { ensureChallengesSeeded, listChallenges, getChallengeProgressThisWeek, markChallengeDayDone } from "../database/repositories/challengesRepo";
import { todayKey } from "../utils/dates";

export default function ChallengesScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [progressMap, setProgressMap] = useState({});

  const load = async () => {
    await ensureChallengesSeeded();
    const ch = await listChallenges();
    setItems(ch || []);
    const pm = {};
    for (const c of ch || []) {
      pm[c.id] = await getChallengeProgressThisWeek(c.id);
    }
    setProgressMap(pm);
  };

  useEffect(() => { load(); }, []);

  const toggleToday = async (challengeId) => {
    const p = progressMap[challengeId];
    const today = todayKey();
    const row = (p?.rows || []).find(r => r.day_key === today);
    const next = !(row?.done === 1);
    await markChallengeDayDone(challengeId, today, next);
    await load();
  };

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()} activeOpacity={0.9}>
          <MaterialCommunityIcons name="arrow-right" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>التحديات الأسبوعية</Text>
          <Text style={styles.sub}>هدف صغير… أثر كبير</Text>
        </View>
      </View>

      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ paddingBottom: 40 }}
        renderItem={({ item }) => {
          const prog = progressMap[item.id];
          const doneDays = Number(prog?.doneDays || 0);
          const target = Number(item.target_days || 3);
          const completed = doneDays >= target;

          return (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardSub}>{item.description}</Text>

              <Text style={styles.meta}>تقدم الأسبوع: {doneDays}/{target}</Text>

              <TouchableOpacity
                style={[styles.btn, completed && styles.btnDone]}
                onPress={() => toggleToday(item.id)}
                activeOpacity={0.9}
              >
                <MaterialCommunityIcons name={completed ? "check-circle" : "calendar-check"} size={18} color="white" />
                <Text style={styles.btnText}>{completed ? "مكتمل" : "تسجيل إنجاز اليوم"}</Text>
              </TouchableOpacity>
            </View>
          );
        }}
      />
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
  cardTitle: { fontWeight: "900", color: COLORS.text, fontSize: 16 },
  cardSub: { marginTop: 6, color: "rgba(31,27,46,0.70)", fontWeight: "800", lineHeight: 20 },
  meta: { marginTop: 10, fontWeight: "900", color: "rgba(31,27,46,0.60)" },

  btn: { marginTop: 12, height: 50, borderRadius: RADIUS.lg, backgroundColor: COLORS.primary, ...SHADOW.card, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" },
  btnDone: { backgroundColor: "#22C7B8" },
  btnText: { color: "white", fontWeight: "900" },
});