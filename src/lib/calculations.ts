// ─── Pure Calculation Functions ───
// All totals computed dynamically from entries. Nothing pre-calculated.

import type { Day, Week, Driver } from "./models";

// ─── Day-level calculations ───

export function dayTotalIncome(day: Day): number {
  return day.income_entries.reduce((sum, e) => sum + e.amount, 0);
}

export function dayTotalExpenses(day: Day): number {
  return day.expense_entries.reduce((sum, e) => sum + e.amount, 0);
}

export function dayNetProfit(day: Day): number {
  return dayTotalIncome(day) - dayTotalExpenses(day);
}

export function dayHasData(day: Day): boolean {
  return day.income_entries.length > 0 || day.expense_entries.length > 0;
}

// ─── Week-level calculations ───

export function weekTotalIncome(week: Week): number {
  return week.days.reduce((sum, d) => sum + dayTotalIncome(d), 0);
}

export function weekTotalExpenses(week: Week): number {
  return week.days.reduce((sum, d) => sum + dayTotalExpenses(d), 0);
}

export function weekNetProfit(week: Week): number {
  return weekTotalIncome(week) - weekTotalExpenses(week);
}

export function weekActiveDays(week: Week): number {
  return week.days.filter(dayHasData).length;
}

export function weekSummary(week: Week) {
  return {
    totalIncome: weekTotalIncome(week),
    totalExpenses: weekTotalExpenses(week),
    totalNet: weekNetProfit(week),
    activeDays: weekActiveDays(week),
  };
}

/** Group income across a week by platform */
export function weekIncomeByPlatform(week: Week): Record<string, number> {
  const result: Record<string, number> = {};
  for (const day of week.days) {
    for (const entry of day.income_entries) {
      const key = entry.platform_name || "Other";
      result[key] = (result[key] || 0) + entry.amount;
    }
  }
  return result;
}

/** Group expenses across a week by category */
export function weekExpensesByCategory(week: Week): Record<string, number> {
  const result: Record<string, number> = {};
  for (const day of week.days) {
    for (const entry of day.expense_entries) {
      const key = entry.category || "Other";
      result[key] = (result[key] || 0) + entry.amount;
    }
  }
  return result;
}

// ─── Multi-week / month calculations ───

export function monthSummaryFromDays(days: Day[]) {
  const totalIncome = days.reduce((s, d) => s + dayTotalIncome(d), 0);
  const totalExpenses = days.reduce((s, d) => s + dayTotalExpenses(d), 0);
  const totalNet = totalIncome - totalExpenses;
  const activeDays = days.filter(dayHasData).length;
  const avgDailyProfit = activeDays > 0 ? totalNet / activeDays : 0;
  return { totalIncome, totalExpenses, totalNet, activeDays, avgDailyProfit };
}

export function bestAndWorstDays(days: { date: Date; data: Day }[]) {
  const active = days.filter((d) => dayHasData(d.data));
  if (active.length === 0) return { best: null, worst: null };
  const best = active.reduce((b, d) => dayNetProfit(d.data) > dayNetProfit(b.data) ? d : b);
  const worst = active.reduce((w, d) => dayNetProfit(d.data) < dayNetProfit(w.data) ? d : w);
  return { best, worst };
}

// ─── Fixed Cost Calculations ───

export function calculateFixedWeeklyCosts(driver: Driver): number {
  let total = 0;
  if (driver.weekly_cashup) total += driver.weekly_cashup;
  if (driver.monthly_installment) total += driver.monthly_installment / 4.33;
  if (driver.insurance_monthly) total += driver.insurance_monthly / 4.33;
  return total;
}

export function calculateTrueWeeklyProfit(week: Week, driver: Driver): number {
  return weekNetProfit(week) - calculateFixedWeeklyCosts(driver);
}

// ─── Date Helpers ───

export function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  // Monday = 1, so shift back to Monday (Sunday becomes 6 days back)
  const diff = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function getWeekKey(weekStart: Date): string {
  return weekStart.toISOString().split("T")[0];
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function getWeekLabel(key: string): string {
  const start = new Date(key + "T00:00:00");
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return `${formatDate(start)} – ${formatDate(end)}, ${end.getFullYear()}`;
}
