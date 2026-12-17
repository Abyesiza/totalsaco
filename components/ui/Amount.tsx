import { CURRENCY, formatMoney, formatSigned } from "@/lib/format";

interface AmountProps {
  value: number;
  signed?: boolean;
  showCurrency?: boolean;
  className?: string;
}

export function Amount({ value, signed = false, showCurrency = true, className = "" }: AmountProps) {
  return (
    <span className={`whitespace-nowrap tabular-nums ${className}`}>
      {showCurrency && <span className="mr-1 text-[0.6em] font-normal text-muted">{CURRENCY}</span>}
      {signed ? formatSigned(value) : formatMoney(value)}
    </span>
  );
}
