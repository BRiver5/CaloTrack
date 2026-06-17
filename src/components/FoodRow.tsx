import { Ionicons } from "@expo/vector-icons";
import { Swipeable } from "react-native-gesture-handler";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius, spacing } from "../theme";

interface Props {
  emoji: string | null;
  name: string;
  subtitle?: string;
  calories: number;
  onDelete?: () => void;
  onPress?: () => void;
  showChevron?: boolean;
}

export function FoodRow({ emoji, name, subtitle, calories, onDelete, onPress, showChevron }: Props) {
  const content = (
    <Pressable style={styles.row} onPress={onPress} accessibilityRole={onPress ? "button" : undefined}>
      <View style={styles.iconWrap}>
        <Text style={styles.emoji}>{emoji ?? "\u{1F37D}"}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <Text style={styles.calories}>{Math.round(calories)} kcal</Text>
      {showChevron ? <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} /> : null}
    </Pressable>
  );

  if (!onDelete) return content;

  return (
    <Swipeable
      renderRightActions={() => (
        <Pressable style={styles.deleteAction} onPress={onDelete} accessibilityLabel={`Delete ${name}`}>
          <Ionicons name="trash" size={22} color={colors.white} />
        </Pressable>
      )}
      overshootRight={false}
    >
      {content}
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    gap: spacing.md,
    backgroundColor: colors.card,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  emoji: { fontSize: 22 },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: "700", color: colors.text },
  subtitle: { fontSize: 12, color: colors.textTertiary, marginTop: 2 },
  calories: { fontSize: 14, fontWeight: "700", color: colors.textSecondary },
  deleteAction: {
    backgroundColor: colors.danger,
    justifyContent: "center",
    alignItems: "center",
    width: 64,
    borderRadius: radius.md,
    marginVertical: 4,
  },
});
