"use client";

import { CopyIcon, DatabaseIcon, LayersIcon } from "lucide-react";
import type { AnalysisResult } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function QualityPanel({ analysis }: { analysis: AnalysisResult }) {
  const { quality } = analysis;

  const summary = [
    {
      label: "Missing cells",
      value: `${quality.missingCells.toLocaleString()} (${quality.missingPercent.toFixed(1)}%)`,
      icon: DatabaseIcon,
    },
    {
      label: "Duplicate rows",
      value: quality.duplicateRows.toLocaleString(),
      icon: CopyIcon,
    },
    {
      label: "Constant columns",
      value: quality.constantColumns.length.toString(),
      icon: LayersIcon,
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Data quality</CardTitle>
        <CardDescription>
          Completeness per column and dataset-level issues.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {summary.map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="flex items-center gap-3 rounded-lg bg-muted/40 px-3 py-2.5"
            >
              <Icon className="size-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="font-semibold tabular-nums">{value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-2.5">
          {quality.columnCompleteness.map(({ column, completeness }) => {
            const pct = Math.round(completeness * 100);
            return (
              <div key={column} className="flex items-center gap-3 text-sm">
                <span className="w-40 shrink-0 truncate" title={column}>
                  {column}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      pct >= 95
                        ? "bg-emerald-500"
                        : pct >= 80
                          ? "bg-amber-500"
                          : "bg-red-500",
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-12 shrink-0 text-right tabular-nums text-muted-foreground">
                  {pct}%
                </span>
              </div>
            );
          })}
        </div>

        {(quality.constantColumns.length > 0 ||
          quality.highCardinalityColumns.length > 0) && (
          <div className="space-y-1 text-sm text-muted-foreground">
            {quality.constantColumns.length > 0 && (
              <p>
                Constant: {quality.constantColumns.join(", ")}
              </p>
            )}
            {quality.highCardinalityColumns.length > 0 && (
              <p>
                High cardinality: {quality.highCardinalityColumns.join(", ")}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
