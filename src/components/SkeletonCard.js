import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { RADIUS } from "../theme";

export default function SkeletonCard({ height = 90, style }) {
  const opacity = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.75, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.35, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <View style={[styles.wrap, { height }, style]}>
      <Animated.View style={[styles.bar, { opacity }]} />
      <Animated.View style={[styles.bar2, { opacity }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: RADIUS.xl, backgroundColor: "rgba(31,27,46,0.06)", overflow: "hidden", padding: 16, justifyContent: "center", gap: 10 },
  bar: { height: 14, width: "75%", borderRadius: 10, backgroundColor: "rgba(31,27,46,0.10)" },
  bar2: { height: 12, width: "55%", borderRadius: 10, backgroundColor: "rgba(31,27,46,0.10)" },
});
