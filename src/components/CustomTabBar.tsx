import { Ionicons } from "@expo/vector-icons";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, radius, shadow } from "../theme";

export function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const scale = useSharedValue(1);

  const addButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const onAddPressIn = () => {
    scale.value = withSpring(1.12, { damping: 12 });
  };
  const onAddPressOut = () => {
    scale.value = withSpring(1, { damping: 12 });
  };
  const onAddPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/add-food");
  };

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom || 10 }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;
          const color = isFocused ? colors.primary : colors.textTertiary;

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const icon = options.tabBarIcon?.({ focused: isFocused, color, size: 24 });

          // Insert the floating add button between the 2nd and 3rd tab.
          const showAddButtonBefore = index === 2;

          return (
            <View key={route.key} style={styles.slotWrap}>
              {showAddButtonBefore && <View style={styles.centerSpacer} />}
              <Pressable
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.title}
                onPress={onPress}
                style={styles.tabItem}
              >
                {icon}
                <Text style={[styles.label, { color }]}>{options.title}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>

      <Animated.View style={[styles.addButtonWrap, addButtonStyle]} pointerEvents="box-none">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add food"
          onPressIn={onAddPressIn}
          onPressOut={onAddPressOut}
          onPress={onAddPress}
          style={styles.addButton}
        >
          <Ionicons name="add" size={34} color={colors.white} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    ...shadow.card,
  },
  bar: {
    flexDirection: "row",
    paddingTop: 10,
    paddingHorizontal: 8,
  },
  slotWrap: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
  },
  centerSpacer: {
    width: 64,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  label: {
    fontSize: 11,
    fontWeight: "600",
  },
  addButtonWrap: {
    position: "absolute",
    top: -22,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  addButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: colors.white,
    ...shadow.floating,
  },
});
