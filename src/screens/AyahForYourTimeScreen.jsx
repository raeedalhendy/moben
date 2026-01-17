import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";
import { pickAyahForContext, getContextKey } from "../services/ayahEngine";

export default function AyahForYourTimeScreen({ route, navigation }) {
  const {
    pagesRemaining = 0,
    morningDone = false,
    eveningDone = false,
    gapDays = 0,
  } = route?.params || {};

  const [ayah, setAyah] = useState(null);

  useEffect(() => {
    const ctx = getContextKey({
      pagesRemaining: Number(pagesRemaining),
      morningDone: !!morningDone,
      eveningDone: !!eveningDone,
      gapDays: Number(gapDays),
    });

    const selectedAyah = pickAyahForContext(ctx);

    setAyah({
      ...selectedAyah,
      contextKey: ctx,
    });
  }, [pagesRemaining, morningDone, eveningDone, gapDays]);

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>آية لوقتك</Text>
        <Text style={styles.sub}>آية مختارة حسب وقتك وحالتك</Text>

        {ayah ? (
          <>
            {/* نص الآية */}
            <View style={styles.ayahBox}>
                <Text style={styles.big}>
                سورة {ayah.surah} • آية {ayah.ayah}
              </Text>
              <Text style={styles.ayahText}>{ayah.text}</Text>
            </View>

            
          </>
        ) : (
          <View style={styles.pill}>
            <Text style={styles.big}>جاري اختيار آية مناسبة...</Text>
          </View>
        )}

        <TouchableOpacity
          style={styles.btn}
          activeOpacity={0.9}
          onPress={() => navigation.goBack()}
        >
          <MaterialCommunityIcons name="arrow-right" size={18} color="white" />
          <Text style={styles.btnText}>رجوع</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.note}>
        يعمل بدون إنترنت: الآيات المخزّنة هنا هي “مختارات” فقط حتى يبقى التطبيق خفيفاً.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingTop: 56, paddingHorizontal: SPACING.md,direction:"rtl" },
  card: { backgroundColor: COLORS.card, borderRadius: RADIUS.xl, padding: SPACING.lg, ...SHADOW.card },
  title: { fontSize: 20, fontWeight: "900", color: COLORS.text },
  sub: { marginTop: 6, color: COLORS.muted, fontWeight: "700" },

  ayahBox: {
    marginTop: 16,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    backgroundColor: "rgba(31,27,46,0.05)",
    borderWidth: 1,
    borderColor: "rgba(31,27,46,0.10)",
  },
  ayahText: {
    fontSize: 18,
    lineHeight: 34,
    fontWeight: "900",
    color: COLORS.text,
    textAlign: "center",
  },

  pill: { marginTop: 14, borderRadius: RADIUS.lg, padding: SPACING.lg, backgroundColor: "rgba(31,27,46,0.06)" },
  big: { fontWeight: "900", color: COLORS.text, fontSize: 16, textAlign: "center" },
  small: { marginTop: 8, fontWeight: "800", color: "rgba(31,27,46,0.65)", textAlign: "center" },

  btn: { marginTop: 14, height: 50, borderRadius: RADIUS.lg, backgroundColor: COLORS.primary, ...SHADOW.card, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" },
  btnText: { color: "white", fontWeight: "900" },
  note: { marginTop: 12, color: "rgba(31,27,46,0.60)", fontWeight: "700", lineHeight: 20 },
});
