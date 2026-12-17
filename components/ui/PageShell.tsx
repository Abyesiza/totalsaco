import type { ReactNode } from "react";

interface PageShellProps {
  children: ReactNode;
}

export function PageShell({ children }: PageShellProps) {
  return <main className="flex w-full min-w-0 flex-1 flex-col gap-4 p-4 sm:gap-6 sm:p-6 lg:p-8">{children}</main>;
}
