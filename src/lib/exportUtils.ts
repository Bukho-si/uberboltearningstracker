import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Week } from "@/lib/models";
import { DAY_NAMES } from "@/lib/models";
import { dayTotalIncome, dayTotalExpenses, dayNetProfit, formatDate, weekIncomeByPlatform, weekExpensesByCategory } from "@/lib/calculations";

// ─── CSV Export ───
export function exportWeekCSV(weekKey: string, week: Week) {
  const start = new Date(weekKey + "T00:00:00");
  const headers = ["Day", "Date", "Income", "Expenses", "Net Profit", "Income Details", "Expense Details"];
  const rows = week.days.map((d, i) => {
    const date = new Date(start);
    date.setDate(date.getDate() + i);
    const incomeDetail = d.income_entries.map((e) => `${e.platform_name}: ${e.amount.toFixed(2)}`).join("; ");
    const expenseDetail = d.expense_entries.map((e) => `${e.category}: ${e.amount.toFixed(2)}`).join("; ");
    return [
      DAY_NAMES[i], formatDate(date),
      dayTotalIncome(d).toFixed(2),
      dayTotalExpenses(d).toFixed(2),
      dayNetProfit(d).toFixed(2),
      incomeDetail || "-",
      expenseDetail || "-",
    ];
  });

  const csv = [headers, ...rows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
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

  const headers = ["Day", "Date", "Income", "Expenses", "Net Profit"];
  const rows = week.days.map((d, i) => {
    const date = new Date(start);
    date.setDate(date.getDate() + i);
    return [
      DAY_NAMES[i].slice(0, 3), formatDate(date),
      `R ${dayTotalIncome(d).toFixed(2)}`,
      `R ${dayTotalExpenses(d).toFixed(2)}`,
      `R ${dayNetProfit(d).toFixed(2)}`,
    ];
  });

  // Totals
  const tIncome = week.days.reduce((a, d) => a + dayTotalIncome(d), 0);
  const tExpenses = week.days.reduce((a, d) => a + dayTotalExpenses(d), 0);
  const tNet = tIncome - tExpenses;
  rows.push(["TOTAL", "", `R ${tIncome.toFixed(2)}`, `R ${tExpenses.toFixed(2)}`, `R ${tNet.toFixed(2)}`]);

  autoTable(doc, {
    startY: 30,
    head: [headers],
    body: rows,
    theme: "grid",
    headStyles: { fillColor: [34, 80, 60], fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    styles: { cellPadding: 2 },
  });

  // Platform & category breakdowns
  let currentY = (doc as any).lastAutoTable?.finalY + 10 || 100;

  const platformBreakdown = weekIncomeByPlatform(week);
  const categoryBreakdown = weekExpensesByCategory(week);

  if (Object.keys(platformBreakdown).length > 0) {
    doc.setFontSize(11);
    doc.text("Income by Platform", 14, currentY);
    autoTable(doc, {
      startY: currentY + 4,
      head: [["Platform", "Amount"]],
      body: Object.entries(platformBreakdown).map(([k, v]) => [k, `R ${v.toFixed(2)}`]),
      theme: "grid",
      headStyles: { fillColor: [34, 80, 60], fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      styles: { cellPadding: 2 },
      tableWidth: 80,
    });
    currentY = (doc as any).lastAutoTable?.finalY + 10 || currentY + 40;
  }

  if (Object.keys(categoryBreakdown).length > 0) {
    doc.setFontSize(11);
    doc.text("Expenses by Category", 14, currentY);
    autoTable(doc, {
      startY: currentY + 4,
      head: [["Category", "Amount"]],
      body: Object.entries(categoryBreakdown).map(([k, v]) => [k, `R ${v.toFixed(2)}`]),
      theme: "grid",
      headStyles: { fillColor: [34, 80, 60], fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      styles: { cellPadding: 2 },
      tableWidth: 80,
    });
  }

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
