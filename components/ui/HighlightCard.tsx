import type { ReactNode } from "react";

interface HighlightCardProps {
  eyebrow: string;
  value: ReactNode;
  description?: string;
  action?: ReactNode;
}

export function HighlightCard({ eyebrow, value, description, action }: HighlightCardProps) {
  return (
    <section className="flex flex-col items-start rounded-lg bg-navy-900 p-4 text-white sm:p-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-gold-400">{eyebrow}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums">{value}</p>
      {description && <p className="mb-4 mt-1 text-sm text-navy-50/80">{description}</p>}
      {action && <div className="mt-auto">{action}</div>}
    </section>
  );
}
