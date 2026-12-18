"use client";

import { useVirtualizer } from "@tanstack/react-virtual";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { ExportCsvButton } from "@/components/data-table/ExportCsvButton";
import { OwnerSelect } from "@/components/admin/OwnerSelect";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { SummaryBar } from "@/components/ui/SummaryBar";
import { exportMoney, formatDate, formatMoney } from "@/lib/format";
import { INTEREST_LABEL, METHOD_LABELS, ownerLabel } from "@/lib/members/match";
import { toMajor, type AllocatedRow, type OwnerChoice } from "@/lib/statement-import/allocation";
import type { CircleMember } from "@/types/members";
import type { DataColumn } from "@/types/table";

type RowView = "pending" | "unmatched" | "review" | "ready" | "confirmed";
type DirectionFilter = "all" | "CREDIT" | "DEBIT";

interface ExtractedRowsTableProps {
  items: AllocatedRow[];
  members: CircleMember[];
  fileName: string;
  remember: boolean;
  onRememberChange: (remember: boolean) => void;
  onAssign: (rowIds: string[], choice: OwnerChoice | null) => void;
  onConfirm: (rowIds: string[], confirmed: boolean) => void;
}

const GRID =
  "grid grid-cols-[1.25rem_2.5rem_6.5rem_6.5rem_minmax(15rem,1fr)_minmax(12rem,15rem)_8.5rem_8.5rem_9.5rem_7rem] items-start gap-x-3";

const exportColumns: DataColumn<AllocatedRow>[] = [
  { id: "page", header: "Page", cell: () => null, exportValue: ({ row }) => row.pageNumber },
  { id: "tranDate", header: "Tran date", cell: () => null, exportValue: ({ row }) => row.tranDate },
  { id: "valueDate", header: "Value date", cell: () => null, exportValue: ({ row }) => row.valueDate },
  { id: "description", header: "Description", cell: () => null, exportValue: ({ row }) => row.description },
  { id: "owner", header: "Owner", cell: () => null, exportValue: ({ owner }) => ownerLabel(owner) },
  {
    id: "memberNo",
    header: "Member no",
    cell: () => null,
    exportValue: ({ owner }) => (owner.kind === "member" ? owner.memberNo : ""),
  },
  { id: "status", header: "Status", cell: () => null, exportValue: (item) => statusOf(item) },
  {
    id: "debit",
    header: "Debit",
    cell: () => null,
    exportValue: ({ row }) => (row.debitMajor === null ? "" : exportMoney(row.debitMajor)),
  },
  {
    id: "credit",
    header: "Credit",
    cell: () => null,
    exportValue: ({ row }) => (row.creditMajor === null ? "" : exportMoney(row.creditMajor)),
  },
  { id: "balance", header: "Balance", cell: () => null, exportValue: ({ row }) => exportMoney(row.balanceMajor) },
  { id: "warnings", header: "Warnings", cell: () => null, exportValue: ({ row }) => row.warnings.join("; ") },
];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function displayDate(value: string): string {
  return ISO_DATE.test(value) ? formatDate(value) : value;
}

function hasOwner(item: AllocatedRow): boolean {
  return item.owner.kind === "member" || item.owner.kind === "charge";
}

function statusOf(item: AllocatedRow): string {
  if (item.confirmed) return "Confirmed";
  if (item.ready) return "Ready";
  if (!hasOwner(item)) return "No owner";
  return "Review";
}

// Confirmed rows leave the working views and only appear under "Confirmed".
const VIEWS: { id: RowView; label: string; attention?: boolean }[] = [
  { id: "pending", label: "To confirm" },
  { id: "unmatched", label: "No owner", attention: true },
  { id: "review", label: "Needs review", attention: true },
  { id: "ready", label: "Ready" },
  { id: "confirmed", label: "Confirmed" },
];

const VIEW_FILTERS: Record<RowView, (item: AllocatedRow) => boolean> = {
  pending: (item) => !item.confirmed,
  unmatched: (item) => !item.confirmed && !hasOwner(item),
  review: (item) => !item.confirmed && hasOwner(item) && !item.ready,
  ready: (item) => !item.confirmed && item.ready,
  confirmed: (item) => item.confirmed,
};

const DIRECTIONS: { id: DirectionFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "CREDIT", label: "Credits" },
  { id: "DEBIT", label: "Debits" },
];

const EMPTY_MESSAGES: Record<RowView, string> = {
  pending: "Every row is confirmed. See the Confirmed tab.",
  unmatched: "Every unconfirmed row has an owner.",
  review: "Nothing needs review.",
  ready: "No rows are ready to confirm.",
  confirmed: "Nothing confirmed yet.",
};

export function ExtractedRowsTable({
  items,
  members,
  fileName,
  remember,
  onRememberChange,
  onAssign,
  onConfirm,
}: ExtractedRowsTableProps) {
  const [view, setView] = useState<RowView>("pending");
  const [direction, setDirection] = useState<DirectionFilter>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const deferredQuery = useDeferredValue(query);
  const scrollRef = useRef<HTMLDivElement>(null);

  const inDirection = useMemo(
    () => (direction === "all" ? items : items.filter((item) => item.row.direction === direction)),
    [items, direction],
  );

  const counts = useMemo(() => {
    const result = {} as Record<RowView, number>;
    for (const v of VIEWS) result[v.id] = inDirection.filter(VIEW_FILTERS[v.id]).length;
    return result;
  }, [inDirection]);

  const visible = useMemo(() => {
    const needle = deferredQuery.trim().toLowerCase();
    const filter = VIEW_FILTERS[view];
    return inDirection.filter(
      (item) =>
        filter(item) && (!needle || `${item.row.description} ${ownerLabel(item.owner)}`.toLowerCase().includes(needle)),
    );
  }, [inDirection, view, deferredQuery]);

  const totals = useMemo(() => {
    let credits = BigInt(0);
    let debits = BigInt(0);
    for (const { row } of visible) {
      credits += row.creditMinor ?? BigInt(0);
      debits += row.debitMinor ?? BigInt(0);
    }
    return { credits: toMajor(credits), debits: toMajor(debits) };
  }, [visible]);

  // Bulk actions only touch rows in the current view; confirmed rows drop out of view once posted.
  const selectedIds = useMemo(() => visible.filter((i) => selected.has(i.row.id)).map((i) => i.row.id), [visible, selected]);
  const readyVisible = useMemo(() => visible.filter((i) => i.ready && !i.confirmed).map((i) => i.row.id), [visible]);
  const allVisibleSelected = visible.length > 0 && visible.every((i) => selected.has(i.row.id));

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Virtual manages its own memoisation.
  const virtualizer = useVirtualizer({
    count: visible.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 57,
    overscan: 12,
    getItemKey: (index) => visible[index].row.id,
  });

  const toggleRow = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAllVisible = () =>
    setSelected((current) => {
      const next = new Set(current);
      for (const { row } of visible) {
        if (allVisibleSelected) next.delete(row.id);
        else next.add(row.id);
      }
      return next;
    });

  const clearSelection = () => setSelected(new Set());

  const bulkConfirm = (confirmed: boolean) => {
    onConfirm(selectedIds, confirmed);
    clearSelection();
  };

  return (
    <section
      aria-label="Extracted statement rows"
      className="flex min-h-[30rem] min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-white"
    >
      <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:px-5 xl:flex-row xl:items-center">
        <div role="tablist" aria-label="Row filter" className="-mx-1 flex gap-1 overflow-x-auto px-1">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={view === v.id}
              onClick={() => {
                setView(v.id);
                scrollRef.current?.scrollTo({ top: 0 });
              }}
              className={`flex shrink-0 items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                view === v.id ? "bg-navy-900 text-white" : "text-navy-900 hover:bg-navy-50"
              }`}
            >
              {v.label}
              <span
                className={`rounded-full px-1.5 text-xs tabular-nums ${
                  view === v.id
                    ? "bg-navy-700"
                    : v.attention && counts[v.id] > 0
                      ? "bg-gold-100"
                      : "bg-canvas text-muted"
                }`}
              >
                {counts[v.id].toLocaleString()}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center xl:ml-auto">
          <div role="group" aria-label="Direction" className="flex shrink-0 rounded-md border border-line p-0.5">
            {DIRECTIONS.map((d) => (
              <button
                key={d.id}
                type="button"
                aria-pressed={direction === d.id}
                onClick={() => {
                  setDirection(d.id);
                  scrollRef.current?.scrollTo({ top: 0 });
                }}
                className={`rounded px-2.5 py-1 text-sm font-medium transition-colors ${
                  direction === d.id ? "bg-navy-50 text-navy-900" : "text-muted hover:text-navy-900"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
          <label className="relative sm:flex-1 xl:w-64 xl:flex-none">
            <span className="sr-only">Search descriptions or owners</span>
            <Icon
              name="search"
              className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search description or owner"
              className="w-full rounded-md border border-line bg-white py-1.5 pl-8 pr-3 text-sm focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
            />
          </label>
          <ExportCsvButton
            rows={visible}
            columns={exportColumns}
            filename={`${fileName.replace(/\.pdf$/i, "")}-rows.csv`}
          />
        </div>
      </div>

      <div
        className={`flex flex-col gap-3 border-b border-line px-4 py-2.5 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:px-5 ${
          selectedIds.length ? "bg-navy-50" : "bg-white"
        }`}
      >
        {selectedIds.length > 0 ? (
          <>
            <span className="font-medium text-navy-900">
              <span className="tabular-nums">{selectedIds.length.toLocaleString()}</span> selected
            </span>
            <OwnerSelect
              label="Set owner for selected rows"
              placeholder="Set owner for selected…"
              owner={{ kind: "none" }}
              auto={{ kind: "none" }}
              overridden={false}
              members={members}
              onChange={(choice) => onAssign(selectedIds, choice ?? { kind: "none" })}
              className="sm:w-64"
            />
            <div className="flex flex-wrap gap-2 sm:ml-auto">
              <Button icon="check" className="py-1.5" onClick={() => bulkConfirm(true)}>
                Confirm selected
              </Button>
              <Button variant="secondary" className="py-1.5" onClick={() => bulkConfirm(false)}>
                Unconfirm
              </Button>
              <Button variant="secondary" className="py-1.5" onClick={clearSelection}>
                Clear
              </Button>
            </div>
          </>
        ) : (
          <>
            <label className="flex items-center gap-2 text-ink">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => onRememberChange(e.target.checked)}
                className="h-4 w-4 accent-navy-900"
              />
              Remember owner choices for future statements
            </label>
            <span className="text-muted sm:ml-auto">
              Confirmed rows are posted to members immediately. Choosing an owner applies it to rows from the same sender.
            </span>
            <Button
              icon="check"
              className="py-1.5"
              disabled={readyVisible.length === 0}
              onClick={() => onConfirm(readyVisible, true)}
            >
              Confirm ready ({readyVisible.length.toLocaleString()})
            </Button>
          </>
        )}
      </div>

      <div ref={scrollRef} className="relative min-h-0 flex-1 overflow-auto">
        <div className="min-w-[84rem]">
          <div
            role="row"
            className={`${GRID} sticky top-0 z-10 border-b border-line bg-canvas px-4 py-2.5 text-xs font-medium text-muted sm:px-5`}
          >
            <input
              type="checkbox"
              aria-label="Select all visible rows"
              checked={allVisibleSelected}
              onChange={toggleAllVisible}
              className="mt-0.5 h-4 w-4 accent-navy-900"
            />
            <span>Page</span>
            <span>Tran date</span>
            <span>Value date</span>
            <span>Description</span>
            <span>Owner</span>
            <span className="text-right">Debit</span>
            <span className="text-right">Credit</span>
            <span className="text-right">Balance</span>
            <span>Status</span>
          </div>

          {visible.length === 0 ? (
            <p className="px-5 py-16 text-center text-sm text-muted">
              {deferredQuery.trim() ? "No rows match this search." : EMPTY_MESSAGES[view]}
            </p>
          ) : (
            <div className="relative" style={{ height: virtualizer.getTotalSize() }}>
              {virtualizer.getVirtualItems().map((virtualRow) => {
                const item = visible[virtualRow.index];
                const { row, owner, auto } = item;
                const isSelected = selected.has(row.id);
                return (
                  <div
                    key={virtualRow.key}
                    ref={virtualizer.measureElement}
                    data-index={virtualRow.index}
                    role="row"
                    className={`${GRID} absolute inset-x-0 top-0 border-b border-line px-4 py-2.5 text-sm sm:px-5 ${
                      isSelected ? "bg-navy-50" : row.warnings.length ? "bg-gold-100/50" : "hover:bg-canvas"
                    }`}
                    style={{ transform: `translateY(${virtualRow.start}px)` }}
                  >
                    <input
                      type="checkbox"
                      aria-label={`Select row ${row.description}`}
                      checked={isSelected}
                      onChange={() => toggleRow(row.id)}
                      className="mt-1.5 h-4 w-4 accent-navy-900"
                    />
                    <span className="pt-1 tabular-nums text-muted">{row.pageNumber}</span>
                    <span className="whitespace-nowrap pt-1 tabular-nums text-muted">{displayDate(row.tranDate)}</span>
                    <span className="whitespace-nowrap pt-1 tabular-nums text-muted">{displayDate(row.valueDate)}</span>
                    <span className="min-w-0 pt-1">
                      <span className="block break-words font-medium text-ink">{row.description || "—"}</span>
                      {row.warnings.length > 0 && (
                        <span className="mt-0.5 block text-xs text-navy-800">{row.warnings.join(" · ")}</span>
                      )}
                    </span>
                    <span className="min-w-0">
                      <OwnerSelect
                        label={`Owner of ${row.description}`}
                        owner={owner}
                        auto={auto}
                        overridden={item.overridden}
                        members={members}
                        disabled={item.confirmed}
                        onChange={(choice) => onAssign([row.id], choice)}
                      />
                      <span className="mt-0.5 block truncate text-xs text-muted">
                        {item.overridden
                          ? "Set by admin"
                          : owner.kind === "member"
                            ? `${owner.memberNo ? `${owner.memberNo} · ` : ""}${METHOD_LABELS[owner.method]} “${owner.matchedText}”`
                            : owner.kind === "ambiguous"
                              ? `${owner.candidates.length} possible: ${owner.candidates.map((c) => c.name).join(" / ")}`
                              : owner.kind === "charge"
                                ? owner.label === INTEREST_LABEL
                                  ? "Detected bank interest"
                                  : "Detected charge"
                                : "No match found"}
                      </span>
                    </span>
                    <span className="num whitespace-nowrap pt-1">
                      {row.debitMajor === null ? "" : formatMoney(row.debitMajor)}
                    </span>
                    <span className="num whitespace-nowrap pt-1 font-medium text-navy-700">
                      {row.creditMajor === null ? "" : formatMoney(row.creditMajor)}
                    </span>
                    <span className="num whitespace-nowrap pt-1 text-muted">{formatMoney(row.balanceMajor)}</span>
                    <StatusCell item={item} onConfirm={(confirmed) => onConfirm([row.id], confirmed)} />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-line bg-canvas">
        <SummaryBar
          items={[
            { label: "Rows shown", value: `${visible.length.toLocaleString()} of ${items.length.toLocaleString()}` },
            { label: "Debits", value: formatMoney(totals.debits) },
            { label: "Credits", value: formatMoney(totals.credits), emphasis: true },
          ]}
        />
      </div>
    </section>
  );
}

const pill = "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium";

function StatusCell({ item, onConfirm }: { item: AllocatedRow; onConfirm: (confirmed: boolean) => void }) {
  if (item.confirmed) {
    return (
      <button
        type="button"
        onClick={() => onConfirm(false)}
        title="Click to unconfirm"
        className={`${pill} mt-0.5 bg-navy-900 text-white hover:bg-navy-800`}
      >
        <Icon name="check" className="h-3.5 w-3.5" />
        Confirmed
      </button>
    );
  }
  if (!hasOwner(item)) {
    return <span className={`${pill} mt-0.5 bg-canvas text-muted ring-1 ring-line`}>No owner</span>;
  }
  return (
    <button
      type="button"
      onClick={() => onConfirm(true)}
      title="Click to confirm this owner"
      className={`${pill} mt-0.5 ${
        item.ready
          ? "bg-navy-50 text-navy-800 hover:bg-navy-900 hover:text-white"
          : "bg-gold-100 text-navy-900 ring-1 ring-gold-400 hover:bg-gold-400"
      }`}
    >
      <Icon name={item.ready ? "check" : "alert"} className="h-3.5 w-3.5" />
      {item.ready ? "Ready" : "Review"}
    </button>
  );
}
