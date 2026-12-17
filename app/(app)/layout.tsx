import type { ReactNode } from "react";
import { SessionGate } from "@/components/auth/SessionGate";
import { AppHeader } from "@/components/layout/AppHeader";
import { Sidebar } from "@/components/layout/Sidebar";
import { navItems } from "@/lib/data";

interface AppLayoutProps {
  children: ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    <SessionGate>
      <div className="flex min-h-screen">
        <Sidebar items={navItems} />
        <div className="flex min-w-0 flex-1 flex-col">
          <AppHeader navItems={navItems} portal="member" />
          {children}
        </div>
      </div>
    </SessionGate>
  );
}
