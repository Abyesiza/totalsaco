"use client";

import { DataTable } from "@/components/data-table/DataTable";
import { Button } from "@/components/ui/Button";
import { formatDate, formatMonth } from "@/lib/format";
import type { StatementFile } from "@/types";
import type { DataColumn } from "@/types/table";

interface StatementArchiveTableProps {
  files: StatementFile[];
  className?: string;
}

const archiveColumns: DataColumn<StatementFile>[] = [
  {
    id: "period",
    header: "Period",
    cell: (f) => (
      <>
        <span className="block whitespace-nowrap font-medium">{formatMonth(f.period)}</span>
        <span className="text-xs text-muted">{f.account}</span>
      </>
    ),
    sortValue: (f) => f.period,
    sortDescFirst: true,
  },
  {
    id: "account",
    header: "Account",
    cell: (f) => f.account,
    sortValue: (f) => f.account,
    filter: { type: "options", getValue: (f) => f.account },
    exportOnly: true,
  },
  {
    id: "generated",
    header: "Issued",
    cell: (f) => <span className="whitespace-nowrap tabular-nums text-muted">{formatDate(f.generatedOn)}</span>,
    sortValue: (f) => f.generatedOn,
    sortDescFirst: true,
    filter: { type: "dateRange", getValue: (f) => f.generatedOn },
  },
  {
    id: "download",
    header: "File",
    align: "right",
    cell: (f) => (
      <Button variant="link" icon="download" aria-label={`Download ${formatMonth(f.period)} ${f.account} statement`}>
        PDF
      </Button>
    ),
  },
];

const fileKey = (f: StatementFile) => f.id;
const fileSearchText = (f: StatementFile) => `${formatMonth(f.period)} ${f.account}`;

export function StatementArchiveTable({ files, className }: StatementArchiveTableProps) {
  return (
    <DataTable
      title="Monthly statements"
      rows={files}
      columns={archiveColumns}
      rowKey={fileKey}
      defaultSort={{ columnId: "period", direction: "desc" }}
      searchText={fileSearchText}
      searchPlaceholder="Search period or account"
      emptyMessage="No statements found."
      minWidth={340}
      className={className}
    />
  );
}
