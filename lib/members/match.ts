import type { CircleMember, MemberCandidate, OwnerMatch } from "@/types/members";
import type { RowDirection } from "@/types/statement-import";

const SCORES = { phone: 100, alias: 95, name: 90, "partial-name": 70 } as const;
const MIN_PREFIX = 4;
const CHARGE_PATTERN =
  /\b(CHARGES?|EXCISE DUTY|LEDGER FEES?|COMMISSION|SMS (?:FEE|ALERT)S?|STAMP DUTY|WITHHOLDING TAX|SERVICE FEES?|MAINTENANCE FEES?|VAT)\b/;
// "01360010163160:Int.Pd:01-11-2026 to 30-11-2026" and similar interest postings by the bank.
const INTEREST_PATTERN = /\b(INT PD|INTEREST (?:PAID|PAYMENT|CREDIT|CAPITALI[SZ]ED)|CREDIT INTEREST)\b/;

export const INTEREST_LABEL = "Bank interest";

/** Uppercases and replaces punctuation with spaces so "EFT-BANUMBA/PAUL" reads as "EFT BANUMBA PAUL". */
export function normalizeText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
}

/**
 * Reduces a phone number to its 9-digit subscriber part (0772123456, 256772123456 and
 * +256 772 123 456 all become 772123456). Returns null for anything that is not a phone number,
 * which keeps long bank reference numbers from matching.
 */
export function canonicalPhone(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 9 && digits[0] !== "0") return digits;
  if (digits.length === 10 && digits[0] === "0") return digits.slice(1);
  if (digits.length === 12 && digits.startsWith("256")) return digits.slice(3);
  return null;
}

/** Finds phone numbers in free text, allowing single spaces or dashes between digit groups. */
export function phonesInText(text: string): { canonical: string; raw: string }[] {
  const found: { canonical: string; raw: string }[] = [];
  for (const match of text.matchAll(/(?<![\dA-Za-z])\+?\d(?:[ -]?\d)+(?![\dA-Za-z])/g)) {
    const canonical = canonicalPhone(match[0]);
    if (canonical) found.push({ canonical, raw: match[0].trim() });
  }
  return found;
}

function nameTokens(name: string): string[] {
  return normalizeText(name)
    .split(" ")
    .filter((t) => t.length >= 2);
}

interface IndexedMember {
  member: CircleMember;
  tokens: string[];
  aliases: string[];
}

export type MemberMatcher = (description: string, direction?: RowDirection) => OwnerMatch;

/** Builds phone/name/alias indexes once so thousands of rows can be matched quickly. */
export function createMemberMatcher(members: CircleMember[]): MemberMatcher {
  const indexed: IndexedMember[] = members.map((member) => ({
    member,
    tokens: nameTokens(member.name),
    aliases: member.aliases.map(normalizeText).filter((a) => a.length >= 3),
  }));

  const byPhone = new Map<string, IndexedMember[]>();
  const byToken = new Map<string, Set<IndexedMember>>();
  const byPrefix = new Map<string, Set<IndexedMember>>();
  const addTo = (map: Map<string, Set<IndexedMember>>, key: string, entry: IndexedMember) => {
    const set = map.get(key) ?? new Set<IndexedMember>();
    set.add(entry);
    map.set(key, set);
  };

  for (const entry of indexed) {
    for (const phone of entry.member.phones) {
      const canonical = canonicalPhone(phone);
      if (canonical) byPhone.set(canonical, [...(byPhone.get(canonical) ?? []), entry]);
    }
    for (const token of entry.tokens) {
      addTo(byToken, token, entry);
      if (token.length >= MIN_PREFIX) addTo(byPrefix, token.slice(0, MIN_PREFIX), entry);
    }
    for (const alias of entry.aliases) addTo(byToken, alias.split(" ")[0], entry);
  }

  return (description, direction) => {
    const text = normalizeText(description);
    const padded = ` ${text} `;
    const descTokens = text.split(" ");
    const descTokenSet = new Set(descTokens);
    const best = new Map<string, MemberCandidate>();

    const consider = (entry: IndexedMember, method: MemberCandidate["method"], matchedText: string, bonus = 0) => {
      const score = SCORES[method] + bonus;
      const current = best.get(entry.member.id);
      if (current && current.score >= score) return;
      best.set(entry.member.id, {
        memberId: entry.member.id,
        memberNo: entry.member.memberNo,
        name: entry.member.name,
        method,
        confidence: method === "partial-name" ? "medium" : "high",
        matchedText,
        score,
      });
    };

    for (const phone of phonesInText(description)) {
      for (const entry of byPhone.get(phone.canonical) ?? []) consider(entry, "phone", phone.raw);
    }

    const candidates = new Set<IndexedMember>();
    for (const token of descTokens) {
      byToken.get(token)?.forEach((e) => candidates.add(e));
      if (token.length >= MIN_PREFIX) byPrefix.get(token.slice(0, MIN_PREFIX))?.forEach((e) => candidates.add(e));
    }

    for (const entry of candidates) {
      for (const alias of entry.aliases) {
        if (padded.includes(` ${alias} `)) consider(entry, "alias", alias, alias.length / 100);
      }

      const { tokens } = entry;
      if (tokens.length === 0) continue;
      const exact = tokens.filter((t) => descTokenSet.has(t));
      // Banks often truncate long names ("MUHAMAD" → "MUHAMA"), so a 4+ letter prefix counts as partial.
      const truncated = tokens.filter(
        (t) => !descTokenSet.has(t) && descTokens.some((d) => d.length >= MIN_PREFIX && t.startsWith(d)),
      );
      const specificity = exact.length / 10;

      if (tokens.length >= 2 && exact.length === tokens.length) {
        consider(entry, "name", exact.join(" "), specificity);
      } else if (tokens.length >= 2 && exact.length >= 1 && exact.length + truncated.length === tokens.length) {
        consider(entry, "partial-name", [...exact, ...truncated].join(" "), specificity);
      } else if (tokens.length >= 3 && exact.length >= 2) {
        consider(entry, "partial-name", exact.join(" "), specificity);
      } else if (tokens.length === 1 && exact.length === 1 && tokens[0].length >= MIN_PREFIX) {
        consider(entry, "partial-name", exact[0]);
      }
    }

    const ranked = [...best.values()].sort((a, b) => b.score - a.score);
    const charge = direction !== "CREDIT" ? CHARGE_PATTERN.exec(text) : null;

    if (charge && (ranked.length === 0 || ranked[0].method !== "phone")) {
      return { kind: "charge", label: /EXCISE|TAX|DUTY|VAT/.test(charge[1]) ? "Tax / duty" : "Bank charge" };
    }
    if (direction !== "DEBIT" && ranked.length === 0 && INTEREST_PATTERN.test(text)) {
      return { kind: "charge", label: INTEREST_LABEL };
    }
    if (ranked.length === 0) return { kind: "none" };

    const top = ranked.filter((c) => c.score === ranked[0].score);
    return top.length === 1 ? { kind: "member", ...top[0] } : { kind: "ambiguous", candidates: top };
  };
}

export function ownerLabel(match: OwnerMatch): string {
  switch (match.kind) {
    case "member":
      return match.name;
    case "ambiguous":
      return `Ambiguous: ${match.candidates.map((c) => c.name).join(" / ")}`;
    case "charge":
      return match.label;
    case "none":
      return "";
  }
}

export const METHOD_LABELS: Record<MemberCandidate["method"], string> = {
  phone: "phone",
  alias: "alias",
  name: "full name",
  "partial-name": "partial name",
};
