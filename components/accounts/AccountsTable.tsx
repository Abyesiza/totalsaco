"use client";

import { DataTable } from "@/components/data-table/DataTable";
import { ExportCsvButton } from "@/components/data-table/ExportCsvButton";
import { Badge } from "@/components/ui/Badge";
import { SummaryBar } from "@/components/ui/SummaryBar";
import { CURRENCY, exportMoney, formatDate, formatMoney, formatRate } from "@/lib/format";
import type { Account } from "@/types";
import type { DataColumn } from "@/types/table";

interface AccountsTableProps {
  accounts: Account[];
  className?: string;
}

const accountColumns: DataColumn<Account>[] = [
  {
    id: "name",
    header: "Account",
    cell: (a) => (
      <>
        <span className="block font-medium">{a.name}</span>
        <span className="text-xs text-muted">{a.number}</span>
      </>
    ),
    sortValue: (a) => a.name,
  },
  {
    id: "number",
    header: "Account number",
    cell: (a) => a.number,
    exportValue: (a) => a.number,
    exportOnly: true,
  },
  {
    id: "type",
    header: "Type",
    className: "w-40",
    cell: (a) => <Badge tone={a.type === "Loan" ? "info" : "neutral"}>{a.type}</Badge>,
    sortValue: (a) => a.type,
    filter: { type: "options", getValue: (a) => a.type },
  },
  {
    id: "opened",
    header: "Opened",
    className: "w-36",
    cell: (a) => <span className="whitespace-nowrap tabular-nums text-muted">{formatDate(a.openedOn)}</span>,
    sortValue: (a) => a.openedOn,
    sortDescFirst: true,
    filter: { type: "dateRange", getValue: (a) => a.openedOn },
  },
  {
    id: "rate",
    header: "Rate p.a.",
    align: "right",
    className: "w-28",
    cell: (a) => (a.annualRate > 0 ? formatRate(a.annualRate) : <span className="text-muted">None</span>),
    sortValue: (a) => a.annualRate,
    sortDescFirst: true,
  },
  {
    id: "balance",
    header: `Balance (${CURRENCY})`,
    align: "right",
    className: "w-44",
    cell: (a) => <span className="font-medium">{formatMoney(a.balance)}</span>,
    sortValue: (a) => a.balance,
    sortDescFirst: true,
    exportValue: (a) => exportMoney(a.balance),
    filter: { type: "amount", getValue: (a) => a.balance, directionLabels: { in: "Deposits", out: "Loans" } },
  },
];

const accountKey = (a: Account) => a.number;
const accountSearchText = (a: Account) => `${a.name} ${a.number}`;

interface AccountTotalsProps {
  rows: Account[];
}

function AccountTotals({ rows }: AccountTotalsProps) {
  const deposits = rows.filter((a) => a.balance > 0).reduce((sum, a) => sum + a.balance, 0);
  const loans = rows.filter((a) => a.balance < 0).reduce((sum, a) => sum + a.balance, 0);
  return (
    <SummaryBar
      items={[
        { label: "Deposits", value: formatMoney(deposits) },
        { label: "Loans", value: formatMoney(loans) },
        { label: "Net position", value: formatMoney(deposits + loans), emphasis: true },
      ]}
    />
  );
}

export function AccountsTable({ accounts, className }: AccountsTableProps) {
  return (
    <DataTable
      title="All accounts"
      rows={accounts}
      columns={accountColumns}
      rowKey={accountKey}
      defaultSort={{ columnId: "balance", direction: "desc" }}
      searchText={accountSearchText}
      searchPlaceholder="Search account name or number"
      toolbarActions={(rows) => <ExportCsvButton rows={rows} columns={accountColumns} filename="accounts.csv" />}
      summary={(rows) => <AccountTotals rows={rows} />}
      emptyMessage="No accounts match these filters."
      minWidth={720}
      className={className}
    />
  );
}
