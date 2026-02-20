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
export const SETTINGS_KEY = "driver-earnings-settings";

export interface AppSettings {
  weeklyTarget: number;
  dailyTarget: number;
  currency: string;
  driverName: string;
  vehicleType: string;
  platform: string;
}

export const defaultSettings: AppSettings = {
  weeklyTarget: 0,
  dailyTarget: 0,
  currency: "R",
  driverName: "",
  vehicleType: "",
  platform: "",
};

export function loadData(): Record<string, DayData[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...defaultSettings, ...JSON.parse(raw) } : defaultSettings;
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(s: AppSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

export function getWeekLabel(key: string): string {
  const start = new Date(key + "T00:00:00");
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return `${formatDate(start)} – ${formatDate(end)}, ${end.getFullYear()}`;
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
