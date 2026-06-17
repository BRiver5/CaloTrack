/** Local-date helpers (avoid UTC drift by using local Y-M-D). */

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function startOfWeek(d: Date): Date {
  const date = new Date(d);
  // Monday as first day of week.
  const day = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - day);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function addDays(d: Date, n: number): Date {
  const date = new Date(d);
  date.setDate(date.getDate() + n);
  return date;
}

export function dayBounds(isoDate: string): { start: string; end: string } {
  const start = `${isoDate} 00:00:00`;
  const end = `${isoDate} 23:59:59`;
  return { start, end };
}

export function nowTimestamp(): string {
  const d = new Date();
  const date = toISODate(d);
  const time = d.toTimeString().slice(0, 8);
  return `${date} ${time}`;
}

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function weekdayLabel(d: Date): string {
  return WEEKDAY_LABELS[(d.getDay() + 6) % 7];
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}
