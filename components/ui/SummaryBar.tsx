export interface SummaryItem {
  label: string;
  value: string;
  emphasis?: boolean;
}

interface SummaryBarProps {
  items: SummaryItem[];
}

export function SummaryBar({ items }: SummaryBarProps) {
  return (
    <dl
      className="grid gap-2 px-4 py-3 text-sm sm:px-5"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((item, index) => (
        <div key={item.label} className={index === items.length - 1 ? "text-right" : ""}>
          <dt className="text-xs text-muted">{item.label}</dt>
          <dd className={`tabular-nums ${item.emphasis ? "font-semibold text-navy-900" : "font-medium"}`}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
