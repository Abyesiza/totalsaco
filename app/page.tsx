import { TransactionsTable } from "@/components/transactions/TransactionsTable";
import { Amount } from "@/components/ui/Amount";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { HighlightCard } from "@/components/ui/HighlightCard";
import { KeyValueList } from "@/components/ui/KeyValueList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageShell } from "@/components/ui/PageShell";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatCard } from "@/components/ui/StatCard";
import { accounts, dividend, member, savingsGoal, transactions } from "@/lib/data";
import { formatMoney, fullName } from "@/lib/format";

export default function OverviewPage() {
  const goalPercent = Math.round((savingsGoal.saved / savingsGoal.target) * 100);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Good afternoon,"
        title={fullName(member)}
        actions={
          <>
            <Button variant="secondary">Withdraw</Button>
            <Button>Make a deposit</Button>
          </>
        }
      />

      <section aria-label="Accounts" className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 2xl:grid-cols-4">
        {accounts.map((account) => (
          <StatCard
            key={account.number}
            label={account.name}
            meta={account.number}
            value={<Amount value={account.balance} />}
            caption={account.balance < 0 ? "Outstanding balance" : "Available balance"}
          />
        ))}
      </section>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-3 2xl:grid-cols-4">
        <TransactionsTable
          transactions={transactions}
          title="Recent transactions"
          headerAction={
            <ButtonLink href="/statements" variant="link" icon="arrowRight" iconPosition="end">
              Statements
            </ButtonLink>
          }
          className="xl:col-span-2 2xl:col-span-3"
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-1 xl:content-start">
          <Card title="Savings goal" description={savingsGoal.label}>
            <ProgressBar value={savingsGoal.saved} max={savingsGoal.target} label="Savings goal progress" />
            <KeyValueList
              className="mt-3"
              items={[
                { label: "Saved", value: formatMoney(savingsGoal.saved) },
                { label: "Target", value: formatMoney(savingsGoal.target) },
                { label: "Progress", value: `${goalPercent}%`, emphasis: true },
              ]}
            />
          </Card>
          <HighlightCard
            eyebrow={`${dividend.year} dividend`}
            value={`${dividend.rate}%`}
            description={`Declared on member deposits. Paid ${dividend.paidOn}.`}
            action={<Button variant="accent">See breakdown</Button>}
          />
        </div>
      </div>
    </PageShell>
  );
}
