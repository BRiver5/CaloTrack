import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Polyline } from "react-native-svg";

import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import * as db from "@/db";
import { useStore } from "@/store/useStore";
import { colors, radius, spacing } from "@/theme";

type Kind = "weight" | "water";
const RANGES = [7, 30, 90];

export default function TrendScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { kind } = useLocalSearchParams<{ kind: Kind }>();
  const safeKind: Kind = kind === "water" ? "water" : "weight";
  const saveMetric = useStore((s) => s.saveMetric);

  const [range, setRange] = useState(7);
  const [data, setData] = useState<{ date: string; value: number }[]>([]);
  const [input, setInput] = useState("");

  const load = useCallback(async () => {
    const series =
      safeKind === "weight" ? await db.weightTrend(range) : await db.waterTrend(range);
    setData(series.filter((d) => d.value > 0));
  }, [safeKind, range]);

  useEffect(() => {
    load();
  }, [load]);

  const title = safeKind === "weight" ? "Weight" : "Water";
  const unit = safeKind === "weight" ? "kg" : "ml";
  const lineColor = safeKind === "weight" ? colors.primary : colors.water;

  const onSave = async () => {
    const n = parseFloat(input.replace(",", "."));
    if (!Number.isFinite(n)) return;
    if (safeKind === "weight") {
      await saveMetric({ weight_kg: n });
    } else {
      await saveMetric({ water_ml: n });
    }
    setInput("");
    load();
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.topBar}>
        <Text style={styles.title}>{title} Trend</Text>
        <Pressable onPress={() => router.back()} style={styles.closeBtn} accessibilityLabel="Close">
          <Ionicons name="close" size={22} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.segment}>
        {RANGES.map((r) => (
          <Pressable
            key={r}
            onPress={() => setRange(r)}
            style={[styles.segmentItem, range === r && styles.segmentItemActive]}
          >
            <Text style={[styles.segmentText, range === r && styles.segmentTextActive]}>{r} days</Text>
          </Pressable>
        ))}
      </View>

      <Card>
        {data.length < 2 ? (
          <EmptyState
            icon="trending-up-outline"
            title="Not enough data yet"
            subtitle={`Log your ${title.toLowerCase()} for a few days to see the trend.`}
          />
        ) : (
          <LineChart data={data.map((d) => d.value)} color={lineColor} unit={unit} />
        )}
      </Card>

      <Card style={{ gap: spacing.md }}>
        <Text style={styles.inputLabel}>Log today's {title.toLowerCase()} ({unit})</Text>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder={safeKind === "weight" ? "e.g. 72" : "e.g. 1500"}
            placeholderTextColor={colors.textTertiary}
            keyboardType="numeric"
            value={input}
            onChangeText={setInput}
          />
          <Pressable style={styles.saveBtn} onPress={onSave}>
            <Text style={styles.saveBtnText}>Save</Text>
          </Pressable>
        </View>
      </Card>
    </View>
  );
}

function LineChart({ data, color, unit }: { data: number[]; color: string; unit: string }) {
  const width = 300;
  const height = 180;
  const pad = 16;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const stepX = (width - pad * 2) / (data.length - 1);
  const pts = data.map((v, i) => {
    const x = pad + i * stepX;
    const y = pad + (height - pad * 2) * (1 - (v - min) / range);
    return { x, y };
  });
  const polyline = pts.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <View style={{ alignItems: "center" }}>
      <View style={styles.chartHeader}>
        <Text style={styles.chartMax}>{Math.round(max)} {unit}</Text>
        <Text style={styles.chartMin}>{Math.round(min)} {unit}</Text>
      </View>
      <Svg width={width} height={height}>
        <Polyline points={polyline} fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((p, i) => (
          <Circle key={i} cx={p.x} cy={p.y} r={4} fill={color} />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.lg, gap: spacing.lg },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
  segment: {
    flexDirection: "row",
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    padding: 4,
  },
  segmentItem: { flex: 1, paddingVertical: spacing.sm, borderRadius: radius.pill, alignItems: "center" },
  segmentItemActive: { backgroundColor: colors.primary },
  segmentText: { fontSize: 14, fontWeight: "700", color: colors.textSecondary },
  segmentTextActive: { color: colors.white },
  chartHeader: { width: "100%", flexDirection: "row", justifyContent: "space-between" },
  chartMax: { fontSize: 11, color: colors.textTertiary },
  chartMin: { fontSize: 11, color: colors.textTertiary },
  inputLabel: { fontSize: 13, fontWeight: "700", color: colors.textSecondary },
  inputRow: { flexDirection: "row", gap: spacing.md },
  input: {
    flex: 1,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    height: 50,
    fontSize: 15,
    color: colors.text,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    justifyContent: "center",
    borderRadius: radius.md,
  },
  saveBtnText: { color: colors.white, fontWeight: "800" },
});
