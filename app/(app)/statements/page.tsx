import type { Metadata } from "next";
import { StatementArchiveTable } from "@/components/transactions/StatementArchiveTable";
import { StatementTable } from "@/components/transactions/StatementTable";
import { Amount } from "@/components/ui/Amount";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageShell } from "@/components/ui/PageShell";
import { PrintButton } from "@/components/ui/PrintButton";
import { StatCard } from "@/components/ui/StatCard";
import { accounts, statementFiles, transactions } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { buildStatement } from "@/lib/statements";

export const metadata: Metadata = {
  title: "Statements",
};

export default function StatementsPage() {
  const account = accounts[0];
  const statement = buildStatement(transactions, account.balance);
  const period = `${formatDate(statement.periodStart)} – ${formatDate(statement.periodEnd)}`;

  return (
    <PageShell>
      <PageHeader
        eyebrow={`${account.name} · ${account.number}`}
        title="Statements"
        description={period}
        actions={<PrintButton />}
      />

      <section aria-label="Statement summary" className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 2xl:grid-cols-4">
        <StatCard
          label="Opening balance"
          meta={formatDate(statement.periodStart)}
          value={<Amount value={statement.openingBalance} />}
        />
        <StatCard
          label="Money in"
          meta={`${statement.lines.filter((l) => l.amount > 0).length} credits`}
          value={<Amount value={statement.moneyIn} signed />}
        />
        <StatCard
          label="Money out"
          meta={`${statement.lines.filter((l) => l.amount < 0).length} debits`}
          value={<Amount value={statement.moneyOut} signed />}
        />
        <StatCard
          label="Closing balance"
          meta={formatDate(statement.periodEnd)}
          value={<Amount value={statement.closingBalance} />}
        />
      </section>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 2xl:grid-cols-4">
        <StatementTable lines={statement.lines} accountNumber={account.number} className="2xl:col-span-3" />
        <StatementArchiveTable files={statementFiles} className="2xl:self-start" />
      </div>
    </PageShell>
  );
}
