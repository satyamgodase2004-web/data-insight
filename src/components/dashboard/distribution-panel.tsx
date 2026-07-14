"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AnalysisResult, ParsedDataset } from "@/lib/types";
import { histogram } from "@/lib/analysis";
import {
  CHART_COLORS,
  countFormatter,
  formatFull,
  formatNumber,
} from "@/lib/format";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ColumnSelect } from "@/components/dashboard/column-select";

interface Props {
  dataset: ParsedDataset;
  analysis: AnalysisResult;
}

export function DistributionPanel({ dataset, analysis }: Props) {
  const numericColumns = useMemo(
    () => dataset.columns.filter((c) => c.type === "numeric").map((c) => c.name),
    [dataset],
  );
  const [column, setColumn] = useState(numericColumns[0] ?? "");

  const bins = useMemo(
    () => (column ? histogram(dataset.rows, column) : []),
    [dataset, column],
  );
  const meta = dataset.columns.find((c) => c.name === column);
  const outlier = analysis.outliers.find((o) => o.column === column);

  if (numericColumns.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Distributions</CardTitle>
          <CardDescription>No numeric columns to visualize.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
        <div>
          <CardTitle>Distribution</CardTitle>
          <CardDescription>
            Histogram of values{outlier ? " with Tukey outlier fences" : ""}.
          </CardDescription>
        </div>
        <ColumnSelect
          value={column}
          options={numericColumns}
          onChange={setColumn}
          ariaLabel="Select column for distribution"
          className="w-44"
        />
      </CardHeader>
      <CardContent>
        {meta?.stats && (
          <div className="mb-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <Stat label="Mean" value={formatFull(meta.stats.mean)} />
            <Stat label="Median" value={formatFull(meta.stats.median)} />
            <Stat label="Std dev" value={formatFull(meta.stats.stddev)} />
            <Stat
              label="Range"
              value={`${formatNumber(meta.stats.min)} – ${formatNumber(meta.stats.max)}`}
            />
          </div>
        )}
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={bins} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="bin"
                tick={{ fontSize: 11 }}
                interval="preserveStartEnd"
                angle={-25}
                textAnchor="end"
                height={60}
              />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip
                cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                contentStyle={{
                  background: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                formatter={countFormatter("Count")}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {bins.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[0]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        {outlier && (
          <p className="mt-3 text-sm text-muted-foreground">
            <span className="font-medium text-amber-500">{outlier.count}</span>{" "}
            outlier{outlier.count > 1 ? "s" : ""} outside [
            {formatFull(outlier.lowerBound)}, {formatFull(outlier.upperBound)}].
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/40 px-3 py-2">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-semibold tabular-nums">{value}</p>
    </div>
  );
}
