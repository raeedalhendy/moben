// src/screens/HomeScreen.js
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Modal,
  Pressable,
  Image,
  FlatList,
  AppState,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";
import { STORAGE_KEYS } from "../utils/storageKeys";
import { ensureTodayRow, getProgressByDate } from "../database/repositories/progressRepo";
import { getCurrentStreak } from "../database/repositories/statsRepo";
import { todayKey } from "../utils/dates";
import { buildCoachMessage } from "../services/coachEngine";

// ✅ آخر موضع + السورة
import { getLastPosition } from "../services/lastPosition";
import { getSurahById } from "../services/quranSurahsData";

export default function HomeScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [goalPages, setGoalPages] = useState(2);
  const [pagesToday, setPagesToday] = useState(0);
  const [morningDone, setMorningDone] = useState(false);
  const [eveningDone, setEveningDone] = useState(false);
  const [streak, setStreak] = useState(0);

  // ✅ آخر موضع
  const [lastPos, setLastPos] = useState({
    surahId: null,
    pageIndex: 0,
    ayahId: null,
    ayahIndex: 0,
  });
  const [lastSurah, setLastSurah] = useState(null);

  const [refreshing, setRefreshing] = useState(false);

  // ✅ مودال Mirror Mode
  // const [showMirrorModal, setShowMirrorModal] = useState(false);

  // ✅ لمنع فتح المودال مرتين بنفس لحظة الماونت
  const openedOnceRef = useRef(false);

  const load = async () => {
    setLoading(true);

    const g = await AsyncStorage.getItem(STORAGE_KEYS.dailyGoalPages);
    const parsed = g ? Number(g) : 2;
    setGoalPages(Number.isFinite(parsed) && parsed > 0 ? parsed : 2);

    const dk = await ensureTodayRow();
    const p = await getProgressByDate(dk);

    setPagesToday(p?.quran_pages ?? 0);
    setMorningDone(p?.morning_azkar === 1);
    setEveningDone(p?.evening_azkar === 1);

    const s = await getCurrentStreak();
    setStreak(s);

    const pos = await getLastPosition();
    setLastPos(pos);
    setLastSurah(pos?.surahId ? getSurahById(pos.surahId) : null);

    setLoading(false);
  };

  // ✅ تحميل البيانات عند فتح الشاشة / الرجوع لها
  useEffect(() => {
    const unsub = navigation.addListener("focus", load);
    load();
    return unsub;
  }, [navigation]);

  /**
   * ✅ Mirror Mode:
   * - يفتح مرة واحدة عند فتح التطبيق/الشاشة أول مرة
   * - ويظهر أيضاً عند رجوع التطبيق Active (من الخلفية)
   * - بدون تكرار مزدوج
   */
  // useEffect(() => {
  //   // افتح مرة عند أول mount
  //   if (!openedOnceRef.current) {
  //     openedOnceRef.current = true;
  //     setShowMirrorModal(true);
  //   }

  //   const sub = AppState.addEventListener("change", (state) => {
  //     if (state === "active") {
  //       setShowMirrorModal(true);
  //     }
  //   });

  //   return () => sub.remove();
  // }, []);

  const coach = buildCoachMessage({
    goalPages,
    pagesToday,
    morningDone,
    eveningDone,
    streak,
  });

  const continueQuran = () => {
    if (!lastPos?.surahId) {
      navigation.navigate("Quran");
      return;
    }
    navigation.navigate("SurahReader", {
      surahId: lastPos.surahId,
      pageIndex: lastPos.pageIndex || 0,
      startIndex: lastPos.ayahIndex || 0,
    });
  };

  const goToQuranSmart = () => {
    if (lastPos?.surahId) continueQuran();
    else navigation.navigate("Quran");
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  };

  // ✅ Grid actions list
  const actions = [
    {
      key: "quran",
      label: lastPos?.surahId ? "تابع ورد القرآن" : "إكمال ورد القرآن",
      icon: "book-open-variant",
      onPress: goToQuranSmart,
    },
    { key: "azkar", label: "الأذكار", icon: "hands-pray", onPress: () => navigation.navigate("Azkar") },
    { key: "sakinah", label: "السكينة", icon: "notebook-heart-outline", onPress: () => navigation.navigate("Sakinah") },
    { key: "mosques", label: "المساجد", icon: "mosque", onPress: () => navigation.navigate("Mosques") },
    { key: "asmaa", label: "أسماء الله", icon: "book-heart-outline", onPress: () => navigation.navigate("AsmaaAllah") },
    { key: "khatm", label: "خطة الختمة", icon: "calendar-clock", onPress: () => navigation.navigate("KhatmPlan") },
  ];

  // ✅ اختيار المزاج -> انتقال
  // const chooseMood = async (mood) => {
  //   setShowMirrorModal(false);
  //   navigation.navigate("MirrorResult", { mood });
  // };

  // const skipMirror = async () => {
  //   setShowMirrorModal(false);
  // };

  return (
    <View style={styles.container}>
      {/* ✅ Mirror Mode Modal */}
      {/* <Modal visible={showMirrorModal} transparent animationType="fade" statusBarTranslucent>
        <Pressable style={styles.mirrorBackdrop} onPress={skipMirror} />
        <View style={styles.mirrorCenter}>
          <View style={styles.mirrorCard}>
            <View style={styles.mirrorHeader}>
              <View style={styles.mirrorIcon}>
                <MaterialCommunityIcons name="moon-waning-crescent" size={18} color={COLORS.primary} />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.mirrorTitle}>كيف يومك اليوم؟</Text>
                <Text style={styles.mirrorSub}>اختيار واحد، لنقدم لك تجربة تناسبك.</Text>
              </View>

              <TouchableOpacity onPress={skipMirror} activeOpacity={0.9} style={styles.mirrorClose}>
                <MaterialCommunityIcons name="close" size={18} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.mirrorBody}>
              <TouchableOpacity style={styles.moodBtn} activeOpacity={0.9} onPress={() => chooseMood("tired")}>
                <MaterialCommunityIcons name="weather-night" size={18} color="white" />
                <Text style={styles.moodText}>متعب</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.moodBtn2} activeOpacity={0.9} onPress={() => chooseMood("normal")}>
                <MaterialCommunityIcons name="weather-partly-cloudy" size={18} color={COLORS.primary} />
                <Text style={styles.moodText2}>طبيعي</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.moodBtn3} activeOpacity={0.9} onPress={() => chooseMood("calm")}>
                <MaterialCommunityIcons name="heart-outline" size={18} color={COLORS.primary} />
                <Text style={styles.moodText2}>مطمئن</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.mirrorLater} activeOpacity={0.9} onPress={skipMirror}>
                <Text style={styles.mirrorLaterText}>لاحقاً</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal> */}

      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>تطبيق مُبِين</Text>
            <Text style={styles.subtitle}>
              {loading ? "جارِ التحميل..." : `اليوم ${todayKey()} • هدفك: ${goalPages} صفحات`}
            </Text>
          </View>

          <View style={styles.headerIcons}>
            <TouchableOpacity style={styles.iconBtn} onPress={load} activeOpacity={0.9}>
              <MaterialCommunityIcons name="refresh" size={22} color={COLORS.text} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate("Settings")} activeOpacity={0.9}>
              <MaterialCommunityIcons name="cog-outline" size={22} color={COLORS.text} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Hero */}
        <LinearGradient colors={[COLORS.primary, COLORS.primary2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>تقدّم اليوم</Text>

            <Text style={styles.heroText}>
              {loading
                ? "..."
                : `قرآن: ${pagesToday}/${goalPages} • ستريك: ${streak} يوم${
                    lastSurah
                      ? `\nآخر موضع: ${lastSurah.name} • صفحة ${Number(lastPos.pageIndex || 0) + 1}${
                          lastPos.ayahId ? ` • آية ${lastPos.ayahId}` : ""
                        }`
                      : ""
                  }`}
            </Text>

            <TouchableOpacity onPress={goToQuranSmart} style={styles.heroBtn} activeOpacity={0.9}>
              <Text style={styles.heroBtnText}>{lastPos?.surahId ? "تابع من حيث توقفت" : "اذهب للقرآن"}</Text>
              <MaterialCommunityIcons name="arrow-left" size={18} color={COLORS.primary} />
            </TouchableOpacity>
          </View>

          <View style={styles.heroIconWrap}>
            <Image source={require("../../assets/app.png")} style={styles.heroBtnImage} resizeMode="contain" />
          </View>
        </LinearGradient>

        {/* Mini cards */}
        <View style={styles.row}>
          <MiniCard
            title="أذكار الصباح"
            value={loading ? "..." : morningDone ? "مكتمل" : "غير مكتمل"}
            icon="weather-sunny"
            onPress={() => navigation.navigate("Azkar")}
          />
          <MiniCard
            title="أذكار المساء"
            value={loading ? "..." : eveningDone ? "مكتمل" : "غير مكتمل"}
            icon="weather-night"
            onPress={() => navigation.navigate("Azkar")}
          />
        </View>

        {/* Coach card */}
        <View style={styles.coachCard}>
          <View style={styles.coachIcon}>
            <MaterialCommunityIcons name="shield-star-outline" size={18} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.coachTitle}>مدرب اليوم</Text>
            <Text style={styles.coachText}>{loading ? "..." : coach}</Text>
          </View>
        </View>

        {/* Quick actions GRID */}
        <View style={styles.gridWrap}>
          <FlatList
            data={actions.slice(0, 6)}
            keyExtractor={(item) => item.key}
            numColumns={3}
            scrollEnabled={false}
            columnWrapperStyle={styles.gridRow}
            contentContainerStyle={styles.gridList}
            renderItem={({ item }) => <GridAction label={item.label} icon={item.icon} onPress={item.onPress} />}
          />
        </View>
      </ScrollView>
    </View>
  );
}

function MiniCard({ title, value, icon, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.miniCard} activeOpacity={0.9}>
      <View style={styles.miniTop}>
        <Text style={styles.miniTitle}>{title}</Text>
        <View style={styles.miniIcon}>
          <MaterialCommunityIcons name={icon} size={18} color={COLORS.primary} />
        </View>
      </View>
      <Text style={styles.miniValue}>{value}</Text>
    </TouchableOpacity>
  );
}

function GridAction({ label, icon, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={styles.gridItem}>
      <View style={styles.gridIcon}>
        <MaterialCommunityIcons name={icon} size={30} color={COLORS.primary} />
      </View>
      <Text style={styles.gridLabel} numberOfLines={2}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    paddingTop: 39,
    paddingHorizontal: SPACING.md,
    direction: "rtl",
  },
  scrollContent: { paddingBottom: 110 },

  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: SPACING.md },
  title: { fontSize: 22, fontWeight: "800", color: COLORS.text },
  subtitle: { marginTop: 4, color: COLORS.muted },
  headerIcons: { flexDirection: "row", gap: 10 },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    ...SHADOW.card,
  },

  hero: { borderRadius: RADIUS.xl, padding: SPACING.lg, flexDirection: "row", alignItems: "center", ...SHADOW.card },
  heroTitle: { color: "white", fontSize: 18, fontWeight: "800", marginBottom: 6 },
  heroText: { color: "rgba(255,255,255,0.85)", lineHeight: 20, marginBottom: 12 },
  heroBtn: {
    alignSelf: "flex-start",
    backgroundColor: "white",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  heroBtnText: { color: COLORS.primary, fontWeight: "800" },
  heroIconWrap: {
    width: 74,
    height: 74,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },
  heroBtnImage: { width: 100, height: 100, overflow: "hidden", borderRadius: 20 },

  row: { flexDirection: "row", gap: 12, marginTop: SPACING.md },
  miniCard: { flex: 1, backgroundColor: COLORS.card, borderRadius: RADIUS.lg, padding: SPACING.md, ...SHADOW.card },
  miniTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  miniTitle: { color: COLORS.muted, fontWeight: "700" },
  miniIcon: { width: 32, height: 32, borderRadius: 12, backgroundColor: "rgba(109,76,247,0.12)", alignItems: "center", justifyContent: "center" },
  miniValue: { marginTop: 10, fontSize: 16, fontWeight: "900", color: COLORS.text },

  coachCard: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    ...SHADOW.card,
  },
  coachIcon: { width: 38, height: 38, borderRadius: 16, backgroundColor: "rgba(109,76,247,0.10)", alignItems: "center", justifyContent: "center", marginTop: 2 },
  coachTitle: { fontWeight: "900", color: COLORS.text },
  coachText: { marginTop: 4, color: "rgba(31,27,46,0.70)", fontWeight: "800", lineHeight: 20 },

  gridWrap: { marginTop: SPACING.lg },
  gridList: { paddingTop: 10 },
  gridRow: { justifyContent: "space-between", marginBottom: 10 },
  gridItem: { width: "32%", borderRadius: RADIUS.xl, alignItems: "center", justifyContent: "center" },
  gridIcon: { width: 64, height: 64, borderRadius: 16, backgroundColor: "rgba(109,76,247,0.10)", alignItems: "center", justifyContent: "center" },
  gridLabel: { marginTop: 8, fontWeight: "900", color: COLORS.text, lineHeight: 16, textAlign: "center", fontSize: 12 },

  // ===== Mirror Modal styles =====
  mirrorBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.35)" },
  mirrorCenter: { flex: 1, justifyContent: "center", paddingHorizontal: SPACING.md },
  mirrorCard: { backgroundColor: COLORS.card, borderRadius: RADIUS.xl, padding: SPACING.lg, ...SHADOW.card },
  mirrorHeader: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  mirrorIcon: { width: 38, height: 38, borderRadius: 16, backgroundColor: "rgba(109,76,247,0.10)", alignItems: "center", justifyContent: "center", marginTop: 2 },
  mirrorTitle: { fontWeight: "900", color: COLORS.text, fontSize: 16 },
  mirrorSub: { marginTop: 6, color: "rgba(31,27,46,0.70)", fontWeight: "800", lineHeight: 20 },
  mirrorClose: { width: 40, height: 40, borderRadius: 14, backgroundColor: "rgba(31,27,46,0.06)", alignItems: "center", justifyContent: "center" },
  mirrorBody: { marginTop: 12 },

  moodBtn: {
    height: 52,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    ...SHADOW.card,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  moodText: { color: "white", fontWeight: "900" },

  moodBtn2: {
    marginTop: 10,
    height: 52,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(109,76,247,0.10)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  moodBtn3: {
    marginTop: 10,
    height: 52,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(31,27,46,0.05)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  moodText2: { color: COLORS.primary, fontWeight: "900" },

  mirrorLater: { marginTop: 10, alignItems: "center", paddingVertical: 6 },
  mirrorLaterText: { fontWeight: "900", color: "rgba(31,27,46,0.55)" },
});
