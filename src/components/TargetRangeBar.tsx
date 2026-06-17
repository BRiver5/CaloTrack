import { StyleSheet, Text, View } from "react-native";

import { colors, radius } from "../theme";

interface Props {
  consumed: number;
  target: number;
  rangeLow?: number;
  rangeHigh?: number;
}

/** Horizontal progress bar with an optional shaded "target range" band. */
export function TargetRangeBar({ consumed, target, rangeLow, rangeHigh }: Props) {
  const scaleMax = Math.max(target * 1.1, consumed, 1);
  const fillPct = Math.min(100, (consumed / scaleMax) * 100);

  const low = rangeLow ?? target * 0.92;
  const high = rangeHigh ?? target;
  const bandLeft = Math.min(100, (low / scaleMax) * 100);
  const bandWidth = Math.min(100 - bandLeft, ((high - low) / scaleMax) * 100);

  return (
    <View>
      <View style={styles.track}>
        <View style={[styles.band, { left: `${bandLeft}%`, width: `${bandWidth}%` }]} />
        <View style={[styles.fill, { width: `${fillPct}%` }]} />
      </View>
      <View style={styles.labels}>
        <Text style={styles.minLabel}>0</Text>
        <View style={styles.rangeLabelWrap}>
          <View style={styles.rangeDot} />
          <Text style={styles.rangeLabel}>Target range</Text>
        </View>
        <Text style={styles.maxLabel}>
          {Math.round(low)}-{Math.round(high)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.track,
    overflow: "hidden",
    justifyContent: "center",
  },
  band: {
    position: "absolute",
    top: 0,
    bottom: 0,
    backgroundColor: "#D6D9D3",
  },
  fill: {
    height: "100%",
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  labels: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  minLabel: { fontSize: 11, color: colors.textTertiary },
  maxLabel: { fontSize: 11, color: colors.textSecondary, fontWeight: "600" },
  rangeLabelWrap: { flexDirection: "row", alignItems: "center", gap: 5 },
  rangeDot: {
    width: 10,
    height: 10,
    borderRadius: 3,
    backgroundColor: "#D6D9D3",
  },
  rangeLabel: { fontSize: 11, color: colors.textSecondary },
});
