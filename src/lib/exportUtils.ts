import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  DayData, totalExpenses, netEarning, loadData, emptyWeek,
  STORAGE_KEY, DAYS, formatDate
} from "@/lib/earnings";

// ─── CSV Export (current week) ───
export function exportWeekCSV(weekKey: string, weekData: DayData[]) {
  const start = new Date(weekKey + "T00:00:00");
  const headers = ["Day", "Date", "Target", "Gross", "Private Trips", "Fuel", "Food", "Data", "Car Wash", "Maintenance", "Other", "Total Expenses", "Net Profit"];
  const rows = weekData.map((d, i) => {
    const date = new Date(start);
    date.setDate(date.getDate() + i);
    return [
      DAYS[i],
      formatDate(date),
      d.target.toFixed(2),
      d.gross.toFixed(2),
      (d.privateTrips || 0).toFixed(2),
      d.fuel.toFixed(2),
      d.food.toFixed(2),
      d.data.toFixed(2),
      d.carWash.toFixed(2),
      d.maintenance.toFixed(2),
      d.other.toFixed(2),
      totalExpenses(d).toFixed(2),
      netEarning(d).toFixed(2),
    ];
  });

  const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
  download(csv, `earnings-${weekKey}.csv`, "text/csv");
}

// ─── PDF Export (current week) ───
export function exportWeekPDF(weekKey: string, weekData: DayData[]) {
  const start = new Date(weekKey + "T00:00:00");
  const end = new Date(start);
  end.setDate(end.getDate() + 6);

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

  doc.setFontSize(16);
  doc.text("Driver Earnings Report", 14, 18);
  doc.setFontSize(10);
  doc.text(`Week: ${formatDate(start)} – ${formatDate(end)}, ${end.getFullYear()}`, 14, 25);

  const headers = ["Day", "Date", "Target", "Gross", "Pvt Trips", "Fuel", "Food", "Data", "Car Wash", "Maint.", "Other", "Expenses", "Net Profit"];
  const rows = weekData.map((d, i) => {
    const date = new Date(start);
    date.setDate(date.getDate() + i);
    return [
      DAYS[i].slice(0, 3),
      formatDate(date),
      `R ${d.target.toFixed(2)}`,
      `R ${d.gross.toFixed(2)}`,
      `R ${(d.privateTrips || 0).toFixed(2)}`,
      `R ${d.fuel.toFixed(2)}`,
      `R ${d.food.toFixed(2)}`,
      `R ${d.data.toFixed(2)}`,
      `R ${d.carWash.toFixed(2)}`,
      `R ${d.maintenance.toFixed(2)}`,
      `R ${d.other.toFixed(2)}`,
      `R ${totalExpenses(d).toFixed(2)}`,
      `R ${netEarning(d).toFixed(2)}`,
    ];
  });

  // Totals row
  const tGross = weekData.reduce((a, d) => a + d.gross, 0);
  const tPvt = weekData.reduce((a, d) => a + (d.privateTrips || 0), 0);
  const tExp = weekData.reduce((a, d) => a + totalExpenses(d), 0);
  const tNet = weekData.reduce((a, d) => a + netEarning(d), 0);
  const tTarget = weekData.reduce((a, d) => a + d.target, 0);

  rows.push([
    "TOTAL", "",
    `R ${tTarget.toFixed(2)}`,
    `R ${tGross.toFixed(2)}`,
    `R ${tPvt.toFixed(2)}`,
    `R ${weekData.reduce((a, d) => a + d.fuel, 0).toFixed(2)}`,
    `R ${weekData.reduce((a, d) => a + d.food, 0).toFixed(2)}`,
    `R ${weekData.reduce((a, d) => a + d.data, 0).toFixed(2)}`,
    `R ${weekData.reduce((a, d) => a + d.carWash, 0).toFixed(2)}`,
    `R ${weekData.reduce((a, d) => a + d.maintenance, 0).toFixed(2)}`,
    `R ${weekData.reduce((a, d) => a + d.other, 0).toFixed(2)}`,
    `R ${tExp.toFixed(2)}`,
    `R ${tNet.toFixed(2)}`,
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

// ─── Backup as JSON ───
export function backupJSON() {
  const data = loadData();
  const json = JSON.stringify(data, null, 2);
  download(json, `earnings-backup-${new Date().toISOString().split("T")[0]}.json`, "application/json");
}

// ─── Restore from JSON ───
export function restoreJSON(): Promise<boolean> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) { resolve(false); return; }
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target?.result as string);
          if (typeof parsed !== "object" || parsed === null) throw new Error("Invalid");
          localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
          resolve(true);
        } catch {
          resolve(false);
        }
      };
      reader.readAsText(file);
    };
    input.click();
  });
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
