"use client";

import { DataTable } from "@/components/data-table/DataTable";
import { ExportCsvButton } from "@/components/data-table/ExportCsvButton";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { SummaryBar } from "@/components/ui/SummaryBar";
import { CURRENCY, formatDate, formatMoney } from "@/lib/format";
import type { Installment, InstallmentStatus } from "@/types";
import type { DataColumn } from "@/types/table";

interface RepaymentScheduleTableProps {
  schedule: Installment[];
  loanNumber: string;
  className?: string;
}

const statusTone: Record<InstallmentStatus, BadgeTone> = {
  Paid: "neutral",
  Due: "accent",
  Upcoming: "info",
};

const money = (value: number) => <span className="tabular-nums">{formatMoney(value)}</span>;

const scheduleColumns: DataColumn<Installment>[] = [
  {
    id: "number",
    header: "#",
    className: "w-16",
    cell: (i) => <span className="tabular-nums text-muted">{i.number}</span>,
    sortValue: (i) => i.number,
  },
  {
    id: "dueDate",
    header: "Due date",
    className: "w-36",
    cell: (i) => <span className="whitespace-nowrap tabular-nums">{formatDate(i.dueDate)}</span>,
    sortValue: (i) => i.dueDate,
    filter: { type: "dateRange", getValue: (i) => i.dueDate },
  },
  {
    id: "principal",
    header: "Principal",
    align: "right",
    cell: (i) => money(i.principal),
    sortValue: (i) => i.principal,
  },
  {
    id: "interest",
    header: "Interest",
    align: "right",
    cell: (i) => money(i.interest),
    sortValue: (i) => i.interest,
  },
  {
    id: "payment",
    header: `Installment (${CURRENCY})`,
    align: "right",
    cell: (i) => <span className="font-medium">{formatMoney(i.payment)}</span>,
    sortValue: (i) => i.payment,
  },
  {
    id: "balance",
    header: "Balance after",
    align: "right",
    cell: (i) => <span className="text-muted">{formatMoney(i.balance)}</span>,
    sortValue: (i) => i.balance,
  },
  {
    id: "status",
    header: "Status",
    className: "w-32",
    cell: (i) => <Badge tone={statusTone[i.status]}>{i.status}</Badge>,
    sortValue: (i) => i.status,
    filter: { type: "options", getValue: (i) => i.status },
  },
];

const installmentKey = (i: Installment) => String(i.number);

interface ScheduleTotalsProps {
  rows: Installment[];
}

function ScheduleTotals({ rows }: ScheduleTotalsProps) {
  const sum = (pick: (i: Installment) => number) => rows.reduce((total, i) => total + pick(i), 0);
  return (
    <SummaryBar
      items={[
        { label: "Principal", value: formatMoney(sum((i) => i.principal)) },
        { label: "Interest", value: formatMoney(sum((i) => i.interest)) },
        { label: "Total", value: formatMoney(sum((i) => i.payment)), emphasis: true },
      ]}
    />
  );
}

export function RepaymentScheduleTable({ schedule, loanNumber, className }: RepaymentScheduleTableProps) {
  return (
    <DataTable
      title="Repayment schedule"
      description="Reducing balance, paid monthly"
      rows={schedule}
      columns={scheduleColumns}
      rowKey={installmentKey}
      defaultSort={{ columnId: "number", direction: "asc" }}
      toolbarActions={(rows) => (
        <ExportCsvButton rows={rows} columns={scheduleColumns} filename={`schedule-${loanNumber}.csv`} />
      )}
      summary={(rows) => <ScheduleTotals rows={rows} />}
      emptyMessage="No installments match these filters."
      minWidth={760}
      className={className}
    />
  );
}
