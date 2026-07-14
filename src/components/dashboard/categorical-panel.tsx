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
import type { ParsedDataset } from "@/lib/types";
import { CHART_COLORS, countFormatter } from "@/lib/format";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ColumnSelect } from "@/components/dashboard/column-select";

export function CategoricalPanel({ dataset }: { dataset: ParsedDataset }) {
  const catColumns = useMemo(
    () =>
      dataset.columns
        .filter(
          (c) =>
            (c.type === "categorical" || c.type === "boolean") &&
            (c.topValues?.length ?? 0) > 0,
        )
        .map((c) => c.name),
    [dataset],
  );
  const [column, setColumn] = useState(catColumns[0] ?? "");

  const meta = dataset.columns.find((c) => c.name === column);
  const data = useMemo(
    () => (meta?.topValues ?? []).map((v) => ({ name: v.value, count: v.count })),
    [meta],
  );

  if (catColumns.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Categories</CardTitle>
          <CardDescription>No categorical columns detected.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
        <div>
          <CardTitle>Category breakdown</CardTitle>
          <CardDescription>
            Top values{meta ? ` · ${meta.unique} unique` : ""}.
          </CardDescription>
        </div>
        <ColumnSelect
          value={column}
          options={catColumns}
          onChange={setColumn}
          ariaLabel="Select categorical column"
          className="w-44"
        />
      </CardHeader>
      <CardContent>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 8, right: 16, bottom: 8, left: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fontSize: 11 }}
                width={100}
              />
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
              <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                {data.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
