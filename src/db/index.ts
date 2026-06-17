/**
 * Local-first SQLite layer (expo-sqlite). This is the source of truth on the
 * device; the FastAPI backend is an optional sync target (see src/api).
 *
 * Mirrors the backend schema so data shapes match across the wire.
 */
import * as SQLite from "expo-sqlite";

import type {
  DailyMetric,
  FoodItem,
  LogEntry,
  MacroSplit,
  MealPreset,
  NewLogInput,
  PresetComponent,
  Profile,
} from "../types";
import { addDays, nowTimestamp, toISODate } from "../utils/date";
import { SEED_FOODS } from "./seedData";

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync("calotrack.db");
  }
  return dbPromise;
}

export async function initDatabase(): Promise<void> {
  const db = await getDb();
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS user_profile (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT DEFAULT 'Guest',
      avatar_uri TEXT,
      daily_calorie_target REAL DEFAULT 2000,
      daily_carbs_target_g REAL DEFAULT 250,
      daily_protein_target_g REAL DEFAULT 100,
      daily_fat_target_g REAL DEFAULT 70,
      daily_water_target_ml INTEGER DEFAULT 2000,
      units TEXT DEFAULT 'metric',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS food_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      emoji_or_icon TEXT,
      calories_per_unit REAL NOT NULL,
      carbs_g REAL DEFAULT 0,
      protein_g REAL DEFAULT 0,
      fat_g REAL DEFAULT 0,
      default_unit TEXT DEFAULT 'serving',
      is_custom INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS meal_presets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      icon TEXT,
      total_calories REAL NOT NULL,
      total_carbs_g REAL DEFAULT 0,
      total_protein_g REAL DEFAULT 0,
      total_fat_g REAL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS meal_preset_components (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      preset_id INTEGER REFERENCES meal_presets(id) ON DELETE CASCADE,
      food_item_id INTEGER REFERENCES food_items(id),
      quantity REAL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS food_log_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      logged_at TEXT DEFAULT (datetime('now')),
      meal_type TEXT DEFAULT 'snack',
      name TEXT,
      emoji_or_icon TEXT,
      source_food_item_id INTEGER,
      source_preset_id INTEGER,
      quantity REAL DEFAULT 1,
      calories REAL NOT NULL,
      carbs_g REAL DEFAULT 0,
      protein_g REAL DEFAULT 0,
      fat_g REAL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS daily_stats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT UNIQUE,
      weight_kg REAL,
      water_ml INTEGER DEFAULT 0,
      steps INTEGER DEFAULT 0,
      exercise_minutes INTEGER DEFAULT 0,
      bpm INTEGER
    );
  `);

  await seedIfNeeded(db);
}

async function seedIfNeeded(db: SQLite.SQLiteDatabase): Promise<void> {
  const foodCount = await db.getFirstAsync<{ c: number }>(
    "SELECT COUNT(*) as c FROM food_items WHERE is_custom = 0"
  );
  if (!foodCount || foodCount.c === 0) {
    for (const f of SEED_FOODS) {
      await db.runAsync(
        `INSERT INTO food_items
          (name, emoji_or_icon, calories_per_unit, carbs_g, protein_g, fat_g, default_unit, is_custom)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
        [f.name, f.emoji, f.calories, f.carbs, f.protein, f.fat, f.unit]
      );
    }
  }

  const profile = await db.getFirstAsync("SELECT id FROM user_profile LIMIT 1");
  if (!profile) {
    await db.runAsync("INSERT INTO user_profile (name) VALUES ('Guest')");
  }
}

const round = (v: number) => Math.round(v);
const round1 = (v: number) => Math.round(v * 10) / 10;

// ---------- Profile ----------
export async function getProfile(): Promise<Profile> {
  const db = await getDb();
  const row = await db.getFirstAsync<Profile & { units: string }>(
    "SELECT * FROM user_profile ORDER BY id LIMIT 1"
  );
  return row as Profile;
}

export async function updateProfile(patch: Partial<Profile>): Promise<Profile> {
  const db = await getDb();
  const current = await getProfile();
  const merged = { ...current, ...patch };
  await db.runAsync(
    `UPDATE user_profile SET
      name = ?, avatar_uri = ?, daily_calorie_target = ?, daily_carbs_target_g = ?,
      daily_protein_target_g = ?, daily_fat_target_g = ?, daily_water_target_ml = ?, units = ?
     WHERE id = ?`,
    [
      merged.name,
      merged.avatar_uri ?? null,
      merged.daily_calorie_target,
      merged.daily_carbs_target_g,
      merged.daily_protein_target_g,
      merged.daily_fat_target_g,
      merged.daily_water_target_ml,
      merged.units,
      current.id,
    ]
  );
  return merged;
}

// ---------- Food items ----------
export async function listFoodItems(q?: string): Promise<FoodItem[]> {
  const db = await getDb();
  const rows = q
    ? await db.getAllAsync<FoodItem>(
        "SELECT * FROM food_items WHERE name LIKE ? ORDER BY name",
        [`%${q}%`]
      )
    : await db.getAllAsync<FoodItem>("SELECT * FROM food_items ORDER BY name");
  return rows.map((r) => ({ ...r, is_custom: !!r.is_custom }));
}

export async function createFoodItem(
  item: Omit<FoodItem, "id" | "is_custom">
): Promise<FoodItem> {
  const db = await getDb();
  const res = await db.runAsync(
    `INSERT INTO food_items
      (name, emoji_or_icon, calories_per_unit, carbs_g, protein_g, fat_g, default_unit, is_custom)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
    [
      item.name,
      item.emoji_or_icon ?? null,
      item.calories_per_unit,
      item.carbs_g,
      item.protein_g,
      item.fat_g,
      item.default_unit,
    ]
  );
  return { ...item, id: res.lastInsertRowId, is_custom: true };
}

// ---------- Presets ----------
export async function listPresets(): Promise<MealPreset[]> {
  const db = await getDb();
  const presets = await db.getAllAsync<MealPreset>(
    "SELECT * FROM meal_presets ORDER BY created_at DESC"
  );
  const result: MealPreset[] = [];
  for (const p of presets) {
    const components = await db.getAllAsync<PresetComponent>(
      "SELECT food_item_id, quantity FROM meal_preset_components WHERE preset_id = ?",
      [p.id]
    );
    result.push({ ...p, components });
  }
  return result;
}

export interface NewPresetInput {
  name: string;
  icon: string | null;
  components: PresetComponent[];
  totalOverride?: Partial<MacroSplit> & { calories?: number };
}

export async function createPreset(input: NewPresetInput): Promise<MealPreset> {
  const db = await getDb();
  let calories = 0;
  let carbs = 0;
  let protein = 0;
  let fat = 0;
  for (const c of input.components) {
    const food = await db.getFirstAsync<FoodItem>(
      "SELECT * FROM food_items WHERE id = ?",
      [c.food_item_id]
    );
    if (!food) continue;
    calories += food.calories_per_unit * c.quantity;
    carbs += food.carbs_g * c.quantity;
    protein += food.protein_g * c.quantity;
    fat += food.fat_g * c.quantity;
  }
  const o = input.totalOverride;
  const totalCal = o?.calories ?? calories;
  const totalCarbs = o?.carbs_g ?? carbs;
  const totalProtein = o?.protein_g ?? protein;
  const totalFat = o?.fat_g ?? fat;

  const res = await db.runAsync(
    `INSERT INTO meal_presets (name, icon, total_calories, total_carbs_g, total_protein_g, total_fat_g)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [input.name, input.icon, totalCal, totalCarbs, totalProtein, totalFat]
  );
  const presetId = res.lastInsertRowId;
  for (const c of input.components) {
    await db.runAsync(
      "INSERT INTO meal_preset_components (preset_id, food_item_id, quantity) VALUES (?, ?, ?)",
      [presetId, c.food_item_id, c.quantity]
    );
  }
  return {
    id: presetId,
    name: input.name,
    icon: input.icon,
    total_calories: round(totalCal),
    total_carbs_g: round1(totalCarbs),
    total_protein_g: round1(totalProtein),
    total_fat_g: round1(totalFat),
    components: input.components,
  };
}

export async function deletePreset(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync("DELETE FROM meal_preset_components WHERE preset_id = ?", [id]);
  await db.runAsync("DELETE FROM meal_presets WHERE id = ?", [id]);
}

// ---------- Log ----------
export async function createLog(input: NewLogInput): Promise<LogEntry> {
  const db = await getDb();
  const loggedAt = input.logged_at ?? nowTimestamp();
  const res = await db.runAsync(
    `INSERT INTO food_log_entries
      (logged_at, meal_type, name, emoji_or_icon, source_food_item_id, source_preset_id, quantity, calories, carbs_g, protein_g, fat_g)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      loggedAt,
      input.meal_type,
      input.name,
      input.emoji_or_icon ?? null,
      input.source_food_item_id ?? null,
      input.source_preset_id ?? null,
      input.quantity,
      input.calories,
      input.carbs_g,
      input.protein_g,
      input.fat_g,
    ]
  );
  return {
    id: res.lastInsertRowId,
    logged_at: loggedAt,
    meal_type: input.meal_type,
    name: input.name,
    emoji_or_icon: input.emoji_or_icon,
    source_food_item_id: input.source_food_item_id ?? null,
    source_preset_id: input.source_preset_id ?? null,
    quantity: input.quantity,
    calories: input.calories,
    carbs_g: input.carbs_g,
    protein_g: input.protein_g,
    fat_g: input.fat_g,
  };
}

export async function listLog(isoDate: string): Promise<LogEntry[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<LogEntry>(
    `SELECT * FROM food_log_entries
     WHERE date(logged_at) = ?
     ORDER BY logged_at`,
    [isoDate]
  );
  return rows;
}

export async function deleteLog(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync("DELETE FROM food_log_entries WHERE id = ?", [id]);
}

// ---------- Daily metrics ----------
export async function getDailyMetric(isoDate: string): Promise<DailyMetric> {
  const db = await getDb();
  const row = await db.getFirstAsync<DailyMetric>(
    "SELECT * FROM daily_stats WHERE date = ?",
    [isoDate]
  );
  return (
    row ?? {
      date: isoDate,
      weight_kg: null,
      water_ml: 0,
      steps: 0,
      exercise_minutes: 0,
      bpm: null,
    }
  );
}

export async function updateDailyMetric(
  isoDate: string,
  patch: Partial<Omit<DailyMetric, "date">>
): Promise<DailyMetric> {
  const db = await getDb();
  const current = await getDailyMetric(isoDate);
  const merged = { ...current, ...patch, date: isoDate };
  const existing = await db.getFirstAsync<{ id: number }>(
    "SELECT id FROM daily_stats WHERE date = ?",
    [isoDate]
  );
  if (existing) {
    await db.runAsync(
      `UPDATE daily_stats SET weight_kg = ?, water_ml = ?, steps = ?, exercise_minutes = ?, bpm = ?
       WHERE date = ?`,
      [merged.weight_kg, merged.water_ml, merged.steps, merged.exercise_minutes, merged.bpm, isoDate]
    );
  } else {
    await db.runAsync(
      `INSERT INTO daily_stats (date, weight_kg, water_ml, steps, exercise_minutes, bpm)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [isoDate, merged.weight_kg, merged.water_ml, merged.steps, merged.exercise_minutes, merged.bpm]
    );
  }
  return merged;
}

// ---------- Stats aggregation ----------
export interface DayTotals {
  calories: number;
  carbs_g: number;
  protein_g: number;
  fat_g: number;
}

export async function dayTotals(isoDate: string): Promise<DayTotals> {
  const db = await getDb();
  const row = await db.getFirstAsync<DayTotals>(
    `SELECT
       COALESCE(SUM(calories), 0) as calories,
       COALESCE(SUM(carbs_g), 0) as carbs_g,
       COALESCE(SUM(protein_g), 0) as protein_g,
       COALESCE(SUM(fat_g), 0) as fat_g
     FROM food_log_entries WHERE date(logged_at) = ?`,
    [isoDate]
  );
  return row ?? { calories: 0, carbs_g: 0, protein_g: 0, fat_g: 0 };
}

export interface WeeklyDay {
  date: string;
  label: string;
  total_calories: number;
  percent_of_target: number;
}

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export async function weeklyStats(startDate: Date): Promise<WeeklyDay[]> {
  const profile = await getProfile();
  const target = profile.daily_calorie_target || 1;
  const days: WeeklyDay[] = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(startDate, i);
    const iso = toISODate(d);
    const totals = await dayTotals(iso);
    days.push({
      date: iso,
      label: WEEKDAY_LABELS[(d.getDay() + 6) % 7],
      total_calories: round(totals.calories),
      percent_of_target: round1((totals.calories / target) * 100),
    });
  }
  return days;
}

export async function monthlyStats(
  year: number,
  month: number
): Promise<{ date: string; total_calories: number }[]> {
  const numDays = new Date(year, month, 0).getDate();
  const out: { date: string; total_calories: number }[] = [];
  for (let day = 1; day <= numDays; day++) {
    const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const totals = await dayTotals(iso);
    out.push({ date: iso, total_calories: round(totals.calories) });
  }
  return out;
}

export async function weightTrend(days: number): Promise<{ date: string; value: number }[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ date: string; weight_kg: number }>(
    `SELECT date, weight_kg FROM daily_stats
     WHERE weight_kg IS NOT NULL AND date >= ?
     ORDER BY date`,
    [toISODate(addDays(new Date(), -days))]
  );
  return rows.map((r) => ({ date: r.date, value: r.weight_kg }));
}

export async function waterTrend(days: number): Promise<{ date: string; value: number }[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ date: string; water_ml: number }>(
    `SELECT date, water_ml FROM daily_stats
     WHERE date >= ?
     ORDER BY date`,
    [toISODate(addDays(new Date(), -days))]
  );
  return rows.map((r) => ({ date: r.date, value: r.water_ml }));
}

// ---------- Reset ----------
export async function resetAllData(): Promise<void> {
  const db = await getDb();
  await db.execAsync(`
    DELETE FROM food_log_entries;
    DELETE FROM meal_preset_components;
    DELETE FROM meal_presets;
    DELETE FROM daily_stats;
    DELETE FROM food_items WHERE is_custom = 1;
    DELETE FROM user_profile;
  `);
  await db.runAsync("INSERT INTO user_profile (name) VALUES ('Guest')");
}
