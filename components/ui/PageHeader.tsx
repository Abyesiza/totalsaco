import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  eyebrow?: string;
  description?: string;
  leading?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, eyebrow, description, leading, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        {leading}
        <div className="min-w-0">
          {eyebrow && <p className="text-sm text-muted">{eyebrow}</p>}
          <h1 className="text-xl font-semibold text-navy-900 sm:text-2xl">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        </div>
      </div>
      {actions && (
        <div className="grid auto-cols-fr grid-flow-col gap-3 print:hidden sm:flex">{actions}</div>
      )}
    </div>
  );
}
