import type { ReactNode } from "react";

export type SortDirection = "asc" | "desc";

export interface SortState {
  columnId: string;
  direction: SortDirection;
}

export type FlowDirection = "all" | "in" | "out";

export interface DirectionLabels {
  in: string;
  out: string;
}

export interface DateRangeFilterValue {
  type: "dateRange";
  from: string;
  to: string;
}

export interface OptionsFilterValue {
  type: "options";
  hidden: string[];
}

export interface AmountFilterValue {
  type: "amount";
  direction: FlowDirection;
  min: string;
  max: string;
}

export type FilterValue = DateRangeFilterValue | OptionsFilterValue | AmountFilterValue;

export type FilterState = Record<string, FilterValue>;

export type ColumnFilterConfig<T> =
  | { type: "dateRange"; getValue: (row: T) => string }
  | { type: "options"; getValue: (row: T) => string }
  | { type: "amount"; getValue: (row: T) => number; directionLabels?: DirectionLabels };

export interface DataColumn<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  align?: "left" | "right";
  className?: string;
  sortValue?: (row: T) => string | number;
  sortDescFirst?: boolean;
  exportValue?: (row: T) => string | number;
  exportOnly?: boolean;
  filter?: ColumnFilterConfig<T>;
}

export interface OptionCount {
  value: string;
  count: number;
}
