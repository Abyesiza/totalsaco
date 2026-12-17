import type { FlowTotals, Transaction } from "@/types";

export function flowTotals(rows: Transaction[]): FlowTotals {
  let moneyIn = 0;
  let moneyOut = 0;
  for (const row of rows) {
    if (row.amount > 0) moneyIn += row.amount;
    else moneyOut += row.amount;
  }
  return { moneyIn, moneyOut, net: moneyIn + moneyOut };
}
