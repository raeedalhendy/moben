// src/screens/SplashScreen.js
import React from "react";
import { View, Text, StyleSheet, Image } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";

const STARS = [
  { top: 110, left: 30, size: 3, o: 0.55 },
  { top: 150, left: 70, size: 2, o: 0.35 },
  { top: 120, left: 320, size: 2, o: 0.35 },
  { top: 190, left: 280, size: 3, o: 0.55 },
  { top: 230, left: 40, size: 2, o: 0.3 },
  { top: 260, left: 210, size: 2, o: 0.25 },
  { top: 90, left: 250, size: 1.8, o: 0.25 },
  { top: 210, left: 140, size: 1.8, o: 0.22 },
];

export default function SplashScreen() {
  return (
    <View style={styles.container}>
      {/* خلفية ثابتة - أعمق */}
      <LinearGradient
        colors={["#141226", "#3B2B7A", "#6D4CF7"]}
        start={{ x: 0.15, y: 0.1 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Vignette خفيف */}
      <LinearGradient
        colors={["rgba(0,0,0,0.15)", "rgba(0,0,0,0.55)"]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />

      {/* نجوم ثابتة */}
      {STARS.map((s, i) => (
        <View
          key={i}
          style={[
            styles.star,
            { top: s.top, left: s.left, width: s.size, height: s.size, opacity: s.o },
          ]}
        />
      ))}

      {/* هالة خلف القمر */}
      <View style={styles.moonGlow} />

      {/* قمر ونجمة */}
      <View style={styles.sky}>
        <MaterialCommunityIcons
          name="moon-waning-crescent"
          size={36}
          color="rgba(255,255,255,0.95)"
        />
        <MaterialCommunityIcons
          name="star-four-points"
          size={18}
          color="rgba(255,255,255,0.85)"
          style={{ marginLeft: 10, marginTop: -8 }}
        />
      </View>

      {/* إطار أنيق للّوجو */}
      <View style={styles.logoRing}>
        <View style={styles.logoWrap}>
          <Image
            source={require("../../assets/app.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
      </View>

      {/* نص أوضح (سطرين) */}
      <Text style={styles.title}>نور يومك بالقرآن</Text>
      <Text style={styles.subtitle}>وردٌ وأذكار… وسكينة بخطوات بسيطة</Text>

      {/* فوتر */}
      <Text style={styles.footer}>تذكير لطيف، وأثر كبير</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center" },

  sky: {
    position: "absolute",
    top: 86,
    flexDirection: "row",
    alignItems: "center",
  },

 

  star: {
    position: "absolute",
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.95)",
  },

  logoRing: {
    width: 172,
    height: 172,
    borderRadius: 42,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
  },

  logoWrap: {
    width: 150,
    height: 150,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.15)",
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
  },

  logo: { width: 140, height: 140, borderRadius: 18 },

  title: {
    marginTop: 26,
    fontSize: 22,
    fontWeight: "900",
    color: "rgba(255,255,255,0.98)",
    letterSpacing: 0.6,
  },

  subtitle: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: "700",
    color: "rgba(255,255,255,0.82)",
    letterSpacing: 0.3,
  },

  footer: {
    position: "absolute",
    bottom: 30,
    fontSize: 12,
    fontWeight: "700",
    color: "rgba(255,255,255,0.62)",
    letterSpacing: 0.3,
  },
});
