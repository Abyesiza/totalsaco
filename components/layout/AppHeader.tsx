"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { BrandMark } from "@/components/layout/BrandMark";
import { MobileDrawer } from "@/components/layout/MobileDrawer";
import { UserMenu } from "@/components/layout/UserMenu";
import { Icon } from "@/components/ui/Icon";
import { ADMIN_HOME_HREF, MEMBER_HOME_HREF, SIGN_IN_HREF, userMenuLinks } from "@/lib/data";
import { signOut, useSession } from "@/lib/members/store";
import { activeNavItem } from "@/lib/navigation";
import type { NavItem } from "@/types";

interface AppHeaderProps {
  navItems: NavItem[];
  portal: "member" | "admin";
}

export function AppHeader({ navItems, portal }: AppHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const section = activeNavItem(navItems, usePathname());
  const router = useRouter();
  const session = useSession();
  const user = session.status === "signed-in" ? session.user : null;
  const isAdmin = user?.role === "admin";

  const links: NavItem[] =
    portal === "admin"
      ? [{ label: "Switch to member portal", href: MEMBER_HOME_HREF, icon: "overview" }]
      : [
          ...userMenuLinks,
          ...(isAdmin ? [{ label: "Switch to admin", href: ADMIN_HOME_HREF, icon: "shield" } satisfies NavItem] : []),
        ];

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

        {section && <p className="hidden text-base font-semibold text-navy-900 md:block">{section.label}</p>}

        {portal === "admin" && (
          <span className="hidden rounded-full bg-gold-100 px-2.5 py-0.5 text-xs font-semibold text-navy-900 ring-1 ring-gold-400 sm:inline-block">
            Admin
          </span>
        )}

        {user && (
          <div className="ml-auto">
            <UserMenu
              name={user.name}
              subtitle={isAdmin ? "Administrator" : `Member ${user.memberNo}`}
              links={links}
              onSignOut={() => {
                signOut();
                router.replace(SIGN_IN_HREF);
              }}
            />
          </div>
        )}
      </header>

      <MobileDrawer open={drawerOpen} onClose={closeDrawer} items={navItems} />
    </>
  );
}
