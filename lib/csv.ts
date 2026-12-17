import type { DataColumn } from "@/types/table";

function escapeCell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv<T>(rows: T[], columns: DataColumn<T>[]): string {
  const exportable = columns.filter((c) => c.exportValue ?? c.sortValue);
  const header = exportable.map((c) => escapeCell(c.header)).join(",");
  const body = rows.map((row) =>
    exportable
      .map((c) => {
        const getValue = c.exportValue ?? c.sortValue;
        return escapeCell(getValue ? getValue(row) : "");
      })
      .join(","),
  );
  return [header, ...body].join("\n");
}

export function downloadCsv<T>(filename: string, rows: T[], columns: DataColumn<T>[]): void {
  const blob = new Blob([toCsv(rows, columns)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
