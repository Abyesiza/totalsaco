"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

interface PopoverProps {
  trigger: ReactNode;
  triggerLabel?: string;
  triggerClassName?: string;
  panelLabel: string;
  width?: number;
  align?: "start" | "end";
  panelClassName?: string;
  children: ReactNode | ((close: () => void) => ReactNode);
}

export function Popover({
  trigger,
  triggerLabel,
  triggerClassName = "",
  panelLabel,
  width = 256,
  align = "start",
  panelClassName = "p-3",
  children,
}: PopoverProps) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const button = buttonRef.current;
    const panel = panelRef.current;
    if (!button || !panel) return;

    const place = () => {
      const rect = button.getBoundingClientRect();
      const preferred = align === "end" ? rect.right - width : rect.left;
      const maxLeft = window.innerWidth - width - 8;
      panel.style.top = `${rect.bottom + 6}px`;
      panel.style.left = `${Math.max(8, Math.min(preferred, maxLeft))}px`;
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
  }, [align, width]);

  const close = () => document.getElementById(id)?.hidePopover();

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        popoverTarget={id}
        aria-label={triggerLabel}
        title={triggerLabel}
        className={triggerClassName}
      >
        {trigger}
      </button>
      <div
        ref={panelRef}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={panelLabel}
        style={{ width }}
        className={`fixed inset-auto m-0 rounded-lg border border-line bg-white text-left text-sm font-normal normal-case tracking-normal text-ink shadow-lg ${panelClassName}`}
      >
        {typeof children === "function" ? children(close) : children}
      </div>
    </>
  );
}
