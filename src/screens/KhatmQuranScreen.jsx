import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";
import { getSurahById, QURAN_SURAHS } from "../services/quranSurahsData";

import { getKhatmLastPosition, setKhatmLastPosition } from "../services/lastPositionKhatm";

export default function KhatmQuranScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [lastPos, setLastPos] = useState(null);
  const [lastSurah, setLastSurah] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const pos = await getKhatmLastPosition();
      setLastPos(pos);
      setLastSurah(pos?.surahId ? getSurahById(pos.surahId) : null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsub = navigation.addListener("focus", load);
    load();
    return unsub;
  }, [navigation]);

  const surahs = useMemo(() => {
    if (Array.isArray(QURAN_SURAHS) && QURAN_SURAHS.length) return QURAN_SURAHS;

    const arr = [];
    for (let i = 1; i <= 114; i++) {
      const s = getSurahById(i);
      if (s) arr.push(s);
      else arr.push({ id: i, name: `سورة ${i}`, versesCount: null });
    }
    return arr;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return surahs;

    return surahs.filter((s) => {
      const name = String(s?.name || "").toLowerCase();
      const en = String(s?.enName || s?.englishName || "").toLowerCase();
      const idStr = String(s?.id || s?.surahId || "");
      return name.includes(q) || en.includes(q) || idStr === q;
    });
  }, [query, surahs]);

  const continueFromLast = async () => {
    if (!lastPos?.surahId) return;

    navigation.navigate("KhatmSurahReader", {
      surahId: lastPos.surahId,
      pageIndex: lastPos.pageIndex || 0,
      startIndex: lastPos.ayahIndex || 0,
    });
  };

  const openSurah = async (surah) => {
    const surahId = surah?.id ?? surah?.surahId;
    if (!surahId) return;

    await setKhatmLastPosition({ surahId, pageIndex: 0, ayahId: null, ayahIndex: 0 });

    navigation.navigate("KhatmSurahReader", {
      surahId,
      pageIndex: 0,
      startIndex: 0,
    });
  };

  const renderItem = ({ item }) => {
    const sid = item?.id ?? item?.surahId;
    const isLast = Number(lastPos?.surahId) === Number(sid);

    return (
      <TouchableOpacity activeOpacity={0.9} style={styles.rowItem} onPress={() => openSurah(item)}>
        <View style={styles.numPill}>
          <Text style={styles.numText}>{sid}</Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.surahName} numberOfLines={1}>
            {item?.name || "سورة"}
          </Text>

          <Text style={styles.surahSub} numberOfLines={1}>
            {item?.versesCount ? `${item.versesCount} آية` : item?.revelationPlace ? item.revelationPlace : " "}
            {isLast ? " • آخر موضع للختمة" : ""}
          </Text>
        </View>

        <View style={styles.chev}>
          <MaterialCommunityIcons name="chevron-left" size={22} color="rgba(31,27,46,0.55)" />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>قرآن الختمة</Text>
          <Text style={styles.subtitle}>هذه الصفحة مستقلة عن القرآن العادي</Text>
        </View>

        <TouchableOpacity style={styles.iconBtn} onPress={load} activeOpacity={0.9}>
          <MaterialCommunityIcons name="refresh" size={22} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.continueCard}>
        <View style={styles.continueTop}>
          <View style={styles.continueIcon}>
            <MaterialCommunityIcons name="bookmark-check-outline" size={18} color={COLORS.primary} />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.continueTitle}>تابع ورد الختمة</Text>
            <Text style={styles.continueSub} numberOfLines={2}>
              {lastSurah
                ? `آخر موضع: ${lastSurah.name} • صفحة ${Number(lastPos?.pageIndex || 0) + 1}`
                : "لا يوجد آخر موضع ختمة بعد. اختر سورة للبدء."}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.primaryBtn, !lastSurah && { opacity: 0.5 }]}
          disabled={!lastSurah}
          activeOpacity={0.9}
          onPress={continueFromLast}
        >
          <MaterialCommunityIcons name="play-circle-outline" size={18} color="white" />
          <Text style={styles.primaryText}>تابع الآن</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <MaterialCommunityIcons name="magnify" size={20} color="rgba(31,27,46,0.55)" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="ابحث باسم السورة أو رقمها..."
          placeholderTextColor="rgba(31,27,46,0.45)"
          style={styles.searchInput}
        />
        {!!query && (
          <TouchableOpacity onPress={() => setQuery("")} activeOpacity={0.9} style={styles.clearBtn}>
            <MaterialCommunityIcons name="close" size={18} color={COLORS.text} />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator />
          <Text style={styles.muted}>جارِ التحميل...</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(it, idx) => String(it?.id ?? it?.surahId ?? idx)}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.muted}>لا توجد نتائج.</Text>
            </View>
          }
        />
      )}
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

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.md,
  },
  title: { fontSize: 20, fontWeight: "900", color: COLORS.text },
  subtitle: { marginTop: 4, color: COLORS.muted, fontWeight: "700" },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    ...SHADOW.card,
  },

  continueCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOW.card,
    marginBottom: SPACING.md,
  },
  continueTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  continueIcon: {
    width: 38,
    height: 38,
    borderRadius: 16,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  continueTitle: { fontWeight: "900", color: COLORS.text, fontSize: 16 },
  continueSub: { marginTop: 6, color: "rgba(31,27,46,0.75)", fontWeight: "800", lineHeight: 20 },

  primaryBtn: {
    marginTop: 12,
    height: 52,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    ...SHADOW.card,
  },
  primaryText: { color: "white", fontWeight: "900" },

  searchWrap: {
    height: 50,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.card,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: SPACING.md,
    ...SHADOW.card,
  },
  searchInput: { flex: 1, fontWeight: "800", color: COLORS.text },
  clearBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: "rgba(31,27,46,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },

  rowItem: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...SHADOW.card,
  },
  numPill: {
    width: 42,
    height: 42,
    borderRadius: 16,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  numText: { fontWeight: "900", color: COLORS.primary },

  surahName: { fontWeight: "900", color: COLORS.text, fontSize: 15 },
  surahSub: { marginTop: 6, fontWeight: "800", color: "rgba(31,27,46,0.60)" },

  chev: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: "rgba(31,27,46,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },

  center: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 30 },
  muted: { marginTop: 10, color: COLORS.muted, fontWeight: "800" },
});
