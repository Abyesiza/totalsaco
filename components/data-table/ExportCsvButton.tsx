"use client";

import { Button } from "@/components/ui/Button";
import { downloadCsv } from "@/lib/csv";
import type { DataColumn } from "@/types/table";

interface ExportCsvButtonProps<T> {
  rows: T[];
  columns: DataColumn<T>[];
  filename: string;
  label?: string;
}

export function ExportCsvButton<T>({ rows, columns, filename, label = "CSV" }: ExportCsvButtonProps<T>) {
  return (
    <Button
      variant="secondary"
      icon="download"
      className="py-1.5"
      disabled={rows.length === 0}
      onClick={() => downloadCsv(filename, rows, columns)}
    >
      {label}
    </Button>
  );
}
