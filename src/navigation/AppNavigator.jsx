// src/navigation/AppNavigator.js
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Pressable,
  Platform,
  Animated,
  Easing,
} from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";

import HomeScreen from "../screens/HomeScreen";
import QuranScreen from "../screens/QuranScreen";
import AzkarScreen from "../screens/AzkarScreen";
import StatsScreen from "../screens/StatsScreen";
import SettingsScreen from "../screens/SettingsScreen";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";

import QuranReaderScreen from "../screens/QuranReaderScreen";
import SurahPagesScreen from "../screens/SurahPagesScreen";
import SurahPageReaderScreen from "../screens/SurahPageReaderScreen";
import SakinahScreen from "../screens/SakinahScreen";
import FocusSessionScreen from "../screens/FocusSessionScreen";
import AyahForYourTimeScreen from "../screens/AyahForYourTimeScreen";
import DailyWrapScreen from "../screens/DailyWrapScreen";
import ChallengesScreen from "../screens/ChallengesScreen";
import StreakScreen from "../screens/StreakScreen";
import SurahReader from "../screens/SurahReader";
import DuasScreen from "../screens/DuasScreen";
import PrayerTimesScreen from "../screens/PrayerTimesScreen";
import WidgetGuideScreen from "../screens/WidgetGuideScreen";
import MosquesScreen from "../screens/MosquesScreen";
import AsmaaAllahScreen from "../screens/AsmaaAllahScreen";
import KhatmPlanScreen from "../screens/KhatmPlanScreen";
import KhatmTodayScreen from "../screens/KhatmTodayScreen";
import KhatmQuranScreen from "../screens/KhatmQuranScreen";
import KhatmSurahReaderScreen from "../screens/KhatmSurahReaderScreen";
import MirrorResultScreen from "../screens/MirrorResultScreen";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const TAB_BAR_HEIGHT = 64;

/**
 * Overlay مع:
 * - Blur خلفي
 * - منع لمس الخلفية (يشمل كل الشاشة)
 * - Animation: slide up/down + fade
 */
function QuickNavOverlay({ visible, onClose, onNavigate }) {
  const [mounted, setMounted] = useState(false);

  const anim = useRef(new Animated.Value(0)).current; // 0 closed, 1 open

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(anim, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      return;
    }

    Animated.timing(anim, {
      toValue: 0,
      duration: 220,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setMounted(false);
    });
  }, [visible, anim]);

  if (!mounted) return null;

  const items = [
    { title: "آية لوقتك", sub: "آية حسب وقتك وحالتك", icon: "book-heart-outline", route: "AyahForYourTime" },
    { title: "جلسة تسبيح", sub: "هدوء وتركيز", icon: "meditation", route: "FocusSession" },
    { title: "ملخص اليوم", sub: "نعمة/محاسبة/دعاء", icon: "calendar-check-outline", route: "DailyWrap" },
    { title: "التحديات", sub: "مهام وتحفيز", icon: "trophy-outline", route: "Challenges" },
    { title: "الستريك", sub: "سلسلة الالتزام", icon: "fire", route: "Streak" },
  ];

  // backdrop fade
  const backdropOpacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  // panel slide + fade
  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 0],
  });

  const panelOpacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const close = () => onClose?.();

  return (
    <View style={[StyleSheet.absoluteFill, styles.overlayRoot]} pointerEvents="auto">
      {/* 1) طبقة تمنع اللمس بالخلفية بالكامل + blur */}
      <Animated.View style={[styles.overlayBackdropWrap, { opacity: backdropOpacity }]}>
        <BlurView
          style={StyleSheet.absoluteFillObject}
          intensity={Platform.OS === "android" ? 85 : 25}
          tint="dark"
          experimentalBlurMethod="dimezisBlurView"
        />

        {/* تعتيم لطيف فوق البلور */}
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFillObject,
            { backgroundColor: "rgba(0,0,0,0.25)" },
          ]}
        />

        {/* ضغط بأي مكان خارج اللوحة يسكر + يمنع لمس اللي تحت */}
        <Pressable style={StyleSheet.absoluteFillObject} onPress={close} />
      </Animated.View>

      {/* 2) اللوحة نفسها */}
      <Animated.View
        style={[
          styles.overlayPanel,
          {
            opacity: panelOpacity,
            transform: [{ translateY }],
          },
        ]}
      >
        <View style={styles.overlayHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.overlayTitle}>القائمة السريعة</Text>
            <Text style={styles.overlaySub}>اختصارات للميزات الجديدة</Text>
          </View>

          <TouchableOpacity onPress={close} activeOpacity={0.9} style={styles.closeBtn}>
            <MaterialCommunityIcons name="close" size={18} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        <View style={{ marginTop: 10 }}>
          {items.map((it) => (
            <TouchableOpacity
              key={it.route}
              activeOpacity={0.9}
              style={styles.overlayItem}
              onPress={() => {
                close();
                setTimeout(() => onNavigate?.(it.route), 140);
              }}
            >
              <View style={styles.overlayItemIcon}>
                <MaterialCommunityIcons name={it.icon} size={20} color={COLORS.primary} />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.overlayItemTitle}>{it.title}</Text>
                <Text style={styles.overlayItemSub}>{it.sub}</Text>
              </View>

              <MaterialCommunityIcons name="chevron-left" size={22} color="rgba(31,27,46,0.30)" />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.bottomCloseBtn} activeOpacity={0.9} onPress={close}>
          <MaterialCommunityIcons name="close-circle-outline" size={18} color={COLORS.primary} />
          <Text style={styles.bottomCloseText}>إغلاق</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

/**
 * TabBar مخصص:
 * - زر ⭐ وسط يفتح/يسكر القائمة (Toggle)
 */
function CustomTabBar({ state, descriptors, navigation }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const activeTint = COLORS.primary;
  const inactiveTint = "rgba(31,27,46,0.45)";

  const iconForTab = (routeName, focused) => {
  const map = {
    Home: focused ? "home-variant" : "home-variant-outline",
    Quran: focused ? "book-open-variant" : "book-open-variant-outline",

    // ✅ أيقونة الأدعية
    Duas: focused ? "hands-pray" : "hands-pray",

    // ✅ أيقونة الصلاة (أوقات الصلاة)
    PrayerTimes: focused ? "clock" : "clock-outline",
  };
  return map[routeName] || "circle-outline";
};


  const go = (routeName) => {
    setMenuOpen(false);
    navigation.navigate(routeName);
  };

  const toggleMenu = () => setMenuOpen((v) => !v);

  return (
    <View pointerEvents="box-none">
      {/* 1) التاب بار */}
      <View style={styles.tabBarWrap}>
        <View style={styles.tabBar}>
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const label = options.tabBarLabel ?? options.title ?? route.name;
            const isFocused = state.index === index;

            const onPress = () => {
              // إذا القائمة مفتوحة، لا نبدّل تبويب بالخطأ (اختياري لكنه أنعم)
              if (menuOpen) return;

              const event = navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            // إدراج زر ⭐ بعد Quran
            const shouldInsertCenterBtn = index === 1;

            return (
              <React.Fragment key={route.key}>
                <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={styles.tabItem}>
                  <MaterialCommunityIcons
                    name={iconForTab(route.name, isFocused)}
                    size={24}
                    color={isFocused ? activeTint : inactiveTint}
                  />
                  <Text style={[styles.tabLabel, { color: isFocused ? activeTint : inactiveTint }]}>
                    {label}
                  </Text>
                </TouchableOpacity>

                {shouldInsertCenterBtn ? (
                  <View style={styles.centerBtnSlot}>
                    <TouchableOpacity
                      activeOpacity={0.9}
                      onPress={toggleMenu} // ✅ فتح/إغلاق بالنجمة نفسها
                      style={[
                        styles.centerBtn,
                        menuOpen && styles.centerBtnOpen, // (اختياري) شكل مختلف وقت الفتح
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={menuOpen ? "close" : "star"} // ✅ أيقونة تتغير (اختياري)
                        size={22}
                        color="white"
                      />
                    </TouchableOpacity>
                  </View>
                ) : null}
              </React.Fragment>
            );
          })}
        </View>
      </View>

      {/* 2) الأوفرلاي لازم يكون “بعد” التاب بار + zIndex عالي ليغطي الشاشة كلها */}
      <QuickNavOverlay
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        onNavigate={(routeName) => go(routeName)}
      />
    </View>
  );
}

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <CustomTabBar {...props} />}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: "الرئيسية" }} />
      <Tab.Screen name="Quran" component={QuranScreen} options={{ title: "القرآن" }} />
      <Tab.Screen name="Duas" component={DuasScreen} options={{ title: "الأدعية" }} />
      <Tab.Screen name="PrayerTimes" component={PrayerTimesScreen} options={{ title: "الصلاة" }} />
      
    </Tab.Navigator>
  );
}


export default function AppNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
        animationDuration: 220,
      }}
    >
      <Stack.Screen name="Tabs" component={Tabs} />

      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="Reader" component={QuranReaderScreen} />
      <Stack.Screen name="SurahPages" component={SurahPagesScreen} />
      <Stack.Screen name="SurahReader" component={SurahPageReaderScreen} />
      <Stack.Screen name="Stats" component={StatsScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Azkar" component={AzkarScreen} options={{ headerShown: false }} />

      <Stack.Screen name="Sakinah" component={SakinahScreen} options={{ title: "سجل السكينة" }} />
      <Stack.Screen name="FocusSession" component={FocusSessionScreen} options={{ headerShown: false }} />
      <Stack.Screen name="AyahForYourTime" component={AyahForYourTimeScreen} options={{ headerShown: false }} />
      <Stack.Screen name="DailyWrap" component={DailyWrapScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Challenges" component={ChallengesScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Streak" component={StreakScreen} options={{ headerShown: false }} />
      <Stack.Screen name="SurahReaderr" component={SurahReader} options={{ headerShown: false }} />
      <Stack.Screen name="WidgetGuide" component={WidgetGuideScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Mosques" component={MosquesScreen} options={{ headerShown: false }} />
      <Stack.Screen name="AsmaaAllah" component={AsmaaAllahScreen} options={{ headerShown: false }} />
      <Stack.Screen name="KhatmPlan" component={KhatmPlanScreen} options={{ headerShown: false }} />
      <Stack.Screen name="KhatmToday" component={KhatmTodayScreen} options={{ headerShown: false }}/>
    <Stack.Screen name="KhatmQuran" component={KhatmQuranScreen} />
    <Stack.Screen name="KhatmSurahReader" component={KhatmSurahReaderScreen} />
    <Stack.Screen name="MirrorResult" component={MirrorResultScreen} />

    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBarWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },

  tabBar: {
    height: TAB_BAR_HEIGHT,
    paddingBottom: 10,
    paddingTop: 10,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    overflow: "visible",
    ...SHADOW.card,
  },

  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },

  tabLabel: {
    fontSize:13,
    fontWeight: "800",
  },

  centerBtnSlot: {
    width: 68,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -24,
  },

  centerBtn: {
    width: 56,
    height: 56,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    ...SHADOW.card,
  },

  // اختياري: لمسة شكلية وقت الفتح
  centerBtnOpen: {
    opacity: 0.95,
    transform: [{ scale: 0.98 }],
  },

  // --- Overlay styles ---
  overlayRoot: {
    zIndex: 9999, // ✅ فوق كل شي
    elevation: 9999, // ✅ للأندرويد
  },

  overlayBackdropWrap: {
    ...StyleSheet.absoluteFillObject,
  },

  overlayPanel: {
    position: "absolute",
    left: SPACING.md,
    right: SPACING.md,
    bottom: TAB_BAR_HEIGHT + 18,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.card,
    padding: SPACING.lg,
    ...SHADOW.card,
    maxHeight: Platform.select({ ios: 940, android: 960 }),
    direction:"rtl"
  },

  overlayHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  overlayTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: COLORS.text,
  },

  overlaySub: {
    marginTop: 4,
    color: COLORS.muted,
    fontWeight: "700",
  },

  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "rgba(31,27,46,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },

  overlayItem: {
    marginTop: 10,
    borderRadius: RADIUS.lg,
    padding: 12,
    backgroundColor: "rgba(31,27,46,0.04)",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  overlayItemIcon: {
    width: 42,
    height: 42,
    borderRadius: 16,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },

  overlayItemTitle: {
    fontWeight: "900",
    color: COLORS.text,
  },

  overlayItemSub: {
    marginTop: 4,
    color: "rgba(31,27,46,0.65)",
    fontWeight: "800",
  },

  bottomCloseBtn: {
    marginTop: 12,
    height: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  bottomCloseText: {
    fontWeight: "900",
    color: COLORS.primary,
  },
});
