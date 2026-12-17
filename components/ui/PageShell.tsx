import type { ReactNode } from "react";

interface PageShellProps {
  children: ReactNode;
  note?: string;
}

export function PageShell({ children, note = "Demo data only." }: PageShellProps) {
  return (
    <main className="flex w-full min-w-0 flex-1 flex-col gap-4 p-4 sm:gap-6 sm:p-6 lg:p-8">
      {children}
      {note && <p className="mt-auto pt-2 text-xs text-muted">{note}</p>}
    </main>
  );
}
