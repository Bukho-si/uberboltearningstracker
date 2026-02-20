// ─── Local Storage Repository ───
// Swap this single file with an API client for backend migration.

import type { Driver, Week, Day, AppSettings, IncomeEntry, ExpenseEntry } from "./models";
import { createDriver, createWeek, createIncomeEntry, createExpenseEntry, defaultSettings } from "./models";

const STORE_KEY = "driver-app-store";
const LEGACY_DATA_KEY = "driver-earnings-data";
const LEGACY_SETTINGS_KEY = "driver-earnings-settings";
const LEGACY_DRIVER_KEY = "driver-earnings-driver";

// ─── Top-level store shape ───

interface LocalStore {
  version: 3;
  driver: Driver;
  settings: AppSettings;
  weeks: Record<string, Week>;
}

function emptyStore(): LocalStore {
  return {
    version: 3,
    driver: createDriver(),
    settings: { ...defaultSettings },
    weeks: {},
  };
}

// ─── Migration from v2 (nested expenses obj) ───

interface LegacyV2Day {
  dayIndex?: number;
  date?: string;
  target?: number;
  gross?: number;
  privateTrips?: number;
  expenses?: { fuel?: number; food?: number; data?: number; carWash?: number; maintenance?: number; other?: number };
  // v1 flat format
  fuel?: number;
  food?: number;
  data?: number;
  carWash?: number;
  maintenance?: number;
  other?: number;
}

function migrateLegacyDay(legacy: LegacyV2Day, weekId: string, dayIndex: number, dateStr: string): Day {
  const dayId = crypto.randomUUID();
  const incomeEntries: IncomeEntry[] = [];
  const expenseEntries: ExpenseEntry[] = [];

  // Income
  const gross = legacy.gross || 0;
  if (gross > 0) {
    incomeEntries.push(createIncomeEntry(dayId, { platform_name: "Platform", amount: gross }));
  }
  const pvt = legacy.privateTrips || 0;
  if (pvt > 0) {
    incomeEntries.push(createIncomeEntry(dayId, { platform_name: "Private", amount: pvt }));
  }

  // Expenses - handle both v1 (flat) and v2 (nested) formats
  const exp = legacy.expenses || {
    fuel: legacy.fuel || 0,
    food: legacy.food || 0,
    data: legacy.data || 0,
    carWash: legacy.carWash || 0,
    maintenance: legacy.maintenance || 0,
    other: legacy.other || 0,
  };

  const categoryMap: Record<string, number> = {
    Fuel: exp.fuel || 0,
    Food: exp.food || 0,
    Data: exp.data || 0,
    "Car Wash": exp.carWash || 0,
    Maintenance: exp.maintenance || 0,
    Other: exp.other || 0,
  };

  for (const [category, amount] of Object.entries(categoryMap)) {
    if (amount > 0) {
      expenseEntries.push(createExpenseEntry(dayId, { category, amount }));
    }
  }

  return {
    id: dayId,
    week_id: weekId,
    date: dateStr,
    income_entries: incomeEntries,
    expense_entries: expenseEntries,
  };
}

function migrateFromLegacy(): LocalStore | null {
  const raw = localStorage.getItem(LEGACY_DATA_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;

    const store = emptyStore();

    // Migrate driver
    const driverRaw = localStorage.getItem(LEGACY_DRIVER_KEY);
    if (driverRaw) {
      const d = JSON.parse(driverRaw);
      store.driver = createDriver({
        name: d.name || "",
        gig_type: d.vehicleType || d.platform || "",
      });
    }

    // Migrate settings
    const settingsRaw = localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (settingsRaw) {
      const s = JSON.parse(settingsRaw);
      store.settings.currency = s.currency || "R";
      if (s.weeklyTarget) store.driver.default_weekly_target = s.weeklyTarget;
    }

    // Migrate weeks
    for (const [weekKey, daysArr] of Object.entries(parsed)) {
      if (!Array.isArray(daysArr)) continue;
      const start = new Date(weekKey + "T00:00:00");
      const end = new Date(start);
      end.setDate(end.getDate() + 6);

      const days: Day[] = (daysArr as LegacyV2Day[]).map((legacy, i) => {
        const d = new Date(start);
        d.setDate(d.getDate() + i);
        return migrateLegacyDay(legacy, weekKey, i, d.toISOString().split("T")[0]);
      });

      store.weeks[weekKey] = {
        id: weekKey,
        start_date: weekKey,
        end_date: end.toISOString().split("T")[0],
        days,
      };
    }

    return store;
  } catch {
    return null;
  }
}

// ─── Load / Save ───

let _cache: LocalStore | null = null;

function loadStore(): LocalStore {
  if (_cache) return _cache;

  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.version === 3) {
        _cache = parsed;
        return parsed;
      }
    }
  } catch {}

  // Try migrating from legacy
  const migrated = migrateFromLegacy();
  if (migrated) {
    _cache = migrated;
    saveStore(migrated);
    return migrated;
  }

  const fresh = emptyStore();
  _cache = fresh;
  return fresh;
}

function saveStore(store: LocalStore): void {
  _cache = store;
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

function updateStore(updater: (store: LocalStore) => LocalStore): LocalStore {
  const updated = updater(loadStore());
  saveStore(updated);
  return updated;
}

// ─── Public API: Driver ───

export function loadDriver(): Driver {
  return loadStore().driver;
}

export function saveDriver(driver: Driver): void {
  updateStore((s) => ({ ...s, driver }));
}

// ─── Public API: Settings ───

export function loadSettings(): AppSettings {
  return loadStore().settings;
}

export function saveSettings(settings: AppSettings): void {
  updateStore((s) => ({ ...s, settings }));
}

// ─── Public API: Weeks ───

export function loadWeeks(): Record<string, Week> {
  return loadStore().weeks;
}

export function getWeek(weekKey: string): Week {
  return loadStore().weeks[weekKey] || createWeek(weekKey);
}

export function saveWeek(week: Week): void {
  updateStore((s) => ({
    ...s,
    weeks: { ...s.weeks, [week.id]: week },
  }));
}

// ─── Public API: Day-level mutations ───

export function addIncomeEntry(weekKey: string, dayIndex: number, entry: IncomeEntry): void {
  const week = getWeek(weekKey);
  const updatedDays = week.days.map((d, i) =>
    i === dayIndex ? { ...d, income_entries: [...d.income_entries, entry] } : d
  );
  saveWeek({ ...week, days: updatedDays });
}

export function updateIncomeEntry(weekKey: string, dayIndex: number, entryId: string, updates: Partial<IncomeEntry>): void {
  const week = getWeek(weekKey);
  const updatedDays = week.days.map((d, i) =>
    i === dayIndex
      ? { ...d, income_entries: d.income_entries.map((e) => e.id === entryId ? { ...e, ...updates } : e) }
      : d
  );
  saveWeek({ ...week, days: updatedDays });
}

export function removeIncomeEntry(weekKey: string, dayIndex: number, entryId: string): void {
  const week = getWeek(weekKey);
  const updatedDays = week.days.map((d, i) =>
    i === dayIndex ? { ...d, income_entries: d.income_entries.filter((e) => e.id !== entryId) } : d
  );
  saveWeek({ ...week, days: updatedDays });
}

export function addExpenseEntry(weekKey: string, dayIndex: number, entry: ExpenseEntry): void {
  const week = getWeek(weekKey);
  const updatedDays = week.days.map((d, i) =>
    i === dayIndex ? { ...d, expense_entries: [...d.expense_entries, entry] } : d
  );
  saveWeek({ ...week, days: updatedDays });
}

export function updateExpenseEntry(weekKey: string, dayIndex: number, entryId: string, updates: Partial<ExpenseEntry>): void {
  const week = getWeek(weekKey);
  const updatedDays = week.days.map((d, i) =>
    i === dayIndex
      ? { ...d, expense_entries: d.expense_entries.map((e) => e.id === entryId ? { ...e, ...updates } : e) }
      : d
  );
  saveWeek({ ...week, days: updatedDays });
}

export function removeExpenseEntry(weekKey: string, dayIndex: number, entryId: string): void {
  const week = getWeek(weekKey);
  const updatedDays = week.days.map((d, i) =>
    i === dayIndex ? { ...d, expense_entries: d.expense_entries.filter((e) => e.id !== entryId) } : d
  );
  saveWeek({ ...week, days: updatedDays });
}

// ─── Backup / Restore ───

export function createBackup(): LocalStore {
  return loadStore();
}

export function restoreBackup(data: unknown): boolean {
  if (typeof data !== "object" || data === null) return false;
  const obj = data as Record<string, unknown>;

  // v3 format
  if (obj.version === 3 && obj.weeks) {
    const store = data as LocalStore;
    saveStore(store);
    return true;
  }

  // v2 format (from old backup)
  if (obj.version === 2 && obj.weeks) {
    localStorage.setItem(LEGACY_DATA_KEY, JSON.stringify(obj.weeks));
    if (obj.settings) localStorage.setItem(LEGACY_SETTINGS_KEY, JSON.stringify(obj.settings));
    if (obj.driver) localStorage.setItem(LEGACY_DRIVER_KEY, JSON.stringify(obj.driver));
    _cache = null;
    loadStore(); // triggers migration
    return true;
  }

  // v1 legacy format (raw week map)
  if (!obj.version) {
    localStorage.setItem(LEGACY_DATA_KEY, JSON.stringify(data));
    _cache = null;
    loadStore();
    return true;
  }

  return false;
}

// ─── Invalidation (for React state sync) ───

export function invalidateCache(): void {
  _cache = null;
}

// ─── Signup Prompt Logic ───

const SIGNUP_PROMPT_KEY = "driver-app-signup-prompt";
const USER_ID_KEY = "driver-app-user-id";

interface SignupPromptState {
  dismissed: boolean;
  signedUp: boolean;
}

function getSignupPromptState(): SignupPromptState {
  try {
    const raw = localStorage.getItem(SIGNUP_PROMPT_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { dismissed: false, signedUp: false };
}

export function isSignedUp(): boolean {
  return getSignupPromptState().signedUp || !!localStorage.getItem(USER_ID_KEY);
}

export function wasPromptDismissed(): boolean {
  return getSignupPromptState().dismissed;
}

export function dismissSignupPrompt(): void {
  const state = getSignupPromptState();
  state.dismissed = true;
  localStorage.setItem(SIGNUP_PROMPT_KEY, JSON.stringify(state));
}

export function markSignedUp(userId?: string): void {
  const state = getSignupPromptState();
  state.signedUp = true;
  localStorage.setItem(SIGNUP_PROMPT_KEY, JSON.stringify(state));
  if (userId) localStorage.setItem(USER_ID_KEY, userId);
}

export function getLoggedDaysCount(): number {
  const store = loadStore();
  let count = 0;
  for (const week of Object.values(store.weeks)) {
    for (const day of week.days) {
      if (day.income_entries.length > 0 || day.expense_entries.length > 0) {
        count++;
      }
    }
  }
  return count;
}

export function shouldShowSignupPrompt(): boolean {
  if (isSignedUp()) return false;
  if (wasPromptDismissed()) return false;
  return getLoggedDaysCount() >= 2;
}
