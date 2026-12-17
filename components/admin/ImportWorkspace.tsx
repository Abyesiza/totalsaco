"use client";

import { useMemo, useState } from "react";
import { AllocationsTable } from "@/components/admin/AllocationsTable";
import { ExtractedRowsTable } from "@/components/admin/ExtractedRowsTable";
import { ImportSummary } from "@/components/admin/ImportSummary";
import { canonicalPhone } from "@/lib/members/match";
import { postEntries, removeEntries, rowFingerprint, useLedger } from "@/lib/ledger/store";
import { addAlias, addPhone, useMembers, useSession } from "@/lib/members/store";
import {
  allocateRows,
  rowSignature,
  signatureId,
  summarizeAllocations,
  type OwnerChoice,
} from "@/lib/statement-import/allocation";
import type { ExtractedStatementTableResult } from "@/types/statement-import";

type WorkspaceTab = "rows" | "allocations";

interface ImportWorkspaceProps {
  result: ExtractedStatementTableResult;
}

/** Owner assignment and confirmation for one imported statement. */
export function ImportWorkspace({ result }: ImportWorkspaceProps) {
  const members = useMembers();
  const [overrides, setOverrides] = useState<Map<string, OwnerChoice>>(() => new Map());
  const ledger = useLedger();
  const session = useSession();
  const [remember, setRemember] = useState(true);
  const [tab, setTab] = useState<WorkspaceTab>("rows");

  const sortedMembers = useMemo(() => [...members].sort((a, b) => a.name.localeCompare(b.name)), [members]);
  const signatures = useMemo(
    () => new Map(result.rows.map((row) => [row.id, rowSignature(row.description)])),
    [result.rows],
  );
  const fingerprints = useMemo(
    () => new Map(result.rows.map((row) => [row.id, rowFingerprint(row, result.accountNumber)])),
    [result.rows, result.accountNumber],
  );

  // Confirmation lives in the ledger, so re-importing a statement shows what was already posted.
  const { confirmed, effectiveOverrides } = useMemo(() => {
    const posted = new Map(ledger.map((entry) => [entry.id, entry]));
    const confirmedIds = new Set<string>();
    const merged = new Map<string, OwnerChoice>();
    for (const row of result.rows) {
      const entry = posted.get(fingerprints.get(row.id) ?? "");
      if (!entry) continue;
      confirmedIds.add(row.id);
      merged.set(
        row.id,
        entry.memberId ? { kind: "member", memberId: entry.memberId } : { kind: "charge", label: entry.chargeLabel ?? "" },
      );
    }
    for (const [id, choice] of overrides) if (!confirmedIds.has(id)) merged.set(id, choice);
    return { confirmed: confirmedIds, effectiveOverrides: merged };
  }, [ledger, result.rows, fingerprints, overrides]);

  const items = useMemo(
    () => allocateRows(result.rows, members, effectiveOverrides, confirmed),
    [result.rows, members, effectiveOverrides, confirmed],
  );
  const summary = useMemo(() => summarizeAllocations(items), [items]);

  const onAssign = (rowIds: string[], choice: OwnerChoice | null) => {
    const locked = new Set(items.filter((i) => i.confirmed).map((i) => i.row.id));
    const targets = new Set(rowIds.filter((id) => !locked.has(id)));

    // A single choice also applies to rows from the same sender that the admin has not touched yet.
    if (choice && choice.kind !== "none" && rowIds.length === 1) {
      const key = signatureId(signatures.get(rowIds[0]) ?? null);
      if (key) {
        for (const item of items) {
          const id = item.row.id;
          if (!locked.has(id) && !overrides.has(id) && signatureId(signatures.get(id) ?? null) === key) targets.add(id);
        }
      }
    }

    setOverrides((current) => {
      const next = new Map(current);
      for (const id of targets) {
        if (choice) next.set(id, choice);
        else next.delete(id);
      }
      return next;
    });

    if (remember && choice?.kind === "member") {
      const learned = new Set<string>();
      for (const item of items) {
        if (!rowIds.includes(item.row.id)) continue;
        if (item.auto.kind === "member" && item.auto.memberId === choice.memberId) continue;
        const signature = signatures.get(item.row.id);
        const key = signatureId(signature ?? null);
        if (!signature || !key || learned.has(key)) continue;
        learned.add(key);
        if (signature.kind === "phone") addPhone(choice.memberId, signature.raw, canonicalPhone);
        else addAlias(choice.memberId, signature.text);
      }
    }
  };

  const onConfirm = (rowIds: string[], value: boolean) => {
    const ids = new Set(rowIds);
    const chosen = items.filter((item) => ids.has(item.row.id));
    if (!value) {
      removeEntries(chosen.map((item) => fingerprints.get(item.row.id) ?? ""));
      return;
    }
    postEntries(
      chosen
        .filter((item) => !item.confirmed)
        .map((item) => ({ fingerprint: fingerprints.get(item.row.id) ?? "", row: item.row, owner: item.owner })),
      result.fileName,
      session.status === "signed-in" ? session.user.name : "Admin",
    );
  };

  const tabs: { id: WorkspaceTab; label: string; count: number }[] = [
    { id: "rows", label: "Transactions", count: items.length },
    { id: "allocations", label: "Allocations", count: summary.totals.length },
  ];

  return (
    <>
      <ImportSummary result={result} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div role="tablist" aria-label="Import view" className="flex gap-1 rounded-lg border border-line bg-white p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-md px-4 py-1.5 text-sm font-medium transition-colors sm:flex-none ${
                tab === t.id ? "bg-navy-900 text-white" : "text-navy-900 hover:bg-navy-50"
              }`}
            >
              {t.label}
              <span className={`rounded-full px-1.5 text-xs tabular-nums ${tab === t.id ? "bg-navy-700" : "bg-canvas text-muted"}`}>
                {t.count.toLocaleString()}
              </span>
            </button>
          ))}
        </div>
        <div className="flex flex-1 items-center gap-3 sm:justify-end">
          <span className="text-sm text-muted">
            <span className="font-medium tabular-nums text-ink">{summary.confirmedCount.toLocaleString()}</span> of{" "}
            {items.length.toLocaleString()} confirmed
          </span>
          <div className="h-2 w-full max-w-40 overflow-hidden rounded-full bg-navy-50">
            <div
              className="h-full rounded-full bg-gold-500 transition-[width]"
              style={{ width: `${items.length ? (summary.confirmedCount / items.length) * 100 : 0}%` }}
            />
          </div>
        </div>
      </div>

      {tab === "rows" ? (
        <ExtractedRowsTable
          items={items}
          members={sortedMembers}
          fileName={result.fileName}
          remember={remember}
          onRememberChange={setRemember}
          onAssign={onAssign}
          onConfirm={onConfirm}
        />
      ) : (
        <AllocationsTable summary={summary} fileName={result.fileName} onReviewUnconfirmed={() => setTab("rows")} />
      )}
    </>
  );
}
