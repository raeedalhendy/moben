// src/screens/SurahPagesScreen.js
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { View, Text, StyleSheet, FlatList, RefreshControl } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";
import PressableScale from "../components/PressableScale";
import SkeletonCard from "../components/SkeletonCard";

import { getSurahById } from "../services/quranSurahsData";
import { buildSurahPages } from "../services/surahPaging";
import { getSurahPagesDoneMapToday } from "../database/repositories/surahPagesRepo";
import { getSettings } from "../services/settings";
import { saveLastPosition, getLastPosition } from "../services/lastPosition";

export default function SurahPagesScreen({ route, navigation }) {
  const surahId = Number(route?.params?.surahId || 1);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [doneMap, setDoneMap] = useState({});
  const [versesPerPage, setVpp] = useState(8);

  const surah = useMemo(() => getSurahById(surahId), [surahId]);
  const verses = useMemo(() => (Array.isArray(surah?.verses) ? surah.verses : []), [surah]);
  const pages = useMemo(() => buildSurahPages(verses, versesPerPage), [verses, versesPerPage]);

  // ✅ حساب التقدم داخل السورة
  const doneCount = useMemo(() => {
    // doneMap: { [pageIndex]: true/false }
    return Object.values(doneMap).filter(Boolean).length;
  }, [doneMap]);

  const totalPages = pages.length || 0;
  const progressPct = totalPages ? Math.round((doneCount / totalPages) * 100) : 0;

  const load = async () => {
    setLoading(true);

    const s = await getSettings();
    setVpp(s.versesPerPage);

    const res = await getSurahPagesDoneMapToday(surahId);
    setDoneMap(res.doneMap);

    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [surahId]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, []);

  const openPage = async (pageIndex) => {
    await saveLastPosition({
      surahId,
      pageIndex,
      ayahId: pages?.[pageIndex]?.[0]?.id ?? 1,
      ayahIndex: 0,
    });
    navigation.navigate("SurahReader", { surahId, pageIndex, startIndex: 0 });
  };

  const continueLastInsideSurah = async () => {
    const pos = await getLastPosition();
    if (pos?.surahId !== surahId) return;

    const pageIndex = Math.max(0, Math.min((pages.length || 1) - 1, pos.pageIndex || 0));
    navigation.navigate("SurahReader", { surahId, pageIndex, startIndex: pos.ayahIndex || 0 });
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.topCard}>
        <PressableScale onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <View style={styles.iconBtnInner}>
            <MaterialCommunityIcons name="arrow-right" size={20} color={COLORS.text} />
          </View>
        </PressableScale>

        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{surah?.name || "السورة"}</Text>
          <Text style={styles.sub}>
            {surah?.transliteration || ""} {surah?.type ? `• ${surah.type}` : ""} • {pages.length} صفحات
          </Text>
        </View>

        <PressableScale onPress={continueLastInsideSurah} style={styles.iconBtn}>
          <View style={styles.iconBtnInner}>
            <MaterialCommunityIcons name="bookmark" size={20} color={COLORS.text} />
          </View>
        </PressableScale>
      </View>

      {/* ✅ Progress Card */}
      {loading ? (
        <View style={{ marginTop: 12 }}>
          <SkeletonCard height={86} />
        </View>
      ) : (
        <View style={styles.progressCard}>
          <View style={styles.progressTopRow}>
            <Text style={styles.progressTitle}>تقدّمك في السورة</Text>
            <View style={styles.progressPill}>
              <Text style={styles.progressPillText}>{progressPct}%</Text>
            </View>
          </View>

          <Text style={styles.progressSub}>
            {doneCount} / {totalPages} صفحة مكتملة
          </Text>

          <View style={styles.progressBarTrack}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${totalPages ? (doneCount / totalPages) * 100 : 0}%` },
              ]}
            />
          </View>
        </View>
      )}

      {/* List */}
      {loading ? (
        <View style={{ marginTop: 12, gap: 12 }}>
          <SkeletonCard height={72} />
          <SkeletonCard height={72} />
          <SkeletonCard height={72} />
        </View>
      ) : (
        <FlatList
          data={pages}
          keyExtractor={(_, idx) => String(idx)}
          contentContainerStyle={{ paddingBottom: 110 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item, index }) => {
            const done = !!doneMap[index];
            const from = item[0]?.id ?? 1;
            const to = item[item.length - 1]?.id ?? from;

            return (
              <PressableScale onPress={() => openPage(index)} style={{ marginTop: 12 }}>
                <View style={[styles.row, done && styles.rowDone]}>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{index + 1}</Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>صفحة {index + 1}</Text>
                    <Text style={styles.rowSub}>آيات {from} – {to}</Text>
                  </View>

                  {done ? (
                    <View style={styles.doneTag}>
                      <MaterialCommunityIcons name="check-circle" size={18} color="#22C7B8" />
                      <Text style={styles.doneText}>تم</Text>
                    </View>
                  ) : (
                    <MaterialCommunityIcons name="chevron-left" size={24} color="rgba(31,27,46,0.25)" />
                  )}
                </View>
              </PressableScale>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingTop: 56, paddingHorizontal: SPACING.md,    direction:"rtl" },

  topCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...SHADOW.card,
  },
  iconBtn: { width: 52, height: 52 },
  iconBtnInner: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 18, fontWeight: "900", color: COLORS.text },
  sub: { marginTop: 4, color: COLORS.muted, fontWeight: "700" },

  // ✅ Progress
  progressCard: {
    marginTop: 12,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOW.card,
  },
  progressTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  progressTitle: { fontSize: 15, fontWeight: "900", color: COLORS.text },
  progressPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(109,76,247,0.10)",
  },
  progressPillText: { fontWeight: "900", color: COLORS.primary },
  progressSub: { marginTop: 8, color: COLORS.muted, fontWeight: "800" },
  progressBarTrack: {
    marginTop: 12,
    height: 12,
    borderRadius: 999,
    backgroundColor: "rgba(31,27,46,0.08)",
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: COLORS.primary,
  },

  row: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...SHADOW.card,
  },
  rowDone: { borderWidth: 1, borderColor: "rgba(34,199,184,0.35)" },

  badge: {
    width: 40,
    height: 40,
    borderRadius: 16,
    backgroundColor: "rgba(109,76,247,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: COLORS.primary, fontWeight: "900" },

  rowTitle: { fontSize: 15, fontWeight: "900", color: COLORS.text },
  rowSub: { marginTop: 3, color: "rgba(31,27,46,0.55)", fontWeight: "700" },

  doneTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(34,199,184,0.12)",
  },
  doneText: { fontWeight: "900", color: "#0F6E63" },
});
