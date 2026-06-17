import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Card } from "@/components/Card";
import { useStore } from "@/store/useStore";
import { colors, radius, spacing } from "@/theme";
import type { Profile } from "@/types";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const profile = useStore((s) => s.profile);
  const saveProfile = useStore((s) => s.saveProfile);
  const resetData = useStore((s) => s.resetData);

  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [calories, setCalories] = useState("");
  const [carbs, setCarbs] = useState("");
  const [protein, setProtein] = useState("");
  const [fat, setFat] = useState("");
  const [water, setWater] = useState("");
  const [units, setUnits] = useState<Profile["units"]>("metric");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setName(profile.name);
    setAvatar(profile.avatar_uri);
    setCalories(String(Math.round(profile.daily_calorie_target)));
    setCarbs(String(Math.round(profile.daily_carbs_target_g)));
    setProtein(String(Math.round(profile.daily_protein_target_g)));
    setFat(String(Math.round(profile.daily_fat_target_g)));
    setWater(String(profile.daily_water_target_ml));
    setUnits(profile.units);
  }, [profile]);

  const num = (v: string, fallback: number) => {
    const n = parseFloat(v.replace(",", "."));
    return Number.isFinite(n) ? n : fallback;
  };

  const pickAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission needed", "Allow photo access to set an avatar.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (!result.canceled && result.assets[0]) {
      setAvatar(result.assets[0].uri);
    }
  };

  const onSave = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await saveProfile({
      name: name.trim() || "Guest",
      avatar_uri: avatar,
      daily_calorie_target: num(calories, 2000),
      daily_carbs_target_g: num(carbs, 250),
      daily_protein_target_g: num(protein, 100),
      daily_fat_target_g: num(fat, 70),
      daily_water_target_ml: Math.round(num(water, 2000)),
      units,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  const onReset = () => {
    Alert.alert(
      "Reset all data?",
      "This permanently deletes your log, presets, custom foods and metrics on this device. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: async () => {
            await resetData();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md, paddingBottom: 120 }]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.header}>Profile</Text>

      <Card style={styles.profileCard}>
        <Pressable onPress={pickAvatar} accessibilityLabel="Change avatar">
          {avatar ? (
            <Image source={{ uri: avatar }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Ionicons name="camera" size={26} color={colors.textTertiary} />
            </View>
          )}
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.fieldLabel}>Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={colors.textTertiary}
          />
        </View>
      </Card>

      <Card style={{ gap: spacing.md }}>
        <Text style={styles.cardTitle}>Daily Targets</Text>
        <Row>
          <NumField label="Calories (kcal)" value={calories} onChange={setCalories} />
          <NumField label="Water (ml)" value={water} onChange={setWater} />
        </Row>
        <Row>
          <NumField label="Carbs (g)" value={carbs} onChange={setCarbs} />
          <NumField label="Protein (g)" value={protein} onChange={setProtein} />
        </Row>
        <Row>
          <NumField label="Fat (g)" value={fat} onChange={setFat} />
          <View style={{ flex: 1 }} />
        </Row>
      </Card>

      <Card style={{ gap: spacing.md }}>
        <Text style={styles.cardTitle}>Units</Text>
        <View style={styles.segment}>
          {(["metric", "imperial"] as const).map((u) => (
            <Pressable
              key={u}
              onPress={() => setUnits(u)}
              style={[styles.segmentItem, units === u && styles.segmentItemActive]}
            >
              <Text style={[styles.segmentText, units === u && styles.segmentTextActive]}>
                {u === "metric" ? "Metric (kg, ml)" : "Imperial (lb, oz)"}
              </Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Pressable style={styles.saveBtn} onPress={onSave}>
        <Text style={styles.saveBtnText}>{saved ? "Saved!" : "Save Changes"}</Text>
      </Pressable>

      <Pressable style={styles.resetBtn} onPress={onReset}>
        <Ionicons name="trash-outline" size={18} color={colors.danger} />
        <Text style={styles.resetText}>Reset all data</Text>
      </Pressable>

      <Text style={styles.footnote}>
        CaloTrack stores everything locally on your device. No account, no sign-up, no ads.
      </Text>
    </ScrollView>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

function NumField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        keyboardType="numeric"
        placeholder="0"
        placeholderTextColor={colors.textTertiary}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.lg, gap: spacing.lg },
  header: { fontSize: 24, fontWeight: "900", color: colors.text },
  profileCard: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  avatar: { width: 72, height: 72, borderRadius: 36 },
  avatarPlaceholder: {
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  fieldLabel: { fontSize: 12, fontWeight: "700", color: colors.textSecondary },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 46,
    fontSize: 15,
    color: colors.text,
    marginTop: 6,
  },
  row: { flexDirection: "row", gap: spacing.md },
  segment: {
    flexDirection: "row",
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    padding: 4,
  },
  segmentItem: { flex: 1, paddingVertical: spacing.sm, borderRadius: radius.pill, alignItems: "center" },
  segmentItemActive: { backgroundColor: colors.primary },
  segmentText: { fontSize: 13, fontWeight: "700", color: colors.textSecondary },
  segmentTextActive: { color: colors.white },
  saveBtn: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.lg,
    borderRadius: radius.pill,
    alignItems: "center",
  },
  saveBtnText: { color: colors.white, fontWeight: "800", fontSize: 16 },
  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: spacing.md,
  },
  resetText: { color: colors.danger, fontWeight: "700", fontSize: 14 },
  footnote: {
    fontSize: 12,
    color: colors.textTertiary,
    textAlign: "center",
    paddingHorizontal: spacing.lg,
  },
});
