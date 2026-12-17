"use client";

import { useSyncExternalStore } from "react";
import { normalizeText } from "@/lib/members/match";
import type { OwnerMatch } from "@/types/members";
import type { ExtractedMoneyRow } from "@/types/statement-import";

/** A confirmed statement row posted to a member's account (or to a charge bucket). */
export interface LedgerEntry {
  /** Fingerprint of the bank row, so the same transaction is never posted twice across imports. */
  id: string;
  memberId: string | null;
  chargeLabel: string | null;
  date: string;
  valueDate: string;
  description: string;
  /** Minor units as strings (JSON has no bigint). */
  creditMinor: string;
  debitMinor: string;
  source: string;
  postedAt: string;
  postedBy: string;
}

// Prototype storage, like the member store: replace with a server API before real use.
const LEDGER_KEY = "sac.ledger.v1";
const listeners = new Set<() => void>();
let cache: LedgerEntry[] | null = null;

function read(): LedgerEntry[] {
  if (cache) return cache;
  try {
    const stored = window.localStorage.getItem(LEDGER_KEY);
    cache = stored ? (JSON.parse(stored) as LedgerEntry[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(entries: LedgerEntry[]): void {
  cache = entries;
  window.localStorage.setItem(LEDGER_KEY, JSON.stringify(entries));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== LEDGER_KEY) return;
    cache = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const EMPTY: LedgerEntry[] = [];

export function useLedger(): LedgerEntry[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function rowFingerprint(row: ExtractedMoneyRow, accountNumber: string | null): string {
  return [
    accountNumber ?? "",
    row.tranDate,
    String(row.balanceMinor),
    String(row.debitMinor ?? ""),
    String(row.creditMinor ?? ""),
    normalizeText(row.description),
  ].join("|");
}

export interface PostingInput {
  fingerprint: string;
  row: ExtractedMoneyRow;
  owner: OwnerMatch;
}

/** Posts confirmed rows; rows without a member or charge owner are skipped. Re-posting replaces the entry. */
export function postEntries(inputs: PostingInput[], source: string, postedBy: string): void {
  const postedAt = new Date().toISOString();
  const incoming = new Map<string, LedgerEntry>();
  for (const { fingerprint, row, owner } of inputs) {
    if (owner.kind !== "member" && owner.kind !== "charge") continue;
    incoming.set(fingerprint, {
      id: fingerprint,
      memberId: owner.kind === "member" ? owner.memberId : null,
      chargeLabel: owner.kind === "charge" ? owner.label : null,
      date: row.tranDate,
      valueDate: row.valueDate,
      description: row.description,
      creditMinor: String(row.creditMinor ?? 0),
      debitMinor: String(row.debitMinor ?? 0),
      source,
      postedAt,
      postedBy,
    });
  }
  if (incoming.size === 0) return;
  write([...read().filter((e) => !incoming.has(e.id)), ...incoming.values()]);
}

export function removeEntries(fingerprints: string[]): void {
  const remove = new Set(fingerprints);
  write(read().filter((e) => !remove.has(e.id)));
}

export interface LedgerOwnerTotal {
  key: string;
  kind: "member" | "charge";
  memberId: string | null;
  label: string;
  memberNo: string;
  entryCount: number;
  creditsMinor: bigint;
  debitsMinor: bigint;
  lastPostedAt: string | null;
}

/** Totals every posted entry per member (all members, even with no entries) and per charge type. */
export function summarizeLedger(
  entries: LedgerEntry[],
  members: { id: string; name: string; memberNo: string }[],
): LedgerOwnerTotal[] {
  const totals = new Map<string, LedgerOwnerTotal>();
  const blank = (key: string, kind: LedgerOwnerTotal["kind"], label: string, memberId: string | null, memberNo = "") => ({
    key,
    kind,
    memberId,
    label,
    memberNo,
    entryCount: 0,
    creditsMinor: BigInt(0),
    debitsMinor: BigInt(0),
    lastPostedAt: null,
  });

  for (const m of members) totals.set(`m:${m.id}`, blank(`m:${m.id}`, "member", m.name, m.id, m.memberNo));

  for (const entry of entries) {
    const key = entry.memberId ? `m:${entry.memberId}` : `c:${entry.chargeLabel}`;
    let total = totals.get(key);
    if (!total) {
      total = entry.memberId
        ? blank(key, "member", "Removed member", entry.memberId)
        : blank(key, "charge", entry.chargeLabel ?? "Charge", null);
      totals.set(key, total);
    }
    total.entryCount++;
    total.creditsMinor += BigInt(entry.creditMinor);
    total.debitsMinor += BigInt(entry.debitMinor);
    if (!total.lastPostedAt || entry.postedAt > total.lastPostedAt) total.lastPostedAt = entry.postedAt;
  }

  return [...totals.values()].sort((a, b) =>
    a.kind === b.kind ? a.label.localeCompare(b.label) : a.kind === "charge" ? 1 : -1,
  );
}
