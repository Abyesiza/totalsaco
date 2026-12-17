import type { Member } from "@/types";

export const CURRENCY = "UGX";

export const CURRENCY_DECIMALS = 2;

const MINUS = "\u2212";

const money = new Intl.NumberFormat("en-UG", {
  minimumFractionDigits: CURRENCY_DECIMALS,
  maximumFractionDigits: CURRENCY_DECIMALS,
});

export function roundMoney(amount: number): number {
  const factor = 10 ** CURRENCY_DECIMALS;
  return Math.round(amount * factor) / factor;
}

export function exportMoney(amount: number): string {
  return amount.toFixed(CURRENCY_DECIMALS);
}

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const monthFormat = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function formatMoney(amount: number): string {
  return `${amount < 0 ? MINUS : ""}${money.format(Math.abs(amount))}`;
}

export function formatSigned(amount: number): string {
  return `${amount < 0 ? MINUS : "+"}${money.format(Math.abs(amount))}`;
}

export function formatDate(isoDate: string): string {
  return dateFormat.format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatMonth(isoMonth: string): string {
  return monthFormat.format(new Date(`${isoMonth}-01T00:00:00Z`));
}

export function fullName(member: Member): string {
  return `${member.firstName} ${member.lastName}`;
}

export function formatCurrency(amount: number): string {
  return `${CURRENCY} ${formatMoney(amount)}`;
}

export function formatRate(rate: number): string {
  return `${rate.toFixed(2)}%`;
}

export function initials(member: Member): string {
  return `${member.firstName[0]}${member.lastName[0]}`;
}

export function formatPercent(part: number, whole: number): string {
  return formatRate(whole > 0 ? (part / whole) * 100 : 0);
}
