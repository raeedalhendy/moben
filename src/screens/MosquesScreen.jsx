// src/screens/MosquesScreen.js
import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  Linking,
  Platform,
} from "react-native";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";

/**
 * نسخة "أدق عملياً":
 * - نجلب كل أماكن العبادة الإسلامية (حتى لو موسومة بشكل عام) + المساجد الصريحة
 * - لا نحذف النتائج التي قد تكون مسجد فعلاً، بل نصنّفها:
 *    verified: true  => مسجد/جامع مؤكد غالباً
 *    verified: false => غير مؤكد (قد يكون مصلى/مركز/وسم ناقص)
 * - زر "مو مسجد" لإخفاء العنصر محلياً (تعلم من المستخدم)
 */

const HIDDEN_MOSQUES_KEY = "hidden_mosques_v1";

function haversineMeters(lat1, lon1, lat2, lon2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function formatKm(meters) {
  if (!Number.isFinite(meters)) return "";
  if (meters < 1000) return `${Math.round(meters)} م`;
  return `${(meters / 1000).toFixed(1)} كم`;
}

function openMaps(lat, lon, label = "Mosque") {
  const q = encodeURIComponent(label);
  const url =
    Platform.OS === "ios"
      ? `http://maps.apple.com/?ll=${lat},${lon}&q=${q}`
      : `geo:${lat},${lon}?q=${lat},${lon}(${q})`;

  Linking.openURL(url).catch(() => {
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lon}`);
  });
}

function classifyMosques(items) {
  const seen = new Set();
  const out = [];

  const isVerifiedByTags = (t = {}) => {
    if (t.amenity === "mosque") return true;
    if (t.place_of_worship === "mosque") return true;
    if (t.building === "mosque") return true;
    if (t.mosque === "yes") return true;
    return false;
  };

  const looksMosqueByName = (name = "") => {
    const n = String(name).toLowerCase();
    return (
      n.includes("مسجد") ||
      n.includes("جامع") ||
      n.includes("masjid") ||
      n.includes("mosque") ||
      n.includes("jami") ||
      n.includes("jamia") ||
      n.includes("masjed")
    );
  };

  for (const it of items) {
    // إزالة تكرار بسيط
    const k = `${it.name}-${it.lat.toFixed(5)}-${it.lon.toFixed(5)}`;
    if (seen.has(k)) continue;
    seen.add(k);

    const verified = isVerifiedByTags(it.tags) || looksMosqueByName(it.name);

    out.push({ ...it, verified });
  }

  return out;
}

async function fetchNearbyMosques(lat, lon, radiusMeters) {
  // ✅ استعلام واسع: لا يفوّت المساجد التي موسومة place_of_worship فقط
  const query = `
    [out:json][timeout:25];
    (
      // 1) مساجد صريحة
      node(around:${radiusMeters},${lat},${lon})["amenity"="mosque"];
      way(around:${radiusMeters},${lat},${lon})["amenity"="mosque"];
      relation(around:${radiusMeters},${lat},${lon})["amenity"="mosque"];

      // 2) أي مكان عبادة مسلم (قد يكون مسجد/مصلى - نعرضه مع شارة)
      node(around:${radiusMeters},${lat},${lon})["amenity"="place_of_worship"]["religion"="muslim"];
      way(around:${radiusMeters},${lat},${lon})["amenity"="place_of_worship"]["religion"="muslim"];
      relation(around:${radiusMeters},${lat},${lon})["amenity"="place_of_worship"]["religion"="muslim"];

      // 3) مباني موسومة مسجد
      node(around:${radiusMeters},${lat},${lon})["building"="mosque"];
      way(around:${radiusMeters},${lat},${lon})["building"="mosque"];
      relation(around:${radiusMeters},${lat},${lon})["building"="mosque"];
    );
    out center tags;
  `;

  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
    body: "data=" + encodeURIComponent(query),
  });

  if (!res.ok) throw new Error("Overpass request failed");
  const data = await res.json();
  const elements = Array.isArray(data?.elements) ? data.elements : [];

  const items = elements
    .map((el) => {
      const elLat = el.type === "node" ? el.lat : el?.center?.lat;
      const elLon = el.type === "node" ? el.lon : el?.center?.lon;
      if (!Number.isFinite(elLat) || !Number.isFinite(elLon)) return null;

      const name =
        el?.tags?.name ||
        el?.tags?.["name:ar"] ||
        el?.tags?.["name:en"] ||
        "مكان عبادة";

      const addr =
        el?.tags?.["addr:street"] ||
        el?.tags?.["addr:place"] ||
        el?.tags?.["addr:district"] ||
        el?.tags?.["addr:city"] ||
        "";

      const distance = haversineMeters(lat, lon, elLat, elLon);

      return {
        id: `${el.type}-${el.id}`,
        name,
        address: addr,
        lat: elLat,
        lon: elLon,
        distance,
        tags: el?.tags || {},
      };
    })
    .filter(Boolean);

  const classified = classifyMosques(items);

  // ✅ ترتيب: المؤكد أولاً ثم حسب المسافة
  classified.sort((a, b) => {
    if (a.verified !== b.verified) return a.verified ? -1 : 1;
    return a.distance - b.distance;
  });

  return classified;
}

async function loadHiddenSet() {
  try {
    const raw = await AsyncStorage.getItem(HIDDEN_MOSQUES_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

async function saveHiddenSet(set) {
  try {
    await AsyncStorage.setItem(HIDDEN_MOSQUES_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore
  }
}

export default function MosquesScreen() {
  const [loading, setLoading] = useState(true);
  const [locError, setLocError] = useState("");
  const [radius, setRadius] = useState(5000); // 5km
  const [myPos, setMyPos] = useState(null); // {lat, lon}
  const [mosques, setMosques] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [hiddenIds, setHiddenIds] = useState(new Set());

  const radiusLabel = useMemo(() => {
    if (radius === 2000) return "2 كم";
    if (radius === 5000) return "5 كم";
    if (radius === 10000) return "10 كم";
    if (radius === 15000) return "15 كم";
    return formatKm(radius);
  }, [radius]);

  const visibleMosques = useMemo(() => {
    if (!hiddenIds?.size) return mosques;
    return mosques.filter((m) => !hiddenIds.has(m.id));
  }, [mosques, hiddenIds]);

  const load = async ({ keepLocation } = { keepLocation: false }) => {
    setLocError("");
    setLoading(true);

    try {
      const hid = await loadHiddenSet();
      setHiddenIds(hid);

      let coords = myPos;

      if (!coords || !keepLocation) {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          setLocError("لازم إذن الموقع لنجيب أقرب المساجد.");
          setMosques([]);
          setLoading(false);
          return;
        }

        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });

        coords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        setMyPos(coords);
      }

      const list = await fetchNearbyMosques(coords.lat, coords.lon, radius);
      setMosques(list);
    } catch {
      setLocError("صار خطأ بجلب المساجد. جرّب مرة ثانية.");
      setMosques([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load({ keepLocation: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [radius]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await load({ keepLocation: true });
    } finally {
      setRefreshing(false);
    }
  };


  const undoHidden = async () => {
    const next = new Set();
    setHiddenIds(next);
    await saveHiddenSet(next);
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity activeOpacity={0.9} style={styles.card} onPress={() => openMaps(item.lat, item.lon, item.name)}>
      <View style={styles.cardTop}>
        <View style={styles.iconWrap}>
          <MaterialCommunityIcons name="mosque" size={20} color={COLORS.primary} />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.name}
          </Text>
          {!!item.address && (
            <Text style={styles.cardSub} numberOfLines={1}>
              {item.address}
            </Text>
          )}
        </View>

        {!item.verified && (
          <View style={styles.badgeUnverified}>
            <MaterialCommunityIcons name="alert-circle-outline" size={14} color={COLORS.primary} />
            <Text style={styles.badgeText}>غير مؤكد</Text>
          </View>
        )}

        <View style={styles.distPill}>
          <MaterialCommunityIcons name="map-marker-distance" size={16} color={COLORS.primary} />
          <Text style={styles.distText}>{formatKm(item.distance)}</Text>
        </View>
      </View>

      <View style={styles.cardActions}>
        <TouchableOpacity style={styles.btnPrimary} activeOpacity={0.9} onPress={() => openMaps(item.lat, item.lon, item.name)}>
          <MaterialCommunityIcons name="directions" size={18} color="white" />
          <Text style={styles.btnTextWhite}>اتجاهات</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>المساجد القريبة</Text>
          <Text style={styles.subtitle}>نطاق البحث: {radiusLabel}</Text>
        </View>

        <View style={{ flexDirection: "row", gap: 10 }}>
          {!!hiddenIds.size && (
            <TouchableOpacity style={styles.iconBtn} activeOpacity={0.9} onPress={undoHidden}>
              <MaterialCommunityIcons name="backup-restore" size={22} color={COLORS.text} />
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.9} onPress={() => load({ keepLocation: true })}>
            <MaterialCommunityIcons name="refresh" size={22} color={COLORS.text} />
            </TouchableOpacity>
        </View>
      </View>

      {/* Radius selector */}
      <View style={styles.radiusRow}>
        <RadiusChip label="2 كم" active={radius === 2000} onPress={() => setRadius(2000)} />
        <RadiusChip label="5 كم" active={radius === 5000} onPress={() => setRadius(5000)} />
        <RadiusChip label="10 كم" active={radius === 10000} onPress={() => setRadius(10000)} />
        <RadiusChip label="15 كم" active={radius === 15000} onPress={() => setRadius(15000)} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator />
          <Text style={styles.loadingText}>جارِ البحث عن المساجد...</Text>
        </View>
      ) : locError ? (
        <View style={styles.center}>
          <MaterialCommunityIcons name="alert-circle-outline" size={26} color={COLORS.primary} />
          <Text style={styles.errorText}>{locError}</Text>

          <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.9} onPress={() => load({ keepLocation: false })}>
            <Text style={styles.primaryBtnText}>إعادة المحاولة</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={visibleMosques}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          onRefresh={onRefresh}
          refreshing={refreshing}
          contentContainerStyle={{ paddingBottom: 24 }}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.errorText}>ما لقينا نتائج ضمن هذا النطاق. جرّب وسّع البحث.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

function RadiusChip({ label, active, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    paddingTop: 56,
    paddingHorizontal: SPACING.md,
    direction: "rtl",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.md,
  },
  title: { fontSize: 20, fontWeight: "900", color: COLORS.text },
  subtitle: { marginTop: 4, color: COLORS.muted, fontWeight: "700" },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    ...SHADOW.card,
  },

  radiusRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: SPACING.md,
    flexWrap: "wrap",
  },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: "rgba(109,76,247,0.10)",
  },
  chipActive: {
    backgroundColor: COLORS.primary,
  },
  chipText: {
    fontWeight: "900",
    color: COLORS.primary,
  },
  chipTextActive: {
    color: "white",
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  loadingText: { marginTop: 10, color: COLORS.muted, fontWeight: "800" },
  errorText: { marginTop: 10, color: COLORS.text, fontWeight: "800", textAlign: "center", lineHeight: 20 },

  primaryBtn: {
    marginTop: 12,
    height: 48,
    paddingHorizontal: 18,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    ...SHADOW.card,
  },
  primaryBtnText: { color: "white", fontWeight: "900" },

  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    marginBottom: 10,
    ...SHADOW.card,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 16,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { fontWeight: "900", color: COLORS.text, fontSize: 15 },
  cardSub: { marginTop: 4, color: COLORS.muted, fontWeight: "700" },

  badgeUnverified: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "rgba(109,76,247,0.10)",
    marginRight: 6,
  },
  badgeText: { fontWeight: "900", color: COLORS.primary, fontSize: 12 },

  distPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "rgba(31,27,46,0.06)",
  },
  distText: { fontWeight: "900", color: COLORS.text },

  cardActions: {
    marginTop: 12,
    flexDirection: "row",
    gap: 10,
    justifyContent: "flex-start",
    flexWrap: "wrap",
  },

  btnPrimary: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    ...SHADOW.card,
  },
  btnTextWhite: { color: "white", fontWeight: "900" },

  btnGhost: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(109,76,247,0.10)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  btnTextGhost: { color: COLORS.primary, fontWeight: "900" },
});
