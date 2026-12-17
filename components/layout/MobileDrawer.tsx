"use client";

import { useEffect } from "react";
import { NavLinks } from "@/components/layout/NavLinks";
import { Icon } from "@/components/ui/Icon";
import type { NavItem } from "@/types";

interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
  items: NavItem[];
}

export function MobileDrawer({ open, onClose, items }: MobileDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 md:hidden">
      <div className="absolute inset-0 bg-navy-950/60" onClick={onClose} aria-hidden="true" />
      <div
        id="mobile-nav"
        role="dialog"
        aria-modal="true"
        aria-label="Main menu"
        className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-navy-900 text-white shadow-xl"
      >
        <div className="flex h-16 items-center justify-between border-b border-navy-800 px-4">
          <span className="text-sm font-medium text-navy-50/80">Menu</span>
          <button type="button" aria-label="Close menu" onClick={onClose} className="rounded-md p-2 hover:bg-navy-800">
            <Icon name="close" className="h-6 w-6" />
          </button>
        </div>
        <nav aria-label="Main" className="flex-1 px-3 py-4">
          <NavLinks items={items} onNavigate={onClose} />
        </nav>
      </div>
    </div>
  );
}
