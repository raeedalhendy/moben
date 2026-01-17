import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import { COLORS } from "../theme";

import SurahReader from "./SurahReader"; // نفس قارئك الحالي
import { setKhatmLastPosition } from "../services/lastPositionKhatm";

export default function KhatmSurahReaderScreen({ navigation, route }) {
  const { surahId, pageIndex = 0, startIndex = 0 } = route.params || {};

  useEffect(() => {
    setKhatmLastPosition({ surahId, pageIndex, ayahIndex: startIndex });
  }, [surahId, pageIndex, startIndex]);

  return (
    <View style={styles.container}>
      <SurahReader navigation={navigation} route={route} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
});
