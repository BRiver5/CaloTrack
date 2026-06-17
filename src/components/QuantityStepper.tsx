import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius } from "../theme";

interface Props {
  value: number;
  step?: number;
  min?: number;
  onChange: (value: number) => void;
  unitLabel?: string;
}

export function QuantityStepper({ value, step = 0.5, min = 0.5, onChange, unitLabel }: Props) {
  const change = (delta: number) => {
    const next = Math.max(min, Math.round((value + delta) * 100) / 100);
    Haptics.selectionAsync();
    onChange(next);
  };

  return (
    <View style={styles.container}>
      <Pressable
        style={styles.button}
        onPress={() => change(-step)}
        accessibilityLabel="Decrease quantity"
      >
        <Ionicons name="remove" size={20} color={colors.text} />
      </Pressable>
      <View style={styles.valueWrap}>
        <Text style={styles.value}>{value}</Text>
        {unitLabel ? <Text style={styles.unit}>{unitLabel}</Text> : null}
      </View>
      <Pressable
        style={[styles.button, styles.buttonAdd]}
        onPress={() => change(step)}
        accessibilityLabel="Increase quantity"
      >
        <Ionicons name="add" size={20} color={colors.white} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  button: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonAdd: {
    backgroundColor: colors.primary,
  },
  valueWrap: {
    minWidth: 60,
    alignItems: "center",
  },
  value: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.text,
  },
  unit: {
    fontSize: 11,
    color: colors.textTertiary,
  },
});
