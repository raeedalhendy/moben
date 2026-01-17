import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";

export default function PrayerTimesAndDuas({ prayerTimes, duas }) {
  // prayerTimes مثال: { fajr:"05:12", sunrise:"06:35", dhuhr:"12:03", asr:"15:18", maghrib:"17:32", isha:"18:55" }

  const [tab, setTab] = useState("times"); // times | duas

  const items = useMemo(() => {
    const list = Array.isArray(duas) ? duas : [];
    return list.slice(0, 8); // عرض سريع (غير الرقم إذا بدك)
  }, [duas]);

  const PT = prayerTimes || {
    fajr: "--:--",
    sunrise: "--:--",
    dhuhr: "--:--",
    asr: "--:--",
    maghrib: "--:--",
    isha: "--:--",
  };

  const timesRows = [
    { key: "fajr", label: "الفجر", icon: "weather-sunset-up", time: PT.fajr },
    { key: "sunrise", label: "الشروق", icon: "white-balance-sunny", time: PT.sunrise },
    { key: "dhuhr", label: "الظهر", icon: "weather-sunny-alert", time: PT.dhuhr },
    { key: "asr", label: "العصر", icon: "weather-partly-cloudy", time: PT.asr },
    { key: "maghrib", label: "المغرب", icon: "weather-sunset-down", time: PT.maghrib },
    { key: "isha", label: "العشاء", icon: "moon-waning-crescent", time: PT.isha },
  ];

  return (
    <View style={styles.wrap}>
      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => setTab("times")}
          style={[styles.tabBtn, tab === "times" && styles.tabBtnActive]}
        >
          <MaterialCommunityIcons
            name="clock-outline"
            size={18}
            color={tab === "times" ? "white" : "rgba(31,27,46,0.55)"}
          />
          <Text style={[styles.tabText, tab === "times" && styles.tabTextActive]}>أوقات الصلاة</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => setTab("duas")}
          style={[styles.tabBtn, tab === "duas" && styles.tabBtnActive]}
        >
          <MaterialCommunityIcons
            name="hands-pray"
            size={18}
            color={tab === "duas" ? "white" : "rgba(31,27,46,0.55)"}
          />
          <Text style={[styles.tabText, tab === "duas" && styles.tabTextActive]}>أدعية</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {tab === "times" ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>أوقات الصلاة اليوم</Text>

          <View style={{ marginTop: 10, gap: 10 }}>
            {timesRows.map((r) => (
              <View key={r.key} style={styles.timeRow}>
                <View style={styles.timeIcon}>
                  <MaterialCommunityIcons name={r.icon} size={18} color={COLORS.primary} />
                </View>
                <Text style={styles.timeLabel}>{r.label}</Text>
                <Text style={styles.timeValue}>{r.time}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>أدعية مختارة</Text>

          <FlatList
            data={items}
            keyExtractor={(it) => String(it.id)}
            scrollEnabled={false}
            contentContainerStyle={{ marginTop: 10, gap: 10 }}
            renderItem={({ item }) => (
              <View style={styles.duaBox}>
                <Text style={styles.duaTitle}>{item.title}</Text>
                <Text style={styles.duaText}>{item.text}</Text>
                {!!item.source && <Text style={styles.duaSource}>{item.source}</Text>}
              </View>
            )}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: SPACING.md },

  tabs: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  tabBtn: {
    flex: 1,
    height: 46,
    borderRadius: 999,
    backgroundColor: "rgba(31,27,46,0.06)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  tabBtnActive: {
    backgroundColor: COLORS.primary,
    ...SHADOW.card,
  },
  tabText: {
    fontWeight: "900",
    color: "rgba(31,27,46,0.65)",
  },
  tabTextActive: { color: "white" },

  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOW.card,
  },
  cardTitle: { fontSize: 16, fontWeight: "900", color: COLORS.text },

  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 6,
  },
  timeIcon: {
    width: 34,
    height: 34,
    borderRadius: 14,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  timeLabel: { flex: 1, fontWeight: "900", color: COLORS.text },
  timeValue: { fontWeight: "900", color: COLORS.primary },

  duaBox: {
    backgroundColor: "rgba(31,27,46,0.04)",
    borderRadius: RADIUS.lg,
    padding: 12,
  },
  duaTitle: { fontWeight: "900", color: COLORS.text, marginBottom: 6 },
  duaText: { color: "rgba(31,27,46,0.85)", fontWeight: "700", lineHeight: 26, textAlign: "right" },
  duaSource: { marginTop: 8, color: "rgba(31,27,46,0.45)", fontWeight: "800" },
});
