import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { QuantityStepper } from "@/components/QuantityStepper";
import * as db from "@/db";
import { useStore } from "@/store/useStore";
import { colors, radius, shadow, spacing } from "@/theme";
import {
  MEAL_LABELS,
  MEAL_TYPES,
  type FoodItem,
  type MealPreset,
  type MealType,
} from "@/types";

type Tab = "all" | "presets" | "custom";

function defaultMeal(): MealType {
  const h = new Date().getHours();
  if (h < 11) return "breakfast";
  if (h < 15) return "lunch";
  if (h < 21) return "dinner";
  return "snack";
}

export default function AddFoodScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const addLog = useStore((s) => s.addLog);

  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [meal, setMeal] = useState<MealType>(defaultMeal());
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [presets, setPresets] = useState<MealPreset[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  const load = async () => {
    const [f, p] = await Promise.all([db.listFoodItems(), db.listPresets()]);
    setFoods(f);
    setPresets(p);
  };

  useEffect(() => {
    load();
  }, []);

  const filteredFoods = useMemo(() => {
    let list = foods;
    if (tab === "custom") list = list.filter((f) => f.is_custom);
    if (query) list = list.filter((f) => f.name.toLowerCase().includes(query.toLowerCase()));
    return list;
  }, [foods, tab, query]);

  const filteredPresets = useMemo(
    () => (query ? presets.filter((p) => p.name.toLowerCase().includes(query.toLowerCase())) : presets),
    [presets, query]
  );

  const select = (key: string) => {
    Haptics.selectionAsync();
    setSelectedId((prev) => (prev === key ? null : key));
    setQuantity(1);
  };

  const onAddFood = async (food: FoodItem) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await addLog({
      meal_type: meal,
      source_food_item_id: food.id,
      quantity,
      name: food.name,
      emoji_or_icon: food.emoji_or_icon,
      calories: food.calories_per_unit * quantity,
      carbs_g: food.carbs_g * quantity,
      protein_g: food.protein_g * quantity,
      fat_g: food.fat_g * quantity,
    });
    router.back();
  };

  const onAddPreset = async (preset: MealPreset) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await addLog({
      meal_type: meal,
      source_preset_id: preset.id,
      quantity,
      name: preset.name,
      emoji_or_icon: preset.icon,
      calories: preset.total_calories * quantity,
      carbs_g: preset.total_carbs_g * quantity,
      protein_g: preset.total_protein_g * quantity,
      fat_g: preset.total_fat_g * quantity,
    });
    router.back();
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.topBar}>
        <Text style={styles.title}>Add Food</Text>
        <Pressable onPress={() => router.back()} style={styles.closeBtn} accessibilityLabel="Close">
          <Ionicons name="close" size={22} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={colors.textTertiary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search food or preset..."
          placeholderTextColor={colors.textTertiary}
          value={query}
          onChangeText={setQuery}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.mealList}
        contentContainerStyle={styles.mealChips}
      >
        {MEAL_TYPES.map((item) => (
          <Pressable
            key={item}
            onPress={() => setMeal(item)}
            style={[styles.mealChip, meal === item && styles.mealChipActive]}
          >
            <Text style={[styles.mealChipText, meal === item && styles.mealChipTextActive]}>
              {MEAL_LABELS[item]}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.tabs}>
        {(["all", "presets", "custom"] as Tab[]).map((t) => (
          <Pressable
            key={t}
            onPress={() => {
              setTab(t);
              setSelectedId(null);
            }}
            style={[styles.tab, tab === t && styles.tabActive]}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === "all" ? "All Foods" : t === "presets" ? "My Presets" : "Custom"}
            </Text>
          </Pressable>
        ))}
      </View>

      {tab === "presets" ? (
        <FlatList
          style={styles.list}
          data={filteredPresets}
          keyExtractor={(p) => `preset-${p.id}`}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={<EmptyHint label="No presets yet. Create one below." />}
          renderItem={({ item }) => {
            const key = `preset-${item.id}`;
            const selected = selectedId === key;
            return (
              <SelectableRow
                emoji={item.icon}
                name={item.name}
                subtitle={`~${Math.round(item.total_calories)} kcal`}
                selected={selected}
                onPress={() => select(key)}
                quantity={quantity}
                onQuantity={setQuantity}
                live={{
                  calories: item.total_calories * quantity,
                  carbs: item.total_carbs_g * quantity,
                  protein: item.total_protein_g * quantity,
                }}
                onAdd={() => onAddPreset(item)}
              />
            );
          }}
        />
      ) : (
        <FlatList
          style={styles.list}
          data={filteredFoods}
          keyExtractor={(f) => `food-${f.id}`}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <EmptyHint label={tab === "custom" ? "No custom foods yet." : "No foods found."} />
          }
          renderItem={({ item }) => {
            const key = `food-${item.id}`;
            const selected = selectedId === key;
            return (
              <SelectableRow
                emoji={item.emoji_or_icon}
                name={item.name}
                subtitle={`~${Math.round(item.calories_per_unit)} kcal | ${item.default_unit}`}
                selected={selected}
                onPress={() => select(key)}
                quantity={quantity}
                onQuantity={setQuantity}
                live={{
                  calories: item.calories_per_unit * quantity,
                  carbs: item.carbs_g * quantity,
                  protein: item.protein_g * quantity,
                }}
                onAdd={() => onAddFood(item)}
              />
            );
          }}
        />
      )}

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <Pressable
          style={[styles.footerBtn, styles.footerBtnOutline]}
          onPress={() => router.push("/create-food")}
        >
          <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
          <Text style={styles.footerBtnOutlineText}>Custom Food</Text>
        </Pressable>
        <Pressable style={[styles.footerBtn, styles.footerBtnFilled]} onPress={() => router.push("/create-preset")}>
          <Ionicons name="albums-outline" size={18} color={colors.white} />
          <Text style={styles.footerBtnFilledText}>Create Preset</Text>
        </Pressable>
      </View>
    </View>
  );
}

function SelectableRow({
  emoji,
  name,
  subtitle,
  selected,
  onPress,
  quantity,
  onQuantity,
  live,
  onAdd,
}: {
  emoji: string | null;
  name: string;
  subtitle: string;
  selected: boolean;
  onPress: () => void;
  quantity: number;
  onQuantity: (n: number) => void;
  live: { calories: number; carbs: number; protein: number };
  onAdd: () => void;
}) {
  return (
    <Animated.View entering={FadeIn.duration(250)} style={[styles.itemCard, selected && styles.itemCardSelected]}>
      <Pressable style={styles.itemRow} onPress={onPress}>
        <View style={styles.itemIcon}>
          <Text style={styles.itemEmoji}>{emoji ?? "\u{1F37D}"}</Text>
        </View>
        <View style={styles.itemInfo}>
          <Text style={styles.itemName}>{name}</Text>
          <Text style={styles.itemSubtitle}>{subtitle}</Text>
        </View>
        <Ionicons
          name={selected ? "chevron-up" : "add-circle"}
          size={24}
          color={selected ? colors.textTertiary : colors.primary}
        />
      </Pressable>

      {selected && (
        <Animated.View entering={FadeInDown.duration(250)} style={styles.expand}>
          <View style={styles.expandRow}>
            <QuantityStepper value={quantity} onChange={onQuantity} unitLabel="servings" />
            <Pressable style={styles.addBtn} onPress={onAdd} accessibilityLabel={`Add ${name}`}>
              <Text style={styles.addBtnText}>Add</Text>
            </Pressable>
          </View>
          <View style={styles.liveRow}>
            <LiveStat label="Calories" value={`${Math.round(live.calories)}`} />
            <LiveStat label="Carbs" value={`${Math.round(live.carbs)}g`} />
            <LiveStat label="Protein" value={`${Math.round(live.protein)}g`} />
          </View>
        </Animated.View>
      )}
    </Animated.View>
  );
}

function LiveStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.liveStat}>
      <Text style={styles.liveValue}>{value}</Text>
      <Text style={styles.liveLabel}>{label}</Text>
    </View>
  );
}

function EmptyHint({ label }: { label: string }) {
  return (
    <View style={styles.emptyHint}>
      <Text style={styles.emptyHintText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.lg },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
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
  mealList: { flexGrow: 0, flexShrink: 0 },
  list: { flex: 1 },
  mealChips: { gap: spacing.sm, paddingVertical: spacing.md, alignItems: "center" },
  mealChip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
  mealChipActive: { backgroundColor: colors.primary },
  mealChipText: { fontSize: 13, fontWeight: "600", color: colors.textSecondary },
  mealChipTextActive: { color: colors.white },
  tabs: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
  },
  tabActive: { backgroundColor: colors.primarySoft },
  tabText: { fontSize: 13, fontWeight: "600", color: colors.textSecondary },
  tabTextActive: { color: colors.primaryDark },
  listContent: { gap: spacing.md, paddingBottom: spacing.lg },
  itemCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    ...shadow.card,
  },
  itemCardSelected: { borderWidth: 1.5, borderColor: colors.primary },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
  },
  itemIcon: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  itemEmoji: { fontSize: 24 },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 15, fontWeight: "700", color: colors.text },
  itemSubtitle: { fontSize: 12, color: colors.textTertiary, marginTop: 2 },
  expand: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  expandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  addBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
  },
  addBtnText: { color: colors.white, fontWeight: "800", fontSize: 14 },
  liveRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  liveStat: { alignItems: "center", flex: 1 },
  liveValue: { fontSize: 16, fontWeight: "800", color: colors.text },
  liveLabel: { fontSize: 11, color: colors.textTertiary, marginTop: 2 },
  emptyHint: { padding: spacing.xl, alignItems: "center" },
  emptyHintText: { color: colors.textTertiary, fontSize: 14 },
  footer: {
    flexDirection: "row",
    gap: spacing.md,
    paddingTop: spacing.md,
  },
  footerBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
  },
  footerBtnOutline: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.background,
  },
  footerBtnOutlineText: { color: colors.primary, fontWeight: "700" },
  footerBtnFilled: { backgroundColor: colors.primary },
  footerBtnFilledText: { color: colors.white, fontWeight: "700" },
});
