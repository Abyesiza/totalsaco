"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { emptyFilterValue, optionCounts } from "@/lib/table";
import type {
  AmountFilterValue,
  ColumnFilterConfig,
  DateRangeFilterValue,
  DirectionLabels,
  FilterValue,
  FlowDirection,
  OptionCount,
  OptionsFilterValue,
} from "@/types/table";

interface PanelProps<V extends FilterValue> {
  title: string;
  value: V;
  onChange: (value: V) => void;
}

interface OptionsPanelProps extends PanelProps<OptionsFilterValue> {
  options: OptionCount[];
}

interface AmountPanelProps extends PanelProps<AmountFilterValue> {
  directionLabels?: DirectionLabels;
}

interface PanelFrameProps {
  title: string;
  children: ReactNode;
  canClear: boolean;
  onClear: () => void;
}

interface FilterPanelProps<T> {
  config: ColumnFilterConfig<T>;
  title: string;
  value: FilterValue | undefined;
  onChange: (value: FilterValue) => void;
  rows: T[];
}

const inputClass =
  "mt-1 w-full rounded-md border border-line bg-white px-2.5 py-1.5 text-sm text-ink focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20";

const defaultDirectionLabels: DirectionLabels = { in: "Money in", out: "Money out" };

function directionOptions(labels: DirectionLabels): { value: FlowDirection; label: string }[] {
  return [
    { value: "all", label: "All" },
    { value: "in", label: labels.in },
    { value: "out", label: labels.out },
  ];
}

function PanelFrame({ title, children, canClear, onClear }: PanelFrameProps) {
  return (
    <div>
      <p className="mb-2 font-medium text-navy-900">{title}</p>
      {children}
      <div className="mt-3 flex justify-end border-t border-line pt-3">
        <button
          type="button"
          onClick={onClear}
          disabled={!canClear}
          className="text-sm font-medium text-navy-700 hover:underline disabled:text-muted disabled:no-underline"
        >
          Clear
        </button>
      </div>
    </div>
  );
}

export function DateRangePanel({ title, value, onChange }: PanelProps<DateRangeFilterValue>) {
  return (
    <PanelFrame
      title={title}
      canClear={Boolean(value.from || value.to)}
      onClear={() => onChange({ type: "dateRange", from: "", to: "" })}
    >
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs text-muted">
          From
          <input
            type="date"
            value={value.from}
            max={value.to || undefined}
            onChange={(e) => onChange({ ...value, from: e.target.value })}
            className={inputClass}
          />
        </label>
        <label className="text-xs text-muted">
          To
          <input
            type="date"
            value={value.to}
            min={value.from || undefined}
            onChange={(e) => onChange({ ...value, to: e.target.value })}
            className={inputClass}
          />
        </label>
      </div>
    </PanelFrame>
  );
}

export function OptionsPanel({ title, value, onChange, options }: OptionsPanelProps) {
  const selectAllRef = useRef<HTMLInputElement>(null);
  const allVisible = value.hidden.length === 0;
  const noneVisible = value.hidden.length >= options.length;

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = !allVisible && !noneVisible;
  }, [allVisible, noneVisible]);

  const toggle = (option: string) =>
    onChange({
      ...value,
      hidden: value.hidden.includes(option)
        ? value.hidden.filter((h) => h !== option)
        : [...value.hidden, option],
    });

  return (
    <PanelFrame title={title} canClear={!allVisible} onClear={() => onChange({ type: "options", hidden: [] })}>
      <label className="flex items-center gap-2 border-b border-line pb-2">
        <input
          ref={selectAllRef}
          type="checkbox"
          checked={allVisible}
          onChange={() => onChange({ ...value, hidden: allVisible ? options.map((o) => o.value) : [] })}
          className="h-4 w-4 accent-navy-900"
        />
        <span className="font-medium">Select all</span>
      </label>
      <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto">
        {options.map((option) => (
          <li key={option.value}>
            <label className="flex items-center gap-2 rounded px-1 py-1 hover:bg-canvas">
              <input
                type="checkbox"
                checked={!value.hidden.includes(option.value)}
                onChange={() => toggle(option.value)}
                className="h-4 w-4 accent-navy-900"
              />
              <span className="flex-1">{option.value}</span>
              <span className="text-xs tabular-nums text-muted">{option.count}</span>
            </label>
          </li>
        ))}
      </ul>
    </PanelFrame>
  );
}

export function AmountPanel({
  title,
  value,
  onChange,
  directionLabels = defaultDirectionLabels,
}: AmountPanelProps) {
  return (
    <PanelFrame
      title={title}
      canClear={value.direction !== "all" || value.min !== "" || value.max !== ""}
      onClear={() => onChange({ type: "amount", direction: "all", min: "", max: "" })}
    >
      <div role="radiogroup" aria-label="Direction" className="grid grid-cols-3 rounded-md border border-line p-0.5">
        {directionOptions(directionLabels).map((d) => (
          <button
            key={d.value}
            type="button"
            role="radio"
            aria-checked={value.direction === d.value}
            onClick={() => onChange({ ...value, direction: d.value })}
            className={`rounded px-2 py-1 text-xs font-medium ${
              value.direction === d.value ? "bg-navy-900 text-white" : "text-muted hover:text-navy-900"
            }`}
          >
            {d.label}
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="text-xs text-muted">
          Min
          <input
            type="number"
            inputMode="decimal"
            min={0}
            placeholder="0"
            value={value.min}
            onChange={(e) => onChange({ ...value, min: e.target.value })}
            className={`${inputClass} text-right tabular-nums`}
          />
        </label>
        <label className="text-xs text-muted">
          Max
          <input
            type="number"
            inputMode="decimal"
            min={0}
            placeholder="Any"
            value={value.max}
            onChange={(e) => onChange({ ...value, max: e.target.value })}
            className={`${inputClass} text-right tabular-nums`}
          />
        </label>
      </div>
    </PanelFrame>
  );
}

export function FilterPanel<T>({ config, title, value, onChange, rows }: FilterPanelProps<T>) {
  const current = value ?? emptyFilterValue(config.type);

  if (config.type === "dateRange" && current.type === "dateRange") {
    return <DateRangePanel title={title} value={current} onChange={onChange} />;
  }
  if (config.type === "options" && current.type === "options") {
    return (
      <OptionsPanel
        title={title}
        value={current}
        onChange={onChange}
        options={optionCounts(rows, config.getValue)}
      />
    );
  }
  if (config.type === "amount" && current.type === "amount") {
    return (
      <AmountPanel title={title} value={current} onChange={onChange} directionLabels={config.directionLabels} />
    );
  }
  return null;
}
