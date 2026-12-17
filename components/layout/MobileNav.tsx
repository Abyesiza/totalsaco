"use client";

import { useState } from "react";
import { BrandMark } from "@/components/layout/BrandMark";
import { MemberBadge } from "@/components/layout/MemberBadge";
import { NavLinks } from "@/components/layout/NavLinks";
import { Icon } from "@/components/ui/Icon";
import type { Member, NavItem } from "@/types";

interface MobileNavProps {
  items: NavItem[];
  member: Member;
}

export function MobileNav({ items, member }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between bg-navy-900 px-4 py-3 text-white print:hidden md:hidden">
        <BrandMark />
        <button
          type="button"
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen(true)}
          className="rounded-md p-2 hover:bg-navy-800"
        >
          <Icon name="menu" className="h-6 w-6" />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-navy-950/60" onClick={close} aria-hidden="true" />
          <div
            id="mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Main menu"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-navy-900 text-white shadow-xl"
          >
            <div className="flex items-center justify-between px-4 py-4">
              <BrandMark />
              <button
                type="button"
                aria-label="Close menu"
                onClick={close}
                className="rounded-md p-2 hover:bg-navy-800"
              >
                <Icon name="close" className="h-6 w-6" />
              </button>
            </div>
            <nav aria-label="Main" className="flex-1 px-3">
              <NavLinks items={items} onNavigate={close} />
            </nav>
            <div className="border-t border-navy-800 px-4 py-5">
              <MemberBadge member={member} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
