// src/screens/AzkarScreen.js
import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Svg, { Circle } from "react-native-svg";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";
import morningData from "../data/azkar_morning.json";
import eveningData from "../data/azkar_evening.json";

import { setAzkarDoneToday, getProgressByDate } from "../database/repositories/progressRepo";
import { getAzkarCountsToday, setZekrCountToday, resetAzkarTypeToday } from "../database/repositories/azkarRepo";
import { todayKey } from "../utils/dates";

function ProgressRing({ size = 84, stroke = 10, progress = 0, title, subtitle, icon, onPress }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, progress));
  const dash = c * (1 - pct);

  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={styles.ringCard}>
      <View style={{ width: size, height: size }}>
        <View pointerEvents="none">
          <Svg width={size} height={size}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke="rgba(31,27,46,0.10)"
              strokeWidth={stroke}
              fill="none"
            />
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={COLORS.primary}
              strokeWidth={stroke}
              fill="none"
              strokeDasharray={`${c} ${c}`}
              strokeDashoffset={dash}
              strokeLinecap="round"
              rotation="-90"
              origin={`${size / 2}, ${size / 2}`}
            />
          </Svg>
        </View>

        <View style={styles.ringCenter} pointerEvents="none">
          <MaterialCommunityIcons name={icon} size={22} color={COLORS.primary} />
          <Text style={styles.ringPct}>{Math.round(pct * 100)}%</Text>
        </View>
      </View>

      <Text style={styles.ringTitle}>{title}</Text>
      <Text style={styles.ringSub}>{subtitle}</Text>
    </TouchableOpacity>
  );
}

function TabBtn({ label, active, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={[styles.tabBtn, active && styles.tabBtnActive]}>
      <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function AzkarScreen() {
  // ------------------ STATES ------------------
  const [mode, setMode] = useState("hub"); // hub | list
  const [tab, setTab] = useState("morning"); // morning | evening
  const [loading, setLoading] = useState(false);

  const [counts, setCounts] = useState({});
  const [doneFlag, setDoneFlag] = useState(false);

  const [hubProgress, setHubProgress] = useState({
    morning: { done: 0, total: 1, pct: 0 },
    evening: { done: 0, total: 1, pct: 0 },
  });

  // ------------------ MEMOS ------------------
  const allDataForTab = useMemo(() => (tab === "morning" ? morningData : eveningData), [tab]);

  const totalTarget = useMemo(() => allDataForTab.reduce((s, z) => s + (z.target ?? 1), 0), [allDataForTab]);

  const totalDone = useMemo(
    () => allDataForTab.reduce((s, z) => s + Math.min((counts[z.id] ?? 0), z.target ?? 1), 0),
    [allDataForTab, counts]
  );

  // ✅ صار التفعيل لما كل الأذكار تكتمل
  const canMarkDone = useMemo(() => {
    if (!allDataForTab?.length) return false;
    return allDataForTab.every((z) => (counts[z.id] ?? 0) >= (z.target ?? 1));
  }, [allDataForTab, counts]);

  // ✅ البيانات المعروضة في LIST: كل الأذكار
  const listData = useMemo(() => allDataForTab, [allDataForTab]);

  // ------------------ LOADERS ------------------
  const loadTab = async (type) => {
    setLoading(true);
    try {
      const res = await getAzkarCountsToday(type);
      const dateKey = res?.dateKey || todayKey();
      const map = res?.counts || {};
      setCounts(map);

      const p = await getProgressByDate(dateKey);
      const isDone = type === "morning" ? p?.morning_azkar === 1 : p?.evening_azkar === 1;
      setDoneFlag(!!isDone);
    } catch (e) {
      console.log("Azkar loadTab ERROR:", e);
      setCounts({});
      setDoneFlag(false);
    } finally {
      setLoading(false);
    }
  };

  const computeHubProgressForType = async (type) => {
    const d = type === "morning" ? morningData : eveningData;
    const res = await getAzkarCountsToday(type);
    const map = res?.counts || {};
    const totalT = d.reduce((s, z) => s + (z.target ?? 1), 0);
    const totalD = d.reduce((s, z) => s + Math.min((map[z.id] ?? 0), z.target ?? 1), 0);
    return { done: totalD, total: totalT || 1, pct: totalT ? totalD / totalT : 0 };
  };

  const loadHubProgress = async () => {
    try {
      const m = await computeHubProgressForType("morning");
      const e = await computeHubProgressForType("evening");
      setHubProgress({ morning: m, evening: e });
    } catch (e) {
      console.log("Azkar hubProgress ERROR:", e);
    }
  };

  useEffect(() => {
    loadHubProgress();
  }, []);

  // ------------------ NAV / FLOW ------------------
  const openList = async (type) => {
    setTab(type);
    await loadTab(type);
    setMode("list");
  };

  const goHub = async () => {
    setMode("hub");
    await loadHubProgress();
  };

  // ------------------ ACTIONS ------------------
  const setCount = async (zekrId, next) => {
    try {
      const saved = await setZekrCountToday(tab, zekrId, next);
      setCounts((prev) => ({ ...prev, [zekrId]: saved }));
    } catch (e) {
      console.log("setCount ERROR:", e);
    }
  };

  const markDone = async () => {
    if (!canMarkDone) return;
    await setAzkarDoneToday(tab, true);
    setDoneFlag(true);
    await loadHubProgress();
  };

  const undoDone = async () => {
    await setAzkarDoneToday(tab, false);
    setDoneFlag(false);
    await loadHubProgress();
  };

  const resetAll = async () => {
    await resetAzkarTypeToday(tab);
    await setAzkarDoneToday(tab, false);
    await loadTab(tab);
    await loadHubProgress();
  };

  // ------------------ UI: HUB ------------------
  if (mode === "hub") {
    return (
      <View style={styles.container}>
        <View style={styles.topCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>الأذكار</Text>
            <Text style={styles.sub}>اليوم {todayKey()} • اختر صباح أو مساء</Text>
          </View>

          <TouchableOpacity style={styles.iconBtn} onPress={loadHubProgress} activeOpacity={0.9}>
            <MaterialCommunityIcons name="refresh" size={20} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.hubRow}>
          <ProgressRing
            title="الصباح"
            subtitle={`${hubProgress.morning.done}/${hubProgress.morning.total}`}
            icon="weather-sunny"
            progress={hubProgress.morning.pct}
            onPress={async () => openList("morning")}
          />
          <ProgressRing
            title="المساء"
            subtitle={`${hubProgress.evening.done}/${hubProgress.evening.total}`}
            icon="weather-night"
            progress={hubProgress.evening.pct}
            onPress={async () => openList("evening")}
          />
        </View>

        <View style={styles.hintCard}>
          <MaterialCommunityIcons name="lightbulb-on-outline" size={18} color={COLORS.primary} />
          <Text style={styles.hintText}>
            افتح الصباح أو المساء، وعدّ كل ذكر حتى يصل لهدفه، وبعدها تقدر تضع “تمت الأذكار”.
          </Text>
        </View>
      </View>
    );
  }

  // ------------------ UI: LIST (كل الأذكار) ------------------
  return (
    <View style={styles.container}>
      <View style={styles.topCard}>
        <TouchableOpacity style={styles.iconBtn} onPress={goHub} activeOpacity={0.9}>
          <MaterialCommunityIcons name="arrow-right" size={20} color={COLORS.text} />
        </TouchableOpacity>

        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{tab === "morning" ? "أذكار الصباح" : "أذكار المساء"}</Text>
          <Text style={styles.sub}>
            {loading ? "جارٍ التحميل..." : `التقدّم: ${totalDone}/${totalTarget}`}
          </Text>
        </View>

        <TouchableOpacity style={styles.iconBtn} onPress={resetAll} activeOpacity={0.9}>
          <MaterialCommunityIcons name="restore" size={20} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.tabs}>
        <TabBtn label="الصباح" active={tab === "morning"} onPress={async () => openList("morning")} />
        <TabBtn label="المساء" active={tab === "evening"} onPress={async () => openList("evening")} />
      </View>

      <View style={styles.pickCard}>
        <Text style={styles.pickTitle}>التقدّم اليومي</Text>
        <Text style={styles.pickSub}>
          المُنجز: {totalDone}/{totalTarget}
        </Text>
      </View>

      <TouchableOpacity
        style={[
          styles.doneBtn,
          doneFlag ? styles.doneBtnOn : null,
          !doneFlag && !canMarkDone ? styles.doneBtnDisabled : null,
        ]}
        activeOpacity={0.9}
        onPress={doneFlag ? undoDone : markDone}
      >
        <MaterialCommunityIcons
          name={doneFlag ? "check-circle" : canMarkDone ? "checkbox-blank-circle-outline" : "lock"}
          size={20}
          color="white"
        />
        <Text style={styles.doneText}>
          {doneFlag ? "مكتمل (إلغاء)" : canMarkDone ? "تمت الأذكار" : "أكمل كل الأذكار لتفعيل (مقفول)"}
        </Text>
      </TouchableOpacity>

      <FlatList
        data={listData}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 110 }}
        renderItem={({ item }) => {
          const current = counts[item.id] ?? 0;
          const target = item.target ?? 1;
          const finished = current >= target;

          return (
            <View style={[styles.zekrCard, finished && styles.zekrCardDone]}>
              <View style={styles.statusRow}>
                <View style={styles.statusPill}>
                  <MaterialCommunityIcons
                    name={finished ? "check-circle" : "progress-clock"}
                    size={16}
                    color={finished ? "#22C7B8" : COLORS.primary}
                  />
                  <Text style={styles.statusText}>{finished ? "مكتمل" : "قيد الإنجاز"}</Text>
                </View>
              </View>

              <Text style={styles.zekrText}>{item.text}</Text>

              <View style={styles.counterRow}>
                <TouchableOpacity
                  style={styles.roundBtn}
                  onPress={() => setCount(item.id, current + 1)}
                  activeOpacity={0.9}
                >
                  <MaterialCommunityIcons name="plus" size={18} color={COLORS.primary} />
                </TouchableOpacity>

                <View style={styles.countPill}>
                  <Text style={styles.countNum}>{current}</Text>
                  <Text style={styles.countTarget}>/ {target}</Text>
                </View>

                <TouchableOpacity
                  style={styles.roundBtn}
                  onPress={() => setCount(item.id, Math.max(0, current - 1))}
                  activeOpacity={0.9}
                >
                  <MaterialCommunityIcons name="minus" size={18} color={COLORS.primary} />
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
      />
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

  topCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...SHADOW.card,
  },
  title: { fontSize: 20, fontWeight: "900", color: COLORS.text },
  sub: { marginTop: 6, color: COLORS.muted, fontWeight: "700" },

  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },

  hubRow: { flexDirection: "row", gap: 12, marginTop: SPACING.md },

  ringCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    alignItems: "center",
    ...SHADOW.card,
  },
  ringCenter: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  ringPct: { marginTop: 2, fontWeight: "900", color: COLORS.text },
  ringTitle: { marginTop: 10, fontWeight: "900", color: COLORS.text },
  ringSub: { marginTop: 4, fontWeight: "800", color: "rgba(31,27,46,0.55)" },

  hintCard: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    ...SHADOW.card,
  },
  hintText: { flex: 1, color: "rgba(31,27,46,0.70)", fontWeight: "800", lineHeight: 20 },

  tabs: { flexDirection: "row", gap: 10, marginTop: SPACING.md },
  tabBtn: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    paddingVertical: 12,
    alignItems: "center",
    ...SHADOW.card,
  },
  tabBtnActive: { borderWidth: 1, borderColor: "rgba(109,76,247,0.30)" },
  tabText: { color: "rgba(31,27,46,0.55)", fontWeight: "900" },
  tabTextActive: { color: COLORS.primary },

  pickCard: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    ...SHADOW.card,
  },
  pickTitle: { fontWeight: "900", color: COLORS.text },
  pickSub: { marginTop: 6, color: "rgba(31,27,46,0.65)", fontWeight: "800" },

  doneBtn: {
    marginTop: SPACING.md,
    borderRadius: RADIUS.lg,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: COLORS.primary,
    ...SHADOW.card,
  },
  doneBtnOn: { backgroundColor: "#22C7B8" },
  doneBtnDisabled: { opacity: 0.55 },
  doneText: { color: "white", fontWeight: "900" },

  zekrCard: {
    marginTop: 12,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOW.card,
  },
  zekrCardDone: { borderWidth: 1, borderColor: "rgba(34,199,184,0.35)" },

  statusRow: { flexDirection: "row", justifyContent: "flex-start", marginBottom: 10 },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "rgba(31,27,46,0.06)",
  },
  statusText: { fontWeight: "900", color: "rgba(31,27,46,0.70)" },

  zekrText: { color: COLORS.text, fontWeight: "800", lineHeight: 22 },
  counterRow: { marginTop: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  roundBtn: {
    width: 44,
    height: 44,
    borderRadius: 18,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  countPill: {
    minWidth: 110,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "rgba(31,27,46,0.06)",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
  },
  countNum: { fontSize: 18, fontWeight: "900", color: COLORS.text },
  countTarget: { fontWeight: "900", color: "rgba(31,27,46,0.55)" },
});
