"use client";

import { useMemo } from "react";
import { useLedger, type LedgerEntry } from "@/lib/ledger/store";
import { useSession } from "@/lib/members/store";
import { minorUnitsToMajorNumber } from "@/lib/statement-import/extract";
import type { StatementLine } from "@/types";
import type { CircleMember } from "@/types/members";

export interface MemberStatement {
  user: CircleMember | null;
  /** Newest first, each with the member's running balance. */
  lines: StatementLine[];
  moneyIn: number;
  moneyOut: number;
  balance: number;
  periodStart: string | null;
  periodEnd: string | null;
  lastPostedAt: string | null;
}

function toLine(entry: LedgerEntry, balance: number): StatementLine {
  const amount = minorUnitsToMajorNumber(BigInt(entry.creditMinor) - BigInt(entry.debitMinor));
  return {
    id: entry.id,
    ref: entry.source,
    date: entry.date,
    description: entry.description,
    category: amount >= 0 ? "Deposit" : "Withdrawal",
    amount,
    balance,
  };
}

/** The signed-in member's confirmed transactions, computed in exact minor units. */
export function useMemberStatement(): MemberStatement {
  const session = useSession();
  const ledger = useLedger();
  const user = session.status === "signed-in" ? session.user : null;

  return useMemo(() => {
    const entries = ledger
      .filter((e) => user && e.memberId === user.id)
      .sort((a, b) => a.date.localeCompare(b.date) || a.postedAt.localeCompare(b.postedAt));

    let running = BigInt(0);
    let moneyIn = BigInt(0);
    let moneyOut = BigInt(0);
    const lines: StatementLine[] = [];
    for (const entry of entries) {
      const credit = BigInt(entry.creditMinor);
      const debit = BigInt(entry.debitMinor);
      running += credit - debit;
      moneyIn += credit;
      moneyOut += debit;
      lines.push(toLine(entry, minorUnitsToMajorNumber(running)));
    }

    return {
      user,
      lines: lines.reverse(),
      moneyIn: minorUnitsToMajorNumber(moneyIn),
      moneyOut: -minorUnitsToMajorNumber(moneyOut),
      balance: minorUnitsToMajorNumber(running),
      periodStart: entries[0]?.date ?? null,
      periodEnd: entries.at(-1)?.date ?? null,
      lastPostedAt: entries.reduce<string | null>((max, e) => (!max || e.postedAt > max ? e.postedAt : max), null),
    };
  }, [ledger, user]);
}
