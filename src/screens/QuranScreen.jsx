// src/screens/QuranScreen.js
import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  RefreshControl,
  Modal,
  Pressable,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";
import surahs from "../data/quran.json";
import { STORAGE_KEYS } from "../utils/storageKeys";
import { ensureTodayRow, getProgressByDate } from "../database/repositories/progressRepo";
import { todayKey } from "../utils/dates";

import PressableScale from "../components/PressableScale";
import SkeletonCard from "../components/SkeletonCard";

export default function QuranScreen({ navigation }) {
  const [query, setQuery] = useState("");
  const [lastSurahId, setLastSurahId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [pagesToday, setPagesToday] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  // ✅ جديد: مودال خيارين
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickedSurah, setPickedSurah] = useState(null);

  const load = async () => {
    setLoading(true);

    const last = await AsyncStorage.getItem(STORAGE_KEYS.lastSurahId);
    setLastSurahId(last ? Number(last) : null);

    const dk = await ensureTodayRow();
    const p = await getProgressByDate(dk);
    setPagesToday(p?.quran_pages ?? 0);

    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return surahs;

    const qLower = q.toLowerCase();
    return surahs.filter(
      (s) =>
        (s.name && s.name.includes(q)) ||
        (s.name_en && s.name_en.toLowerCase().includes(qLower)) ||
        String(s.id).includes(q)
    );
  }, [query]);

  const openLast = async () => {
    const id = lastSurahId || 1;
    // افتراضياً: تابع في وضع "ورد/أهداف"
    navigation.navigate("SurahPages", { surahId: id });
  };

  const openPickerFor = async (item) => {
    setPickedSurah(item);
    setPickerOpen(true);
  };

  const goWirdMode = async () => {
    if (!pickedSurah) return;
    setPickerOpen(false);

    setLastSurahId(pickedSurah.id);
    await AsyncStorage.setItem(STORAGE_KEYS.lastSurahId, String(pickedSurah.id));

    navigation.navigate("SurahPages", { surahId: pickedSurah.id });
  };

  const goReadMode = async () => {
    if (!pickedSurah) return;
    setPickerOpen(false);

    setLastSurahId(pickedSurah.id);
    await AsyncStorage.setItem(STORAGE_KEYS.lastSurahId, String(pickedSurah.id));

    navigation.navigate("SurahReaderr", { surahId: pickedSurah.id });
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.topCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>القرآن</Text>
          <Text style={styles.sub}>
            {loading ? "..." : `اليوم ${todayKey()} • إنجازك ${pagesToday} صفحة`}
          </Text>
        </View>

        <PressableScale onPress={openLast} style={styles.pillBtn}>
          <View style={styles.pillBtnInner}>
            <MaterialCommunityIcons name="bookmark" size={18} color="white" />
            <Text style={styles.pillBtnText}>{lastSurahId ? "تابع" : "ابدأ"}</Text>
          </View>
        </PressableScale>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <MaterialCommunityIcons name="magnify" size={20} color="rgba(31,27,46,0.45)" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="ابحث عن سورة..."
          placeholderTextColor="rgba(31,27,46,0.35)"
          style={styles.searchInput}
        />
      </View>

      {/* List */}
      {loading ? (
        <View style={{ marginTop: 12, gap: 12, paddingBottom: 110 }}>
          <SkeletonCard height={86} />
          <SkeletonCard height={86} />
          <SkeletonCard height={86} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingBottom: 110 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => {
            const active = item.id === lastSurahId;

            return (
              <PressableScale onPress={() => openPickerFor(item)} style={{ marginTop: 12 }}>
                <View style={[styles.row, active && styles.rowActive]}>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{item.id}</Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.nameAr}>{item.name}</Text>
                    <Text style={styles.nameEn}>{item.total_verses} آية</Text>
                  </View>

                  {active ? (
                    <View style={styles.lastTag}>
                      <MaterialCommunityIcons name="bookmark" size={16} color={COLORS.primary} />
                      <Text style={styles.lastTagText}>آخر</Text>
                    </View>
                  ) : (
                    <MaterialCommunityIcons
                      name="chevron-left"
                      size={24}
                      color="rgba(31,27,46,0.25)"
                    />
                  )}
                </View>
              </PressableScale>
            );
          }}
        />
      )}

      {/* ✅ مودال خيارين */}
      <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setPickerOpen(false)} />

        <View style={styles.sheet}>
          <View style={styles.sheetHandle} />

          <Text style={styles.sheetTitle}>
            {pickedSurah?.name || "اختر"}
          </Text>
          <Text style={styles.sheetSub}>
            كيف تحب تفتح السورة؟
          </Text>

          <PressableScale onPress={goWirdMode} style={{ marginTop: 14 }}>
            <View style={styles.optionRow}>
              <View style={styles.optionIcon}>
                <MaterialCommunityIcons name="target" size={20} color={COLORS.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.optionTitle}>ورد / أهداف</Text>
                <Text style={styles.optionDesc}>تتبع إنجازك اليومي + صفحات + تحفيز</Text>
              </View>
              <MaterialCommunityIcons name="chevron-left" size={22} color="rgba(31,27,46,0.25)" />
            </View>
          </PressableScale>

          <PressableScale onPress={goReadMode} style={{ marginTop: 12 }}>
            <View style={styles.optionRow}>
              <View style={styles.optionIcon}>
                <MaterialCommunityIcons name="book-open-variant" size={20} color={COLORS.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.optionTitle}>قراءة عادية</Text>
                <Text style={styles.optionDesc}>عرض مريح بشكل مصحف للقراءة فقط</Text>
              </View>
              <MaterialCommunityIcons name="chevron-left" size={22} color="rgba(31,27,46,0.25)" />
            </View>
          </PressableScale>

          <Pressable onPress={() => setPickerOpen(false)} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>إلغاء</Text>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingTop: 56, paddingHorizontal: SPACING.md,    direction:"rtl"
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
  sub: { marginTop: 6, color: COLORS.muted },

  pillBtn: {},
  pillBtnInner: {
    backgroundColor: COLORS.primary,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  pillBtnText: { color: "white", fontWeight: "900" },

  searchWrap: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    paddingHorizontal: 12,
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    ...SHADOW.card,
  },
  searchInput: { flex: 1, color: COLORS.text, fontWeight: "700" },

  row: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...SHADOW.card,
  },
  rowActive: { borderWidth: 1, borderColor: "rgba(109,76,247,0.25)" },

  badge: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: "rgba(109,76,247,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: COLORS.primary, fontWeight: "900" },

  nameAr: { fontSize: 16, fontWeight: "900", color: COLORS.text },
  nameEn: { marginTop: 3, color: "rgba(31,27,46,0.55)", fontWeight: "700" },

  lastTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(109,76,247,0.10)",
  },
  lastTagText: { color: COLORS.primary, fontWeight: "900" },

  // ✅ Modal / Sheet
  modalOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.35)" },
  sheet: {
    position: "absolute",
    left: SPACING.md,
    right: SPACING.md,
    bottom: SPACING.md,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOW.card,
  },
  sheetHandle: {
    alignSelf: "center",
    width: 52,
    height: 6,
    borderRadius: 999,
    backgroundColor: "rgba(31,27,46,0.12)",
    marginBottom: 12,
  },
  sheetTitle: { fontSize: 18, fontWeight: "900", color: COLORS.text, textAlign: "center" },
  sheetSub: { marginTop: 6, color: COLORS.muted, textAlign: "center", fontWeight: "700" },

  optionRow: {
    backgroundColor: "rgba(109,76,247,0.06)",
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "rgba(109,76,247,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  optionTitle: { fontSize: 15, fontWeight: "900", color: COLORS.text },
  optionDesc: { marginTop: 3, color: "rgba(31,27,46,0.55)", fontWeight: "700" },

  cancelBtn: {
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 999,
    alignItems: "center",
    backgroundColor: "rgba(31,27,46,0.06)",
  },
  cancelText: { fontWeight: "900", color: "rgba(31,27,46,0.65)" },
});
