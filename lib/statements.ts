import { roundMoney } from "@/lib/format";
import type { FlowTotals, Statement, StatementLine, Transaction } from "@/types";

export function flowTotals(rows: Transaction[]): FlowTotals {
  let moneyIn = 0;
  let moneyOut = 0;
  for (const row of rows) {
    if (row.amount > 0) moneyIn += row.amount;
    else moneyOut += row.amount;
  }
  return { moneyIn, moneyOut, net: moneyIn + moneyOut };
}

export function buildStatement(transactions: Transaction[], closingBalance: number): Statement {
  const chronological = [...transactions].reverse();
  const totals = flowTotals(transactions);
  const openingBalance = closingBalance - totals.net;

  let running = openingBalance;
  const ascending: StatementLine[] = chronological.map((t) => {
    running += t.amount;
    return { ...t, balance: roundMoney(running) };
  });

  return {
    ...totals,
    lines: ascending.reverse(),
    periodStart: chronological[0]?.date ?? "",
    periodEnd: chronological.at(-1)?.date ?? "",
    openingBalance,
    closingBalance,
  };
}
