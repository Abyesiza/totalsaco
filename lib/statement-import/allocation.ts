import { createMemberMatcher, INTEREST_LABEL, normalizeText, phonesInText } from "@/lib/members/match";
import { minorUnitsToMajorNumber } from "@/lib/statement-import/extract";
import type { CircleMember, OwnerMatch } from "@/types/members";
import type { ExtractedMoneyRow } from "@/types/statement-import";

/** Bank-side accounts that are not members: costs taken by the bank and interest it pays in. */
export const CHARGE_LABELS = ["Bank charge", "Tax / duty", INTEREST_LABEL] as const;

/** An owner chosen by the admin, overriding the automatic match. */
export type OwnerChoice = { kind: "member"; memberId: string } | { kind: "charge"; label: string } | { kind: "none" };

export interface AllocatedRow {
  row: ExtractedMoneyRow;
  auto: OwnerMatch;
  owner: OwnerMatch;
  overridden: boolean;
  confirmed: boolean;
  /** Matched with no balance warnings and not needing a second look, so it can be confirmed in bulk. */
  ready: boolean;
}

export interface AllocationTotal {
  key: string;
  kind: "member" | "charge";
  label: string;
  memberNo: string;
  rowCount: number;
  creditCount: number;
  debitCount: number;
  creditsMinor: bigint;
  debitsMinor: bigint;
}

export interface AllocationSummary {
  totals: AllocationTotal[];
  confirmedCount: number;
  unconfirmedCount: number;
  confirmedCreditsMinor: bigint;
  confirmedDebitsMinor: bigint;
  unconfirmedCreditsMinor: bigint;
  unconfirmedDebitsMinor: bigint;
}

const ZERO = BigInt(0);

/**
 * Reduces a description to its stable wording so identical transactions share a key:
 * "26120703307858-EFT-BANUMBA PAUL" → "EFT BANUMBA PAUL". Tokens containing digits are references.
 */
export function descriptionKey(description: string): string {
  return normalizeText(description)
    .split(" ")
    .filter((token) => token && !/\d/.test(token))
    .join(" ");
}

const GENERIC_WORDS = new Set(
  (
    "EFT RTGS SWIFT TRF TRANSFER FT INWARD OUTWARD FROM TO BY OF ON THE FOR AND REF REFERENCE PAYMENT PMT DEPOSIT " +
    "CASH CHQ CHEQUE CREDIT DEBIT CR DR MOMO MOBILE MONEY MTN AIRTEL ATM POS WITHDRAWAL AGENT BANKING VIA " +
    "INTERNET APP ONLINE SAVINGS CONTRIBUTION MONTHLY LOAN REPAYMENT SHARES DEP TXN TRANSACTION"
  ).split(" "),
);

export type RowSignature = { kind: "phone"; phone: string; raw: string } | { kind: "text"; text: string };

/**
 * What identifies the sender of a row: a phone number when one is present, otherwise the
 * description wording once references are removed. Returns null when only generic banking words
 * are left (e.g. "MOMO DEPOSIT 12345"), so one choice is never spread to unrelated rows.
 */
export function rowSignature(description: string): RowSignature | null {
  const phone = phonesInText(description)[0];
  if (phone) return { kind: "phone", phone: phone.canonical, raw: phone.raw };
  const key = descriptionKey(description);
  const specific = key.split(" ").filter((t) => t.length >= 3 && !GENERIC_WORDS.has(t));
  return specific.length > 0 ? { kind: "text", text: key } : null;
}

export function signatureId(signature: RowSignature | null): string | null {
  if (!signature) return null;
  return signature.kind === "phone" ? `p:${signature.phone}` : `t:${signature.text}`;
}

export function choiceToMatch(choice: OwnerChoice, members: Map<string, CircleMember>): OwnerMatch {
  if (choice.kind === "charge") return { kind: "charge", label: choice.label };
  if (choice.kind === "none") return { kind: "none" };
  const member = members.get(choice.memberId);
  if (!member) return { kind: "none" };
  return {
    kind: "member",
    memberId: member.id,
    memberNo: member.memberNo,
    name: member.name,
    method: "name",
    confidence: "high",
    matchedText: "Set by admin",
    score: Infinity,
  };
}

export function ownerKey(owner: OwnerMatch): string | null {
  if (owner.kind === "member") return `m:${owner.memberId}`;
  if (owner.kind === "charge") return `c:${owner.label}`;
  return null;
}

export function allocateRows(
  rows: ExtractedMoneyRow[],
  members: CircleMember[],
  overrides: Map<string, OwnerChoice>,
  confirmed: Set<string>,
): AllocatedRow[] {
  const match = createMemberMatcher(members);
  const byId = new Map(members.map((m) => [m.id, m]));

  return rows.map((row) => {
    const auto = match(row.description, row.direction);
    const choice = overrides.get(row.id);
    const owner = choice ? choiceToMatch(choice, byId) : auto;
    const assigned = owner.kind === "member" || owner.kind === "charge";
    const certain = owner.kind !== "member" || owner.confidence === "high";
    return {
      row,
      auto,
      owner,
      overridden: Boolean(choice),
      confirmed: confirmed.has(row.id) && assigned,
      ready: assigned && certain && row.warnings.length === 0,
    };
  });
}

/** Totals confirmed rows per member and per charge type, plus what is still unconfirmed. */
export function summarizeAllocations(rows: AllocatedRow[]): AllocationSummary {
  const totals = new Map<string, AllocationTotal>();
  const summary: AllocationSummary = {
    totals: [],
    confirmedCount: 0,
    unconfirmedCount: 0,
    confirmedCreditsMinor: ZERO,
    confirmedDebitsMinor: ZERO,
    unconfirmedCreditsMinor: ZERO,
    unconfirmedDebitsMinor: ZERO,
  };

  for (const { row, owner, confirmed } of rows) {
    const credit = row.creditMinor ?? ZERO;
    const debit = row.debitMinor ?? ZERO;
    const key = ownerKey(owner);

    if (!confirmed || !key || owner.kind === "none" || owner.kind === "ambiguous") {
      summary.unconfirmedCount++;
      summary.unconfirmedCreditsMinor += credit;
      summary.unconfirmedDebitsMinor += debit;
      continue;
    }

    summary.confirmedCount++;
    summary.confirmedCreditsMinor += credit;
    summary.confirmedDebitsMinor += debit;

    const total = totals.get(key) ?? {
      key,
      kind: owner.kind,
      label: owner.kind === "member" ? owner.name : owner.label,
      memberNo: owner.kind === "member" ? owner.memberNo : "",
      rowCount: 0,
      creditCount: 0,
      debitCount: 0,
      creditsMinor: ZERO,
      debitsMinor: ZERO,
    };
    total.rowCount++;
    if (row.creditMinor !== null) total.creditCount++;
    if (row.debitMinor !== null) total.debitCount++;
    total.creditsMinor += credit;
    total.debitsMinor += debit;
    totals.set(key, total);
  }

  summary.totals = [...totals.values()].sort(
    (a, b) => (a.kind === b.kind ? a.label.localeCompare(b.label) : a.kind === "charge" ? 1 : -1),
  );
  return summary;
}

export const toMajor = minorUnitsToMajorNumber;
