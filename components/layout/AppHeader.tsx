"use client";

import { usePathname } from "next/navigation";
import { useCallback, useState } from "react";
import { BrandMark } from "@/components/layout/BrandMark";
import { MobileDrawer } from "@/components/layout/MobileDrawer";
import { UserMenu } from "@/components/layout/UserMenu";
import { Icon } from "@/components/ui/Icon";
import { activeNavItem } from "@/lib/navigation";
import type { Member, NavItem } from "@/types";

interface AppHeaderProps {
  navItems: NavItem[];
  userMenuLinks: NavItem[];
  member: Member;
  signOutHref: string;
}

export function AppHeader({ navItems, userMenuLinks, member, signOutHref }: AppHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const section = activeNavItem(navItems, usePathname());

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-white px-4 print:hidden sm:px-6 lg:px-8">
        <button
          type="button"
          aria-label="Open menu"
          aria-expanded={drawerOpen}
          aria-controls="mobile-nav"
          onClick={() => setDrawerOpen(true)}
          className="-ml-2 rounded-md p-2 text-navy-900 hover:bg-canvas md:hidden"
        >
          <Icon name="menu" className="h-6 w-6" />
        </button>

        <div className="text-navy-900 md:hidden">
          <BrandMark labelClassName="max-[360px]:hidden" />
        </div>

        {section && (
          <p className="hidden text-base font-semibold text-navy-900 md:block">{section.label}</p>
        )}

        <div className="ml-auto">
          <UserMenu member={member} links={userMenuLinks} signOutHref={signOutHref} />
        </div>
      </header>

      <MobileDrawer open={drawerOpen} onClose={closeDrawer} items={navItems} />
    </>
  );
}
