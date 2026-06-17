import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import * as db from "@/db";
import { colors, radius, spacing } from "@/theme";

const EMOJI_CHOICES = [
  "\u{1F37D}", "\u{1F34E}", "\u{1F34C}", "\u{1F95A}", "\u{1F357}", "\u{1F35A}",
  "\u{1F963}", "\u{1F95B}", "\u{1F95C}", "\u{1F35E}", "\u{1F951}", "\u{1F41F}",
  "\u{1F966}", "\u{1F345}", "\u{1F353}", "\u{1F957}", "\u{1F356}", "\u{1F35D}",
  "\u{1F354}", "\u{1F355}", "\u{2615}", "\u{1F95B}",
];

export default function CreateFoodScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState(EMOJI_CHOICES[0]);
  const [unit, setUnit] = useState("serving");
  const [calories, setCalories] = useState("");
  const [carbs, setCarbs] = useState("");
  const [protein, setProtein] = useState("");
  const [fat, setFat] = useState("");

  const num = (v: string) => {
    const n = parseFloat(v.replace(",", "."));
    return Number.isFinite(n) ? n : 0;
  };

  const canSave = name.trim().length > 0 && num(calories) > 0;

  const onSave = async () => {
    if (!canSave) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await db.createFoodItem({
      name: name.trim(),
      emoji_or_icon: emoji,
      calories_per_unit: num(calories),
      carbs_g: num(carbs),
      protein_g: num(protein),
      fat_g: num(fat),
      default_unit: unit.trim() || "serving",
    });
    router.back();
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.topBar}>
        <Text style={styles.title}>Create Custom Food</Text>
        <Pressable onPress={() => router.back()} style={styles.closeBtn} accessibilityLabel="Close">
          <Ionicons name="close" size={22} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 100, gap: spacing.lg }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Field label="Name">
          <TextInput
            style={styles.input}
            placeholder="e.g. Protein Shake"
            placeholderTextColor={colors.textTertiary}
            value={name}
            onChangeText={setName}
          />
        </Field>

        <Field label="Icon">
          <View style={styles.emojiGrid}>
            {EMOJI_CHOICES.map((e, i) => (
              <Pressable
                key={`${e}-${i}`}
                onPress={() => setEmoji(e)}
                style={[styles.emojiCell, emoji === e && styles.emojiCellActive]}
              >
                <Text style={styles.emoji}>{e}</Text>
              </Pressable>
            ))}
          </View>
        </Field>

        <Field label="Default unit">
          <TextInput
            style={styles.input}
            placeholder="e.g. 100g, 1 cup, serving"
            placeholderTextColor={colors.textTertiary}
            value={unit}
            onChangeText={setUnit}
          />
        </Field>

        <View style={styles.row}>
          <NumField label="Calories (kcal)" value={calories} onChange={setCalories} />
          <NumField label="Carbs (g)" value={carbs} onChange={setCarbs} />
        </View>
        <View style={styles.row}>
          <NumField label="Protein (g)" value={protein} onChange={setProtein} />
          <NumField label="Fat (g)" value={fat} onChange={setFat} />
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <Pressable
          style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]}
          onPress={onSave}
          disabled={!canSave}
        >
          <Text style={styles.saveBtnText}>Save Food</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

function NumField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <View style={{ flex: 1, gap: spacing.sm }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        placeholder="0"
        placeholderTextColor={colors.textTertiary}
        keyboardType="numeric"
        value={value}
        onChangeText={onChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.lg },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.lg,
  },
  title: { fontSize: 20, fontWeight: "800", color: colors.text },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { fontSize: 13, fontWeight: "700", color: colors.textSecondary },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    height: 50,
    fontSize: 15,
    color: colors.text,
  },
  row: { flexDirection: "row", gap: spacing.md },
  emojiGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  emojiCell: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  emojiCellActive: { backgroundColor: colors.primarySoft, borderWidth: 1.5, borderColor: colors.primary },
  emoji: { fontSize: 24 },
  footer: { paddingTop: spacing.md },
  saveBtn: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.lg,
    borderRadius: radius.pill,
    alignItems: "center",
  },
  saveBtnDisabled: { backgroundColor: colors.track },
  saveBtnText: { color: colors.white, fontWeight: "800", fontSize: 16 },
});
