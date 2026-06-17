import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { FoodRow } from "@/components/FoodRow";
import { KcalToast } from "@/components/KcalToast";
import { ProgressRing } from "@/components/ProgressRing";
import { consumedTotals, useStore } from "@/store/useStore";
import { colors, radius, spacing } from "@/theme";
import { MEAL_LABELS, MEAL_TYPES, type MealType } from "@/types";
import { greeting } from "@/utils/date";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const profile = useStore((s) => s.profile);
  const log = useStore((s) => s.log);
  const metric = useStore((s) => s.metric);
  const refresh = useStore((s) => s.refresh);
  const removeLog = useStore((s) => s.removeLog);
  const lastAddedKcal = useStore((s) => s.lastAddedKcal);
  const clearLastAdded = useStore((s) => s.clearLastAdded);

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const totals = consumedTotals(log);
  const target = profile?.daily_calorie_target ?? 2000;
  const consumed = Math.round(totals.calories);
  const progress = target > 0 ? consumed / target : 0;
  const waterGlasses = Math.round((metric?.water_ml ?? 0) / 250);

  const byMeal = (meal: MealType) => log.filter((e) => e.meal_type === meal);

  return (
    <View style={styles.flex}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md, paddingBottom: 120 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {profile?.avatar_uri ? (
              <Image source={{ uri: profile.avatar_uri }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <Ionicons name="person" size={22} color={colors.textTertiary} />
              </View>
            )}
            <View>
              <Text style={styles.greeting}>{greeting()},</Text>
              <Text style={styles.name}>{profile?.name ?? "Guest"}</Text>
            </View>
          </View>
          <Pressable
            accessibilityLabel="Notifications"
            style={styles.bell}
            onPress={() => router.push("/profile")}
          >
            <Ionicons name="notifications-outline" size={22} color={colors.text} />
          </Pressable>
        </View>

        <Animated.View entering={FadeInDown.duration(400)}>
          <Card style={styles.intakeCard}>
            <Text style={styles.cardTitle}>Daily Intake</Text>
            <View style={styles.ringWrap}>
              {lastAddedKcal !== null && (
                <KcalToast kcal={lastAddedKcal} onDone={clearLastAdded} />
              )}
              <ProgressRing size={210} strokeWidth={18} progress={progress}>
                <Text style={styles.ringLabel}>Consumed</Text>
                <Text style={styles.ringValue}>{consumed}</Text>
                <Text style={styles.ringUnit}>/ {Math.round(target)} kcal</Text>
              </ProgressRing>
            </View>
          </Card>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(80)} style={styles.statsRow}>
          <View style={styles.miniStat}>
            <Ionicons name="footsteps-outline" size={18} color={colors.primary} />
            <Text style={styles.miniLabel}>Steps</Text>
            <Text style={styles.miniValue}>{metric?.steps ?? 0}</Text>
          </View>
          <View style={styles.miniStat}>
            <Ionicons name="water-outline" size={18} color={colors.water} />
            <Text style={styles.miniLabel}>Water</Text>
            <Text style={styles.miniValue}>{waterGlasses} glasses</Text>
          </View>
        </Animated.View>

        <Text style={styles.sectionTitle}>Today's Log</Text>

        {log.length === 0 ? (
          <Card>
            <EmptyState
              title="No meals logged yet"
              subtitle="Tap the + button to log your first meal of the day."
              ctaLabel="Log your first meal"
              onPressCta={() => router.push("/add-food")}
            />
          </Card>
        ) : (
          MEAL_TYPES.map((meal) => {
            const items = byMeal(meal);
            if (items.length === 0) return null;
            const mealTotal = items.reduce((s, e) => s + e.calories, 0);
            return (
              <Animated.View key={meal} entering={FadeInDown.duration(350)}>
                <Card style={styles.mealCard}>
                  <View style={styles.mealHeader}>
                    <Text style={styles.mealTitle}>{MEAL_LABELS[meal]}</Text>
                    <Text style={styles.mealTotal}>{Math.round(mealTotal)} kcal</Text>
                  </View>
                  {items.map((entry) => (
                    <FoodRow
                      key={entry.id}
                      emoji={entry.emoji_or_icon}
                      name={entry.name ?? "Food"}
                      subtitle={`${entry.quantity} x`}
                      calories={entry.calories}
                      onDelete={() => removeLog(entry.id)}
                    />
                  ))}
                </Card>
              </Animated.View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.lg, gap: spacing.lg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarPlaceholder: {
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  greeting: { fontSize: 13, color: colors.textSecondary },
  name: { fontSize: 18, fontWeight: "800", color: colors.text },
  bell: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  intakeCard: { alignItems: "center" },
  cardTitle: {
    alignSelf: "flex-start",
    fontSize: 16,
    fontWeight: "800",
    color: colors.text,
    marginBottom: spacing.md,
  },
  ringWrap: { alignItems: "center", justifyContent: "center" },
  ringLabel: { fontSize: 14, color: colors.textSecondary },
  ringValue: { fontSize: 44, fontWeight: "900", color: colors.text, lineHeight: 50 },
  ringUnit: { fontSize: 14, color: colors.textTertiary },
  statsRow: { flexDirection: "row", gap: spacing.md },
  miniStat: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: 4,
    shadowColor: "#1A1A1A",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  miniLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  miniValue: { fontSize: 18, fontWeight: "800", color: colors.text },
  sectionTitle: { fontSize: 18, fontWeight: "800", color: colors.text },
  mealCard: { gap: 4 },
  mealHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  mealTitle: { fontSize: 15, fontWeight: "800", color: colors.text },
  mealTotal: { fontSize: 13, fontWeight: "700", color: colors.primary },
});
