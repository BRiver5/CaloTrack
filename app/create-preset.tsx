import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { QuantityStepper } from "@/components/QuantityStepper";
import * as db from "@/db";
import { colors, radius, shadow, spacing } from "@/theme";
import type { FoodItem } from "@/types";

const EMOJI_CHOICES = [
  "\u{1F963}", "\u{1F957}", "\u{1F35B}", "\u{1F371}", "\u{1F372}", "\u{1F35D}",
  "\u{1F354}", "\u{1F355}", "\u{1F32E}", "\u{1F96A}", "\u{1F347}", "\u{1F34E}",
];

interface Ingredient {
  food: FoodItem;
  quantity: number;
}

export default function CreatePresetScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [name, setName] = useState("");
  const [icon, setIcon] = useState(EMOJI_CHOICES[0]);
  const [query, setQuery] = useState("");
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);

  useEffect(() => {
    db.listFoodItems().then(setFoods);
  }, []);

  const results = useMemo(() => {
    if (!query) return [];
    return foods.filter((f) => f.name.toLowerCase().includes(query.toLowerCase())).slice(0, 6);
  }, [foods, query]);

  const totals = useMemo(
    () =>
      ingredients.reduce(
        (acc, ing) => ({
          calories: acc.calories + ing.food.calories_per_unit * ing.quantity,
          carbs: acc.carbs + ing.food.carbs_g * ing.quantity,
          protein: acc.protein + ing.food.protein_g * ing.quantity,
          fat: acc.fat + ing.food.fat_g * ing.quantity,
        }),
        { calories: 0, carbs: 0, protein: 0, fat: 0 }
      ),
    [ingredients]
  );

  const addIngredient = (food: FoodItem) => {
    Haptics.selectionAsync();
    setQuery("");
    setIngredients((prev) => {
      const existing = prev.find((i) => i.food.id === food.id);
      if (existing) {
        return prev.map((i) => (i.food.id === food.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { food, quantity: 1 }];
    });
  };

  const setQuantity = (foodId: number, quantity: number) =>
    setIngredients((prev) => prev.map((i) => (i.food.id === foodId ? { ...i, quantity } : i)));

  const removeIngredient = (foodId: number) =>
    setIngredients((prev) => prev.filter((i) => i.food.id !== foodId));

  const canSave = name.trim().length > 0 && ingredients.length > 0;

  const onSave = async () => {
    if (!canSave) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await db.createPreset({
      name: name.trim(),
      icon,
      components: ingredients.map((i) => ({ food_item_id: i.food.id, quantity: i.quantity })),
    });
    router.back();
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.topBar}>
        <Text style={styles.title}>Create Preset</Text>
        <Pressable onPress={() => router.back()} style={styles.closeBtn} accessibilityLabel="Close">
          <Ionicons name="close" size={22} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 160, gap: spacing.lg }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ gap: spacing.sm }}>
          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Morning Bowl"
            placeholderTextColor={colors.textTertiary}
            value={name}
            onChangeText={setName}
          />
        </View>

        <View style={{ gap: spacing.sm }}>
          <Text style={styles.label}>Icon</Text>
          <View style={styles.emojiGrid}>
            {EMOJI_CHOICES.map((e, i) => (
              <Pressable
                key={`${e}-${i}`}
                onPress={() => setIcon(e)}
                style={[styles.emojiCell, icon === e && styles.emojiCellActive]}
              >
                <Text style={styles.emoji}>{e}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ gap: spacing.sm }}>
          <Text style={styles.label}>Add Ingredients</Text>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color={colors.textTertiary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search the food catalog..."
              placeholderTextColor={colors.textTertiary}
              value={query}
              onChangeText={setQuery}
            />
          </View>
          {results.map((f) => (
            <Pressable key={f.id} style={styles.resultRow} onPress={() => addIngredient(f)}>
              <Text style={styles.resultEmoji}>{f.emoji_or_icon ?? "\u{1F37D}"}</Text>
              <Text style={styles.resultName}>{f.name}</Text>
              <Text style={styles.resultKcal}>{Math.round(f.calories_per_unit)} kcal</Text>
              <Ionicons name="add-circle" size={22} color={colors.primary} />
            </Pressable>
          ))}
        </View>

        {ingredients.length > 0 && (
          <View style={{ gap: spacing.md }}>
            {ingredients.map((ing) => (
              <Animated.View key={ing.food.id} entering={FadeInDown.duration(250)} style={styles.ingCard}>
                <View style={styles.ingTop}>
                  <Text style={styles.resultEmoji}>{ing.food.emoji_or_icon ?? "\u{1F37D}"}</Text>
                  <Text style={styles.ingName}>{ing.food.name}</Text>
                  <Pressable onPress={() => removeIngredient(ing.food.id)} accessibilityLabel={`Remove ${ing.food.name}`}>
                    <Ionicons name="trash-outline" size={20} color={colors.danger} />
                  </Pressable>
                </View>
                <View style={styles.ingBottom}>
                  <QuantityStepper
                    value={ing.quantity}
                    onChange={(q) => setQuantity(ing.food.id, q)}
                    unitLabel={ing.food.default_unit}
                  />
                  <Text style={styles.ingKcal}>
                    {Math.round(ing.food.calories_per_unit * ing.quantity)} kcal
                  </Text>
                </View>
              </Animated.View>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <View style={styles.totalsBar}>
          <Total label="Calories" value={`${Math.round(totals.calories)}`} />
          <Total label="Carbs" value={`${Math.round(totals.carbs)}g`} />
          <Total label="Protein" value={`${Math.round(totals.protein)}g`} />
          <Total label="Fat" value={`${Math.round(totals.fat)}g`} />
        </View>
        <Pressable
          style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]}
          onPress={onSave}
          disabled={!canSave}
        >
          <Text style={styles.saveBtnText}>Save Preset</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.total}>
      <Text style={styles.totalValue}>{value}</Text>
      <Text style={styles.totalLabel}>{label}</Text>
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
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    height: 48,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.text },
  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  resultEmoji: { fontSize: 22 },
  resultName: { flex: 1, fontSize: 15, fontWeight: "600", color: colors.text },
  resultKcal: { fontSize: 13, color: colors.textTertiary },
  ingCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.md,
    ...shadow.card,
  },
  ingTop: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  ingName: { flex: 1, fontSize: 15, fontWeight: "700", color: colors.text },
  ingBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  ingKcal: { fontSize: 15, fontWeight: "800", color: colors.primary },
  footer: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    bottom: 0,
    gap: spacing.md,
    paddingTop: spacing.md,
    backgroundColor: colors.background,
  },
  totalsBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  total: { alignItems: "center", flex: 1 },
  totalValue: { fontSize: 16, fontWeight: "800", color: colors.text },
  totalLabel: { fontSize: 11, color: colors.textTertiary, marginTop: 2 },
  saveBtn: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.lg,
    borderRadius: radius.pill,
    alignItems: "center",
  },
  saveBtnDisabled: { backgroundColor: colors.track },
  saveBtnText: { color: colors.white, fontWeight: "800", fontSize: 16 },
});
