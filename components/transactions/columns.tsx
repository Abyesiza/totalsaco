import { Badge } from "@/components/ui/Badge";
import { CURRENCY, exportMoney, formatDate, formatMoney, formatSigned } from "@/lib/format";
import type { StatementLine, Transaction } from "@/types";
import type { DataColumn } from "@/types/table";

export const transactionKey = (t: Transaction) => t.id;

export const transactionSearchText = (t: Transaction) => `${t.description} ${t.ref}`;

export const transactionColumns: DataColumn<Transaction>[] = [
  {
    id: "date",
    header: "Date",
    className: "w-36",
    cell: (t) => <span className="whitespace-nowrap tabular-nums text-muted">{formatDate(t.date)}</span>,
    sortValue: (t) => t.date,
    sortDescFirst: true,
    filter: { type: "dateRange", getValue: (t) => t.date },
  },
  {
    id: "description",
    header: "Description",
    cell: (t) => (
      <>
        <span className="block font-medium">{t.description}</span>
        <span className="text-xs text-muted">{t.ref}</span>
      </>
    ),
    sortValue: (t) => t.description,
  },
  {
    id: "ref",
    header: "Source",
    cell: (t) => t.ref,
    exportValue: (t) => t.ref,
    exportOnly: true,
  },
  {
    id: "category",
    header: "Category",
    className: "w-48",
    cell: (t) => <Badge tone={t.category === "Deposit" ? "info" : "neutral"}>{t.category}</Badge>,
    sortValue: (t) => t.category,
    filter: { type: "options", getValue: (t) => t.category },
  },
  {
    id: "amount",
    header: `Amount (${CURRENCY})`,
    align: "right",
    className: "w-44",
    cell: (t) => (
      <span className={`font-medium ${t.amount < 0 ? "text-ink" : "text-navy-700"}`}>{formatSigned(t.amount)}</span>
    ),
    sortValue: (t) => t.amount,
    sortDescFirst: true,
    exportValue: (t) => exportMoney(t.amount),
    filter: { type: "amount", getValue: (t) => t.amount },
  },
];

export const statementColumns: DataColumn<StatementLine>[] = [
  ...transactionColumns,
  {
    id: "balance",
    header: `Balance (${CURRENCY})`,
    align: "right",
    className: "w-44",
    cell: (line) => <span className="text-muted">{formatMoney(line.balance)}</span>,
    exportValue: (line) => exportMoney(line.balance),
  },
];
