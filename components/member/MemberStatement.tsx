"use client";

import { StatementTable } from "@/components/transactions/StatementTable";
import { Amount } from "@/components/ui/Amount";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageShell } from "@/components/ui/PageShell";
import { PrintButton } from "@/components/ui/PrintButton";
import { StatCard } from "@/components/ui/StatCard";
import { formatDate } from "@/lib/format";
import { useMemberStatement } from "@/lib/ledger/member";

export function MemberStatement() {
  const statement = useMemberStatement();
  const { user, lines } = statement;
  const period =
    statement.periodStart && statement.periodEnd
      ? `${formatDate(statement.periodStart)} – ${formatDate(statement.periodEnd)}`
      : "No confirmed transactions yet";

  return (
    <PageShell>
      <PageHeader
        eyebrow={user ? `${user.name} · Member ${user.memberNo}` : undefined}
        title="Statement"
        description={period}
        actions={<PrintButton />}
      />

      <section aria-label="Statement summary" className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-3">
        <StatCard
          label="Money in"
          meta={`${lines.filter((l) => l.amount > 0).length} deposits`}
          value={<Amount value={statement.moneyIn} signed />}
        />
        <StatCard
          label="Money out"
          meta={`${lines.filter((l) => l.amount < 0).length} withdrawals`}
          value={<Amount value={statement.moneyOut} signed />}
        />
        <StatCard label="Balance" meta={statement.periodEnd ? formatDate(statement.periodEnd) : undefined} value={<Amount value={statement.balance} />} />
      </section>

      <StatementTable lines={lines} accountNumber={user?.memberNo ?? "member"} className="flex-1" />
    </PageShell>
  );
}
