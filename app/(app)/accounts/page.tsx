import type { Metadata } from "next";
import { AccountsTable } from "@/components/accounts/AccountsTable";
import { Amount } from "@/components/ui/Amount";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { HighlightCard } from "@/components/ui/HighlightCard";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageShell } from "@/components/ui/PageShell";
import { StatCard } from "@/components/ui/StatCard";
import { accounts, transactions } from "@/lib/data";
import { formatDate, formatMoney, formatPercent, formatRate } from "@/lib/format";
import { addMonths } from "@/lib/loans";

export const metadata: Metadata = {
  title: "Accounts",
};

export default function AccountsPage() {
  const deposits = accounts.filter((a) => a.balance > 0);
  const loans = accounts.filter((a) => a.balance < 0);
  const totalDeposits = deposits.reduce((sum, a) => sum + a.balance, 0);
  const totalLoans = loans.reduce((sum, a) => sum + a.balance, 0);
  const interestReceived = transactions
    .filter((t) => t.category === "Interest")
    .reduce((sum, t) => sum + t.amount, 0);
  const fixedDeposit = accounts.find((a) => a.type === "Fixed deposit");

  return (
    <PageShell>
      <PageHeader
        title="Accounts"
        description={`${accounts.length} accounts in your name`}
        actions={<Button icon="plus">Open account</Button>}
      />

      <section aria-label="Account totals" className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 2xl:grid-cols-4">
        <StatCard
          label="Total deposits"
          meta={`${deposits.length} accounts`}
          value={<Amount value={totalDeposits} />}
        />
        <StatCard
          label="Loans outstanding"
          meta={`${loans.length} active loan`}
          value={<Amount value={totalLoans} />}
        />
        <StatCard
          label="Net position"
          meta="Deposits less loans"
          value={<Amount value={totalDeposits + totalLoans} />}
        />
        <StatCard
          label="Interest received"
          meta="Last 4 months"
          value={<Amount value={interestReceived} signed />}
        />
      </section>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-3 2xl:grid-cols-4">
        <AccountsTable accounts={accounts} className="xl:col-span-2 2xl:col-span-3" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-1 xl:content-start">
          <Card title="Deposit mix" description="Share of total deposits">
            <ul className="space-y-4">
              {deposits.map((account) => {
                const share = formatPercent(account.balance, totalDeposits);
                return (
                  <li key={account.number}>
                    <div className="mb-1.5 flex justify-between gap-3 text-sm">
                      <span className="truncate">{account.name}</span>
                      <span className="tabular-nums font-medium">{share}</span>
                    </div>
                    <ProgressBar value={account.balance} max={totalDeposits} label={`${account.name} share`} />
                    <p className="num mt-1 text-xs text-muted">{formatMoney(account.balance)}</p>
                  </li>
                );
              })}
            </ul>
          </Card>
          {fixedDeposit && (
            <HighlightCard
              eyebrow="Fixed deposit matures"
              value={formatDate(addMonths(fixedDeposit.openedOn, 12))}
              description={`${fixedDeposit.name} at ${formatRate(fixedDeposit.annualRate)} p.a. Renew to keep earning.`}
              action={<Button variant="accent">Renew deposit</Button>}
            />
          )}
        </div>
      </div>
    </PageShell>
  );
}
