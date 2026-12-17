"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ColumnFilter } from "@/components/data-table/ColumnFilter";
import { ColumnHeader } from "@/components/data-table/ColumnHeader";
import { DataTableToolbar } from "@/components/data-table/DataTableToolbar";
import { FilterPanel } from "@/components/data-table/FilterPanels";
import { Card } from "@/components/ui/Card";
import { activeFilterCount, filterRows, isFilterActive, nextSort, sortRows } from "@/lib/table";
import type { DataColumn, FilterState, FilterValue, SortState } from "@/types/table";

export interface DataTableProps<T> {
  title: string;
  description?: string;
  headerAction?: ReactNode;
  rows: T[];
  columns: DataColumn<T>[];
  rowKey: (row: T) => string;
  defaultSort?: SortState;
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  toolbarActions?: (visibleRows: T[]) => ReactNode;
  summary?: (visibleRows: T[]) => ReactNode;
  emptyMessage?: string;
  minWidth?: number;
  maxHeightClass?: string;
  className?: string;
}

export function DataTable<T>({
  title,
  description,
  headerAction,
  rows,
  columns,
  rowKey,
  defaultSort,
  searchText,
  searchPlaceholder = "Search",
  toolbarActions,
  summary,
  emptyMessage = "No rows match these filters.",
  minWidth = 640,
  maxHeightClass = "max-h-[32rem]",
  className = "",
}: DataTableProps<T>) {
  const [filters, setFilters] = useState<FilterState>({});
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState | null>(defaultSort ?? null);

  const visibleRows = useMemo(
    () => sortRows(filterRows(rows, columns, filters, query, searchText), columns, sort),
    [rows, columns, filters, query, searchText, sort],
  );
  const displayColumns = useMemo(() => columns.filter((c) => !c.exportOnly), [columns]);

  const activeCount = activeFilterCount(filters, query);
  const setFilter = (columnId: string, value: FilterValue) =>
    setFilters((current) => ({ ...current, [columnId]: value }));
  const clearAll = () => {
    setFilters({});
    setQuery("");
  };

  return (
    <Card title={title} description={description} action={headerAction} padded={false} className={className}>
      <DataTableToolbar
        query={query}
        onQueryChange={setQuery}
        searchable={Boolean(searchText)}
        searchPlaceholder={searchPlaceholder}
        shown={visibleRows.length}
        total={rows.length}
        activeCount={activeCount}
        onClearAll={clearAll}
        actions={toolbarActions?.(visibleRows)}
      />

      <div className={`overflow-auto print:max-h-none print:overflow-visible ${maxHeightClass}`}>
        <table className="w-full text-sm" style={{ minWidth }}>
          <thead className="text-left text-xs text-muted">
            <tr>
              {displayColumns.map((column) => (
                <ColumnHeader
                  key={column.id}
                  label={column.header}
                  align={column.align}
                  className={column.className}
                  sortable={Boolean(column.sortValue)}
                  sortDirection={sort?.columnId === column.id ? sort.direction : null}
                  onSort={() => setSort((current) => nextSort(current, column))}
                  filter={
                    column.filter && (
                      <ColumnFilter label={column.header.toLowerCase()} active={isFilterActive(filters[column.id])}>
                        <FilterPanel
                          config={column.filter}
                          title={column.header}
                          value={filters[column.id]}
                          onChange={(value) => setFilter(column.id, value)}
                          rows={rows}
                        />
                      </ColumnFilter>
                    )
                  }
                />
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {visibleRows.map((row) => (
              <tr key={rowKey(row)} className="hover:bg-canvas">
                {displayColumns.map((column) => (
                  <td
                    key={column.id}
                    className={`px-4 py-3 sm:px-5 ${column.align === "right" ? "num whitespace-nowrap" : ""}`}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
            {visibleRows.length === 0 && (
              <tr>
                <td colSpan={displayColumns.length} className="px-5 py-12 text-center text-muted">
                  {emptyMessage}{" "}
                  {activeCount > 0 && (
                    <button type="button" onClick={clearAll} className="font-medium text-navy-700 hover:underline">
                      Clear filters
                    </button>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {summary && <div className="mt-auto border-t border-line bg-canvas">{summary(visibleRows)}</div>}
    </Card>
  );
}
