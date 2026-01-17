// ✅ فقط عدّل هالجزء: زر "ابدأ" يكون بالنص + السكرول مضبوط
// (بدون تغيير أي شيء تاني)

import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
} from "react-native";
import * as Haptics from "expo-haptics";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";

const MINUTE_OPTIONS = [5, 10, 15, 20];
const GOAL_OPTIONS = [33, 100, 300, 1000];

const PHRASES = [
  { id: "subhan", label: "سُبْحَانَ اللَّه" },
  { id: "hamd", label: "الْحَمْدُ لِلَّه" },
  { id: "takbeer", label: "اللَّهُ أَكْبَر" },
  { id: "tahleel", label: "لَا إِلٰهَ إِلَّا اللَّه" },
  { id: "salawat", label: "اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّد" },
  { id: "istighfar", label: "أَسْتَغْفِرُ اللَّه" },
];

export default function TasbeehSessionScreen({ navigation, route }) {
  const [phraseId, setPhraseId] = useState(route?.params?.phraseId || PHRASES[0].id);
  const phrase = useMemo(() => PHRASES.find((p) => p.id === phraseId) || PHRASES[0], [phraseId]);

  const [minutes, setMinutes] = useState(Number(route?.params?.minutes || 10));
  const [goal, setGoal] = useState(Number(route?.params?.goal || 33));

  const durationSec = useMemo(() => Math.max(60, Number(minutes) * 60), [minutes]);

  const [running, setRunning] = useState(false);
  const [secLeft, setSecLeft] = useState(durationSec);
  const [count, setCount] = useState(0);
  const [completed, setCompleted] = useState(false);

  const mmss = useMemo(() => {
    const m = Math.floor(secLeft / 60);
    const s = secLeft % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }, [secLeft]);

  useEffect(() => {
    if (running || completed) return;
    setSecLeft(durationSec);
  }, [durationSec, running, completed]);

  useEffect(() => {
    if (!running) return;
    if (secLeft <= 0) return;

    const t = setInterval(() => setSecLeft((p) => Math.max(0, p - 1)), 1000);
    return () => clearInterval(t);
  }, [running, secLeft]);

  useEffect(() => {
    if (secLeft !== 0) return;
    if (completed) return;

    (async () => {
      setRunning(false);

      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {}

      Alert.alert(
        "انتهى الوقت",
        `أحسنت.\nالذكر: ${phrase.label}\nالعدد: ${count}/${goal}`,
        [{ text: "تمام" }]
      );
    })();
  }, [secLeft, completed, phrase.label, count, goal]);

  const canEdit = !running && !completed && count === 0 && secLeft === durationSec;

  const toggleRun = async () => {
    if (completed) {
      navigation.goBack();
      return;
    }
    if (!running) {
      try {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {}
    }
    setRunning((p) => !p);
  };

  const resetAll = async () => {
    if (running) return;
    setCompleted(false);
    setCount(0);
    setSecLeft(durationSec);
  };

  const tapCount = async () => {
    if (!running || completed) return;

    setCount((prev) => {
      const next = Math.min(prev + 1, goal);
      return next;
    });

    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
  };

  useEffect(() => {
    if (completed) return;
    if (count < goal) return;

    (async () => {
      setRunning(false);
      setCompleted(true);

      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {}

      Alert.alert(
        "بارك الله فيك",
        `تمّ الهدف بنجاح.\n${phrase.label}\n${goal} مرة`,
        [{ text: "الحمد لله" }]
      );
    })();
  }, [count, goal, completed, phrase.label]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.card}>
        {/* Header */}
        <View style={styles.headRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.9} style={styles.iconBtn}>
            <MaterialCommunityIcons name="arrow-right" size={18} color={COLORS.text} />
          </TouchableOpacity>

          <View style={{ flex: 1 }}>
            <Text style={styles.title}>جلسة تسبيح</Text>
            <Text style={styles.sub}>وقت + عدّاد + هدف</Text>
          </View>

          <TouchableOpacity onPress={resetAll} activeOpacity={0.9} style={styles.iconBtn}>
            <MaterialCommunityIcons name="restore" size={18} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        {/* Phrase selector */}
        <View style={styles.block}>
          <Text style={styles.blockTitle}>الذكر</Text>
          <View style={styles.chipsRow}>
            {PHRASES.map((p) => {
              const on = p.id === phraseId;
              return (
                <TouchableOpacity
                  key={p.id}
                  activeOpacity={0.9}
                  disabled={!canEdit}
                  onPress={() => setPhraseId(p.id)}
                  style={[styles.chip, on && styles.chipOn, !canEdit && styles.chipDisabled]}
                >
                  <Text style={[styles.chipText, on && { color: "white" }]} numberOfLines={1}>
                    {p.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {!canEdit && <Text style={styles.hint}>لا يمكن تغيير الذكر أثناء الجلسة.</Text>}
        </View>

        {/* Minutes */}
        <View style={styles.block}>
          <Text style={styles.blockTitle}>المدة</Text>
          <View style={styles.chipsRow}>
            {MINUTE_OPTIONS.map((m) => {
              const on = Number(minutes) === m;
              return (
                <TouchableOpacity
                  key={m}
                  activeOpacity={0.9}
                  disabled={!canEdit}
                  onPress={() => setMinutes(m)}
                  style={[styles.chipSmall, on && styles.chipOn, !canEdit && styles.chipDisabled]}
                >
                  <Text style={[styles.chipText, on && { color: "white" }]}>{m} د</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Goal */}
        <View style={styles.block}>
          <Text style={styles.blockTitle}>الهدف</Text>
          <View style={styles.chipsRow}>
            {GOAL_OPTIONS.map((g) => {
              const on = Number(goal) === g;
              return (
                <TouchableOpacity
                  key={g}
                  activeOpacity={0.9}
                  disabled={!canEdit}
                  onPress={() => setGoal(g)}
                  style={[styles.chipSmall, on && styles.chipOn, !canEdit && styles.chipDisabled]}
                >
                  <Text style={[styles.chipText, on && { color: "white" }]}>{g}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Timer */}
        <View style={styles.timerPill}>
          <Text style={styles.timer}>{mmss}</Text>
        </View>

        {/* Counter */}
        <View style={styles.counterRow}>
          <View style={styles.counterPill}>
            <Text style={styles.counterNum}>{count}</Text>
            <Text style={styles.counterSlash}>/</Text>
            <Text style={styles.counterNumMuted}>{goal}</Text>
          </View>
        </View>

        {/* Big circle tap button */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={tapCount}
          disabled={!running || completed}
          style={[styles.bigTap, (!running || completed) && { opacity: 0.55 }]}
        >
          <Text style={styles.bigTapText}>{phrase.label}</Text>
          <Text style={styles.bigTapSub}>{running ? "اضغط للتسبيح" : completed ? "تمت" : "ابدأ ثم اضغط"}</Text>
        </TouchableOpacity>

        {/* Start/Pause (✅ زر ابدأ بالنص فقط) */}
        <TouchableOpacity
          style={[styles.btn, completed ? styles.btnDone : null]}
          activeOpacity={0.9}
          onPress={toggleRun}
        >
          <Text style={styles.btnText}>
            {completed ? "انتهت الجلسة" : running ? "إيقاف مؤقت" : "ابدأ"}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingTop: 56, paddingHorizontal: SPACING.md, direction: "rtl" },

  // ✅ ضبط السكرول: يخلي المحتوى يتمدد ويعطي مسافة تحت
  scrollContent: {
    paddingBottom: 110,
  },

  card: { backgroundColor: COLORS.card, borderRadius: RADIUS.xl, padding: SPACING.lg, ...SHADOW.card },

  headRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 6 },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "rgba(31,27,46,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },

  title: { fontSize: 18, fontWeight: "900", color: COLORS.text },
  sub: { marginTop: 4, color: COLORS.muted, fontWeight: "700" },

  block: { marginTop: 12 },
  blockTitle: { fontWeight: "900", color: COLORS.text, marginBottom: 10 },

  chipsRow: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  chip: {
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: "rgba(31,27,46,0.06)",
    alignItems: "center",
    justifyContent: "center",
    maxWidth: "100%",
  },
  chipSmall: {
    height: 42,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: "rgba(31,27,46,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  chipOn: { backgroundColor: COLORS.primary },
  chipDisabled: { opacity: 0.6 },
  chipText: { fontWeight: "900", color: COLORS.text },

  hint: { marginTop: 8, color: "rgba(31,27,46,0.55)", fontWeight: "800" },

  timerPill: {
    marginTop: 16,
    paddingVertical: 14,
    paddingHorizontal: 26,
    borderRadius: 999,
    backgroundColor: "rgba(31,27,46,0.06)",
    alignSelf: "center",
  },
  timer: { fontSize: 34, fontWeight: "900", color: COLORS.text, letterSpacing: 1 },

  counterRow: { marginTop: 14, alignItems: "center" },
  counterPill: {
    minWidth: 140,
    height: 44,
    borderRadius: 18,
    backgroundColor: "rgba(109,76,247,0.08)",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 12,
  },
  counterNum: { fontWeight: "900", color: COLORS.text, fontSize: 18 },
  counterNumMuted: { fontWeight: "900", color: "rgba(31,27,46,0.55)", fontSize: 18 },
  counterSlash: { fontWeight: "900", color: "rgba(31,27,46,0.35)", fontSize: 18 },

  bigTap: {
    marginTop: 14,
    borderRadius: 999,
    backgroundColor: COLORS.primary,
    ...SHADOW.card,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    width: 150,
    alignSelf: "center",
    paddingVertical: 18,
  },
  bigTapText: { color: "white", fontWeight: "900", fontSize: 18, textAlign: "center" },
  bigTapSub: { marginTop: 8, color: "rgba(255,255,255,0.90)", fontWeight: "800", textAlign: "center" },

  btn: {
    marginTop: 14,
    height: 52,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(31,27,46,0.92)",
    ...SHADOW.card,
    alignItems: "center",
    justifyContent: "center",
  },
  btnDone: { backgroundColor: "#22C7B8" },
  btnText: { color: "white", fontWeight: "900" },
});
