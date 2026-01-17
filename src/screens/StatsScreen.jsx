import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";
import { getStatsSummary, getCurrentStreak, getLongestStreak, getLast7Days } from "../database/repositories/statsRepo";

export default function StatsScreen({ navigation }) {
  const [loading, setLoading] = useState(true);

  const [summary, setSummary] = useState({
    totalDays: 0,
    committedDays: 0,
    totalPages: 0,
    maxPagesInDay: 0,
  });

  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [last7, setLast7] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const s = await getStatsSummary();
      const cs = await getCurrentStreak();
      const ls = await getLongestStreak();
      const l7 = await getLast7Days();

      setSummary(s);
      setStreak(cs);
      setBestStreak(ls);
      setLast7(l7);
    } catch (e) {
      console.log("Stats load error:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = navigation.addListener("focus", load);
    load();
    return unsub;
  }, [navigation, load]);

  const StatCard = ({ title, value, icon }) => (
    <View style={styles.card}>
      <View style={styles.cardIcon}>
        <MaterialCommunityIcons name={icon} size={20} color={COLORS.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardValue}>{loading ? "..." : String(value)}</Text>
      </View>
    </View>
  );

  const Header = () => (
    <View>
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>الإحصائيات</Text>
          <Text style={styles.sub}>
            {loading ? "جارِ التحميل..." : "ملخص التزامك من قاعدة البيانات"}
          </Text>
        </View>

        <TouchableOpacity style={styles.iconBtn} onPress={load} activeOpacity={0.9}>
          <MaterialCommunityIcons name="refresh" size={20} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      <StatCard title="الأيام الملتزم فيها" value={`${summary.committedDays}`} icon="calendar-check" />
      <StatCard title="مجموع صفحات القرآن" value={`${summary.totalPages}`} icon="book-open-variant" />
      <StatCard title="الستريك الحالي" value={`${streak}`} icon="fire" />
      <StatCard title="أطول ستريك" value={`${bestStreak}`} icon="trophy-outline" />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>آخر 7 أيام</Text>
      </View>
    </View>
  );

  return (
    <FlatList
      style={styles.container}
      data={last7}
      keyExtractor={(i) => i.date}
      ListHeaderComponent={<Header />}
      contentContainerStyle={{ paddingBottom: 110 }}
      showsVerticalScrollIndicator={false}
      onRefresh={load}
      refreshing={loading}
      renderItem={({ item }) => {
        const ok = item.quran_pages > 0 || item.morning_azkar === 1 || item.evening_azkar === 1;

        return (
          <View style={styles.rowItem}>
            <Text style={styles.rowDate}>{item.date}</Text>
            <Text style={styles.rowMeta}>
              قرآن: {item.quran_pages} • صباح: {item.morning_azkar ? "✓" : "—"} • مساء:{" "}
              {item.evening_azkar ? "✓" : "—"}
            </Text>

            <View style={[styles.badge, ok ? styles.badgeOn : styles.badgeOff]}>
              <Text style={styles.badgeText}>{ok ? "ملتزم" : "فارغ"}</Text>
            </View>
          </View>
        );
      }}
      ListEmptyComponent={
        !loading ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>لا توجد بيانات بعد. ابدأ اليوم وسيظهر كل شيء هنا.</Text>
          </View>
        ) : null
      }
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingTop: 56, paddingHorizontal: SPACING.md,direction:"rtl" },

  topRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: SPACING.md },
  title: { fontSize: 20, fontWeight: "900", color: COLORS.text },
  sub: { marginTop: 6, color: COLORS.muted, fontWeight: "700" },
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
    marginTop: 12,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...SHADOW.card,
  },
  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { fontWeight: "900", color: COLORS.muted },
  cardValue: { marginTop: 6, fontWeight: "900", color: COLORS.text, fontSize: 18 },

  section: { marginTop: 16, marginBottom: 6 },
  sectionTitle: { fontWeight: "900", color: COLORS.text, fontSize: 16 },

  rowItem: {
    marginTop: 10,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    ...SHADOW.card,
  },
  rowDate: { fontWeight: "900", color: COLORS.text },
  rowMeta: { marginTop: 6, color: "rgba(31,27,46,0.70)", fontWeight: "800" },

  badge: {
    marginTop: 10,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeOn: { backgroundColor: "rgba(34,199,184,0.18)" },
  badgeOff: { backgroundColor: "rgba(31,27,46,0.06)" },
  badgeText: { fontWeight: "900", color: COLORS.text },

  empty: {
    marginTop: 14,
    padding: SPACING.md,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    ...SHADOW.card,
  },
  emptyText: { color: "rgba(31,27,46,0.70)", fontWeight: "800", lineHeight: 20 },
});
