"use client";

import { useMemo, useState } from "react";
import { DataTable } from "@/components/data-table/DataTable";
import { ExportCsvButton } from "@/components/data-table/ExportCsvButton";
import { Amount } from "@/components/ui/Amount";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageShell } from "@/components/ui/PageShell";
import { StatCard } from "@/components/ui/StatCard";
import { exportMoney, formatDate, formatMoney, formatSigned } from "@/lib/format";
import { removeEntries, summarizeLedger, useLedger, type LedgerOwnerTotal } from "@/lib/ledger/store";
import { INTEREST_LABEL } from "@/lib/members/match";
import { useMembers } from "@/lib/members/store";
import { minorUnitsToMajorNumber as toMajor } from "@/lib/statement-import/extract";
import type { DataColumn } from "@/types/table";

interface LedgerRow {
  id: string;
  ownerKey: string;
  owner: string;
  date: string;
  description: string;
  source: string;
  credit: number;
  debit: number;
  postedAt: string;
  postedBy: string;
}

const ALL = "all";

function ledgerColumns(onUnpost: (row: LedgerRow) => void): DataColumn<LedgerRow>[] {
  return [
    {
      id: "date",
      header: "Date",
      className: "w-32",
      cell: (r) => <span className="whitespace-nowrap tabular-nums text-muted">{formatDate(r.date)}</span>,
      sortValue: (r) => r.date,
      sortDescFirst: true,
      exportValue: (r) => r.date,
      filter: { type: "dateRange", getValue: (r) => r.date },
    },
    {
      id: "owner",
      header: "Owner",
      className: "w-48",
      cell: (r) => <span className="font-medium text-navy-900">{r.owner}</span>,
      sortValue: (r) => r.owner,
      filter: { type: "options", getValue: (r) => r.owner },
    },
    {
      id: "description",
      header: "Description",
      cell: (r) => (
        <>
          <span className="block font-medium">{r.description}</span>
          <span className="text-xs text-muted">
            {r.source} · posted {formatDate(r.postedAt.slice(0, 10))} by {r.postedBy}
          </span>
        </>
      ),
      sortValue: (r) => r.description,
    },
    { id: "source", header: "Source", cell: (r) => r.source, exportValue: (r) => r.source, exportOnly: true },
    {
      id: "credit",
      header: "Credit",
      align: "right",
      className: "w-36",
      cell: (r) => <span className="font-medium text-navy-700">{r.credit ? formatMoney(r.credit) : ""}</span>,
      sortValue: (r) => r.credit,
      sortDescFirst: true,
      exportValue: (r) => exportMoney(r.credit),
    },
    {
      id: "debit",
      header: "Debit",
      align: "right",
      className: "w-36",
      cell: (r) => (r.debit ? formatMoney(r.debit) : ""),
      sortValue: (r) => r.debit,
      sortDescFirst: true,
      exportValue: (r) => exportMoney(r.debit),
    },
    {
      id: "actions",
      header: "",
      className: "w-24 print:hidden",
      cell: (r) => (
        <button
          type="button"
          onClick={() => onUnpost(r)}
          className="whitespace-nowrap text-xs font-medium text-navy-700 hover:underline"
        >
          Unpost
        </button>
      ),
    },
  ];
}

const totalsExportColumns: DataColumn<LedgerOwnerTotal>[] = [
  { id: "type", header: "Type", cell: () => null, exportValue: (t) => (t.kind === "member" ? "Member" : "Charge") },
  { id: "owner", header: "Owner", cell: () => null, exportValue: (t) => t.label },
  { id: "memberNo", header: "Member no", cell: () => null, exportValue: (t) => t.memberNo },
  { id: "entries", header: "Transactions", cell: () => null, exportValue: (t) => t.entryCount },
  { id: "credits", header: "Credits", cell: () => null, exportValue: (t) => exportMoney(toMajor(t.creditsMinor)) },
  { id: "debits", header: "Debits", cell: () => null, exportValue: (t) => exportMoney(toMajor(t.debitsMinor)) },
  { id: "net", header: "Net", cell: () => null, exportValue: (t) => exportMoney(toMajor(t.creditsMinor - t.debitsMinor)) },
];

export function AdminLedger() {
  const ledger = useLedger();
  const members = useMembers();
  const [selected, setSelected] = useState<string>(ALL);

  const totals = useMemo(() => summarizeLedger(ledger, members), [ledger, members]);
  const labels = useMemo(() => new Map(totals.map((t) => [t.key, t.label])), [totals]);

  const rows = useMemo<LedgerRow[]>(
    () =>
      ledger.map((e) => {
        const ownerKey = e.memberId ? `m:${e.memberId}` : `c:${e.chargeLabel}`;
        return {
          id: e.id,
          ownerKey,
          owner: labels.get(ownerKey) ?? e.chargeLabel ?? "Unknown",
          date: e.date,
          description: e.description,
          source: e.source,
          credit: toMajor(BigInt(e.creditMinor)),
          debit: toMajor(BigInt(e.debitMinor)),
          postedAt: e.postedAt,
          postedBy: e.postedBy,
        };
      }),
    [ledger, labels],
  );
  const visibleRows = useMemo(() => (selected === ALL ? rows : rows.filter((r) => r.ownerKey === selected)), [rows, selected]);

  const grand = useMemo(() => {
    let memberCredits = BigInt(0);
    let memberDebits = BigInt(0);
    let charges = BigInt(0);
    let chargeEntries = 0;
    let interest = BigInt(0);
    let interestEntries = 0;
    let activeMembers = 0;
    for (const t of totals) {
      if (t.kind === "member") {
        memberCredits += t.creditsMinor;
        memberDebits += t.debitsMinor;
        if (t.entryCount > 0) activeMembers++;
      } else if (t.label === INTEREST_LABEL) {
        interest += t.creditsMinor - t.debitsMinor;
        interestEntries += t.entryCount;
      } else {
        charges += t.debitsMinor - t.creditsMinor;
        chargeEntries += t.entryCount;
      }
    }
    return { memberCredits, memberDebits, charges, chargeEntries, interest, interestEntries, activeMembers };
  }, [totals]);

  const columns = useMemo(
    () =>
      ledgerColumns((row) => {
        if (window.confirm(`Unpost "${row.description}" from ${row.owner}? It will disappear from their statement.`)) {
          removeEntries([row.id]);
        }
      }),
    [],
  );

  const selectedLabel = selected === ALL ? "All owners" : (labels.get(selected) ?? "Owner");
  const memberTotals = totals.filter((t) => t.kind === "member");
  const chargeTotals = totals.filter((t) => t.kind === "charge");

  return (
    <PageShell>
      <PageHeader
        eyebrow="All confirmed imports"
        title="Allocations"
        description="Everything posted to members and charge accounts, across every statement."
      />

      <section aria-label="Posted totals" className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        <StatCard
          label="Member credits"
          meta={`${grand.activeMembers} of ${memberTotals.length} members`}
          value={<Amount value={toMajor(grand.memberCredits)} />}
        />
        <StatCard label="Member debits" meta="Withdrawals posted" value={<Amount value={toMajor(grand.memberDebits)} />} />
        <StatCard
          label="Members' net"
          meta="Credits less debits"
          value={<Amount value={toMajor(grand.memberCredits - grand.memberDebits)} />}
        />
        <StatCard
          label="Bank charges & taxes"
          meta={`${grand.chargeEntries.toLocaleString()} entries`}
          value={<Amount value={toMajor(grand.charges)} />}
        />
        <StatCard
          label="Bank interest"
          meta={`${grand.interestEntries.toLocaleString()} entries`}
          value={<Amount value={toMajor(grand.interest)} />}
        />
      </section>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]">
        <section
          aria-label="Totals by owner"
          className="flex max-h-[40rem] min-h-[20rem] min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-white xl:max-h-none"
        >
          <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
            <div>
              <h2 className="font-semibold text-navy-900">By owner</h2>
              <p className="text-xs text-muted">Select an owner to see their transactions.</p>
            </div>
            <ExportCsvButton rows={totals} columns={totalsExportColumns} filename="allocations-by-owner.csv" />
          </header>
          <div className="min-h-0 flex-1 overflow-auto">
            <OwnerButton
              label="All owners"
              meta={`${ledger.length.toLocaleString()} transactions`}
              net={null}
              active={selected === ALL}
              onClick={() => setSelected(ALL)}
            />
            <OwnerGroup title="Members" totals={memberTotals} selected={selected} onSelect={setSelected} />
            <OwnerGroup title="Bank charges & interest" totals={chargeTotals} selected={selected} onSelect={setSelected} />
          </div>
        </section>

        <DataTable
          key={selected}
          title={selectedLabel}
          description={`${visibleRows.length.toLocaleString()} posted transactions`}
          rows={visibleRows}
          columns={columns}
          rowKey={(r) => r.id}
          defaultSort={{ columnId: "date", direction: "desc" }}
          searchText={(r) => `${r.description} ${r.owner} ${r.source}`}
          searchPlaceholder="Search description, owner or file"
          toolbarActions={(shown) => (
            <ExportCsvButton rows={shown} columns={columns} filename={`posted-${selectedLabel.toLowerCase().replace(/\W+/g, "-")}.csv`} />
          )}
          emptyMessage={ledger.length ? "No transactions match." : "Nothing has been confirmed yet. Confirm rows on Statement import."}
          minWidth={760}
          maxHeightClass="max-h-[40rem] xl:max-h-[calc(100dvh-22rem)]"
          className="min-h-[20rem]"
        />
      </div>
    </PageShell>
  );
}

function OwnerGroup({
  title,
  totals,
  selected,
  onSelect,
}: {
  title: string;
  totals: LedgerOwnerTotal[];
  selected: string;
  onSelect: (key: string) => void;
}) {
  if (totals.length === 0) return null;
  return (
    <div>
      <p className="sticky top-0 z-10 border-y border-line bg-navy-50 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-navy-800 sm:px-5">
        {title} · {totals.length}
      </p>
      {totals.map((t) => (
        <OwnerButton
          key={t.key}
          label={t.label}
          meta={`${t.memberNo ? `No. ${t.memberNo} · ` : ""}${t.entryCount.toLocaleString()} transactions${
            t.lastPostedAt ? ` · ${formatDate(t.lastPostedAt.slice(0, 10))}` : ""
          }`}
          net={t.entryCount ? toMajor(t.creditsMinor - t.debitsMinor) : null}
          detail={
            t.entryCount
              ? `In ${formatMoney(toMajor(t.creditsMinor))} · Out ${formatMoney(toMajor(t.debitsMinor))}`
              : undefined
          }
          active={selected === t.key}
          onClick={() => onSelect(t.key)}
        />
      ))}
    </div>
  );
}

function OwnerButton({
  label,
  meta,
  detail,
  net,
  active,
  onClick,
}: {
  label: string;
  meta: string;
  detail?: string;
  net: number | null;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex w-full items-start gap-3 border-b border-line px-4 py-3 text-left text-sm transition-colors sm:px-5 ${
        active ? "bg-navy-900 text-white" : "hover:bg-canvas"
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className={`block truncate font-medium ${active ? "text-white" : "text-ink"}`}>{label}</span>
        <span className={`block truncate text-xs ${active ? "text-navy-50/80" : "text-muted"}`}>{meta}</span>
        {detail && (
          <span className={`block truncate text-xs tabular-nums ${active ? "text-navy-50/80" : "text-muted"}`}>{detail}</span>
        )}
      </span>
      {net !== null && (
        <span className={`shrink-0 font-semibold tabular-nums ${active ? "text-gold-400" : "text-navy-900"}`}>
          {formatSigned(net)}
        </span>
      )}
    </button>
  );
}
