// src/screens/SurahReader.js
import React, { useMemo } from "react";
import { View, Text, StyleSheet, FlatList } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme/index";
import surahs from "../data/quran";

// أرقام عربية
const toArabicDigits = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);

// هل أول آية بسملة؟
const isBasmalahText = (t = "") =>
  t.includes("بِسۡمِ") ||
  t.includes("بِسْمِ") ||
  (t.includes("ٱللَّهِ") && t.includes("ٱلرَّحۡمَٰنِ") && t.includes("ٱلرَّحِيمِ"));

// تقسيم الآيات لصفحات تقريبية (عملي جداً للعرض)
function buildPagesFromVerses(verses, { maxChars = 780 } = {}) {
  const pages = [];
  let buf = [];
  let count = 0;

  for (const v of verses) {
    const part = `${v.text} ﴿${toArabicDigits(v.id)}﴾`;
    const add = part.length + 2;

    if (buf.length > 0 && count + add > maxChars) {
      pages.push(buf.join("  "));
      buf = [part];
      count = add;
    } else {
      buf.push(part);
      count += add;
    }
  }

  if (buf.length) pages.push(buf.join("  "));
  return pages;
}

export default function SurahReader({ route }) {
  const { surahId } = route.params;

  const surah = useMemo(
    () => surahs.find((s) => Number(s.id) === Number(surahId)),
    [surahId]
  );

  if (!surah) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={{ color: COLORS.text, fontWeight: "900" }}>السورة غير موجودة</Text>
      </View>
    );
  }

  // التوبة بدون بسملة
  const showBasmalahHeader = Number(surahId) !== 9;

  const verses = surah.verses || [];

  // إذا البسملة موجودة كأول آية، نفصلها حتى ما تتكرر
  const firstIsBasmalah = verses.length > 0 && isBasmalahText(verses[0]?.text);

  const mainVerses = useMemo(() => {
    if (!verses.length) return [];
    if (showBasmalahHeader && firstIsBasmalah) return verses.slice(1);
    return verses;
  }, [verses, showBasmalahHeader, firstIsBasmalah]);

  const pages = useMemo(() => buildPagesFromVerses(mainVerses, { maxChars: 780 }), [mainVerses]);
  const totalPages = Math.max(1, pages.length);

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.topLeft}>
          <MaterialCommunityIcons name="book-open-variant" size={18} color={COLORS.primary} />
          <Text style={styles.topTitle}>{surah.name}</Text>
        </View>

        <Text style={styles.topBadge}>{toArabicDigits(totalPages)} صفحات</Text>
      </View>

      {/* Vertical Pages */}
      <FlatList
        data={pages.length ? pages : [""]}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={{ paddingHorizontal: SPACING.md, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
        renderItem={({ item, index }) => {
          const pageNo = index + 1;
          return (
            <View style={styles.paper}>
              {/* رأس السورة ضمن أول صفحة */}
              {index === 0 && (
                <View style={styles.paperHeader}>
                  <Text style={styles.paperHeaderText}>{surah.name}</Text>
                </View>
              )}

              {/* بسملة تظهر فقط بأول صفحة */}
              {showBasmalahHeader && index === 0 && (
                <Text style={styles.basmalah}>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</Text>
              )}

              {pages.length === 0 ? (
                <Text style={styles.empty}>لا يوجد نص آيات لهذه السورة.</Text>
              ) : (
                <Text style={styles.quranText}>{item}</Text>
              )}

              {/* رقم الصفحة */}
              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  {toArabicDigits(pageNo)} / {toArabicDigits(totalPages)}
                </Text>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingTop: 56 },
  center: { alignItems: "center", justifyContent: "center" },

  topBar: {
    paddingHorizontal: SPACING.md,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  topTitle: { color: COLORS.text, fontWeight: "900", fontSize: 16 },
  topBadge: {
    backgroundColor: "rgba(109,76,247,0.10)",
    color: COLORS.primary,
    fontWeight: "900",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },

  paper: {
    backgroundColor: "#FBF7EA",
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOW.card,
  },

  paperHeader: { alignItems: "center", marginBottom: 10 },
  paperHeaderText: { color: "rgba(31,27,46,0.85)", fontWeight: "900", fontSize: 16 },

  basmalah: {
    textAlign: "center",
    marginBottom: 12,
    color: "rgba(31,27,46,0.92)",
    fontSize: 18,
    fontWeight: "900",
    lineHeight: 30,
  },

  quranText: {
    textAlign: "right",
    color: "rgba(31,27,46,0.92)",
    fontSize: 20,
    lineHeight: 40,
    fontWeight: "700",
  },

  empty: {
    textAlign: "center",
    color: "rgba(31,27,46,0.55)",
    fontWeight: "800",
    lineHeight: 28,
  },

  footer: { marginTop: 14, alignItems: "center" },
  footerText: { color: "rgba(31,27,46,0.55)", fontWeight: "900" },
});
