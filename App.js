import React, { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import AppNavigator from "./src/navigation/AppNavigator";
import { initDb } from "./src/database/db";
import { setupOrUpdateDailyNotifications } from "./src/services/notificationService";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { pauseAdhanForToday } from "./src/services/adhanNotificationService";
import * as Notifications from "expo-notifications";
import { StatusBar } from 'expo-status-bar';

// ✅ Splash UI
import SplashScreen from "./src/screens/SplashScreen";

export default function App() {
  const [ready, setReady] = useState(false);

  const SPLASH_MIN_TIME = 3000; // بالميلي ثانية

  // ---- AsyncStorage guard (مثل ما عندك) ----
  const _getItem = AsyncStorage.getItem.bind(AsyncStorage);
  const _setItem = AsyncStorage.setItem.bind(AsyncStorage);
  const _removeItem = AsyncStorage.removeItem.bind(AsyncStorage);

  AsyncStorage.getItem = async (key, ...args) => {
    if (typeof key !== "string") {
      return null;
    }
    return _getItem(key, ...args);
  };

  AsyncStorage.setItem = async (key, value, ...args) => {
    if (typeof key !== "string") {
      return;
    }
    return _setItem(key, value, ...args);
  };

  AsyncStorage.removeItem = async (key, ...args) => {
    if (typeof key !== "string") {
      return;
    }
    return _removeItem(key, ...args);
  };

   useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener(async (response) => {
      const actionId = response?.actionIdentifier;

      if (actionId === "STOP_TODAY") {
        await pauseAdhanForToday();
      }
    });

    return () => sub.remove();
  }, []);
  // ---- Init + minimum splash time ----
  useEffect(() => {
    let isMounted = true;
    let timer = null;

    (async () => {
      const start = Date.now();

      try {
        await initDb();

        // لا تجعل الإشعارات تكسر فتح التطبيق
        try {
          await setupOrUpdateDailyNotifications();
        } catch (e) {
          console.log("Notifications setup error:", e);
        }
      } catch (e) {
        console.log("DB init error:", e);
      }

      // ⏱️ ضمان مدة دنيا للـ Splash
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, SPLASH_MIN_TIME - elapsed);

      timer = setTimeout(() => {
        if (isMounted) setReady(true);
      }, remaining);
    })();

    return () => {
      isMounted = false;
      if (timer) clearTimeout(timer);
    };
  }, []);

  
  if (!ready) {
    return <SplashScreen />;
  }

  return (
    <>
    <StatusBar style="auto" backgroundColor="#4c28dcff" />
    <NavigationContainer>
      <AppNavigator />
    </NavigationContainer></>
  );
}
