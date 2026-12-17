import { useId, type ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  title?: string;
  description?: string;
  action?: ReactNode;
  padded?: boolean;
  className?: string;
}

export function Card({ children, title, description, action, padded = true, className = "" }: CardProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      className={`flex min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-white ${className}`}
    >
      {title && (
        <header className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5">
          <div className="min-w-0">
            <h2 id={headingId} className="font-semibold text-navy-900">
              {title}
            </h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className={`flex flex-1 flex-col ${padded ? "p-4 sm:p-5" : title ? "pt-3" : ""}`}>{children}</div>
    </section>
  );
}
