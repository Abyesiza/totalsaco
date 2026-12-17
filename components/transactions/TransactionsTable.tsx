"use client";

import type { ReactNode } from "react";
import { DataTable } from "@/components/data-table/DataTable";
import {
  transactionColumns,
  transactionKey,
  transactionSearchText,
} from "@/components/transactions/columns";
import { TransactionTotals } from "@/components/transactions/TransactionTotals";
import type { Transaction } from "@/types";

interface TransactionsTableProps {
  transactions: Transaction[];
  title?: string;
  headerAction?: ReactNode;
  className?: string;
}

export function TransactionsTable({
  transactions,
  title = "Transactions",
  headerAction,
  className,
}: TransactionsTableProps) {
  return (
    <DataTable
      title={title}
      headerAction={headerAction}
      rows={transactions}
      columns={transactionColumns}
      rowKey={transactionKey}
      defaultSort={{ columnId: "date", direction: "desc" }}
      searchText={transactionSearchText}
      searchPlaceholder="Search description or reference"
      summary={(rows) => <TransactionTotals rows={rows} />}
      emptyMessage="No transactions match these filters."
      minWidth={680}
      className={className}
    />
  );
}
