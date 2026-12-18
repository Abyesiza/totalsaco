"use client";

import { CHARGE_LABELS, type OwnerChoice } from "@/lib/statement-import/allocation";
import type { CircleMember, OwnerMatch } from "@/types/members";

interface OwnerSelectProps {
  owner: OwnerMatch;
  auto: OwnerMatch;
  overridden: boolean;
  members: CircleMember[];
  /** null restores the automatic match. */
  onChange: (choice: OwnerChoice | null) => void;
  disabled?: boolean;
  label: string;
  className?: string;
  placeholder?: string;
}

const AUTO = "auto";

export function choiceValue(owner: OwnerMatch): string {
  if (owner.kind === "member") return `m:${owner.memberId}`;
  if (owner.kind === "charge") return `c:${owner.label}`;
  return "none";
}

export function parseChoice(value: string): OwnerChoice | null {
  if (value === AUTO) return null;
  if (value.startsWith("m:")) return { kind: "member", memberId: value.slice(2) };
  if (value.startsWith("c:")) return { kind: "charge", label: value.slice(2) };
  return { kind: "none" };
}

function autoLabel(auto: OwnerMatch): string {
  if (auto.kind === "member") return auto.name;
  if (auto.kind === "charge") return auto.label;
  if (auto.kind === "ambiguous") return `${auto.candidates.length} possible`;
  return "no match";
}

export function OwnerSelect({
  owner,
  auto,
  overridden,
  members,
  onChange,
  disabled,
  label,
  className = "",
  placeholder,
}: OwnerSelectProps) {
  const value = placeholder ? "" : overridden ? choiceValue(owner) : owner.kind === "ambiguous" ? "" : choiceValue(owner);
  const ambiguousIds = new Set(auto.kind === "ambiguous" ? auto.candidates.map((c) => c.memberId) : []);
  const suggested = members.filter((m) => ambiguousIds.has(m.id));
  const others = members.filter((m) => !ambiguousIds.has(m.id));

  return (
    <select
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(parseChoice(e.target.value))}
      className={`w-full min-w-0 rounded-md border bg-white py-1 pl-2 pr-7 text-sm text-ink focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20 disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted ${
        overridden ? "border-navy-700" : owner.kind === "none" || owner.kind === "ambiguous" ? "border-gold-400" : "border-line"
      } ${className}`}
    >
      <option value="" disabled>
        {placeholder ?? (owner.kind === "ambiguous" ? "Choose owner…" : "Select owner")}
      </option>
      {overridden && <option value={AUTO}>↺ Automatic ({autoLabel(auto)})</option>}
      <option value="none">No owner</option>
      {suggested.length > 0 && (
        <optgroup label="Suggested">
          {suggested.map((m) => (
            <option key={m.id} value={`m:${m.id}`}>
              {m.name}
              {m.memberNo ? ` · ${m.memberNo}` : ""}
            </option>
          ))}
        </optgroup>
      )}
      <optgroup label="Bank charges & interest">
        {CHARGE_LABELS.map((c) => (
          <option key={c} value={`c:${c}`}>
            {c}
          </option>
        ))}
      </optgroup>
      <optgroup label="Members">
        {others.map((m) => (
          <option key={m.id} value={`m:${m.id}`}>
            {m.name}
            {m.memberNo ? ` · ${m.memberNo}` : ""}
          </option>
        ))}
      </optgroup>
    </select>
  );
}
