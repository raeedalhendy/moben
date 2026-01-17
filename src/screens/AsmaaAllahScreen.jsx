// src/screens/AsmaaAllahScreen.js
import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  Modal,
  Pressable,
  Share,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";

/**
 * صفحة أسماء الله الحسنى (99)
 * - بحث سريع
 * - تفاصيل + شرح مختصر
 * - مفضلة ⭐
 * - "اسم اليوم" (يتغير يومياً)
 * - عدّاد ذكر بسيط داخل التفاصيل
 * - مشاركة
 */

const FAV_KEY = "asmaa_favorites_v1";
const DAILY_KEY = "asmaa_daily_v1";

const ASMAA = [
  { id: 1, ar: "الله", tr: "Allah", meaning: "الاسم الجامع لكل صفات الكمال." },
  { id: 2, ar: "الرحمن", tr: "Ar-Rahman", meaning: "ذو الرحمة الواسعة." },
  { id: 3, ar: "الرحيم", tr: "Ar-Rahim", meaning: "الرحيم بعباده المؤمنين." },
  { id: 4, ar: "الملك", tr: "Al-Malik", meaning: "المالك لكل شيء." },
  { id: 5, ar: "القدوس", tr: "Al-Quddus", meaning: "المنزه عن كل نقص." },
  { id: 6, ar: "السلام", tr: "As-Salam", meaning: "السالم من العيوب، ومانح السلام." },
  { id: 7, ar: "المؤمن", tr: "Al-Mu’min", meaning: "المؤمِّن لعباده، المصدق لرسله." },
  { id: 8, ar: "المهيمن", tr: "Al-Muhaymin", meaning: "الرقيب الحافظ المسيطر." },
  { id: 9, ar: "العزيز", tr: "Al-‘Aziz", meaning: "الغالب الذي لا يُغلب." },
  { id: 10, ar: "الجبار", tr: "Al-Jabbar", meaning: "الجابر للكسير، القهّار." },
  { id: 11, ar: "المتكبر", tr: "Al-Mutakabbir", meaning: "المتعالي عن صفات الخلق." },
  { id: 12, ar: "الخالق", tr: "Al-Khaliq", meaning: "الموجد على غير مثال." },
  { id: 13, ar: "البارئ", tr: "Al-Bari’", meaning: "المبدع الخالق للخلق براءة." },
  { id: 14, ar: "المصور", tr: "Al-Musawwir", meaning: "الذي أعطى كل شيء صورته." },
  { id: 15, ar: "الغفار", tr: "Al-Ghaffar", meaning: "كثير المغفرة." },
  { id: 16, ar: "القهار", tr: "Al-Qahhar", meaning: "القاهر لكل شيء." },
  { id: 17, ar: "الوهاب", tr: "Al-Wahhab", meaning: "كثير العطاء بلا مقابل." },
  { id: 18, ar: "الرزاق", tr: "Ar-Razzaq", meaning: "الرازق لعباده." },
  { id: 19, ar: "الفتاح", tr: "Al-Fattah", meaning: "يفتح أبواب الخير والحكم." },
  { id: 20, ar: "العليم", tr: "Al-‘Alim", meaning: "العليم بكل شيء." },
  { id: 21, ar: "القابض", tr: "Al-Qabid", meaning: "القابض للرزق بحكمة." },
  { id: 22, ar: "الباسط", tr: "Al-Basit", meaning: "الباسط للرزق والفضل." },
  { id: 23, ar: "الخافض", tr: "Al-Khafid", meaning: "يخفض من يشاء بحكمة." },
  { id: 24, ar: "الرافع", tr: "Ar-Rafi‘", meaning: "يرفع من يشاء بفضله." },
  { id: 25, ar: "المعز", tr: "Al-Mu‘izz", meaning: "يُعِزّ من يشاء." },
  { id: 26, ar: "المذل", tr: "Al-Mudhill", meaning: "يُذِلّ من يشاء بحكمة." },
  { id: 27, ar: "السميع", tr: "As-Sami‘", meaning: "السامع لكل الأصوات." },
  { id: 28, ar: "البصير", tr: "Al-Basir", meaning: "المطلع على كل شيء." },
  { id: 29, ar: "الحكم", tr: "Al-Hakam", meaning: "الحاكم بين عباده." },
  { id: 30, ar: "العدل", tr: "Al-‘Adl", meaning: "العادل الذي لا يظلم." },
  { id: 31, ar: "اللطيف", tr: "Al-Latif", meaning: "الرفيق بعباده، المحسن إليهم." },
  { id: 32, ar: "الخبير", tr: "Al-Khabir", meaning: "العليم بخفايا الأمور." },
  { id: 33, ar: "الحليم", tr: "Al-Halim", meaning: "لا يعجل بالعقوبة." },
  { id: 34, ar: "العظيم", tr: "Al-‘Azim", meaning: "عظيم الذات والصفات." },
  { id: 35, ar: "الغفور", tr: "Al-Ghafur", meaning: "كثير المغفرة." },
  { id: 36, ar: "الشكور", tr: "Ash-Shakur", meaning: "يجزي على القليل بالكثير." },
  { id: 37, ar: "العلي", tr: "Al-‘Aliyy", meaning: "المتعالي فوق خلقه." },
  { id: 38, ar: "الكبير", tr: "Al-Kabir", meaning: "الكبير الذي لا أكبر منه." },
  { id: 39, ar: "الحفيظ", tr: "Al-Hafiz", meaning: "الحافظ لكل شيء." },
  { id: 40, ar: "المقيت", tr: "Al-Muqit", meaning: "المغيث والرازق والقادر." },
  { id: 41, ar: "الحسيب", tr: "Al-Hasib", meaning: "الكافي والمحاسب." },
  { id: 42, ar: "الجليل", tr: "Al-Jalil", meaning: "العظيم ذو الجلال." },
  { id: 43, ar: "الكريم", tr: "Al-Karim", meaning: "الجواد كثير الخير." },
  { id: 44, ar: "الرقيب", tr: "Ar-Raqib", meaning: "المراقب لعباده." },
  { id: 45, ar: "المجيب", tr: "Al-Mujib", meaning: "يجيب دعاء الداعين." },
  { id: 46, ar: "الواسع", tr: "Al-Wasi‘", meaning: "وسع كل شيء علماً ورحمة." },
  { id: 47, ar: "الحكيم", tr: "Al-Hakim", meaning: "يضع الأمور مواضعها." },
  { id: 48, ar: "الودود", tr: "Al-Wadud", meaning: "المحب لعباده." },
  { id: 49, ar: "المجيد", tr: "Al-Majid", meaning: "العظيم كثير الإحسان." },
  { id: 50, ar: "الباعث", tr: "Al-Ba‘ith", meaning: "يبعث الخلق بعد الموت." },
  { id: 51, ar: "الشهيد", tr: "Ash-Shahid", meaning: "الحاضر الذي لا يغيب عنه شيء." },
  { id: 52, ar: "الحق", tr: "Al-Haqq", meaning: "الثابت الذي لا يتغير." },
  { id: 53, ar: "الوكيل", tr: "Al-Wakil", meaning: "الكفيل بأرزاق العباد." },
  { id: 54, ar: "القوي", tr: "Al-Qawiyy", meaning: "تام القوة." },
  { id: 55, ar: "المتين", tr: "Al-Matin", meaning: "شديد القوة لا يلحقه ضعف." },
  { id: 56, ar: "الولي", tr: "Al-Waliyy", meaning: "الناصر والمتولي لشؤون عباده." },
  { id: 57, ar: "الحميد", tr: "Al-Hamid", meaning: "المحمود على نعمه وأفعاله." },
  { id: 58, ar: "المحصي", tr: "Al-Muhsi", meaning: "أحاط بكل شيء عدداً." },
  { id: 59, ar: "المبدئ", tr: "Al-Mubdi’", meaning: "يبدأ الخلق ثم يعيده." },
  { id: 60, ar: "المعيد", tr: "Al-Mu‘id", meaning: "يعيد الخلق بعد موتهم." },
  { id: 61, ar: "المحيي", tr: "Al-Muhyi", meaning: "يحيي الموتى ويحيي القلوب." },
  { id: 62, ar: "المميت", tr: "Al-Mumit", meaning: "يقبض الأرواح." },
  { id: 63, ar: "الحي", tr: "Al-Hayy", meaning: "حياة كاملة لا تزول." },
  { id: 64, ar: "القيوم", tr: "Al-Qayyum", meaning: "القائم على كل شيء." },
  { id: 65, ar: "الواجد", tr: "Al-Wajid", meaning: "الغني الذي لا يفتقر." },
  { id: 66, ar: "الماجد", tr: "Al-Majid", meaning: "الرفيع القدر كثير الكرم." },
  { id: 67, ar: "الواحد", tr: "Al-Wahid", meaning: "المنفرد بالألوهية." },
  { id: 68, ar: "الأحد", tr: "Al-Ahad", meaning: "المنفرد الذي لا شريك له." },
  { id: 69, ar: "الصمد", tr: "As-Samad", meaning: "المقصود في الحوائج." },
  { id: 70, ar: "القادر", tr: "Al-Qadir", meaning: "القادر على كل شيء." },
  { id: 71, ar: "المقتدر", tr: "Al-Muqtadir", meaning: "القوي التام القدرة." },
  { id: 72, ar: "المقدم", tr: "Al-Muqaddim", meaning: "يقدم من يشاء بحكمة." },
  { id: 73, ar: "المؤخر", tr: "Al-Mu’akhkhir", meaning: "يؤخر من يشاء بحكمة." },
  { id: 74, ar: "الأول", tr: "Al-Awwal", meaning: "ليس قبله شيء." },
  { id: 75, ar: "الآخر", tr: "Al-Akhir", meaning: "ليس بعده شيء." },
  { id: 76, ar: "الظاهر", tr: "Az-Zahir", meaning: "الظاهر بآياته وقدرته." },
  { id: 77, ar: "الباطن", tr: "Al-Batin", meaning: "الباطن الذي لا تدركه الأبصار." },
  { id: 78, ar: "الوالي", tr: "Al-Wali", meaning: "المتصرف في خلقه." },
  { id: 79, ar: "المتعالي", tr: "Al-Muta‘ali", meaning: "المتعالي عن صفات الخلق." },
  { id: 80, ar: "البر", tr: "Al-Barr", meaning: "كثير الإحسان واللطف." },
  { id: 81, ar: "التواب", tr: "At-Tawwab", meaning: "يقبل التوبة عن عباده." },
  { id: 82, ar: "المنتقم", tr: "Al-Muntaqim", meaning: "ينتقم من الظالمين بحكمة." },
  { id: 83, ar: "العفو", tr: "Al-‘Afuww", meaning: "يعفو عن السيئات." },
  { id: 84, ar: "الرؤوف", tr: "Ar-Ra’uf", meaning: "شديد الرحمة واللطف." },
  { id: 85, ar: "مالك الملك", tr: "Malik Al-Mulk", meaning: "صاحب الملك كله." },
  { id: 86, ar: "ذو الجلال والإكرام", tr: "Dhul-Jalal wal-Ikram", meaning: "صاحب العظمة والكرم." },
  { id: 87, ar: "المقسط", tr: "Al-Muqsit", meaning: "العادل المنصف." },
  { id: 88, ar: "الجامع", tr: "Al-Jami‘", meaning: "يجمع الخلق ليوم الحساب." },
  { id: 89, ar: "الغني", tr: "Al-Ghani", meaning: "الغني عن كل شيء." },
  { id: 90, ar: "المغني", tr: "Al-Mughni", meaning: "يُغني من يشاء." },
  { id: 91, ar: "المانع", tr: "Al-Mani‘", meaning: "يمنع ما يشاء بحكمة." },
  { id: 92, ar: "الضار", tr: "Ad-Darr", meaning: "يقدّر الضر بحكمة." },
  { id: 93, ar: "النافع", tr: "An-Nafi‘", meaning: "يقدّر النفع بحكمة." },
  { id: 94, ar: "النور", tr: "An-Nur", meaning: "منوّر السماوات والأرض." },
  { id: 95, ar: "الهادي", tr: "Al-Hadi", meaning: "يهدي من يشاء." },
  { id: 96, ar: "البديع", tr: "Al-Badi‘", meaning: "المبدع بلا مثال سابق." },
  { id: 97, ar: "الباقي", tr: "Al-Baqi", meaning: "الدائم الذي لا يزول." },
  { id: 98, ar: "الوارث", tr: "Al-Warith", meaning: "الباقي بعد فناء خلقه." },
  { id: 99, ar: "الرشيد", tr: "Ar-Rashid", meaning: "المرشد إلى الصواب." },
  { id: 100, ar: "الصبور", tr: "As-Sabur", meaning: "لا يعجل بالعقوبة." },
];

function todayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const da = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${da}`;
}

async function loadFavs() {
  try {
    const raw = await AsyncStorage.getItem(FAV_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

async function saveFavs(set) {
  try {
    await AsyncStorage.setItem(FAV_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore
  }
}

async function getDailyNameId() {
  const key = todayKey();
  try {
    const raw = await AsyncStorage.getItem(DAILY_KEY);
    if (raw) {
      const obj = JSON.parse(raw);
      if (obj?.date === key && Number.isFinite(obj?.id)) return obj.id;
    }
  } catch {
    // ignore
  }
  // اختار اسم اليوم deterministically حسب التاريخ
  const seed = Number(key.replaceAll("-", "")); // YYYYMMDD
  const idx = seed % ASMAA.length;
  const id = ASMAA[idx]?.id ?? ASMAA[0].id;
  try {
    await AsyncStorage.setItem(DAILY_KEY, JSON.stringify({ date: key, id }));
  } catch {
    // ignore
  }
  return id;
}

export default function AsmaaAllahScreen() {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("all"); // all | fav | daily
  const [favs, setFavs] = useState(new Set());
  const [selected, setSelected] = useState(null);
  const [dhikr, setDhikr] = useState(0);
  const [dailyId, setDailyId] = useState(null);

  useEffect(() => {
    (async () => {
      setFavs(await loadFavs());
      setDailyId(await getDailyNameId());
    })();
  }, []);

  const dailyItem = useMemo(() => ASMAA.find((x) => x.id === dailyId) || null, [dailyId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = ASMAA;

    if (tab === "fav") list = list.filter((x) => favs.has(x.id));
    if (tab === "daily") list = dailyItem ? [dailyItem] : [];

    if (!q) return list;

    return list.filter((x) => {
      const a = String(x.ar || "").toLowerCase();
      const t = String(x.tr || "").toLowerCase();
      const m = String(x.meaning || "").toLowerCase();
      return a.includes(q) || t.includes(q) || m.includes(q);
    });
  }, [query, tab, favs, dailyItem]);

  const toggleFav = async (id) => {
    const next = new Set(favs);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setFavs(next);
    await saveFavs(next);
  };

  const openDetails = (item) => {
    setSelected(item);
    setDhikr(0);
  };

  const shareName = async (item) => {
    try {
      await Share.share({
        message: `اسم من أسماء الله الحسنى:\n${item.ar} (${item.tr})\nالمعنى: ${item.meaning}`,
      });
    } catch {
      Alert.alert("تنبيه", "تعذر المشاركة.");
    }
  };

  const renderItem = ({ item }) => {
    const isFav = favs.has(item.id);
    return (
      <TouchableOpacity activeOpacity={0.9} style={styles.card} onPress={() => openDetails(item)}>
        <View style={styles.cardTop}>
          <View style={styles.badgeNum}>
            <Text style={styles.badgeNumText}>{item.id}</Text>
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.nameAr}>{item.ar}</Text>
            <Text style={styles.nameTr} numberOfLines={1}>
              {item.tr}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => toggleFav(item.id)}
            activeOpacity={0.9}
            style={[styles.favBtn, isFav && styles.favBtnActive]}
          >
            <MaterialCommunityIcons name={isFav ? "star" : "star-outline"} size={20} color={isFav ? "#fff" : COLORS.primary} />
          </TouchableOpacity>
        </View>

        <Text style={styles.meaning} numberOfLines={2}>
          {item.meaning}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>أسماء الله الحسنى</Text>
          <Text style={styles.subtitle}>بحث • مفضلة • اسم اليوم</Text>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TabBtn label="الكل" icon="apps" active={tab === "all"} onPress={() => setTab("all")} />
        <TabBtn label="المفضلة" icon="star" active={tab === "fav"} onPress={() => setTab("fav")} />
        <TabBtn label="اسم اليوم" icon="calendar-heart" active={tab === "daily"} onPress={() => setTab("daily")} />
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <MaterialCommunityIcons name="magnify" size={20} color="rgba(31,27,46,0.55)" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="ابحث بالاسم أو المعنى..."
          placeholderTextColor="rgba(31,27,46,0.45)"
          style={styles.searchInput}
        />
        {!!query && (
          <TouchableOpacity onPress={() => setQuery("")} activeOpacity={0.9} style={styles.clearBtn}>
            <MaterialCommunityIcons name="close" size={18} color={COLORS.text} />
          </TouchableOpacity>
        )}
      </View>

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 24 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>لا توجد نتائج.</Text>
          </View>
        }
      />

      {/* Details Modal */}
      <Modal visible={!!selected} transparent animationType="fade" statusBarTranslucent>
        <Pressable style={styles.backdrop} onPress={() => setSelected(null)} />
        <View style={styles.modalCenter}>
          <View style={styles.modalCard}>
            {selected && (
              <>
                <View style={styles.modalHeader}>
                  <View style={styles.modalNum}>
                    <Text style={styles.modalNumText}>{selected.id}</Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalNameAr}>{selected.ar}</Text>
                    <Text style={styles.modalNameTr}>{selected.tr}</Text>
                  </View>

                  <TouchableOpacity onPress={() => setSelected(null)} activeOpacity={0.9} style={styles.closeBtn}>
                    <MaterialCommunityIcons name="close" size={18} color={COLORS.text} />
                  </TouchableOpacity>
                </View>

                <Text style={styles.modalMeaning}>{selected.meaning}</Text>

                {/* Dhikr counter */}
                <View style={styles.dhikrBox}>
                  <Text style={styles.dhikrLabel}>عداد الذكر</Text>
                  <View style={styles.dhikrRow}>
                    <TouchableOpacity
                      style={styles.dhikrBtn}
                      activeOpacity={0.9}
                      onPress={() => setDhikr((v) => v + 1)}
                    >
                      <MaterialCommunityIcons name="plus" size={18} color="white" />
                      <Text style={styles.dhikrBtnText}>تسبيحة</Text>
                    </TouchableOpacity>

                    <View style={styles.dhikrCount}>
                      <Text style={styles.dhikrCountText}>{dhikr}</Text>
                    </View>

                    <TouchableOpacity
                      style={styles.dhikrGhost}
                      activeOpacity={0.9}
                      onPress={() => setDhikr(0)}
                    >
                      <MaterialCommunityIcons name="backup-restore" size={18} color={COLORS.primary} />
                      <Text style={styles.dhikrGhostText}>تصفير</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Actions */}
                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.actionPrimary}
                    activeOpacity={0.9}
                    onPress={() => toggleFav(selected.id)}
                  >
                    <MaterialCommunityIcons
                      name={favs.has(selected.id) ? "star" : "star-outline"}
                      size={18}
                      color="white"
                    />
                    <Text style={styles.actionPrimaryText}>
                      {favs.has(selected.id) ? "إزالة من المفضلة" : "إضافة للمفضلة"}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.actionGhost} activeOpacity={0.9} onPress={() => shareName(selected)}>
                    <MaterialCommunityIcons name="share-variant" size={18} color={COLORS.primary} />
                    <Text style={styles.actionGhostText}>مشاركة</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function TabBtn({ label, icon, active, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.9}
      style={[styles.tabBtn, active && styles.tabBtnActive]}
    >
      <MaterialCommunityIcons name={icon} size={18} color={active ? "white" : COLORS.primary} />
      <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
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
    marginBottom: SPACING.md,
  },
  title: { fontSize: 20, fontWeight: "900", color: COLORS.text },
  subtitle: { marginTop: 4, color: COLORS.muted, fontWeight: "700" },

  tabs: {
    flexDirection: "row",
    gap: 10,
    marginBottom: SPACING.md,
  },
  tabBtn: {
    flex: 1,
    height: 46,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  tabBtnActive: {
    backgroundColor: COLORS.primary,
    ...SHADOW.card,
  },
  tabText: { fontWeight: "900", color: COLORS.primary },
  tabTextActive: { color: "white" },

  searchWrap: {
    height: 50,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.card,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: SPACING.md,
    ...SHADOW.card,
  },
  searchInput: { flex: 1, fontWeight: "800", color: COLORS.text },
  clearBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: "rgba(31,27,46,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },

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
  badgeNum: {
    width: 36,
    height: 36,
    borderRadius: 14,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeNumText: { fontWeight: "900", color: COLORS.primary },

  nameAr: { fontSize: 18, fontWeight: "900", color: COLORS.text },
  nameTr: { marginTop: 4, fontWeight: "800", color: "rgba(31,27,46,0.55)" },
  meaning: { marginTop: 10, fontWeight: "800", color: "rgba(31,27,46,0.70)", lineHeight: 20 },

  favBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  favBtnActive: {
    backgroundColor: COLORS.primary,
    ...SHADOW.card,
  },

  empty: { paddingVertical: 30, alignItems: "center" },
  emptyText: { fontWeight: "900", color: COLORS.muted },

  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.35)" },
  modalCenter: { flex: 1, justifyContent: "center", paddingHorizontal: SPACING.md },
  modalCard: { backgroundColor: COLORS.card, borderRadius: RADIUS.xl, padding: SPACING.lg, ...SHADOW.card },

  modalHeader: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  modalNum: {
    width: 40,
    height: 40,
    borderRadius: 16,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  modalNumText: { fontWeight: "900", color: COLORS.primary },
  modalNameAr: { fontSize: 22, fontWeight: "900", color: COLORS.text },
  modalNameTr: { marginTop: 6, fontWeight: "800", color: "rgba(31,27,46,0.60)" },

  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "rgba(31,27,46,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },

  modalMeaning: { marginTop: 12, fontWeight: "800", color: "rgba(31,27,46,0.78)", lineHeight: 22 },

  dhikrBox: {
    marginTop: 14,
    borderRadius: RADIUS.xl,
    padding: 12,
    backgroundColor: "rgba(31,27,46,0.04)",
  },
  dhikrLabel: { fontWeight: "900", color: COLORS.text },
  dhikrRow: { marginTop: 10, flexDirection: "row", alignItems: "center", gap: 10 },
  dhikrBtn: {
    flex: 1,
    height: 46,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    ...SHADOW.card,
  },
  dhikrBtnText: { color: "white", fontWeight: "900" },
  dhikrCount: {
    width: 64,
    height: 46,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    ...SHADOW.card,
  },
  dhikrCountText: { fontSize: 18, fontWeight: "900", color: COLORS.text },

  dhikrGhost: {
    height: 46,
    paddingHorizontal: 14,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(109,76,247,0.10)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  dhikrGhostText: { fontWeight: "900", color: COLORS.primary },

  modalActions: { marginTop: 14, flexDirection: "row", gap: 10 },
  actionPrimary: {
    flex: 1,
    height: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    ...SHADOW.card,
  },
  actionPrimaryText: { color: "white", fontWeight: "900" },
  actionGhost: {
    height: 48,
    paddingHorizontal: 14,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(109,76,247,0.10)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  actionGhostText: { color: COLORS.primary, fontWeight: "900" },
});
