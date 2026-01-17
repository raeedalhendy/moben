import React, { useEffect, useMemo, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, RefreshControl } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";
import PressableScale from "../components/PressableScale";
import LoadingOverlay from "../components/LoadingOverlay";
import { incrementQuranPagesToday } from "../database/repositories/progressRepo";
import { STORAGE_KEYS } from "../utils/storageKeys";
import { getPageData, getMinPage, getMaxPage } from "../services/quranData";

export default function QuranReaderScreen({ route, navigation }) {
  const initialPage = Number(route?.params?.page || 1);

  const [page, setPage] = useState(initialPage);
  const [fontScale, setFontScale] = useState(1.05);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const minP = getMinPage();
  const maxP = getMaxPage();

  const data = useMemo(() => getPageData(page), [page]);

  const loadPrefs = async () => {
    const fs = await AsyncStorage.getItem(STORAGE_KEYS.fontScale);
    if (fs) {
      const n = Number(fs);
      if (Number.isFinite(n) && n >= 0.85 && n <= 1.6) setFontScale(n);
    }
  };

  const saveLast = async (p) => {
    await AsyncStorage.setItem(STORAGE_KEYS.lastPage, String(p));
  };

  useEffect(() => {
    loadPrefs();
    saveLast(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    saveLast(page);
  }, [page]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 350);
  }, []);

  const addPageProgress = async () => {
    setSaving(true);
    try {
      await incrementQuranPagesToday(1);
    } finally {
      setSaving(false);
    }
  };

  const prevPage = () => setPage((p) => Math.max(minP, p - 1));
  const nextPage = () => setPage((p) => Math.min(maxP, p + 1));

  const decFont = async () => {
    const next = Math.max(0.85, Number((fontScale - 0.05).toFixed(2)));
    setFontScale(next);
    await AsyncStorage.setItem(STORAGE_KEYS.fontScale, String(next));
  };
  const incFont = async () => {
    const next = Math.min(1.6, Number((fontScale + 0.05).toFixed(2)));
    setFontScale(next);
    await AsyncStorage.setItem(STORAGE_KEYS.fontScale, String(next));
  };

  return (
    <View style={styles.container}>
      <LoadingOverlay visible={saving} title="تسجيل الإنجاز..." />

      {/* Top bar */}
      <View style={styles.headerRow}>
        <PressableScale onPress={() => navigation.goBack()} style={styles.headerBtn}>
          <View style={styles.headerBtnInner}>
            <MaterialCommunityIcons name="arrow-right" size={20} color={COLORS.text} />
          </View>
        </PressableScale>

        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>القراءة</Text>
          <Text style={styles.headerSub}>الصفحة {page}</Text>
        </View>

        <PressableScale onPress={decFont} style={styles.headerBtn}>
          <View style={styles.headerBtnInner}>
            <MaterialCommunityIcons name="format-font-size-decrease" size={20} color={COLORS.text} />
          </View>
        </PressableScale>

        <PressableScale onPress={incFont} style={styles.headerBtn}>
          <View style={styles.headerBtnInner}>
            <MaterialCommunityIcons name="format-font-size-increase" size={20} color={COLORS.text} />
          </View>
        </PressableScale>
      </View>

      {/* Reader card */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.card}>
          {data.items?.length ? (
            data.items.map((it) => (
              <Text key={`${it.surah}:${it.ayah}`} style={[styles.ayah, { fontSize: 18 * fontScale }]}>
                {it.text}
                <Text style={styles.ayahNo}>  ﴿{it.ayah}﴾</Text>
              </Text>
            ))
          ) : (
            <Text style={[styles.empty, { fontSize: 16 * fontScale }]}>
              لا توجد بيانات لهذه الصفحة في الملف الحالي. تأكد أن quran_pages.json يحتوي page/items.
            </Text>
          )}
        </View>

        <View style={styles.actions}>
          <PressableScale onPress={addPageProgress} style={styles.primaryBtn}>
            <View style={styles.primaryBtnInner}>
              <MaterialCommunityIcons name="check" size={18} color="white" />
              <Text style={styles.primaryBtnText}>سجّل: قرأت صفحة</Text>
            </View>
          </PressableScale>

          <View style={styles.navRow}>
            <PressableScale onPress={prevPage} disabled={page <= minP} style={{ flex: 1 }}>
              <View style={[styles.navBtn, page <= minP && styles.navBtnDisabled]}>
                <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.primary} />
                <Text style={styles.navText}>السابق</Text>
              </View>
            </PressableScale>

            <View style={styles.pagePill}>
              <Text style={styles.pagePillText}>{page}</Text>
            </View>

            <PressableScale onPress={nextPage} disabled={page >= maxP} style={{ flex: 1 }}>
              <View style={[styles.navBtn, page >= maxP && styles.navBtnDisabled]}>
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
  container: { flex: 1, backgroundColor: COLORS.bg, paddingTop: 56, paddingHorizontal: SPACING.md },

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

  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOW.card,
  },
  ayah: {
    color: COLORS.text,
    fontWeight: "800",
    lineHeight: 34,
    textAlign: "right",
    marginBottom: 10,
  },
  ayahNo: { color: "rgba(31,27,46,0.55)", fontWeight: "900" },
  empty: { color: "rgba(31,27,46,0.65)", fontWeight: "800", textAlign: "right", lineHeight: 26 },

  actions: { marginTop: 12, gap: 12 },
  primaryBtnInner: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  primaryBtnText: { color: "white", fontWeight: "900" },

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

  pagePill: {
    width: 64,
    height: 44,
    borderRadius: 999,
    backgroundColor: "rgba(31,27,46,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  pagePillText: { fontWeight: "900", color: COLORS.text },
});
