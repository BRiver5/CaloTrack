/** Built-in starter food catalog, mirrors backend/app/seed.py. */
export interface SeedFood {
  name: string;
  emoji: string;
  calories: number;
  carbs: number;
  protein: number;
  fat: number;
  unit: string;
}

export const SEED_FOODS: SeedFood[] = [
  { name: "Apple", emoji: "\u{1F34E}", calories: 95, carbs: 25, protein: 0.5, fat: 0.3, unit: "1 medium" },
  { name: "Banana", emoji: "\u{1F34C}", calories: 105, carbs: 27, protein: 1.3, fat: 0.4, unit: "1 medium" },
  { name: "Boiled Egg", emoji: "\u{1F95A}", calories: 78, carbs: 0.6, protein: 6.3, fat: 5.3, unit: "1 large" },
  { name: "Chicken Breast", emoji: "\u{1F357}", calories: 165, carbs: 0, protein: 31, fat: 3.6, unit: "100g grilled" },
  { name: "White Rice", emoji: "\u{1F35A}", calories: 205, carbs: 45, protein: 4.3, fat: 0.4, unit: "1 cup cooked" },
  { name: "Oatmeal", emoji: "\u{1F963}", calories: 166, carbs: 28, protein: 6, fat: 3.5, unit: "1 cup cooked" },
  { name: "Greek Yogurt", emoji: "\u{1F95B}", calories: 100, carbs: 6, protein: 17, fat: 0.5, unit: "170g" },
  { name: "Almonds", emoji: "\u{1F95C}", calories: 164, carbs: 6, protein: 6, fat: 14, unit: "28g handful" },
  { name: "Whole Wheat Bread", emoji: "\u{1F35E}", calories: 80, carbs: 14, protein: 4, fat: 1, unit: "1 slice" },
  { name: "Avocado", emoji: "\u{1F951}", calories: 120, carbs: 6, protein: 1.5, fat: 11, unit: "1/2 fruit" },
  { name: "Salmon Fillet", emoji: "\u{1F41F}", calories: 208, carbs: 0, protein: 20, fat: 13, unit: "100g" },
  { name: "Broccoli", emoji: "\u{1F966}", calories: 55, carbs: 11, protein: 3.7, fat: 0.6, unit: "1 cup steamed" },
];
