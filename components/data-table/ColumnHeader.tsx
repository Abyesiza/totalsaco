import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import type { SortDirection } from "@/types/table";

interface ColumnHeaderProps {
  label: string;
  align?: "left" | "right";
  className?: string;
  sortable: boolean;
  sortDirection: SortDirection | null;
  onSort: () => void;
  filter?: ReactNode;
}

const ariaSort: Record<SortDirection, "ascending" | "descending"> = {
  asc: "ascending",
  desc: "descending",
};

export function ColumnHeader({
  label,
  align = "left",
  className = "",
  sortable,
  sortDirection,
  onSort,
  filter,
}: ColumnHeaderProps) {
  const labelClass = "px-1 py-0.5 uppercase tracking-wide";

  return (
    <th
      scope="col"
      aria-sort={sortable ? (sortDirection ? ariaSort[sortDirection] : "none") : undefined}
      className={`sticky top-0 z-10 border-b border-line bg-canvas px-4 py-2 font-medium sm:px-5 ${className}`}
    >
      <div className={`flex items-center gap-1 ${align === "right" ? "justify-end" : ""}`}>
        {sortable ? (
          <button
            type="button"
            onClick={onSort}
            className={`flex items-center gap-1 rounded hover:text-navy-900 ${labelClass} ${
              sortDirection ? "text-navy-900" : ""
            }`}
          >
            {label}
            <Icon
              name={sortDirection === "asc" ? "sortAsc" : sortDirection === "desc" ? "sortDesc" : "sortNone"}
              className={`h-3.5 w-3.5 print:hidden ${sortDirection ? "" : "opacity-45"}`}
            />
          </button>
        ) : (
          <span className={labelClass}>{label}</span>
        )}
        {filter}
      </div>
    </th>
  );
}
