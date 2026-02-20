export interface DayData {
  target: number;
  gross: number;
  privateTrips: number;
  fuel: number;
  food: number;
  data: number;
  carWash: number;
  maintenance: number;
  other: number;
}

export function totalExpenses(d: DayData): number {
  return d.fuel + d.food + d.data + d.carWash + d.maintenance + d.other;
}

export function netEarning(d: DayData): number {
  return d.gross + (d.privateTrips || 0) - totalExpenses(d);
}

export const emptyDay = (): DayData => ({ target: 0, gross: 0, privateTrips: 0, fuel: 0, food: 0, data: 0, carWash: 0, maintenance: 0, other: 0 });
export const emptyWeek = (): DayData[] => Array.from({ length: 7 }, emptyDay);

export const STORAGE_KEY = "driver-earnings-data";

export function loadData(): Record<string, DayData[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getWeekStart(date: Date): Date {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  d.setHours(0, 0, 0, 0);
  return d;
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function getWeekKey(weekStart: Date): string {
  return weekStart.toISOString().split("T")[0];
}

export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
export const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
