import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Card } from "@/components/Card";
import { MacroLegend, MACRO_COLORS } from "@/components/MacroLegend";
import { MacroPieChart } from "@/components/MacroPieChart";
import { Sparkline, SparkBars } from "@/components/Sparkline";
import { StatCard } from "@/components/StatCard";
import { TargetRangeBar } from "@/components/TargetRangeBar";
import { WeeklyBarChart } from "@/components/WeeklyBarChart";
import * as db from "@/db";
import type { WeeklyDay } from "@/db";
import { useStore } from "@/store/useStore";
import { colors, radius, spacing } from "@/theme";
import { startOfWeek, todayISO } from "@/utils/date";

type ViewMode = "day" | "week" | "month";

export default function StatsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const profile = useStore((s) => s.profile);
  const metric = useStore((s) => s.metric);

  const [mode, setMode] = useState<ViewMode>("week");
  const [week, setWeek] = useState<WeeklyDay[]>([]);
  const [month, setMonth] = useState<{ date: string; total_calories: number }[]>([]);
  const [todayTotals, setTodayTotals] = useState({ calories: 0, carbs_g: 0, protein_g: 0, fat_g: 0 });

  const loadStats = useCallback(async () => {
    const today = new Date();
    const [w, daily] = await Promise.all([
      db.weeklyStats(startOfWeek(today)),
      db.dayTotals(todayISO()),
    ]);
    setWeek(w);
    setTodayTotals(daily);
    const m = await db.monthlyStats(today.getFullYear(), today.getMonth() + 1);
    setMonth(m);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [loadStats])
  );

  const target = profile?.daily_calorie_target ?? 2000;

  const actualMacros = [
    { value: todayTotals.carbs_g, color: MACRO_COLORS.carbs },
    { value: todayTotals.fat_g, color: MACRO_COLORS.fat },
    { value: todayTotals.protein_g, color: MACRO_COLORS.protein },
  ];
  const recommendedMacros = [
    { value: profile?.daily_carbs_target_g ?? 250, color: MACRO_COLORS.carbs },
    { value: profile?.daily_fat_target_g ?? 70, color: MACRO_COLORS.fat },
    { value: profile?.daily_protein_target_g ?? 100, color: MACRO_COLORS.protein },
  ];

  // Mock-but-derived sparkline data (no wearable integration in v1).
  const exerciseSeries = week.map((_, i) => 20 + ((i * 17) % 45));
  const bpmSeries = [72, 78, 75, 84, 80, 86, 82];

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md, paddingBottom: 120 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.header}>Statistics</Text>

      <View style={styles.segment}>
        {(["day", "week", "month"] as ViewMode[]).map((m) => (
          <Pressable
            key={m}
            onPress={() => setMode(m)}
            style={[styles.segmentItem, mode === m && styles.segmentItemActive]}
          >
            <Text style={[styles.segmentText, mode === m && styles.segmentTextActive]}>
              {m[0].toUpperCase() + m.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>

      <Animated.View entering={FadeInDown.duration(400)}>
        <Card>
          <View style={styles.calHeader}>
            <View>
              <Text style={styles.calLabel}>
                {mode === "week" ? "Weekly Calories" : mode === "month" ? "Monthly Calories" : "Daily Calories"}
              </Text>
              <View style={styles.calValueRow}>
                <Text style={styles.calValue}>{Math.round(todayTotals.calories)}</Text>
                <Text style={styles.calUnit}> kcal</Text>
              </View>
            </View>
            <Text style={styles.calTarget}>Target: {Math.round(target)}</Text>
          </View>

          {mode === "week" && <WeeklyBarChart days={week} />}
          {mode === "month" && <MonthMiniBars data={month} target={target} />}
          {mode === "day" && <TargetRangeBar consumed={todayTotals.calories} target={target} />}
        </Card>
      </Animated.View>

      {mode !== "day" && (
        <Animated.View entering={FadeInDown.duration(400).delay(60)}>
          <Card>
            <Text style={styles.sectionTitle}>Daily calories</Text>
            <View style={styles.dailyBig}>
              <Text style={styles.calValue}>{Math.round(todayTotals.calories)}</Text>
              <Text style={styles.calUnit}> / {Math.round(target)} kcal</Text>
            </View>
            <TargetRangeBar consumed={todayTotals.calories} target={target} />
          </Card>
        </Animated.View>
      )}

      <Animated.View entering={FadeInDown.duration(400).delay(120)}>
        <Card>
          <Text style={styles.sectionTitle}>Macro Breakdown</Text>
          <View style={styles.macroRow}>
            <View style={styles.macroCol}>
              <MacroPieChart segments={recommendedMacros} label="Goal" />
              <Text style={styles.macroCaption}>Recommended</Text>
            </View>
            <View style={styles.macroCol}>
              <MacroPieChart segments={actualMacros} label="Today" />
              <Text style={styles.macroCaption}>Actual</Text>
            </View>
          </View>
          <MacroLegend
            items={[
              { label: "Carbs", value: `${Math.round(todayTotals.carbs_g)} g`, color: MACRO_COLORS.carbs },
              { label: "Fat", value: `${Math.round(todayTotals.fat_g)} g`, color: MACRO_COLORS.fat },
              { label: "Protein", value: `${Math.round(todayTotals.protein_g)} g`, color: MACRO_COLORS.protein },
            ]}
          />
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(400).delay(180)} style={styles.miniRow}>
        <Card style={styles.miniCard}>
          <Text style={styles.miniTitle}>Exercise</Text>
          <SparkBars data={exerciseSeries} width={120} height={40} />
          <Text style={styles.miniValue}>
            {((metric?.exercise_minutes ?? 0) / 60).toFixed(1)} <Text style={styles.miniUnit}>hours</Text>
          </Text>
        </Card>
        <Card style={styles.miniCard}>
          <Text style={styles.miniTitle}>Heart rate</Text>
          <Sparkline data={bpmSeries} width={120} height={40} />
          <Text style={styles.miniValue}>
            {metric?.bpm ?? 86} <Text style={styles.miniUnit}>bpm</Text>
          </Text>
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.duration(400).delay(240)} style={styles.miniRow}>
        <StatCard
          icon="barbell-outline"
          label="Weight"
          value={metric?.weight_kg ? `${metric.weight_kg}` : "--"}
          unit="kg"
          onPress={() => router.push({ pathname: "/trend", params: { kind: "weight" } })}
        />
        <StatCard
          icon="water-outline"
          iconColor={colors.water}
          label="Water"
          value={`${metric?.water_ml ?? 0}`}
          unit="ml"
          onPress={() => router.push({ pathname: "/trend", params: { kind: "water" } })}
        />
      </Animated.View>
    </ScrollView>
  );
}

function MonthMiniBars({
  data,
  target,
}: {
  data: { date: string; total_calories: number }[];
  target: number;
}) {
  const max = Math.max(target, ...data.map((d) => d.total_calories), 1);
  return (
    <View style={styles.monthRow}>
      {data.map((d) => {
        const h = Math.max(2, (d.total_calories / max) * 90);
        const day = parseInt(d.date.slice(-2), 10);
        return (
          <View key={d.date} style={styles.monthBarWrap}>
            <View style={[styles.monthBar, { height: h, backgroundColor: d.total_calories > 0 ? colors.primary : colors.track }]} />
            {day % 5 === 0 ? <Text style={styles.monthLabel}>{day}</Text> : <Text style={styles.monthLabel}> </Text>}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.lg, gap: spacing.lg },
  header: { fontSize: 24, fontWeight: "900", color: colors.text },
  segment: {
    flexDirection: "row",
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    padding: 4,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    alignItems: "center",
  },
  segmentItemActive: { backgroundColor: colors.primary },
  segmentText: { fontSize: 14, fontWeight: "700", color: colors.textSecondary },
  segmentTextActive: { color: colors.white },
  calHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: spacing.lg,
  },
  calLabel: { fontSize: 14, color: colors.textSecondary, fontWeight: "600" },
  calValueRow: { flexDirection: "row", alignItems: "baseline" },
  calValue: { fontSize: 34, fontWeight: "900", color: colors.text },
  calUnit: { fontSize: 14, color: colors.textTertiary },
  calTarget: { fontSize: 13, color: colors.textSecondary, fontWeight: "600" },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: colors.text, marginBottom: spacing.md },
  dailyBig: { flexDirection: "row", alignItems: "baseline", marginBottom: spacing.md },
  macroRow: { flexDirection: "row", justifyContent: "space-around", marginBottom: spacing.lg },
  macroCol: { alignItems: "center", gap: spacing.sm },
  macroCaption: { fontSize: 12, color: colors.textSecondary, fontWeight: "600" },
  miniRow: { flexDirection: "row", gap: spacing.md },
  miniCard: { flex: 1, gap: spacing.sm },
  miniTitle: { fontSize: 13, fontWeight: "700", color: colors.textSecondary },
  miniValue: { fontSize: 20, fontWeight: "800", color: colors.text },
  miniUnit: { fontSize: 12, color: colors.textTertiary, fontWeight: "600" },
  monthRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    height: 110,
  },
  monthBarWrap: { flex: 1, alignItems: "center", justifyContent: "flex-end" },
  monthBar: { width: 5, borderRadius: 3 },
  monthLabel: { fontSize: 8, color: colors.textTertiary, marginTop: 4 },
});
