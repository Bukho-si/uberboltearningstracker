// ─── Local Storage Repository ───
// Single source of truth for all data persistence.
// Swap this file with an API client for backend migration.

import type { Driver, Week, Day, AppSettings, Expenses } from "./models";
import { defaultDriver, defaultSettings, emptyWeek } from "./models";

const STORAGE_KEY = "driver-earnings-data";
const SETTINGS_KEY = "driver-earnings-settings";
const DRIVER_KEY = "driver-earnings-driver";

// ─── Migration: old flat DayData[] → new nested Day[] ───

interface LegacyDayData {
  target: number;
  gross: number;
  privateTrips?: number;
  fuel: number;
  food: number;
  data: number;
  carWash: number;
  maintenance: number;
  other: number;
}

function migrateLegacyDay(legacy: LegacyDayData, dayIndex: number, date: string): Day {
  return {
    dayIndex,
    date,
    target: legacy.target || 0,
    gross: legacy.gross || 0,
    privateTrips: legacy.privateTrips || 0,
    expenses: {
      fuel: legacy.fuel || 0,
      food: legacy.food || 0,
      data: legacy.data || 0,
      carWash: legacy.carWash || 0,
      maintenance: legacy.maintenance || 0,
      other: legacy.other || 0,
    },
  };
}

function isLegacyFormat(day: unknown): day is LegacyDayData {
  return typeof day === "object" && day !== null && "fuel" in day && !("expenses" in day);
}

function migrateWeekData(weekKey: string, days: unknown[]): Day[] {
  return days.map((d, i) => {
    const date = new Date(weekKey + "T00:00:00");
    date.setDate(date.getDate() + i);
    const dateStr = date.toISOString().split("T")[0];

    if (isLegacyFormat(d)) {
      return migrateLegacyDay(d as LegacyDayData, i, dateStr);
    }
    // Already new format
    return { ...(d as Day), dayIndex: i, date: (d as Day).date || dateStr };
  });
}

// ─── Weeks ───

export function loadWeeks(): Record<string, Week> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);

    const weeks: Record<string, Week> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (Array.isArray(value)) {
        weeks[key] = {
          id: key,
          startDate: key,
          days: migrateWeekData(key, value),
        };
      }
    }
    return weeks;
  } catch {
    return {};
  }
}

export function saveWeeks(weeks: Record<string, Week>): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(weeks));
}

export function getWeek(weeks: Record<string, Week>, weekKey: string): Week {
  return weeks[weekKey] || emptyWeek(weekKey);
}

export function updateDay(
  weeks: Record<string, Week>,
  weekKey: string,
  dayIndex: number,
  updater: (day: Day) => Day
): Record<string, Week> {
  const week = getWeek(weeks, weekKey);
  const updatedDays = week.days.map((d, i) => (i === dayIndex ? updater(d) : d));
  return { ...weeks, [weekKey]: { ...week, days: updatedDays } };
}

export function updateDayField(
  weeks: Record<string, Week>,
  weekKey: string,
  dayIndex: number,
  field: "target" | "gross" | "privateTrips",
  value: number
): Record<string, Week> {
  return updateDay(weeks, weekKey, dayIndex, (day) => ({ ...day, [field]: value }));
}

export function updateDayExpense(
  weeks: Record<string, Week>,
  weekKey: string,
  dayIndex: number,
  expenseField: keyof Expenses,
  value: number
): Record<string, Week> {
  return updateDay(weeks, weekKey, dayIndex, (day) => ({
    ...day,
    expenses: { ...day.expenses, [expenseField]: value },
  }));
}

// ─── Settings ───

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings;
    const parsed = JSON.parse(raw);
    return { ...defaultSettings, ...parsed };
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(s: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

// ─── Driver ───

export function loadDriver(): Driver {
  try {
    const raw = localStorage.getItem(DRIVER_KEY);
    if (!raw) {
      // Migrate from old settings if driver data was stored there
      const settings = loadSettings();
      const legacy = settings as unknown as Record<string, unknown>;
      if (legacy.driverName || legacy.vehicleType || legacy.platform) {
        const driver: Driver = {
          ...defaultDriver,
          name: (legacy.driverName as string) || "",
          vehicleType: (legacy.vehicleType as string) || "",
          platform: (legacy.platform as string) || "",
        };
        saveDriver(driver);
        return driver;
      }
      return defaultDriver;
    }
    return { ...defaultDriver, ...JSON.parse(raw) };
  } catch {
    return defaultDriver;
  }
}

export function saveDriver(d: Driver): void {
  localStorage.setItem(DRIVER_KEY, JSON.stringify(d));
}

// ─── Backup / Restore ───

export interface BackupData {
  version: 2;
  driver: Driver;
  settings: AppSettings;
  weeks: Record<string, Week>;
}

export function createBackup(): BackupData {
  return {
    version: 2,
    driver: loadDriver(),
    settings: loadSettings(),
    weeks: loadWeeks(),
  };
}

export function restoreBackup(data: unknown): boolean {
  if (typeof data !== "object" || data === null) return false;

  const obj = data as Record<string, unknown>;

  // New format (version 2)
  if (obj.version === 2 && obj.weeks) {
    saveWeeks(obj.weeks as Record<string, Week>);
    if (obj.settings) saveSettings(obj.settings as AppSettings);
    if (obj.driver) saveDriver(obj.driver as Driver);
    return true;
  }

  // Legacy format: Record<string, DayData[]>
  if (!obj.version) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  }

  return false;
}
