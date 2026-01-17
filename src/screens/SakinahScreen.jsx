import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, TextInput, FlatList, Alert } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as LocalAuthentication from "expo-local-authentication";

import { COLORS, RADIUS, SHADOW, SPACING } from "../theme";
import { addSakinahEntry, listSakinahEntries, deleteSakinahEntry } from "../database/repositories/sakinahRepo";
import { todayKey } from "../utils/dates";

export default function SakinahScreen({ navigation }) {
  const [authorized, setAuthorized] = useState(false);
  const [authError, setAuthError] = useState("");

  const [items, setItems] = useState([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const loadEntries = async () => {
    const rows = await listSakinahEntries(100);
    setItems(rows);
  };

  const authenticate = async () => {
    setAuthError("");
    setAuthorized(false);

    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !enrolled) {
        setAuthError("جهازك لا يدعم البصمة/الوجه أو لم يتم تفعيلها من إعدادات الجهاز.");
        return;
      }

      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: "افتح سجل السكينة",
        cancelLabel: "إلغاء",
        fallbackLabel: "إلغاء",
        disableDeviceFallback: true, // ✅ فقط بصمة/وجه (بدون PIN للجهاز)
      });

      if (res?.success) {
        setAuthorized(true);
        await loadEntries();
      } else {
        setAuthError("لم يتم التحقق. حاول مرة أخرى.");
      }
    } catch (e) {
      setAuthError("حدث خطأ أثناء التحقق. حاول مرة أخرى.");
      console.log("Auth error:", e);
    }
  };

  useEffect(() => {
    const unsub = navigation.addListener("focus", authenticate);
    authenticate();
    return unsub;
  }, [navigation]);

  const add = async () => {
    if (!body.trim()) return;
    await addSakinahEntry({ title: title.trim(), body: body.trim(), mood: 0 });
    setTitle("");
    setBody("");
    await loadEntries();
  };

  const remove = async (id) => {
    Alert.alert("حذف", "هل تريد حذف هذه الخاطرة؟", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف",
        style: "destructive",
        onPress: async () => {
          await deleteSakinahEntry(id);
          await loadEntries();
        },
      },
    ]);
  };

  // ✅ شاشة القفل
  if (!authorized) {
    return (
      <View style={styles.container}>
        <View style={styles.lockCard}>
          <View style={styles.lockIcon}>
            <MaterialCommunityIcons name="shield-lock-outline" size={26} color={COLORS.primary} />
          </View>

          <Text style={styles.lockTitle}>سجل السكينة مقفول</Text>
          <Text style={styles.lockSub}>
            {authError || "يلزم بصمة/وجه لفتح السجل."}
          </Text>

          <TouchableOpacity style={styles.primaryBtn} onPress={authenticate} activeOpacity={0.9}>
            <MaterialCommunityIcons name="fingerprint" size={18} color="white" />
            <Text style={styles.primaryText}>تحقق الآن</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryBtn} onPress={() => navigation.goBack()} activeOpacity={0.9}>
            <Text style={styles.secondaryText}>رجوع</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ✅ محتوى السجل بعد فتحه
  return (
    <View style={styles.container}>
      <View style={styles.topCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>سجل السكينة</Text>
          <Text style={styles.sub}>اليوم {todayKey()} • سجل خاص مع الله</Text>
        </View>

        <TouchableOpacity style={styles.iconBtn} onPress={authenticate} activeOpacity={0.9}>
          <MaterialCommunityIcons name="lock-reset" size={20} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.editor}>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="عنوان (اختياري)"
          placeholderTextColor="rgba(31,27,46,0.35)"
          style={styles.input}
        />
        <TextInput
          value={body}
          onChangeText={setBody}
          placeholder="اكتب ما في قلبك... دعاء، نية، محاسبة..."
          placeholderTextColor="rgba(31,27,46,0.35)"
          style={[styles.input, { height: 110, textAlignVertical: "top" }]}
          multiline
        />

        <TouchableOpacity style={styles.primaryBtn} onPress={add} activeOpacity={0.9}>
          <MaterialCommunityIcons name="plus" size={18} color="white" />
          <Text style={styles.primaryText}>حفظ</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={items}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={{ paddingBottom: 80 }}
        renderItem={({ item }) => (
          <View style={styles.entryCard}>
            <View style={styles.entryTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.entryTitle}>{item.title || "بدون عنوان"}</Text>
                <Text style={styles.entryMeta}>
                  {item.date} • {new Date(item.created_at).toLocaleTimeString()}
                </Text>
              </View>

              <TouchableOpacity onPress={() => remove(item.id)} style={styles.trash} activeOpacity={0.9}>
                <MaterialCommunityIcons name="trash-can-outline" size={18} color="rgba(31,27,46,0.60)" />
              </TouchableOpacity>
            </View>

            <Text style={styles.entryBody}>{item.body}</Text>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>ابدأ أول سطر… واكتب لله.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingTop: 56, paddingHorizontal: SPACING.md },

  topCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...SHADOW.card,
  },
  title: { fontSize: 20, fontWeight: "900", color: COLORS.text },
  sub: { marginTop: 6, color: COLORS.muted, fontWeight: "700" },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },

  editor: { marginTop: 12, gap: 10 },
  input: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 12,
    color: COLORS.text,
    fontWeight: "800",
    ...SHADOW.card,
  },

  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
    ...SHADOW.card,
    padding:20
  },
  primaryText: { color: "white", fontWeight: "900" },

  entryCard: { marginTop: 12, backgroundColor: COLORS.card, borderRadius: RADIUS.xl, padding: SPACING.lg, ...SHADOW.card },
  entryTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  entryTitle: { fontWeight: "900", color: COLORS.text },
  entryMeta: { marginTop: 4, color: "rgba(31,27,46,0.55)", fontWeight: "800" },
  entryBody: { marginTop: 10, color: COLORS.text, fontWeight: "800", lineHeight: 22 },
  trash: { width: 40, height: 40, borderRadius: 14, backgroundColor: "rgba(31,27,46,0.06)", alignItems: "center", justifyContent: "center" },

  emptyCard: { marginTop: 12, backgroundColor: COLORS.card, borderRadius: RADIUS.xl, padding: SPACING.lg, ...SHADOW.card },
  emptyText: { color: "rgba(31,27,46,0.70)", fontWeight: "800" },

  // Lock UI
  lockCard: {
    marginTop: 120,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    alignItems: "center",
    gap: 10,
    ...SHADOW.card,
  },
  lockIcon: {
    width: 56,
    height: 56,
    borderRadius: 20,
    backgroundColor: "rgba(109,76,247,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  lockTitle: { fontSize: 16, fontWeight: "900", color: COLORS.text },
  lockSub: { color: "rgba(31,27,46,0.65)", fontWeight: "800", textAlign: "center", lineHeight: 20 },

  secondaryBtn: {
    marginTop: 4,
    height: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: "rgba(31,27,46,0.06)",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "stretch",
  },
  secondaryText: { fontWeight: "900", color: COLORS.text },
});
