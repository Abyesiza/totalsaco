import type { Member } from "@/types";

export const CURRENCY = "KES";

const MINUS = "\u2212";

const money = new Intl.NumberFormat("en-KE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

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

export function initials(member: Member): string {
  return `${member.firstName[0]}${member.lastName[0]}`;
}
