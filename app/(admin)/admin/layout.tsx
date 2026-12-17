import type { ReactNode } from "react";
import { SessionGate } from "@/components/auth/SessionGate";
import { AppHeader } from "@/components/layout/AppHeader";
import { Sidebar } from "@/components/layout/Sidebar";
import { adminNavItems } from "@/lib/data";

interface AdminLayoutProps {
  children: ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <SessionGate role="admin">
      <div className="flex h-dvh overflow-hidden print:h-auto print:overflow-visible">
        <Sidebar items={adminNavItems} />
        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
          <AppHeader navItems={adminNavItems} portal="admin" />
          {children}
        </div>
      </div>
    </SessionGate>
  );
}
