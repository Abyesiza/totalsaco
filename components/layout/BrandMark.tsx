interface BrandMarkProps {
  labelClassName?: string;
}

export function BrandMark({ labelClassName = "" }: BrandMarkProps) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-gold-500 font-bold text-navy-900">
        S
      </span>
      <span className={`text-lg font-semibold tracking-tight ${labelClassName}`}>SAC Savings</span>
    </div>
  );
}
