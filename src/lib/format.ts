import type {
  Formatter,
  NameType,
  ValueType,
} from "recharts/types/component/DefaultTooltipContent";

export const CHART_COLORS = [
  "#6366f1",
  "#22c55e",
  "#f59e0b",
  "#ef4444",
  "#06b6d4",
  "#a855f7",
  "#ec4899",
  "#14b8a6",
];

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (abs >= 10_000) return `${(value / 1_000).toFixed(1)}k`;
  if (Number.isInteger(value)) return value.toLocaleString();
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

export function formatFull(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

const toNum = (value: ValueType | undefined): number =>
  typeof value === "number" ? value : Number(value);

/** Tooltip formatter that renders a compact number with a fixed label. */
export function countFormatter(label: string): Formatter<ValueType, NameType> {
  return (value) => [toNum(value), label];
}

export function numberFormatter(label: string): Formatter<ValueType, NameType> {
  return (value) => [formatNumber(toNum(value)), label];
}

/** Tooltip formatter that maps the series name to a display label. */
export function namedNumberFormatter(
  labels: Record<string, string>,
): Formatter<ValueType, NameType> {
  return (value, name) => [
    formatNumber(toNum(value)),
    labels[String(name)] ?? String(name),
  ];
}
