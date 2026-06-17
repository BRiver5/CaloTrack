import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { FoodRow } from "@/components/FoodRow";
import { ProgressRing } from "@/components/ProgressRing";
import { consumedTotals, useStore } from "@/store/useStore";
import { colors, radius, spacing } from "@/theme";
import { MEAL_LABELS, MEAL_TYPES, type MealType } from "@/types";
import { addDays, toISODate } from "@/utils/date";

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function DietPlanScreen() {
  const insets = useSafeAreaInsets();
  const profile = useStore((s) => s.profile);
  const log = useStore((s) => s.log);
  const selectedDate = useStore((s) => s.selectedDate);
  const setSelectedDate = useStore((s) => s.setSelectedDate);
  const removeLog = useStore((s) => s.removeLog);

  const [expanded, setExpanded] = useState<MealType | null>("breakfast");

  const days = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 7 }, (_, i) => addDays(today, i - 5));
  }, []);

  const totals = consumedTotals(log);
  const target = profile?.daily_calorie_target ?? 2000;
  const consumed = Math.round(totals.calories);
  const remaining = Math.max(0, Math.round(target - consumed));
  const progress = target > 0 ? consumed / target : 0;

  const proteinTarget = profile?.daily_protein_target_g ?? 100;
  const tip = totals.protein_g < proteinTarget * 0.5 ? "More protein" : "On track";

  const byMeal = (meal: MealType) => log.filter((e) => e.meal_type === meal);

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={[colors.primaryLight, colors.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.gradient, { paddingTop: insets.top + spacing.lg }]}
      >
        <Text style={styles.headerTitle}>Diet Plan</Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayStrip}>
          {days.map((d) => {
            const iso = toISODate(d);
            const isActive = iso === selectedDate;
            return (
              <Pressable
                key={iso}
                onPress={() => setSelectedDate(iso)}
                style={[styles.dayItem, isActive && styles.dayItemActive]}
              >
                <Text style={[styles.dayNum, isActive && styles.dayNumActive]}>{d.getDate()}</Text>
                <Text style={[styles.dayName, isActive && styles.dayNameActive]}>{DOW[d.getDay()]}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </LinearGradient>

      <View style={styles.body}>
        <Animated.View entering={FadeInDown.duration(400)} style={styles.intakeCardWrap}>
          <Card style={styles.intakeCard}>
            <ProgressRing size={120} strokeWidth={12} progress={progress}>
              <Text style={styles.ringValue}>{consumed}</Text>
              <Text style={styles.ringTarget}>/ {Math.round(target)}</Text>
            </ProgressRing>
            <View style={styles.intakeInfo}>
              <Text style={styles.canEatLabel}>You can still eat</Text>
              <Text style={styles.canEatValue}>{remaining} kcal</Text>
              <View style={styles.chips}>
                <View style={styles.pill}>
                  <Ionicons name="restaurant" size={13} color={colors.white} />
                  <Text style={styles.pillText}>Can eat {remaining} kcal</Text>
                </View>
                <View style={styles.tipChip}>
                  <Text style={styles.tipText}>{tip}</Text>
                </View>
              </View>
            </View>
          </Card>
        </Animated.View>

        {log.length === 0 ? (
          <Card style={{ marginTop: spacing.lg }}>
            <EmptyState title="No meals planned" subtitle="Add meals from the food picker to build your day." />
          </Card>
        ) : (
          MEAL_TYPES.map((meal, i) => {
            const items = byMeal(meal);
            const mealTotal = items.reduce((s, e) => s + e.calories, 0);
            const isOpen = expanded === meal;
            return (
              <Animated.View key={meal} entering={FadeInDown.duration(350).delay(i * 60)}>
                <Card style={styles.mealCard}>
                  <Pressable
                    style={styles.mealHeader}
                    onPress={() => setExpanded(isOpen ? null : meal)}
                  >
                    <View>
                      <Text style={styles.mealTitle}>{MEAL_LABELS[meal]}</Text>
                      <Text style={styles.mealSub}>
                        {items.length} item{items.length === 1 ? "" : "s"} | {Math.round(mealTotal)} kcal
                      </Text>
                    </View>
                    <Ionicons
                      name={isOpen ? "chevron-up" : "chevron-down"}
                      size={20}
                      color={colors.textTertiary}
                    />
                  </Pressable>
                  {isOpen &&
                    (items.length === 0 ? (
                      <Text style={styles.emptyMeal}>Nothing logged for this meal.</Text>
                    ) : (
                      items.map((entry) => (
                        <FoodRow
                          key={entry.id}
                          emoji={entry.emoji_or_icon}
                          name={entry.name ?? "Food"}
                          subtitle={`${entry.quantity} serving${entry.quantity === 1 ? "" : "s"}`}
                          calories={entry.calories}
                          onDelete={() => removeLog(entry.id)}
                        />
                      ))
                    ))}
                </Card>
              </Animated.View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  gradient: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
  },
  headerTitle: { fontSize: 26, fontWeight: "900", color: colors.white, marginBottom: spacing.lg },
  dayStrip: { gap: spacing.sm },
  dayItem: {
    width: 52,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  dayItemActive: { backgroundColor: colors.white },
  dayNum: { fontSize: 18, fontWeight: "800", color: colors.white },
  dayNumActive: { color: colors.text },
  dayName: { fontSize: 12, color: "rgba(255,255,255,0.9)", marginTop: 2 },
  dayNameActive: { color: colors.textSecondary },
  body: { paddingHorizontal: spacing.lg, marginTop: spacing.lg, gap: spacing.md },
  intakeCardWrap: {},
  intakeCard: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  ringValue: { fontSize: 24, fontWeight: "900", color: colors.text },
  ringTarget: { fontSize: 12, color: colors.textTertiary },
  intakeInfo: { flex: 1, gap: 4 },
  canEatLabel: { fontSize: 13, color: colors.textSecondary },
  canEatValue: { fontSize: 26, fontWeight: "900", color: colors.text },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.sm },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  pillText: { color: colors.white, fontSize: 12, fontWeight: "700" },
  tipChip: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  tipText: { color: colors.primaryDark, fontSize: 12, fontWeight: "700" },
  mealCard: { gap: 4 },
  mealHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  mealTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  mealSub: { fontSize: 12, color: colors.textTertiary, marginTop: 2 },
  emptyMeal: { fontSize: 13, color: colors.textTertiary, paddingVertical: spacing.md },
});
