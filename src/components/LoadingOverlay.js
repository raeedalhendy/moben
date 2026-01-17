import React from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS, RADIUS, SPACING } from "../theme";

export default function LoadingOverlay({ visible, title = "جارِ التحميل..." }) {
  if (!visible) return null;

  return (
    <View style={styles.wrap}>
      <LinearGradient
        colors={["rgba(109,76,247,0.25)", "rgba(142,92,255,0.18)", "rgba(246,243,255,0.90)"]}
        style={StyleSheet.absoluteFillObject}
      />
      <View style={styles.card}>
        <ActivityIndicator size="large" />
        <Text style={styles.text}>{title}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFillObject, zIndex: 999, alignItems: "center", justifyContent: "center" },
  card: { width: "78%", padding: SPACING.lg, borderRadius: RADIUS.xl, backgroundColor: "white", alignItems: "center", gap: 12 },
  text: { fontWeight: "900", color: COLORS.text },
});
