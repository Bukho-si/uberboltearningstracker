// ─── Pure Calculation Functions ───
// No side effects, no data access. Easy to unit test.

import type { Day, Expenses, Week } from "./models";

/** Sum all expense categories for a day */
export function totalExpenses(expenses: Expenses): number {
  return expenses.fuel + expenses.food + expenses.data + expenses.carWash + expenses.maintenance + expenses.other;
}

/** Net earning for a single day: gross + privateTrips - expenses */
export function netEarning(day: Day): number {
  return day.gross + day.privateTrips - totalExpenses(day.expenses);
}

/** Aggregate stats for a week */
export function weekSummary(week: Week) {
  const days = week.days;
  const totalGross = days.reduce((a, d) => a + d.gross, 0);
  const totalPrivateTrips = days.reduce((a, d) => a + d.privateTrips, 0);
  const totalExp = days.reduce((a, d) => a + totalExpenses(d.expenses), 0);
  const totalNet = totalGross + totalPrivateTrips - totalExp;
  const totalTarget = days.reduce((a, d) => a + d.target, 0);
  const activeDays = days.filter((d) => d.gross > 0).length;

  return { totalGross, totalPrivateTrips, totalExp, totalNet, totalTarget, activeDays };
}

/** Aggregate expenses breakdown for a week */
export function weekExpensesBreakdown(week: Week) {
  const days = week.days;
  return {
    fuel: days.reduce((a, d) => a + d.expenses.fuel, 0),
    food: days.reduce((a, d) => a + d.expenses.food, 0),
    data: days.reduce((a, d) => a + d.expenses.data, 0),
    carWash: days.reduce((a, d) => a + d.expenses.carWash, 0),
    maintenance: days.reduce((a, d) => a + d.expenses.maintenance, 0),
    other: days.reduce((a, d) => a + d.expenses.other, 0),
  };
}

// ─── Date Helpers ───

export function getWeekStart(date: Date): Date {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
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
