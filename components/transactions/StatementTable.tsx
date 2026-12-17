"use client";

import { DataTable } from "@/components/data-table/DataTable";
import { ExportCsvButton } from "@/components/data-table/ExportCsvButton";
import {
  statementColumns,
  transactionKey,
  transactionSearchText,
} from "@/components/transactions/columns";
import { TransactionTotals } from "@/components/transactions/TransactionTotals";
import type { StatementLine } from "@/types";

interface StatementTableProps {
  lines: StatementLine[];
  accountNumber: string;
  className?: string;
}

export function StatementTable({ lines, accountNumber, className }: StatementTableProps) {
  return (
    <DataTable
      title="Statement lines"
      description="Running balance after each transaction"
      rows={lines}
      columns={statementColumns}
      rowKey={transactionKey}
      defaultSort={{ columnId: "date", direction: "desc" }}
      searchText={transactionSearchText}
      searchPlaceholder="Search description or reference"
      toolbarActions={(rows) => (
        <ExportCsvButton rows={rows} columns={statementColumns} filename={`statement-${accountNumber}.csv`} />
      )}
      summary={(rows) => <TransactionTotals rows={rows} />}
      emptyMessage="No statement lines match these filters."
      minWidth={840}
      maxHeightClass="max-h-[40rem]"
      className={className}
    />
  );
}
