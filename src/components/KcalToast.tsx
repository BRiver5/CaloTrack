import { useEffect } from "react";
import { StyleSheet, Text } from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { colors, radius, shadow } from "../theme";

interface Props {
  kcal: number;
  onDone: () => void;
}

/** Brief "+X kcal" floating badge shown near the progress ring after logging. */
export function KcalToast({ kcal, onDone }: Props) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(10);

  useEffect(() => {
    opacity.value = withSequence(
      withTiming(1, { duration: 220, easing: Easing.out(Easing.quad) }),
      withDelay(900, withTiming(0, { duration: 400 }, (finished) => {
        if (finished) runOnJS(onDone)();
      }))
    );
    translateY.value = withSequence(
      withTiming(-8, { duration: 220 }),
      withDelay(900, withTiming(-28, { duration: 400 }))
    );
  }, [kcal, onDone, opacity, translateY]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View style={[styles.badge, style]} pointerEvents="none">
      <Text style={styles.text}>+{kcal} kcal</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: "absolute",
    alignSelf: "center",
    top: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.pill,
    ...shadow.floating,
  },
  text: {
    color: colors.white,
    fontWeight: "800",
    fontSize: 14,
  },
});
