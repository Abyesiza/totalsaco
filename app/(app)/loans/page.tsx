import type { Metadata } from "next";
import { RepaymentScheduleTable } from "@/components/loans/RepaymentScheduleTable";
import { Amount } from "@/components/ui/Amount";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { HighlightCard } from "@/components/ui/HighlightCard";
import { KeyValueList } from "@/components/ui/KeyValueList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageShell } from "@/components/ui/PageShell";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatCard } from "@/components/ui/StatCard";
import { accounts, loan, loanSchedule, loanSummary } from "@/lib/data";
import { formatCurrency, formatDate, formatMoney, formatPercent, formatRate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Loans",
};

const LOAN_MULTIPLIER = 3;

export default function LoansPage() {
  const { next } = loanSummary;
  const repaidPercent = formatPercent(loanSummary.principalRepaid, loan.principal);
  const deposits = accounts.filter((a) => a.balance > 0).reduce((sum, a) => sum + a.balance, 0);
  const loanLimit = Math.max(0, deposits * LOAN_MULTIPLIER - loanSummary.outstanding);

  return (
    <PageShell>
      <PageHeader
        eyebrow={loan.number}
        title={loan.name}
        description={`Disbursed ${formatDate(loan.disbursedOn)} Â· ${loan.termMonths} months at ${formatRate(loan.annualRate)} p.a.`}
        actions={
          <>
            <Button variant="secondary" icon="plus">
              Apply for a loan
            </Button>
            <Button>Make repayment</Button>
          </>
        }
      />

      <section aria-label="Loan summary" className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 2xl:grid-cols-4">
        <StatCard
          label="Outstanding principal"
          meta={`of ${formatMoney(loan.principal)} borrowed`}
          value={<Amount value={loanSummary.outstanding} />}
        />
        <StatCard
          label="Next installment"
          meta={next ? `Due ${formatDate(next.dueDate)}` : "Fully repaid"}
          value={<Amount value={next?.payment ?? 0} />}
        />
        <StatCard
          label="Installments paid"
          meta={`${loan.termMonths - loanSummary.paidCount} remaining`}
          value={`${loanSummary.paidCount} of ${loan.termMonths}`}
        />
        <StatCard
          label="Interest paid"
          meta={`of ${formatMoney(loanSummary.totalInterest)} total`}
          value={<Amount value={loanSummary.interestPaid} />}
        />
      </section>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-3 2xl:grid-cols-4">
        <RepaymentScheduleTable
          schedule={loanSchedule}
          loanNumber={loan.number}
          className="xl:col-span-2 2xl:col-span-3"
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-1 xl:content-start">
          <Card title="Repayment progress" description={`${repaidPercent} of principal repaid`}>
            <ProgressBar value={loanSummary.principalRepaid} max={loan.principal} label="Principal repaid" />
            <KeyValueList
              className="mt-3"
              items={[
                { label: "Principal", value: formatMoney(loan.principal) },
                { label: "Repaid", value: formatMoney(loanSummary.principalRepaid) },
                { label: "Outstanding", value: formatMoney(loanSummary.outstanding), emphasis: true },
              ]}
            />
          </Card>
          <HighlightCard
            eyebrow="You can borrow up to"
            value={formatCurrency(loanLimit)}
            description={`${LOAN_MULTIPLIER}Ã— your deposits, less what you owe.`}
            action={<Button variant="accent">Check eligibility</Button>}
          />
        </div>
      </div>
    </PageShell>
  );
}
