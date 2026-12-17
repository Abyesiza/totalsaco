import type {
  ColumnFilterConfig,
  DataColumn,
  FilterState,
  FilterValue,
  OptionCount,
  SortState,
} from "@/types/table";

export function emptyFilterValue(type: FilterValue["type"]): FilterValue {
  switch (type) {
    case "dateRange":
      return { type, from: "", to: "" };
    case "options":
      return { type, hidden: [] };
    case "amount":
      return { type, direction: "all", min: "", max: "" };
  }
}

export function isFilterActive(value: FilterValue | undefined): boolean {
  if (!value) return false;
  switch (value.type) {
    case "dateRange":
      return Boolean(value.from || value.to);
    case "options":
      return value.hidden.length > 0;
    case "amount":
      return value.direction !== "all" || value.min !== "" || value.max !== "";
  }
}

function parseNumber(value: string): number | null {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function matches<T>(row: T, config: ColumnFilterConfig<T>, value: FilterValue): boolean {
  if (config.type === "dateRange" && value.type === "dateRange") {
    const date = config.getValue(row);
    return (!value.from || date >= value.from) && (!value.to || date <= value.to);
  }
  if (config.type === "options" && value.type === "options") {
    return !value.hidden.includes(config.getValue(row));
  }
  if (config.type === "amount" && value.type === "amount") {
    const amount = config.getValue(row);
    const size = Math.abs(amount);
    const min = parseNumber(value.min);
    const max = parseNumber(value.max);
    if (value.direction === "in" && amount < 0) return false;
    if (value.direction === "out" && amount > 0) return false;
    return (min === null || size >= min) && (max === null || size <= max);
  }
  return true;
}

export function filterRows<T>(
  rows: T[],
  columns: DataColumn<T>[],
  filters: FilterState,
  query: string,
  searchText?: (row: T) => string,
): T[] {
  const needle = query.trim().toLowerCase();
  const checks = columns.flatMap((column) => {
    const value = filters[column.id];
    return column.filter && isFilterActive(value) ? [{ config: column.filter, value }] : [];
  });

  return rows.filter((row) => {
    if (needle && searchText && !searchText(row).toLowerCase().includes(needle)) return false;
    return checks.every(({ config, value }) => matches(row, config, value));
  });
}

export function sortRows<T>(rows: T[], columns: DataColumn<T>[], sort: SortState | null): T[] {
  const getValue = columns.find((c) => c.id === sort?.columnId)?.sortValue;
  if (!sort || !getValue) return rows;
  const factor = sort.direction === "asc" ? 1 : -1;

  return [...rows].sort((a, b) => {
    const left = getValue(a);
    const right = getValue(b);
    const result =
      typeof left === "number" && typeof right === "number"
        ? left - right
        : String(left).localeCompare(String(right));
    return result * factor;
  });
}

export function nextSort<T>(current: SortState | null, column: DataColumn<T>): SortState {
  if (current?.columnId === column.id) {
    return { columnId: column.id, direction: current.direction === "asc" ? "desc" : "asc" };
  }
  return { columnId: column.id, direction: column.sortDescFirst ? "desc" : "asc" };
}

export function optionCounts<T>(rows: T[], getValue: (row: T) => string): OptionCount[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const value = getValue(row);
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => a.value.localeCompare(b.value));
}

export function activeFilterCount(filters: FilterState, query: string): number {
  const columnCount = Object.values(filters).filter(isFilterActive).length;
  return columnCount + (query.trim() ? 1 : 0);
}
