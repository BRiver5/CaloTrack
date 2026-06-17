/**
 * Optional FastAPI sync layer. The app is offline-first: the local SQLite DB
 * (src/db) is always the source of truth. When a backend URL is configured and
 * reachable, writes are mirrored best-effort so historical stats can live on a
 * server too. Failures here never block the UI.
 */
import Constants from "expo-constants";

import type { NewLogInput, Profile } from "../types";

// Configure via app.json -> expo.extra.apiBaseUrl, or leave empty for pure offline.
const API_BASE_URL: string =
  (Constants.expoConfig?.extra as { apiBaseUrl?: string } | undefined)?.apiBaseUrl ?? "";

let backendReachable: boolean | null = null;

export function isBackendConfigured(): boolean {
  return API_BASE_URL.trim().length > 0;
}

async function request<T>(path: string, init?: RequestInit): Promise<T | null> {
  if (!isBackendConfigured()) return null;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    backendReachable = res.ok;
    if (!res.ok) return null;
    if (res.status === 204) return null;
    return (await res.json()) as T;
  } catch {
    backendReachable = false;
    return null;
  }
}

export async function checkHealth(): Promise<boolean> {
  if (!isBackendConfigured()) return false;
  const res = await request<{ status: string }>("/health");
  return res?.status === "ok";
}

export function lastKnownReachable(): boolean {
  return backendReachable === true;
}

// Best-effort mirrors. They intentionally swallow errors.
export const api = {
  pushLog: (input: NewLogInput) =>
    request("/log", { method: "POST", body: JSON.stringify(input) }),
  deleteLog: (id: number) => request(`/log/${id}`, { method: "DELETE" }),
  pushProfile: (patch: Partial<Profile>) =>
    request("/profile", { method: "PUT", body: JSON.stringify(patch) }),
};
