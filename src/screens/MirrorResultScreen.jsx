import React, { useMemo } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";

// ✅ قوائم آيات كثيرة (قسّمتها حسب المزاج)
const AYAT = {
  tired: [
    "﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾",
    "﴿وَاصْبِرْ وَمَا صَبْرُكَ إِلَّا بِاللَّهِ﴾",
    "﴿لَا تَحْزَنْ إِنَّ اللَّهَ مَعَنَا﴾",
    "﴿لَا تَخَافَا إِنَّنِي مَعَكُمَا أَسْمَعُ وَأَرَى﴾",
    "﴿فَإِنَّ مَعَ الْعُسْرِ يُسْرًا﴾",
    "﴿سَيَجْعَلُ اللَّهُ بَعْدَ عُسْرٍ يُسْرًا﴾",
    "﴿إِنَّ رَبِّي لَسَمِيعُ الدُّعَاءِ﴾",
    "﴿رَبِّ إِنِّي لِمَا أَنْزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ﴾",
    "﴿وَهُوَ مَعَكُمْ أَيْنَ مَا كُنْتُمْ﴾",
    "﴿إِنَّ اللَّهَ لَطِيفٌ بِعِبَادِهِ﴾",
    "﴿وَرَحْمَتِي وَسِعَتْ كُلَّ شَيْءٍ﴾",
    "﴿قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَى أَنْفُسِهِمْ لَا تَقْنَطُوا مِنْ رَحْمَةِ اللَّهِ﴾",
    "﴿إِنَّ اللَّهَ يُحِبُّ التَّوَّابِينَ﴾",
    "﴿إِنَّهُ هُوَ الْغَفُورُ الرَّحِيمُ﴾",
  ],
  normal: [
    "﴿فَإِذَا فَرَغْتَ فَانْصَبْ﴾",
    "﴿وَأَنْ لَيْسَ لِلْإِنْسَانِ إِلَّا مَا سَعَى﴾",
    "﴿وَالَّذِينَ جَاهَدُوا فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا﴾",
    "﴿وَاصْطَبِرْ لِعِبَادَتِهِ﴾",
    "﴿إِنَّ اللَّهَ مَعَ الصَّابِرِينَ﴾",
    "﴿وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ﴾",
    "﴿وَذَكِّرْ فَإِنَّ الذِّكْرَى تَنْفَعُ الْمُؤْمِنِينَ﴾",
    "﴿فَاسْتَقِمْ كَمَا أُمِرْتَ﴾",
    "﴿إِنَّ السَّعْيَكُمْ لَشَتَّى﴾",
    "﴿فَأَمَّا مَنْ أَعْطَى وَاتَّقَى﴾",
    "﴿إِنَّ الْحَسَنَاتِ يُذْهِبْنَ السَّيِّئَاتِ﴾",
    "﴿وَمَا تَوْفِيقِي إِلَّا بِاللَّهِ﴾",
    "﴿وَقُلْ رَبِّ زِدْنِي عِلْمًا﴾",
    "﴿إِنَّ اللَّهَ لَا يُضِيعُ أَجْرَ الْمُحْسِنِينَ﴾",
  ],
  calm: [
    "﴿وَبَشِّرِ الصَّابِرِينَ﴾",
    "﴿هُوَ الَّذِي أَنْزَلَ السَّكِينَةَ فِي قُلُوبِ الْمُؤْمِنِينَ﴾",
    "﴿فَاذْكُرُونِي أَذْكُرْكُمْ﴾",
    "﴿إِنَّ اللَّهَ يُحِبُّ الْمُحْسِنِينَ﴾",
    "﴿إِنَّ رَحْمَتَ اللَّهِ قَرِيبٌ مِنَ الْمُحْسِنِينَ﴾",
    "﴿وَكَانَ بِالْمُؤْمِنِينَ رَحِيمًا﴾",
    "﴿وَاللَّهُ وَلِيُّ الْمُؤْمِنِينَ﴾",
    "﴿إِنَّ اللَّهَ مَعَ الَّذِينَ اتَّقَوْا وَالَّذِينَ هُمْ مُحْسِنُونَ﴾",
    "﴿وَتَوَكَّلْ عَلَى اللَّهِ وَكَفَى بِاللَّهِ وَكِيلًا﴾",
    "﴿إِنَّ رَبِّي قَرِيبٌ مُجِيبٌ﴾",
    "﴿وَسَارِعُوا إِلَى مَغْفِرَةٍ مِنْ رَبِّكُمْ﴾",
    "﴿رَضِيَ اللَّهُ عَنْهُمْ وَرَضُوا عَنْهُ﴾",
    "﴿سَلَامٌ قَوْلًا مِنْ رَبٍّ رَحِيمٍ﴾",
    "﴿يَا أَيَّتُهَا النَّفْسُ الْمُطْمَئِنَّةُ﴾",
  ],
};

function pickRandom(arr) {
  if (!arr || arr.length === 0) return "";
  const i = Math.floor(Math.random() * arr.length);
  return arr[i];
}

export default function MirrorResultScreen({ navigation, route }) {
  const mood = route?.params?.mood || "normal";

  const data = useMemo(() => {
    // ✅ آية عشوائية حسب المزاج
    const ayah =
      mood === "tired" ? pickRandom(AYAT.tired) : mood === "calm" ? pickRandom(AYAT.calm) : pickRandom(AYAT.normal);

    if (mood === "tired") {
      return {
        title: "خذها بهدوء",
        subtitle: "اليوم مو لازم تكون قوي… بس خليك قريب.",
        ayah,
        hint: "اقرأ بدون هدف… صفحة أو حتى سطور.",
        icon: "weather-night",
        colors: ["#1F1B2E", "#3B2D66"],
        primaryText: "اقرأ بدون هدف",
      };
    }
    if (mood === "calm") {
      return {
        title: "ثبات جميل",
        subtitle: "دامت طمأنينتك… خلّيها تزيد.",
        ayah,
        hint: "اقرأ وردًا خفيفًا، أو راجع سورة تحبها.",
        icon: "heart-outline",
        colors: [COLORS.primary, COLORS.primary2],
        primaryText: "ابدأ قراءة لطيفة",
      };
    }
    return {
      title: "يوم طبيعي… خطوة ثابتة",
      subtitle: "الاستمرارية أهم من الكثرة.",
      ayah,
      hint: "كم صفحة بسيطة تفرق كثير.",
      icon: "weather-partly-cloudy",
      colors: [COLORS.primary, COLORS.primary2],
      primaryText: "ابدأ ورد بسيط",
    };
  }, [mood]);

  return (
    <View style={styles.container}>
      <LinearGradient colors={data.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={styles.heroIcon}>
            <MaterialCommunityIcons name={data.icon} size={24} color="rgba(255,255,255,0.95)" />
          </View>

          <TouchableOpacity onPress={() => navigation.navigate("Tabs")} activeOpacity={0.9} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-right" size={20} color="white" />
          </TouchableOpacity>
        </View>

        <Text style={styles.hTitle}>{data.title}</Text>
        <Text style={styles.hSub}>{data.subtitle}</Text>

        <View style={styles.ayahBox}>
          <Text style={styles.ayahText}>{data.ayah}</Text>
          <Text style={styles.hintText}>{data.hint}</Text>
        </View>

        <TouchableOpacity style={styles.ghostBtn} activeOpacity={0.9} onPress={() => navigation.navigate("Tabs")}>
          <Text style={styles.ghostText}>رجوع للشاشة الأساسية</Text>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, direction: "rtl" },

  hero: {
    flex: 1,
    paddingTop: 56,
    paddingHorizontal: SPACING.md,
  },

  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },

  heroIcon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },

  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },

  hTitle: { color: "white", fontSize: 22, fontWeight: "900", marginTop: 6 },
  hSub: { marginTop: 10, color: "rgba(255,255,255,0.86)", fontWeight: "800", lineHeight: 22 },

  ayahBox: {
    marginTop: 18,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
  },
  ayahText: { color: "white", fontWeight: "900", fontSize: 18, lineHeight: 26, textAlign: "center" },
  hintText: { marginTop: 10, color: "rgba(255,255,255,0.85)", fontWeight: "800", textAlign: "center", lineHeight: 20 },

  primaryBtn: {
    marginTop: 18,
    height: 54,
    borderRadius: RADIUS.lg,
    backgroundColor: "white",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    ...SHADOW.card,
  },
  primaryText: { color: COLORS.primary, fontWeight: "900" },

  ghostBtn: {
    marginTop: 12,
    height: 50,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  ghostText: { color: "white", fontWeight: "900" },
});
