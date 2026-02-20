import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Week } from "@/lib/models";
import { DAYS } from "@/lib/models";
import { totalExpenses, netEarning, formatDate } from "@/lib/calculations";

// ─── CSV Export ───
export function exportWeekCSV(weekKey: string, week: Week) {
  const start = new Date(weekKey + "T00:00:00");
  const headers = ["Day", "Date", "Target", "Gross", "Private Trips", "Fuel", "Food", "Data", "Car Wash", "Maintenance", "Other", "Total Expenses", "Net Profit"];
  const rows = week.days.map((d, i) => {
    const date = new Date(start);
    date.setDate(date.getDate() + i);
    const exp = d.expenses;
    return [
      DAYS[i], formatDate(date),
      d.target.toFixed(2), d.gross.toFixed(2), d.privateTrips.toFixed(2),
      exp.fuel.toFixed(2), exp.food.toFixed(2), exp.data.toFixed(2),
      exp.carWash.toFixed(2), exp.maintenance.toFixed(2), exp.other.toFixed(2),
      totalExpenses(exp).toFixed(2), netEarning(d).toFixed(2),
    ];
  });

  const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
  download(csv, `earnings-${weekKey}.csv`, "text/csv");
}

// ─── PDF Export ───
export function exportWeekPDF(weekKey: string, week: Week) {
  const start = new Date(weekKey + "T00:00:00");
  const end = new Date(start);
  end.setDate(end.getDate() + 6);

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  doc.setFontSize(16);
  doc.text("Driver Earnings Report", 14, 18);
  doc.setFontSize(10);
  doc.text(`Week: ${formatDate(start)} – ${formatDate(end)}, ${end.getFullYear()}`, 14, 25);

  const headers = ["Day", "Date", "Target", "Gross", "Pvt Trips", "Fuel", "Food", "Data", "Car Wash", "Maint.", "Other", "Expenses", "Net Profit"];
  const rows = week.days.map((d, i) => {
    const date = new Date(start);
    date.setDate(date.getDate() + i);
    const exp = d.expenses;
    return [
      DAYS[i].slice(0, 3), formatDate(date),
      `R ${d.target.toFixed(2)}`, `R ${d.gross.toFixed(2)}`, `R ${d.privateTrips.toFixed(2)}`,
      `R ${exp.fuel.toFixed(2)}`, `R ${exp.food.toFixed(2)}`, `R ${exp.data.toFixed(2)}`,
      `R ${exp.carWash.toFixed(2)}`, `R ${exp.maintenance.toFixed(2)}`, `R ${exp.other.toFixed(2)}`,
      `R ${totalExpenses(exp).toFixed(2)}`, `R ${netEarning(d).toFixed(2)}`,
    ];
  });

  // Totals
  const days = week.days;
  const tTarget = days.reduce((a, d) => a + d.target, 0);
  const tGross = days.reduce((a, d) => a + d.gross, 0);
  const tPvt = days.reduce((a, d) => a + d.privateTrips, 0);
  const tExp = days.reduce((a, d) => a + totalExpenses(d.expenses), 0);
  const tNet = days.reduce((a, d) => a + netEarning(d), 0);

  rows.push([
    "TOTAL", "",
    `R ${tTarget.toFixed(2)}`, `R ${tGross.toFixed(2)}`, `R ${tPvt.toFixed(2)}`,
    `R ${days.reduce((a, d) => a + d.expenses.fuel, 0).toFixed(2)}`,
    `R ${days.reduce((a, d) => a + d.expenses.food, 0).toFixed(2)}`,
    `R ${days.reduce((a, d) => a + d.expenses.data, 0).toFixed(2)}`,
    `R ${days.reduce((a, d) => a + d.expenses.carWash, 0).toFixed(2)}`,
    `R ${days.reduce((a, d) => a + d.expenses.maintenance, 0).toFixed(2)}`,
    `R ${days.reduce((a, d) => a + d.expenses.other, 0).toFixed(2)}`,
    `R ${tExp.toFixed(2)}`, `R ${tNet.toFixed(2)}`,
  ]);

  autoTable(doc, {
    startY: 30,
    head: [headers],
    body: rows,
    theme: "grid",
    headStyles: { fillColor: [34, 80, 60], fontSize: 7 },
    bodyStyles: { fontSize: 7 },
    styles: { cellPadding: 2 },
  });

  doc.save(`earnings-${weekKey}.pdf`);
}

// ─── Helper ───
function download(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
