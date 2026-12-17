"use client";

import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { Popover } from "@/components/ui/Popover";

interface ColumnFilterProps {
  label: string;
  active: boolean;
  children: ReactNode;
}

export function ColumnFilter({ label, active, children }: ColumnFilterProps) {
  return (
    <Popover
      trigger={<Icon name="filter" filled={active} className="h-3.5 w-3.5" />}
      triggerLabel={`Filter ${label}${active ? " (active)" : ""}`}
      triggerClassName={`grid h-6 w-6 shrink-0 place-items-center rounded transition-colors print:hidden ${
        active ? "bg-navy-900 text-white" : "text-muted hover:bg-navy-50 hover:text-navy-900"
      }`}
      panelLabel={`Filter ${label}`}
    >
      {children}
    </Popover>
  );
}
