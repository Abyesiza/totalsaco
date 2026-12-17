import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

interface DataTableToolbarProps {
  query: string;
  onQueryChange: (query: string) => void;
  searchable: boolean;
  searchPlaceholder: string;
  shown: number;
  total: number;
  activeCount: number;
  onClearAll: () => void;
  actions?: ReactNode;
}

export function DataTableToolbar({
  query,
  onQueryChange,
  searchable,
  searchPlaceholder,
  shown,
  total,
  activeCount,
  onClearAll,
  actions,
}: DataTableToolbarProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-line px-4 pb-3 print:hidden sm:flex-row sm:items-center sm:px-5">
      {searchable && (
        <label className="relative flex-1 sm:max-w-xs">
          <span className="sr-only">Search</span>
          <Icon
            name="search"
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full rounded-md border border-line bg-white py-1.5 pl-8 pr-3 text-sm focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
          />
        </label>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm sm:ml-auto">
        <span className="text-muted" aria-live="polite">
          Showing <span className="font-medium tabular-nums text-ink">{shown}</span> of{" "}
          <span className="tabular-nums">{total}</span>
        </span>
        <div className="flex gap-2">
          {activeCount > 0 && (
            <Button variant="secondary" onClick={onClearAll} className="py-1.5">
              Clear filters ({activeCount})
            </Button>
          )}
          {actions}
        </div>
      </div>
    </div>
  );
}
