// ─── Data Model ───
// Structured for easy migration to a backend (Supabase, REST API, etc.)
// Each entity maps to a potential database table.

export interface Driver {
  id: string;
  name: string;
  vehicleType: string;
  platform: string; // "Uber" | "Bolt" | "InDrive" | "Other"
}

export interface Expenses {
  fuel: number;
  food: number;
  data: number;
  carWash: number;
  maintenance: number;
  other: number;
}

export interface Day {
  dayIndex: number;       // 0 (Sun) – 6 (Sat)
  date: string;           // ISO date string e.g. "2026-02-15"
  target: number;
  gross: number;
  privateTrips: number;
  expenses: Expenses;
}

export interface Week {
  id: string;             // week start date as ISO string e.g. "2026-02-15"
  startDate: string;
  days: Day[];
}

export interface AppSettings {
  weeklyTarget: number;
  dailyTarget: number;
  currency: string;
}

// ─── Factories ───

export const emptyExpenses = (): Expenses => ({
  fuel: 0, food: 0, data: 0, carWash: 0, maintenance: 0, other: 0,
});

export const emptyDay = (dayIndex: number = 0, date: string = ""): Day => ({
  dayIndex,
  date,
  target: 0,
  gross: 0,
  privateTrips: 0,
  expenses: emptyExpenses(),
});

export const emptyWeek = (startDate: string = ""): Week => ({
  id: startDate,
  startDate,
  days: Array.from({ length: 7 }, (_, i) => {
    const d = startDate ? new Date(startDate + "T00:00:00") : new Date();
    if (startDate) d.setDate(d.getDate() + i);
    return emptyDay(i, d.toISOString().split("T")[0]);
  }),
});

export const defaultDriver: Driver = {
  id: "local",
  name: "",
  vehicleType: "",
  platform: "",
};

export const defaultSettings: AppSettings = {
  weeklyTarget: 0,
  dailyTarget: 0,
  currency: "R",
};

// ─── Constants ───

export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
export const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export const PLATFORMS = ["Uber", "Bolt", "InDrive", "Other"] as const;
