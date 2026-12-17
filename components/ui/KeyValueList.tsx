import type { ReactNode } from "react";

export interface KeyValueItem {
  label: string;
  value: ReactNode;
  emphasis?: boolean;
}

interface KeyValueListProps {
  items: KeyValueItem[];
  className?: string;
}

export function KeyValueList({ items, className = "" }: KeyValueListProps) {
  return (
    <dl className={`grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm ${className}`}>
      {items.map((item) => (
        <div key={item.label} className="contents">
          <dt className="text-muted">{item.label}</dt>
          <dd className={`num ${item.emphasis ? "font-semibold text-navy-900" : "font-medium"}`}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
