import { create } from "zustand";

import { api } from "../api/client";
import * as db from "../db";
import type {
  DailyMetric,
  LogEntry,
  NewLogInput,
  Profile,
} from "../types";
import { todayISO } from "../utils/date";

interface StoreState {
  ready: boolean;
  profile: Profile | null;
  selectedDate: string;
  log: LogEntry[];
  metric: DailyMetric | null;
  lastAddedKcal: number | null;

  init: () => Promise<void>;
  setSelectedDate: (iso: string) => Promise<void>;
  refresh: () => Promise<void>;
  addLog: (input: NewLogInput) => Promise<void>;
  removeLog: (id: number) => Promise<void>;
  saveProfile: (patch: Partial<Profile>) => Promise<void>;
  saveMetric: (patch: Partial<Omit<DailyMetric, "date">>) => Promise<void>;
  clearLastAdded: () => void;
  resetData: () => Promise<void>;
}

export const useStore = create<StoreState>((set, get) => ({
  ready: false,
  profile: null,
  selectedDate: todayISO(),
  log: [],
  metric: null,
  lastAddedKcal: null,

  init: async () => {
    await db.initDatabase();
    const profile = await db.getProfile();
    set({ profile, ready: true });
    await get().refresh();
  },

  setSelectedDate: async (iso) => {
    set({ selectedDate: iso });
    await get().refresh();
  },

  refresh: async () => {
    const date = get().selectedDate;
    const [log, metric, profile] = await Promise.all([
      db.listLog(date),
      db.getDailyMetric(date),
      db.getProfile(),
    ]);
    set({ log, metric, profile });
  },

  addLog: async (input) => {
    const entry = await db.createLog(input);
    set((s) => ({ log: [...s.log, entry], lastAddedKcal: Math.round(input.calories) }));
    void api.pushLog(input);
  },

  removeLog: async (id) => {
    await db.deleteLog(id);
    set((s) => ({ log: s.log.filter((e) => e.id !== id) }));
    void api.deleteLog(id);
  },

  saveProfile: async (patch) => {
    const profile = await db.updateProfile(patch);
    set({ profile });
    void api.pushProfile(patch);
  },

  saveMetric: async (patch) => {
    const metric = await db.updateDailyMetric(get().selectedDate, patch);
    set({ metric });
  },

  clearLastAdded: () => set({ lastAddedKcal: null }),

  resetData: async () => {
    await db.resetAllData();
    const profile = await db.getProfile();
    set({ profile, selectedDate: todayISO() });
    await get().refresh();
  },
}));

export function consumedTotals(log: LogEntry[]) {
  return log.reduce(
    (acc, e) => ({
      calories: acc.calories + e.calories,
      carbs_g: acc.carbs_g + e.carbs_g,
      protein_g: acc.protein_g + e.protein_g,
      fat_g: acc.fat_g + e.fat_g,
    }),
    { calories: 0, carbs_g: 0, protein_g: 0, fat_g: 0 }
  );
}
