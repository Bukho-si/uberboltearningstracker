// ─── Legacy compatibility re-exports ───
// New code should import from @/lib/models, @/lib/calculations, and @/lib/store directly.

export type { Day, IncomeEntry, ExpenseEntry, Week, AppSettings, Driver } from "./models";
export { createWeek, defaultSettings, DAY_NAMES as DAYS, SHORT_DAYS } from "./models";
export { dayTotalIncome, dayTotalExpenses, dayNetProfit, getWeekStart, getWeekKey, formatDate, getWeekLabel } from "./calculations";
export { loadWeeks as loadData, loadSettings, saveSettings } from "./store";
