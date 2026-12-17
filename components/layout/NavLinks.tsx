"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import type { NavItem } from "@/types";

interface NavLinksProps {
  items: NavItem[];
  collapsible?: boolean;
  onNavigate?: () => void;
}

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks({ items, collapsible = false, onNavigate }: NavLinksProps) {
  const pathname = usePathname();

  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              title={item.label}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-md border-l-4 px-3 py-2.5 text-sm transition-colors ${
                collapsible ? "md:max-lg:justify-center md:max-lg:px-0" : ""
              } ${
                active
                  ? "border-gold-500 bg-navy-800 font-medium text-white"
                  : "border-transparent text-navy-50/75 hover:bg-navy-800/60 hover:text-white"
              }`}
            >
              <Icon name={item.icon} className="h-5 w-5 shrink-0" />
              <span className={collapsible ? "md:max-lg:sr-only" : ""}>{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
