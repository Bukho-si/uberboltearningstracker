// ─── Data Model ───
// Each interface maps 1:1 to a future database table.
// IDs use crypto.randomUUID() locally; a backend would generate these server-side.

export type VehicleType = "Rented" | "Finance" | "Own" | "N/A";

export interface Driver {
  id: string;
  name: string;
  gig_type: string;           // e.g. "Ride-hailing", "Delivery", "Both"
  default_weekly_target: number;
  default_daily_target: number;
  vehicle_type: VehicleType;
  weekly_cashup: number;          // e.g. owner payout per week
  monthly_installment: number;    // vehicle finance per month
  insurance_monthly: number;      // insurance per month
}

export interface Week {
  id: string;                  // ISO start date e.g. "2026-02-15"
  start_date: string;
  end_date: string;
  days: Day[];
}

export interface Day {
  id: string;
  week_id: string;
  date: string;                // ISO date string
  income_entries: IncomeEntry[];
  expense_entries: ExpenseEntry[];
}

export interface IncomeEntry {
  id: string;
  day_id: string;
  platform_name: string;      // "Uber", "Bolt", "InDrive", "Private", etc.
  amount: number;
  notes: string;
}

export interface ExpenseEntry {
  id: string;
  day_id: string;
  category: string;            // "Fuel", "Food", "Data", "Car Wash", "Maintenance", "Other"
  amount: number;
  notes: string;
}

export interface AppSettings {
  currency: string;
}

// ─── Factories ───

export const uid = (): string => crypto.randomUUID();

export const createDriver = (partial?: Partial<Driver>): Driver => ({
  id: partial?.id ?? uid(),
  name: partial?.name ?? "",
  gig_type: partial?.gig_type ?? "",
  default_weekly_target: partial?.default_weekly_target ?? 0,
  default_daily_target: partial?.default_daily_target ?? 0,
  vehicle_type: partial?.vehicle_type ?? "N/A",
  weekly_cashup: partial?.weekly_cashup ?? 0,
  monthly_installment: partial?.monthly_installment ?? 0,
  insurance_monthly: partial?.insurance_monthly ?? 0,
});

export const createIncomeEntry = (day_id: string, partial?: Partial<IncomeEntry>): IncomeEntry => ({
  id: partial?.id ?? uid(),
  day_id,
  platform_name: partial?.platform_name ?? "",
  amount: partial?.amount ?? 0,
  notes: partial?.notes ?? "",
});

export const createExpenseEntry = (day_id: string, partial?: Partial<ExpenseEntry>): ExpenseEntry => ({
  id: partial?.id ?? uid(),
  day_id,
  category: partial?.category ?? "",
  amount: partial?.amount ?? 0,
  notes: partial?.notes ?? "",
});

export const createDay = (week_id: string, date: string, partial?: Partial<Day>): Day => ({
  id: partial?.id ?? uid(),
  week_id,
  date,
  income_entries: partial?.income_entries ?? [],
  expense_entries: partial?.expense_entries ?? [],
});

export const createWeek = (startDate: string): Week => {
  const start = new Date(startDate + "T00:00:00");
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const endDate = end.toISOString().split("T")[0];
  const weekId = startDate;

  const days: Day[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    return createDay(weekId, d.toISOString().split("T")[0]);
  });

  return { id: weekId, start_date: startDate, end_date: endDate, days };
};

export const defaultSettings: AppSettings = {
  currency: "R",
};

// ─── Constants ───

export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export const SHORT_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export const PLATFORM_SUGGESTIONS = ["Uber", "Bolt", "InDrive", "Private"] as const;
export const EXPENSE_CATEGORIES = ["Fuel", "Food", "Data", "Car Wash", "Maintenance", "Other"] as const;
export const GIG_TYPES = ["Ride-hailing", "Delivery", "Both", "Other"] as const;
export const VEHICLE_TYPES: VehicleType[] = ["Rented", "Finance", "Own", "N/A"];
