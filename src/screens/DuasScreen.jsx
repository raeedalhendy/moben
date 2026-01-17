// src/screens/DuasScreen.js
import React, { useMemo, useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Modal,
  Pressable,
  ScrollView,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";

// ✅ غيّر المسار حسب مكان ملفك
import DUAA from "../data/duaa.json";

// ====== Storage Keys ======
const FAV_KEY = "duaa_favs_v1";

// ====== Helpers ======
const norm = (s = "") =>
  String(s)
    .replace(/[ًٌٍَُِّْـ]/g, "")
    .replace(/[إأآا]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

export default function DuasScreen() {
  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState(null); // category object
  const [favMap, setFavMap] = useState({}); // { "catId:itemId": true }
  const [counterMap, setCounterMap] = useState({}); // { "catId:itemId": number }
  const [favModalVisible, setFavModalVisible] = useState(false);

  // ===== load favs once =====
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(FAV_KEY);
        if (raw) setFavMap(JSON.parse(raw));
      } catch {}
    })();
  }, []);

  const persistFavs = useCallback(async (next) => {
    setFavMap(next);
    try {
      await AsyncStorage.setItem(FAV_KEY, JSON.stringify(next));
    } catch {}
  }, []);

  const toggleFav = useCallback(
    async (catId, itemId) => {
      const k = `${catId}:${itemId}`;
      const next = { ...favMap, [k]: !favMap[k] };
      if (!next[k]) delete next[k];
      await persistFavs(next);
    },
    [favMap, persistFavs]
  );

  const incCounter = useCallback((catId, itemId, maxCount = 1) => {
    const k = `${catId}:${itemId}`;
    setCounterMap((prev) => {
      const cur = prev[k] ?? 0;
      const nextVal = Math.min(cur + 1, Number(maxCount) || 1);
      return { ...prev, [k]: nextVal };
    });
  }, []);

  const resetCounter = useCallback((catId, itemId) => {
    const k = `${catId}:${itemId}`;
    setCounterMap((prev) => {
      const next = { ...prev };
      delete next[k];
      return next;
    });
  }, []);

  // ===== Categories list (with search) =====
  const categories = useMemo(() => {
    const q = norm(query);
    const all = Array.isArray(DUAA) ? DUAA : [];

    if (!q) return all;

    return all.filter((cat) => {
      const catHit = norm(cat.category).includes(q);
      if (catHit) return true;

      const arr = Array.isArray(cat.array) ? cat.array : [];
      return arr.some((it) => norm(it.text).includes(q));
    });
  }, [query]);

  // ===== Items for active category (filtered) =====
  const activeItems = useMemo(() => {
    if (!activeCat) return [];
    const q = norm(query);
    const arr = Array.isArray(activeCat.array) ? activeCat.array : [];

    let filtered = arr;
    if (q) filtered = filtered.filter((it) => norm(it.text).includes(q));
    return filtered;
  }, [activeCat, query]);

  const totalFavs = useMemo(() => Object.keys(favMap).length, [favMap]);

  // ===== Favorites list (across all categories) =====
  const favItems = useMemo(() => {
    const q = norm(query);
    const all = Array.isArray(DUAA) ? DUAA : [];

    const out = [];
    for (const cat of all) {
      const arr = Array.isArray(cat.array) ? cat.array : [];
      for (const it of arr) {
        const k = `${cat.id}:${it.id}`;
        if (!favMap[k]) continue;

        // بحث داخل المفضلة: نص الدعاء أو اسم التصنيف
        if (q && !norm(it.text).includes(q) && !norm(cat.category).includes(q)) continue;

        out.push({
          ...it,
          _catId: cat.id,
          _catName: cat.category,
          _key: k,
        });
      }
    }

    // ترتيب بسيط: حسب اسم التصنيف ثم رقم الدعاء
    out.sort((a, b) => {
      const c = String(a._catName).localeCompare(String(b._catName), "ar");
      if (c !== 0) return c;
      return Number(a.id) - Number(b.id);
    });

    return out;
  }, [favMap, query]);

  const openCategory = (cat) => setActiveCat(cat);
  const closeCategory = () => setActiveCat(null);

  // ===== UI Components =====
  const CategoryCard = ({ item }) => {
    const arr = Array.isArray(item.array) ? item.array : [];
    const favCount = arr.reduce((acc, it) => acc + (favMap[`${item.id}:${it.id}`] ? 1 : 0), 0);

    return (
      <TouchableOpacity activeOpacity={0.9} onPress={() => openCategory(item)} style={styles.catCard}>
        <View style={styles.catIcon}>
          <MaterialCommunityIcons name="hands-pray" size={20} color={COLORS.primary} />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.catTitle}>{item.category}</Text>
          <Text style={styles.catSub}>
            {arr.length} دعاء 
          </Text>
        </View>

        <MaterialCommunityIcons name="chevron-left" size={24} color="rgba(31,27,46,0.30)" />
      </TouchableOpacity>
    );
  };

  const DuaaRow = ({ catId, catName, item }) => {
    const k = `${catId}:${item.id}`;
    const maxCount = Number(item.count) || 1;
    const done = (counterMap[k] ?? 0) >= maxCount;
    const cur = counterMap[k] ?? 0;
    const isFav = !!favMap[k];

    return (
      <View style={styles.duaaCard}>
        <View style={styles.duaaTop}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{item.id}</Text>
          </View>

          <View style={{ flex: 1 }} />

          {/* fav */}
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => toggleFav(catId, item.id)}
            style={[styles.iconMiniBtn, isFav && styles.iconMiniBtnOn]}
          >
            <MaterialCommunityIcons
              name={isFav ? "heart" : "heart-outline"}
              size={18}
              color={isFav ? "white" : COLORS.text}
            />
          </TouchableOpacity>
        </View>

        {!!catName && <Text style={styles.catTag}>#{catName}</Text>}

        <Text style={styles.duaaText}>{item.text}</Text>

        <View style={styles.duaaBottom}>
          {/* counter */}
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => incCounter(catId, item.id, maxCount)}
            style={[styles.countBtn, done && styles.countBtnDone]}
          >
            <MaterialCommunityIcons name={done ? "check" : "plus"} size={18} color={done ? "white" : COLORS.primary} />
            <Text style={[styles.countText, done && { color: "white" }]}>
              {cur}/{maxCount}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity activeOpacity={0.9} onPress={() => resetCounter(catId, item.id)} style={styles.resetBtn}>
            <MaterialCommunityIcons name="restart" size={18} color="rgba(31,27,46,0.65)" />
            <Text style={styles.resetText}>تصفير</Text>
          </TouchableOpacity>

          
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>الأدعية</Text>
          <Text style={styles.sub}>
            {activeCat ? activeCat.category : "تصنيفات الأدعية + بحث + مفضلة + عدّاد"}
          </Text>
        </View>

        {/* زر المفضلة يفتح مودال */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => setFavModalVisible(true)}
          style={styles.favToggle}
        >
          <MaterialCommunityIcons name="heart" size={18} color={COLORS.primary} />
          <Text style={styles.favToggleText}>المفضلة ({totalFavs})</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <MaterialCommunityIcons name="magnify" size={20} color="rgba(31,27,46,0.45)" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={activeCat ? "ابحث داخل هذه الأدعية..." : "ابحث عن تصنيف أو دعاء..."}
          placeholderTextColor="rgba(31,27,46,0.35)"
          style={styles.searchInput}
        />
        {!!query && (
          <TouchableOpacity onPress={() => setQuery("")} style={styles.clearBtn} activeOpacity={0.9}>
            <MaterialCommunityIcons name="close" size={16} color="rgba(31,27,46,0.65)" />
          </TouchableOpacity>
        )}
      </View>

      {/* Categories List */}
      <FlatList
        data={categories}
        keyExtractor={(it) => String(it.id)}
        contentContainerStyle={{ paddingBottom: 110 }}
        renderItem={({ item }) => <CategoryCard item={item} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>ما في نتائج. جرّب كلمة ثانية.</Text>
          </View>
        }
      />

      {/* Category Modal (details) */}
      <Modal visible={!!activeCat} transparent animationType="fade" onRequestClose={closeCategory}>
        <View style={styles.modalRoot}>
          <Pressable style={StyleSheet.absoluteFillObject} onPress={closeCategory} />

          <View style={styles.modalPanel}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>{activeCat?.category || "أدعية"}</Text>
                <Text style={styles.modalSub}>{activeItems.length} دعاء</Text>
              </View>

              <TouchableOpacity onPress={closeCategory} activeOpacity={0.9} style={styles.closeBtn}>
                <MaterialCommunityIcons name="close" size={18} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
              {activeItems.length === 0 ? (
                <View style={styles.emptyInModal}>
                  <Text style={styles.emptyText}>لا يوجد أدعية مطابقة للبحث.</Text>
                </View>
              ) : (
                activeItems.map((it) => (
                  <DuaaRow key={String(it.id)} catId={activeCat.id} catName={null} item={it} />
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Favorites Modal (global favs) */}
      <Modal
        visible={favModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFavModalVisible(false)}
      >
        <View style={styles.modalRoot}>
          <Pressable style={StyleSheet.absoluteFillObject} onPress={() => setFavModalVisible(false)} />

          <View style={styles.modalPanel}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>المفضلة</Text>
                <Text style={styles.modalSub}>{favItems.length} دعاء</Text>
              </View>

              <TouchableOpacity onPress={() => setFavModalVisible(false)} activeOpacity={0.9} style={styles.closeBtn}>
                <MaterialCommunityIcons name="close" size={18} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
              {favItems.length === 0 ? (
                <View style={styles.emptyInModal}>
                  <Text style={styles.emptyText}>ما عندك مفضلات حالياً.</Text>
                </View>
              ) : (
                favItems.map((it) => (
                  <DuaaRow
                    key={it._key}
                    catId={it._catId}
                    catName={it._catName}
                    item={it}
                  />
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingTop: 56, paddingHorizontal: SPACING.md, direction: "rtl" },

  topRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: SPACING.md },
  title: { fontSize: 20, fontWeight: "900", color: COLORS.text },
  sub: { marginTop: 6, color: COLORS.muted, fontWeight: "700" },

  favToggle: {
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    ...SHADOW.card,
  },
  favToggleText: { fontWeight: "900", color: COLORS.text },

  searchWrap: {
    marginTop: 2,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    paddingHorizontal: 12,
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    ...SHADOW.card,
    marginBottom: 10,
  },
  searchInput: { flex: 1, color: COLORS.text, fontWeight: "800" },
  clearBtn: {
    width: 30,
    height: 30,
    borderRadius: 12,
    backgroundColor: "rgba(31,27,46,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },

  catCard: {
    marginTop: 12,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...SHADOW.card,
  },
  catIcon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  catTitle: { fontSize: 15, fontWeight: "900", color: COLORS.text },
  catSub: { marginTop: 6, color: "rgba(31,27,46,0.60)", fontWeight: "800" },

  empty: { marginTop: 14, padding: SPACING.md, backgroundColor: COLORS.card, borderRadius: RADIUS.lg, ...SHADOW.card },
  emptyText: { color: "rgba(31,27,46,0.70)", fontWeight: "800", lineHeight: 20, textAlign: "center" },

  // Modal
  modalRoot: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    padding: SPACING.md,
    justifyContent: "flex-end",
  },
  modalPanel: {
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    maxHeight: "88%",
    ...SHADOW.card,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 10,
  },
  modalTitle: { fontSize: 16, fontWeight: "900", color: COLORS.text },
  modalSub: { marginTop: 6, color: COLORS.muted, fontWeight: "800" },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    ...SHADOW.card,
  },

  emptyInModal: { padding: SPACING.md },

  // Duaa card
  duaaCard: {
    marginTop: 12,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    ...SHADOW.card,
  },
  duaaTop: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  badge: {
    width: 34,
    height: 34,
    borderRadius: 14,
    backgroundColor: "rgba(109,76,247,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { fontWeight: "900", color: COLORS.primary },

  iconMiniBtn: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: "rgba(31,27,46,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  iconMiniBtnOn: { backgroundColor: COLORS.primary },

  catTag: {
    marginBottom: 6,
    fontWeight: "900",
    color: "rgba(31,27,46,0.55)",
  },

  duaaText: {
    color: "rgba(31,27,46,0.92)",
    fontWeight: "800",
    lineHeight: 28,
    fontSize: 16,
  },

  duaaBottom: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  countBtn: {
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: "rgba(109,76,247,0.10)",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  countBtnDone: { backgroundColor: "rgba(34,199,184,0.95)" },
  countText: { fontWeight: "900", color: COLORS.primary },

  resetBtn: {
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: "rgba(31,27,46,0.06)",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  resetText: { fontWeight: "900", color: "rgba(31,27,46,0.70)" },

  audioHint: {
    marginLeft: "auto",
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: "rgba(31,27,46,0.06)",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  audioHintText: { fontWeight: "900", color: "rgba(31,27,46,0.65)" },
});
