import { StyleSheet, Text, View } from "react-native";

import { colors } from "../theme";

interface Item {
  label: string;
  value: string;
  color: string;
}

export function MacroLegend({ items }: { items: Item[] }) {
  return (
    <View style={styles.container}>
      {items.map((item) => (
        <View key={item.label} style={styles.row}>
          <View style={[styles.dot, { backgroundColor: item.color }]} />
          <Text style={styles.label}>{item.label}</Text>
          <Text style={styles.value}>{item.value}</Text>
        </View>
      ))}
    </View>
  );
}

export const MACRO_COLORS = {
  carbs: colors.carbs,
  fat: colors.fat,
  protein: colors.protein,
};

const styles = StyleSheet.create({
  container: { gap: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  label: { fontSize: 13, color: colors.textSecondary, flex: 1 },
  value: { fontSize: 13, color: colors.text, fontWeight: "700" },
});
