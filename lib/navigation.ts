import type { NavItem } from "@/types";

export function isActivePath(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function activeNavItem(items: NavItem[], pathname: string): NavItem | undefined {
  return items.find((item) => isActivePath(pathname, item.href));
}
