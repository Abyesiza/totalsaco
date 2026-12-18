"use client";

import { ExportCsvButton } from "@/components/data-table/ExportCsvButton";
import { SummaryBar } from "@/components/ui/SummaryBar";
import { exportMoney, formatMoney, formatSigned } from "@/lib/format";
import { toMajor, type AllocationSummary, type AllocationTotal } from "@/lib/statement-import/allocation";
import type { DataColumn } from "@/types/table";

interface AllocationsTableProps {
  summary: AllocationSummary;
  fileName: string;
  onReviewUnconfirmed: () => void;
}

const exportColumns: DataColumn<AllocationTotal>[] = [
  { id: "type", header: "Type", cell: () => null, exportValue: (t) => (t.kind === "member" ? "Member" : "Charge") },
  { id: "owner", header: "Owner", cell: () => null, exportValue: (t) => t.label },
  { id: "memberNo", header: "Member no", cell: () => null, exportValue: (t) => t.memberNo },
  { id: "rows", header: "Rows", cell: () => null, exportValue: (t) => t.rowCount },
  { id: "credits", header: "Credits", cell: () => null, exportValue: (t) => exportMoney(toMajor(t.creditsMinor)) },
  { id: "debits", header: "Debits", cell: () => null, exportValue: (t) => exportMoney(toMajor(t.debitsMinor)) },
  {
    id: "net",
    header: "Net",
    cell: () => null,
    exportValue: (t) => exportMoney(toMajor(t.creditsMinor - t.debitsMinor)),
  },
];

export function AllocationsTable({ summary, fileName, onReviewUnconfirmed }: AllocationsTableProps) {
  const memberTotals = summary.totals.filter((t) => t.kind === "member");
  const chargeTotals = summary.totals.filter((t) => t.kind === "charge");

  return (
    <section
      aria-label="Allocations by owner"
      className="flex min-h-[30rem] min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-white"
    >
      <div className="flex flex-col gap-3 border-b border-line px-4 py-3 text-sm sm:flex-row sm:items-center sm:px-5">
        <p className="text-muted">
          Totals from <span className="font-medium tabular-nums text-ink">{summary.confirmedCount.toLocaleString()}</span>{" "}
          confirmed rows.
          {summary.unconfirmedCount > 0 && (
            <>
              {" "}
              <button type="button" onClick={onReviewUnconfirmed} className="font-medium text-navy-700 hover:underline">
                {summary.unconfirmedCount.toLocaleString()} rows still to confirm
              </button>
            </>
          )}
        </p>
        <div className="sm:ml-auto">
          <ExportCsvButton
            rows={summary.totals}
            columns={exportColumns}
            filename={`${fileName.replace(/\.pdf$/i, "")}-allocations.csv`}
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full min-w-[46rem] text-sm">
          <thead className="sticky top-0 z-10 bg-canvas text-left text-xs text-muted">
            <tr>
              <th className="px-4 py-2.5 font-medium sm:px-5">Owner</th>
              <th className="px-4 py-2.5 font-medium">Member no</th>
              <th className="px-4 py-2.5 text-right font-medium">Rows</th>
              <th className="px-4 py-2.5 text-right font-medium">Credits</th>
              <th className="px-4 py-2.5 text-right font-medium">Debits</th>
              <th className="px-4 py-2.5 text-right font-medium sm:px-5">Net</th>
            </tr>
          </thead>
          {summary.totals.length === 0 ? (
            <tbody>
              <tr>
                <td colSpan={6} className="px-5 py-16 text-center text-muted">
                  Nothing confirmed yet. Confirm rows on the Transactions tab to build member and charge totals.
                </td>
              </tr>
            </tbody>
          ) : (
            <>
              <TotalsGroup title="Members" totals={memberTotals} />
              <TotalsGroup title="Bank charges & interest" totals={chargeTotals} />
            </>
          )}
        </table>
      </div>

      <div className="border-t border-line bg-canvas">
        <SummaryBar
          items={[
            {
              label: "Confirmed credits / debits",
              value: `${formatMoney(toMajor(summary.confirmedCreditsMinor))} / ${formatMoney(toMajor(summary.confirmedDebitsMinor))}`,
            },
            {
              label: "Still to confirm",
              value: `${formatMoney(toMajor(summary.unconfirmedCreditsMinor))} / ${formatMoney(toMajor(summary.unconfirmedDebitsMinor))}`,
            },
            {
              label: "Confirmed net",
              value: formatSigned(toMajor(summary.confirmedCreditsMinor - summary.confirmedDebitsMinor)),
              emphasis: true,
            },
          ]}
        />
      </div>
    </section>
  );
}

function TotalsGroup({ title, totals }: { title: string; totals: AllocationTotal[] }) {
  if (totals.length === 0) return null;
  let credits = BigInt(0);
  let debits = BigInt(0);
  for (const t of totals) {
    credits += t.creditsMinor;
    debits += t.debitsMinor;
  }

  return (
    <tbody className="divide-y divide-line border-b border-line">
      <tr className="bg-navy-50/60">
        <th colSpan={6} scope="colgroup" className="px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide text-navy-800 sm:px-5">
          {title} · {totals.length}
        </th>
      </tr>
      {totals.map((t) => (
        <tr key={t.key} className="hover:bg-canvas">
          <td className="px-4 py-3 font-medium text-ink sm:px-5">{t.label}</td>
          <td className="px-4 py-3 tabular-nums text-muted">{t.memberNo || "—"}</td>
          <td className="num px-4 py-3 text-muted">{t.rowCount.toLocaleString()}</td>
          <td className="num px-4 py-3 font-medium text-navy-700">
            {t.creditsMinor ? formatMoney(toMajor(t.creditsMinor)) : "—"}
          </td>
          <td className="num px-4 py-3">{t.debitsMinor ? formatMoney(toMajor(t.debitsMinor)) : "—"}</td>
          <td className="num px-4 py-3 font-semibold text-navy-900 sm:px-5">
            {formatSigned(toMajor(t.creditsMinor - t.debitsMinor))}
          </td>
        </tr>
      ))}
      <tr className="bg-canvas text-xs">
        <td colSpan={3} className="px-4 py-2 font-medium text-muted sm:px-5">
          {title} total
        </td>
        <td className="num px-4 py-2 font-semibold text-navy-700">{formatMoney(toMajor(credits))}</td>
        <td className="num px-4 py-2 font-semibold">{formatMoney(toMajor(debits))}</td>
        <td className="num px-4 py-2 font-semibold text-navy-900 sm:px-5">{formatSigned(toMajor(credits - debits))}</td>
      </tr>
    </tbody>
  );
}
