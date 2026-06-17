import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

import { colors, radius } from "../theme";
import type { WeeklyDay } from "../db";
import { todayISO } from "../utils/date";

interface Props {
  days: WeeklyDay[];
  height?: number;
}

export function WeeklyBarChart({ days, height = 180 }: Props) {
  const max = Math.max(100, ...days.map((d) => d.percent_of_target));
  const today = todayISO();

  return (
    <View style={[styles.container, { height: height + 44 }]}>
      {days.map((d, i) => (
        <Bar
          key={d.date}
          day={d}
          maxPercent={max}
          maxHeight={height}
          isToday={d.date === today}
          index={i}
        />
      ))}
    </View>
  );
}

function Bar({
  day,
  maxPercent,
  maxHeight,
  isToday,
  index,
}: {
  day: WeeklyDay;
  maxPercent: number;
  maxHeight: number;
  isToday: boolean;
  index: number;
}) {
  const grow = useSharedValue(0);
  const targetHeight = Math.max(4, (day.percent_of_target / maxPercent) * maxHeight);

  useEffect(() => {
    grow.value = withDelay(index * 80, withTiming(targetHeight, { duration: 600 }));
  }, [targetHeight, grow, index]);

  const animatedStyle = useAnimatedStyle(() => ({ height: grow.value }));

  return (
    <View style={styles.barColumn}>
      <Text style={styles.percentLabel}>{Math.round(day.percent_of_target)}%</Text>
      <Animated.View
        style={[
          styles.bar,
          animatedStyle,
          {
            backgroundColor: isToday ? colors.primary : colors.primarySoft,
          },
        ]}
      />
      <Text style={[styles.dayLabel, isToday && styles.dayLabelActive]}>{day.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  barColumn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  bar: {
    width: 18,
    borderRadius: radius.sm,
  },
  percentLabel: {
    fontSize: 10,
    color: colors.textTertiary,
    marginBottom: 6,
    fontWeight: "600",
  },
  dayLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 8,
  },
  dayLabelActive: {
    color: colors.text,
    fontWeight: "700",
  },
});
