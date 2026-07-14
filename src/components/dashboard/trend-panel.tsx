"use client";

import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownRightIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
} from "lucide-react";
import type { AnalysisResult, ParsedDataset } from "@/lib/types";
import { CHART_COLORS, formatNumber, numberFormatter } from "@/lib/format";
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

export function TrendPanel({ dataset, analysis }: Props) {
  const numericColumns = useMemo(
    () => dataset.columns.filter((c) => c.type === "numeric").map((c) => c.name),
    [dataset],
  );
  const dateColumn = useMemo(
    () => dataset.columns.find((c) => c.type === "datetime")?.name,
    [dataset],
  );
  const [column, setColumn] = useState(numericColumns[0] ?? "");

  const data = useMemo(() => {
    return dataset.rows.map((row, i) => ({
      x: dateColumn ? String(row[dateColumn] ?? i + 1) : i + 1,
      value: typeof row[column] === "number" ? (row[column] as number) : null,
    }));
  }, [dataset, column, dateColumn]);

  const trend = analysis.trends.find((t) => t.column === column);

  if (numericColumns.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Trends</CardTitle>
          <CardDescription>No numeric columns to plot.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const TrendIcon =
    trend?.direction === "increasing"
      ? ArrowUpRightIcon
      : trend?.direction === "decreasing"
        ? ArrowDownRightIcon
        : ArrowRightIcon;
  const trendColor =
    trend?.direction === "increasing"
      ? "text-emerald-500"
      : trend?.direction === "decreasing"
        ? "text-red-500"
        : "text-muted-foreground";

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
        <div>
          <CardTitle>Trend over sequence</CardTitle>
          <CardDescription>
            {dateColumn
              ? `Plotted against "${dateColumn}".`
              : "Plotted against row order."}
          </CardDescription>
        </div>
        <ColumnSelect
          value={column}
          options={numericColumns}
          onChange={setColumn}
          ariaLabel="Select column for trend"
          className="w-44"
        />
      </CardHeader>
      <CardContent>
        {trend && (
          <div className="mb-4 flex items-center gap-2 text-sm">
            <TrendIcon className={`size-4 ${trendColor}`} />
            <span className={`font-medium capitalize ${trendColor}`}>
              {trend.direction}
            </span>
            <span className="text-muted-foreground">
              · {Math.abs(trend.changePercent).toFixed(1)}% change · R²{" "}
              {trend.r2.toFixed(2)}
            </span>
          </div>
        )}
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="x"
                tick={{ fontSize: 11 }}
                interval="preserveStartEnd"
                minTickGap={24}
              />
              <YAxis
                tick={{ fontSize: 11 }}
                tickFormatter={(v: number) => formatNumber(v)}
                width={48}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                formatter={numberFormatter(column)}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke={CHART_COLORS[0]}
                strokeWidth={2}
                dot={false}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
