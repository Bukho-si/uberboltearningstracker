// ─── Legacy compatibility re-exports ───
// This file is kept for backward compatibility.
// New code should import from @/lib/models, @/lib/calculations, and @/lib/store.

export type { Day as DayData, Expenses, Week, AppSettings, Driver } from "./models";
export { emptyDay, emptyWeek, defaultSettings, DAYS, SHORT_DAYS } from "./models";
export { totalExpenses, netEarning, getWeekStart, getWeekKey, formatDate, getWeekLabel } from "./calculations";
export { loadWeeks as loadData, loadSettings, saveSettings } from "./store";
export { PLATFORMS } from "./models";

// Legacy storage keys (for reference only)
export const STORAGE_KEY = "driver-earnings-data";
export const SETTINGS_KEY = "driver-earnings-settings";
