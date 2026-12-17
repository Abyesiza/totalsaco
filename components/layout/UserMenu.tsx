"use client";

import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";
import { Popover } from "@/components/ui/Popover";
import type { NavItem } from "@/types";

interface UserMenuProps {
  name: string;
  subtitle: string;
  links: NavItem[];
  onSignOut: () => void;
}

const itemClass = "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-ink hover:bg-canvas";

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  return `${parts[0]?.[0] ?? ""}${parts.length > 1 ? parts[parts.length - 1][0] : ""}`.toUpperCase();
}

export function UserMenu({ name, subtitle, links, onSignOut }: UserMenuProps) {
  return (
    <Popover
      align="end"
      width={248}
      panelLabel="Account menu"
      panelClassName="p-1.5"
      triggerLabel={`Account menu for ${name}`}
      triggerClassName="flex items-center gap-2 rounded-full p-1 hover:bg-canvas sm:rounded-md sm:pr-2"
      trigger={
        <>
          <Avatar initials={initialsOf(name)} size="sm" />
          <span className="hidden text-left sm:block">
            <span className="block text-sm font-medium leading-tight text-navy-900">{name}</span>
            <span className="block text-xs text-muted">{subtitle}</span>
          </span>
          <Icon name="chevronDown" className="hidden h-4 w-4 text-muted sm:block" />
        </>
      }
    >
      {(close) => (
        <>
          <div className="border-b border-line px-2.5 pb-2 pt-1.5 sm:hidden">
            <p className="truncate font-medium text-navy-900">{name}</p>
            <p className="text-xs text-muted">{subtitle}</p>
          </div>
          <ul className="pt-1 sm:pt-0">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} onClick={close} className={itemClass}>
                  <Icon name={link.icon} className="h-4 w-4 text-muted" />
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="my-1 border-t border-line" />
          <button
            type="button"
            onClick={() => {
              close();
              onSignOut();
            }}
            className={itemClass}
          >
            <Icon name="signOut" className="h-4 w-4 text-muted" />
            Sign out
          </button>
        </>
      )}
    </Popover>
  );
}
