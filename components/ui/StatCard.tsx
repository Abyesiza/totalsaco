import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: ReactNode;
  meta?: string;
  caption?: string;
}

export function StatCard({ label, value, meta, caption }: StatCardProps) {
  return (
    <article className="flex min-w-0 flex-col rounded-lg border border-line bg-white p-4 sm:p-5">
      <p className="truncate text-sm font-medium text-muted">{label}</p>
      {meta && <p className="mt-0.5 text-xs text-muted">{meta}</p>}
      <p className="num mt-auto pt-3 text-xl font-semibold text-navy-900 sm:pt-4 sm:text-2xl">{value}</p>
      {caption && <p className="num text-xs text-muted">{caption}</p>}
    </article>
  );
}
