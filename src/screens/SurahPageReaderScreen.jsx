import React, { useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";
import PressableScale from "../components/PressableScale";
import LoadingOverlay from "../components/LoadingOverlay";

import { getSurahById } from "../services/quranSurahsData";
import { buildSurahPages } from "../services/surahPaging";
import { getSurahPagesDoneMapToday, setSurahPageDoneToday } from "../database/repositories/surahPagesRepo";

import { getSettings, setFontScale as saveFontScale } from "../services/settings";
import { saveLastPosition, getLastPosition } from "../services/lastPosition";
import { RECITERS } from "../services/audioSources";
import { setReciterKey as saveReciterKey } from "../services/settings";

// Ayah-by-ayah audio
import {
  playVersesSequence,
  pauseAyah,
  resumeAyah,
  unloadAyahAudio,
  getAyahPlayerState,
} from "../services/ayahAudioPlayer";

export default function SurahPageReaderScreen({ route, navigation }) {
  const surahId = Number(route?.params?.surahId || 1);
  const pageIndex = Number(route?.params?.pageIndex || 0);
  const startIndexFromRoute = Number.isFinite(Number(route?.params?.startIndex))
    ? Number(route?.params?.startIndex)
    : null;

  const [versesPerPage, setVpp] = useState(8);
  const [fontScale, setFontScale] = useState(1.05);
  const [reciterKey, setReciterKey] = useState("AFASY");

  const [saving, setSaving] = useState(false);
  const [doneMap, setDoneMap] = useState({});

  const [audioLoading, setAudioLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentAyahId, setCurrentAyahId] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const surah = useMemo(() => getSurahById(surahId), [surahId]);
  const verses = useMemo(() => (Array.isArray(surah?.verses) ? surah.verses : []), [surah]);

  const pages = useMemo(() => buildSurahPages(verses, versesPerPage), [verses, versesPerPage]);
  const pageVerses = pages[pageIndex] || [];
  const isDone = !!doneMap[pageIndex];
const recitersList = useMemo(() => Object.values(RECITERS), []);

  const load = async () => {
    const s = await getSettings();
    setVpp(s.versesPerPage);
    setFontScale(s.fontScale);
    setReciterKey(s.reciterKey);

    const m = await getSurahPagesDoneMapToday(surahId);
    setDoneMap(m.doneMap);

    // استرجاع آخر موضع (إن كان ضمن نفس السورة والصفحة)
    const last = await getLastPosition();
    if (last?.surahId === surahId && last?.pageIndex === pageIndex) {
      const idx = Math.max(0, Math.min((pageVerses.length || 1) - 1, last.ayahIndex || 0));
      setCurrentIndex(idx);
      setCurrentAyahId(last.ayahId ?? pageVerses?.[idx]?.id ?? null);
    } else if (startIndexFromRoute != null) {
      const idx = Math.max(0, Math.min((pageVerses.length || 1) - 1, startIndexFromRoute));
      setCurrentIndex(idx);
      setCurrentAyahId(pageVerses?.[idx]?.id ?? null);
    } else {
      setCurrentIndex(0);
      setCurrentAyahId(pageVerses?.[0]?.id ?? null);
    }

    // حفظ آخر موضع بمجرد دخول الصفحة
    const ayahId = pageVerses?.[0]?.id ?? 1;
    await saveLastPosition({ surahId, pageIndex, ayahId, ayahIndex: 0 });
  };

  useEffect(() => { load(); }, [surahId, pageIndex]);

  // cleanup audio on unmount
  useEffect(() => {
    return () => {
      unloadAyahAudio();
    };
  }, []);

  const persistPosition = async (ayahIndex) => {
    const idx = Math.max(0, Math.min((pageVerses.length || 1) - 1, ayahIndex));
    const ayahId = pageVerses?.[idx]?.id ?? null;
    if (!ayahId) return;
    await saveLastPosition({ surahId, pageIndex, ayahId, ayahIndex: idx });
  };

  const startSequence = async (startAtIndex = 0) => {
    if (!pageVerses.length) return;

    const safeStart = Math.max(0, Math.min(pageVerses.length - 1, startAtIndex));
    setAudioLoading(true);

    try {
      await persistPosition(safeStart);

      await playVersesSequence({
        reciterKey,
        surahId,
        verses: pageVerses,
        startIndex: safeStart,
        onAyahChange: async (idx, ayahId) => {
          setCurrentIndex(idx);
          setCurrentAyahId(ayahId);
          setIsPlaying(true);
          await persistPosition(idx);
        },
        onStatus: (st) => {
          if (st?.isLoaded) setIsPlaying(!!st.isPlaying);
        },
        onSequenceEnd: () => {
          setIsPlaying(false);
        },
      });
    } catch (e) {
      console.log("Ayah audio error:", e?.message || e);
      setIsPlaying(false);
    } finally {
      setAudioLoading(false);
    }
  };

  const togglePlay = async () => {
    const st = getAyahPlayerState();

    // إن لم يكن محمّل حالياً → ابدأ من currentIndex (آخر آية محفوظة)
    if (!st?.isPlaying && (currentAyahId == null || st?.surahId !== surahId)) {
      await startSequence(currentIndex || 0);
      return;
    }

    setAudioLoading(true);
    try {
      if (st.isPlaying) {
        await pauseAyah();
        setIsPlaying(false);
      } else {
        await resumeAyah();
        setIsPlaying(true);
      }
    } finally {
      setAudioLoading(false);
    }
  };

  const markDone = async () => {
    setSaving(true);
    try {
      await setSurahPageDoneToday(surahId, pageIndex, true);
      const m = await getSurahPagesDoneMapToday(surahId);
      setDoneMap(m.doneMap);
    } finally {
      setSaving(false);
    }
  };

  const goPrev = async () => {
    const next = Math.max(0, pageIndex - 1);
    setCurrentAyahId(null);
    setCurrentIndex(0);
    unloadAyahAudio();
    await saveLastPosition({ surahId, pageIndex: next, ayahId: 1, ayahIndex: 0 });
    navigation.replace("SurahReader", { surahId, pageIndex: next, startIndex: 0 });
  };

  const goNext = async () => {
    const next = Math.min(pages.length - 1, pageIndex + 1);
    setCurrentAyahId(null);
    setCurrentIndex(0);
    unloadAyahAudio();
    await saveLastPosition({ surahId, pageIndex: next, ayahId: 1, ayahIndex: 0 });
    navigation.replace("SurahReader", { surahId, pageIndex: next, startIndex: 0 });
  };

  const decFont = async () => {
    const v = Math.max(0.85, Number((fontScale - 0.05).toFixed(2)));
    setFontScale(v);
    await saveFontScale(v);
  };

  const incFont = async () => {
    const v = Math.min(1.6, Number((fontScale + 0.05).toFixed(2)));
    setFontScale(v);
    await saveFontScale(v);
  };
  const cycleReciter = async () => {
  const list = recitersList;
  if (!list.length) return;

  const idx = Math.max(0, list.findIndex((r) => r.key === reciterKey));
  const next = list[(idx + 1) % list.length];

  // أوقف الصوت الحالي لتفادي تداخل
  await unloadAyahAudio();
  setIsPlaying(false);

  // احفظ + حدث
  setReciterKey(next.key);
  await saveReciterKey(next.key);

  // (اختياري) إذا بدك يبدأ مباشرة من نفس الآية:
  // await startSequence(currentIndex || 0);
};


  return (
    <View style={styles.container}>
      <LoadingOverlay visible={saving} title="حفظ..." />

      <View style={styles.headerRow}>
  <PressableScale onPress={() => navigation.goBack()} style={styles.headerBtn}>
    <View style={styles.headerBtnInner}>
      <MaterialCommunityIcons name="arrow-right" size={20} color={COLORS.text} />
    </View>
  </PressableScale>

  <View style={{ flex: 1 }}>
    <Text style={styles.headerTitle}>{surah?.name || "السورة"}</Text>
    <Text style={styles.headerSub}>
      {RECITERS?.[reciterKey]?.name || "قارئ"}
    </Text>
  </View>

  {/* Reciter (Quick switch) */}
  <PressableScale onPress={cycleReciter} style={styles.headerBtn}>
    <View style={styles.headerBtnInner}>
      <MaterialCommunityIcons name="account-voice" size={20} color={COLORS.text} />
    </View>
  </PressableScale>

  {/* Audio */}
  <PressableScale onPress={togglePlay} style={styles.headerBtn}>
    <View style={styles.headerBtnInner}>
      <MaterialCommunityIcons
        name={audioLoading ? "loading" : isPlaying ? "pause-circle" : "play-circle"}
        size={22}
        color={COLORS.text}
      />
    </View>
  </PressableScale>

  {/* Font */}
        <View style={[{gap:5}]}>
            <PressableScale onPress={incFont} style={styles.headerBtn}>
                <View style={styles.headerBtnInner}>
                <MaterialCommunityIcons name="format-font-size-increase" size={20} color={COLORS.text} />
                </View>
            </PressableScale>
                        <PressableScale onPress={decFont} style={styles.headerBtn}>
                <View style={styles.headerBtnInner}>
                <MaterialCommunityIcons name="format-font-size-decrease" size={20} color={COLORS.text} />
                </View>
            </PressableScale>

  
        </View>
        </View>


      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={styles.card}>
          {pageVerses.length ? (
            pageVerses.map((v, idx) => {
              const active = Number(v.id) === Number(currentAyahId);
              return (
                <PressableScale
                  key={`${surahId}:${v.id}`}
                  onPress={async () => {
                    setCurrentIndex(idx);
                    setCurrentAyahId(v.id);
                    await persistPosition(idx);
                    // تشغيل من هذه الآية عند الضغط
                    await startSequence(idx);
                  }}
                  style={{ marginBottom: 10 }}
                >
                  <View style={[styles.ayahWrap, active && styles.ayahWrapActive]}>
                    <Text style={[styles.ayah, { fontSize: 18 * fontScale }]}>
                      {v.text}
                      <Text style={styles.ayahNo}>  ﴿{v.id}﴾</Text>
                    </Text>
                  </View>
                </PressableScale>
              );
            })
          ) : (
            <Text style={styles.empty}>لا توجد بيانات لهذه الصفحة.</Text>
          )}
        </View>

        <View style={styles.actions}>
          <PressableScale onPress={markDone}>
            <View style={[styles.doneBtn, isDone && styles.doneBtnOn]}>
              <MaterialCommunityIcons name="check-circle" size={20} color="white" />
              <Text style={styles.doneBtnText}>{isDone ? "تمت القراءة" : "تم"}</Text>
            </View>
          </PressableScale>

          <View style={styles.navRow}>
            <PressableScale onPress={goPrev} disabled={pageIndex <= 0} style={{ flex: 1 }}>
              <View style={[styles.navBtn, pageIndex <= 0 && styles.navBtnDisabled]}>
                <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.primary} />
                <Text style={styles.navText}>السابق</Text>
              </View>
            </PressableScale>

            <View style={styles.midPill}>
              <Text style={styles.midPillText}>{pageIndex + 1}</Text>
            </View>

            <PressableScale onPress={goNext} disabled={pageIndex >= pages.length - 1} style={{ flex: 1 }}>
              <View style={[styles.navBtn, pageIndex >= pages.length - 1 && styles.navBtnDisabled]}>
                <Text style={styles.navText}>التالي</Text>
                <MaterialCommunityIcons name="chevron-left" size={22} color={COLORS.primary} />
              </View>
            </PressableScale>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingTop: 56, paddingHorizontal: SPACING.md,    direction:"rtl"
 },

  headerRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  headerBtn: { width: 50, height: 50 },
  headerBtnInner: {
    width: 50,
    height: 50,
    borderRadius: 18,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    ...SHADOW.card,
  },
  headerTitle: { fontSize: 18, fontWeight: "900", color: COLORS.text },
  headerSub: { marginTop: 2, color: COLORS.muted, fontWeight: "700" },

  card: { backgroundColor: COLORS.card, borderRadius: RADIUS.xl, padding: SPACING.lg, ...SHADOW.card },

  ayahWrap: { borderRadius: 14, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: "transparent" },
  ayahWrapActive: {
    backgroundColor: "rgba(109,76,247,0.10)",
    borderWidth: 1,
    borderColor: "rgba(109,76,247,0.25)",
  },

  ayah: { color: COLORS.text, fontWeight: "800", lineHeight: 34, },
  ayahNo: { color: "rgba(31,27,46,0.55)", fontWeight: "900" },

  empty: { color: "rgba(31,27,46,0.70)", fontWeight: "800",  },

  actions: { marginTop: 12, gap: 12 },

  doneBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  doneBtnOn: { backgroundColor: "#22C7B8" },
  doneBtnText: { color: "white", fontWeight: "900" },

  navRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  navBtn: {
    backgroundColor: "rgba(109,76,247,0.10)",
    borderRadius: RADIUS.lg,
    paddingVertical: 12,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  navBtnDisabled: { opacity: 0.45 },
  navText: { color: COLORS.primary, fontWeight: "900" },

  midPill: {
    width: 64,
    height: 44,
    borderRadius: 999,
    backgroundColor: "rgba(31,27,46,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  midPillText: { fontWeight: "900", color: COLORS.text },
});
