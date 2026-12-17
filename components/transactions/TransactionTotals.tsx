import { SummaryBar } from "@/components/ui/SummaryBar";
import { formatSigned } from "@/lib/format";
import { flowTotals } from "@/lib/statements";
import type { Transaction } from "@/types";

interface TransactionTotalsProps {
  rows: Transaction[];
}

export function TransactionTotals({ rows }: TransactionTotalsProps) {
  const totals = flowTotals(rows);
  return (
    <SummaryBar
      items={[
        { label: "Money in", value: formatSigned(totals.moneyIn) },
        { label: "Money out", value: formatSigned(totals.moneyOut) },
        { label: "Net", value: formatSigned(totals.net), emphasis: true },
      ]}
    />
  );
}
