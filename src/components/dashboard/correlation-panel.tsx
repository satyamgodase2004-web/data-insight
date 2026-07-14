"use client";

import { useMemo, useState } from "react";
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import type { AnalysisResult, ParsedDataset } from "@/lib/types";
import { CHART_COLORS, formatNumber, namedNumberFormatter } from "@/lib/format";
import { cn } from "@/lib/utils";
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

function coefColor(r: number): string {
  const intensity = Math.min(Math.abs(r), 1);
  const alpha = 0.15 + intensity * 0.75;
  // green for positive, red for negative
  return r >= 0
    ? `rgba(34, 197, 94, ${alpha})`
    : `rgba(239, 68, 68, ${alpha})`;
}

export function CorrelationPanel({ dataset, analysis }: Props) {
  const numericColumns = useMemo(
    () => dataset.columns.filter((c) => c.type === "numeric").map((c) => c.name),
    [dataset],
  );

  const matrix = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of analysis.correlations) {
      map.set(`${c.a}|${c.b}`, c.coefficient);
      map.set(`${c.b}|${c.a}`, c.coefficient);
    }
    return map;
  }, [analysis.correlations]);

  const strongest = analysis.correlations[0];
  const [xCol, setXCol] = useState(strongest?.a ?? numericColumns[0] ?? "");
  const [yCol, setYCol] = useState(
    strongest?.b ?? numericColumns[1] ?? numericColumns[0] ?? "",
  );

  const scatterData = useMemo(() => {
    return dataset.rows
      .map((row) => ({
        x: typeof row[xCol] === "number" ? (row[xCol] as number) : null,
        y: typeof row[yCol] === "number" ? (row[yCol] as number) : null,
      }))
      .filter((d) => d.x !== null && d.y !== null);
  }, [dataset, xCol, yCol]);

  const pairCoef = matrix.get(`${xCol}|${yCol}`);

  if (numericColumns.length < 2) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Correlations</CardTitle>
          <CardDescription>
            At least two numeric columns are required.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Correlation matrix</CardTitle>
          <CardDescription>
            Pearson coefficients between numeric columns.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="border-separate border-spacing-0.5 text-xs">
            <thead>
              <tr>
                <th className="p-1" />
                {numericColumns.map((col) => (
                  <th
                    key={col}
                    className="max-w-16 truncate p-1 text-muted-foreground"
                    title={col}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {numericColumns.map((rowCol) => (
                <tr key={rowCol}>
                  <td
                    className="max-w-24 truncate p-1 pr-2 text-right font-medium text-muted-foreground"
                    title={rowCol}
                  >
                    {rowCol}
                  </td>
                  {numericColumns.map((col) => {
                    const r =
                      rowCol === col ? 1 : (matrix.get(`${rowCol}|${col}`) ?? 0);
                    return (
                      <td
                        key={col}
                        className="h-9 w-12 rounded text-center font-medium tabular-nums"
                        style={{ backgroundColor: coefColor(r) }}
                        title={`${rowCol} ↔ ${col}: ${r.toFixed(3)}`}
                      >
                        {r.toFixed(2)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="space-y-3">
          <div>
            <CardTitle>Scatter plot</CardTitle>
            <CardDescription>
              {pairCoef !== undefined
                ? `Pearson r = ${pairCoef.toFixed(2)}`
                : "Compare two numeric columns."}
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <ColumnSelect
              value={xCol}
              options={numericColumns}
              onChange={setXCol}
              ariaLabel="X axis column"
              className="w-36"
            />
            <span className="text-muted-foreground">vs</span>
            <ColumnSelect
              value={yCol}
              options={numericColumns}
              onChange={setYCol}
              ariaLabel="Y axis column"
              className="w-36"
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 12, bottom: 12, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis
                  type="number"
                  dataKey="x"
                  name={xCol}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v: number) => formatNumber(v)}
                  width={48}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name={yCol}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v: number) => formatNumber(v)}
                  width={48}
                />
                <ZAxis range={[40, 40]} />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={namedNumberFormatter({ x: xCol, y: yCol })}
                />
                <Scatter
                  data={scatterData}
                  fill={CHART_COLORS[0]}
                  fillOpacity={0.6}
                />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {analysis.correlations.length > 0 && (
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Top correlations</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {analysis.correlations.slice(0, 8).map((c) => (
              <button
                key={`${c.a}|${c.b}`}
                onClick={() => {
                  setXCol(c.a);
                  setYCol(c.b);
                }}
                className={cn(
                  "rounded-full border px-3 py-1 text-sm transition-colors hover:bg-muted",
                  Math.abs(c.coefficient) >= 0.7 && "font-medium",
                )}
              >
                {c.a} ↔ {c.b}:{" "}
                <span
                  className={
                    c.coefficient >= 0 ? "text-emerald-500" : "text-red-500"
                  }
                >
                  {c.coefficient.toFixed(2)}
                </span>
              </button>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
