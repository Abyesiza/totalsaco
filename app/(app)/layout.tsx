import type { ReactNode } from "react";
import { AppHeader } from "@/components/layout/AppHeader";
import { Sidebar } from "@/components/layout/Sidebar";
import { SIGN_IN_HREF, member, navItems, userMenuLinks } from "@/lib/data";

interface AppLayoutProps {
  children: ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="flex min-h-screen">
      <Sidebar items={navItems} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          navItems={navItems}
          userMenuLinks={userMenuLinks}
          member={member}
          signOutHref={SIGN_IN_HREF}
        />
        {children}
      </div>
    </div>
  );
}
