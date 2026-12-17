"use client";

import { TransactionsTable } from "@/components/transactions/TransactionsTable";
import { Amount } from "@/components/ui/Amount";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageShell } from "@/components/ui/PageShell";
import { StatCard } from "@/components/ui/StatCard";
import { formatDate } from "@/lib/format";
import { useMemberStatement } from "@/lib/ledger/member";

export function MemberOverview() {
  const statement = useMemberStatement();
  const { user, lines } = statement;
  const deposits = lines.filter((l) => l.amount > 0).length;
  const withdrawals = lines.length - deposits;

  return (
    <PageShell>
      <PageHeader
        eyebrow={user ? `Member ${user.memberNo}` : undefined}
        title={user ? `Welcome, ${user.name.split(" ")[0]}` : "Welcome"}
        description={
          statement.lastPostedAt
            ? `Last updated ${formatDate(statement.lastPostedAt.slice(0, 10))}`
            : "Your transactions appear here once the SACCO confirms them from the bank statement."
        }
      />

      <section aria-label="Account summary" className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 2xl:grid-cols-4">
        <StatCard label="Balance" meta="Deposits less withdrawals" value={<Amount value={statement.balance} />} />
        <StatCard label="Total deposits" meta={`${deposits} transactions`} value={<Amount value={statement.moneyIn} />} />
        <StatCard
          label="Total withdrawals"
          meta={`${withdrawals} transactions`}
          value={<Amount value={Math.abs(statement.moneyOut)} />}
        />
        <StatCard
          label="Period"
          meta={statement.periodStart ? "First to latest transaction" : "No transactions yet"}
          value={
            <span className="text-base sm:text-lg">
              {statement.periodStart && statement.periodEnd
                ? `${formatDate(statement.periodStart)} – ${formatDate(statement.periodEnd)}`
                : "—"}
            </span>
          }
        />
      </section>

      <TransactionsTable
        transactions={lines.slice(0, 20)}
        title="Recent transactions"
        headerAction={
          <ButtonLink href="/statements" variant="link" icon="arrowRight" iconPosition="end">
            Full statement
          </ButtonLink>
        }
        className="flex-1"
      />
    </PageShell>
  );
}
