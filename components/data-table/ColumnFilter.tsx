"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

interface ColumnFilterProps {
  label: string;
  active: boolean;
  width?: number;
  children: ReactNode;
}

export function ColumnFilter({ label, active, width = 256, children }: ColumnFilterProps) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const button = buttonRef.current;
    const panel = panelRef.current;
    if (!button || !panel) return;

    const place = () => {
      const rect = button.getBoundingClientRect();
      const maxLeft = window.innerWidth - width - 8;
      panel.style.top = `${rect.bottom + 6}px`;
      panel.style.left = `${Math.max(8, Math.min(rect.left, maxLeft))}px`;
    };

    const closeOnOutsideScroll = (event: Event) => {
      if (event.target instanceof Node && panel.contains(event.target)) return;
      panel.hidePopover();
    };
    const close = () => panel.hidePopover();

    const onToggle = (event: Event) => {
      if ((event as ToggleEvent).newState === "open") {
        place();
        window.addEventListener("scroll", closeOnOutsideScroll, true);
        window.addEventListener("resize", close);
      } else {
        window.removeEventListener("scroll", closeOnOutsideScroll, true);
        window.removeEventListener("resize", close);
      }
    };

    panel.addEventListener("beforetoggle", onToggle);
    return () => {
      panel.removeEventListener("beforetoggle", onToggle);
      window.removeEventListener("scroll", closeOnOutsideScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [width]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        popoverTarget={id}
        aria-label={`Filter ${label}${active ? " (active)" : ""}`}
        title={`Filter ${label}`}
        className={`grid h-6 w-6 shrink-0 place-items-center rounded transition-colors print:hidden ${
          active ? "bg-navy-900 text-white" : "text-muted hover:bg-navy-50 hover:text-navy-900"
        }`}
      >
        <Icon name="filter" filled={active} className="h-3.5 w-3.5" />
      </button>
      <div
        ref={panelRef}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={`Filter ${label}`}
        style={{ width }}
        className="fixed inset-auto m-0 rounded-lg border border-line bg-white p-3 text-left text-sm font-normal normal-case tracking-normal text-ink shadow-lg"
      >
        {children}
      </div>
    </>
  );
}
