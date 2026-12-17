import { Amount } from "@/components/ui/Amount";
import { Icon } from "@/components/ui/Icon";
import { StatCard } from "@/components/ui/StatCard";
import { formatDate, formatMoney } from "@/lib/format";
import type { ExtractedStatementTableResult } from "@/types/statement-import";

interface ImportSummaryProps {
  result: ExtractedStatementTableResult;
}

function displayDate(iso: string | null): string | undefined {
  return iso ? formatDate(iso) : undefined;
}

export function ImportSummary({ result }: ImportSummaryProps) {
  return (
    <>
      <section aria-label="Statement totals" className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Opening balance"
          meta={displayDate(result.statementPeriod.startDate)}
          value={<Amount value={result.openingBalanceMajor} />}
        />
        <StatCard
          label="Total credits"
          meta={`${result.creditCount.toLocaleString()} rows`}
          value={<Amount value={result.totalCreditsMajor} />}
        />
        <StatCard
          label="Total debits"
          meta={`${result.debitCount.toLocaleString()} rows`}
          value={<Amount value={result.totalDebitsMajor} />}
        />
        <StatCard
          label="Closing balance"
          meta={displayDate(result.statementPeriod.endDate)}
          value={<Amount value={result.closingBalanceMajor} />}
        />
      </section>

      {result.reconcilesOpeningToClosing && result.flags.length === 0 ? (
        <p className="flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-3 text-sm text-navy-900">
          <Icon name="check" className="h-5 w-5 shrink-0 text-navy-700" />
          Statement reconciles: opening balance − debits + credits equals the closing balance of{" "}
          <span className="font-semibold tabular-nums">{formatMoney(result.closingBalanceMajor)}</span>.
        </p>
      ) : (
        <div role="status" className="rounded-lg border border-gold-400 bg-gold-100 px-4 py-3 text-sm text-navy-900">
          <p className="flex items-center gap-2 font-semibold">
            <Icon name="alert" className="h-5 w-5 shrink-0 text-gold-500" />
            {result.reconcilesOpeningToClosing ? "Reconciles, with notes" : "Statement does not reconcile"}
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-11">
            {result.flags.map((flag) => (
              <li key={flag}>{flag}</li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
