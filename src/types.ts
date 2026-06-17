export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export const MEAL_TYPES: MealType[] = ["breakfast", "lunch", "dinner", "snack"];

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snacks",
};

export interface FoodItem {
  id: number;
  name: string;
  emoji_or_icon: string | null;
  calories_per_unit: number;
  carbs_g: number;
  protein_g: number;
  fat_g: number;
  default_unit: string;
  is_custom: boolean;
}

export interface PresetComponent {
  food_item_id: number;
  quantity: number;
}

export interface MealPreset {
  id: number;
  name: string;
  icon: string | null;
  total_calories: number;
  total_carbs_g: number;
  total_protein_g: number;
  total_fat_g: number;
  components: PresetComponent[];
}

export interface LogEntry {
  id: number;
  logged_at: string;
  meal_type: MealType;
  name: string | null;
  emoji_or_icon: string | null;
  source_food_item_id: number | null;
  source_preset_id: number | null;
  quantity: number;
  calories: number;
  carbs_g: number;
  protein_g: number;
  fat_g: number;
}

export interface Profile {
  id: number;
  name: string;
  avatar_uri: string | null;
  daily_calorie_target: number;
  daily_carbs_target_g: number;
  daily_protein_target_g: number;
  daily_fat_target_g: number;
  daily_water_target_ml: number;
  units: "metric" | "imperial";
}

export interface MacroSplit {
  carbs_g: number;
  protein_g: number;
  fat_g: number;
}

export interface DailyMetric {
  date: string;
  weight_kg: number | null;
  water_ml: number;
  steps: number;
  exercise_minutes: number;
  bpm: number | null;
}

export interface NewLogInput {
  meal_type: MealType;
  source_food_item_id?: number | null;
  source_preset_id?: number | null;
  quantity: number;
  name: string;
  emoji_or_icon: string | null;
  calories: number;
  carbs_g: number;
  protein_g: number;
  fat_g: number;
  logged_at?: string;
}
