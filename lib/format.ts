export const CURRENCY = "UGX";

export const CURRENCY_DECIMALS = 2;

const MINUS = "\u2212";

const money = new Intl.NumberFormat("en-UG", {
  minimumFractionDigits: CURRENCY_DECIMALS,
  maximumFractionDigits: CURRENCY_DECIMALS,
});

export function exportMoney(amount: number): string {
  return amount.toFixed(CURRENCY_DECIMALS);
}

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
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

